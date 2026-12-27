/** Tests du domaine — Persistance : lecture, import, synchro (G). */
import { spec, expect } from "../testkit.ts";
import * as C from "../../src/domain/index.ts";
import { T0, sec, min, L, list, tasks, titles, tid, withTasks, titlesIn, byName, synced, edit } from "./helpers.ts";

spec("G2", "un état neuf a updatedAtMs = 0", () => {
  expect(C.createState().updatedAtMs).toBe(0);
});

spec("G3", "même version = même date et même auteur (l'écho de sa propre écriture est reconnu)", () => {
  const local = C.stamp(withTasks("A"), 1000, "moi");
  expect(C.sameVersion(local, JSON.parse(JSON.stringify(local)))).toBe(true);
  expect(C.sameVersion(local, C.stamp(withTasks("B"), 2000, "x"))).toBe(false);
  expect(C.sameVersion(local, { ...local, writer: "x" })).toBe(false);
  expect(C.sameVersion(local, null)).toBe(false);
});

spec("G4", "migre la v2 (liste unique) vers « Ma liste »", () => {
  const v2 = {
    version: 2,
    tasks: [{ id: "t1", emoji: "📝", title: "Point", minutes: 20, spentSec: 30 }, { id: "t2", title: "Autre", minutes: 5 }],
    active: { taskId: "t2", startedAtMs: 1000 },
    later: [{ id: "n1", title: "Plus tard", minutes: 5 }],
    done: [{ id: "d1", title: "Fait", minutes: 5, spentSec: 60, completedAtMs: 9 }],
    routines: [{ id: "r1", name: "Matin", items: [{ title: "Café", emoji: "☕", minutes: 10 }] }],
    settings: { sound: false },
    updatedAtMs: 42,
  };
  const s = C.normalizeState(v2);
  expect(s.version).toBe(3);
  expect(s.lists).toHaveLength(1);
  expect(s.lists[0].name).toBe("Ma liste");
  expect(titles(s.lists[0].tasks)).toEqual(["Autre", "Point"]); // tâche en cours épinglée en tête
  expect(s.lists[0].active).toEqual({ taskId: "t2", startedAtMs: 1000 });
  expect(s.lists[0].tasks[1].spentSec).toBe(30);
  expect(titles(s.later)).toEqual(["Plus tard"]);
  expect(s.done[0].listName).toBe("Ma liste");
  expect(s.routines[0].items).toEqual([{ title: "Café", emoji: "☕", minutes: 10 }]);
  expect(s.settings.sound).toBe(false);
  expect(s.updatedAtMs).toBe(42);
});

spec("G4", "migre la v1 (focus, notNow, presets)", () => {
  const s = C.normalizeState({
    focus: null, notNow: [{ id: "n1", emoji: "📦", title: "Plus tard", minutes: 5 }],
    presets: [{ id: "p1", name: "Matin", items: [{ emoji: "☕", title: "Café", minutes: 10 }] }],
    tasks: [{ id: "t1", emoji: "📝", title: "Point", minutes: 20 }], updatedAtMs: 7,
  });
  expect(s.lists[0].tasks).toEqual([{ id: "t1", emoji: "📝", title: "Point", minutes: 20, spentSec: 0 }]);
  expect(titles(s.later)).toEqual(["Plus tard"]);
  expect(s.routines[0].name).toBe("Matin");
  expect(s.settings).toEqual(C.DEFAULT_SETTINGS);
});

spec("G4", "nettoie les données invalides (ids dupliqués entre listes, liste courante inconnue)", () => {
  const s = C.normalizeState({
    version: 3,
    lists: [
      { id: "a", name: "", tasks: [null, { title: "" }, { id: "x", title: "Ok", minutes: -3 }], active: { taskId: "zz", startedAtMs: 5 } },
      { id: "a", name: "Doublon", tasks: [{ id: "x", title: "Même id" }] },
    ],
    currentListId: "inconnue",
    settings: { sound: "oui", defaultMinutes: 9999, theme: "fluo" },
  });
  expect(s.lists).toHaveLength(2);
  expect(s.lists[0].name).toBe("Liste 1");
  expect(s.lists[0].id).not.toBe(s.lists[1].id);
  expect(s.lists[0].tasks[0].minutes).toBe(1);
  expect(s.lists[0].tasks[0].id).not.toBe(s.lists[1].tasks[0].id);
  expect(s.lists[0].active).toBeNull();
  expect(s.currentListId).toBe(s.lists[0].id);
  expect(s.settings).toEqual({ ...C.DEFAULT_SETTINGS, defaultMinutes: 600 });
});

spec("G4", "normalizeState(null) / lists vide donnent un état neuf", () => {
  expect(C.normalizeState(null)).toEqual(C.createState());
  expect(C.normalizeState({ version: 3, lists: [] }).lists).toHaveLength(1);
});

