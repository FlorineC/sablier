/** Lancer une routine : maintenant, pour finir à une heure, ou à commencer à une heure. */
import * as D from "../../domain/index.ts";
import type { Routine } from "../../domain/index.ts";
import { commit, go, now, routineById, state } from "../app.ts";
import { $, $input } from "../dom.ts";
import { closeSheets, onSheetsClosed, openSheet } from "./sheets.ts";

type LaunchMode = "now" | "end" | "start";
let routineId: string | null = null;
let mode: LaunchMode = "now";

const totalMinutes = (r: Routine) => r.items.reduce((a, it) => a + Math.round(it.minutes), 0);

export function openLaunch(r: Routine): void {
  closeSheets();
  routineId = r.id;
  const total = totalMinutes(r);
  $("launchTitle").textContent = `Lancer « ${r.name} » (${D.fmtDuration(total)})`;
  mode = r.timing ? r.timing.mode : "now";
  $input("launchTime").value = r.timing ? r.timing.time : D.fmtClock(D.roundUpTo5Min(now() + total * 60000));
  render();
  openSheet("launchSheet");
}

/** La routine, l'instant, sa durée totale (s) et l'heure saisie. */
function launchPlan() {
  const r = routineById(routineId);
  if (!r) return null;
  const t = now(), total = totalMinutes(r) * 60;
  return { r, t, total, at: D.timeOfDayToMs(t, $input("launchTime").value) };
}

function render(): void {
  document.querySelectorAll<HTMLElement>("[data-launch]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.launch === mode)));
  $("launchTimeWrap").hidden = mode === "now";
  $("launchTimeLbl").textContent = mode === "start" ? "Commencer à" : "Finir à";
  const lp = launchPlan();
  if (!lp) return;
  const { t, total, at } = lp;
  let msg = "", ok = true, warn = false;
  if (mode === "now") msg = `Démarre maintenant · fin estimée ≈ ${D.fmtClock(t + total * 1000)}`;
  else if (at === null) {
    msg = "Choisis une heure";
    ok = false;
  } else if (mode === "end") {
    if (at <= t) {
      msg = "Cette heure est déjà passée";
      ok = false;
    } else {
      const avail = Math.round((at - t) / 1000);
      if (avail >= total) msg = `Démarre maintenant · dans les temps, marge ${D.fmtDuration(Math.round((avail - total) / 60))}`;
      else {
        warn = true;
        msg = `${D.fmtDuration(Math.round(total / 60))} prévues pour ${D.fmtDuration(Math.round(avail / 60))} → tâches raccourcies de ${Math.round((1 - avail / total) * 100)} %`;
      }
    }
  } else msg = at <= t ? `Démarre maintenant · fin estimée ≈ ${D.fmtClock(t + total * 1000)}` : `Liste créée en pause, à lancer à ${D.fmtClock(at)} · fin estimée ${D.fmtClock(at + total * 1000)}`;
  $("launchInfo").textContent = msg;
  $("launchInfo").classList.toggle("warn", warn);
  $<HTMLButtonElement>("launchGo").disabled = !ok;
}

export function initLaunchSheet(): void {
  onSheetsClosed(() => {
    routineId = null;
  });
  document.querySelectorAll<HTMLElement>("[data-launch]").forEach((b) =>
    b.addEventListener("click", () => {
      mode = b.dataset.launch as LaunchMode;
      render();
      if (mode !== "now") $("launchTime").focus();
    }),
  );
  $("launchTime").addEventListener("input", render);
  $("launchClose").addEventListener("click", closeSheets);
  $("launchGo").addEventListener("click", () => {
    const lp = launchPlan();
    if (!lp) return;
    const { r, t, at } = lp;
    const opts = mode === "now" ? { start: true, finishByMs: null } : mode === "end" ? { start: true, finishByMs: at } : { start: at === null || at <= t, finishByMs: null };
    closeSheets();
    commit(D.launchRoutine(state(), r.id, t, opts), { toast: `Routine « ${r.name} » lancée` });
    go("list");
  });
}
