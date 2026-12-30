/**
 * Outils « journées » pour la planification quotidienne (spécification « Sablier MCP ») : routines en
 * lecture, une liste par journée (date), écriture de nuit, replanification et historique.
 * Réponses en JSON. Ne touche jamais à une tâche faite ou supprimée.
 */
import * as C from "../../src/domain/index.ts";
import type { AgendaBlock, AgendaDay, AgendaKind, AppState, DoneTask, RemovedTask, Routine, RoutineTiming, Task, TaskList, TaskSource } from "../../src/domain/index.ts";
import { finalizeChange } from "../../src/application/store.ts";
import type { Store } from "./firebase.ts";
import { localDate, dateAt, isoLocal, dayName, fmtTime } from "./time.ts";

export class DayError extends Error {
  readonly code: string;
  readonly extra: Record<string, unknown>;
  constructor(code: string, message: string, extra: Record<string, unknown> = {}) {
    super(message);
    this.code = code;
    this.extra = extra;
  }
}

/** Arguments d'un outil, tels qu'envoyés par Claude (non vérifiés). */
type Args = Record<string, any>;
/** Une tâche décrite par Claude, après vérification. */
interface TaskSpec {
  /** replace_pending : id d'une tâche existante à garder. */
  keep?: string;
  title?: string;
  duration_sec?: number;
  icon?: string;
  notes?: string;
  planned_start?: string;
  source?: TaskSource;
}
const WRITER = "claude-connecteur";
const MAX_TASKS = 150, MAX_TITLE = 120, MAX_DURATION = C.MAX_MINUTES * 60, MAX_HISTORY_DAYS = 31;
const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v + "T12:00:00Z"));
const HHMM = (v: unknown): string | null => { const m = String(v ?? "").trim().match(/^(\d{1,2}):(\d{2})$/); return m && +m[1] < 24 && +m[2] < 60 ? `${String(+m[1]).padStart(2, "0")}:${m[2]}` : null; };
const slug = (s: unknown): string => String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "etape";

// ---------------------------------------------------------------- routines
function routineSteps(r: Routine) {
  const seen = new Map<string, number>();
  return r.items.map((it, i) => {
    const base = slug(it.title);
    const n = (seen.get(base) || 0) + 1;
    seen.set(base, n);
    return { id: n > 1 ? `${base}-${n}` : base, title: it.title, icon: it.emoji, duration_sec: Math.round(it.minutes * 60), order: i + 1 };
  });
}
const scheduleOf = (timing: RoutineTiming | undefined) => (timing ? { schedule_mode: timing.mode === "start" ? "start_at" : "end_at", schedule_time: timing.time } : { schedule_mode: "none", schedule_time: null });
function findRoutine(state: AppState, ref: unknown): Routine {
  const r = state.routines.find((x) => x.id === ref) || state.routines.find((x) => slug(x.name) === slug(ref ?? ""));
  if (!r) throw new DayError("not_found", `Routine « ${ref} » introuvable. Routines : ${state.routines.map((x) => `${x.name} (id ${x.id})`).join(", ") || "aucune"}.`);
  return r;
}

// ---------------------------------------------------------------- journées
const dayList = (state: AppState, date: string): TaskList | null => state.lists.find((l) => l.date === date) || null;
const doneOf = (state: AppState, date: string, list: TaskList | null, tz: string): DoneTask[] => state.done.filter((d) => d.date ? d.date === date : (list && d.listId === list.id && localDate(d.completedAtMs, tz) === date));
const trashOf = (state: AppState, date: string, list: TaskList | null, tz: string): RemovedTask[] => (state.trash || []).filter((d) => d.date ? d.date === date : (list && d.listId === list.id && localDate(d.deletedAtMs, tz) === date));

function taskOut(t: Task, extra: Record<string, unknown> = {}): Record<string, unknown> {
  const o: Record<string, unknown> = { id: t.id, title: t.title, icon: t.emoji, duration_sec: Math.round(t.minutes * 60) };
  if (t.plannedStart) o.planned_start = t.plannedStart;
  if (t.notes) o.notes = t.notes;
  if (t.source) o.source = t.source;
  o.created_by = t.createdBy || "florine";
  return Object.assign(o, extra);
}

