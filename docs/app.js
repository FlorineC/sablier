// src/domain/types.ts
var SOURCE_KINDS = ["routine", "clickup", "cinepride", "goal", "calendar", "manual"];
var THEMES = ["auto", "light", "dark"];
var CLOCK_STYLES = ["ring", "pie", "digital"];
var SOUNDS = ["chime", "bell", "bowl", "marimba", "harp"];
var ROUTINE_INSERTS = ["bottom", "top"];
var STYLES = ["modern", "skeuo", "brutal", "game"];
var TINTS = ["soft", "vivid"];
var WARN_PERCENTS = [0, 10, 20, 25, 33, 50];
var ACCENT_HEX = {
  red: "#d32f2f",
  vermillion: "#ff5722",
  orange: "#ff9800",
  amber: "#ffb300",
  yellow: "#ffeb3b",
  lime: "#8bc34a",
  green: "#4caf50",
  teal: "#009688",
  cyan: "#00bcd4",
  blue: "#2196f3",
  indigo: "#3f51b5",
  purple: "#673ab7",
  violet: "#9c27b0",
  magenta: "#e91e63",
  rose: "#f48fb1",
  gray: "#79777e"
};
var ACCENTS = Object.keys(ACCENT_HEX);
var HARMONIES = ["single", "analogous", "analogous-flip", "split", "split-flip", "triadic", "triadic-flip", "mono", "mono-flip"];
var MIN_MINUTES = 1;
var MAX_MINUTES = 600;
var NOTES_MAX = 1e3;
var HISTORY_MAX = 30;
var MAIN_LIST_ID = "main";
var MAIN_LIST_NAME = "Ma liste";

// src/domain/util.ts
function newId() {
  return Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 5);
}
var clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
var pad2 = (n) => String(n).padStart(2, "0");
var deepCopy = (value) => JSON.parse(JSON.stringify(value));
function produce(value, change) {
  const draft3 = deepCopy(value);
  change(draft3);
  return draft3;
}
function sameData(a, b) {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) {
    const y2 = b;
    return a.length === y2.length && a.every((v, i) => sameData(v, y2[i]));
  }
  const x = a, y = b;
  const keys = (o) => Object.keys(o).filter((k) => o[k] !== void 0);
  const kx = keys(x), ky = keys(y);
  return kx.length === ky.length && kx.every((k) => sameData(x[k], y[k]));
}
var isFiniteNumber = (v) => typeof v === "number" && Number.isFinite(v);
function normalizeText(str) {
  return String(str ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’]/g, "'");
}
var isIsoDate = (v) => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);
function hashId(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 1 || 1;
}

// src/domain/time.ts
function parseDuration(input) {
  const str = String(input ?? "").trim().toLowerCase().replace(",", ".");
  if (!str) return null;
  let m = str.match(/^(\d+(?:\.\d+)?)\s*h(?:\s*(\d+)\s*(?:m|mn|min|mins|minutes?)?)?$/);
  if (m) return Math.round(parseFloat(m[1]) * 60 + (m[2] ? parseInt(m[2], 10) : 0));
  m = str.match(/^(\d+)\s*(?:m|mn|min|mins|minutes?|')?$/);
  if (m) return parseInt(m[1], 10);
  return null;
}
var TRAILING_DURATION = /\s+(\d+(?:[.,]\d+)?\s*h(?:\s*\d+\s*(?:m|mn|min|mins|minutes?)?)?|\d+\s*(?:m|mn|min|mins|minutes?|')|\d+)$/i;
function parseQuickAdd(text) {
  const raw = String(text ?? "").trim();
  const m = raw.match(TRAILING_DURATION);
  if (m && m.index !== void 0) {
    const title = raw.slice(0, m.index).trim();
    const minutes = parseDuration(m[1]);
    if (title && minutes !== null) return { title, minutes };
  }
  return { title: raw, minutes: null };
}
function parseClock(input) {
  const str = String(input ?? "").trim();
  if (!str) return null;
  const parts = str.split(/\s*[:.,\s]\s*/).filter((x) => x !== "");
  if (!parts.length || parts.length > 3 || parts.some((x) => !/^\d+$/.test(x))) return null;
  const n = parts.map(Number);
  let sec;
  if (n.length === 1) sec = n[0] * 60;
  else if (n.length === 2) {
    if (n[1] > 59) return null;
    sec = n[0] * 60 + n[1];
  } else {
    if (n[1] > 59 || n[2] > 59) return null;
    sec = n[0] * 3600 + n[1] * 60 + n[2];
  }
  return sec > 0 ? sec : null;
}
function parseDurationInput(input) {
  const str = String(input ?? "").trim();
  if (!str) return null;
  const clock = parseClock(str);
  if (clock !== null) return clock;
  const minutes = parseDuration(str);
  return minutes !== null ? Math.round(minutes * 60) : null;
}
function toMinutes(v) {
  const n = typeof v === "number" ? v : parseInt(String(v ?? "").trim(), 10);
  if (!Number.isFinite(n)) return null;
  return clamp(Math.round(n), MIN_MINUTES, MAX_MINUTES);
}
function toStoredMinutes(v) {
  if (typeof v !== "number" || !Number.isFinite(v)) return toMinutes(v);
  if (v <= 0) return MIN_MINUTES;
  return clamp(Math.round(v * 1e4) / 1e4, 1 / 60, MAX_MINUTES);
}
var minutesFromSec = (sec) => clamp(Math.round(sec / 60 * 1e4) / 1e4, 1 / 60, MAX_MINUTES);
function fmtTimer(totalSec) {
  const neg = totalSec < 0;
  let v = Math.abs(Math.round(totalSec));
  const h = Math.floor(v / 3600);
  v -= h * 3600;
  const m = Math.floor(v / 60), sec = v % 60;
  const body = h ? `${pad2(h)}:${pad2(m)}:${pad2(sec)}` : `${pad2(m)}:${pad2(sec)}`;
  return neg ? "+" + body : body;
}
function fmtDuration(minutes) {
  const m = Math.max(0, Math.round(minutes));
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60), r = m % 60;
  return r ? `${h} h ${pad2(r)}` : `${h} h`;
}
function fmtClock(ms) {
  const d = new Date(ms);
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}
function normalizeHHMM(v) {
  const m = String(v ?? "").trim().match(/^(\d{1,2}):(\d{2})$/);
  return m && +m[1] < 24 && +m[2] < 60 ? `${pad2(+m[1])}:${m[2]}` : null;
}
function timeOfDayToMs(now2, hhmm) {
  const m = String(hhmm ?? "").trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m || +m[1] > 23 || +m[2] > 59) return null;
  const d = new Date(now2);
  d.setHours(+m[1], +m[2], 0, 0);
  return d.getTime();
}
function nextTimeOfDay(now2, hhmm) {
  const ms = timeOfDayToMs(now2, hhmm);
  if (ms === null) return null;
  return ms <= now2 ? ms + 24 * 3600 * 1e3 : ms;
}
var roundUpTo5Min = (ms) => Math.ceil(ms / 3e5) * 3e5;
var shownSec = (x) => Math.ceil(x - 1e-6);
var sameDayLocal = (a, b) => {
  const x = new Date(a), y = new Date(b);
  return x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate();
};

// src/domain/emoji.ts
var DEFAULT_EMOJI = "\u{1F4CC}";
var LEGACY_DEFAULT_EMOJI = "\u{1F9E0}";
var DICTIONARY = [
  [["email", "mail", "mails", "courriel", "inbox", "boite mail"], "\u{1F4E7}"],
  [["reunion", "meeting", "point equipe", "point d'equipe", "daily", "standup", "retro"], "\u{1F5D3}\uFE0F"],
  [["telephone", "coup de fil", "appel"], "\u{1F4DE}"],
  [["visio", "zoom", "teams", "meet"], "\u{1F4F9}"],
  [["presentation", "slide", "slides", "pitch", "deck"], "\u{1F4CA}"],
  [["code", "coder", "dev", "developpement", "bug", "debug", "refacto", "refactor", "review", "revue de code", "deploy", "pr "], "\u{1F4BB}"],
  [["design", "maquette", "figma", "ui", "ux"], "\u{1F3A8}"],
  [["ecrire", "redaction", "rediger", "rapport", "compte rendu", "compte-rendu", "doc", "documentation", "article de blog"], "\u{1F4DD}"],
  [["lire", "lecture", "livre", "article", "veille"], "\u{1F4D6}"],
  [["projet", "planifier", "planning", "roadmap", "organiser", "prioriser"], "\u{1F5C2}\uFE0F"],
  [["facture", "impot", "impots", "comptabilite", "budget", "banque", "finance", "compta", "virement"], "\u{1F9FE}"],
  [["administratif", "admin", "papier", "papiers", "dossier", "formulaire", "syndic", "assurance", "copro"], "\u{1F4C1}"],
  [["formation", "cours", "apprendre", "apprentissage", "etudier", "revision", "reviser", "certif", "certification"], "\u{1F393}"],
  [["menage", "nettoyer", "nettoyage", "rangement", "ranger", "aspirateur", "vaisselle"], "\u{1F9F9}"],
  [["linge", "lessive", "repassage", "machine"], "\u{1F9FA}"],
  [["cuisine", "cuisiner", "repas", "recette", "diner", "dejeuner", "manger", "eplucher", "legumes", "cuire", "riz", "pates", "four"], "\u{1F373}"],
  [["courses", "supermarche", "epicerie"], "\u{1F6D2}"],
  [["jardin", "plante", "plantes", "arrosage", "arroser"], "\u{1F331}"],
  [["reparation", "reparer", "bricolage", "bricoler", "travaux"], "\u{1F527}"],
  [["animal", "chat", "chats", "chien", "veterinaire", "litiere"], "\u{1F43E}"],
  [["famille", "enfant", "enfants", "parents"], "\u{1F46A}"],
  [["sport", "gym", "muscu", "musculation", "course a pied", "running", "entrainement", "salle"], "\u{1F3CB}\uFE0F"],
  [["yoga", "meditation", "mediter", "respiration", "relaxation", "etirements"], "\u{1F9D8}"],
  [["medecin", "docteur", "dentiste", "pharmacie", "ordonnance", "kine"], "\u{1FA7A}"],
  [["dormir", "sieste", "repos", "sommeil"], "\u{1F634}"],
  [["pause", "detente", "break", "cafe"], "\u2615"],
  [["marche", "promenade", "balade"], "\u{1F6B6}"],
  [["voyage", "vacances", "avion", "valise", "billet"], "\u2708\uFE0F"],
  [["voiture", "conduire", "essence", "garage", "recharge"], "\u{1F697}"],
  [["train", "transport", "tram", "bus"], "\u{1F686}"],
  [["cadeau", "anniversaire", "fete"], "\u{1F381}"],
  [["guitare"], "\u{1F3B8}"],
  [["musique", "piano", "instrument", "repetition", "solfege"], "\u{1F3B9}"],
  [["appeler", "contacter", "relancer", "rappeler"], "\u260E\uFE0F"],
  [["envoyer", "colis", "poste", "livraison"], "\u{1F4E6}"],
  [["achat", "acheter", "commander", "commande"], "\u{1F6CD}\uFE0F"],
  [["trier", "tri"], "\u{1F5C3}\uFE0F"],
  [["echecs", "echec"], "\u265F\uFE0F"],
  [["drag", "maquillage", "costume", "perruque"], "\u{1F484}"]
];
var DICTIONARY_EMOJIS = [...new Set(DICTIONARY.map(([, e]) => e))];
var escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
var PREFIX_STEMS = /* @__PURE__ */ new Set(["appel", "admin", "copro", "muscu", "retro", "kine", "visio", "doc", "impot", "debug", "devel"]);
var COMPILED = DICTIONARY.flatMap(
  ([keywords, emoji]) => keywords.map((kw) => {
    const n = normalizeText(kw);
    const tail = n.length >= 6 || PREFIX_STEMS.has(n) ? "" : "(s|x)?($|[^a-z0-9])";
    return { len: n.length, emoji, re: new RegExp("(^|[^a-z0-9])" + escapeRe(n) + tail) };
  })
);
var emojiIndex = null;
var STOP_WORDS = new Set(
  "les des une un le la de du et en au aux pour par sur avec dans mon ma mes ton ta tes son sa ses notre nos votre vos leur leurs ce cet cette ces qui que quoi faire fait refaire aller passer prendre mettre voir petit petite grand grande gros bien tout tous toute toutes tache taches chose choses truc trucs the and for with".split(" ")
);
function registerEmojiData(data2) {
  emojiIndex = Array.isArray(data2) ? data2.filter((r) => Array.isArray(r) && r[3] !== 9).map((r) => ({
    emoji: r[0],
    label: normalizeText(r[1]).replace(/[^a-z0-9' ]+/g, " ").trim(),
    labelWords: normalizeText(r[1]).split(/[^a-z0-9]+/).filter(Boolean),
    tagWords: normalizeText(r[2]).split(/[^a-z0-9]+/).filter(Boolean)
  })) : null;
}
var singular = (w) => w.length > 4 && /[sx]$/.test(w) ? w.slice(0, -1) : w;
function searchIndex(norm) {
  if (!emojiIndex) return null;
  const words2 = [...new Set(norm.split(/[^a-z0-9]+/).filter((w) => w.length >= 3 && !STOP_WORDS.has(w) && !/^\d+$/.test(w)))];
  let best = null;
  for (const word of words2) {
    const forms = [.../* @__PURE__ */ new Set([word, singular(word)])];
    for (const row2 of emojiIndex) {
      let score = 99;
      for (const w of forms) {
        const eq = (x) => x === w || singular(x) === w;
        if (row2.label === w) score = Math.min(score, 0);
        else if (row2.labelWords.some(eq)) score = Math.min(score, 1 + row2.labelWords.length * 0.01);
        else if (row2.tagWords.some(eq)) score = Math.min(score, 2);
        else if (w.length >= 5 && row2.labelWords.some((x) => x.startsWith(w))) score = Math.min(score, 3);
        else if (w.length >= 5 && row2.tagWords.some((x) => x.startsWith(w))) score = Math.min(score, 4);
      }
      if (score < 99 && (!best || score < best.score || score === best.score && word.length > best.len)) best = { score, len: word.length, emoji: row2.emoji };
    }
  }
  return best ? best.emoji : null;
}
function suggestEmoji(title) {
  const norm = normalizeText(title);
  if (!norm.trim()) return DEFAULT_EMOJI;
  let best = null;
  for (const k of COMPILED) if (k.re.test(norm) && (!best || k.len > best.len)) best = k;
  if (best) return best.emoji;
  return searchIndex(norm) || DEFAULT_EMOJI;
}
var titleKey = (t) => normalizeText(t).replace(/\([^)]*\)/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
function personalEmoji(state2, title) {
  const key = titleKey(title);
  if (!key || !state2) return null;
  for (const r of state2.routines || []) for (const it of r.items || []) if (it.emoji && titleKey(it.title) === key) return it.emoji;
  return null;
}
var emojiFor = (state2, title) => personalEmoji(state2, title) || suggestEmoji(title);
var migrateEmoji = (emoji, title) => emoji === LEGACY_DEFAULT_EMOJI ? suggestEmoji(title) : emoji;
function searchEmoji(data2, query) {
  const q = normalizeText(query).trim();
  if (!q) return data2.slice();
  const scored = [];
  data2.forEach((row2, i) => {
    const label = normalizeText(row2[1]), tags = normalizeText(row2[2]);
    const words2 = label.split(/\s+/), tagWords = tags.split(/\s+/);
    let score = -1;
    if (label === q) score = 0;
    else if (label.startsWith(q)) score = 1;
    else if (words2.some((w) => w.startsWith(q))) score = 2;
    else if (tagWords.some((w) => w.startsWith(q))) score = 3;
    else if (label.includes(q) || tags.includes(q)) score = 4;
    if (score >= 0) scored.push([score, i, row2]);
  });
  return scored.sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]);
}

// src/domain/settings.ts
var DEFAULT_SETTINGS = Object.freeze({
  sound: true,
  autoStartNext: true,
  defaultMinutes: 25,
  theme: "auto",
  showDone: false,
  clockStyle: "ring",
  accent: "green",
  autoAdvance: false,
  routineInsert: "bottom",
  soundType: "chime",
  warnPercent: 0,
  style: "modern",
  harmony: "single",
  tint: "soft"
});
var ACCENT_ALIASES = { pink: "magenta" };
var SOUND_ALIASES = { gong: "bowl", beep: "harp" };
var oneOf = (values, v) => values.includes(v);
function normalizeSettings(raw) {
  const r = raw && typeof raw === "object" ? raw : {};
  const bool = (k) => typeof r[k] === "boolean" ? r[k] : DEFAULT_SETTINGS[k];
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
    tint: oneOf(TINTS, r.tint) ? r.tint : DEFAULT_SETTINGS.tint
  };
}
function updateSettings(state2, patch = {}) {
  return produce(state2, (s) => {
    const cur2 = s.settings;
    for (const k of ["sound", "autoStartNext", "showDone", "autoAdvance"]) if (typeof patch[k] === "boolean") cur2[k] = patch[k];
    if ("defaultMinutes" in patch) {
      const m = toMinutes(patch.defaultMinutes);
      if (m !== null) cur2.defaultMinutes = m;
    }
    if (oneOf(THEMES, patch.theme)) cur2.theme = patch.theme;
    if (oneOf(CLOCK_STYLES, patch.clockStyle)) cur2.clockStyle = patch.clockStyle;
    if (oneOf(ACCENTS, patch.accent)) cur2.accent = patch.accent;
    if (oneOf(ROUTINE_INSERTS, patch.routineInsert)) cur2.routineInsert = patch.routineInsert;
    if (oneOf(SOUNDS, patch.soundType)) cur2.soundType = patch.soundType;
    if ("warnPercent" in patch && oneOf(WARN_PERCENTS, Number(patch.warnPercent))) cur2.warnPercent = Number(patch.warnPercent);
    if (oneOf(STYLES, patch.style)) cur2.style = patch.style;
    if (oneOf(HARMONIES, patch.harmony)) cur2.harmony = patch.harmony;
    if (oneOf(TINTS, patch.tint)) cur2.tint = patch.tint;
  });
}

// src/domain/state.ts
function newList(id, name) {
  return { id, name, tasks: [], active: null, alertedTaskId: null };
}
function createState() {
  return {
    version: 3,
    lists: [newList(MAIN_LIST_ID, MAIN_LIST_NAME)],
    currentListId: MAIN_LIST_ID,
    later: [],
    done: [],
    trash: [],
    requests: [],
    routines: [],
    settings: { ...DEFAULT_SETTINGS },
    updatedAtMs: 0,
    history: [],
    writer: null
  };
}
function getList(state2, listId) {
  return state2.lists.find((l) => l.id === listId) || null;
}
function currentList(state2) {
  return getList(state2, state2.currentListId) || state2.lists[0];
}
function locateTask(state2, taskId2) {
  for (const list of state2.lists) {
    const index = list.tasks.findIndex((t) => t.id === taskId2);
    if (index >= 0) return { list, index, task: list.tasks[index] };
  }
  return null;
}

// src/domain/running.ts
var plannedSec = (t) => Math.round(t.minutes * 60);
var isListRunning = (list) => !!list && !!list.active && list.active.startedAtMs !== null && list.active.startedAtMs !== void 0;
function runningMs(list, taskId2, now2) {
  return list.active && list.active.taskId === taskId2 && isListRunning(list) ? Math.max(0, now2 - list.active.startedAtMs) : 0;
}
var toMs = (sec) => Math.round(sec * 1e3) / 1e3;
function bankRunningTime(list, now2) {
  if (!isListRunning(list)) return;
  const t = list.tasks.find((x) => x.id === list.active.taskId);
  if (t) t.spentSec = toMs(t.spentSec + runningMs(list, t.id, now2) / 1e3);
  list.active.startedAtMs = null;
}
var isRunning = (state2, listId) => isListRunning(getList(state2, listId));
function activeTask(state2, listId) {
  const l = getList(state2, listId);
  return l && l.active ? l.tasks.find((t) => t.id === l.active.taskId) || null : null;
}
function nextTask(state2, listId) {
  const l = getList(state2, listId);
  return l && l.active ? l.tasks[1] || null : null;
}
var activeLists = (state2) => state2.lists.filter((l) => l.active);
var headTask = (list) => list.active ? list.tasks.find((x) => x.id === list.active.taskId) : list.tasks[0];
function elapsedSec(state2, taskId2, now2) {
  const loc = locateTask(state2, taskId2);
  return loc ? Math.floor((Math.round(loc.task.spentSec * 1e3) + runningMs(loc.list, taskId2, now2)) / 1e3) : 0;
}
function preciseElapsedSec(state2, taskId2, now2) {
  const loc = locateTask(state2, taskId2);
  return loc ? loc.task.spentSec + runningMs(loc.list, taskId2, now2) / 1e3 : 0;
}
function remainingSec(state2, taskId2, now2) {
  const loc = locateTask(state2, taskId2);
  return loc ? plannedSec(loc.task) - elapsedSec(state2, taskId2, now2) : 0;
}

// src/domain/history.ts
var TRASH_MAX = 2e3;
var TRASH_DAYS = 90;
var REQUESTS_MAX = 50;
function logRemoval(s, list, task, now2, how) {
  const { finishByMs: _milestone, lockedBudgetSec: _lock, ...t } = task;
  const entry = { ...t, deletedAtMs: now2, how, listId: list.id, listName: list.name, ...list.date ? { date: list.date } : {} };
  const limit = now2 - TRASH_DAYS * 864e5;
  s.trash = [entry, ...(s.trash || []).filter((x) => x.deletedAtMs >= limit)].slice(0, TRASH_MAX);
}
var DAY = 864e5;
var DONE_DAYS = 120;
var HISTORY_NOTES_DAYS = 14;
var DOC_BUDGET_BYTES = 7e5;
var byteLength = (x) => new TextEncoder().encode(JSON.stringify(x)).length;
function compactHistory(state2, now2) {
  const doneLimit = now2 - DONE_DAYS * DAY, notesLimit = now2 - HISTORY_NOTES_DAYS * DAY;
  let changed = false;
  const strip = (t, at) => {
    if (t.notes === void 0 || at >= notesLimit) return t;
    changed = true;
    const { notes: _notes, ...rest } = t;
    return rest;
  };
  let done = state2.done.filter((t) => !(t.completedAtMs < doneLimit)).map((t) => strip(t, t.completedAtMs));
  let trash = (state2.trash || []).map((t) => strip(t, t.deletedAtMs));
  if (done.length !== state2.done.length) changed = true;
  let excess = byteLength({ ...state2, done, trash }) - DOC_BUDGET_BYTES;
  if (excess > 0) {
    const entries = [
      ...done.map((t) => ({ at: t.completedAtMs, item: t })),
      ...trash.map((t) => ({ at: t.deletedAtMs, item: t }))
    ].sort((x, y) => x.at - y.at);
    const dropped = /* @__PURE__ */ new Set();
    for (const e of entries) {
      if (excess <= 0) break;
      dropped.add(e.item);
      excess -= byteLength(e.item) + 1;
    }
    done = done.filter((t) => !dropped.has(t));
    trash = trash.filter((t) => !dropped.has(t));
    changed = true;
  }
  return changed ? { ...state2, done, trash } : state2;
}
function doneEntry(task, list, now2) {
  const { finishByMs: _milestone, lockedBudgetSec: _lock, ...rest } = task;
  return { ...rest, completedAtMs: now2, listId: list.id, listName: list.name, ...list.date ? { date: list.date } : {} };
}
function doneStats(state2) {
  return {
    count: state2.done.length,
    spentSec: state2.done.reduce((a, t) => a + t.spentSec, 0),
    estimatedSec: state2.done.reduce((a, t) => a + t.minutes * 60, 0)
  };
}
function reopenDone(state2, id, fallbackListId) {
  const idx = state2.done.findIndex((t) => t.id === id);
  if (idx < 0) return state2;
  return produce(state2, (s) => {
    const [{ completedAtMs: _c, listId, listName: _n, date: _d, ...task }] = s.done.splice(idx, 1);
    const target = getList(s, listId) || getList(s, fallbackListId) || s.lists[0];
    target.tasks.push(task);
  });
}
function clearDone(state2) {
  if (!state2.done.length) return state2;
  return produce(state2, (s) => {
    s.done = [];
  });
}
var doneForList = (state2, listId) => state2.done.filter((d) => d.listId === listId);
function isListCleared(state2, listId) {
  const l = getList(state2, listId);
  return !!l && l.tasks.length === 0 && state2.done.some((d) => d.listId === listId);
}

// src/domain/schedule.ts
var rendezVousMs = (l, i) => {
  const ms = l.tasks[i].plannedStartMs;
  return i > 0 && isFiniteNumber(ms) ? ms : null;
};
var hasDeadlines = (l) => !!l && (isFiniteNumber(l.finishByMs) || l.tasks.some((t, i) => isFiniteNumber(t.finishByMs) || rendezVousMs(l, i) !== null));
var lockOf = (l, t) => isFiniteNumber(t.lockedBudgetSec) && hasDeadlines(l) ? t.lockedBudgetSec : null;
var EPSILON = 1e-6;
function releaseLocksIfUnconstrained(list) {
  if (hasDeadlines(list)) return;
  for (const t of list.tasks) delete t.lockedBudgetSec;
}
function constraints(l) {
  const n = l.tasks.length;
  const out = [];
  l.tasks.forEach((t, i) => {
    let deadline = isFiniteNumber(t.finishByMs) ? t.finishByMs : null;
    if (i === n - 1 && isFiniteNumber(l.finishByMs)) deadline = deadline === null ? l.finishByMs : Math.min(deadline, l.finishByMs);
    const explicit = deadline !== null;
    const rdv = i + 1 < n ? rendezVousMs(l, i + 1) : null;
    if (rdv !== null) deadline = deadline === null ? rdv : Math.min(deadline, rdv);
    if (deadline !== null) out.push([i, deadline, !explicit]);
  });
  return out;
}
function prorata(ids, budget, P, E, keep) {
  let kept = ids.slice();
  const exhausted = [];
  let factor = 1;
  for (let guard = 0; guard < 100; guard++) {
    const sumP = kept.reduce((a, i) => a + P[i], 0);
    factor = sumP > 0 ? Math.min(1, budget / sumP) : 1;
    const over = kept.filter((i) => i !== keep && P[i] * factor < E[i]);
    if (!over.length) break;
    for (const i of over) {
      exhausted.push([i, factor]);
      budget -= E[i];
    }
    kept = kept.filter((i) => !over.includes(i));
  }
  return { factor, kept, exhausted };
}
function plan(state2, listId, now2) {
  const l = getList(state2, listId);
  if (!l) return { tasks: [], segments: [] };
  const activeId = l.active ? l.active.taskId : null;
  const n = l.tasks.length;
  const P = l.tasks.map((t) => plannedSec(t));
  const E = l.tasks.map((t) => preciseElapsedSec(state2, t.id, now2));
  const locked = l.tasks.map((t) => lockOf(l, t) !== null);
  const B = l.tasks.map((t, i) => lockOf(l, t) ?? P[i]);
  const rem = l.tasks.map((t, i) => t.id === activeId ? B[i] - E[i] : Math.max(0, B[i] - E[i]));
  const adjusted = rem.slice();
  const budgets = B.slice();
  const factors = l.tasks.map(() => 1);
  const notBefore = (i) => {
    const t = l.tasks[i];
    return i < n && t.id !== activeId && !(E[i] > 0) && isFiniteNumber(t.plannedStartMs) ? t.plannedStartMs : -Infinity;
  };
  const segments = [];
  let first = 0, cursor = now2;
  for (const [last, deadline, rdvOnly] of constraints(l)) {
    cursor = Math.max(cursor, notBefore(first));
    const idx = [];
    for (let i = first; i <= last; i++) idx.push(i);
    const planned = idx.reduce((a, i) => a + Math.max(0, rem[i]), 0);
    const available = (deadline - cursor) / 1e3;
    const free = idx.filter((i) => !locked[i]);
    const head2 = free.find((i) => l.tasks[i].id === activeId);
    const queued = free.filter((i) => i !== head2);
    const room = available - idx.reduce((a, i) => a + (locked[i] ? Math.max(0, rem[i]) : 0), 0);
    let factor = 1;
    let late = false;
    if (available < planned) {
      if (head2 !== void 0) {
        const K = room + free.reduce((a, i) => a + E[i], 0);
        if (K > EPSILON) {
          const share = prorata(free, K, P, E, head2);
          budgets[head2] = P[head2] * share.factor;
          adjusted[head2] = budgets[head2] - E[head2];
          factors[head2] = factor = share.factor;
        } else late = true;
      }
      const roomLeft = room - (head2 !== void 0 ? Math.max(0, adjusted[head2]) : 0);
      const plannedLeft = queued.reduce((a, i) => a + Math.max(0, rem[i]), 0);
      if (plannedLeft > roomLeft) {
        if (roomLeft > EPSILON) {
          const share = prorata(queued, roomLeft + queued.reduce((a, i) => a + E[i], 0), P, E);
          for (const [i, f] of share.exhausted) {
            adjusted[i] = 0;
            budgets[i] = P[i] * f;
            factors[i] = f;
          }
          for (const i of share.kept) {
            adjusted[i] = P[i] * share.factor - E[i];
            budgets[i] = P[i] * share.factor;
            factors[i] = share.factor;
          }
          factor = share.factor;
        } else late = true;
      }
    }
    segments.push({
      endIndex: last,
      deadlineAtMs: deadline,
      plannedSec: Math.round(planned),
      availableSec: Math.max(0, Math.round(available)),
      factor,
      late,
      ...rdvOnly ? { rdv: true } : {}
    });
    cursor += idx.reduce((a, i) => a + Math.max(0, adjusted[i]), 0) * 1e3;
    first = last + 1;
  }
  let t0 = now2;
  const tasks = l.tasks.map((t, i) => {
    t0 = Math.max(t0, notBefore(i));
    const start = Math.round(t0);
    t0 += Math.max(0, adjusted[i]) * 1e3;
    return { taskId: t.id, startAtMs: start, endAtMs: Math.round(t0), plannedSec: rem[i], adjustedSec: adjusted[i], budgetSec: budgets[i], factor: factors[i] };
  });
  return { tasks, segments };
}
function slotOf(state2, taskId2, now2) {
  const loc = locateTask(state2, taskId2);
  return loc ? plan(state2, loc.list.id, now2).tasks.find((x) => x.taskId === taskId2) || null : null;
}
function effectiveRemainingSec(state2, taskId2, now2) {
  const slot = slotOf(state2, taskId2, now2);
  return slot ? shownSec(slot.adjustedSec) : 0;
}
function anchorPlanned(state2, toMs2) {
  let changed = false;
  const lists = state2.lists.map((l) => {
    let listChanged = false;
    const tasks = l.tasks.map((t) => {
      if (!t.plannedStart) return t;
      if (!l.date && isFiniteNumber(t.plannedStartMs)) return t;
      const ms = toMs2(l.date || null, t.plannedStart);
      if (!isFiniteNumber(ms) || ms === t.plannedStartMs) return t;
      listChanged = true;
      return { ...t, plannedStartMs: ms };
    });
    if (!listChanged) return l;
    changed = true;
    return { ...l, tasks };
  });
  return changed ? { ...state2, lists } : state2;
}
function totals(state2, listId, now2) {
  const l = getList(state2, listId);
  if (!l) return { count: 0, remainingSec: 0, finishAtMs: null, progress: 0 };
  let remaining = 0, planned = 0, achieved = 0;
  for (const t of l.tasks) {
    const p = plannedSec(t);
    remaining += Math.max(0, remainingSec(state2, t.id, now2));
    planned += p;
    achieved += Math.min(p, elapsedSec(state2, t.id, now2));
  }
  for (const d of state2.done) {
    if (d.listId === listId && sameDayLocal(d.completedAtMs, now2)) {
      planned += d.minutes * 60;
      achieved += d.minutes * 60;
    }
  }
  const count = l.tasks.length;
  return { count, remainingSec: remaining, finishAtMs: count ? now2 + remaining * 1e3 : null, progress: planned ? achieved / planned : 0 };
}
function runningTimers(state2, now2) {
  return state2.lists.filter(isListRunning).map((list) => {
    const task = list.tasks.find((x) => x.id === list.active.taskId);
    return { list, task, remaining: effectiveRemainingSec(state2, task.id, now2) };
  }).sort((a, b) => a.remaining - b.remaining);
}

// src/domain/milestones.ts
var milestonePositions = (tasks) => tasks.map((t) => isFiniteNumber(t.finishByMs) ? t.finishByMs : null);
function restoreMilestones(list, positions) {
  list.tasks.forEach((t) => {
    delete t.finishByMs;
  });
  positions.forEach((ms, i) => {
    if (ms !== null && list.tasks[i]) list.tasks[i].finishByMs = ms;
  });
}
function keepingMilestones(list, reorder) {
  const positions = milestonePositions(list.tasks);
  reorder();
  restoreMilestones(list, positions);
}
function handOverMilestone(list, index) {
  const t = list.tasks[index];
  if (!t || !isFiniteNumber(t.finishByMs)) return;
  const prev = list.tasks[index - 1];
  if (prev && !isFiniteNumber(prev.finishByMs)) prev.finishByMs = t.finishByMs;
  delete t.finishByMs;
}
function setTaskFinishBy(state2, taskId2, ms) {
  if (!locateTask(state2, taskId2)) return state2;
  return produce(state2, (s) => {
    const { list, task } = locateTask(s, taskId2);
    if (isFiniteNumber(ms)) task.finishByMs = ms;
    else delete task.finishByMs;
    releaseLocksIfUnconstrained(list);
  });
}
function setListFinishBy(state2, listId, ms) {
  if (!getList(state2, listId)) return state2;
  return produce(state2, (s) => {
    const l = getList(s, listId);
    if (isFiniteNumber(ms)) l.finishByMs = ms;
    else delete l.finishByMs;
    releaseLocksIfUnconstrained(l);
  });
}
function moveFinishBy(state2, listId, fromTaskId, toTaskId) {
  const l = getList(state2, listId);
  if (!l) return state2;
  const from = fromTaskId ? l.tasks.find((t) => t.id === fromTaskId) : null;
  const ms = from ? from.finishByMs : l.finishByMs;
  const to = l.tasks.find((t) => t.id === toTaskId);
  if (!isFiniteNumber(ms) || !to || to === from || isFiniteNumber(to.finishByMs)) return state2;
  return produce(state2, (s) => {
    const list = getList(s, listId);
    if (fromTaskId) delete list.tasks.find((t) => t.id === fromTaskId).finishByMs;
    else delete list.finishByMs;
    list.tasks.find((t) => t.id === toTaskId).finishByMs = ms;
  });
}

// src/domain/timer.ts
function pinActiveFirst(list) {
  if (!list.active) return;
  const i = list.tasks.findIndex((t) => t.id === list.active.taskId);
  if (i > 0) list.tasks.unshift(list.tasks.splice(i, 1)[0]);
}
function startTask(state2, listId, taskId2, now2) {
  const l = getList(state2, listId);
  if (!l) return state2;
  const target = taskId2 || l.active && l.active.taskId || l.tasks[0] && l.tasks[0].id;
  if (!target || !l.tasks.some((t) => t.id === target)) return state2;
  if (isListRunning(l) && l.active.taskId === target) return state2;
  return produce(state2, (s) => {
    const list = getList(s, listId);
    bankRunningTime(list, now2);
    keepingMilestones(list, () => {
      list.active = { taskId: target, startedAtMs: now2 };
      pinActiveFirst(list);
    });
  });
}
function pauseTask(state2, listId, now2) {
  if (!isRunning(state2, listId)) return state2;
  return produce(state2, (s) => bankRunningTime(getList(s, listId), now2));
}
var toggleTimer = (state2, listId, now2) => isRunning(state2, listId) ? pauseTask(state2, listId, now2) : startTask(state2, listId, null, now2);
function adjustTime(state2, listId, deltaMin) {
  const l = getList(state2, listId);
  if (!l || !l.tasks.length) return state2;
  return produce(state2, (s) => {
    const list = getList(s, listId);
    const t = headTask(list);
    if (isFiniteNumber(t.lockedBudgetSec)) t.lockedBudgetSec = clamp(t.lockedBudgetSec + deltaMin * 60, 1, MAX_MINUTES * 60);
    else t.minutes = clamp(t.minutes + deltaMin, MIN_MINUTES, MAX_MINUTES);
    list.alertedTaskId = null;
  });
}
function setRemainingSec(state2, listId, remaining, now2) {
  const r = Number(remaining);
  const l = getList(state2, listId);
  if (remaining === null || !Number.isFinite(r) || r < 1 || !l || !l.tasks.length) return state2;
  return produce(state2, (s) => {
    const list = getList(s, listId);
    const t = headTask(list);
    if (isListRunning(list)) {
      bankRunningTime(list, now2);
      list.active.startedAtMs = now2;
    }
    t.minutes = minutesFromSec(Math.min(r, MAX_MINUTES * 60) + Math.floor(t.spentSec));
    delete t.lockedBudgetSec;
    list.alertedTaskId = null;
  });
}
function setShownRemaining(state2, listId, sec, now2) {
  const l = getList(state2, listId);
  const r = Number(sec);
  if (!l || !l.tasks.length || sec === null || !Number.isFinite(r) || r < 1) return { state: state2, capped: false };
  if (!hasDeadlines(l)) return { state: setRemainingSec(state2, listId, r, now2), capped: false };
  const head2 = headTask(l);
  const index = l.tasks.indexOf(head2);
  const before = plan(state2, listId, now2);
  const segment = before.segments.find((g) => g.endIndex >= index);
  const start = before.tasks[index].startAtMs;
  const room = segment && segment.deadlineAtMs > start ? (segment.deadlineAtMs - start) / 1e3 : Infinity;
  const want = Math.min(r, room);
  const next = produce(state2, (s) => {
    const list = getList(s, listId);
    if (isListRunning(list)) {
      bankRunningTime(list, now2);
      list.active.startedAtMs = now2;
    }
    const t = list.tasks[index];
    t.lockedBudgetSec = clamp(preciseElapsedSec(s, t.id, now2) + want, 1, MAX_MINUTES * 60);
    list.alertedTaskId = null;
  });
  return { state: next, capped: r > room + 1 };
}
function resetTime(state2, taskId2, now2) {
  if (!locateTask(state2, taskId2)) return state2;
  return produce(state2, (s) => {
    const { list, task } = locateTask(s, taskId2);
    task.spentSec = 0;
    task.minutes = clamp(Math.round(task.minutes), MIN_MINUTES, MAX_MINUTES);
    delete task.lockedBudgetSec;
    if (list.active && list.active.taskId === taskId2 && isListRunning(list)) list.active.startedAtMs = now2;
    if (list.alertedTaskId === taskId2) list.alertedTaskId = null;
  });
}
function completeTask(state2, listId, now2, taskId2, startNext) {
  const l = getList(state2, listId);
  if (!l) return state2;
  const targetId = taskId2 || l.active && l.active.taskId;
  const index = l.tasks.findIndex((t) => t.id === targetId);
  if (index < 0) return state2;
  return produce(state2, (s) => {
    const list = getList(s, listId);
    const wasActive = !!(list.active && list.active.taskId === targetId);
    const wasRunning = wasActive && isListRunning(list);
    if (wasActive) bankRunningTime(list, now2);
    const [task] = list.tasks.splice(index, 1);
    s.done.unshift(doneEntry(task, list, now2));
    if (list.alertedTaskId === targetId) list.alertedTaskId = null;
    if (wasActive) {
      handOverTimer(list, wasRunning && (startNext ?? s.settings.autoStartNext), now2);
    }
  });
}
function handOverTimer(list, start, now2) {
  const by = list.active && list.active.startedBy;
  const next = list.tasks[0];
  list.active = next ? { taskId: next.id, startedAtMs: start ? now2 : null, ...by ? { startedBy: by } : {} } : null;
}
function skipTask(state2, listId, now2) {
  const l = getList(state2, listId);
  if (!l || !l.active || l.tasks.length < 2) return state2;
  return produce(state2, (s) => {
    const list = getList(s, listId);
    const wasRunning = isListRunning(list);
    bankRunningTime(list, now2);
    keepingMilestones(list, () => {
      const i = list.tasks.findIndex((t) => t.id === list.active.taskId);
      list.tasks.push(list.tasks.splice(i, 1)[0]);
    });
    handOverTimer(list, wasRunning, now2);
  });
}
function markNewStarts(prev, next, deviceId3) {
  let out = next;
  for (const l of next.lists) {
    if (!isListRunning(l)) continue;
    const p = prev.lists.find((x) => x.id === l.id);
    const started = !p || !p.active || p.active.taskId !== l.active.taskId || p.active.startedAtMs !== l.active.startedAtMs;
    if (started) out = markStartedBy(out, l.id, deviceId3);
  }
  return out;
}
function markStartedBy(state2, listId, deviceId3) {
  const l = getList(state2, listId);
  if (!l || !l.active || !deviceId3 || l.active.startedBy === deviceId3) return state2;
  return produce(state2, (s) => {
    getList(s, listId).active.startedBy = deviceId3;
  });
}

// src/domain/tasks.ts
function addTask(state2, listId, { title, minutes, emoji } = {}, { position = "bottom", afterId = null } = {}) {
  const parsed = parseQuickAdd(title);
  if (!parsed.title || !getList(state2, listId)) return state2;
  const mins = toMinutes(minutes) ?? parsed.minutes;
  return produce(state2, (s) => {
    const list = getList(s, listId);
    const task = {
      id: newId(),
      emoji: String(emoji ?? "").trim() || emojiFor(state2, parsed.title),
      title: parsed.title,
      minutes: mins !== null ? clamp(mins, MIN_MINUTES, MAX_MINUTES) : s.settings.defaultMinutes,
      spentSec: 0
    };
    const after = afterId ? list.tasks.findIndex((t) => t.id === afterId) : -1;
    if (after >= 0) list.tasks.splice(after + 1, 0, task);
    else if (position === "top") list.tasks.splice(list.active ? 1 : 0, 0, task);
    else list.tasks.push(task);
  });
}
function updateTask(state2, taskId2, patch = {}) {
  if (!locateTask(state2, taskId2)) return state2;
  return produce(state2, (s) => {
    const { list, task: t } = locateTask(s, taskId2);
    if ("title" in patch) {
      const v = String(patch.title ?? "").trim();
      const automatic = t.emoji === suggestEmoji(t.title) || t.emoji === personalEmoji(state2, t.title);
      if (v && v !== t.title && !("emoji" in patch) && automatic) t.emoji = emojiFor(state2, v);
      if (v) t.title = v;
    }
    if ("minutes" in patch) {
      const m = toMinutes(patch.minutes);
      if (m !== null) {
        t.minutes = m;
        delete t.lockedBudgetSec;
      }
    }
    if ("notes" in patch) {
      const n = String(patch.notes ?? "").trim().slice(0, NOTES_MAX);
      if (n) t.notes = n;
      else delete t.notes;
    }
    if ("plannedStart" in patch) {
      const p = normalizeHHMM(patch.plannedStart);
      if (p) t.plannedStart = p;
      else delete t.plannedStart;
      if (p && isFiniteNumber(patch.plannedStartMs)) t.plannedStartMs = patch.plannedStartMs;
      else delete t.plannedStartMs;
      releaseLocksIfUnconstrained(list);
    }
    if ("durationSec" in patch) {
      const d = Number(patch.durationSec);
      if (Number.isFinite(d) && d >= 1) {
        t.minutes = minutesFromSec(d);
        delete t.lockedBudgetSec;
      }
    }
    if ("emoji" in patch) t.emoji = String(patch.emoji ?? "").trim() || emojiFor(state2, t.title);
  });
}
function deleteTask(state2, taskId2, now2) {
  if (!locateTask(state2, taskId2)) return state2;
  return produce(state2, (s) => {
    const { list, index } = locateTask(s, taskId2);
    const wasActive = !!(list.active && list.active.taskId === taskId2);
    const wasRunning = wasActive && isListRunning(list);
    handOverMilestone(list, index);
    if (wasActive) bankRunningTime(list, now2);
    logRemoval(s, list, list.tasks[index], now2, "delete");
    list.tasks.splice(index, 1);
    if (wasActive) {
      handOverTimer(list, wasRunning && s.settings.autoStartNext, now2);
      if (list.alertedTaskId === taskId2) list.alertedTaskId = null;
    }
  });
}
function duplicateTask(state2, taskId2) {
  if (!locateTask(state2, taskId2)) return state2;
  return produce(state2, (s) => {
    const { list, index, task } = locateTask(s, taskId2);
    const { finishByMs: _milestone, lockedBudgetSec: _lock, ...copy } = task;
    list.tasks.splice(index + 1, 0, { ...copy, id: newId(), spentSec: 0 });
  });
}
function moveTask(state2, taskId2, delta) {
  const loc = locateTask(state2, taskId2);
  if (!loc) return state2;
  const to = loc.index + delta;
  const top = loc.list.active ? 1 : 0;
  if (loc.index < top || to < top || to >= loc.list.tasks.length) return state2;
  return produce(state2, (s) => {
    const { list } = locateTask(s, taskId2);
    keepingMilestones(list, () => {
      const [t] = list.tasks.splice(loc.index, 1);
      list.tasks.splice(to, 0, t);
    });
  });
}
function reorderTasks(state2, listId, orderedIds) {
  if (!getList(state2, listId)) return state2;
  return produce(state2, (s) => {
    const list = getList(s, listId);
    keepingMilestones(list, () => {
      const byId = new Map(list.tasks.map((t) => [t.id, t]));
      const out = [];
      for (const id of orderedIds) {
        const t = byId.get(id);
        if (t) {
          out.push(t);
          byId.delete(id);
        }
      }
      list.tasks = out.concat([...byId.values()]);
      pinActiveFirst(list);
    });
  });
}
function promoteTask(state2, listId, taskId2, now2) {
  const l = getList(state2, listId);
  if (!l) return state2;
  const index = l.tasks.findIndex((t) => t.id === taskId2);
  if (index <= 0) return state2;
  if (isListRunning(l)) return startTask(state2, listId, taskId2, now2);
  return produce(state2, (s) => {
    const list = getList(s, listId);
    keepingMilestones(list, () => {
      list.tasks.unshift(list.tasks.splice(index, 1)[0]);
    });
    if (list.active) list.active = { taskId: taskId2, startedAtMs: null };
  });
}
function moveTaskToEdge(state2, taskId2, edge) {
  const loc = locateTask(state2, taskId2);
  if (!loc) return state2;
  const top = loc.list.active ? 1 : 0;
  if (loc.index < top) return state2;
  const target = edge === "top" ? top : loc.list.tasks.length - 1;
  if (target === loc.index) return state2;
  return produce(state2, (s) => {
    const { list } = locateTask(s, taskId2);
    keepingMilestones(list, () => {
      const [t] = list.tasks.splice(loc.index, 1);
      list.tasks.splice(target, 0, t);
    });
  });
}
function moveTaskToList(state2, taskId2, targetListId, now2) {
  const loc = locateTask(state2, taskId2);
  if (!loc || !getList(state2, targetListId) || loc.list.id === targetListId) return state2;
  return produce(state2, (s) => {
    const { list, index } = locateTask(s, taskId2);
    if (list.active && list.active.taskId === taskId2) {
      bankRunningTime(list, now2);
      list.active = null;
    }
    handOverMilestone(list, index);
    const [t] = list.tasks.splice(index, 1);
    delete t.lockedBudgetSec;
    getList(s, targetListId).tasks.push(t);
  });
}
function moveToLater(state2, taskId2, now2) {
  if (!locateTask(state2, taskId2)) return state2;
  return produce(state2, (s) => {
    const { list, index } = locateTask(s, taskId2);
    if (list.active && list.active.taskId === taskId2) {
      bankRunningTime(list, now2);
      list.active = null;
    }
    handOverMilestone(list, index);
    logRemoval(s, list, list.tasks[index], now2, "later");
    const [t] = list.tasks.splice(index, 1);
    delete t.lockedBudgetSec;
    s.later.push(t);
  });
}
function reactivateLater(state2, id, listId) {
  const index = state2.later.findIndex((t) => t.id === id);
  if (index < 0 || !getList(state2, listId)) return state2;
  return produce(state2, (s) => {
    getList(s, listId).tasks.push(s.later.splice(index, 1)[0]);
  });
}
function deleteLater(state2, id) {
  if (!state2.later.some((t) => t.id === id)) return state2;
  return produce(state2, (s) => {
    s.later = s.later.filter((t) => t.id !== id);
  });
}

// src/domain/lists.ts
function createList(state2, name) {
  return produce(state2, (s) => {
    const list = newList(newId(), String(name ?? "").trim() || `Liste ${s.lists.length + 1}`);
    s.lists.push(list);
    s.currentListId = list.id;
  });
}
function renameList(state2, listId, name) {
  const n = String(name ?? "").trim();
  if (!n || !getList(state2, listId)) return state2;
  return produce(state2, (s) => {
    getList(s, listId).name = n;
  });
}
function deleteList(state2, listId, now2) {
  const index = state2.lists.findIndex((l) => l.id === listId);
  if (index < 0 || state2.lists.length < 2) return state2;
  return produce(state2, (s) => {
    const gone = s.lists[index];
    for (const t of [...gone.tasks].reverse()) logRemoval(s, gone, t, now2, "list");
    s.lists.splice(index, 1);
    if (s.currentListId === listId) s.currentListId = (s.lists[index] || s.lists[index - 1]).id;
  });
}
function setCurrentList(state2, listId) {
  if (!getList(state2, listId) || state2.currentListId === listId) return state2;
  return { ...state2, currentListId: listId };
}

// src/domain/routines.ts
function cleanTiming(t) {
  const raw = t;
  if (!raw || typeof raw !== "object" || !raw.mode || !["start", "end"].includes(raw.mode)) return null;
  const m = String(raw.time ?? "").trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m || +m[1] > 23 || +m[2] > 59) return null;
  return { mode: raw.mode, time: `${pad2(+m[1])}:${m[2]}` };
}
function cleanRoutineItems(items) {
  const out = [];
  for (const it of Array.isArray(items) ? items : []) {
    if (!it || typeof it !== "object") continue;
    const p = parseQuickAdd(it.title);
    if (!p.title) continue;
    const m = toMinutes(it.minutes) ?? p.minutes;
    out.push({
      title: p.title,
      emoji: migrateEmoji(String(it.emoji ?? "").trim(), p.title) || suggestEmoji(p.title),
      minutes: m !== null ? clamp(m, MIN_MINUTES, MAX_MINUTES) : DEFAULT_SETTINGS.defaultMinutes
    });
  }
  return out;
}
function createRoutine(state2, name, items, timing) {
  const n = String(name ?? "").trim();
  const clean = cleanRoutineItems(items);
  if (!n || !clean.length) return state2;
  return produce(state2, (s) => {
    const r = { id: newId(), name: n, items: clean };
    const t = cleanTiming(timing);
    if (t) r.timing = t;
    s.routines.push(r);
  });
}
function updateRoutine(state2, id, { name, items, timing } = {}) {
  const n = String(name ?? "").trim();
  const clean = cleanRoutineItems(items);
  if (!n || !clean.length || !state2.routines.some((r) => r.id === id)) return state2;
  return produce(state2, (s) => {
    const r = s.routines.find((x) => x.id === id);
    r.name = n;
    r.items = clean;
    const t = cleanTiming(timing);
    if (t) r.timing = t;
    else delete r.timing;
  });
}
function deleteRoutine(state2, id) {
  if (!state2.routines.some((r) => r.id === id)) return state2;
  return produce(state2, (s) => {
    s.routines = s.routines.filter((r) => r.id !== id);
  });
}
function saveListAsRoutine(state2, listId, name) {
  const l = getList(state2, listId);
  if (!l || !l.tasks.length) return state2;
  return createRoutine(state2, name, l.tasks.map(({ title, emoji, minutes }) => ({ title, emoji, minutes })));
}
var freshTasks = (r) => r.items.map((it) => ({ id: newId(), emoji: it.emoji, title: it.title, minutes: it.minutes, spentSec: 0 }));
function loadRoutine(state2, routineId2, listId, mode2 = "replace") {
  const r = state2.routines.find((x) => x.id === routineId2);
  if (!r || !getList(state2, listId)) return state2;
  return produce(state2, (s) => {
    const list = getList(s, listId);
    if (mode2 === "append") list.tasks = list.tasks.concat(freshTasks(r));
    else if (mode2 === "top") list.tasks.splice(list.active ? 1 : 0, 0, ...freshTasks(r));
    else {
      list.tasks = freshTasks(r);
      list.active = null;
      list.alertedTaskId = null;
    }
  });
}
function launchRoutine(state2, routineId2, now2, { start = true, finishByMs } = {}) {
  const r = state2.routines.find((x) => x.id === routineId2);
  if (!r) return state2;
  return produce(state2, (s) => {
    const list = newList(newId(), r.name);
    list.tasks = freshTasks(r);
    if (start && list.tasks.length) list.active = { taskId: list.tasks[0].id, startedAtMs: now2 };
    if (finishByMs === void 0 && r.timing && r.timing.mode === "end") {
      const end = timeOfDayToMs(now2, r.timing.time);
      if (end !== null && end > now2) list.finishByMs = end;
    } else if (isFiniteNumber(finishByMs) && finishByMs > now2) list.finishByMs = finishByMs;
    s.lists.push(list);
    s.currentListId = list.id;
  });
}
function routineWindow(routine) {
  if (!routine || !routine.timing) return null;
  const totalMin = routine.items.reduce((a, it) => a + Math.round(it.minutes), 0);
  const [h, m] = routine.timing.time.split(":").map(Number);
  const base = h * 60 + m;
  const fmt = (x) => {
    const v = (x % 1440 + 1440) % 1440;
    return `${pad2(Math.floor(v / 60))}:${pad2(v % 60)}`;
  };
  return routine.timing.mode === "start" ? { start: fmt(base), end: fmt(base + totalMin), totalMin } : { start: fmt(base - totalMin), end: fmt(base), totalMin };
}

