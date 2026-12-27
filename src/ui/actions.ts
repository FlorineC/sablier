/** Les gestes sur les tâches et le minuteur, partagés par plusieurs vues (carte, file, vue maximisée, clavier). */
import * as D from "../domain/index.ts";
import { commit, cur, listOf, now, state } from "./app.ts";
import { showToast } from "./feedback.ts";
import { unlockAudio } from "../infrastructure/audio.ts";
import { $ } from "./dom.ts";

export function toggleList(listId: string): void {
  unlockAudio();
  commit(D.toggleTimer(state(), listId, now()));
}

/** Démarre la tâche en cours de la liste ouverte si rien n'est commencé. */
export function startIfIdle(): void {
  if (D.activeTask(state(), cur().id)) return;
  unlockAudio();
  commit(D.startTask(state(), cur().id, null, now()));
}

export function startTask(taskId: string): void {
  unlockAudio();
  commit(D.startTask(state(), cur().id, taskId, now()));
}

/** Termine une tâche (par défaut la tâche en cours), avec « Annuler ». */
export function completeIn(listId: string, taskId?: string): void {
  const l = D.getList(state(), listId);
  const id = taskId || (l && l.active && l.active.taskId);
  const t = l && l.tasks.find((x) => x.id === id);
  if (!t) return;
  commit(D.completeTask(state(), listId, now(), t.id), { undoable: true, toast: `« ${t.title} » terminée`, celebrateList: listId });
}

/**
 * Règle le temps restant AFFICHÉ de la tâche en cours. Sous une heure limite, c'est le temps ajusté
 * qui est réglé ; les autres tâches du tronçon s'adaptent.
 */
export function setShown(sec: number): void {
  const l = cur();
  const r = D.setShownRemaining(state(), l.id, sec, now());
  commit(r.state);
  if (r.capped) {
    const seg = D.plan(state(), l.id, now()).segments[0];
    showToast(`Plus de temps avant la fin voulue${seg ? " de " + D.fmtClock(seg.deadlineAtMs) : ""}`);
  }
}

/** ±N minutes sur le temps affiché de la tâche en cours. */
export function adjustShown(deltaMin: number): void {
  const l = cur();
  const head = D.activeTask(state(), l.id) || l.tasks[0];
  if (!head) return;
  if (!D.hasDeadlines(l)) {
    commit(D.adjustTime(state(), l.id, deltaMin));
    return;
  }
  setShown(Math.max(60, D.effectiveRemainingSec(state(), head.id, now()) + deltaMin * 60));
}

export function resetTask(id: string | undefined): void {
  if (id) commit(D.resetTime(state(), id, now()), { undoable: true, toast: "Temps remis à zéro" });
}

/** En faire la tâche en cours (carte « Maintenant ») : elle démarre si la liste tournait. */
export function promote(id: string): void {
  const l = cur();
  if (!l.active && l.tasks[0] && l.tasks[0].id !== id) {
    commit(D.moveTaskToEdge(state(), id, "top"));
    return;
  }
  commit(D.promoteTask(state(), l.id, id, now()));
  $("nowToggle").focus({ preventScroll: true });
}

export function deleteWithUndo(id: string): void {
  const t = listOf(id)?.tasks.find((x) => x.id === id);
  if (t) commit(D.deleteTask(state(), id, now()), { undoable: true, toast: `« ${t.title} » supprimée` });
}

export function sendLater(id: string): void {
  const t = listOf(id)?.tasks.find((x) => x.id === id);
  if (t) commit(D.moveToLater(state(), id, now()), { undoable: true, toast: `« ${t.title} » → Plus tard` });
}

export function skip(): void {
  commit(D.skipTask(state(), cur().id, now()));
}

/** Liste précédente (-1) ou suivante (+1). */
export function stepList(dir: number): void {
  const lists = state().lists;
  const i = lists.findIndex((l) => l.id === cur().id);
  const j = Math.max(0, Math.min(lists.length - 1, i + dir));
  commit(D.setCurrentList(state(), lists[j].id));
}