export function dayView(state: AppState, date: string, now: number, tz: string): Record<string, unknown> | null {
  const list = dayList(state, date);
  const done = doneOf(state, date, list, tz), trash = trashOf(state, date, list, tz);
  if (!list && !done.length && !trash.length) return null;
  const out: Record<string, unknown> = { date, list_id: list ? list.id : null, name: list ? list.name : null };
  if (list) {
    const sch = list.schedule || null;
    Object.assign(out, {
      schedule_mode: sch ? sch.mode : (C.isFiniteNumber(list.finishByMs) ? "end_at" : "none"),
      schedule_time: sch ? sch.time : (C.isFiniteNumber(list.finishByMs) ? fmtTime(list.finishByMs, tz) : null),
      updated_at: C.isFiniteNumber(list.updatedAtMs) ? isoLocal(list.updatedAtMs, tz) : null,
      written_by: list.writtenBy || "florine",
      open_in_app: state.currentListId === list.id,
      timer: list.active ? { task_id: list.active.taskId, running: C.isRunning(state, list.id) } : null,
    });
  }
  const tasks: Array<Record<string, unknown>> = [];
  if (list) {
    const pl = C.plan(state, list.id, now);
    list.tasks.forEach((t, i) => {
      const x = pl.tasks[i];
      tasks.push(taskOut(t, {
        order: i + 1, status: "todo",
        spent_sec: C.elapsedSec(state, t.id, now),
        remaining_sec: Math.max(0, C.shownSec(x.adjustedSec)),
        eta_start: fmtTime(x.startAtMs, tz), eta_end: fmtTime(x.endAtMs, tz),
      }));
    });
    out.total_remaining_sec = pl.tasks.reduce((a, x) => a + Math.max(0, C.shownSec(x.adjustedSec)), 0);
    out.estimated_end = pl.tasks.length ? fmtTime(pl.tasks[pl.tasks.length - 1].endAtMs, tz) : null;
  }
  for (const d of done) tasks.push(taskOut(d, { status: "done", done_at: isoLocal(d.completedAtMs, tz), spent_sec: Math.floor(d.spentSec || 0) }));
  for (const d of trash) tasks.push(taskOut(d, { status: "deleted", deleted_at: isoLocal(d.deletedAtMs, tz), deleted_how: d.how, spent_sec: Math.floor(d.spentSec || 0) }));
  out.tasks = tasks;
  return out;
}

// ---------------------------------------------------------------- validation
function checkDate(v: unknown, field = "date"): string {
  if (!isDate(v)) throw new DayError("invalid_input", `${field} : format attendu YYYY-MM-DD (reçu « ${v ?? ""} »).`);
  return v;
}
function cleanTasks(arr: unknown, { allowId = false } = {}): TaskSpec[] {
  if (!Array.isArray(arr)) throw new DayError("invalid_input", "tasks : un tableau est attendu.");
  if (arr.length > MAX_TASKS) throw new DayError("invalid_input", `tasks : ${MAX_TASKS} tâches au plus par journée (reçu ${arr.length}).`);
  return arr.map((t: Args, i): TaskSpec => {
    const where = `tasks[${i}]`;
    if (!t || typeof t !== "object") throw new DayError("invalid_input", `${where} : objet attendu.`);
    if (allowId && typeof t.id === "string" && t.id && Object.keys(t).every((k) => ["id", "title", "icon", "duration_sec", "notes", "planned_start", "source"].includes(k)) && !t.title) {
      return { keep: t.id, ...pickPatch(t, where) };
    }
    const title = String(t.title ?? "").trim();
    if (!title) throw new DayError("invalid_input", `${where}.title : obligatoire.`);
    if (title.length > MAX_TITLE) throw new DayError("invalid_input", `${where}.title : ${MAX_TITLE} caractères au plus.`);
    const d = Number(t.duration_sec);
    if (!Number.isInteger(d) || d < 1 || d > MAX_DURATION) throw new DayError("invalid_input", `${where}.duration_sec : entier entre 1 et ${MAX_DURATION} (10 h) attendu (reçu « ${t.duration_sec ?? ""} »).`);
    const out: TaskSpec = { title, duration_sec: d, ...pickPatch(t, where) };
    if (allowId && typeof t.id === "string" && t.id) out.keep = t.id;
    return out;
  });
}
function pickPatch(t: Args, where: string): TaskSpec {
  const o: TaskSpec = {};
  if (t.icon !== undefined && t.icon !== null && String(t.icon).trim()) o.icon = String(t.icon).trim().slice(0, 16);
  if (t.notes !== undefined && t.notes !== null) {
    if (String(t.notes).length > C.NOTES_MAX) throw new DayError("invalid_input", `${where}.notes : ${C.NOTES_MAX} caractères au plus.`);
    o.notes = String(t.notes);
  }
  if (t.planned_start !== undefined && t.planned_start !== null && t.planned_start !== "") {
    const p = HHMM(t.planned_start);
    if (!p) throw new DayError("invalid_input", `${where}.planned_start : format HH:MM attendu.`);
    o.planned_start = p;
  }
  if (t.source !== undefined && t.source !== null) {
    if (typeof t.source !== "object" || !C.SOURCE_KINDS.includes(t.source.kind)) throw new DayError("invalid_input", `${where}.source.kind : une valeur parmi ${C.SOURCE_KINDS.join(", ")}.`);
    const source: TaskSource = { kind: t.source.kind };
    if (t.source.ref !== undefined && t.source.ref !== null && String(t.source.ref).trim()) source.ref = String(t.source.ref).slice(0, 200);
    o.source = source;
  }
  if (t.duration_sec !== undefined && t.title === undefined) {
    const d = Number(t.duration_sec);
    if (!Number.isInteger(d) || d < 1 || d > MAX_DURATION) throw new DayError("invalid_input", `${where}.duration_sec : entier entre 1 et ${MAX_DURATION} attendu.`);
    o.duration_sec = d;
  }
  return o;
}

