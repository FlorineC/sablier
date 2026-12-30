/**
 * Lecture tolérante des données : n'importe quelle version enregistrée (v1, v2, v3), éventuellement
 * incomplète ou abîmée, devient un `AppState` valide. Les anciennes formes sont converties ici.
 */
import type { ActiveTimer, AppState, DoneTask, RemovedTask, Routine, RoutineItem, Task, TaskList } from "./types.ts";
import { HISTORY_MAX, MAIN_LIST_ID, MAIN_LIST_NAME, NOTES_MAX, SOURCE_KINDS } from "./types.ts";
import { createState, newList } from "./state.ts";
import { DEFAULT_SETTINGS, normalizeSettings } from "./settings.ts";
import { REQUESTS_MAX } from "./history.ts";
import { cleanTiming } from "./routines.ts";
import { normalizeAgenda } from "./agenda.ts";
import { pinActiveFirst } from "./timer.ts";
import { migrateEmoji, suggestEmoji } from "./emoji.ts";
import { normalizeHHMM, toStoredMinutes } from "./time.ts";
import { isFiniteNumber, isIsoDate, newId } from "./util.ts";

type Raw = Record<string, any>;
const isObject = (v: unknown): v is Raw => !!v && typeof v === "object";

/** Champs facultatifs d'une tâche : notes, heure prévue, source, auteur, budget figé. */
function copyOptionalFields(t: Task, raw: Raw): void {
  if (typeof raw.notes === "string" && raw.notes.trim()) t.notes = raw.notes.trim().slice(0, NOTES_MAX);
  const planned = normalizeHHMM(raw.plannedStart);
  if (planned) t.plannedStart = planned;
  if (planned && isFiniteNumber(raw.plannedStartMs)) t.plannedStartMs = raw.plannedStartMs;
  const src = raw.source;
  if (isObject(src) && SOURCE_KINDS.includes(src.kind)) {
    t.source = { kind: src.kind };
    if (src.ref !== undefined && src.ref !== null && String(src.ref).trim()) t.source.ref = String(src.ref).trim().slice(0, 200);
  }
  if (raw.createdBy === "claude" || raw.createdBy === "florine") t.createdBy = raw.createdBy;
  if (isFiniteNumber(raw.lockedBudgetSec)) t.lockedBudgetSec = raw.lockedBudgetSec;
  // v25 : « fixed » voulait dire « durée prévue réglée à la main, pas de prorata » → budget figé
  else if (raw.fixed === true) t.lockedBudgetSec = Math.round(t.minutes * 60);
}

/**
 * Tâches valides (titre non vide), avec les champs propres au tableau. Identifiants : uniques parmi
 * `seen` (un doublon reçoit un nouvel identifiant) ; `seen` null : gardés tels quels (journal, où une
 * même tâche peut figurer plusieurs fois).
 */
function normalizeTasks<T extends Task = Task>(arr: unknown, seen: Set<string> | null, extra?: (t: T, raw: Raw) => void): T[] {
  const out: T[] = [];
  for (const raw of Array.isArray(arr) ? arr : []) {
    if (!isObject(raw)) continue;
    const title = String(raw.title ?? "").trim();
    if (!title) continue;
    let id = typeof raw.id === "string" && raw.id ? raw.id : newId();
    if (seen) {
      while (seen.has(id)) id = newId();
      seen.add(id);
    }
    const spent = Number(raw.spentSec);
    const t = {
      id,
      emoji: migrateEmoji(String(raw.emoji ?? "").trim(), title) || suggestEmoji(title),
      title,
      minutes: toStoredMinutes(raw.minutes) ?? DEFAULT_SETTINGS.defaultMinutes,
      spentSec: Number.isFinite(spent) && spent > 0 ? Math.round(spent * 1000) / 1000 : 0,
    } as T;
    if (isFiniteNumber(raw.finishByMs)) t.finishByMs = raw.finishByMs;
    copyOptionalFields(t, raw);
    if (extra) extra(t, raw);
    out.push(t);
  }
  return out;
}

function normalizeActive(list: TaskList, raw: unknown): void {
  if (!isObject(raw) || !list.tasks.some((t) => t.id === raw.taskId)) return;
  const active: ActiveTimer = { taskId: raw.taskId, startedAtMs: isFiniteNumber(raw.startedAtMs) ? raw.startedAtMs : null };
  if (typeof raw.startedBy === "string" && raw.startedBy) active.startedBy = raw.startedBy;
  list.active = active;
  pinActiveFirst(list);
}

function normalizeList(raw: Raw, index: number, seenLists: Set<string>, seenTasks: Set<string>): TaskList {
  let id = typeof raw.id === "string" && raw.id ? raw.id : newId();
  while (seenLists.has(id)) id = newId();
  seenLists.add(id);
  const list = newList(id, String(raw.name ?? "").trim() || `Liste ${index + 1}`);
  list.tasks = normalizeTasks(raw.tasks, seenTasks);
  normalizeActive(list, raw.active);
  list.alertedTaskId = typeof raw.alertedTaskId === "string" ? raw.alertedTaskId : null;
  if (isFiniteNumber(raw.finishByMs)) list.finishByMs = raw.finishByMs;
  if (isIsoDate(raw.date)) list.date = raw.date;
  const time = isObject(raw.schedule) ? normalizeHHMM(raw.schedule.time) : null;
  if (time && ["start_at", "end_at"].includes(raw.schedule.mode)) list.schedule = { mode: raw.schedule.mode, time };
  if (raw.writtenBy === "claude" || raw.writtenBy === "florine") list.writtenBy = raw.writtenBy;
  if (isFiniteNumber(raw.updatedAtMs)) list.updatedAtMs = raw.updatedAtMs;
  return list;
}

