/**
 * « Fins voulues » (jalons). Une fin voulue appartient à une PLACE dans la file, pas à une tâche :
 * elle est enregistrée sur la tâche juste avant elle (`task.finishByMs`), ou sur la liste pour la fin
 * de liste (`list.finishByMs`). Quand on réordonne, chaque jalon reste à sa position.
 */
import type { AppState, Ms, Task, TaskList } from "./types.ts";
import { getList, locateTask } from "./state.ts";
import { isFiniteNumber, produce } from "./util.ts";
import { releaseLocksIfUnconstrained } from "./schedule.ts";

/** Les jalons par position : `gaps[i]` = fin voulue après la i-ème tâche (ou null). */
export const milestonePositions = (tasks: Task[]): Array<Ms | null> => tasks.map((t) => (isFiniteNumber(t.finishByMs) ? t.finishByMs : null));

/** Remet chaque jalon à sa position après un réordonnancement (modifie `list`). */
export function restoreMilestones(list: TaskList, positions: Array<Ms | null>): void {
  list.tasks.forEach((t) => {
    delete t.finishByMs;
  });
  positions.forEach((ms, i) => {
    if (ms !== null && list.tasks[i]) list.tasks[i].finishByMs = ms;
  });
}

/** Réordonne les tâches de `list` avec `reorder`, sans déplacer les jalons (modifie `list`). */
export function keepingMilestones(list: TaskList, reorder: () => void): void {
  const positions = milestonePositions(list.tasks);
  reorder();
  restoreMilestones(list, positions);
}

/** Une tâche va quitter la file : son jalon passe à la tâche précédente (modifie `list`, avant le retrait). */
export function handOverMilestone(list: TaskList, index: number): void {
  const t = list.tasks[index];
  if (!t || !isFiniteNumber(t.finishByMs)) return;
  const prev = list.tasks[index - 1];
  if (prev && !isFiniteNumber(prev.finishByMs)) prev.finishByMs = t.finishByMs;
  delete t.finishByMs;
}

/** Pose (ou retire avec null) la fin voulue juste après une tâche. */
export function setTaskFinishBy(state: AppState, taskId: string, ms: Ms | null | undefined): AppState {
  if (!locateTask(state, taskId)) return state;
  return produce(state, (s) => {
    const { list, task } = locateTask(s, taskId)!;
    if (isFiniteNumber(ms)) task.finishByMs = ms;
    else delete task.finishByMs;
    releaseLocksIfUnconstrained(list);
  });
}

/** Pose (ou retire avec null) la fin voulue de toute la liste. */
export function setListFinishBy(state: AppState, listId: string, ms: Ms | null | undefined): AppState {
  if (!getList(state, listId)) return state;
  return produce(state, (s) => {
    const l = getList(s, listId)!;
    if (isFiniteNumber(ms)) l.finishByMs = ms;
    else delete l.finishByMs;
    releaseLocksIfUnconstrained(l);
  });
}

/** Déplace une fin voulue de la tâche `fromTaskId` (null = fin de liste) vers la tâche `toTaskId`. */
export function moveFinishBy(state: AppState, listId: string, fromTaskId: string | null, toTaskId: string): AppState {
  const l = getList(state, listId);
  if (!l) return state;
  const from = fromTaskId ? l.tasks.find((t) => t.id === fromTaskId) : null;
  const ms = from ? from.finishByMs : l.finishByMs;
  const to = l.tasks.find((t) => t.id === toTaskId);
  if (!isFiniteNumber(ms) || !to || to === from || isFiniteNumber(to.finishByMs)) return state;
  return produce(state, (s) => {
    const list = getList(s, listId)!;
    if (fromTaskId) delete list.tasks.find((t) => t.id === fromTaskId)!.finishByMs;
    else delete list.finishByMs;
    list.tasks.find((t) => t.id === toTaskId)!.finishByMs = ms;
  });
}
