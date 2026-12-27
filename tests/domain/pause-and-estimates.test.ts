/** Tests du domaine — temps affiché et heures de fin pendant la marche, la pause et le dépassement. */
import { spec, expect } from "../testkit.ts";
import * as C from "../../src/domain/index.ts";
import type { AppState } from "../../src/domain/index.ts";
import { T0, L, min, sec, tasks, tid, withTasks } from "./helpers.ts";

/** A 30, B 30, C 20 avec une fin voulue de liste dans `deadlineMin` minutes ; A démarre à T0 + `phaseMs`. */
function squeezed(deadlineMin: number, phaseMs = 0): AppState {
  let s = withTasks({ title: "A", minutes: 30 }, { title: "B", minutes: 30 }, { title: "C", minutes: 20 });
  s = C.setListFinishBy(s, L(s), T0 + min(deadlineMin));
  return C.startTask(s, L(s), null, T0 + phaseMs);
}
const shown = (s: AppState, i: number, now: number) => C.effectiveRemainingSec(s, tid(s, i), now);
const ends = (s: AppState, now: number) => C.plan(s, L(s), now).tasks.map((x) => x.endAtMs);

spec("C2", "en pause sous une heure limite, toutes les tâches perdent du temps au prorata, celle en pause comprise", () => {
  let s = squeezed(60); // 80 min prévues pour 60 : tout est raccourci de 25 %
  const at = T0 + min(5);
  expect(shown(s, 0, at)).toBe(22 * 60 + 30 - 5 * 60); // 22:30 de part, 5 min passées
  s = C.pauseTask(s, L(s), at);
  expect(shown(s, 0, at)).toBe(17 * 60 + 30); // rien ne bouge à l'instant de la pause
  // 10 min de pause : 50 min pour 80 prévues → A 18:45 de part (13:45 restantes), B 18:45, C 12:30
  const later = at + min(10);
  expect(C.plan(s, L(s), later).tasks.map((x) => x.adjustedSec)).toEqual([13 * 60 + 45, 18 * 60 + 45, 12 * 60 + 30]);
  // les 10 min se répartissent au prorata des durées prévues (30, 30, 20) et la fin voulue est tenue
  expect(17 * 60 + 30 - shown(s, 0, later)).toBe(3 * 60 + 45);
  expect(C.plan(s, L(s), later).tasks[2].endAtMs).toBe(T0 + min(60));
  // la reprise repart de là, sans saut, et décompte à vitesse normale
  s = C.startTask(s, L(s), null, later);
  expect(shown(s, 0, later)).toBe(13 * 60 + 45);
  expect(shown(s, 0, later + min(1))).toBe(12 * 60 + 45);
  expect(tasks(s)[0].minutes).toBe(30); // la durée prévue n'a pas changé
  expect(tasks(s)[0].lockedBudgetSec).toBe(undefined);
});

spec("C2", "sans heure limite (ou avec assez de temps), une tâche en pause garde son temps", () => {
  for (const s0 of [withTasks({ title: "A", minutes: 30 }, { title: "B", minutes: 30 }), squeezed(120)]) {
    let s = C.startTask(s0, L(s0), null, T0);
    s = C.pauseTask(s, L(s), T0 + min(5));
    expect([shown(s, 0, T0 + min(5)), shown(s, 0, T0 + min(25))]).toEqual([25 * 60, 25 * 60]);
  }
});

spec("C2", "la tâche qui prend la place d'une tâche terminée, sans démarrer, se partage aussi le temps qui reste", () => {
  let s = squeezed(60);
  s = C.updateSettings(s, { autoStartNext: false });
  s = C.completeTask(s, L(s), T0 + min(10)); // B (30) et C (20) : 50 min pour 50, pas encore raccourcies
  expect(C.isRunning(s, L(s))).toBe(false);
  expect(shown(s, 0, T0 + min(10))).toBe(30 * 60);
  // 15 min plus tard, en attente : 35 min pour 50 → 70 %
  expect(C.plan(s, L(s), T0 + min(25)).tasks.map((x) => x.adjustedSec)).toEqual([21 * 60, 14 * 60]);
});