spec("G5", "import : texte valide → état normalisé ; texte invalide → null", () => {
  const s = withTasks("A");
  const back = C.importData(JSON.stringify(s));
  expect(titles(back!.lists[0].tasks)).toEqual(["A"]);
  expect(C.importData("pas du json")).toBeNull();
  expect(C.importData("[1,2]")).toBeNull();
  expect(C.importData("{}")).toBeNull();
});

spec("G3", "l'état distant reçu garde les signaux déjà donnés sur cet appareil", () => {
  let s = withTasks({ title: "A", minutes: 1 }, "B");
  s = C.startTask(s, L(s), null, T0);
  const fired = C.checkTimeUp(s, T0 + min(2)).state;
  const remote = C.stamp(C.renameList(s, L(s), "Renommée"), T0 + min(3), "pc");
  const merged = C.carryLocalFlags(fired, remote);
  expect(C.checkTimeUp(merged, T0 + min(3)).fired).toEqual([]);
  expect(list(merged).name).toBe("Renommée");
  expect(merged.updatedAtMs).toBe(remote.updatedAtMs);
});

spec("G6", "journal des suppressions : supprimer, plus tard, supprimer une liste", () => {
  let s = withTasks("A", "B", "C");
  const raw = JSON.parse(JSON.stringify(s));
  raw.lists[0].date = "2026-12-05";
  raw.lists[0].tasks[0].source = { kind: "cinepride", ref: "TIGER" };
  s = C.normalizeState(raw);
  expect(s.trash).toEqual([]);
  s = C.deleteTask(s, tid(s, 0), T0);
  expect(s.trash.map((x) => [x.title, x.how, x.date, x.deletedAtMs, x.source && x.source.ref])).toEqual([["A", "delete", "2026-12-05", T0, "TIGER"]]);
  s = C.moveToLater(s, tid(s, 0), T0 + sec(1));
  expect(s.trash[0].how).toBe("later");
  s = C.createList(s, "Autre");
  s = C.deleteList(s, "main", T0 + sec(2));
  expect(s.trash.map((x) => x.title)).toEqual(["C", "B", "A"]);
  expect(s.trash[0].how).toBe("list");
  const re = C.normalizeState(JSON.parse(JSON.stringify(s)));
  expect(re.trash.length).toBe(3);
  // durée de conservation et taille bornées
  const z = withTasks("Z");
  const old = C.normalizeState({ ...JSON.parse(JSON.stringify(z)), trash: [{ id: "x", title: "Vieux", minutes: 5, deletedAtMs: T0 - 100 * 86400000 }] });
  expect(old.trash.length).toBe(1);
  expect(C.deleteTask(old, tid(old, 0), T0).trash.map((x) => x.title)).toEqual(["Z"]);
});

spec("G6", "heure de modification du contenu d'une liste (pas du minuteur)", () => {
  let s = withTasks("A", "B");
  let n = C.stampLists(s, C.startTask(s, L(s), null, T0), T0);
  expect(list(n).updatedAtMs).toBe(undefined); // démarrer le minuteur ne compte pas
  n = C.stampLists(n, C.updateTask(n, tid(n, 1), { title: "B2" }), T0 + 5);
  expect(list(n).updatedAtMs).toBe(T0 + 5);
  n = C.stampLists(n, C.completeTask(n, L(n), T0 + 9), T0 + 9);
  expect(list(n).updatedAtMs).toBe(T0 + 9);
  const other = C.createList(n, "X");
  expect(C.stampLists(n, other, T0 + 20).lists[0].updatedAtMs).toBe(T0 + 9);
});

spec("G9", "chaque modification est datée après la version dont elle part (horloge en retard)", () => {
  const base = C.stamp(withTasks("A"), T0 + min(5), "pc"); // l'horloge du PC avance de 5 min
  const next = C.commitStamp(base, C.deleteTask(base, tid(base, 0), T0), T0, "tel"); // le téléphone retarde
  expect(next.updatedAtMs > base.updatedAtMs).toBe(true);
  expect(C.nextStamp(1000, 5000)).toBe(5000);
  expect(C.nextStamp(9000, 5000)).toBe(9001);
  const renamed = C.commitStamp(base, C.updateTask(base, tid(base, 0), { title: "A2" }), T0, "tel");
  expect(list(renamed).updatedAtMs).toBe(renamed.updatedAtMs);
});

