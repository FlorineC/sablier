/** Fiche d'une tâche : titre, emoji, durée, notes, heure prévue, fin voulue ; dupliquer, supprimer, déplacer. */
import * as D from "../../domain/index.ts";
import type { TaskPatch } from "../../domain/index.ts";
import { commit, listOf, now, state } from "../app.ts";
import { $, $input, esc } from "../dom.ts";
import { setEmoji } from "../emoji.ts";
import { closeSheets, onSheetsClosed, openSheet } from "./sheets.ts";
import { attachPicker, markSelected, pickerIsOpen, refreshAfterLoad, showPicker } from "./emoji-picker.ts";
import { loadEmojiData } from "../emoji.ts";
import { pushRecentEmoji } from "../../infrastructure/storage.ts";

/** Tâche affichée dans la fiche, et l'emoji choisi (pas encore enregistré). */
let taskId: string | null = null;
let chosenEmoji = "";

export function openTaskSheet(id: string, { emoji = false }: { emoji?: boolean } = {}): void {
  const l = listOf(id);
  if (!l) return;
  const index = l.tasks.findIndex((t) => t.id === id);
  const t = l.tasks[index];
  closeSheets();
  taskId = id;
  chosenEmoji = t.emoji;
  attachPicker(
    {
      selected: t.emoji,
      choose: (e) => {
        chosenEmoji = e;
        setEmoji($("tsEmojiPreview"), e, $input("tsTitle").value);
        markSelected(e);
      },
      auto: () => D.emojiFor(state(), $input("tsTitle").value),
    },
    (picker) => document.querySelector("#taskSheet .ts-edit")!.after(picker),
  );
  $input("tsTitle").value = t.title;
  $input("tsDuration").value = D.fmtTimer(D.plannedSec(t));
  $input("tsFinishBy").value = D.isFiniteNumber(t.finishByMs) ? D.fmtClock(t.finishByMs) : "";
  $<HTMLTextAreaElement>("tsNotes").value = t.notes || "";
  $input("tsPlannedStart").value = t.plannedStart || "";
  setEmoji($("tsEmojiPreview"), t.emoji, t.title);
  void loadEmojiData().then(() => {
    if (taskId === id) refreshAfterLoad(t.emoji);
  });
  showPicker(emoji);
  // Supprimer n'est dans le menu que pour la tâche en tête (les autres ont le bouton sur leur carte).
  $("taskSheet").querySelector<HTMLElement>('[data-ts="delete"]')!.hidden = index !== 0;
  const others = state().lists.filter((x) => x.id !== l.id);
  $("tsMove").hidden = others.length === 0;
  $("tsMove").innerHTML = others.length ? `<span>Déplacer vers</span>` + others.map((x) => `<button data-ts="move" data-list="${esc(x.id)}">${esc(x.name)}</button>`).join("") : "";
  openSheet("taskSheet");
}

function saveTaskSheet(): void {
  const id = taskId;
  if (!id) return;
  const t = listOf(id)?.tasks.find((x) => x.id === id);
  const patch: TaskPatch = { title: $input("tsTitle").value };
  if (t && chosenEmoji !== t.emoji) {
    patch.emoji = chosenEmoji;
    pushRecentEmoji(chosenEmoji);
  }
  if (t && D.fmtTimer(D.plannedSec(t)) !== $input("tsDuration").value.trim()) {
    const sec = D.parseDurationInput($input("tsDuration").value);
    if (sec !== null) patch.durationSec = sec;
  }
  const notes = $<HTMLTextAreaElement>("tsNotes").value;
  if (t && notes.trim() !== (t.notes || "")) patch.notes = notes;
  const plannedStart = $input("tsPlannedStart").value;
  if (t && plannedStart !== (t.plannedStart || "")) patch.plannedStart = plannedStart;
  const finishBy = $input("tsFinishBy").value;
  const had = t && D.isFiniteNumber(t.finishByMs) ? D.fmtClock(t.finishByMs) : "";
  closeSheets();
  let next = D.updateTask(state(), id, patch);
  if (t && finishBy !== had) next = D.setTaskFinishBy(next, id, finishBy ? D.nextTimeOfDay(now(), finishBy) : null);
  commit(next);
}

export function initTaskSheet(): void {
  onSheetsClosed(() => {
    taskId = null;
  });
  $("tsEmojiPreview").addEventListener("click", () => showPicker(!pickerIsOpen()));
  $("tsClose").addEventListener("click", closeSheets);
  $("tsSave").addEventListener("click", saveTaskSheet);
  // × : retire l'heure tout de suite (sans ouvrir le sélecteur d'heure), annulable.
  $("tsFinishClear").addEventListener("click", () => {
    $input("tsFinishBy").value = "";
    const id = taskId, t = id ? listOf(id)?.tasks.find((x) => x.id === id) : null;
    if (id && t && D.isFiniteNumber(t.finishByMs)) commit(D.setTaskFinishBy(state(), id, null), { undoable: true, toast: "Heure de fin voulue retirée" });
  });
  for (const field of ["tsFinishBy", "tsTitle", "tsDuration"]) {
    $(field).addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        saveTaskSheet();
      }
    });
  }
  $("taskSheet").addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("[data-ts]");
    if (!b || !taskId) return;
    const id = taskId, t = listOf(id)?.tasks.find((x) => x.id === id);
    if (!t) return;
    closeSheets();
    if (b.dataset.ts === "dup") commit(D.duplicateTask(state(), id));
    if (b.dataset.ts === "delete") commit(D.deleteTask(state(), id, now()), { undoable: true, toast: `« ${t.title} » supprimée` });
    if (b.dataset.ts === "move") {
      const target = D.getList(state(), b.dataset.list!);
      commit(D.moveTaskToList(state(), id, b.dataset.list!, now()), { undoable: true, toast: `« ${t.title} » → ${target ? target.name : ""}` });
    }
  });
}
