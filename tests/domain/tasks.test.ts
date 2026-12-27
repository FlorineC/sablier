/** Tests du domaine — Tâches (A). */
import { spec, expect } from "../testkit.ts";
import * as C from "../../src/domain/index.ts";
import { T0, sec, min, L, list, tasks, titles, tid, withTasks, twoLists, rdvState } from "./helpers.ts";

spec("A1", "ajoute en fin de liste, ids uniques, refuse un titre blanc", () => {
  let s = withTasks("Un", "Deux");
  expect(titles(tasks(s))).toEqual(["Un", "Deux"]);
  expect(tid(s, 0)).not.toBe(tid(s, 1));
  expect(C.addTask(s, L(s), { title: "   " })).toBe(s);
});

spec("A1", "n'ajoute que dans la liste visée ; immutabilité", () => {
  const { s, l1, l2 } = twoLists();
  const s2 = C.addTask(s, l1, { title: "X" });
  expect(titles(tasks(s2, l1))).toEqual(["A", "B", "X"]);
  expect(titles(tasks(s2, l2))).toEqual(["Cuire"]);
  expect(titles(tasks(s, l1))).toEqual(["A", "B"]);
  expect(C.addTask(s, "nope", { title: "X" })).toBe(s);
});

spec("A2", "parseDuration reconnaît les formats usuels", () => {
  expect(C.parseDuration("15")).toBe(15);
  expect(C.parseDuration("15m")).toBe(15);
  expect(C.parseDuration("15 min")).toBe(15);
  expect(C.parseDuration("1h")).toBe(60);
  expect(C.parseDuration("1h30")).toBe(90);
  expect(C.parseDuration("1h 30m")).toBe(90);
  expect(C.parseDuration("1,5h")).toBe(90);
  expect(C.parseDuration("90'")).toBe(90);
  expect(C.parseDuration("abc")).toBeNull();
});

spec("A2", "parseQuickAdd extrait la durée finale", () => {
  expect(C.parseQuickAdd("Emails 15m")).toEqual({ title: "Emails", minutes: 15 });
  expect(C.parseQuickAdd("Rapport 1h 30m")).toEqual({ title: "Rapport", minutes: 90 });
  expect(C.parseQuickAdd("Lire 3 articles")).toEqual({ title: "Lire 3 articles", minutes: null });
  expect(C.parseQuickAdd("2026")).toEqual({ title: "2026", minutes: null });
});

spec("A2", "durée de saisie, sinon durée par défaut ; explicite prioritaire", () => {
  let s = C.addTask(C.createState(), "main", { title: "Emails 15m" });
  s = C.updateSettings(s, { defaultMinutes: 40 });
  s = C.addTask(s, "main", { title: "Autre" });
  s = C.addTask(s, "main", { title: "X", minutes: 10 });
  expect(tasks(s).map((t) => [t.title, t.minutes])).toEqual([["Emails", 15], ["Autre", 40], ["X", 10]]);
});

spec("A3", "durée bornée entre 1 et 600", () => {
  let s = withTasks({ title: "A", minutes: 0 }, { title: "B", minutes: 9999 }, { title: "C", minutes: "abc" });
  expect(tasks(s).map((t) => t.minutes)).toEqual([1, 600, 25]);
});

spec("A4", "suggestion d'emoji", () => {
  expect(C.suggestEmoji("Répondre aux emails")).toBe("📧");
  expect(C.suggestEmoji("Appeler le médecin")).toBe("🩺");
  expect(C.suggestEmoji("Faire les courses")).toBe("🛒");
  expect(C.suggestEmoji("Faire le suivi")).toBe("📌");
  expect(C.suggestEmoji("Revue UI")).toBe("🎨");
  expect(C.suggestEmoji("Séance de piano")).toBe("🎹");
});

