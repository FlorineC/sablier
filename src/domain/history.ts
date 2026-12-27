/**
 * Ce qui sort des listes : tâches terminées (`done`), tâches retirées sans être faites (`trash`, le
 * « journal des suppressions » que lit le planificateur) et réponses du connecteur (`requests`).
 */
import type { AppState, DoneTask, Ms, RemovalKind, Task, TaskList } from "./types.ts";
import { getList } from "./state.ts";
import { produce } from "./util.ts";

export const TRASH_MAX = 2000;
export const TRASH_DAYS = 90;
export const REQUESTS_MAX = 50;

/** Note une tâche qui quitte une liste sans être faite (modifie `s`). Les entrées de plus de 90 jours partent. */
export function logRemoval(s: AppState, list: TaskList, task: Task, now: Ms, how: RemovalKind): void {
  const { finishByMs: _milestone, lockedBudgetSec: _lock, ...t } = task;
  const entry = { ...t, deletedAtMs: now, how, listId: list.id, listName: list.name, ...(list.date ? { date: list.date } : {}) };
  const limit = now - TRASH_DAYS * 86400000;
  s.trash = [entry, ...(s.trash || []).filter((x) => x.deletedAtMs >= limit)].slice(0, TRASH_MAX);
}

/** Entrée de l'historique pour une tâche terminée maintenant. */
export function doneEntry(task: Task, list: TaskList, now: Ms): DoneTask {
  const { finishByMs: _milestone, lockedBudgetSec: _lock, ...rest } = task;
  return { ...rest, completedAtMs: now, listId: list.id, listName: list.name, ...(list.date ? { date: list.date } : {}) };
}

export function doneStats(state: AppState): { count: number; spentSec: number; estimatedSec: number } {
  return {
    count: state.done.length,
    spentSec: state.done.reduce((a, t) => a + t.spentSec, 0),
    estimatedSec: state.done.reduce((a, t) => a + t.minutes * 60, 0),
  };
}

/** Remet une tâche terminée dans sa liste (ou la liste de secours, ou la première). */
export function reopenDone(state: AppState, id: string, fallbackListId?: string): AppState {
  const idx = state.done.findIndex((t) => t.id === id);
  if (idx < 0) return state;
  return produce(state, (s) => {
    const [{ completedAtMs: _c, listId, listName: _n, date: _d, ...task }] = s.done.splice(idx, 1);
    const target = getList(s, listId) || getList(s, fallbackListId) || s.lists[0];
    target.tasks.push(task);
  });
}

export function clearDone(state: AppState): AppState {
  if (!state.done.length) return state;
  return produce(state, (s) => {
    s.done = [];
  });
}

export const doneForList = (state: AppState, listId: string): DoneTask[] => state.done.filter((d) => d.listId === listId);

/** Liste vidée parce que tout est fait (pour la petite fête). */
export function isListCleared(state: AppState, listId: string): boolean {
  const l = getList(state, listId);
  return !!l && l.tasks.length === 0 && state.done.some((d) => d.listId === listId);
}
