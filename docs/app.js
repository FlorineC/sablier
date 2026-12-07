// Sablier — couche interface. Toute la logique métier est dans core.js (testée).
import * as C from "./core.js";
import { gameIconFor, gameIconSVG } from "./icons-jeu.js";
import { setupAlarms, syncAlarms, isNative, setupOngoing, syncOngoing, batteryStatus, openBatterySettings, keepAwake, clearDelivered } from "./notify.js";

const $ = (id) => document.getElementById(id);
const LS_KEY = "sablier.v2"; // même clé qu'avant : les données locales existantes sont migrées
const VIEWS = ["list", "later", "done", "routines", "routine-edit", "settings", "focus"];
const SECTIONS = { list: "viewList", later: "viewLater", done: "viewDone", routines: "viewRoutines", "routine-edit": "viewRoutineEdit", settings: "viewSettings", focus: "viewFocus" };
const RING = 2 * Math.PI * 98;
const EMOJI_CHOICES = ["📌", "🎯", "📧", "📝", "💻", "🎨", "📞", "🗓️", "📖", "🎓", "🧾", "📁", "🧹", "🧺", "🍳", "🛒", "🏋️", "🧘", "☕", "🚶", "🎹", "♟️", "💄", "🐾", "📦", "🌱", "😴"];

// ------------------------------------------------------------ icônes vectorielles (suivent la couleur du texte)
const ICONS = {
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
  flag: ["M5 21V4M5 4h12l-2.5 4L17 12H5"],
};
function icon(name) {
  const [d, fill, sw] = ICONS[name] || ICONS.more;
  return `<svg class="ic${fill ? " fill" : ""}" viewBox="0 0 24 24" aria-hidden="true"${sw ? ` style="stroke-width:${sw}"` : ""}><path d="${d}"/></svg>`;
}
document.querySelectorAll("[data-icon]").forEach((el) => el.insertAdjacentHTML("afterbegin", icon(el.dataset.icon)));

// Couleurs : palette calculée (C.palette) pour l'accent et l'harmonie choisis, injectée en variables CSS.
const ACCENT_NAMES = { red: "Rouge", vermillion: "Vermillon", orange: "Orange", amber: "Ambre", yellow: "Jaune", lime: "Citron vert", green: "Vert", teal: "Sarcelle", cyan: "Cyan", blue: "Bleu", indigo: "Indigo", purple: "Pourpre", violet: "Violet", magenta: "Magenta", rose: "Rose", gray: "Gris" };
const HARMONY_NAMES = { single: "Unie", analogous: "Analogue", "analogous-flip": "Analogue inversée", split: "Divisée", "split-flip": "Divisée inversée", triadic: "Triade", "triadic-flip": "Triade inversée", mono: "Monochrome", "mono-flip": "Mono inversée" };
const paletteStyle = document.createElement("style");
paletteStyle.id = "paletteVars";
document.head.appendChild(paletteStyle);
let paletteKey = "";
function applyPalette(accent, harmony, tint = "soft") {
  const key = accent + "|" + harmony + "|" + tint;
  if (key === paletteKey) return;
  paletteKey = key;
  const vars = (p) => `--hue:${p.hue};--accent:${p.accent};--accent-soft:${p.soft};--accent-ink:${p.ink};--accent-pop:${p.pop};` +
    `--accent-2:${p.accent2};--accent-2-soft:${p.soft2};--accent-2-pop:${p.pop2};--accent-3:${p.accent3};--accent-3-soft:${p.soft3};--accent-3-pop:${p.pop3};` +
    `--paper:${p.paper};--paper-2:${p.paper2};--face:${p.face};--face-2:${p.face2};--face-3:${p.face3};--line:${p.line};--rule:${p.rule};--ink-t:${p.inkT};--muted-t:${p.mutedT};` +
    `--r-paper:${p.rPaper};--r-primary:${p.rPrimary};--r-active:${p.rActive};--r-desk:${p.rDesk};--r-frame:${p.rFrame};--r-outline:${p.rOutline};--r-shadow:${p.rShadow};--r-rule:${p.rRule};--r-ink:${p.rInk};--r-muted:${p.rMuted};`;
  const light = vars(C.palette(accent, harmony, false, tint)), dark = vars(C.palette(accent, harmony, true, tint));
  paletteStyle.textContent = `:root{${light}}:root[data-theme="dark"]{${dark}}@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){${dark}}}`;
}

const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const now = () => Date.now();
const plural = (n, word) => `${n} ${word}${n > 1 ? "s" : ""}`;
const fmtSpent = (sec) => (sec < 60 ? `${sec} s` : C.fmtDuration(Math.round(sec / 60)));
const setText = (el, txt) => { if (el.textContent !== txt) el.textContent = txt; };
const setIcon = (el, name) => { if (el.dataset.ic !== name) { el.dataset.ic = name; el.innerHTML = icon(name); } };
// Style Jeu : les emojis des tâches deviennent des icônes dessinées (icons-jeu.js).
let emojiRows = null;
const emojiRowOf = (e) => {
  let d = null;
  try { d = emojiData; } catch { /* base pas encore déclarée au premier rendu */ }
  if (!emojiRows && d) emojiRows = new Map(d.map((r) => [r[0], r]));
  return emojiRows ? emojiRows.get(e) : undefined;
};
const isGame = () => state.settings.style === "game";
function gameIcon(emoji, title) {
  const id = gameIconFor(emoji, title, emojiRowOf(emoji));
  return { id, html: `<span class="gi" data-gi="${id}">${gameIconSVG(id)}</span>` };
}
const emojiHTML = (emoji, title) => (isGame() ? gameIcon(emoji, title).html : esc(emoji));
function setEmoji(el, emoji, title) {
  if (!isGame()) { delete el.dataset.gi; setText(el, emoji); return; }
  const g = gameIcon(emoji, title);
  if (el.dataset.gi !== g.id || !el.querySelector(".gi")) { el.dataset.gi = g.id; el.innerHTML = g.html; }
}
// « emoji titre » dans une ligne de texte
function setEmojiText(el, prefix, emoji, title, fallback) {
  const html = emoji === null ? esc(fallback) : `${esc(prefix)}${isGame() ? gameIcon(emoji, title).html.replace('class="gi"', 'class="gi gi-inline"') : esc(emoji)} ${esc(title)}`;
  if (el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; }
}
const setButton = (el, name, label) => {
  const key = name + "|" + label;
  if (el.dataset.key !== key) { el.dataset.key = key; el.innerHTML = icon(name) + `<span>${esc(label)}</span>`; el.setAttribute("aria-label", label); }
};

// ------------------------------------------------------------ identité client
const clientId = (() => {
  try {
    let id = sessionStorage.getItem("sablier.client");
    if (!id) { id = C.uid(); sessionStorage.setItem("sablier.client", id); }
    return id;
  } catch { return C.uid(); }
})();

// Appareil (persistant) : sert à savoir quel téléphone a lancé un minuteur.
const deviceId = (() => {
  try {
    let id = localStorage.getItem("sablier.device");
    if (!id) { id = C.uid(); localStorage.setItem("sablier.device", id); }
    return id;
  } catch { return clientId; }
})();
// Données fraîches ? Au lancement et au retour sur l'appli, les signaux attendent l'état distant (4 s au plus).
let remoteFresh = false, localOnly = false, staleSince = Date.now();
const alertsReady = () => remoteFresh || localOnly || Date.now() - staleSince > 4000;
const warnedKeys = new Set();
window.__sablierWarns = 0;

// ------------------------------------------------------------ état
let state = loadLocal();
let view = viewFromHash();
let undoState = null;
let renderPending = false;
let confirmAction = null;
let toastTimer = null;
let sheetTaskId = null, sheetEmoji = "";
let listSheetMode = "create";
let routineMenuId = null;
let draft = null; // routine en cours d'édition
let drag = null;
let insertAfter = null, insertFocus = false; // insertion d'une tâche après une carte de la file
let pickerStep = null; // étape de routine dont on choisit l'emoji (null : fiche tâche)
let dlCarrier; // jalon en cours d'édition : id de la tâche, null = fin de liste, "new" = nouveau
let launchRoutineId = null, launchMode = "now";
window.__sablierChimes = 0;

const cur = () => C.currentList(state);
const listOf = (taskId) => state.lists.find((l) => l.tasks.some((t) => t.id === taskId)) || null;

// "HH:MM" du jour `date` (liste datée) ou d'aujourd'hui, en heure locale de l'appareil.
function localTimeMs(date, hhmm) {
  const m = String(hhmm || "").match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  if (!date) return C.timeOfDayToMs(now(), hhmm);
  const [y, mo, d] = date.split("-").map(Number);
  return new Date(y, mo - 1, d, +m[1], +m[2], 0, 0).getTime();
}
function loadLocal() {
  try { return C.normalizeState(JSON.parse(localStorage.getItem(LS_KEY))); } catch { return C.createState(); }
}
function saveLocal() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch { /* stockage indisponible */ }
}

// Point d'entrée unique de toute modification.
function commit(next, opts = {}) {
  if (!next || next === state) return false;
  if (opts.undoable) undoState = state;
  const before = opts.celebrateList ? C.getList(state, opts.celebrateList) : null;
  // Changement automatique sur un appareil pas à jour : gardé localement, sans le rendre « plus récent ».
  if (opts.auto && !(docRef && remoteFresh)) {
    state = next;
    saveLocal();
    render();
    return true;
  }
  if (!opts.auto) next = markStarts(state, next);
  next = C.anchorPlanned(next, localTimeMs); // heures prévues (rendez-vous) → instants, au jour de la liste
  state = C.commitStamp(state, next, now(), clientId); // daté après la version dont il part (horloges décalées)
  saveLocal();
  scheduleRemote();
  if (opts.toast) showToast(opts.toast, !!opts.undoable);
  if (before && before.tasks.length > 0 && C.isListCleared(state, before.id)) celebrate(before.name);
  render();
  return true;
}

// Note l'appareil qui vient de lancer (ou relancer) le minuteur d'une liste.
function markStarts(prev, next) {
  let out = next;
  for (const l of next.lists) {
    if (!l.active || l.active.startedAtMs === null || l.active.startedAtMs === undefined) continue;
    const p = prev.lists.find((x) => x.id === l.id);
    const changed = !p || !p.active || p.active.taskId !== l.active.taskId || p.active.startedAtMs !== l.active.startedAtMs;
    if (changed) out = C.markStartedBy(out, l.id, deviceId);
  }
  return out;
}

// ------------------------------------------------------------ synchro
// Trois modes : base de l'artifact (dans Claude), Firestore (appli autonome avec compte), local seul.
// Les deux bases exposent le même petit contrat : onSnapshot(next, err), fetch() → données du serveur,
// transact(decide) : relit le serveur, decide(données) → { state, write }, écrit si write (G7).
// Le serveur fait foi ; cet appareil garde la dernière version du serveur qu'il connaît (`base`) :
// s'il a modifié quelque chose depuis et que le serveur a changé aussi, les deux sont fusionnés
// (C.mergeStates) au lieu que l'un écrase l'autre.
let docRef = null, remoteReady = false, writing = false, writeQueued = false, writeTimer = null, unsubRemote = null;
let base = null, baseKey = null, pendingServer = null, retryTimer = null, relistenTimer = null;
// Garde-fous (G10) : un envoi sans réponse est abandonné, une écoute coupée est rétablie.
const TX_TIMEOUT_MS = () => window.__SABLIER_TX_TIMEOUT || 20000;
const RETRY_MS = () => window.__SABLIER_RETRY_MS || 15000;
const RELISTEN_MS = () => window.__SABLIER_RELISTEN_MS || 5000;
const withTimeout = (p, ms) => new Promise((resolve, reject) => {
  const t = setTimeout(() => reject({ code: "timeout" }), ms);
  p.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
});
const BASE_KEY = "sablier.syncBase";
function loadBase(key) {
  try {
    const b = JSON.parse(localStorage.getItem(BASE_KEY));
    if (b && b.key === key && b.state) return C.normalizeState(b.state);
  } catch { /* rien d'enregistré */ }
  return state; // première synchro de cet appareil avec cette base : l'état local est supposé à jour
}
function setBase(s) {
  base = s;
  try { localStorage.setItem(BASE_KEY, JSON.stringify({ key: baseKey, state: s })); } catch { /* stockage indisponible */ }
}
const sameVersion = (a, b) => !!a && !!b && a.updatedAtMs === b.updatedAtMs && (a.writer || null) === (b.writer || null);
const dirty = () => !!docRef && !sameVersion(state, base); // modifié ici depuis la dernière version connue du serveur
let fb = null, fbAuth = null, authSkipped = false, fbStatus = "claude", fbUser = null;
const FB_KEY = "sablier.firebaseConfig";

async function initRemote() {
  const cl = window.claude;
  if (cl && typeof cl.use === "function") {
    let db = null;
    try { db = await cl.use("db"); } catch { db = null; }
    if (db) {
      try { connectRemote(dbAdapter(db.doc("app/state")), "claude"); return; } catch { /* repli local */ }
    }
  }
  // Hors de Claude : la section « Compte & synchronisation » est toujours visible.
  $("accountGroup").hidden = false;
  const { cfg, error } = await firebaseConfig();
  if (cfg) { await initFirebase(cfg); return; }
  fbStatus = error ? "invalid" : "none";
  renderAccount(null);
  setSync("local");
}
// Base de l'artifact : pas de transaction, on relit puis on écrit (écart de quelques millisecondes).
function dbAdapter(d) {
  const exists = (snap) => (typeof snap.exists === "function" ? snap.exists() : snap.exists);
  return {
    onSnapshot: (next, err) => d.onSnapshot(next, err),
    fetch: async () => { const snap = await d.get(); return exists(snap) ? snap.data() : null; },
    transact: async (decide) => {
      const snap = await d.get();
      const r = decide(exists(snap) ? snap.data() : null);
      if (r.write) await d.set(JSON.parse(JSON.stringify(r.state)));
      return r;
    },
  };
}
function connectRemote(ref, key) {
  disconnectRemote();
  docRef = ref;
  baseKey = key;
  base = loadBase(key);
  remoteReady = false;
  setSync("connexion…");
  listenRemote();
}
// Écoute du serveur ; si elle s'arrête sur une erreur (Firestore ne la relance pas), on la rétablit et on relit.
function listenRemote() {
  const ref = docRef;
  if (!ref) return;
  unsubRemote = ref.onSnapshot(onRemoteSnapshot, () => {
    setSync("hors ligne");
    clearTimeout(relistenTimer);
    relistenTimer = setTimeout(() => {
      if (ref !== docRef) return;
      try { if (typeof unsubRemote === "function") unsubRemote(); } catch { /* déjà arrêtée */ }
      listenRemote();
      markStale();
    }, RELISTEN_MS());
  });
}
function disconnectRemote() {
  clearTimeout(relistenTimer);
  if (typeof unsubRemote === "function") unsubRemote();
  unsubRemote = null; docRef = null; remoteReady = false;
}

