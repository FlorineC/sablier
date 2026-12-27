/** Carte « Maintenant » : la tâche en cours (ou la prochaine), son minuteur et ses actions. */
import * as D from "../../domain/index.ts";
import { cur, go, onLiveUpdate, state } from "../app.ts";
import { $, fmtSpent, setNotes, setText } from "../dom.ts";
import { setButton } from "../icons.ts";
import { setEmoji } from "../emoji.ts";
import { setDial } from "../dial.ts";
import { setupTimerEdit } from "../timer-edit.ts";
import { adjustShown, completeIn, deleteWithUndo, resetTask, sendLater, startIfIdle, toggleList } from "../actions.ts";
import { openTaskSheet } from "../sheets/task-sheet.ts";

/** Circonférence de l'anneau de la carte (rayon 108). */
const RING = 2 * Math.PI * 108;

function update(t: number): void {
  const s = state(), list = cur();
  const head = list.tasks[0];
  $("nowCard").hidden = !head;
  if (!head) return;
  const isActive = !!(list.active && list.active.taskId === head.id);
  const running = isActive && D.isRunning(s, list.id);
  const slot = D.slotOf(s, head.id, t);
  const rem = slot ? D.shownSec(slot.adjustedSec) : D.remainingSec(s, head.id, t);
  const planned = D.plannedSec(head);
  const budget = slot ? slot.budgetSec : planned;
  const elapsed = D.elapsedSec(s, head.id, t);
  const card = $("nowCard");
  card.dataset.taskId = head.id;
  card.classList.toggle("is-running", running);
  card.classList.toggle("is-paused", isActive && !running);
  card.classList.toggle("overtime", isActive && rem < 0);
  setText($("nowLabel"), !isActive ? "Prochaine" : rem <= 0 ? "Temps écoulé" : running ? "En cours" : "En pause");
  setEmoji($("nowEmoji"), head.emoji, head.title);
  setText($("nowTitle"), head.title);
  // temps accordé différent du prévu (heure limite, ou temps réglé à la main) : les deux sont montrés
  const adjusted = Math.abs(budget - planned) >= 1;
  setText($("nowPlanned"), adjusted ? `prévu ${D.fmtDuration(head.minutes)} · ajusté ${D.fmtDuration(Math.max(0, Math.round(budget / 60)))}` : `prévu ${D.fmtDuration(head.minutes)}`);
  setText($("nowInfo"), elapsed > 0 ? `${fmtSpent(elapsed)} passées` : "");
  setText($("nowAt"), head.plannedStart ? `⏰ ${head.plannedStart}` : "");
  setNotes($("nowNotes"), head.notes);
  $("nowReset").hidden = elapsed <= 0;
  setText($("nowEta"), slot ? `fin ≈ ${D.fmtClock(slot.endAtMs)}` : "");
  const style = s.settings.clockStyle;
  const clock = $("nowClock");
  $("nowClockBox").className = `clock-box ${style}${isActive && D.inWarnZone(s, head.id, t) ? " warn" : ""}`;
  clock.setAttribute("class", `clock-svg ${style}`);
  clock.style.display = style === "digital" ? "none" : "";
  $("nowProgress").hidden = style !== "digital";
  if (style === "ring") {
    const frac = rem > 0 && budget > 0 ? Math.min(1, rem / budget) : 0;
    $("miniRing").style.strokeDasharray = RING.toFixed(2);
    $("miniRing").style.strokeDashoffset = (RING * (1 - frac)).toFixed(2);
  } else if (style === "pie") setDial($("miniPie"), rem);
  const txt = D.fmtTimer(rem);
  setText($("nowTimer"), txt);
  $("nowTimer").setAttribute("aria-label", `Temps restant ${txt} — modifier`);
  $("nowTimer").classList.toggle("long", txt.length > 5);
  $("nowProgress").querySelector<HTMLElement>(".bar")!.style.width = (budget > 0 ? Math.min(1, Math.max(0, 1 - rem / budget)) * 100 : 100).toFixed(1) + "%";
  setButton($("nowToggle"), running ? "pause" : "play", running ? "Pause" : isActive ? "Reprendre" : "Démarrer");
}

const head = () => cur().tasks[0];

export function initNowCard(): void {
  onLiveUpdate(update);
  setupTimerEdit("nowTimer", "nowTimerWrap", "nowTimerInput", "nowClock");
  $("nowToggle").addEventListener("click", () => toggleList(cur().id));
  $("nowDone").addEventListener("click", () => {
    const h = head();
    if (h) completeIn(cur().id, h.id);
  });
  $("nowFocus").addEventListener("click", () => {
    startIfIdle();
    go("focus");
  });
  $("nowMinus5").addEventListener("click", () => adjustShown(-5));
  $("nowPlus5").addEventListener("click", () => adjustShown(5));
  $("nowReset").addEventListener("click", () => resetTask(head()?.id));
  $("nowLater").addEventListener("click", () => {
    const h = head();
    if (h) sendLater(h.id);
  });
  $("nowDelete").addEventListener("click", () => {
    const h = head();
    if (h) deleteWithUndo(h.id);
  });
  $("nowMenu").addEventListener("click", () => {
    const h = head();
    if (h) openTaskSheet(h.id);
  });
  $("nowEmoji").addEventListener("click", () => {
    const h = head();
    if (h) openTaskSheet(h.id, { emoji: true });
  });
}
