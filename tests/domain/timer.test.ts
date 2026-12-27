/** Tests du domaine — Minuteur (C). */
import { spec, expect } from "../testkit.ts";
import * as C from "../../src/domain/index.ts";
import { piePath, dialFraction } from "../../src/ui/dial.ts";
import { T0, sec, min, L, list, tasks, titles, tid, withTasks, twoLists } from "./helpers.ts";

spec("C1", "démarrer une tâche la place en tête et la lance", () => {
  let s = withTasks("A", "B", "C");
  const c = tid(s, 2);
  s = C.startTask(s, L(s), c, T0);
  expect(titles(tasks(s))).toEqual(["C", "A", "B"]);
  expect(list(s).active).toEqual({ taskId: c, startedAtMs: T0 });
});

spec("C1", "sans id : reprend la tâche en cours, sinon la première ; liste vide : rien", () => {
  let s = withTasks("A", "B");
  s = C.startTask(s, L(s), null, T0);
  expect(list(s).active!.taskId).toBe(tid(s, 0));
  s = C.pauseTask(s, L(s), T0 + 5);
  s = C.startTask(s, L(s), null, T0 + 10);
  expect(C.isRunning(s, L(s))).toBe(true);
  const e = C.createState();
  expect(C.startTask(e, L(e), null, T0)).toBe(e);
});

spec("C1", "changer de tâche dans une liste conserve le temps de la précédente", () => {
  let s = withTasks("A", "B");
  const [a, b] = tasks(s).map((t) => t.id);
  s = C.startTask(s, L(s), a, T0);
  s = C.startTask(s, L(s), b, T0 + sec(70));
  expect(titles(tasks(s))).toEqual(["B", "A"]);
  expect(tasks(s)[1].spentSec).toBe(70);
  expect(list(s).active).toEqual({ taskId: b, startedAtMs: T0 + sec(70) });
});

spec("C2", "temps par horodatage ; pause ; reprise ; survit à JSON", () => {
  let s = withTasks({ title: "A", minutes: 10 });
  const id = tid(s, 0);
  s = C.startTask(s, L(s), id, T0);
  expect(C.remainingSec(s, id, T0 + sec(61))).toBe(539);
  s = C.pauseTask(s, L(s), T0 + sec(61));
  expect(C.remainingSec(s, id, T0 + min(60))).toBe(539);
  s = C.toggleTimer(s, L(s), T0 + min(60));
  const re = C.normalizeState(JSON.parse(JSON.stringify(s)));
  expect(C.remainingSec(re, id, T0 + min(60) + sec(9))).toBe(530);
});

spec("C3", "ajuster le temps, minimum 1 min ; sans tâche en cours : la prochaine", () => {
  let s = withTasks({ title: "A", minutes: 10 });
  expect(tasks(C.adjustTime(s, L(s), 5))[0].minutes).toBe(15);
  expect(C.adjustTime(C.createState(), "main", 5).lists[0].tasks).toHaveLength(0);
  s = C.startTask(s, L(s), null, T0);
  s = C.adjustTime(s, L(s), 5);
  expect(tasks(s)[0].minutes).toBe(15);
  for (let i = 0; i < 4; i++) s = C.adjustTime(s, L(s), -5);
  expect(tasks(s)[0].minutes).toBe(1);
});

spec("C4", "signal unique par tâche, dépassement, réarmement, rien en pause", () => {
  let s = withTasks({ title: "A", minutes: 1 });
  s = C.startTask(s, L(s), null, T0);
  let r = C.checkTimeUp(s, T0 + sec(59));
  expect(r.fired).toEqual([]);
  r = C.checkTimeUp(r.state, T0 + sec(60));
  expect(r.fired).toEqual([{ listId: L(s), taskId: tid(s, 0) }]);
  r = C.checkTimeUp(r.state, T0 + sec(75));
  expect(r.fired).toEqual([]);
  expect(C.remainingSec(r.state, tid(s, 0), T0 + sec(75))).toBe(-15);
  s = C.adjustTime(r.state, L(s), 1);
  expect(C.checkTimeUp(s, T0 + sec(100)).fired).toEqual([]);
  expect(C.checkTimeUp(s, T0 + sec(121)).fired).toHaveLength(1);
  s = C.pauseTask(s, L(s), T0 + sec(100));
  expect(C.checkTimeUp(s, T0 + min(10)).fired).toEqual([]);
});

