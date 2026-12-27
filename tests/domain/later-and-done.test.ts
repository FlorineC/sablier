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