// src/domain/alerts.ts
function advanceTimeUp(state2, now2) {
  const completed = [];
  if (!state2.settings.autoAdvance) return { state: state2, completed };
  let s = state2;
  for (const { id } of state2.lists) {
    for (let guard = 0; guard < 1e3; guard++) {
      const list = getList(s, id);
      if (!list || !isListRunning(list)) break;
      const taskId2 = list.active.taskId;
      if (effectiveRemainingSec(s, taskId2, now2) > 0) break;
      const slot = slotOf(s, taskId2, now2);
      const timeUpAt = Math.round(now2 + Math.min(0, slot ? slot.adjustedSec : 0) * 1e3);
      s = completeTask(s, id, Math.max(list.active.startedAtMs, timeUpAt), taskId2, true);
      completed.push({ listId: id, taskId: taskId2 });
    }
  }
  return { state: s, completed };
}
function checkTimeUp(state2, now2) {
  const fired = [];
  for (const l of state2.lists) {
    if (!isListRunning(l)) continue;
    const id = l.active.taskId;
    if (l.alertedTaskId !== id && effectiveRemainingSec(state2, id, now2) <= 0) fired.push({ listId: l.id, taskId: id });
  }
  if (!fired.length) return { state: state2, fired };
  const next = produce(state2, (s) => {
    for (const f of fired) getList(s, f.listId).alertedTaskId = f.taskId;
  });
  return { state: next, fired };
}
function headBudget(state2, l, now2) {
  const head2 = l.tasks.find((x) => x.id === l.active?.taskId);
  if (!head2) return null;
  const slot = plan(state2, l.id, now2).tasks.find((y) => y.taskId === head2.id);
  return slot ? { head: head2, rem: slot.adjustedSec, budget: slot.budgetSec } : { head: head2, rem: remainingSec(state2, head2.id, now2), budget: plannedSec(head2) };
}
function inWarnZone(state2, taskId2, now2) {
  const pct = state2.settings.warnPercent || 0;
  const loc = locateTask(state2, taskId2);
  if (!pct || !loc || !loc.list.active || loc.list.active.taskId !== taskId2) return false;
  const w = headBudget(state2, loc.list, now2);
  return !!w && w.rem > 0 && w.rem <= w.budget * pct / 100;
}
function warnDue(state2, now2) {
  const out = [];
  if (!(state2.settings.warnPercent > 0)) return out;
  for (const l of state2.lists) {
    if (!isListRunning(l) || !inWarnZone(state2, l.active.taskId, now2)) continue;
    const w = headBudget(state2, l, now2);
    out.push({ listId: l.id, taskId: w.head.id, key: `${l.id}|${w.head.id}|${Math.round(w.budget)}` });
  }
  return out;
}
function upcomingAlarms(state2, now2, { deviceId: deviceId3 = null, onlyMine = false } = {}) {
  const out = [];
  const pct = state2.settings.warnPercent || 0;
  for (const l of state2.lists) {
    if (!isListRunning(l)) continue;
    if (onlyMine && l.active.startedBy !== deviceId3) continue;
    const head2 = l.tasks.find((x) => x.id === l.active.taskId);
    let chain;
    const p = plan(state2, l.id, now2).tasks;
    if (hasDeadlines(l)) {
      chain = (state2.settings.autoAdvance ? p : p.filter((x) => x.taskId === head2.id)).map((x) => ({
        t: l.tasks.find((y) => y.id === x.taskId),
        end: x.taskId === head2.id ? Math.round((now2 + x.adjustedSec * 1e3) / 1e3) * 1e3 : Math.round(x.endAtMs / 1e3) * 1e3,
        budget: x.budgetSec
      }));
    } else {
      let cursor = l.active.startedAtMs + (plannedSec(head2) - head2.spentSec) * 1e3;
      chain = [{ t: head2, end: cursor, budget: plannedSec(head2) }];
      if (state2.settings.autoAdvance) {
        cursor = Math.max(cursor, now2);
        for (const t of l.tasks) {
          if (t.id === head2.id) continue;
          cursor += Math.max(0, plannedSec(t) - t.spentSec) * 1e3;
          chain.push({ t, end: cursor, budget: plannedSec(t) });
        }
      }
    }
    for (const { t, end, budget } of chain) {
      const base = { listId: l.id, listName: l.name, taskId: t.id, title: t.title, emoji: t.emoji };
      if (pct > 0) {
        const at = Math.round(end - budget * pct / 100 * 1e3);
        if (at > now2) out.push({ ...base, kind: "warn", id: hashId(l.id + "|" + t.id + "|warn"), atMs: at, leftMin: Math.round(budget * pct / 100 / 60) });
      }
      if (end > now2) out.push({ ...base, kind: "end", id: hashId(l.id + "|" + t.id), atMs: end });
    }
  }
  return out;
}
function ongoingInfo(state2, now2) {
  const items = runningTimers(state2, now2).map(({ list: list2, task: task2, remaining }) => ({ list: list2, task: task2, end: exactEnd(list2, task2, now2, remaining) }));
  if (!items.length) return null;
  items.sort((a, b) => a.end - b.end);
  const { list, task, end } = items[0];
  const more = items.length - 1;
  return {
    listId: list.id,
    title: `${task.emoji} ${task.title}`,
    text: list.name + (more ? ` \xB7 +${more} autre${more > 1 ? "s" : ""} liste${more > 1 ? "s" : ""}` : ""),
    endAtMs: end
  };
}
function exactEnd(list, task, now2, remaining) {
  if (!hasDeadlines(list)) return list.active.startedAtMs + (plannedSec(task) - task.spentSec) * 1e3;
  return Math.round((now2 + remaining * 1e3) / 1e3) * 1e3;
}
function tabTitle(state2, now2) {
  const running = runningTimers(state2, now2);
  if (!running.length) return activeLists(state2).length ? "\u23F8 Sablier" : "Sablier";
  const [first] = running;
  return `${fmtTimer(first.remaining)} \xB7 ${first.task.title}${running.length > 1 ? ` (+${running.length - 1})` : ""}`;
}

// src/domain/normalize.ts
var isObject = (v) => !!v && typeof v === "object";
function copyOptionalFields(t, raw) {
  if (typeof raw.notes === "string" && raw.notes.trim()) t.notes = raw.notes.trim().slice(0, NOTES_MAX);
  const planned = normalizeHHMM(raw.plannedStart);
  if (planned) t.plannedStart = planned;
  if (planned && isFiniteNumber(raw.plannedStartMs)) t.plannedStartMs = raw.plannedStartMs;
  const src = raw.source;
  if (isObject(src) && SOURCE_KINDS.includes(src.kind)) {
    t.source = { kind: src.kind };
    if (src.ref !== void 0 && src.ref !== null && String(src.ref).trim()) t.source.ref = String(src.ref).trim().slice(0, 200);
  }
  if (raw.createdBy === "claude" || raw.createdBy === "florine") t.createdBy = raw.createdBy;
  if (isFiniteNumber(raw.lockedBudgetSec)) t.lockedBudgetSec = raw.lockedBudgetSec;
  else if (raw.fixed === true) t.lockedBudgetSec = Math.round(t.minutes * 60);
}
function normalizeTasks(arr, seen, extra) {
  const out = [];
  for (const raw of Array.isArray(arr) ? arr : []) {
    if (!isObject(raw)) continue;
    const title = String(raw.title ?? "").trim();
    if (!title) continue;
    let id = typeof raw.id === "string" && raw.id ? raw.id : newId();
    if (seen) {
      while (seen.has(id)) id = newId();
      seen.add(id);
    }
    const spent = Number(raw.spentSec);
    const t = {
      id,
      emoji: migrateEmoji(String(raw.emoji ?? "").trim(), title) || suggestEmoji(title),
      title,
      minutes: toStoredMinutes(raw.minutes) ?? DEFAULT_SETTINGS.defaultMinutes,
      spentSec: Number.isFinite(spent) && spent > 0 ? Math.round(spent * 1e3) / 1e3 : 0
    };
    if (isFiniteNumber(raw.finishByMs)) t.finishByMs = raw.finishByMs;
    copyOptionalFields(t, raw);
    if (extra) extra(t, raw);
    out.push(t);
  }
  return out;
}
function normalizeActive(list, raw) {
  if (!isObject(raw) || !list.tasks.some((t) => t.id === raw.taskId)) return;
  const active = { taskId: raw.taskId, startedAtMs: isFiniteNumber(raw.startedAtMs) ? raw.startedAtMs : null };
  if (typeof raw.startedBy === "string" && raw.startedBy) active.startedBy = raw.startedBy;
  list.active = active;
  pinActiveFirst(list);
}
function normalizeList(raw, index, seenLists, seenTasks) {
  let id = typeof raw.id === "string" && raw.id ? raw.id : newId();
  while (seenLists.has(id)) id = newId();
  seenLists.add(id);
  const list = newList(id, String(raw.name ?? "").trim() || `Liste ${index + 1}`);
  list.tasks = normalizeTasks(raw.tasks, seenTasks);
  normalizeActive(list, raw.active);
  list.alertedTaskId = typeof raw.alertedTaskId === "string" ? raw.alertedTaskId : null;
  if (isFiniteNumber(raw.finishByMs)) list.finishByMs = raw.finishByMs;
  if (isIsoDate(raw.date)) list.date = raw.date;
  const time = isObject(raw.schedule) ? normalizeHHMM(raw.schedule.time) : null;
  if (time && ["start_at", "end_at"].includes(raw.schedule.mode)) list.schedule = { mode: raw.schedule.mode, time };
  if (raw.writtenBy === "claude" || raw.writtenBy === "florine") list.writtenBy = raw.writtenBy;
  if (isFiniteNumber(raw.updatedAtMs)) list.updatedAtMs = raw.updatedAtMs;
  return list;
}
function legacySingleList(raw, seenTasks) {
  const list = newList(MAIN_LIST_ID, MAIN_LIST_NAME);
  list.tasks = normalizeTasks(raw.tasks, seenTasks);
  if (raw.active) normalizeActive(list, raw.active);
  else if (isObject(raw.focus)) {
    const f = raw.focus;
    const t = list.tasks.find((x) => x.id === f.taskId);
    if (t) {
      const spent = Number(f.totalSec) - Number(f.remainingSec);
      if (Number.isFinite(spent) && spent > 0) t.spentSec = Math.floor(spent);
      list.active = { taskId: t.id, startedAtMs: null };
      pinActiveFirst(list);
    }
  }
  list.alertedTaskId = typeof raw.alertedTaskId === "string" ? raw.alertedTaskId : null;
  return list;
}
var routineItems = (arr) => normalizeTasks(arr, /* @__PURE__ */ new Set()).map(({ title, emoji, minutes }) => ({ title, emoji, minutes }));
function normalizeState(raw) {
  if (!isObject(raw)) return createState();
  const s = createState();
  const seenTasks = /* @__PURE__ */ new Set();
  const seenLists = /* @__PURE__ */ new Set();
  if (Array.isArray(raw.lists)) {
    s.lists = raw.lists.filter(isObject).map((l, i) => normalizeList(l, i, seenLists, seenTasks));
    if (!s.lists.length) s.lists = [newList(MAIN_LIST_ID, MAIN_LIST_NAME)];
  } else {
    s.lists = [legacySingleList(raw, seenTasks)];
  }
  const firstList = s.lists[0];
  s.currentListId = s.lists.some((l) => l.id === raw.currentListId) ? raw.currentListId : firstList.id;
  s.later = normalizeTasks(raw.later ?? raw.notNow, seenTasks);
  s.done = normalizeTasks(raw.done, seenTasks, (t, r) => {
    t.completedAtMs = isFiniteNumber(r.completedAtMs) ? r.completedAtMs : 0;
    t.listId = typeof r.listId === "string" ? r.listId : firstList.id;
    t.listName = typeof r.listName === "string" && r.listName ? r.listName : firstList.name;
    if (isIsoDate(r.date)) t.date = r.date;
  });
  s.trash = normalizeTasks(raw.trash, null, (t, r) => {
    t.deletedAtMs = isFiniteNumber(r.deletedAtMs) ? r.deletedAtMs : 0;
    t.how = ["delete", "later", "list"].includes(r.how) ? r.how : "delete";
    if (typeof r.listId === "string") t.listId = r.listId;
    if (typeof r.listName === "string") t.listName = r.listName;
    if (isIsoDate(r.date)) t.date = r.date;
  });
  s.requests = (Array.isArray(raw.requests) ? raw.requests : []).filter((x) => x && typeof x.id === "string" && isFiniteNumber(x.atMs)).slice(0, REQUESTS_MAX).map((x) => ({ id: x.id.slice(0, 100), atMs: x.atMs, result: typeof x.result === "string" ? x.result.slice(0, 4e3) : "" }));
  const rawRoutines = raw.routines ?? raw.presets;
  s.routines = (Array.isArray(rawRoutines) ? rawRoutines : []).filter(isObject).map((r) => {
    const out = { id: typeof r.id === "string" && r.id ? r.id : newId(), name: String(r.name ?? "").trim() || "Routine", items: routineItems(r.items) };
    const timing = cleanTiming(r.timing);
    if (timing) out.timing = timing;
    return out;
  }).filter((r) => r.items.length > 0);
  s.settings = normalizeSettings(raw.settings);
  s.updatedAtMs = isFiniteNumber(raw.updatedAtMs) ? raw.updatedAtMs : 0;
  s.history = Array.isArray(raw.history) ? raw.history.filter((x) => typeof x === "string").slice(0, HISTORY_MAX) : [];
  s.writer = typeof raw.writer === "string" ? raw.writer : null;
  return s;
}
function importData(text) {
  let raw;
  try {
    raw = JSON.parse(String(text ?? ""));
  } catch {
    return null;
  }
  if (!isObject(raw) || Array.isArray(raw)) return null;
  if (!Array.isArray(raw.lists) && !Array.isArray(raw.tasks)) return null;
  return normalizeState(raw);
}

