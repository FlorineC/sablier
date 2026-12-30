/** L'état racine : création, et accès aux listes et aux tâches. */
import type { AppState, Task, TaskList } from "./types.ts";
import { MAIN_LIST_ID, MAIN_LIST_NAME } from "./types.ts";
import { DEFAULT_SETTINGS } from "./settings.ts";

export function newList(id: string, name: string): TaskList {
  return { id, name, tasks: [], active: null, alertedTaskId: null };
}

/** État d'une première installation : une liste vide « Ma liste ». */
export function createState(): AppState {
  return {
    version: 3,
    lists: [newList(MAIN_LIST_ID, MAIN_LIST_NAME)],
    currentListId: MAIN_LIST_ID,
    later: [],
    done: [],
    trash: [],
    requests: [],
    routines: [],
    agenda: [],
    settings: { ...DEFAULT_SETTINGS },
    updatedAtMs: 0,
    history: [],
    writer: null,
  };
}

export function getList(state: AppState, listId: string | null | undefined): TaskList | null {
  return state.lists.find((l) => l.id === listId) || null;
}

/** La liste ouverte (ou la première si elle a disparu). */
export function currentList(state: AppState): TaskList {
  return getList(state, state.currentListId) || state.lists[0];
}

export interface TaskLocation {
  list: TaskList;
  index: number;
  task: Task;
}

/** Où se trouve une tâche (dans les listes seulement, pas « Plus tard »). */
export function locateTask(state: AppState, taskId: string): TaskLocation | null {
  for (const list of state.lists) {
    const index = list.tasks.findIndex((t) => t.id === taskId);
    if (index >= 0) return { list, index, task: list.tasks[index] };
  }
  return null;
}

/** La liste qui contient une tâche. */
export const listOfTask = (state: AppState, taskId: string): TaskList | null => locateTask(state, taskId)?.list ?? null;
