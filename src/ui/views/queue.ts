/**
 * File « À suivre » : les tâches après la tâche en cours, les jalons « Fin voulue » à leur place, et
 * une ligne pour insérer une tâche après une autre.
 */
import * as D from "../../domain/index.ts";
import type { Task, TaskList } from "../../domain/index.ts";
import { commit, cur, now, onLiveUpdate, onRender, render, state } from "../app.ts";
import { $, esc, linkify, setText } from "../dom.ts";
import { icon } from "../icons.ts";
import { emojiHTML } from "../emoji.ts";
import { completeIn, promote, resetTask, sendLater, startTask } from "../actions.ts";
import { openTaskSheet } from "../sheets/task-sheet.ts";
import { openDeadline } from "../sheets/deadline-sheet.ts";
import { isDragging } from "./drag.ts";

/** La ligne d'insertion est ouverte après cette tâche. */
let insertAfter: string | null = null;
let focusInsert = false;
/** Le rendu de la file a été différé (saisie ou glisser en cours). */
let renderPending = false;

function taskCard(t: Task, i: number, n: number, firstMovable: number): string {
  const position = i + 1; // position dans la liste (la tête est sur la carte « Maintenant »)
  const act = (action: string, ic: string, label: string, cls = "") => `<button data-action="${action}" class="${cls}" title="${label}">${icon(ic)}<span>${label}</span></button>`;
  // couleurs de l'harmonie en alternance d'une carte à l'autre (comme le cycle de couleurs de Retroma)
  return `<li class="task-card tone-${((i + 1) % 3) + 1}" data-id="${esc(t.id)}">
  <span class="task-eta"></span>
  <div class="move-col" title="Glisser pour réordonner">
    <button data-action="top" title="En faire la tâche en cours" aria-label="Tout en haut : en faire la tâche en cours">${icon("top")}</button>
    <button data-action="up" title="Monter" aria-label="${position <= firstMovable ? "Monter : en faire la tâche en cours" : "Monter"}">${icon("up")}</button>
    <button data-action="down" title="Descendre" aria-label="Descendre"${position >= n - 1 ? " disabled" : ""}>${icon("down")}</button>
    <button data-action="bottom" title="Tout en bas" aria-label="Tout en bas"${position >= n - 1 ? " disabled" : ""}>${icon("bottom")}</button>
  </div>
  <div class="task-body">
    <div class="task-row">
      <button type="button" class="task-emoji" data-action="emoji" title="Changer l'emoji" aria-label="Changer l'emoji (position ${i + 2})">${emojiHTML(t.emoji)}</button>
      <div class="task-main">
        <input class="task-title" data-field="title" value="${esc(t.title)}" aria-label="Titre">
        <div class="task-meta">
          <label class="dur"><input class="task-dur" data-field="duration" type="text" inputmode="decimal" autocomplete="off" value="${D.fmtTimer(D.plannedSec(t))}" aria-label="Durée prévue (mm:ss, ou hh:mm:ss)"></label>
          <span class="task-timer"></span>
          ${t.plannedStart ? `<span class="planned-start" title="Heure prévue">⏰ ${esc(t.plannedStart)}</span>` : ""}
          <button class="mini-reset" data-action="reset" title="Remettre le temps à zéro" aria-label="Remettre le temps à zéro" hidden>${icon("reset")}</button>
        </div>
        ${t.notes ? `<p class="task-notes">${linkify(t.notes)}</p>` : ""}
      </div>
      <button class="play-mini" data-action="play" aria-label="Démarrer cette tâche" title="Démarrer">${icon("play")}</button>
    </div>
    <div class="quick-acts">
      ${act("later", "later", "Plus tard")}${act("complete", "check", "Fait", "ok")}${act("delete", "trash", "Suppr.", "danger")}${act("insert", "plus", "Insérer")}${act("menu", "edit", "Modifier")}
    </div>
  </div>
</li>`;
}

