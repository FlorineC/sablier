/** Ligne de liste simple (Plus tard, Terminées, Routines) et ses boutons texte. */
import { esc } from "../dom.ts";
import { emojiHTML } from "../emoji.ts";

export function row({ id, cls, emoji, title, sub, actionsHtml }: { id: string; cls: string; emoji: string; title: string; sub: string; actionsHtml: string }): string {
  return `<div class="row ${cls}" data-id="${esc(id)}">
  <div class="row-info"><span class="row-emoji">${emojiHTML(emoji, title)}</span>
    <div class="row-text"><span class="row-title">${esc(title)}</span><span class="row-sub">${esc(sub)}</span></div></div>
  <div class="row-actions">${actionsHtml}</div>
</div>`;
}

export const textButton = (action: string, label: string, danger = false): string => `<button class="text-btn${danger ? " danger" : ""}" data-action="${action}">${label}</button>`;

/** Bouton d'une ligne : son action et l'id de la ligne. */
export function rowAction(e: Event): { action: string; id: string } | null {
  const b = (e.target as HTMLElement).closest<HTMLElement>("button[data-action]");
  if (!b) return null;
  return { action: b.dataset.action!, id: b.closest<HTMLElement>(".row")!.dataset.id! };
}
