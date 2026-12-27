/**
 * Apparence : thème clair/sombre, couleurs (palette calculée pour l'accent et l'harmonie, injectée en
 * variables CSS), style visuel et ses polices.
 */
import type { Settings } from "../domain/types.ts";
import { palette } from "../domain/palette.ts";
import type { Palette } from "../domain/palette.ts";

export const ACCENT_NAMES: Record<string, string> = { red: "Rouge", vermillion: "Vermillon", orange: "Orange", amber: "Ambre", yellow: "Jaune", lime: "Citron vert", green: "Vert", teal: "Sarcelle", cyan: "Cyan", blue: "Bleu", indigo: "Indigo", purple: "Pourpre", violet: "Violet", magenta: "Magenta", rose: "Rose", gray: "Gris" };
export const HARMONY_NAMES: Record<string, string> = { single: "Unie", analogous: "Analogue", "analogous-flip": "Analogue inversée", split: "Divisée", "split-flip": "Divisée inversée", triadic: "Triade", "triadic-flip": "Triade inversée", mono: "Monochrome", "mono-flip": "Mono inversée" };

/** Polices des styles rétro, néobrutaliste et jeu, chargées seulement quand le style est choisi. */
const STYLE_FONTS: Record<string, string> = {
  skeuo: "https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&display=swap",
  brutal: "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;700&display=swap",
  game: "https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&display=swap",
};

let paletteStyle: HTMLStyleElement | null = null;
let paletteKey = "";

const cssVars = (p: Palette): string =>
  `--hue:${p.hue};--accent:${p.accent};--accent-soft:${p.soft};--accent-ink:${p.ink};--accent-pop:${p.pop};` +
  `--accent-2:${p.accent2};--accent-2-soft:${p.soft2};--accent-2-pop:${p.pop2};--accent-3:${p.accent3};--accent-3-soft:${p.soft3};--accent-3-pop:${p.pop3};` +
  `--paper:${p.paper};--paper-2:${p.paper2};--face:${p.face};--face-2:${p.face2};--face-3:${p.face3};--line:${p.line};--rule:${p.rule};--ink-t:${p.inkT};--muted-t:${p.mutedT};` +
  `--r-paper:${p.rPaper};--r-primary:${p.rPrimary};--r-active:${p.rActive};--r-desk:${p.rDesk};--r-frame:${p.rFrame};--r-outline:${p.rOutline};--r-shadow:${p.rShadow};--r-rule:${p.rRule};--r-ink:${p.rInk};--r-muted:${p.rMuted};`;

function applyPalette(accent: string, harmony: string, tint: string): void {
  const key = accent + "|" + harmony + "|" + tint;
  if (key === paletteKey) return;
  paletteKey = key;
  if (!paletteStyle) {
    paletteStyle = document.createElement("style");
    paletteStyle.id = "paletteVars";
    document.head.appendChild(paletteStyle);
  }
  const light = cssVars(palette(accent, harmony, false, tint)), dark = cssVars(palette(accent, harmony, true, tint));
  paletteStyle.textContent = `:root{${light}}:root[data-theme="dark"]{${dark}}@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){${dark}}}`;
}

function loadStyleFonts(style: string): void {
  const href = STYLE_FONTS[style];
  if (!href || document.querySelector(`link[data-style-font="${style}"]`)) return;
  const l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = href;
  l.dataset.styleFont = style;
  document.head.appendChild(l);
}

export function applyTheme(s: Settings): void {
  const root = document.documentElement;
  root.dataset.theme = s.theme;
  root.dataset.accent = s.accent;
  const tint = s.style === "skeuo" ? s.tint : "soft"; // couleurs vives : seulement pour le style Rétro
  applyPalette(s.accent, s.harmony, tint);
  root.dataset.style = s.style;
  root.dataset.tint = tint;
  loadStyleFonts(s.style);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", getComputedStyle(document.body).backgroundColor);
}
