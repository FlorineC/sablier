/**
 * Synchronisation entre appareils.
 *
 * Le SERVEUR fait foi. Cet appareil garde la dernière version du serveur qu'il connaît : la BASE.
 *  - L'état local est « à envoyer » (dirty) quand sa version diffère de la base : il a été modifié ici.
 *  - Une version reçue du serveur remplace l'état local s'il n'a rien à envoyer ; sinon les deux sont
 *    FUSIONNÉS à trois voies (base, local, serveur : voir domain/sync.ts) au lieu que l'un écrase l'autre.
 *  - Un envoi est une TRANSACTION : elle relit le serveur ; s'il a changé depuis la base, elle fusionne
 *    avant d'écrire (jamais d'écrasement à l'aveugle).
 *
 * Garde-fous :
 *  - un envoi sans réponse est abandonné au bout de `txTimeoutMs` (la réponse tardive arrivera comme
 *    une version du serveur) et réessayé après `retryMs` ;
 *  - une écoute coupée par une erreur est rétablie après `relistenMs`, avec une relecture ;
 *  - une version plus ancienne que la base (réponse arrivée en retard) est ignorée ;
 *  - au retour sur l'appli (réveil, réseau revenu), on relit le serveur tout de suite (`refresh`).
 *
 * Ce module ne connaît ni le DOM ni Firebase : il reçoit ses dépendances (ports), ce qui permet de le
 * tester avec des appareils et un serveur simulés (tests/application/sync-fuzz.test.ts).
 */
import type { AppState, Ms } from "../domain/types.ts";
import { carryLocalFlags, descendsFrom, mergeStates, sameVersion, versionId } from "../domain/sync.ts";
import { normalizeState } from "../domain/normalize.ts";
import { sameData } from "../domain/util.ts";

/** Ce que l'appli doit fournir pour parler au serveur (Firestore, base de l'artifact, ou simulation). */
export interface RemoteDocument {
  /** Écoute le document : `onData(données, vientDuServeur)` à chaque version ; `onError` si l'écoute s'arrête. */
  listen(onData: (raw: unknown, fromServer: boolean) => void, onError: (error: unknown) => void): () => void;
  /** Relit le document sur le serveur. */
  fetch(): Promise<unknown>;
  /** Relit le document puis, selon `decide(données)`, l'écrit — le tout sans écriture intercalée. */
  transact(decide: (raw: unknown) => Decision): Promise<Decision>;
}
export interface Decision {
  state: AppState;
  write: boolean;
}

/** Horloge et minuteries (remplaçables en test). */
export interface Scheduler {
  now(): Ms;
  setTimeout(fn: () => void, ms: number): unknown;
  clearTimeout(handle: unknown): void;
}

/** Le côté appli : l'état local, son enregistrement et l'affichage. */
export interface SyncHost {
  /** Auteur des versions écrites par cet appareil. */
  readonly writerId: string;
  getState(): AppState;
  /** Remplace l'état local par une version venue du serveur (ou fusionnée) : l'enregistre et l'affiche. */
  replaceState(next: AppState): void;
  /** `detail` : la cause d'un échec (code d'erreur du serveur), affichée à côté de l'état. */
  showStatus(status: SyncStatus, detail?: string): void;
  /** Listes pour lesquelles la version de l'autre appareil a été gardée. */
  showConflicts(listNames: string[]): void;
  /** Ce que la synchro retient d'une session à l'autre, par compte. */
  loadMemory(key: string): SyncMemory | null;
  saveMemory(key: string, memory: SyncMemory): void;
}

/** Une version de l'état : sa date et son auteur. */
export interface VersionKey {
  updatedAtMs: Ms;
  writer: string | null;
}

export interface SyncMemory {
  /** La dernière version du serveur connue de cet appareil. */
  base: AppState | null;
  /** Versions envoyées sans confirmation (voir `SyncEngine.unconfirmed`). */
  unconfirmed: VersionKey[];
  /** Leur contenu (la base à prendre si le serveur descend de l'une d'elles). */
  unconfirmedStates: AppState[];
}

