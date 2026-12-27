/**
 * Synchronisation entre appareils : propriétés vérifiées sur des centaines de scénarios au hasard
 * (2 à 3 appareils, réseau lent ou coupé, réponses perdues, mise en veille, horloges décalées,
 * redémarrage de l'appli, modifications simultanées, passage automatique des tâches).
 *
 * Une fois le réseau revenu et tout livré :
 *  S1  tous les appareils affichent la même chose que le serveur (convergence), sans rien à envoyer ;
 *  S2  une tâche terminée ou supprimée ne revient jamais dans une liste ;
 *  S3  aucune tâche créée n'est perdue (elle est dans une liste, « Plus tard », les terminées ou le journal) ;
 *  S4  pas de doublon ; la tâche en cours existe et est en tête de sa liste ;
 *  S5  sans modification simultanée d'une même liste, aucun conflit n'est signalé.
 */
import { spec, expect } from "../testkit.ts";
import * as C from "../../src/domain/index.ts";
import type { AppState } from "../../src/domain/index.ts";
import { Device, Server, Simulation, pick, random } from "./sync-sim.ts";
import type { NetworkProfile, Rand } from "./sync-sim.ts";

const SECOND = 1000, MINUTE = 60000;

/** État de départ commun : deux listes, une tâche en cours, passage automatique activé. */
function initialState(now: number): AppState {
  let s = C.createState();
  s = C.updateSettings(s, { autoAdvance: true });
  for (const [title, minutes] of [["Mails", 2], ["Rapport", 3], ["Appel", 1]] as const) s = C.addTask(s, s.currentListId, { title, minutes });
  s = C.createList(s, "Maison");
  for (const [title, minutes] of [["Linge", 2], ["Courses", 4]] as const) s = C.addTask(s, s.currentListId, { title, minutes });
  s = C.setCurrentList(s, s.lists[0].id);
  s = C.startTask(s, s.lists[0].id, null, now);
  return C.commitStamp(C.createState(), s, now, "init");
}

/** Ce que Florine fait, et ce que ça doit garantir. */
interface Ledger {
  created: Set<string>;
  /** Terminées ou supprimées par une action explicite. */
  removed: Set<string>;
  /** Listes touchées par chaque appareil depuis la dernière synchro (pour S5). */
  concurrentEdits: boolean;
}

type UserAction = (s: AppState, now: number, r: Rand, ledger: Ledger) => AppState;
const anyTask = (s: AppState, r: Rand) => {
  const all = s.lists.flatMap((l) => l.tasks.map((t) => ({ list: l, task: t })));
  return all.length ? pick(r, all) : null;
};
const ACTIONS: Record<string, UserAction> = {
  add: (s, _now, r, ledger) => {
    const list = pick(r, s.lists);
    const next = C.addTask(s, list.id, { title: "Nouvelle " + Math.floor(r() * 1000), minutes: pick(r, [1, 2, 5]) });
    const added = C.getList(next, list.id)!.tasks.find((t) => !list.tasks.some((x) => x.id === t.id));
    if (added) ledger.created.add(added.id);
    return next;
  },
  complete: (s, now, r, ledger) => {
    const list = pick(r, s.lists);
    if (!list.active) return s;
    ledger.removed.add(list.active.taskId);
    return C.completeTask(s, list.id, now);
  },
  toggle: (s, now, r) => C.toggleTimer(s, pick(r, s.lists).id, now),
  remove: (s, now, r, ledger) => {
    const x = anyTask(s, r);
    if (!x) return s;
    ledger.removed.add(x.task.id);
    return C.deleteTask(s, x.task.id, now);
  },
  rename: (s, _now, r) => {
    const x = anyTask(s, r);
    return x ? C.updateTask(s, x.task.id, { title: x.task.title + "!" }) : s;
  },
  reorder: (s, _now, r) => {
    const x = anyTask(s, r);
    return x ? C.moveTask(s, x.task.id, pick(r, [-1, 1])) : s;
  },
  later: (s, now, r) => {
    const x = anyTask(s, r);
    return x ? C.moveToLater(s, x.task.id, now) : s;
  },
  backFromLater: (s, _now, r) => (s.later.length ? C.reactivateLater(s, pick(r, s.later).id, pick(r, s.lists).id) : s),
  skip: (s, now, r) => C.skipTask(s, pick(r, s.lists).id, now),
  switchList: (s, _now, r) => C.setCurrentList(s, pick(r, s.lists).id),
  minutes: (s, _now, r) => {
    const x = anyTask(s, r);
    return x ? C.updateTask(s, x.task.id, { minutes: pick(r, [1, 3, 10]) }) : s;
  },
  openList: (s, _now, r) => C.setCurrentList(s, pick(r, s.lists).id),
  newList: (s, _now, r) => (s.lists.length < 4 ? C.createList(s, "Liste " + Math.floor(r() * 100)) : s),
  dropList: (s, now, r) => (s.lists.length > 1 && r() < 0.3 ? C.deleteList(s, pick(r, s.lists.slice(1)).id, now) : s),
  settings: (s, _now, r) => C.updateSettings(s, { accent: pick(r, ["blue", "green", "red"]), sound: r() < 0.5 }),
};
const ACTION_NAMES = Object.keys(ACTIONS);