spec("G7", "fusion : une liste modifiée d'un seul côté garde la modification, de chaque côté", () => {
  const base = synced();
  const cuisine = byName(base, "Cuisine")!.id;
  const remote = edit(base, C.addTask(base, cuisine, { title: "Laver", minutes: 5 }), T0 + 100, "tel");
  const local = edit(base, C.updateTask(base, tid(base, 1), { title: "B modifiée" }), T0 + 50, "pc");
  const m = C.mergeStates(local, remote, base, T0 + 200, "pc");
  expect(titlesIn(m.state, "Ma liste")).toEqual(["A", "B modifiée"]);
  expect(titlesIn(m.state, "Cuisine")).toEqual(["Cuire", "Laver"]);
  expect(m.conflicts).toEqual([]);
  expect(m.state.updatedAtMs > remote.updatedAtMs).toBe(true);
});

spec("G7", "fusion : appareil réveillé périmé — la journée planifiée ailleurs n'est jamais perdue", () => {
  const base = synced(); // hier
  // ce matin, sur le téléphone : la liste est replanifiée
  let tel = base;
  for (const id of tasks(tel).map((t) => t.id)) tel = C.deleteTask(tel, id, T0 + min(60));
  for (const t of ["Plan A", "Plan B", "Plan C"]) tel = C.addTask(tel, L(tel), { title: t, minutes: 30 });
  tel = edit(base, tel, T0 + min(61), "tel");
  // le PC se réveille avec l'état d'hier et modifie la même liste avant d'avoir reçu la nouvelle version
  const pc = edit(base, C.addTask(C.startTask(base, L(base), null, T0 + min(90)), L(base), { title: "Ajout PC", minutes: 5 }), T0 + min(90), "pc");
  const m = C.mergeStates(pc, tel, base, T0 + min(91), "pc");
  expect(titlesIn(m.state, "Ma liste")).toEqual(["Plan A", "Plan B", "Plan C", "Ajout PC"]);
  expect(list(m.state).active).toBe(null); // « A » démarrée sur le PC mais supprimée sur le téléphone : la suppression l'emporte
  // même chose si le PC n'a rien ajouté : la version du téléphone est reprise telle quelle
  const pc2 = edit(base, C.startTask(base, L(base), null, T0 + min(90)), T0 + min(90), "pc");
  const m2 = C.mergeStates(pc2, tel, base, T0 + min(91), "pc");
  expect(titlesIn(m2.state, "Ma liste")).toEqual(["Plan A", "Plan B", "Plan C"]);
  expect(m2.state.updatedAtMs).toBe(tel.updatedAtMs);
});

spec("G7", "fusion : listes créées, supprimées d'un côté, modifiées de l'autre", () => {
  const base = synced();
  const cuisine = byName(base, "Cuisine")!.id;
  // serveur : crée « Courses », supprime « Cuisine » ; ici : crée « Sport »
  let remote = C.createList(base, "Courses");
  remote = C.deleteList(remote, cuisine, T0 + 10);
  remote = edit(base, remote, T0 + 10, "tel");
  const local = edit(base, C.createList(base, "Sport"), T0 + 5, "pc");
  let m = C.mergeStates(local, remote, base, T0 + 20, "pc");
  expect(m.state.lists.map((l) => l.name).sort()).toEqual(["Courses", "Ma liste", "Sport"]);
  // supprimée là-bas mais modifiée ici : gardée
  const local2 = edit(base, C.addTask(base, cuisine, { title: "Éplucher" }), T0 + 5, "pc");
  m = C.mergeStates(local2, remote, base, T0 + 20, "pc");
  expect(titlesIn(m.state, "Cuisine")).toEqual(["Cuire", "Éplucher"]);
  // supprimée ici, inchangée là-bas : reste supprimée ; modifiée là-bas : gardée
  const local3 = edit(base, C.deleteList(base, cuisine, T0 + 5), T0 + 5, "pc");
  const remote3 = edit(base, C.addTask(base, L(base), { title: "C" }), T0 + 10, "tel");
  expect(C.mergeStates(local3, remote3, base, T0 + 20, "pc").state.lists.some((l) => l.id === cuisine)).toBe(false);
  const remote4 = edit(base, C.addTask(base, cuisine, { title: "Servir" }), T0 + 10, "tel");
  expect(titlesIn(C.mergeStates(local3, remote4, base, T0 + 20, "pc").state, "Cuisine")).toEqual(["Cuire", "Servir"]);
});

