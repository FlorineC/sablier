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

const DAY = 86400000;
/** Les terminées sont gardées 120 jours ; les notes des entrées d'historique, 14 jours. */
export const DONE_DAYS = 120;
export const HISTORY_NOTES_DAYS = 14;
/** Taille visée pour le document synchronisé : Firestore refuse tout document de plus de 1 Mio. */
export const DOC_BUDGET_BYTES = 700_000;

const byteLength = (x: unknown): number => new TextEncoder().encode(JSON.stringify(x)).length;

/**
 * Garde le document synchronisé sous la limite de Firestore. Sans cela, l'historique (terminées, journal
 * des suppressions, avec leurs notes) grossissait sans fin et, passé 1 Mio, plus AUCUNE écriture ne
 * passait (« non synchronisé » partout, connecteur compris).
 *  - terminées de plus de 120 jours retirées ; notes retirées des entrées de plus de 14 jours
 *    (le planificateur ne lit pas les notes de l'historique) ;
 *  - si c'est encore trop gros, les entrées les plus anciennes (terminées ou journal) partent d'abord.
 * Renvoie l'état tel quel s'il n'y a rien à faire.
 */
export function compactHistory(state: AppState, now: Ms): AppState {
  const doneLimit = now - DONE_DAYS * DAY, notesLimit = now - HISTORY_NOTES_DAYS * DAY;
  let changed = false;
  const strip = <T extends { notes?: string }>(t: T, at: Ms): T => {
    if (t.notes === undefined || at >= notesLimit) return t;
    changed = true;
    const { notes: _notes, ...rest } = t;
    return rest as T;
  };
  let done = state.done.filter((t) => !(t.completedAtMs < doneLimit)).map((t) => strip(t, t.completedAtMs));
  let trash = (state.trash || []).map((t) => strip(t, t.deletedAtMs));
  if (done.length !== state.done.length) changed = true;
  let excess = byteLength({ ...state, done, trash }) - DOC_BUDGET_BYTES;
  if (excess > 0) {
    // les plus anciennes d'abord, terminées et journal confondus
    const entries: Array<{ at: Ms; item: object }> = [
      ...done.map((t) => ({ at: t.completedAtMs, item: t })),
      ...trash.map((t) => ({ at: t.deletedAtMs, item: t })),
    ].sort((x, y) => x.at - y.at);
    const dropped = new Set<object>();
    for (const e of entries) {
      if (excess <= 0) break;
      dropped.add(e.item);
      excess -= byteLength(e.item) + 1;
    }
    done = done.filter((t) => !dropped.has(t));
    trash = trash.filter((t) => !dropped.has(t));
    changed = true;
  }
  return changed ? { ...state, done, trash } : state;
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