/** Jalon « Fin voulue » : juste après la tâche qui porte l'heure (`carrierId`), ou en fin de liste. */
function milestoneItem(l: TaskList, carrierId: string | null, ms: number): string {
  const i = carrierId ? l.tasks.findIndex((t) => t.id === carrierId) : l.tasks.length - 1;
  const hasMilestone = (j: number) => j >= 0 && j < l.tasks.length && D.isFiniteNumber(l.tasks[j].finishByMs);
  const upOk = carrierId ? i > 0 && !hasMilestone(i - 1) : l.tasks.length > 0 && !hasMilestone(l.tasks.length - 1);
  const downOk = !!carrierId && i < l.tasks.length - 1 && !hasMilestone(i + 1);
  return `<li class="milestone" data-task="${esc(carrierId || "")}">
  <button type="button" class="ms-main" title="Toucher pour changer l'heure, glisser pour déplacer">
    ${icon("flag")}<span class="ms-time">Fin voulue <b>${D.fmtClock(ms)}</b></span><span class="ms-info"></span>
  </button>
  <span class="ms-move">
    <button type="button" data-ms="up" aria-label="Monter le jalon"${upOk ? "" : " disabled"}>${icon("up")}</button>
    <button type="button" data-ms="down" aria-label="Descendre le jalon"${downOk ? "" : " disabled"}>${icon("down")}</button>
    <button type="button" data-ms="remove" aria-label="Retirer la fin voulue" title="Retirer">${icon("x")}</button>
  </span>
</li>`;
}

function insertRow(t: Task): string {
  return `<li class="insert-row"><form class="insert-form" autocomplete="off">
  <input type="text" placeholder="Insérer après « ${esc(t.title)} »" aria-label="Nouvelle tâche à insérer après « ${esc(t.title)} »" enterkeyhint="done">
  <button type="submit" class="add-main" aria-label="Insérer">${icon("plus")}</button>
  <button type="button" class="icon-btn" data-insert="close" aria-label="Fermer">${icon("x")}</button>
</form></li>`;
}

/** Le bouton de la file qui a le focus au clavier (à la souris, Espace doit rester la pause du minuteur). */
function keyboardButton(el: HTMLElement): { id: string; action: string } | null {
  const b = document.activeElement as HTMLElement | null;
  const id = b && el.contains(b) && b.matches("button[data-action]:focus-visible") && b.closest<HTMLElement>(".task-card")?.dataset.id;
  return id ? { id, action: b.dataset.action! } : null;
}

/** Une fois la file refaite, le focus revient sur le même bouton de la même tâche (en bout de liste, le bouton opposé). */
function refocus(el: HTMLElement, { id, action }: { id: string; action: string }): void {
  const button = (a: string) => el.querySelector<HTMLButtonElement>(`.task-card[data-id="${CSS.escape(id)}"] [data-action="${a}"]:not([disabled])`);
  const opposite = action === "bottom" ? "top" : "up";
  (button(action) || (action === "down" || action === "bottom" ? button(opposite) : null))?.focus();
}

export function renderQueue(): void {
  const el = $("taskList");
  const ae = document.activeElement as HTMLInputElement | null;
  const inInsert = !!(ae && ae.closest && ae.closest(".insert-row"));
  // pas pendant un glisser ni pendant qu'on tape dans une carte : refait après
  if (isDragging() || (ae && ae.tagName === "INPUT" && el.contains(ae) && !inInsert)) {
    renderPending = true;
    return;
  }
  renderPending = false;
  const l = cur();
  const typed = inInsert ? ae!.value : el.querySelector<HTMLInputElement>(".insert-row input")?.value || "";
  if (insertAfter && !l.tasks.some((x) => x.id === insertAfter)) insertAfter = null;
  const tasks = l.tasks;
  const firstMovable = l.active ? 1 : 0;
  const parts: string[] = [];
  if (tasks[0] && D.isFiniteNumber(tasks[0].finishByMs)) parts.push(milestoneItem(l, tasks[0].id, tasks[0].finishByMs));
  tasks.slice(1).forEach((t, i) => {
    parts.push(taskCard(t, i, tasks.length, firstMovable));
    if (D.isFiniteNumber(t.finishByMs)) parts.push(milestoneItem(l, t.id, t.finishByMs));
    if (t.id === insertAfter) parts.push(insertRow(t));
  });
  if (D.isFiniteNumber(l.finishByMs) && tasks.length) parts.push(milestoneItem(l, null, l.finishByMs));
  const focused = keyboardButton(el);
  el.innerHTML = parts.join("");
  if (focused) refocus(el, focused);
  const ins = el.querySelector<HTMLInputElement>(".insert-row input");
  if (ins) {
    ins.value = typed;
    if (inInsert || focusInsert) ins.focus({ preventScroll: !focusInsert });
    focusInsert = false;
  }
  $("queueTitle").hidden = parts.length === 0;
  $("listEmpty").hidden = tasks.length > 0;
  $("addDeadline").hidden = tasks.length === 0;
}

