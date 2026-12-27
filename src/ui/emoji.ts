/**
 * Emojis à l'écran : la base française (≈ 1 800 emojis, chargée à la demande) et, en style Jeu, les
 * icônes dessinées qui remplacent les emojis des tâches.
 */
import type { EmojiRow } from "../domain/emoji.ts";
import { registerEmojiData } from "../domain/emoji.ts";
import { gameIconFor, gameIconSVG } from "./game-icons.ts";
import { esc, setText } from "./dom.ts";
import { state } from "./app.ts";

/** Choix de secours si la base ne se charge pas. */
const FALLBACK_EMOJIS = ["📌", "🎯", "📧", "📝", "💻", "🎨", "📞", "🗓️", "📖", "🎓", "🧾", "📁", "🧹", "🧺", "🍳", "🛒", "🏋️", "🧘", "☕", "🚶", "🎹", "♟️", "💄", "🐾", "📦", "🌱", "😴"];

let data: EmojiRow[] | null = null;
let loading: Promise<EmojiRow[]> | null = null;
let rowsByEmoji: Map<string, EmojiRow> | null = null;

export const emojiData = (): EmojiRow[] | null => data;

export function loadEmojiData(): Promise<EmojiRow[]> {
  if (!loading) {
    loading = fetch("vendor/emoji-fr.json")
      .then((r) => r.json())
      .then((d: EmojiRow[]) => {
        data = d;
        rowsByEmoji = new Map(d.map((r) => [r[0], r]));
        registerEmojiData(d);
        (window as unknown as Record<string, unknown>).__sablierEmojiReady = true;
        return d;
      })
      .catch(() => (data = FALLBACK_EMOJIS.map((e): EmojiRow => [e, "", "", 7])));
  }
  return loading;
}

const isGame = (): boolean => state().settings.style === "game";

function gameIcon(emoji: string, title: string): { id: string; html: string } {
  const id = gameIconFor(emoji, title, rowsByEmoji?.get(emoji));
  return { id, html: `<span class="gi" data-gi="${id}">${gameIconSVG(id)}</span>` };
}

/** HTML de l'emoji d'une tâche (ou de son icône en style Jeu). */
export const emojiHTML = (emoji: string, title: string): string => (isGame() ? gameIcon(emoji, title).html : esc(emoji));

/** Affiche l'emoji d'une tâche dans `el` (réécrit seulement s'il change). */
export function setEmoji(el: HTMLElement, emoji: string, title: string): void {
  if (!isGame()) {
    delete el.dataset.gi;
    setText(el, emoji);
    return;
  }
  const g = gameIcon(emoji, title);
  if (el.dataset.gi !== g.id || !el.querySelector(".gi")) {
    el.dataset.gi = g.id;
    el.innerHTML = g.html;
  }
}

/** « préfixe emoji titre » dans une ligne de texte ; `emoji` null : `fallback`. */
export function setEmojiText(el: HTMLElement, prefix: string, emoji: string | null, title: string, fallback: string): void {
  const html = emoji === null ? esc(fallback) : `${esc(prefix)}${isGame() ? gameIcon(emoji, title).html.replace('class="gi"', 'class="gi gi-inline"') : esc(emoji)} ${esc(title)}`;
  if (el.dataset.html !== html) {
    el.dataset.html = html;
    el.innerHTML = html;
  }
}