spec("C4", "signaux de plusieurs listes dans le même passage", () => {
  let { s, l1, l2 } = twoLists();
  s = C.startTask(s, l1, null, T0);
  s = C.startTask(s, l2, null, T0 + min(5));
  const r = C.checkTimeUp(s, T0 + min(10));
  expect(r.fired.map((f) => f.listId)).toEqual([l1, l2]);
});

spec("C5", "terminer : archive (avec liste d'origine) et enchaîne", () => {
  let s = withTasks({ title: "A", minutes: 10 }, "B", "C");
  const [a, b] = tasks(s).map((t) => t.id);
  s = C.startTask(s, L(s), a, T0);
  s = C.completeTask(s, L(s), T0 + min(12));
  expect(titles(tasks(s))).toEqual(["B", "C"]);
  expect(s.done[0]).toEqual({ id: a, title: "A", emoji: s.done[0].emoji, minutes: 10, spentSec: 720, completedAtMs: T0 + min(12), listId: L(s), listName: "Ma liste" });
  expect(list(s).active).toEqual({ taskId: b, startedAtMs: T0 + min(12) });
});

spec("C5", "sans enchaînement ou si en pause : la suivante attend", () => {
  let s = C.updateSettings(withTasks("A", "B"), { autoStartNext: false });
  s = C.startTask(s, L(s), null, T0);
  s = C.completeTask(s, L(s), T0 + 5);
  expect(list(s).active).toEqual({ taskId: tid(s, 0), startedAtMs: null });
  let p = withTasks("A", "B");
  p = C.startTask(p, L(p), null, T0);
  p = C.pauseTask(p, L(p), T0 + 5);
  p = C.completeTask(p, L(p), T0 + 10);
  expect(list(p).active!.startedAtMs).toBeNull();
});

spec("C5", "terminer la seule tâche vide l'actif ; terminer une autre par id n'y touche pas", () => {
  let s = withTasks("A");
  s = C.startTask(s, L(s), null, T0);
  s = C.completeTask(s, L(s), T0 + 5);
  expect(list(s).active).toBeNull();
  let t = withTasks("A", "B");
  t = C.startTask(t, L(t), null, T0);
  t = C.completeTask(t, L(t), T0 + 5, tid(t, 1));
  expect(titles(tasks(t))).toEqual(["A"]);
  expect(list(t).active!.startedAtMs).toBe(T0);
});

spec("C5", "terminer dans une liste n'affecte pas l'autre", () => {
  let { s, l1, l2 } = twoLists();
  s = C.startTask(s, l1, null, T0);
  s = C.startTask(s, l2, null, T0);
  s = C.completeTask(s, l2, T0 + min(1));
  expect(list(s, l2).active).toBeNull();
  expect(list(s, l1).active!.startedAtMs).toBe(T0);
});

spec("C6", "passer : en fin de liste, la suivante prend la tête", () => {
  let s = withTasks("A", "B", "C");
  s = C.startTask(s, L(s), null, T0);
  const b = tid(s, 1);
  s = C.skipTask(s, L(s), T0 + sec(30));
  expect(titles(tasks(s))).toEqual(["B", "C", "A"]);
  expect(tasks(s)[2].spentSec).toBe(30);
  expect(list(s).active).toEqual({ taskId: b, startedAtMs: T0 + sec(30) });
  const one = C.startTask(withTasks("A"), "main", null, T0);
  expect(C.skipTask(one, "main", T0 + 5)).toBe(one);
});

