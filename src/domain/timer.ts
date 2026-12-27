/**
 * Le minuteur, en écriture : démarrer, mettre en pause, terminer, passer, régler le temps.
 * Invariant : la tâche en cours d'une liste est toujours en tête de sa liste.
 */
import type { AppState, Ms, TaskList } from "./types.ts";
import { MAX_MINUTES, MIN_MINUTES } from "./types.ts";
import { getList, locateTask } from "./state.ts";
import { bankRunningTime, headTask, isListRunning, isRunning, preciseElapsedSec } from "./running.ts";
import { hasDeadlines, plan } from "./schedule.ts";
import { keepingMilestones } from "./milestones.ts";
import { doneEntry } from "./history.ts";
import { minutesFromSec, toMinutes } from "./time.ts";
import { clamp, isFiniteNumber, produce } from "./util.ts";

/** Place la tâche en cours en tête de sa liste (modifie `list`). */
export function pinActiveFirst(list: TaskList): void {
  if (!list.active) return;
  const i = list.tasks.findIndex((t) => t.id === list.active!.taskId);
  if (i > 0) list.tasks.unshift(list.tasks.splice(i, 1)[0]);
}

/** Démarre (ou reprend) une tâche ; sans `taskId` : la tâche en cours, sinon la première. */
export function startTask(state: AppState, listId: string, taskId: string | null, now: Ms): AppState {
  const l = getList(state, listId);
  if (!l) return state;
  const target = taskId || (l.active && l.active.taskId) || (l.tasks[0] && l.tasks[0].id);
  if (!target || !l.tasks.some((t) => t.id === target)) return state;
  if (isListRunning(l) && l.active!.taskId === target) return state;
  return produce(state, (s) => {
    const list = getList(s, listId)!;
    bankRunningTime(list, now);
    keepingMilestones(list, () => {
      list.active = { taskId: target, startedAtMs: now };
      pinActiveFirst(list);
    });
  });
}

/**
 * Met en pause : le temps passé est versé à la tâche. Sous une heure limite, l'heure continue d'avancer
 * pendant la pause : la tâche en pause et les suivantes se partagent au prorata le temps qui reste, leur
 * temps affiché baisse donc pendant la pause (voir `plan`).
 */
export function pauseTask(state: AppState, listId: string, now: Ms): AppState {
  if (!isRunning(state, listId)) return state;
  return produce(state, (s) => bankRunningTime(getList(s, listId)!, now));
}

export const toggleTimer = (state: AppState, listId: string, now: Ms): AppState =>
  isRunning(state, listId) ? pauseTask(state, listId, now) : startTask(state, listId, null, now);

/** ±N minutes sur la tâche en cours (ou la prochaine). Sur un budget figé, c'est le budget qui bouge. */
export function adjustTime(state: AppState, listId: string, deltaMin: number): AppState {
  const l = getList(state, listId);
  if (!l || !l.tasks.length) return state;
  return produce(state, (s) => {
    const list = getList(s, listId)!;
    const t = headTask(list)!;
    if (isFiniteNumber(t.lockedBudgetSec)) t.lockedBudgetSec = clamp(t.lockedBudgetSec + deltaMin * 60, 1, MAX_MINUTES * 60);
    else t.minutes = clamp(t.minutes + deltaMin, MIN_MINUTES, MAX_MINUTES);
    list.alertedTaskId = null;
  });
}

/**
 * Fixe le temps RESTANT (secondes) de la tâche en cours (ou de la prochaine), sans heure limite :
 * le temps passé est gardé, la durée prévue devient « passé + restant ».
 */
export function setRemainingSec(state: AppState, listId: string, remaining: number | null, now: Ms): AppState {
  const r = Number(remaining);
  const l = getList(state, listId);
  if (remaining === null || !Number.isFinite(r) || r < 1 || !l || !l.tasks.length) return state;
  return produce(state, (s) => {
    const list = getList(s, listId)!;
    const t = headTask(list)!;
    if (isListRunning(list)) {
      bankRunningTime(list, now);
      list.active!.startedAtMs = now;
    }
    t.minutes = minutesFromSec(Math.min(r, MAX_MINUTES * 60) + Math.floor(t.spentSec)); // la fraction de seconde déjà passée reste dans l'affichage arrondi
    delete t.lockedBudgetSec;
    list.alertedTaskId = null;
  });
}

/** Même chose en minutes entières (connecteur). */
export function setRemaining(state: AppState, listId: string, remainingMin: unknown, now: Ms): AppState {
  const m = toMinutes(remainingMin);
  if (m === null) return state;
  const s = setRemainingSec(state, listId, m * 60, now);
  if (s === state) return state;
  return produce(s, (x) => {
    const t = headTask(getList(x, listId)!)!;
    t.minutes = clamp(t.minutes, MIN_MINUTES, MAX_MINUTES);
  });
}

/**
 * Fixe le temps restant AFFICHÉ de la tâche en cours (ou de la prochaine).
 * Sans heure limite : comme `setRemainingSec`. Sous une heure limite : la tâche reçoit exactement ce
 * temps (budget figé, la durée prévue ne change pas) et les autres tâches du tronçon se partagent le
 * reste ; si le temps demandé dépasse ce qui reste avant l'échéance, il est limité (`capped`).
 */
