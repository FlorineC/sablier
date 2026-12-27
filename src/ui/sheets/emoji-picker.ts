/**
 * Sélecteur d'emoji : catégories, recherche en français (sans accents), récents. Il sert à la fiche
 * d'une tâche et aux étapes d'une routine ; l'élément `#emojiPicker` est déplacé là où on l'utilise.
 */
import { searchEmoji } from "../../domain/emoji.ts";
import { $, $input, esc } from "../dom.ts";
import { emojiData, loadEmojiData } from "../emoji.ts";
import { recentEmoji } from "../../infrastructure/storage.ts";

const GROUPS: Array<[group: number, emoji: string, name: string]> = [
  [0, "😀", "Smileys"], [1, "🧑", "Personnes"], [3, "🐱", "Animaux et nature"], [4, "🍔", "Nourriture"],
  [5, "✈️", "Voyages et lieux"], [6, "⚽", "Activités"], [7, "💡", "Objets"], [8, "❤️", "Symboles"], [9, "🏁", "Drapeaux"],
];

/** Qui utilise le sélecteur en ce moment. */
export interface PickerClient {
  /** Emoji actuellement choisi (surligné). */
  selected: string;
  choose(emoji: string): void;
  /** Bouton « Auto » : l'emoji d'après le titre. */
  auto(): string;
}

let client: PickerClient | null = null;
let group = 7;

export const pickerIsOpen = (): boolean => !$("emojiPicker").hidden;

const optionButton = (e: string, label?: string) =>
  `<button type="button" class="emoji-opt${e === client?.selected ? " sel" : ""}" data-emoji="${esc(e)}" title="${esc(label || "")}" aria-label="${esc(label || e)}">${esc(e)}</button>`;

function renderGrid(): void {
  const q = $input("emojiSearch").value;
  $("emojiCats").querySelectorAll<HTMLElement>(".emoji-cat").forEach((b) => b.setAttribute("aria-selected", String(!q.trim() && +b.dataset.group! === group)));
  const data = emojiData();
  if (!data) {
    $("emojiGrid").innerHTML = `<p class="emoji-empty">Chargement…</p>`;
    return;
  }
  const rows = q.trim() ? searchEmoji(data, q).slice(0, 240) : data.filter((r) => r[3] === group);
  $("emojiGrid").innerHTML = rows.length ? rows.map((r) => optionButton(r[0], r[1])).join("") : `<p class="emoji-empty">Aucun emoji pour « ${esc(q)} »</p>`;
  $("emojiGrid").scrollTop = 0;
}

function renderRecent(): void {
  const r = recentEmoji();
  $("emojiRecentWrap").hidden = r.length === 0;
  $("emojiRecent").innerHTML = r.map((e) => optionButton(e)).join("");
}

/** Ouvre la catégorie de cet emoji (si la base est chargée). */
export function showGroupOf(emoji: string): void {
  const found = emojiData()?.find((r) => r[0] === emoji);
  if (found) group = found[3];
}

/** Prépare le sélecteur pour `c`, placé par `place(picker)` ; la recherche est vidée. */
export function attachPicker(c: PickerClient, place: (picker: HTMLElement) => void): void {
  client = c;
  place($("emojiPicker"));
  $input("emojiSearch").value = "";
  showGroupOf(c.selected);
}

export function showPicker(show: boolean): void {
  $("emojiPicker").hidden = !show;
  $("tsEmojiPreview").setAttribute("aria-expanded", String(show));
  if (!show) return;
  renderRecent();
  renderGrid();
  void loadEmojiData().then(() => {
    if (pickerIsOpen()) renderGrid();
  });
}

/** Une fois la base chargée, la catégorie de l'emoji choisi (si la recherche est vide). */
export function refreshAfterLoad(emoji: string): void {
  if (!$input("emojiSearch").value) showGroupOf(emoji);
  if (pickerIsOpen()) renderGrid();
}

/** Surligne l'emoji choisi sans tout redessiner. */
export function markSelected(emoji: string): void {
  if (client) client.selected = emoji;
  document.querySelectorAll<HTMLElement>("#emojiPicker .emoji-opt").forEach((b) => b.classList.toggle("sel", b.dataset.emoji === emoji));
}

export function initEmojiPicker(): void {
  $("emojiCats").innerHTML = GROUPS.map(([g, e, name]) => `<button type="button" class="emoji-cat" data-group="${g}" role="tab" title="${name}" aria-label="${name}">${e}</button>`).join("");
  $("emojiCats").addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>(".emoji-cat");
    if (!b) return;
    group = +b.dataset.group!;
    $input("emojiSearch").value = "";
    renderGrid();
  });
  $("emojiSearch").addEventListener("input", renderGrid);
  $("emojiSearch").addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const first = $("emojiGrid").querySelector<HTMLElement>(".emoji-opt");
    if (first) client?.choose(first.dataset.emoji!);
  });
  for (const id of ["emojiGrid", "emojiRecent"]) {
    $(id).addEventListener("click", (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>(".emoji-opt");
      if (b) client?.choose(b.dataset.emoji!);
    });
  }
  $("tsEmojiAuto").addEventListener("click", () => {
    if (client) client.choose(client.auto());
  });
}