spec("C7", "nextTask = la tâche après celle en cours", () => {
  let s = withTasks("A", "B");
  expect(C.nextTask(s, L(s))).toBeNull();
  s = C.startTask(s, L(s), tid(s, 1), T0);
  expect(C.nextTask(s, L(s))!.title).toBe("A");
});

spec("C8", "titre d'onglet : le minuteur le plus proche de zéro, +N", () => {
  let { s, l1, l2 } = twoLists();
  expect(C.tabTitle(s, T0)).toBe("Sablier");
  s = C.startTask(s, l1, null, T0);
  expect(C.tabTitle(s, T0 + sec(30))).toBe("09:30 · A");
  s = C.startTask(s, l2, null, T0);
  expect(C.tabTitle(s, T0 + sec(30))).toBe("04:30 · Cuire (+1)");
  s = C.pauseTask(s, l2, T0 + sec(30));
  s = C.pauseTask(s, l1, T0 + sec(30));
  expect(C.tabTitle(s, T0 + sec(30))).toBe("⏸ Sablier");
});

spec("C9", "formats", () => {
  expect(C.fmtTimer(0)).toBe("00:00");
  expect(C.fmtTimer(65)).toBe("01:05");
  expect(C.fmtTimer(3725)).toBe("01:02:05");
  expect(C.fmtTimer(3600)).toBe("01:00:00");
  expect(C.fmtTimer(3599)).toBe("59:59");
  expect(C.fmtTimer(-75)).toBe("+01:15");
  expect(C.fmtDuration(25)).toBe("25 min");
  expect(C.fmtDuration(60)).toBe("1 h");
  expect(C.fmtDuration(65)).toBe("1 h 05");
});

spec("C3", "taper le temps restant : tâche pas encore lancée", () => {
  let s = withTasks({ title: "A", minutes: 20 }, "B");
  s = C.setRemaining(s, L(s), 35, T0);
  expect(C.remainingSec(s, tid(s, 0), T0)).toBe(35 * 60);
  expect(tasks(s)[0].minutes).toBe(35);
});

spec("C3", "taper le temps restant en cours de route : repart exactement, temps passé conservé", () => {
  let s = withTasks({ title: "A", minutes: 20 });
  s = C.startTask(s, L(s), null, T0);
  s = C.setRemaining(s, L(s), 10, T0 + sec(90));
  expect(C.remainingSec(s, tid(s, 0), T0 + sec(90))).toBe(600);
  expect(C.isRunning(s, L(s))).toBe(true);
  expect(C.remainingSec(s, tid(s, 0), T0 + sec(150))).toBe(540);
  expect(C.elapsedSec(s, tid(s, 0), T0 + sec(150))).toBe(150);
  // survit à un rechargement (durée non entière conservée)
  const re = C.normalizeState(JSON.parse(JSON.stringify(s)));
  expect(C.remainingSec(re, tid(s, 0), T0 + sec(150))).toBe(540);
});

spec("C3", "taper le temps restant : minimum 1 min, signal réarmé, valeur invalide ignorée", () => {
  let s = withTasks({ title: "A", minutes: 1 });
  s = C.startTask(s, L(s), null, T0);
  s = C.checkTimeUp(s, T0 + sec(70)).state;
  s = C.setRemaining(s, L(s), 0, T0 + sec(70));
  expect(C.remainingSec(s, tid(s, 0), T0 + sec(70))).toBe(60);
  expect(C.checkTimeUp(s, T0 + sec(131)).fired).toHaveLength(1);
  expect(C.setRemaining(s, L(s), "abc", T0)).toBe(s);
  expect(C.setRemaining(C.createState(), "main", 5, T0).lists[0].tasks).toHaveLength(0);
});