export type SyncStatus = "local" | "connexion…" | "synchronisé" | "hors ligne" | "non synchronisé" | "lecture seule";

export interface SyncTimings {
  /** Regroupe les modifications rapprochées avant d'envoyer. */
  debounceMs: number;
  txTimeoutMs: number;
  retryMs: number;
  relistenMs: number;
}
export const DEFAULT_TIMINGS: SyncTimings = { debounceMs: 400, txTimeoutMs: 20000, retryMs: 15000, relistenMs: 5000 };

/** Erreur d'un envoi abandonné faute de réponse. */
const TIMEOUT = { code: "timeout" };

/** Cause lisible d'un échec : le code de Firebase (« invalid-argument », « permission-denied »…) ou le message. */
function errorDetail(e: unknown): string {
  const x = e as { code?: unknown; message?: unknown } | null;
  if (x && x === TIMEOUT) return "délai dépassé";
  const code = x && typeof x.code === "string" ? x.code : "";
  const message = x && typeof x.message === "string" ? x.message : String(e ?? "");
  return (code ? code + (message ? " : " : "") : "") + message.slice(0, 200);
}

export class SyncEngine {
  private remote: RemoteDocument | null = null;
  private key = "";
  private base: AppState | null = null;
  /** Une première version du serveur (ou du cache) est arrivée : on peut envoyer. */
  private ready = false;
  /** La dernière version reçue vient du serveur (pas du cache) depuis le dernier retour sur l'appli. */
  private fresh = false;
  private staleSinceMs: Ms;
  private sending = false;
  private sendAgain = false;
  /**
   * Versions envoyées dont on ne sait pas si elles ont été écrites (réponse perdue, délai dépassé,
   * appli fermée pendant l'envoi). Si le serveur montre l'une d'elles, c'est notre propre écriture :
   * un ancêtre de l'état local, pas une modification venue d'ailleurs (sinon, fausse « modification
   * simultanée », et le minuteur pouvait s'arrêter).
   */
  private unconfirmed: VersionKey[] = [];
  /** Contenu de ces versions (gardé tant que l'appli tourne) : la bonne base si le serveur en descend. */
  private unconfirmedStates = new Map<string, AppState>();
  /** Version du serveur reçue pendant un envoi : traitée juste après. */
  private deferred: { raw: unknown; fromServer: boolean } | null = null;
  private unlisten: (() => void) | null = null;
  private timers = { send: null as unknown, retry: null as unknown, relisten: null as unknown };

  private readonly host: SyncHost;
  private readonly clock: Scheduler;
  private readonly timings: SyncTimings;

  constructor(host: SyncHost, clock: Scheduler, timings: Partial<SyncTimings> = {}) {
    this.host = host;
    this.clock = clock;
    this.timings = { ...DEFAULT_TIMINGS, ...timings };
    this.staleSinceMs = clock.now();
  }

  // ------------------------------------------------------------------ état de la synchro
  get connected(): boolean {
    return this.remote !== null;
  }
  /** Les données sont-elles à jour (version reçue du serveur depuis le dernier retour sur l'appli) ? */
  get isFresh(): boolean {
    return this.connected && this.fresh;
  }
  /** Depuis quand l'appareil attend une version fraîche. */
  get staleSince(): Ms {
    return this.staleSinceMs;
  }
  /** L'état local a-t-il été modifié depuis la dernière version connue du serveur ? */
  get hasLocalChanges(): boolean {
    return this.connected && !sameVersion(this.host.getState(), this.base);
  }

  // ------------------------------------------------------------------ connexion
  /** Se connecte à un document ; `key` identifie le compte (la base enregistrée lui est propre). */
  connect(remote: RemoteDocument, key: string): void {
    this.disconnect();
    this.remote = remote;
    this.key = key;
    // première synchro de cet appareil avec ce compte : l'état local est supposé à jour. La base est
    // enregistrée tout de suite : si l'appli est relancée avant le premier envoi, les modifications
    // faites entre-temps restent « à envoyer » (sinon elles passaient pour déjà synchronisées et
    // étaient perdues à la synchro suivante).
    const memory = this.host.loadMemory(key);
    this.unconfirmed = memory ? memory.unconfirmed : [];
    for (const content of memory ? memory.unconfirmedStates : []) {
      if (this.unconfirmed.some((v) => sameVersion(v, content))) this.unconfirmedStates.set(versionId(content), content);
    }
    if (memory && memory.base) this.base = memory.base;
    else this.setBase(this.host.getState());
    this.ready = false;
    this.fresh = false;
    this.staleSinceMs = this.clock.now();
    this.host.showStatus("connexion…");
    this.listen();
  }

