/**
 * Vue maximisée : la tâche en cours en grand. Glisser vers la gauche = terminer ; vers le haut =
 * supprimer (les deux annulables). L'écran reste allumé.
 */
import * as D from "../../domain/index.ts";
import type { TaskList } from "../../domain/index.ts";
import { app, cur, go, onLiveUpdate, onRender, state } from "../app.ts";
import { $, setNotes, setText } from "../dom.ts";
import { setButton } from "../icons.ts";
import { setEmoji, setEmojiText } from "../emoji.ts";
import { setDial } from "../dial.ts";
import { setupTimerEdit } from "../timer-edit.ts";
import { adjustShown, completeIn, deleteWithUndo, resetTask, skip, toggleList } from "../actions.ts";
import { isNative, keepAwake } from "../../infrastructure/android.ts";

/** Circonférence de l'anneau de la vue maximisée (rayon 98). */
const RING = 2 * Math.PI * 98;

function update(t: number): void {
  if (app.view !== "focus") return;
  const s = state(), list: TaskList = cur();
  const act = D.activeTask(s, list.id);
  if (!act) return;
  const running = D.isRunning(s, list.id);
  const slot = D.slotOf(s, act.id, t);
  const rem = slot ? D.shownSec(slot.adjustedSec) : D.remainingSec(s, act.id, t);
  const budget = slot ? slot.budgetSec : D.plannedSec(act);
  setText($("focusList"), list.name);
  $("focusReset").hidden = D.elapsedSec(s, act.id, t) <= 0;
  setEmoji($("focusEmoji"), act.emoji, act.title);
  setText($("focusTitle"), act.title);
  setNotes($("focusNotes"), act.notes);
  const txt = D.fmtTimer(rem);
  setText($("focusTimer"), txt);
  $("focusTimer").setAttribute("aria-label", `Temps restant ${txt} — modifier`);
  const frac = rem > 0 && budget > 0 ? Math.min(1, rem / budget) : 0;
  const style = s.settings.clockStyle;
  $("focusClock").className = `ring-wrap ${style}${D.inWarnZone(s, act.id, t) ? " warn" : ""}`;
  $("focusPie").toggleAttribute("hidden", style !== "pie");
  $("focusRingSvg").style.display = style === "ring" ? "" : "none";
  if (style === "pie") setDial($("pieWedge"), rem);
  $("focusTimer").classList.toggle("long", txt.length > 5);
  const ring = $("ringProgress");
  ring.style.strokeDasharray = RING.toFixed(2);
  ring.style.strokeDashoffset = (RING * (1 - frac)).toFixed(2);
  $("viewFocus").classList.toggle("overtime", rem < 0);
  setButton($("focusToggle"), running ? "pause" : "play", running ? "Pause" : "Reprendre");
  setText($("focusState"), rem <= 0 ? "Temps écoulé" : running ? "En cours…" : "En pause");
  const next = D.nextTask(s, list.id);
  setEmojiText($("focusNext"), "Ensuite : ", next ? next.emoji : null, next ? next.title : "", "Dernière tâche de la liste");
  $<HTMLButtonElement>("focusSkip").disabled = list.tasks.length < 2;
}

// ---------------------------------------------------------------- écran allumé (API Wake Lock, ou réglage natif sur Android)
let wakeLock: WakeLockSentinel | null = null;
let wakeWanted = false;

async function setAwake(on: boolean): Promise<void> {
  if (on === wakeWanted && (!on || wakeLock || isNative())) return;
  wakeWanted = on;
  if (isNative()) {
    keepAwake(on);
    return;
  }
  try {
    if (on && !wakeLock && navigator.wakeLock) {
      wakeLock = await navigator.wakeLock.request("screen");
      if (!wakeWanted) {
        const w = wakeLock;
        wakeLock = null;
        void w.release();
      }
    } else if (!on && wakeLock) {
      const w = wakeLock;
      wakeLock = null;
      await w.release();
    }
  } catch {
    wakeLock = null;
  }
}