spec("A4", "les emojis choisis dans les routines reviennent sur les tâches ajoutées au même titre", () => {
  let s = C.createRoutine(C.createState(), "Matin", [{ title: "Douche", emoji: "🫧", minutes: 10 }, { title: "Nettoyer la cage d'Alvin", emoji: "🐰", minutes: 20 }, { title: "Courses", minutes: 30 }]);
  expect(C.emojiFor(s, "  douche ")).toBe("🫧");
  expect(C.emojiFor(s, "Nettoyer la cage d’Alvin (hebdo)")).toBe("🐰");
  expect(C.emojiFor(s, "Répondre aux emails")).toBe("📧");
  s = C.addTask(s, "main", { title: "Douche 10m" });
  s = C.addTask(s, "main", { title: "Nettoyer la cage d'Alvin (hebdo)" });
  s = C.addTask(s, "main", { title: "Douche", emoji: "🚿" });
  expect(tasks(s).map((t) => t.emoji)).toEqual(["🫧", "🐰", "🚿"]);
  expect(C.DEFAULT_EMOJI).toBe("📌");
});

spec("A5", "updateTask par id de tâche, quelle que soit la liste", () => {
  let { s, l2 } = twoLists();
  s = C.updateTask(s, tid(s, 0, l2), { title: " Mijoter ", minutes: "12", emoji: "🍲" });
  expect(tasks(s, l2)[0]).toEqual({ ...tasks(s, l2)[0], title: "Mijoter", minutes: 12, emoji: "🍲" });
  s = C.updateTask(s, tid(s, 0, l2), { title: "", minutes: "x", emoji: " " });
  expect(tasks(s, l2)[0].title).toBe("Mijoter");
  expect(tasks(s, l2)[0].minutes).toBe(12);
  expect(tasks(s, l2)[0].emoji).toBe("📌");
});

spec("A6", "moveTask et reorderTasks sans perte", () => {
  let s = withTasks("A", "B", "C");
  s = C.moveTask(s, tid(s, 2), -1);
  expect(titles(tasks(s))).toEqual(["A", "C", "B"]);
  s = C.moveTask(s, tid(s, 0), -1);
  expect(titles(tasks(s))).toEqual(["A", "C", "B"]);
  const [a, c, b] = tasks(s).map((t) => t.id);
  s = C.reorderTasks(s, L(s), [b, "inconnu", a]);
  expect(titles(tasks(s))).toEqual(["B", "A", "C"]);
  expect(tasks(s).map((t) => t.id)).toEqual([b, a, c]);
});

spec("A6", "la tâche en cours reste épinglée en tête", () => {
  let s = withTasks("A", "B", "C");
  s = C.startTask(s, L(s), null, T0);
  const [a, b, c] = tasks(s).map((t) => t.id);
  expect(C.moveTask(s, b, -1)).toBe(s);
  s = C.reorderTasks(s, L(s), [c, b, a]);
  expect(titles(tasks(s))).toEqual(["A", "C", "B"]);
});

spec("A7", "dupliquer sous l'original, temps remis à zéro", () => {
  let s = withTasks("A", "B");
  s = C.startTask(s, L(s), null, T0);
  s = C.pauseTask(s, L(s), T0 + sec(90));
  s = C.duplicateTask(s, tid(s, 0));
  expect(titles(tasks(s))).toEqual(["A", "A", "B"]);
  expect(tasks(s).map((t) => t.spentSec)).toEqual([90, 0, 0]);
});

spec("A8", "supprimer une tâche de la file ne touche pas au minuteur", () => {
  let s = withTasks("A", "B", "C");
  s = C.startTask(s, L(s), null, T0);
  s = C.deleteTask(s, tid(s, 1), T0 + sec(5));
  expect(titles(tasks(s))).toEqual(["A", "C"]);
  expect(list(s).active).toEqual({ taskId: tid(s, 0), startedAtMs: T0 });
});

spec("A10", "promouvoir sans tâche en cours : passe en tête (« Prochaine »)", () => {
  let s = withTasks("A", "B", "C");
  s = C.promoteTask(s, L(s), tid(s, 2), T0);
  expect(titles(tasks(s))).toEqual(["C", "A", "B"]);
  expect(list(s).active).toBeNull();
  expect(C.promoteTask(s, L(s), tid(s, 0), T0)).toBe(s);
  expect(C.promoteTask(s, L(s), "nope", T0)).toBe(s);
});

