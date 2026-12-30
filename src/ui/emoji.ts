/** Emojis à l'écran : la base française (≈ 1 800 emojis, chargée à la demande). */
import type { EmojiRow } from "../domain/emoji.ts";
import { registerEmojiData } from "../domain/emoji.ts";
import { esc, setText } from "./dom.ts";

/** Choix de secours si la base ne se charge pas. */
const FALLBACK_EMOJIS = ["📌", "🎯", "📧", "📝", "💻", "🎨", "📞", "🗓️", "📖", "🎓", "🧾", "📁", "🧹", "🧺", "🍳", "🛒", "🏋️", "🧘", "☕", "🚶", "🎹", "♟️", "💄", "🐾", "📦", "🌱", "😴"];

let data: EmojiRow[] | null = null;
let loading: Promise<EmojiRow[]> | null = null;

export const emojiData = (): EmojiRow[] | null => data;

export function loadEmojiData(): Promise<EmojiRow[]> {
  if (!loading) {
    loading = fetch("vendor/emoji-fr.json")
      .then((r) => r.json())
      .then((d: EmojiRow[]) => {
        data = d;
        registerEmojiData(d);
        (window as unknown as Record<string, unknown>).__sablierEmojiReady = true;
        return d;
      })
      .catch(() => (data = FALLBACK_EMOJIS.map((e): EmojiRow => [e, "", "", 7])));
  }
  return loading;
}

/** HTML de l'emoji d'une tâche. */
export const emojiHTML = (emoji: string): string => esc(emoji);

/** Affiche l'emoji d'une tâche dans `el` (réécrit seulement s'il change). */
export const setEmoji = (el: HTMLElement, emoji: string): void => setText(el, emoji);

/** « préfixe emoji titre » dans une ligne de texte ; `emoji` null : `fallback`. */
export const setEmojiText = (el: HTMLElement, prefix: string, emoji: string | null, title: string, fallback: string): void =>
  setText(el, emoji === null ? fallback : `${prefix}${emoji} ${title}`);
