/** Réglages : valeurs par défaut, lecture tolérante des anciennes données, modification. */
import type { AppState, Settings } from "./types.ts";
import { ACCENTS, CLOCK_STYLES, HARMONIES, ROUTINE_INSERTS, SOUNDS, STYLES, THEMES, TINTS, WARN_PERCENTS } from "./types.ts";
import { toMinutes } from "./time.ts";
import { produce } from "./util.ts";

export const DEFAULT_SETTINGS: Readonly<Settings> = Object.freeze({
  sound: true, autoStartNext: true, defaultMinutes: 25, theme: "auto", showDone: false,
  clockStyle: "ring", accent: "green", autoAdvance: false, routineInsert: "bottom", soundType: "chime",
  warnPercent: 0, style: "modern", harmony: "single", tint: "soft",
});

/** Noms d'anciennes valeurs. */
/** Anciennes couleurs d'accent. */
export const ACCENT_ALIASES: Record<string, Settings["accent"]> = { pink: "magenta" };
const SOUND_ALIASES: Record<string, Settings["soundType"]> = { gong: "bowl", beep: "harp" };

const oneOf = <T extends string | number>(values: readonly T[], v: unknown): v is T => values.includes(v as T);

/** Réglages lus depuis n'importe quelle version : chaque valeur inconnue reprend sa valeur par défaut. */
export function normalizeSettings(raw: unknown): Settings {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const bool = (k: keyof Settings) => (typeof r[k] === "boolean" ? (r[k] as boolean) : (DEFAULT_SETTINGS[k] as boolean));
  const warn = Number(r.warnPercent);
  return {
    sound: bool("sound"),
    autoStartNext: bool("autoStartNext"),
    defaultMinutes: toMinutes(r.defaultMinutes) ?? DEFAULT_SETTINGS.defaultMinutes,
    theme: oneOf(THEMES, r.theme) ? r.theme : DEFAULT_SETTINGS.theme,
    showDone: bool("showDone"),
    clockStyle: oneOf(CLOCK_STYLES, r.clockStyle) ? r.clockStyle : DEFAULT_SETTINGS.clockStyle,
    accent: oneOf(ACCENTS, r.accent) ? r.accent : ACCENT_ALIASES[String(r.accent)] || DEFAULT_SETTINGS.accent,
    harmony: oneOf(HARMONIES, r.harmony) ? r.harmony : DEFAULT_SETTINGS.harmony,
    autoAdvance: bool("autoAdvance"),
    routineInsert: oneOf(ROUTINE_INSERTS, r.routineInsert) ? r.routineInsert : DEFAULT_SETTINGS.routineInsert,
    soundType: oneOf(SOUNDS, r.soundType) ? r.soundType : SOUND_ALIASES[String(r.soundType)] || DEFAULT_SETTINGS.soundType,
    warnPercent: oneOf(WARN_PERCENTS, warn) ? warn : DEFAULT_SETTINGS.warnPercent,
    style: oneOf(STYLES, r.style) ? r.style : DEFAULT_SETTINGS.style,
    tint: oneOf(TINTS, r.tint) ? r.tint : DEFAULT_SETTINGS.tint,
  };
}

/** Change des réglages ; les valeurs invalides sont ignorées (les autres sont appliquées). */
export function updateSettings(state: AppState, patch: Partial<Record<keyof Settings, unknown>> = {}): AppState {
  return produce(state, (s) => {
    const cur = s.settings;
    for (const k of ["sound", "autoStartNext", "showDone", "autoAdvance"] as const) if (typeof patch[k] === "boolean") cur[k] = patch[k] as boolean;
    if ("defaultMinutes" in patch) {
      const m = toMinutes(patch.defaultMinutes);
      if (m !== null) cur.defaultMinutes = m;
    }
    if (oneOf(THEMES, patch.theme)) cur.theme = patch.theme;
    if (oneOf(CLOCK_STYLES, patch.clockStyle)) cur.clockStyle = patch.clockStyle;
    if (oneOf(ACCENTS, patch.accent)) cur.accent = patch.accent;
    if (oneOf(ROUTINE_INSERTS, patch.routineInsert)) cur.routineInsert = patch.routineInsert;
    if (oneOf(SOUNDS, patch.soundType)) cur.soundType = patch.soundType;
    if ("warnPercent" in patch && oneOf(WARN_PERCENTS, Number(patch.warnPercent))) cur.warnPercent = Number(patch.warnPercent) as Settings["warnPercent"];
    if (oneOf(STYLES, patch.style)) cur.style = patch.style;
    if (oneOf(HARMONIES, patch.harmony)) cur.harmony = patch.harmony;
    if (oneOf(TINTS, patch.tint)) cur.tint = patch.tint;
  });
}