spec("A10", "promouvoir quand la liste tourne : la tâche démarre, l'ancienne garde son temps", () => {
  let s = withTasks("A", "B", "C");
  s = C.startTask(s, L(s), null, T0);
  const c = tid(s, 2);
  s = C.promoteTask(s, L(s), c, T0 + sec(40));
  expect(titles(tasks(s))).toEqual(["C", "A", "B"]);
  expect(list(s).active).toEqual({ taskId: c, startedAtMs: T0 + sec(40) });
  expect(tasks(s)[1].spentSec).toBe(40);
});

spec("A10", "promouvoir quand la liste est en pause : la tâche devient courante, en pause", () => {
  let s = withTasks("A", "B");
  s = C.startTask(s, L(s), null, T0);
  s = C.pauseTask(s, L(s), T0 + sec(20));
  const b = tid(s, 1);
  s = C.promoteTask(s, L(s), b, T0 + sec(60));
  expect(titles(tasks(s))).toEqual(["B", "A"]);
  expect(list(s).active).toEqual({ taskId: b, startedAtMs: null });
  expect(tasks(s)[1].spentSec).toBe(20);
});

spec("A11", "tout en haut / tout en bas (sans tâche en cours)", () => {
  let s = withTasks("A", "B", "C", "D");
  s = C.moveTaskToEdge(s, tid(s, 2), "top");
  expect(titles(tasks(s))).toEqual(["C", "A", "B", "D"]);
  s = C.moveTaskToEdge(s, tid(s, 0), "bottom");
  expect(titles(tasks(s))).toEqual(["A", "B", "D", "C"]);
  expect(C.moveTaskToEdge(s, tid(s, 3), "bottom")).toBe(s);
  expect(C.moveTaskToEdge(s, tid(s, 0), "top")).toBe(s);
});

spec("A11", "tout en haut s'arrête juste après la tâche en cours, qui ne bouge pas", () => {
  let s = withTasks("A", "B", "C", "D");
  s = C.startTask(s, L(s), null, T0);
  s = C.moveTaskToEdge(s, tid(s, 3), "top");
  expect(titles(tasks(s))).toEqual(["A", "D", "B", "C"]);
  expect(C.moveTaskToEdge(s, tid(s, 0), "bottom")).toBe(s);
  expect(C.moveTaskToEdge(s, tid(s, 1), "top")).toBe(s);
});

spec("A12", "ajouter en haut : prochaine si rien ne tourne, sinon juste après la tâche en cours", () => {
  let s = withTasks("A", "B");
  s = C.addTask(s, L(s), { title: "Urgent" }, { position: "top" });
  expect(titles(tasks(s))).toEqual(["Urgent", "A", "B"]);
  s = C.startTask(s, L(s), null, T0);
  s = C.addTask(s, L(s), { title: "Encore plus urgent 5m" }, { position: "top" });
  expect(titles(tasks(s))).toEqual(["Urgent", "Encore plus urgent", "A", "B"]);
  expect(tasks(s)[1].minutes).toBe(5);
  expect(list(s).active!.taskId).toBe(tid(s, 0));
});

spec("A5", "recherche d'emoji : mots français, sans accents, libellés et mots-clés", () => {
  const data: C.EmojiRow[] = [["☕", "boisson chaude", "boisson café caféine matin thé", 4], ["🎯", "dans le mille", "cible fléchettes jeu", 6], ["🐈", "chat", "animal chat", 3]];
  expect(C.searchEmoji(data, "cafe").map((x) => x[0])).toEqual(["☕"]);
  expect(C.searchEmoji(data, "CIBLE").map((x) => x[0])).toEqual(["🎯"]);
  expect(C.searchEmoji(data, "cha").map((x) => x[0])).toEqual(["🐈", "☕"]); // libellé exact/début d'abord
  expect(C.searchEmoji(data, "").length).toBe(3);
});

spec("A4", "mots entiers pour les mots-clés courts ; guitare → 🎸", () => {
  expect(C.suggestEmoji("Repas du soir")).toBe("🍳");
  expect(C.suggestEmoji("Repasser les chemises")).not.toBe("🍳");
  expect(C.suggestEmoji("Guitare")).toBe("🎸");
  expect(C.suggestEmoji("Appeler maman")).toBe("☎️");
});