// Identifiant stable (rejouer le même appel redonne les mêmes tâches), unique dans tout l'état.
function hash(str: string): string {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36);
}
function allIds(state: AppState): Set<string> {
  const ids = new Set<string>();
  for (const l of state.lists) for (const t of l.tasks) ids.add(t.id);
  for (const t of [...state.later, ...state.done, ...state.trash]) ids.add(t.id);
  return ids;
}
// Emoji choisi par Florine dans une routine : étape citée en source, sinon même titre qu'une étape. Il passe avant l'icône proposée.
function routineEmoji(state: AppState, spec: TaskSpec): string | null {
  const ref = spec.source && spec.source.kind === "routine" ? spec.source.ref : undefined;
  if (ref) {
    for (const r of state.routines) {
      const step = routineSteps(r).find((x) => x.id === ref);
      if (step && step.icon) return step.icon;
    }
  }
  return C.personalEmoji(state, spec.title!);
}
function makeTask(spec: TaskSpec, id: string, state: AppState): Task {
  const title = spec.title!;
  const t: Task = { id, emoji: routineEmoji(state, spec) || spec.icon || C.suggestEmoji(title), title, minutes: Math.round((spec.duration_sec! / 60) * 1e4) / 1e4, spentSec: 0, createdBy: "claude" };
  if (spec.notes && spec.notes.trim()) t.notes = spec.notes.trim().slice(0, C.NOTES_MAX);
  if (spec.planned_start) t.plannedStart = spec.planned_start;
  if (spec.source) t.source = spec.source;
  return t;
}
function applyPatch(t: Task, p: TaskSpec): Task {
  const o = { ...t };
  if (p.icon) o.emoji = p.icon;
  if (p.notes !== undefined) { if (p.notes.trim()) o.notes = p.notes.trim().slice(0, C.NOTES_MAX); else delete o.notes; }
  if (p.planned_start) o.plannedStart = p.planned_start;
  if (p.source) o.source = p.source;
  if (p.duration_sec) o.minutes = Math.round((p.duration_sec / 60) * 1e4) / 1e4;
  if (p.title) o.title = p.title;
  return o;
}
function applySchedule(list: TaskList, mode: unknown, time: unknown, date: string, tz: string): void {
  if (mode === undefined) return;
  if (mode !== "none" && mode !== "start_at" && mode !== "end_at") throw new DayError("invalid_input", "schedule_mode : none, start_at ou end_at.");
  delete list.schedule;
  delete list.finishByMs;
  if (mode === "none") return;
  const t = HHMM(time);
  if (!t) throw new DayError("invalid_input", "schedule_time : format HH:MM attendu avec start_at / end_at.");
  list.schedule = { mode, time: t };
  if (mode === "end_at") list.finishByMs = dateAt(date, t, tz) ?? undefined;
}
const fingerprint = (l: TaskList | null): string => JSON.stringify(l ? [l.name, l.schedule, l.finishByMs, l.tasks.map((t) => [t.id, t.title, t.minutes, t.emoji, t.notes, t.plannedStart, t.source])] : null);

/** Les tâches entamées (en cours, ou avec du temps passé) ne sont jamais jetées en silence. */
const isStarted = (s: AppState, list: TaskList, t: Task): boolean => t.spentSec > 0 || (!!list.active && list.active.taskId === t.id && C.isRunning(s, list.id));

/** Nouvelle journée (liste datée), ajoutée à `s`. */
function createDay(s: AppState, date: string, extra: Partial<TaskList> = {}): TaskList {
  const list: TaskList = { id: "j" + date.replace(/-/g, ""), name: dayName(date), tasks: [], active: null, alertedTaskId: null, date, ...extra };
  while (s.lists.some((l) => l.id === list.id)) list.id += "x";
  s.lists.push(list);
  return list;
}