// ---------- Firebase (appli autonome)
// Ordre : configuration collée dans l'appli (par appareil), puis fichier firebase-config.js.
async function firebaseConfig() {
  if (window.__SABLIER_FIREBASE_CONFIG) return { cfg: window.__SABLIER_FIREBASE_CONFIG };
  try { const saved = JSON.parse(localStorage.getItem(FB_KEY)); if (saved && saved.apiKey) return { cfg: saved }; } catch { /* rien d'enregistré */ }
  try {
    const m = await import("./firebase-config.js");
    const cfg = m.default || m.firebaseConfig || null;
    if (cfg && !(cfg.apiKey && cfg.projectId)) return { cfg: null, error: true };
    return { cfg };
  } catch { return { cfg: null, error: true }; }
}
async function initFirebase(cfg) {
  try { fb = window.__SABLIER_FIREBASE_MOCK || await import("./vendor/firebase.js"); } catch { setSync("local"); return; }
  let app, db;
  try {
    app = fb.initializeApp(cfg);
    fbAuth = fb.getAuth(app);
    db = fb.getFirestore(app);
  } catch { fbStatus = "invalid"; renderAccount(null); setSync("local"); return; }
  fbStatus = "ready";
  fb.onAuthStateChanged(fbAuth, (user) => {
    fbUser = user;
    renderAccount(user);
    if (user) {
      closeAuth();
      const ref = fb.doc(db, "users", user.uid);
      connectRemote({
        onSnapshot: (next, err) => fb.onSnapshot(ref, next, err),
        fetch: async () => { const snap = await fb.getDocFromServer(ref); return snap.exists() ? snap.data() : null; },
        transact: (decide) => fb.runTransaction(db, async (tx) => {
          const snap = await tx.get(ref);
          const r = decide(snap.exists() ? snap.data() : null);
          if (r.write) tx.set(ref, JSON.parse(JSON.stringify(r.state)));
          return r;
        }),
      }, "fb:" + user.uid);
    } else {
      disconnectRemote();
      setSync("local");
      if (!authSkipped) openAuth();
    }
  });
}
const AUTH_ERRORS = {
  "auth/invalid-credential": "E-mail ou mot de passe incorrect.",
  "auth/wrong-password": "E-mail ou mot de passe incorrect.",
  "auth/user-not-found": "E-mail ou mot de passe incorrect.",
  "auth/invalid-email": "Adresse e-mail invalide.",
  "auth/email-already-in-use": "Un compte existe déjà avec cet e-mail : connecte-toi.",
  "auth/weak-password": "Mot de passe trop court (6 caractères minimum).",
  "auth/missing-password": "Saisis un mot de passe.",
  "auth/network-request-failed": "Pas de connexion réseau.",
  "auth/too-many-requests": "Trop d'essais : réessaie dans quelques minutes.",
};
function openAuth() { $("authError").hidden = true; $("authSheet").hidden = false; }
function closeAuth() { $("authSheet").hidden = true; }
async function authAction(kind) {
  const email = $("authEmail").value.trim(), pw = $("authPassword").value;
  $("authError").hidden = true;
  try {
    if (kind === "create") await fb.createUserWithEmailAndPassword(fbAuth, email, pw);
    else await fb.signInWithEmailAndPassword(fbAuth, email, pw);
  } catch (e) {
    $("authError").textContent = AUTH_ERRORS[e && e.code] || "Connexion impossible pour le moment.";
    $("authError").hidden = false;
  }
}
function renderAccount(user) {
  const msg = user ? user.email
    : fbStatus === "none" ? "Synchro non configurée"
    : fbStatus === "invalid" ? "Configuration Firebase invalide"
    : "Non connectée";
  $("accountEmail").textContent = msg;
  $("signOut").hidden = !user;
  $("signIn").hidden = !!user || fbStatus !== "ready";
  $("fbSetup").textContent = fbStatus === "ready" ? "Changer la configuration" : "Configurer Firebase";
}
// Coller la configuration Firebase dans l'appli (pas besoin de modifier le code).
$("fbSetup").addEventListener("click", () => {
  closeSheets();
  let saved = null;
  try { saved = localStorage.getItem(FB_KEY); } catch { /* indisponible */ }
  $("fbConfigText").value = "";
  $("fbConfigError").hidden = true;
  $("fbConfigClear").hidden = !saved;
  $("fbConfigSheet").hidden = false;
  $("fbConfigText").focus();
});
$("fbConfigClose").addEventListener("click", () => { $("fbConfigSheet").hidden = true; });
$("fbConfigSave").addEventListener("click", async () => {
  const cfg = C.parseFirebaseConfig($("fbConfigText").value);
  if (!cfg) { $("fbConfigError").hidden = false; return; }
  try { localStorage.setItem(FB_KEY, JSON.stringify(cfg)); } catch { /* indisponible */ }
  $("fbConfigSheet").hidden = true;
  if (fb && fbAuth) { location.reload(); return; } // une autre configuration était active
  authSkipped = false;
  await initFirebase(cfg);
});
$("fbConfigClear").addEventListener("click", () => { try { localStorage.removeItem(FB_KEY); } catch { /* indisponible */ } location.reload(); });
$("syncNote").addEventListener("click", () => {
  if (fbStatus === "ready" && !fbUser) { authSkipped = false; openAuth(); }
  else if (fbStatus !== "claude") go("settings");
});
$("authLogin").addEventListener("click", () => authAction("login"));
$("authCreate").addEventListener("click", () => authAction("create"));
$("authPassword").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); authAction("login"); } });
$("authSkip").addEventListener("click", () => { authSkipped = true; closeAuth(); });
$("signOut").addEventListener("click", () => { authSkipped = true; if (fb && fbAuth) fb.signOut(fbAuth); });
$("signIn").addEventListener("click", () => { authSkipped = false; openAuth(); });

function onRemoteSnapshot(snap) {
  const exists = typeof snap.exists === "function" ? snap.exists() : snap.exists;
  const fromCache = !!(snap.metadata && snap.metadata.fromCache);
  onServerData(exists ? snap.data() : null, !fromCache);
}
// Version du serveur reçue (instantané ou relecture). `fresh` : elle vient bien du serveur, pas du cache.
function onServerData(raw, fresh) {
  if (!docRef) return;
  if (writing) { pendingServer = { raw, fresh }; return; } // traitée juste après l'envoi en cours
  remoteReady = true;
  if (fresh) { remoteFresh = true; setSync("synchronisé"); }
  if (!raw) {
    if (!fresh) return; // le cache ne sait pas : on attend le serveur
    base = null; // base vide : l'état local y sera écrit
    if (state.updatedAtMs > 0) scheduleRemote(0);
    return;
  }
  const remote = C.normalizeState(raw);
  if (sameVersion(remote, base)) { if (dirty()) scheduleRemote(0); return; } // rien de neuf (ou écho)
  // Réponse arrivée en retard (relecture lancée avant un envoi) : plus ancienne que la dernière connue, ignorée.
  // Sans ce garde-fou, une tâche qu'on vient de terminer réapparaissait un instant.
  if (base && remote.updatedAtMs < base.updatedAtMs) { if (dirty()) scheduleRemote(0); return; }
  if (!dirty()) {
    state = C.carryLocalFlags(state, remote);
  } else {
    const m = C.mergeStates(state, remote, base, now(), clientId);
    state = C.carryLocalFlags(state, m.state);
    noteConflicts(m.conflicts);
  }
  setBase(remote);
  saveLocal();
  render();
  if (dirty()) scheduleRemote(0);
}
function noteConflicts(names) {
  if (!names || !names.length) return;
  showToast(`${names.map((n) => `« ${n} »`).join(", ")} : version de l'autre appareil gardée`, false);
}
function scheduleRemote(delay = 400) {
  if (!docRef || !remoteReady) return;
  clearTimeout(writeTimer);
  writeTimer = setTimeout(flushRemote, delay);
}
// Envoi : relit le serveur dans la même transaction ; s'il a changé depuis la version connue, fusionne (G7).
async function flushRemote() {
  if (!docRef || !remoteReady) return;
  if (writing) { writeQueued = true; return; }
  if (!dirty()) return;
  writing = true;
  clearTimeout(retryTimer);
  const ref = docRef, sent = state, known = base;
  let conflicts = [], result = null;
  try {
    result = await withTimeout(ref.transact((raw) => {
      conflicts = [];
      const server = raw ? C.normalizeState(raw) : null;
      if (!server || sameVersion(server, known)) return { state: sent, write: true };
      const m = C.mergeStates(sent, server, known, now(), clientId);
      conflicts = m.conflicts;
      return { state: m.state, write: !sameVersion(m.state, server) };
    }), TX_TIMEOUT_MS()); // sans réponse : abandonné (une réponse tardive arrivera comme une version du serveur)
  } catch (e) {
    setSync(e && e.code === "invalid_argument" ? "lecture seule" : "non synchronisé");
    retryTimer = setTimeout(() => { if (dirty()) scheduleRemote(0); }, RETRY_MS()); // réessai (et au retour du réseau)
  }
  writing = false;
  if (result && ref === docRef) {
    setSync("synchronisé");
    const W = result.state;
    setBase(W);
    if (W !== sent) {
      // Si l'on a encore modifié pendant l'envoi, ces changements-là sont refusionnés par-dessus.
      state = C.carryLocalFlags(state, state === sent ? W : C.mergeStates(state, W, sent, now(), clientId).state);
      saveLocal();
      render();
    }
    noteConflicts(conflicts);
  }
  const p = pendingServer;
  pendingServer = null;
  if (p) onServerData(p.raw, p.fresh);
  if (writeQueued) { writeQueued = false; if (result) scheduleRemote(0); }
  else if (result && dirty()) scheduleRemote(0);
}
// Plus à jour (retour sur l'appli, réveil, réseau revenu) : on relit le serveur tout de suite (G8).
function markStale() {
  if (!docRef) return;
  remoteFresh = false;
  staleSince = Date.now();
  const ref = docRef;
  if (ref.fetch) ref.fetch().then((raw) => { if (ref === docRef) onServerData(raw, true); }, () => { /* hors ligne : l'instantané suivra */ });
}
function setSync(text) {
  $("syncNote").textContent = text;
  localOnly = text === "local" && !docRef;
}

function ongoingEnabled() { try { return localStorage.getItem("sablier.ongoing") !== "off"; } catch { return true; } }
function alarmScope() { try { return localStorage.getItem("sablier.alarmScope") || "all"; } catch { return "all"; } }
const alarmOpts = () => ({ deviceId, onlyMine: alarmScope() === "mine" });
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) markStale();
  if (!document.hidden) clearDelivered();
});
window.addEventListener("pageshow", (e) => { if (e.persisted) markStale(); });
window.addEventListener("online", () => { markStale(); if (dirty()) scheduleRemote(0); });
document.addEventListener("resume", markStale); // onglet dégelé (Chrome)

// ------------------------------------------------------------ navigation
function viewFromHash() {
  const h = location.hash.replace("#", "");
  return VIEWS.includes(h) ? h : "list";
}
function go(v) {
  view = VIEWS.includes(v) ? v : "list";
  if (location.hash.replace("#", "") !== view) {
    try { history.replaceState(null, "", "#" + view); } catch { /* ignore */ }
  }
  const ae = document.activeElement;
  if (ae && ae !== document.body && ae.blur) ae.blur();
  render();
  $("main").scrollTop = 0;
}
window.addEventListener("hashchange", () => { const v = viewFromHash(); if (v !== view) go(v); });

// ------------------------------------------------------------ rendu
// Vue maximisée : l'écran reste allumé (API Wake Lock du navigateur, ou réglage natif dans l'appli Android).
let wakeLock = null, wakeWanted = false;
async function setAwake(on) {
  if (on === wakeWanted && (!on || wakeLock || isNative())) return;
  wakeWanted = on;
  if (isNative()) { keepAwake(on); return; }
  try {
    if (on && !wakeLock && navigator.wakeLock) {
      wakeLock = await navigator.wakeLock.request("screen");
      if (!wakeWanted) { const w = wakeLock; wakeLock = null; w.release(); }
    } else if (!on && wakeLock) { const w = wakeLock; wakeLock = null; await w.release(); }
  } catch { wakeLock = null; }
}
document.addEventListener("visibilitychange", () => {
  // le verrou est rendu quand la page est masquée : on le reprend au retour
  if (!document.hidden && wakeWanted && !isNative()) { wakeLock = null; wakeWanted = false; setAwake(true); }
});

// Polices des styles rétro et néobrutaliste, chargées seulement quand le style est choisi.
const STYLE_FONTS = {
  skeuo: "https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&display=swap",
  brutal: "https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;700&display=swap",
  game: "https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&display=swap",
};
function loadStyleFonts(style) {
  const href = STYLE_FONTS[style];
  if (!href || document.querySelector(`link[data-style-font="${style}"]`)) return;
  const l = document.createElement("link");
  l.rel = "stylesheet"; l.href = href; l.dataset.styleFont = style;
  document.head.appendChild(l);
}

