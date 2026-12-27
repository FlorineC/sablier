/** Fiche d'une « Fin voulue » (jalon) : son heure, l'aperçu de l'effet sur les tâches, la retirer. */
import * as D from "../../domain/index.ts";
import type { AppState } from "../../domain/index.ts";
import { commit, cur, now, state } from "../app.ts";
import { $, $input, coarsePointer } from "../dom.ts";
import { closeSheets, onSheetsClosed, openSheet } from "./sheets.ts";

/** Jalon édité : id de la tâche qui le porte, null = fin de liste, "new" = nouveau (après la dernière tâche). */
let carrier: string | null | "new" | undefined;

/** La tâche qui porte le jalon (pour un nouveau : la dernière). */
const carrierTask = (): string | null => (carrier === "new" ? cur().tasks[cur().tasks.length - 1].id : (carrier ?? null));

export function openDeadline(which: string | null | "new"): void {
  const l = cur();
  if (!l.tasks.length) return;
  closeSheets();
  let ms: number | null | undefined;
  if (which === "new") {
    const last = l.tasks[l.tasks.length - 1];
    if (D.isFiniteNumber(last.finishByMs)) which = last.id; // la dernière tâche a déjà un jalon : on le modifie
  }
  if (which === "new") {
    const p = D.plan(state(), l.id, now());
    ms = D.roundUpTo5Min(p.tasks[p.tasks.length - 1].endAtMs);
  } else {
    ms = which ? l.tasks.find((x) => x.id === which)?.finishByMs : l.finishByMs;
    if (!D.isFiniteNumber(ms)) return;
  }
  carrier = which;
  const after = which && which !== "new" ? l.tasks.find((x) => x.id === which)! : l.tasks[l.tasks.length - 1];
  $("dlNote").textContent = `Après « ${after.title} »`;
  $input("dlTime").value = D.fmtClock(ms);
  $("dlRemove").hidden = which === "new";
  openSheet("deadlineSheet");
  if (!coarsePointer()) $("dlTime").focus();
  preview();
}

/** L'état avec le jalon à l'heure saisie (null : heure non valide). */
function draft(): AppState | null {
  const ms = D.nextTimeOfDay(now(), $input("dlTime").value);
  if (ms === null) return null;
  const c = carrierTask();
  return c ? D.setTaskFinishBy(state(), c, ms) : D.setListFinishBy(state(), cur().id, ms);
}

function preview(): void {
  const d = draft();
  const out = $("dlPreview");
  if (!d) {
    out.textContent = "Heure non valide";
    return;
  }
  const l = cur();
  const c = carrierTask();
  const endIndex = c ? l.tasks.findIndex((x) => x.id === c) : l.tasks.length - 1;
  const seg = D.plan(d, l.id, now()).segments.find((g) => g.endIndex === endIndex);
  out.classList.toggle("warn", !!seg && seg.factor < 0.9995);
  out.textContent = !seg
    ? ""
    : seg.factor < 0.9995
      ? `${D.fmtDuration(Math.round(seg.plannedSec / 60))} prévues pour ${D.fmtDuration(Math.round(seg.availableSec / 60))} → tâches raccourcies de ${Math.round((1 - seg.factor) * 100)} %`
      : `Dans les temps · marge ${D.fmtDuration(Math.max(0, Math.round((seg.availableSec - seg.plannedSec) / 60)))}`;
}

export function initDeadlineSheet(): void {
  onSheetsClosed(() => {
    carrier = undefined;
  });
  $("dlTime").addEventListener("input", preview);
  $("dlTime").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      $("dlSave").click();
    }
  });
  $("dlSave").addEventListener("click", () => {
    const d = draft();
    if (!d) {
      $("dlPreview").textContent = "Heure non valide";
      return;
    }
    closeSheets();
    commit(d);
  });
  $("dlRemove").addEventListener("click", () => {
    const l = cur(), c = carrier ?? null;
    closeSheets();
    if (c === "new") return; // (bouton masqué pour un nouveau jalon)
    commit(c ? D.setTaskFinishBy(state(), c, null) : D.setListFinishBy(state(), l.id, null), { undoable: true, toast: "Heure de fin voulue retirée" });
  });
  $("dlClose").addEventListener("click", closeSheets);
  $("addDeadline").addEventListener("click", () => openDeadline("new"));
}
