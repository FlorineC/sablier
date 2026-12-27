/**
 * Le magasin : l'état de l'appli sur cet appareil et le point d'entrée UNIQUE de toute modification.
 *
 * Chaque modification passe par `commit`, qui applique les règles communes :
 *  1. l'appareil qui lance un minuteur est noté (alarmes « seulement pour mes tâches ») ;
 *  2. les heures prévues (« HH:MM ») reçoivent leur instant, au jour de la liste ;
 *  3. une tâche en pause sous une heure limite garde son temps affiché (domain/timer.ts) ;
 *  4. la modification est DATÉE (version strictement plus récente que celle dont elle part), enregistrée
 *     sur l'appareil puis envoyée au serveur.
 * Les règles 2 à 4 sont `finalizeChange`, partagée avec le connecteur.
 *
 * Exception : un changement AUTOMATIQUE (passage à la tâche suivante quand le temps est écoulé…) fait
 * pendant que l'appareil n'est pas à jour n'est pas daté : il ne doit pas passer pour plus récent que
 * ce que le serveur sait déjà. Il sera refait, daté, une fois l'appareil à jour.
 */
import type { AppState, HHMM, IsoDate, Ms } from "../domain/types.ts";
import { anchorPlanned } from "../domain/schedule.ts";
import { markNewStarts } from "../domain/timer.ts";
import { commitStamp } from "../domain/sync.ts";
import { compactHistory } from "../domain/history.ts";
import type { SyncEngine } from "./sync-engine.ts";

/**
 * Les règles appliquées à TOUTE modification, dans l'appli comme dans le connecteur (Claude) :
 * heures prévues ancrées au jour de la liste, historique gardé sous la taille permise par le serveur,
 * nouvelle version datée après celle dont elle part.
 */
export function finalizeChange(prev: AppState, next: AppState, { now, writer, toLocalMs }: { now: Ms; writer: string; toLocalMs: StoreDeps["toLocalMs"] }): AppState {
  return commitStamp(prev, compactHistory(anchorPlanned(next, toLocalMs), now), now, writer);
}

export interface CommitOptions {
  /** Changement automatique (minuteur), pas une action de Florine. */
  auto?: boolean;
}

export interface StoreDeps {
  now(): Ms;
  /** Appareil (persistant) : qui a lancé un minuteur. */
  deviceId: string;
  /** Auteur des versions (une session de l'appli). */
  writerId: string;
  /** « HH:MM » du jour `date` (ou du jour même) → instant, dans le fuseau de l'appareil. */
  toLocalMs(date: IsoDate | null, hhmm: HHMM): Ms | null;
  save(state: AppState): void;
}

export type ChangeSource = "local" | "sync";
type Listener = (state: AppState, source: ChangeSource) => void;

export class Store {
  private current: AppState;
  private readonly listeners = new Set<Listener>();
  private sync: SyncEngine | null = null;
  private readonly deps: StoreDeps;

  constructor(initial: AppState, deps: StoreDeps) {
    this.current = initial;
    this.deps = deps;
  }

  get state(): AppState {
    return this.current;
  }

  /** Branche la synchronisation (les modifications datées lui sont signalées). */
  attachSync(sync: SyncEngine): void {
    this.sync = sync;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Applique une modification ; renvoie false s'il n'y avait rien à changer. */
  commit(next: AppState, { auto = false }: CommitOptions = {}): boolean {
    if (!next || next === this.current) return false;
    const now = this.deps.now();
    if (!auto) next = markNewStarts(this.current, next, this.deps.deviceId);
    if (auto && !(this.sync && this.sync.isFresh)) {
      // pas daté : il ne doit pas passer pour plus récent que ce que le serveur sait déjà
      this.set(compactHistory(anchorPlanned(next, this.deps.toLocalMs), now), "local");
      return true;
    }
    this.set(finalizeChange(this.current, next, { now, writer: this.deps.writerId, toLocalMs: this.deps.toLocalMs }), "local");
    this.sync?.localChanged();
    return true;
  }

  /** Remplace l'état par une version venue du serveur (utilisé par la synchronisation). */
  replaceFromSync(next: AppState): void {
    if (next !== this.current) this.set(next, "sync");
  }

  private set(next: AppState, source: ChangeSource): void {
    this.current = next;
    this.deps.save(next);
    for (const l of this.listeners) l(next, source);
  }
}