// src/domain/sync.ts
function nextStamp(prevMs, now2) {
  return Math.max(Math.round(Number(now2) || 0), (Number(prevMs) || 0) + 1);
}
var versionId = (v) => `${v.updatedAtMs}:${v.writer ?? ""}`;
var versionTime = (id) => Number(id.slice(0, id.indexOf(":"))) || 0;
var historyAfter = (prev) => prev && prev.updatedAtMs > 0 ? [versionId(prev), ...(prev.history || []).filter((id) => id !== versionId(prev))].slice(0, HISTORY_MAX) : prev?.history || [];
var descendsFrom = (state2, ancestor) => !!ancestor && (sameVersion(state2, ancestor) || ancestor.updatedAtMs > 0 && (state2.history || []).includes(versionId(ancestor)));
var listContent = (l) => JSON.stringify([l.name, l.date, l.schedule, l.finishByMs, l.tasks.map((t) => [t.id, t.title, t.minutes, t.emoji, t.notes, t.plannedStart, t.finishByMs])]);
function stampLists(prev, next, now2) {
  if (!prev || !next || prev === next) return next;
  let changed = false;
  const lists = next.lists.map((l) => {
    const p = prev.lists.find((x) => x.id === l.id);
    if (p && listContent(p) === listContent(l)) return l;
    changed = true;
    return { ...l, updatedAtMs: now2 };
  });
  return changed ? { ...next, lists } : next;
}
function commitStamp(prev, next, now2, writer) {
  const t = nextStamp(Math.max(Number(prev && prev.updatedAtMs) || 0, Number(next.updatedAtMs) || 0), now2);
  return { ...stampLists(prev, next, t), updatedAtMs: t, writer: writer ?? null, history: historyAfter(prev ?? next) };
}
var sameVersion = (a, b) => !!a && !!b && a.updatedAtMs === b.updatedAtMs && (a.writer || null) === (b.writer || null);
var ignore = () => {
};
function mergeFields(local, remote, base, clash, skip2 = []) {
  const out = {};
  const l = local, r = remote, b = base;
  for (const k of /* @__PURE__ */ new Set([...Object.keys(r), ...Object.keys(l)])) {
    const lv = l[k], rv = r[k], bv = b ? b[k] : void 0;
    let v;
    if (skip2.includes(k) || sameData(lv, bv)) v = rv;
    else if (sameData(rv, bv)) v = lv;
    else {
      v = rv;
      if (!sameData(lv, rv)) clash();
    }
    if (v !== void 0) out[k] = v;
  }
  return out;
}
function mergeItems(lItems, rItems, bItems, known, clash) {
  const bI = new Map((bItems || []).map((x) => [x.id, x]));
  const lI = new Map(lItems.map((x) => [x.id, x]));
  const rI = new Map(rItems.map((x) => [x.id, x]));
  const kept = /* @__PURE__ */ new Map();
  for (const x of rItems) {
    const bx = bI.get(x.id), lx = lI.get(x.id);
    if (bx && !lx) continue;
    kept.set(x.id, lx ? mergeFields(lx, x, bx, clash) : x);
  }
  for (const x of lItems) {
    if (rI.has(x.id)) continue;
    if (bI.has(x.id) || known.has(x.id)) {
      if (bI.has(x.id) && !sameData(x, bI.get(x.id))) clash();
      continue;
    }
    kept.set(x.id, x);
  }
  const common = (arr) => arr.map((x) => x.id).filter((id) => bI.has(id) && lI.has(id) && rI.has(id));
  const lMoved = !sameData(common(lItems), common(bItems || []));
  const rMoved = !sameData(common(rItems), common(bItems || []));
  const [first, second] = lMoved && !rMoved ? [lItems, rItems] : [rItems, lItems];
  const seq = first.map((x) => x.id).filter((id) => kept.has(id));
  const ids = second.map((x) => x.id);
  ids.forEach((id, i) => {
    if (!kept.has(id) || seq.includes(id)) return;
    let at = -1;
    for (let j = i + 1; j < ids.length && at < 0; j++) {
      const k = seq.indexOf(ids[j]);
      if (k >= 0) at = k;
    }
    seq.splice(at < 0 ? seq.length : at, 0, id);
  });
  return seq.map((id) => kept.get(id));
}
function unionBy(a, b, key, time, max) {
  const seen = /* @__PURE__ */ new Set(), out = [];
  for (const x of [...a, ...b]) {
    const k = key(x);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(x);
  }
  out.sort((x, y) => (time(y) || 0) - (time(x) || 0));
  return max ? out.slice(0, max) : out;
}
function removedTasks(base, side) {
  const present = /* @__PURE__ */ new Set([...side.lists.flatMap((l) => l.tasks.map((t) => t.id)), ...side.later.map((t) => t.id)]);
  const sideLists = new Set(side.lists.map((l) => l.id));
  const out = [];
  if (base) {
    for (const l of base.lists) if (sideLists.has(l.id)) {
      for (const t of l.tasks) if (!present.has(t.id)) out.push(t.id);
    }
    for (const t of base.later) if (!present.has(t.id)) out.push(t.id);
  }
  const ended = (s) => new Set(s ? [...s.done.map((t) => t.id), ...s.trash.filter((t) => t.how === "delete").map((t) => t.id)] : []);
  const before = ended(base);
  for (const id of ended(side)) if (!before.has(id) && !present.has(id)) out.push(id);
  return out;
}
var withoutVersion = (s) => ({ ...s, updatedAtMs: 0, writer: null, history: [] });
function mergeStates(local, remote, base, now2, writer) {
  const B = base || null;
  const bLists = new Map((B ? B.lists : []).map((l) => [l.id, l]));
  const lLists = new Map(local.lists.map((l) => [l.id, l]));
  const rIds = new Set(remote.lists.map((l) => l.id));
  const known = /* @__PURE__ */ new Set();
  for (const l of remote.lists) for (const t2 of l.tasks) known.add(t2.id);
  for (const t2 of [...remote.later, ...remote.done, ...remote.trash || []]) known.add(t2.id);
  if (B) for (const l of B.lists) for (const t2 of l.tasks) known.add(t2.id);
  if (B) for (const t2 of B.later) known.add(t2.id);
  const conflicts = [];
  const lists = [];
  for (const r of remote.lists) {
    const l = lLists.get(r.id), b = bLists.get(r.id);
    const rChanged = !b || !sameData(r, b);
    if (!l) {
      if (!b || rChanged) lists.push(r);
      continue;
    }
    const lChanged = !b || !sameData(l, b);
    if (!lChanged || sameData(l, r)) {
      lists.push(r);
      continue;
    }
    if (!rChanged) {
      lists.push(l);
      continue;
    }
    let clashed = false;
    const clash = b ? () => {
      clashed = true;
    } : ignore;
    const { tasks: lt, ...lf } = l, { tasks: rt, ...rf } = r, { tasks: bt, ...bf } = b || { tasks: [] };
    const merged2 = { ...mergeFields(lf, rf, b ? bf : void 0, clash, ["updatedAtMs"]), tasks: mergeItems(lt, rt, bt, known, clash) };
    if (merged2.active && !merged2.tasks.some((t2) => t2.id === merged2.active.taskId)) merged2.active = null;
    lists.push(merged2);
    if (clashed) conflicts.push(r.name);
  }
  local.lists.forEach((l, i) => {
    if (rIds.has(l.id)) return;
    const b = bLists.get(l.id);
    if (b && sameData(l, b)) return;
    const before = local.lists.slice(0, i).reverse().find((x) => lists.some((y) => y.id === x.id));
    const at = before ? lists.findIndex((y) => y.id === before.id) + 1 : 0;
    lists.splice(at, 0, l);
  });
  if (!lists.length) lists.push(remote.lists[0] || local.lists[0]);
  const removed = /* @__PURE__ */ new Set([...removedTasks(B, local), ...removedTasks(B, remote)]);
  if (removed.size) {
    for (let i = 0; i < lists.length; i++) {
      const l = lists[i];
      if (!l.tasks.some((t2) => removed.has(t2.id))) continue;
      const tasks = l.tasks.filter((t2) => !removed.has(t2.id));
      lists[i] = { ...l, tasks, active: l.active && tasks.some((t2) => t2.id === l.active.taskId) ? l.active : null };
    }
  }
  const inLists = new Set(lists.flatMap((l) => l.tasks.map((t2) => t2.id)));
  const done = unionBy(remote.done, local.done, (t2) => t2.id, (t2) => t2.completedAtMs).filter((t2) => !inLists.has(t2.id));
  const doneIds = new Set(done.map((t2) => t2.id));
  const later = mergeItems(local.later, remote.later, B ? B.later : null, known, ignore).filter((t2) => !inLists.has(t2.id) && !doneIds.has(t2.id) && !removed.has(t2.id));
  const routineIds = new Set([...remote.routines, ...B ? B.routines : []].map((x) => x.id));
  const routines = mergeItems(local.routines, remote.routines, B ? B.routines : null, routineIds, ignore);
  const settings = mergeFields(local.settings, remote.settings, B ? B.settings : void 0, ignore);
  const trash = unionBy(remote.trash || [], local.trash || [], (t2) => t2.id + "@" + t2.deletedAtMs, (t2) => t2.deletedAtMs, TRASH_MAX);
  const requests = unionBy(remote.requests || [], local.requests || [], (x) => x.id, (x) => x.atMs, REQUESTS_MAX);
  const merged = { ...remote, lists, later, done, trash, requests, routines, settings };
  const exists2 = (id) => lists.some((l) => l.id === id);
  const switchedHere = !B || local.currentListId !== B.currentListId;
  merged.currentListId = switchedHere && exists2(local.currentListId) ? local.currentListId : exists2(remote.currentListId) ? remote.currentListId : exists2(local.currentListId) ? local.currentListId : lists[0].id;
  const compacted = compactHistory(merged, now2);
  if (compacted !== merged) Object.assign(merged, { done: compacted.done, trash: compacted.trash });
  if (sameData(withoutVersion(normalizeState(merged)), withoutVersion(normalizeState(remote)))) return { state: remote, conflicts };
  const t = nextStamp(Math.max(Number(local.updatedAtMs) || 0, Number(remote.updatedAtMs) || 0), now2);
  const ids = [...historyAfter(local), ...historyAfter(remote)];
  const history2 = [...new Set(ids)].sort((a, b) => versionTime(b) - versionTime(a)).slice(0, HISTORY_MAX);
  return { state: normalizeState(stampLists(remote, { ...merged, updatedAtMs: t, writer: writer ?? null, history: history2 }, t)), conflicts };
}
function carryLocalFlags(local, remote) {
  if (!local || !remote) return remote;
  let changed = false;
  const lists = remote.lists.map((rl) => {
    const ll = local.lists.find((x) => x.id === rl.id);
    if (ll && rl.active && ll.alertedTaskId === rl.active.taskId && rl.alertedTaskId !== ll.alertedTaskId) {
      changed = true;
      return { ...rl, alertedTaskId: ll.alertedTaskId };
    }
    return rl;
  });
  return changed ? { ...remote, lists } : remote;
}

// src/domain/palette.ts
var toLinear = (c) => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
var toGamma = (c) => c <= 31308e-7 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
var linearRgb = (hex) => {
  const n = parseInt(String(hex).replace("#", ""), 16);
  return [n >> 16 & 255, n >> 8 & 255, n & 255].map((x) => toLinear(x / 255));
};
function hexToOklch(hex) {
  const [r, g, b] = linearRgb(hex);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return { L, C: Math.hypot(A, B), H: (Math.atan2(B, A) * 180 / Math.PI + 360) % 360 };
}
function oklchToLinear(L, C, H) {
  const h = H * Math.PI / 180, A = C * Math.cos(h), B = C * Math.sin(h);
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s
  ];
}
var inGamut = (rgb) => rgb.every((c) => c >= -1e-4 && c <= 1 + 1e-4);
function oklchToHex(L, C, H) {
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
function luminance(hex) {
  const [r, g, b] = linearRgb(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
var REF_LIGHT = 0.72;
var REF_DARK = 0.065;
var AA = 4.6;
var REF_LIGHT_VIVID = 0.5;
function readable(L, C, H, dark, refLight = REF_LIGHT) {
  for (let i = 0; i < 60; i++) {
    const hex = oklchToHex(L, C, H), y = luminance(hex);
    if (dark ? (y + 0.05) / (REF_DARK + 0.05) >= AA : (refLight + 0.05) / (y + 0.05) >= AA) return hex;
    L = Math.min(0.99, Math.max(0.05, L + (dark ? 0.01 : -0.01)));
  }
  return oklchToHex(L, C, H);
}
function hslHue(hex) {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), d = mx - Math.min(r, g, b);
  if (!d) return 0;
  const h = mx === r ? (g - b) / d % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return Math.round((h * 60 + 360) % 360);
}
function retroColors(base, dark, vivid = false) {
  const H = base.H;
  if (vivid) {
    const c2 = base.C < 0.04 ? 0.012 : base.C * (dark ? 0.5 : 0.45);
    const t2 = (L, k = 1) => oklchToHex(L, c2 * k, H);
    return dark ? { rPaper: t2(0.29), rPrimary: t2(0.23), rActive: t2(0.17), rDesk: t2(0.17), rFrame: t2(0.4), rOutline: t2(0.62), rShadow: t2(0.08), rRule: t2(0.36), rInk: t2(0.96, 0.3), rMuted: t2(0.84, 0.5) } : { rPaper: t2(0.965), rPrimary: t2(0.8), rActive: t2(0.72), rDesk: t2(0.7), rFrame: t2(0.7), rOutline: t2(0.24), rShadow: t2(0.38), rRule: t2(0.74), rInk: t2(0.2, 0.6), rMuted: t2(0.32, 0.7) };
  }
  const c = base.C < 0.04 ? 0.01 : base.C * (dark ? 0.22 : 0.32);
  const t = (L, k = 1) => oklchToHex(L, c * k, H);
  return dark ? { rPaper: t(0.2), rPrimary: t(0.16), rActive: t(0.12), rDesk: t(0.12), rFrame: t(0.34), rOutline: t(0.58), rShadow: t(0.08), rRule: t(0.3), rInk: t(0.95, 0.3), rMuted: t(0.8, 0.5) } : { rPaper: t(0.985), rPrimary: t(0.93), rActive: t(0.86), rDesk: t(0.8), rFrame: t(0.8), rOutline: t(0.24), rShadow: t(0.4), rRule: t(0.86), rInk: t(0.22, 0.5), rMuted: t(0.34, 0.6) };
}
var ROTATIONS = { analogous: [330, 30], split: [150, 210], triadic: [120, 240] };
function palette(accent, harmony = "single", dark = false, tint = "soft") {
  const hex = ACCENT_HEX[accent] || ACCENT_HEX[ACCENT_ALIASES[accent]] || ACCENT_HEX.green;
  const base = hexToOklch(hex);
  const H = base.H, gray = base.C < 0.04, vivid = tint === "vivid";
  const C0 = gray ? 0.012 : 0.135, Cs = gray ? 8e-3 : 0.05, Cp = gray ? 0.02 : dark ? 0.13 : 0.17, Ct = gray ? 4e-3 : 0.028;
  const kind = String(harmony || "single").replace("-flip", ""), flip = /-flip$/.test(harmony || "");
  let extra = [[0, 1, 0], [0, 1, 0]];
  if (ROTATIONS[kind]) extra = [[ROTATIONS[kind][0], 1, 0], [ROTATIONS[kind][1], 1, 0]];
  if (kind === "mono") extra = [[0, 0.75, dark ? 0.08 : -0.1], [0, 0.4, dark ? -0.03 : 0.02]];
  if (flip) extra = [extra[1], extra[0]];
  const tone = ([dh, kc, dl]) => {
    const h = (H + dh) % 360;
    const yellowish = h > 75 && h < 135;
    return {
      fg: readable((dark ? 0.8 : 0.52) + dl, C0 * kc, h, dark, vivid ? REF_LIGHT_VIVID : REF_LIGHT),
      soft: oklchToHex(dark ? 0.31 : 0.925, Cs * Math.max(kc, 0.6), h),
      pop: oklchToHex((dark ? 0.66 : 0.76) + (yellowish ? dark ? 0.08 : 0.1 : 0), Cp * kc, h)
    };
  };
  const a1 = tone([0, 1, 0]), a2 = tone(extra[0]), a3 = tone(extra[1]);
  const t = (L, k = 1) => oklchToHex(L, Ct * k, H);
  return {
    accent: a1.fg,
    soft: a1.soft,
    pop: a1.pop,
    ink: dark ? "#101114" : "#ffffff",
    accent2: a2.fg,
    soft2: a2.soft,
    pop2: a2.pop,
    accent3: a3.fg,
    soft3: a3.soft,
    pop3: a3.pop,
    // teintes neutres (papier, faces, traits) penchées vers l'accent
    paper: dark ? t(0.17) : t(0.945, 1.1),
    paper2: dark ? t(0.14) : t(0.9, 1.3),
    face: dark ? t(0.225) : t(0.99, 0.4),
    face2: dark ? t(0.27) : t(0.94, 0.9),
    face3: dark ? t(0.33) : t(0.875, 1.2),
    line: dark ? t(0.07, 0.6) : t(0.27, 0.9),
    rule: dark ? t(0.38) : t(0.8, 1.1),
    inkT: dark ? t(0.94, 0.4) : t(0.22, 0.8),
    mutedT: dark ? t(0.8, 0.5) : t(0.38, 0.8),
    hue: hslHue(a1.fg),
    ...retroColors(base, dark, vivid)
  };
}

// src/application/store.ts
function finalizeChange(prev, next, { now: now2, writer, toLocalMs }) {
  return commitStamp(prev, compactHistory(anchorPlanned(next, toLocalMs), now2), now2, writer);
}
var Store = class {
  current;
  listeners = /* @__PURE__ */ new Set();
  sync = null;
  deps;
  constructor(initial, deps) {
    this.current = initial;
    this.deps = deps;
  }
  get state() {
    return this.current;
  }
  /** Branche la synchronisation (les modifications datées lui sont signalées). */
  attachSync(sync) {
    this.sync = sync;
  }
  subscribe(listener) {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  /** Applique une modification ; renvoie false s'il n'y avait rien à changer. */
  commit(next, { auto = false } = {}) {
    if (!next || next === this.current) return false;
    const now2 = this.deps.now();
    if (!auto) next = markNewStarts(this.current, next, this.deps.deviceId);
    if (auto && !(this.sync && this.sync.isFresh)) {
      this.set(compactHistory(anchorPlanned(next, this.deps.toLocalMs), now2), "local");
      return true;
    }
    this.set(finalizeChange(this.current, next, { now: now2, writer: this.deps.writerId, toLocalMs: this.deps.toLocalMs }), "local");
    this.sync?.localChanged();
    return true;
  }
  /** Remplace l'état par une version venue du serveur (utilisé par la synchronisation). */
  replaceFromSync(next) {
    if (next !== this.current) this.set(next, "sync");
  }
  set(next, source) {
    this.current = next;
    this.deps.save(next);
    for (const l of this.listeners) l(next, source);
  }
};

// src/application/sync-engine.ts
var DEFAULT_TIMINGS = { debounceMs: 400, txTimeoutMs: 2e4, retryMs: 15e3, relistenMs: 5e3 };
var TIMEOUT = { code: "timeout" };
function errorDetail(e) {
  const x = e;
  if (x && x === TIMEOUT) return "d\xE9lai d\xE9pass\xE9";
  const code = x && typeof x.code === "string" ? x.code : "";
  const message = x && typeof x.message === "string" ? x.message : String(e ?? "");
  return (code ? code + (message ? " : " : "") : "") + message.slice(0, 200);
}
var SyncEngine = class {
  remote = null;
  key = "";
  base = null;
  /** Une première version du serveur (ou du cache) est arrivée : on peut envoyer. */
  ready = false;
  /** La dernière version reçue vient du serveur (pas du cache) depuis le dernier retour sur l'appli. */
  fresh = false;
  staleSinceMs;
  sending = false;
  sendAgain = false;
  /**
   * Versions envoyées dont on ne sait pas si elles ont été écrites (réponse perdue, délai dépassé,
   * appli fermée pendant l'envoi). Si le serveur montre l'une d'elles, c'est notre propre écriture :
   * un ancêtre de l'état local, pas une modification venue d'ailleurs (sinon, fausse « modification
   * simultanée », et le minuteur pouvait s'arrêter).
   */
  unconfirmed = [];
  /** Contenu de ces versions (gardé tant que l'appli tourne) : la bonne base si le serveur en descend. */
  unconfirmedStates = /* @__PURE__ */ new Map();
  /** Version du serveur reçue pendant un envoi : traitée juste après. */
  deferred = null;
  unlisten = null;
  timers = { send: null, retry: null, relisten: null };
  host;
  clock;
  timings;
  constructor(host, clock, timings = {}) {
    this.host = host;
    this.clock = clock;
    this.timings = { ...DEFAULT_TIMINGS, ...timings };
    this.staleSinceMs = clock.now();
  }
  // ------------------------------------------------------------------ état de la synchro
  get connected() {
    return this.remote !== null;
  }
  /** Les données sont-elles à jour (version reçue du serveur depuis le dernier retour sur l'appli) ? */
  get isFresh() {
    return this.connected && this.fresh;
  }
  /** Depuis quand l'appareil attend une version fraîche. */
  get staleSince() {
    return this.staleSinceMs;
  }
  /** L'état local a-t-il été modifié depuis la dernière version connue du serveur ? */
  get hasLocalChanges() {
    return this.connected && !sameVersion(this.host.getState(), this.base);
  }
  // ------------------------------------------------------------------ connexion
  /** Se connecte à un document ; `key` identifie le compte (la base enregistrée lui est propre). */
  connect(remote, key) {
    this.disconnect();
    this.remote = remote;
    this.key = key;
    const memory = this.host.loadMemory(key);
    this.unconfirmed = memory ? memory.unconfirmed : [];
    for (const content of memory ? memory.unconfirmedStates : []) {
      if (this.unconfirmed.some((v) => sameVersion(v, content))) this.unconfirmedStates.set(versionId(content), content);
    }
    if (memory && memory.base) this.base = memory.base;
    else this.setBase(this.host.getState());
    this.ready = false;
    this.fresh = false;
    this.staleSinceMs = this.clock.now();
    this.host.showStatus("connexion\u2026");
    this.listen();
  }
  disconnect() {
    for (const t of Object.values(this.timers)) this.clock.clearTimeout(t);
    if (this.unlisten) {
      try {
        this.unlisten();
      } catch {
      }
    }
    this.unlisten = null;
    this.remote = null;
    this.ready = false;
    this.fresh = false;
    this.unconfirmed = [];
    this.unconfirmedStates.clear();
  }
  listen() {
    const remote = this.remote;
    if (!remote) return;
    this.unlisten = remote.listen(
      (raw, fromServer) => {
        if (remote === this.remote) this.receive(raw, fromServer);
      },
      (e) => {
        if (remote !== this.remote) return;
        this.fresh = false;
        this.host.showStatus("hors ligne", errorDetail(e));
        this.clock.clearTimeout(this.timers.relisten);
        this.timers.relisten = this.clock.setTimeout(() => {
          if (remote !== this.remote) return;
          try {
            this.unlisten?.();
          } catch {
          }
          this.listen();
          this.refresh();
        }, this.timings.relistenMs);
      }
    );
  }
  /** Plus à jour (retour sur l'appli, réveil, réseau revenu) : relit le serveur tout de suite. */
  refresh() {
    const remote = this.remote;
    if (!remote) return;
    this.fresh = false;
    this.staleSinceMs = this.clock.now();
    remote.fetch().then(
      (raw) => {
        if (remote === this.remote) this.receive(raw, true);
      },
      () => {
      }
    );
  }
  /** À appeler après chaque modification locale datée : elle sera envoyée (regroupée). */
  localChanged(delay = this.timings.debounceMs) {
    if (!this.remote || !this.ready) return;
    this.clock.clearTimeout(this.timers.send);
    this.timers.send = this.clock.setTimeout(() => void this.send(), delay);
  }
  /**
   * Le réseau est coupé : l'appareil n'est plus à jour. Ses changements automatiques ne seront pas
   * datés (un autre appareil, lui à jour, les fait aussi) ; ceux de Florine, si.
   */
  offline() {
    this.fresh = false;
    this.staleSinceMs = this.clock.now();
  }
  /** Le réseau est revenu. */
  online() {
    this.refresh();
    if (this.hasLocalChanges) this.localChanged(0);
  }
  // ------------------------------------------------------------------ réception
  /** Une version du serveur arrive (écoute ou relecture). `fromServer` : pas une copie du cache. */
  receive(raw, fromServer) {
    if (!this.remote) return;
    if (this.sending) {
      if (!this.deferred || versionTime2(raw) >= versionTime2(this.deferred.raw)) this.deferred = { raw, fromServer: fromServer || this.deferred?.fromServer === true };
      return;
    }
    this.ready = true;
    if (fromServer) {
      this.fresh = true;
      this.host.showStatus("synchronis\xE9");
    }
    if (!raw) {
      if (!fromServer) return;
      this.base = null;
      if (this.host.getState().updatedAtMs > 0) this.localChanged(0);
      return;
    }
    const server = normalizeState(raw);
    const local = this.host.getState();
    const ours = this.unconfirmed.findIndex((v) => sameVersion(v, server));
    if (ours >= 0) {
      this.forgetUnconfirmedUpTo(ours);
      this.setBase(server);
      if (this.hasLocalChanges) this.localChanged(0);
      return;
    }
    this.adoptLandedWrite(server);
    if (sameVersion(server, this.base)) {
      if (this.hasLocalChanges) this.localChanged(0);
      else if (fromServer && !sameData(withoutDeviceFields(local), withoutDeviceFields(server))) this.host.replaceState(carryLocalFlags(local, server));
      return;
    }
    if (this.base && server.updatedAtMs < this.base.updatedAtMs) {
      if (this.hasLocalChanges) this.localChanged(0);
      return;
    }
    if (!this.hasLocalChanges) this.host.replaceState(carryLocalFlags(local, server));
    else {
      const merged = mergeStates(local, server, this.base, this.clock.now(), this.host.writerId);
      this.host.replaceState(carryLocalFlags(local, merged.state));
      this.host.showConflicts(merged.conflicts);
    }
    this.setBase(server);
    if (this.hasLocalChanges) this.localChanged(0);
  }
  /**
   * Le serveur descend-il d'un de nos envois non confirmés ? Alors cet envoi a bien été écrit : il
   * devient la base (c'est l'ancêtre commun de l'état local et du serveur).
   */
  adoptLandedWrite(server) {
    const landed = this.landedWrite(server);
    if (!landed) return;
    this.forgetUnconfirmedUpTo(this.unconfirmed.findIndex((v) => sameVersion(v, landed)));
    this.setBase(landed);
  }
  /** Le plus récent de nos envois non confirmés dont le serveur descend (si on connaît son contenu). */
  landedWrite(server) {
    for (let i = this.unconfirmed.length - 1; i >= 0; i--) {
      const content = this.unconfirmedStates.get(versionId(this.unconfirmed[i]));
      if (content && descendsFrom(server, content)) return content;
    }
    return null;
  }
  forgetUnconfirmedUpTo(index) {
    for (const v of this.unconfirmed.slice(0, index + 1)) this.unconfirmedStates.delete(versionId(v));
    this.unconfirmed = this.unconfirmed.slice(index + 1);
  }
  setBase(state2) {
    this.base = state2;
    this.remember();
  }
  remember() {
    const contents = this.unconfirmed.map((v) => this.unconfirmedStates.get(versionId(v))).filter((x) => !!x);
    this.host.saveMemory(this.key, { base: this.base, unconfirmed: this.unconfirmed, unconfirmedStates: contents });
  }
  /** Oublie un envoi qui n'a pas pu être écrit (il n'a jamais atteint le serveur). */
  forgetUnsent(sent) {
    this.unconfirmed = this.unconfirmed.filter((v) => !sameVersion(v, sent));
    this.unconfirmedStates.delete(versionId(sent));
    this.remember();
  }
  // ------------------------------------------------------------------ envoi
  async send() {
    const remote = this.remote;
    if (!remote || !this.ready) return;
    if (this.sending) {
      this.sendAgain = true;
      return;
    }
    if (!this.hasLocalChanges) return;
    this.sending = true;
    this.clock.clearTimeout(this.timers.retry);
    const sent = this.host.getState();
    const known = this.base;
    const ancestors = [known, ...this.unconfirmed];
    const isNew = !this.unconfirmed.some((v) => sameVersion(v, sent));
    if (isNew) this.unconfirmed = [...this.unconfirmed, { updatedAtMs: sent.updatedAtMs, writer: sent.writer }].slice(-20);
    this.unconfirmedStates.set(versionId(sent), sent);
    this.remember();
    let conflicts = [];
    let result = null;
    let reached = false, abandoned = false;
    const startedAt = this.clock.now();
    let readAfterMs = 0;
    try {
      result = await this.withTimeout(
        remote.transact((raw) => {
          if (abandoned) return { state: sent, write: false };
          if (!reached) readAfterMs = this.clock.now() - startedAt;
          reached = true;
          conflicts = [];
          const server = raw ? normalizeState(raw) : null;
          if (!server || ancestors.some((v) => sameVersion(server, v))) return { state: sent, write: true };
          const merged = mergeStates(sent, server, this.landedWrite(server) ?? known, this.clock.now(), this.host.writerId);
          conflicts = merged.conflicts;
          return { state: merged.state, write: !sameVersion(merged.state, server) };
        })
      );
    } catch (e) {
      abandoned = true;
      if (!reached && isNew) this.forgetUnsent(sent);
      if (remote === this.remote) {
        this.fresh = false;
        const code = e?.code;
        const detail = e === TIMEOUT ? reached ? `d\xE9lai d\xE9pass\xE9 : serveur lu en ${Math.round(readAfterMs / 1e3)} s, l'\xE9criture n'a pas r\xE9pondu` : "d\xE9lai d\xE9pass\xE9 : le serveur n'a jamais r\xE9pondu \xE0 la lecture" : errorDetail(e);
        this.host.showStatus(code === "invalid_argument" ? "lecture seule" : "non synchronis\xE9", detail);
        this.timers.retry = this.clock.setTimeout(() => {
          if (this.hasLocalChanges) this.localChanged(0);
        }, this.timings.retryMs);
      }
    }
    this.sending = false;
    if (result && remote === this.remote) {
      this.host.showStatus("synchronis\xE9");
      const written = result.state;
      this.unconfirmed = [];
      this.unconfirmedStates.clear();
      this.setBase(written);
      if (written !== sent) {
        const now2 = this.host.getState();
        const next = now2 === sent ? written : mergeStates(now2, written, sent, this.clock.now(), this.host.writerId).state;
        this.host.replaceState(carryLocalFlags(now2, next));
      }
      this.host.showConflicts(conflicts);
    }
    const deferred = this.deferred;
    this.deferred = null;
    if (deferred) this.receive(deferred.raw, deferred.fromServer);
    if (this.sendAgain) {
      this.sendAgain = false;
      if (result) this.localChanged(0);
    } else if (result && this.hasLocalChanges) this.localChanged(0);
  }
  withTimeout(p) {
    return new Promise((resolve, reject) => {
      const t = this.clock.setTimeout(() => reject(TIMEOUT), this.timings.txTimeoutMs);
      p.then(
        (v) => {
          this.clock.clearTimeout(t);
          resolve(v);
        },
        (e) => {
          this.clock.clearTimeout(t);
          reject(e);
        }
      );
    });
  }
};
var versionTime2 = (raw) => Number(raw?.updatedAtMs) || 0;
var withoutDeviceFields = (s) => ({ ...s, lists: s.lists.map((l) => ({ ...l, alertedTaskId: null })) });

// src/infrastructure/storage.ts
var KEYS = {
  /** L'état de l'appli (même clé depuis la v2 : les anciennes données sont migrées à la lecture). */
  state: "sablier.v2",
  /** Mémoire de la synchro : dernière version connue du serveur, envois non confirmés. */
  syncMemory: "sablier.syncBase",
  /** Identifiant persistant de l'appareil. */
  device: "sablier.device",
  /** Configuration Firebase collée dans l'appli. */
  firebaseConfig: "sablier.firebaseConfig",
  recentEmoji: "sablier.recentEmoji",
  /** Appli Android : notification « minuteur en cours » (on/off). */
  ongoing: "sablier.ongoing",
  /** Appli Android : alarmes de toutes les tâches, ou seulement de celles lancées ici. */
  alarmScope: "sablier.alarmScope"
};
function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
  }
}
function readJson(key) {
  try {
    return JSON.parse(read(key) ?? "null");
  } catch {
    return null;
  }
}
function loadState() {
  try {
    return normalizeState(readJson(KEYS.state));
  } catch {
    return createState();
  }
}
var saveState = (state2) => write(KEYS.state, JSON.stringify(state2));
function loadSyncMemory(accountKey) {
  const raw = readJson(KEYS.syncMemory);
  if (!raw || raw.key !== accountKey || !raw.state) return null;
  const unconfirmed = Array.isArray(raw.unconfirmed) ? raw.unconfirmed.filter((v) => v && typeof v.updatedAtMs === "number") : [];
  const contents = Array.isArray(raw.unconfirmedStates) ? raw.unconfirmedStates : raw.lastUnconfirmed ? [raw.lastUnconfirmed] : [];
  return { base: normalizeState(raw.state), unconfirmed, unconfirmedStates: contents.map((x) => normalizeState(x)) };
}
function saveSyncMemory(accountKey, memory) {
  write(KEYS.syncMemory, JSON.stringify({ key: accountKey, state: memory.base, unconfirmed: memory.unconfirmed, unconfirmedStates: memory.unconfirmedStates }));
}
function deviceId() {
  let id = read(KEYS.device);
  if (!id) {
    id = newId();
    write(KEYS.device, id);
    if (read(KEYS.device) !== id) return id;
  }
  return id;
}
function sessionId() {
  try {
    let id = sessionStorage.getItem("sablier.client");
    if (!id) {
      id = newId();
      sessionStorage.setItem("sablier.client", id);
    }
    return id;
  } catch {
    return newId();
  }
}
var loadFirebaseConfig = () => readJson(KEYS.firebaseConfig);
var hasSavedFirebaseConfig = () => read(KEYS.firebaseConfig) !== null;
var saveFirebaseConfig = (cfg) => write(KEYS.firebaseConfig, cfg ? JSON.stringify(cfg) : null);
function recentEmoji() {
  const r = readJson(KEYS.recentEmoji);
  return Array.isArray(r) ? r.filter((x) => typeof x === "string") : [];
}
function pushRecentEmoji(emoji) {
  write(KEYS.recentEmoji, JSON.stringify([emoji, ...recentEmoji().filter((x) => x !== emoji)].slice(0, 16)));
}
var ongoingEnabled = () => read(KEYS.ongoing) !== "off";
var setOngoingEnabled = (on) => write(KEYS.ongoing, on ? "on" : "off");
var alarmScope = () => read(KEYS.alarmScope) || "all";
var setAlarmScope = (scope) => write(KEYS.alarmScope, scope);

// src/infrastructure/android.ts
function notifications() {
  const cap = window.Capacitor;
  const native = cap && typeof cap.isNativePlatform === "function" && cap.isNativePlatform();
  return native && cap.Plugins && cap.Plugins.LocalNotifications || null;
}
function timerPlugin() {
  if (!notifications()) return null;
  const cap = window.Capacitor;
  return cap.Plugins && cap.Plugins.SablierTimer || (typeof cap.registerPlugin === "function" ? cap.registerPlugin("SablierTimer") : null);
}
var isNative = () => !!notifications();
var ready = Promise.resolve();
var queue = Promise.resolve();
var lastAlarmsKey = null;
var deliveredKey = null;
var lastOngoing = null;
function setupAlarms() {
  const ln = notifications();
  if (!ln) return;
  ready = (async () => {
    try {
      await ln.requestPermissions();
    } catch {
    }
    try {
      await ln.createChannel({ id: "sablier", name: "Fin des t\xE2ches", importance: 5, visibility: 1, vibration: true });
    } catch {
    }
  })();
}
function cleanDelivered(ln, state2) {
  const live = state2.lists.filter(isListRunning).map((l) => l.active.taskId);
  const key = JSON.stringify(live);
  if (key === deliveredKey || typeof ln.getDeliveredNotifications !== "function") return;
  deliveredKey = key;
  queue = queue.then(async () => {
    try {
      const { notifications: shown } = await ln.getDeliveredNotifications();
      const stale = (shown || []).filter((n) => !(n.extra && live.includes(n.extra.taskId)));
      if (stale.length) await ln.removeDeliveredNotifications({ notifications: stale });
    } catch {
    }
  });
}
function clearDelivered() {
  const ln = notifications();
  if (!ln || typeof ln.removeAllDeliveredNotifications !== "function") return;
  deliveredKey = null;
  queue = queue.then(() => ln.removeAllDeliveredNotifications()).catch(() => {
  });
}
function syncAlarms(state2, now2, opts = {}) {
  const ln = notifications();
  if (!ln) return;
  cleanDelivered(ln, state2);
  const alarms = upcomingAlarms(state2, now2, opts);
  const key = JSON.stringify(alarms.map((a) => [a.id, a.atMs, a.title, a.listName, a.kind]));
  if (key === lastAlarmsKey) return;
  lastAlarmsKey = key;
  queue = queue.then(async () => {
    await ready;
    try {
      const pending = await ln.getPending();
      if (pending.notifications.length) await ln.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
      if (!alarms.length) return;
      await ln.schedule({
        notifications: alarms.map((a) => ({
          id: a.id,
          title: a.kind === "warn" ? `\u23F3 ${a.listName}` : `\u23F0 ${a.listName}`,
          body: a.kind === "warn" ? `${a.emoji} \xAB ${a.title} \xBB : plus que ${a.leftMin} min` : `${a.emoji} \xAB ${a.title} \xBB : temps \xE9coul\xE9`,
          channelId: "sablier",
          autoCancel: true,
          // toucher la notification la retire
          extra: { taskId: a.taskId, listId: a.listId, kind: a.kind },
          schedule: { at: new Date(a.atMs), allowWhileIdle: true }
        }))
      });
    } catch {
    }
  });
}
function setupOngoing(onAction) {
  const tp = timerPlugin();
  if (!tp || typeof tp.addListener !== "function") return;
  try {
    tp.addListener("action", (d) => onAction(d || {}));
  } catch {
  }
}
function syncOngoing(state2, now2, { enabled = true } = {}) {
  const tp = timerPlugin();
  if (!tp) return;
  const info = enabled ? ongoingInfo(state2, now2) : null;
  if (!info) {
    if (lastOngoing !== "none") {
      lastOngoing = "none";
      Promise.resolve(tp.hide()).catch(() => {
      });
    }
    return;
  }
  const prev = lastOngoing && lastOngoing !== "none" ? lastOngoing : null;
  if (prev && prev.listId === info.listId && prev.title === info.title && prev.text === info.text && Math.abs(prev.endAtMs - info.endAtMs) < 1500) return;
  lastOngoing = info;
  Promise.resolve(tp.show(info)).catch(() => {
    lastOngoing = null;
  });
}
async function batteryStatus() {
  const tp = timerPlugin();
  if (!tp || typeof tp.batteryStatus !== "function") return null;
  try {
    return await tp.batteryStatus();
  } catch {
    return null;
  }
}
function openBatterySettings() {
  const tp = timerPlugin();
  if (tp && typeof tp.openBatterySettings === "function") Promise.resolve(tp.openBatterySettings()).catch(() => {
  });
}
function keepAwake(on) {
  const tp = timerPlugin();
  if (tp && typeof tp.keepAwake === "function") Promise.resolve(tp.keepAwake({ on: !!on })).catch(() => {
  });
}

// src/ui/dom.ts
var $ = (id) => document.getElementById(id);
var $input = (id) => $(id);
var esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
var plural = (n, word) => `${n} ${word}${n > 1 ? "s" : ""}`;
var fmtSpent = (sec) => sec < 60 ? `${Math.floor(sec)} s` : fmtDuration(Math.round(sec / 60));
var setText = (el, txt) => {
  if (el.textContent !== txt) el.textContent = txt;
};
function linkify(text) {
  return esc(text).replace(/https?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]]/g, (u) => {
    const bare = u.replace(/^https?:\/\//, "");
    const label = bare.length > 34 ? bare.split("/")[0] + "/\u2026" : bare;
    return `<a href="${u}" target="_blank" rel="noopener noreferrer" title="${u}">${label}</a>`;
  });
}
function setNotes(el, text) {
  const key = text || "";
  if (el.dataset.key === key) return;
  el.dataset.key = key;
  el.innerHTML = key ? linkify(key) : "";
  el.hidden = !key;
}
var coarsePointer = () => !!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
var reduceMotion = () => !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
function swallowNextClick(ms = 450) {
  const swallow = (ev) => {
    ev.stopPropagation();
    ev.preventDefault();
    window.removeEventListener("click", swallow, true);
  };
  window.addEventListener("click", swallow, true);
  setTimeout(() => window.removeEventListener("click", swallow, true), ms);
}

