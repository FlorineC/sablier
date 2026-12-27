/** Tests du domaine — Heures limites et rendez-vous (T, A15). */
import { spec, expect } from "../testkit.ts";
import * as C from "../../src/domain/index.ts";
import { T0, sec, min, L, list, tasks, tid, withTasks, at, NOW, mins } from "./helpers.ts";

spec("T1", "sans heure limite : temps ajusté = temps prévu", () => {
  const s = withTasks({ title: "A", minutes: 30 }, { title: "B", minutes: 30 });
  const p = C.plan(s, L(s), NOW);
  expect(mins(p)).toEqual([30, 30]);
  expect(p.tasks.map((x) => C.fmtClock(x.endAtMs))).toEqual(["14:30", "15:00"]);
  expect(p.segments).toEqual([]);
});

spec("T1", "heure de fin de liste plus courte : raccourci proportionnel", () => {
  let s = withTasks({ title: "A", minutes: 30 }, { title: "B", minutes: 60 });
  s = C.setListFinishBy(s, L(s), at(15, 0));
  const p = C.plan(s, L(s), NOW);
  expect(mins(p)).toEqual([20, 40]);
  expect(p.tasks.map((x) => Math.round(x.plannedSec / 60))).toEqual([30, 60]);
  expect(C.fmtClock(p.tasks[1].endAtMs)).toBe("15:00");
  expect(p.segments[0]).toEqual({ endIndex: 1, deadlineAtMs: at(15, 0), plannedSec: 5400, availableSec: 3600, factor: 2 / 3, late: false });
  expect(tasks(s)[0].minutes).toBe(30); // les durées prévues ne changent pas
});

spec("T1", "jamais allongé ; retirer l'heure remet comme avant ; heure dépassée", () => {
  let s = withTasks({ title: "A", minutes: 30 });
  s = C.setListFinishBy(s, L(s), at(18, 0));
  expect(mins(C.plan(s, L(s), NOW))).toEqual([30]);
  expect(C.plan(s, L(s), NOW).segments[0].factor).toBe(1);
  s = C.setListFinishBy(s, L(s), null);
  expect(list(s).finishByMs).toBe(undefined);
  s = C.setListFinishBy(s, L(s), at(13, 0));
  const p = C.plan(s, L(s), NOW);
  expect(mins(p)).toEqual([30]); // heure dépassée : on garde le prévu, signalé en retard
  expect(p.segments[0].late).toBe(true);
});

spec("T2", "limite au milieu de la liste : seules les tâches jusqu'à elle sont raccourcies", () => {
  let s = withTasks({ title: "A", minutes: 60 }, { title: "B", minutes: 60 }, { title: "C", minutes: 30 }, { title: "D", minutes: 30 });
  s = C.setTaskFinishBy(s, tid(s, 1), at(15, 0)); // A+B (2 h) doivent tenir en 1 h
  const p = C.plan(s, L(s), NOW);
  expect(mins(p)).toEqual([30, 30, 30, 30]);
  expect(p.tasks.map((x) => C.fmtClock(x.endAtMs))).toEqual(["14:30", "15:00", "15:30", "16:00"]);
  s = C.setListFinishBy(s, L(s), at(15, 30)); // C+D (1 h) doivent tenir en 30 min après 15:00
  expect(mins(C.plan(s, L(s), NOW))).toEqual([30, 30, 15, 15]);
  expect(C.plan(s, L(s), NOW).segments.map((g) => g.endIndex)).toEqual([1, 3]);
  s = C.setTaskFinishBy(s, tid(s, 1), null);
  expect(tasks(s)[1].finishByMs).toBe(undefined);
});

spec("T2", "tâche en cours : seul le temps restant compte ; la limite suit la tâche quand on réordonne", () => {
  let s = withTasks({ title: "A", minutes: 40 }, { title: "B", minutes: 20 });
  s = C.startTask(s, L(s), null, NOW);
  s = C.setTaskFinishBy(s, tid(s, 1), at(14, 50));
  const p = C.plan(s, L(s), NOW + min(10)); // budget 40 dispo + 10 passées = 50 min pour 60 prévues
  expect(mins(p)).toEqual([23, 17]);
  expect(Math.round(p.tasks[0].budgetSec / 60)).toBe(33);
  s = C.moveTaskToEdge(s, tid(s, 1), "top");
  expect(tasks(s)[1].finishByMs).toBe(at(14, 50));
  const re = C.normalizeState(JSON.parse(JSON.stringify(s)));
  expect(tasks(re)[1].finishByMs).toBe(at(14, 50));
});

