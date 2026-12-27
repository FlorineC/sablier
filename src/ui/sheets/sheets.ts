/**
 * Fenêtres (« fiches ») accessibles : le focus entre dans la fenêtre, y reste (Tab boucle) et revient
 * d'où il venait à la fermeture. Une seule fenêtre ouverte à la fois.
 */
import { $, coarsePointer } from "../dom.ts";

const SHEETS = ["listsSheet", "taskSheet", "listSheet", "routineMenu", "confirmSheet", "dataSheet", "deadlineSheet", "launchSheet", "shortcutsSheet", "emojiSheet"];
let returnFocus: HTMLElement | null = null;
const resets: Array<() => void> = [];
let confirmAction: (() => void) | null = null;

export const anySheetOpen = (): boolean => SHEETS.some((id) => !$(id).hidden);

/** Ce qu'une fenêtre doit oublier quand elle se ferme (la tâche ou la routine concernée…). */
export const onSheetsClosed = (fn: () => void): void => {
  resets.push(fn);
};

export function openSheet(id: string): void {
  const ae = document.activeElement as HTMLElement | null;
  if (!anySheetOpen()) returnFocus = ae && ae !== document.body ? ae : null;
  const sheet = $(id);
  sheet.hidden = false;
  // Au doigt, on ne place pas le focus dans un champ : ça ouvrirait le clavier ou le sélecteur d'heure.
  const first = coarsePointer()
    ? sheet.querySelector<HTMLElement>(".sheet-head .icon-btn, button")
    : sheet.querySelector<HTMLElement>("input:not([type=hidden]):not([disabled]), textarea, select, button:not([disabled]):not(.icon-btn)") || sheet.querySelector<HTMLElement>("button");
  if (first && !sheet.contains(document.activeElement)) first.focus({ preventScroll: true });
}

export function closeSheets(): void {
  const wasOpen = anySheetOpen();
  const ae = document.activeElement as HTMLElement | null;
  if (ae && ae.closest && ae.closest(".scrim")) ae.blur(); // sinon le champ masqué garde le clavier
  SHEETS.forEach((id) => {
    $(id).hidden = true;
  });
  confirmAction = null;
  for (const reset of resets) reset();
  if (wasOpen && returnFocus && document.contains(returnFocus) && returnFocus.offsetParent !== null) returnFocus.focus({ preventScroll: true });
  returnFocus = null;
}

/** Demande de confirmation ; `action` s'exécute si Florine confirme. */
export function askConfirm(message: string, okLabel: string, action: () => void): void {
  closeSheets();
  $("confirmMsg").textContent = message;
  $("confirmOk").textContent = okLabel;
  confirmAction = action;
  openSheet("confirmSheet");
  $("confirmOk").focus();
}

export function initSheets(): void {
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Tab" || !anySheetOpen()) return;
    const sheet = SHEETS.map((id) => $(id)).find((x) => !x.hidden)!;
    const focusables = [...sheet.querySelectorAll<HTMLElement>("button, input, select, textarea, [tabindex]")].filter((x) => !(x as HTMLButtonElement).disabled && x.offsetParent !== null && x.tabIndex >= 0);
    if (!focusables.length) return;
    const i = focusables.indexOf(document.activeElement as HTMLElement);
    if (e.shiftKey && i <= 0) {
      e.preventDefault();
      focusables[focusables.length - 1].focus();
    } else if (!e.shiftKey && i === focusables.length - 1) {
      e.preventDefault();
      focusables[0].focus();
    }
  });
  document.querySelectorAll<HTMLElement>(".scrim").forEach((s) =>
    s.addEventListener("click", (e) => {
      if (e.target === s) closeSheets();
    }),
  );
  $("confirmOk").addEventListener("click", () => {
    const action = confirmAction;
    closeSheets();
    if (action) action();
  });
  $("confirmCancel").addEventListener("click", closeSheets);
}
