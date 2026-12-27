/**
 * Simulation de plusieurs appareils et d'un serveur, pour tester la synchronisation (SyncEngine + Store)
 * dans des situations difficiles à reproduire à la main : réseau lent, réponses perdues, appareils hors
 * ligne ou en veille, horloges décalées, écoute coupée, modifications simultanées.
 *
 * Tout est déterministe (graine) : un échec se rejoue à l'identique.
 */
import * as C from "../../src/domain/index.ts";
import type { AppState } from "../../src/domain/index.ts";
import { Store } from "../../src/application/store.ts";
import { SyncEngine } from "../../src/application/sync-engine.ts";
import type { Decision, RemoteDocument, Scheduler, SyncHost, SyncMemory } from "../../src/application/sync-engine.ts";

export type Rand = () => number;
export function random(seed: number): Rand {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const pick = <T>(r: Rand, arr: readonly T[]): T => arr[Math.floor(r() * arr.length)];

// ---------------------------------------------------------------- temps simulé
interface Event {
  at: number;
  seq: number;
  fn: () => void;
  cancelled: boolean;
}

export class Simulation {
  time = Date.UTC(2026, 10, 17, 8, 0, 0);
  private queue: Event[] = [];
  private seq = 0;

  schedule(delay: number, fn: () => void): Event {
    const ev = { at: this.time + Math.max(0, delay), seq: this.seq++, fn, cancelled: false };
    this.queue.push(ev);
    return ev;
  }

  /**
   * Avance jusqu'à `until`, en exécutant les événements dans l'ordre. Après chaque événement, les
   * promesses résolues sont traitées (comme le navigateur le fait entre deux tâches).
   */
  async runUntil(until: number): Promise<void> {
    for (;;) {
      this.queue = this.queue.filter((e) => !e.cancelled);
      if (!this.queue.length) break;
      let next = this.queue[0];
      for (const e of this.queue) if (e.at < next.at || (e.at === next.at && e.seq < next.seq)) next = e;
      if (next.at > until) break;
      this.queue.splice(this.queue.indexOf(next), 1);
      this.time = next.at;
      next.fn();
      await drainMicrotasks();
    }
    this.time = Math.max(this.time, until);
  }

  /** Exécute tout ce qui reste (minuteries comprises) ; false si ça ne s'arrête pas avant `limitMs`. */
  async runUntilIdle(limitMs: number): Promise<boolean> {
    await this.runUntil(this.time + limitMs);
    return this.queue.every((e) => e.cancelled);
  }
}

async function drainMicrotasks(): Promise<void> {
  for (let i = 0; i < 40; i++) await Promise.resolve();
}

// ---------------------------------------------------------------- serveur
interface Subscription {
  device: Device;
  onData: (raw: unknown, fromServer: boolean) => void;
  onError: (e: unknown) => void;
  active: boolean;
  lastDeliveryAt: number;
}

export class Server {
  raw: string | null = null;
  writes = 0;
  readonly subs = new Set<Subscription>();

  get state(): AppState | null {
    return this.raw ? C.normalizeState(JSON.parse(this.raw)) : null;
  }

  write(state: AppState): void {
    this.raw = JSON.stringify(state);
    this.writes++;
    for (const sub of this.subs) sub.device.deliver(sub, this.raw);
  }
}

// ---------------------------------------------------------------- réseau d'un appareil
export interface NetworkProfile {
  /** Latence aller (ms) : min + au hasard jusqu'à `jitter`. */
  latency: number;
  jitter: number;
  /** Probabilité qu'une réponse d'envoi se perde (l'écriture, elle, a eu lieu). */
  lostReply: number;
  /** Probabilité que l'écoute s'arrête sur une erreur à une livraison. */
  listenError: number;
}

export class Device {
  online = true;
  foreground = true;
  readonly store: Store;
  readonly sync: SyncEngine;
  conflicts = 0;
  /** Dernière version reçue (le cache local de Firestore). */
  private cache: string | null = null;
  private memory = new Map<string, SyncMemory>();
  private tickEvent: Event | null = null;

  readonly name: string;
  readonly skewMs: number;
  private readonly sim: Simulation;
  private readonly server: Server;
  private readonly r: Rand;
  /** Réseau de l'appareil (modifiable en cours de test). */
  net: NetworkProfile;

  constructor(name: string, sim: Simulation, server: Server, r: Rand, skewMs: number, net: NetworkProfile, initial: AppState) {
    this.name = name;
    this.sim = sim;
    this.server = server;
    this.r = r;
    this.skewMs = skewMs;
    this.net = net;
    const clock: Scheduler = {
      now: () => this.sim.time + this.skewMs,
      setTimeout: (fn, ms) => this.sim.schedule(ms, fn),
      clearTimeout: (h) => {
        if (h) (h as Event).cancelled = true;
      },
    };
    this.store = new Store(initial, { now: clock.now, deviceId: name, writerId: name + "-session", toLocalMs: () => null, save: () => {} });
    const host: SyncHost = {
      writerId: name + "-session",
      getState: () => this.store.state,
      replaceState: (s) => this.store.replaceFromSync(s),
      showStatus: () => {},
      showConflicts: (names) => {
        this.conflicts += names.length;
      },
      loadMemory: (key) => this.memory.get(key) ?? null,
      saveMemory: (key, memory) => {
        this.memory.set(key, JSON.parse(JSON.stringify(memory)));
      },
    };
    this.sync = new SyncEngine(host, clock);
    this.store.attachSync(this.sync);
  }

  get now(): number {
    return this.sim.time + this.skewMs;
  }

  private delay(): number {
    return this.net.latency + Math.floor(this.r() * this.net.jitter);
  }

  connect(): void {
    this.sync.connect(this.remote(), "compte");
  }

  /** Un document distant vu depuis cet appareil. */
  private remote(): RemoteDocument {
    return {
      listen: (onData, onError) => {
        const sub: Subscription = { device: this, onData, onError, active: true, lastDeliveryAt: 0 };
        this.server.subs.add(sub);
        // Firestore livre d'abord sa copie locale, puis la version du serveur
        if (this.cache) {
          const cached = this.cache;
          this.sim.schedule(0, () => sub.active && onData(JSON.parse(cached), false));
        }
        if (this.online) this.deliver(sub, this.server.raw);
        else sub.lastDeliveryAt = -1; // livrée au retour du réseau
        return () => {
          sub.active = false;
          this.server.subs.delete(sub);
        };
      },
      fetch: () =>
        new Promise((resolve, reject) => {
          if (!this.online) {
            this.sim.schedule(this.delay(), () => reject(new Error("hors ligne")));
            return;
          }
          this.sim.schedule(this.delay(), () => {
            const raw = this.server.raw;
            this.sim.schedule(this.delay(), () => (this.online ? resolve(raw ? JSON.parse(raw) : null) : reject(new Error("hors ligne"))));
          });
        }),
      transact: (decide) =>
        new Promise<Decision>((resolve, reject) => {
          if (!this.online) {
            // hors ligne : échec ou attente sans fin (le garde-fou du moteur abandonne)
            if (this.r() < 0.5) this.sim.schedule(this.delay(), () => reject(new Error("hors ligne")));
            return;
          }
          this.sim.schedule(this.delay(), () => {
            const decision = decide(this.server.raw ? JSON.parse(this.server.raw) : null);
            // comme Firestore : un document de plus de 1 Mio est refusé
            if (decision.write && new TextEncoder().encode(JSON.stringify(decision.state)).length > 1048576) {
              this.sim.schedule(this.delay(), () => reject(Object.assign(new Error("document trop gros"), { code: "invalid-argument" })));
              return;
            }
            if (decision.write) this.server.write(JSON.parse(JSON.stringify(decision.state)));
            if (this.r() < this.net.lostReply) return; // réponse perdue
            this.sim.schedule(this.delay(), () => resolve(decision));
          });
        }),
    };
  }

  /** Livraison d'une version du serveur à une écoute de cet appareil (dans l'ordre). */
  deliver(sub: Subscription, raw: string | null): void {
    if (!this.online) {
      sub.lastDeliveryAt = -1;
      return;
    }
    const at = Math.max(sub.lastDeliveryAt, this.sim.time + this.delay());
    sub.lastDeliveryAt = at;
    this.sim.schedule(at - this.sim.time, () => {
      if (!sub.active) return;
      if (!this.online) {
        sub.lastDeliveryAt = -1;
        return;
      }
      if (this.r() < this.net.listenError) {
        sub.active = false;
        this.server.subs.delete(sub);
        sub.onError(new Error("écoute coupée"));
        return;
      }
      this.cache = raw;
      sub.onData(raw ? JSON.parse(raw) : null, true);
    });
  }

  setOnline(on: boolean): void {
    if (on === this.online) return;
    this.online = on;
    if (!on) this.sync.offline();
    else {
      for (const sub of this.server.subs) if (sub.device === this && sub.lastDeliveryAt === -1) this.deliver(sub, this.server.raw);
      this.sync.online();
    }
  }

  setForeground(on: boolean): void {
    if (on === this.foreground) return;
    this.foreground = on;
    if (on) {
      this.sync.refresh();
      this.startTicking();
    } else this.stopTicking();
  }

  /** Comme l'appli au premier plan : chaque seconde, passage automatique et fin du temps. */
  startTicking(): void {
    this.stopTicking();
    const tick = () => {
      const s = this.store.state;
      const advanced = C.advanceTimeUp(s, this.now);
      if (advanced.completed.length) this.store.commit(advanced.state, { auto: true });
      else {
        const up = C.checkTimeUp(s, this.now);
        if (up.fired.length) this.store.commit(up.state, { auto: true });
      }
      this.tickEvent = this.sim.schedule(1000, tick);
    };
    this.tickEvent = this.sim.schedule(1000, tick);
  }

  stopTicking(): void {
    if (this.tickEvent) this.tickEvent.cancelled = true;
    this.tickEvent = null;
  }
}
