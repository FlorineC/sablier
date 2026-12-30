/** Icônes vectorielles de l'interface (elles suivent la couleur du texte). */
import { esc } from "./dom.ts";

/** [tracé SVG, rempli ?, épaisseur du trait] */
const ICONS: Record<string, [d: string, fill?: boolean, strokeWidth?: number]> = {
  play: ["M7 4.8v14.4a1 1 0 0 0 1.5.86l11.6-7.2a1 1 0 0 0 0-1.72L8.5 3.94A1 1 0 0 0 7 4.8z", true],
  pause: ["M6.5 4h3.5v16H6.5zM14 4h3.5v16H14z", true],
  check: ["M4.5 12.5l5 5L19.5 7"],
  trash: ["M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"],
  later: ["M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z"],
  top: ["M5 4h14M12 20V9M7 13l5-5 5 5"],
  bottom: ["M5 20h14M12 4v11M7 11l5 5 5-5"],
  up: ["M12 19V5M6 11l6-6 6 6"],
  down: ["M12 5v14M6 13l6 6 6-6"],
  more: ["M5 12h.01M12 12h.01M19 12h.01", false, 3.2],
  grip: ["M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01", false, 3.2],
  focus: ["M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"],
  plus: ["M12 5v14M5 12h14"],
  x: ["M6 6l12 12M18 6L6 18"],
  chevL: ["M15 6l-6 6 6 6"],
  chevR: ["M9 6l6 6-6 6"],
  list: ["M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"],
  calendar: ["M4 6h16v14H4zM4 10.5h16M8.5 3v5M15.5 3v5M10 10.5V20"],
  done: ["M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM8 12.5l2.8 2.8L16 9.5"],
  repeat: ["M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3"],
  settings: ["M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1M15 4v4M9 10v4M17 16v4"],
  skip: ["M5 5l9 7-9 7zM19 5v14"],
  dup: ["M8 8h11v11H8zM5 16V5h11"],
  sound: ["M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7"],
  edit: ["M4 20h4L19 9l-4-4L4 16z"],
  reset: ["M3.5 12a8.5 8.5 0 1 0 2.6-6.1M3.5 4v4.5H8"],
  flag: ["M5 21V4M5 4h12l-2.5 4L17 12H5"],
};

export function icon(name: string): string {
  const [d, fill, sw] = ICONS[name] || ICONS.more;
  return `<svg class="ic${fill ? " fill" : ""}" viewBox="0 0 24 24" aria-hidden="true"${sw ? ` style="stroke-width:${sw}"` : ""}><path d="${d}"/></svg>`;
}

/** Les éléments `data-icon` de la page reçoivent leur icône. */
export function decorateStaticIcons(): void {
  document.querySelectorAll<HTMLElement>("[data-icon]").forEach((el) => el.insertAdjacentHTML("afterbegin", icon(el.dataset.icon!)));
}

/** Bouton icône + libellé, réécrit seulement s'il change. */
export function setButton(el: HTMLElement, name: string, label: string): void {
  const key = name + "|" + label;
  if (el.dataset.key === key) return;
  el.dataset.key = key;
  el.innerHTML = icon(name) + `<span>${esc(label)}</span>`;
  el.setAttribute("aria-label", label);
}