  disconnect(): void {
    for (const t of Object.values(this.timers)) this.clock.clearTimeout(t);
    if (this.unlisten) {
      try {
        this.unlisten();
      } catch {
        // déjà arrêtée
      }
    }
    this.unlisten = null;
    this.remote = null;
    this.ready = false;
    this.fresh = false;
    this.unconfirmed = [];
    this.unconfirmedStates.clear();
  }

  private listen(): void {
    const remote = this.remote;
    if (!remote) return;
    this.unlisten = remote.listen(
      (raw, fromServer) => {
        if (remote === this.remote) this.receive(raw, fromServer);
      },
      (e) => {
        if (remote !== this.remote) return;
        // l'écoute s'est arrêtée (Firestore ne la relance pas) : on la rétablit et on relit
        this.fresh = false;
        this.host.showStatus("hors ligne", errorDetail(e));
        this.clock.clearTimeout(this.timers.relisten);
        this.timers.relisten = this.clock.setTimeout(() => {
          if (remote !== this.remote) return;
          try {
            this.unlisten?.();
          } catch {
            // déjà arrêtée
          }
          this.listen();
          this.refresh();
        }, this.timings.relistenMs);
      },
    );
  }

  /** Plus à jour (retour sur l'appli, réveil, réseau revenu) : relit le serveur tout de suite. */
  refresh(): void {
    const remote = this.remote;
    if (!remote) return;
    this.fresh = false;
    this.staleSinceMs = this.clock.now();
    remote.fetch().then(
      (raw) => {
        if (remote === this.remote) this.receive(raw, true);
      },
      () => {
        // hors ligne : l'écoute prendra le relais
      },
    );
  }

  /** À appeler après chaque modification locale datée : elle sera envoyée (regroupée). */
  localChanged(delay = this.timings.debounceMs): void {
    if (!this.remote || !this.ready) return;
    this.clock.clearTimeout(this.timers.send);
    this.timers.send = this.clock.setTimeout(() => void this.send(), delay);
  }

  /**
   * Le réseau est coupé : l'appareil n'est plus à jour. Ses changements automatiques ne seront pas
   * datés (un autre appareil, lui à jour, les fait aussi) ; ceux de Florine, si.
   */
  offline(): void {
    this.fresh = false;
    this.staleSinceMs = this.clock.now();
  }

  /** Le réseau est revenu. */
  online(): void {
    this.refresh();
    if (this.hasLocalChanges) this.localChanged(0);
  }