/** v1 / v2 : une seule liste au premier niveau (`tasks`, `active` ou l'ancien `focus`). */
function legacySingleList(raw: Raw, seenTasks: Set<string>): TaskList {
  const list = newList(MAIN_LIST_ID, MAIN_LIST_NAME);
  list.tasks = normalizeTasks(raw.tasks, seenTasks);
  if (raw.active) normalizeActive(list, raw.active);
  else if (isObject(raw.focus)) {
    const f = raw.focus;
    const t = list.tasks.find((x) => x.id === f.taskId);
    if (t) {
      const spent = Number(f.totalSec) - Number(f.remainingSec);
      if (Number.isFinite(spent) && spent > 0) t.spentSec = Math.floor(spent);
      list.active = { taskId: t.id, startedAtMs: null };
      pinActiveFirst(list);
    }
  }
  list.alertedTaskId = typeof raw.alertedTaskId === "string" ? raw.alertedTaskId : null;
  return list;
}

const routineItems = (arr: unknown): RoutineItem[] => normalizeTasks(arr, new Set()).map(({ title, emoji, minutes }) => ({ title, emoji, minutes }));

/** N'importe quelles données → un état valide. */
export function normalizeState(raw: unknown): AppState {
  if (!isObject(raw)) return createState();
  const s = createState();
  const seenTasks = new Set<string>();
  const seenLists = new Set<string>();

  if (Array.isArray(raw.lists)) {
    s.lists = raw.lists.filter(isObject).map((l: Raw, i: number) => normalizeList(l, i, seenLists, seenTasks));
    if (!s.lists.length) s.lists = [newList(MAIN_LIST_ID, MAIN_LIST_NAME)];
  } else {
    s.lists = [legacySingleList(raw, seenTasks)];
  }
  const firstList = s.lists[0];
  s.currentListId = s.lists.some((l) => l.id === raw.currentListId) ? raw.currentListId : firstList.id;
  s.later = normalizeTasks(raw.later ?? raw.notNow, seenTasks);
  s.done = normalizeTasks<DoneTask>(raw.done, seenTasks, (t, r) => {
    t.completedAtMs = isFiniteNumber(r.completedAtMs) ? r.completedAtMs : 0;
    t.listId = typeof r.listId === "string" ? r.listId : firstList.id;
    t.listName = typeof r.listName === "string" && r.listName ? r.listName : firstList.name;
    if (isIsoDate(r.date)) t.date = r.date;
  });
  s.trash = normalizeTasks<RemovedTask>(raw.trash, null, (t, r) => {
    t.deletedAtMs = isFiniteNumber(r.deletedAtMs) ? r.deletedAtMs : 0;
    t.how = ["delete", "later", "list"].includes(r.how) ? r.how : "delete";
    if (typeof r.listId === "string") t.listId = r.listId;
    if (typeof r.listName === "string") t.listName = r.listName;
    if (isIsoDate(r.date)) t.date = r.date;
  });
  s.requests = (Array.isArray(raw.requests) ? raw.requests : [])
    .filter((x: Raw) => x && typeof x.id === "string" && isFiniteNumber(x.atMs))
    .slice(0, REQUESTS_MAX)
    .map((x: Raw) => ({ id: x.id.slice(0, 100), atMs: x.atMs, result: typeof x.result === "string" ? x.result.slice(0, 4000) : "" }));
  const rawRoutines = raw.routines ?? raw.presets;
  s.routines = (Array.isArray(rawRoutines) ? rawRoutines : [])
    .filter(isObject)
    .map((r: Raw): Routine => {
      const out: Routine = { id: typeof r.id === "string" && r.id ? r.id : newId(), name: String(r.name ?? "").trim() || "Routine", items: routineItems(r.items) };
      const timing = cleanTiming(r.timing);
      if (timing) out.timing = timing;
      return out;
    })
    .filter((r: Routine) => r.items.length > 0);
  s.agenda = normalizeAgenda(raw.agenda);
  s.settings = normalizeSettings(raw.settings);
  s.updatedAtMs = isFiniteNumber(raw.updatedAtMs) ? raw.updatedAtMs : 0;
  s.history = Array.isArray(raw.history) ? raw.history.filter((x: unknown) => typeof x === "string").slice(0, HISTORY_MAX) : [];
  s.writer = typeof raw.writer === "string" ? raw.writer : null;
  return s;
}

/** Texte d'une sauvegarde (« Exporter ») → état, ou null si ce n'en est pas une. */
export function importData(text: unknown): AppState | null {
  let raw: unknown;
  try {
    raw = JSON.parse(String(text ?? ""));
  } catch {
    return null;
  }
  if (!isObject(raw) || Array.isArray(raw)) return null;
  if (!Array.isArray(raw.lists) && !Array.isArray(raw.tasks)) return null;
  return normalizeState(raw);
}