spec("A4", "base complète : noms et mots-clés français", async () => {
  const fs = await import("node:fs").catch(() => null);
  // (Node : les tests sont lancés depuis la racine du dépôt ; navigateur : la page des tests est dans docs/)
  const data = fs ? JSON.parse(fs.readFileSync("docs/vendor/emoji-fr.json", "utf8"))
    : await (await fetch("vendor/emoji-fr.json")).json();
  C.registerEmojiData(data);
  try {
    expect(C.suggestEmoji("Girafe")).toBe("🦒");
    expect(C.suggestEmoji("Repasser les chemises")).toBe("👔");
    expect(C.suggestEmoji("Brosser les dents")).toBe("🦷");
    expect(C.suggestEmoji("Tondre xyzzy")).toBe("📌");
    expect(C.suggestEmoji("Muscler son cerveau")).toBe("🧠");
    // ancien défaut 🧠 remplacé, sauf si le titre parle vraiment de cerveau
    const old = C.normalizeState({ lists: [{ id: "l", name: "L", tasks: [{ id: "a", title: "Faire le suivi", emoji: "🧠", minutes: 5 }, { id: "b", title: "Muscler son cerveau", emoji: "🧠", minutes: 5 }, { id: "c", title: "Courses", emoji: "🧠", minutes: 5 }] }], routines: [{ id: "r", name: "R", items: [{ title: "Bilan", emoji: "🧠", minutes: 5 }] }], later: [{ id: "d", title: "Suivi", emoji: "🧠", minutes: 5 }] });
    expect(old.lists[0].tasks.map((t) => t.emoji)).toEqual(["📌", "🧠", "🛒"]);
    expect([old.routines[0].items[0].emoji, old.later[0].emoji]).toEqual([C.suggestEmoji("Bilan"), C.suggestEmoji("Suivi")]);
    expect(C.normalizeState(old)).toEqual(old);
  } finally { C.registerEmojiData(null); }
});

spec("A4", "renommer : l'emoji automatique suit, un emoji choisi reste", () => {
  let s = withTasks({ title: "Emails" });
  expect(tasks(s)[0].emoji).toBe("📧");
  s = C.updateTask(s, tid(s, 0), { title: "Courses" });
  expect(tasks(s)[0].emoji).toBe("🛒");
  s = C.updateTask(s, tid(s, 0), { emoji: "🦄" });
  s = C.updateTask(s, tid(s, 0), { title: "Emails" });
  expect(tasks(s)[0].emoji).toBe("🦄");
});

spec("A3", "durée prévue au format minuteur : saisie et lecture", () => {
  expect(C.parseDurationInput("25")).toBe(1500);
  expect(C.parseDurationInput("25:00")).toBe(1500);
  expect(C.parseDurationInput("1:30:00")).toBe(5400);
  expect(C.parseDurationInput("01:30:00")).toBe(5400);
  expect(C.parseDurationInput("90")).toBe(5400);
  expect(C.parseDurationInput("1h30")).toBe(5400);
  expect(C.parseDurationInput("19:42")).toBe(1182);
  expect(C.parseDurationInput("abc")).toBe(null);
  expect(C.parseDurationInput("")).toBe(null);
  let s = withTasks({ title: "A", minutes: 10 });
  s = C.updateTask(s, tid(s, 0), { durationSec: 5400 });
  expect(tasks(s)[0].minutes).toBe(90);
  s = C.updateTask(s, tid(s, 0), { durationSec: 1182 });
  expect(C.remainingSec(s, tid(s, 0), T0)).toBe(1182);
  expect(C.updateTask(s, tid(s, 0), { durationSec: 0 })).toEqual(s);
  s = C.updateTask(s, tid(s, 0), { durationSec: 999999 });
  expect(tasks(s)[0].minutes).toBe(600);
});

spec("A13", "insérer une tâche après une autre", () => {
  let s = withTasks("A", "B", "C");
  s = C.addTask(s, L(s), { title: "X" }, { afterId: tid(s, 0) });
  expect(tasks(s).map((t) => t.title)).toEqual(["A", "X", "B", "C"]);
  s = C.addTask(s, L(s), { title: "Y" }, { afterId: tid(s, 3) });
  expect(tasks(s).map((t) => t.title)).toEqual(["A", "X", "B", "C", "Y"]);
  s = C.addTask(s, L(s), { title: "Z" }, { afterId: "inconnu" });
  expect(tasks(s).map((t) => t.title).at(-1)).toBe("Z");
});

