/** Retours visuels : bandeau (avec « Annuler »), célébration de fin de liste, flash de fin du temps. */
import type { AppState, Settings } from "../domain/types.ts";
import { palette } from "../domain/palette.ts";
import { $ } from "./dom.ts";

let undoState: AppState | null = null;
let toastTimer: ReturnType<typeof setTimeout> | undefined;
let restore: (previous: AppState) => void = () => {};

/** `onUndo(état d'avant)` est appelé quand Florine touche « Annuler ». */
export function initFeedback(onUndo: (previous: AppState) => void): void {
  restore = onUndo;
  $("toastUndo").addEventListener("click", () => {
    const previous = undoState;
    undoState = null;
    if (previous) restore(previous);
    $("toast").hidden = true;
  });
  $("celebrate").addEventListener("click", () => {
    $("celebrate").hidden = true;
  });
}

/** Bandeau en bas de l'écran ; avec `undo`, un bouton « Annuler » remet cet état. */
export function showToast(message: string, undo: AppState | null = null): void {
  undoState = undo;
  $("toastMsg").textContent = message;
  $("toastUndo").hidden = !undo;
  $("toast").hidden = false;
  hideToastLater(undo ? 6000 : 5000);
}

/** Le bandeau s'en va après `ms`, mais pas tant que le focus est dedans (« Annuler » au clavier). */
function hideToastLater(ms: number): void {
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    const toast = $("toast");
    if (toast.contains(document.activeElement)) {
      hideToastLater(ms);
      return;
    }
    toast.hidden = true;
    undoState = null;
  }, ms);
}

/** « Liste terminée ! » avec des confettis aux couleurs de l'harmonie. */
export function celebrate(listName: string, settings: Settings): void {
  const box = $("celebrate");
  $("celebrateTitle").textContent = "Liste terminée !";
  $("celebrateSub").textContent = listName;
  box.querySelectorAll(".confetti").forEach((c) => c.remove());
  const pl = palette(settings.accent, settings.harmony);
  const colors = [pl.accent, pl.pop, pl.accent2, pl.pop2, pl.accent3, pl.pop3, "#D9A752"];
  for (let i = 0; i < 40; i++) {
    const c = document.createElement("span");
    c.className = "confetti";
    c.style.left = Math.random() * 100 + "%";
    c.style.background = colors[i % colors.length];
    c.style.animationDelay = (Math.random() * 0.8).toFixed(2) + "s";
    box.appendChild(c);
  }
  box.hidden = false;
  setTimeout(() => {
    box.hidden = true;
  }, 3500);
}

export const isCelebrating = (): boolean => !$("celebrate").hidden;
export const stopCelebrating = (): void => {
  $("celebrate").hidden = true;
};

/** Le fond clignote quelques secondes quand le temps d'une tâche est écoulé. */
export function flashTimeUp(): void {
  document.body.classList.add("timeup");
  setTimeout(() => document.body.classList.remove("timeup"), 3200);
}
