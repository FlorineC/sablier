/** Tests du domaine — Récapitulatif et file (B, U). */
import { spec, expect } from "../testkit.ts";
import * as C from "../../src/domain/index.ts";
import { T0, min, L, tasks, withTasks, twoLists } from "./helpers.ts";

spec("B1", "totaux par liste : nombre et restant (passé déduit, jamais négatif)", () => {
  let { s, l1, l2 } = twoLists();
  expect(C.totals(s, l1, T0).count).toBe(2);
  expect(C.totals(s, l1, T0).remainingSec).toBe(1200);
  expect(C.totals(s, l2, T0).remainingSec).toBe(300);
  s = C.startTask(s, l1, null, T0);
  expect(C.totals(s, l1, T0 + min(4)).remainingSec).toBe(16 * 60);
  expect(C.totals(s, l1, T0 + min(30)).remainingSec).toBe(10 * 60);
});

spec("B2", "heure de fin, format 24 h, null si vide", () => {
  let s = withTasks({ title: "A", minutes: 90 });
  const d = new Date(2026, 10, 17, 22, 45).getTime();
  expect(C.fmtClock(C.totals(s, L(s), d).finishAtMs!)).toBe("00:15");
  expect(C.totals(C.createState(), "main", T0).finishAtMs).toBeNull();
});

spec("U3", "progression = temps passé / temps prévu (terminées de la liste incluses)", () => {
  let s = withTasks({ title: "A", minutes: 10 }, { title: "B", minutes: 10 });
  expect(C.totals(s, L(s), T0).progress).toBe(0);
  s = C.startTask(s, L(s), null, T0);
  expect(C.totals(s, L(s), T0 + min(5)).progress).toBe(0.25);
  s = C.completeTask(s, L(s), T0 + min(10));
  expect(C.totals(s, L(s), T0 + min(10)).progress).toBe(0.5);
  // un dépassement ne fait pas dépasser 100 %
  expect(C.totals(s, L(s), T0 + min(60)).progress).toBe(1);
});

spec("U4", "créneaux estimés : enchaînés depuis maintenant, temps passé déduit", () => {
  let s = withTasks({ title: "A", minutes: 10 }, { title: "B", minutes: 30 }, { title: "C", minutes: 5 });
  s = C.startTask(s, L(s), null, T0);
  const sch = C.plan(s, L(s), T0 + min(4)).tasks;
  expect(sch.map((x) => x.taskId)).toEqual(tasks(s).map((t) => t.id));
  expect(sch.map((x) => [(x.startAtMs - T0) / 60000, (x.endAtMs - T0) / 60000])).toEqual([[4, 10], [10, 40], [40, 45]]);
});

spec("U4", "une tâche en dépassement ne décale pas les suivantes vers le passé", () => {
  let s = withTasks({ title: "A", minutes: 1 }, { title: "B", minutes: 5 });
  s = C.startTask(s, L(s), null, T0);
  const sch = C.plan(s, L(s), T0 + min(3)).tasks;
  expect(sch.map((x) => [(x.startAtMs - T0) / 60000, (x.endAtMs - T0) / 60000])).toEqual([[3, 3], [3, 8]]);
  expect(C.plan(s, "nope", T0).tasks).toEqual([]);
});