// src/ui/feedback.ts
var undoState = null;
var toastTimer;
var restore = () => {
};
function initFeedback(onUndo) {
  restore = onUndo;
  $("toastUndo").addEventListener("click", () => {
    const previous = undoState;
    undoState = null;
    if (previous) restore(previous);
    $("toast").hidden = true;
  });
  $("celebrate").addEventListener("click", () => {
    $("celebrate").hidden = true;
  });
}
function showToast(message, undo = null) {
  undoState = undo;
  $("toastMsg").textContent = message;
  $("toastUndo").hidden = !undo;
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    $("toast").hidden = true;
    undoState = null;
  }, undo ? 6e3 : 5e3);
}
function celebrate(listName, settings) {
  const box = $("celebrate");
  $("celebrateTitle").textContent = "Liste termin\xE9e !";
  $("celebrateSub").textContent = listName;
  box.querySelectorAll(".confetti").forEach((c) => c.remove());
  const pl = palette(settings.accent, settings.harmony);
  const colors = [pl.accent, pl.pop, pl.accent2, pl.pop2, pl.accent3, pl.pop3, "#D9A752"];
  for (let i = 0; i < 40; i++) {
    const c = document.createElement("span");
    c.className = "confetti";
    c.style.left = Math.random() * 100 + "%";
    c.style.background = colors[i % colors.length];
    c.style.animationDelay = (Math.random() * 0.8).toFixed(2) + "s";
    box.appendChild(c);
  }
  box.hidden = false;
  setTimeout(() => {
    box.hidden = true;
  }, 3500);
}
var isCelebrating = () => !$("celebrate").hidden;
var stopCelebrating = () => {
  $("celebrate").hidden = true;
};
function flashTimeUp() {
  document.body.classList.add("timeup");
  setTimeout(() => document.body.classList.remove("timeup"), 3200);
}

// src/ui/app.ts
var VIEWS = ["list", "later", "done", "routines", "routine-edit", "settings", "focus"];
var app = {
  store: void 0,
  sync: void 0,
  view: "list",
  draft: null
};
var now = () => Date.now();
var state = () => app.store.state;
var cur = () => currentList(state());
var listOf = (taskId2) => state().lists.find((l) => l.tasks.some((t) => t.id === taskId2)) || null;
var routineById = (id) => state().routines.find((r) => r.id === id);
var renderers = [];
var liveUpdaters = [];
var onRender = (fn) => {
  renderers.push(fn);
};
var onLiveUpdate = (fn) => {
  liveUpdaters.push(fn);
};
function render() {
  if (app.view === "focus" && !activeTask(state(), cur().id)) app.view = "list";
  if (app.view === "routine-edit" && !app.draft) app.view = "routines";
  for (const r of renderers) r();
  liveUpdate(now());
}
function liveUpdate(t) {
  for (const u of liveUpdaters) u(t);
}
function commit(next, opts = {}) {
  const previous = state();
  if (!next || next === previous) return false;
  const before = opts.celebrateList ? getList(previous, opts.celebrateList) : null;
  app.store.commit(next, { auto: opts.auto });
  if (opts.toast) showToast(opts.toast, opts.undoable ? previous : null);
  if (before && before.tasks.length > 0 && isListCleared(state(), before.id)) celebrate(before.name, state().settings);
  return true;
}
function viewFromHash() {
  const h = location.hash.replace("#", "");
  return VIEWS.includes(h) ? h : "list";
}
function go(v) {
  app.view = VIEWS.includes(v) ? v : "list";
  if (location.hash.replace("#", "") !== app.view) {
    try {
      history.replaceState(null, "", "#" + app.view);
    } catch {
    }
  }
  const ae = document.activeElement;
  if (ae && ae !== document.body && ae.blur) ae.blur();
  render();
  $("main").scrollTop = 0;
}

// src/ui/icons.ts
var ICONS = {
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
  done: ["M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM8 12.5l2.8 2.8L16 9.5"],
  repeat: ["M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4M21 13v2a3 3 0 0 1-3 3H3"],
  settings: ["M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1M15 4v4M9 10v4M17 16v4"],
  skip: ["M5 5l9 7-9 7zM19 5v14"],
  dup: ["M8 8h11v11H8zM5 16V5h11"],
  sound: ["M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 0 1 0 7"],
  edit: ["M4 20h4L19 9l-4-4L4 16z"],
  reset: ["M3.5 12a8.5 8.5 0 1 0 2.6-6.1M3.5 4v4.5H8"],
  flag: ["M5 21V4M5 4h12l-2.5 4L17 12H5"]
};
function icon(name) {
  const [d, fill, sw] = ICONS[name] || ICONS.more;
  return `<svg class="ic${fill ? " fill" : ""}" viewBox="0 0 24 24" aria-hidden="true"${sw ? ` style="stroke-width:${sw}"` : ""}><path d="${d}"/></svg>`;
}
function decorateStaticIcons() {
  document.querySelectorAll("[data-icon]").forEach((el) => el.insertAdjacentHTML("afterbegin", icon(el.dataset.icon)));
}
function setButton(el, name, label) {
  const key = name + "|" + label;
  if (el.dataset.key === key) return;
  el.dataset.key = key;
  el.innerHTML = icon(name) + `<span>${esc(label)}</span>`;
  el.setAttribute("aria-label", label);
}

// src/ui/dial.ts
function piePath(fraction, cx, cy, r) {
  const f = clamp(Number(fraction) || 0, 0, 1);
  const n = (v) => String(Math.round(v * 100) / 100);
  if (f <= 0) return "";
  if (f >= 1) return `M${n(cx)} ${n(cy - r)} A${n(r)} ${n(r)} 0 1 1 ${n(cx - 0.01)} ${n(cy - r)} Z`;
  const a = f * 2 * Math.PI;
  const x = cx + r * Math.sin(a), y = cy - r * Math.cos(a);
  return `M${n(cx)} ${n(cy)} L${n(cx)} ${n(cy - r)} A${n(r)} ${n(r)} 0 ${f > 0.5 ? 1 : 0} 1 ${n(x)} ${n(y)} Z`;
}
var dialFraction = (remainingSec2) => clamp((Number(remainingSec2) || 0) / 3600, 0, 1);
function buildDialMarks(g) {
  const NS = "http://www.w3.org/2000/svg";
  for (let m = 0; m < 60; m++) {
    const a = m / 60 * 2 * Math.PI, major = m % 5 === 0;
    const r1 = 95, r2 = major ? 83 : 89;
    const l = document.createElementNS(NS, "line");
    l.setAttribute("class", major ? "tick major" : "tick");
    l.setAttribute("x1", (120 - r1 * Math.sin(a)).toFixed(2));
    l.setAttribute("y1", (120 - r1 * Math.cos(a)).toFixed(2));
    l.setAttribute("x2", (120 - r2 * Math.sin(a)).toFixed(2));
    l.setAttribute("y2", (120 - r2 * Math.cos(a)).toFixed(2));
    g.appendChild(l);
  }
  for (let m = 0; m < 60; m += 5) {
    const a = m / 60 * 2 * Math.PI;
    const t = document.createElementNS(NS, "text");
    t.setAttribute("class", "dial-num");
    t.setAttribute("x", (120 - 106 * Math.sin(a)).toFixed(2));
    t.setAttribute("y", (120 - 106 * Math.cos(a)).toFixed(2));
    t.textContent = String(m);
    g.appendChild(t);
  }
}
function setDial(path, remainingSec2) {
  const f = dialFraction(remainingSec2);
  path.setAttribute("d", piePath(f, 120, 120, 80));
  path.setAttribute("data-frac", String(Math.round(f * 1e4) / 1e4));
}