export function setShownRemaining(state: AppState, listId: string, sec: number | null, now: Ms): { state: AppState; capped: boolean } {
  const l = getList(state, listId);
  const r = Number(sec);
  if (!l || !l.tasks.length || sec === null || !Number.isFinite(r) || r < 1) return { state, capped: false };
  if (!hasDeadlines(l)) return { state: setRemainingSec(state, listId, r, now), capped: false };
  const head = headTask(l)!;
  const index = l.tasks.indexOf(head);
  const before = plan(state, listId, now);
  const segment = before.segments.find((g) => g.endIndex >= index); // tronçons dans l'ordre : le premier qui contient la tâche
  const start = before.tasks[index].startAtMs;
  const room = segment && segment.deadlineAtMs > start ? (segment.deadlineAtMs - start) / 1000 : Infinity;
  const want = Math.min(r, room);
  const next = produce(state, (s) => {
    const list = getList(s, listId)!;
    if (isListRunning(list)) {
      bankRunningTime(list, now);
      list.active!.startedAtMs = now;
    }
    const t = list.tasks[index];
    t.lockedBudgetSec = clamp(preciseElapsedSec(s, t.id, now) + want, 1, MAX_MINUTES * 60);
    list.alertedTaskId = null;
  });
  return { state: next, capped: r > room + 1 };
}

/** Le temps passé repart de zéro (durée prévue complète) ; une tâche qui tournait continue de tourner. */
export function resetTime(state: AppState, taskId: string, now: Ms): AppState {
  if (!locateTask(state, taskId)) return state;
  return produce(state, (s) => {
    const { list, task } = locateTask(s, taskId)!;
    task.spentSec = 0;
    task.minutes = clamp(Math.round(task.minutes), MIN_MINUTES, MAX_MINUTES);
    delete task.lockedBudgetSec;
    if (list.active && list.active.taskId === taskId && isListRunning(list)) list.active.startedAtMs = now;
    if (list.alertedTaskId === taskId) list.alertedTaskId = null;
  });
}

/**
 * Termine une tâche (par défaut la tâche en cours) : elle part dans « Terminées ».
 * Si c'était la tâche en cours, la suivante prend sa place ; elle démarre si le minuteur tournait et
 * que `startNext` le veut (par défaut : le réglage « Lancer la suivante quand je termine »).
 */
export function completeTask(state: AppState, listId: string, now: Ms, taskId?: string | null, startNext?: boolean): AppState {
  const l = getList(state, listId);
  if (!l) return state;
  const targetId = taskId || (l.active && l.active.taskId);
  const index = l.tasks.findIndex((t) => t.id === targetId);
  if (index < 0) return state;
  return produce(state, (s) => {
    const list = getList(s, listId)!;
    const wasActive = !!(list.active && list.active.taskId === targetId);
    const wasRunning = wasActive && isListRunning(list);
    if (wasActive) bankRunningTime(list, now);
    const [task] = list.tasks.splice(index, 1);
    s.done.unshift(doneEntry(task, list, now));
    if (list.alertedTaskId === targetId) list.alertedTaskId = null;
    if (wasActive) {
      handOverTimer(list, wasRunning && (startNext ?? s.settings.autoStartNext), now);
    }
  });
}

/** Après le départ de la tâche en cours : la suivante devient la tâche en cours (modifie `list`). */
export function handOverTimer(list: TaskList, start: boolean, now: Ms): void {
  const by = list.active && list.active.startedBy;
  const next = list.tasks[0];
  list.active = next ? { taskId: next.id, startedAtMs: start ? now : null, ...(by ? { startedBy: by } : {}) } : null;
}

/** Passe la tâche en cours en fin de liste ; la suivante prend sa place (et tourne si ça tournait). */
export function skipTask(state: AppState, listId: string, now: Ms): AppState {
  const l = getList(state, listId);
  if (!l || !l.active || l.tasks.length < 2) return state;
  return produce(state, (s) => {
    const list = getList(s, listId)!;
    const wasRunning = isListRunning(list);
    bankRunningTime(list, now);
    keepingMilestones(list, () => {
      const i = list.tasks.findIndex((t) => t.id === list.active!.taskId);
      list.tasks.push(list.tasks.splice(i, 1)[0]);
    });
    handOverTimer(list, wasRunning, now);
  });
}

/**
 * Note l'appareil `deviceId` sur chaque liste dont le minuteur vient d'être lancé ou relancé entre
 * `prev` et `next` (pour « alarmes seulement pour mes tâches »).
 */
export function markNewStarts(prev: AppState, next: AppState, deviceId: string): AppState {
  let out = next;
  for (const l of next.lists) {
    if (!isListRunning(l)) continue;
    const p = prev.lists.find((x) => x.id === l.id);
    const started = !p || !p.active || p.active.taskId !== l.active!.taskId || p.active.startedAtMs !== l.active!.startedAtMs;
    if (started) out = markStartedBy(out, l.id, deviceId);
  }
  return out;
}

/** Note l'appareil qui a lancé le minuteur d'une liste. */
export function markStartedBy(state: AppState, listId: string, deviceId: string): AppState {
  const l = getList(state, listId);
  if (!l || !l.active || !deviceId || l.active.startedBy === deviceId) return state;
  return produce(state, (s) => {
    getList(s, listId)!.active!.startedBy = deviceId;
  });
}
