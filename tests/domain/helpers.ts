/** Outils communs aux tests du domaine : instants fixes, raccourcis de lecture, états de départ. */
import * as C from "../../src/domain/index.ts";
import type { AppState, Plan, Task, TaskList } from "../../src/domain/index.ts";

/** Un instant fixe : le 17 novembre 2026, 8 h UTC. */
export const T0 = Date.UTC(2026, 10, 17, 8, 0, 0);
export const sec = (s: number) => s * 1000;
export const min = (m: number) => m * 60000;

/** Id de la liste ouverte. */
export const L = (s: AppState): string => s.currentListId;
export const list = (s: AppState, id?: string): TaskList => s.lists.find((l) => l.id === (id ?? s.currentListId))!;
export const tasks = (s: AppState, id?: string): Task[] => list(s, id).tasks;
export const titles = (arr: Array<{ title: string }>): string[] => arr.map((t) => t.title);
/** Id de la i-ème tâche de la liste (ouverte par défaut). */
export const tid = (s: AppState, i: number, id?: string): string => tasks(s, id)[i].id;

/** Un état neuf avec ces tâches dans « Ma liste » (« Titre » ou { title, minutes, emoji }). */
export function withTasks(...defs: Array<string | C.NewTask>): AppState {
  let s = C.createState();
  for (const d of defs) s = C.addTask(s, L(s), typeof d === "string" ? { title: d } : d);
  return s;
}

/** « Ma liste » [A 10, B 10] et « Cuisine » [Cuire 5] (ouverte). */
export function twoLists(): { s: AppState; l1: string; l2: string } {
  let s = withTasks({ title: "A", minutes: 10 }, { title: "B", minutes: 10 });
  const l1 = L(s);
  s = C.createList(s, "Cuisine");
  const l2 = L(s);
  s = C.addTask(s, l2, { title: "Cuire", minutes: 5 });
  return { s, l1, l2 };
}

// ---------------------------------------------------------------- heures limites
/** Une heure locale du 19 novembre 2026. */
export const at = (h: number, m: number): number => new Date(2026, 10, 19, h, m, 0).getTime();
export const NOW = at(14, 0);
/** Temps ajusté de chaque tâche du planning, en minutes arrondies. */
export const mins = (p: Plan): number[] => p.tasks.map((x) => Math.round(x.adjustedSec / 60));

/** Trois tâches (30, 30, 20 min par défaut) ; la 3e a un rendez-vous `rdvAfterMin` minutes après T0. */
export const rdvState = (rdvAfterMin: number, durations = [30, 30, 20]): AppState => {
  const s = withTasks(...durations.map((m, i) => ({ title: "T" + (i + 1), minutes: m })));
  return {
    ...s,
    lists: s.lists.map((l, k) => (k === 0 ? { ...l, tasks: l.tasks.map((t, i) => (i === 2 ? { ...t, plannedStart: "10:00", plannedStartMs: T0 + min(rdvAfterMin) } : t)) } : l)),
  };
};

// ---------------------------------------------------------------- synchro
export const titlesIn = (s: AppState, name: string): string[] => (s.lists.find((l) => l.name === name) || { tasks: [] as Task[] }).tasks.map((t) => t.title);
export const byName = (s: AppState, name: string): TaskList | undefined => s.lists.find((l) => l.name === name);

/** Version connue de tous : « Ma liste » [A, B] et « Cuisine » [Cuire]. */
export function synced(): AppState {
  let s = withTasks({ title: "A", minutes: 10 }, { title: "B", minutes: 10 });
  s = C.createList(s, "Cuisine");
  s = C.addTask(s, s.currentListId, { title: "Cuire", minutes: 20 });
  s = C.setCurrentList(s, s.lists[0].id);
  return C.commitStamp(C.createState(), s, T0, "pc");
}

/** Une modification datée, faite par l'appareil `who`. */
export const edit = (prev: AppState, next: AppState, t: number, who: string): AppState => C.commitStamp(prev, next, t, who);
