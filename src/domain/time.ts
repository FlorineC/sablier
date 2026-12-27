/** Durées et heures : lecture de ce qu'on tape, et affichage. */
import type { HHMM, Ms } from "./types.ts";
import { MAX_MINUTES, MIN_MINUTES } from "./types.ts";
import { clamp, pad2 } from "./util.ts";

/** Durée en minutes : « 25 », « 25m », « 1h30 », « 1.5h » → minutes (sinon null). */
export function parseDuration(input: unknown): number | null {
  const str = String(input ?? "").trim().toLowerCase().replace(",", ".");
  if (!str) return null;
  let m = str.match(/^(\d+(?:\.\d+)?)\s*h(?:\s*(\d+)\s*(?:m|mn|min|mins|minutes?)?)?$/);
  if (m) return Math.round(parseFloat(m[1]) * 60 + (m[2] ? parseInt(m[2], 10) : 0));
  m = str.match(/^(\d+)\s*(?:m|mn|min|mins|minutes?|')?$/);
  if (m) return parseInt(m[1], 10);
  return null;
}

const TRAILING_DURATION = /\s+(\d+(?:[.,]\d+)?\s*h(?:\s*\d+\s*(?:m|mn|min|mins|minutes?)?)?|\d+\s*(?:m|mn|min|mins|minutes?|')|\d+)$/i;

/** Saisie rapide « Emails 15m » → titre et durée (la durée en fin de texte est facultative). */
export function parseQuickAdd(text: unknown): { title: string; minutes: number | null } {
  const raw = String(text ?? "").trim();
  const m = raw.match(TRAILING_DURATION);
  if (m && m.index !== undefined) {
    const title = raw.slice(0, m.index).trim();
    const minutes = parseDuration(m[1]);
    if (title && minutes !== null) return { title, minutes };
  }
  return { title: raw, minutes: null };
}

/** « 19:42 », « 19.42 », « 19 42 » → secondes (mm:ss) ; « 19 » → 19 min ; « 1:02:03 » → h:mm:ss. */
export function parseClock(input: unknown): number | null {
  const str = String(input ?? "").trim();
  if (!str) return null;
  const parts = str.split(/\s*[:.,\s]\s*/).filter((x) => x !== "");
  if (!parts.length || parts.length > 3 || parts.some((x) => !/^\d+$/.test(x))) return null;
  const n = parts.map(Number);
  let sec: number;
  if (n.length === 1) sec = n[0] * 60;
  else if (n.length === 2) {
    if (n[1] > 59) return null;
    sec = n[0] * 60 + n[1];
  } else {
    if (n[1] > 59 || n[2] > 59) return null;
    sec = n[0] * 3600 + n[1] * 60 + n[2];
  }
  return sec > 0 ? sec : null;
}

/** Saisie d'une durée : « 25 » (min), « 25:00 », « 1:30:00 », « 1h30 », « 15m » → secondes. */
export function parseDurationInput(input: unknown): number | null {
  const str = String(input ?? "").trim();
  if (!str) return null;
  const clock = parseClock(str);
  if (clock !== null) return clock;
  const minutes = parseDuration(str);
  return minutes !== null ? Math.round(minutes * 60) : null;
}

/** Durée prévue saisie (minutes entières, bornées), ou null si illisible. */
export function toMinutes(v: unknown): number | null {
  const n = typeof v === "number" ? v : parseInt(String(v ?? "").trim(), 10);
  if (!Number.isFinite(n)) return null;
  return clamp(Math.round(n), MIN_MINUTES, MAX_MINUTES);
}

/** Durée enregistrée : peut être fractionnaire (temps réglé à la seconde). Bornée, arrondie au 1/10 000. */
export function toStoredMinutes(v: unknown): number | null {
  if (typeof v !== "number" || !Number.isFinite(v)) return toMinutes(v);
  if (v <= 0) return MIN_MINUTES;
  return clamp(Math.round(v * 1e4) / 1e4, 1 / 60, MAX_MINUTES);
}

/** Minutes fractionnaires pour une durée en secondes (bornées). */
export const minutesFromSec = (sec: number): number => clamp(Math.round((sec / 60) * 1e4) / 1e4, 1 / 60, MAX_MINUTES);

/** Minuteur : « 04:05 », « 1:02:03 » ; négatif (dépassement) : « +02:10 ». */
export function fmtTimer(totalSec: number): string {
  const neg = totalSec < 0;
  let v = Math.abs(Math.round(totalSec));
  const h = Math.floor(v / 3600);
  v -= h * 3600;
  const m = Math.floor(v / 60), sec = v % 60;
  const body = h ? `${pad2(h)}:${pad2(m)}:${pad2(sec)}` : `${pad2(m)}:${pad2(sec)}`;
  return neg ? "+" + body : body;
}

/** Durée lisible : « 25 min », « 1 h 05 », « 2 h ». */
export function fmtDuration(minutes: number): string {
  const m = Math.max(0, Math.round(minutes));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h} h ${pad2(r)}` : `${h} h`;
}

/** Heure locale « HH:MM » d'un instant. */
export function fmtClock(ms: Ms): HHMM {
  const d = new Date(ms);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** « 7:05 », « 07:05 » → « 07:05 » ; sinon null. */
export function normalizeHHMM(v: unknown): HHMM | null {
  const m = String(v ?? "").trim().match(/^(\d{1,2}):(\d{2})$/);
  return m && +m[1] < 24 && +m[2] < 60 ? `${pad2(+m[1])}:${m[2]}` : null;
}

/** L'heure « HH:MM » du même jour (local) que `now`, en ms ; null si illisible. */
export function timeOfDayToMs(now: Ms, hhmm: unknown): Ms | null {
  const m = String(hhmm ?? "").trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m || +m[1] > 23 || +m[2] > 59) return null;
  const d = new Date(now);
  d.setHours(+m[1], +m[2], 0, 0);
  return d.getTime();
}

/** La prochaine fois qu'il sera « HH:MM » : aujourd'hui, ou demain si l'heure est passée. */
export function nextTimeOfDay(now: Ms, hhmm: unknown): Ms | null {
  const ms = timeOfDayToMs(now, hhmm);
  if (ms === null) return null;
  return ms <= now ? ms + 24 * 3600 * 1000 : ms;
}

/** Arrondi aux 5 minutes suivantes. */
export const roundUpTo5Min = (ms: Ms): Ms => Math.ceil(ms / 300000) * 300000;

/** Secondes affichées d'un temps restant (fractionnaire) : arrondi au-dessus, comme un minuteur. */
export const shownSec = (x: number): number => Math.ceil(x - 1e-6);

const sameDayLocal = (a: Ms, b: Ms): boolean => {
  const x = new Date(a), y = new Date(b);
  return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate();
};
export { sameDayLocal };
