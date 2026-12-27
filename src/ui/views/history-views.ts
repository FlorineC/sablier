/** « Plus tard », « Terminées » (onglet), et les terminées affichées en bas de la liste ouverte. */
import * as D from "../../domain/index.ts";
import { commit, cur, onRender, state } from "../app.ts";
import { $, fmtSpent, plural } from "../dom.ts";
import { askConfirm } from "../sheets/sheets.ts";
import { row, rowAction, textButton } from "./rows.ts";

const spentText = (t: { spentSec: number; minutes: number }) => `réel ${t.spentSec ? fmtSpent(t.spentSec) : "—"} · estimé ${D.fmtDuration(t.minutes)}`;

function renderListDone(): void {
  const items = D.doneForList(state(), cur().id);
  const show = state().settings.showDone;
  const toggle = $("doneToggle");
  toggle.hidden = items.length === 0;
  toggle.textContent = `${show ? "▾" : "▸"} Terminées (${items.length})`;
  toggle.setAttribute("aria-expanded", String(show));
  $("listDone").innerHTML = show
    ? items.map((t) => row({ id: t.id, cls: "list-done-row", emoji: t.emoji, title: t.title, sub: spentText(t), actionsHtml: textButton("restore", "↺ Remettre") })).join("")
    : "";
}

function renderLater(): void {
  const later = state().later;
  $("laterList").innerHTML = later
    .map((t) => row({ id: t.id, cls: "later-row", emoji: t.emoji, title: t.title, sub: D.fmtDuration(t.minutes), actionsHtml: textButton("reactivate", "Réactiver") + textButton("delete-later", "Suppr.", true) }))
    .join("");
  $("laterEmpty").hidden = later.length > 0;
}

function renderDone(): void {
  $("doneList").innerHTML = state()
    .done.map((t) => row({ id: t.id, cls: "done-row", emoji: t.emoji, title: t.title, sub: `${t.listName} · ${spentText(t)}`, actionsHtml: textButton("reopen", "Rouvrir") }))
    .join("");
  const st = D.doneStats(state());
  $("doneStats").textContent = st.count ? `${plural(st.count, "tâche")} · ${fmtSpent(st.spentSec)} passées (estimé ${D.fmtDuration(Math.round(st.estimatedSec / 60))})` : "";
  $("doneEmpty").hidden = st.count > 0;
  $("clearDone").hidden = st.count === 0;
}

export function initHistoryViews(): void {
  onRender(renderListDone);
  onRender(renderLater);
  onRender(renderDone);
  $("doneToggle").addEventListener("click", () => commit(D.updateSettings(state(), { showDone: !state().settings.showDone })));
  $("listDone").addEventListener("click", (e) => {
    const a = rowAction(e);
    if (a?.action === "restore") commit(D.reopenDone(state(), a.id, cur().id), { toast: "Tâche remise dans la liste" });
  });
  $("laterList").addEventListener("click", (e) => {
    const a = rowAction(e);
    if (a?.action === "reactivate") commit(D.reactivateLater(state(), a.id, cur().id), { toast: `Remise dans « ${cur().name} »` });
    if (a?.action === "delete-later") commit(D.deleteLater(state(), a.id), { undoable: true, toast: "Tâche supprimée" });
  });
  $("doneList").addEventListener("click", (e) => {
    const a = rowAction(e);
    if (a?.action === "reopen") commit(D.reopenDone(state(), a.id, cur().id), { toast: "Tâche remise dans sa liste" });
  });
  $("clearDone").addEventListener("click", () => askConfirm("Vider l'historique des tâches terminées ?", "Vider", () => commit(D.clearDone(state()), { undoable: true, toast: "Historique vidé" })));
}