function render() {
  if (view === "focus" && !C.activeTask(state, cur().id)) view = "list";
  if (view === "routine-edit" && !draft) view = "routines";
  document.documentElement.dataset.theme = state.settings.theme;
  document.documentElement.dataset.accent = state.settings.accent;
  // couleurs vives : seulement pour le style Rétro
  const tint = state.settings.style === "skeuo" ? state.settings.tint : "soft";
  applyPalette(state.settings.accent, state.settings.harmony, tint);
  document.documentElement.dataset.style = state.settings.style;
  document.documentElement.dataset.tint = tint;
  loadStyleFonts(state.settings.style);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", getComputedStyle(document.body).backgroundColor);
  for (const [v, id] of Object.entries(SECTIONS)) $(id).hidden = view !== v;
  setAwake(view === "focus");
  $("listBarWrap").hidden = view !== "list";
  $("tabbar").hidden = view === "focus" || view === "routine-edit";
  const tabView = view === "routine-edit" ? "routines" : view;
  document.querySelectorAll("#tabbar button").forEach((b) => { if (b.dataset.tab === tabView) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  renderListBar();
  renderQueue();
  renderListDone();
  renderLater();
  renderDone();
  renderRoutines();
  renderSettings();
  tick(true);
  syncAlarms(state, now(), alarmOpts());
  syncOngoing(state, now(), { enabled: ongoingEnabled() });
}

function renderListBar() {
  const id = cur().id;
  $("listBar").innerHTML = state.lists.map((l) =>
    `<button class="list-chip" role="listitem" data-list="${esc(l.id)}" aria-pressed="${l.id === id}"><span class="dot" aria-hidden="true"></span>`
    + `<span class="chip-main"><span class="chip-name">${esc(l.name)}</span><span class="chip-sub"></span></span><span class="chip-time"></span></button>`
  ).join("");
  setText($("curListName"), cur().name);
  const i = state.lists.findIndex((l) => l.id === id), n = state.lists.length;
  $("listPrev").hidden = $("listNext").hidden = n < 2;
  $("listPrev").disabled = i <= 0;
  $("listNext").disabled = i >= n - 1;
}
function stepList(dir) {
  const i = state.lists.findIndex((l) => l.id === cur().id);
  const j = Math.max(0, Math.min(state.lists.length - 1, i + dir));
  commit(C.setCurrentList(state, state.lists[j].id));
}

// Notes : texte échappé, adresses web transformées en liens (nouvel onglet).
function linkify(text) {
  return esc(text).replace(/https?:\/\/[^\s<>"']+[^\s<>"'.,;:!?)\]]/g, (u) => {
    const bare = u.replace(/^https?:\/\//, "");
    const label = bare.length > 34 ? bare.split("/")[0] + "/…" : bare; // adresse longue : le domaine suffit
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

function queueCard(t, i, n, minIdx) {
  const idx = i + 1; // position dans la liste (la tête est sur la carte « Maintenant »)
  const act = (action, ic, label, cls = "") => `<button data-action="${action}" class="${cls}" title="${label}">${icon(ic)}<span>${label}</span></button>`;
  // couleurs de l'harmonie en alternance d'une carte à l'autre (comme le cycle de couleurs de Retroma)
  return `<li class="task-card tone-${((i + 1) % 3) + 1}" data-id="${esc(t.id)}">
  <span class="task-eta"></span>
  <div class="move-col" title="Glisser pour réordonner">
    <button data-action="top" title="En faire la tâche en cours" aria-label="Tout en haut : en faire la tâche en cours">${icon("top")}</button>
    <button data-action="up" title="Monter" aria-label="${idx <= minIdx ? "Monter : en faire la tâche en cours" : "Monter"}">${icon("up")}</button>
    <button data-action="down" title="Descendre" aria-label="Descendre"${idx >= n - 1 ? " disabled" : ""}>${icon("down")}</button>
    <button data-action="bottom" title="Tout en bas" aria-label="Tout en bas"${idx >= n - 1 ? " disabled" : ""}>${icon("bottom")}</button>
  </div>
  <div class="task-body">
    <div class="task-row">
      <button type="button" class="task-emoji" data-action="emoji" title="Changer l'emoji" aria-label="Changer l'emoji (position ${i + 2})">${emojiHTML(t.emoji, t.title)}</button>
      <div class="task-main">
        <input class="task-title" data-field="title" value="${esc(t.title)}" aria-label="Titre">
        <div class="task-meta">
          <label class="dur"><input class="task-dur" data-field="duration" type="text" inputmode="decimal" autocomplete="off" value="${C.fmtTimer(Math.round(t.minutes * 60))}" aria-label="Durée prévue (mm:ss, ou hh:mm:ss)"></label>
          <span class="task-timer"></span>
          ${t.plannedStart ? `<span class="planned-start" title="Heure prévue">⏰ ${esc(t.plannedStart)}</span>` : ""}
          <button class="mini-reset" data-action="reset" title="Remettre le temps à zéro" aria-label="Remettre le temps à zéro" hidden>${icon("reset")}</button>
        </div>
        ${t.notes ? `<p class="task-notes">${linkify(t.notes)}</p>` : ""}
      </div>
      <button class="play-mini" data-action="play" aria-label="Démarrer cette tâche" title="Démarrer">${icon("play")}</button>
    </div>
    <div class="quick-acts">
      ${act("later", "later", "Plus tard")}${act("complete", "check", "Fait", "ok")}${act("delete", "trash", "Suppr.", "danger")}${act("insert", "plus", "Insérer")}${act("menu", "edit", "Modifier")}
    </div>
  </div>
</li>`;
}

// Jalon « Fin voulue » : placé juste après la tâche qui porte l'heure (ou en fin de liste).
function milestoneItem(l, carrierId, ms) {
  const i = carrierId ? l.tasks.findIndex((t) => t.id === carrierId) : l.tasks.length - 1;
  const hasMs = (j) => j >= 0 && j < l.tasks.length && Number.isFinite(l.tasks[j].finishByMs);
  const upOk = carrierId ? i > 0 && !hasMs(i - 1) : l.tasks.length > 0 && !hasMs(l.tasks.length - 1);
  const downOk = !!carrierId && i < l.tasks.length - 1 && !hasMs(i + 1);
  return `<li class="milestone" data-task="${esc(carrierId || "")}">
  <button type="button" class="ms-main" title="Toucher pour changer l'heure, glisser pour déplacer">
    ${icon("flag")}<span class="ms-time">Fin voulue <b>${C.fmtClock(ms)}</b></span><span class="ms-info"></span>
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
  <input type="text" placeholder="Insérer après « ${esc(t.title)} »" aria-label="Nouvelle tâche à insérer après « ${esc(t.title)} »" enterkeyhint="done">
  <button type="submit" class="add-main" aria-label="Insérer">${icon("plus")}</button>
  <button type="button" class="icon-btn" data-insert="close" aria-label="Fermer">${icon("x")}</button>
</form></li>`;
}
function closeInsert(focusCard) {
  const id = insertAfter;
  insertAfter = null;
  renderQueue();
  if (focusCard) { const b = document.querySelector(`#taskList .task-card[data-id="${id}"] [data-action="insert"]`); if (b) b.focus(); }
}
$("taskList").addEventListener("submit", (e) => {
  if (!e.target.closest(".insert-form")) return;
  e.preventDefault();
  const input = e.target.querySelector("input");
  const l = cur(), after = insertAfter;
  const next = C.addTask(state, l.id, { title: input.value }, { afterId: after });
  if (next === state) { input.focus(); return; }
  const i = next.lists.find((x) => x.id === l.id).tasks.findIndex((x) => x.id === after);
  insertAfter = next.lists.find((x) => x.id === l.id).tasks[i + 1].id; // le champ suit la nouvelle tâche
  input.value = "";
  commit(next);
});
$("taskList").addEventListener("keydown", (e) => {
  if (e.key === "Escape" && e.target.closest(".insert-row")) { e.preventDefault(); e.stopPropagation(); closeInsert(true); }
}, true);
$("taskList").addEventListener("focusout", (e) => {
  if (!e.target.closest(".insert-row")) return;
  setTimeout(() => {
    const row = $("taskList").querySelector(".insert-row");
    if (row && !row.contains(document.activeElement) && !row.querySelector("input").value.trim()) closeInsert(false);
  }, 150);
});
function renderQueue() {
  const el = $("taskList");
  const ae = document.activeElement;
  const inInsert = !!(ae && ae.closest && ae.closest(".insert-row"));
  if (drag || (ae && ae.tagName === "INPUT" && el.contains(ae) && !inInsert)) { renderPending = true; return; }
  renderPending = false;
  const l = cur();
  const typed = inInsert ? ae.value : (el.querySelector(".insert-row input") || {}).value || "";
  if (insertAfter && !l.tasks.some((x) => x.id === insertAfter)) insertAfter = null;
  const tasks = l.tasks;
  const minIdx = l.active ? 1 : 0;
  const parts = [];
  if (tasks[0] && Number.isFinite(tasks[0].finishByMs)) parts.push(milestoneItem(l, tasks[0].id, tasks[0].finishByMs));
  tasks.slice(1).forEach((t, i) => {
    parts.push(queueCard(t, i, tasks.length, minIdx));
    if (Number.isFinite(t.finishByMs)) parts.push(milestoneItem(l, t.id, t.finishByMs));
    if (t.id === insertAfter) parts.push(insertRow(t));
  });
  if (Number.isFinite(l.finishByMs) && tasks.length) parts.push(milestoneItem(l, null, l.finishByMs));
  el.innerHTML = parts.join("");
  const ins = el.querySelector(".insert-row input");
  if (ins) { ins.value = typed; if (inInsert || insertFocus) ins.focus({ preventScroll: !insertFocus }); insertFocus = false; }
  $("queueTitle").hidden = parts.length === 0;
  $("listEmpty").hidden = tasks.length > 0;
  $("addDeadline").hidden = tasks.length === 0;
}

function renderListDone() {
  const items = C.doneForList(state, cur().id);
  const show = state.settings.showDone;
  const tg = $("doneToggle");
  tg.hidden = items.length === 0;
  tg.textContent = `${show ? "▾" : "▸"} Terminées (${items.length})`;
  tg.setAttribute("aria-expanded", String(show));
  $("listDone").innerHTML = show ? items.map((t) => row({
    id: t.id, cls: "list-done-row", emoji: t.emoji, title: t.title,
    sub: `réel ${t.spentSec ? fmtSpent(t.spentSec) : "—"} · estimé ${C.fmtDuration(t.minutes)}`,
    actionsHtml: textBtn("restore", "↺ Remettre"),
  })).join("") : "";
}


function row({ id, cls, emoji, title, sub, actionsHtml }) {
  return `<div class="row ${cls}" data-id="${esc(id)}">
  <div class="row-info"><span class="row-emoji">${emojiHTML(emoji, title)}</span>
    <div class="row-text"><span class="row-title">${esc(title)}</span><span class="row-sub">${esc(sub)}</span></div></div>
  <div class="row-actions">${actionsHtml}</div>
</div>`;
}
const textBtn = (action, label, danger) => `<button class="text-btn${danger ? " danger" : ""}" data-action="${action}">${label}</button>`;

function renderLater() {
  $("laterList").innerHTML = state.later.map((t) => row({
    id: t.id, cls: "later-row", emoji: t.emoji, title: t.title, sub: C.fmtDuration(t.minutes),
    actionsHtml: textBtn("reactivate", "Réactiver") + textBtn("delete-later", "Suppr.", true),
  })).join("");
  $("laterEmpty").hidden = state.later.length > 0;
}

function renderDone() {
  $("doneList").innerHTML = state.done.map((t) => row({
    id: t.id, cls: "done-row", emoji: t.emoji, title: t.title,
    sub: `${t.listName} · réel ${t.spentSec ? fmtSpent(t.spentSec) : "—"} · estimé ${C.fmtDuration(t.minutes)}`,
    actionsHtml: textBtn("reopen", "Rouvrir"),
  })).join("");
  const st = C.doneStats(state);
  $("doneStats").textContent = st.count ? `${plural(st.count, "tâche")} · ${fmtSpent(st.spentSec)} passées (estimé ${C.fmtDuration(Math.round(st.estimatedSec / 60))})` : "";
  $("doneEmpty").hidden = st.count > 0;
  $("clearDone").hidden = st.count === 0;
}

function renderRoutines() {
  $("routineList").innerHTML = state.routines.map((r) => row({
    id: r.id, cls: "routine-row", emoji: "🔁", title: r.name,
    sub: `${plural(r.items.length, "étape")} · ${C.fmtDuration(r.items.reduce((a, it) => a + it.minutes, 0))}${(() => { const w = C.routineWindow(r); return w ? ` · ${w.start} → ${w.end}` : ""; })()}`,
    actionsHtml: `<button class="pill-btn" data-action="launch">▶ Lancer</button>` + textBtn("edit", "Modifier") + `<button class="icon-btn" data-action="more" aria-label="Plus d'actions">${icon("more")}</button>`,
  })).join("");
  $("routineEmpty").hidden = state.routines.length > 0;
}

function renderSettings() {
  const s = state.settings;
  $("setSound").checked = s.sound;
  $("setAuto").checked = s.autoStartNext;
  $("setShowDone").checked = s.showDone;
  $("setAutoAdvance").checked = s.autoAdvance;
  $("setClock").value = s.clockStyle;
  $("setSoundType").value = s.soundType;
  $("setRoutineInsert").value = s.routineInsert;
  $("setWarn").value = String(s.warnPercent);
  $("alarmScopeRow").hidden = !isNative();
  $("ongoingRow").hidden = !isNative();
  $("batteryRow").hidden = !isNative();
  $("setOngoing").checked = ongoingEnabled();
  $("setAlarmScope").value = alarmScope();
  $("setAccent").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.accent === s.accent)));
  renderHarmonies();
  if (document.activeElement !== $("setDefault")) $("setDefault").value = s.defaultMinutes;
  $("setTheme").value = s.theme;
  $("setStyle").value = s.style;
  $("tintRow").hidden = s.style !== "skeuo";
  $("setTint").value = s.tint;
}

// ------------------------------------------------------------ mise à jour fréquente
function tick(fromRender) {
  const t = now();
  if (!fromRender && alertsReady()) {
    for (const w of C.warnDue(state, t)) {
      if (warnedKeys.has(w.key)) continue;
      warnedKeys.add(w.key);
      onWarn(w);
    }
    const a = C.advanceTimeUp(state, t);
    if (a.completed.length) {
      const find = (id) => state.lists.flatMap((l) => l.tasks).find((x) => x.id === id);
      const msgs = a.completed.map((c) => `✓ « ${(find(c.taskId) || {}).title || ""} » terminée`);
      const cleared = a.completed.map((c) => c.listId).filter((id, i, arr) => arr.indexOf(id) === i)
        .map((id) => C.getList(state, id)).filter((l) => l && C.isListCleared(a.state, l.id));
      commit(a.state, { auto: true });
      cleared.forEach((l) => celebrate(l.name));
      showToast(msgs.join(" · "), false);
      a.completed.forEach(onTimeUp);
      return;
    }
    const r = C.checkTimeUp(state, t);
    if (r.fired.length) {
      const msgs = r.fired.map((f) => {
        const l = C.getList(r.state, f.listId);
        const task = l && l.tasks.find((x) => x.id === f.taskId);
        return `⏰ ${l ? l.name : ""} — « ${task ? task.title : ""} » : temps écoulé`;
      });
      commit(r.state, { auto: true });
      showToast(msgs.join(" · "), false);
      r.fired.forEach(onTimeUp);
      return;
    }
  }
  const list = cur();
  const pl = C.plan(state, list.id, t);
  const slotOf = (id) => pl.tasks.find((x) => x.taskId === id);

  // récapitulatif (temps ajusté par les heures limites)
  const tot = C.totals(state, list.id, t);
  const remAdj = pl.tasks.reduce((a, x) => a + Math.max(0, x.adjustedSec), 0);
  setText($("listRemaining"), C.fmtDuration(Math.round(remAdj / 60)));
  const last = pl.tasks[pl.tasks.length - 1];
  setText($("listFinish"), last ? C.fmtClock(last.endAtMs) : "—:—");
  const wanted = pl.segments.filter((g) => !g.rdv); // heures de fin voulues (pas les rendez-vous)
  const lastSeg = wanted[wanted.length - 1];
  $("listWanted").hidden = !lastSeg;
  if (lastSeg) {
    setText($("listWanted"), `voulue ${C.fmtClock(lastSeg.deadlineAtMs)}`);
    $("listWanted").classList.toggle("late", wanted.some((g) => g.late));
  }
  setText($("listCount"), String(tot.count));
  setText($("listCountLbl"), tot.count > 1 ? "tâches" : "tâche");
  $("listProgress").querySelector(".bar").style.width = (tot.progress * 100).toFixed(1) + "%";
  $("listProgress").setAttribute("aria-valuenow", String(Math.round(tot.progress * 100)));

  // carte « Maintenant »
  const head = list.tasks[0];
  $("nowCard").hidden = !head;
  if (head) {
    const isAct = !!(list.active && list.active.taskId === head.id);
    const running = isAct && C.isRunning(state, list.id);
    const slot = slotOf(head.id);
    const rem = slot ? C.shownSec(slot.adjustedSec) : C.remainingSec(state, head.id, t);
    const budget = slot ? slot.budgetSec : head.minutes * 60;
    const el = C.elapsedSec(state, head.id, t);
    const card = $("nowCard");
    card.dataset.taskId = head.id;
    card.classList.toggle("is-running", running);
    card.classList.toggle("is-paused", isAct && !running);
    card.classList.toggle("overtime", isAct && rem < 0);
    setText($("nowLabel"), !isAct ? "Prochaine" : rem <= 0 ? "Temps écoulé" : running ? "En cours" : "En pause");
    setEmoji($("nowEmoji"), head.emoji, head.title);
    setText($("nowTitle"), head.title);
    const squeezed = slot && slot.factor < 0.9995;
    setText($("nowPlanned"), squeezed ? `prévu ${C.fmtDuration(head.minutes)} · ajusté ${C.fmtDuration(Math.max(0, Math.round(budget / 60)))}` : `prévu ${C.fmtDuration(head.minutes)}`);
    setText($("nowInfo"), el > 0 ? `${fmtSpent(el)} passées` : "");
    setText($("nowAt"), head.plannedStart ? `⏰ ${head.plannedStart}` : "");
    setNotes($("nowNotes"), head.notes);
    $("nowReset").hidden = el <= 0;
    setText($("nowEta"), slot ? `fin ≈ ${C.fmtClock(slot.endAtMs)}` : "");
    const style = state.settings.clockStyle;
    const mc = $("nowClock");
    $("nowClockBox").className = `clock-box ${style}${isAct && C.inWarnZone(state, head.id, t) ? " warn" : ""}`;
    mc.setAttribute("class", `clock-svg ${style}`);
    mc.style.display = style === "digital" ? "none" : "";
    $("nowProgress").hidden = style !== "digital";
    if (style === "ring") {
      const frac = rem > 0 && budget > 0 ? Math.min(1, rem / budget) : 0;
      const RC = 2 * Math.PI * 108;
      $("miniRing").style.strokeDasharray = RC.toFixed(2);
      $("miniRing").style.strokeDashoffset = (RC * (1 - frac)).toFixed(2);
    } else if (style === "pie") setDial($("miniPie"), rem);
    const txt = C.fmtTimer(rem);
    setText($("nowTimer"), txt);
    $("nowTimer").setAttribute("aria-label", `Temps restant ${txt} — modifier`);
    $("nowTimer").classList.toggle("long", txt.length > 5);
    $("nowProgress").querySelector(".bar").style.width = (budget > 0 ? Math.min(1, Math.max(0, 1 - rem / budget)) * 100 : 100).toFixed(1) + "%";
    setButton($("nowToggle"), running ? "pause" : "play", running ? "Pause" : isAct ? "Reprendre" : "Démarrer");
  }

  // file « À suivre » : temps restant des tâches entamées, créneau et durée ajustée
  document.querySelectorAll("#taskList .task-card").forEach((li) => {
    const task = list.tasks.find((x) => x.id === li.dataset.id);
    if (!task) return;
    const slot = slotOf(task.id);
    setText(li.querySelector(".task-timer"), task.spentSec > 0 ? C.fmtTimer(slot ? C.shownSec(slot.adjustedSec) : C.remainingSec(state, task.id, t)) : "");
    const rb = li.querySelector(".mini-reset");
    if (rb && rb.hidden !== !(task.spentSec > 0)) rb.hidden = !(task.spentSec > 0);
    setText(li.querySelector(".task-eta"), slot ? `${C.fmtClock(slot.startAtMs)} → ${C.fmtClock(slot.endAtMs)}` : "");
    const squeezed = !!slot && slot.factor < 0.9995;
    li.classList.toggle("compressed", squeezed);
    let adj = li.querySelector(".adj");
    if (squeezed && !adj) {
      adj = document.createElement("span");
      adj.className = "adj";
      li.querySelector(".dur").after(adj);
    } else if (!squeezed && adj) { adj.remove(); adj = null; }
    if (adj) setText(adj, C.fmtTimer(Math.max(0, C.shownSec(slot.budgetSec))));
    // heure prévue : à l'heure, tâches d'avant raccourcies, ou dépassée
    const ps = li.querySelector(".planned-start");
    if (ps) {
      const seg = pl.segments.find((g) => g.endIndex === list.tasks.indexOf(task) - 1);
      ps.classList.toggle("late", !!seg && seg.late);
      ps.classList.toggle("squeezed", !!seg && !seg.late && seg.factor < 0.9995);
      const tip = !seg ? "Heure prévue" : seg.late ? "Heure prévue dépassée" : seg.factor < 0.9995 ? `Tâches d'avant raccourcies de ${Math.round((1 - seg.factor) * 100)} %` : "Heure prévue : dans les temps";
      if (ps.title !== tip) ps.title = tip;
    }
  });
  // jalons : prévu, disponible, écart
  document.querySelectorAll("#taskList .milestone").forEach((li) => {
    const carrier = li.dataset.task;
    const endIdx = carrier ? list.tasks.findIndex((x) => x.id === carrier) : list.tasks.length - 1;
    const seg = pl.segments.find((g) => g.endIndex === endIdx);
    if (!seg) return;
    li.classList.toggle("late", seg.late);
    li.classList.toggle("squeezed", seg.factor < 0.9995);
    const info = seg.late ? "heure dépassée"
      : seg.factor < 0.9995 ? `${C.fmtDuration(Math.round(seg.plannedSec / 60))} prévues · ${C.fmtDuration(Math.round(seg.availableSec / 60))} dispo · −${Math.round((1 - seg.factor) * 100)} %`
      : `dans les temps · marge ${C.fmtDuration(Math.max(0, Math.round((seg.availableSec - seg.plannedSec) / 60)))}`;
    setText(li.querySelector(".ms-info"), info);
  });

  // sélecteur de listes : la liste ouverte, les autres qui tournent, et le détail de chaque liste
  let othersRunning = 0;
  document.querySelectorAll("#listBar .list-chip").forEach((chip) => {
    const l = C.getList(state, chip.dataset.list);
    const a = l && C.activeTask(state, l.id);
    const running = !!a && C.isRunning(state, l.id);
    const rem = a ? C.effectiveRemainingSec(state, a.id, t) : 0;
    if (running && l.id !== list.id) othersRunning++;
    chip.classList.toggle("running", running);
    chip.classList.toggle("paused", !!a && !running);
    chip.classList.toggle("overtime", !!a && rem < 0);
    setText(chip.querySelector(".chip-time"), a ? C.fmtTimer(rem) : "");
    setEmojiText(chip.querySelector(".chip-sub"), "", a ? a.emoji : null, a ? a.title : "", l ? `${l.tasks.length} tâche${l.tasks.length > 1 ? "s" : ""}` : "");
  });
  const ca = C.activeTask(state, list.id), cRun = !!ca && C.isRunning(state, list.id);
  const cRem = ca ? C.effectiveRemainingSec(state, ca.id, t) : 0;
  $("listPicker").classList.toggle("running", cRun);
  $("listPicker").classList.toggle("paused", !!ca && !cRun);
  $("listPicker").classList.toggle("overtime", !!ca && cRem < 0);
  setText($("curListTime"), ca ? C.fmtTimer(cRem) : "");
  $("othersBadge").hidden = !othersRunning;
  setText($("othersBadgeVis"), othersRunning ? `+${othersRunning} ⏱` : "");
  setText($("othersBadgeSr"), othersRunning ? `, ${othersRunning} autre${othersRunning > 1 ? "s" : ""} en cours` : "");

  if (view === "focus") renderFocus(list, t);
  document.title = C.tabTitle(state, t);
}

function renderFocus(list, t) {
  const act = C.activeTask(state, list.id);
  if (!act) return;
  const running = C.isRunning(state, list.id);
  const slot = C.plan(state, list.id, t).tasks.find((x) => x.taskId === act.id);
  const rem = slot ? C.shownSec(slot.adjustedSec) : C.remainingSec(state, act.id, t);
  const budget = slot ? slot.budgetSec : act.minutes * 60;
  setText($("focusList"), list.name);
  $("focusReset").hidden = C.elapsedSec(state, act.id, t) <= 0;
  setEmoji($("focusEmoji"), act.emoji, act.title);
  setText($("focusTitle"), act.title);
  setNotes($("focusNotes"), act.notes);
  setText($("focusTimer"), C.fmtTimer(rem));
  $("focusTimer").setAttribute("aria-label", `Temps restant ${C.fmtTimer(rem)} — modifier`);
  const frac = rem > 0 && budget > 0 ? Math.min(1, rem / budget) : 0;
  const style = state.settings.clockStyle;
  $("focusClock").className = `ring-wrap ${style}${C.inWarnZone(state, act.id, t) ? " warn" : ""}`;
  $("focusPie").toggleAttribute("hidden", style !== "pie");
  $("focusRingSvg").style.display = style === "ring" ? "" : "none";
  if (style === "pie") setDial($("pieWedge"), rem);
  $("focusTimer").classList.toggle("long", C.fmtTimer(rem).length > 5);
  const ring = $("ringProgress");
  ring.style.strokeDasharray = RING.toFixed(2);
  ring.style.strokeDashoffset = (RING * (1 - frac)).toFixed(2);
  $("viewFocus").classList.toggle("overtime", rem < 0);
  setButton($("focusToggle"), running ? "pause" : "play", running ? "Pause" : "Reprendre");
  setText($("focusState"), rem <= 0 ? "Temps écoulé" : running ? "En cours…" : "En pause");
  const nx = C.nextTask(state, list.id);
  setEmojiText($("focusNext"), "Ensuite : ", nx ? nx.emoji : null, nx ? nx.title : "", "Dernière tâche de la liste");
  $("focusSkip").disabled = list.tasks.length < 2;
}

// ------------------------------------------------------------ son & signaux
let audioCtx = null;
function unlockAudio() {
  if (audioCtx) return;
  try { const A = window.AudioContext || window.webkitAudioContext; if (A) audioCtx = new A(); } catch { audioCtx = null; }
}
// ------------------------------------------------------------ sons
// Synthèse additive (aucun fichier à charger) + légère réverbération.
// Note : { f: fréquence, at: départ (s), dur: durée (s), gain, p: [[rapport, gain relatif, facteur de durée]] }
// Une ou deux notes par son, rien au-dessus de 3 kHz, filtre adoucissant les aigus, signal identique à gauche et à droite.
const BELL = [[0.5, 0.16, 1.2], [1, 1, 1], [1.183, 0.28, 0.7], [1.506, 0.18, 0.6], [2, 0.22, 0.5], [2.514, 0.08, 0.35], [3.011, 0.05, 0.25]];
const SOFT = [[1, 1, 1], [2, 0.2, 0.6], [3, 0.05, 0.35]];
const WOOD = [[1, 1, 1], [3.93, 0.18, 0.2]];
const PLUCK = [[1, 1, 1], [2, 0.35, 0.55], [3, 0.12, 0.35]];
const SOUND_DEFS = {
  chime: { level: 1.35, notes: [{ f: 659, at: 0, dur: 1.8, gain: 0.3, p: SOFT }, { f: 988, at: 0.32, dur: 2.4, gain: 0.3, p: SOFT }] },
  bell: { level: 1, notes: [{ f: 880, at: 0, dur: 3, gain: 0.3, p: BELL }] },
  bowl: { level: 1, notes: [{ f: 523, at: 0, dur: 4, gain: 0.3, attack: 0.05, p: [[1, 1, 1], [1.004, 0.7, 1], [2.71, 0.28, 0.6], [5.15, 0.08, 0.35]] }] },
  marimba: { level: 1, notes: [{ f: 440, at: 0, dur: 1, gain: 0.42, p: WOOD }, { f: 659, at: 0.2, dur: 1.2, gain: 0.42, p: WOOD }] },
  harp: { level: 1, notes: [{ f: 523, at: 0, dur: 1.8, gain: 0.32, p: PLUCK }, { f: 784, at: 0.16, dur: 2.2, gain: 0.32, p: PLUCK }] },
};
function soundLength(type) { return Math.max(...SOUND_DEFS[type].notes.map((n) => n.at + n.dur)); }
function impulse(ctx, seconds) {
  const len = Math.floor(ctx.sampleRate * seconds), buf = ctx.createBuffer(2, len, ctx.sampleRate);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const mono = new Float32Array(len);
  for (let i = 0; i < len; i++) mono[i] = rnd() * Math.pow(1 - i / len, 3);
  buf.copyToChannel(mono, 0);
  buf.copyToChannel(mono, 1); // même réverbération des deux côtés : son centré
  return buf;
}
function soundChain(ctx) {
  const input = ctx.createGain(), dry = ctx.createGain(), wet = ctx.createGain(), conv = ctx.createConvolver();
  const soften = ctx.createBiquadFilter(), master = ctx.createGain();
  soften.type = "lowpass"; soften.frequency.value = 3200; soften.Q.value = 0.5;
  dry.gain.value = 0.9; wet.gain.value = 0.18; master.gain.value = 0.55;
  conv.normalize = true; conv.buffer = impulse(ctx, 1.4);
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
      const start = t0 + n.at, d = n.dur * dk, atk = n.attack || 0.006;
      o.type = "sine";
      o.frequency.value = n.f * ratio;
      env.gain.setValueAtTime(0.0001, start);
      env.gain.exponentialRampToValueAtTime(n.gain * g, start + atk);
      env.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(atk + 0.05, d));
      o.connect(env).connect(out);
      o.start(start);
      o.stop(start + d + 0.1);
    }
  }
}
let liveChain = null;
function playSound(type, volume = 1) {
  window.__sablierLastSound = type;
  if (!audioCtx) return;
  try {
    if (audioCtx.state === "suspended") audioCtx.resume();
    if (!liveChain) liveChain = soundChain(audioCtx);
    scheduleSound(audioCtx, liveChain, type, audioCtx.currentTime + 0.03, volume);
  } catch { /* son indisponible */ }
}
// Outils de vérification (utilisés par les tests).
window.__sablierSoundStats = () => Object.fromEntries(Object.entries(SOUND_DEFS).map(([k, def]) => {
  const counts = {};
  def.notes.forEach((n) => { counts[n.f] = (counts[n.f] || 0) + 1; });
  return [k, {
    minFreq: Math.min(...def.notes.flatMap((n) => n.p.map(([r]) => n.f * r))),
    maxFreq: Math.round(Math.max(...def.notes.flatMap((n) => n.p.map(([r]) => n.f * r)))),
    notes: def.notes.length,
    maxRepeat: Math.max(...Object.values(counts)),
    duration: Math.round(soundLength(k) * 100) / 100,
  }];
}));
async function renderSound(k) {
  const ctx = new OfflineAudioContext(2, Math.ceil(44100 * (soundLength(k) + 1.5)), 44100);
  scheduleSound(ctx, soundChain(ctx), k, 0.01);
  return ctx.startRendering();
}
window.__sablierRenderBalance = async () => {
  const out = {};
  for (const k of Object.keys(SOUND_DEFS)) {
    const buf = await renderSound(k);
    const rms = (ch) => { const d = buf.getChannelData(ch); let a = 0; for (const v of d) a += v * v; return Math.sqrt(a / d.length); };
    out[k] = { left: Math.round(rms(0) * 1e5) / 1e5, right: Math.round(rms(1) * 1e5) / 1e5 };
  }
  return out;
};
window.__sablierRenderPeaks = async () => {
  const out = {};
  for (const k of Object.keys(SOUND_DEFS)) {
    const ctx = new OfflineAudioContext(2, Math.ceil(44100 * (soundLength(k) + 1.7)), 44100);
    scheduleSound(ctx, soundChain(ctx), k, 0.01);
    const buf = await ctx.startRendering();
    let peak = 0;
    for (let ch = 0; ch < 2; ch++) for (const v of buf.getChannelData(ch)) peak = Math.max(peak, Math.abs(v));
    out[k] = Math.round(peak * 1000) / 1000;
  }
  return out;
};
function onWarn(w) {
  window.__sablierWarns++;
  if (state.settings.sound) playSound(state.settings.soundType, 0.45);
  const l = C.getList(state, w.listId), task = l && l.tasks.find((x) => x.id === w.taskId);
  if (l && l.id !== cur().id) showToast(`⏳ ${l.name} — « ${task ? task.title : ""} » : bientôt fini`, false);
}
function onTimeUp() {
  window.__sablierChimes++;
  if (state.settings.sound) playSound(state.settings.soundType);
  document.body.classList.add("timeup");
  setTimeout(() => document.body.classList.remove("timeup"), 3200);
}
function celebrate(listName) {
  const box = $("celebrate");
  $("celebrateTitle").textContent = "Liste terminée !";
  $("celebrateSub").textContent = listName;
  box.querySelectorAll(".confetti").forEach((c) => c.remove());
  const pl = C.palette(state.settings.accent, state.settings.harmony);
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
  setTimeout(() => { box.hidden = true; }, 3500);
}

