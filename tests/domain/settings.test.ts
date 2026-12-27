/** Tests du domaine — Réglages, couleurs, style Jeu (H). */
import { spec, expect } from "../testkit.ts";
import * as C from "../../src/domain/index.ts";
import * as G from "../../src/ui/game-icons.ts";

spec("H1", "updateSettings valide chaque réglage", () => {
  let s = C.updateSettings(C.createState(), { sound: false, autoStartNext: false, defaultMinutes: "45", theme: "dark", showDone: true });
  expect(s.settings).toEqual({ ...C.DEFAULT_SETTINGS, sound: false, autoStartNext: false, defaultMinutes: 45, theme: "dark", showDone: true });
  s = C.updateSettings(s, { theme: "fluo", defaultMinutes: "x" });
  expect(s.settings.theme).toBe("dark");
  expect(s.settings.defaultMinutes).toBe(45);
});

spec("H1", "nouveaux réglages : valeurs par défaut et validation", () => {
  const d = C.createState().settings;
  expect([d.clockStyle, d.accent, d.autoAdvance, d.routineInsert]).toEqual(["ring", "green", false, "bottom"]);
  let s = C.updateSettings(C.createState(), { clockStyle: "pie", accent: "violet", autoAdvance: true, routineInsert: "top" });
  expect([s.settings.clockStyle, s.settings.accent, s.settings.autoAdvance, s.settings.routineInsert]).toEqual(["pie", "violet", true, "top"]);
  s = C.updateSettings(s, { clockStyle: "sablier", accent: "fluo", autoAdvance: "oui", routineInsert: "milieu" });
  expect([s.settings.clockStyle, s.settings.accent, s.settings.autoAdvance, s.settings.routineInsert]).toEqual(["pie", "violet", true, "top"]);
  const re = C.normalizeState({ settings: { clockStyle: "digital", accent: "nope" } }).settings;
  expect([re.clockStyle, re.accent]).toEqual(["digital", "green"]);
});

spec("H2", "liste des couleurs d'accentuation", () => {
  expect(C.ACCENTS).toEqual(["red", "vermillion", "orange", "amber", "yellow", "lime", "green", "teal", "cyan", "blue", "indigo", "purple", "violet", "magenta", "rose", "gray"]);
  expect(C.CLOCK_STYLES).toEqual(["ring", "pie", "digital"]);
});

spec("H3", "choix du son : défaut carillon, valeurs validées", () => {
  expect(C.SOUNDS).toEqual(["chime", "bell", "bowl", "marimba", "harp"]);
  expect(C.createState().settings.soundType).toBe("chime");
  let s = C.updateSettings(C.createState(), { soundType: "bowl" });
  expect(s.settings.soundType).toBe("bowl");
  s = C.updateSettings(s, { soundType: "klaxon" });
  expect(s.settings.soundType).toBe("bowl");
  expect(C.normalizeState({ settings: { soundType: "klaxon" } }).settings.soundType).toBe("chime");
});

spec("H3", "anciens sons convertis : gong → bol chantant, bip → harpe", () => {
  expect(C.normalizeState({ settings: { soundType: "gong" } }).settings.soundType).toBe("bowl");
  expect(C.normalizeState({ settings: { soundType: "beep" } }).settings.soundType).toBe("harp");
});

spec("H4", "style visuel : moderne par défaut, rétro ou néobrutaliste, valeur inconnue ignorée", () => {
  let s = C.createState();
  expect(s.settings.style).toBe("modern");
  s = C.updateSettings(s, { style: "brutal" });
  expect(s.settings.style).toBe("brutal");
  expect(C.updateSettings(s, { style: "baroque" }).settings.style).toBe("brutal");
  expect(C.normalizeState({ settings: { style: "skeuo" } }).settings.style).toBe("skeuo");
  expect(C.normalizeState({ settings: { style: "x" } }).settings.style).toBe("modern");
});

spec("H5", "16 couleurs Retroma et 9 harmonies ; l'ancien « rose » devient « magenta »", () => {
  expect(C.ACCENTS).toHaveLength(16);
  expect(C.HARMONIES).toHaveLength(9);
  expect(C.normalizeState({ settings: { accent: "pink" } }).settings.accent).toBe("magenta");
  expect(C.normalizeState({ settings: { accent: "teal", harmony: "triadic-flip" } }).settings.harmony).toBe("triadic-flip");
  expect(C.normalizeState({ settings: { harmony: "x" } }).settings.harmony).toBe("single");
  let s = C.updateSettings(C.createState(), { accent: "vermillion", harmony: "split" });
  expect([s.settings.accent, s.settings.harmony]).toEqual(["vermillion", "split"]);
  expect(C.updateSettings(s, { harmony: "nope" }).settings.harmony).toBe("split");
});