spec("C11", "passage automatique : terminée à l'instant exact, la suivante démarre à ce moment", () => {
  let s = C.updateSettings(withTasks({ title: "A", minutes: 1 }, { title: "B", minutes: 5 }), { autoAdvance: true });
  s = C.startTask(s, L(s), null, T0);
  const r = C.advanceTimeUp(s, T0 + sec(70));
  expect(r.completed).toEqual([{ listId: L(s), taskId: tid(s, 0) }]);
  expect(r.state.done[0].spentSec).toBe(60);
  expect(r.state.done[0].completedAtMs).toBe(T0 + sec(60));
  expect(list(r.state).active).toEqual({ taskId: tid(r.state, 0), startedAtMs: T0 + sec(60) });
  expect(C.remainingSec(r.state, tid(r.state, 0), T0 + sec(70))).toBe(290);
});

spec("C11", "passage automatique en chaîne après une longue veille", () => {
  let s = C.updateSettings(withTasks({ title: "A", minutes: 1 }, { title: "B", minutes: 1 }, { title: "C", minutes: 5 }), { autoAdvance: true });
  s = C.startTask(s, L(s), null, T0);
  const r = C.advanceTimeUp(s, T0 + sec(150));
  expect(titles(r.state.done)).toEqual(["B", "A"]);
  expect(list(r.state).active!.startedAtMs).toBe(T0 + sec(120));
  expect(titles(tasks(r.state))).toEqual(["C"]);
});

spec("C11", "désactivé, en pause ou temps restant : rien ne change ; dernière tâche : liste vidée", () => {
  let s = withTasks({ title: "A", minutes: 1 });
  s = C.startTask(s, L(s), null, T0);
  expect(C.advanceTimeUp(s, T0 + min(5)).state).toBe(s);
  s = C.updateSettings(s, { autoAdvance: true });
  expect(C.advanceTimeUp(s, T0 + sec(30)).state).toBe(s);
  const paused = C.pauseTask(s, L(s), T0 + sec(30));
  expect(C.advanceTimeUp(paused, T0 + min(5)).state).toBe(paused);
  const r = C.advanceTimeUp(s, T0 + min(5));
  expect(tasks(r.state)).toHaveLength(0);
  expect(list(r.state).active).toBeNull();
});

spec("C10", "géométrie du camembert : part restante depuis midi, sens horaire", () => {
  expect(piePath(0, 50, 50, 40)).toBe("");
  expect(piePath(1, 50, 50, 40)).toBe("M50 10 A40 40 0 1 1 49.99 10 Z");
  expect(piePath(0.25, 50, 50, 40)).toBe("M50 50 L50 10 A40 40 0 0 1 90 50 Z");
  expect(piePath(0.75, 50, 50, 40)).toBe("M50 50 L50 10 A40 40 0 1 1 10 50 Z");
});

spec("C10", "cadran minuteur : part = minutes restantes sur 60, bornée", () => {
  expect(dialFraction(15 * 60)).toBe(0.25);
  expect(dialFraction(90 * 60)).toBe(1);
  expect(dialFraction(0)).toBe(0);
  expect(dialFraction(-30)).toBe(0);
});

spec("C3", "parseClock : minutes seules ou minutes:secondes", () => {
  expect(C.parseClock("19:42")).toBe(1182);
  expect(C.parseClock("19")).toBe(1140);
  expect(C.parseClock("19.42")).toBe(1182);
  expect(C.parseClock("19,42")).toBe(1182);
  expect(C.parseClock(" 19 42 ")).toBe(1182);
  expect(C.parseClock("1:02:03")).toBe(3723);
  expect(C.parseClock("0:45")).toBe(45);
  expect(C.parseClock("19:75")).toBeNull();
  expect(C.parseClock("abc")).toBeNull();
  expect(C.parseClock("")).toBeNull();
  expect(C.parseClock("0")).toBeNull();
});

