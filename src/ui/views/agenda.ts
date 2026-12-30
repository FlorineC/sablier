/**
 * Onglet « Planning » : la semaine ou la journée en grosse maille, comme un emploi du temps d'école.
 * Lecture seule : c'est Claude qui l'écrit (connecteur, write_week) quand il planifie.
 */
import * as D from "../../domain/index.ts";
import type { AgendaBlock, AgendaDay, IsoDate } from "../../domain/index.ts";
import * as storage from "../../infrastructure/storage.ts";
import { app, now, onLiveUpdate, onRender, render, state } from "../app.ts";
import { $, esc } from "../dom.ts";

type Mode = "week" | "day";
let mode: Mode = storage.agendaMode();
/** Jour affiché (ou un jour de la semaine affichée) ; null = aujourd'hui, même après minuit. */
let shown: IsoDate | null = null;
/** Ce qui est dessiné : on ne redessine (et on ne redéfile) que si cela change. */
let drawnKey = "";
let drawnPlace = "";

const today = (): IsoDate => D.localIsoDate(now());
const shownDate = (): IsoDate => shown ?? today();

const fmt = (date: IsoDate, options: Intl.DateTimeFormatOptions): string => new Intl.DateTimeFormat("fr-FR", { ...options, timeZone: "UTC" }).format(new Date(date + "T12:00:00Z"));
const capitalize = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);
/** « 9h30 », « 9h » : les heures d'un emploi du temps. */
const fmtHour = (hhmm: string): string => `${Number(hhmm.slice(0, 2))}h${hhmm.slice(3) === "00" ? "" : hhmm.slice(3)}`;

function periodTitle(dates: IsoDate[]): string {
  const first = dates[0], last = dates[dates.length - 1];
  if (dates.length === 1) return capitalize(fmt(first, { weekday: "long", day: "numeric", month: "long" }));
  const sameMonth = first.slice(0, 7) === last.slice(0, 7);
  return `${fmt(first, sameMonth ? { day: "numeric" } : { day: "numeric", month: "short" })} – ${fmt(last, { day: "numeric", month: sameMonth ? "long" : "short" })}`;
}

function blockHTML(b: AgendaBlock, fromHour: number): string {
  const top = D.minutesOfDay(b.start) - fromHour * 60, length = D.minutesOfDay(b.end) - D.minutesOfDay(b.start);
  const size = length < 30 ? " tiny" : length < 60 ? " short" : "";
  const hours = `${fmtHour(b.start)}–${fmtHour(b.end)}`;
  return `<li class="ag-block${size}" data-kind="${b.kind}" style="--at:${top};--len:${length}" title="${esc(`${hours} · ${b.title}${b.note ? ` · ${b.note}` : ""}`)}">
  <span class="ag-title">${esc(b.title)}</span> <span class="ag-hours">${hours}</span>${b.note ? ` <span class="ag-note">${esc(b.note)}</span>` : ""}</li>`;
}

function dayHeadHTML(date: IsoDate, day: AgendaDay | null): string {
  const isToday = date === today();
  const label = day?.label ? `<small>${esc(day.label)}</small>` : "";
  return `<button type="button" class="ag-day" data-date="${date}"${isToday ? ' aria-current="date"' : ""}>
  <span>${esc(capitalize(fmt(date, { weekday: "short" }).replace(".", "")))} <b>${Number(date.slice(8))}</b></span>${label}<span class="visually-hidden">, voir ce jour</span></button>`;
}

function renderAgenda(): void {
  if (app.view !== "agenda") {
    drawnPlace = ""; // à la prochaine ouverture, on défile de nouveau jusqu'à maintenant
    return;
  }
  const date = shownDate();
  const dates = mode === "week" ? D.weekOf(date) : [date];
  const planned = dates.map((d) => D.agendaDay(state(), d));
  const key = JSON.stringify([mode, dates, planned, today()]);
  if (key !== drawnKey) {
    drawnKey = key;
    draw(dates, planned);
  }
  const place = `${mode}|${dates[0]}`;
  if (place !== drawnPlace) {
    drawnPlace = place;
    placeNowLine();
    scrollToNow(dates);
  }
}

