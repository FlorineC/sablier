/**
 * Palettes de couleurs (OKLCH, comme le thème Obsidian Retroma).
 *
 * Toutes les couleurs de l'interface sont tirées de l'accent et de l'harmonie choisis, puis ajustées pour
 * garder un contraste AA (4,6:1) sur les fonds de chaque thème : rien n'est illisible, quelle que soit la teinte.
 */
import { ACCENT_HEX } from "./types.ts";
import { ACCENT_ALIASES } from "./settings.ts";

export interface Oklch {
  L: number;
  C: number;
  H: number;
}

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const linearRgb = (hex: string): [number, number, number] => {
  const n = parseInt(String(hex).replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((x) => toLinear(x / 255)) as [number, number, number];
};

export function hexToOklch(hex: string): Oklch {
  const [r, g, b] = linearRgb(hex);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L, C: Math.hypot(A, B), H: ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360 };
}

function oklchToLinear(L: number, C: number, H: number): number[] {
  const h = (H * Math.PI) / 180, A = C * Math.cos(h), B = C * Math.sin(h);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}
const inGamut = (rgb: number[]) => rgb.every((c) => c >= -1e-4 && c <= 1 + 1e-4);

/** OKLCH → « #rrggbb ». Hors de l'écran sRGB, on réduit la saturation (pas la clarté). */
export function oklchToHex(L: number, C: number, H: number): string {
  let rgb = oklchToLinear(L, C, H);
  if (!inGamut(rgb)) {
    let lo = 0, hi = C;
    for (let i = 0; i < 22; i++) {
      const mid = (lo + hi) / 2;
      if (inGamut(oklchToLinear(L, mid, H))) lo = mid;
      else hi = mid;
    }
    rgb = oklchToLinear(L, lo, H);
  }
  return "#" + rgb.map((c) => Math.round(Math.min(1, Math.max(0, toGamma(Math.min(1, Math.max(0, c))))) * 255).toString(16).padStart(2, "0")).join("");
}

