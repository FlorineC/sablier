/** Onglet « Routines » : la liste des routines et le menu d'une routine (charger, remplacer, modifier, supprimer). */
import * as D from "../../domain/index.ts";
import { commit, cur, go, onRender, routineById, state } from "../app.ts";
import { $, plural } from "../dom.ts";
import { icon } from "../icons.ts";
import { unlockAudio } from "../../infrastructure/audio.ts";
import { askConfirm, closeSheets, onSheetsClosed, openSheet } from "../sheets/sheets.ts";
import { openLaunch } from "../sheets/launch-sheet.ts";
import { openEditor } from "./routine-editor.ts";
import { row, rowAction, textButton } from "./rows.ts";

/** Routine dont le menu est ouvert. */
let menuRoutineId: string | null = null;

function renderRoutines(): void {
  const routines = state().routines;
  $("routineList").innerHTML = routines
    .map((r) => {
      const w = D.routineWindow(r);
      return row({
        id: r.id, cls: "routine-row", emoji: "🔁", title: r.name,
        sub: `${plural(r.items.length, "étape")} · ${D.fmtDuration(r.items.reduce((a, it) => a + it.minutes, 0))}${w ? ` · ${w.start} → ${w.end}` : ""}`,
        actionsHtml: `<button class="pill-btn" data-action="launch">▶ Lancer</button>` + textButton("edit", "Modifier") + `<button class="icon-btn" data-action="more" aria-label="Plus d'actions">${icon("more")}</button>`,
      });
    })
    .join("");
  $("routineEmpty").hidden = routines.length > 0;
}

function openRoutineMenu(id: string): void {
  const r = routineById(id)!;
  closeSheets();
  menuRoutineId = r.id;
  $("routineMenuTitle").textContent = r.name;
  const top = state().settings.routineInsert === "top";
  $("routineMenu").querySelector('[data-rm="append"]')!.textContent = `➕ Ajouter ${top ? "en haut" : "en bas"} de « ${cur().name} »`;
  $("routineMenu").querySelector('[data-rm="replace"]')!.textContent = `↺ Remplacer le contenu de « ${cur().name} »`;
  openSheet("routineMenu");
}

function onMenuChoice(choice: string): void {
  const r = routineById(menuRoutineId);
  if (!r) return;
  const l = cur();
  closeSheets();
  const load = (mode: "replace" | "append" | "top") => {
    commit(D.loadRoutine(state(), r.id, l.id, mode), { undoable: true, toast: `Routine « ${r.name} » chargée dans « ${l.name} »` });
    go("list");
  };
  switch (choice) {
    case "append":
      load(state().settings.routineInsert === "top" ? "top" : "append");
      break;
    case "replace":
      if (l.tasks.length) askConfirm(`Remplacer les ${plural(l.tasks.length, "tâche")} de « ${l.name} » par la routine « ${r.name} » ?`, "Remplacer", () => load("replace"));
      else load("replace");
      break;
    case "edit":
      openEditor(r);
      break;
    case "delete":
      askConfirm(`Supprimer la routine « ${r.name} » ?`, "Supprimer", () => commit(D.deleteRoutine(state(), r.id), { undoable: true, toast: "Routine supprimée" }));
      break;
  }
}

export function initRoutines(): void {
  onRender(renderRoutines);
  onSheetsClosed(() => {
    menuRoutineId = null;
  });
  $("routineList").addEventListener("click", (e) => {
    const a = rowAction(e);
    const r = a && routineById(a.id);
    if (!a || !r) return;
    if (a.action === "launch") {
      unlockAudio();
      openLaunch(r);
    }
    if (a.action === "edit") openEditor(r);
    if (a.action === "more") openRoutineMenu(r.id);
  });
  $("rmClose").addEventListener("click", closeSheets);
  $("routineMenu").addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("[data-rm]");
    if (b) onMenuChoice(b.dataset.rm!);
  });
  $("newRoutineBtn").addEventListener("click", () => openEditor(null));
}
