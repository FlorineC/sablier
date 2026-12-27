/** Éditeur de routine : nom, étapes (titre, emoji, durée, ordre), horaire facultatif (commencer ou finir à). */
import * as D from "../../domain/index.ts";
import type { Routine } from "../../domain/index.ts";
import { app, commit, go, state } from "../app.ts";
import type { RoutineDraft } from "../app.ts";
import { $, $input, esc, plural } from "../dom.ts";
import { icon } from "../icons.ts";
import { emojiHTML } from "../emoji.ts";
import { closeSheets, openSheet } from "../sheets/sheets.ts";
import { attachPicker, showPicker } from "../sheets/emoji-picker.ts";
import { pushRecentEmoji } from "../../infrastructure/storage.ts";

const draft = (): RoutineDraft => app.draft!;
const stepMinutes = (it: { minutes: number }): number => parseInt(String(it.minutes), 10) || 0;

export function openEditor(r: Routine | null): void {
  app.draft = r
    ? { id: r.id, name: r.name, items: r.items.map((it) => ({ ...it })), timing: r.timing ? { ...r.timing } : null }
    : { id: null, name: "", items: [], timing: null };
  $("reHeading").textContent = r ? "Modifier la routine" : "Nouvelle routine";
  $input("reName").value = draft().name;
  $input("reAdd").value = "";
  $("reError").hidden = true;
  $input("reTime").value = draft().timing?.time ?? "";
  renderItems();
  go("routine-edit");
  if (!r) $("reName").focus();
}

function renderTotal(): void {
  const d = draft();
  $("reTotal").textContent = `${plural(d.items.length, "étape")} · ${D.fmtDuration(d.items.reduce((a, it) => a + stepMinutes(it), 0))}`;
  renderTiming();
}