/** Luminance relative (WCAG). */
export function luminance(hex: string): number {
  const [r, g, b] = linearRgb(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export const contrastRatio = (a: string, b: string): number => {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

/** Fonds de référence les plus défavorables : le plus foncé des fonds clairs, le plus clair des fonds sombres. */
const REF_LIGHT = 0.72, REF_DARK = 0.065, AA = 4.6;
/** Rétro vif : le fond clair le plus soutenu est le bureau (L 0,8 → luminance ≈ 0,5). */
const REF_LIGHT_VIVID = 0.5;

/** La couleur la plus proche de (L, C, H) qui reste lisible (AA) sur les fonds du thème. */
function readable(L: number, C: number, H: number, dark: boolean, refLight = REF_LIGHT): string {
  for (let i = 0; i < 60; i++) {
    const hex = oklchToHex(L, C, H), y = luminance(hex);
    if (dark ? (y + 0.05) / (REF_DARK + 0.05) >= AA : (refLight + 0.05) / (y + 0.05) >= AA) return hex;
    L = Math.min(0.99, Math.max(0.05, L + (dark ? 0.01 : -0.01)));
  }
  return oklchToHex(L, C, H);
}

/** Teinte HSL (0–359) d'une couleur, pour les fonds en hsl(var(--hue) …). */
export function hslHue(hex: string): number {
  const n = parseInt(hex.slice(1), 16), r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), d = mx - Math.min(r, g, b);
  if (!d) return 0;
  const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return Math.round((h * 60 + 360) % 360);
}

export interface RetroColors {
  rPaper: string; rPrimary: string; rActive: string; rDesk: string; rFrame: string;
  rOutline: string; rShadow: string; rRule: string; rInk: string; rMuted: string;
}

/** Fonds et reliefs du style Rétro, tirés de l'accent (comme le thème de base de Retroma). */
function retroColors(base: Oklch, dark: boolean, vivid = false): RetroColors {
  const H = base.H;
  if (vivid) {
    // Vives : comme les panneaux de Retroma (L 0,8 en clair), saturation × 0,45 ; en sombre, des fonds colorés profonds
    const c = base.C < 0.04 ? 0.012 : base.C * (dark ? 0.5 : 0.45);
    const t = (L: number, k = 1) => oklchToHex(L, c * k, H);
    return dark
      ? { rPaper: t(0.29), rPrimary: t(0.23), rActive: t(0.17), rDesk: t(0.17), rFrame: t(0.4), rOutline: t(0.62), rShadow: t(0.08), rRule: t(0.36), rInk: t(0.96, 0.3), rMuted: t(0.84, 0.5) }
      : { rPaper: t(0.965), rPrimary: t(0.8), rActive: t(0.72), rDesk: t(0.7), rFrame: t(0.7), rOutline: t(0.24), rShadow: t(0.38), rRule: t(0.74), rInk: t(0.2, 0.6), rMuted: t(0.32, 0.7) };
  }
  const c = base.C < 0.04 ? 0.01 : base.C * (dark ? 0.22 : 0.32);
  const t = (L: number, k = 1) => oklchToHex(L, c * k, H);
  return dark
    ? { rPaper: t(0.2), rPrimary: t(0.16), rActive: t(0.12), rDesk: t(0.12), rFrame: t(0.34), rOutline: t(0.58), rShadow: t(0.08), rRule: t(0.3), rInk: t(0.95, 0.3), rMuted: t(0.8, 0.5) }
    : { rPaper: t(0.985), rPrimary: t(0.93), rActive: t(0.86), rDesk: t(0.8), rFrame: t(0.8), rOutline: t(0.24), rShadow: t(0.4), rRule: t(0.86), rInk: t(0.22, 0.5), rMuted: t(0.34, 0.6) };
}

const ROTATIONS: Record<string, [number, number]> = { analogous: [330, 30], split: [150, 210], triadic: [120, 240] };

export interface Palette extends RetroColors {
  accent: string; soft: string; pop: string; ink: string;
  accent2: string; soft2: string; pop2: string;
  accent3: string; soft3: string; pop3: string;
  paper: string; paper2: string; face: string; face2: string; face3: string;
  line: string; rule: string; inkT: string; mutedT: string;
  hue: number;
}

/**
 * Palette complète pour un accent, une harmonie et un mode (clair / sombre).
 * `tint` « vivid » : fonds du Rétro plus colorés ; les couleurs de texte sont alors assombries pour ce fond.
 */
export function palette(accent: string, harmony = "single", dark = false, tint = "soft"): Palette {
  const hex = (ACCENT_HEX as Record<string, string>)[accent] || ACCENT_HEX[ACCENT_ALIASES[accent]] || ACCENT_HEX.green;
  const base = hexToOklch(hex);
  const H = base.H, gray = base.C < 0.04, vivid = tint === "vivid";
  // couleurs vives (néobrutaliste) : L ≈ 0,70–0,88, bien saturées ; plus profondes en sombre pour ne pas éblouir
  const C0 = gray ? 0.012 : 0.135, Cs = gray ? 0.008 : 0.05, Cp = gray ? 0.02 : dark ? 0.13 : 0.17, Ct = gray ? 0.004 : 0.028;
  const kind = String(harmony || "single").replace("-flip", ""), flip = /-flip$/.test(harmony || "");
  // [décalage de teinte, facteur de saturation, décalage de clarté] des deux couleurs d'appoint
  type Shift = [number, number, number];
  let extra: [Shift, Shift] = [[0, 1, 0], [0, 1, 0]];
  if (ROTATIONS[kind]) extra = [[ROTATIONS[kind][0], 1, 0], [ROTATIONS[kind][1], 1, 0]];
  if (kind === "mono") extra = [[0, 0.75, dark ? 0.08 : -0.1], [0, 0.4, dark ? -0.03 : 0.02]];
  if (flip) extra = [extra[1], extra[0]];
  const tone = ([dh, kc, dl]: Shift) => {
    const h = (H + dh) % 360;
    const yellowish = h > 75 && h < 135; // jaunes et verts-jaunes : plus clairs pour rester éclatants
    return {
      fg: readable((dark ? 0.8 : 0.52) + dl, C0 * kc, h, dark, vivid ? REF_LIGHT_VIVID : REF_LIGHT),
      soft: oklchToHex(dark ? 0.31 : 0.925, Cs * Math.max(kc, 0.6), h),
      pop: oklchToHex((dark ? 0.66 : 0.76) + (yellowish ? (dark ? 0.08 : 0.1) : 0), Cp * kc, h),
    };
  };
  const a1 = tone([0, 1, 0]), a2 = tone(extra[0]), a3 = tone(extra[1]);
  const t = (L: number, k = 1) => oklchToHex(L, Ct * k, H);
  return {
    accent: a1.fg, soft: a1.soft, pop: a1.pop, ink: dark ? "#101114" : "#ffffff",
    accent2: a2.fg, soft2: a2.soft, pop2: a2.pop, accent3: a3.fg, soft3: a3.soft, pop3: a3.pop,
    // teintes neutres (papier, faces, traits) penchées vers l'accent
    paper: dark ? t(0.17) : t(0.945, 1.1), paper2: dark ? t(0.14) : t(0.9, 1.3),
    face: dark ? t(0.225) : t(0.99, 0.4), face2: dark ? t(0.27) : t(0.94, 0.9), face3: dark ? t(0.33) : t(0.875, 1.2),
    line: dark ? t(0.07, 0.6) : t(0.27, 0.9), rule: dark ? t(0.38) : t(0.8, 1.1),
    inkT: dark ? t(0.94, 0.4) : t(0.22, 0.8), mutedT: dark ? t(0.8, 0.5) : t(0.38, 0.8),
    hue: hslHue(a1.fg),
    ...retroColors(base, dark, vivid),
  };
}