export interface ScenarioOptions {
  devices: number;
  steps: number;
  /** Modifications simultanées possibles (sinon, un seul appareil agit entre deux synchros complètes). */
  concurrent: boolean;
  trace?: (msg: string) => void;
  /** Pour examiner un scénario, étape par étape et à la fin. */
  onStep?: (step: number, devices: Device[], server: Server) => void;
  onEnd?: (devices: Device[], server: Server) => void;
}

const content = (s: AppState) => ({
  ...s,
  updatedAtMs: 0,
  writer: null,
  lists: s.lists.map((l) => ({ ...l, alertedTaskId: null })),
});

export async function syncScenario(seed: number, opts: ScenarioOptions): Promise<string[]> {
  const r = random(seed);
  const sim = new Simulation();
  const server = new Server();
  const start = initialState(sim.time);
  server.write(start);
  const ledger: Ledger = { created: new Set(start.lists.flatMap((l) => l.tasks.map((t) => t.id))), removed: new Set(), concurrentEdits: false };
  const net = (): NetworkProfile => ({ latency: 20 + Math.floor(r() * 200), jitter: Math.floor(r() * 800), lostReply: r() < 0.3 ? 0.15 : 0, listenError: r() < 0.3 ? 0.03 : 0 });
  const devices = Array.from({ length: opts.devices }, (_, i) => new Device(["téléphone", "ordinateur", "tablette"][i], sim, server, r, Math.round((r() - 0.5) * 2 * (r() < 0.5 ? 5 * SECOND : 3 * MINUTE)), net(), start));
  for (const d of devices) {
    d.connect();
    d.startTicking();
  }
  const trace = opts.trace ?? (() => {});
  let actor = devices[0];
  if (!opts.concurrent) for (const other of devices.slice(1)) other.setForeground(false);
  for (let step = 0; step < opts.steps; step++) {
    await sim.runUntil(sim.time + Math.floor(r() * (r() < 0.2 ? 90 * SECOND : 3 * SECOND)));
    const roll = r();
    const d = opts.concurrent ? pick(r, devices) : actor;
    if (roll < 0.08) {
      d.setOnline(!d.online);
      trace(`${step} ${d.name} ${d.online ? "en ligne" : "hors ligne"}`);
    } else if (roll < 0.14) {
      d.setForeground(!d.foreground);
      trace(`${step} ${d.name} ${d.foreground ? "premier plan" : "en veille"}`);
    } else if (roll < 0.16) {
      // l'appli est relancée : l'écoute repart de zéro (l'état local et la base sont gardés)
      d.connect();
      trace(`${step} ${d.name} relancée`);
    } else if (roll < 0.19) {
      // le connecteur (Claude) ajoute une tâche : lecture, modification, écriture d'un coup
      const cur = server.state!;
      const list = pick(r, cur.lists);
      const next = C.addTask(cur, list.id, { title: "Par Claude", minutes: 5 });
      const added = C.getList(next, list.id)!.tasks.find((t) => !list.tasks.some((x) => x.id === t.id));
      if (added) ledger.created.add(added.id);
      server.write(C.commitStamp(cur, next, sim.time, "claude"));
      trace(`${step} connecteur ajoute`);
    } else if (!opts.concurrent && roll < 0.22) {
      // un autre appareil prend la main, une fois tout synchronisé
      await quiesce(sim, devices);
      actor = pick(r, devices);
      // les autres appareils passent en veille (pas de passage automatique en parallèle)
      for (const other of devices) if (other !== actor) other.setForeground(false);
      trace(`${step} → ${actor.name}`);
    } else {
      const name = pick(r, ACTION_NAMES);
      const changed = d.store.commit(ACTIONS[name](d.store.state, d.now, r, ledger));
      trace(`${step} ${d.name} ${name}${changed ? "" : " (rien)"}`);
    }
    opts.onStep?.(step, devices, server);
  }
  const idle = await quiesce(sim, devices);
  opts.onEnd?.(devices, server);

  const failures: string[] = [];
  const fail = (msg: string) => failures.push(`graine ${seed} : ${msg}`);
  if (!idle) fail("la synchro ne s'arrête jamais");
  const final = server.state!;
  for (const d of devices) {
    if (d.sync.hasLocalChanges) fail(`S1 ${d.name} a encore des modifications à envoyer`);
    if (!C.sameData(content(d.store.state), content(final))) fail(`S1 ${d.name} ne montre pas la version du serveur`);
  }
  const inLists = final.lists.flatMap((l) => l.tasks.map((t) => t.id));
  const placed = [...inLists, ...final.later.map((t) => t.id)];
  for (const id of ledger.removed) if (placed.includes(id)) fail(`S2 la tâche ${id} est revenue`);
  const everywhere = new Set([...placed, ...final.done.map((t) => t.id), ...final.trash.map((t) => t.id)]);
  for (const id of ledger.created) if (!everywhere.has(id)) fail(`S3 la tâche ${id} a disparu`);
  if (new Set(placed).size !== placed.length) fail("S4 tâche en double");
  if (new Set(final.done.map((t) => t.id)).size !== final.done.length) fail("S4 terminée en double");
  for (const l of final.lists) if (l.active && l.tasks[0]?.id !== l.active.taskId) fail(`S4 tâche en cours pas en tête dans ${l.name}`);
  if (!opts.concurrent) for (const d of devices) if (d.conflicts) fail(`S5 ${d.name} a signalé ${d.conflicts} conflit(s) sans modification simultanée`);
  return failures;
}

