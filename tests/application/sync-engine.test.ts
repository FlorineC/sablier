/**
 * Synchronisation : un test lisible par bug trouvé par les scénarios au hasard (sync-fuzz.test.ts).
 * Chaque test rejoue la situation avec des appareils et un serveur simulés.
 */
import { spec, expect } from "../testkit.ts";
import * as C from "../../src/domain/index.ts";
import type { AppState } from "../../src/domain/index.ts";
import { Device, Server, Simulation, random } from "./sync-sim.ts";
import type { NetworkProfile } from "./sync-sim.ts";

const FAST: NetworkProfile = { latency: 50, jitter: 0, lostReply: 0, listenError: 0 };
const titles = (s: AppState, list = 0) => s.lists[list].tasks.map((t) => t.title);

/** Serveur avec « Ma liste » [A, B, C] (A en cours) et deux appareils connectés, à jour. */
async function setup() {
  const sim = new Simulation();
  const server = new Server();
  let s = C.createState();
  for (const title of ["A", "B", "C"]) s = C.addTask(s, s.currentListId, { title, minutes: 10 });
  s = C.startTask(s, s.currentListId, null, sim.time);
  s = C.commitStamp(C.createState(), s, sim.time, "init");
  server.write(s);
  const phone = new Device("téléphone", sim, server, random(1), 0, { ...FAST }, s);
  const desktop = new Device("ordinateur", sim, server, random(2), 0, { ...FAST }, s);
  phone.connect();
  desktop.connect();
  await sim.runUntil(sim.time + 1000);
  const act = async (d: Device, change: (s: AppState, now: number) => AppState) => {
    d.store.commit(change(d.store.state, d.now));
    await sim.runUntil(sim.time + 2000);
  };
  return { sim, server, phone, desktop, act, listId: s.lists[0].id };
}

spec("G2", "une modification sur un appareil arrive sur l'autre", async () => {
  const { server, phone, desktop, act, listId } = await setup();
  await act(phone, (s) => C.addTask(s, listId, { title: "D" }));
  expect(titles(desktop.store.state)).toEqual(["A", "B", "C", "D"]);
  expect(titles(server.state!)).toEqual(["A", "B", "C", "D"]);
});

spec("G7", "appli relancée hors ligne avant le premier envoi : les modifications faites entre-temps sont envoyées", async () => {
  // avant : la version du serveur n'était enregistrée qu'au premier changement venu du serveur ; relancée,
  // l'appli prenait l'état local pour déjà synchronisé et les modifications étaient perdues ensuite
  const { sim, server, phone, act, listId } = await setup();
  phone.setOnline(false);
  phone.store.commit(C.addTask(phone.store.state, listId, { title: "Hors ligne" }));
  phone.connect(); // relancée aussitôt (avant même d'essayer d'envoyer), toujours hors ligne
  await sim.runUntil(sim.time + 1000);
  phone.setOnline(true);
  await act(phone, (s) => C.moveTask(s, s.lists[0].tasks[2].id, 1));
  await sim.runUntil(sim.time + 60000);
  expect(titles(server.state!)).toContain("Hors ligne");
});

spec("G10", "réponse d'envoi perdue : l'appareil reconnaît sa propre écriture (pas de faux conflit, le minuteur continue)", async () => {
  const { sim, server, phone, desktop, act, listId } = await setup();
  phone.net.lostReply = 1; // l'écriture a lieu, la réponse n'arrive jamais
  await act(phone, (s) => C.completeTask(s, listId, s.lists[0].active!.startedAtMs! + 60000)); // B démarre
  phone.net.lostReply = 0;
  await act(desktop, (s) => C.addTask(s, listId, { title: "D" })); // écrit par-dessus l'écriture du téléphone
  await act(phone, (s) => C.pauseTask(s, listId, phone.now));
  await sim.runUntil(sim.time + 60000);
  expect(phone.conflicts).toBe(0);
  const l = server.state!.lists[0];
  expect(titles(server.state!)).toEqual(["B", "C", "D"]);
  expect(l.active!.taskId).toBe(l.tasks[0].id);
  expect(C.sameData(phone.store.state.lists, server.state!.lists)).toBe(true);
});