spec("H5", "harmonies : teintes des couleurs d'appoint (analogue ±30°, divisée 150/210°, triade 120/240°, inversées)", () => {
  const hue = (hex: string) => C.hexToOklch(hex).H;
  const d = (a: number, b: number) => Math.round((((a - b) % 360) + 360) % 360);
  const near = (x: number, want: number) => Math.min(Math.abs(x - want), 360 - Math.abs(x - want)) <= 8;
  for (const [h, w2, w3] of [["analogous", 330, 30], ["analogous-flip", 30, 330], ["split", 150, 210], ["split-flip", 210, 150], ["triadic", 120, 240], ["triadic-flip", 240, 120]] as Array<[string, number, number]>) {
    const p = C.palette("blue", h);
    expect([h, near(d(hue(p.accent2), hue(p.accent)), w2), near(d(hue(p.accent3), hue(p.accent)), w3)]).toEqual([h, true, true]);
  }
  const one = C.palette("blue", "single");
  expect([one.accent2, one.accent3]).toEqual([one.accent, one.accent]);
  const mono = C.palette("blue", "mono");
  expect(near(d(hue(mono.accent2), hue(mono.accent)), 0)).toBe(true);
  expect(mono.accent2 !== mono.accent).toBe(true);
  expect([C.palette("blue", "mono-flip").accent2, C.palette("blue", "mono-flip").accent3]).toEqual([mono.accent3, mono.accent2]);
});

spec("H5", "contraste AA garanti pour chaque couleur, harmonie et mode", () => {
  const bad: string[] = [];
  for (const a of C.ACCENTS) for (const h of C.HARMONIES) for (const dark of [false, true]) {
    const p = C.palette(a, h, dark);
    for (const k of ["accent", "accent2", "accent3"] as const) {
      const fg = p[k];
      const checks = dark ? [[fg, p.paper], [fg, p.face3], [fg, p.soft], [p.ink, p.accent]] : [[fg, "#ffffff"], [fg, p.paper], [fg, p.soft], [fg, p.face2], [p.ink, p.accent]];
      for (const [x, y] of checks) if (C.contrastRatio(x, y) < 4.5) bad.push(`${a}/${h}/${dark ? "sombre" : "clair"}/${k} ${x} sur ${y}`);
    }
    for (const k of ["pop", "pop2", "pop3"] as const) if (C.contrastRatio(p[k], "#111111") < (dark ? 4.5 : 7)) bad.push(`${a}/${h}/${dark ? "sombre" : "clair"}/${k} ${p[k]}`);
    if (C.contrastRatio(p.inkT, p.paper) < 7 || C.contrastRatio(p.mutedT, p.face) < 4.5) bad.push(`${a}/${dark} encre`);
  }
  expect(bad.slice(0, 5)).toEqual([]);
});

spec("H6", "intensité des couleurs : douces par défaut, vives au choix, mémorisée", () => {
  expect(C.createState().settings.tint).toBe("soft");
  expect(C.TINTS).toEqual(["soft", "vivid"]);
  expect(C.normalizeState({ settings: { tint: "vivid" } }).settings.tint).toBe("vivid");
  expect(C.normalizeState({ settings: { tint: "fluo" } }).settings.tint).toBe("soft");
  const s = C.updateSettings(C.createState(), { tint: "vivid" });
  expect(s.settings.tint).toBe("vivid");
  expect(C.updateSettings(s, { tint: "x" }).settings.tint).toBe("vivid");
});

