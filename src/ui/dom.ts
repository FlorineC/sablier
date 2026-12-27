/** Petits outils d'affichage communs à toutes les vues. */
import { fmtDuration } from "../domain/time.ts";

/** L'élément d'identifiant `id` (il existe toujours : index.html est fixe). */
export const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;
export const $input = (id: string) => $<HTMLInputElement>(id);

/** Texte sûr à insérer dans du HTML. */
export const esc = (s: unknown): string => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export const plural = (n: number, word: string): string => `${n} ${word}${n > 1 ? "s" : ""}`;

/** Temps passé lisible : « 42 s », « 25 min », « 1 h 05 ». */
export const fmtSpent = (sec: number): string => (sec < 60 ? `${Math.floor(sec)} s` : fmtDuration(Math.round(sec / 60)));

/** Change le texte seulement s'il a changé (le rendu tourne quatre fois par seconde). */
export const setText = (el: Element, txt: string): void => {
  if (el.textContent !== txt) el.textContent = txt;
};

/** Notes : texte échappé, adresses web transformées en liens (nouvel onglet). */
export function linkify(text: string): string {
  return esc(text).replace(/https?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]]/g, (u) => {
    const bare = u.replace(/^https?:\/\//, "");
    const label = bare.length > 34 ? bare.split("/")[0] + "/…" : bare; // adresse longue : le domaine suffit
    return `<a href="${u}" target="_blank" rel="noopener noreferrer" title="${u}">${label}</a>`;
  });
}

export function setNotes(el: HTMLElement, text: string | undefined): void {
  const key = text || "";
  if (el.dataset.key === key) return;
  el.dataset.key = key;
  el.innerHTML = key ? linkify(key) : "";
  el.hidden = !key;
}

/** Écran tactile (doigt) plutôt que souris. */
export const coarsePointer = (): boolean => !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
export const reduceMotion = (): boolean => !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

/** Au doigt, le « clic » qui suit un glisser tomberait sur ce qu'on vient d'ouvrir : on l'ignore. */
export function swallowNextClick(ms = 450): void {
  const swallow = (ev: Event) => {
    ev.stopPropagation();
    ev.preventDefault();
    window.removeEventListener("click", swallow, true);
  };
  window.addEventListener("click", swallow, true);
  setTimeout(() => window.removeEventListener("click", swallow, true), ms);
}