spec("G10", "réponse perdue, puis hors ligne, appli relancée : l'appareil reconnaît encore sa propre écriture", async () => {
  // avant : chaque tentative d'envoi hors ligne passait pour « peut-être écrite » et seule la dernière était
  // gardée à la relance ; l'écriture réellement arrivée était oubliée, la fusion partait d'une vieille base
  // et le serveur l'emportait (la tâche mise en pause hors ligne repartait)
  const { sim, server, phone, act, desktop, listId } = await setup();
  phone.net.lostReply = 1;
  phone.store.commit(C.completeTask(phone.store.state, listId, phone.now)); // B démarre ; écrit, réponse perdue
  await sim.runUntil(sim.time + 470); // écrit sur le serveur, pas encore revenu au téléphone
  expect(titles(server.state!)).toEqual(["B", "C"]);
  phone.setOnline(false);
  phone.net.lostReply = 0;
  phone.store.commit(C.pauseTask(phone.store.state, listId, phone.now)); // hors ligne : B en pause
  await sim.runUntil(sim.time + 60000); // tentatives d'envoi hors ligne, abandonnées
  phone.connect(); // appli relancée
  await act(desktop, (s) => C.addTask(s, listId, { title: "D" })); // écrit par-dessus l'écriture du téléphone
  phone.setOnline(true);
  await sim.runUntil(sim.time + 60000);
  expect(phone.conflicts).toBe(0);
  const l = server.state!.lists[0];
  expect(titles(server.state!)).toEqual(["B", "C", "D"]);
  expect([l.active!.taskId, l.active!.startedAtMs]).toEqual([l.tasks[0].id, null]); // B toujours en pause
  expect(C.sameData(phone.store.state.lists, server.state!.lists)).toBe(true);
});

spec("G10", "versions reçues pendant un envoi lent : toutes prises en compte, rien n'est perdu", async () => {
  const { sim, server, phone, desktop, act, listId } = await setup();
  phone.net.latency = 3000; // envoi lent : les versions du serveur arrivent pendant l'envoi
  phone.store.commit(C.addTask(phone.store.state, listId, { title: "P" }));
  phone.sync.refresh(); // relecture lancée tôt : sa réponse (ancienne) arrivera en dernier
  await sim.runUntil(sim.time + 500);
  await act(desktop, (s) => C.addTask(s, listId, { title: "D" }));
  await sim.runUntil(sim.time + 60000);
  expect(C.sameData(phone.store.state.lists, server.state!.lists)).toBe(true);
  expect(titles(server.state!).sort()).toEqual(["A", "B", "C", "D", "P"]);
});

spec("G3", "terminée sur un appareil, mise « plus tard » sur l'autre en même temps : elle reste terminée", async () => {
  const { sim, server, phone, desktop, listId } = await setup();
  phone.setOnline(false);
  desktop.setOnline(false);
  const b = phone.store.state.lists[0].tasks[1].id;
  phone.store.commit(C.completeTask(phone.store.state, listId, phone.now, b));
  desktop.store.commit(C.moveToLater(desktop.store.state, b, desktop.now));
  desktop.setOnline(true); // l'ordinateur envoie d'abord : B « plus tard » sur le serveur
  await sim.runUntil(sim.time + 10000);
  phone.setOnline(true);
  await sim.runUntil(sim.time + 60000);
  const s = server.state!;
  expect(s.done.some((t) => t.id === b)).toBe(true);
  expect(s.later.some((t) => t.id === b)).toBe(false);
});

spec("G3", "supprimée sur un appareil, déplacée dans une autre liste sur l'autre en même temps : elle ne revient pas", async () => {
  const { sim, server, phone, desktop, act, listId } = await setup();
  await act(desktop, (s) => C.createList(s, "Maison"));
  phone.setOnline(false);
  desktop.setOnline(false);
  const c = phone.store.state.lists[0].tasks[2].id;
  phone.store.commit(C.deleteTask(phone.store.state, c, phone.now));
  const maison = desktop.store.state.lists[1].id;
  desktop.store.commit(C.moveTaskToList(desktop.store.state, c, maison, desktop.now));
  desktop.setOnline(true);
  await sim.runUntil(sim.time + 10000);
  phone.setOnline(true);
  await sim.runUntil(sim.time + 60000);
  const s = server.state!;
  expect(s.lists.some((l) => l.tasks.some((t) => t.id === c))).toBe(false);
  expect(listId).toBe(s.lists[0].id);
});