/** Réseau revenu, appareils au premier plan, plus d'action : on laisse tout se livrer. */
async function quiesce(sim: Simulation, devices: Device[]): Promise<boolean> {
  for (const d of devices) d.stopTicking();
  for (const d of devices) {
    d.setOnline(true);
    if (!d.foreground) d.setForeground(true);
    d.stopTicking();
    d.sync.refresh();
  }
  const idle = await sim.runUntilIdle(30 * MINUTE);
  for (const d of devices) d.startTicking();
  return idle;
}

const SCENARIOS = 150;

spec("G2", `synchro : ${SCENARIOS} scénarios au hasard à 2 ou 3 appareils, un seul qui agit à la fois (S1–S5)`, async () => {
  const failures: string[] = [];
  for (let seed = 1; seed <= SCENARIOS && failures.length < 6; seed++) failures.push(...(await syncScenario(seed, { devices: 2 + (seed % 2), steps: 40, concurrent: false })));
  expect(failures).toEqual([]);
});

spec("G7", `synchro : ${SCENARIOS} scénarios au hasard avec modifications simultanées (S1–S4)`, async () => {
  const failures: string[] = [];
  for (let seed = 1001; seed <= 1000 + SCENARIOS && failures.length < 6; seed++) failures.push(...(await syncScenario(seed, { devices: 2 + (seed % 2), steps: 40, concurrent: true })));
  expect(failures).toEqual([]);
});