/** Temps restant des tâches entamées, créneaux, durées ajustées, état des jalons. */
function update(t: number): void {
  const s = state(), list = cur();
  const pl = D.plan(s, list.id, t);
  const slotOf = (id: string) => pl.tasks.find((x) => x.taskId === id);
  document.querySelectorAll<HTMLElement>("#taskList .task-card").forEach((li) => {
    const task = list.tasks.find((x) => x.id === li.dataset.id);
    if (!task) return;
    const slot = slotOf(task.id);
    const started = D.elapsedSec(s, task.id, t) > 0; // entamée (comme la carte « Maintenant »)
    setText(li.querySelector(".task-timer")!, started ? D.fmtTimer(slot ? D.shownSec(slot.adjustedSec) : D.remainingSec(s, task.id, t)) : "");
    const rb = li.querySelector<HTMLElement>(".mini-reset");
    if (rb && rb.hidden !== !started) rb.hidden = !started;
    setText(li.querySelector(".task-eta")!, slot ? `${D.fmtClock(slot.startAtMs)} → ${D.fmtClock(slot.endAtMs)}` : "");
    const squeezed = !!slot && slot.factor < 0.9995;
    li.classList.toggle("compressed", squeezed);
    let adj = li.querySelector(".adj");
    if (squeezed && !adj) {
      adj = document.createElement("span");
      adj.className = "adj";
      li.querySelector(".dur")!.after(adj);
    } else if (!squeezed && adj) {
      adj.remove();
      adj = null;
    }
    if (adj && slot) setText(adj, D.fmtTimer(Math.max(0, D.shownSec(slot.budgetSec))));
    // heure prévue : à l'heure, tâches d'avant raccourcies, ou dépassée
    const ps = li.querySelector<HTMLElement>(".planned-start");
    if (ps) {
      const seg = pl.segments.find((g) => g.endIndex === list.tasks.indexOf(task) - 1);
      ps.classList.toggle("late", !!seg && seg.late);
      ps.classList.toggle("squeezed", !!seg && !seg.late && seg.factor < 0.9995);
      const tip = !seg ? "Heure prévue" : seg.late ? "Heure prévue dépassée" : seg.factor < 0.9995 ? `Tâches d'avant raccourcies de ${Math.round((1 - seg.factor) * 100)} %` : "Heure prévue : dans les temps";
      if (ps.title !== tip) ps.title = tip;
    }
  });
  // jalons : prévu, disponible, écart
  document.querySelectorAll<HTMLElement>("#taskList .milestone").forEach((li) => {
    const carrier = li.dataset.task;
    const endIndex = carrier ? list.tasks.findIndex((x) => x.id === carrier) : list.tasks.length - 1;
    const seg = pl.segments.find((g) => g.endIndex === endIndex);
    if (!seg) return;
    li.classList.toggle("late", seg.late);
    li.classList.toggle("squeezed", seg.factor < 0.9995);
    const info = seg.late
      ? "heure dépassée"
      : seg.factor < 0.9995
        ? `${D.fmtDuration(Math.round(seg.plannedSec / 60))} prévues · ${D.fmtDuration(Math.round(seg.availableSec / 60))} dispo · −${Math.round((1 - seg.factor) * 100)} %`
        : `dans les temps · marge ${D.fmtDuration(Math.max(0, Math.round((seg.availableSec - seg.plannedSec) / 60)))}`;
    setText(li.querySelector(".ms-info")!, info);
  });
}

function closeInsert(focusCard: boolean): void {
  const id = insertAfter;
  insertAfter = null;
  renderQueue();
  if (focusCard) document.querySelector<HTMLElement>(`#taskList .task-card[data-id="${id}"] [data-action="insert"]`)?.focus();
}

/** Boutons d'un jalon : monter, descendre, retirer. */
function onMilestoneButton(button: HTMLElement): void {
  const l = cur(), carrier = button.closest<HTMLElement>(".milestone")!.dataset.task || null;
  const action = button.dataset.ms;
  if (action === "remove") {
    commit(carrier ? D.setTaskFinishBy(state(), carrier, null) : D.setListFinishBy(state(), l.id, null), { undoable: true, toast: "Heure de fin voulue retirée" });
    return;
  }
  const i = carrier ? l.tasks.findIndex((x) => x.id === carrier) : l.tasks.length;
  const to = l.tasks[i + (action === "up" ? -1 : 1)];
  if (to) commit(D.moveFinishBy(state(), l.id, carrier, to.id));
  const again = document.querySelector<HTMLButtonElement>(`#taskList .milestone[data-task="${to ? to.id : ""}"] [data-ms="${action}"]`);
  if (again && !again.disabled) again.focus();
  else document.querySelector<HTMLElement>("#taskList .milestone .ms-main")?.focus();
}