/** write_day : écrit (ou réécrit) la journée `date` à partir de `specs`. */
function writeDay(s0: AppState, date: string, a: Args, specs: TaskSpec[], { now, tz, today }: { now: number; tz: string; today: string }) {
  const s: AppState = JSON.parse(JSON.stringify(s0));
  const existing = dayList(s, date);
  const before = fingerprint(existing);
  // if_updated_at : vérifié plus bas, seulement si l'appel change vraiment la journée
  const wantUpdatedAt = existing && a.if_updated_at ? Date.parse(a.if_updated_at) : undefined;
  if (wantUpdatedAt !== undefined && !C.isFiniteNumber(wantUpdatedAt)) throw new DayError("invalid_input", "if_updated_at : horodatage ISO attendu.");
  const warnings: string[] = [];
  if (a.mode === "replace") {
    const started = doneOf(s, date, existing, tz).length + trashOf(s, date, existing, tz).length > 0 || (!!existing && existing.tasks.some((t) => isStarted(s, existing, t)));
    if (started) throw new DayError("day_started", "Cette journée a déjà des tâches faites, supprimées ou entamées : utilise mode « replace_pending ».", { current: dayView(s0, date, now, tz) });
  }
  const unknownKeep = specs.find((x) => x.keep && !x.title && !(existing && existing.tasks.some((t) => t.id === x.keep)));
  if (unknownKeep) throw new DayError("not_found", `Tâche ${unknownKeep.keep} : pas une tâche « todo » de cette journée.`);
  const created = !existing;
  const list = existing || createDay(s, date);
  // nouvelles tâches (identifiants stables : rejouer l'appel redonne les mêmes), tâches gardées
  const taken = allIds(s);
  for (const t of list.tasks) taken.delete(t.id);
  const kept = new Map(list.tasks.map((t) => [t.id, t]));
  const out: Task[] = [], createdIds: string[] = [];
  specs.forEach((sp, i) => {
    const keep = sp.keep ? kept.get(sp.keep) : undefined;
    if (keep) {
      out.push(applyPatch(keep, sp));
      kept.delete(keep.id);
      return;
    }
    let id = `t${date.replace(/-/g, "").slice(2)}${hash(`${i}|${sp.title}|${sp.duration_sec}|${a.request_id || ""}`)}`;
    for (let k = 2; taken.has(id) || out.some((x) => x.id === id); k++) id = id.replace(/~\d+$/, "") + "~" + k;
    taken.add(id);
    out.push(makeTask(sp, id, s));
    createdIds.push(id);
  });
  for (const t of kept.values()) {
    if (isStarted(s, list, t)) {
      out.unshift(t);
      warnings.push(`« ${t.title} » (entamée) gardée en tête.`);
    }
  }
  // les jalons (heures de fin) restent sur les tâches gardées ; ceux des tâches retirées disparaissent
  list.tasks = out;
  const active = list.active && out.some((t) => t.id === list.active!.taskId) ? list.active : null;
  list.active = active;
  if (active && out[0].id !== active.taskId) {
    out.unshift(out.splice(out.findIndex((t) => t.id === active.taskId), 1)[0]);
    warnings.push("La tâche en cours reste en tête de la journée.");
  }
  applySchedule(list, a.schedule_mode, a.schedule_time, date, tz);
  list.writtenBy = "claude";
  // conflit : seulement si l'appel change vraiment la journée
  const changed = fingerprint(list) !== before || created;
  if (changed && wantUpdatedAt !== undefined && existing) {
    const was = dayList(s0, date)!;
    if (!C.isFiniteNumber(was.updatedAtMs) || Math.abs(was.updatedAtMs - wantUpdatedAt) > 1) {
      throw new DayError("conflict", "La journée a été modifiée depuis ta lecture (par exemple dans l'appli) : relis-la avec get_day.", { current: dayView(s0, date, now, tz) });
    }
  }
  // la journée d'aujourd'hui s'ouvre dans l'appli ; les journées passées vides disparaissent
  if (date === today) s.currentListId = list.id;
  s.lists = s.lists.filter((l) => !(l.date && l.date < today && !l.tasks.length && l.id !== s.currentListId));
  if (!s.lists.length) s.lists = [list];
  const total = list.tasks.reduce((x, t) => x + Math.round(t.minutes * 60), 0);
  const startMs = list.schedule && list.schedule.mode === "start_at" ? Math.max(now, dateAt(date, list.schedule.time, tz) ?? now) : date > today ? null : now;
  const plan = startMs !== null ? C.plan(s, list.id, startMs) : null;
  const previousUpdate = dayList(s0, date)?.updatedAtMs;
  const result: Record<string, unknown> = {
    ok: true, date, list_id: list.id, created, created_ids: createdIds,
    tasks_count: list.tasks.length, total_duration_sec: total,
    estimated_end: plan && plan.tasks.length ? fmtTime(plan.tasks[plan.tasks.length - 1].endAtMs, tz) : null,
    updated_at: changed ? isoLocal(C.nextStamp(s0.updatedAtMs, now), tz) : C.isFiniteNumber(previousUpdate) ? isoLocal(previousUpdate, tz) : null,
    unchanged: !changed,
  };
  if (warnings.length) result.warnings = warnings;
  if (!changed && s.currentListId === s0.currentListId && s.lists.length === s0.lists.length) return { state: s0, result };
  return { state: s, result };
}

// ---------------------------------------------------------------- planning de la semaine (grosse maille)
const WEEKDAYS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];