// ------------------------------------------------------------ toast / fenêtres
function showToast(msg, withUndo) {
  $("toastMsg").textContent = msg;
  $("toastUndo").hidden = !withUndo;
  $("toast").hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $("toast").hidden = true; undoState = null; }, withUndo ? 6000 : 5000);
}
const SHEETS = ["listsSheet", "taskSheet", "listSheet", "routineMenu", "confirmSheet", "dataSheet", "deadlineSheet", "launchSheet", "shortcutsSheet", "emojiSheet"];
let sheetReturnFocus = null;
// Fenêtres accessibles : le focus entre dans la fenêtre, y reste (Tab boucle), et revient d'où il venait.
function openSheet(id) {
  const ae = document.activeElement;
  if (!anySheetOpen()) sheetReturnFocus = ae && ae !== document.body ? ae : null;
  $(id).hidden = false;
  // Au doigt, on ne place pas le focus dans un champ : ça ouvrirait le clavier ou le sélecteur d'heure.
  const coarse = window.matchMedia && window.matchMedia("(pointer: coarse)").matches;
  const first = coarse ? $(id).querySelector(".sheet-head .icon-btn, button")
    : $(id).querySelector("input:not([type=hidden]):not([disabled]), textarea, select, button:not([disabled]):not(.icon-btn)") || $(id).querySelector("button");
  if (first && !$(id).contains(document.activeElement)) first.focus({ preventScroll: true });
}
function closeSheets() {
  const wasOpen = anySheetOpen();
  const ae = document.activeElement;
  if (ae && ae.closest && ae.closest(".scrim")) ae.blur(); // sinon le champ masqué garde le clavier
  SHEETS.forEach((id) => { $(id).hidden = true; });
  confirmAction = null; sheetTaskId = null; routineMenuId = null; dlCarrier = undefined; launchRoutineId = null; pickerStep = null;
  if (wasOpen && sheetReturnFocus && document.contains(sheetReturnFocus) && sheetReturnFocus.offsetParent !== null) sheetReturnFocus.focus({ preventScroll: true });
  sheetReturnFocus = null;
}
document.addEventListener("keydown", (e) => {
  if (e.key !== "Tab" || !anySheetOpen()) return;
  const sh = SHEETS.map($).find((x) => !x.hidden);
  const f = [...sh.querySelectorAll("button, input, select, textarea, [tabindex]")].filter((x) => !x.disabled && x.offsetParent !== null && x.tabIndex >= 0);
  if (!f.length) return;
  const i = f.indexOf(document.activeElement);
  if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
  else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
});
const anySheetOpen = () => SHEETS.some((id) => !$(id).hidden);
function askConfirm(message, okLabel, action) {
  closeSheets();
  $("confirmMsg").textContent = message;
  $("confirmOk").textContent = okLabel;
  confirmAction = action;
  openSheet("confirmSheet");
  $("confirmOk").focus();
}
document.querySelectorAll(".scrim").forEach((s) => s.addEventListener("click", (e) => { if (e.target === s) closeSheets(); }));
$("confirmOk").addEventListener("click", () => { const a = confirmAction; closeSheets(); if (a) a(); });
$("confirmCancel").addEventListener("click", closeSheets);
$("toastUndo").addEventListener("click", () => {
  if (undoState) { const prev = undoState; undoState = null; commit(prev); }
  $("toast").hidden = true;
});