spec("T2", "tâche en cours qui dépasse : elle ne retient plus de temps, les suivantes sont raccourcies pour tenir l'heure limite", () => {
  let s = withTasks({ title: "A", minutes: 10 }, { title: "B", minutes: 30 });
  s = C.startTask(s, L(s), null, NOW);
  s = C.setTaskFinishBy(s, tid(s, 1), at(14, 45));
  // 14:15 : A a pris 15 min (5 de trop) ; il reste 30 min jusqu'à 14:45 pour B (30 prévues) → B tient pile
  let p = C.plan(s, L(s), NOW + min(15));
  expect(C.fmtClock(p.tasks[1].endAtMs)).toBe("14:45");
  // 14:25 : A a pris 25 min ; il ne reste que 20 min pour B → B raccourcie à 20 min, fin 14:45
  p = C.plan(s, L(s), NOW + min(25));
  expect(Math.round(p.tasks[1].adjustedSec / 60)).toBe(20);
  expect(C.fmtClock(p.tasks[1].startAtMs)).toBe("14:25");
  expect(C.fmtClock(p.tasks[1].endAtMs)).toBe("14:45");
  expect(p.tasks[0].adjustedSec < 0).toBe(true); // A reste affichée en dépassement
  // avec un rendez-vous au lieu d'une fin voulue, pareil
  let r = withTasks({ title: "A", minutes: 10 }, { title: "B", minutes: 30 }, { title: "C", minutes: 10 });
  r = C.startTask(r, L(r), null, NOW);
  r = C.updateTask(r, tid(r, 2), { plannedStart: "14:45" });
  r = C.anchorPlanned(r, (_date, hhmm) => C.timeOfDayToMs(NOW, hhmm));
  p = C.plan(r, L(r), NOW + min(25));
  expect([Math.round(p.tasks[1].adjustedSec / 60), C.fmtClock(p.tasks[2].startAtMs)]).toEqual([20, "14:45"]);
});

spec("T1", "heure du jour → horodatage", () => {
  expect(C.timeOfDayToMs(NOW, "15:30")).toBe(at(15, 30));
  expect(C.timeOfDayToMs(NOW, "7:05")).toBe(at(7, 5));
  expect(C.timeOfDayToMs(NOW, "25:00")).toBeNull();
  expect(C.timeOfDayToMs(NOW, "")).toBeNull();
  expect(C.fmtClock(at(9, 5))).toBe("09:05");
});

spec("T4", "le minuteur ajusté décompte à vitesse normale et sonne à la fin ajustée", () => {
  let s = withTasks({ title: "A", minutes: 30 }, { title: "B", minutes: 30 });
  s = C.setTaskFinishBy(s, tid(s, 1), at(14, 40)); // 60 min prévues pour 40 dispo → A 20, B 20
  s = C.startTask(s, L(s), null, NOW);
  expect(C.effectiveRemainingSec(s, tid(s, 0), NOW)).toBe(1200);
  expect(C.effectiveRemainingSec(s, tid(s, 0), NOW + min(5))).toBe(900);
  expect(C.remainingSec(s, tid(s, 0), NOW + min(5))).toBe(1500); // le prévu ne change pas
  expect(C.checkTimeUp(s, NOW + min(19)).fired).toEqual([]);
  expect(C.checkTimeUp(s, NOW + min(20)).fired.length).toBe(1);
  const al = C.upcomingAlarms(s, NOW + sec(30));
  expect(al.map((a) => C.fmtClock(a.atMs))).toEqual(["14:20"]);
  expect(C.tabTitle(s, NOW + min(5))).toBe("15:00 · A");
  // passage automatique : A se termine à 14:20, B a ses 20 min jusqu'à 14:40
  s = C.updateSettings(s, { autoAdvance: true });
  expect(C.upcomingAlarms(s, NOW).map((a) => C.fmtClock(a.atMs))).toEqual(["14:20", "14:40"]);
  const r = C.advanceTimeUp(s, NOW + min(21));
  expect(r.completed.length).toBe(1);
  expect(C.effectiveRemainingSec(r.state, tid(r.state, 0), NOW + min(21))).toBe(1140);
});