function onCardButton(action: string, id: string): void {
  const l = cur();
  switch (action) {
    case "play":
      startTask(id);
      break;
    case "emoji":
      openTaskSheet(id, { emoji: true });
      break;
    case "menu":
      openTaskSheet(id);
      break;
    case "insert":
      insertAfter = id;
      focusInsert = true;
      renderQueue();
      break;
    case "top":
      promote(id);
      break;
    case "bottom":
      commit(D.moveTaskToEdge(state(), id, "bottom"));
      break;
    case "up": {
      const i = l.tasks.findIndex((x) => x.id === id);
      if (i <= (l.active ? 1 : 0)) promote(id);
      else commit(D.moveTask(state(), id, -1));
      break;
    }
    case "down":
      commit(D.moveTask(state(), id, 1));
      break;
    case "reset":
      resetTask(id);
      break;
    case "later":
      sendLater(id);
      break;
    case "complete":
      completeIn(l.id, id);
      break;
    case "delete": {
      const t = l.tasks.find((x) => x.id === id);
      if (t) commit(D.deleteTask(state(), id, now()), { undoable: true, toast: `« ${t.title} » supprimée` });
      break;
    }
  }
}

/** Valeur affichée d'un champ de carte (titre, ou durée prévue en mm:ss). */
const fieldValue = (t: Task, field: string): string => (field === "duration" ? D.fmtTimer(D.plannedSec(t)) : String(t[field as keyof Task] ?? ""));

export function initQueue(): void {
  onRender(renderQueue);
  onLiveUpdate(update);
  const el = $("taskList");
  el.addEventListener("submit", (e) => {
    const form = (e.target as HTMLElement).closest(".insert-form");
    if (!form) return;
    e.preventDefault();
    const input = form.querySelector("input")!;
    const l = cur(), after = insertAfter;
    const next = D.addTask(state(), l.id, { title: input.value }, { afterId: after });
    if (next === state()) {
      input.focus();
      return;
    }
    const tasks = D.getList(next, l.id)!.tasks;
    insertAfter = tasks[tasks.findIndex((x) => x.id === after) + 1].id; // le champ suit la nouvelle tâche
    input.value = "";
    commit(next);
  });
  el.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" && (e.target as HTMLElement).closest(".insert-row")) {
        e.preventDefault();
        e.stopPropagation();
        closeInsert(true);
      }
    },
    true,
  );
  el.addEventListener("focusout", (e) => {
    if ((e.target as HTMLElement).closest(".insert-row")) {
      setTimeout(() => {
        const row = el.querySelector(".insert-row");
        if (row && !row.contains(document.activeElement) && !row.querySelector("input")!.value.trim()) closeInsert(false);
      }, 150);
    }
    setTimeout(() => {
      if (renderPending) render();
    }, 0);
  });
  el.addEventListener("click", (e) => {
    const target = e.target as HTMLElement;
    if (target.closest("[data-insert=close]")) {
      closeInsert(true);
      return;
    }
    const msButton = target.closest<HTMLElement>(".milestone button[data-ms]");
    if (msButton) {
      onMilestoneButton(msButton);
      return;
    }
    const msMain = target.closest(".ms-main");
    if (msMain) {
      // au clavier (le glisser gère le toucher et la souris)
      if ((e as MouseEvent).detail === 0) openDeadline(msMain.closest<HTMLElement>(".milestone")!.dataset.task || null);
      return;
    }
    const b = target.closest<HTMLElement>("button[data-action]");
    if (b) onCardButton(b.dataset.action!, b.closest<HTMLElement>(".task-card")!.dataset.id!);
  });
  el.addEventListener("change", (e) => {
    const input = e.target as HTMLInputElement, field = input.dataset.field;
    if (!field) return;
    const id = input.closest<HTMLElement>(".task-card")!.dataset.id!;
    if (field === "duration") {
      const sec = D.parseDurationInput(input.value);
      if (sec !== null) commit(D.updateTask(state(), id, { durationSec: sec }));
    } else commit(D.updateTask(state(), id, { [field]: input.value }));
    const t = cur().tasks.find((x) => x.id === id);
    if (t && fieldValue(t, field) !== input.value) input.value = fieldValue(t, field);
  });
  el.addEventListener("keydown", (e) => {
    const input = e.target as HTMLInputElement, field = input.dataset.field;
    if (!field) return;
    if (e.key === "Enter") {
      e.preventDefault();
      input.blur();
    }
    if (e.key === "Escape") {
      const t = cur().tasks.find((x) => x.id === input.closest<HTMLElement>(".task-card")!.dataset.id);
      if (t) input.value = fieldValue(t, field);
      input.blur();
      e.stopPropagation();
    }
  });
}
