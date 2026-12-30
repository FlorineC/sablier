/** Raccourcis clavier (ignorés pendant une saisie ou quand une fenêtre est ouverte). */
import * as D from "../domain/index.ts";
import { app, cur, go, state } from "./app.ts";
import { $ } from "./dom.ts";
import { anySheetOpen, closeSheets } from "./sheets/sheets.ts";
import { isCelebrating, stopCelebrating } from "./feedback.ts";
import { adjustShown, completeIn, sendLater, skip, startIfIdle, stepList, toggleList } from "./actions.ts";
import { openTaskSheet } from "./sheets/task-sheet.ts";
import { openDeadline } from "./sheets/deadline-sheet.ts";
import { openShortcuts } from "./sheets/small-sheets.ts";

const TABS = ["list", "agenda", "later", "done", "routines", "settings"];

/** Quitte la célébration ou la vue maximisée ; false s'il n'y avait rien à quitter. */
function leaveOverlay(): boolean {
  if (isCelebrating()) stopCelebrating();
  else if (app.view === "focus") go("list");
  else return false;
  return true;
}

/** Bouton Retour d'Android (appelé par MainActivity) ; false : l'appli peut passer en arrière-plan. */
function goBack(): boolean {
  if (!anySheetOpen()) return leaveOverlay();
  closeSheets();
  return true;
}

function onKey(e: KeyboardEvent): void {
  if (e.key === "Escape") {
    if (!anySheetOpen()) leaveOverlay(); // une fenêtre ouverte : le navigateur la ferme lui-même
    return;
  }
  const target = e.target as HTMLElement | null;
  const tag = target && target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || anySheetOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
  if (app.view === "routine-edit") return;
  const l = cur(), head = D.activeTask(state(), l.id) || l.tasks[0];
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (e.key === "?") {
    e.preventDefault();
    openShortcuts();
  } else if (k === "n") {
    e.preventDefault();
    if (app.view !== "list") go("list");
    $("quickAdd").focus();
  } else if (e.key === " ") {
    if (target?.closest && target.closest("button")) return; // Espace sur un bouton : son propre clic
    e.preventDefault();
    toggleList(l.id);
  } else if (k === "t") {
    if (head) completeIn(l.id, head.id);
  } else if (k === "s") skip();
  else if (k === "l") {
    if (head) sendLater(head.id);
  } else if (k === "e") {
    if (head) openTaskSheet(head.id);
  } else if (e.key === "+" || e.key === "=") adjustShown(5);
  else if (e.key === "-" || e.key === "−") adjustShown(-5);
  else if (k === "h") {
    if (app.view !== "list") go("list");
    openDeadline("new");
  } else if (k === "f") {
    if (app.view === "focus") go("list");
    else if (head) {
      startIfIdle();
      go("focus");
    }
  } else if (/^[1-6]$/.test(e.key)) go(TABS[+e.key - 1]);
  else if (e.key === "[" || e.key === "]") stepList(e.key === "]" ? 1 : -1);
}

export function initKeyboard(): void {
  document.addEventListener("keydown", onKey);
  (window as unknown as { sablierRetour: () => boolean }).sablierRetour = goBack;
}