// ------------------------------------------------------------ actions minuteur
function toggleList(listId) { unlockAudio(); commit(C.toggleTimer(state, listId, now())); }
function completeIn(listId, taskId) {
  const l = C.getList(state, listId);
  const id = taskId || (l && l.active && l.active.taskId);
  const t = l && l.tasks.find((x) => x.id === id);
  if (!t) return;
  commit(C.completeTask(state, listId, now(), t.id), { undoable: true, toast: `« ${t.title} » terminée`, celebrateList: listId });
}

// carte « Maintenant »
$("nowToggle").addEventListener("click", () => toggleList(cur().id));
$("nowDone").addEventListener("click", () => { const h = cur().tasks[0]; if (h) completeIn(cur().id, h.id); });
$("nowFocus").addEventListener("click", () => {
  if (!C.activeTask(state, cur().id)) { unlockAudio(); commit(C.startTask(state, cur().id, null, now())); }
  go("focus");
});
// Sous une heure limite, on règle le temps AFFICHÉ (ajusté) ; les autres tâches du tronçon s'adaptent.
const hasDeadline = (l) => C.hasDeadlines(l);
function setShown(sec) {
  const l = cur();
  const r = C.setShownRemaining(state, l.id, sec, now());
  commit(r.state);
  if (r.capped) {
    const seg = C.plan(state, l.id, now()).segments[0];
    showToast(`Plus de temps avant la fin voulue${seg ? " de " + C.fmtClock(seg.deadlineAtMs) : ""}`, false);
  }
}
function adjustShown(deltaMin) {
  const l = cur();
  const head = C.activeTask(state, l.id) || l.tasks[0];
  if (!head) return;
  if (!hasDeadline(l)) { commit(C.adjustTime(state, l.id, deltaMin)); return; }
  setShown(Math.max(60, C.effectiveRemainingSec(state, head.id, now()) + deltaMin * 60));
}
$("nowMinus5").addEventListener("click", () => adjustShown(-5));
$("nowPlus5").addEventListener("click", () => adjustShown(5));
function resetTask(id) {
  if (id) commit(C.resetTime(state, id, now()), { undoable: true, toast: "Temps remis à zéro" });
}
$("nowReset").addEventListener("click", () => { const h = cur().tasks[0]; if (h) resetTask(h.id); });
$("focusReset").addEventListener("click", () => { const a = C.activeTask(state, cur().id); if (a) resetTask(a.id); });
$("nowLater").addEventListener("click", () => { const h = cur().tasks[0]; if (h) sendLater(h.id); });

// En faire la tâche en cours (carte « Maintenant ») : démarre si la liste tournait.
function promote(id) {
  const l = cur();
  if (!l.active && l.tasks[0] && l.tasks[0].id !== id) { commit(C.moveTaskToEdge(state, id, "top")); return; }
  commit(C.promoteTask(state, l.id, id, now()));
  const b = document.querySelector("#nowToggle");
  if (b) b.focus({ preventScroll: true });
}
function deleteWithUndo(id) {
  const l = listOf(id), t = l && l.tasks.find((x) => x.id === id);
  if (t) commit(C.deleteTask(state, id, now()), { undoable: true, toast: `« ${t.title} » supprimée` });
}
$("nowDelete").addEventListener("click", () => { const h = cur().tasks[0]; if (h) deleteWithUndo(h.id); });
function sendLater(id) {
  const t = listOf(id) && listOf(id).tasks.find((x) => x.id === id);
  if (t) commit(C.moveToLater(state, id, now()), { undoable: true, toast: `« ${t.title} » → Plus tard` });
}

// Cadran minuteur : 60 graduations, chiffres 0 à 55 dans le sens inverse des aiguilles (comme un Time Timer).
function buildDial(g) {
  const NS = "http://www.w3.org/2000/svg";
  for (let m = 0; m < 60; m++) {
    const a = (m / 60) * 2 * Math.PI, major = m % 5 === 0;
    const r1 = 95, r2 = major ? 83 : 89;
    const l = document.createElementNS(NS, "line");
    l.setAttribute("class", major ? "tick major" : "tick");
    l.setAttribute("x1", (120 - r1 * Math.sin(a)).toFixed(2)); l.setAttribute("y1", (120 - r1 * Math.cos(a)).toFixed(2));
    l.setAttribute("x2", (120 - r2 * Math.sin(a)).toFixed(2)); l.setAttribute("y2", (120 - r2 * Math.cos(a)).toFixed(2));
    g.appendChild(l);
  }
  for (let m = 0; m < 60; m += 5) {
    const a = (m / 60) * 2 * Math.PI;
    const t = document.createElementNS(NS, "text");
    t.setAttribute("class", "dial-num");
    t.setAttribute("x", (120 - 106 * Math.sin(a)).toFixed(2)); t.setAttribute("y", (120 - 106 * Math.cos(a)).toFixed(2));
    t.textContent = String(m);
    g.appendChild(t);
  }
}
document.querySelectorAll(".dial-marks").forEach(buildDial);
function setDial(path, remSec) {
  const f = C.dialFraction(remSec);
  path.setAttribute("d", C.piePath(f, 120, 120, 80));
  path.setAttribute("data-frac", String(Math.round(f * 1e4) / 1e4));
}

// Toucher le grand minuteur pour taper le temps restant (carte et focus).
function setupTimerEdit(displayId, wrapId, inputId, areaId) {
  const disp = $(displayId), wrap = $(wrapId), inp = $(inputId);
  let initial = "";
  const open = () => {
    if (!wrap.hidden) return;
    const l = cur();
    const head = C.activeTask(state, l.id) || l.tasks[0];
    if (!head) return;
    initial = C.fmtTimer(Math.max(0, C.effectiveRemainingSec(state, head.id, now())));
    inp.value = initial;
    disp.hidden = true;
    wrap.hidden = false;
    inp.focus();
    inp.select();
  };
  // N'applique que si la valeur a vraiment été modifiée : un toucher involontaire ne change rien.
  const close = (apply) => {
    if (wrap.hidden) return;
    const v = inp.value.trim();
    wrap.hidden = true;
    disp.hidden = false;
    if (!apply || v === initial) return;
    const sec = C.parseClock(v);
    if (sec === null) { showToast("Temps non reconnu", false); return; }
    setShown(sec);
  };
  disp.addEventListener("click", open);
  if (areaId) $(areaId).addEventListener("click", (e) => { if (!e.target.closest(".timer-input-wrap")) open(); });
  disp.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); open(); } });
  inp.addEventListener("keydown", (e) => {
    if (e.key === "Enter") { e.preventDefault(); close(true); }
    if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(false); }
  });
  inp.addEventListener("blur", () => close(true));
}
setupTimerEdit("nowTimer", "nowTimerWrap", "nowTimerInput", "nowClock");
setupTimerEdit("focusTimer", "focusTimerWrap", "focusTimerInput", "focusClock");
$("nowMenu").addEventListener("click", () => { const h = cur().tasks[0]; if (h) openTaskSheet(h.id); });

// saisie rapide
function quickAdd(position) {
  const input = $("quickAdd");
  if (commit(C.addTask(state, cur().id, { title: input.value }, { position })) || !input.value.trim()) input.value = "";
  input.focus();
}
$("quickAddForm").addEventListener("submit", (e) => { e.preventDefault(); quickAdd("bottom"); });
$("quickAddTop").addEventListener("click", () => quickAdd("top"));
$("quickAdd").addEventListener("keydown", (e) => { if (e.key === "Enter" && e.shiftKey) { e.preventDefault(); quickAdd("top"); } });

// file « À suivre »
$("taskList").addEventListener("click", (e) => {
  if (e.target.closest("[data-insert=close]")) { closeInsert(true); return; }
  const mb = e.target.closest(".milestone button[data-ms]");
  if (mb) {
    const l = cur(), carrier = mb.closest(".milestone").dataset.task || null;
    if (mb.dataset.ms === "remove") {
      commit(carrier ? C.setTaskFinishBy(state, carrier, null) : C.setListFinishBy(state, l.id, null), { undoable: true, toast: "Heure de fin voulue retirée" });
      return;
    }
    const i = carrier ? l.tasks.findIndex((x) => x.id === carrier) : l.tasks.length;
    const to = l.tasks[i + (mb.dataset.ms === "up" ? -1 : 1)];
    if (to) commit(C.moveFinishBy(state, l.id, carrier, to.id));
    const again = document.querySelector(`#taskList .milestone[data-task="${to ? to.id : ""}"] [data-ms="${mb.dataset.ms}"]`);
    if (again && !again.disabled) again.focus(); else { const m = document.querySelector("#taskList .milestone .ms-main"); if (m) m.focus(); }
    return;
  }
  const mm = e.target.closest(".ms-main");
  if (mm) { if (e.detail === 0) openDeadline(mm.closest(".milestone").dataset.task || null); return; }
  const b = e.target.closest("button[data-action]");
  if (!b) return;
  const id = b.closest(".task-card").dataset.id;
  if (b.dataset.action === "play") { unlockAudio(); commit(C.startTask(state, cur().id, id, now())); }
  if (b.dataset.action === "emoji") openTaskSheet(id, { emoji: true });
  if (b.dataset.action === "menu") openTaskSheet(id);
  if (b.dataset.action === "insert") { insertAfter = id; insertFocus = true; renderQueue(); }
  if (b.dataset.action === "top") promote(id);
  if (b.dataset.action === "bottom") commit(C.moveTaskToEdge(state, id, "bottom"));
  if (b.dataset.action === "up") {
    const l = cur(), i = l.tasks.findIndex((x) => x.id === id);
    if (i <= (l.active ? 1 : 0)) promote(id); else commit(C.moveTask(state, id, -1));
  }
  if (b.dataset.action === "reset") resetTask(id);
  if (b.dataset.action === "down") commit(C.moveTask(state, id, 1));
  if (b.dataset.action === "later") sendLater(id);
  if (b.dataset.action === "complete") completeIn(cur().id, id);
  if (b.dataset.action === "delete") {
    const t = cur().tasks.find((x) => x.id === id);
    if (t) commit(C.deleteTask(state, id, now()), { undoable: true, toast: `« ${t.title} » supprimée` });
  }
});
$("taskList").addEventListener("change", (e) => {
  const el = e.target, field = el.dataset.field;
  if (!field) return;
  const id = el.closest(".task-card").dataset.id;
  if (field === "duration") {
    const sec = C.parseDurationInput(el.value);
    if (sec !== null) commit(C.updateTask(state, id, { durationSec: sec }));
  } else commit(C.updateTask(state, id, { [field]: el.value }));
  const t = cur().tasks.find((x) => x.id === id);
  const shown = t && (field === "duration" ? C.fmtTimer(Math.round(t.minutes * 60)) : t[field]);
  if (t && shown !== el.value) el.value = shown;
});
$("taskList").addEventListener("keydown", (e) => {
  const f = e.target.dataset.field;
  if (!f) return;
  if (e.key === "Enter") { e.preventDefault(); e.target.blur(); }
  if (e.key === "Escape") {
    const t = cur().tasks.find((x) => x.id === e.target.closest(".task-card").dataset.id);
    if (t) e.target.value = f === "duration" ? C.fmtTimer(Math.round(t.minutes * 60)) : t[f];
    e.target.blur();
    e.stopPropagation();
  }
});
$("taskList").addEventListener("focusout", () => { setTimeout(() => { if (renderPending) render(); }, 0); });

