/**
 * Le planning en grosse maille : pour chaque jour, quelques blocs (« Parcours dev » de 8 h à 9 h 30),
 * comme sur un emploi du temps d'école. Il est écrit par Claude quand il planifie, et ne change rien aux
 * listes de tâches : c'est une vue d'ensemble, pas un minuteur.
 */
import type { AgendaBlock, AgendaDay, AgendaKind, AppState, IsoDate, Ms } from "./types.ts";
import { AGENDA_KINDS } from "./types.ts";
import { normalizeHHMM } from "./time.ts";
import { isIsoDate, pad2, sameData } from "./util.ts";

/** Jours gardés autour d'aujourd'hui : 4 semaines passées, 9 à venir. */
export const AGENDA_PAST_DAYS = 28;
export const AGENDA_FUTURE_DAYS = 63;
export const AGENDA_BLOCKS_MAX = 30;
export const AGENDA_TITLE_MAX = 60;
export const AGENDA_NOTE_MAX = 120;
export const AGENDA_LABEL_MAX = 24;
/** Heures toujours montrées, même quand la journée est courte ou vide. */
const DEFAULT_FROM = 8, DEFAULT_TO = 20;

// ---------------------------------------------------------------- dates
/** Le jour `n` jours après `date` (calcul en UTC : les changements d'heure ne comptent pas). */
export function addDays(date: IsoDate, n: number): IsoDate {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** Les sept jours de la semaine de `date`, du lundi au dimanche. */
export function weekOf(date: IsoDate): IsoDate[] {
  const weekday = (new Date(date + "T12:00:00Z").getUTCDay() + 6) % 7; // lundi = 0
  return Array.from({ length: 7 }, (_, i) => addDays(date, i - weekday));
}

/** La date locale d'un instant. */
export function localIsoDate(ms: Ms): IsoDate {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

// ---------------------------------------------------------------- heures
/** « HH:MM » → minutes depuis minuit (« 24:00 » = minuit, à la fin de la journée). */
export const minutesOfDay = (hhmm: string): number => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

/** Heure de fin d'un bloc : comme les autres, plus « 24:00 ». */
export const normalizeEnd = (v: unknown): string | null => (String(v ?? "").trim() === "24:00" ? "24:00" : normalizeHHMM(v));

/** Première et dernière heures à montrer pour ces jours. */
export function hoursShown(days: AgendaDay[]): { from: number; to: number } {
  const blocks = days.flatMap((d) => d.blocks);
  return {
    from: Math.min(DEFAULT_FROM, ...blocks.map((b) => Math.floor(minutesOfDay(b.start) / 60))),
    to: Math.max(DEFAULT_TO, ...blocks.map((b) => Math.ceil(minutesOfDay(b.end) / 60))),
  };
}

// ---------------------------------------------------------------- lecture et écriture
export const agendaDay = (state: AppState, date: IsoDate): AgendaDay | null => state.agenda.find((d) => d.id === date) || null;

const byStart = (a: AgendaBlock, b: AgendaBlock): number => minutesOfDay(a.start) - minutesOfDay(b.start);
const byDate = (a: AgendaDay, b: AgendaDay): number => a.id.localeCompare(b.id);
export const sortAgenda = (days: AgendaDay[]): AgendaDay[] => [...days].sort(byDate);

/** Remplace les jours donnés (un jour sans bloc est vidé) et retire ceux qui sont loin de `today`. */
export function setAgendaDays(state: AppState, days: AgendaDay[], today: IsoDate): AppState {
  const replaced = new Set(days.map((d) => d.id));
  const from = addDays(today, -AGENDA_PAST_DAYS), to = addDays(today, AGENDA_FUTURE_DAYS);
  const agenda = [...state.agenda.filter((d) => !replaced.has(d.id)), ...days.map((d) => ({ ...d, blocks: [...d.blocks].sort(byStart) }))]
    .filter((d) => d.blocks.length > 0 && d.id >= from && d.id <= to)
    .sort(byDate);
  return sameData(agenda, state.agenda) ? state : { ...state, agenda };
}

// ---------------------------------------------------------------- lecture tolérante
const text = (v: unknown, max: number): string => String(v ?? "").trim().slice(0, max);

function normalizeBlock(raw: any): AgendaBlock | null {
  if (!raw || typeof raw !== "object") return null;
  const start = normalizeHHMM(raw.start), end = normalizeEnd(raw.end), title = text(raw.title, AGENDA_TITLE_MAX);
  if (!start || !end || !title || minutesOfDay(end) <= minutesOfDay(start)) return null;
  const kind: AgendaKind = AGENDA_KINDS.includes(raw.kind) ? raw.kind : "other";
  const note = text(raw.note, AGENDA_NOTE_MAX);
  return { start, end, title, kind, ...(note ? { note } : {}) };
}

/** Planning enregistré → jours valides, triés, une seule fois chacun. */
export function normalizeAgenda(raw: unknown): AgendaDay[] {
  const days = new Map<IsoDate, AgendaDay>();
  for (const r of Array.isArray(raw) ? raw : []) {
    if (!r || typeof r !== "object" || !isIsoDate(r.id) || days.has(r.id)) continue;
    const blocks = (Array.isArray(r.blocks) ? r.blocks : []).map(normalizeBlock).filter((b: AgendaBlock | null): b is AgendaBlock => !!b).slice(0, AGENDA_BLOCKS_MAX);
    if (!blocks.length) continue;
    const label = text(r.label, AGENDA_LABEL_MAX);
    days.set(r.id, { id: r.id, ...(label ? { label } : {}), blocks: blocks.sort(byStart) });
  }
  return sortAgenda([...days.values()]);
}