/** get_week : les sept jours de la semaine de `date`, même vides. */
function weekView(state: AppState, date: string) {
  const dates = C.weekOf(date);
  const days = dates.map((d, i) => {
    const planned = C.agendaDay(state, d);
    return { date: d, weekday: WEEKDAYS[i], ...(planned?.label ? { label: planned.label } : {}), blocks: planned?.blocks ?? [] };
  });
  return { from: dates[0], to: dates[6], days };
}

function cleanBlock(b: Args, where: string): AgendaBlock {
  if (!b || typeof b !== "object") throw new DayError("invalid_input", `${where} : objet attendu.`);
  const start = HHMM(b.start), end = C.normalizeEnd(b.end);
  if (!start) throw new DayError("invalid_input", `${where}.start : format HH:MM attendu.`);
  if (!end) throw new DayError("invalid_input", `${where}.end : format HH:MM attendu (24:00 au plus tard).`);
  if (C.minutesOfDay(end) <= C.minutesOfDay(start)) throw new DayError("invalid_input", `${where} : end doit être après start (après minuit, finir à 24:00).`);
  const title = String(b.title ?? "").trim(), note = String(b.note ?? "").trim();
  if (!title || title.length > C.AGENDA_TITLE_MAX) throw new DayError("invalid_input", `${where}.title : obligatoire, ${C.AGENDA_TITLE_MAX} caractères au plus.`);
  if (note.length > C.AGENDA_NOTE_MAX) throw new DayError("invalid_input", `${where}.note : ${C.AGENDA_NOTE_MAX} caractères au plus.`);
  if (!C.AGENDA_KINDS.includes(b.kind)) throw new DayError("invalid_input", `${where}.kind : une valeur parmi ${C.AGENDA_KINDS.join(", ")}.`);
  return { start, end, title, kind: b.kind as AgendaKind, ...(note ? { note } : {}) };
}

/** write_week : jours vérifiés (dates permises, blocs valides et sans chevauchement). */
function cleanWeek(arr: unknown, today: string): AgendaDay[] {
  if (!Array.isArray(arr) || !arr.length) throw new DayError("invalid_input", "days : au moins un jour.");
  const from = C.addDays(today, -C.AGENDA_PAST_DAYS), to = C.addDays(today, C.AGENDA_FUTURE_DAYS);
  const seen = new Set<string>();
  return arr.map((d: Args, i): AgendaDay => {
    const where = `days[${i}]`;
    const date = checkDate(d?.date, `${where}.date`);
    if (C.addDays(date, 0) !== date) throw new DayError("invalid_input", `${where}.date : cette date n'existe pas (YYYY-MM-DD).`);
    if (date < from || date > to) throw new DayError("invalid_input", `${where}.date : une date entre ${from} et ${to}.`);
    if (seen.has(date)) throw new DayError("invalid_input", `${where}.date : ${date} est donné deux fois.`);
    seen.add(date);
    if (!Array.isArray(d.blocks) || d.blocks.length > C.AGENDA_BLOCKS_MAX) throw new DayError("invalid_input", `${where}.blocks : un tableau de ${C.AGENDA_BLOCKS_MAX} blocs au plus (vide = jour effacé).`);
    const blocks = d.blocks.map((b: Args, j: number) => cleanBlock(b, `${where}.blocks[${j}]`)).sort((a: AgendaBlock, b: AgendaBlock) => C.minutesOfDay(a.start) - C.minutesOfDay(b.start));
    blocks.forEach((b: AgendaBlock, j: number) => {
      const next = blocks[j + 1];
      if (next && C.minutesOfDay(next.start) < C.minutesOfDay(b.end)) throw new DayError("invalid_input", `${where} (${date}) : « ${b.title} » (${b.start}-${b.end}) chevauche « ${next.title} » (${next.start}-${next.end}).`);
    });
    const label = String(d.label ?? "").trim();
    if (label.length > C.AGENDA_LABEL_MAX) throw new DayError("invalid_input", `${where}.label : ${C.AGENDA_LABEL_MAX} caractères au plus.`);
    return { id: date, ...(label ? { label } : {}), blocks };
  });
}

// ---------------------------------------------------------------- outils
const DATE = { type: "string", description: "Journée, date locale (Paris) au format YYYY-MM-DD." };
const TASK = {
  type: "object",
  properties: {
    title: { type: "string", description: "120 caractères au plus." },
    duration_sec: { type: "integer", minimum: 1, maximum: MAX_DURATION, description: "Durée prévue en secondes (10 h au plus)." },
    icon: { type: "string", description: "Emoji (facultatif : sinon choisi d'après le titre). Si le titre est celui d'une étape de routine (ou si source cite l'étape), l'emoji choisi par Florine dans la routine est utilisé à la place." },
    notes: { type: "string", description: "Facultatif, 1 000 caractères au plus, visible sous le titre dans l'appli (lien, mot de passe…). Les adresses web deviennent des liens." },
    planned_start: { type: "string", description: "Heure prévue HH:MM (rendez-vous), affichée « ⏰ HH:MM ». C'est une contrainte : les tâches d'avant sont raccourcies au prorata pour que celle-ci commence à l'heure (jamais allongées) ; avec de la marge, elle reste à son heure et les suivantes partent de là." },
    source: {
      type: "object", description: "Origine de la tâche, renvoyée par get_history.",
      properties: { kind: { type: "string", enum: C.SOURCE_KINDS }, ref: { type: "string", description: "routine : id de l'étape ; clickup : id de tâche ClickUp ; cinepride : titre du film ; goal : nom de l'objectif ; calendar : titre de l'événement." } },
      required: ["kind"],
    },
  },
  required: ["title", "duration_sec"],
};
const KEEP_TASK = { ...TASK, properties: { id: { type: "string", description: "Avec replace_pending : id d'une tâche « todo » existante à garder (son temps passé est conservé) ; les autres champs, s'ils sont donnés, la modifient." }, ...TASK.properties }, required: [] };