function renderTiming(): void {
  const d = draft();
  const mode = d.timing ? d.timing.mode : $("reTimeWrap").hidden ? "none" : d.pendingMode || "none";
  document.querySelectorAll<HTMLElement>("[data-timing]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.timing === mode)));
  $("reTimeWrap").hidden = mode === "none";
  $("reTimeLbl").textContent = mode === "start" ? "Commencer à" : "Finir à";
  const w = d.timing ? D.routineWindow({ id: "", name: "", items: d.items.map((it) => ({ title: "", emoji: "", minutes: stepMinutes(it) })), timing: d.timing }) : null;
  $("reWindow").textContent = !w ? "" : d.timing!.mode === "start" ? `→ fin estimée à ${w.end}` : `→ à commencer au plus tard à ${w.start}`;
}

function updateTiming(): void {
  const d = draft();
  const mode = d.pendingMode;
  const v = $input("reTime").value;
  d.timing = mode && mode !== "none" && /^\d{1,2}:\d{2}$/.test(v) ? { mode, time: v } : null;
  renderTiming();
}

export function renderItems(): void {
  const items = draft().items, n = items.length;
  $("reItems").innerHTML = items
    .map(
      (it, i) => `<li class="re-item" data-i="${i}">
  <span class="re-num">${i + 1}</span>
  <button type="button" class="re-emoji" data-action="emoji" aria-label="Changer l'emoji de l'étape" title="Changer l'emoji">${emojiHTML(it.emoji || D.DEFAULT_EMOJI, it.title)}</button>
  <input class="re-title" data-f="title" value="${esc(it.title)}" aria-label="Titre de l'étape">
  <input class="re-dur" data-f="dur" type="text" inputmode="decimal" autocomplete="off" value="${D.fmtTimer(Math.round((stepMinutes(it) || 1) * 60))}" aria-label="Durée de l'étape (mm:ss, ou hh:mm:ss)">
  <span class="re-tools">
    <button class="icon-btn" data-action="up" aria-label="Monter"${i === 0 ? " disabled" : ""}>${icon("up")}</button>
    <button class="icon-btn" data-action="down" aria-label="Descendre"${i === n - 1 ? " disabled" : ""}>${icon("down")}</button>
    <button class="icon-btn" data-action="remove" aria-label="Retirer">${icon("x")}</button>
  </span>
</li>`,
    )
    .join("");
  renderTotal();
}

/** Choisir l'emoji d'une étape (fenêtre à part, avec le même sélecteur que la fiche d'une tâche). */
function openStepEmoji(i: number): void {
  closeSheets();
  const step = draft().items[i];
  attachPicker(
    {
      selected: step.emoji,
      choose: (e) => {
        const it = app.draft?.items[i];
        if (!it) return;
        it.emoji = e;
        pushRecentEmoji(e);
        closeSheets();
        renderItems();
        document.querySelector<HTMLElement>(`#reItems .re-item[data-i="${i}"] .re-emoji`)?.focus();
      },
      auto: () => D.suggestEmoji(draft().items[i].title),
    },
    (picker) => $("emojiSheetBody").appendChild(picker),
  );
  $("emojiSheetTitle").textContent = `Emoji de « ${step.title} »`;
  openSheet("emojiSheet");
  showPicker(true);
  $("emojiSearch").focus();
}

function save(): void {
  const d = draft();
  d.name = $input("reName").value;
  const next = d.id ? D.updateRoutine(state(), d.id, { name: d.name, items: d.items, timing: d.timing }) : D.createRoutine(state(), d.name, d.items, d.timing);
  if (next === state()) {
    $("reError").textContent = !d.name.trim() ? "Donne un nom à la routine." : "Ajoute au moins une étape.";
    $("reError").hidden = false;
    return;
  }
  const name = d.name.trim();
  app.draft = null;
  commit(next, { toast: `Routine « ${name} » enregistrée` });
  go("routines");
}

export function initRoutineEditor(): void {
  document.querySelectorAll<HTMLElement>("[data-timing]").forEach((b) =>
    b.addEventListener("click", () => {
      const mode = b.dataset.timing as RoutineDraft["pendingMode"];
      draft().pendingMode = mode;
      if (mode === "none") {
        draft().timing = null;
        $("reTimeWrap").hidden = true;
      } else $("reTimeWrap").hidden = false;
      updateTiming();
      if (mode !== "none") $("reTime").focus();
    }),
  );
  $("reTime").addEventListener("input", updateTiming);
  $("reItems").addEventListener("input", (e) => {
    const input = e.target as HTMLInputElement;
    const li = input.closest<HTMLElement>(".re-item"), field = input.dataset.f;
    if (!li || !field) return;
    const it = draft().items[+li.dataset.i!];
    if (field === "title") {
      // l'emoji automatique suit le titre ; un emoji choisi à la main est conservé
      if (!it.emoji || it.emoji === D.suggestEmoji(it.title)) {
        it.emoji = D.suggestEmoji(input.value);
        li.querySelector(".re-emoji")!.innerHTML = emojiHTML(it.emoji, input.value);
      }
      it.title = input.value;
    }
    if (field === "dur") {
      const sec = D.parseDurationInput(input.value);
      if (sec !== null) it.minutes = Math.max(1, Math.min(600, Math.round(sec / 60)));
    }
    renderTotal();
  });
  $("reItems").addEventListener("change", (e) => {
    const input = e.target as HTMLInputElement;
    if (!input.classList.contains("re-dur")) return;
    const it = draft().items[+input.closest<HTMLElement>(".re-item")!.dataset.i!];
    input.value = D.fmtTimer(Math.round((stepMinutes(it) || 1) * 60));
  });
  $("reItems").addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("button[data-action]");
    if (!b) return;
    const i = +b.closest<HTMLElement>(".re-item")!.dataset.i!, items = draft().items;
    if (b.dataset.action === "emoji") {
      openStepEmoji(i);
      return;
    }
    if (b.dataset.action === "remove") items.splice(i, 1);
    if (b.dataset.action === "up" && i > 0) [items[i - 1], items[i]] = [items[i], items[i - 1]];
    if (b.dataset.action === "down" && i < items.length - 1) [items[i + 1], items[i]] = [items[i], items[i + 1]];
    renderItems();
  });
  $("reName").addEventListener("input", (e) => {
    draft().name = (e.target as HTMLInputElement).value;
  });
  $("reAddForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const p = D.parseQuickAdd($input("reAdd").value);
    if (p.title) {
      draft().items.push({ title: p.title, emoji: D.suggestEmoji(p.title), minutes: p.minutes ?? state().settings.defaultMinutes });
      renderItems();
      $("reError").hidden = true;
    }
    $input("reAdd").value = "";
    $("reAdd").focus();
  });
  $("reSave").addEventListener("click", save);
  $("reCancel").addEventListener("click", () => {
    app.draft = null;
    go("routines");
  });
  $("emojiSheetClose").addEventListener("click", closeSheets);
}
