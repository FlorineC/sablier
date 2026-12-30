/** La page : quelle section est visible, la barre d'onglets, le champ d'ajout rapide. */
import * as D from "../../domain/index.ts";
import { app, commit, cur, go, onRender, state, viewFromHash } from "../app.ts";
import type { View } from "../app.ts";
import { $, $input } from "../dom.ts";
import { applyTheme } from "../theme.ts";

const SECTIONS: Record<View, string> = { list: "viewList", agenda: "viewAgenda", later: "viewLater", done: "viewDone", routines: "viewRoutines", "routine-edit": "viewRoutineEdit", settings: "viewSettings", focus: "viewFocus" };

function renderLayout(): void {
  applyTheme(state().settings);
  const view = app.view;
  for (const [v, id] of Object.entries(SECTIONS)) $(id).hidden = view !== v;
  $("app").dataset.view = view;
  $("listBarWrap").hidden = view !== "list";
  $("tabbar").hidden = view === "focus" || view === "routine-edit";
  const tabView = view === "routine-edit" ? "routines" : view;
  document.querySelectorAll<HTMLElement>("#tabbar button").forEach((b) => {
    if (b.dataset.tab === tabView) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });
}

function quickAdd(position: "top" | "bottom"): void {
  const input = $input("quickAdd");
  if (commit(D.addTask(state(), cur().id, { title: input.value }, { position })) || !input.value.trim()) input.value = "";
  input.focus();
}

/** Champs de durée : tout est sélectionné en entrant, on tape directement la nouvelle valeur. */
function selectDurationsOnFocus(): void {
  let justFocused: HTMLInputElement | null = null;
  document.addEventListener("focusin", (e) => {
    const el = e.target;
    if (!(el instanceof HTMLInputElement) || !el.matches(".task-dur, .re-dur, .dur-input, input[inputmode=decimal]")) return;
    justFocused = el;
    setTimeout(() => {
      try {
        el.select();
      } catch {
        // ignore
      }
    }, 0);
  });
  // le relâchement du clic qui a donné le focus ne doit pas défaire la sélection
  document.addEventListener(
    "mouseup",
    (e) => {
      if (justFocused && e.target === justFocused) e.preventDefault();
      justFocused = null;
    },
    true,
  );
}

export function initLayout(): void {
  app.view = viewFromHash();
  onRender(renderLayout);
  window.addEventListener("hashchange", () => {
    const v = viewFromHash();
    if (v !== app.view) go(v);
  });
  $("tabbar").addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("[data-tab]");
    if (b) go(b.dataset.tab!);
  });
  $("quickAddForm").addEventListener("submit", (e) => {
    e.preventDefault();
    quickAdd("bottom");
  });
  $("quickAddTop").addEventListener("click", () => quickAdd("top"));
  $("quickAdd").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.shiftKey) {
      e.preventDefault();
      quickAdd("top");
    }
  });
  selectDurationsOnFocus();
}