export const DAY_TOOLS = [
  {
    name: "list_routines", title: "Lister les routines",
    description: "Routines de Sablier (listes types gérées par Florine dans l'appli) : id, name, schedule_mode, schedule_time, nombre d'étapes, durée totale. Lecture seule.",
    inputSchema: { type: "object", properties: {} }, annotations: { readOnlyHint: true },
  },
  {
    name: "get_routine", title: "Lire une routine",
    description: "Une routine avec ses étapes dans l'ordre (id, title, icon, duration_sec, order). routine_id : l'id renvoyé par list_routines (le nom est aussi accepté). Lecture seule.",
    inputSchema: { type: "object", properties: { routine_id: { type: "string" } }, required: ["routine_id"] }, annotations: { readOnlyHint: true },
  },
  {
    name: "get_day", title: "Lire une journée",
    description: "La journée d'une date (liste datée dans Sablier) : horaire, updated_at (à repasser en if_updated_at), minuteur, et toutes ses tâches avec leur statut — todo (dans l'ordre, avec temps passé, restant et créneau estimé), done (avec done_at), deleted (supprimée ou mise « Plus tard » par Florine = pas eu le temps ou pas envie, à reporter). Renvoie null si la journée n'existe pas.",
    inputSchema: { type: "object", properties: { date: DATE }, required: ["date"] }, annotations: { readOnlyHint: true },
  },
  {
    name: "write_day", title: "Écrire une journée",
    description: "Écrit la liste des tâches d'une journée dans Sablier (elle apparaît sur le web et le téléphone en une seconde), dans l'ordre du tableau tasks. mode « replace » : remplace toute la journée (passage de nuit) ; refusé avec day_started si une tâche du jour est déjà faite, supprimée ou entamée. mode « replace_pending » : replanification en journée ; garde les tâches faites et supprimées telles quelles et remplace toutes les tâches « todo » par tasks — pour garder une tâche existante (ex. celle en cours), mettre son id dans tasks ; une tâche entamée non citée est gardée en tête. schedule_mode end_at + schedule_time pose une heure de fin voulue (les tâches sont raccourcies au prorata pour finir à l'heure) ; start_at note l'heure de début prévue. if_updated_at : refuse avec conflict si la journée a changé depuis la lecture. request_id : rejouer le même appel ne fait rien de plus. La journée d'aujourd'hui devient la liste ouverte dans l'appli.",
    inputSchema: {
      type: "object",
      properties: {
        date: DATE,
        mode: { type: "string", enum: ["replace", "replace_pending"] },
        tasks: { type: "array", items: KEEP_TASK, maxItems: MAX_TASKS },
        schedule_mode: { type: "string", enum: ["none", "start_at", "end_at"] },
        schedule_time: { type: "string", description: "HH:MM, avec start_at ou end_at." },
        if_updated_at: { type: "string", description: "updated_at renvoyé par get_day (facultatif)." },
        request_id: { type: "string", description: "Identifiant unique de l'appel (facultatif) pour pouvoir le rejouer sans effet de bord." },
      },
      required: ["date", "mode", "tasks"],
    },
  },
  {
    name: "add_tasks", title: "Ajouter des tâches à une journée",
    description: "Petits ajouts à une journée sans tout réécrire : les tâches sont insérées dans l'ordre donné après after_task_id (une tâche todo de cette journée), ou à la fin. Crée la journée si elle n'existe pas. request_id facultatif pour rejouer sans doublon.",
    inputSchema: {
      type: "object",
      properties: { date: DATE, tasks: { type: "array", items: TASK, minItems: 1, maxItems: MAX_TASKS }, after_task_id: { type: "string" }, request_id: { type: "string" } },
      required: ["date", "tasks"],
    },
  },
  {
    name: "get_history", title: "Historique des journées",
    description: "Tâches terminées (done, avec done_at et temps réel) et supprimées (deleted : supprimée, mise « Plus tard » ou liste supprimée = à reporter) entre from et to inclus (31 jours au plus), avec leur date, leur source (dont l'id ClickUp) et qui les a créées. status : done, deleted ou all (all ajoute les tâches restées « todo » des journées passées). Les notes ne sont pas renvoyées.",
    inputSchema: {
      type: "object",
      properties: { from: DATE, to: DATE, status: { type: "string", enum: ["done", "deleted", "all"] } },
      required: ["from", "to"],
    },
    annotations: { readOnlyHint: true },
  },
  {
    name: "get_week", title: "Lire le planning de la semaine",
    description: "Planning en grosse maille (onglet Planning de l'appli) de la semaine du lundi au dimanche qui contient date : pour chaque jour, ses blocs (start, end, title, kind, note) et son label. Ce n'est pas la liste des tâches (voir get_day). Lecture seule.",
    inputSchema: { type: "object", properties: { date: DATE }, required: ["date"] }, annotations: { readOnlyHint: true },
  },
  {
    name: "write_week", title: "Écrire le planning de la semaine",
    description: "Écrit le planning en grosse maille de l'onglet Planning, façon emploi du temps d'école. À refaire chaque fois qu'une journée est planifiée ou replanifiée : le jour concerné, et les jours suivants que cela change. Chaque jour donné est remplacé en entier (blocks vide = jour effacé) ; les autres jours et les listes de tâches ne bougent pas. Grosse maille : regrouper les tâches en 6 à 14 blocs par jour (« Routine du matin », « Travail », « Ménage »…), 15 min au moins, titres courts (2 ou 3 mots, la colonne est étroite), sans chevauchement. Ne jamais y mettre de mot de passe.",
    inputSchema: {
      type: "object",
      properties: {
        days: {
          type: "array", minItems: 1,
          items: {
            type: "object",
            properties: {
              date: DATE,
              label: { type: "string", description: `Précision sur la journée, ex. « télétravail » (facultatif, ${C.AGENDA_LABEL_MAX} caractères au plus).` },
              blocks: {
                type: "array", maxItems: C.AGENDA_BLOCKS_MAX,
                items: {
                  type: "object",
                  properties: {
                    start: { type: "string", description: "HH:MM." },
                    end: { type: "string", description: "HH:MM, après start ; 24:00 au plus tard." },
                    title: { type: "string", description: `${C.AGENDA_TITLE_MAX} caractères au plus.` },
                    kind: { type: "string", enum: C.AGENDA_KINDS, description: "Couleur du bloc : routine (routine, repas, trajet, mails perso), work (travail), study (dev, certif), sport, music (piano, MAO), film (film à la maison), chores (ménage, courses), outing (ciné, amis, sortie), free (repos, temps libre), pet (soin d'Alvin), other (rendez-vous, autre)." },
                    note: { type: "string", description: `Précision visible dans la vue Jour (facultatif, ${C.AGENDA_NOTE_MAX} caractères au plus).` },
                  },
                  required: ["start", "end", "title", "kind"],
                },
              },
            },
            required: ["date", "blocks"],
          },
        },
        request_id: { type: "string", description: "Identifiant unique de l'appel (facultatif) pour pouvoir le rejouer sans effet de bord." },
      },
      required: ["days"],
    },
  },
];
export const DAY_TOOL_NAMES = new Set(DAY_TOOLS.map((t) => t.name));