function draw(dates: IsoDate[], planned: Array<AgendaDay | null>): void {
  const { from, to } = D.hoursShown(planned.filter((d): d is AgendaDay => !!d));
  $("viewAgenda").dataset.mode = mode;
  $("agTitle").textContent = periodTitle(dates);
  $("agToday").hidden = dates.includes(today());
  document.querySelectorAll<HTMLElement>("#agMode button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.mode === mode)));
  $("agPrev").setAttribute("aria-label", mode === "week" ? "Semaine précédente" : "Jour précédent");
  $("agNext").setAttribute("aria-label", mode === "week" ? "Semaine suivante" : "Jour suivant");
  const label = mode === "day" ? planned[0]?.label ?? "" : "";
  $("agLabel").textContent = label;
  $("agLabel").hidden = !label;
  const empty = planned.every((d) => !d);
  $("agEmpty").hidden = !empty;
  $("agScroll").hidden = empty;
  const grid = $("agGrid");
  grid.style.setProperty("--days", String(dates.length));
  grid.style.setProperty("--hours", String(to - from));
  grid.dataset.from = String(from);
  grid.dataset.to = String(to);
  const heads = mode === "week" ? `<div class="ag-corner"></div>${dates.map((d, i) => dayHeadHTML(d, planned[i])).join("")}` : "";
  const hours = Array.from({ length: to - from }, (_, i) => `<span style="--at:${i * 60}">${from + i}h</span>`).join("");
  const columns = dates.map((d, i) => `<ul class="ag-col${d === today() ? " today" : ""}" data-date="${d}" aria-label="${esc(capitalize(fmt(d, { weekday: "long", day: "numeric", month: "long" })))}">${(planned[i]?.blocks ?? []).map((b) => blockHTML(b, from)).join("")}</ul>`);
  grid.innerHTML = `${heads}<div class="ag-hours-col" aria-hidden="true">${hours}</div>${columns.join("")}<div class="ag-now" id="agNow" aria-hidden="true" hidden></div>`;
  placeNowLine();
}

/** Le trait « maintenant », dans la colonne d'aujourd'hui. */
function placeNowLine(): void {
  const line = document.getElementById("agNow");
  if (!line) return;
  const column = $("agGrid").querySelector<HTMLElement>(".ag-col.today");
  const d = new Date(now()), minutes = d.getHours() * 60 + d.getMinutes();
  const from = Number($("agGrid").dataset.from) * 60, to = Number($("agGrid").dataset.to) * 60;
  line.hidden = !column || minutes < from || minutes > to;
  if (!column || line.hidden) return;
  const at = String(minutes - from), col = String([...$("agGrid").querySelectorAll(".ag-col")].indexOf(column));
  if (line.style.getPropertyValue("--at") !== at) line.style.setProperty("--at", at);
  if (line.style.getPropertyValue("--col") !== col) line.style.setProperty("--col", col);
}

/** À l'ouverture : aujourd'hui dans la première colonne visible, et l'heure qu'il est un peu sous le haut. */
function scrollToNow(dates: IsoDate[]): void {
  const box = $("agScroll"), column = $("agGrid").querySelector<HTMLElement>(".ag-col.today");
  const line = document.getElementById("agNow");
  box.scrollLeft = column && dates.length > 1 ? column.offsetLeft - $("agGrid").querySelector<HTMLElement>(".ag-hours-col")!.offsetWidth : 0;
  box.scrollTop = line && !line.hidden ? line.offsetTop - box.clientHeight / 3 : 0;
}

function show(next: { mode?: Mode; date?: IsoDate | null }): void {
  if (next.mode && next.mode !== mode) {
    mode = next.mode;
    storage.setAgendaMode(mode);
  }
  if (next.date !== undefined) shown = next.date === today() ? null : next.date;
  render();
}

export function initAgenda(): void {
  onRender(renderAgenda);
  onLiveUpdate(() => {
    if (app.view !== "agenda") return;
    renderAgenda(); // passage à minuit : le jour affiché suit
    placeNowLine();
  });
  $("agMode").addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("[data-mode]");
    if (b) show({ mode: b.dataset.mode as Mode });
  });
  const step = (n: number) => show({ date: D.addDays(shownDate(), n * (mode === "week" ? 7 : 1)) });
  $("agPrev").addEventListener("click", () => step(-1));
  $("agNext").addEventListener("click", () => step(1));
  $("agToday").addEventListener("click", () => show({ date: null }));
  $("agGrid").addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>(".ag-day");
    if (b) show({ mode: "day", date: b.dataset.date! });
  });
}
