/**
 * Le planning d'une liste : quand chaque tâche commence et finit, et combien de temps elle a vraiment.
 *
 * Sans contrainte, les tâches s'enchaînent à partir de maintenant, chacune avec son temps restant.
 *
 * Deux contraintes raccourcissent des tâches (les durées prévues, elles, ne changent jamais) :
 *  - une FIN VOULUE (jalon) : les tâches jusqu'au jalon doivent avoir fini à cette heure ;
 *  - une HEURE PRÉVUE (rendez-vous) sur une tâche : les tâches d'avant doivent avoir fini à cette heure,
 *    et la tâche elle-même ne commence pas avant.
 * Chaque contrainte ferme un TRONÇON (les tâches depuis la contrainte précédente). Si un tronçon n'a pas
 * assez de temps, ses tâches sont raccourcies au prorata de leur durée prévue (jamais allongées) :
 *   budget du tronçon K = temps jusqu'à l'échéance + temps déjà passé sur ses tâches
 *   temps de la tâche   = durée prévue × (K / somme des durées prévues) − temps déjà passé
 * Pendant que la tâche en cours tourne, K ne bouge pas (le temps passé augmente autant que le temps
 * disponible diminue) : son temps décompte donc à vitesse normale.
 * En pause, K baisse d'une seconde par seconde (l'échéance approche, rien n'est fait) : toutes les tâches
 * du tronçon, celle en pause comprise, perdent du temps au prorata de leur durée prévue. Mettre en pause
 * ou reprendre ne change rien à l'instant même.
 *
 * Si l'échéance ne peut plus être tenue (plus de temps pour les tâches au budget libre), le tronçon est
 * signalé EN RETARD et ses tâches gardent leur durée prévue.
 *
 * Exceptions au prorata :
 *  - une tâche au budget FIGÉ (`lockedBudgetSec` : temps réglé à la main sous une heure limite) garde
 *    son temps ; les autres se partagent le reste ;
 *  - une tâche qui a déjà consommé plus que sa part ne reçoit plus rien (la tâche en cours reste
 *    affichée en dépassement) et le reste va aux autres.
 */
import type { AppState, HHMM, IsoDate, Ms, Task, TaskList } from "./types.ts";
import { getList, locateTask } from "./state.ts";
import { elapsedSec, isListRunning, plannedSec, preciseElapsedSec, remainingSec } from "./running.ts";
import { sameDayLocal, shownSec } from "./time.ts";
import { isFiniteNumber } from "./util.ts";

export interface TaskSlot {
  taskId: string;
  startAtMs: Ms;
  endAtMs: Ms;
  /** Temps restant sans contrainte (négatif = dépassement, pour la tâche en cours). */
  plannedSec: number;
  /** Temps restant réel, contraintes comprises (négatif = dépassement). */
  adjustedSec: number;
  /** Temps total accordé à la tâche (temps passé compris). */
  budgetSec: number;
  /** Rapport budget / durée prévue (1 = pas raccourcie). */
  factor: number;
}

export interface Segment {
  /** Index de la dernière tâche du tronçon. */
  endIndex: number;
  deadlineAtMs: Ms;
  plannedSec: number;
  availableSec: number;
  factor: number;
  /** L'échéance est déjà impossible à tenir. */
  late: boolean;
  /** Le tronçon est fermé seulement par un rendez-vous (pas par une fin voulue). */
  rdv?: true;
}

export interface Plan {
  tasks: TaskSlot[];
  segments: Segment[];
}

/** Instant du rendez-vous de la i-ème tâche (pas pour la première : rien ne la précède). */
const rendezVousMs = (l: TaskList, i: number): Ms | null => {
  const ms = l.tasks[i].plannedStartMs;
  return i > 0 && isFiniteNumber(ms) ? ms : null;
};

/** La liste a-t-elle une fin voulue ou un rendez-vous qui contraint des tâches ? */
export const hasDeadlines = (l: TaskList | null | undefined): boolean =>
  !!l && (isFiniteNumber(l.finishByMs) || l.tasks.some((t, i) => isFiniteNumber(t.finishByMs) || rendezVousMs(l, i) !== null));

/** Budget figé d'une tâche (ignoré sans contrainte : il ne sert qu'à protéger la tâche du prorata). */
const lockOf = (l: TaskList, t: Task): number | null => (isFiniteNumber(t.lockedBudgetSec) && hasDeadlines(l) ? t.lockedBudgetSec : null);

/** Marge des comparaisons à zéro (erreurs d'arrondi des calculs à la milliseconde). */
const EPSILON = 1e-6;

/** Sans aucune contrainte, un budget figé n'a plus de raison d'être : on le retire (modifie `list`). */
export function releaseLocksIfUnconstrained(list: TaskList): void {
  if (hasDeadlines(list)) return;
  for (const t of list.tasks) delete t.lockedBudgetSec;
}

