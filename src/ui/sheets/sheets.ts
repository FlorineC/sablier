/**
 * Fenêtres (« fiches ») : des <dialog> modaux. Le navigateur garde le focus dedans, rend le reste de la
 * page inerte, ferme avec Échap (ou le geste Retour de Chrome sur Android) et rend le focus à la fermeture.
 * Une seule fenêtre ouverte à la fois.
 */
import { $, coarsePointer } from "../dom.ts";

/** La fenêtre ouverte, tant que sa fermeture n'a pas été traitée. */
let current: HTMLDialogElement | null = null;
const resets: Array<() => void> = [];
let confirmAction: (() => void) | null = null;

export const anySheetOpen = (): boolean => document.querySelector("dialog[open]") !== null;
export const isSheetOpen = (id: string): boolean => $<HTMLDialogElement>(id).open;

/** Ce qu'une fenêtre doit oublier quand elle se ferme (la tâche ou la routine concernée…). */
export const onSheetsClosed = (fn: () => void): void => {
  resets.push(fn);
};

export function openSheet(id: string): void {
  const sheet = $<HTMLDialogElement>(id);
  if (current && current !== sheet) closeSheets();
  current = sheet;
  if (!sheet.open) sheet.showModal();
  // Au doigt, on ne place pas le focus dans un champ : ça ouvrirait le clavier ou le sélecteur d'heure.
  const first = coarsePointer()
    ? sheet.querySelector<HTMLElement>(".sheet-head .icon-btn, button")
    : sheet.querySelector<HTMLElement>("input:not([type=hidden]):not([disabled]), textarea, select, button:not([disabled]):not(.icon-btn)") || sheet.querySelector<HTMLElement>("button");
  first?.focus({ preventScroll: true });
}

/** Après une fermeture, demandée ici ou par le navigateur (Échap, Retour). */
function forget(): void {
  current = null;
  confirmAction = null;
  for (const reset of resets) reset();
}

export function closeSheets(): void {
  current?.close();
  forget();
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
  document.querySelectorAll<HTMLDialogElement>("dialog.scrim").forEach((sheet) => {
    // « close » arrive après coup : une autre fenêtre a pu s'ouvrir entre-temps
    sheet.addEventListener("close", () => {
      if (sheet === current && !sheet.open) forget();
    });
    // Clic sur le voile. L'appui doit aussi commencer dessus : une sélection de texte relâchée à côté ne ferme pas.
    let pressedOutside = false;
    sheet.addEventListener("pointerdown", (e) => {
      pressedOutside = e.target === sheet;
    });
    sheet.addEventListener("click", (e) => {
      if (e.target === sheet && pressedOutside) closeSheets();
    });
  });
  $("confirmOk").addEventListener("click", () => {
    const action = confirmAction;
    closeSheets();
    if (action) action();
  });
  $("confirmCancel").addEventListener("click", closeSheets);
}
