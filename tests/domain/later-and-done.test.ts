/** Tests du domaine — Plus tard et terminées (D, E). */
import { spec, expect } from "../testkit.ts";
import * as C from "../../src/domain/index.ts";
import { T0, sec, L, list, tasks, titles, tid, withTasks, twoLists } from "./helpers.ts";

spec("D1", "déprioriser : vers Plus tard, minuteur coupé", () => {
  let s = withTasks("A", "B");
  s = C.startTask(s, L(s), null, T0);
  s = C.moveToLater(s, tid(s, 0), T0 + sec(40));
  expect(titles(tasks(s))).toEqual(["B"]);
  expect(s.later[0].spentSec).toBe(40);
  expect(list(s).active).toBeNull();
});

spec("D2", "réactiver dans la liste visée, supprimer", () => {
  let { s, l1, l2 } = twoLists();
  s = C.moveToLater(s, tid(s, 0, l1), T0);
  s = C.reactivateLater(s, s.later[0].id, l2);
  expect(titles(tasks(s, l2))).toEqual(["Cuire", "A"]);
  s = C.moveToLater(s, tid(s, 0, l1), T0);
  s = C.deleteLater(s, s.later[0].id);
  expect(s.later).toHaveLength(0);
});

spec("E1", "historique : récent en haut, stats", () => {
  let s = withTasks("A", "B");
  s = C.startTask(s, L(s), null, T0);
  s = C.completeTask(s, L(s), T0 + sec(60));
  s = C.completeTask(s, L(s), T0 + sec(90));
  expect(titles(s.done)).toEqual(["B", "A"]);
  expect(C.doneStats(s)).toEqual({ count: 2, spentSec: 90, estimatedSec: 3000 });
});

spec("E2", "rouvrir dans la liste d'origine, ou la liste de repli si supprimée ; vider", () => {
  let { s, l1, l2 } = twoLists();
  s = C.completeTask(s, l2, T0, tid(s, 0, l2));
  s = C.completeTask(s, l1, T0, tid(s, 0, l1));
  s = C.reopenDone(s, s.done[1].id, l1);
  expect(titles(tasks(s, l2))).toEqual(["Cuire"]);
  expect((tasks(s, l2)[0] as Partial<C.DoneTask>).completedAtMs).toBe(undefined);
  s = C.completeTask(s, l2, T0, tid(s, 0, l2));
  s = C.deleteList(s, l2, T0);
  s = C.reopenDone(s, s.done[0].id, l1);
  expect(titles(tasks(s, l1))).toEqual(["B", "Cuire"]);
  s = C.clearDone(s);
  expect(s.done).toHaveLength(0);
});

spec("E3", "isListCleared : liste vidée par complétion", () => {
  let { s, l2 } = twoLists();
  expect(C.isListCleared(s, l2)).toBe(false);
  s = C.completeTask(s, l2, T0, tid(s, 0, l2));
  expect(C.isListCleared(s, l2)).toBe(true);
  expect(C.isListCleared(C.createState(), "main")).toBe(false);
});

spec("E4", "terminées d'une liste, les plus récentes d'abord", () => {
  let { s, l1, l2 } = twoLists();
  s = C.completeTask(s, l1, T0, tid(s, 0, l1));
  s = C.completeTask(s, l2, T0 + 1, tid(s, 0, l2));
  s = C.completeTask(s, l1, T0 + 2, tid(s, 0, l1));
  expect(titles(C.doneForList(s, l1))).toEqual(["B", "A"]);
  expect(titles(C.doneForList(s, l2))).toEqual(["Cuire"]);
});

spec("E4", "réglage showDone : faux par défaut, mémorisé", () => {
  expect(C.createState().settings.showDone).toBe(false);
  const s = C.updateSettings(C.createState(), { showDone: true });
  expect(C.normalizeState(JSON.parse(JSON.stringify(s))).settings.showDone).toBe(true);
});

spec("G11", "historique : terminées de plus de 120 jours retirées, notes de plus de 14 jours retirées, rien à faire = même état", () => {
  const DAY = 86400000;
  let s = withTasks({ title: "A" });
  const entry = (id: string, ageDays: number) => ({ id, title: id, emoji: "✅", minutes: 5, spentSec: 60, notes: "mot de passe", completedAtMs: T0 - ageDays * DAY, listId: L(s), listName: "Ma liste" });
  s = { ...s, done: [entry("recent", 1), entry("vieux", 30), entry("ancien", 200)] };
  const c = C.compactHistory(s, T0);
  expect(c.done.map((t) => [t.id, t.notes ?? null])).toEqual([["recent", "mot de passe"], ["vieux", null]]);
  expect(C.compactHistory(c, T0)).toBe(c);
});

spec("G11", "historique trop gros : les plus anciennes entrées partent jusqu'à repasser sous la limite", () => {
  let s = withTasks({ title: "A" });
  const notes = "n".repeat(1000);
  const done = Array.from({ length: 1500 }, (_, i) => ({ id: "d" + i, title: "T" + i, emoji: "✅", minutes: 5, spentSec: 60, notes, completedAtMs: T0 - i * 1000, listId: L(s), listName: "Ma liste" }));
  s = { ...s, done };
  const c = C.compactHistory(s, T0);
  expect(new TextEncoder().encode(JSON.stringify(c)).length <= C.DOC_BUDGET_BYTES).toBe(true);
  expect(c.done[0].id).toBe("d0");
  expect(c.done.length < done.length && c.done.length > 500).toBe(true);
  expect(c.lists).toBe(s.lists);
});
