/**
 * Signaux du minuteur : fin du temps, passage automatique, avertissement avant la fin, alarmes et
 * notification de l'appli Android, titre de l'onglet.
 */
import type { AppState, Ms, Task, TaskList } from "./types.ts";
import { getList, locateTask } from "./state.ts";
import { activeLists, isListRunning, plannedSec, remainingSec } from "./running.ts";
import { effectiveRemainingSec, hasDeadlines, plan, runningTimers, slotOf } from "./schedule.ts";
import { completeTask } from "./timer.ts";
import { fmtTimer } from "./time.ts";
import { hashId, produce } from "./util.ts";

/**
 * Passage automatique (réglage « Enchaîner quand le temps est écoulé ») : chaque tâche dont le temps est
 * écoulé est terminée à l'instant exact où il l'a été, et la suivante démarre à ce même instant.
 */
export function advanceTimeUp(state: AppState, now: Ms): { state: AppState; completed: Array<{ listId: string; taskId: string }> } {
  const completed: Array<{ listId: string; taskId: string }> = [];
  if (!state.settings.autoAdvance) return { state, completed };
  let s = state;
  for (const { id } of state.lists) {
    for (let guard = 0; guard < 1000; guard++) {
      const list = getList(s, id);
      if (!list || !isListRunning(list)) break;
      const taskId = list.active!.taskId;
      if (effectiveRemainingSec(s, taskId, now) > 0) break;
      // fin exacte du temps (pas l'instant du contrôle) : la suivante démarre à cet instant précis
      // (jamais avant que la tâche ait démarré : une tâche qui n'avait déjà plus de temps finit tout de suite)
      const slot = slotOf(s, taskId, now);
      const timeUpAt = Math.round(now + Math.min(0, slot ? slot.adjustedSec : 0) * 1000);
      s = completeTask(s, id, Math.max(list.active!.startedAtMs as number, timeUpAt), taskId, true);
      completed.push({ listId: id, taskId });
    }
  }
  return { state: s, completed };
}

/** Temps écoulé sans passage automatique : un seul signal par tâche (`alertedTaskId`). */
export function checkTimeUp(state: AppState, now: Ms): { state: AppState; fired: Array<{ listId: string; taskId: string }> } {
  const fired: Array<{ listId: string; taskId: string }> = [];
  for (const l of state.lists) {
    if (!isListRunning(l)) continue;
    const id = l.active!.taskId;
    if (l.alertedTaskId !== id && effectiveRemainingSec(state, id, now) <= 0) fired.push({ listId: l.id, taskId: id });
  }
  if (!fired.length) return { state, fired };
  const next = produce(state, (s) => {
    for (const f of fired) getList(s, f.listId)!.alertedTaskId = f.taskId;
  });
  return { state: next, fired };
}

/** Temps restant et budget de la tâche en cours (heures limites comprises). */
function headBudget(state: AppState, l: TaskList, now: Ms): { head: Task; rem: number; budget: number } | null {
  const head = l.tasks.find((x) => x.id === l.active?.taskId);
  if (!head) return null;
  const slot = plan(state, l.id, now).tasks.find((y) => y.taskId === head.id);
  return slot ? { head, rem: slot.adjustedSec, budget: slot.budgetSec } : { head, rem: remainingSec(state, head.id, now), budget: plannedSec(head) };
}

/** La tâche en cours est-elle dans les derniers `warnPercent` % de son temps ? */
export function inWarnZone(state: AppState, taskId: string, now: Ms): boolean {
  const pct = state.settings.warnPercent || 0;
  const loc = locateTask(state, taskId);
  if (!pct || !loc || !loc.list.active || loc.list.active.taskId !== taskId) return false;
  const w = headBudget(state, loc.list, now);
  return !!w && w.rem > 0 && w.rem <= (w.budget * pct) / 100;
}

/** Avertissements à donner maintenant (la clé évite de répéter le même). */
export function warnDue(state: AppState, now: Ms): Array<{ listId: string; taskId: string; key: string }> {
  const out: Array<{ listId: string; taskId: string; key: string }> = [];
  if (!(state.settings.warnPercent > 0)) return out;
  for (const l of state.lists) {
    if (!isListRunning(l) || !inWarnZone(state, l.active!.taskId, now)) continue;
    const w = headBudget(state, l, now)!;
    out.push({ listId: l.id, taskId: w.head.id, key: `${l.id}|${w.head.id}|${Math.round(w.budget)}` });
  }
  return out;
}

