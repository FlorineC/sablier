/** Tests du domaine — Listes en parallèle (L). */
import { spec, expect } from "../testkit.ts";
import * as C from "../../src/domain/index.ts";
import { T0, sec, min, L, list, tasks, titles, tid, twoLists } from "./helpers.ts";

spec("L1", "état neuf : une liste « Ma liste » courante", () => {
  const s = C.createState();
  expect(s.lists).toHaveLength(1);
  expect(s.lists[0].name).toBe("Ma liste");
  expect(s.currentListId).toBe(s.lists[0].id);
});

spec("L1", "créer une liste l'ajoute et l'ouvre ; nom par défaut numéroté", () => {
  let s = C.createList(C.createState(), "  Boulot ");
  expect(s.lists.map((l) => l.name)).toEqual(["Ma liste", "Boulot"]);
  expect(L(s)).toBe(s.lists[1].id);
  s = C.createList(s, "");
  expect(s.lists[2].name).toBe("Liste 3");
});

spec("L1", "renommer (nom vide refusé)", () => {
  let s = C.createState();
  s = C.renameList(s, L(s), "Perso");
  expect(list(s).name).toBe("Perso");
  expect(C.renameList(s, L(s), "  ")).toBe(s);
});

spec("L1", "supprimer une liste ; jamais la dernière ; la courante passe à une voisine", () => {
  let { s, l1, l2 } = twoLists();
  expect(L(s)).toBe(l2);
  s = C.deleteList(s, l2, T0);
  expect(s.lists.map((l) => l.id)).toEqual([l1]);
  expect(L(s)).toBe(l1);
  expect(C.deleteList(s, l1, T0)).toBe(s);
});

spec("L2", "setCurrentList change la liste ouverte (id inconnu ignoré)", () => {
  let { s, l1 } = twoLists();
  s = C.setCurrentList(s, l1);
  expect(L(s)).toBe(l1);
  expect(C.setCurrentList(s, "nope")).toBe(s);
});

spec("L3", "deux listes tournent en même temps, indépendamment", () => {
  let { s, l1, l2 } = twoLists();
  s = C.startTask(s, l1, null, T0);
  s = C.startTask(s, l2, null, T0 + min(1));
  expect(C.isRunning(s, l1)).toBe(true);
  expect(C.isRunning(s, l2)).toBe(true);
  expect(C.remainingSec(s, tid(s, 0, l1), T0 + min(3))).toBe(7 * 60);
  expect(C.remainingSec(s, tid(s, 0, l2), T0 + min(3))).toBe(3 * 60);
  s = C.pauseTask(s, l1, T0 + min(3));
  expect(C.isRunning(s, l1)).toBe(false);
  expect(C.isRunning(s, l2)).toBe(true);
});

spec("L4", "activeLists renvoie les listes ayant une tâche en cours (même en pause)", () => {
  let { s, l1, l2 } = twoLists();
  expect(C.activeLists(s)).toEqual([]);
  s = C.startTask(s, l2, null, T0);
  s = C.startTask(s, l1, null, T0);
  s = C.pauseTask(s, l1, T0 + 5);
  expect(C.activeLists(s).map((l) => l.id)).toEqual([l1, l2]);
});

spec("L5", "déplacer une tâche vers une autre liste (pause + temps conservé)", () => {
  let { s, l1, l2 } = twoLists();
  const a = tid(s, 0, l1);
  s = C.startTask(s, l1, a, T0);
  s = C.moveTaskToList(s, a, l2, T0 + sec(30));
  expect(titles(tasks(s, l1))).toEqual(["B"]);
  expect(titles(tasks(s, l2))).toEqual(["Cuire", "A"]);
  expect(tasks(s, l2)[1].spentSec).toBe(30);
  expect(list(s, l1).active).toBeNull();
  expect(C.moveTaskToList(s, tid(s, 0, l2), l2, T0)).toBe(s);
});