  // ------------------------------------------------------------------ réception
  /** Une version du serveur arrive (écoute ou relecture). `fromServer` : pas une copie du cache. */
  private receive(raw: unknown, fromServer: boolean): void {
    if (!this.remote) return;
    if (this.sending) {
      // gardée pour après l'envoi ; si plusieurs arrivent (écoute et relecture), la plus récente
      if (!this.deferred || versionTime(raw) >= versionTime(this.deferred.raw)) this.deferred = { raw, fromServer: fromServer || this.deferred?.fromServer === true };
      return;
    }
    this.ready = true;
    if (fromServer) {
      this.fresh = true;
      this.host.showStatus("synchronisé");
    }
    if (!raw) {
      if (!fromServer) return; // le cache ne sait pas : on attend le serveur
      this.base = null; // document vide : l'état local y sera écrit
      if (this.host.getState().updatedAtMs > 0) this.localChanged(0);
      return;
    }
    const server = normalizeState(raw);
    const local = this.host.getState();
    const ours = this.unconfirmed.findIndex((v) => sameVersion(v, server));
    if (ours >= 0) {
      // notre propre envoi, finalement écrit : il devient la base (l'état local en descend)
      this.forgetUnconfirmedUpTo(ours);
      this.setBase(server);
      if (this.hasLocalChanges) this.localChanged(0);
      return;
    }
    this.adoptLandedWrite(server);
    if (sameVersion(server, this.base)) {
      // rien de neuf (ou l'écho de notre propre écriture)
      if (this.hasLocalChanges) this.localChanged(0);
      // Changements automatiques faits pendant que l'appareil n'était pas à jour (non datés, donc jamais
      // envoyés) : le serveur, frais, fait foi ; ils seront refaits, datés, si besoin.
      else if (fromServer && !sameData(withoutDeviceFields(local), withoutDeviceFields(server))) this.host.replaceState(carryLocalFlags(local, server));
      return;
    }
    // réponse arrivée en retard (relecture lancée avant un envoi) : plus ancienne que la base, ignorée
    if (this.base && server.updatedAtMs < this.base.updatedAtMs) {
      if (this.hasLocalChanges) this.localChanged(0);
      return;
    }
    if (!this.hasLocalChanges) this.host.replaceState(carryLocalFlags(local, server));
    else {
      const merged = mergeStates(local, server, this.base, this.clock.now(), this.host.writerId);
      this.host.replaceState(carryLocalFlags(local, merged.state));
      this.host.showConflicts(merged.conflicts);
    }
    this.setBase(server);
    if (this.hasLocalChanges) this.localChanged(0);
  }

  /**
   * Le serveur descend-il d'un de nos envois non confirmés ? Alors cet envoi a bien été écrit : il
   * devient la base (c'est l'ancêtre commun de l'état local et du serveur).
   */
  private adoptLandedWrite(server: AppState): void {
    const landed = this.landedWrite(server);
    if (!landed) return;
    this.forgetUnconfirmedUpTo(this.unconfirmed.findIndex((v) => sameVersion(v, landed)));
    this.setBase(landed);
  }

  /** Le plus récent de nos envois non confirmés dont le serveur descend (si on connaît son contenu). */
  private landedWrite(server: AppState): AppState | null {
    for (let i = this.unconfirmed.length - 1; i >= 0; i--) {
      const content = this.unconfirmedStates.get(versionId(this.unconfirmed[i]));
      if (content && descendsFrom(server, content)) return content;
    }
    return null;
  }

  private forgetUnconfirmedUpTo(index: number): void {
    for (const v of this.unconfirmed.slice(0, index + 1)) this.unconfirmedStates.delete(versionId(v));
    this.unconfirmed = this.unconfirmed.slice(index + 1);
  }

  private setBase(state: AppState | null): void {
    this.base = state;
    this.remember();
  }

  private remember(): void {
    const contents = this.unconfirmed.map((v) => this.unconfirmedStates.get(versionId(v))).filter((x): x is AppState => !!x);
    this.host.saveMemory(this.key, { base: this.base, unconfirmed: this.unconfirmed, unconfirmedStates: contents });
  }

  /** Oublie un envoi qui n'a pas pu être écrit (il n'a jamais atteint le serveur). */
  private forgetUnsent(sent: AppState): void {
    this.unconfirmed = this.unconfirmed.filter((v) => !sameVersion(v, sent));
    this.unconfirmedStates.delete(versionId(sent));
    this.remember();
  }