spec("T4", "changer la durée prévue d'une tâche du tronçon redistribue le temps", () => {
  let s = withTasks({ title: "A", minutes: 30 }, { title: "B", minutes: 30 }, { title: "C", minutes: 20 });
  s = C.setTaskFinishBy(s, tid(s, 1), at(14, 40));
  expect(mins(C.plan(s, L(s), NOW))).toEqual([20, 20, 20]);
  s = C.updateTask(s, tid(s, 0), { minutes: 50 }); // 80 prévues pour 40 → ×0,5
  expect(mins(C.plan(s, L(s), NOW))).toEqual([25, 15, 20]);
  expect(C.fmtClock(C.plan(s, L(s), NOW).tasks[1].endAtMs)).toBe("14:40");
});

spec("T4", "régler le temps affiché de la tâche en cours : les autres absorbent", () => {
  let s = withTasks({ title: "A", minutes: 30 }, { title: "B", minutes: 30 }, { title: "C", minutes: 20 });
  s = C.setTaskFinishBy(s, tid(s, 1), at(14, 40));
  s = C.startTask(s, L(s), null, NOW);
  const r = C.setShownRemaining(s, L(s), 30 * 60, NOW + min(5)); // A affichait 15:00, on veut 30:00
  expect(r.capped).toBe(false);
  const p = C.plan(r.state, L(r.state), NOW + min(5));
  expect(C.shownSec(p.tasks[0].adjustedSec)).toBe(1800);
  expect(Math.round(p.tasks[1].adjustedSec / 60)).toBe(5); // 35 min dispo − 30
  expect(C.fmtClock(p.tasks[1].endAtMs)).toBe("14:40");
  expect(C.isRunning(r.state, L(r.state))).toBe(true);
  expect(C.effectiveRemainingSec(r.state, tid(r.state, 0), NOW + min(6))).toBe(1740);
  // +5 min de plus que le temps dispo : limité
  const c = C.setShownRemaining(s, L(s), 60 * 60, NOW + min(5));
  expect(c.capped).toBe(true);
  expect(C.effectiveRemainingSec(c.state, tid(c.state, 0), NOW + min(5)) <= 35 * 60).toBe(true);
  // sans heure limite : identique à setRemainingSec
  const plain = withTasks({ title: "A", minutes: 30 });
  expect(tasks(C.setShownRemaining(plain, L(plain), 600, NOW).state)[0].minutes).toBe(10);
});

spec("T4", "régler le temps sous une heure limite : budget figé, la durée prévue ne change pas (plus de 9:59:36)", () => {
  let s = withTasks({ title: "A", minutes: 30 }, { title: "B", minutes: 30 }, { title: "C", minutes: 20 });
  s = C.setTaskFinishBy(s, tid(s, 1), at(14, 40));
  s = C.startTask(s, L(s), null, NOW);
  // 105 min demandées pour 40 dispo : limité à 40, et le prévu reste raisonnable
  let r = C.setShownRemaining(s, L(s), 105 * 60, NOW);
  expect(r.capped).toBe(true);
  expect(C.effectiveRemainingSec(r.state, tid(r.state, 0), NOW)).toBe(40 * 60);
  expect(tasks(r.state)[0].minutes).toBe(30);
  expect(tasks(r.state)[0].lockedBudgetSec).toBe(40 * 60);
  // on redescend à 10 min : 10 min affichées, B récupère le reste jusqu'à 14:40
  r = C.setShownRemaining(r.state, L(r.state), 10 * 60, NOW + min(1));
  expect(r.capped).toBe(false);
  expect(C.effectiveRemainingSec(r.state, tid(r.state, 0), NOW + min(1))).toBe(600);
  expect(tasks(r.state)[0].minutes).toBe(30);
  expect(tasks(r.state)[0].lockedBudgetSec).toBe(11 * 60);
  const p = C.plan(r.state, L(r.state), NOW + min(1));
  expect([Math.round(p.tasks[1].adjustedSec / 60), C.fmtClock(p.tasks[1].endAtMs)]).toEqual([29, "14:40"]);
  // le temps passe, l'heure limite aussi : l'estimation suit le minuteur, elle ne bondit jamais
  for (const t of [NOW + min(5), at(14, 30), at(14, 45)]) expect(C.effectiveRemainingSec(r.state, tid(r.state, 0), t) <= 600).toBe(true);
  // durée prévue changée à la main dans la carte : la tâche redevient « au prorata »
  const u = C.updateTask(r.state, tid(r.state, 0), { minutes: 50 });
  expect(tasks(u)[0].lockedBudgetSec).toBe(undefined);
  // pareil avant un rendez-vous, et avec une tâche qui a déjà beaucoup tourné
  let q = withTasks({ title: "A", minutes: 2 }, { title: "B", minutes: 30 }, { title: "C", minutes: 20 });
  q = C.startTask(q, L(q), null, NOW - min(255));
  q = C.updateTask(q, tid(q, 2), { plannedStart: "15:00" });
  q = C.anchorPlanned(q, (_date, hhmm) => C.timeOfDayToMs(NOW, hhmm));
  for (const [want, shown] of [[105, 60], [100, 60], [30, 30], [5, 5]]) {
    q = C.setShownRemaining(q, L(q), want * 60, NOW).state;
    expect([want, C.effectiveRemainingSec(q, tid(q, 0), NOW)]).toEqual([want, shown * 60]);
    expect([want, tasks(q)[0].minutes, Math.round(tasks(q)[0].lockedBudgetSec! / 60)]).toEqual([want, 2, 255 + shown]);
  }
});

