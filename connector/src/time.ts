/** Heures locales de Florine (le Worker tourne en UTC) : affichage et « HH:MM » → horodatage. */
type Ms = number;
/** Fuseau IANA, ex. « Europe/Paris ». */
type Tz = string;
const pad2 = (n: number) => String(n).padStart(2, "0");

function parts(ms: Ms, tz: Tz): Record<string, number> {
  const f = new Intl.DateTimeFormat("en-GB", {
    timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
  });
  const o: Record<string, number> = {};
  for (const p of f.formatToParts(new Date(ms))) if (p.type !== "literal") o[p.type] = Number(p.value);
  return o;
}
/** Décalage du fuseau à cet instant (ms à ajouter à l'UTC pour obtenir l'heure locale). */
function offsetAt(ms: Ms, tz: Tz): number {
  const p = parts(ms, tz);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(ms / 1000) * 1000;
}

export function fmtTime(ms: Ms, tz: Tz): string {
  const p = parts(ms, tz);
  return `${pad2(p.hour)}:${pad2(p.minute)}`;
}
export function fmtDateTime(ms: Ms, tz: Tz): string {
  const p = parts(ms, tz);
  return `${pad2(p.day)}/${pad2(p.month)}/${p.year} ${pad2(p.hour)}:${pad2(p.minute)}`;
}
export function sameLocalDay(a: Ms, b: Ms, tz: Tz): boolean {
  const x = parts(a, tz), y = parts(b, tz);
  return x.year === y.year && x.month === y.month && x.day === y.day;
}

/** « HH:MM » aujourd'hui (heure locale) → horodatage ; null si invalide. */
export function todayAt(now: Ms, hhmm: unknown, tz: Tz): Ms | null {
  const m = String(hhmm ?? "").trim().match(/^(\d{1,2})[:hH.](\d{2})?$/);
  if (!m) return null;
  const h = Number(m[1]), mi = Number(m[2] || 0);
  if (h > 23 || mi > 59) return null;
  const p = parts(now, tz);
  const guess = Date.UTC(p.year, p.month - 1, p.day, h, mi, 0);
  let ms = guess - offsetAt(guess, tz);
  const again = guess - offsetAt(ms, tz); // changement d'heure
  if (again !== ms) ms = again;
  return ms;
}
/** Prochaine occurrence de « HH:MM » (aujourd'hui, ou demain si l'heure est passée). */
export function nextAt(now: Ms, hhmm: unknown, tz: Tz): Ms | null {
  const ms = todayAt(now, hhmm, tz);
  if (ms === null) return null;
  return ms > now ? ms : todayAt(now + 24 * 3600 * 1000, hhmm, tz);
}

/** « YYYY-MM-DD » (date locale) d'un instant. */
export function localDate(ms: Ms, tz: Tz): string {
  const p = parts(ms, tz);
  return `${p.year}-${pad2(p.month)}-${pad2(p.day)}`;
}
/** Instant correspondant à une date locale « YYYY-MM-DD » et une heure « HH:MM ». */
export function dateAt(date: unknown, hhmm: unknown, tz: Tz): Ms | null {
  const d = String(date ?? "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const t = String(hhmm ?? "").trim().match(/^(\d{1,2})[:hH.](\d{2})?$/);
  if (!d || !t || +t[1] > 23 || +(t[2] || 0) > 59) return null;
  const guess = Date.UTC(+d[1], +d[2] - 1, +d[3], +t[1], +(t[2] || 0), 0);
  let ms = guess - offsetAt(guess, tz);
  const again = guess - offsetAt(ms, tz);
  if (again !== ms) ms = again;
  return ms;
}
/** Horodatage ISO avec le décalage local, ex. 2026-12-05T04:49:12.345+01:00. */
export function isoLocal(ms: Ms, tz: Tz): string {
  const p = parts(ms, tz);
  const off = Math.round(offsetAt(ms, tz) / 60000);
  const sign = off >= 0 ? "+" : "-", a = Math.abs(off);
  return `${p.year}-${pad2(p.month)}-${pad2(p.day)}T${pad2(p.hour)}:${pad2(p.minute)}:${pad2(p.second)}.${String(ms % 1000).padStart(3, "0")}${sign}${pad2(Math.floor(a / 60))}:${pad2(a % 60)}`;
}
/** Nom court d'une journée : « Ven. 5 déc. ». */
export function dayName(date: string): string {
  const d = String(date).match(/^(\d{4})-(\d{2})-(\d{2})$/)!;
  const s = new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(Date.UTC(+d[1], +d[2] - 1, +d[3], 12)));
  return s.charAt(0).toUpperCase() + s.slice(1);
}
