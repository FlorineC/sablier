/** Tests du domaine — Routines (F). */
import { spec, expect } from "../testkit.ts";
import * as C from "../../src/domain/index.ts";
import { T0, min, L, list, tasks, titles, tid, withTasks, at, NOW, mins } from "./helpers.ts";

spec("F1", "créer une routine de zéro : étapes validées, emojis auto", () => {
  let s = C.createRoutine(C.createState(), " Matin ", [
    { title: "Café", minutes: 10 },
    { title: "Emails 20m" },
    { title: "  " },
    { title: "Bloc", minutes: 9999, emoji: "🎯" },
  ]);
  expect(s.routines).toHaveLength(1);
  expect(s.routines[0].name).toBe("Matin");
  expect(s.routines[0].items).toEqual([
    { title: "Café", emoji: "☕", minutes: 10 },
    { title: "Emails", emoji: "📧", minutes: 20 },
    { title: "Bloc", emoji: "🎯", minutes: 600 },
  ]);
});

spec("F1", "refuse sans nom ou sans étape valide", () => {
  const s = C.createState();
  expect(C.createRoutine(s, "", [{ title: "A" }])).toBe(s);
  expect(C.createRoutine(s, "R", [{ title: " " }])).toBe(s);
  expect(C.createRoutine(s, "R", [])).toBe(s);
});

spec("F2", "modifier une routine (nom, étapes) ; refus si invalide", () => {
  let s = C.createRoutine(C.createState(), "R", [{ title: "A" }, { title: "B" }]);
  const id = s.routines[0].id;
  s = C.updateRoutine(s, id, { name: "R2", items: [{ title: "B", minutes: 5 }, { title: "A", minutes: 7 }] });
  expect(s.routines[0].name).toBe("R2");
  expect(titles(s.routines[0].items)).toEqual(["B", "A"]);
  expect(s.routines[0].id).toBe(id);
  expect(C.updateRoutine(s, id, { name: "R3", items: [] })).toBe(s);
  expect(C.updateRoutine(s, "nope", { name: "X", items: [{ title: "A" }] })).toBe(s);
});

spec("F3", "lancer : nouvelle liste nommée comme la routine, ouverte, première étape démarrée", () => {
  let s = withTasks("Existant");
  s = C.startTask(s, L(s), null, T0);
  s = C.createRoutine(s, "Cuisine", [{ title: "Éplucher", minutes: 5 }, { title: "Cuire", minutes: 20 }]);
  const first = L(s);
  s = C.launchRoutine(s, s.routines[0].id, T0 + min(1));
  expect(s.lists).toHaveLength(2);
  expect(list(s).name).toBe("Cuisine");
  expect(titles(tasks(s))).toEqual(["Éplucher", "Cuire"]);
  expect(list(s).active).toEqual({ taskId: tid(s, 0), startedAtMs: T0 + min(1) });
  expect(C.isRunning(s, first)).toBe(true);
});

spec("F3", "lancer sans démarrer ; routine inconnue : inchangé", () => {
  let s = C.createRoutine(C.createState(), "R", [{ title: "A" }]);
  const t = C.launchRoutine(s, s.routines[0].id, T0, { start: false });
  expect(list(t).active).toBeNull();
  expect(C.launchRoutine(s, "nope", T0)).toBe(s);
});

spec("F4", "charger dans une liste : ajouter à la suite ou remplacer", () => {
  let s = withTasks("A");
  s = C.createRoutine(s, "R", [{ title: "X" }, { title: "Y" }]);
  const r = s.routines[0].id;
  s = C.loadRoutine(s, r, L(s), "append");
  expect(titles(tasks(s))).toEqual(["A", "X", "Y"]);
  s = C.startTask(s, L(s), null, T0);
  s = C.loadRoutine(s, r, L(s), "replace");
  expect(titles(tasks(s))).toEqual(["X", "Y"]);
  expect(list(s).active).toBeNull();
  expect(new Set(tasks(s).map((t) => t.id)).size).toBe(2);
});