// glisser-déposer (souris, tactile, stylet)
$("taskList").addEventListener("pointerdown", (e) => {
  // On glisse une tâche par sa colonne de flèches (pas par l'emoji), un jalon par son corps.
  const h = e.target.closest(".move-col, .ms-main");
  if (!h || e.button > 0) return;
  const li = h.closest(".task-card, .milestone");
  const fromCol = h.classList.contains("move-col");
  drag = { li, pointerId: e.pointerId, y0: e.clientY, moved: false, grabDy: e.clientY - li.getBoundingClientRect().top,
    startIndex: [...li.parentElement.children].indexOf(li), slop: e.pointerType === "mouse" ? 6 : 12, fromCol };
  // capture sur la flèche touchée : un simple toucher reste un clic sur cette flèche
  try { (e.target.closest("button") || h).setPointerCapture(e.pointerId); } catch { /* ignore */ }
  e.preventDefault();
});
const reduceMotion = () => window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
// Déplace `li` avant `ref` (ou à la fin) en animant les autres cartes depuis leur position visible (FLIP).
function moveWithAnimation(list, li, ref) {
  const sibs = [...list.children].filter((x) => x !== li);
  const before = new Map(sibs.map((x) => [x, x.getBoundingClientRect().top]));
  if (ref) list.insertBefore(li, ref); else list.appendChild(li);
  if (reduceMotion()) return;
  sibs.forEach((x) => { x.style.transition = "none"; x.style.transform = ""; });
  const after = sibs.map((x) => x.getBoundingClientRect().top);
  sibs.forEach((x, i) => { const dy = before.get(x) - after[i]; if (Math.abs(dy) > 0.5) x.style.transform = `translateY(${dy}px)`; });
  void list.offsetHeight;
  sibs.forEach((x) => { if (x.style.transform) { x.style.transition = "transform .18s ease"; x.style.transform = ""; } else x.style.transition = ""; });
}
// La carte tenue suit le doigt.
function followPointer(clientY) {
  const li = drag.li;
  li.style.transform = "";
  const top = li.getBoundingClientRect().top;
  li.style.transform = `translateY(${(clientY - drag.grabDy - top).toFixed(1)}px) scale(1.02)`;
}
window.addEventListener("pointermove", (e) => {
  if (!drag || e.pointerId !== drag.pointerId) return;
  if (!drag.moved && Math.abs(e.clientY - drag.y0) < drag.slop) return; // simple toucher, pas encore un glisser
  if (!drag.moved) { drag.moved = true; drag.li.classList.add("dragging"); $("taskList").classList.add("is-dragging"); }
  // défilement automatique près des bords pendant le glisser
  const mr = $("main").getBoundingClientRect();
  if (e.clientY < mr.top + 56) $("main").scrollTop -= 14;
  else if (e.clientY > mr.bottom - 56) $("main").scrollTop += 14;
  const hero = $("nowCard");
  const hr = hero.getBoundingClientRect();
  const qTop = $("taskList").getBoundingClientRect().top;
  drag.promote = !drag.li.classList.contains("milestone") && !hero.hidden && e.clientY <= Math.max(hr.bottom + 8, qTop - 4);
  hero.classList.toggle("drop-target", drag.promote);
  if (!drag.promote) {
    const list = $("taskList");
    let ref = null;
    for (const sib of [...list.children].filter((x) => x !== drag.li)) {
      const r = sib.getBoundingClientRect();
      const mid = r.top + r.height / 2 - (parseFloat((sib.style.transform.match(/translateY\((-?[\d.]+)px/) || [])[1]) || 0);
      if (e.clientY < mid) { ref = sib; break; }
    }
    if (ref ? drag.li.nextSibling !== ref : list.lastElementChild !== drag.li) moveWithAnimation(list, drag.li, ref);
  }
  followPointer(e.clientY);
});
// Au doigt, le « clic » qui suit le relâcher tomberait sur le fond de la fiche qu'on vient
// d'ouvrir et la refermerait : on l'ignore.
function swallowNextClick() {
  const swallow = (ev) => { ev.stopPropagation(); ev.preventDefault(); window.removeEventListener("click", swallow, true); };
  window.addEventListener("click", swallow, true);
  setTimeout(() => window.removeEventListener("click", swallow, true), 450);
}
function endDrag(e) {
  if (!drag || (e && e.pointerId !== drag.pointerId)) return;
  const l = cur();
  const ids = (l.tasks[0] ? [l.tasks[0].id] : []).concat([...$("taskList").querySelectorAll(".task-card")].map((x) => x.dataset.id));
  const { li, promote, startIndex, fromCol } = drag;
  const cancelled = !!e && e.type === "pointercancel";
  // un glisser qui ramène l'élément à sa place compte comme un simple toucher
  const moved = drag.moved && (promote || [...li.parentElement.children].indexOf(li) !== startIndex);
  li.classList.remove("dragging");
  $("taskList").classList.remove("is-dragging");
  [...$("taskList").children].forEach((x) => { x.style.transform = ""; x.style.transition = ""; });
  $("nowCard").classList.remove("drop-target");
  drag = null;
  if (cancelled) { render(); return; }
  if (li.classList.contains("milestone")) {
    const from = li.dataset.task || null;
    if (!moved) { swallowNextClick(); openDeadline(from); return; }
    let prev = li.previousElementSibling;
    while (prev && !prev.classList.contains("task-card")) prev = prev.previousElementSibling;
    const to = prev ? prev.dataset.id : l.tasks[0] && l.tasks[0].id;
    if (!to || !commit(C.moveFinishBy(state, l.id, from, to))) render();
    return;
  }
  if (!moved) return; // simple toucher d'une flèche : son clic fait l'action
  if (fromCol) swallowNextClick(); // le relâchement sur une flèche ne doit pas aussi la déclencher
  const next = promote ? C.promoteTask(state, l.id, li.dataset.id, now()) : C.reorderTasks(state, l.id, ids);
  if (!commit(next)) render();
}
window.addEventListener("pointerup", endDrag);
window.addEventListener("pointercancel", endDrag);

// Champs de durée : tout est sélectionné en entrant, on tape directement la nouvelle valeur (sans effacer).
let justFocused = null;
document.addEventListener("focusin", (e) => {
  const el = e.target;
  if (!(el instanceof HTMLInputElement) || !el.matches(".task-dur, .re-dur, .dur-input, input[inputmode=decimal]")) return;
  justFocused = el;
  setTimeout(() => { try { el.select(); } catch { /* ignore */ } }, 0);
});
// le relâchement du clic qui a donné le focus ne doit pas défaire la sélection
document.addEventListener("mouseup", (e) => { if (justFocused && e.target === justFocused) e.preventDefault(); justFocused = null; }, true);

// ------------------------------------------------------------ menu d'une tâche
// Sélecteur d'emoji : ≈ 1 800 emojis (données françaises chargées à la demande), catégories, recherche, récents.
const EMOJI_GROUPS = [[0, "😀", "Smileys"], [1, "🧑", "Personnes"], [3, "🐱", "Animaux et nature"], [4, "🍔", "Nourriture"],
  [5, "✈️", "Voyages et lieux"], [6, "⚽", "Activités"], [7, "💡", "Objets"], [8, "❤️", "Symboles"], [9, "🏁", "Drapeaux"]];
let emojiData = null, emojiLoading = null, emojiGroup = 7;
function loadEmojiData() {
  if (!emojiLoading) emojiLoading = fetch("vendor/emoji-fr.json").then((r) => r.json()).then((d) => { emojiData = d; C.registerEmojiData(d); window.__sablierEmojiReady = true; return d; })
    .catch(() => (emojiData = EMOJI_CHOICES.map((e) => [e, "", "", 7])));
  return emojiLoading;
}
function recentEmoji() { try { return JSON.parse(localStorage.getItem("sablier.recentEmoji")) || []; } catch { return []; } }
function pushRecent(e) {
  const r = [e, ...recentEmoji().filter((x) => x !== e)].slice(0, 16);
  try { localStorage.setItem("sablier.recentEmoji", JSON.stringify(r)); } catch { /* stockage indisponible */ }
}
const emojiBtn = (e, label) => `<button type="button" class="emoji-opt${e === sheetEmoji ? " sel" : ""}" data-emoji="${esc(e)}" title="${esc(label || "")}" aria-label="${esc(label || e)}">${esc(e)}</button>`;
$("emojiCats").innerHTML = EMOJI_GROUPS.map(([g, e, name]) => `<button type="button" class="emoji-cat" data-group="${g}" role="tab" title="${name}" aria-label="${name}">${e}</button>`).join("");
function renderEmojiGrid() {
  const q = $("emojiSearch").value;
  $("emojiCats").querySelectorAll(".emoji-cat").forEach((b) => b.setAttribute("aria-selected", String(!q.trim() && +b.dataset.group === emojiGroup)));
  if (!emojiData) { $("emojiGrid").innerHTML = `<p class="emoji-empty">Chargement…</p>`; return; }
  const rows = q.trim() ? C.searchEmoji(emojiData, q).slice(0, 240) : emojiData.filter((r) => r[3] === emojiGroup);
  $("emojiGrid").innerHTML = rows.length ? rows.map((r) => emojiBtn(r[0], r[1])).join("") : `<p class="emoji-empty">Aucun emoji pour « ${esc(q)} »</p>`;
  $("emojiGrid").scrollTop = 0;
}
function renderRecent() {
  const r = recentEmoji();
  $("emojiRecentWrap").hidden = r.length === 0;
  $("emojiRecent").innerHTML = r.map((e) => emojiBtn(e)).join("");
}
function openStepEmoji(i) {
  closeSheets();
  pickerStep = i;
  sheetEmoji = draft.items[i].emoji;
  $("emojiSheetTitle").textContent = `Emoji de « ${draft.items[i].title} »`;
  $("emojiSheetBody").appendChild($("emojiPicker"));
  $("emojiSearch").value = "";
  const f = emojiData && emojiData.find((r) => r[0] === sheetEmoji);
  if (f) emojiGroup = f[3];
  openSheet("emojiSheet");
  showPicker(true);
  $("emojiSearch").focus();
}
function setSheetEmoji(e) {
  if (pickerStep !== null && draft && draft.items[pickerStep]) {
    const i = pickerStep;
    draft.items[i].emoji = e;
    pushRecent(e);
    closeSheets();
    renderEditorItems();
    const btn = document.querySelector(`#reItems .re-item[data-i="${i}"] .re-emoji`);
    if (btn) btn.focus();
    return;
  }
  sheetEmoji = e;
  setEmoji($("tsEmojiPreview"), e, $("tsTitle").value);
  document.querySelectorAll("#taskSheet .emoji-opt").forEach((b) => b.classList.toggle("sel", b.dataset.emoji === e));
}
$("emojiCats").addEventListener("click", (e) => {
  const b = e.target.closest(".emoji-cat"); if (!b) return;
  emojiGroup = +b.dataset.group; $("emojiSearch").value = ""; renderEmojiGrid();
});
$("emojiSearch").addEventListener("input", renderEmojiGrid);
$("emojiSearch").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); const first = $("emojiGrid").querySelector(".emoji-opt"); if (first) setSheetEmoji(first.dataset.emoji); } });
for (const id of ["emojiGrid", "emojiRecent"]) {
  $(id).addEventListener("click", (e) => { const b = e.target.closest(".emoji-opt"); if (b) setSheetEmoji(b.dataset.emoji); });
}
function showPicker(show) {
  $("emojiPicker").hidden = !show;
  $("tsEmojiPreview").setAttribute("aria-expanded", String(show));
  if (show) { renderRecent(); renderEmojiGrid(); loadEmojiData().then(() => { if (!$("emojiPicker").hidden) renderEmojiGrid(); }); }
}
$("tsEmojiPreview").addEventListener("click", () => showPicker($("emojiPicker").hidden));
function openTaskSheet(id, { emoji = false } = {}) {
  const l = listOf(id);
  if (!l) return;
  const idx = l.tasks.findIndex((t) => t.id === id);
  const t = l.tasks[idx];
  closeSheets();
  document.querySelector("#taskSheet .ts-edit").after($("emojiPicker"));
  sheetTaskId = id;
  $("tsTitle").value = t.title;
  $("tsDuration").value = C.fmtTimer(Math.round(t.minutes * 60));
  $("tsFinishBy").value = Number.isFinite(t.finishByMs) ? C.fmtClock(t.finishByMs) : "";
  $("tsNotes").value = t.notes || "";
  $("tsPlannedStart").value = t.plannedStart || "";
  sheetEmoji = t.emoji;
  setEmoji($("tsEmojiPreview"), t.emoji, t.title);
  $("emojiSearch").value = "";
  const found = emojiData && emojiData.find((r) => r[0] === t.emoji);
  if (found) emojiGroup = found[3];
  loadEmojiData().then(() => { if (sheetTaskId === id) { const f = emojiData.find((r) => r[0] === t.emoji); if (f && !$("emojiSearch").value) emojiGroup = f[3]; if (!$("emojiPicker").hidden) renderEmojiGrid(); } });
  showPicker(emoji);
  const minIdx = l.active ? 1 : 0;
  // Supprimer n'est dans le menu que pour la tâche en tête (les autres ont le bouton sur leur carte).
  $("taskSheet").querySelector('[data-ts="delete"]').hidden = idx !== 0;
  const others = state.lists.filter((x) => x.id !== l.id);
  $("tsMove").hidden = others.length === 0;
  $("tsMove").innerHTML = others.length ? `<span>Déplacer vers</span>` + others.map((x) => `<button data-ts="move" data-list="${esc(x.id)}">${esc(x.name)}</button>`).join("") : "";
  openSheet("taskSheet");
}
$("tsEmojiAuto").addEventListener("click", () => setSheetEmoji(pickerStep !== null && draft ? C.suggestEmoji(draft.items[pickerStep].title) : C.emojiFor(state, $("tsTitle").value)));
$("emojiSheetClose").addEventListener("click", closeSheets);
$("nowEmoji").addEventListener("click", () => { const h = cur().tasks[0]; if (h) openTaskSheet(h.id, { emoji: true }); });
$("tsClose").addEventListener("click", closeSheets);
function saveTaskSheet() {
  const id = sheetTaskId;
  if (!id) return;
  const l = listOf(id), t = l && l.tasks.find((x) => x.id === id);
  const patch = { title: $("tsTitle").value };
  if (t && sheetEmoji !== t.emoji) patch.emoji = sheetEmoji;
  if (t && sheetEmoji !== t.emoji) pushRecent(sheetEmoji);
  if (t && C.fmtTimer(Math.round(t.minutes * 60)) !== $("tsDuration").value.trim()) {
    const sec = C.parseDurationInput($("tsDuration").value);
    if (sec !== null) patch.durationSec = sec;
  }
  if (t && ($("tsNotes").value.trim() !== (t.notes || ""))) patch.notes = $("tsNotes").value;
  if (t && ($("tsPlannedStart").value !== (t.plannedStart || ""))) patch.plannedStart = $("tsPlannedStart").value;
  const fb = $("tsFinishBy").value;
  const had = t && Number.isFinite(t.finishByMs) ? C.fmtClock(t.finishByMs) : "";
  closeSheets();
  let next = C.updateTask(state, id, patch);
  if (t && fb !== had) next = C.setTaskFinishBy(next, id, fb ? toDeadlineMs(fb) : null);
  commit(next);
}
$("tsSave").addEventListener("click", saveTaskSheet);
// × : retire l'heure tout de suite (sans ouvrir le sélecteur d'heure), annulable.
$("tsFinishClear").addEventListener("click", () => {
  $("tsFinishBy").value = "";
  const id = sheetTaskId, l = id && listOf(id), t = l && l.tasks.find((x) => x.id === id);
  if (t && Number.isFinite(t.finishByMs)) commit(C.setTaskFinishBy(state, id, null), { undoable: true, toast: "Heure de fin voulue retirée" });
});
$("tsFinishBy").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); saveTaskSheet(); } });
[$("tsTitle"), $("tsDuration")].forEach((el) => el.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); saveTaskSheet(); } }));
$("taskSheet").addEventListener("click", (e) => {
  const b = e.target.closest("[data-ts]");
  if (!b || !sheetTaskId) return;
  const id = sheetTaskId, l = listOf(id), t = l && l.tasks.find((x) => x.id === id);
  if (!t) return;
  closeSheets();
  switch (b.dataset.ts) {
    case "dup": commit(C.duplicateTask(state, id)); break;
    case "delete": commit(C.deleteTask(state, id, now()), { undoable: true, toast: `« ${t.title} » supprimée` }); break;
    case "move": {
      const target = C.getList(state, b.dataset.list);
      commit(C.moveTaskToList(state, id, b.dataset.list, now()), { undoable: true, toast: `« ${t.title} » → ${target ? target.name : ""}` });
      break;
    }
  }
});