spec("C3", "fixer le temps restant à la seconde près, temps passé conservé", () => {
  let s = withTasks({ title: "A", minutes: 20 });
  s = C.startTask(s, L(s), null, T0);
  s = C.setRemainingSec(s, L(s), 1182, T0 + sec(18));
  expect(C.remainingSec(s, tid(s, 0), T0 + sec(18))).toBe(1182);
  expect(C.elapsedSec(s, tid(s, 0), T0 + sec(18))).toBe(18);
  s = C.setRemainingSec(s, L(s), 30, T0 + sec(18));
  expect(C.remainingSec(s, tid(s, 0), T0 + sec(18))).toBe(30);
  const re = C.normalizeState(JSON.parse(JSON.stringify(s)));
  expect(C.remainingSec(re, tid(s, 0), T0 + sec(28))).toBe(20);
  expect(C.setRemainingSec(s, L(s), 0, T0)).toBe(s);
  expect(C.setRemainingSec(s, L(s), null, T0)).toBe(s);
});

spec("C12", "remettre le temps à zéro : tâche en cours qui tourne", () => {
  let s = withTasks({ title: "A", minutes: 20 }, "B");
  s = C.startTask(s, L(s), null, T0);
  s = C.checkTimeUp(s, T0 + min(25)).state;
  s = C.resetTime(s, tid(s, 0), T0 + min(25));
  expect(C.remainingSec(s, tid(s, 0), T0 + min(25))).toBe(1200);
  expect(C.isRunning(s, L(s))).toBe(true);
  expect(C.remainingSec(s, tid(s, 0), T0 + min(26))).toBe(1140);
  expect(C.checkTimeUp(s, T0 + min(46)).fired).toHaveLength(1); // signal réarmé
});

spec("C12", "remettre à zéro : en pause, durée non entière arrondie, tâche de la file", () => {
  let s = withTasks({ title: "A", minutes: 20 }, { title: "B", minutes: 10 });
  s = C.startTask(s, L(s), null, T0);
  s = C.setRemainingSec(s, L(s), 1182, T0 + sec(18)); // durée devient fractionnaire
  s = C.pauseTask(s, L(s), T0 + min(2));
  s = C.resetTime(s, tid(s, 0), T0 + min(3));
  expect(C.isRunning(s, L(s))).toBe(false);
  expect(tasks(s)[0].minutes).toBe(20);
  expect(C.remainingSec(s, tid(s, 0), T0 + min(9))).toBe(1200);
  s = C.startTask(s, L(s), tid(s, 1), T0 + min(10));
  s = C.resetTime(s, tid(s, 1), T0 + min(12)); // B tourne
  s = C.resetTime(s, tid(s, 1), T0 + min(12));
  const a = tasks(s).find((t) => t.title === "A");
  expect(a!.spentSec).toBe(0);
  expect(C.resetTime(s, "nope", T0)).toBe(s);
});

spec("C13", "avertissement avant la fin : zone, une fois par durée, réglage", () => {
  let s = withTasks({ title: "A", minutes: 10 }, { title: "B", minutes: 10 });
  expect(s.settings.warnPercent).toBe(0);
  expect(C.updateSettings(s, { warnPercent: 37 }).settings.warnPercent).toBe(0);
  s = C.updateSettings(s, { warnPercent: 20 });
  s = C.startTask(s, L(s), null, T0);
  expect(C.warnDue(s, T0 + min(7))).toEqual([]);
  const due = C.warnDue(s, T0 + min(8));
  expect(due.map((d) => d.taskId)).toEqual([tid(s, 0)]);
  expect(C.inWarnZone(s, tid(s, 0), T0 + min(8) + sec(1))).toBe(true);
  expect(C.inWarnZone(s, tid(s, 0), T0 + min(5))).toBe(false);
  expect(C.warnDue(s, T0 + min(11))).toEqual([]); // dépassé : c'est le signal de fin qui prend le relais
  const s2 = C.adjustTime(s, L(s), 5);
  expect(C.warnDue(s2, T0 + min(8))).toEqual([]);
  expect(C.warnDue(s2, T0 + min(12)).map((d) => d.key) [0] !== due[0].key).toBe(true); // nouvelle durée : nouvel avertissement
  const al = C.upcomingAlarms(s, T0 + min(1));
  expect(al.map((a) => [a.kind, (a.atMs - T0) / 60000])).toEqual([["warn", 8], ["end", 10]]);
  expect(al[0].id !== al[1].id).toBe(true);
});