// Exécute un outil « journée » ; renvoie un objet JSON.
export async function runDayTool(name: string, a: Args, store: Store, { now = Date.now(), tz = "Europe/Paris" }: { now?: number; tz?: string } = {}): Promise<unknown> {
  const load = async (): Promise<AppState> => { const raw = await store.read(); return raw ? C.normalizeState(raw) : C.createState(); };
  const today = localDate(now, tz);

  // écriture transactionnelle ; op(état) → { state, result } ; request_id rejoué → résultat mémorisé
  const write = async (op: (s: AppState) => { state: AppState | null; result: Record<string, unknown> }) => {
    let result: Record<string, unknown> | null = null;
    await store.update(async (raw) => {
      const cur = raw ? C.normalizeState(raw) : C.createState();
      if (a.request_id) {
        const prev = cur.requests.find((x) => x.id === a.request_id);
        if (prev) { result = { ...JSON.parse(prev.result || "{}"), replayed: true }; return null; }
      }
      const r = op(cur);
      result = r.result;
      let next = r.state;
      if (a.request_id) next = { ...(next || cur), requests: [{ id: String(a.request_id).slice(0, 100), atMs: now, result: JSON.stringify(result) }, ...cur.requests].slice(0, C.REQUESTS_MAX) };
      if (!next || next === cur) return null;
      // heures prévues → instants (fuseau de Florine), version datée après celle lue (horloges décalées)
      return finalizeChange(cur, next, { now, writer: WRITER, toLocalMs: (d, hhmm) => dateAt(d || today, hhmm, tz) });
    });
    return result;
  };

  switch (name) {
    case "list_routines": {
      const s = await load();
      return { routines: s.routines.map((r) => ({ id: r.id, name: r.name, ...scheduleOf(r.timing), steps_count: r.items.length, total_duration_sec: r.items.reduce((x, it) => x + Math.round(it.minutes * 60), 0) })) };
    }
    case "get_routine": {
      const s = await load();
      const r = findRoutine(s, a.routine_id);
      return { id: r.id, name: r.name, ...scheduleOf(r.timing), steps: routineSteps(r) };
    }
    case "get_day": {
      checkDate(a.date);
      return dayView(await load(), a.date, now, tz);
    }

    case "write_day": {
      const date = checkDate(a.date);
      if (a.mode !== "replace" && a.mode !== "replace_pending") throw new DayError("invalid_input", "mode : replace ou replace_pending.");
      const specs = cleanTasks(a.tasks, { allowId: a.mode === "replace_pending" });
      return write((s0) => writeDay(s0, date, a, specs, { now, tz, today }));
    }

    case "add_tasks": {
      const date = checkDate(a.date);
      const specs = cleanTasks(a.tasks);
      if (!specs.length) throw new DayError("invalid_input", "tasks : au moins une tâche.");
      return write((s0) => {
        const s: AppState = JSON.parse(JSON.stringify(s0));
        const existing = dayList(s, date);
        const list = existing || createDay(s, date, { writtenBy: "claude" });
        let at = list.tasks.length;
        if (a.after_task_id) {
          const i = list.tasks.findIndex((t) => t.id === a.after_task_id);
          if (i < 0) throw new DayError("not_found", `after_task_id ${a.after_task_id} : pas une tâche « todo » de cette journée.`);
          at = i + 1;
        }
        const taken = allIds(s), ids: string[] = [];
        specs.forEach((sp, k) => {
          let id = `t${date.replace(/-/g, "").slice(2)}${hash(`add|${list.tasks.length}|${k}|${sp.title}|${sp.duration_sec}|${a.request_id || now}`)}`;
          for (let n = 2; taken.has(id); n++) id = id.replace(/~\d+$/, "") + "~" + n;
          taken.add(id);
          list.tasks.splice(at + k, 0, makeTask(sp, id, s));
          ids.push(id);
        });
        return { state: s, result: { ok: true, date, list_id: list.id, created: !existing, created_ids: ids, tasks_count: list.tasks.length } };
      });
    }

    case "get_week": return weekView(await load(), checkDate(a.date));

    case "write_week": {
      const days = cleanWeek(a.days, today);
      return write((s0) => {
        const state = C.setAgendaDays(s0, days, today);
        return { state, result: { ok: true, days_written: days.map((d) => d.id).sort(), unchanged: state === s0 } };
      });
    }

    case "get_history": {
      const from = checkDate(a.from, "from"), to = checkDate(a.to, "to");
      if (from > to) throw new DayError("invalid_input", "from doit précéder to.");
      const days = (Date.parse(to + "T12:00:00Z") - Date.parse(from + "T12:00:00Z")) / 86400000 + 1;
      if (days > MAX_HISTORY_DAYS) throw new DayError("invalid_input", `Période de ${MAX_HISTORY_DAYS} jours au plus (reçu ${days}).`);
      const status = a.status || "all";
      if (!["done", "deleted", "all"].includes(status)) throw new DayError("invalid_input", "status : done, deleted ou all.");
      const s = await load();
      const inRange = (d: string) => d >= from && d <= to;
      const strip = ({ notes: _notes, ...o }: Record<string, unknown>) => o;
      const out: Array<Record<string, any>> = [];
      if (status !== "deleted") for (const d of s.done) {
        const date = d.date || localDate(d.completedAtMs, tz);
        if (inRange(date)) out.push(strip(taskOut(d, { date, status: "done", done_at: isoLocal(d.completedAtMs, tz), spent_sec: Math.floor(d.spentSec || 0), list_name: d.listName })));
      }
      if (status !== "done") for (const d of s.trash || []) {
        const date = d.date || localDate(d.deletedAtMs, tz);
        if (inRange(date)) out.push(strip(taskOut(d, { date, status: "deleted", deleted_at: isoLocal(d.deletedAtMs, tz), deleted_how: d.how, spent_sec: Math.floor(d.spentSec || 0), list_name: d.listName })));
      }
      if (status === "all") for (const l of s.lists) {
        if (l.date && inRange(l.date) && l.date < today) for (const t of l.tasks) out.push(strip(taskOut(t, { date: l.date, status: "todo", spent_sec: Math.floor(t.spentSec || 0), list_name: l.name })));
      }
      out.sort((x, y) => (x.date + (x.done_at || x.deleted_at || "")).localeCompare(y.date + (y.done_at || y.deleted_at || "")));
      return { from, to, status, count: out.length, tasks: out };
    }
    default: throw new DayError("invalid_input", `Outil inconnu : ${name}`);
  }
}
