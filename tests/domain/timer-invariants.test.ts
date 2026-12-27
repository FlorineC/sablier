/**
 * Minuteur et estimations : propriétés vérifiées sur des milliers de situations tirées au hasard
 * (listes, durées, temps déjà passé, fins voulues, jalons, rendez-vous, actions et attentes à la
 * milliseconde près). Chaque échec donne la graine et l'étape pour le rejouer.
 *
 *  I1  mettre en pause ou reprendre ne fait bouger aucun temps affiché ni aucune heure de fin ;
 *  I2  en pause, le temps affiché de la tâche en cours ne bouge pas, sauf sous une heure limite qui la
 *      raccourcit : il baisse alors (au prorata), jamais plus vite que l'heure qui passe ;
 *  I3  en marche, il décompte à vitesse normale (une seconde par seconde) ;
 *  I4  en marche, les heures de fin estimées ne bougent pas (tant que rien ne dépasse) ;
 *  I5  un tronçon raccourci finit exactement à son échéance ; un tronçon à l'heure ne la dépasse jamais ;
 *  I6  pause et reprise ne changent pas les durées prévues ;
 *  I7  le planning est cohérent : la tâche en cours en tête, créneaux dans l'ordre, rien de négatif
 *      dans la file ;
 *  I8  passage automatique : la suivante démarre à l'instant exact où le temps de la précédente finit.
 */
import { spec, expect } from "../testkit.ts";
import * as C from "../../src/domain/index.ts";
import type { AppState, Plan } from "../../src/domain/index.ts";
import { T0 } from "./helpers.ts";

/** Générateur pseudo-aléatoire reproductible (mulberry32). */
function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Rand = () => number;
const pick = <T>(r: Rand, arr: readonly T[]): T => arr[Math.floor(r() * arr.length)];
const chance = (r: Rand, p: number) => r() < p;
const MIN = 60000;

/** Une liste au hasard : 1 à 6 tâches, temps déjà passé, fin voulue, jalon, rendez-vous. */
function randomState(r: Rand, now: number): AppState {
  const n = 1 + Math.floor(r() * 6);
  const tasks = Array.from({ length: n }, (_, i) => {
    const minutes = pick(r, [1, 2, 5, 10, 15, 20, 25, 30, 45, 60, 90]);
    const t: Record<string, unknown> = { id: "t" + i, title: "Tâche " + i, emoji: "📌", minutes, spentSec: chance(r, 0.3) ? Math.floor(r() * minutes * 72) : 0 };
    if (i > 0 && chance(r, 0.25)) {
      const at = now + Math.round((5 + r() * 180) * MIN);
      t.plannedStart = C.fmtClock(at);
      t.plannedStartMs = at;
    }
    if (chance(r, 0.2)) t.finishByMs = now + Math.round((5 + r() * 200) * MIN);
    return t;
  });
  const list: Record<string, unknown> = { id: "main", name: "Ma liste", tasks };
  if (chance(r, 0.5)) list.finishByMs = now + Math.round((5 + r() * 300) * MIN);
  const s = C.normalizeState({ lists: [list], settings: { autoAdvance: chance(r, 0.5) } });
  return chance(r, 0.7) ? C.startTask(s, "main", null, now) : s;
}

interface Snapshot {
  shown: Record<string, number>;
  ends: Record<string, number>;
  plan: Plan;
  running: boolean;
  activeId: string | null;
  minutes: Record<string, number>;
}

function snapshot(s: AppState, now: number): Snapshot {
  const l = C.getList(s, "main")!;
  const p = C.plan(s, "main", now);
  const shown: Record<string, number> = {}, ends: Record<string, number> = {}, minutes: Record<string, number> = {};
  for (const x of p.tasks) {
    shown[x.taskId] = C.shownSec(x.adjustedSec);
    ends[x.taskId] = x.endAtMs;
  }
  for (const t of l.tasks) minutes[t.id] = t.minutes;
  return { shown, ends, plan: p, running: C.isRunning(s, "main"), activeId: l.active ? l.active.taskId : null, minutes };
}