// ------------------------------------------------------------ listes
$("listPrev").addEventListener("click", () => stepList(-1));
$("listNext").addEventListener("click", () => stepList(1));
$("listPicker").addEventListener("click", () => { closeSheets(); openSheet("listsSheet"); const sel = $("listBar").querySelector('[aria-pressed="true"]'); if (sel) sel.focus(); });
$("listsClose").addEventListener("click", closeSheets);
$("doneToggle").addEventListener("click", () => commit(C.updateSettings(state, { showDone: !state.settings.showDone })));
$("listDone").addEventListener("click", (e) => {
  const b = e.target.closest('button[data-action="restore"]'); if (!b) return;
  commit(C.reopenDone(state, b.closest(".row").dataset.id, cur().id), { toast: "Tâche remise dans la liste" });
});
// Pastille : la teinte vive et la teinte lisible de chaque couleur.
$("setAccent").innerHTML = C.ACCENTS.map((k) => { const p = C.palette(k); return `<button type="button" data-accent="${k}" style="--sw:linear-gradient(135deg,${p.pop} 50%,${p.accent} 50%);background:var(--sw)" title="${ACCENT_NAMES[k]}" aria-label="${ACCENT_NAMES[k]}" aria-pressed="false"></button>`; }).join("");
// Harmonies : chaque choix montre ses trois couleurs pour l'accent en cours.
let harmonyFor = "";
function renderHarmonies() {
  const s = state.settings;
  if (harmonyFor !== s.accent) {
    harmonyFor = s.accent;
    $("setHarmony").innerHTML = C.HARMONIES.map((h) => {
      const p = C.palette(s.accent, h);
      return `<button type="button" data-harmony="${h}" aria-pressed="false"><span class="hm-dots" aria-hidden="true"><i style="background:${p.accent}"></i><i style="background:${p.accent2}"></i><i style="background:${p.accent3}"></i></span><span class="hm-name">${HARMONY_NAMES[h]}</span></button>`;
    }).join("");
  }
  $("setHarmony").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.harmony === s.harmony)));
}
$("setHarmony").addEventListener("click", (e) => { const b = e.target.closest("[data-harmony]"); if (b) commit(C.updateSettings(state, { harmony: b.dataset.harmony })); });
$("setAccent").addEventListener("click", (e) => { const b = e.target.closest("[data-accent]"); if (b) commit(C.updateSettings(state, { accent: b.dataset.accent })); });
$("setAutoAdvance").addEventListener("change", (e) => commit(C.updateSettings(state, { autoAdvance: e.target.checked })));
$("setClock").addEventListener("change", (e) => commit(C.updateSettings(state, { clockStyle: e.target.value })));
$("setRoutineInsert").addEventListener("change", (e) => commit(C.updateSettings(state, { routineInsert: e.target.value })));
$("setWarn").addEventListener("change", (e) => commit(C.updateSettings(state, { warnPercent: e.target.value })));
$("setOngoing").addEventListener("change", (e) => {
  try { localStorage.setItem("sablier.ongoing", e.target.checked ? "on" : "off"); } catch { /* indisponible */ }
  syncOngoing(state, now(), { enabled: ongoingEnabled() });
});
async function renderBattery() {
  if (!isNative()) return;
  const st = await batteryStatus();
  $("batteryState").textContent = !st ? "" : st.unrestricted ? "Non restreinte" : "Restreinte : synchro ralentie en veille";
  $("batteryBtn").hidden = !st || st.unrestricted;
}
$("batteryBtn").addEventListener("click", () => { openBatterySettings(); setTimeout(renderBattery, 1500); });
document.addEventListener("visibilitychange", () => { if (!document.hidden) renderBattery(); });
$("setAlarmScope").addEventListener("change", (e) => {
  try { localStorage.setItem("sablier.alarmScope", e.target.value); } catch { /* indisponible */ }
  syncAlarms(state, now(), alarmOpts());
});
$("setShowDone").addEventListener("change", (e) => commit(C.updateSettings(state, { showDone: e.target.checked })));
$("listBar").addEventListener("click", (e) => {
  const c = e.target.closest(".list-chip");
  if (!c) return;
  closeSheets();
  commit(C.setCurrentList(state, c.dataset.list));
  if (view !== "list") go("list");
});
$("addList").addEventListener("click", () => {
  closeSheets();
  listSheetMode = "create";
  $("listSheetTitle").textContent = "Nouvelle liste";
  $("listName").value = "";
  $("listSave").textContent = "Créer la liste";
  $("listExtra").hidden = true;
  openSheet("listSheet");
  $("listName").focus();
});
$("listMenu").addEventListener("click", () => {
  closeSheets();
  const l = cur();
  listSheetMode = "edit";
  $("listSheetTitle").textContent = `Liste « ${l.name} »`;
  $("listName").value = l.name;
  $("listSave").textContent = "Renommer";
  $("listExtra").hidden = false;
  $("listDelete").disabled = state.lists.length < 2;
  $("listToRoutine").disabled = l.tasks.length === 0;
  openSheet("listSheet");
});
function saveListSheet() {
  const name = $("listName").value;
  const mode = listSheetMode, id = cur().id;
  closeSheets();
  if (mode === "create") commit(C.createList(state, name));
  else commit(C.renameList(state, id, name));
  if (view !== "list") go("list");
}
$("listSave").addEventListener("click", saveListSheet);
$("listName").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); saveListSheet(); } });
$("listClose").addEventListener("click", closeSheets);
$("listDelete").addEventListener("click", () => {
  const l = cur();
  askConfirm(`Supprimer la liste « ${l.name} »${l.tasks.length ? ` et ses ${plural(l.tasks.length, "tâche")}` : ""} ?`, "Supprimer",
    () => commit(C.deleteList(state, l.id, now()), { undoable: true, toast: `Liste « ${l.name} » supprimée` }));
});
$("listToRoutine").addEventListener("click", () => {
  const l = cur();
  closeSheets();
  commit(C.saveListAsRoutine(state, l.id, l.name), { toast: `Routine « ${l.name} » enregistrée` });
});

// ------------------------------------------------------------ plus tard / terminées
$("laterList").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-action]"); if (!b) return;
  const id = b.closest(".row").dataset.id;
  if (b.dataset.action === "reactivate") commit(C.reactivateLater(state, id, cur().id), { toast: `Remise dans « ${cur().name} »` });
  if (b.dataset.action === "delete-later") commit(C.deleteLater(state, id), { undoable: true, toast: "Tâche supprimée" });
});
$("doneList").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-action]"); if (!b) return;
  if (b.dataset.action === "reopen") commit(C.reopenDone(state, b.closest(".row").dataset.id, cur().id), { toast: "Tâche remise dans sa liste" });
});
$("clearDone").addEventListener("click", () => askConfirm("Vider l'historique des tâches terminées ?", "Vider", () => commit(C.clearDone(state), { undoable: true, toast: "Historique vidé" })));

// ------------------------------------------------------------ routines
$("routineList").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-action]"); if (!b) return;
  const r = state.routines.find((x) => x.id === b.closest(".row").dataset.id); if (!r) return;
  if (b.dataset.action === "launch") { unlockAudio(); openLaunch(r); }
  if (b.dataset.action === "edit") openEditor(r);
  if (b.dataset.action === "more") {
    closeSheets();
    routineMenuId = r.id;
    $("routineMenuTitle").textContent = r.name;
    $("routineMenu").querySelector('[data-rm="append"]').textContent = state.settings.routineInsert === "top" ? `➕ Ajouter en haut de « ${cur().name} »` : `➕ Ajouter en bas de « ${cur().name} »`;
    $("routineMenu").querySelector('[data-rm="replace"]').textContent = `↺ Remplacer le contenu de « ${cur().name} »`;
    openSheet("routineMenu");
  }
});
$("rmClose").addEventListener("click", closeSheets);
$("routineMenu").addEventListener("click", (e) => {
  const b = e.target.closest("[data-rm]"); if (!b) return;
  const r = state.routines.find((x) => x.id === routineMenuId); if (!r) return;
  const l = cur();
  closeSheets();
  const load = (mode) => { commit(C.loadRoutine(state, r.id, l.id, mode), { undoable: true, toast: `Routine « ${r.name} » chargée dans « ${l.name} »` }); go("list"); };
  switch (b.dataset.rm) {
    case "append": load(state.settings.routineInsert === "top" ? "top" : "append"); break;
    case "replace":
      if (l.tasks.length) askConfirm(`Remplacer les ${plural(l.tasks.length, "tâche")} de « ${l.name} » par la routine « ${r.name} » ?`, "Remplacer", () => load("replace"));
      else load("replace");
      break;
    case "edit": openEditor(r); break;
    case "delete": askConfirm(`Supprimer la routine « ${r.name} » ?`, "Supprimer", () => commit(C.deleteRoutine(state, r.id), { undoable: true, toast: "Routine supprimée" })); break;
  }
});
$("newRoutineBtn").addEventListener("click", () => openEditor(null));

// éditeur
function openEditor(r) {
  draft = r ? { id: r.id, name: r.name, items: r.items.map((it) => ({ ...it })), timing: r.timing ? { ...r.timing } : null } : { id: null, name: "", items: [], timing: null };
  $("reHeading").textContent = r ? "Modifier la routine" : "Nouvelle routine";
  $("reName").value = draft.name;
  $("reAdd").value = "";
  $("reError").hidden = true;
  $("reTime").value = draft.timing ? draft.timing.time : "";
  renderEditorItems();
  go("routine-edit");
  if (!r) $("reName").focus();
}
function editorTotal() {
  const mins = draft.items.reduce((a, it) => a + (parseInt(it.minutes, 10) || 0), 0);
  $("reTotal").textContent = `${plural(draft.items.length, "étape")} · ${C.fmtDuration(mins)}`;
  renderTiming();
}
function renderTiming() {
  const mode = draft.timing ? draft.timing.mode : ($("reTimeWrap").hidden ? "none" : draft.pendingMode || "none");
  document.querySelectorAll("[data-timing]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.timing === mode)));
  $("reTimeWrap").hidden = mode === "none";
  $("reTimeLbl").textContent = mode === "start" ? "Commencer à" : "Finir à";
  const w = draft.timing ? C.routineWindow({ items: draft.items.map((it) => ({ minutes: parseInt(it.minutes, 10) || 0 })), timing: draft.timing }) : null;
  $("reWindow").textContent = !w ? "" : draft.timing.mode === "start" ? `→ fin estimée à ${w.end}` : `→ à commencer au plus tard à ${w.start}`;
}
function updateDraftTiming() {
  const mode = draft.pendingMode;
  const v = $("reTime").value;
  draft.timing = mode && mode !== "none" && /^\d{1,2}:\d{2}$/.test(v) ? { mode, time: v } : null;
  renderTiming();
}
document.querySelectorAll("[data-timing]").forEach((b) => b.addEventListener("click", () => {
  draft.pendingMode = b.dataset.timing;
  if (b.dataset.timing === "none") { draft.timing = null; $("reTimeWrap").hidden = true; }
  else $("reTimeWrap").hidden = false;
  updateDraftTiming();
  if (b.dataset.timing !== "none") $("reTime").focus();
}));
$("reTime").addEventListener("input", updateDraftTiming);
function renderEditorItems() {
  const n = draft.items.length;
  $("reItems").innerHTML = draft.items.map((it, i) => `<li class="re-item" data-i="${i}">
  <span class="re-num">${i + 1}</span>
  <button type="button" class="re-emoji" data-action="emoji" aria-label="Changer l'emoji de l'étape" title="Changer l'emoji">${emojiHTML(it.emoji || C.DEFAULT_EMOJI, it.title)}</button>
  <input class="re-title" data-f="title" value="${esc(it.title)}" aria-label="Titre de l'étape">
  <input class="re-dur" data-f="dur" type="text" inputmode="decimal" autocomplete="off" value="${C.fmtTimer(Math.round((parseInt(it.minutes, 10) || 1) * 60))}" aria-label="Durée de l'étape (mm:ss, ou hh:mm:ss)">
  <span class="re-tools">
    <button class="icon-btn" data-action="up" aria-label="Monter"${i === 0 ? " disabled" : ""}>${icon("up")}</button>
    <button class="icon-btn" data-action="down" aria-label="Descendre"${i === n - 1 ? " disabled" : ""}>${icon("down")}</button>
    <button class="icon-btn" data-action="remove" aria-label="Retirer">${icon("x")}</button>
  </span>
</li>`).join("");
  editorTotal();
}
$("reItems").addEventListener("input", (e) => {
  const li = e.target.closest(".re-item"), f = e.target.dataset.f;
  if (!li || !f) return;
  const it = draft.items[+li.dataset.i];
  if (f === "title") {
    // l'emoji automatique suit le titre ; un emoji choisi à la main est conservé
    if (!it.emoji || it.emoji === C.suggestEmoji(it.title)) {
      it.emoji = C.suggestEmoji(e.target.value);
      li.querySelector(".re-emoji").innerHTML = emojiHTML(it.emoji, e.target.value);
    }
  }
  if (f === "dur") {
    const sec = C.parseDurationInput(e.target.value);
    if (sec !== null) it.minutes = Math.max(1, Math.min(600, Math.round(sec / 60)));
  } else it[f] = e.target.value;
  editorTotal();
});
$("reItems").addEventListener("change", (e) => {
  if (!e.target.classList.contains("re-dur")) return;
  const it = draft.items[+e.target.closest(".re-item").dataset.i];
  e.target.value = C.fmtTimer(Math.round((parseInt(it.minutes, 10) || 1) * 60));
});
$("reItems").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-action]"); if (!b) return;
  const i = +b.closest(".re-item").dataset.i, items = draft.items;
  if (b.dataset.action === "emoji") { openStepEmoji(i); return; }
  if (b.dataset.action === "remove") items.splice(i, 1);
  if (b.dataset.action === "up" && i > 0) [items[i - 1], items[i]] = [items[i], items[i - 1]];
  if (b.dataset.action === "down" && i < items.length - 1) [items[i + 1], items[i]] = [items[i], items[i + 1]];
  renderEditorItems();
});
$("reName").addEventListener("input", (e) => { draft.name = e.target.value; });
$("reAddForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const p = C.parseQuickAdd($("reAdd").value);
  if (p.title) {
    draft.items.push({ title: p.title, emoji: C.suggestEmoji(p.title), minutes: p.minutes ?? state.settings.defaultMinutes });
    renderEditorItems();
    $("reError").hidden = true;
  }
  $("reAdd").value = "";
  $("reAdd").focus();
});
$("reSave").addEventListener("click", () => {
  draft.name = $("reName").value;
  const next = draft.id ? C.updateRoutine(state, draft.id, { name: draft.name, items: draft.items, timing: draft.timing }) : C.createRoutine(state, draft.name, draft.items, draft.timing);
  if (next === state) {
    $("reError").textContent = !draft.name.trim() ? "Donne un nom à la routine." : "Ajoute au moins une étape.";
    $("reError").hidden = false;
    return;
  }
  const name = draft.name.trim();
  draft = null;
  commit(next, { toast: `Routine « ${name} » enregistrée` });
  go("routines");
});
$("reCancel").addEventListener("click", () => { draft = null; go("routines"); });

// ------------------------------------------------------------ focus
$("focusBack").addEventListener("click", () => go("list"));
$("focusToggle").addEventListener("click", () => toggleList(cur().id));
$("focusDone").addEventListener("click", () => completeIn(cur().id));
$("focusSkip").addEventListener("click", () => commit(C.skipTask(state, cur().id, now())));
$("focusPlus1").addEventListener("click", () => adjustShown(1));
$("focusPlus5").addEventListener("click", () => adjustShown(5));
$("focusMinus5").addEventListener("click", () => adjustShown(-5));
$("celebrate").addEventListener("click", () => { $("celebrate").hidden = true; });

// ------------------------------------------------------------ onglets & réglages
$("tabbar").addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) go(b.dataset.tab); });
$("setSound").addEventListener("change", (e) => commit(C.updateSettings(state, { sound: e.target.checked })));
$("setAuto").addEventListener("change", (e) => commit(C.updateSettings(state, { autoStartNext: e.target.checked })));
$("setDefault").addEventListener("change", (e) => { if (!commit(C.updateSettings(state, { defaultMinutes: e.target.value }))) e.target.value = state.settings.defaultMinutes; });
$("setTheme").addEventListener("change", (e) => commit(C.updateSettings(state, { theme: e.target.value })));
$("setStyle").addEventListener("change", (e) => commit(C.updateSettings(state, { style: e.target.value })));
$("setTint").addEventListener("change", (e) => commit(C.updateSettings(state, { tint: e.target.value })));
$("testSound").addEventListener("click", () => { unlockAudio(); playSound(state.settings.soundType); });
$("setSoundType").addEventListener("change", (e) => { unlockAudio(); commit(C.updateSettings(state, { soundType: e.target.value })); playSound(state.settings.soundType); });