/** Les contraintes de la liste, dans l'ordre : [dernière tâche du tronçon, échéance, rendez-vous seulement]. */
function constraints(l: TaskList): Array<[number, Ms, boolean]> {
  const n = l.tasks.length;
  const out: Array<[number, Ms, boolean]> = [];
  l.tasks.forEach((t, i) => {
    let deadline: Ms | null = isFiniteNumber(t.finishByMs) ? t.finishByMs : null;
    if (i === n - 1 && isFiniteNumber(l.finishByMs)) deadline = deadline === null ? l.finishByMs : Math.min(deadline, l.finishByMs);
    const explicit = deadline !== null;
    const rdv = i + 1 < n ? rendezVousMs(l, i + 1) : null; // la suivante a un rendez-vous : finir celle-ci avant
    if (rdv !== null) deadline = deadline === null ? rdv : Math.min(deadline, rdv);
    if (deadline !== null) out.push([i, deadline, !explicit]);
  });
  return out;
}

/**
 * Partage `budget` secondes au prorata des durées prévues `P` entre les tâches `ids`
 * (part de chacune = P × facteur, temps passé compris). Une tâche qui a déjà consommé plus que sa part
 * est ÉPUISÉE : elle sort du partage (plus de temps restant) et le temps qu'elle a consommé est retiré du
 * budget des autres. La tâche `keep` (la tâche en cours) n'est jamais retirée : on garde sa part.
 */
function prorata(ids: number[], budget: number, P: number[], E: number[], keep?: number): { factor: number; kept: number[]; exhausted: Array<[number, number]> } {
  let kept = ids.slice();
  const exhausted: Array<[number, number]> = [];
  let factor = 1;
  for (let guard = 0; guard < 100; guard++) {
    const sumP = kept.reduce((a, i) => a + P[i], 0);
    factor = sumP > 0 ? Math.min(1, budget / sumP) : 1;
    const over = kept.filter((i) => i !== keep && P[i] * factor < E[i]);
    if (!over.length) break;
    for (const i of over) {
      exhausted.push([i, factor]);
      budget -= E[i];
    }
    kept = kept.filter((i) => !over.includes(i));
  }
  return { factor, kept, exhausted };
}

export function plan(state: AppState, listId: string, now: Ms): Plan {
  const l = getList(state, listId);
  if (!l) return { tasks: [], segments: [] };
  const activeId = l.active ? l.active.taskId : null;
  const n = l.tasks.length;
  const P = l.tasks.map((t) => plannedSec(t));
  const E = l.tasks.map((t) => preciseElapsedSec(state, t.id, now));
  // budget de départ : figé, ou durée prévue
  const locked = l.tasks.map((t) => lockOf(l, t) !== null);
  const B = l.tasks.map((t, i) => lockOf(l, t) ?? P[i]);
  // temps restant sans contrainte (seule la tâche en cours peut être négative : dépassement)
  const rem = l.tasks.map((t, i) => (t.id === activeId ? B[i] - E[i] : Math.max(0, B[i] - E[i])));
  const adjusted = rem.slice();
  const budgets = B.slice();
  const factors = l.tasks.map(() => 1);
  // une tâche pas encore commencée ne démarre pas avant son heure prévue
  const notBefore = (i: number): Ms => {
    const t = l.tasks[i];
    return i < n && t.id !== activeId && !(E[i] > 0) && isFiniteNumber(t.plannedStartMs) ? t.plannedStartMs : -Infinity;
  };

  const segments: Segment[] = [];
  let first = 0, cursor = now;
  for (const [last, deadline, rdvOnly] of constraints(l)) {
    cursor = Math.max(cursor, notBefore(first));
    const idx: number[] = [];
    for (let i = first; i <= last; i++) idx.push(i);
    const planned = idx.reduce((a, i) => a + Math.max(0, rem[i]), 0);
    const available = (deadline - cursor) / 1000;
    const free = idx.filter((i) => !locked[i]);
    const head = free.find((i) => l.tasks[i].id === activeId);
    const queued = free.filter((i) => i !== head);
    // les budgets figés sont servis d'abord ; il reste `room` secondes pour les autres
    const room = available - idx.reduce((a, i) => a + (locked[i] ? Math.max(0, rem[i]) : 0), 0);
    let factor = 1;
    let late = false;
    if (available < planned) {
      // 1. la tâche en cours : sa part au prorata d'un budget K qui ne bouge pas pendant qu'elle tourne
      //    (le temps disponible baisse exactement autant que son temps passé augmente)
      if (head !== undefined) {
        const K = room + free.reduce((a, i) => a + E[i], 0);
        if (K > EPSILON) {
          const share = prorata(free, K, P, E, head);
          budgets[head] = P[head] * share.factor;
          adjusted[head] = budgets[head] - E[head];
          factors[head] = factor = share.factor;
        } else late = true;
      }
      // 2. les tâches suivantes se partagent ce qui reste (et absorbent un dépassement de la tâche en cours)
      const roomLeft = room - (head !== undefined ? Math.max(0, adjusted[head]) : 0);
      const plannedLeft = queued.reduce((a, i) => a + Math.max(0, rem[i]), 0);
      if (plannedLeft > roomLeft) {
        if (roomLeft > EPSILON) {
          const share = prorata(queued, roomLeft + queued.reduce((a, i) => a + E[i], 0), P, E);
          for (const [i, f] of share.exhausted) {
            adjusted[i] = 0;
            budgets[i] = P[i] * f;
            factors[i] = f;
          }
          for (const i of share.kept) {
            adjusted[i] = P[i] * share.factor - E[i];
            budgets[i] = P[i] * share.factor;
            factors[i] = share.factor;
          }
          factor = share.factor;
        } else late = true; // l'échéance ne peut plus être tenue : les tâches suivantes gardent leur durée prévue
      }
    }
    segments.push({
      endIndex: last, deadlineAtMs: deadline, plannedSec: Math.round(planned), availableSec: Math.max(0, Math.round(available)),
      factor, late, ...(rdvOnly ? { rdv: true as const } : {}),
    });
    cursor += idx.reduce((a, i) => a + Math.max(0, adjusted[i]), 0) * 1000;
    first = last + 1;
  }

  let t0 = now;
  const tasks = l.tasks.map((t, i): TaskSlot => {
    t0 = Math.max(t0, notBefore(i));
    const start = Math.round(t0);
    t0 += Math.max(0, adjusted[i]) * 1000;
    return { taskId: t.id, startAtMs: start, endAtMs: Math.round(t0), plannedSec: rem[i], adjustedSec: adjusted[i], budgetSec: budgets[i], factor: factors[i] };
  });
  return { tasks, segments };
}