const anyLate = (p: Plan) => p.segments.some((g) => g.late);
/** Le tronçon de la tâche en cours (le premier) est-il en retard ? */
const headLate = (p: Plan) => p.segments.length > 0 && p.segments[0].late;
/** La tâche est-elle raccourcie par une heure limite ? */
const squeezed = (p: Plan, id: string) => p.tasks.some((x) => x.taskId === id && x.factor < 1);

/** Vérifications valables à tout instant (I5, I7). */
function checkPlan(s: AppState, now: number, fail: (msg: string) => void): void {
  const l = C.getList(s, "main")!;
  const p = C.plan(s, "main", now);
  if (l.active && l.tasks[0].id !== l.active.taskId) fail("I7 la tâche en cours n'est pas en tête");
  p.tasks.forEach((x, i) => {
    if (x.taskId !== l.active?.taskId && x.adjustedSec < -1e-9) fail(`I7 temps négatif dans la file (${x.taskId} : ${x.adjustedSec})`);
    if (x.endAtMs < x.startAtMs) fail(`I7 créneau à l'envers (${x.taskId})`);
    if (i > 0 && x.startAtMs < p.tasks[i - 1].endAtMs - 1) fail(`I7 créneaux qui se chevauchent (${x.taskId})`);
    if (!Number.isInteger(C.effectiveRemainingSec(s, x.taskId, now))) fail("I7 temps affiché non entier");
  });
  for (const g of p.segments) {
    const last = p.tasks[g.endIndex];
    if (g.late) continue;
    if (last.endAtMs > g.deadlineAtMs + 2) fail(`I5 tronçon à l'heure qui finit après son échéance (${last.endAtMs - g.deadlineAtMs} ms)`);
    if (g.factor < 1 && Math.abs(last.endAtMs - g.deadlineAtMs) > 2) fail(`I5 tronçon raccourci qui ne finit pas à son échéance (${last.endAtMs - g.deadlineAtMs} ms)`);
  }
}

type Action = "wait" | "toggle" | "adjust" | "setShown" | "complete" | "skip" | "add" | "startOther" | "editMinutes";
const ACTIONS: Action[] = ["wait", "wait", "wait", "wait", "toggle", "toggle", "adjust", "setShown", "complete", "skip", "add", "startOther", "editMinutes"];