// src/ui/game-icons.ts
var GAME_ICONS = {
  mail: '<rect class="f-w" x="6" y="12" width="36" height="25" rx="5"/><path class="ln" d="M8 15l16 11 16-11"/><circle class="f-r" cx="24" cy="26" r="3.6"/><path class="hl" d="M10 16.5v-0"/>',
  calendar: '<rect class="f-w" x="7" y="10" width="34" height="31" rx="6"/><path class="f-r" d="M7 16a6 6 0 0 1 6-6h22a6 6 0 0 1 6 6v3H7z"/><path class="ln" d="M16 6v7M32 6v7"/><rect class="f-y" x="26" y="26" width="8" height="8" rx="2"/><path class="ln" d="M14 26h5M14 33h5"/><path class="hl" d="M11 15.5h4"/>',
  phone: '<rect class="f-b" x="13" y="4" width="22" height="40" rx="6"/><rect class="f-l" x="17" y="9" width="14" height="25" rx="2.5"/><circle class="f-w" cx="24" cy="39" r="2"/><path class="hl" d="M20 12.5v6"/>',
  video: '<rect class="f-p" x="5" y="14" width="27" height="21" rx="6"/><path class="f-p" d="M32 21l10-6v19l-10-6z"/><circle class="f-r" cx="13" cy="21" r="2.6"/><path class="hl" d="M10 29h6"/>',
  chart: '<rect class="f-w" x="6" y="7" width="36" height="27" rx="4"/><path class="ln" d="M16 34l-4 9M32 34l4 9"/><rect class="f-t" x="12" y="21" width="6" height="8" rx="1.5"/><rect class="f-y" x="21" y="15" width="6" height="14" rx="1.5"/><rect class="f-r" x="30" y="11" width="6" height="18" rx="1.5"/>',
  laptop: '<rect class="f-d" x="10" y="9" width="28" height="21" rx="3.5"/><path class="f-s" d="M5 33h38l-3 6H8z"/><path class="ln f-none" d="M15 16l-3 3 3 3M20 23h6" style="stroke:var(--gi-g)"/><path class="hl" d="M14 13h5"/>',
  palette: '<path class="f-c" d="M24 6C13 6 5 13.5 5 23.5S12.5 42 22 42c4 0 5-2.5 4-5s0-5 4-5h5c4.5 0 8-3 8-8C43 13 34.5 6 24 6z"/><circle class="f-r" cx="15" cy="20" r="3.4"/><circle class="f-y" cx="23" cy="14" r="3.4"/><circle class="f-b" cx="32" cy="17" r="3.4"/><circle class="f-g" cx="14" cy="30" r="3.4"/>',
  pencil: '<rect class="f-w" x="9" y="7" width="24" height="32" rx="4"/><path class="ln" d="M14 15h12M14 21h12M14 27h7"/><path class="f-y" d="M37 16l5 5-15 15-6.5 1.5L22 31z"/><path class="f-k" d="M37 16l2.5-2.5a2.5 2.5 0 0 1 3.5 0l1.5 1.5a2.5 2.5 0 0 1 0 3.5L42 21z"/>',
  book: '<path class="f-w" d="M24 12c-5-3-11-4-18-3v28c7-1 13 0 18 3 5-3 11-4 18-3V9c-7-1-13 0-18 3z"/><path class="ln" d="M24 12v28"/><path class="ln" d="M11 16c3.5-.3 6.5.2 9 1.3M11 22c3.5-.3 6.5.2 9 1.3M28 17.3c2.5-1.1 5.5-1.6 9-1.3"/><path class="f-b" d="M6 37c7-1 13 0 18 3 5-3 11-4 18-3v4c-7-1-13 0-18 3-5-3-11-4-18-3z"/>',
  folder: '<path class="f-o" d="M5 14a4 4 0 0 1 4-4h9l4 4h17a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z"/><rect class="f-w" x="12" y="15" width="22" height="12" rx="2"/><path class="f-y" d="M5 21h38v15a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z"/><path class="hl" d="M9 25h6"/>',
  money: '<rect class="f-g" x="5" y="11" width="30" height="19" rx="4"/><circle class="f-w ns" cx="20" cy="20.5" r="4.5"/><circle class="f-y" cx="32" cy="30" r="11"/><circle class="ln" cx="32" cy="30" r="6.5"/><path class="hl" d="M25.5 25a7.5 7.5 0 0 1 4-3.5"/>',
  cap: '<path class="f-d" d="M24 9L3 18l21 9 21-9z"/><path class="f-d" d="M12 22v9c0 3 5 6 12 6s12-3 12-6v-9l-12 5z"/><path class="ln" d="M24 18l13 5v11" style="stroke:var(--gi-y)"/><circle class="f-y" cx="37" cy="36" r="2.6"/>',
  broom: '<path class="ln" d="M36 5L24 24" style="stroke-width:5;stroke:var(--gi-line)"/><path class="ln" d="M36 5L24 24" style="stroke-width:2;stroke:var(--gi-n)"/><path class="f-y" d="M20 21l10 6-4 16c-6-1-14-6-17-12z"/><path class="f-r" d="M20 21l10 6-1.6 4.5-11-6.5z"/><path class="ln" d="M16 30l-3 4M21 33l-3 6M25.5 35l-2 7"/>',
  laundry: '<rect class="f-w" x="8" y="5" width="32" height="38" rx="6"/><path class="ln" d="M8 13h32"/><circle class="f-r" cx="14" cy="9" r="1.6"/><circle class="f-s" cx="24" cy="28" r="10.5"/><path class="f-b" d="M14 30c3-2 6 1.5 10 0s7-2.5 10 0c-.5 5.5-5 9-10 9s-9.5-3.5-10-9z"/><path class="hl" d="M18 23a7.5 7.5 0 0 1 5-3.5"/>',
  pan: '<path class="ln" d="M33 27h12" style="stroke-width:7"/><path class="ln" d="M33 27h12" style="stroke-width:3;stroke:var(--gi-n)"/><circle class="f-d" cx="19" cy="27" r="15"/><path class="f-w" d="M9 26c0-6 5-10 10-9.5 3.5.4 4 3 7.5 4.3s3.5 6 .5 8.5-5.5.8-8.5 3.6-7.5 2-9-1.6-.5-2.8-.5-5.3z"/><circle class="f-y" cx="18.5" cy="26.5" r="4.2"/><path class="hl" d="M8.5 19a12 12 0 0 1 5-4.5"/>',
  plate: '<circle class="f-w" cx="24" cy="25" r="14"/><circle class="ln" cx="24" cy="25" r="9"/><path class="f-g" d="M18.5 23.5c2-4 7-5 10-2-3 3-7 4-10 2z"/><circle class="f-r" cx="27" cy="28.5" r="3"/><path class="ln" d="M4 8v7a3 3 0 0 0 6 0V8M7 8v34"/><path class="f-s" d="M44 8c-3.5 2-4.5 8-4.5 13H44v21"/>',
  cart: '<path class="ln" d="M3 8h6l5 22h24"/><path class="f-b" d="M11 13h32l-4 13H14z"/><circle class="f-d" cx="17" cy="37" r="3.6"/><circle class="f-d" cx="35" cy="37" r="3.6"/><circle class="f-g" cx="21" cy="10" r="4.5"/><rect class="f-o" x="27" y="5" width="9" height="9" rx="2"/><path class="hl" d="M15 17h7"/>',
  plant: '<path class="ln" d="M24 30V16"/><path class="f-g" d="M24 22c-1-8-7-12-15-11 0 8 6 12 15 11z"/><path class="f-t" d="M24 18c1-7 6-11 14-10 0 7-5 11-14 10z"/><path class="f-o" d="M11 29h26l-3 14H14z"/><path class="f-o" d="M9 26h30v5H9z"/><path class="hl" d="M14 34l1 5"/>',
  wrench: '<path class="f-s" d="M30 5a9 9 0 0 0-8.5 12L6 32.5a3.5 3.5 0 0 0 5 5L26.5 22A9 9 0 0 0 38.5 13l-5.5 5-5-1-1-5 5-5.5A9 9 0 0 0 30 5z"/><path class="f-y" d="M33 29l9 9-4.5 4.5-9-9z"/><path class="f-s" d="M20 21l9 9-4 4-9-9z"/><circle class="f-w ns" cx="9" cy="35" r="1.4"/>',
  paw: '<path class="f-n" d="M24 24c6 0 11 6 11 11 0 4-3 6-6 5.5-2.5-.4-3-1.5-5-1.5s-2.5 1.1-5 1.5c-3 .5-6-1.5-6-5.5 0-5 5-11 11-11z"/><ellipse class="f-n" cx="11" cy="21" rx="4" ry="5"/><ellipse class="f-n" cx="19" cy="12" rx="4" ry="5.3"/><ellipse class="f-n" cx="29" cy="12" rx="4" ry="5.3"/><ellipse class="f-n" cx="37" cy="21" rx="4" ry="5"/><path class="hl" d="M18 30a6 6 0 0 1 3-3"/>',
  rabbit: '<path class="f-w" d="M15 22C11 14 11 5 15 4s7 8 7 16M33 22c4-8 4-17 0-18s-7 8-7 16"/><path class="f-k ns" d="M15.5 9c1-2.5 3-1 3.5 3l.5 6M32.5 9c-1-2.5-3-1-3.5 3l-.5 6"/><ellipse class="f-w" cx="24" cy="31" rx="15" ry="12.5"/><circle class="f-d ns" cx="18" cy="29" r="2"/><circle class="f-d ns" cx="30" cy="29" r="2"/><path class="f-k" d="M22 33.5h4l-2 2z"/><circle class="f-k ns" cx="13.5" cy="35" r="2.3" style="opacity:.6"/><circle class="f-k ns" cx="34.5" cy="35" r="2.3" style="opacity:.6"/>',
  people: '<circle class="f-c" cx="16" cy="16" r="6"/><path class="f-b" d="M5 41c0-8 5-14 11-14s11 6 11 14z"/><circle class="f-c" cx="32" cy="18" r="5.5"/><path class="f-k" d="M22 41c0-7 4.5-12.5 10-12.5S42 34 42 41z"/><path class="f-r" d="M24 10c-2-3-6-1-4 2l4 3.5 4-3.5c2-3-2-5-4-2z"/>',
  dumbbell: '<path class="f-s" d="M14 21h20v6H14z"/><rect class="f-r" x="6" y="12" width="8" height="24" rx="3"/><rect class="f-r" x="34" y="12" width="8" height="24" rx="3"/><rect class="f-d" x="2" y="17" width="4" height="14" rx="1.5"/><rect class="f-d" x="42" y="17" width="4" height="14" rx="1.5"/><path class="hl" d="M9 16v6"/>',
  lotus: '<path class="f-k" d="M24 8c5 5 6 13 0 22-6-9-5-17 0-22z"/><path class="f-k" d="M9 16c6 0 12 5 15 14-9 1-15-5-15-14zM39 16c-6 0-12 5-15 14 9 1 15-5 15-14z"/><path class="f-p" d="M4 27c6-1 13 1 20 3-7 4-15 4-20-3zM44 27c-6-1-13 1-20 3 7 4 15 4 20-3z"/><path class="ln" d="M8 39c5-2 10 2 16 0s11-2 16 0" style="stroke:var(--gi-b)"/>',
  health: '<path class="ln" d="M18 12V8a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v4"/><rect class="f-t" x="5" y="12" width="38" height="29" rx="6"/><path class="f-w" d="M20.5 18h7v6h6v7h-6v6h-7v-6h-6v-7h6z"/><path class="hl" d="M9 17v6"/>',
  pill: '<g transform="rotate(-40 24 24)"><path class="f-r" d="M24 13H16a11 11 0 0 0 0 22h8z"/><path class="f-w" d="M24 13h8a11 11 0 0 1 0 22h-8z"/><path class="hl" d="M12 19.5a6 6 0 0 1 5-2.5"/></g>',
  sleep: '<path class="f-n" d="M5 16v26M43 30v12"/><rect class="f-n" x="3" y="14" width="5" height="20" rx="2"/><path class="f-b" d="M8 28h35v8H8z"/><rect class="f-w" x="10" y="21" width="11" height="7" rx="3.5"/><path class="f-l" d="M21 24h18a4 4 0 0 1 4 4H21z"/><path class="ln" d="M28 6h7l-7 8h7M38 15h4l-4 4h4"/>',
  coffee: '<path class="f-w" d="M8 17h26v13a9 9 0 0 1-9 9h-8a9 9 0 0 1-9-9z"/><path class="ln" d="M34 21h3a5 5 0 0 1 0 10h-3"/><path class="f-n ns" d="M10.5 20h21v4h-21z"/><path class="ln" d="M16 5c-2 2.5 2 4 0 7M24 5c-2 2.5 2 4 0 7" style="stroke:var(--gi-s)"/><path class="ln" d="M6 43h30"/>',
  sneaker: '<path class="f-r" d="M4 31c0-6 2-14 6-17 3 3 8 4 11 3l4 7c5 1 15 3 18 8v3H4z"/><path class="f-w" d="M4 33h39v4a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z"/><path class="ln" d="M14 19l3 3M17 16l3 3" style="stroke:var(--gi-w)"/><path class="hl" d="M30 27h6"/>',
  suitcase: '<path class="ln" d="M18 12V8a3 3 0 0 1 3-3h6a3 3 0 0 1 3 3v4"/><rect class="f-o" x="6" y="12" width="36" height="28" rx="6"/><path class="ln" d="M15 12v28M33 12v28"/><circle class="f-b ns" cx="24" cy="24" r="3.5"/><circle class="f-d" cx="12" cy="42" r="2"/><circle class="f-d" cx="36" cy="42" r="2"/>',
  car: '<path class="f-r" d="M4 31v-5c0-2 1.5-3.5 3.5-4l5-1 5-7c1-1.4 2.5-2 4-2h8c2 0 3.5.8 4.5 2.4L38 21l4 1.5c1.3.6 2 1.8 2 3.2V31a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z"/><path class="f-l" d="M17 21l3.5-5c.5-.6 1-.9 1.8-.9H25V21zM28 21v-5.9h3c.8 0 1.4.3 1.8 1L36 21z"/><circle class="f-d" cx="14" cy="34" r="5"/><circle class="f-d" cx="34" cy="34" r="5"/><circle class="f-s ns" cx="14" cy="34" r="1.8"/><circle class="f-s ns" cx="34" cy="34" r="1.8"/>',
  fuel: '<rect class="f-r" x="7" y="7" width="22" height="35" rx="4"/><rect class="f-w" x="11" y="12" width="14" height="9" rx="2"/><path class="ln" d="M4 42h28"/><path class="ln" d="M29 16h4a4 4 0 0 1 4 4v14a3 3 0 0 0 6 0V18l-4-5"/><path class="hl" d="M11 27v8"/>',
  train: '<rect class="f-b" x="10" y="5" width="28" height="32" rx="8"/><rect class="f-l" x="14" y="10" width="20" height="11" rx="3"/><circle class="f-y" cx="17" cy="29" r="2.6"/><circle class="f-y" cx="31" cy="29" r="2.6"/><path class="ln" d="M15 37l-5 6M33 37l5 6M12 43h24"/>',
  gift: '<rect class="f-r" x="7" y="19" width="34" height="23" rx="3"/><rect class="f-r" x="5" y="13" width="38" height="8" rx="3"/><path class="f-y" d="M21 13h6v29h-6z"/><path class="f-y" d="M24 13c-3-6-10-8-11-4s5 4 11 4zM24 13c3-6 10-8 11-4s-5 4-11 4z"/>',
  balloon: '<path class="ln" d="M17 30c-1 4 2 6 0 13M32 33c1 3-2 6 0 10"/><ellipse class="f-k" cx="17" cy="17" rx="10" ry="12"/><ellipse class="f-y" cx="32" cy="21" rx="9" ry="11"/><path class="hl" d="M12 13a5 5 0 0 1 3-4M28 17a4 4 0 0 1 2.5-3.5"/>',
  piano: '<rect class="f-d" x="4" y="12" width="40" height="27" rx="4"/><rect class="f-w" x="7" y="21" width="34" height="15" rx="1.5"/><path class="ln" d="M13.8 21v15M20.6 21v15M27.4 21v15M34.2 21v15"/><path class="f-d ns" d="M12 21h3.6v8H12zM18.8 21h3.6v8h-3.6zM32.4 21H36v8h-3.6z"/><path class="hl" d="M9 16.5h8"/>',
  note: '<path class="f-p" d="M17 33a5 5 0 1 1-5-5h5zM39 29a5 5 0 1 1-5-5h5z"/><path class="ln" d="M17 33V12l22-5v22"/><path class="f-p" d="M17 12l22-5v6l-22 5z"/>',
  box: '<path class="f-o" d="M6 16l18-8 18 8v20l-18 8-18-8z"/><path class="ln" d="M6 16l18 8 18-8M24 24v20"/><path class="f-y" d="M15 12l18 8v6l-4 2v-6L11 14z"/>',
  bag: '<path class="ln" d="M17 18v-5a7 7 0 0 1 14 0v5"/><path class="f-k" d="M8 16h32l-2 25H10z"/><path class="ln" d="M17 18v3M31 18v3"/><path class="hl" d="M13 22l-.5 9"/>',
  pawn: '<circle class="f-d" cx="24" cy="12" r="6"/><path class="f-d" d="M18 21h12l-2 4c3 5 4 9 4 12H16c0-3 1-7 4-12z"/><rect class="f-d" x="11" y="36" width="26" height="6" rx="2.5"/><path class="hl" d="M21 10a3 3 0 0 1 2-2" style="stroke-opacity:.9"/>',
  lipstick: '<path class="f-r" d="M19 17V9c0-2 2-4 6-5 3 1 4 2 4 4v9z"/><rect class="f-y" x="17" y="17" width="14" height="6" rx="1.5"/><rect class="f-d" x="15" y="23" width="18" height="20" rx="3"/><path class="hl" d="M22 10v5"/>',
  clapper: '<rect class="f-d" x="5" y="20" width="38" height="22" rx="4"/><path class="f-w" d="M5 13l36-7 1.2 6.5-36 7z"/><path class="ln" d="M12 11.5l4 6.5M21 9.7l4 6.5M30 8l4 6.5" /><path class="ln" d="M5 25h38" style="stroke:var(--gi-w)"/><path class="hl" d="M10 31v6"/>',
  shower: '<path class="ln" d="M10 42V12a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v3"/><path class="f-s" d="M17 20a9 6 0 0 1 18 0z"/><path class="f-b" d="M19 26l-2 4M26 26v5M33 26l2 4M22 33l-1.5 4M30 33l1.5 4" style="stroke:var(--gi-b);stroke-width:3"/>',
  toothbrush: '<path class="f-b" d="M8 41l20-20 4 4-20 20a2.8 2.8 0 0 1-4-4z"/><path class="f-w" d="M27 18l6-6 7 7-6 6z"/><path class="ln" d="M31 14l7 7M33.5 11.5l7 7" style="stroke-width:1.6"/><path class="f-t" d="M35 5c3 0 5 2 5 4-2 0-4 0-5-1z"/>',
  trash: '<path class="f-g" d="M10 15h28l-3 27H13z"/><rect class="f-g" x="7" y="10" width="34" height="6" rx="2.5"/><path class="ln" d="M20 6h8v4"/><path class="ln" d="M19 21v15M24 21v15M29 21v15"/>',
  water: '<path class="f-w" d="M11 8h26l-3 33H14z"/><path class="f-l" d="M12.4 21c4-2 8 2 12 0s8-2 11.2 0L34 41H14z"/><path class="hl" d="M16 26l1 10"/>',
  gamepad: '<path class="f-p" d="M14 13h20c6 0 9 6 10 13s-1 12-5 12c-3 0-5-4-7-6H16c-2 2-4 6-7 6-4 0-6-5-5-12s4-13 10-13z"/><path class="ln" d="M15 20v8M11 24h8" style="stroke:var(--gi-w);stroke-width:3"/><circle class="f-y ns" cx="32" cy="21" r="2.4"/><circle class="f-r ns" cx="36.5" cy="25.5" r="2.4"/><circle class="f-g ns" cx="27.5" cy="25.5" r="2.4"/>',
  bulb: '<path class="f-y" d="M24 5a13 13 0 0 0-8 23c1.5 1.3 2.5 3 2.5 5h11c0-2 1-3.7 2.5-5A13 13 0 0 0 24 5z"/><rect class="f-s" x="18" y="33" width="12" height="5" rx="1.5"/><path class="ln" d="M20 42h8"/><path class="hl" d="M17 15a8 8 0 0 1 5-4"/>',
  clock: '<path class="f-r" d="M9 13a6 6 0 0 1 9-5zM39 13a6 6 0 0 0-9-5z"/><path class="ln" d="M14 40l-3 4M34 40l3 4"/><circle class="f-r" cx="24" cy="26" r="16"/><circle class="f-w" cx="24" cy="26" r="11.5"/><path class="ln" d="M24 19v7l5 3"/>',
  sun: '<path class="ln" d="M24 3v5M24 40v5M3 24h5M40 24h5M9 9l3.5 3.5M35.5 35.5L39 39M9 39l3.5-3.5M35.5 12.5L39 9" style="stroke:var(--gi-o);stroke-width:3.4"/><circle class="f-y" cx="24" cy="24" r="10.5"/><path class="hl" d="M18.5 21a6 6 0 0 1 3.5-3.5"/>',
  moon: '<path class="f-y" d="M30 6a17 17 0 1 0 12 25A14 14 0 0 1 30 6z"/><path class="f-w" d="M38 9l1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1zM42 19l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z" style="stroke-width:1.2"/><path class="hl" d="M13 20a12 12 0 0 1 5-6"/>',
  heart: '<path class="f-r" d="M24 41C10 31 5 24 5 17a9.5 9.5 0 0 1 19-3 9.5 9.5 0 0 1 19 3c0 7-5 14-19 24z"/><path class="hl" d="M11 15.5a5 5 0 0 1 4-3"/>',
  bubble: '<path class="f-w" d="M8 9h32a4 4 0 0 1 4 4v18a4 4 0 0 1-4 4H22l-9 7v-7H8a4 4 0 0 1-4-4V13a4 4 0 0 1 4-4z"/><circle class="f-b ns" cx="15" cy="22" r="2.6"/><circle class="f-b ns" cx="24" cy="22" r="2.6"/><circle class="f-b ns" cx="33" cy="22" r="2.6"/>',
  house: '<path class="f-y" d="M9 22h30v19H9z"/><path class="f-r" d="M4 24L24 7l20 17-3.5 3L24 13 7.5 27z"/><rect class="f-b" x="20" y="29" width="8" height="12" rx="1.5"/><rect class="f-l" x="12" y="27" width="5" height="5" rx="1"/><rect class="f-l" x="31" y="27" width="5" height="5" rx="1"/>',
  star: '<path class="f-y" d="M24 4l5.8 12.6 13.7 1.5-10.2 9.3 2.9 13.5L24 34l-12.2 6.9 2.9-13.5L4.5 18.1l13.7-1.5z"/><path class="hl" d="M18.5 21.5l2-1"/>',
  pin: '<path class="ln" d="M24 30v14" style="stroke-width:3"/><path class="f-r" d="M15 5h18l-3 3v8c4 2 7 5 7 9H11c0-4 3-7 7-9V8z"/><path class="f-r" d="M11 25h26v5H11z"/><path class="hl" d="M20.5 10v5"/>',
  bike: '<circle class="ln" cx="11" cy="31" r="8"/><circle class="ln" cx="37" cy="31" r="8"/><path class="ln" d="M11 31l8-14h13l5 14M19 17l6 14h-14M25 31l8-14M17 13h5M30 12h5" style="stroke:var(--gi-t);stroke-width:3.4"/><path class="ln" d="M19 17l6 14 8-14" style="stroke-width:1.2;stroke:var(--gi-line)"/>',
  clipboard: '<rect class="f-n" x="8" y="7" width="32" height="37" rx="5"/><rect class="f-w" x="12" y="12" width="24" height="28" rx="2.5"/><rect class="f-s" x="17" y="4" width="14" height="7" rx="2.5"/><path class="ln" d="M17 26l4 4 9-9" style="stroke:var(--gi-g);stroke-width:3.4"/>'
};
var BY_EMOJI = {
  mail: "\u{1F4E7} \u2709\uFE0F \u{1F4E8} \u{1F4E9} \u{1F4EC} \u{1F4EE} \u{1F4EA} \u{1F4EB} \u{1F4ED} \u{1F48C}",
  calendar: "\u{1F5D3}\uFE0F \u{1F4C5} \u{1F4C6}",
  phone: "\u{1F4DE} \u260E\uFE0F \u{1F4F1} \u{1F4F2} \u{1F4DF}",
  video: "\u{1F4F9} \u{1F3A5} \u{1F4F7} \u{1F4F8} \u{1F4FC}",
  chart: "\u{1F4CA} \u{1F4C8} \u{1F4C9} \u{1F5D2}\uFE0F",
  laptop: "\u{1F4BB} \u{1F5A5}\uFE0F \u2328\uFE0F \u{1F5B1}\uFE0F \u{1F4BE} \u{1F4BF} \u{1F5A8}\uFE0F",
  palette: "\u{1F3A8} \u{1F58C}\uFE0F \u{1F58D}\uFE0F \u{1F5BC}\uFE0F \u{1F9F5} \u{1F9F6} \u{1FAA1}",
  pencil: "\u{1F4DD} \u270F\uFE0F \u270D\uFE0F \u{1F58A}\uFE0F \u{1F58B}\uFE0F \u{1F4C4} \u{1F4C3}",
  book: "\u{1F4D6} \u{1F4DA} \u{1F4D5} \u{1F4D7} \u{1F4D8} \u{1F4D9} \u{1F4D3} \u{1F4D4} \u{1F4D2} \u{1F4F0} \u{1F5DE}\uFE0F",
  folder: "\u{1F5C2}\uFE0F \u{1F4C1} \u{1F4C2} \u{1F5C3}\uFE0F \u{1F5C4}\uFE0F \u{1F4CB} \u{1F4C7}",
  money: "\u{1F9FE} \u{1F4B0} \u{1F4B6} \u{1F4B5} \u{1F4B7} \u{1F4B4} \u{1F4B3} \u{1F3E6} \u{1FA99} \u{1F4B8} \u{1F3E7}",
  cap: "\u{1F393} \u{1F3EB} \u{1F9D1}\u200D\u{1F393} \u{1F469}\u200D\u{1F393} \u{1F468}\u200D\u{1F393} \u{1F52C} \u{1F9EA} \u{1F9EE}",
  broom: "\u{1F9F9} \u{1F9FD} \u{1F9FC} \u{1FAE7} \u{1FAA3} \u{1F9F4}",
  laundry: "\u{1F9FA} \u{1F455} \u{1F45A} \u{1F454} \u{1F456} \u{1F9E6} \u{1F457}",
  pan: "\u{1F373} \u{1F958} \u{1F372} \u{1FAD5} \u{1F52A} \u{1F944}",
  plate: "\u{1F37D}\uFE0F \u{1F374} \u{1F957} \u{1F35D} \u{1F35C} \u{1F35B} \u{1F355} \u{1F96A} \u{1F32E} \u{1F371} \u{1F959} \u{1F354} \u{1F35E} \u{1F950} \u{1F9C0} \u{1F34E} \u{1F34F} \u{1F34C} \u{1F353} \u{1F955} \u{1F966} \u{1F345} \u{1F951} \u{1F370} \u{1F36A} \u{1F36B} \u{1F963}",
  cart: "\u{1F6D2}",
  plant: "\u{1F331} \u{1FAB4} \u{1F33F} \u{1F337} \u{1F33B} \u{1F333} \u{1F332} \u{1F340} \u{1F338} \u{1F33C} \u{1F339} \u{1F343} \u{1F33E} \u{1FABB}",
  wrench: "\u{1F527} \u{1F528} \u{1F6E0}\uFE0F \u{1FA9B} \u{1FA9A} \u2699\uFE0F \u{1F529} \u{1F9F0} \u{1FA9C}",
  paw: "\u{1F43E} \u{1F415} \u{1F436} \u{1F408} \u{1F431} \u{1F408}\u200D\u2B1B \u{1F9AE} \u{1F429} \u{1F439} \u{1F42D} \u{1F426} \u{1F41F} \u{1F420} \u{1F99C} \u{1F422}",
  rabbit: "\u{1F430} \u{1F407}",
  people: "\u{1F46A} \u{1F468}\u200D\u{1F469}\u200D\u{1F467} \u{1F468}\u200D\u{1F469}\u200D\u{1F467}\u200D\u{1F466} \u{1F468}\u200D\u{1F469}\u200D\u{1F466} \u{1F469}\u200D\u{1F467} \u{1F468}\u200D\u{1F467} \u{1F46B} \u{1F46C} \u{1F46D} \u{1F9D1}\u200D\u{1F91D}\u200D\u{1F9D1} \u{1F465} \u{1F464} \u{1FAC2} \u{1F476} \u{1F9D2}",
  dumbbell: "\u{1F3CB}\uFE0F \u{1F3CB}\uFE0F\u200D\u2640\uFE0F \u{1F3CB}\uFE0F\u200D\u2642\uFE0F \u{1F4AA} \u{1F938} \u{1F93E} \u26F9\uFE0F \u{1F3D0} \u26BD \u{1F3C0} \u{1F3BE} \u{1F3D3} \u{1F3F8} \u{1F94A} \u{1F9D7} \u{1F3CA} \u{1F93D}",
  lotus: "\u{1F9D8} \u{1F9D8}\u200D\u2640\uFE0F \u{1F9D8}\u200D\u2642\uFE0F \u{1FAB7} \u{1F56F}\uFE0F \u{1F6C0}",
  health: "\u{1FA7A} \u{1F3E5} \u{1F9B7} \u{1FA79} \u{1F489} \u{1FA7B} \u{1F9D1}\u200D\u2695\uFE0F \u{1F469}\u200D\u2695\uFE0F \u{1F468}\u200D\u2695\uFE0F \u{1FA7C}",
  pill: "\u{1F48A}",
  sleep: "\u{1F634} \u{1F6CF}\uFE0F \u{1F4A4} \u{1F6CC}",
  coffee: "\u2615 \u{1F375} \u{1FAD6} \u{1F9CB}",
  sneaker: "\u{1F6B6} \u{1F6B6}\u200D\u2640\uFE0F \u{1F6B6}\u200D\u2642\uFE0F \u{1F3C3} \u{1F3C3}\u200D\u2640\uFE0F \u{1F3C3}\u200D\u2642\uFE0F \u{1F45F} \u{1F97E}",
  suitcase: "\u2708\uFE0F \u{1F9F3} \u{1F3D6}\uFE0F \u{1F3DD}\uFE0F \u{1F5FA}\uFE0F \u{1F6EB} \u{1F6EC} \u26F1\uFE0F \u{1F3D5}\uFE0F",
  car: "\u{1F697} \u{1F699} \u{1F698} \u{1F695} \u{1F3CE}\uFE0F \u{1F690} \u{1F6FB} \u{1F50B} \u{1F17F}\uFE0F",
  fuel: "\u26FD",
  train: "\u{1F686} \u{1F684} \u{1F685} \u{1F687} \u{1F68C} \u{1F68B} \u{1F689} \u{1F68A} \u{1F68D} \u{1F68E} \u{1F688} \u{1F683}",
  gift: "\u{1F381} \u{1F382} \u{1F9C1}",
  balloon: "\u{1F388} \u{1F389} \u{1F973} \u{1F38A} \u{1FA85} \u{1F37E} \u{1F942}",
  piano: "\u{1F3B9} \u{1F3BC}",
  note: "\u{1F3B5} \u{1F3B6} \u{1F3B8} \u{1F3A7} \u{1F3A4} \u{1F3B7} \u{1F3BA} \u{1F941} \u{1F3BB} \u{1FA95} \u{1F4FB}",
  box: "\u{1F4E6} \u{1F3F7}\uFE0F",
  bag: "\u{1F6CD}\uFE0F \u{1F45C} \u{1F45B} \u{1F392}",
  pawn: "\u265F\uFE0F \u265E \u265C \u265B \u265A",
  lipstick: "\u{1F484} \u{1F485} \u{1F48B} \u{1F460} \u{1F451} \u{1FA9E} \u{1F483} \u{1F57A} \u{1F3AD}",
  clapper: "\u{1F3AC} \u{1F39E}\uFE0F \u{1F37F} \u{1F4FD}\uFE0F \u{1F3A6} \u{1F39F}\uFE0F \u{1F3AB} \u{1F4FA}",
  shower: "\u{1F6BF} \u{1F6C1}",
  toothbrush: "\u{1FAA5}",
  trash: "\u{1F5D1}\uFE0F \u267B\uFE0F",
  water: "\u{1F4A7} \u{1F6B0} \u{1F964} \u{1F9C3} \u{1F95B} \u{1F376} \u{1FAD7}",
  gamepad: "\u{1F3AE} \u{1F579}\uFE0F \u{1F3B2} \u{1F9E9} \u{1F0CF} \u{1F47E}",
  bulb: "\u{1F4A1} \u{1F9E0} \u{1F914} \u{1F9D0} \u{1F50D} \u{1F50E}",
  clock: "\u23F0 \u23F1\uFE0F \u23F2\uFE0F \u231B \u23F3 \u{1F550} \u{1F551} \u{1F552} \u{1F553} \u{1F554} \u{1F555} \u{1F556} \u{1F557} \u{1F558} \u{1F559} \u{1F55A} \u{1F55B}",
  sun: "\u2600\uFE0F \u{1F305} \u{1F304} \u{1F31E} \u{1F324}\uFE0F \u26C5",
  moon: "\u{1F319} \u{1F31C} \u{1F31B} \u{1F31A} \u{1F303}",
  heart: "\u2764\uFE0F \u{1F9E1} \u{1F49B} \u{1F49A} \u{1F499} \u{1F49C} \u{1FA77} \u{1F90D} \u{1F495} \u{1F496} \u{1F497} \u{1F493} \u{1F49E} \u{1F970} \u{1F60D} \u{1F618}",
  bubble: "\u{1F4AC} \u{1F5E8}\uFE0F \u{1F5E3}\uFE0F \u{1F4AD}",
  house: "\u{1F3E0} \u{1F3E1} \u{1F511} \u{1F5DD}\uFE0F \u{1F6AA} \u{1F6CB}\uFE0F \u{1F3E2} \u{1F3D8}\uFE0F",
  star: "\u2B50 \u{1F31F} \u2728 \u{1F3C6} \u{1F947} \u{1F3C5} \u{1F3AF} \u{1F680}",
  pin: "\u{1F4CC} \u{1F4CD}",
  bike: "\u{1F6B2} \u{1F6B4} \u{1F6B4}\u200D\u2640\uFE0F \u{1F6B4}\u200D\u2642\uFE0F \u{1F6F4}",
  clipboard: "\u2705 \u2611\uFE0F \u2714\uFE0F \u{1F4CB}"
};
var EMOJI_ICON = /* @__PURE__ */ new Map();
for (const [id, list] of Object.entries(BY_EMOJI)) for (const e of list.split(" ")) EMOJI_ICON.set(e.replace(/️/g, ""), id);
var BY_WORD = [
  ["mail", "email mail mails courriel courrier lettre"],
  ["calendar", "reunion meeting rdv rendez agenda daily standup"],
  ["phone", "telephone appel appeler tel rappeler"],
  ["video", "visio zoom teams video"],
  ["chart", "presentation slides deck pitch"],
  ["laptop", "code coder dev bug debug ordinateur pc ordi review deploy"],
  ["palette", "design dessin dessiner peinture peindre art maquette"],
  ["pencil", "ecrire redaction rediger rapport note notes compte rendu doc"],
  ["book", "lire lecture livre article veille roman bd"],
  ["folder", "dossier administratif admin papiers formulaire assurance syndic copro classer trier"],
  ["money", "facture impot impots banque budget compta virement payer argent"],
  ["cap", "formation cours apprendre etudier reviser certif certification examen"],
  ["broom", "menage nettoyer ranger rangement aspirateur poussiere serpillere"],
  ["laundry", "linge lessive machine etendre plier repassage"],
  ["pan", "cuisine cuisiner recette cuire preparer"],
  ["plate", "repas diner dejeuner manger gouter petit dej"],
  ["cart", "courses supermarche epicerie marche"],
  ["plant", "plante plantes jardin arroser arrosage"],
  ["wrench", "bricolage bricoler reparer reparation travaux monter"],
  ["rabbit", "lapin lapins alvin clapier cage"],
  ["paw", "chat chats chien chiens animal veterinaire litiere"],
  ["people", "famille parents enfants amis amie ami"],
  ["dumbbell", "sport gym muscu musculation salle entrainement"],
  ["lotus", "yoga meditation mediter respiration relaxation etirements"],
  ["health", "medecin docteur dentiste kine pharmacie ordonnance sante"],
  ["sleep", "dormir sieste dodo coucher sommeil"],
  ["coffee", "cafe the pause"],
  ["sneaker", "marche marcher promenade balade courir running"],
  ["suitcase", "voyage vacances valise avion billet"],
  ["fuel", "essence carburant plein"],
  ["car", "voiture conduire garage"],
  ["train", "train tram bus metro transport"],
  ["gift", "cadeau anniversaire"],
  ["balloon", "fete soiree apero"],
  ["piano", "piano solfege"],
  ["note", "musique chanson guitare chanter repetition"],
  ["box", "colis poste envoyer livraison"],
  ["bag", "achat acheter boutique shopping"],
  ["pawn", "echecs echec"],
  ["lipstick", "drag maquillage costume perruque show"],
  ["clapper", "film films cinema serie cinepride"],
  ["shower", "douche bain"],
  ["toothbrush", "dents brosser"],
  ["trash", "poubelle poubelles dechets recyclage"],
  ["water", "boire eau hydratation"],
  ["gamepad", "jeu jouer jeux console"],
  ["bulb", "idee reflechir reflexion brainstorm"],
  ["clock", "reveil heure minuteur"],
  ["sun", "matin lever"],
  ["moon", "soir nuit"],
  ["heart", "amour couple date"],
  ["bubble", "message messages sms discuter repondre"],
  ["house", "maison appart appartement demenagement"],
  ["bike", "velo"]
];
var fold = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
var WORD_ICON = /* @__PURE__ */ new Map();
for (const [id, words2] of BY_WORD) for (const w of words2.split(" ")) if (!WORD_ICON.has(w)) WORD_ICON.set(w, id);
var words = (s) => fold(s).split(/[^a-z0-9]+/).filter(Boolean).flatMap((w) => w.length > 4 && /[sx]$/.test(w) ? [w, w.slice(0, -1)] : [w]);
var BY_GROUP = { 0: "heart", 1: "people", 3: "paw", 4: "plate", 5: "car", 6: "star", 7: "clipboard", 8: "star" };
var DEFAULT_GAME_ICON = "pin";
function gameIconFor(emoji, title, row2) {
  const e = String(emoji ?? "").replace(/️/g, "");
  const byEmoji = EMOJI_ICON.get(e);
  if (byEmoji) return byEmoji;
  const hit = words(title).filter((w) => WORD_ICON.has(w)).pop();
  if (hit) return WORD_ICON.get(hit);
  if (row2) {
    for (const w of words(row2[1] + " " + row2[2])) if (WORD_ICON.has(w)) return WORD_ICON.get(w);
    if (BY_GROUP[row2[3]]) return BY_GROUP[row2[3]];
  }
  return DEFAULT_GAME_ICON;
}
var gameIconSVG = (id) => `<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">${GAME_ICONS[id] || GAME_ICONS[DEFAULT_GAME_ICON]}</svg>`;

// src/ui/emoji.ts
var FALLBACK_EMOJIS = ["\u{1F4CC}", "\u{1F3AF}", "\u{1F4E7}", "\u{1F4DD}", "\u{1F4BB}", "\u{1F3A8}", "\u{1F4DE}", "\u{1F5D3}\uFE0F", "\u{1F4D6}", "\u{1F393}", "\u{1F9FE}", "\u{1F4C1}", "\u{1F9F9}", "\u{1F9FA}", "\u{1F373}", "\u{1F6D2}", "\u{1F3CB}\uFE0F", "\u{1F9D8}", "\u2615", "\u{1F6B6}", "\u{1F3B9}", "\u265F\uFE0F", "\u{1F484}", "\u{1F43E}", "\u{1F4E6}", "\u{1F331}", "\u{1F634}"];
var data = null;
var loading = null;
var rowsByEmoji = null;
var emojiData = () => data;
function loadEmojiData() {
  if (!loading) {
    loading = fetch("vendor/emoji-fr.json").then((r) => r.json()).then((d) => {
      data = d;
      rowsByEmoji = new Map(d.map((r) => [r[0], r]));
      registerEmojiData(d);
      window.__sablierEmojiReady = true;
      return d;
    }).catch(() => data = FALLBACK_EMOJIS.map((e) => [e, "", "", 7]));
  }
  return loading;
}
var isGame = () => state().settings.style === "game";
function gameIcon(emoji, title) {
  const id = gameIconFor(emoji, title, rowsByEmoji?.get(emoji));
  return { id, html: `<span class="gi" data-gi="${id}">${gameIconSVG(id)}</span>` };
}
var emojiHTML = (emoji, title) => isGame() ? gameIcon(emoji, title).html : esc(emoji);
function setEmoji(el, emoji, title) {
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
function setEmojiText(el, prefix, emoji, title, fallback) {
  const html = emoji === null ? esc(fallback) : `${esc(prefix)}${isGame() ? gameIcon(emoji, title).html.replace('class="gi"', 'class="gi gi-inline"') : esc(emoji)} ${esc(title)}`;
  if (el.dataset.html !== html) {
    el.dataset.html = html;
    el.innerHTML = html;
  }
}

// src/ui/sheets/sheets.ts
var SHEETS = ["listsSheet", "taskSheet", "listSheet", "routineMenu", "confirmSheet", "dataSheet", "deadlineSheet", "launchSheet", "shortcutsSheet", "emojiSheet"];
var returnFocus = null;
var resets = [];
var confirmAction = null;
var anySheetOpen = () => SHEETS.some((id) => !$(id).hidden);
var onSheetsClosed = (fn) => {
  resets.push(fn);
};
function openSheet(id) {
  const ae = document.activeElement;
  if (!anySheetOpen()) returnFocus = ae && ae !== document.body ? ae : null;
  const sheet = $(id);
  sheet.hidden = false;
  const first = coarsePointer() ? sheet.querySelector(".sheet-head .icon-btn, button") : sheet.querySelector("input:not([type=hidden]):not([disabled]), textarea, select, button:not([disabled]):not(.icon-btn)") || sheet.querySelector("button");
  if (first && !sheet.contains(document.activeElement)) first.focus({ preventScroll: true });
}
function closeSheets() {
  const wasOpen = anySheetOpen();
  const ae = document.activeElement;
  if (ae && ae.closest && ae.closest(".scrim")) ae.blur();
  SHEETS.forEach((id) => {
    $(id).hidden = true;
  });
  confirmAction = null;
  for (const reset of resets) reset();
  if (wasOpen && returnFocus && document.contains(returnFocus) && returnFocus.offsetParent !== null) returnFocus.focus({ preventScroll: true });
  returnFocus = null;
}
function askConfirm(message, okLabel, action) {
  closeSheets();
  $("confirmMsg").textContent = message;
  $("confirmOk").textContent = okLabel;
  confirmAction = action;
  openSheet("confirmSheet");
  $("confirmOk").focus();
}
function initSheets() {
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Tab" || !anySheetOpen()) return;
    const sheet = SHEETS.map((id) => $(id)).find((x) => !x.hidden);
    const focusables = [...sheet.querySelectorAll("button, input, select, textarea, [tabindex]")].filter((x) => !x.disabled && x.offsetParent !== null && x.tabIndex >= 0);
    if (!focusables.length) return;
    const i = focusables.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) {
      e.preventDefault();
      focusables[focusables.length - 1].focus();
    } else if (!e.shiftKey && i === focusables.length - 1) {
      e.preventDefault();
      focusables[0].focus();
    }
  });
  document.querySelectorAll(".scrim").forEach(
    (s) => s.addEventListener("click", (e) => {
      if (e.target === s) closeSheets();
    })
  );
  $("confirmOk").addEventListener("click", () => {
    const action = confirmAction;
    closeSheets();
    if (action) action();
  });
  $("confirmCancel").addEventListener("click", closeSheets);
}

// src/ui/sheets/emoji-picker.ts
var GROUPS = [
  [0, "\u{1F600}", "Smileys"],
  [1, "\u{1F9D1}", "Personnes"],
  [3, "\u{1F431}", "Animaux et nature"],
  [4, "\u{1F354}", "Nourriture"],
  [5, "\u2708\uFE0F", "Voyages et lieux"],
  [6, "\u26BD", "Activit\xE9s"],
  [7, "\u{1F4A1}", "Objets"],
  [8, "\u2764\uFE0F", "Symboles"],
  [9, "\u{1F3C1}", "Drapeaux"]
];
var client = null;
var group = 7;
var pickerIsOpen = () => !$("emojiPicker").hidden;
var optionButton = (e, label) => `<button type="button" class="emoji-opt${e === client?.selected ? " sel" : ""}" data-emoji="${esc(e)}" title="${esc(label || "")}" aria-label="${esc(label || e)}">${esc(e)}</button>`;
function renderGrid() {
  const q = $input("emojiSearch").value;
  $("emojiCats").querySelectorAll(".emoji-cat").forEach((b) => b.setAttribute("aria-selected", String(!q.trim() && +b.dataset.group === group)));
  const data2 = emojiData();
  if (!data2) {
    $("emojiGrid").innerHTML = `<p class="emoji-empty">Chargement\u2026</p>`;
    return;
  }
  const rows = q.trim() ? searchEmoji(data2, q).slice(0, 240) : data2.filter((r) => r[3] === group);
  $("emojiGrid").innerHTML = rows.length ? rows.map((r) => optionButton(r[0], r[1])).join("") : `<p class="emoji-empty">Aucun emoji pour \xAB ${esc(q)} \xBB</p>`;
  $("emojiGrid").scrollTop = 0;
}
function renderRecent() {
  const r = recentEmoji();
  $("emojiRecentWrap").hidden = r.length === 0;
  $("emojiRecent").innerHTML = r.map((e) => optionButton(e)).join("");
}
function showGroupOf(emoji) {
  const found = emojiData()?.find((r) => r[0] === emoji);
  if (found) group = found[3];
}
function attachPicker(c, place) {
  client = c;
  place($("emojiPicker"));
  $input("emojiSearch").value = "";
  showGroupOf(c.selected);
}
function showPicker(show) {
  $("emojiPicker").hidden = !show;
  $("tsEmojiPreview").setAttribute("aria-expanded", String(show));
  if (!show) return;
  renderRecent();
  renderGrid();
  void loadEmojiData().then(() => {
    if (pickerIsOpen()) renderGrid();
  });
}
function refreshAfterLoad(emoji) {
  if (!$input("emojiSearch").value) showGroupOf(emoji);
  if (pickerIsOpen()) renderGrid();
}
function markSelected(emoji) {
  if (client) client.selected = emoji;
  document.querySelectorAll("#emojiPicker .emoji-opt").forEach((b) => b.classList.toggle("sel", b.dataset.emoji === emoji));
}
function initEmojiPicker() {
  $("emojiCats").innerHTML = GROUPS.map(([g, e, name]) => `<button type="button" class="emoji-cat" data-group="${g}" role="tab" title="${name}" aria-label="${name}">${e}</button>`).join("");
  $("emojiCats").addEventListener("click", (e) => {
    const b = e.target.closest(".emoji-cat");
    if (!b) return;
    group = +b.dataset.group;
    $input("emojiSearch").value = "";
    renderGrid();
  });
  $("emojiSearch").addEventListener("input", renderGrid);
  $("emojiSearch").addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const first = $("emojiGrid").querySelector(".emoji-opt");
    if (first) client?.choose(first.dataset.emoji);
  });
  for (const id of ["emojiGrid", "emojiRecent"]) {
    $(id).addEventListener("click", (e) => {
      const b = e.target.closest(".emoji-opt");
      if (b) client?.choose(b.dataset.emoji);
    });
  }
  $("tsEmojiAuto").addEventListener("click", () => {
    if (client) client.choose(client.auto());
  });
}

// src/ui/sheets/task-sheet.ts
var taskId = null;
var chosenEmoji = "";
function openTaskSheet(id, { emoji = false } = {}) {
  const l = listOf(id);
  if (!l) return;
  const index = l.tasks.findIndex((t2) => t2.id === id);
  const t = l.tasks[index];
  closeSheets();
  taskId = id;
  chosenEmoji = t.emoji;
  attachPicker(
    {
      selected: t.emoji,
      choose: (e) => {
        chosenEmoji = e;
        setEmoji($("tsEmojiPreview"), e, $input("tsTitle").value);
        markSelected(e);
      },
      auto: () => emojiFor(state(), $input("tsTitle").value)
    },
    (picker) => document.querySelector("#taskSheet .ts-edit").after(picker)
  );
  $input("tsTitle").value = t.title;
  $input("tsDuration").value = fmtTimer(plannedSec(t));
  $input("tsFinishBy").value = isFiniteNumber(t.finishByMs) ? fmtClock(t.finishByMs) : "";
  $("tsNotes").value = t.notes || "";
  $input("tsPlannedStart").value = t.plannedStart || "";
  setEmoji($("tsEmojiPreview"), t.emoji, t.title);
  void loadEmojiData().then(() => {
    if (taskId === id) refreshAfterLoad(t.emoji);
  });
  showPicker(emoji);
  $("taskSheet").querySelector('[data-ts="delete"]').hidden = index !== 0;
  const others = state().lists.filter((x) => x.id !== l.id);
  $("tsMove").hidden = others.length === 0;
  $("tsMove").innerHTML = others.length ? `<span>D\xE9placer vers</span>` + others.map((x) => `<button data-ts="move" data-list="${esc(x.id)}">${esc(x.name)}</button>`).join("") : "";
  openSheet("taskSheet");
}
function saveTaskSheet() {
  const id = taskId;
  if (!id) return;
  const t = listOf(id)?.tasks.find((x) => x.id === id);
  const patch = { title: $input("tsTitle").value };
  if (t && chosenEmoji !== t.emoji) {
    patch.emoji = chosenEmoji;
    pushRecentEmoji(chosenEmoji);
  }
  if (t && fmtTimer(plannedSec(t)) !== $input("tsDuration").value.trim()) {
    const sec = parseDurationInput($input("tsDuration").value);
    if (sec !== null) patch.durationSec = sec;
  }
  const notes = $("tsNotes").value;
  if (t && notes.trim() !== (t.notes || "")) patch.notes = notes;
  const plannedStart = $input("tsPlannedStart").value;
  if (t && plannedStart !== (t.plannedStart || "")) patch.plannedStart = plannedStart;
  const finishBy = $input("tsFinishBy").value;
  const had = t && isFiniteNumber(t.finishByMs) ? fmtClock(t.finishByMs) : "";
  closeSheets();
  let next = updateTask(state(), id, patch);
  if (t && finishBy !== had) next = setTaskFinishBy(next, id, finishBy ? nextTimeOfDay(now(), finishBy) : null);
  commit(next);
}
function initTaskSheet() {
  onSheetsClosed(() => {
    taskId = null;
  });
  $("tsEmojiPreview").addEventListener("click", () => showPicker(!pickerIsOpen()));
  $("tsClose").addEventListener("click", closeSheets);
  $("tsSave").addEventListener("click", saveTaskSheet);
  $("tsFinishClear").addEventListener("click", () => {
    $input("tsFinishBy").value = "";
    const id = taskId, t = id ? listOf(id)?.tasks.find((x) => x.id === id) : null;
    if (id && t && isFiniteNumber(t.finishByMs)) commit(setTaskFinishBy(state(), id, null), { undoable: true, toast: "Heure de fin voulue retir\xE9e" });
  });
  for (const field of ["tsFinishBy", "tsTitle", "tsDuration"]) {
    $(field).addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        saveTaskSheet();
      }
    });
  }
  $("taskSheet").addEventListener("click", (e) => {
    const b = e.target.closest("[data-ts]");
    if (!b || !taskId) return;
    const id = taskId, t = listOf(id)?.tasks.find((x) => x.id === id);
    if (!t) return;
    closeSheets();
    if (b.dataset.ts === "dup") commit(duplicateTask(state(), id));
    if (b.dataset.ts === "delete") commit(deleteTask(state(), id, now()), { undoable: true, toast: `\xAB ${t.title} \xBB supprim\xE9e` });
    if (b.dataset.ts === "move") {
      const target = getList(state(), b.dataset.list);
      commit(moveTaskToList(state(), id, b.dataset.list, now()), { undoable: true, toast: `\xAB ${t.title} \xBB \u2192 ${target ? target.name : ""}` });
    }
  });
}