spec("G7", "fusion : terminées, suppressions et requêtes réunies ; routines et réglages d'un seul côté gardés", () => {
  const base = synced();
  let remote = C.completeTask(C.startTask(base, L(base), null, T0), L(base), T0 + 10);
  remote = { ...remote, requests: [{ id: "r1", atMs: T0 + 10, result: "{}" }] };
  remote = edit(base, remote, T0 + 10, "tel");
  const cuisine = byName(base, "Cuisine")!.id;
  let local = C.deleteTask(base, tasks(base, cuisine)[0].id, T0 + 5);
  local = C.createRoutine(local, "Soir", [{ title: "Lire", minutes: 10 }]);
  local = C.updateSettings(local, { theme: "dark" });
  local = edit(base, local, T0 + 5, "pc");
  const m = C.mergeStates(local, remote, base, T0 + 20, "pc").state;
  expect(m.done.map((t) => t.title)).toEqual(["A"]);
  expect(m.trash.map((t) => t.title)).toContain("Cuire");
  expect(m.requests.map((r) => r.id)).toEqual(["r1"]);
  expect(m.routines.map((r) => r.name)).toContain("Soir");
  expect(m.settings.theme).toBe("dark");
  expect(titlesIn(m, "Ma liste")).toEqual(["B"]);
  expect(titlesIn(m, "Cuisine")).toEqual([]);
});

spec("G7", "fusion sans version connue : le serveur l'emporte, les tâches créées ici sont gardées", () => {
  const remote = C.commitStamp(C.createState(), withTasks("Serveur"), T0 + 10, "tel");
  const local = C.commitStamp(C.createState(), C.createList(withTasks("Ici"), "Perso"), T0, "pc");
  const m = C.mergeStates(local, remote, null, T0 + 20, "pc").state;
  expect(titlesIn(m, "Ma liste")).toEqual(["Serveur", "Ici"]);
  expect(m.lists.map((l) => l.name)).toContain("Perso");
});

spec("G7", "fusion tâche par tâche : chaque champ modifié d'un seul côté est gardé ; même champ des deux côtés : le serveur", () => {
  const base = synced();
  const b = tid(base, 1);
  const tel = edit(base, C.updateTask(base, b, { title: "B renommée" }), T0 + 10, "tel");
  const pc = edit(base, C.updateTask(base, b, { minutes: 45, notes: "lien" }), T0 + 20, "pc");
  let m = C.mergeStates(pc, tel, base, T0 + 30, "pc");
  const t = tasks(m.state)[1];
  expect([t.title, t.minutes, t.notes]).toEqual(["B renommée", 45, "lien"]);
  expect(m.conflicts).toEqual([]);
  const pc2 = edit(base, C.updateTask(base, b, { title: "B du PC" }), T0 + 20, "pc");
  m = C.mergeStates(pc2, tel, base, T0 + 30, "pc");
  expect(tasks(m.state)[1].title).toBe("B renommée");
  expect(m.conflicts).toEqual(["Ma liste"]);
});

spec("G7", "fusion : une tâche supprimée d'un côté le reste, même modifiée de l'autre (y compris sans journal)", () => {
  const base = synced();
  const [a, b] = [tid(base, 0), tid(base, 1)];
  // téléphone d'une ancienne version : supprime sans rien noter dans le journal
  const tel = edit(base, { ...base, lists: base.lists.map((l, i) => (i === 0 ? { ...l, tasks: l.tasks.filter((t) => t.id !== b) } : l)) }, T0 + 10, "tel");
  // PC périmé : a fait tourner « B » (temps passé) puis l'a mise en pause
  let pc = C.startTask(base, L(base), b, T0 + 20);
  pc = edit(base, C.pauseTask(pc, L(pc), T0 + min(5)), T0 + min(5), "pc");
  const m = C.mergeStates(pc, tel, base, T0 + min(6), "pc");
  expect(titlesIn(m.state, "Ma liste")).toEqual(["A"]);
  expect(tasks(m.state)[0].id).toBe(a);
  // et dans l'autre sens : supprimée ici, renommée sur le serveur → supprimée
  const pc2 = edit(base, C.deleteTask(base, b, T0 + 5), T0 + 5, "pc");
  const tel2 = edit(base, C.updateTask(base, b, { title: "B2" }), T0 + 10, "tel");
  expect(titlesIn(C.mergeStates(pc2, tel2, base, T0 + 20, "pc").state, "Ma liste")).toEqual(["A"]);
});

spec("G7", "fusion : ordre du côté qui a réordonné, ajouts à leur place ; réglages champ par champ", () => {
  const base = synced();
  const [a, b] = [tid(base, 0), tid(base, 1)];
  const pc = edit(base, C.moveTask(base, b, -1), T0 + 10, "pc"); // B avant A
  let tel = C.addTask(base, L(base), { title: "C", minutes: 5 });
  tel = C.updateSettings(tel, { sound: false });
  tel = edit(base, tel, T0 + 20, "tel");
  const pcS = edit(pc, C.updateSettings(pc, { theme: "dark" }), T0 + 30, "pc");
  const m = C.mergeStates(pcS, tel, base, T0 + 40, "pc").state;
  expect(titlesIn(m, "Ma liste")).toEqual(["B", "A", "C"]);
  expect([m.settings.theme, m.settings.sound]).toEqual(["dark", false]);
  expect(tasks(m).map((t) => t.id).slice(0, 2)).toEqual([b, a]);
});