spec("T4", "heure dépassée : plus de raccourci (durées prévues), signalée en retard", () => {
  let s = withTasks({ title: "A", minutes: 30 }, { title: "B", minutes: 30 });
  s = C.setTaskFinishBy(s, tid(s, 1), at(13, 0));
  const p = C.plan(s, L(s), NOW);
  expect(mins(p)).toEqual([30, 30]);
  expect(p.segments[0].late).toBe(true);
});

spec("T3", "déplacer un jalon d'une tâche à une autre (ou depuis la fin de liste)", () => {
  let s = withTasks({ title: "A", minutes: 30 }, { title: "B", minutes: 30 }, { title: "C", minutes: 30 });
  s = C.setTaskFinishBy(s, tid(s, 2), at(15, 0));
  s = C.moveFinishBy(s, L(s), tid(s, 2), tid(s, 0));
  expect(tasks(s).map((t) => t.finishByMs ?? null)).toEqual([at(15, 0), null, null]);
  s = C.setListFinishBy(s, L(s), at(16, 0));
  s = C.moveFinishBy(s, L(s), null, tid(s, 1));
  expect(list(s).finishByMs).toBe(undefined);
  expect(tasks(s)[1].finishByMs).toBe(at(16, 0));
  expect(C.moveFinishBy(s, L(s), tid(s, 1), tid(s, 0))).toBe(s); // déjà un jalon : refusé
});

spec("T3", "un jalon reste à sa place quand on réordonne", () => {
  const titles = (s: C.AppState) => tasks(s).map((t) => t.title + (Number.isFinite(t.finishByMs) ? "|" : ""));
  let s = withTasks("H", "A", "B", "C");
  s = C.setTaskFinishBy(s, tid(s, 2), NOW); // H A B | C
  expect(titles(s)).toEqual(["H", "A", "B|", "C"]);
  s = C.moveTask(s, tid(s, 1), 1); // A descend sous B : le jalon reste sous la 3e tâche
  expect(titles(s)).toEqual(["H", "B", "A|", "C"]);
  s = C.moveTaskToEdge(s, tid(s, 3), "top");
  expect(titles(s)).toEqual(["C", "H", "B|", "A"]);
  s = C.reorderTasks(s, L(s), [tid(s, 3), tid(s, 0), tid(s, 1), tid(s, 2)]);
  expect(titles(s)).toEqual(["A", "C", "H|", "B"]);
  s = C.startTask(s, L(s), tid(s, 3), T0); // ▶ sur B : B en tête
  expect(titles(s)).toEqual(["B", "A", "C|", "H"]);
  s = C.skipTask(s, L(s), T0 + sec(5));
  expect(titles(s)).toEqual(["A", "C", "H|", "B"]);
});

spec("T3", "supprimer ou mettre de côté la tâche du jalon : il passe à la précédente", () => {
  const titles = (s: C.AppState) => tasks(s).map((t) => t.title + (Number.isFinite(t.finishByMs) ? "|" : ""));
  let s = withTasks("A", "B", "C");
  s = C.setTaskFinishBy(s, tid(s, 1), NOW);
  expect(titles(C.deleteTask(s, tid(s, 1), T0))).toEqual(["A|", "C"]);
  expect(titles(C.moveToLater(s, tid(s, 1), T0))).toEqual(["A|", "C"]);
  s = C.setTaskFinishBy(C.setTaskFinishBy(s, tid(s, 1), null), tid(s, 0), NOW);
  expect(titles(C.deleteTask(s, tid(s, 0), T0))).toEqual(["B", "C"]);
});