spec("A8", "supprimer la tâche en cours : la suivante prend sa place", () => {
  let s = withTasks({ title: "A", minutes: 10 }, { title: "B", minutes: 10 }, "C");
  s = C.startTask(s, L(s), null, T0);
  let d = C.deleteTask(s, tid(s, 0), T0 + min(1));
  expect(tasks(d).map((t) => t.title)).toEqual(["B", "C"]);
  expect(list(d).active!.taskId).toBe(tid(d, 0));
  expect(C.isRunning(d, L(d))).toBe(true); // enchaînement automatique activé par défaut
  d = C.deleteTask(C.updateSettings(s, { autoStartNext: false }), tid(s, 0), T0 + min(1));
  expect(C.isRunning(d, L(d))).toBe(false);
  expect(list(d).active!.taskId).toBe(tid(d, 0));
  const p = C.pauseTask(s, L(s), T0 + sec(30));
  const e = C.deleteTask(p, tid(p, 0), T0 + min(1));
  expect(list(e).active!.taskId).toBe(tid(e, 0));
  expect(C.isRunning(e, L(e))).toBe(false);
  const one = C.startTask(withTasks("Seule"), "main", null, T0);
  expect(list(C.deleteTask(one, tid(one, 0), T0)).active).toBe(null);
});

spec("A14", "notes, heure prévue, source et auteur conservés (normalisation, terminées, plus tard)", () => {
  let s = withTasks("A", "B");
  const raw = JSON.parse(JSON.stringify(s));
  Object.assign(raw.lists[0].tasks[0], { notes: "Lien : https://x.fr  mdp : 1234", plannedStart: "9:05", source: { kind: "clickup", ref: "86bz" }, createdBy: "claude" });
  Object.assign(raw.lists[0].tasks[1], { notes: 42, plannedStart: "25:00", source: { kind: "nimporte", ref: "x" }, createdBy: "pirate" });
  Object.assign(raw.lists[0], { date: "2026-12-05", schedule: { mode: "end_at", time: "21:30" }, writtenBy: "claude", updatedAtMs: 123 });
  s = C.normalizeState(raw);
  const [a, b] = tasks(s);
  expect([a.notes, a.plannedStart, a.source, a.createdBy]).toEqual(["Lien : https://x.fr  mdp : 1234", "09:05", { kind: "clickup", ref: "86bz" }, "claude"]);
  expect([b.notes, b.plannedStart, b.source, b.createdBy]).toEqual([undefined, undefined, undefined, undefined]);
  expect([list(s).date, list(s).schedule, list(s).writtenBy, list(s).updatedAtMs]).toEqual(["2026-12-05", { mode: "end_at", time: "21:30" }, "claude", 123]);
  expect(C.normalizeState({ ...raw, lists: [{ ...raw.lists[0], date: "05/12/2026" }] }).lists[0].date).toBe(undefined);
  const long = C.normalizeState({ ...raw, lists: [{ ...raw.lists[0], tasks: [{ title: "L", notes: "x".repeat(1500) }] }] });
  expect(long.lists[0].tasks[0].notes!.length).toBe(1000);
  s = C.updateTask(s, a.id, { notes: "  nouvelle note  " });
  expect(tasks(s)[0].notes).toBe("nouvelle note");
  s = C.updateTask(s, a.id, { notes: "" });
  expect(tasks(s)[0].notes).toBe(undefined);
  s = C.updateTask(s, a.id, { notes: "ok" });
  const d = C.completeTask(s, L(s), T0, a.id);
  expect([d.done[0].notes, d.done[0].source, d.done[0].date, d.done[0].createdBy]).toEqual(["ok", { kind: "clickup", ref: "86bz" }, "2026-12-05", "claude"]);
  const back = C.reopenDone(d, a.id, L(d));
  expect(tasks(back).find((t) => t.id === a.id)!.source).toEqual({ kind: "clickup", ref: "86bz" });
  expect((tasks(back).find((t) => t.id === a.id) as Partial<C.DoneTask>).date).toBe(undefined);
});