/** Le créneau d'une tâche dans le planning de sa liste. */
export function slotOf(state: AppState, taskId: string, now: Ms): TaskSlot | null {
  const loc = locateTask(state, taskId);
  return loc ? plan(state, loc.list.id, now).tasks.find((x) => x.taskId === taskId) || null : null;
}

/** Temps restant affiché d'une tâche (secondes entières ; négatif = dépassement). */
export function effectiveRemainingSec(state: AppState, taskId: string, now: Ms): number {
  const slot = slotOf(state, taskId, now);
  return slot ? shownSec(slot.adjustedSec) : 0;
}

/**
 * Donne à chaque heure prévue (« HH:MM ») son instant : le jour de la liste si elle est datée, sinon le
 * jour où elle a été posée. `toMs(date | null, "HH:MM")` est fourni par l'appelant (heure locale de
 * l'appareil, ou fuseau de Florine côté connecteur).
 */
export function anchorPlanned(state: AppState, toMs: (date: IsoDate | null, hhmm: HHMM) => Ms | null): AppState {
  let changed = false;
  const lists = state.lists.map((l) => {
    let listChanged = false;
    const tasks = l.tasks.map((t) => {
      if (!t.plannedStart) return t;
      if (!l.date && isFiniteNumber(t.plannedStartMs)) return t;
      const ms = toMs(l.date || null, t.plannedStart);
      if (!isFiniteNumber(ms) || ms === t.plannedStartMs) return t;
      listChanged = true;
      return { ...t, plannedStartMs: ms };
    });
    if (!listChanged) return l;
    changed = true;
    return { ...l, tasks };
  });
  return changed ? { ...state, lists } : state;
}

export interface ListTotals {
  count: number;
  remainingSec: number;
  finishAtMs: Ms | null;
  /** Part du travail du jour déjà faite (tâches terminées aujourd'hui comprises), de 0 à 1. */
  progress: number;
}

export function totals(state: AppState, listId: string, now: Ms): ListTotals {
  const l = getList(state, listId);
  if (!l) return { count: 0, remainingSec: 0, finishAtMs: null, progress: 0 };
  let remaining = 0, planned = 0, achieved = 0;
  for (const t of l.tasks) {
    const p = plannedSec(t);
    remaining += Math.max(0, remainingSec(state, t.id, now));
    planned += p;
    achieved += Math.min(p, elapsedSec(state, t.id, now));
  }
  for (const d of state.done) {
    if (d.listId === listId && sameDayLocal(d.completedAtMs, now)) {
      planned += d.minutes * 60;
      achieved += d.minutes * 60;
    }
  }
  const count = l.tasks.length;
  return { count, remainingSec: remaining, finishAtMs: count ? now + remaining * 1000 : null, progress: planned ? achieved / planned : 0 };
}

/** La tâche en cours de chaque liste qui tourne, avec son temps restant (pour le titre de l'onglet). */
export function runningTimers(state: AppState, now: Ms): Array<{ list: TaskList; task: Task; remaining: number }> {
  return state.lists
    .filter(isListRunning)
    .map((list) => {
      const task = list.tasks.find((x) => x.id === list.active!.taskId)!;
      return { list, task, remaining: effectiveRemainingSec(state, task.id, now) };
    })
    .sort((a, b) => a.remaining - b.remaining);
}