// src/ui/sheets/deadline-sheet.ts
var carrier;
var carrierTask = () => carrier === "new" ? cur().tasks[cur().tasks.length - 1].id : carrier ?? null;
function openDeadline(which) {
  const l = cur();
  if (!l.tasks.length) return;
  closeSheets();
  let ms;
  if (which === "new") {
    const last = l.tasks[l.tasks.length - 1];
    if (isFiniteNumber(last.finishByMs)) which = last.id;
  }
  if (which === "new") {
    const p = plan(state(), l.id, now());
    ms = roundUpTo5Min(p.tasks[p.tasks.length - 1].endAtMs);
  } else {
    ms = which ? l.tasks.find((x) => x.id === which)?.finishByMs : l.finishByMs;
    if (!isFiniteNumber(ms)) return;
  }
  carrier = which;
  const after = which && which !== "new" ? l.tasks.find((x) => x.id === which) : l.tasks[l.tasks.length - 1];
  $("dlNote").textContent = `Apr\xE8s \xAB ${after.title} \xBB`;
  $input("dlTime").value = fmtClock(ms);
  $("dlRemove").hidden = which === "new";
  openSheet("deadlineSheet");
  if (!coarsePointer()) $("dlTime").focus();
  preview();
}
function draft() {
  const ms = nextTimeOfDay(now(), $input("dlTime").value);
  if (ms === null) return null;
  const c = carrierTask();
  return c ? setTaskFinishBy(state(), c, ms) : setListFinishBy(state(), cur().id, ms);
}
function preview() {
  const d = draft();
  const out = $("dlPreview");
  if (!d) {
    out.textContent = "Heure non valide";
    return;
  }
  const l = cur();
  const c = carrierTask();
  const endIndex = c ? l.tasks.findIndex((x) => x.id === c) : l.tasks.length - 1;
  const seg = plan(d, l.id, now()).segments.find((g) => g.endIndex === endIndex);
  out.classList.toggle("warn", !!seg && seg.factor < 0.9995);
  out.textContent = !seg ? "" : seg.factor < 0.9995 ? `${fmtDuration(Math.round(seg.plannedSec / 60))} pr\xE9vues pour ${fmtDuration(Math.round(seg.availableSec / 60))} \u2192 t\xE2ches raccourcies de ${Math.round((1 - seg.factor) * 100)} %` : `Dans les temps \xB7 marge ${fmtDuration(Math.max(0, Math.round((seg.availableSec - seg.plannedSec) / 60)))}`;
}
function initDeadlineSheet() {
  onSheetsClosed(() => {
    carrier = void 0;
  });
  $("dlTime").addEventListener("input", preview);
  $("dlTime").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      $("dlSave").click();
    }
  });
  $("dlSave").addEventListener("click", () => {
    const d = draft();
    if (!d) {
      $("dlPreview").textContent = "Heure non valide";
      return;
    }
    closeSheets();
    commit(d);
  });
  $("dlRemove").addEventListener("click", () => {
    const l = cur(), c = carrier ?? null;
    closeSheets();
    if (c === "new") return;
    commit(c ? setTaskFinishBy(state(), c, null) : setListFinishBy(state(), l.id, null), { undoable: true, toast: "Heure de fin voulue retir\xE9e" });
  });
  $("dlClose").addEventListener("click", closeSheets);
  $("addDeadline").addEventListener("click", () => openDeadline("new"));
}

// src/ui/sheets/launch-sheet.ts
var routineId = null;
var mode = "now";
var totalMinutes = (r) => r.items.reduce((a, it) => a + Math.round(it.minutes), 0);
function openLaunch(r) {
  closeSheets();
  routineId = r.id;
  const total = totalMinutes(r);
  $("launchTitle").textContent = `Lancer \xAB ${r.name} \xBB (${fmtDuration(total)})`;
  mode = r.timing ? r.timing.mode : "now";
  $input("launchTime").value = r.timing ? r.timing.time : fmtClock(roundUpTo5Min(now() + total * 6e4));
  render2();
  openSheet("launchSheet");
}
function launchPlan() {
  const r = routineById(routineId);
  if (!r) return null;
  const t = now(), total = totalMinutes(r) * 60;
  return { r, t, total, at: timeOfDayToMs(t, $input("launchTime").value) };
}
function render2() {
  document.querySelectorAll("[data-launch]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.launch === mode)));
  $("launchTimeWrap").hidden = mode === "now";
  $("launchTimeLbl").textContent = mode === "start" ? "Commencer \xE0" : "Finir \xE0";
  const lp = launchPlan();
  if (!lp) return;
  const { t, total, at } = lp;
  let msg = "", ok = true, warn = false;
  if (mode === "now") msg = `D\xE9marre maintenant \xB7 fin estim\xE9e \u2248 ${fmtClock(t + total * 1e3)}`;
  else if (at === null) {
    msg = "Choisis une heure";
    ok = false;
  } else if (mode === "end") {
    if (at <= t) {
      msg = "Cette heure est d\xE9j\xE0 pass\xE9e";
      ok = false;
    } else {
      const avail = Math.round((at - t) / 1e3);
      if (avail >= total) msg = `D\xE9marre maintenant \xB7 dans les temps, marge ${fmtDuration(Math.round((avail - total) / 60))}`;
      else {
        warn = true;
        msg = `${fmtDuration(Math.round(total / 60))} pr\xE9vues pour ${fmtDuration(Math.round(avail / 60))} \u2192 t\xE2ches raccourcies de ${Math.round((1 - avail / total) * 100)} %`;
      }
    }
  } else msg = at <= t ? `D\xE9marre maintenant \xB7 fin estim\xE9e \u2248 ${fmtClock(t + total * 1e3)}` : `Liste cr\xE9\xE9e en pause, \xE0 lancer \xE0 ${fmtClock(at)} \xB7 fin estim\xE9e ${fmtClock(at + total * 1e3)}`;
  $("launchInfo").textContent = msg;
  $("launchInfo").classList.toggle("warn", warn);
  $("launchGo").disabled = !ok;
}
function initLaunchSheet() {
  onSheetsClosed(() => {
    routineId = null;
  });
  document.querySelectorAll("[data-launch]").forEach(
    (b) => b.addEventListener("click", () => {
      mode = b.dataset.launch;
      render2();
      if (mode !== "now") $("launchTime").focus();
    })
  );
  $("launchTime").addEventListener("input", render2);
  $("launchClose").addEventListener("click", closeSheets);
  $("launchGo").addEventListener("click", () => {
    const lp = launchPlan();
    if (!lp) return;
    const { r, t, at } = lp;
    const opts = mode === "now" ? { start: true, finishByMs: null } : mode === "end" ? { start: true, finishByMs: at } : { start: at === null || at <= t, finishByMs: null };
    closeSheets();
    commit(launchRoutine(state(), r.id, t, opts), { toast: `Routine \xAB ${r.name} \xBB lanc\xE9e` });
    go("list");
  });
}

// src/ui/sheets/small-sheets.ts
var SHORTCUTS = [
  ["Clavier", [
    ["N", "Nouvelle t\xE2che (champ d'ajout)"],
    ["Entr\xE9e", "Ajouter la t\xE2che en bas de la liste"],
    ["Maj+Entr\xE9e", "Ajouter la t\xE2che en haut de la liste"],
    ["Espace", "D\xE9marrer / mettre en pause"],
    ["T", "Terminer la t\xE2che en cours"],
    ["S", "Passer (envoyer en fin de liste)"],
    ["L", "Mettre la t\xE2che en cours \xAB Plus tard \xBB"],
    ["E", "Modifier la t\xE2che en cours"],
    ["+ / \u2212", "Ajouter / retirer 5 minutes"],
    ["H", "Heure de fin voulue"],
    ["F", "Vue maximis\xE9e"],
    ["[ / ]", "Liste pr\xE9c\xE9dente / suivante"],
    ["1 \xE0 5", "Onglets : Liste, Plus tard, Termin\xE9es, Routines, R\xE9glages"],
    ["?", "Cette page"],
    ["\xC9chap", "Fermer une fen\xEAtre, quitter la vue maximis\xE9e, annuler une saisie"]
  ]],
  ["Gestes", [
    ["Toucher l'horloge", "Taper le temps restant (25, 19:30, 1:02:03)"],
    ["Toucher l'emoji", "Choisir un autre emoji"],
    ["Glisser l'emoji", "R\xE9ordonner ; le d\xE9poser sur la carte \xAB Maintenant \xBB en fait la t\xE2che en cours"],
    ["Glisser un jalon \xAB Fin voulue \xBB", "Le placer entre deux t\xE2ches ; le toucher pour changer l'heure"],
    ["Vue maximis\xE9e : glisser vers la gauche", "Terminer la t\xE2che (Annuler dans le bandeau)"]
  ]]
];
function openShortcuts() {
  closeSheets();
  openSheet("shortcutsSheet");
  $("scClose").focus();
}
function openData(mode2) {
  closeSheets();
  const exp = mode2 === "export";
  const text = $("dataText");
  $("dataTitle").textContent = exp ? "Exporter mes donn\xE9es" : "Importer des donn\xE9es";
  $("dataHelp").textContent = exp ? "Copie ce texte." : "Colle une sauvegarde : elle remplace les donn\xE9es de cet appareil.";
  text.value = exp ? JSON.stringify(state(), null, 1) : "";
  text.readOnly = exp;
  $("dataCopy").hidden = !exp;
  $("dataApply").hidden = exp;
  $("dataError").hidden = true;
  openSheet("dataSheet");
  if (!exp) text.focus();
}
function initSmallSheets() {
  $("shortcutsBody").innerHTML = SHORTCUTS.map(
    ([g, rows]) => `<h4>${g}</h4><dl>${rows.map(([k, d]) => `<div><dt>${k.split(" / ").map((x) => g === "Clavier" ? `<kbd>${esc(x)}</kbd>` : esc(x)).join(" / ")}</dt><dd>${esc(d)}</dd></div>`).join("")}</dl>`
  ).join("");
  $("openShortcuts").addEventListener("click", openShortcuts);
  $("scClose").addEventListener("click", closeSheets);
  $("exportData").addEventListener("click", () => openData("export"));
  $("importData").addEventListener("click", () => openData("import"));
  $("dataClose").addEventListener("click", closeSheets);
  $("dataCopy").addEventListener("click", async () => {
    const ta = $("dataText");
    try {
      await navigator.clipboard.writeText(ta.value);
      showToast("Donn\xE9es copi\xE9es");
    } catch {
      ta.focus();
      ta.select();
      showToast("S\xE9lectionn\xE9 : copie-le avec Ctrl+C / Copier");
    }
  });
  $("dataApply").addEventListener("click", () => {
    const next = importData($("dataText").value);
    if (!next) {
      $("dataError").hidden = false;
      return;
    }
    const n = next.lists.reduce((a, l) => a + l.tasks.length, 0);
    askConfirm(`Remplacer toutes les donn\xE9es par la sauvegarde (${plural(next.lists.length, "liste")}, ${plural(n, "t\xE2che")}) ?`, "Importer", () => {
      commit(next, { undoable: true, toast: "Donn\xE9es import\xE9es" });
      go("list");
    });
  });
}

// src/ui/theme.ts
var ACCENT_NAMES = { red: "Rouge", vermillion: "Vermillon", orange: "Orange", amber: "Ambre", yellow: "Jaune", lime: "Citron vert", green: "Vert", teal: "Sarcelle", cyan: "Cyan", blue: "Bleu", indigo: "Indigo", purple: "Pourpre", violet: "Violet", magenta: "Magenta", rose: "Rose", gray: "Gris" };
var HARMONY_NAMES = { single: "Unie", analogous: "Analogue", "analogous-flip": "Analogue invers\xE9e", split: "Divis\xE9e", "split-flip": "Divis\xE9e invers\xE9e", triadic: "Triade", "triadic-flip": "Triade invers\xE9e", mono: "Monochrome", "mono-flip": "Mono invers\xE9e" };
var STYLE_FONTS = {
  skeuo: "https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&display=swap",
  brutal: "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;700&display=swap",
  game: "https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&display=swap"
};
var paletteStyle = null;
var paletteKey = "";
var cssVars = (p) => `--hue:${p.hue};--accent:${p.accent};--accent-soft:${p.soft};--accent-ink:${p.ink};--accent-pop:${p.pop};--accent-2:${p.accent2};--accent-2-soft:${p.soft2};--accent-2-pop:${p.pop2};--accent-3:${p.accent3};--accent-3-soft:${p.soft3};--accent-3-pop:${p.pop3};--paper:${p.paper};--paper-2:${p.paper2};--face:${p.face};--face-2:${p.face2};--face-3:${p.face3};--line:${p.line};--rule:${p.rule};--ink-t:${p.inkT};--muted-t:${p.mutedT};--r-paper:${p.rPaper};--r-primary:${p.rPrimary};--r-active:${p.rActive};--r-desk:${p.rDesk};--r-frame:${p.rFrame};--r-outline:${p.rOutline};--r-shadow:${p.rShadow};--r-rule:${p.rRule};--r-ink:${p.rInk};--r-muted:${p.rMuted};`;
function applyPalette(accent, harmony, tint) {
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
function loadStyleFonts(style) {
  const href = STYLE_FONTS[style];
  if (!href || document.querySelector(`link[data-style-font="${style}"]`)) return;
  const l = document.createElement("link");
  l.rel = "stylesheet";
  l.href = href;
  l.dataset.styleFont = style;
  document.head.appendChild(l);
}
function applyTheme(s) {
  const root = document.documentElement;
  root.dataset.theme = s.theme;
  root.dataset.accent = s.accent;
  const tint = s.style === "skeuo" ? s.tint : "soft";
  applyPalette(s.accent, s.harmony, tint);
  root.dataset.style = s.style;
  root.dataset.tint = tint;
  loadStyleFonts(s.style);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", getComputedStyle(document.body).backgroundColor);
}

// src/ui/views/layout.ts
var SECTIONS = { list: "viewList", later: "viewLater", done: "viewDone", routines: "viewRoutines", "routine-edit": "viewRoutineEdit", settings: "viewSettings", focus: "viewFocus" };
function renderLayout() {
  applyTheme(state().settings);
  const view = app.view;
  for (const [v, id] of Object.entries(SECTIONS)) $(id).hidden = view !== v;
  $("listBarWrap").hidden = view !== "list";
  $("tabbar").hidden = view === "focus" || view === "routine-edit";
  const tabView = view === "routine-edit" ? "routines" : view;
  document.querySelectorAll("#tabbar button").forEach((b) => {
    if (b.dataset.tab === tabView) b.setAttribute("aria-current", "page");
    else b.removeAttribute("aria-current");
  });
}
function quickAdd(position) {
  const input = $input("quickAdd");
  if (commit(addTask(state(), cur().id, { title: input.value }, { position })) || !input.value.trim()) input.value = "";
  input.focus();
}
function selectDurationsOnFocus() {
  let justFocused = null;
  document.addEventListener("focusin", (e) => {
    const el = e.target;
    if (!(el instanceof HTMLInputElement) || !el.matches(".task-dur, .re-dur, .dur-input, input[inputmode=decimal]")) return;
    justFocused = el;
    setTimeout(() => {
      try {
        el.select();
      } catch {
      }
    }, 0);
  });
  document.addEventListener(
    "mouseup",
    (e) => {
      if (justFocused && e.target === justFocused) e.preventDefault();
      justFocused = null;
    },
    true
  );
}
function initLayout() {
  app.view = viewFromHash();
  onRender(renderLayout);
  window.addEventListener("hashchange", () => {
    const v = viewFromHash();
    if (v !== app.view) go(v);
  });
  $("tabbar").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]");
    if (b) go(b.dataset.tab);
  });
  $("quickAddForm").addEventListener("submit", (e) => {
    e.preventDefault();
    quickAdd("bottom");
  });
  $("quickAddTop").addEventListener("click", () => quickAdd("top"));
  $("quickAdd").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.shiftKey) {
      e.preventDefault();
      quickAdd("top");
    }
  });
  selectDurationsOnFocus();
}

// src/infrastructure/audio.ts
var testHooks = window;
var BELL = [[0.5, 0.16, 1.2], [1, 1, 1], [1.183, 0.28, 0.7], [1.506, 0.18, 0.6], [2, 0.22, 0.5], [2.514, 0.08, 0.35], [3.011, 0.05, 0.25]];
var SOFT = [[1, 1, 1], [2, 0.2, 0.6], [3, 0.05, 0.35]];
var WOOD = [[1, 1, 1], [3.93, 0.18, 0.2]];
var PLUCK = [[1, 1, 1], [2, 0.35, 0.55], [3, 0.12, 0.35]];
var SOUND_DEFS = {
  chime: { level: 1.35, notes: [{ f: 659, at: 0, dur: 1.8, gain: 0.3, p: SOFT }, { f: 988, at: 0.32, dur: 2.4, gain: 0.3, p: SOFT }] },
  bell: { level: 1, notes: [{ f: 880, at: 0, dur: 3, gain: 0.3, p: BELL }] },
  bowl: { level: 1, notes: [{ f: 523, at: 0, dur: 4, gain: 0.3, attack: 0.05, p: [[1, 1, 1], [1.004, 0.7, 1], [2.71, 0.28, 0.6], [5.15, 0.08, 0.35]] }] },
  marimba: { level: 1, notes: [{ f: 440, at: 0, dur: 1, gain: 0.42, p: WOOD }, { f: 659, at: 0.2, dur: 1.2, gain: 0.42, p: WOOD }] },
  harp: { level: 1, notes: [{ f: 523, at: 0, dur: 1.8, gain: 0.32, p: PLUCK }, { f: 784, at: 0.16, dur: 2.2, gain: 0.32, p: PLUCK }] }
};
var soundLength = (type) => Math.max(...SOUND_DEFS[type].notes.map((n) => n.at + n.dur));
function impulse(ctx, seconds) {
  const len = Math.floor(ctx.sampleRate * seconds), buf = ctx.createBuffer(2, len, ctx.sampleRate);
  let seed = 7;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 * 2 - 1;
  const mono = new Float32Array(len);
  for (let i = 0; i < len; i++) mono[i] = rnd() * Math.pow(1 - i / len, 3);
  buf.copyToChannel(mono, 0);
  buf.copyToChannel(mono, 1);
  return buf;
}
function soundChain(ctx) {
  const input = ctx.createGain(), dry = ctx.createGain(), wet = ctx.createGain(), conv = ctx.createConvolver();
  const soften = ctx.createBiquadFilter(), master = ctx.createGain();
  soften.type = "lowpass";
  soften.frequency.value = 3200;
  soften.Q.value = 0.5;
  dry.gain.value = 0.9;
  wet.gain.value = 0.18;
  master.gain.value = 0.55;
  conv.normalize = true;
  conv.buffer = impulse(ctx, 1.4);
  input.connect(soften);
  soften.connect(dry).connect(master);
  soften.connect(conv).connect(wet).connect(master);
  master.connect(ctx.destination);
  return input;
}
function scheduleSound(ctx, dest, type, t0, volume = 1) {
  const def = SOUND_DEFS[type] || SOUND_DEFS.chime;
  const out = ctx.createGain();
  out.gain.value = def.level * volume;
  out.connect(dest);
  for (const n of def.notes) {
    for (const [ratio, g, dk] of n.p) {
      const o = ctx.createOscillator(), env = ctx.createGain();
      const start = t0 + n.at, d = n.dur * dk, atk = n.attack || 6e-3;
      o.type = "sine";
      o.frequency.value = n.f * ratio;
      env.gain.setValueAtTime(1e-4, start);
      env.gain.exponentialRampToValueAtTime(n.gain * g, start + atk);
      env.gain.exponentialRampToValueAtTime(1e-4, start + Math.max(atk + 0.05, d));
      o.connect(env).connect(out);
      o.start(start);
      o.stop(start + d + 0.1);
    }
  }
}
var audioCtx = null;
var liveChain = null;
function unlockAudio() {
  if (audioCtx) return;
  try {
    const A = window.AudioContext || window.webkitAudioContext;
    if (A) audioCtx = new A();
  } catch {
    audioCtx = null;
  }
}
function playSound(type, volume = 1) {
  testHooks.__sablierLastSound = type;
  if (!audioCtx) return;
  try {
    if (audioCtx.state === "suspended") void audioCtx.resume();
    if (!liveChain) liveChain = soundChain(audioCtx);
    scheduleSound(audioCtx, liveChain, type, audioCtx.currentTime + 0.03, volume);
  } catch {
  }
}
async function renderOffline(k, tail) {
  const ctx = new OfflineAudioContext(2, Math.ceil(44100 * (soundLength(k) + tail)), 44100);
  scheduleSound(ctx, soundChain(ctx), k, 0.01);
  return ctx.startRendering();
}
Object.assign(testHooks, {
  __sablierSoundStats: () => Object.fromEntries(
    Object.keys(SOUND_DEFS).map((k) => {
      const def = SOUND_DEFS[k];
      const counts = {};
      def.notes.forEach((n) => {
        counts[n.f] = (counts[n.f] || 0) + 1;
      });
      const freqs = def.notes.flatMap((n) => n.p.map(([r]) => n.f * r));
      return [k, { minFreq: Math.min(...freqs), maxFreq: Math.round(Math.max(...freqs)), notes: def.notes.length, maxRepeat: Math.max(...Object.values(counts)), duration: Math.round(soundLength(k) * 100) / 100 }];
    })
  ),
  __sablierRenderBalance: async () => {
    const out = {};
    for (const k of Object.keys(SOUND_DEFS)) {
      const buf = await renderOffline(k, 1.5);
      const rms = (ch) => {
        const d = buf.getChannelData(ch);
        let a = 0;
        for (const v of d) a += v * v;
        return Math.sqrt(a / d.length);
      };
      out[k] = { left: Math.round(rms(0) * 1e5) / 1e5, right: Math.round(rms(1) * 1e5) / 1e5 };
    }
    return out;
  },
  __sablierRenderPeaks: async () => {
    const out = {};
    for (const k of Object.keys(SOUND_DEFS)) {
      const buf = await renderOffline(k, 1.7);
      let peak = 0;
      for (let ch = 0; ch < 2; ch++) for (const v of buf.getChannelData(ch)) peak = Math.max(peak, Math.abs(v));
      out[k] = Math.round(peak * 1e3) / 1e3;
    }
    return out;
  }
});

// src/ui/actions.ts
function toggleList(listId) {
  unlockAudio();
  commit(toggleTimer(state(), listId, now()));
}
function startIfIdle() {
  if (activeTask(state(), cur().id)) return;
  unlockAudio();
  commit(startTask(state(), cur().id, null, now()));
}
function startTask2(taskId2) {
  unlockAudio();
  commit(startTask(state(), cur().id, taskId2, now()));
}
function completeIn(listId, taskId2) {
  const l = getList(state(), listId);
  const id = taskId2 || l && l.active && l.active.taskId;
  const t = l && l.tasks.find((x) => x.id === id);
  if (!t) return;
  commit(completeTask(state(), listId, now(), t.id), { undoable: true, toast: `\xAB ${t.title} \xBB termin\xE9e`, celebrateList: listId });
}
function setShown(sec) {
  const l = cur();
  const r = setShownRemaining(state(), l.id, sec, now());
  commit(r.state);
  if (r.capped) {
    const seg = plan(state(), l.id, now()).segments[0];
    showToast(`Plus de temps avant la fin voulue${seg ? " de " + fmtClock(seg.deadlineAtMs) : ""}`);
  }
}
function adjustShown(deltaMin) {
  const l = cur();
  const head2 = activeTask(state(), l.id) || l.tasks[0];
  if (!head2) return;
  if (!hasDeadlines(l)) {
    commit(adjustTime(state(), l.id, deltaMin));
    return;
  }
  setShown(Math.max(60, effectiveRemainingSec(state(), head2.id, now()) + deltaMin * 60));
}
function resetTask(id) {
  if (id) commit(resetTime(state(), id, now()), { undoable: true, toast: "Temps remis \xE0 z\xE9ro" });
}
function promote(id) {
  const l = cur();
  if (!l.active && l.tasks[0] && l.tasks[0].id !== id) {
    commit(moveTaskToEdge(state(), id, "top"));
    return;
  }
  commit(promoteTask(state(), l.id, id, now()));
  $("nowToggle").focus({ preventScroll: true });
}
function deleteWithUndo(id) {
  const t = listOf(id)?.tasks.find((x) => x.id === id);
  if (t) commit(deleteTask(state(), id, now()), { undoable: true, toast: `\xAB ${t.title} \xBB supprim\xE9e` });
}
function sendLater(id) {
  const t = listOf(id)?.tasks.find((x) => x.id === id);
  if (t) commit(moveToLater(state(), id, now()), { undoable: true, toast: `\xAB ${t.title} \xBB \u2192 Plus tard` });
}
function skip() {
  commit(skipTask(state(), cur().id, now()));
}
function stepList(dir) {
  const lists = state().lists;
  const i = lists.findIndex((l) => l.id === cur().id);
  const j = Math.max(0, Math.min(lists.length - 1, i + dir));
  commit(setCurrentList(state(), lists[j].id));
}

// src/ui/views/list-bar.ts
var listSheetMode = "create";
function renderListBar() {
  const id = cur().id;
  $("listBar").innerHTML = state().lists.map(
    (l) => `<button class="list-chip" role="listitem" data-list="${esc(l.id)}" aria-pressed="${l.id === id}"><span class="dot" aria-hidden="true"></span><span class="chip-main"><span class="chip-name">${esc(l.name)}</span><span class="chip-sub"></span></span><span class="chip-time"></span></button>`
  ).join("");
  setText($("curListName"), cur().name);
  const i = state().lists.findIndex((l) => l.id === id), n = state().lists.length;
  $("listPrev").hidden = $("listNext").hidden = n < 2;
  $("listPrev").disabled = i <= 0;
  $("listNext").disabled = i >= n - 1;
}
function updateTimers(t) {
  const s = state(), list = cur();
  let othersRunning = 0;
  document.querySelectorAll("#listBar .list-chip").forEach((chip) => {
    const l = getList(s, chip.dataset.list);
    const a = l && activeTask(s, l.id);
    const running = !!a && isRunning(s, l.id);
    const rem = a ? effectiveRemainingSec(s, a.id, t) : 0;
    if (running && l.id !== list.id) othersRunning++;
    chip.classList.toggle("running", running);
    chip.classList.toggle("paused", !!a && !running);
    chip.classList.toggle("overtime", !!a && rem < 0);
    setText(chip.querySelector(".chip-time"), a ? fmtTimer(rem) : "");
    setEmojiText(chip.querySelector(".chip-sub"), "", a ? a.emoji : null, a ? a.title : "", l ? plural(l.tasks.length, "t\xE2che") : "");
  });
  const ca = activeTask(s, list.id), cRun = !!ca && isRunning(s, list.id);
  const cRem = ca ? effectiveRemainingSec(s, ca.id, t) : 0;
  $("listPicker").classList.toggle("running", cRun);
  $("listPicker").classList.toggle("paused", !!ca && !cRun);
  $("listPicker").classList.toggle("overtime", !!ca && cRem < 0);
  setText($("curListTime"), ca ? fmtTimer(cRem) : "");
  $("othersBadge").hidden = !othersRunning;
  setText($("othersBadgeVis"), othersRunning ? `+${othersRunning} \u23F1` : "");
  setText($("othersBadgeSr"), othersRunning ? `, ${othersRunning} autre${othersRunning > 1 ? "s" : ""} en cours` : "");
}
function openListSheet(mode2) {
  closeSheets();
  listSheetMode = mode2;
  const l = cur();
  $("listSheetTitle").textContent = mode2 === "create" ? "Nouvelle liste" : `Liste \xAB ${l.name} \xBB`;
  $input("listName").value = mode2 === "create" ? "" : l.name;
  $("listSave").textContent = mode2 === "create" ? "Cr\xE9er la liste" : "Renommer";
  $("listExtra").hidden = mode2 === "create";
  if (mode2 === "edit") {
    $("listDelete").disabled = state().lists.length < 2;
    $("listToRoutine").disabled = l.tasks.length === 0;
  }
  openSheet("listSheet");
  if (mode2 === "create") $("listName").focus();
}
function saveListSheet() {
  const name = $input("listName").value;
  const mode2 = listSheetMode, id = cur().id;
  closeSheets();
  if (mode2 === "create") commit(createList(state(), name));
  else commit(renameList(state(), id, name));
  if (app.view !== "list") go("list");
}
function initListBar() {
  onRender(renderListBar);
  onLiveUpdate(updateTimers);
  $("listPrev").addEventListener("click", () => stepList(-1));
  $("listNext").addEventListener("click", () => stepList(1));
  $("listPicker").addEventListener("click", () => {
    closeSheets();
    openSheet("listsSheet");
    $("listBar").querySelector('[aria-pressed="true"]')?.focus();
  });
  $("listsClose").addEventListener("click", closeSheets);
  $("listBar").addEventListener("click", (e) => {
    const c = e.target.closest(".list-chip");
    if (!c) return;
    closeSheets();
    commit(setCurrentList(state(), c.dataset.list));
    if (app.view !== "list") go("list");
  });
  $("addList").addEventListener("click", () => openListSheet("create"));
  $("listMenu").addEventListener("click", () => openListSheet("edit"));
  $("listSave").addEventListener("click", saveListSheet);
  $("listName").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      saveListSheet();
    }
  });
  $("listClose").addEventListener("click", closeSheets);
  $("listDelete").addEventListener("click", () => {
    const l = cur();
    askConfirm(
      `Supprimer la liste \xAB ${l.name} \xBB${l.tasks.length ? ` et ses ${plural(l.tasks.length, "t\xE2che")}` : ""} ?`,
      "Supprimer",
      () => commit(deleteList(state(), l.id, now()), { undoable: true, toast: `Liste \xAB ${l.name} \xBB supprim\xE9e` })
    );
  });
  $("listToRoutine").addEventListener("click", () => {
    const l = cur();
    closeSheets();
    commit(saveListAsRoutine(state(), l.id, l.name), { toast: `Routine \xAB ${l.name} \xBB enregistr\xE9e` });
  });
}

// src/ui/views/summary.ts
function update(t) {
  const list = cur();
  const pl = plan(state(), list.id, t);
  const tot = totals(state(), list.id, t);
  const remaining = pl.tasks.reduce((a, x) => a + Math.max(0, x.adjustedSec), 0);
  setText($("listRemaining"), fmtDuration(Math.round(remaining / 60)));
  const last = pl.tasks[pl.tasks.length - 1];
  setText($("listFinish"), last ? fmtClock(last.endAtMs) : "\u2014:\u2014");
  const wanted = pl.segments.filter((g) => !g.rdv);
  const lastWanted = wanted[wanted.length - 1];
  $("listWanted").hidden = !lastWanted;
  if (lastWanted) {
    setText($("listWanted"), `voulue ${fmtClock(lastWanted.deadlineAtMs)}`);
    $("listWanted").classList.toggle("late", wanted.some((g) => g.late));
  }
  setText($("listCount"), String(tot.count));
  setText($("listCountLbl"), tot.count > 1 ? "t\xE2ches" : "t\xE2che");
  $("listProgress").querySelector(".bar").style.width = (tot.progress * 100).toFixed(1) + "%";
  $("listProgress").setAttribute("aria-valuenow", String(Math.round(tot.progress * 100)));
}
function initSummary() {
  onLiveUpdate(update);
}