spec("A15", "heure prévue : les tâches d'avant sont raccourcies pour que le rendez-vous commence à l'heure", () => {
  const s = rdvState(45);
  const p = C.plan(s, L(s), T0);
  expect(p.tasks.map((x) => Math.round(x.factor * 100))).toEqual([75, 75, 100]);
  expect(p.tasks[2].startAtMs).toBe(T0 + min(45));
  expect(p.tasks[1].endAtMs).toBe(T0 + min(45));
  expect(p.segments).toEqual([{ endIndex: 1, deadlineAtMs: T0 + min(45), plannedSec: 3600, availableSec: 2700, factor: 0.75, late: false, rdv: true }]);
  expect(C.effectiveRemainingSec(s, tid(s, 0), T0)).toBe(1350); // 22:30 au lieu de 30:00
});

spec("A15", "heure prévue : avec de la marge, rien n'est allongé et le rendez-vous reste à son heure", () => {
  const s = rdvState(90, [10, 10, 20, 15]);
  const p = C.plan(s, L(s), T0);
  expect(p.tasks.map((x) => x.factor)).toEqual([1, 1, 1, 1]);
  expect([p.tasks[2].startAtMs, p.tasks[3].startAtMs]).toEqual([T0 + min(90), T0 + min(110)]);
  expect(p.segments[0].late).toBe(false);
});

spec("A15", "heure prévue : la contrainte suit la tâche quand on la déplace ; dépassée = signalée", () => {
  let s = rdvState(45);
  s = C.moveTask(s, tid(s, 2), -1); // le rendez-vous passe en 2e position
  const p = C.plan(s, L(s), T0);
  expect(p.tasks.map((x) => x.factor)).toEqual([1, 1, 1]); // 30 min avant lui, 45 dispo
  expect(p.tasks[1].startAtMs).toBe(T0 + min(45));
  const late = C.plan(rdvState(45), L(s), T0 + min(50));
  expect(late.segments[0].late).toBe(true);
  // l'heure prévue de la tâche en tête (pas commencée) fixe son début
  let h = withTasks({ title: "Rdv", minutes: 30 }, { title: "Après", minutes: 10 });
  h = { ...h, lists: h.lists.map((l) => ({ ...l, tasks: l.tasks.map((t, i) => (i === 0 ? { ...t, plannedStart: "09:30", plannedStartMs: T0 + min(30) } : t)) })) };
  expect(C.plan(h, L(h), T0).tasks.map((x) => x.startAtMs)).toEqual([T0 + min(30), T0 + min(60)]);
});

spec("A15", "heure prévue ancrée au jour de la liste datée (ou au jour où on la pose) ; effacée avec l'heure", () => {
  let s = withTasks("A", "B");
  s = C.updateTask(s, tid(s, 1), { plannedStart: "14:30" });
  expect(tasks(s)[1].plannedStartMs).toBe(undefined);
  const toMs = (date: string | null, hhmm: string) => (date ? Date.parse(`${date}T${hhmm}:00Z`) : Date.parse(`2026-12-07T${hhmm}:00Z`));
  const a = C.anchorPlanned(s, toMs);
  expect(tasks(a)[1].plannedStartMs).toBe(Date.parse("2026-12-07T14:30:00Z"));
  expect(C.anchorPlanned(a, toMs)).toBe(a); // rien à changer : même état
  const dated = { ...a, lists: a.lists.map((l) => ({ ...l, date: "2026-12-09" })) };
  expect(tasks(C.anchorPlanned(dated, toMs))[1].plannedStartMs).toBe(Date.parse("2026-12-09T14:30:00Z"));
  const cleared = C.updateTask(a, tid(a, 1), { plannedStart: "" });
  expect([tasks(cleared)[1].plannedStart, tasks(cleared)[1].plannedStartMs]).toEqual([undefined, undefined]);
  expect(C.normalizeState(JSON.parse(JSON.stringify(a))).lists[0].tasks[1].plannedStartMs).toBe(Date.parse("2026-12-07T14:30:00Z"));
});