/** Rejoue une situation au hasard ; renvoie les violations trouvées. */
export function scenario(seed: number, steps: number, trace?: (step: number, action: string, s: AppState, now: number) => void): string[] {
  const r = random(seed);
  const failures: string[] = [];
  let now = T0 + Math.floor(r() * 1000); // phase quelconque à l'intérieur de la seconde
  let s = randomState(r, now);
  for (let step = 0; step < steps && failures.length < 3; step++) {
    const fail = (msg: string) => failures.push(`graine ${seed}, étape ${step} : ${msg}`);
    checkPlan(s, now, fail);
    const before = snapshot(s, now);
    const action = pick(r, ACTIONS);
    if (trace) trace(step, action, s, now);
    const l = C.getList(s, "main")!;
    if (action === "wait") {
      const dt = chance(r, 0.15) ? Math.floor(r() * 40 * MIN) : 1 + Math.floor(r() * 90000);
      const later = now + dt;
      const after = snapshot(s, later);
      const id = before.activeId;
      if (id && before.running && !anyLate(before.plan) === !anyLate(after.plan)) {
        // I3 : décompte à vitesse normale
        const drop = before.shown[id] - after.shown[id];
        if (Math.abs(drop - dt / 1000) > 1) fail(`I3 en ${dt} ms le temps affiché a baissé de ${drop} s`);
        // I4 : heures de fin fixes tant que la tâche en cours n'est pas en dépassement
        if (after.shown[id] > 0 && !anyLate(after.plan)) {
          for (const x of after.plan.tasks) if (Math.abs(x.endAtMs - before.ends[x.taskId]) > 1) fail(`I4 l'heure de fin de ${x.taskId} a bougé de ${x.endAtMs - before.ends[x.taskId]} ms`);
        }
      }
      if (id && !before.running) {
        // I2 : en pause, le temps affiché ne bouge que si une heure limite raccourcit la tâche ; il baisse
        // alors, jamais plus vite que l'heure (sauf au passage « en retard », où les durées prévues reviennent)
        const drop = before.shown[id] - after.shown[id];
        // passage en retard : même le temps déjà passé ne tient plus avant l'échéance, durées prévues
        const backToPlanned = headLate(after.plan) && squeezed(before.plan, id) && !squeezed(after.plan, id);
        if (!backToPlanned) {
          if (!squeezed(before.plan, id) && !squeezed(after.plan, id) && drop !== 0) {
            fail(`I2 en pause sans heure limite qui la raccourcit, le temps affiché est passé de ${before.shown[id]} à ${after.shown[id]}`);
          }
          if (drop < 0 || drop > dt / 1000 + 1) fail(`I2 en pause, en ${dt} ms le temps affiché est passé de ${before.shown[id]} à ${after.shown[id]}`);
        }
      }
      now = later;
      if (s.settings.autoAdvance) {
        const ran = C.advanceTimeUp(s, now);
        let previous = -Infinity;
        for (const c of ran.completed) {
          const done = ran.state.done.find((d) => d.id === c.taskId)!;
          if (done.completedAtMs > now) fail("I8 tâche terminée dans le futur");
          if (done.completedAtMs < previous) fail("I8 tâches terminées dans le désordre");
          previous = done.completedAtMs;
        }
        const nl = C.getList(ran.state, "main")!;
        if (ran.completed.length && nl.active && nl.active.startedAtMs !== previous) fail("I8 la suivante ne démarre pas à la fin de la précédente");
        if (ran.completed.length) {
          // I8 : la suivante a démarré à l'instant exact de la fin de la précédente
          const firstDone = ran.state.done.find((d) => d.id === ran.completed[0].taskId)!;
          const expected = before.ends[ran.completed[0].taskId];
          const wasCounting = before.running && before.activeId === ran.completed[0].taskId && before.shown[before.activeId] > 0;
          if (wasCounting && Math.abs(firstDone.completedAtMs - expected) > 1 && !anyLate(before.plan)) fail(`I8 terminée à ${firstDone.completedAtMs - expected} ms de son heure de fin`);
        }
        s = ran.state;
      }
      continue;
    }
    let next = s;
    if (action === "toggle") next = C.toggleTimer(s, "main", now);
    else if (action === "adjust") next = C.adjustTime(s, "main", pick(r, [-5, 5]));
    else if (action === "setShown") next = C.setShownRemaining(s, "main", 60 + Math.floor(r() * 3600), now).state;
    else if (action === "complete") next = C.completeTask(s, "main", now);
    else if (action === "skip") next = C.skipTask(s, "main", now);
    else if (action === "add") next = C.addTask(s, "main", { title: "Ajout", minutes: pick(r, [5, 10, 25]) });
    else if (action === "startOther" && l.tasks.length) next = C.startTask(s, "main", pick(r, l.tasks).id, now);
    else if (action === "editMinutes" && l.tasks.length) next = C.updateTask(s, pick(r, l.tasks).id, { minutes: pick(r, [5, 15, 30]) });
    if (action === "toggle" && before.activeId) {
      const after = snapshot(next, now);
      for (const x of after.plan.tasks) {
        // I1 : rien ne bouge à l'instant de la pause ou de la reprise
        if (after.shown[x.taskId] !== before.shown[x.taskId]) fail(`I1 ${before.running ? "pause" : "reprise"} : ${x.taskId} affichait ${before.shown[x.taskId]}, puis ${after.shown[x.taskId]}`);
        if (Math.abs(x.endAtMs - before.ends[x.taskId]) > 1) fail(`I1 ${before.running ? "pause" : "reprise"} : fin de ${x.taskId} déplacée de ${x.endAtMs - before.ends[x.taskId]} ms`);
        // I6 : durées prévues inchangées
        if (after.minutes[x.taskId] !== before.minutes[x.taskId]) fail(`I6 durée prévue de ${x.taskId} modifiée par ${before.running ? "la pause" : "la reprise"}`);
      }
    }
    s = next;
  }
  return failures;
}

const SCENARIOS = 400;
const STEPS = 40;

spec("C2", `pause / reprise / attente : propriétés I1–I8 sur ${SCENARIOS} situations au hasard`, () => {
  const failures: string[] = [];
  for (let seed = 1; seed <= SCENARIOS && failures.length < 8; seed++) failures.push(...scenario(seed, STEPS));
  expect(failures).toEqual([]);
});