// ---------------------------------------------------------------- glisser la carte
function setupSwipe(): void {
  const el = $("focusCard");
  let sw: { id: number; x0: number; y0: number; dx: number; dy: number; active: boolean; dir?: "x" | "y" } | null = null;
  const reset = () => {
    el.style.transform = "";
    el.style.opacity = "";
    el.classList.remove("swiping");
    el.style.setProperty("--reveal", "0");
    el.style.setProperty("--reveal-up", "0");
  };
  el.addEventListener("pointerdown", (e) => {
    if (e.button > 0 || (e.target as HTMLElement).closest(".timer-input-wrap")) return;
    sw = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, active: false };
  });
  el.addEventListener("pointermove", (e) => {
    if (!sw || e.pointerId !== sw.id) return;
    const dx = e.clientX - sw.x0, dy = e.clientY - sw.y0;
    if (!sw.active) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 10) return;
      sw.dir = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
      sw.active = true;
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      el.classList.add("swiping");
    }
    if (sw.dir === "x") {
      sw.dx = Math.min(0, dx);
      const w = el.getBoundingClientRect().width || 300;
      el.style.transform = `translateX(${sw.dx}px) rotate(${(sw.dx / w) * 6}deg)`;
      el.style.setProperty("--reveal", String(Math.min(1, -sw.dx / (w * 0.35))));
    } else {
      sw.dy = Math.min(0, dy);
      const h = el.getBoundingClientRect().height || 300;
      el.style.transform = `translateY(${sw.dy}px)`;
      el.style.setProperty("--reveal-up", String(Math.min(1, -sw.dy / (h * 0.35))));
    }
  });
  const end = (e: PointerEvent) => {
    if (!sw || e.pointerId !== sw.id) return;
    const { dx, dy, dir, active } = sw;
    sw = null;
    if (!active) return;
    // le clic qui suit un glisser ne doit pas ouvrir la saisie du temps
    const swallow = (ev: Event) => {
      ev.stopPropagation();
      ev.preventDefault();
    };
    window.addEventListener("click", swallow, true);
    setTimeout(() => window.removeEventListener("click", swallow, true), 60);
    const w = el.getBoundingClientRect().width || 300;
    const h = el.getBoundingClientRect().height || 300;
    const leave = (transform: string, then: () => void) => {
      el.classList.add("leaving");
      el.style.transform = transform;
      el.style.opacity = "0";
      setTimeout(() => {
        el.classList.remove("leaving");
        reset();
        then();
      }, 220);
    };
    if (dir === "y" && dy < -Math.max(90, h * 0.3))
      leave(`translateY(${-h * 1.2}px)`, () => {
        const a = D.activeTask(state(), cur().id);
        if (a) deleteWithUndo(a.id);
      });
    else if (dir === "x" && dx < -Math.max(90, w * 0.3)) leave(`translateX(${-w * 1.3}px) rotate(-8deg)`, () => completeIn(cur().id));
    else {
      el.classList.add("back");
      reset();
      setTimeout(() => el.classList.remove("back"), 220);
    }
  };
  el.addEventListener("pointerup", end);
  el.addEventListener("pointercancel", end);
}

export function initFocus(): void {
  onRender(() => void setAwake(app.view === "focus"));
  onLiveUpdate(update);
  document.addEventListener("visibilitychange", () => {
    // le verrou est rendu quand la page est masquée : on le reprend au retour
    if (!document.hidden && wakeWanted && !isNative()) {
      wakeLock = null;
      wakeWanted = false;
      void setAwake(true);
    }
  });
  setupTimerEdit("focusTimer", "focusTimerWrap", "focusTimerInput", "focusClock");
  setupSwipe();
  $("focusBack").addEventListener("click", () => go("list"));
  $("focusToggle").addEventListener("click", () => toggleList(cur().id));
  $("focusDone").addEventListener("click", () => completeIn(cur().id));
  $("focusSkip").addEventListener("click", skip);
  $("focusPlus1").addEventListener("click", () => adjustShown(1));
  $("focusPlus5").addEventListener("click", () => adjustShown(5));
  $("focusMinus5").addEventListener("click", () => adjustShown(-5));
  $("focusReset").addEventListener("click", () => resetTask(D.activeTask(state(), cur().id)?.id));
}