// src/ui/timer-edit.ts
function setupTimerEdit(displayId, wrapId, inputId, areaId) {
  const disp = $(displayId), wrap = $(wrapId), inp = $input(inputId);
  let initial = "";
  const open = () => {
    if (!wrap.hidden) return;
    const l = cur();
    const head2 = activeTask(state(), l.id) || l.tasks[0];
    if (!head2) return;
    initial = fmtTimer(Math.max(0, effectiveRemainingSec(state(), head2.id, now())));
    inp.value = initial;
    disp.hidden = true;
    wrap.hidden = false;
    inp.focus();
    inp.select();
  };
  const close = (apply) => {
    if (wrap.hidden) return;
    const v = inp.value.trim();
    wrap.hidden = true;
    disp.hidden = false;
    if (!apply || v === initial) return;
    const sec = parseClock(v);
    if (sec === null) {
      showToast("Temps non reconnu");
      return;
    }
    setShown(sec);
  };
  disp.addEventListener("click", open);
  if (areaId)
    $(areaId).addEventListener("click", (e) => {
      if (!e.target.closest(".timer-input-wrap")) open();
    });
  disp.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.stopPropagation();
      open();
    }
  });
  inp.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      close(true);
    }
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close(false);
    }
  });
  inp.addEventListener("blur", () => close(true));
}

// src/ui/views/now-card.ts
var RING = 2 * Math.PI * 108;
function update2(t) {
  const s = state(), list = cur();
  const head2 = list.tasks[0];
  $("nowCard").hidden = !head2;
  if (!head2) return;
  const isActive = !!(list.active && list.active.taskId === head2.id);
  const running = isActive && isRunning(s, list.id);
  const slot = slotOf(s, head2.id, t);
  const rem = slot ? shownSec(slot.adjustedSec) : remainingSec(s, head2.id, t);
  const planned = plannedSec(head2);
  const budget = slot ? slot.budgetSec : planned;
  const elapsed = elapsedSec(s, head2.id, t);
  const card = $("nowCard");
  card.dataset.taskId = head2.id;
  card.classList.toggle("is-running", running);
  card.classList.toggle("is-paused", isActive && !running);
  card.classList.toggle("overtime", isActive && rem < 0);
  setText($("nowLabel"), !isActive ? "Prochaine" : rem <= 0 ? "Temps \xE9coul\xE9" : running ? "En cours" : "En pause");
  setEmoji($("nowEmoji"), head2.emoji, head2.title);
  setText($("nowTitle"), head2.title);
  const adjusted = Math.abs(budget - planned) >= 1;
  setText($("nowPlanned"), adjusted ? `pr\xE9vu ${fmtDuration(head2.minutes)} \xB7 ajust\xE9 ${fmtDuration(Math.max(0, Math.round(budget / 60)))}` : `pr\xE9vu ${fmtDuration(head2.minutes)}`);
  setText($("nowInfo"), elapsed > 0 ? `${fmtSpent(elapsed)} pass\xE9es` : "");
  setText($("nowAt"), head2.plannedStart ? `\u23F0 ${head2.plannedStart}` : "");
  setNotes($("nowNotes"), head2.notes);
  $("nowReset").hidden = elapsed <= 0;
  setText($("nowEta"), slot ? `fin \u2248 ${fmtClock(slot.endAtMs)}` : "");
  const style = s.settings.clockStyle;
  const clock = $("nowClock");
  $("nowClockBox").className = `clock-box ${style}${isActive && inWarnZone(s, head2.id, t) ? " warn" : ""}`;
  clock.setAttribute("class", `clock-svg ${style}`);
  clock.style.display = style === "digital" ? "none" : "";
  $("nowProgress").hidden = style !== "digital";
  if (style === "ring") {
    const frac = rem > 0 && budget > 0 ? Math.min(1, rem / budget) : 0;
    $("miniRing").style.strokeDasharray = RING.toFixed(2);
    $("miniRing").style.strokeDashoffset = (RING * (1 - frac)).toFixed(2);
  } else if (style === "pie") setDial($("miniPie"), rem);
  const txt = fmtTimer(rem);
  setText($("nowTimer"), txt);
  $("nowTimer").setAttribute("aria-label", `Temps restant ${txt} \u2014 modifier`);
  $("nowTimer").classList.toggle("long", txt.length > 5);
  $("nowProgress").querySelector(".bar").style.width = (budget > 0 ? Math.min(1, Math.max(0, 1 - rem / budget)) * 100 : 100).toFixed(1) + "%";
  setButton($("nowToggle"), running ? "pause" : "play", running ? "Pause" : isActive ? "Reprendre" : "D\xE9marrer");
}
var head = () => cur().tasks[0];
function initNowCard() {
  onLiveUpdate(update2);
  setupTimerEdit("nowTimer", "nowTimerWrap", "nowTimerInput", "nowClock");
  $("nowToggle").addEventListener("click", () => toggleList(cur().id));
  $("nowDone").addEventListener("click", () => {
    const h = head();
    if (h) completeIn(cur().id, h.id);
  });
  $("nowFocus").addEventListener("click", () => {
    startIfIdle();
    go("focus");
  });
  $("nowMinus5").addEventListener("click", () => adjustShown(-5));
  $("nowPlus5").addEventListener("click", () => adjustShown(5));
  $("nowReset").addEventListener("click", () => resetTask(head()?.id));
  $("nowLater").addEventListener("click", () => {
    const h = head();
    if (h) sendLater(h.id);
  });
  $("nowDelete").addEventListener("click", () => {
    const h = head();
    if (h) deleteWithUndo(h.id);
  });
  $("nowMenu").addEventListener("click", () => {
    const h = head();
    if (h) openTaskSheet(h.id);
  });
  $("nowEmoji").addEventListener("click", () => {
    const h = head();
    if (h) openTaskSheet(h.id, { emoji: true });
  });
}

// src/ui/views/drag.ts
var drag = null;
var isDragging = () => drag !== null;
function moveWithAnimation(list, li, ref) {
  const siblings = [...list.children].filter((x) => x !== li);
  const before = new Map(siblings.map((x) => [x, x.getBoundingClientRect().top]));
  if (ref) list.insertBefore(li, ref);
  else list.appendChild(li);
  if (reduceMotion()) return;
  siblings.forEach((x) => {
    x.style.transition = "none";
    x.style.transform = "";
  });
  const after = siblings.map((x) => x.getBoundingClientRect().top);
  siblings.forEach((x, i) => {
    const dy = before.get(x) - after[i];
    if (Math.abs(dy) > 0.5) x.style.transform = `translateY(${dy}px)`;
  });
  void list.offsetHeight;
  siblings.forEach((x) => {
    if (x.style.transform) {
      x.style.transition = "transform .18s ease";
      x.style.transform = "";
    } else x.style.transition = "";
  });
}
function followPointer(clientY) {
  const li = drag.li;
  li.style.transform = "";
  const top = li.getBoundingClientRect().top;
  li.style.transform = `translateY(${(clientY - drag.grabDy - top).toFixed(1)}px) scale(1.02)`;
}
function onPointerDown(e) {
  const handle = e.target.closest(".move-col, .ms-main");
  if (!handle || e.button > 0) return;
  const li = handle.closest(".task-card, .milestone");
  drag = {
    li,
    pointerId: e.pointerId,
    y0: e.clientY,
    moved: false,
    grabDy: e.clientY - li.getBoundingClientRect().top,
    startIndex: [...li.parentElement.children].indexOf(li),
    slop: e.pointerType === "mouse" ? 6 : 12,
    fromArrows: handle.classList.contains("move-col")
  };
  try {
    (e.target.closest("button") || handle).setPointerCapture(e.pointerId);
  } catch {
  }
  e.preventDefault();
}
function onPointerMove(e) {
  if (!drag || e.pointerId !== drag.pointerId) return;
  if (!drag.moved && Math.abs(e.clientY - drag.y0) < drag.slop) return;
  const list = $("taskList");
  if (!drag.moved) {
    drag.moved = true;
    drag.li.classList.add("dragging");
    list.classList.add("is-dragging");
  }
  const main = $("main"), mr = main.getBoundingClientRect();
  if (e.clientY < mr.top + 56) main.scrollTop -= 14;
  else if (e.clientY > mr.bottom - 56) main.scrollTop += 14;
  const hero = $("nowCard");
  const hr = hero.getBoundingClientRect();
  const queueTop = list.getBoundingClientRect().top;
  drag.promote = !drag.li.classList.contains("milestone") && !hero.hidden && e.clientY <= Math.max(hr.bottom + 8, queueTop - 4);
  hero.classList.toggle("drop-target", drag.promote);
  if (!drag.promote) {
    let ref = null;
    for (const sib of [...list.children].filter((x) => x !== drag.li)) {
      const r = sib.getBoundingClientRect();
      const shift = parseFloat((sib.style.transform.match(/translateY\((-?[\d.]+)px/) || [])[1]) || 0;
      if (e.clientY < r.top + r.height / 2 - shift) {
        ref = sib;
        break;
      }
    }
    if (ref ? drag.li.nextSibling !== ref : list.lastElementChild !== drag.li) moveWithAnimation(list, drag.li, ref);
  }
  followPointer(e.clientY);
}
function onPointerEnd(e) {
  if (!drag || e.pointerId !== drag.pointerId) return;
  const l = cur();
  const list = $("taskList");
  const ids = (l.tasks[0] ? [l.tasks[0].id] : []).concat([...list.querySelectorAll(".task-card")].map((x) => x.dataset.id));
  const { li, promote: promote2, startIndex, fromArrows } = drag;
  const cancelled = e.type === "pointercancel";
  const moved = drag.moved && (!!promote2 || [...li.parentElement.children].indexOf(li) !== startIndex);
  li.classList.remove("dragging");
  list.classList.remove("is-dragging");
  [...list.children].forEach((x) => {
    x.style.transform = "";
    x.style.transition = "";
  });
  $("nowCard").classList.remove("drop-target");
  drag = null;
  if (cancelled) {
    render();
    return;
  }
  if (li.classList.contains("milestone")) {
    const from = li.dataset.task || null;
    if (!moved) {
      swallowNextClick();
      openDeadline(from);
      return;
    }
    let prev = li.previousElementSibling;
    while (prev && !prev.classList.contains("task-card")) prev = prev.previousElementSibling;
    const to = prev ? prev.dataset.id : l.tasks[0] && l.tasks[0].id;
    if (!to || !commit(moveFinishBy(state(), l.id, from, to))) render();
    return;
  }
  if (!moved) return;
  if (fromArrows) swallowNextClick();
  const next = promote2 ? promoteTask(state(), l.id, li.dataset.id, now()) : reorderTasks(state(), l.id, ids);
  if (!commit(next)) render();
}
function initDrag() {
  $("taskList").addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerEnd);
  window.addEventListener("pointercancel", onPointerEnd);
}

// src/ui/views/queue.ts
var insertAfter = null;
var focusInsert = false;
var renderPending = false;
function taskCard(t, i, n, firstMovable) {
  const position = i + 1;
  const act = (action, ic, label, cls = "") => `<button data-action="${action}" class="${cls}" title="${label}">${icon(ic)}<span>${label}</span></button>`;
  return `<li class="task-card tone-${(i + 1) % 3 + 1}" data-id="${esc(t.id)}">
  <span class="task-eta"></span>
  <div class="move-col" title="Glisser pour r\xE9ordonner">
    <button data-action="top" title="En faire la t\xE2che en cours" aria-label="Tout en haut : en faire la t\xE2che en cours">${icon("top")}</button>
    <button data-action="up" title="Monter" aria-label="${position <= firstMovable ? "Monter : en faire la t\xE2che en cours" : "Monter"}">${icon("up")}</button>
    <button data-action="down" title="Descendre" aria-label="Descendre"${position >= n - 1 ? " disabled" : ""}>${icon("down")}</button>
    <button data-action="bottom" title="Tout en bas" aria-label="Tout en bas"${position >= n - 1 ? " disabled" : ""}>${icon("bottom")}</button>
  </div>
  <div class="task-body">
    <div class="task-row">
      <button type="button" class="task-emoji" data-action="emoji" title="Changer l'emoji" aria-label="Changer l'emoji (position ${i + 2})">${emojiHTML(t.emoji, t.title)}</button>
      <div class="task-main">
        <input class="task-title" data-field="title" value="${esc(t.title)}" aria-label="Titre">
        <div class="task-meta">
          <label class="dur"><input class="task-dur" data-field="duration" type="text" inputmode="decimal" autocomplete="off" value="${fmtTimer(plannedSec(t))}" aria-label="Dur\xE9e pr\xE9vue (mm:ss, ou hh:mm:ss)"></label>
          <span class="task-timer"></span>
          ${t.plannedStart ? `<span class="planned-start" title="Heure pr\xE9vue">\u23F0 ${esc(t.plannedStart)}</span>` : ""}
          <button class="mini-reset" data-action="reset" title="Remettre le temps \xE0 z\xE9ro" aria-label="Remettre le temps \xE0 z\xE9ro" hidden>${icon("reset")}</button>
        </div>
        ${t.notes ? `<p class="task-notes">${linkify(t.notes)}</p>` : ""}
      </div>
      <button class="play-mini" data-action="play" aria-label="D\xE9marrer cette t\xE2che" title="D\xE9marrer">${icon("play")}</button>
    </div>
    <div class="quick-acts">
      ${act("later", "later", "Plus tard")}${act("complete", "check", "Fait", "ok")}${act("delete", "trash", "Suppr.", "danger")}${act("insert", "plus", "Ins\xE9rer")}${act("menu", "edit", "Modifier")}
    </div>
  </div>
</li>`;
}
function milestoneItem(l, carrierId, ms) {
  const i = carrierId ? l.tasks.findIndex((t) => t.id === carrierId) : l.tasks.length - 1;
  const hasMilestone = (j) => j >= 0 && j < l.tasks.length && isFiniteNumber(l.tasks[j].finishByMs);
  const upOk = carrierId ? i > 0 && !hasMilestone(i - 1) : l.tasks.length > 0 && !hasMilestone(l.tasks.length - 1);
  const downOk = !!carrierId && i < l.tasks.length - 1 && !hasMilestone(i + 1);
  return `<li class="milestone" data-task="${esc(carrierId || "")}">
  <button type="button" class="ms-main" title="Toucher pour changer l'heure, glisser pour d\xE9placer">
    ${icon("flag")}<span class="ms-time">Fin voulue <b>${fmtClock(ms)}</b></span><span class="ms-info"></span>
  </button>
  <span class="ms-move">
    <button type="button" data-ms="up" aria-label="Monter le jalon"${upOk ? "" : " disabled"}>${icon("up")}</button>
    <button type="button" data-ms="down" aria-label="Descendre le jalon"${downOk ? "" : " disabled"}>${icon("down")}</button>
    <button type="button" data-ms="remove" aria-label="Retirer la fin voulue" title="Retirer">${icon("x")}</button>
  </span>
</li>`;
}
function insertRow(t) {
  return `<li class="insert-row"><form class="insert-form" autocomplete="off">
  <input type="text" placeholder="Ins\xE9rer apr\xE8s \xAB ${esc(t.title)} \xBB" aria-label="Nouvelle t\xE2che \xE0 ins\xE9rer apr\xE8s \xAB ${esc(t.title)} \xBB" enterkeyhint="done">
  <button type="submit" class="add-main" aria-label="Ins\xE9rer">${icon("plus")}</button>
  <button type="button" class="icon-btn" data-insert="close" aria-label="Fermer">${icon("x")}</button>
</form></li>`;
}
function renderQueue() {
  const el = $("taskList");
  const ae = document.activeElement;
  const inInsert = !!(ae && ae.closest && ae.closest(".insert-row"));
  if (isDragging() || ae && ae.tagName === "INPUT" && el.contains(ae) && !inInsert) {
    renderPending = true;
    return;
  }
  renderPending = false;
  const l = cur();
  const typed = inInsert ? ae.value : el.querySelector(".insert-row input")?.value || "";
  if (insertAfter && !l.tasks.some((x) => x.id === insertAfter)) insertAfter = null;
  const tasks = l.tasks;
  const firstMovable = l.active ? 1 : 0;
  const parts = [];
  if (tasks[0] && isFiniteNumber(tasks[0].finishByMs)) parts.push(milestoneItem(l, tasks[0].id, tasks[0].finishByMs));
  tasks.slice(1).forEach((t, i) => {
    parts.push(taskCard(t, i, tasks.length, firstMovable));
    if (isFiniteNumber(t.finishByMs)) parts.push(milestoneItem(l, t.id, t.finishByMs));
    if (t.id === insertAfter) parts.push(insertRow(t));
  });
  if (isFiniteNumber(l.finishByMs) && tasks.length) parts.push(milestoneItem(l, null, l.finishByMs));
  el.innerHTML = parts.join("");
  const ins = el.querySelector(".insert-row input");
  if (ins) {
    ins.value = typed;
    if (inInsert || focusInsert) ins.focus({ preventScroll: !focusInsert });
    focusInsert = false;
  }
  $("queueTitle").hidden = parts.length === 0;
  $("listEmpty").hidden = tasks.length > 0;
  $("addDeadline").hidden = tasks.length === 0;
}
function update3(t) {
  const s = state(), list = cur();
  const pl = plan(s, list.id, t);
  const slotOf2 = (id) => pl.tasks.find((x) => x.taskId === id);
  document.querySelectorAll("#taskList .task-card").forEach((li) => {
    const task = list.tasks.find((x) => x.id === li.dataset.id);
    if (!task) return;
    const slot = slotOf2(task.id);
    const started = elapsedSec(s, task.id, t) > 0;
    setText(li.querySelector(".task-timer"), started ? fmtTimer(slot ? shownSec(slot.adjustedSec) : remainingSec(s, task.id, t)) : "");
    const rb = li.querySelector(".mini-reset");
    if (rb && rb.hidden !== !started) rb.hidden = !started;
    setText(li.querySelector(".task-eta"), slot ? `${fmtClock(slot.startAtMs)} \u2192 ${fmtClock(slot.endAtMs)}` : "");
    const squeezed = !!slot && slot.factor < 0.9995;
    li.classList.toggle("compressed", squeezed);
    let adj = li.querySelector(".adj");
    if (squeezed && !adj) {
      adj = document.createElement("span");
      adj.className = "adj";
      li.querySelector(".dur").after(adj);
    } else if (!squeezed && adj) {
      adj.remove();
      adj = null;
    }
    if (adj && slot) setText(adj, fmtTimer(Math.max(0, shownSec(slot.budgetSec))));
    const ps = li.querySelector(".planned-start");
    if (ps) {
      const seg = pl.segments.find((g) => g.endIndex === list.tasks.indexOf(task) - 1);
      ps.classList.toggle("late", !!seg && seg.late);
      ps.classList.toggle("squeezed", !!seg && !seg.late && seg.factor < 0.9995);
      const tip = !seg ? "Heure pr\xE9vue" : seg.late ? "Heure pr\xE9vue d\xE9pass\xE9e" : seg.factor < 0.9995 ? `T\xE2ches d'avant raccourcies de ${Math.round((1 - seg.factor) * 100)} %` : "Heure pr\xE9vue : dans les temps";
      if (ps.title !== tip) ps.title = tip;
    }
  });
  document.querySelectorAll("#taskList .milestone").forEach((li) => {
    const carrier2 = li.dataset.task;
    const endIndex = carrier2 ? list.tasks.findIndex((x) => x.id === carrier2) : list.tasks.length - 1;
    const seg = pl.segments.find((g) => g.endIndex === endIndex);
    if (!seg) return;
    li.classList.toggle("late", seg.late);
    li.classList.toggle("squeezed", seg.factor < 0.9995);
    const info = seg.late ? "heure d\xE9pass\xE9e" : seg.factor < 0.9995 ? `${fmtDuration(Math.round(seg.plannedSec / 60))} pr\xE9vues \xB7 ${fmtDuration(Math.round(seg.availableSec / 60))} dispo \xB7 \u2212${Math.round((1 - seg.factor) * 100)} %` : `dans les temps \xB7 marge ${fmtDuration(Math.max(0, Math.round((seg.availableSec - seg.plannedSec) / 60)))}`;
    setText(li.querySelector(".ms-info"), info);
  });
}
function closeInsert(focusCard) {
  const id = insertAfter;
  insertAfter = null;
  renderQueue();
  if (focusCard) document.querySelector(`#taskList .task-card[data-id="${id}"] [data-action="insert"]`)?.focus();
}
function onMilestoneButton(button) {
  const l = cur(), carrier2 = button.closest(".milestone").dataset.task || null;
  const action = button.dataset.ms;
  if (action === "remove") {
    commit(carrier2 ? setTaskFinishBy(state(), carrier2, null) : setListFinishBy(state(), l.id, null), { undoable: true, toast: "Heure de fin voulue retir\xE9e" });
    return;
  }
  const i = carrier2 ? l.tasks.findIndex((x) => x.id === carrier2) : l.tasks.length;
  const to = l.tasks[i + (action === "up" ? -1 : 1)];
  if (to) commit(moveFinishBy(state(), l.id, carrier2, to.id));
  const again = document.querySelector(`#taskList .milestone[data-task="${to ? to.id : ""}"] [data-ms="${action}"]`);
  if (again && !again.disabled) again.focus();
  else document.querySelector("#taskList .milestone .ms-main")?.focus();
}
function onCardButton(action, id) {
  const l = cur();
  switch (action) {
    case "play":
      startTask2(id);
      break;
    case "emoji":
      openTaskSheet(id, { emoji: true });
      break;
    case "menu":
      openTaskSheet(id);
      break;
    case "insert":
      insertAfter = id;
      focusInsert = true;
      renderQueue();
      break;
    case "top":
      promote(id);
      break;
    case "bottom":
      commit(moveTaskToEdge(state(), id, "bottom"));
      break;
    case "up": {
      const i = l.tasks.findIndex((x) => x.id === id);
      if (i <= (l.active ? 1 : 0)) promote(id);
      else commit(moveTask(state(), id, -1));
      break;
    }
    case "down":
      commit(moveTask(state(), id, 1));
      break;
    case "reset":
      resetTask(id);
      break;
    case "later":
      sendLater(id);
      break;
    case "complete":
      completeIn(l.id, id);
      break;
    case "delete": {
      const t = l.tasks.find((x) => x.id === id);
      if (t) commit(deleteTask(state(), id, now()), { undoable: true, toast: `\xAB ${t.title} \xBB supprim\xE9e` });
      break;
    }
  }
}
var fieldValue = (t, field) => field === "duration" ? fmtTimer(plannedSec(t)) : String(t[field] ?? "");
function initQueue() {
  onRender(renderQueue);
  onLiveUpdate(update3);
  const el = $("taskList");
  el.addEventListener("submit", (e) => {
    const form = e.target.closest(".insert-form");
    if (!form) return;
    e.preventDefault();
    const input = form.querySelector("input");
    const l = cur(), after = insertAfter;
    const next = addTask(state(), l.id, { title: input.value }, { afterId: after });
    if (next === state()) {
      input.focus();
      return;
    }
    const tasks = getList(next, l.id).tasks;
    insertAfter = tasks[tasks.findIndex((x) => x.id === after) + 1].id;
    input.value = "";
    commit(next);
  });
  el.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Escape" && e.target.closest(".insert-row")) {
        e.preventDefault();
        e.stopPropagation();
        closeInsert(true);
      }
    },
    true
  );
  el.addEventListener("focusout", (e) => {
    if (e.target.closest(".insert-row")) {
      setTimeout(() => {
        const row2 = el.querySelector(".insert-row");
        if (row2 && !row2.contains(document.activeElement) && !row2.querySelector("input").value.trim()) closeInsert(false);
      }, 150);
    }
    setTimeout(() => {
      if (renderPending) render();
    }, 0);
  });
  el.addEventListener("click", (e) => {
    const target = e.target;
    if (target.closest("[data-insert=close]")) {
      closeInsert(true);
      return;
    }
    const msButton = target.closest(".milestone button[data-ms]");
    if (msButton) {
      onMilestoneButton(msButton);
      return;
    }
    const msMain = target.closest(".ms-main");
    if (msMain) {
      if (e.detail === 0) openDeadline(msMain.closest(".milestone").dataset.task || null);
      return;
    }
    const b = target.closest("button[data-action]");
    if (b) onCardButton(b.dataset.action, b.closest(".task-card").dataset.id);
  });
  el.addEventListener("change", (e) => {
    const input = e.target, field = input.dataset.field;
    if (!field) return;
    const id = input.closest(".task-card").dataset.id;
    if (field === "duration") {
      const sec = parseDurationInput(input.value);
      if (sec !== null) commit(updateTask(state(), id, { durationSec: sec }));
    } else commit(updateTask(state(), id, { [field]: input.value }));
    const t = cur().tasks.find((x) => x.id === id);
    if (t && fieldValue(t, field) !== input.value) input.value = fieldValue(t, field);
  });
  el.addEventListener("keydown", (e) => {
    const input = e.target, field = input.dataset.field;
    if (!field) return;
    if (e.key === "Enter") {
      e.preventDefault();
      input.blur();
    }
    if (e.key === "Escape") {
      const t = cur().tasks.find((x) => x.id === input.closest(".task-card").dataset.id);
      if (t) input.value = fieldValue(t, field);
      input.blur();
      e.stopPropagation();
    }
  });
}

// src/ui/views/rows.ts
function row({ id, cls, emoji, title, sub, actionsHtml }) {
  return `<div class="row ${cls}" data-id="${esc(id)}">
  <div class="row-info"><span class="row-emoji">${emojiHTML(emoji, title)}</span>
    <div class="row-text"><span class="row-title">${esc(title)}</span><span class="row-sub">${esc(sub)}</span></div></div>
  <div class="row-actions">${actionsHtml}</div>
</div>`;
}
var textButton = (action, label, danger = false) => `<button class="text-btn${danger ? " danger" : ""}" data-action="${action}">${label}</button>`;
function rowAction(e) {
  const b = e.target.closest("button[data-action]");
  if (!b) return null;
  return { action: b.dataset.action, id: b.closest(".row").dataset.id };
}

// src/ui/views/history-views.ts
var spentText = (t) => `r\xE9el ${t.spentSec ? fmtSpent(t.spentSec) : "\u2014"} \xB7 estim\xE9 ${fmtDuration(t.minutes)}`;
function renderListDone() {
  const items = doneForList(state(), cur().id);
  const show = state().settings.showDone;
  const toggle = $("doneToggle");
  toggle.hidden = items.length === 0;
  toggle.textContent = `${show ? "\u25BE" : "\u25B8"} Termin\xE9es (${items.length})`;
  toggle.setAttribute("aria-expanded", String(show));
  $("listDone").innerHTML = show ? items.map((t) => row({ id: t.id, cls: "list-done-row", emoji: t.emoji, title: t.title, sub: spentText(t), actionsHtml: textButton("restore", "\u21BA Remettre") })).join("") : "";
}
function renderLater() {
  const later = state().later;
  $("laterList").innerHTML = later.map((t) => row({ id: t.id, cls: "later-row", emoji: t.emoji, title: t.title, sub: fmtDuration(t.minutes), actionsHtml: textButton("reactivate", "R\xE9activer") + textButton("delete-later", "Suppr.", true) })).join("");
  $("laterEmpty").hidden = later.length > 0;
}
function renderDone() {
  $("doneList").innerHTML = state().done.map((t) => row({ id: t.id, cls: "done-row", emoji: t.emoji, title: t.title, sub: `${t.listName} \xB7 ${spentText(t)}`, actionsHtml: textButton("reopen", "Rouvrir") })).join("");
  const st = doneStats(state());
  $("doneStats").textContent = st.count ? `${plural(st.count, "t\xE2che")} \xB7 ${fmtSpent(st.spentSec)} pass\xE9es (estim\xE9 ${fmtDuration(Math.round(st.estimatedSec / 60))})` : "";
  $("doneEmpty").hidden = st.count > 0;
  $("clearDone").hidden = st.count === 0;
}
function initHistoryViews() {
  onRender(renderListDone);
  onRender(renderLater);
  onRender(renderDone);
  $("doneToggle").addEventListener("click", () => commit(updateSettings(state(), { showDone: !state().settings.showDone })));
  $("listDone").addEventListener("click", (e) => {
    const a = rowAction(e);
    if (a?.action === "restore") commit(reopenDone(state(), a.id, cur().id), { toast: "T\xE2che remise dans la liste" });
  });
  $("laterList").addEventListener("click", (e) => {
    const a = rowAction(e);
    if (a?.action === "reactivate") commit(reactivateLater(state(), a.id, cur().id), { toast: `Remise dans \xAB ${cur().name} \xBB` });
    if (a?.action === "delete-later") commit(deleteLater(state(), a.id), { undoable: true, toast: "T\xE2che supprim\xE9e" });
  });
  $("doneList").addEventListener("click", (e) => {
    const a = rowAction(e);
    if (a?.action === "reopen") commit(reopenDone(state(), a.id, cur().id), { toast: "T\xE2che remise dans sa liste" });
  });
  $("clearDone").addEventListener("click", () => askConfirm("Vider l'historique des t\xE2ches termin\xE9es ?", "Vider", () => commit(clearDone(state()), { undoable: true, toast: "Historique vid\xE9" })));
}

// src/ui/views/routine-editor.ts
var draft2 = () => app.draft;
var stepMinutes = (it) => parseInt(String(it.minutes), 10) || 0;
function openEditor(r) {
  app.draft = r ? { id: r.id, name: r.name, items: r.items.map((it) => ({ ...it })), timing: r.timing ? { ...r.timing } : null } : { id: null, name: "", items: [], timing: null };
  $("reHeading").textContent = r ? "Modifier la routine" : "Nouvelle routine";
  $input("reName").value = draft2().name;
  $input("reAdd").value = "";
  $("reError").hidden = true;
  $input("reTime").value = draft2().timing?.time ?? "";
  renderItems();
  go("routine-edit");
  if (!r) $("reName").focus();
}
function renderTotal() {
  const d = draft2();
  $("reTotal").textContent = `${plural(d.items.length, "\xE9tape")} \xB7 ${fmtDuration(d.items.reduce((a, it) => a + stepMinutes(it), 0))}`;
  renderTiming();
}
function renderTiming() {
  const d = draft2();
  const mode2 = d.timing ? d.timing.mode : $("reTimeWrap").hidden ? "none" : d.pendingMode || "none";
  document.querySelectorAll("[data-timing]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.timing === mode2)));
  $("reTimeWrap").hidden = mode2 === "none";
  $("reTimeLbl").textContent = mode2 === "start" ? "Commencer \xE0" : "Finir \xE0";
  const w = d.timing ? routineWindow({ id: "", name: "", items: d.items.map((it) => ({ title: "", emoji: "", minutes: stepMinutes(it) })), timing: d.timing }) : null;
  $("reWindow").textContent = !w ? "" : d.timing.mode === "start" ? `\u2192 fin estim\xE9e \xE0 ${w.end}` : `\u2192 \xE0 commencer au plus tard \xE0 ${w.start}`;
}
function updateTiming() {
  const d = draft2();
  const mode2 = d.pendingMode;
  const v = $input("reTime").value;
  d.timing = mode2 && mode2 !== "none" && /^\d{1,2}:\d{2}$/.test(v) ? { mode: mode2, time: v } : null;
  renderTiming();
}
function renderItems() {
  const items = draft2().items, n = items.length;
  $("reItems").innerHTML = items.map(
    (it, i) => `<li class="re-item" data-i="${i}">
  <span class="re-num">${i + 1}</span>
  <button type="button" class="re-emoji" data-action="emoji" aria-label="Changer l'emoji de l'\xE9tape" title="Changer l'emoji">${emojiHTML(it.emoji || DEFAULT_EMOJI, it.title)}</button>
  <input class="re-title" data-f="title" value="${esc(it.title)}" aria-label="Titre de l'\xE9tape">
  <input class="re-dur" data-f="dur" type="text" inputmode="decimal" autocomplete="off" value="${fmtTimer(Math.round((stepMinutes(it) || 1) * 60))}" aria-label="Dur\xE9e de l'\xE9tape (mm:ss, ou hh:mm:ss)">
  <span class="re-tools">
    <button class="icon-btn" data-action="up" aria-label="Monter"${i === 0 ? " disabled" : ""}>${icon("up")}</button>
    <button class="icon-btn" data-action="down" aria-label="Descendre"${i === n - 1 ? " disabled" : ""}>${icon("down")}</button>
    <button class="icon-btn" data-action="remove" aria-label="Retirer">${icon("x")}</button>
  </span>
</li>`
  ).join("");
  renderTotal();
}
function openStepEmoji(i) {
  closeSheets();
  const step = draft2().items[i];
  attachPicker(
    {
      selected: step.emoji,
      choose: (e) => {
        const it = app.draft?.items[i];
        if (!it) return;
        it.emoji = e;
        pushRecentEmoji(e);
        closeSheets();
        renderItems();
        document.querySelector(`#reItems .re-item[data-i="${i}"] .re-emoji`)?.focus();
      },
      auto: () => suggestEmoji(draft2().items[i].title)
    },
    (picker) => $("emojiSheetBody").appendChild(picker)
  );
  $("emojiSheetTitle").textContent = `Emoji de \xAB ${step.title} \xBB`;
  openSheet("emojiSheet");
  showPicker(true);
  $("emojiSearch").focus();
}
function save() {
  const d = draft2();
  d.name = $input("reName").value;
  const next = d.id ? updateRoutine(state(), d.id, { name: d.name, items: d.items, timing: d.timing }) : createRoutine(state(), d.name, d.items, d.timing);
  if (next === state()) {
    $("reError").textContent = !d.name.trim() ? "Donne un nom \xE0 la routine." : "Ajoute au moins une \xE9tape.";
    $("reError").hidden = false;
    return;
  }
  const name = d.name.trim();
  app.draft = null;
  commit(next, { toast: `Routine \xAB ${name} \xBB enregistr\xE9e` });
  go("routines");
}
function initRoutineEditor() {
  document.querySelectorAll("[data-timing]").forEach(
    (b) => b.addEventListener("click", () => {
      const mode2 = b.dataset.timing;
      draft2().pendingMode = mode2;
      if (mode2 === "none") {
        draft2().timing = null;
        $("reTimeWrap").hidden = true;
      } else $("reTimeWrap").hidden = false;
      updateTiming();
      if (mode2 !== "none") $("reTime").focus();
    })
  );
  $("reTime").addEventListener("input", updateTiming);
  $("reItems").addEventListener("input", (e) => {
    const input = e.target;
    const li = input.closest(".re-item"), field = input.dataset.f;
    if (!li || !field) return;
    const it = draft2().items[+li.dataset.i];
    if (field === "title") {
      if (!it.emoji || it.emoji === suggestEmoji(it.title)) {
        it.emoji = suggestEmoji(input.value);
        li.querySelector(".re-emoji").innerHTML = emojiHTML(it.emoji, input.value);
      }
      it.title = input.value;
    }
    if (field === "dur") {
      const sec = parseDurationInput(input.value);
      if (sec !== null) it.minutes = Math.max(1, Math.min(600, Math.round(sec / 60)));
    }
    renderTotal();
  });
  $("reItems").addEventListener("change", (e) => {
    const input = e.target;
    if (!input.classList.contains("re-dur")) return;
    const it = draft2().items[+input.closest(".re-item").dataset.i];
    input.value = fmtTimer(Math.round((stepMinutes(it) || 1) * 60));
  });
  $("reItems").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-action]");
    if (!b) return;
    const i = +b.closest(".re-item").dataset.i, items = draft2().items;
    if (b.dataset.action === "emoji") {
      openStepEmoji(i);
      return;
    }
    if (b.dataset.action === "remove") items.splice(i, 1);
    if (b.dataset.action === "up" && i > 0) [items[i - 1], items[i]] = [items[i], items[i - 1]];
    if (b.dataset.action === "down" && i < items.length - 1) [items[i + 1], items[i]] = [items[i], items[i + 1]];
    renderItems();
  });
  $("reName").addEventListener("input", (e) => {
    draft2().name = e.target.value;
  });
  $("reAddForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const p = parseQuickAdd($input("reAdd").value);
    if (p.title) {
      draft2().items.push({ title: p.title, emoji: suggestEmoji(p.title), minutes: p.minutes ?? state().settings.defaultMinutes });
      renderItems();
      $("reError").hidden = true;
    }
    $input("reAdd").value = "";
    $("reAdd").focus();
  });
  $("reSave").addEventListener("click", save);
  $("reCancel").addEventListener("click", () => {
    app.draft = null;
    go("routines");
  });
  $("emojiSheetClose").addEventListener("click", closeSheets);
}

