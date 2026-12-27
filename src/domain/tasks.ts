/** Les tâches : ajouter, modifier, retirer, réordonner, déplacer, « Plus tard ». */
import type { AppState, Ms, Task } from "./types.ts";
import { MAX_MINUTES, MIN_MINUTES, NOTES_MAX } from "./types.ts";
import { getList, locateTask } from "./state.ts";
import { bankRunningTime, isListRunning } from "./running.ts";
import { handOverMilestone, keepingMilestones } from "./milestones.ts";
import { handOverTimer, pinActiveFirst, startTask } from "./timer.ts";
import { logRemoval } from "./history.ts";
import { emojiFor, personalEmoji, suggestEmoji } from "./emoji.ts";
import { minutesFromSec, normalizeHHMM, parseQuickAdd, toMinutes } from "./time.ts";
import { clamp, isFiniteNumber, newId, produce } from "./util.ts";
import { releaseLocksIfUnconstrained } from "./schedule.ts";

export interface NewTask {
  /** Titre, éventuellement suivi d'une durée : « Emails 15m ». */
  title?: string;
  minutes?: unknown;
  emoji?: string;
}

export interface Placement {
  /** « top » : juste après la tâche en cours (sinon en tête) ; « bottom » : en fin de liste. */
  position?: "top" | "bottom";
  /** Juste après cette tâche (prioritaire sur `position`). */
  afterId?: string | null;
}

export function addTask(state: AppState, listId: string, { title, minutes, emoji }: NewTask = {}, { position = "bottom", afterId = null }: Placement = {}): AppState {
  const parsed = parseQuickAdd(title);
  if (!parsed.title || !getList(state, listId)) return state;
  const mins = toMinutes(minutes) ?? parsed.minutes;
  return produce(state, (s) => {
    const list = getList(s, listId)!;
    const task: Task = {
      id: newId(),
      emoji: String(emoji ?? "").trim() || emojiFor(state, parsed.title),
      title: parsed.title,
      minutes: mins !== null ? clamp(mins, MIN_MINUTES, MAX_MINUTES) : s.settings.defaultMinutes,
      spentSec: 0,
    };
    const after = afterId ? list.tasks.findIndex((t) => t.id === afterId) : -1;
    if (after >= 0) list.tasks.splice(after + 1, 0, task);
    else if (position === "top") list.tasks.splice(list.active ? 1 : 0, 0, task);
    else list.tasks.push(task);
  });
}

export interface TaskPatch {
  title?: string;
  minutes?: unknown;
  /** Durée prévue à la seconde près. */
  durationSec?: number;
  emoji?: string;
  notes?: string;
  /** « HH:MM », ou vide pour retirer. */
  plannedStart?: string | null;
  plannedStartMs?: Ms;
}

/**
 * Modifie une tâche, où qu'elle soit. Quand le titre change, un emoji automatique suit le nouveau titre ;
 * un emoji choisi à la main est gardé. Changer la durée prévue enlève un budget figé.
 */
export function updateTask(state: AppState, taskId: string, patch: TaskPatch = {}): AppState {
  if (!locateTask(state, taskId)) return state;
  return produce(state, (s) => {
    const { list, task: t } = locateTask(s, taskId)!;
    if ("title" in patch) {
      const v = String(patch.title ?? "").trim();
      const automatic = t.emoji === suggestEmoji(t.title) || t.emoji === personalEmoji(state, t.title);
      if (v && v !== t.title && !("emoji" in patch) && automatic) t.emoji = emojiFor(state, v);
      if (v) t.title = v;
    }
    if ("minutes" in patch) {
      const m = toMinutes(patch.minutes);
      if (m !== null) {
        t.minutes = m;
        delete t.lockedBudgetSec;
      }
    }
    if ("notes" in patch) {
      const n = String(patch.notes ?? "").trim().slice(0, NOTES_MAX);
      if (n) t.notes = n;
      else delete t.notes;
    }
    if ("plannedStart" in patch) {
      const p = normalizeHHMM(patch.plannedStart);
      if (p) t.plannedStart = p;
      else delete t.plannedStart;
      // l'instant est recalculé ensuite (anchorPlanned), sauf s'il est fourni
      if (p && isFiniteNumber(patch.plannedStartMs)) t.plannedStartMs = patch.plannedStartMs;
      else delete t.plannedStartMs;
      releaseLocksIfUnconstrained(list);
    }
    if ("durationSec" in patch) {
      const d = Number(patch.durationSec);
      if (Number.isFinite(d) && d >= 1) {
        t.minutes = minutesFromSec(d);
        delete t.lockedBudgetSec;
      }
    }
    if ("emoji" in patch) t.emoji = String(patch.emoji ?? "").trim() || emojiFor(state, t.title);
  });
}

/**
 * Supprime une tâche (notée dans le journal). Si c'était la tâche en cours, la suivante prend sa place
 * (elle démarre si le minuteur tournait et que « Lancer la suivante » est activé).
 */
export function deleteTask(state: AppState, taskId: string, now: Ms): AppState {
  if (!locateTask(state, taskId)) return state;
  return produce(state, (s) => {
    const { list, index } = locateTask(s, taskId)!;
    const wasActive = !!(list.active && list.active.taskId === taskId);
    const wasRunning = wasActive && isListRunning(list);
    handOverMilestone(list, index);
    if (wasActive) bankRunningTime(list, now);
    logRemoval(s, list, list.tasks[index], now, "delete");
    list.tasks.splice(index, 1);
    if (wasActive) {
      handOverTimer(list, wasRunning && s.settings.autoStartNext, now);
      if (list.alertedTaskId === taskId) list.alertedTaskId = null;
    }
  });
}

