/** Les listes : créer, renommer, supprimer, ouvrir. */
import type { AppState, Ms } from "./types.ts";
import { getList, newList } from "./state.ts";
import { logRemoval } from "./history.ts";
import { newId, produce } from "./util.ts";

/** Crée une liste et l'ouvre. */
export function createList(state: AppState, name: string): AppState {
  return produce(state, (s) => {
    const list = newList(newId(), String(name ?? "").trim() || `Liste ${s.lists.length + 1}`);
    s.lists.push(list);
    s.currentListId = list.id;
  });
}

export function renameList(state: AppState, listId: string, name: string): AppState {
  const n = String(name ?? "").trim();
  if (!n || !getList(state, listId)) return state;
  return produce(state, (s) => {
    getList(s, listId)!.name = n;
  });
}

/** Supprime une liste et ses tâches (notées dans le journal) ; impossible pour la dernière liste. */
export function deleteList(state: AppState, listId: string, now: Ms): AppState {
  const index = state.lists.findIndex((l) => l.id === listId);
  if (index < 0 || state.lists.length < 2) return state;
  return produce(state, (s) => {
    const gone = s.lists[index];
    for (const t of [...gone.tasks].reverse()) logRemoval(s, gone, t, now, "list");
    s.lists.splice(index, 1);
    if (s.currentListId === listId) s.currentListId = (s.lists[index] || s.lists[index - 1]).id;
  });
}

export function setCurrentList(state: AppState, listId: string): AppState {
  if (!getList(state, listId) || state.currentListId === listId) return state;
  return { ...state, currentListId: listId };
}
