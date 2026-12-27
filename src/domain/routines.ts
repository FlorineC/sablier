/** Routines : listes types qu'on recharge ou relance d'un geste, avec un horaire facultatif. */
import type { AppState, Ms, Routine, RoutineItem, RoutineTiming, Task } from "./types.ts";
import { MAX_MINUTES, MIN_MINUTES } from "./types.ts";
import { getList, newList } from "./state.ts";
import { DEFAULT_SETTINGS } from "./settings.ts";
import { migrateEmoji, suggestEmoji } from "./emoji.ts";
import { parseQuickAdd, timeOfDayToMs, toMinutes } from "./time.ts";
import { clamp, isFiniteNumber, newId, pad2, produce } from "./util.ts";

/** Horaire valide (« commencer » ou « finir » à HH:MM), sinon null. */
export function cleanTiming(t: unknown): RoutineTiming | null {
  const raw = t as Partial<RoutineTiming> | null;
  if (!raw || typeof raw !== "object" || !raw.mode || !["start", "end"].includes(raw.mode)) return null;
  const m = String(raw.time ?? "").trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m || +m[1] > 23 || +m[2] > 59) return null;
  return { mode: raw.mode, time: `${pad2(+m[1])}:${m[2]}` };
}

/** Étapes valides : titre (avec durée facultative « Café 10m »), emoji, durée. */
export function cleanRoutineItems(items: unknown): RoutineItem[] {
  const out: RoutineItem[] = [];
  for (const it of Array.isArray(items) ? items : []) {
    if (!it || typeof it !== "object") continue;
    const p = parseQuickAdd(it.title);
    if (!p.title) continue;
    const m = toMinutes(it.minutes) ?? p.minutes;
    out.push({
      title: p.title,
      emoji: migrateEmoji(String(it.emoji ?? "").trim(), p.title) || suggestEmoji(p.title),
      minutes: m !== null ? clamp(m, MIN_MINUTES, MAX_MINUTES) : DEFAULT_SETTINGS.defaultMinutes,
    });
  }
  return out;
}

export function createRoutine(state: AppState, name: string, items: unknown, timing?: unknown): AppState {
  const n = String(name ?? "").trim();
  const clean = cleanRoutineItems(items);
  if (!n || !clean.length) return state;
  return produce(state, (s) => {
    const r: Routine = { id: newId(), name: n, items: clean };
    const t = cleanTiming(timing);
    if (t) r.timing = t;
    s.routines.push(r);
  });
}

export function updateRoutine(state: AppState, id: string, { name, items, timing }: { name?: string; items?: unknown; timing?: unknown } = {}): AppState {
  const n = String(name ?? "").trim();
  const clean = cleanRoutineItems(items);
  if (!n || !clean.length || !state.routines.some((r) => r.id === id)) return state;
  return produce(state, (s) => {
    const r = s.routines.find((x) => x.id === id)!;
    r.name = n;
    r.items = clean;
    const t = cleanTiming(timing);
    if (t) r.timing = t;
    else delete r.timing;
  });
}

export function deleteRoutine(state: AppState, id: string): AppState {
  if (!state.routines.some((r) => r.id === id)) return state;
  return produce(state, (s) => {
    s.routines = s.routines.filter((r) => r.id !== id);
  });
}

/** Copie la liste (titres, emojis, durées) dans une nouvelle routine. */
export function saveListAsRoutine(state: AppState, listId: string, name: string): AppState {
  const l = getList(state, listId);
  if (!l || !l.tasks.length) return state;
  return createRoutine(state, name, l.tasks.map(({ title, emoji, minutes }) => ({ title, emoji, minutes })));
}

const freshTasks = (r: Routine): Task[] => r.items.map((it) => ({ id: newId(), emoji: it.emoji, title: it.title, minutes: it.minutes, spentSec: 0 }));

/** Charge une routine dans une liste : « replace » (remplace tout), « append » (en bas), « top » (en haut). */
export function loadRoutine(state: AppState, routineId: string, listId: string, mode: "replace" | "append" | "top" = "replace"): AppState {
  const r = state.routines.find((x) => x.id === routineId);
  if (!r || !getList(state, listId)) return state;
  return produce(state, (s) => {
    const list = getList(s, listId)!;
    if (mode === "append") list.tasks = list.tasks.concat(freshTasks(r));
    else if (mode === "top") list.tasks.splice(list.active ? 1 : 0, 0, ...freshTasks(r));
    else {
      list.tasks = freshTasks(r);
      list.active = null;
      list.alertedTaskId = null;
    }
  });
}

/**
 * Lance une routine dans une nouvelle liste (ouverte). `start` : démarre la première étape.
 * `finishByMs` : undefined = horaire « finir à » de la routine ; null = aucune fin voulue ; nombre = cette heure.
 */
export function launchRoutine(state: AppState, routineId: string, now: Ms, { start = true, finishByMs }: { start?: boolean; finishByMs?: Ms | null } = {}): AppState {
  const r = state.routines.find((x) => x.id === routineId);
  if (!r) return state;
  return produce(state, (s) => {
    const list = newList(newId(), r.name);
    list.tasks = freshTasks(r);
    if (start && list.tasks.length) list.active = { taskId: list.tasks[0].id, startedAtMs: now };
    if (finishByMs === undefined && r.timing && r.timing.mode === "end") {
      const end = timeOfDayToMs(now, r.timing.time);
      if (end !== null && end > now) list.finishByMs = end;
    } else if (isFiniteNumber(finishByMs) && finishByMs > now) list.finishByMs = finishByMs;
    s.lists.push(list);
    s.currentListId = list.id;
  });
}

/** Fenêtre horaire d'une routine : l'autre borne est calculée à partir de la durée totale. */
export function routineWindow(routine: Routine | null | undefined): { start: string; end: string; totalMin: number } | null {
  if (!routine || !routine.timing) return null;
  const totalMin = routine.items.reduce((a, it) => a + Math.round(it.minutes), 0);
  const [h, m] = routine.timing.time.split(":").map(Number);
  const base = h * 60 + m;
  const fmt = (x: number) => {
    const v = ((x % 1440) + 1440) % 1440;
    return `${pad2(Math.floor(v / 60))}:${pad2(v % 60)}`;
  };
  return routine.timing.mode === "start" ? { start: fmt(base), end: fmt(base + totalMin), totalMin } : { start: fmt(base - totalMin), end: fmt(base), totalMin };
}