// src/ui/views/routines.ts
var menuRoutineId = null;
function renderRoutines() {
  const routines = state().routines;
  $("routineList").innerHTML = routines.map((r) => {
    const w = routineWindow(r);
    return row({
      id: r.id,
      cls: "routine-row",
      emoji: "\u{1F501}",
      title: r.name,
      sub: `${plural(r.items.length, "\xE9tape")} \xB7 ${fmtDuration(r.items.reduce((a, it) => a + it.minutes, 0))}${w ? ` \xB7 ${w.start} \u2192 ${w.end}` : ""}`,
      actionsHtml: `<button class="pill-btn" data-action="launch">\u25B6 Lancer</button>` + textButton("edit", "Modifier") + `<button class="icon-btn" data-action="more" aria-label="Plus d'actions">${icon("more")}</button>`
    });
  }).join("");
  $("routineEmpty").hidden = routines.length > 0;
}
function openRoutineMenu(id) {
  const r = routineById(id);
  closeSheets();
  menuRoutineId = r.id;
  $("routineMenuTitle").textContent = r.name;
  const top = state().settings.routineInsert === "top";
  $("routineMenu").querySelector('[data-rm="append"]').textContent = `\u2795 Ajouter ${top ? "en haut" : "en bas"} de \xAB ${cur().name} \xBB`;
  $("routineMenu").querySelector('[data-rm="replace"]').textContent = `\u21BA Remplacer le contenu de \xAB ${cur().name} \xBB`;
  openSheet("routineMenu");
}
function onMenuChoice(choice) {
  const r = routineById(menuRoutineId);
  if (!r) return;
  const l = cur();
  closeSheets();
  const load = (mode2) => {
    commit(loadRoutine(state(), r.id, l.id, mode2), { undoable: true, toast: `Routine \xAB ${r.name} \xBB charg\xE9e dans \xAB ${l.name} \xBB` });
    go("list");
  };
  switch (choice) {
    case "append":
      load(state().settings.routineInsert === "top" ? "top" : "append");
      break;
    case "replace":
      if (l.tasks.length) askConfirm(`Remplacer les ${plural(l.tasks.length, "t\xE2che")} de \xAB ${l.name} \xBB par la routine \xAB ${r.name} \xBB ?`, "Remplacer", () => load("replace"));
      else load("replace");
      break;
    case "edit":
      openEditor(r);
      break;
    case "delete":
      askConfirm(`Supprimer la routine \xAB ${r.name} \xBB ?`, "Supprimer", () => commit(deleteRoutine(state(), r.id), { undoable: true, toast: "Routine supprim\xE9e" }));
      break;
  }
}
function initRoutines() {
  onRender(renderRoutines);
  onSheetsClosed(() => {
    menuRoutineId = null;
  });
  $("routineList").addEventListener("click", (e) => {
    const a = rowAction(e);
    const r = a && routineById(a.id);
    if (!a || !r) return;
    if (a.action === "launch") {
      unlockAudio();
      openLaunch(r);
    }
    if (a.action === "edit") openEditor(r);
    if (a.action === "more") openRoutineMenu(r.id);
  });
  $("rmClose").addEventListener("click", closeSheets);
  $("routineMenu").addEventListener("click", (e) => {
    const b = e.target.closest("[data-rm]");
    if (b) onMenuChoice(b.dataset.rm);
  });
  $("newRoutineBtn").addEventListener("click", () => openEditor(null));
}

// src/ui/live.ts
var testHooks2 = window;
testHooks2.__sablierChimes = 0;
testHooks2.__sablierWarns = 0;
var warned = /* @__PURE__ */ new Set();
var localOnly = false;
var deviceId2 = deviceId();
var alarmOptions = () => ({ deviceId: deviceId2, onlyMine: alarmScope() === "mine" });
var setLocalOnly = (on) => {
  localOnly = on;
};
var alertsReady = () => app.sync.isFresh || localOnly || Date.now() - app.sync.staleSince > 4e3;
function onWarn(w) {
  testHooks2.__sablierWarns++;
  if (state().settings.sound) playSound(state().settings.soundType, 0.45);
  const l = getList(state(), w.listId), task = l?.tasks.find((x) => x.id === w.taskId);
  if (l && l.id !== cur().id) showToast(`\u23F3 ${l.name} \u2014 \xAB ${task ? task.title : ""} \xBB : bient\xF4t fini`);
}
function onTimeUp() {
  testHooks2.__sablierChimes++;
  if (state().settings.sound) playSound(state().settings.soundType);
  flashTimeUp();
}
function checkTimers(t) {
  if (!alertsReady()) return false;
  for (const w of warnDue(state(), t)) {
    if (warned.has(w.key)) continue;
    warned.add(w.key);
    onWarn(w);
  }
  const advanced = advanceTimeUp(state(), t);
  if (advanced.completed.length) {
    const before = state();
    const titleOf = (id) => before.lists.flatMap((l) => l.tasks).find((x) => x.id === id)?.title || "";
    const cleared = [...new Set(advanced.completed.map((c) => c.listId))].map((id) => getList(before, id)).filter((l) => l && isListCleared(advanced.state, l.id));
    commit(advanced.state, { auto: true });
    cleared.forEach((l) => celebrate(l.name, state().settings));
    showToast(advanced.completed.map((c) => `\u2713 \xAB ${titleOf(c.taskId)} \xBB termin\xE9e`).join(" \xB7 "));
    advanced.completed.forEach(onTimeUp);
    return true;
  }
  const up = checkTimeUp(state(), t);
  if (up.fired.length) {
    const msgs = up.fired.map((f) => {
      const l = getList(up.state, f.listId);
      const task = l?.tasks.find((x) => x.id === f.taskId);
      return `\u23F0 ${l ? l.name : ""} \u2014 \xAB ${task ? task.title : ""} \xBB : temps \xE9coul\xE9`;
    });
    commit(up.state, { auto: true });
    showToast(msgs.join(" \xB7 "));
    up.fired.forEach(onTimeUp);
    return true;
  }
  return false;
}
function initTabTitle() {
  onLiveUpdate((t) => {
    document.title = tabTitle(state(), t);
  });
}
function beat() {
  const t = now();
  if (!checkTimers(t)) liveUpdate(t);
}
function startHeartbeat(onWake) {
  let lastBeat = Date.now();
  setInterval(() => {
    const t = Date.now();
    if (t - lastBeat > 15e3) onWake();
    lastBeat = t;
    beat();
  }, 250);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) beat();
  });
}

// src/ui/views/settings.ts
var checkbox = (id) => $input(id);
var select = (id) => $(id);
var harmoniesDrawnFor = "";
function renderHarmonies(s) {
  if (harmoniesDrawnFor !== s.accent) {
    harmoniesDrawnFor = s.accent;
    $("setHarmony").innerHTML = HARMONIES.map((h) => {
      const p = palette(s.accent, h);
      return `<button type="button" data-harmony="${h}" aria-pressed="false"><span class="hm-dots" aria-hidden="true"><i style="background:${p.accent}"></i><i style="background:${p.accent2}"></i><i style="background:${p.accent3}"></i></span><span class="hm-name">${HARMONY_NAMES[h]}</span></button>`;
    }).join("");
  }
  $("setHarmony").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.harmony === s.harmony)));
}
function renderSettings() {
  const s = state().settings;
  checkbox("setSound").checked = s.sound;
  checkbox("setAuto").checked = s.autoStartNext;
  checkbox("setShowDone").checked = s.showDone;
  checkbox("setAutoAdvance").checked = s.autoAdvance;
  select("setClock").value = s.clockStyle;
  select("setSoundType").value = s.soundType;
  select("setRoutineInsert").value = s.routineInsert;
  select("setWarn").value = String(s.warnPercent);
  $("alarmScopeRow").hidden = !isNative();
  $("ongoingRow").hidden = !isNative();
  $("batteryRow").hidden = !isNative();
  checkbox("setOngoing").checked = ongoingEnabled();
  select("setAlarmScope").value = alarmScope();
  $("setAccent").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.accent === s.accent)));
  renderHarmonies(s);
  if (document.activeElement !== $("setDefault")) $input("setDefault").value = String(s.defaultMinutes);
  select("setTheme").value = s.theme;
  select("setStyle").value = s.style;
  $("tintRow").hidden = s.style !== "skeuo";
  select("setTint").value = s.tint;
}
async function renderBattery() {
  if (!isNative()) return;
  const st = await batteryStatus();
  $("batteryState").textContent = !st ? "" : st.unrestricted ? "Non restreinte" : "Restreinte : synchro ralentie en veille";
  $("batteryBtn").hidden = !st || st.unrestricted;
}
var update4 = (patch) => commit(updateSettings(state(), patch));
var onChange = (id, fn) => $(id).addEventListener("change", (e) => fn(e.target));
function initSettings() {
  onRender(renderSettings);
  $("setAccent").innerHTML = ACCENTS.map((k) => {
    const p = palette(k);
    return `<button type="button" data-accent="${k}" style="--sw:linear-gradient(135deg,${p.pop} 50%,${p.accent} 50%);background:var(--sw)" title="${ACCENT_NAMES[k]}" aria-label="${ACCENT_NAMES[k]}" aria-pressed="false"></button>`;
  }).join("");
  $("setAccent").addEventListener("click", (e) => {
    const b = e.target.closest("[data-accent]");
    if (b) update4({ accent: b.dataset.accent });
  });
  $("setHarmony").addEventListener("click", (e) => {
    const b = e.target.closest("[data-harmony]");
    if (b) update4({ harmony: b.dataset.harmony });
  });
  onChange("setSound", (el) => update4({ sound: el.checked }));
  onChange("setAuto", (el) => update4({ autoStartNext: el.checked }));
  onChange("setShowDone", (el) => update4({ showDone: el.checked }));
  onChange("setAutoAdvance", (el) => update4({ autoAdvance: el.checked }));
  onChange("setClock", (el) => update4({ clockStyle: el.value }));
  onChange("setRoutineInsert", (el) => update4({ routineInsert: el.value }));
  onChange("setWarn", (el) => update4({ warnPercent: el.value }));
  onChange("setTheme", (el) => update4({ theme: el.value }));
  onChange("setStyle", (el) => update4({ style: el.value }));
  onChange("setTint", (el) => update4({ tint: el.value }));
  onChange("setDefault", (el) => {
    if (!update4({ defaultMinutes: el.value })) el.value = String(state().settings.defaultMinutes);
  });
  onChange("setSoundType", (el) => {
    unlockAudio();
    update4({ soundType: el.value });
    playSound(state().settings.soundType);
  });
  $("testSound").addEventListener("click", () => {
    unlockAudio();
    playSound(state().settings.soundType);
  });
  onChange("setOngoing", (el) => {
    setOngoingEnabled(el.checked);
    syncOngoing(state(), now(), { enabled: ongoingEnabled() });
  });
  onChange("setAlarmScope", (el) => {
    setAlarmScope(el.value);
    syncAlarms(state(), now(), alarmOptions());
  });
  $("batteryBtn").addEventListener("click", () => {
    openBatterySettings();
    setTimeout(() => void renderBattery(), 1500);
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) void renderBattery();
  });
}

// src/ui/views/focus.ts
var RING2 = 2 * Math.PI * 98;
function update5(t) {
  if (app.view !== "focus") return;
  const s = state(), list = cur();
  const act = activeTask(s, list.id);
  if (!act) return;
  const running = isRunning(s, list.id);
  const slot = slotOf(s, act.id, t);
  const rem = slot ? shownSec(slot.adjustedSec) : remainingSec(s, act.id, t);
  const budget = slot ? slot.budgetSec : plannedSec(act);
  setText($("focusList"), list.name);
  $("focusReset").hidden = elapsedSec(s, act.id, t) <= 0;
  setEmoji($("focusEmoji"), act.emoji, act.title);
  setText($("focusTitle"), act.title);
  setNotes($("focusNotes"), act.notes);
  const txt = fmtTimer(rem);
  setText($("focusTimer"), txt);
  $("focusTimer").setAttribute("aria-label", `Temps restant ${txt} \u2014 modifier`);
  const frac = rem > 0 && budget > 0 ? Math.min(1, rem / budget) : 0;
  const style = s.settings.clockStyle;
  $("focusClock").className = `ring-wrap ${style}${inWarnZone(s, act.id, t) ? " warn" : ""}`;
  $("focusPie").toggleAttribute("hidden", style !== "pie");
  $("focusRingSvg").style.display = style === "ring" ? "" : "none";
  if (style === "pie") setDial($("pieWedge"), rem);
  $("focusTimer").classList.toggle("long", txt.length > 5);
  const ring = $("ringProgress");
  ring.style.strokeDasharray = RING2.toFixed(2);
  ring.style.strokeDashoffset = (RING2 * (1 - frac)).toFixed(2);
  $("viewFocus").classList.toggle("overtime", rem < 0);
  setButton($("focusToggle"), running ? "pause" : "play", running ? "Pause" : "Reprendre");
  setText($("focusState"), rem <= 0 ? "Temps \xE9coul\xE9" : running ? "En cours\u2026" : "En pause");
  const next = nextTask(s, list.id);
  setEmojiText($("focusNext"), "Ensuite : ", next ? next.emoji : null, next ? next.title : "", "Derni\xE8re t\xE2che de la liste");
  $("focusSkip").disabled = list.tasks.length < 2;
}
var wakeLock = null;
var wakeWanted = false;
async function setAwake(on) {
  if (on === wakeWanted && (!on || wakeLock || isNative())) return;
  wakeWanted = on;
  if (isNative()) {
    keepAwake(on);
    return;
  }
  try {
    if (on && !wakeLock && navigator.wakeLock) {
      wakeLock = await navigator.wakeLock.request("screen");
      if (!wakeWanted) {
        const w = wakeLock;
        wakeLock = null;
        void w.release();
      }
    } else if (!on && wakeLock) {
      const w = wakeLock;
      wakeLock = null;
      await w.release();
    }
  } catch {
    wakeLock = null;
  }
}
function setupSwipe() {
  const el = $("focusCard");
  let sw = null;
  const reset = () => {
    el.style.transform = "";
    el.style.opacity = "";
    el.classList.remove("swiping");
    el.style.setProperty("--reveal", "0");
    el.style.setProperty("--reveal-up", "0");
  };
  el.addEventListener("pointerdown", (e) => {
    if (e.button > 0 || e.target.closest(".timer-input-wrap")) return;
    sw = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, active: false };
  });
  el.addEventListener("pointermove", (e) => {
    if (!sw || e.pointerId !== sw.id) return;
    const dx = e.clientX - sw.x0, dy = e.clientY - sw.y0;
    if (!sw.active) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 10) return;
      sw.dir = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
      sw.active = true;
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
      }
      el.classList.add("swiping");
    }
    if (sw.dir === "x") {
      sw.dx = Math.min(0, dx);
      const w = el.getBoundingClientRect().width || 300;
      el.style.transform = `translateX(${sw.dx}px) rotate(${sw.dx / w * 6}deg)`;
      el.style.setProperty("--reveal", String(Math.min(1, -sw.dx / (w * 0.35))));
    } else {
      sw.dy = Math.min(0, dy);
      const h = el.getBoundingClientRect().height || 300;
      el.style.transform = `translateY(${sw.dy}px)`;
      el.style.setProperty("--reveal-up", String(Math.min(1, -sw.dy / (h * 0.35))));
    }
  });
  const end = (e) => {
    if (!sw || e.pointerId !== sw.id) return;
    const { dx, dy, dir, active } = sw;
    sw = null;
    if (!active) return;
    const swallow = (ev) => {
      ev.stopPropagation();
      ev.preventDefault();
    };
    window.addEventListener("click", swallow, true);
    setTimeout(() => window.removeEventListener("click", swallow, true), 60);
    const w = el.getBoundingClientRect().width || 300;
    const h = el.getBoundingClientRect().height || 300;
    const leave = (transform, then) => {
      el.classList.add("leaving");
      el.style.transform = transform;
      el.style.opacity = "0";
      setTimeout(() => {
        el.classList.remove("leaving");
        reset();
        then();
      }, 220);
    };
    if (dir === "y" && dy < -Math.max(90, h * 0.3))
      leave(`translateY(${-h * 1.2}px)`, () => {
        const a = activeTask(state(), cur().id);
        if (a) deleteWithUndo(a.id);
      });
    else if (dir === "x" && dx < -Math.max(90, w * 0.3)) leave(`translateX(${-w * 1.3}px) rotate(-8deg)`, () => completeIn(cur().id));
    else {
      el.classList.add("back");
      reset();
      setTimeout(() => el.classList.remove("back"), 220);
    }
  };
  el.addEventListener("pointerup", end);
  el.addEventListener("pointercancel", end);
}
function initFocus() {
  onRender(() => void setAwake(app.view === "focus"));
  onLiveUpdate(update5);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden && wakeWanted && !isNative()) {
      wakeLock = null;
      wakeWanted = false;
      void setAwake(true);
    }
  });
  setupTimerEdit("focusTimer", "focusTimerWrap", "focusTimerInput", "focusClock");
  setupSwipe();
  $("focusBack").addEventListener("click", () => go("list"));
  $("focusToggle").addEventListener("click", () => toggleList(cur().id));
  $("focusDone").addEventListener("click", () => completeIn(cur().id));
  $("focusSkip").addEventListener("click", skip);
  $("focusPlus1").addEventListener("click", () => adjustShown(1));
  $("focusPlus5").addEventListener("click", () => adjustShown(5));
  $("focusMinus5").addEventListener("click", () => adjustShown(-5));
  $("focusReset").addEventListener("click", () => resetTask(activeTask(state(), cur().id)?.id));
}

// src/ui/keyboard.ts
var TABS = ["list", "later", "done", "routines", "settings"];
function onKey(e) {
  if (e.key === "Escape") {
    if (anySheetOpen()) closeSheets();
    else if (isCelebrating()) stopCelebrating();
    else if (app.view === "focus") go("list");
    return;
  }
  const target = e.target;
  const tag = target && target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || anySheetOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
  if (app.view === "routine-edit") return;
  const l = cur(), head2 = activeTask(state(), l.id) || l.tasks[0];
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (e.key === "?") {
    e.preventDefault();
    openShortcuts();
  } else if (k === "n") {
    e.preventDefault();
    if (app.view !== "list") go("list");
    $("quickAdd").focus();
  } else if (e.key === " ") {
    if (target?.closest && target.closest("button")) return;
    e.preventDefault();
    toggleList(l.id);
  } else if (k === "t") {
    if (head2) completeIn(l.id, head2.id);
  } else if (k === "s") skip();
  else if (k === "l") {
    if (head2) sendLater(head2.id);
  } else if (k === "e") {
    if (head2) openTaskSheet(head2.id);
  } else if (e.key === "+" || e.key === "=") adjustShown(5);
  else if (e.key === "-" || e.key === "\u2212") adjustShown(-5);
  else if (k === "h") {
    if (app.view !== "list") go("list");
    openDeadline("new");
  } else if (k === "f") {
    if (app.view === "focus") go("list");
    else if (head2) {
      startIfIdle();
      go("focus");
    }
  } else if (/^[1-5]$/.test(e.key)) go(TABS[+e.key - 1]);
  else if (e.key === "[" || e.key === "]") stepList(e.key === "]" ? 1 : -1);
}
function initKeyboard() {
  document.addEventListener("keydown", onKey);
}

// src/infrastructure/remote-documents.ts
var exists = (snap) => typeof snap.exists === "function" ? snap.exists() : !!snap.exists;
var dataOf = (snap) => exists(snap) ? snap.data() : null;
var plain = (value) => JSON.parse(JSON.stringify(value));
function claudeDocument(doc) {
  return {
    listen: (onData, onError) => doc.onSnapshot((snap) => onData(dataOf(snap), !(snap.metadata && snap.metadata.fromCache)), onError),
    fetch: async () => dataOf(await doc.get()),
    transact: async (decide) => {
      const decision = decide(dataOf(await doc.get()));
      if (decision.write) await doc.set(plain(decision.state));
      return decision;
    }
  };
}
function firestoreDocument(fb2, db, ref) {
  return {
    listen: (onData, onError) => fb2.onSnapshot(ref, (snap) => onData(dataOf(snap), !(snap.metadata && snap.metadata.fromCache)), onError),
    fetch: async () => dataOf(await fb2.getDocFromServer(ref)),
    transact: (decide) => fb2.runTransaction(db, async (tx) => {
      const decision = decide(dataOf(await tx.get(ref)));
      if (decision.write) tx.set(ref, plain(decision.state));
      return decision;
    })
  };
}

// src/infrastructure/firebase-config.ts
var KEYS2 = ["apiKey", "authDomain", "projectId", "storageBucket", "messagingSenderId", "appId", "measurementId", "databaseURL"];
function parseFirebaseConfig(text) {
  const str = String(text ?? "");
  let cfg = null;
  try {
    const j = JSON.parse(str);
    if (j && typeof j === "object" && !Array.isArray(j)) cfg = Object.fromEntries(KEYS2.filter((k) => typeof j[k] === "string").map((k) => [k, j[k]]));
  } catch {
  }
  if (!cfg) {
    cfg = {};
    const re = /\b(apiKey|authDomain|projectId|storageBucket|messagingSenderId|appId|measurementId|databaseURL)\s*:\s*["'`]([^"'`]+)["'`]/g;
    let m;
    while (m = re.exec(str)) cfg[m[1]] = m[2];
  }
  return cfg.apiKey && cfg.projectId ? cfg : null;
}

// src/ui/account.ts
var win = window;
var fbStatus = "claude";
var fb = null;
var fbAuth = null;
var fbUser = null;
var authSkipped = false;
var AUTH_ERRORS = {
  "auth/invalid-credential": "E-mail ou mot de passe incorrect.",
  "auth/wrong-password": "E-mail ou mot de passe incorrect.",
  "auth/user-not-found": "E-mail ou mot de passe incorrect.",
  "auth/invalid-email": "Adresse e-mail invalide.",
  "auth/email-already-in-use": "Un compte existe d\xE9j\xE0 avec cet e-mail : connecte-toi.",
  "auth/weak-password": "Mot de passe trop court (6 caract\xE8res minimum).",
  "auth/missing-password": "Saisis un mot de passe.",
  "auth/network-request-failed": "Pas de connexion r\xE9seau.",
  "auth/too-many-requests": "Trop d'essais : r\xE9essaie dans quelques minutes."
};
function showSyncStatus(status, detail) {
  $("syncNote").textContent = detail ? `${status} (${detail})` : status;
  if (detail) console.warn(`Sablier : ${status} \u2014`, detail);
  setLocalOnly(status === "local" && !app.sync.connected);
}
async function firebaseConfig() {
  if (win.__SABLIER_FIREBASE_CONFIG) return { cfg: win.__SABLIER_FIREBASE_CONFIG };
  const saved = loadFirebaseConfig();
  if (saved && saved.apiKey) return { cfg: saved };
  try {
    const path = "./firebase-config.js";
    const m = await import(path);
    const cfg = m.default || m.firebaseConfig || null;
    if (cfg && !(cfg.apiKey && cfg.projectId)) return { cfg: null, error: true };
    return { cfg };
  } catch {
    return { cfg: null, error: true };
  }
}
var openAuth = () => {
  $("authError").hidden = true;
  $("authSheet").hidden = false;
};
var closeAuth = () => {
  $("authSheet").hidden = true;
};
async function authAction(kind) {
  const email = $input("authEmail").value.trim(), pw = $input("authPassword").value;
  $("authError").hidden = true;
  try {
    if (kind === "create") await fb.createUserWithEmailAndPassword(fbAuth, email, pw);
    else await fb.signInWithEmailAndPassword(fbAuth, email, pw);
  } catch (e) {
    $("authError").textContent = AUTH_ERRORS[e?.code ?? ""] || "Connexion impossible pour le moment.";
    $("authError").hidden = false;
  }
}
function renderAccount(user) {
  $("accountEmail").textContent = user ? user.email : fbStatus === "none" ? "Synchro non configur\xE9e" : fbStatus === "invalid" ? "Configuration Firebase invalide" : "Non connect\xE9e";
  $("signOut").hidden = !user;
  $("signIn").hidden = !!user || fbStatus !== "ready";
  $("fbSetup").textContent = fbStatus === "ready" ? "Changer la configuration" : "Configurer Firebase";
}
async function initFirebase(cfg) {
  try {
    const path = "./vendor/firebase.js";
    fb = win.__SABLIER_FIREBASE_MOCK || await import(path);
  } catch {
    showSyncStatus("local");
    return;
  }
  let db;
  try {
    const firebaseApp = fb.initializeApp(cfg);
    fbAuth = fb.getAuth(firebaseApp);
    db = fb.getFirestore(firebaseApp);
  } catch {
    fbStatus = "invalid";
    renderAccount(null);
    showSyncStatus("local");
    return;
  }
  fbStatus = "ready";
  fb.onAuthStateChanged(fbAuth, (user) => {
    fbUser = user;
    renderAccount(user);
    if (user) {
      closeAuth();
      app.sync.connect(firestoreDocument(fb, db, fb.doc(db, "users", user.uid)), "fb:" + user.uid);
    } else {
      app.sync.disconnect();
      showSyncStatus("local");
      if (!authSkipped) openAuth();
    }
  });
}
async function connectToServer() {
  const claude = win.claude;
  if (claude && typeof claude.use === "function") {
    let db = null;
    try {
      db = await claude.use("db");
    } catch {
      db = null;
    }
    if (db) {
      try {
        app.sync.connect(claudeDocument(db.doc("app/state")), "claude");
        return;
      } catch {
      }
    }
  }
  $("accountGroup").hidden = false;
  const { cfg, error } = await firebaseConfig();
  if (cfg) {
    await initFirebase(cfg);
    return;
  }
  fbStatus = error ? "invalid" : "none";
  renderAccount(null);
  showSyncStatus("local");
}
function initAccount() {
  $("fbSetup").addEventListener("click", () => {
    closeSheets();
    $input("fbConfigText").value = "";
    $("fbConfigError").hidden = true;
    $("fbConfigClear").hidden = !hasSavedFirebaseConfig();
    $("fbConfigSheet").hidden = false;
    $("fbConfigText").focus();
  });
  $("fbConfigClose").addEventListener("click", () => {
    $("fbConfigSheet").hidden = true;
  });
  $("fbConfigSave").addEventListener("click", async () => {
    const cfg = parseFirebaseConfig($input("fbConfigText").value);
    if (!cfg) {
      $("fbConfigError").hidden = false;
      return;
    }
    saveFirebaseConfig(cfg);
    $("fbConfigSheet").hidden = true;
    if (fb && fbAuth) {
      location.reload();
      return;
    }
    authSkipped = false;
    await initFirebase(cfg);
  });
  $("fbConfigClear").addEventListener("click", () => {
    saveFirebaseConfig(null);
    location.reload();
  });
  $("syncNote").addEventListener("click", () => {
    if (fbStatus === "ready" && !fbUser) {
      authSkipped = false;
      openAuth();
    } else if (fbStatus !== "claude") go("settings");
  });
  $("authLogin").addEventListener("click", () => void authAction("login"));
  $("authCreate").addEventListener("click", () => void authAction("create"));
  $("authPassword").addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      void authAction("login");
    }
  });
  $("authSkip").addEventListener("click", () => {
    authSkipped = true;
    closeAuth();
  });
  $("signOut").addEventListener("click", () => {
    authSkipped = true;
    if (fb && fbAuth) fb.signOut(fbAuth);
  });
  $("signIn").addEventListener("click", () => {
    authSkipped = false;
    openAuth();
  });
}

// src/main.ts
var win2 = window;
var writerId = sessionId();
app.store = new Store(loadState(), {
  now,
  deviceId: deviceId(),
  writerId,
  // « HH:MM » du jour de la liste (ou d'aujourd'hui), en heure locale de l'appareil
  toLocalMs: (date, hhmm) => {
    const m = String(hhmm || "").match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    if (!date) return timeOfDayToMs(now(), hhmm);
    const [y, mo, d] = date.split("-").map(Number);
    return new Date(y, mo - 1, d, +m[1], +m[2], 0, 0).getTime();
  },
  save: saveState
});
app.sync = new SyncEngine(
  {
    writerId,
    getState: () => app.store.state,
    replaceState: (s) => app.store.replaceFromSync(s),
    showStatus: showSyncStatus,
    showConflicts: (names) => {
      if (names.length) showToast(`${names.map((n) => `\xAB ${n} \xBB`).join(", ")} : version de l'autre appareil gard\xE9e`);
    },
    loadMemory: loadSyncMemory,
    saveMemory: saveSyncMemory
  },
  { now, setTimeout: (fn, ms) => setTimeout(fn, ms), clearTimeout: (h) => clearTimeout(h) },
  // délais réduits par les tests de bout en bout ; 60 s pour un envoi : avec un gros document, une écriture peut être lente
  { txTimeoutMs: win2.__SABLIER_TX_TIMEOUT || 6e4, retryMs: win2.__SABLIER_RETRY_MS || void 0, relistenMs: win2.__SABLIER_RELISTEN_MS || void 0 }
);
app.store.attachSync(app.sync);
app.store.subscribe(() => render());
decorateStaticIcons();
document.querySelectorAll(".dial-marks").forEach(buildDialMarks);
initFeedback((previous) => commit(previous));
initSheets();
initLayout();
initListBar();
initQueue();
initDrag();
initHistoryViews();
initRoutines();
initRoutineEditor();
initSettings();
initFocus();
initSummary();
initNowCard();
initEmojiPicker();
initTaskSheet();
initDeadlineSheet();
initLaunchSheet();
initSmallSheets();
initKeyboard();
initAccount();
initTabTitle();
onRender(() => {
  syncAlarms(state(), now(), alarmOptions());
  syncOngoing(state(), now(), { enabled: ongoingEnabled() });
});
render();
$("app").dataset.ready = "1";
startHeartbeat(() => app.sync.refresh());
document.addEventListener("visibilitychange", () => {
  if (document.hidden) return;
  app.sync.refresh();
  clearDelivered();
});
window.addEventListener("pageshow", (e) => {
  if (e.persisted) app.sync.refresh();
});
window.addEventListener("online", () => app.sync.online());
window.addEventListener("offline", () => app.sync.offline());
document.addEventListener("resume", () => app.sync.refresh());
void connectToServer();
setupAlarms();
setupOngoing(({ action, listId }) => {
  const l = listId && getList(state(), listId) || cur();
  if (!l) return;
  if (action === "pause") commit(pauseTask(state(), l.id, now()));
  if (action === "done") completeIn(l.id);
});
void renderBattery();
void loadEmojiData();
if ("serviceWorker" in navigator && !window.claude && !isNative() && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").catch(() => {
  });
}