spec("F5", "enregistrer une liste comme routine", () => {
  let s = withTasks({ title: "A", minutes: 5, emoji: "☕" }, "B");
  s = C.saveListAsRoutine(s, L(s), "Matin");
  expect(s.routines[0].items).toEqual([{ title: "A", emoji: "☕", minutes: 5 }, { title: "B", emoji: "📌", minutes: 25 }]);
  const e = C.createState();
  expect(C.saveListAsRoutine(e, L(e), "X")).toBe(e);
});

spec("F6", "supprimer une routine", () => {
  let s = C.createRoutine(C.createState(), "R", [{ title: "A" }]);
  s = C.deleteRoutine(s, s.routines[0].id);
  expect(s.routines).toHaveLength(0);
});

spec("F4", "charger une routine en haut : après la tâche en cours, sinon en tête", () => {
  let s = withTasks("A", "B");
  s = C.createRoutine(s, "R", [{ title: "X" }, { title: "Y" }]);
  const r = s.routines[0].id;
  let t = C.loadRoutine(s, r, L(s), "top");
  expect(titles(tasks(t))).toEqual(["X", "Y", "A", "B"]);
  s = C.startTask(s, L(s), null, T0);
  t = C.loadRoutine(s, r, L(s), "top");
  expect(titles(tasks(t))).toEqual(["A", "X", "Y", "B"]);
  expect(list(t).active!.taskId).toBe(tid(t, 0));
});

spec("F7", "horaire de routine : début → fin estimée, fin → début au plus tard", () => {
  let s = C.createRoutine(C.createState(), "Matin", [{ title: "A", minutes: 45 }, { title: "B", minutes: 30 }], { mode: "start", time: "7:00" });
  expect(s.routines[0].timing).toEqual({ mode: "start", time: "07:00" });
  expect(C.routineWindow(s.routines[0])).toEqual({ start: "07:00", end: "08:15", totalMin: 75 });
  s = C.updateRoutine(s, s.routines[0].id, { name: "Matin", items: s.routines[0].items, timing: { mode: "end", time: "09:00" } });
  expect(C.routineWindow(s.routines[0])).toEqual({ start: "07:45", end: "09:00", totalMin: 75 });
  s = C.updateRoutine(s, s.routines[0].id, { name: "Matin", items: s.routines[0].items, timing: { mode: "end", time: "0:30" } });
  expect(C.routineWindow(s.routines[0])!.start).toBe("23:15");
  s = C.updateRoutine(s, s.routines[0].id, { name: "Matin", items: s.routines[0].items, timing: null });
  expect(s.routines[0].timing).toBe(undefined);
  expect(C.routineWindow(s.routines[0])).toBeNull();
});

spec("F7", "lancer une routine « finir à » pose l'heure de fin voulue sur la liste", () => {
  let s = C.createRoutine(C.createState(), "R", [{ title: "A", minutes: 60 }], { mode: "end", time: "14:45" });
  s = C.launchRoutine(s, s.routines[0].id, NOW, { start: false });
  expect(list(s).finishByMs).toBe(at(14, 45));
  expect(mins(C.plan(s, L(s), NOW))).toEqual([45]);
  let t = C.createRoutine(C.createState(), "R", [{ title: "A" }], { mode: "end", time: "13:00" }); // déjà passée
  t = C.launchRoutine(t, t.routines[0].id, NOW, { start: false });
  expect(list(t).finishByMs).toBe(undefined);
});

spec("F7", "au lancement : choisir une autre heure de fin, ou aucune", () => {
  let s = C.createRoutine(C.createState(), "R", [{ title: "A", minutes: 60 }], { mode: "end", time: "14:45" });
  const a = C.launchRoutine(s, s.routines[0].id, NOW, { finishByMs: at(14, 30) });
  expect(list(a).finishByMs).toBe(at(14, 30));
  const b = C.launchRoutine(s, s.routines[0].id, NOW, { finishByMs: null });
  expect(list(b).finishByMs).toBe(undefined);
  const c = C.launchRoutine(s, s.routines[0].id, NOW, { start: false, finishByMs: null });
  expect(list(c).active).toBe(null);
});