export interface Alarm {
  kind: "end" | "warn";
  id: number;
  atMs: Ms;
  listId: string;
  listName: string;
  taskId: string;
  title: string;
  emoji: string;
  leftMin?: number;
}

/**
 * Alarmes à programmer sur le téléphone : fin de la tâche en cours de chaque liste qui tourne (et des
 * suivantes avec le passage automatique), plus l'avertissement avant la fin.
 */
export function upcomingAlarms(state: AppState, now: Ms, { deviceId = null, onlyMine = false }: { deviceId?: string | null; onlyMine?: boolean } = {}): Alarm[] {
  const out: Alarm[] = [];
  const pct = state.settings.warnPercent || 0;
  for (const l of state.lists) {
    if (!isListRunning(l)) continue;
    if (onlyMine && l.active!.startedBy !== deviceId) continue;
    const head = l.tasks.find((x) => x.id === l.active!.taskId)!;
    let chain: Array<{ t: Task; end: Ms; budget: number }>;
    const p = plan(state, l.id, now).tasks;
    if (hasDeadlines(l)) {
      chain = (state.settings.autoAdvance ? p : p.filter((x) => x.taskId === head.id)).map((x) => ({
        t: l.tasks.find((y) => y.id === x.taskId)!,
        end: x.taskId === head.id ? Math.round((now + x.adjustedSec * 1000) / 1000) * 1000 : Math.round(x.endAtMs / 1000) * 1000,
        budget: x.budgetSec,
      }));
    } else {
      // fin exacte de la tâche en cours (indépendante de l'instant du calcul)
      let cursor = (l.active!.startedAtMs as number) + (plannedSec(head) - head.spentSec) * 1000;
      chain = [{ t: head, end: cursor, budget: plannedSec(head) }];
      if (state.settings.autoAdvance) {
        cursor = Math.max(cursor, now);
        for (const t of l.tasks) {
          if (t.id === head.id) continue;
          cursor += Math.max(0, plannedSec(t) - t.spentSec) * 1000;
          chain.push({ t, end: cursor, budget: plannedSec(t) });
        }
      }
    }
    for (const { t, end, budget } of chain) {
      const base = { listId: l.id, listName: l.name, taskId: t.id, title: t.title, emoji: t.emoji };
      if (pct > 0) {
        const at = Math.round(end - ((budget * pct) / 100) * 1000);
        if (at > now) out.push({ ...base, kind: "warn", id: hashId(l.id + "|" + t.id + "|warn"), atMs: at, leftMin: Math.round((budget * pct) / 100 / 60) });
      }
      if (end > now) out.push({ ...base, kind: "end", id: hashId(l.id + "|" + t.id), atMs: end });
    }
  }
  return out;
}

/** Notification permanente de l'appli Android : la liste qui tourne et finit le plus tôt. */
export function ongoingInfo(state: AppState, now: Ms): { listId: string; title: string; text: string; endAtMs: Ms } | null {
  const items = runningTimers(state, now).map(({ list, task, remaining }) => ({ list, task, end: exactEnd(list, task, now, remaining) }));
  if (!items.length) return null;
  items.sort((a, b) => a.end - b.end);
  const { list, task, end } = items[0];
  const more = items.length - 1;
  return {
    listId: list.id,
    title: `${task.emoji} ${task.title}`,
    text: list.name + (more ? ` · +${more} autre${more > 1 ? "s" : ""} liste${more > 1 ? "s" : ""}` : ""),
    endAtMs: end,
  };
}

/** Fin de la tâche en cours : exacte sans contrainte (indépendante de l'instant du calcul), sinon d'après le planning. */
function exactEnd(list: TaskList, task: Task, now: Ms, remaining: number): Ms {
  if (!hasDeadlines(list)) return (list.active!.startedAtMs as number) + (plannedSec(task) - task.spentSec) * 1000;
  return Math.round((now + remaining * 1000) / 1000) * 1000;
}

/** Titre de l'onglet : le minuteur qui finit le plus tôt, ou « ⏸ » si tout est en pause. */
export function tabTitle(state: AppState, now: Ms): string {
  const running = runningTimers(state, now);
  if (!running.length) return activeLists(state).length ? "⏸ Sablier" : "Sablier";
  const [first] = running;
  return `${fmtTimer(first.remaining)} · ${first.task.title}${running.length > 1 ? ` (+${running.length - 1})` : ""}`;
}
