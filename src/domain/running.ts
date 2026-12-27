/**
 * Le minuteur, en lecture : ce qui tourne, le temps passé et le temps restant.
 *
 * Une liste a au plus une tâche en cours (`list.active`), toujours placée en tête. Le temps passé d'une
 * tâche = `spentSec` (déjà versé, à la milliseconde près) + la course en cours depuis `active.startedAtMs`.
 * Rien n'est perdu à la pause : mettre en pause ou reprendre ne fait bouger aucun temps ni aucune heure.
 */
import type { AppState, Ms, Task, TaskList } from "./types.ts";
import { getList, locateTask } from "./state.ts";

/** Durée prévue d'une tâche, en secondes. */
export const plannedSec = (t: Task): number => Math.round(t.minutes * 60);

export const isListRunning = (list: TaskList | null | undefined): boolean =>
  !!list && !!list.active && list.active.startedAtMs !== null && list.active.startedAtMs !== undefined;

/** Millisecondes de la course en cours d'une tâche (0 si elle ne tourne pas). */
function runningMs(list: TaskList, taskId: string, now: Ms): number {
  return list.active && list.active.taskId === taskId && isListRunning(list) ? Math.max(0, now - (list.active.startedAtMs as number)) : 0;
}

/** Arrondi à la milliseconde (évite les traînées d'arrondi comme 10.700000000000001). */
const toMs = (sec: number): number => Math.round(sec * 1000) / 1000;

/** Verse la course en cours dans le temps passé, à la milliseconde près, et met en pause (modifie `list`). */
export function bankRunningTime(list: TaskList, now: Ms): void {
  if (!isListRunning(list)) return;
  const t = list.tasks.find((x) => x.id === list.active!.taskId);
  if (t) t.spentSec = toMs(t.spentSec + runningMs(list, t.id, now) / 1000);
  list.active!.startedAtMs = null;
}

export const isRunning = (state: AppState, listId: string): boolean => isListRunning(getList(state, listId));

/** La tâche en cours d'une liste (en marche ou en pause). */
export function activeTask(state: AppState, listId: string): Task | null {
  const l = getList(state, listId);
  return l && l.active ? l.tasks.find((t) => t.id === l.active!.taskId) || null : null;
}

/** La tâche qui suivra la tâche en cours. */
export function nextTask(state: AppState, listId: string): Task | null {
  const l = getList(state, listId);
  return l && l.active ? l.tasks[1] || null : null;
}

/** Listes qui ont une tâche en cours. */
export const activeLists = (state: AppState): TaskList[] => state.lists.filter((l) => l.active);

/** La tâche en cours de la liste, ou à défaut la prochaine (tête de liste). */
export const headTask = (list: TaskList): Task | undefined =>
  list.active ? list.tasks.find((x) => x.id === list.active!.taskId) : list.tasks[0];

/** Temps passé sur une tâche, en secondes entières (comme affiché : « 2 min passées »). */
export function elapsedSec(state: AppState, taskId: string, now: Ms): number {
  const loc = locateTask(state, taskId);
  return loc ? Math.floor((Math.round(loc.task.spentSec * 1000) + runningMs(loc.list, taskId, now)) / 1000) : 0;
}

/**
 * Temps passé à la milliseconde près. Le planning s'en sert pour que les heures de fin estimées ne
 * tremblent pas d'une seconde à l'autre ; le minuteur affiché reste le même (arrondi au-dessus).
 */
export function preciseElapsedSec(state: AppState, taskId: string, now: Ms): number {
  const loc = locateTask(state, taskId);
  return loc ? loc.task.spentSec + runningMs(loc.list, taskId, now) / 1000 : 0;
}

/** Temps restant prévu (sans tenir compte des heures limites ; négatif en dépassement). */
export function remainingSec(state: AppState, taskId: string, now: Ms): number {
  const loc = locateTask(state, taskId);
  return loc ? plannedSec(loc.task) - elapsedSec(state, taskId, now) : 0;
}