// ------------------------------------------------------------ clavier
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (anySheetOpen()) { closeSheets(); return; }
    if (!$("celebrate").hidden) { $("celebrate").hidden = true; return; }
    if (view === "focus") go("list");
    return;
  }
  const tag = e.target && e.target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || anySheetOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
  if (view === "routine-edit") return;
  const l = cur(), head = C.activeTask(state, l.id) || l.tasks[0];
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (e.key === "?") { e.preventDefault(); openShortcuts(); }
  else if (k === "n") { e.preventDefault(); if (view !== "list") go("list"); $("quickAdd").focus(); }
  else if (e.key === " ") { if (e.target.closest && e.target.closest("button")) return; e.preventDefault(); toggleList(l.id); }
  else if (k === "t") { if (head) completeIn(l.id, head.id); }
  else if (k === "s") commit(C.skipTask(state, l.id, now()));
  else if (k === "l") { if (head) sendLater(head.id); }
  else if (k === "e") { if (head) openTaskSheet(head.id); }
  else if (e.key === "+" || e.key === "=") adjustShown(5);
  else if (e.key === "-" || e.key === "−") adjustShown(-5);
  else if (k === "h") { if (view !== "list") go("list"); openDeadline("new"); }
  else if (k === "f") {
    if (view === "focus") go("list");
    else if (head) { if (!C.activeTask(state, l.id)) { unlockAudio(); commit(C.startTask(state, l.id, null, now())); } go("focus"); }
  }
  else if (/^[1-5]$/.test(e.key)) go(["list", "later", "done", "routines", "settings"][+e.key - 1]);
  else if (e.key === "[" || e.key === "]") stepList(e.key === "]" ? 1 : -1);
});


// ------------------------------------------------------------ heures de fin voulues (jalons)
// Heure du jour → horodatage ; une heure déjà passée aujourd'hui vise demain.
function toDeadlineMs(hhmm) {
  const t = now();
  let ms = C.timeOfDayToMs(t, hhmm);
  if (ms === null) return null;
  if (ms <= t) ms += 24 * 3600 * 1000;
  return ms;
}
const roundUp5 = (ms) => { const step = 5 * 60 * 1000; return Math.ceil(ms / step) * step; };
function openDeadline(carrier) {
  const l = cur();
  if (!l.tasks.length) return;
  closeSheets();
  let ms;
  if (carrier === "new") {
    const lastT = l.tasks[l.tasks.length - 1];
    if (Number.isFinite(lastT.finishByMs)) carrier = lastT.id;
  }
  if (carrier === "new") {
    const p = C.plan(state, l.id, now());
    ms = roundUp5(p.tasks[p.tasks.length - 1].endAtMs);
  } else {
    const t = carrier ? l.tasks.find((x) => x.id === carrier) : null;
    ms = carrier ? t && t.finishByMs : l.finishByMs;
    if (!Number.isFinite(ms)) return;
  }
  dlCarrier = carrier;
  const after = carrier && carrier !== "new" ? l.tasks.find((x) => x.id === carrier) : l.tasks[l.tasks.length - 1];
  $("dlNote").textContent = `Après « ${after.title} »`;
  $("dlTime").value = C.fmtClock(ms);
  $("dlRemove").hidden = carrier === "new";
  openSheet("deadlineSheet");
  if (!(window.matchMedia && window.matchMedia("(pointer: coarse)").matches)) $("dlTime").focus();
  previewDeadline();
}
function deadlineDraft() {
  const l = cur();
  const ms = toDeadlineMs($("dlTime").value);
  if (ms === null) return null;
  const carrier = dlCarrier === "new" ? l.tasks[l.tasks.length - 1].id : dlCarrier;
  return carrier ? C.setTaskFinishBy(state, carrier, ms) : C.setListFinishBy(state, l.id, ms);
}
function previewDeadline() {
  const d = deadlineDraft();
  if (!d) { $("dlPreview").textContent = "Heure non valide"; return; }
  const l = cur();
  const carrier = dlCarrier === "new" ? l.tasks[l.tasks.length - 1].id : dlCarrier;
  const endIdx = carrier ? l.tasks.findIndex((x) => x.id === carrier) : l.tasks.length - 1;
  const seg = C.plan(d, l.id, now()).segments.find((g) => g.endIndex === endIdx);
  $("dlPreview").classList.toggle("warn", !!seg && seg.factor < 0.9995);
  $("dlPreview").textContent = !seg ? "" : seg.factor < 0.9995
    ? `${C.fmtDuration(Math.round(seg.plannedSec / 60))} prévues pour ${C.fmtDuration(Math.round(seg.availableSec / 60))} → tâches raccourcies de ${Math.round((1 - seg.factor) * 100)} %`
    : `Dans les temps · marge ${C.fmtDuration(Math.max(0, Math.round((seg.availableSec - seg.plannedSec) / 60)))}`;
}
$("dlTime").addEventListener("input", previewDeadline);
$("dlTime").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); $("dlSave").click(); } });
$("dlSave").addEventListener("click", () => {
  const d = deadlineDraft();
  if (!d) { $("dlPreview").textContent = "Heure non valide"; return; }
  closeSheets();
  commit(d);
});
$("dlRemove").addEventListener("click", () => {
  const l = cur(), c = dlCarrier;
  closeSheets();
  commit(c ? C.setTaskFinishBy(state, c, null) : C.setListFinishBy(state, l.id, null), { undoable: true, toast: "Heure de fin voulue retirée" });
});
$("dlClose").addEventListener("click", closeSheets);
$("addDeadline").addEventListener("click", () => openDeadline("new"));

// ------------------------------------------------------------ vue maximisée : glisser vers la gauche = terminer
(() => {
  const el = $("focusCard");
  let sw = null;
  const reset = () => { el.style.transform = ""; el.style.opacity = ""; el.classList.remove("swiping"); el.style.setProperty("--reveal", "0"); el.style.setProperty("--reveal-up", "0"); };
  el.addEventListener("pointerdown", (e) => {
    if (e.button > 0 || e.target.closest(".timer-input-wrap")) return;
    sw = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, active: false };
  });
  el.addEventListener("pointermove", (e) => {
    if (!sw || e.pointerId !== sw.id) return;
    const dx = e.clientX - sw.x0, dy = e.clientY - sw.y0;
    if (!sw.active) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 10) return;
      sw.dir = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
      sw.active = true;
      try { el.setPointerCapture(e.pointerId); } catch { /* ignore */ }
      el.classList.add("swiping");
    }
    if (sw.dir === "x") {
      sw.dx = Math.min(0, dx);
      const w = el.getBoundingClientRect().width || 300;
      el.style.transform = `translateX(${sw.dx}px) rotate(${(sw.dx / w) * 6}deg)`;
      el.style.setProperty("--reveal", String(Math.min(1, -sw.dx / (w * 0.35))));
    } else {
      sw.dy = Math.min(0, dy);
      const h = el.getBoundingClientRect().height || 300;
      el.style.transform = `translateY(${sw.dy}px)`;
      el.style.setProperty("--reveal-up", String(Math.min(1, -sw.dy / (h * 0.35))));
    }
  });
  const end = (e) => {
    if (!sw || (e && e.pointerId !== sw.id)) return;
    const { dx = 0, dy = 0, dir, active } = sw;
    sw = null;
    if (!active) return;
    // le clic qui suit un glisser ne doit pas ouvrir la saisie du temps
    const swallow = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
    window.addEventListener("click", swallow, true);
    setTimeout(() => window.removeEventListener("click", swallow, true), 60);
    const w = el.getBoundingClientRect().width || 300;
    const hgt = el.getBoundingClientRect().height || 300;
    if (dir === "y" && dy < -Math.max(90, hgt * 0.3)) {
      el.classList.add("leaving");
      el.style.transform = `translateY(${-hgt * 1.2}px)`;
      el.style.opacity = "0";
      setTimeout(() => { el.classList.remove("leaving"); reset(); const a = C.activeTask(state, cur().id); if (a) deleteWithUndo(a.id); }, 220);
    } else if (dir === "x" && dx < -Math.max(90, w * 0.3)) {
      el.classList.add("leaving");
      el.style.transform = `translateX(${-w * 1.3}px) rotate(-8deg)`;
      el.style.opacity = "0";
      setTimeout(() => { el.classList.remove("leaving"); reset(); completeIn(cur().id); }, 220);
    } else {
      el.classList.add("back");
      reset();
      setTimeout(() => el.classList.remove("back"), 220);
    }
  };
  el.addEventListener("pointerup", end);
  el.addEventListener("pointercancel", end);
})();


// ------------------------------------------------------------ lancer une routine (maintenant / finir à / commencer à)
function openLaunch(r) {
  closeSheets();
  launchRoutineId = r.id;
  const total = r.items.reduce((a, it) => a + Math.round(it.minutes), 0);
  $("launchTitle").textContent = `Lancer « ${r.name} » (${C.fmtDuration(total)})`;
  launchMode = r.timing ? r.timing.mode : "now";
  $("launchTime").value = r.timing ? r.timing.time : C.fmtClock(roundUp5(now() + total * 60000));
  renderLaunch();
  openSheet("launchSheet");
}
function launchPlan() {
  const r = state.routines.find((x) => x.id === launchRoutineId);
  if (!r) return null;
  const t = now(), total = r.items.reduce((a, it) => a + Math.round(it.minutes), 0) * 60;
  const at = C.timeOfDayToMs(t, $("launchTime").value);
  return { r, t, total, at };
}
function renderLaunch() {
  document.querySelectorAll("[data-launch]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.launch === launchMode)));
  $("launchTimeWrap").hidden = launchMode === "now";
  $("launchTimeLbl").textContent = launchMode === "start" ? "Commencer à" : "Finir à";
  const lp = launchPlan();
  if (!lp) return;
  const { t, total, at } = lp;
  let msg = "", ok = true, warn = false;
  if (launchMode === "now") msg = `Démarre maintenant · fin estimée ≈ ${C.fmtClock(t + total * 1000)}`;
  else if (at === null) { msg = "Choisis une heure"; ok = false; }
  else if (launchMode === "end") {
    if (at <= t) { msg = "Cette heure est déjà passée"; ok = false; }
    else {
      const avail = Math.round((at - t) / 1000);
      if (avail >= total) msg = `Démarre maintenant · dans les temps, marge ${C.fmtDuration(Math.round((avail - total) / 60))}`;
      else { warn = true; msg = `${C.fmtDuration(Math.round(total / 60))} prévues pour ${C.fmtDuration(Math.round(avail / 60))} → tâches raccourcies de ${Math.round((1 - avail / total) * 100)} %`; }
    }
  } else msg = at <= t ? `Démarre maintenant · fin estimée ≈ ${C.fmtClock(t + total * 1000)}` : `Liste créée en pause, à lancer à ${C.fmtClock(at)} · fin estimée ${C.fmtClock(at + total * 1000)}`;
  $("launchInfo").textContent = msg;
  $("launchInfo").classList.toggle("warn", warn);
  $("launchGo").disabled = !ok;
}
document.querySelectorAll("[data-launch]").forEach((b) => b.addEventListener("click", () => { launchMode = b.dataset.launch; renderLaunch(); if (launchMode !== "now") $("launchTime").focus(); }));
$("launchTime").addEventListener("input", renderLaunch);
$("launchClose").addEventListener("click", closeSheets);
$("launchGo").addEventListener("click", () => {
  const lp = launchPlan();
  if (!lp) return;
  const { r, t, at } = lp;
  const opts = launchMode === "now" ? { start: true, finishByMs: null }
    : launchMode === "end" ? { start: true, finishByMs: at }
    : { start: at === null || at <= t, finishByMs: null };
  closeSheets();
  commit(C.launchRoutine(state, r.id, t, opts), { toast: `Routine « ${r.name} » lancée` });
  go("list");
});

// ------------------------------------------------------------ raccourcis et gestes
const SHORTCUTS = [
  ["Clavier", [
    ["N", "Nouvelle tâche (champ d'ajout)"], ["Entrée", "Ajouter la tâche en bas de la liste"], ["Maj+Entrée", "Ajouter la tâche en haut de la liste"],
    ["Espace", "Démarrer / mettre en pause"], ["T", "Terminer la tâche en cours"], ["S", "Passer (envoyer en fin de liste)"],
    ["L", "Mettre la tâche en cours « Plus tard »"], ["E", "Modifier la tâche en cours"], ["+ / −", "Ajouter / retirer 5 minutes"],
    ["H", "Heure de fin voulue"], ["F", "Vue maximisée"], ["[ / ]", "Liste précédente / suivante"],
    ["1 à 5", "Onglets : Liste, Plus tard, Terminées, Routines, Réglages"], ["?", "Cette page"], ["Échap", "Fermer une fenêtre, quitter la vue maximisée, annuler une saisie"],
  ]],
  ["Gestes", [
    ["Toucher l'horloge", "Taper le temps restant (25, 19:30, 1:02:03)"], ["Toucher l'emoji", "Choisir un autre emoji"],
    ["Glisser l'emoji", "Réordonner ; le déposer sur la carte « Maintenant » en fait la tâche en cours"],
    ["Glisser un jalon « Fin voulue »", "Le placer entre deux tâches ; le toucher pour changer l'heure"],
    ["Vue maximisée : glisser vers la gauche", "Terminer la tâche (Annuler dans le bandeau)"],
  ]],
];
$("shortcutsBody").innerHTML = SHORTCUTS.map(([g, rows]) => `<h4>${g}</h4><dl>${rows.map(([k, d]) => `<div><dt>${k.split(" / ").map((x) => g === "Clavier" ? `<kbd>${esc(x)}</kbd>` : esc(x)).join(" / ")}</dt><dd>${esc(d)}</dd></div>`).join("")}</dl>`).join("");
function openShortcuts() { closeSheets(); openSheet("shortcutsSheet"); $("scClose").focus(); }
$("openShortcuts").addEventListener("click", openShortcuts);
$("scClose").addEventListener("click", closeSheets);

// ------------------------------------------------------------ sauvegarde (exporter / importer)
function openData(mode) {
  closeSheets();
  const exp = mode === "export";
  $("dataTitle").textContent = exp ? "Exporter mes données" : "Importer des données";
  $("dataHelp").textContent = exp
    ? "Copie ce texte."
    : "Colle une sauvegarde : elle remplace les données de cet appareil.";
  $("dataText").value = exp ? JSON.stringify(state, null, 1) : "";
  $("dataText").readOnly = exp;
  $("dataCopy").hidden = !exp;
  $("dataApply").hidden = exp;
  $("dataError").hidden = true;
  openSheet("dataSheet");
  if (!exp) $("dataText").focus();
}
$("exportData").addEventListener("click", () => openData("export"));
$("importData").addEventListener("click", () => openData("import"));
$("dataClose").addEventListener("click", closeSheets);
$("dataCopy").addEventListener("click", async () => {
  const ta = $("dataText");
  try { await navigator.clipboard.writeText(ta.value); showToast("Données copiées", false); }
  catch { ta.focus(); ta.select(); showToast("Sélectionné : copie-le avec Ctrl+C / Copier", false); }
});
$("dataApply").addEventListener("click", () => {
  const next = C.importData($("dataText").value);
  if (!next) { $("dataError").hidden = false; return; }
  const n = next.lists.reduce((a, l) => a + l.tasks.length, 0);
  askConfirm(`Remplacer toutes les données par la sauvegarde (${plural(next.lists.length, "liste")}, ${plural(n, "tâche")}) ?`, "Importer",
    () => { commit(next, { undoable: true, toast: "Données importées" }); go("list"); });
});

// ------------------------------------------------------------ démarrage
render();
$("app").dataset.ready = "1";
// Battement : un trou de plus de 15 s veut dire que l'appareil dormait (veille, onglet gelé) (G8).
let lastBeat = Date.now();
setInterval(() => {
  const t = Date.now();
  if (t - lastBeat > 15000) markStale();
  lastBeat = t;
  tick(false);
}, 250);
document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(false); });
initRemote();
setupAlarms();
// Boutons de la notification « minuteur en cours » (appli Android).
setupOngoing(({ action, listId }) => {
  const l = C.getList(state, listId) || cur();
  if (!l) return;
  if (action === "pause") commit(C.pauseTask(state, l.id, now()));
  if (action === "done") completeIn(l.id);
});
renderBattery();
syncAlarms(state, now(), alarmOpts());
syncOngoing(state, now(), { enabled: ongoingEnabled() });
loadEmojiData();
// Appli installable (hors de Claude et hors appli Android) : service worker pour le hors-ligne.
if ("serviceWorker" in navigator && !window.claude && !isNative() && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