spec("G6", "journal des suppressions : relu, il garde les mêmes identifiants (sinon chaque appareil en inventait)", () => {
  let s = C.createState();
  s = C.addTask(s, s.currentListId, { title: "A" });
  const id = s.lists[0].tasks[0].id;
  s = C.moveToLater(s, id, 1000);
  s = C.reactivateLater(s, id, s.currentListId);
  s = C.deleteTask(s, id, 2000); // deux entrées pour la même tâche
  const once = C.normalizeState(JSON.parse(JSON.stringify(s)));
  const twice = C.normalizeState(JSON.parse(JSON.stringify(once)));
  expect(once.trash.map((t) => t.id)).toEqual([id, id]);
  expect(twice.trash).toEqual(once.trash);
});

spec("G8", "changements automatiques faits sans être à jour : remplacés par le serveur, puis refaits datés", async () => {
  const { sim, server, phone, listId } = await setup();
  let s = C.updateSettings(phone.store.state, { autoAdvance: true });
  phone.store.commit(s);
  await sim.runUntil(sim.time + 2000);
  phone.setOnline(false);
  phone.startTicking();
  await sim.runUntil(sim.time + 11 * 60000); // A (10 min) finie hors ligne : B démarre ici, sans date
  expect(titles(phone.store.state)).toEqual(["B", "C"]);
  expect(phone.sync.hasLocalChanges).toBe(false);
  phone.setOnline(true);
  await sim.runUntil(sim.time + 5000);
  s = server.state!;
  expect(titles(s)).toEqual(["B", "C"]); // refait, daté et envoyé une fois à jour
  expect(s.lists[0].active!.taskId).toBe(s.lists[0].tasks[0].id);
  expect(listId).toBe(s.lists[0].id);
});

spec("G2", "la liste ouverte est la même sur tous les appareils : celle choisie en dernier", async () => {
  const { phone, desktop, act } = await setup();
  await act(phone, (s) => C.createList(s, "Maison")); // la crée et l'ouvre sur le téléphone
  expect(desktop.store.state.lists.map((l) => l.name)).toEqual(["Ma liste", "Maison"]);
  expect(desktop.store.state.currentListId).toBe(desktop.store.state.lists[1].id);
  await act(desktop, (s) => C.setCurrentList(s, s.lists[0].id));
  expect(phone.store.state.currentListId).toBe(phone.store.state.lists[0].id);
});

spec("G2", "liste ouverte changée sur un appareil pendant une modification sur l'autre : le changement de liste gagne", () => {
  const base = C.createList(C.createState(), "Maison");
  const first = base.lists[0].id, home = base.lists[1].id;
  const local = C.setCurrentList(base, first); // ici : retour sur la première liste
  const remote = C.addTask(base, home, { title: "Linge" }); // là-bas : ajout dans « Maison », ouverte
  expect(C.mergeStates(local, remote, base, 1_000_000, "ici").state.currentListId).toBe(first);
  // sans changement de liste ici, celle du serveur est gardée
  expect(C.mergeStates(C.addTask(base, first, { title: "Mails" }), C.setCurrentList(base, first), base, 1_000_000, "ici").state.currentListId).toBe(first);
});

spec("G11", "document trop gros sur le serveur (historique) : la prochaine modification le ramène sous la limite et passe", async () => {
  // avant : l'historique grossissait sans fin ; passé 1 Mio, Firestore refusait toute écriture (« non synchronisé » partout)
  const { sim, server, phone, desktop, act, listId } = await setup();
  const big = C.normalizeState(JSON.parse(server.raw!));
  const notes = "x".repeat(900);
  big.done = Array.from({ length: 1400 }, (_, i) => ({ id: "d" + i, title: "Fait " + i, emoji: "✅", minutes: 10, spentSec: 600, notes, completedAtMs: sim.time - i * 60000, listId, listName: "Ma liste" }));
  server.write(C.commitStamp(null, big, sim.time, "ancien"));
  await sim.runUntil(sim.time + 2000);
  expect(new TextEncoder().encode(server.raw!).length > 1048576).toBe(true);
  await act(phone, (s) => C.addTask(s, listId, { title: "D" }));
  await sim.runUntil(sim.time + 60000);
  expect(new TextEncoder().encode(server.raw!).length <= 1048576).toBe(true);
  expect(titles(server.state!)).toContain("D");
  expect(server.state!.done[0].id).toBe("d0"); // les plus récentes sont gardées
  expect(C.sameData(desktop.store.state.lists, server.state!.lists)).toBe(true);
});