spec("T4", "en pause après l'heure limite : en retard ; la tâche en pause continue de perdre du temps", () => {
  let s = squeezed(40); // part de A : 15 min
  s = C.pauseTask(s, L(s), T0 + min(10)); // 5 min restantes
  // à l'heure voulue : A n'a plus que 3:45 de part pour 10 min passées (dépassement), B et C en retard
  let p = C.plan(s, L(s), T0 + min(40));
  expect(p.segments[0].late).toBe(true);
  expect(shown(s, 0, T0 + min(40))).toBe(-(6 * 60 + 15));
  expect(p.tasks.slice(1).map((x) => x.adjustedSec)).toEqual([1800, 1200]);
  // quand même le temps déjà passé ne tient plus avant l'heure voulue : durées prévues pour tous
  p = C.plan(s, L(s), T0 + min(51));
  expect(p.tasks.map((x) => x.adjustedSec)).toEqual([1200, 1800, 1200]);
  // reprendre ne change rien à l'instant même
  const r = C.startTask(s, L(s), null, T0 + min(51));
  expect(shown(r, 0, T0 + min(51))).toBe(1200);
});

spec("U4", "en marche, les heures de fin estimées ne tremblent pas d'une seconde à l'autre", () => {
  // départ au milieu d'une seconde : avec un temps passé compté en secondes entières, l'heure de fin
  // oscillait d'une seconde (et pouvait faire clignoter la minute affichée)
  for (const s of [withTasks({ title: "A", minutes: 25 }, { title: "B", minutes: 10 }), squeezed(60)]) {
    const started = C.startTask(s, L(s), null, T0 + 400);
    const first = ends(started, T0 + 400);
    for (const dt of [1, 999, 1000, 1601, 59999, min(7) + 123]) expect(ends(started, T0 + 400 + dt)).toEqual(first);
  }
});

spec("T4", "dépassement de la tâche en cours sous une heure limite : décompte régulier, les suivantes absorbent", () => {
  const s = squeezed(60); // part de A : 22:30
  const over = T0 + min(25); // A a dépassé de 2:30
  expect(shown(s, 0, over)).toBe(-150);
  expect(shown(s, 0, over + sec(10))).toBe(-160);
  // B et C se partagent ce qui reste jusqu'à l'heure voulue
  const p = C.plan(s, L(s), over);
  expect(p.tasks[2].endAtMs).toBe(T0 + min(60));
  expect(p.segments[0].late).toBe(false);
});

spec("T4", "heure dépassée alors que des tâches ont déjà tourné : signalée en retard, durées prévues", () => {
  let s = squeezed(40);
  s = C.pauseTask(s, L(s), T0 + min(10));
  const p = C.plan(s, L(s), T0 + min(45)); // l'heure voulue est passée
  expect(p.segments[0].late).toBe(true);
  expect(p.tasks.slice(1).map((x) => x.adjustedSec)).toEqual([1800, 1200]);
});

spec("C11", "passage automatique vu en retard (appareil en veille) : la suivante démarre à la fin exacte", () => {
  let s = withTasks({ title: "A", minutes: 1 }, { title: "B", minutes: 1 }, { title: "C", minutes: 5 });
  s = C.updateSettings(s, { autoAdvance: true });
  s = C.startTask(s, L(s), null, T0 + 250);
  const r = C.advanceTimeUp(s, T0 + min(3)); // vérifié 3 minutes après : A et B sont finies
  expect(r.completed.map((x) => x.taskId)).toEqual([tid(s, 0), tid(s, 1)]);
  expect(r.state.done.map((d) => d.completedAtMs)).toEqual([T0 + 250 + min(2), T0 + 250 + min(1)]);
  expect(C.getList(r.state, L(s))!.active!.startedAtMs).toBe(T0 + 250 + min(2));
});

spec("T1", "sans plus aucune heure limite, les budgets figés disparaissent", () => {
  let s = squeezed(60);
  s = C.setShownRemaining(s, L(s), 10 * 60, T0 + min(5)).state;
  expect(tasks(s)[0].lockedBudgetSec).toBe(15 * 60);
  s = C.setListFinishBy(s, L(s), null);
  expect(tasks(s)[0].lockedBudgetSec).toBe(undefined);
  expect(shown(s, 0, T0 + min(20))).toBe(10 * 60);
});

spec("G4", "migration : l'ancien « temps réglé à la main » (fixed) devient un budget figé", () => {
  const s = C.normalizeState({ lists: [{ id: "l", name: "L", tasks: [{ id: "a", title: "A", minutes: 12.5, fixed: true }] }] });
  expect(s.lists[0].tasks[0].lockedBudgetSec).toBe(750);
  expect("fixed" in s.lists[0].tasks[0]).toBe(false);
});