spec("H6", "vives : fond nettement plus coloré (clarté des panneaux Retroma), textes toujours AA", () => {
  const ch = (hex: string) => C.hexToOklch(hex);
  const bad: string[] = [];
  for (const a of C.ACCENTS) for (const h of ["single", "triadic", "analogous-flip", "mono"]) for (const dark of [false, true]) {
    const soft = C.palette(a, h, dark), viv = C.palette(a, h, dark, "vivid");
    const tag = `${a}/${h}/${dark ? "sombre" : "clair"}`;
    if (a !== "gray") {
      if (!(ch(viv.rPrimary).C >= ch(soft.rPrimary).C * 1.3)) bad.push(`${tag} fond pas plus coloré : ${soft.rPrimary} → ${viv.rPrimary}`);
      if (!dark && !(ch(viv.rPrimary).L <= 0.83)) bad.push(`${tag} fond trop pâle : ${viv.rPrimary}`);
    }
    // textes posés sur le fond (résumé, titres) et sur les cartes
    for (const k of ["accent", "accent2", "accent3"] as const) for (const bg of [viv.rPrimary, viv.rPaper]) if (C.contrastRatio(viv[k], bg) < 4.5) bad.push(`${tag} ${k} ${viv[k]} sur ${bg}`);
    for (const [fg, bg] of [[viv.rInk, viv.rPrimary], [viv.rMuted, viv.rPrimary], [viv.rInk, viv.rPaper], [viv.rMuted, viv.rPaper]]) if (C.contrastRatio(fg, bg) < 4.5) bad.push(`${tag} encre ${fg} sur ${bg}`);
  }
  expect(bad.slice(0, 6)).toEqual([]);
  expect(C.palette("blue", "triadic", false, "soft")).toEqual(C.palette("blue", "triadic", false));
});

spec("H7", "style Jeu : accepté et mémorisé", () => {
  expect(C.STYLES).toEqual(["modern", "skeuo", "brutal", "game"]);
  expect(C.updateSettings(C.createState(), { style: "game" }).settings.style).toBe("game");
  expect(C.normalizeState({ settings: { style: "game" } }).settings.style).toBe("game");
});

spec("H7", "icônes du Jeu : une par emoji automatique, puis les mots du titre, puis la catégorie, sinon la punaise", () => {
  const missing = C.DICTIONARY_EMOJIS.filter((e) => G.gameIconFor(e, "") === G.DEFAULT_GAME_ICON);
  expect(missing).toEqual([]);
  expect(C.DICTIONARY_EMOJIS.length).toBeGreaterThan(35);
  expect([G.gameIconFor("📧", "x"), G.gameIconFor("🛒"), G.gameIconFor("🐰"), G.gameIconFor("⛽"), G.gameIconFor("🎬"), G.gameIconFor("📌")]).toEqual(["mail", "cart", "rabbit", "fuel", "clapper", "pin"]);
  expect(G.gameIconFor("✉️")).toBe(G.gameIconFor("✉"));
  expect(G.gameIconFor("🦄", "Nettoyer la cage d'Alvin")).toBe("rabbit");
  expect(G.gameIconFor("🦄", "Séance de Kiné")).toBe("health");
  expect(G.gameIconFor("🦒", "Girafe", ["🦒", "girafe", "animal girafe", 3])).toBe("paw");
  expect(G.gameIconFor("🥨", "Bretzel", ["🥨", "bretzel", "nourriture", 4])).toBe("plate");
  expect(G.gameIconFor("🦄", "Truc")).toBe("pin");
  // chaque icône citée existe, et chaque dessin n'utilise que les formes et classes de la famille
  for (const id of Object.keys(G.GAME_ICON_EMOJIS)) expect([id, id in G.GAME_ICONS]).toEqual([id, true]);
  const okClass = /^(f-[a-z]|ln|hl|ns|f-none)$/;
  for (const [id, svg] of Object.entries(G.GAME_ICONS)) {
    const tags = [...svg.matchAll(/<\/?([a-z]+)/g)].map((m) => m[1]);
    expect([id, tags.every((t) => ["path", "rect", "circle", "ellipse", "g"].includes(t))]).toEqual([id, true]);
    const classes = [...svg.matchAll(/class="([^"]+)"/g)].flatMap((m) => m[1].split(" "));
    expect([id, classes.every((c) => okClass.test(c))]).toEqual([id, true]);
    expect([id, (svg.match(/<g\b/g) || []).length === (svg.match(/<\/g>/g) || []).length]).toEqual([id, true]);
  }
  expect(Object.keys(G.GAME_ICONS).length).toBeGreaterThan(55);
  expect(G.gameIconSVG("mail").startsWith('<svg viewBox="0 0 48 48" aria-hidden="true"')).toBe(true);
});
