/**
 * Sélecteur de listes : le bouton en haut (liste ouverte, son minuteur, les autres listes qui
 * tournent), la fenêtre de toutes les listes, et la fiche d'une liste (créer, renommer, supprimer).
 */
import * as D from "../../domain/index.ts";
import { app, commit, cur, go, now, onLiveUpdate, onRender, state } from "../app.ts";
import { $, $input, esc, plural, setText } from "../dom.ts";
import { setEmojiText } from "../emoji.ts";
import { askConfirm, closeSheets, openSheet } from "../sheets/sheets.ts";
import { stepList } from "../actions.ts";

let listSheetMode: "create" | "edit" = "create";

function renderListBar(): void {
  const id = cur().id;
  $("listBar").innerHTML = state()
    .lists.map(
      (l) =>
        `<button class="list-chip" role="listitem" data-list="${esc(l.id)}" aria-pressed="${l.id === id}"><span class="dot" aria-hidden="true"></span>` +
        `<span class="chip-main"><span class="chip-name">${esc(l.name)}</span><span class="chip-sub"></span></span><span class="chip-time"></span></button>`,
    )
    .join("");
  setText($("curListName"), cur().name);
  const i = state().lists.findIndex((l) => l.id === id), n = state().lists.length;
  $("listPrev").hidden = $("listNext").hidden = n < 2;
  $<HTMLButtonElement>("listPrev").disabled = i <= 0;
  $<HTMLButtonElement>("listNext").disabled = i >= n - 1;
}

/** Minuteur de chaque liste (pastilles) et du bouton de la liste ouverte. */
function updateTimers(t: number): void {
  const s = state(), list = cur();
  let othersRunning = 0;
  document.querySelectorAll<HTMLElement>("#listBar .list-chip").forEach((chip) => {
    const l = D.getList(s, chip.dataset.list!);
    const a = l && D.activeTask(s, l.id);
    const running = !!a && D.isRunning(s, l!.id);
    const rem = a ? D.effectiveRemainingSec(s, a.id, t) : 0;
    if (running && l!.id !== list.id) othersRunning++;
    chip.classList.toggle("running", running);
    chip.classList.toggle("paused", !!a && !running);
    chip.classList.toggle("overtime", !!a && rem < 0);
    setText(chip.querySelector(".chip-time")!, a ? D.fmtTimer(rem) : "");
    setEmojiText(chip.querySelector(".chip-sub")!, "", a ? a.emoji : null, a ? a.title : "", l ? plural(l.tasks.length, "tâche") : "");
  });
  const ca = D.activeTask(s, list.id), cRun = !!ca && D.isRunning(s, list.id);
  const cRem = ca ? D.effectiveRemainingSec(s, ca.id, t) : 0;
  $("listPicker").classList.toggle("running", cRun);
  $("listPicker").classList.toggle("paused", !!ca && !cRun);
  $("listPicker").classList.toggle("overtime", !!ca && cRem < 0);
  setText($("curListTime"), ca ? D.fmtTimer(cRem) : "");
  $("othersBadge").hidden = !othersRunning;
  setText($("othersBadgeVis"), othersRunning ? `+${othersRunning} ⏱` : "");
  setText($("othersBadgeSr"), othersRunning ? `, ${othersRunning} autre${othersRunning > 1 ? "s" : ""} en cours` : "");
}

function openListSheet(mode: "create" | "edit"): void {
  closeSheets();
  listSheetMode = mode;
  const l = cur();
  $("listSheetTitle").textContent = mode === "create" ? "Nouvelle liste" : `Liste « ${l.name} »`;
  $input("listName").value = mode === "create" ? "" : l.name;
  $("listSave").textContent = mode === "create" ? "Créer la liste" : "Renommer";
  $("listExtra").hidden = mode === "create";
  if (mode === "edit") {
    $<HTMLButtonElement>("listDelete").disabled = state().lists.length < 2;
    $<HTMLButtonElement>("listToRoutine").disabled = l.tasks.length === 0;
  }
  openSheet("listSheet");
  if (mode === "create") $("listName").focus();
}

function saveListSheet(): void {
  const name = $input("listName").value;
  const mode = listSheetMode, id = cur().id;
  closeSheets();
  if (mode === "create") commit(D.createList(state(), name));
  else commit(D.renameList(state(), id, name));
  if (app.view !== "list") go("list");
}

export function initListBar(): void {
  onRender(renderListBar);
  onLiveUpdate(updateTimers);
  $("listPrev").addEventListener("click", () => stepList(-1));
  $("listNext").addEventListener("click", () => stepList(1));
  $("listPicker").addEventListener("click", () => {
    closeSheets();
    openSheet("listsSheet");
    $("listBar").querySelector<HTMLElement>('[aria-pressed="true"]')?.focus();
  });
  $("listsClose").addEventListener("click", closeSheets);
  $("listBar").addEventListener("click", (e) => {
    const c = (e.target as HTMLElement).closest<HTMLElement>(".list-chip");
    if (!c) return;
    closeSheets();
    commit(D.setCurrentList(state(), c.dataset.list!));
    if (app.view !== "list") go("list");
  });
  $("addList").addEventListener("click", () => openListSheet("create"));
  $("listMenu").addEventListener("click", () => openListSheet("edit"));
  $("listSave").addEventListener("click", saveListSheet);
  $("listName").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      saveListSheet();
    }
  });
  $("listClose").addEventListener("click", closeSheets);
  $("listDelete").addEventListener("click", () => {
    const l = cur();
    askConfirm(`Supprimer la liste « ${l.name} »${l.tasks.length ? ` et ses ${plural(l.tasks.length, "tâche")}` : ""} ?`, "Supprimer", () =>
      commit(D.deleteList(state(), l.id, now()), { undoable: true, toast: `Liste « ${l.name} » supprimée` }),
    );
  });
  $("listToRoutine").addEventListener("click", () => {
    const l = cur();
    closeSheets();
    commit(D.saveListAsRoutine(state(), l.id, l.name), { toast: `Routine « ${l.name} » enregistrée` });
  });
}