/** Une copie juste après l'originale (temps passé remis à zéro). */
export function duplicateTask(state: AppState, taskId: string): AppState {
  if (!locateTask(state, taskId)) return state;
  return produce(state, (s) => {
    const { list, index, task } = locateTask(s, taskId)!;
    const { finishByMs: _milestone, lockedBudgetSec: _lock, ...copy } = task;
    list.tasks.splice(index + 1, 0, { ...copy, id: newId(), spentSec: 0 });
  });
}

/** Monte (`delta` < 0) ou descend une tâche ; la tâche en cours reste en tête. */
export function moveTask(state: AppState, taskId: string, delta: number): AppState {
  const loc = locateTask(state, taskId);
  if (!loc) return state;
  const to = loc.index + delta;
  const top = loc.list.active ? 1 : 0;
  if (loc.index < top || to < top || to >= loc.list.tasks.length) return state;
  return produce(state, (s) => {
    const { list } = locateTask(s, taskId)!;
    keepingMilestones(list, () => {
      const [t] = list.tasks.splice(loc.index, 1);
      list.tasks.splice(to, 0, t);
    });
  });
}

/** Réordonne toute une liste (glisser-déposer) ; les ids absents gardent leur ordre, à la fin. */
export function reorderTasks(state: AppState, listId: string, orderedIds: string[]): AppState {
  if (!getList(state, listId)) return state;
  return produce(state, (s) => {
    const list = getList(s, listId)!;
    keepingMilestones(list, () => {
      const byId = new Map(list.tasks.map((t) => [t.id, t]));
      const out: Task[] = [];
      for (const id of orderedIds) {
        const t = byId.get(id);
        if (t) {
          out.push(t);
          byId.delete(id);
        }
      }
      list.tasks = out.concat([...byId.values()]);
      pinActiveFirst(list);
    });
  });
}

/** Fait d'une tâche de la file la tâche courante (glisser sur la carte « Maintenant »). */
export function promoteTask(state: AppState, listId: string, taskId: string, now: Ms): AppState {
  const l = getList(state, listId);
  if (!l) return state;
  const index = l.tasks.findIndex((t) => t.id === taskId);
  if (index <= 0) return state;
  if (isListRunning(l)) return startTask(state, listId, taskId, now);
  return produce(state, (s) => {
    const list = getList(s, listId)!;
    keepingMilestones(list, () => {
      list.tasks.unshift(list.tasks.splice(index, 1)[0]);
    });
    if (list.active) list.active = { taskId, startedAtMs: null };
  });
}

/** « Tout en haut » (juste après la tâche en cours) ou « Tout en bas ». */
export function moveTaskToEdge(state: AppState, taskId: string, edge: "top" | "bottom"): AppState {
  const loc = locateTask(state, taskId);
  if (!loc) return state;
  const top = loc.list.active ? 1 : 0;
  if (loc.index < top) return state; // la tâche en cours ne bouge pas
  const target = edge === "top" ? top : loc.list.tasks.length - 1;
  if (target === loc.index) return state;
  return produce(state, (s) => {
    const { list } = locateTask(s, taskId)!;
    keepingMilestones(list, () => {
      const [t] = list.tasks.splice(loc.index, 1);
      list.tasks.splice(target, 0, t);
    });
  });
}

/** Envoie une tâche en fin d'une autre liste (son minuteur s'arrête si c'était la tâche en cours). */
export function moveTaskToList(state: AppState, taskId: string, targetListId: string, now: Ms): AppState {
  const loc = locateTask(state, taskId);
  if (!loc || !getList(state, targetListId) || loc.list.id === targetListId) return state;
  return produce(state, (s) => {
    const { list, index } = locateTask(s, taskId)!;
    if (list.active && list.active.taskId === taskId) {
      bankRunningTime(list, now);
      list.active = null;
    }
    handOverMilestone(list, index);
    const [t] = list.tasks.splice(index, 1);
    delete t.lockedBudgetSec; // le budget figé valait pour les échéances de l'ancienne liste
    getList(s, targetListId)!.tasks.push(t);
  });
}

/** Met une tâche de côté dans « Plus tard » (notée dans le journal comme reportée). */
export function moveToLater(state: AppState, taskId: string, now: Ms): AppState {
  if (!locateTask(state, taskId)) return state;
  return produce(state, (s) => {
    const { list, index } = locateTask(s, taskId)!;
    if (list.active && list.active.taskId === taskId) {
      bankRunningTime(list, now);
      list.active = null;
    }
    handOverMilestone(list, index);
    logRemoval(s, list, list.tasks[index], now, "later");
    const [t] = list.tasks.splice(index, 1);
    delete t.lockedBudgetSec;
    s.later.push(t);
  });
}

/** Remet une tâche de « Plus tard » en fin de liste. */
export function reactivateLater(state: AppState, id: string, listId: string): AppState {
  const index = state.later.findIndex((t) => t.id === id);
  if (index < 0 || !getList(state, listId)) return state;
  return produce(state, (s) => {
    getList(s, listId)!.tasks.push(s.later.splice(index, 1)[0]);
  });
}

export function deleteLater(state: AppState, id: string): AppState {
  if (!state.later.some((t) => t.id === id)) return state;
  return produce(state, (s) => {
    s.later = s.later.filter((t) => t.id !== id);
  });
}