  // ------------------------------------------------------------------ envoi
  private async send(): Promise<void> {
    const remote = this.remote;
    if (!remote || !this.ready) return;
    if (this.sending) {
      this.sendAgain = true;
      return;
    }
    if (!this.hasLocalChanges) return;
    this.sending = true;
    this.clock.clearTimeout(this.timers.retry);
    const sent = this.host.getState();
    const known = this.base;
    const ancestors: Array<VersionKey | null> = [known, ...this.unconfirmed];
    // noté AVANT l'envoi : si l'appli est fermée pendant, on reconnaîtra quand même notre écriture
    const isNew = !this.unconfirmed.some((v) => sameVersion(v, sent));
    if (isNew) this.unconfirmed = [...this.unconfirmed, { updatedAtMs: sent.updatedAtMs, writer: sent.writer }].slice(-20);
    this.unconfirmedStates.set(versionId(sent), sent);
    this.remember();
    let conflicts: string[] = [];
    let result: Decision | null = null;
    // le serveur a-t-il été lu (l'écriture a pu avoir lieu) ? l'envoi a-t-il été abandonné ?
    let reached = false, abandoned = false;
    const startedAt = this.clock.now();
    let readAfterMs = 0;
    try {
      result = await this.withTimeout(
        remote.transact((raw) => {
          // abandonné (délai dépassé) : ne plus rien écrire, pour qu'un envoi oublié ne puisse pas arriver plus tard
          if (abandoned) return { state: sent, write: false };
          if (!reached) readAfterMs = this.clock.now() - startedAt;
          reached = true;
          conflicts = [];
          const server = raw ? normalizeState(raw) : null;
          // le serveur n'a rien de plus que ce dont l'état local descend : on écrit tel quel
          if (!server || ancestors.some((v) => sameVersion(server, v))) return { state: sent, write: true };
          // ancêtre commun : un de nos envois précédents s'il a bien été écrit, sinon la base
          const merged = mergeStates(sent, server, this.landedWrite(server) ?? known, this.clock.now(), this.host.writerId);
          conflicts = merged.conflicts;
          return { state: merged.state, write: !sameVersion(merged.state, server) };
        }),
      );
    } catch (e) {
      abandoned = true;
      // jamais arrivé jusqu'au serveur (hors ligne) : rien n'a pu être écrit, ce n'est plus un envoi en suspens
      if (!reached && isNew) this.forgetUnsent(sent);
      if (remote === this.remote) {
        this.fresh = false;
        const code = (e as { code?: string })?.code;
        // délai dépassé : savoir si le serveur a été lu (écriture lente) ou jamais joint (connexion bloquée)
        const detail = e === TIMEOUT
          ? reached ? `délai dépassé : serveur lu en ${Math.round(readAfterMs / 1000)} s, l'écriture n'a pas répondu` : "délai dépassé : le serveur n'a jamais répondu à la lecture"
          : errorDetail(e);
        this.host.showStatus(code === "invalid_argument" ? "lecture seule" : "non synchronisé", detail);
        this.timers.retry = this.clock.setTimeout(() => {
          if (this.hasLocalChanges) this.localChanged(0);
        }, this.timings.retryMs);
      }
    }
    this.sending = false;
    if (result && remote === this.remote) {
      this.host.showStatus("synchronisé");
      const written = result.state;
      this.unconfirmed = [];
      this.unconfirmedStates.clear();
      this.setBase(written);
      if (written !== sent) {
        // modifié encore pendant l'envoi : ces changements-là sont refusionnés par-dessus
        const now = this.host.getState();
        const next = now === sent ? written : mergeStates(now, written, sent, this.clock.now(), this.host.writerId).state;
        this.host.replaceState(carryLocalFlags(now, next));
      }
      this.host.showConflicts(conflicts);
    }
    const deferred = this.deferred;
    this.deferred = null;
    if (deferred) this.receive(deferred.raw, deferred.fromServer);
    if (this.sendAgain) {
      this.sendAgain = false;
      if (result) this.localChanged(0);
    } else if (result && this.hasLocalChanges) this.localChanged(0);
  }

  private withTimeout<T>(p: Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      const t = this.clock.setTimeout(() => reject(TIMEOUT), this.timings.txTimeoutMs);
      p.then(
        (v) => {
          this.clock.clearTimeout(t);
          resolve(v);
        },
        (e) => {
          this.clock.clearTimeout(t);
          reject(e);
        },
      );
    });
  }
}

/** Date de version de données brutes du serveur (0 si absente). */
const versionTime = (raw: unknown): number => Number((raw as { updatedAtMs?: unknown } | null)?.updatedAtMs) || 0;

/** Champs propres à l'appareil (signal de fin déjà donné ici), qui ne comptent pas comme une différence de contenu. */
const withoutDeviceFields = (s: AppState) => ({ ...s, lists: s.lists.map((l) => ({ ...l, alertedTaskId: null })) });
