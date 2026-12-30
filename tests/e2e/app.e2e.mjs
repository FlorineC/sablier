// Tests de bout en bout (vrai navigateur, Playwright) sur l'appli construite (docs/) : npm run test:e2e
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
const { chromium, devices } = createRequire(import.meta.url)("playwright");
import { SPECS } from "../specs.ts";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../docs");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2" };
const server = http.createServer((req, res) => {
  const p = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/$/, "/index.html"));
  if (!p.startsWith(ROOT) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": TYPES[path.extname(p)] || "application/octet-stream" });
  fs.createReadStream(p).pipe(res);
});
await new Promise((r) => server.listen(0, r));
const URL_ = `http://127.0.0.1:${server.address().port}/index.html`;
const T0 = new Date(2026, 10, 17, 9, 0, 0);

const browser = await chromium.launch();
const tests = [];
const spec = (id, name, fn) => tests.push({ id, name, fn });

// Base partagée simulée, conforme à l'API db (doc/get/set/onSnapshot).
const MOCK_DB = ({ initial }) => {
  const docs = new Map();
  if (initial) docs.set("app/state", initial);
  const listeners = new Map();
  const snap = (p) => ({ id: p.split("/").pop(), exists: docs.has(p), data: () => (docs.has(p) ? JSON.parse(JSON.stringify(docs.get(p))) : undefined), metadata: { fromCache: false, hasPendingWrites: false } });
  const emit = (p) => { if (!window.__dbMute) (listeners.get(p) || []).forEach((cb) => setTimeout(() => cb(snap(p)), 0)); };
  window.__dbWrites = [];
  window.__dbReads = 0;
  window.__dbPush = (data) => { docs.set("app/state", data); emit("app/state"); };
  window.__dbSilent = (data) => docs.set("app/state", data); // écrit ailleurs pendant que cet appareil n'écoute plus
  window.__dbDoc = () => docs.get("app/state");
  const db = {
    doc(p) {
      return {
        id: p.split("/").pop(), path: p,
        get: async () => {
          window.__dbReads++;
          const r = snap(p), data = r.data(); // contenu figé au moment de la demande
          const slow = window.__dbSlowNextGet; window.__dbSlowNextGet = 0;
          if (slow) await new Promise((res) => setTimeout(res, slow));
          return { ...r, data: () => (data === undefined ? undefined : JSON.parse(JSON.stringify(data))) };
        },
        set: async (d) => { window.__dbWrites.push(JSON.parse(JSON.stringify(d))); docs.set(p, JSON.parse(JSON.stringify(d))); emit(p); },
        update: async () => {}, delete: async () => { docs.delete(p); emit(p); },
        onSnapshot(next) { const l = listeners.get(p) || []; l.push(next); listeners.set(p, l); setTimeout(() => next(snap(p)), 20); return () => {}; },
      };
    },
  };
  window.claude = { use: (name) => new Promise((r) => setTimeout(() => r(name === "db" ? db : null), 30)) };
};

async function open({ db, clock = true, storage } = {}) {
  const context = await browser.newContext({ viewport: { width: 420, height: 860 } });
  context.setDefaultTimeout(5000);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  if (clock) await page.clock.install({ time: T0 });
  if (db) await page.addInitScript(MOCK_DB, db);
  if (storage) await page.addInitScript((s) => { if (!sessionStorage.getItem("seeded")) { localStorage.setItem("sablier.v2", s); sessionStorage.setItem("seeded", "1"); } }, storage);
  if (clock) await page.clock.pauseAt(new Date(T0.getTime() + 1000)); // horloge figée dès le départ : tests déterministes
  await page.goto(URL_, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#app[data-ready='1']");
  if (db && clock) await page.clock.runFor(200); // laisse la base simulée répondre
  page.errors = errors;
  return page;
}
const add = async (page, text) => { await page.fill("#quickAdd", text); await page.press("#quickAdd", "Enter"); };
const card = (page, i) => page.locator("#taskList .task-card").nth(i);
const text = async (page, sel) => (await page.locator(sel).first().textContent()).trim();
// Titres de la liste ouverte : carte « Maintenant » puis file « À suivre ».
const titlesOf = (page) => page.evaluate(() => {
  const out = [];
  const hero = document.getElementById("nowCard");
  if (!hero.hidden && hero.dataset.taskId) out.push(document.getElementById("nowTitle").textContent.trim());
  document.querySelectorAll("#taskList .task-title").forEach((i) => out.push(i.value));
  return out;
});
async function menuFor(page, title) {
  if ((await text(page, "#nowTitle").catch(() => "")) === title && await page.locator("#nowCard").isVisible()) await page.click("#nowMenu");
  else {
    const n = await page.locator("#taskList .task-title").evaluateAll((els, t) => els.findIndex((e) => e.value === t), title);
    if (n < 0) throw new Error("tâche introuvable : " + title);
    await card(page, n).locator("[data-action=menu]").click();
  }
  await page.waitForSelector("#taskSheet:not([hidden])");
}
const chip = (page, name) => page.locator("#listBar .list-chip", { hasText: name });
// Ouvrir une liste par le sélecteur (bouton en haut → liste de toutes les listes).
async function openList(page, name) {
  await page.click("#listPicker");
  await page.waitForSelector("#listsSheet:not([hidden])");
  await chip(page, name).click();
}
const chipNames = (page) => page.locator("#listBar .list-chip .chip-name").allTextContents();
async function newList(page, name) {
  await page.click("#listPicker");
  await page.click("#addList");
  await page.fill("#listName", name);
  await page.click("#listSave");
}
function assert(cond, msg) { if (!cond) throw new Error(msg); }
function eq(a, b, msg = "") { const A = JSON.stringify(a), B = JSON.stringify(b); if (A !== B) throw new Error(`${msg} attendu ${B}, obtenu ${A}`); }

// ================================================================ L — listes en parallèle
spec("L1", "créer, renommer, supprimer (et annuler) une liste", async () => {
  const p = await open();
  await newList(p, "Cuisine");
  eq(await chipNames(p), ["Ma liste", "Cuisine"]);
  eq(await chip(p, "Cuisine").getAttribute("aria-pressed"), "true");
  eq(await titlesOf(p), []);
  await p.click("#listMenu");
  await p.fill("#listName", "Cuisine du soir");
  await p.click("#listSave");
  eq(await chipNames(p), ["Ma liste", "Cuisine du soir"]);
  await p.click("#listMenu");
  await p.click("#listDelete");
  await p.click("#confirmOk");
  eq(await chipNames(p), ["Ma liste"]);
  await p.click("#toastUndo");
  eq(await chipNames(p), ["Ma liste", "Cuisine du soir"]);
  return p;
});
spec("L1", "la dernière liste ne peut pas être supprimée", async () => {
  const p = await open();
  await p.click("#listMenu");
  assert(await p.locator("#listDelete").isDisabled(), "bouton Supprimer désactivé attendu");
  return p;
});
spec("L2", "les pastilles changent de liste et montrent le minuteur", async () => {
  const p = await open();
  await add(p, "Emails 10m");
  await newList(p, "Cuisine");
  await add(p, "Cuire 5m");
  await openList(p, "Ma liste");
  eq(await titlesOf(p), ["Emails"]);
  await p.click("#nowToggle");
  await openList(p, "Cuisine");
  eq(await titlesOf(p), ["Cuire"]);
  await p.clock.runFor(30000);
  const c = chip(p, "Ma liste");
  assert(await c.evaluate((e) => e.classList.contains("running")), "liste « en cours » signalée");
  eq((await c.locator(".chip-time").textContent()).trim(), "09:30");
  eq((await text(p, "#othersBadgeVis")), "+1 ⏱", "autre liste qui tourne signalée sur le sélecteur");
  await p.click("#listPicker");
  assert((await chip(p, "Ma liste").textContent()).includes("Emails"), "tâche en cours affichée dans le choix");
  await chip(p, "Ma liste").click();
  assert(await p.locator("#listsSheet").isHidden(), "fermé après le choix");
  eq(await text(p, "#curListName"), "Ma liste");
  eq((await text(p, "#curListTime")), "09:30");
  return p;
});
spec("L3", "deux listes tournent en même temps", async () => {
  const p = await open();
  await add(p, "Emails 10m");
  await p.click("#nowToggle");
  await newList(p, "Cuisine");
  await add(p, "Cuire 5m");
  await p.click("#nowToggle");
  await p.clock.runFor(60000);
  eq(await text(p, "#nowTimer"), "04:00");
  eq((await chip(p, "Ma liste").locator(".chip-time").textContent()).trim(), "09:00");
  return p;
});
spec("L4", "pas de widget des autres listes : les pastilles montrent leurs minuteurs", async () => {
  const p = await open();
  await add(p, "Emails 10m");
  await p.click("#nowToggle");
  await newList(p, "Cuisine");
  eq(await p.locator("#others, .others, .other-row").count(), 0, "aucun widget");
  await p.clock.runFor(60000);
  eq((await chip(p, "Ma liste").locator(".chip-time").textContent()).trim(), "09:00");
  return p;
});
spec("L5", "déplacer une tâche vers une autre liste", async () => {
  const p = await open();
  await newList(p, "Cuisine");
  await openList(p, "Ma liste");
  await add(p, "Éplucher 5m"); await add(p, "Emails");
  await menuFor(p, "Éplucher");
  await p.locator("#taskSheet [data-ts=move]", { hasText: "Cuisine" }).click();
  eq(await titlesOf(p), ["Emails"]);
  await openList(p, "Cuisine");
  eq(await titlesOf(p), ["Éplucher"]);
  return p;
});

// ================================================================ A — tâches
spec("A1", "ajout rapide par Entrée, champ vidé, titre vide refusé", async () => {
  const p = await open();
  await add(p, "Emails");
  await add(p, "   ");
  eq(await titlesOf(p), ["Emails"]);
  eq(await p.inputValue("#quickAdd"), "");
  return p;
});
spec("A2", "durée reconnue + emoji suggéré", async () => {
  const p = await open();
  await add(p, "Emails 15m"); await add(p, "Rapport 1h30");
  eq(await titlesOf(p), ["Emails", "Rapport"]);
  eq(await text(p, "#nowEmoji"), "📧");
  assert((await text(p, "#nowMeta")).includes("15 min"), "durée 15 min dans la carte Maintenant");
  eq(await card(p, 0).locator(".task-dur").inputValue(), "01:30:00");
  return p;
});
spec("A5", "édition en ligne dans la file + via le menu, conservée au rechargement", async () => {
  const p = await open();
  await add(p, "Premier"); await add(p, "Brouillon");
  await card(p, 0).locator(".task-title").fill("Version finale");
  await card(p, 0).locator(".task-title").press("Enter");
  await card(p, 0).locator(".task-dur").fill("45");
  await card(p, 0).locator(".task-dur").press("Tab");
  await menuFor(p, "Premier");
  await p.fill("#tsTitle", "Tout premier");
  await p.fill("#tsDuration", "12");
  await p.click("#tsEmojiPreview");
  await p.fill("#emojiSearch", "cible");
  await p.locator("#emojiGrid .emoji-opt", { hasText: "🎯" }).first().click();
  await p.click("#tsSave");
  await p.reload(); await p.waitForSelector("#app[data-ready='1']");
  eq(await titlesOf(p), ["Tout premier", "Version finale"]);
  eq(await text(p, "#nowEmoji"), "🎯");
  assert((await text(p, "#nowMeta")).includes("12 min"), "durée 12 min");
  eq(await card(p, 0).locator(".task-dur").inputValue(), "45:00");
  return p;
});
spec("A6", "réordonner par glisser-déposer dans la file", async () => {
  const p = await open();
  for (const t of ["A", "B", "C", "D"]) await add(p, t);
  await card(p, 1).evaluate((e) => e.scrollIntoView({ block: "center" }));
  const handle = card(p, 0).locator(".move-col");
  const target = await card(p, 2).boundingBox();
  const hb = await handle.boundingBox();
  await p.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
  await p.mouse.down();
  await p.mouse.move(hb.x + 5, target.y + target.height - 4, { steps: 8 });
  await p.mouse.up();
  eq(await titlesOf(p), ["A", "C", "D", "B"]);
  return p;
});
spec("A6", "glisser seulement par la colonne de flèches : l'emoji ne déplace rien, la flèche glissée ne s'active pas", async () => {
  const p = await open();
  for (const t of ["A", "B", "C", "D"]) await add(p, t);
  // depuis l'emoji : la page défile normalement, rien ne bouge
  const eb = await card(p, 0).locator(".task-emoji").boundingBox();
  const target = await card(p, 2).boundingBox();
  await p.mouse.move(eb.x + eb.width / 2, eb.y + eb.height / 2);
  await p.mouse.down();
  await p.mouse.move(eb.x + 5, target.y + target.height - 4, { steps: 8 });
  await p.mouse.up();
  eq(await titlesOf(p), ["A", "B", "C", "D"], "l'emoji ne sert pas à glisser");
  await p.keyboard.press("Escape");
  // depuis la flèche « Descendre » : la carte suit, et la flèche ne s'ajoute pas au déplacement
  const db = await card(p, 0).locator("[data-action=down]").boundingBox();
  await p.mouse.move(db.x + db.width / 2, db.y + db.height / 2);
  await p.mouse.down();
  await p.mouse.move(db.x + 5, target.y + target.height - 4, { steps: 8 });
  await p.mouse.up();
  await p.clock.runFor(500);
  eq(await titlesOf(p), ["A", "C", "D", "B"]);
  // un simple toucher sur une flèche fait toujours son action
  await card(p, 0).locator("[data-action=down]").click();
  eq(await titlesOf(p), ["A", "D", "C", "B"]);
  // toucher l'emoji ouvre le sélecteur
  await card(p, 0).locator(".task-emoji").click();
  assert(await p.locator("#taskSheet").isVisible(), "sélecteur d'emoji");
  return p;
});
spec("A3", "changer une durée sans effacer : tout est sélectionné en entrant dans le champ", async () => {
  const p = await open();
  await add(p, "A 10m"); await add(p, "B 10m");
  await card(p, 0).locator(".task-dur").click();
  await p.clock.runFor(50);
  eq(await card(p, 0).locator(".task-dur").evaluate((e) => [e.selectionStart, e.selectionEnd, e.value.length]), [0, 5, 5]);
  await p.keyboard.type("25");
  await p.keyboard.press("Enter");
  eq(await card(p, 0).locator(".task-dur").inputValue(), "25:00");
  return p;
});
spec("A6", "monter / descendre avec les flèches de la carte", async () => {
  const p = await open();
  for (const t of ["A", "B", "C", "D"]) await add(p, t);
  await card(p, 2).locator("[data-action=up]").click();
  eq(await titlesOf(p), ["A", "B", "D", "C"]);
  await card(p, 0).locator("[data-action=down]").click();
  eq(await titlesOf(p), ["A", "D", "B", "C"]);
  await card(p, 0).locator("[data-action=up]").click(); // rien ne tourne : peut devenir la prochaine
  eq(await titlesOf(p), ["D", "A", "B", "C"]);
  await p.click("#nowToggle");
  await card(p, 0).locator("[data-action=up]").click(); // devant la tâche en cours : devient la tâche en cours
  eq(await titlesOf(p), ["A", "D", "B", "C"]);
  eq(await text(p, "#nowLabel"), "En cours");
  assert(await card(p, 2).locator("[data-action=down]").isDisabled(), "dernière : descendre grisé");
  return p;
});
spec("A7", "dupliquer", async () => {
  const p = await open();
  await add(p, "A"); await add(p, "B");
  await menuFor(p, "A");
  await p.click("#taskSheet [data-ts=dup]");
  eq(await titlesOf(p), ["A", "A", "B"]);
  return p;
});
spec("A8", "supprimer puis annuler", async () => {
  const p = await open();
  await add(p, "A"); await add(p, "B");
  await menuFor(p, "A");
  await p.click("#taskSheet [data-ts=delete]");
  eq(await titlesOf(p), ["B"]);
  await p.click("#toastUndo");
  eq(await titlesOf(p), ["A", "B"]);
  return p;
});
spec("A9", "cartes épurées : actions secondaires dans le menu ⋯", async () => {
  const p = await open();
  await add(p, "A"); await add(p, "B");
  for (const a of ["top", "bottom", "later", "play", "menu"]) assert(await card(p, 0).locator(`[data-action=${a}]`).isVisible(), `bouton ${a} absent de la carte`);
  assert(await p.locator("#nowLater").isVisible(), "bouton Plus tard sur la carte Maintenant");
  await menuFor(p, "B");
  for (const a of ["dup"]) assert(await p.locator(`#taskSheet [data-ts=${a}]:visible`).count() === 1, `action ${a} absente`);
  for (const a of ["top", "up", "down", "bottom", "later", "complete", "delete"]) eq(await p.locator(`#taskSheet [data-ts=${a}]:visible`).count(), 0, `« ${a} » ne doit pas être répété dans le menu`);
  await p.keyboard.press("Escape");
  await menuFor(p, "A"); // tâche en tête : Supprimer reste disponible
  eq(await p.locator("#taskSheet [data-ts=delete]:visible").count(), 1);
  await p.keyboard.press("Escape");
  assert(await p.locator("#taskSheet").isHidden(), "Échap ferme le menu");
  return p;
});

// ================================================================ U — hiérarchie
spec("U1", "carte « Maintenant » : prochaine tâche, puis tâche en cours", async () => {
  const p = await open();
  assert(await p.locator("#nowCard").isHidden(), "pas de carte sur liste vide");
  await add(p, "Emails 10m"); await add(p, "Rapport");
  eq(await text(p, "#nowLabel"), "Prochaine");
  eq(await p.getAttribute("#nowToggle", "aria-label"), "Démarrer");
  await p.click("#nowToggle");
  await p.clock.runFor(5000);
  eq(await text(p, "#nowLabel"), "En cours");
  eq(await text(p, "#nowTimer"), "09:55");
  await p.click("#nowToggle");
  eq(await text(p, "#nowLabel"), "En pause");
  return p;
});
spec("U2", "file « À suivre » sans numéro", async () => {
  const p = await open();
  for (const t of ["A", "B", "C"]) await add(p, t);
  eq(await p.locator("#taskList .task-num").count(), 0);
  eq(await titlesOf(p), ["A", "B", "C"]);
  assert(await p.locator("#queueTitle").isVisible(), "titre « À suivre »");
  return p;
});
spec("U3", "récapitulatif compact avec barre de progression", async () => {
  const p = await open();
  await add(p, "A 10m"); await add(p, "B 10m");
  await p.click("#nowToggle");
  await p.clock.runFor(300000);
  const w = await p.locator("#listProgress .bar").evaluate((e) => parseFloat(e.style.width));
  assert(w > 24 && w < 26, `progression ~25 % attendue, obtenu ${w}`);
  return p;
});

// ================================================================ B — récap
spec("B1", "nombre de tâches et temps restant", async () => {
  const p = await open();
  await add(p, "A 15m"); await add(p, "B 1h30");
  const t = await text(p, "#listSummary");
  assert(t.includes("2 tâches") && t.includes("1 h 45"), `récap : ${t}`);
  return p;
});
spec("B2", "heure de fin estimée", async () => {
  const p = await open();
  await add(p, "A 1h30");
  assert((await text(p, "#listSummary")).includes("10:30"), "fin 10:30");
  return p;
});

// ================================================================ C — minuteur
spec("C1", "▶ sur une tâche de la file la passe en tête et la démarre", async () => {
  const p = await open();
  await add(p, "A 10m"); await add(p, "B 10m"); await add(p, "C 10m");
  await p.click("#nowToggle");
  await p.clock.runFor(30000);
  await card(p, 1).locator("[data-action=play]").click();
  eq(await titlesOf(p), ["C", "A", "B"]);
  await p.clock.runFor(10000);
  eq(await text(p, "#nowTimer"), "09:50");
  eq((await card(p, 0).locator(".task-timer").textContent()).trim(), "09:30");
  return p;
});
spec("C2", "pause / reprise, et survit au rechargement", async () => {
  const p = await open();
  await add(p, "A 10m");
  await p.click("#nowToggle");
  await p.clock.runFor(61000);
  eq(await text(p, "#nowTimer"), "08:59");
  await p.click("#nowToggle");
  await p.clock.runFor(120000);
  eq(await text(p, "#nowTimer"), "08:59");
  await p.click("#nowToggle");
  await p.clock.runFor(9000);
  await p.reload(); await p.waitForSelector("#app[data-ready='1']");
  await p.clock.runFor(1000);
  const t = await text(p, "#nowTimer");
  assert(["08:50", "08:49"].includes(t), `après rechargement : ${t}`);
  return p;
});
spec("C2", "sous une heure limite, en pause : la tâche en pause et les suivantes perdent du temps au prorata", async () => {
  const p = await open();
  await add(p, "A 30m"); await add(p, "B 30m");
  await p.click("#addDeadline"); await p.fill("#dlTime", "09:40"); await p.click("#dlSave");
  await p.click("#nowToggle");
  await p.clock.runFor(60000);
  eq(await text(p, "#nowTimer"), "19:00");
  await p.click("#nowToggle"); // pause
  eq(await text(p, "#nowTimer"), "19:00", "rien ne bouge à l'instant de la pause");
  const before = await adjOf(p, 0);
  await p.clock.runFor(60000); // une minute de pause : 30 s de moins pour A, 30 s pour B
  eq(await text(p, "#nowTimer"), "18:30");
  const [bm, bs] = before.split(":").map(Number), [am, as] = (await adjOf(p, 0)).split(":").map(Number);
  eq((bm * 60 + bs) - (am * 60 + as), 30, "B perd sa part de l'attente");
  await p.click("#nowToggle"); // reprise
  eq(await text(p, "#nowTimer"), "18:30", "rien ne bouge à la reprise");
  await p.clock.runFor(60000);
  eq(await text(p, "#nowTimer"), "17:30");
  eq(await text(p, "#listFinish"), "09:40");
  return p;
});
spec("C3", "+1 / +5 / −5 en mode focus", async () => {
  const p = await open();
  await add(p, "A 10m");
  await p.click("#nowToggle");
  await p.click("#nowFocus");
  await p.click("#focusPlus5"); eq(await text(p, "#focusTimer"), "15:00");
  await p.click("#focusPlus1"); eq(await text(p, "#focusTimer"), "16:00");
  await p.click("#focusMinus5"); eq(await text(p, "#focusTimer"), "11:00");
  return p;
});
spec("C4", "fin du temps : signal unique nommant la liste, puis dépassement", async () => {
  const p = await open();
  await p.click("#listMenu"); await p.fill("#listName", "Boulot"); await p.click("#listSave");
  await add(p, "Emails 1m");
  await p.click("#nowToggle");
  await p.clock.runFor(62000);
  eq(await text(p, "#nowTimer"), "+00:02");
  const toast = await text(p, "#toastMsg");
  assert(toast.includes("Boulot") && toast.includes("Emails"), `bandeau : ${toast}`);
  await p.clock.runFor(5000);
  eq(await p.evaluate(() => window.__sablierChimes), 1, "nombre de signaux");
  await p.click("#nowFocus");
  assert((await text(p, "#focusState")).includes("Temps écoulé"), "état « Temps écoulé »");
  await p.click("#focusPlus1");
  eq(await text(p, "#focusTimer"), "00:53");
  return p;
});
spec("C5", "terminer : la suivante démarre, l'historique garde le temps réel", async () => {
  const p = await open();
  await add(p, "A 10m"); await add(p, "B 10m");
  await p.click("#nowToggle");
  await p.clock.runFor(120000);
  await p.click("#nowDone");
  eq(await titlesOf(p), ["B"]);
  await p.clock.runFor(5000);
  eq(await text(p, "#nowTimer"), "09:55");
  await p.click("nav.tabbar [data-tab=done]");
  assert((await text(p, ".done-row")).includes("2 min"), "temps réel 2 min");
  return p;
});
spec("C6", "passer", async () => {
  const p = await open();
  for (const t of ["A", "B", "C"]) await add(p, t);
  await p.click("#nowToggle");
  await p.click("#nowFocus");
  await p.click("#focusSkip");
  eq(await text(p, "#focusTitle"), "B");
  await p.click("#focusBack");
  eq(await titlesOf(p), ["B", "C", "A"]);
  return p;
});
spec("C7", "mode focus : liste, titre, anneau, « Ensuite »", async () => {
  const p = await open();
  await add(p, "Emails 10m"); await add(p, "Rapport");
  await p.click("#nowToggle");
  await p.click("#nowFocus");
  eq(await text(p, "#focusList"), "Ma liste");
  eq(await text(p, "#focusTitle"), "Emails");
  assert((await text(p, "#focusNext")).includes("Rapport"), "Ensuite : Rapport");
  await p.clock.runFor(300000);
  const off = await p.locator("#ringProgress").evaluate((e) => parseFloat(e.style.strokeDashoffset));
  assert(off > 300 && off < 320, `anneau à moitié, offset ${off}`);
  return p;
});
spec("C8", "titre de l'onglet avec deux listes", async () => {
  const p = await open();
  await add(p, "Emails 10m");
  eq(await p.title(), "Sablier");
  await p.click("#nowToggle");
  await newList(p, "Cuisine");
  await add(p, "Cuire 5m");
  await p.click("#nowToggle");
  await p.clock.runFor(30000);
  const title = await p.title();
  assert(["04:30 · Cuire (+1)", "04:31 · Cuire (+1)"].includes(title), `titre : ${title}`); // ±1 s selon le tic du minuteur
  return p;
});

// ================================================================ D / E
spec("D1", "« Plus tard » en un clic (file et carte Maintenant), annulable", async () => {
  const p = await open();
  for (const t of ["A", "B", "C"]) await add(p, t);
  await card(p, 0).locator("[data-action=later]").click();
  eq(await titlesOf(p), ["A", "C"]);
  await p.click("#nowToggle");
  await p.click("#nowLater");
  eq(await titlesOf(p), ["C"]);
  await p.click("#toastUndo");
  eq(await titlesOf(p), ["A", "C"]);
  await p.click("nav.tabbar [data-tab=later]");
  eq(await p.locator(".later-row .row-title").allTextContents(), ["B"]);
  return p;
});
spec("D2", "réactiver dans la liste ouverte, supprimer", async () => {
  const p = await open();
  await add(p, "A"); await add(p, "B");
  await p.click("#nowLater");
  await p.click("#nowLater");
  await newList(p, "Autre");
  await p.click("nav.tabbar [data-tab=later]");
  await p.locator(".later-row").nth(0).locator("[data-action=reactivate]").click();
  await p.locator(".later-row").nth(0).locator("[data-action=delete-later]").click();
  assert(await p.locator(".later-row").count() === 0, "Plus tard vide");
  await p.click("nav.tabbar [data-tab=list]");
  eq(await titlesOf(p), ["A"]);
  return p;
});
spec("E1", "historique : liste d'origine, estimé vs réel, total", async () => {
  const p = await open();
  await add(p, "A 10m"); await add(p, "B 5m");
  await p.click("#nowToggle");
  await p.clock.runFor(180000);
  await p.click("#nowDone");
  await p.clock.runFor(60000);
  await p.click("#nowDone");
  await p.click("nav.tabbar [data-tab=done]");
  eq(await p.locator(".done-row .row-title").allTextContents(), ["B", "A"]);
  assert((await text(p, ".done-row .row-sub")).includes("Ma liste"), "liste d'origine");
  assert((await text(p, "#doneStats")).includes("4 min"), "total 4 min");
  return p;
});
spec("E2", "rouvrir et vider (avec confirmation)", async () => {
  const p = await open();
  await add(p, "A"); await add(p, "B");
  await p.click("#nowDone");
  await p.click("#nowDone");
  await p.click("nav.tabbar [data-tab=done]");
  await p.locator(".done-row").nth(0).locator("[data-action=reopen]").click();
  await p.click("#clearDone");
  await p.click("#confirmOk");
  assert(await p.locator(".done-row").count() === 0, "historique vide");
  await p.click("nav.tabbar [data-tab=list]");
  eq(await titlesOf(p), ["B"]);
  return p;
});
spec("E3", "célébration quand une liste est terminée", async () => {
  const p = await open();
  await add(p, "A");
  assert(await p.locator("#celebrate").isHidden(), "pas de célébration au départ");
  await p.click("#nowDone");
  assert(await p.locator("#celebrate").isVisible(), "célébration visible");
  return p;
});

// ================================================================ F — routines
async function createRoutineUI(p, name, steps) {
  await p.click("nav.tabbar [data-tab=routines]");
  await p.click("#newRoutineBtn");
  await p.fill("#reName", name);
  for (const s of steps) { await p.fill("#reAdd", s); await p.press("#reAdd", "Enter"); }
  await p.click("#reSave");
}
spec("F1", "créer une routine de zéro dans l'onglet Routines", async () => {
  const p = await open();
  await p.click("nav.tabbar [data-tab=routines]");
  await p.click("#newRoutineBtn");
  await p.click("#reSave");
  assert(await p.locator("#reError").isVisible(), "erreur si vide");
  await p.fill("#reName", "Matin");
  for (const s of ["Café 10m", "Emails 20m", "Bloc concentration 45"]) { await p.fill("#reAdd", s); await p.press("#reAdd", "Enter"); }
  eq(await p.locator("#reItems .re-title").evaluateAll((els) => els.map((e) => e.value)), ["Café", "Emails", "Bloc concentration"]);
  assert((await text(p, "#reTotal")).includes("1 h 15"), "total 1 h 15");
  await p.click("#reSave");
  eq(await p.locator(".routine-row .row-title").allTextContents(), ["Matin"]);
  assert((await text(p, ".routine-row .row-sub")).includes("3 étapes"), "3 étapes");
  return p;
});
spec("F2", "modifier une routine : renommer, réordonner, retirer ; Annuler abandonne", async () => {
  const p = await open();
  await createRoutineUI(p, "Matin", ["A 5m", "B 5m", "C 5m"]);
  await p.locator(".routine-row [data-action=edit]").click();
  await p.fill("#reName", "Matin v2");
  await p.locator("#reItems .re-item").nth(2).locator("[data-action=up]").click();
  await p.locator("#reItems .re-item").nth(0).locator("[data-action=remove]").click();
  await p.locator("#reItems .re-item").nth(0).locator(".re-dur").fill("12");
  eq(await p.locator("#reItems .re-title").evaluateAll((els) => els.map((e) => e.value)), ["C", "B"]);
  await p.click("#reSave");
  eq(await p.locator(".routine-row .row-title").allTextContents(), ["Matin v2"]);
  assert((await text(p, ".routine-row .row-sub")).includes("17 min"), "durée 17 min");
  await p.locator(".routine-row [data-action=edit]").click();
  await p.fill("#reName", "Jamais enregistré");
  await p.click("#reCancel");
  eq(await p.locator(".routine-row .row-title").allTextContents(), ["Matin v2"]);
  return p;
});
spec("F3", "lancer : nouvelle liste démarrée, en parallèle de l'existante", async () => {
  const p = await open();
  await add(p, "Emails 30m");
  await p.click("#nowToggle");
  await createRoutineUI(p, "Cuisine", ["Éplucher 5m", "Cuire 20m"]);
  await p.locator(".routine-row [data-action=launch]").click();
  await p.click("#launchGo");
  eq(await chipNames(p), ["Ma liste", "Cuisine"]);
  eq(await chip(p, "Cuisine").getAttribute("aria-pressed"), "true");
  eq(await titlesOf(p), ["Éplucher", "Cuire"]);
  await p.clock.runFor(60000);
  eq(await text(p, "#nowTimer"), "04:00");
  eq((await chip(p, "Ma liste").locator(".chip-time").textContent()).trim(), "29:00");
  return p;
});
spec("F4", "charger dans la liste ouverte : ajouter, remplacer (confirmation)", async () => {
  const p = await open();
  await add(p, "Existant");
  await createRoutineUI(p, "R", ["X", "Y"]);
  await p.locator(".routine-row [data-action=more]").click();
  await p.click("#routineMenu [data-rm=append]");
  eq(await titlesOf(p), ["Existant", "X", "Y"]);
  await p.click("nav.tabbar [data-tab=routines]");
  await p.locator(".routine-row [data-action=more]").click();
  await p.click("#routineMenu [data-rm=replace]");
  assert(await p.locator("#confirmSheet").isVisible(), "confirmation intégrée");
  await p.click("#confirmOk");
  eq(await titlesOf(p), ["X", "Y"]);
  return p;
});
spec("F5", "enregistrer la liste ouverte comme routine", async () => {
  const p = await open();
  await add(p, "Café 10m"); await add(p, "Emails 20m");
  await p.click("#listMenu");
  await p.click("#listToRoutine");
  await p.click("nav.tabbar [data-tab=routines]");
  eq(await p.locator(".routine-row .row-title").allTextContents(), ["Ma liste"]);
  assert((await text(p, ".routine-row .row-sub")).includes("30 min"), "30 min");
  return p;
});
spec("F6", "supprimer une routine (confirmation + annuler)", async () => {
  const p = await open();
  await createRoutineUI(p, "R", ["A"]);
  await p.locator(".routine-row [data-action=more]").click();
  await p.click("#routineMenu [data-rm=delete]");
  await p.click("#confirmOk");
  assert(await p.locator(".routine-row").count() === 0, "aucune routine");
  await p.click("#toastUndo");
  eq(await p.locator(".routine-row .row-title").allTextContents(), ["R"]);
  return p;
});

// ================================================================ G — persistance
spec("G1", "rechargement : listes, liste ouverte, plus tard, réglages", async () => {
  const p = await open();
  await add(p, "A"); await add(p, "B");
  await card(p, 0).locator("[data-action=later]").click();
  await newList(p, "Cuisine");
  await add(p, "Cuire");
  await p.click("nav.tabbar [data-tab=settings]");
  await p.locator("#setSound").uncheck();
  await p.reload(); await p.waitForSelector("#app[data-ready='1']");
  eq(await chipNames(p), ["Ma liste", "Cuisine"]);
  eq(await chip(p, "Cuisine").getAttribute("aria-pressed"), "true");
  await p.click("nav.tabbar [data-tab=list]");
  eq(await titlesOf(p), ["Cuire"]);
  await p.click("nav.tabbar [data-tab=settings]");
  assert(!(await p.locator("#setSound").isChecked()), "son désactivé conservé");
  await p.click("nav.tabbar [data-tab=later]");
  eq(await p.locator(".later-row .row-title").allTextContents(), ["B"]);
  return p;
});
spec("G2", "base partagée chargée au démarrage, jamais écrasée, puis alimentée", async () => {
  const saved = { version: 3, lists: [{ id: "l1", name: "Boulot", tasks: [{ id: "t1", emoji: "📝", title: "Depuis la base", minutes: 20 }] }], currentListId: "l1", updatedAtMs: 1000, writer: "autre" };
  const p = await open({ db: { initial: saved } });
  await p.waitForFunction(() => document.getElementById("nowTitle").textContent.includes("Depuis la base"));
  eq(await chipNames(p), ["Boulot"]);
  eq(await p.evaluate(() => window.__dbWrites.length), 0, "aucune écriture au démarrage");
  await add(p, "Nouvelle");
  await p.clock.runFor(2000);
  const doc = await p.evaluate(() => window.__dbDoc());
  eq(doc.lists[0].tasks.map((t) => t.title), ["Depuis la base", "Nouvelle"]);
  return p;
});
spec("G2", "base vide : l'état local y est écrit", async () => {
  const p = await open({ db: { initial: null } });
  await add(p, "Locale");
  await p.clock.runFor(2000);
  const doc = await p.evaluate(() => window.__dbDoc());
  eq(doc.lists[0].tasks.map((t) => t.title), ["Locale"]);
  return p;
});
spec("G3", "version plus récente adoptée, plus ancienne et écho ignorés", async () => {
  const p = await open({ db: { initial: null } });
  await add(p, "Locale");
  await p.clock.runFor(2000);
  const writes = await p.evaluate(() => window.__dbWrites.length);
  await p.clock.runFor(2000);
  eq(await p.evaluate(() => window.__dbWrites.length), writes, "l'écho de sa propre écriture ne relance rien");
  const mk = (title, ts) => ({ version: 3, lists: [{ id: "main", name: "Ma liste", tasks: [{ id: "x" + ts, title, minutes: 5 }] }], updatedAtMs: ts, writer: "autre" });
  await p.evaluate((d) => window.__dbPush(d), mk("Ancien", 1));
  await p.clock.runFor(100);
  eq(await titlesOf(p), ["Locale"]);
  await p.evaluate((d) => window.__dbPush({ ...d, updatedAtMs: Date.now() + 5000 }), mk("Distant", 2));
  await p.clock.runFor(100);
  eq(await titlesOf(p), ["Distant"]);
  return p;
});
spec("G3", "une relecture qui arrive en retard ne fait pas réapparaître une tâche terminée", async () => {
  const t0 = T0.getTime();
  const tk2 = (id, title) => ({ id, emoji: "🧠", title, minutes: 10, spentSec: 0 });
  const initial = { version: 3, lists: [{ id: "main", name: "Ma liste", tasks: [tk2("a", "A"), tk2("b", "B"), tk2("c", "C")], active: null, alertedTaskId: null }],
    currentListId: "main", later: [], done: [], trash: [], routines: [], settings: {}, updatedAtMs: t0 - 60000, writer: "pc" };
  const p = await open({ db: { initial } });
  await p.clock.runFor(1000);
  await p.evaluate(() => { window.__dbSlowNextGet = 3000; }); // la prochaine relecture répondra dans 3 s, avec l'état d'avant
  await p.evaluate(() => window.dispatchEvent(new Event("online")));
  await card(p, 0).locator("[data-action=complete]").click(); // « B » terminée pendant ce temps
  await p.clock.runFor(1000);
  eq(await titlesOf(p), ["A", "C"]);
  await p.clock.runFor(4000); // la réponse périmée arrive
  eq(await titlesOf(p), ["A", "C"], "B ne réapparaît pas");
  eq(await p.evaluate(() => window.__dbDoc().lists[0].tasks.map((t) => t.title)), ["A", "C"]);
  return p;
});
spec("G4", "données v2 de la base affichées dans « Ma liste »", async () => {
  const v2 = { version: 2, tasks: [{ id: "a", emoji: "📝", title: "Préparer le point", minutes: 20 }], active: null, later: [], done: [], routines: [{ id: "r", name: "Routine du matin", items: [{ title: "Café", emoji: "☕", minutes: 10 }] }], settings: {}, updatedAtMs: 1794904738218 };
  const p = await open({ db: { initial: v2 } });
  await p.waitForFunction(() => document.getElementById("nowTitle").textContent.includes("Préparer"));
  eq(await chipNames(p), ["Ma liste"]);
  await p.click("nav.tabbar [data-tab=routines]");
  eq(await p.locator(".routine-row .row-title").allTextContents(), ["Routine du matin"]);
  return p;
});

// ================================================================ H / I
spec("H1", "réglages : enchaînement, durée par défaut, thème", async () => {
  const p = await open();
  await p.click("nav.tabbar [data-tab=settings]");
  await p.locator("#setAuto").uncheck();
  await p.fill("#setDefault", "40");
  await p.locator("#setDefault").press("Tab");
  await p.selectOption("#setTheme", "dark");
  eq(await p.evaluate(() => document.documentElement.dataset.theme), "dark");
  await p.click("nav.tabbar [data-tab=list]");
  await add(p, "A"); await add(p, "B");
  eq(await card(p, 0).locator(".task-dur").inputValue(), "40:00");
  await p.click("#nowToggle");
  await p.click("#nowDone");
  await p.clock.runFor(5000);
  eq(await text(p, "#nowTimer"), "40:00", "la suivante reste en pause");
  return p;
});
spec("I1", "raccourcis N, Espace, Échap, [ ]", async () => {
  const p = await open();
  await add(p, "A 10m");
  await p.locator("#quickAdd").blur();
  await p.keyboard.press("n");
  eq(await p.evaluate(() => document.activeElement.id), "quickAdd");
  await p.locator("#quickAdd").blur();
  await p.keyboard.press("Space");
  await p.clock.runFor(10000);
  eq(await text(p, "#nowTimer"), "09:50");
  await p.click("#nowFocus");
  await p.keyboard.press("Space");
  await p.clock.runFor(10000);
  eq(await text(p, "#focusTimer"), "09:50");
  await p.keyboard.press("Escape");
  assert(await p.locator("#viewFocus").isHidden(), "Échap quitte le focus");
  await newList(p, "Deux");
  await p.locator("#quickAdd").blur();
  await p.keyboard.press("[");
  eq(await chip(p, "Ma liste").getAttribute("aria-pressed"), "true");
  await p.keyboard.press("]");
  eq(await chip(p, "Deux").getAttribute("aria-pressed"), "true");
  return p;
});

// ================================================================ v4
spec("C3", "changer le temps sur la carte « Maintenant » (boutons et saisie)", async () => {
  const p = await open();
  await add(p, "A 10m");
  await p.click("#nowPlus5"); eq(await text(p, "#nowTimer"), "15:00");
  await p.click("#nowMinus5"); eq(await text(p, "#nowTimer"), "10:00");
  await p.click("#nowPlus5"); eq(await text(p, "#nowTimer"), "15:00");
  await p.click("#nowMinus5"); eq(await text(p, "#nowTimer"), "10:00");
  await p.click("#nowPlus5"); await p.click("#nowMinus5"); await p.click("#nowPlus5"); await p.click("#nowMinus5");
  await p.click("#nowTimer"); await p.fill("#nowTimerInput", "11"); await p.press("#nowTimerInput", "Enter");
  eq(await text(p, "#nowTimer"), "11:00");
  await p.click("#nowToggle");
  await p.clock.runFor(60000);
  await p.click("#nowToggle");
  await p.click("#nowPlus5"); eq(await text(p, "#nowTimer"), "15:00");
  await p.click("#nowMinus5"); eq(await text(p, "#nowTimer"), "10:00");
  await p.fill("#quickAdd", "B 10m"); await p.press("#quickAdd", "Enter");
  await p.click("#nowToggle");
  await p.clock.runFor(60000);
  await p.click("#nowPlus5");
  eq(await text(p, "#nowTimer"), "14:00");
  return p;
});
spec("C3", "toucher le minuteur et taper le temps restant (carte et focus)", async () => {
  const p = await open();
  await add(p, "A 20m");
  await p.click("#nowTimer");
  assert(await p.locator("#nowTimerInput").isVisible(), "champ de saisie visible");
  eq(await p.evaluate(() => document.activeElement.id), "nowTimerInput");
  eq(await p.inputValue("#nowTimerInput"), "20:00");
  await p.keyboard.press("ControlOrMeta+a");
  await p.keyboard.type("35");
  await p.keyboard.press("Enter");
  eq(await text(p, "#nowTimer"), "35:00");
  await p.click("#nowToggle");
  await p.clock.runFor(61000);
  await p.click("#nowTimer");
  eq(await p.inputValue("#nowTimerInput"), "33:59");
  await p.fill("#nowTimerInput", "10");
  await p.press("#nowTimerInput", "Enter");
  eq(await text(p, "#nowTimer"), "10:00");
  await p.clock.runFor(5000);
  eq(await text(p, "#nowTimer"), "09:55");
  await p.click("#nowTimer");
  await p.fill("#nowTimerInput", "99");
  await p.press("#nowTimerInput", "Escape");
  eq(await text(p, "#nowTimer"), "09:55", "Échap annule");
  await p.click("#nowFocus");
  await p.click("#focusTimer");
  await p.fill("#focusTimerInput", "5");
  await p.press("#focusTimerInput", "Enter");
  eq(await text(p, "#focusTimer"), "05:00");
  return p;
});
async function dragTo(p, handle, target, dy = 0) {
  await handle.scrollIntoViewIfNeeded();
  const box0 = typeof target.boundingBox === "function" ? await target.boundingBox() : target;
  const box = { ...box0, y: Math.max(box0.y, 10), height: Math.min(box0.y + box0.height, 2000) - Math.max(box0.y, 10) };
  const hb = await handle.boundingBox();
  await p.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
  await p.mouse.down();
  await p.mouse.move(hb.x + 5, box.y + box.height / 2 + dy, { steps: 10 });
  await p.mouse.up();
}
spec("A10", "glisser une tâche de la file sur « Maintenant » quand la liste tourne", async () => {
  const p = await open();
  for (const t of ["A 10m", "B 10m", "C 10m"]) await add(p, t);
  await p.click("#nowToggle");
  await p.clock.runFor(30000);
  await dragTo(p, card(p, 1).locator(".move-col"), p.locator("#nowCard"));
  eq(await titlesOf(p), ["C", "A", "B"]);
  await p.clock.runFor(10000);
  eq(await text(p, "#nowLabel"), "En cours");
  eq(await text(p, "#nowTimer"), "09:50");
  eq((await card(p, 0).locator(".task-timer").textContent()).trim(), "09:30");
  return p;
});
spec("A10", "glisser sur « Maintenant » sans minuteur : devient la prochaine", async () => {
  const p = await open();
  for (const t of ["A", "B", "C"]) await add(p, t);
  await dragTo(p, card(p, 0).locator(".move-col"), p.locator("#nowCard"));
  eq(await titlesOf(p), ["B", "A", "C"]);
  eq(await text(p, "#nowLabel"), "Prochaine");
  return p;
});
spec("A11", "tout en haut = tâche en cours ; monter depuis la première carte aussi ; tout en bas", async () => {
  const p = await open();
  for (const t of ["A", "B", "C", "D"]) await add(p, t);
  await p.click("#nowToggle");
  await card(p, 2).locator("[data-action=top]").click();
  eq(await titlesOf(p), ["D", "A", "B", "C"]);
  eq(await text(p, "#nowLabel"), "En cours", "D démarre à la place de A");
  assert(!(await card(p, 0).locator("[data-action=up]").isDisabled()), "monter possible depuis la 1re carte");
  await card(p, 0).locator("[data-action=up]").click();
  eq(await titlesOf(p), ["A", "D", "B", "C"]);
  await card(p, 0).locator("[data-action=bottom]").click();
  eq(await titlesOf(p), ["A", "B", "C", "D"]);
  assert(await card(p, 2).locator("[data-action=bottom]").isDisabled(), "déjà tout en bas");
  return p;
});
spec("U4", "heure estimée sur chaque tâche", async () => {
  const p = await open();
  await add(p, "A 10m"); await add(p, "B 30m"); await add(p, "C 5m");
  assert((await text(p, "#nowEta")).includes("09:10"), "fin estimée de la tâche courante");
  eq((await card(p, 0).locator(".task-eta").textContent()).trim(), "09:10 → 09:40");
  eq((await card(p, 1).locator(".task-eta").textContent()).trim(), "09:40 → 09:45");
  await p.click("#nowToggle");
  await p.clock.runFor(120000);
  await p.click("#nowToggle"); // pause : le créneau glisse avec le temps
  await p.clock.runFor(180000);
  eq((await card(p, 0).locator(".task-eta").textContent()).trim(), "09:13 → 09:43");
  return p;
});
spec("L6", "flèches ‹ › : liste précédente / suivante", async () => {
  const p = await openPhone();
  assert(await p.locator("#listNext").isHidden(), "pas de flèche avec une seule liste");
  for (let i = 1; i <= 6; i++) await newList(p, `Liste longue numéro ${i}`);
  eq(await text(p, "#curListName"), "Liste longue numéro 6");
  assert(await p.locator("#listNext").isDisabled(), "› grisée en fin");
  await p.click("#listPrev");
  eq(await text(p, "#curListName"), "Liste longue numéro 5");
  await p.click("#listNext");
  eq(await text(p, "#curListName"), "Liste longue numéro 6");
  for (let i = 0; i < 6; i++) await p.click("#listPrev");
  eq(await text(p, "#curListName"), "Ma liste");
  assert(await p.locator("#listPrev").isDisabled(), "‹ grisée au début");
  const r = await p.evaluate(() => { const b = document.getElementById("listBarWrap").getBoundingClientRect(); return { w: b.width, sw: document.documentElement.scrollWidth, vw: innerWidth }; });
  assert(r.sw <= r.vw, "rien ne déborde");
  return p;
});
spec("E4", "afficher les terminées en bas de la liste et les remettre", async () => {
  const p = await open();
  await add(p, "A"); await add(p, "B");
  assert(await p.locator("#doneToggle").isHidden(), "pas d'interrupteur sans terminées");
  await p.click("#nowDone");
  eq(await titlesOf(p), ["B"]);
  assert((await text(p, "#doneToggle")).includes("Terminées (1)"), "compteur");
  assert(await p.locator(".list-done-row").count() === 0 || await p.locator(".list-done-row").first().isHidden(), "masquées par défaut");
  await p.click("#doneToggle");
  eq(await p.locator(".list-done-row .row-title").allTextContents(), ["A"]);
  await p.reload(); await p.waitForSelector("#app[data-ready='1']");
  eq(await p.locator(".list-done-row .row-title").allTextContents(), ["A"], "choix mémorisé");
  await p.locator(".list-done-row [data-action=restore]").click();
  eq(await titlesOf(p), ["B", "A"]);
  assert(await p.locator("#doneToggle").isHidden(), "plus de terminées dans cette liste");
  return p;
});

spec("A12", "ajouter une tâche en haut (bouton ⤒ ou Maj+Entrée)", async () => {
  const p = await open();
  await add(p, "A"); await add(p, "B");
  await p.fill("#quickAdd", "Urgent 5m");
  await p.click("#quickAddTop");
  eq(await titlesOf(p), ["Urgent", "A", "B"]);
  eq(await p.inputValue("#quickAdd"), "");
  await p.click("#nowToggle");
  await p.fill("#quickAdd", "Encore plus urgent");
  await p.press("#quickAdd", "Shift+Enter");
  eq(await titlesOf(p), ["Urgent", "Encore plus urgent", "A", "B"]);
  await add(p, "Normal");
  eq((await titlesOf(p)).at(-1), "Normal");
  return p;
});

// ================================================================ v6
spec("U4", "créneau posé sur le bord de la carte, en gras", async () => {
  const p = await open();
  await add(p, "A 10m"); await add(p, "B 30m");
  const st = await card(p, 0).locator(".task-eta").evaluate((e) => {
    const cs = getComputedStyle(e), card = e.closest(".task-card").getBoundingClientRect(), r = e.getBoundingClientRect();
    return { pos: cs.position, weight: +cs.fontWeight, straddles: r.top < card.top && r.bottom > card.top,
      centered: Math.abs((r.left + r.right) / 2 - (card.left + card.right) / 2) < 3 };
  });
  assert(st.pos === "absolute" && st.weight >= 700 && st.straddles && st.centered, `étiquette centrée sur le bord attendue : ${JSON.stringify(st)}`);
  const hero = await p.locator("#nowEta").evaluate((e) => { const c = e.closest(".now-card").getBoundingClientRect(), r = e.getBoundingClientRect();
    return r.top < c.top && r.bottom > c.top && Math.abs((r.left + r.right) / 2 - (c.left + c.right) / 2) < 3; });
  assert(hero, "fin de la tâche courante centrée sur le bord de la carte");
  return p;
});
spec("U3", "temps restant de la liste en grand", async () => {
  const p = await open();
  await add(p, "A 15m"); await add(p, "B 1h30");
  eq(await text(p, "#listRemaining"), "1 h 45");
  eq(await text(p, "#listFinish"), "10:45");
  const size = await p.locator("#listRemaining").evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  assert(size >= 20, `chiffre bien visible attendu (${size}px)`);
  return p;
});
spec("A9", "terminer et supprimer en un clic sur la carte (supprimer annulable)", async () => {
  const p = await open();
  for (const t of ["A", "B", "C"]) await add(p, t);
  await card(p, 0).locator("[data-action=delete]").click();
  eq(await titlesOf(p), ["A", "C"]);
  await p.click("#toastUndo");
  eq(await titlesOf(p), ["A", "B", "C"]);
  await card(p, 1).locator("[data-action=complete]").click();
  eq(await titlesOf(p), ["A", "B"]);
  await p.click("nav.tabbar [data-tab=done]");
  eq(await p.locator(".done-row .row-title").allTextContents(), ["C"]);
  return p;
});
spec("C10", "styles d'horloge : anneau, camembert, chiffres", async () => {
  const p = await open();
  await add(p, "A 10m");
  await p.click("#nowToggle");
  assert(await p.locator("#nowClock").isVisible(), "mini-horloge sur la carte");
  await p.click("nav.tabbar [data-tab=settings]");
  await p.selectOption("#setClock", "pie");
  await p.click("nav.tabbar [data-tab=list]");
  await p.click("#nowFocus");
  await p.clock.runFor(300000);
  assert(await p.locator("#focusPie").isVisible(), "camembert visible");
  assert(await p.locator("#focusRingSvg").isHidden(), "anneau masqué");
  const d = await p.locator("#pieWedge").getAttribute("d");
  assert(d && d.includes(" A"), `part de camembert tracée : ${d}`);
  await p.click("#focusBack");
  await p.click("nav.tabbar [data-tab=settings]");
  await p.selectOption("#setClock", "digital");
  await p.click("nav.tabbar [data-tab=list]");
  assert(await p.locator("#nowClock").isHidden(), "pas de mini-horloge en mode chiffres");
  await p.click("#nowFocus");
  assert(await p.locator("#focusPie").isHidden() && await p.locator("#focusRingSvg").isHidden(), "chiffres seuls");
  eq(await text(p, "#focusTimer"), "05:00");
  return p;
});
spec("H2", "changer la couleur d'accentuation (mémorisée)", async () => {
  const p = await open();
  const accent = () => p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--accent").trim().toLowerCase());
  const before = await accent();
  await p.click("nav.tabbar [data-tab=settings]");
  await p.locator("#setAccent [data-accent=blue]").click();
  const blue = await accent();
  assert(blue !== before && blue.length > 0, `couleur changée (${before} → ${blue})`);
  await p.reload(); await p.waitForSelector("#app[data-ready='1']");
  eq(await accent(), blue);
  eq(await p.locator("#setAccent [aria-pressed=true]").getAttribute("data-accent"), "blue");
  return p;
});
spec("C11", "passage automatique à la tâche suivante à la fin du temps", async () => {
  const p = await open();
  await p.click("nav.tabbar [data-tab=settings]");
  await p.locator("#setAutoAdvance").check();
  await p.click("nav.tabbar [data-tab=list]");
  await add(p, "A 1m"); await add(p, "B 5m");
  await p.click("#nowToggle");
  await p.clock.runFor(65000);
  eq(await text(p, "#nowTitle"), "B");
  eq(await text(p, "#nowLabel"), "En cours");
  const t = await text(p, "#nowTimer");
  assert(["04:55", "04:56"].includes(t), `B a démarré à la fin de A : ${t}`);
  await p.click("nav.tabbar [data-tab=done]");
  assert((await text(p, ".done-row")).includes("1 min"), "A terminée avec 1 min");
  return p;
});
spec("F4", "réglage : charger une routine en haut de la liste", async () => {
  const p = await open();
  await add(p, "A"); await add(p, "B");
  await p.click("#nowToggle");
  await p.click("nav.tabbar [data-tab=settings]");
  await p.selectOption("#setRoutineInsert", "top");
  await createRoutineUI(p, "R", ["X", "Y"]);
  await p.locator(".routine-row [data-action=more]").click();
  assert((await text(p, "#routineMenu [data-rm=append]")).includes("en haut"), "libellé « en haut »");
  await p.click("#routineMenu [data-rm=append]");
  eq(await titlesOf(p), ["A", "X", "Y", "B"]);
  return p;
});

// ================================================================ v7
async function openPhone() {
  const context = await browser.newContext({ ...devices["iPhone 13"] });
  context.setDefaultTimeout(5000);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.clock.install({ time: T0 });
  await page.clock.pauseAt(new Date(T0.getTime() + 1000));
  await page.goto(URL_, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#app[data-ready='1']");
  page.errors = errors;
  return page;
}
async function smallTargets(p, scope) {
  return p.evaluate((scope) => {
    const out = [];
    document.querySelectorAll(scope + " button, " + scope + " input, " + scope + " select").forEach((el) => {
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height || el.closest("[hidden]")) return;
      if (el.type === "checkbox") return;
      if (r.width < 40 || r.height < 40) out.push(`${el.id || el.className || el.tagName} ${Math.round(r.width)}×${Math.round(r.height)}`);
    });
    return out;
  }, scope);
}
spec("U5", "mobile : cibles ≥ 40 px, champs ≥ 16 px, pas de défilement horizontal", async () => {
  const p = await openPhone();
  await newList(p, "Cuisine");
  for (const t of ["Éplucher 10m", "Cuire le riz 18m", "Dresser 5m"]) await add(p, t);
  await p.click("#nowToggle");
  await openList(p, "Ma liste");
  await add(p, "Emails 15m"); await add(p, "Rapport 30m");
  await p.locator("#quickAdd").blur();
  const small = await smallTargets(p, "#app");
  assert(small.length === 0, "commandes trop petites : " + small.join(", "));
  const fonts = await p.evaluate(() => [...document.querySelectorAll("input")].filter((i) => i.getBoundingClientRect().width && i.type !== "checkbox").map((i) => parseFloat(getComputedStyle(i).fontSize)).filter((f) => f < 16));
  eq(fonts, [], "champs < 16 px");
  const overflow = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert(overflow <= 0, `débordement horizontal de ${overflow}px`);
  await menuFor(p, "Rapport");
  const smallSheet = await smallTargets(p, "#taskSheet");
  assert(smallSheet.length === 0, "menu : commandes trop petites : " + smallSheet.join(", "));
  await p.keyboard.press("Escape");
  await p.click("nav.tabbar [data-tab=settings]");
  const smallSet = await smallTargets(p, "#viewSettings");
  assert(smallSet.length === 0, "réglages : commandes trop petites : " + smallSet.join(", "));
  const emojiIcons = await p.evaluate(() => [...document.querySelectorAll("nav.tabbar button")].filter((b) => !b.querySelector("svg")).length);
  eq(emojiIcons, 0, "onglets sans icône vectorielle");
  return p;
});
spec("C10", "horloges en grand : camembert du focus et miniature de la carte", async () => {
  const p = await openPhone();
  await add(p, "A 10m");
  await p.click("#nowToggle");
  await p.click("nav.tabbar [data-tab=settings]");
  await p.selectOption("#setClock", "pie");
  await p.click("nav.tabbar [data-tab=list]");
  const mini = await p.locator("#nowClock").boundingBox();
  assert(mini.width >= 64, `miniature trop petite : ${mini.width}px`);
  await p.click("#nowFocus");
  const vw = await p.evaluate(() => window.innerWidth);
  const pie = await p.locator("#focusPie").boundingBox();
  assert(pie.width >= vw * 0.74, `camembert trop petit : ${pie.width}px pour ${vw}px`);
  await p.click("#focusBack");
  await p.click("nav.tabbar [data-tab=settings]");
  await p.selectOption("#setClock", "ring");
  await p.click("nav.tabbar [data-tab=list]");
  await p.click("#nowFocus");
  const ring = await p.locator("#focusRingSvg").boundingBox();
  assert(ring.width >= vw * 0.74, `anneau trop petit : ${ring.width}px`);
  return p;
});
spec("H2", "toute l'interface suit la couleur choisie (plus rien de vert)", async () => {
  const p = await open();
  await add(p, "A 10m"); await add(p, "B");
  await p.click("#nowToggle");
  await newList(p, "Autre");
  await add(p, "C");
  await p.click("nav.tabbar [data-tab=settings]");
  const bgGreen = await p.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await p.locator("#setAccent [data-accent=violet]").click();
  const bgViolet = await p.evaluate(() => getComputedStyle(document.body).backgroundColor);
  assert(bgGreen !== bgViolet, "le fond doit suivre la teinte");
  for (const tab of ["settings", "list"]) {
    await p.click(`nav.tabbar [data-tab=${tab}]`);
    const greens = await p.evaluate(() => {
      const isGreen = (c) => {
        const m = c && c.match(/rgba?\((\d+), (\d+), (\d+)/);
        if (!m) return false;
        const [r, g, b] = m.slice(1).map(Number);
        return g > r + 25 && g > b + 15; // dominante verte nette
      };
      const bad = [];
      document.querySelectorAll("#app *").forEach((el) => {
        if (!el.getBoundingClientRect().width || el.closest("#setAccent, #setHarmony")) return; // les pastilles montrent chaque couleur, les harmonies leurs couleurs d'appoint
        const cs = getComputedStyle(el);
        for (const prop of ["color", "backgroundColor", "borderTopColor", "fill", "stroke"]) {
          if (prop === "borderTopColor" && parseFloat(cs.borderTopWidth) === 0) continue;
          if (isGreen(cs[prop])) bad.push(`${el.id || el.className.baseVal || el.className || el.tagName}.${prop}=${cs[prop]}`);
        }
      });
      return bad;
    });
    assert(greens.length === 0, `éléments encore verts (${tab}) : ` + greens.slice(0, 8).join(" | "));
  }
  return p;
});
spec("H3", "choisir un son le fait entendre ; la fin du temps utilise ce son", async () => {
  const p = await open();
  await p.click("nav.tabbar [data-tab=settings]");
  eq(await p.locator("#setSoundType option").count(), 5);
  await p.selectOption("#setSoundType", "bell");
  eq(await p.evaluate(() => window.__sablierLastSound), "bell");
  await p.selectOption("#setSoundType", "bowl");
  await p.click("#testSound");
  eq(await p.evaluate(() => window.__sablierLastSound), "bowl");
  await p.evaluate(() => { window.__sablierLastSound = null; });
  await p.click("nav.tabbar [data-tab=list]");
  await add(p, "A 1m");
  await p.click("#nowToggle");
  await p.clock.runFor(61000);
  eq(await p.evaluate(() => window.__sablierLastSound), "bowl");
  return p;
});

// ================================================================ v8
spec("C10", "horloge compacte sur la carte (temps au centre), grande en vue maximisée", async () => {
  const p = await openPhone();
  await add(p, "A 10m");
  await p.click("#nowToggle");
  const vw = await p.evaluate(() => window.innerWidth);
  const clock = await p.locator("#nowClock").boundingBox();
  assert(clock.width >= 88 && clock.width <= 130, `horloge compacte : ${clock.width}px`);
  const digits = await p.locator("#nowTimer").boundingBox();
  const cx = (b) => b.x + b.width / 2, cy = (b) => b.y + b.height / 2;
  assert(Math.abs(cx(digits) - cx(clock)) < 12 && Math.abs(cy(digits) - cy(clock)) < 12, "chiffres au centre de l'horloge");
  await p.locator("#nowClock").click({ position: { x: 6, y: clock.height / 2 } }); // sur le bord de l'horloge
  assert(await p.locator("#nowTimerInput").isVisible(), "toucher l'horloge ouvre la saisie");
  await p.keyboard.press("Escape");
  await p.click("#nowFocus");
  const big = await p.locator("#focusClock").boundingBox();
  assert(big.width >= vw * 0.6, `grande horloge en vue maximisée : ${big.width}px pour ${vw}px`);
  return p;
});
spec("C10", "cadran minuteur : 60 graduations, chiffres 0 à 55, part = minutes restantes", async () => {
  const p = await openPhone();
  await p.click("nav.tabbar [data-tab=settings]");
  await p.selectOption("#setClock", "pie");
  await p.click("nav.tabbar [data-tab=list]");
  await add(p, "A 30m");
  await p.click("#nowToggle");
  await p.clock.runFor(15 * 60000);
  eq(await p.locator("#nowClock .tick").count(), 60);
  eq(await p.locator("#nowClock .dial-num").allTextContents(), ["0", "5", "10", "15", "20", "25", "30", "35", "40", "45", "50", "55"]);
  const frac = await p.locator("#miniPie").getAttribute("data-frac");
  eq(frac, "0.25", "15 min restantes = un quart du cadran");
  await p.click("#nowFocus");
  eq(await p.locator("#focusPie .tick").count(), 60);
  const pie = await p.locator("#focusPie").boundingBox(), dg = await p.locator("#focusTimer").boundingBox();
  assert(Math.abs(pie.y + pie.height / 2 - (dg.y + dg.height / 2)) < 12, "chiffres au centre du cadran en focus");
  return p;
});
spec("H3", "sons : registre médium-aigu, non répétitifs, volume homogène", async () => {
  const p = await open();
  const stats = await p.evaluate(() => window.__sablierSoundStats());
  for (const [name, st] of Object.entries(stats)) {
    assert(st.minFreq >= 250, `${name} : note trop grave (${st.minFreq} Hz)`);
    assert(st.maxRepeat <= 2, `${name} : même note répétée ${st.maxRepeat} fois`);
    assert(st.duration <= 4.5, `${name} : trop long (${st.duration} s)`);
  }
  const peaks = await p.evaluate(() => window.__sablierRenderPeaks());
  const vals = Object.values(peaks);
  assert(Math.max(...vals) <= 0.95, "saturation : " + JSON.stringify(peaks));
  assert(Math.min(...vals) >= Math.max(...vals) * 0.5, "volumes trop différents : " + JSON.stringify(peaks));
  return p;
});

spec("A9", "disposition : ⤒/⤓ en colonne à gauche, actions libellées en bas à droite", async () => {
  const p = await openPhone();
  for (const t of ["A", "B", "C"]) await add(p, t);
  await p.locator("#quickAdd").blur();
  const c = card(p, 0);
  const boxes = [];
  for (const a of ["top", "up", "down", "bottom"]) boxes.push(await c.locator(`.move-col [data-action=${a}]`).boundingBox());
  const title = await c.locator(".task-title").boundingBox();
  assert(boxes.every((b) => b.x + b.width <= title.x), "flèches à gauche du titre");
  assert(boxes.every((b, i) => i === 0 || (Math.abs(b.x - boxes[0].x) < 2 && b.y > boxes[i - 1].y)), "dans l'ordre ⤒ ↑ ↓ ⤓, en colonne");
  const labels = await c.locator(".quick-acts button").allTextContents();
  eq(labels.map((l) => l.trim()), ["Plus tard", "Fait", "Suppr.", "Insérer", "Modifier"]);
  const widths = await c.locator(".quick-acts button").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().width));
  assert(Math.max(...widths) - Math.min(...widths) <= 2, "actions de même largeur : " + widths.join(","));
  const bg = await c.locator(".quick-acts").evaluate((e) => getComputedStyle(e).backgroundColor);
  assert(bg === "rgba(0, 0, 0, 0)" || bg === "transparent", "pas de fond derrière les actions : " + bg);
  eq(await c.locator(".move-col").evaluate((e) => getComputedStyle(e).touchAction), "none", "on glisse par la colonne de flèches");
  assert(await c.locator(".task-emoji").evaluate((e) => getComputedStyle(e).touchAction !== "none"), "pas par l'emoji (la page défile)");
  eq(await p.locator("#taskList svg path[d^='M9 6h.01']").count(), 0, "plus de poignée à points");
  const tb = await c.locator(".task-title").boundingBox(), dur = await c.locator(".task-dur").boundingBox();
  assert(dur.y >= tb.y + tb.height - 4, "durée affichée sous le titre");
  return p;
});

spec("C3", "toucher l'horloge par erreur ne fait rien perdre ; secondes acceptées", async () => {
  const p = await open();
  await add(p, "A 20m");
  await p.click("#nowToggle");
  await p.clock.runFor(18000);
  eq(await text(p, "#nowTimer"), "19:42");
  await p.click("#nowTimer");
  eq(await p.inputValue("#nowTimerInput"), "19:42");
  await p.click("#nowTitle"); // ferme sans modifier
  assert(await p.locator("#nowTimerInput").isHidden(), "champ refermé");
  await p.clock.runFor(2000);
  eq(await text(p, "#nowTimer"), "19:40", "aucune perte de progression");
  await p.click("#nowTimer");
  await p.press("#nowTimerInput", "Enter"); // Entrée sans modification
  eq(await text(p, "#nowTimer"), "19:40");
  await p.click("#nowTimer");
  await p.fill("#nowTimerInput", "5:30");
  await p.press("#nowTimerInput", "Enter");
  eq(await text(p, "#nowTimer"), "05:30");
  await p.click("#nowTimer");
  await p.fill("#nowTimerInput", "12.15");
  await p.press("#nowTimerInput", "Enter");
  eq(await text(p, "#nowTimer"), "12:15");
  await p.click("nav.tabbar [data-tab=done]");
  await p.click("nav.tabbar [data-tab=list]");
  assert((await text(p, "#nowMeta")).includes("20 s passées"), "temps passé conservé : " + await text(p, "#nowMeta"));
  return p;
});
spec("H3", "sons sobres : 2 notes max, ≤ 3 kHz, centrés (gauche = droite)", async () => {
  const p = await open();
  const stats = await p.evaluate(() => window.__sablierSoundStats());
  for (const [name, st] of Object.entries(stats)) {
    assert(st.notes <= 2, `${name} : ${st.notes} notes`);
    assert(st.maxFreq <= 3000, `${name} : composante trop aiguë (${st.maxFreq} Hz)`);
  }
  const bal = await p.evaluate(() => window.__sablierRenderBalance());
  for (const [name, b] of Object.entries(bal)) assert(Math.abs(b.left - b.right) <= 0.01 * Math.max(b.left, b.right), `${name} : déséquilibre G/D ${JSON.stringify(b)}`);
  const peaks = await p.evaluate(() => window.__sablierRenderPeaks());
  assert(Math.max(...Object.values(peaks)) <= 0.6, "volume trop fort : " + JSON.stringify(peaks));
  return p;
});

// ================================================================ v10
spec("G5", "exporter puis réimporter ses données", async () => {
  const p = await open();
  await add(p, "Garder 15m"); await add(p, "Aussi");
  await p.click("nav.tabbar [data-tab=settings]");
  await p.click("#exportData");
  const json = await p.inputValue("#dataText");
  assert(json.includes("Garder") && json.includes("routines"), "export complet");
  await p.click("#dataClose");
  await p.click("nav.tabbar [data-tab=list]");
  await menuFor(p, "Garder"); await p.click("#taskSheet [data-ts=delete]");
  eq(await titlesOf(p), ["Aussi"]);
  await p.click("nav.tabbar [data-tab=settings]");
  await p.click("#importData");
  await p.fill("#dataText", "n'importe quoi");
  await p.click("#dataApply");
  assert(await p.locator("#dataError").isVisible(), "erreur sur texte invalide");
  await p.fill("#dataText", json);
  await p.click("#dataApply");
  await p.click("#confirmOk");
  await p.click("nav.tabbar [data-tab=list]");
  eq(await titlesOf(p), ["Garder", "Aussi"]);
  return p;
});

const FIREBASE_MOCK = ({ users, docs }) => {
  const store = new Map(Object.entries(docs || {}));
  const accounts = { ...(users || {}) };
  const listeners = new Map();
  let current = null, authCbs = [];
  const snap = (path) => ({ exists: () => store.has(path), data: () => (store.has(path) ? JSON.parse(JSON.stringify(store.get(path))) : undefined) });
  const emit = (path) => { if (!window.__fbMuteAll) (listeners.get(path) || []).forEach((cb) => setTimeout(() => cb(snap(path)), 0)); };
  window.__fbSet = (path, data) => store.set(path, JSON.parse(JSON.stringify(data)));
  const setUser = (u) => { current = u; authCbs.forEach((cb) => setTimeout(() => cb(u), 0)); };
  window.__fbWrites = [];
  window.__fbBreakListeners = () => { const cbs = window.__fbErrCbs || []; window.__fbErrCbs = []; cbs.forEach((f) => f()); };
  window.__fbDoc = (path) => store.get(path);
  window.__SABLIER_FIREBASE_CONFIG = { apiKey: "test", projectId: "sablier-test" };
  window.__SABLIER_FIREBASE_MOCK = {
    initializeApp: (cfg) => ({ cfg }),
    getAuth: () => ({}),
    getFirestore: () => ({}),
    onAuthStateChanged: (auth, cb) => { authCbs.push(cb); setTimeout(() => cb(current), 0); return () => {}; },
    signInWithEmailAndPassword: async (auth, email, pw) => {
      const a = accounts[email];
      if (!a || a.pw !== pw) throw { code: "auth/invalid-credential" };
      setUser({ uid: a.uid, email }); return { user: current };
    },
    createUserWithEmailAndPassword: async (auth, email, pw) => {
      if (accounts[email]) throw { code: "auth/email-already-in-use" };
      if (pw.length < 6) throw { code: "auth/weak-password" };
      accounts[email] = { pw, uid: "u" + Object.keys(accounts).length + 1 };
      setUser({ uid: accounts[email].uid, email }); return { user: current };
    },
    signOut: async () => setUser(null),
    doc: (db, ...segs) => ({ path: segs.join("/") }),
    onSnapshot: (ref, next, err) => {
      const l = listeners.get(ref.path) || []; l.push(next); listeners.set(ref.path, l);
      (window.__fbErrCbs = window.__fbErrCbs || []).push(() => { listeners.set(ref.path, (listeners.get(ref.path) || []).filter((x) => x !== next)); if (err) err({ code: "unavailable" }); });
      window.__fbListens = (window.__fbListens || 0) + 1;
      setTimeout(() => next(snap(ref.path)), 10);
      return () => listeners.set(ref.path, (listeners.get(ref.path) || []).filter((x) => x !== next));
    },
    setDoc: async (ref, data) => { window.__fbWrites.push(ref.path); store.set(ref.path, JSON.parse(JSON.stringify(data))); emit(ref.path); },
    getDocFromServer: async (ref) => snap(ref.path),
    runTransaction: async (db, fn) => {
      if (window.__fbHangNextTx) { window.__fbHangNextTx = false; return new Promise(() => {}); } // ne répond jamais
      let pending = null;
      const out = await fn({ get: async (ref) => snap(ref.path), set: (ref, data) => { pending = { ref, data }; } });
      if (pending) { window.__fbWrites.push(pending.ref.path); store.set(pending.ref.path, JSON.parse(JSON.stringify(pending.data))); emit(pending.ref.path); }
      return out;
    },
  };
};
async function openFirebase(opts) {
  const context = await browser.newContext({ viewport: { width: 420, height: 860 } });
  context.setDefaultTimeout(5000);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(FIREBASE_MOCK, opts);
  await page.goto(URL_, { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#app[data-ready='1']");
  page.errors = errors;
  return page;
}
spec("S1", "connexion : erreur en français, création de compte, déconnexion", async () => {
  const p = await openFirebase({ users: { "flo@ex.fr": { pw: "secret1", uid: "u1" } } });
  await p.waitForSelector("#authSheet:not([hidden])");
  await p.fill("#authEmail", "flo@ex.fr");
  await p.fill("#authPassword", "mauvais");
  await p.click("#authLogin");
  await p.waitForSelector("#authError:not([hidden])");
  assert((await text(p, "#authError")).toLowerCase().includes("incorrect"), "message d'erreur en français");
  await p.fill("#authEmail", "nouvelle@ex.fr");
  await p.fill("#authPassword", "motdepasse");
  await p.click("#authCreate");
  await p.waitForSelector("#authSheet", { state: "hidden" });
  await p.click("nav.tabbar [data-tab=settings]");
  eq(await text(p, "#accountEmail"), "nouvelle@ex.fr");
  await p.click("#signOut");
  await p.waitForSelector("#signIn:not([hidden])");
  return p;
});
spec("S1", "continuer sans compte : l'appli marche en local", async () => {
  const p = await openFirebase({});
  await p.waitForSelector("#authSheet:not([hidden])");
  await p.click("#authSkip");
  await add(p, "Locale");
  eq(await titlesOf(p), ["Locale"]);
  eq(await p.evaluate(() => window.__fbWrites.length), 0);
  return p;
});
spec("S2", "synchronisation Firestore : données du compte chargées puis mises à jour", async () => {
  const saved = { version: 3, lists: [{ id: "main", name: "Ma liste", tasks: [{ id: "t1", title: "Depuis le téléphone", minutes: 10 }] }], updatedAtMs: 1000 };
  const p = await openFirebase({ users: { "flo@ex.fr": { pw: "secret1", uid: "u1" } }, docs: { "users/u1": saved } });
  await p.waitForSelector("#authSheet:not([hidden])");
  await p.fill("#authEmail", "flo@ex.fr");
  await p.fill("#authPassword", "secret1");
  await p.click("#authLogin");
  await p.waitForFunction(() => document.getElementById("nowTitle").textContent.includes("Depuis le téléphone"));
  await add(p, "Depuis le web");
  await p.waitForFunction(() => (window.__fbDoc("users/u1").lists[0].tasks || []).length === 2);
  eq(await p.evaluate(() => [...new Set(window.__fbWrites)]), ["users/u1"]);
  await p.evaluate(() => { const d = window.__fbDoc("users/u1"); d.lists[0].tasks.push({ id: "t9", title: "Ajoutée ailleurs", minutes: 5 }); d.updatedAtMs = Date.now() + 1000; window.__SABLIER_FIREBASE_MOCK.setDoc({ path: "users/u1" }, d); });
  await p.waitForFunction(() => [...document.querySelectorAll("#taskList .task-title")].some((i) => i.value === "Ajoutée ailleurs"));
  return p;
});
spec("S3", "installable : manifeste, icônes et service worker", async () => {
  const p = await open({ clock: false });
  const href = await p.getAttribute('link[rel="manifest"]', "href");
  assert(href, "lien vers le manifeste");
  const m = await p.evaluate(async (h) => (await fetch(h)).json(), href);
  eq(m.name, "Sablier");
  const sizes = m.icons.map((i) => i.sizes);
  assert(sizes.includes("192x192") && sizes.includes("512x512"), "icônes 192 et 512");
  for (const i of m.icons) eq(await p.evaluate(async (src) => (await fetch(src)).status, i.src), 200, "icône " + i.src);
  const ok = await p.evaluate(() => Promise.race([navigator.serviceWorker.ready.then(() => true), new Promise((r) => setTimeout(() => r(false), 4000))]));
  assert(ok, "service worker actif");
  return p;
});
const CAPACITOR_MOCK = () => {
  let pending = [], delivered = [];
  window.__lnCalls = [];
  window.__lnDeliver = (ahead = 0) => { const due = pending.filter((n) => new Date(n.schedule.at).getTime() <= Date.now() + ahead); pending = pending.filter((n) => !due.includes(n)); delivered = delivered.concat(due); };
  window.__lnDelivered = () => delivered.slice();
  window.__lnFake = (n) => { delivered.push(n); };
  window.Capacitor = {
    isNativePlatform: () => true,
    Plugins: { LocalNotifications: {
      requestPermissions: async () => { window.__lnCalls.push("perm"); return { display: "granted" }; },
      createChannel: async () => { window.__lnCalls.push("channel"); },
      getPending: async () => ({ notifications: pending.map((n) => ({ id: n.id })) }),
      cancel: async ({ notifications }) => { const ids = notifications.map((n) => n.id); pending = pending.filter((n) => !ids.includes(n.id)); },
      schedule: async ({ notifications }) => { pending = pending.concat(notifications); window.__lnLastScheduled = notifications; },
      getDeliveredNotifications: async () => ({ notifications: delivered.map((n) => ({ id: n.id, extra: n.extra })) }),
      removeDeliveredNotifications: async ({ notifications }) => { const ids = notifications.map((n) => n.id); delivered = delivered.filter((n) => !ids.includes(n.id)); },
      removeAllDeliveredNotifications: async () => { delivered = []; },
    } },
  };
  window.__lnPending = () => pending.map((n) => ({ title: n.title, body: n.body, at: new Date(n.schedule.at).getTime() }));
  // plugin maison de l'appli Android : notification « minuteur en cours »
  window.__timerCalls = [];
  const listeners = [];
  window.Capacitor.Plugins.SablierTimer = {
    show: async (data) => { window.__timerCalls.push({ m: "show", data }); },
    hide: async () => { window.__timerCalls.push({ m: "hide" }); },
    batteryStatus: async () => ({ unrestricted: !!window.__batteryOk }),
    openBatterySettings: async () => { window.__timerCalls.push({ m: "battery" }); window.__batteryOk = true; },
    keepAwake: async ({ on }) => { window.__timerCalls.push({ m: "awake", on }); },
    addListener: async (ev, cb) => { listeners.push(cb); return { remove: () => {} }; },
  };
  window.__timerEmit = (d) => listeners.forEach((cb) => cb(d));
};
spec("N1", "appli Android : alarme programmée à la fin de la tâche, annulée en pause", async () => {
  const context = await browser.newContext({ viewport: { width: 420, height: 860 } });
  context.setDefaultTimeout(5000);
  const p = await context.newPage();
  p.errors = [];
  p.on("pageerror", (e) => p.errors.push(e.message));
  await p.clock.install({ time: T0 });
  await p.addInitScript(CAPACITOR_MOCK);
  await p.clock.pauseAt(new Date(T0.getTime() + 1000));
  await p.goto(URL_, { waitUntil: "domcontentloaded" });
  await p.waitForSelector("#app[data-ready='1']");
  await add(p, "Emails 10m");
  await p.click("#nowToggle");
  await p.clock.runFor(1000);
  const pend = await p.evaluate(() => window.__lnPending());
  eq(pend.length, 1);
  assert(pend[0].title.includes("Ma liste") && pend[0].body.includes("Emails"), JSON.stringify(pend[0]));
  eq(pend[0].at, T0.getTime() + 1000 + 10 * 60000);
  assert((await p.evaluate(() => window.__lnCalls)).includes("perm"), "permission demandée");
  await p.click("#nowPlus5");
  await p.clock.runFor(1000);
  eq((await p.evaluate(() => window.__lnPending()))[0].at, T0.getTime() + 1000 + 15 * 60000, "reprogrammée après +5");
  await p.click("#nowToggle"); // pause
  await p.clock.runFor(1000);
  eq(await p.evaluate(() => window.__lnPending().length), 0, "annulée en pause");
  return p;
});

// ================================================================ v11
spec("A5", "sélecteur d'emoji complet : catégories, recherche, récents", async () => {
  const p = await open();
  await add(p, "Tâche");
  await p.click("#nowMenu");
  assert(await p.locator("#emojiPicker").isHidden(), "sélecteur masqué tant qu'on ne touche pas l'emoji");
  await p.click("#tsEmojiPreview");
  assert(await p.locator("#emojiPicker").isVisible(), "sélecteur affiché au toucher de l'emoji");
  await p.waitForFunction(() => document.querySelectorAll("#emojiGrid .emoji-opt").length > 50);
  assert(await p.locator("#emojiCats .emoji-cat").count() >= 8, "catégories");
  await p.locator("#emojiCats .emoji-cat").nth(3).click();
  assert(await p.locator("#emojiGrid .emoji-opt").count() > 50, "catégorie affichée");
  await p.fill("#emojiSearch", "cafe");
  assert((await p.locator("#emojiGrid .emoji-opt").allTextContents()).includes("☕"), "recherche sans accent");
  await p.locator("#emojiGrid .emoji-opt", { hasText: "☕" }).first().click();
  eq(await text(p, "#tsEmojiPreview"), "☕");
  await p.click("#tsSave");
  eq(await text(p, "#nowEmoji"), "☕");
  await p.click("#nowMenu");
  await p.click("#tsEmojiPreview");
  eq((await p.locator("#emojiRecent .emoji-opt").allTextContents())[0], "☕");
  await p.click("#tsEmojiAuto");
  eq(await text(p, "#tsEmojiPreview"), "📌");
  return p;
});
spec("S1", "sans configuration : section Compte visible, configuration collée dans l'appli", async () => {
  const context = await browser.newContext({ viewport: { width: 420, height: 860 } });
  context.setDefaultTimeout(5000);
  const p = await context.newPage();
  p.errors = [];
  p.on("pageerror", (e) => p.errors.push(e.message));
  await p.addInitScript(FIREBASE_MOCK, { users: { "flo@ex.fr": { pw: "secret1", uid: "u1" } } });
  await p.addInitScript(() => { delete window.__SABLIER_FIREBASE_CONFIG; });
  await p.goto(URL_, { waitUntil: "domcontentloaded" });
  await p.waitForSelector("#app[data-ready='1']");
  await p.click("nav.tabbar [data-tab=settings]");
  assert(await p.locator("#accountGroup").isVisible(), "section Compte visible");
  assert((await text(p, "#accountEmail")).includes("non configurée"), "état : " + await text(p, "#accountEmail"));
  await p.click("#fbSetup");
  await p.fill("#fbConfigText", "pas une config");
  await p.click("#fbConfigSave");
  assert(await p.locator("#fbConfigError").isVisible(), "erreur sur texte invalide");
  await p.fill("#fbConfigText", 'const firebaseConfig = {\n  apiKey: "AIza-x",\n  authDomain: "s.firebaseapp.com",\n  projectId: "s",\n  appId: "1:2:web:3"\n};');
  await p.click("#fbConfigSave");
  await p.waitForSelector("#authSheet:not([hidden])");
  await p.fill("#authEmail", "flo@ex.fr");
  await p.fill("#authPassword", "secret1");
  await p.click("#authLogin");
  await p.waitForSelector("#authSheet", { state: "hidden" });
  eq(await text(p, "#accountEmail"), "flo@ex.fr");
  await p.reload(); // la configuration collée est mémorisée sur l'appareil
  await p.waitForSelector("#app[data-ready='1']");
  await p.waitForSelector("#authSheet:not([hidden])");
  return p;
});
spec("S1", "l'état de la synchro (dans les réglages) ouvre la connexion", async () => {
  const p = await openFirebase({});
  await p.waitForSelector("#authSheet:not([hidden])");
  await p.click("#authSkip");
  await p.click("[data-tab=settings]");
  await p.click("#syncNote");
  await p.waitForSelector("#authSheet:not([hidden])");
  return p;
});

spec("A5", "toucher l'emoji d'une carte (sans glisser) ou de la carte « Maintenant » ouvre le sélecteur", async () => {
  const p = await open();
  await add(p, "A"); await add(p, "B");
  await card(p, 0).locator(".task-emoji").click();
  await p.waitForSelector("#taskSheet:not([hidden])");
  eq(await p.inputValue("#tsTitle"), "B");
  assert(await p.locator("#emojiPicker").isVisible(), "sélecteur ouvert directement");
  await p.keyboard.press("Escape");
  await p.click("#nowEmoji");
  await p.waitForSelector("#taskSheet:not([hidden])");
  eq(await p.inputValue("#tsTitle"), "A");
  assert(await p.locator("#emojiPicker").isVisible(), "sélecteur ouvert depuis la carte Maintenant");
  return p;
});

spec("C12", "bouton ↺ : remettre le temps de la tâche à zéro (annulable)", async () => {
  const p = await open();
  await add(p, "A 10m"); await add(p, "B 10m");
  assert(await p.locator("#nowReset").isHidden(), "pas de bouton tant qu'aucun temps n'est passé");
  await p.click("#nowToggle");
  await p.clock.runFor(125000);
  eq(await text(p, "#nowTimer"), "07:55");
  await p.click("#nowReset");
  eq(await text(p, "#nowTimer"), "10:00");
  await p.clock.runFor(5000);
  eq(await text(p, "#nowTimer"), "09:55", "continue de tourner");
  await p.click("#toastUndo");
  eq(await text(p, "#nowTimer"), "07:50", "annulé");
  await card(p, 0).locator("[data-action=play]").click(); // B démarre, A garde son temps
  await p.clock.runFor(1000);
  await card(p, 0).locator("[data-action=reset]").click();
  eq(await card(p, 0).locator(".task-timer").textContent(), "", "A remise à zéro dans la file");
  await p.click("#nowFocus");
  await p.clock.runFor(30000);
  await p.click("#focusReset");
  eq(await text(p, "#focusTimer"), "10:00");
  return p;
});

// ================================================================ v14
const AXE = fs.readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
async function axe(p, label) {
  if (!p.axeReady) { await p.addScriptTag({ content: AXE }); p.axeReady = true; }
  await p.clock.resume(); // axe-core utilise des minuteries
  const v = await p.evaluate(async () => (await window.axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] } })).violations
    .map((x) => `${x.id}: ${x.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(", ")}`));
  if (v.length) throw new Error(`${label} — ${v.join(" | ")}`);
}
const ms = (page) => page.locator("#taskList .milestone");
const adjOf = (page, i) => card(page, i).locator(".adj").textContent().then((x) => x.trim());

spec("U1", "carte compacte : le champ d'ajout et la file restent visibles sur téléphone", async () => {
  const p = await openPhone();
  await add(p, "Rédiger le compte rendu 20m"); await add(p, "Point d'équipe 30m"); await add(p, "Démo 25m");
  await p.click("#nowToggle");
  const r = await p.evaluate(() => {
    const box = (id) => document.getElementById(id).getBoundingClientRect();
    const first = document.querySelector("#taskList .task-card").getBoundingClientRect();
    return { add: box("quickAdd"), hero: box("nowCard"), first, tab: box("tabbar"), vh: innerHeight };
  });
  assert(r.add.top > r.hero.bottom && r.add.bottom < r.first.top, "champ d'ajout entre la carte et la file");
  assert(r.hero.height <= 250, `carte compacte (${Math.round(r.hero.height)} px)`);
  assert(r.first.top + 40 < r.tab.top, "première tâche de la file visible sans défiler");
  for (const id of ["nowMinus5", "nowPlus5", "nowToggle", "nowDone", "nowFocus", "nowLater", "nowDelete", "nowMenu"]) assert(await p.locator("#" + id).isVisible(), id + " visible");
  return p;
});
spec("U6", "pas de textes d'aide permanents", async () => {
  const p = await open();
  await add(p, "A 10m");
  const body = await p.evaluate(() => document.body.innerText);
  assert(!/toucher l.horloge/i.test(body) && !/en fin de saisie/i.test(body), "aucune aide permanente");
  eq(await p.locator(".hint, .edit-hint").count(), 0);
  return p;
});
spec("U8", "responsive 320 → 600 px : rien ne déborde", async () => {
  const p = await open();
  await add(p, "Un titre de tâche vraiment très long pour voir comment il se comporte 45m"); await add(p, "B 1h30");
  await p.click("#nowToggle");
  await p.click("#nowPlus5"); await p.clock.runFor(1000);
  for (const w of [320, 360, 390, 412, 600]) {
    await p.setViewportSize({ width: w, height: 760 });
    await p.clock.runFor(300);
    const bad = await p.evaluate(() => {
      const out = [];
      if (document.documentElement.scrollWidth > innerWidth + 1) out.push("page " + document.documentElement.scrollWidth);
      const c = document.getElementById("nowCard").getBoundingClientRect();
      document.querySelectorAll("#nowCard *").forEach((e) => {
        if (e.closest("[hidden]") || e.closest(".edge-label")) return;
        const r = e.getBoundingClientRect();
        if (!r.width) return;
        if (r.left < c.left - 1 || r.right > c.right + 1) out.push((e.id || e.className.baseVal || e.className) + " " + Math.round(r.left) + "-" + Math.round(r.right));
      });
      return out;
    });
    eq(bad, [], `largeur ${w} :`);
  }
  return p;
});
spec("U7", "accessibilité : aucune violation axe-core (clair et sombre)", async () => {
  const p = await openPhone();
  await add(p, "A 30m"); await add(p, "B 30m"); await add(p, "C 20m");
  await p.click("#addDeadline"); await p.fill("#dlTime", "09:40"); await p.click("#dlSave");
  await p.click("#nowToggle");
  await axe(p, "liste");
  await p.click("#nowMenu"); await axe(p, "fiche tâche"); await p.click("#tsClose");
  await p.click("[data-tab=routines]"); await axe(p, "routines");
  await p.click("[data-tab=settings]"); await axe(p, "réglages");
  await p.selectOption("#setTheme", "dark");
  await p.click("[data-tab=list]"); await axe(p, "liste sombre");
  await p.click("#nowFocus"); await axe(p, "vue maximisée sombre");
  return p;
});
spec("C7", "vue maximisée : glisser vers la gauche termine la tâche (annulable)", async () => {
  const p = await openPhone();
  await add(p, "Emails 10m"); await add(p, "Rapport 10m");
  await p.click("#nowFocus");
  eq(await text(p, "#focusTitle"), "Emails");
  const b = await p.locator("#focusCard").boundingBox();
  const y = b.y + b.height / 2;
  // glisser trop court : revient en place
  await p.mouse.move(b.x + b.width / 2, y); await p.mouse.down();
  await p.mouse.move(b.x + b.width / 2 - 40, y, { steps: 5 }); await p.mouse.up();
  await p.clock.runFor(400);
  eq(await text(p, "#focusTitle"), "Emails");
  // glisser franc vers la gauche
  await p.mouse.move(b.x + b.width / 2, y); await p.mouse.down();
  await p.mouse.move(b.x + b.width / 2 - 220, y, { steps: 8 }); await p.mouse.up();
  await p.clock.runFor(600);
  eq(await text(p, "#focusTitle"), "Rapport");
  assert((await text(p, "#toastMsg")).includes("Emails"), "bandeau « terminée »");
  await p.click("#toastUndo");
  eq(await text(p, "#focusTitle"), "Emails");
  return p;
});
spec("T3", "jalon « Fin voulue » : poser, raccourcir, déplacer, retirer", async () => {
  const p = await open();
  await add(p, "A 30m"); await add(p, "B 30m"); await add(p, "C 20m");
  await p.click("#addDeadline");
  await p.fill("#dlTime", "09:40");
  await p.click("#dlSave");
  eq(await ms(p).count(), 1);
  assert((await ms(p).textContent()).includes("09:40"), "heure du jalon");
  eq(await p.evaluate(() => [...document.querySelectorAll("#taskList > li")].map((x) => x.classList.contains("milestone") ? "|" : "t").join("")), "tt|", "jalon après la dernière tâche");
  eq(await adjOf(p, 0), "15:00"); eq(await adjOf(p, 1), "10:00");
  assert(await card(p, 0).evaluate((e) => e.classList.contains("compressed")), "prévu barré");
  eq(await text(p, "#nowTimer"), "15:00", "la carte « Maintenant » montre le temps ajusté");
  assert((await text(p, "#nowPlanned")).includes("30 min"), "prévu rappelé");
  eq(await text(p, "#listFinish"), "09:40");
  assert((await text(p, "#listWanted")).includes("09:40"), "heure voulue au récap");
  // monter le jalon d'un cran : A+B (60) pour 40 → 20 / 20 ; C n'est plus raccourcie
  await ms(p).locator("[data-ms=up]").click();
  eq(await p.evaluate(() => [...document.querySelectorAll("#taskList > li")].map((x) => x.classList.contains("milestone") ? "|" : "t").join("")), "t|t");
  eq(await adjOf(p, 0), "20:00");
  eq(await card(p, 1).locator(".adj").count(), 0, "C non raccourcie");
  eq(await text(p, "#nowTimer"), "20:00");
  // glisser le jalon tout en bas
  await dragTo(p, ms(p).locator(".ms-main"), card(p, 1), 30);
  eq(await p.evaluate(() => [...document.querySelectorAll("#taskList > li")].map((x) => x.classList.contains("milestone") ? "|" : "t").join("")), "tt|");
  // retirer
  await ms(p).locator(".ms-main").click();
  await p.waitForSelector("#deadlineSheet:not([hidden])");
  await p.click("#dlRemove");
  eq(await ms(p).count(), 0);
  eq(await card(p, 0).locator(".adj").count(), 0);
  eq(await text(p, "#nowTimer"), "30:00", "tout est remis comme avant");
  return p;
});
spec("T3", "fiche Modifier : « Finir cette tâche avant »", async () => {
  const p = await open();
  await add(p, "A 30m"); await add(p, "B 30m"); await add(p, "C 20m");
  await menuFor(p, "B");
  await p.fill("#tsFinishBy", "09:50");
  await p.click("#tsSave");
  eq(await p.evaluate(() => [...document.querySelectorAll("#taskList > li")].map((x) => x.classList.contains("milestone") ? "|" : "t").join("")), "t|t");
  eq(await adjOf(p, 0), "25:00");
  await menuFor(p, "B");
  eq(await p.inputValue("#tsFinishBy"), "09:50");
  await p.click("#tsFinishClear");
  await p.click("#tsSave");
  eq(await ms(p).count(), 0);
  return p;
});
spec("T4", "le temps ajusté décompte, ±5 et la saisie font s'adapter les autres", async () => {
  const p = await open();
  await add(p, "A 30m"); await add(p, "B 30m");
  await p.click("#addDeadline"); await p.fill("#dlTime", "09:40"); await p.click("#dlSave");
  await p.click("#nowToggle");
  eq(await text(p, "#nowTimer"), "20:00");
  await p.clock.runFor(60000);
  eq(await text(p, "#nowTimer"), "19:00");
  await p.click("#nowPlus5");
  eq(await text(p, "#nowTimer"), "24:00");
  eq(await adjOf(p, 0), "14:59", "B absorbe : il reste 38:59 jusqu'à 9:40, moins les 24:00 de A");
  await p.click("#nowTimer"); await p.fill("#nowTimerInput", "10"); await p.press("#nowTimerInput", "Enter");
  eq(await text(p, "#nowTimer"), "10:00");
  eq(await adjOf(p, 0), "28:59");
  // modifier la durée prévue de B dans la file
  await card(p, 0).locator(".task-dur").fill("90");
  await card(p, 0).locator(".task-dur").press("Enter");
  eq(await text(p, "#nowTimer"), "10:00", "A garde le temps réglé à la main");
  eq(await adjOf(p, 0), "28:59", "B prend tout le reste jusqu'à 9:40");
  eq(await text(p, "#listFinish"), "09:40");
  // fin ajustée atteinte : signal
  const left = await text(p, "#nowTimer");
  const [mm, ss] = left.split(":").map(Number);
  await p.clock.runFor((mm * 60 + ss + 1) * 1000);
  eq(await text(p, "#nowLabel"), "Temps écoulé");
  return p;
});
spec("F7", "routine : horaire « finir à » dans l'éditeur, choix au lancement", async () => {
  const p = await open();
  await p.click("[data-tab=routines]");
  await p.click("#newRoutineBtn");
  await p.fill("#reName", "Matin");
  for (const x of ["Café 45m", "Douche 30m"]) { await p.fill("#reAdd", x); await p.press("#reAdd", "Enter"); }
  await p.click("[data-timing=start]");
  await p.fill("#reTime", "08:00");
  assert((await text(p, "#reWindow")).includes("09:15"), "fin estimée");
  await p.click("[data-timing=end]");
  await p.fill("#reTime", "10:00");
  assert((await text(p, "#reWindow")).includes("08:45"), "début au plus tard");
  await p.click("#reSave");
  assert((await p.locator(".routine-row").textContent()).includes("08:45 → 10:00"), "créneau dans la liste des routines");
  await p.click(".routine-row [data-action=launch]");
  await p.waitForSelector("#launchSheet:not([hidden])");
  eq(await p.getAttribute("[data-launch=end]", "aria-pressed"), "true");
  eq(await p.inputValue("#launchTime"), "10:00");
  assert((await text(p, "#launchInfo")).includes("20 %"), "raccourci annoncé : " + await text(p, "#launchInfo"));
  await p.click("[data-launch=now]");
  assert((await text(p, "#launchInfo")).includes("10:15"), "fin estimée si maintenant");
  await p.click("[data-launch=end]");
  await p.click("#launchGo");
  eq(await chip(p, "Matin").getAttribute("aria-pressed"), "true");
  eq(await ms(p).count(), 1);
  eq(await text(p, "#nowTimer"), "36:00");
  return p;
});
spec("I1", "raccourcis T, L, S, E, F, +, −, H, 1-6", async () => {
  const p = await open();
  await add(p, "A 10m"); await add(p, "B 10m"); await add(p, "C 10m"); await add(p, "D 10m");
  await p.locator("#quickAdd").blur();
  await p.keyboard.press("+"); eq(await text(p, "#nowTimer"), "15:00");
  await p.keyboard.press("-"); eq(await text(p, "#nowTimer"), "10:00");
  await p.keyboard.press("t"); eq(await text(p, "#nowTitle"), "B");
  await p.keyboard.press("l"); eq(await text(p, "#nowTitle"), "C");
  await p.keyboard.press("Space");
  await p.keyboard.press("s"); eq(await text(p, "#nowTitle"), "D");
  await p.keyboard.press("e"); assert(await p.locator("#taskSheet").isVisible(), "fiche ouverte");
  await p.keyboard.press("Escape");
  await p.keyboard.press("h"); assert(await p.locator("#deadlineSheet").isVisible(), "heure de fin");
  await p.keyboard.press("Escape");
  await p.keyboard.press("f"); assert(await p.locator("#viewFocus").isVisible(), "vue maximisée");
  await p.keyboard.press("Escape");
  await p.keyboard.press("2"); assert(await p.locator("#viewAgenda").isVisible(), "onglet 2");
  await p.keyboard.press("3"); assert(await p.locator("#viewLater").isVisible(), "onglet 3");
  await p.keyboard.press("6"); assert(await p.locator("#viewSettings").isVisible(), "onglet 6");
  await p.keyboard.press("1"); assert(await p.locator("#viewList").isVisible(), "onglet 1");
  return p;
});
spec("I2", "page des raccourcis et gestes (touche ? ou Réglages)", async () => {
  const p = await open();
  await p.keyboard.press("?");
  await p.waitForSelector("#shortcutsSheet:not([hidden])");
  const t = await text(p, "#shortcutsSheet");
  for (const k of ["Espace", "Maj+Entrée", "glisser", "gauche"]) assert(t.includes(k), "mentionne " + k);
  await p.keyboard.press("Escape");
  await p.click("[data-tab=settings]");
  await p.click("#openShortcuts");
  assert(await p.locator("#shortcutsSheet").isVisible(), "ouvert depuis les réglages");
  return p;
});

// ================================================================ v15
async function emojiReady(p) {
  for (let i = 0; i < 60; i++) {
    if (await p.evaluate(() => window.__sablierEmojiReady === true)) return;
    await p.clock.runFor(100);
    await new Promise((r) => setTimeout(r, 30));
  }
  throw new Error("base d'emojis non chargée");
}
spec("A4", "emoji trouvé dans la base complète à l'ajout, et qui suit le titre", async () => {
  const p = await open();
  await emojiReady(p);
  await add(p, "Girafe 10m"); await add(p, "Brosser les dents 5m");
  eq(await text(p, "#nowEmoji"), "🦒");
  eq((await card(p, 0).locator(".task-emoji").textContent()).trim(), "🦷");
  await card(p, 0).locator(".task-title").fill("Repasser les chemises");
  await card(p, 0).locator(".task-title").press("Enter");
  eq((await card(p, 0).locator(".task-emoji").textContent()).trim(), "👔");
  return p;
});
spec("F2", "routine : toucher l'emoji d'une étape ouvre le sélecteur ; l'emoji automatique suit le titre", async () => {
  const p = await open();
  await emojiReady(p);
  await p.click("[data-tab=routines]");
  await p.click("#newRoutineBtn");
  await p.fill("#reName", "Soir");
  await p.fill("#reAdd", "Café 10m"); await p.press("#reAdd", "Enter");
  const em = p.locator("#reItems .re-emoji").first();
  eq((await em.textContent()).trim(), "☕");
  await p.locator("#reItems .re-title").first().fill("Girafe");
  eq((await em.textContent()).trim(), "🦒", "l'emoji automatique suit le titre");
  await em.click();
  await p.waitForSelector("#emojiSheet:not([hidden])");
  assert(await p.locator("#emojiSheet #emojiGrid .emoji-opt").count() > 10, "grille d'emojis");
  await p.fill("#emojiSearch", "licorne");
  await p.press("#emojiSearch", "Enter");
  assert(await p.locator("#emojiSheet").isHidden(), "fermé après le choix");
  eq((await em.textContent()).trim(), "🦄");
  await p.locator("#reItems .re-title").first().fill("Café");
  eq((await em.textContent()).trim(), "🦄", "un emoji choisi à la main reste");
  await em.click();
  await p.click("#tsEmojiAuto");
  eq((await em.textContent()).trim(), "☕", "✨ Auto");
  await p.click("#reSave");
  await p.click(".routine-row [data-action=launch]"); await p.click("#launchGo");
  eq(await text(p, "#nowEmoji"), "☕");
  // le sélecteur fonctionne toujours pour les tâches
  await p.click("#nowEmoji");
  assert(await p.locator("#taskSheet #emojiPicker").isVisible(), "sélecteur dans la fiche tâche");
  return p;
});

// ================================================================ v16
spec("U9", "vue maximisée : les 4 boutons tiennent dans l'écran (« Reprendre »)", async () => {
  const p = await open();
  await add(p, "Emails 1h30"); await add(p, "B 10m");
  await p.click("#nowToggle"); await p.clock.runFor(65000);
  await p.click("#nowFocus");
  await p.click("#focusToggle"); // pause → « Reprendre »
  for (const w of [320, 360, 390, 412]) {
    await p.setViewportSize({ width: w, height: 760 });
    await p.clock.runFor(300);
    for (const id of ["focusReset", "focusSkip", "focusToggle", "focusDone"]) {
      const b = await p.locator("#" + id).boundingBox();
      assert(b && b.x >= 0 && b.x + b.width <= w + 0.5 && b.width >= 40, `${id} dans l'écran à ${w} px : ${b && Math.round(b.x)}–${b && Math.round(b.x + b.width)}`);
    }
  }
  return p;
});
spec("A3", "durée prévue au format minuteur (heures dès 60 min) sur la carte et dans la fiche", async () => {
  const p = await open();
  await add(p, "A 10m"); await add(p, "B 1h30"); await add(p, "C 45");
  eq(await card(p, 0).locator(".task-dur").inputValue(), "01:30:00");
  eq(await card(p, 1).locator(".task-dur").inputValue(), "45:00");
  await card(p, 1).locator(".task-dur").fill("1h");
  await card(p, 1).locator(".task-dur").press("Enter");
  eq(await card(p, 1).locator(".task-dur").inputValue(), "01:00:00");
  await card(p, 1).locator(".task-dur").fill("n'importe quoi");
  await card(p, 1).locator(".task-dur").press("Enter");
  eq(await card(p, 1).locator(".task-dur").inputValue(), "01:00:00", "valeur invalide ignorée");
  await menuFor(p, "B");
  eq(await p.inputValue("#tsDuration"), "01:30:00");
  await p.fill("#tsDuration", "20:30");
  await p.click("#tsSave");
  eq(await card(p, 0).locator(".task-dur").inputValue(), "20:30");
  await p.click("#nowPlus5");
  await p.click("#nowToggle");
  eq(await text(p, "#nowTimer"), "15:00");
  return p;
});
spec("A6", "glisser : la carte tenue suit le doigt en transparence, les autres s'animent", async () => {
  const p = await open();
  for (const t of ["H", "A", "B", "C", "D"]) await add(p, t + " 10m");
  const h = card(p, 0).locator(".move-col");
  await h.scrollIntoViewIfNeeded();
  const hb = await h.boundingBox();
  const b1 = await card(p, 1).boundingBox();
  await p.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2);
  await p.mouse.down();
  await p.mouse.move(hb.x + hb.width / 2, hb.y + hb.height / 2 + 30, { steps: 4 });
  const held = await p.locator("#taskList .task-card.dragging").evaluate((e) => ({ op: +getComputedStyle(e).opacity, tf: e.style.transform }));
  assert(held.op < 1, "transparence : " + held.op);
  assert(/translateY\((?!0px)/.test(held.tf), "suit le doigt : " + held.tf);
  await p.mouse.move(hb.x + hb.width / 2, b1.y + b1.height * 0.75, { steps: 6 });
  const anim = await p.evaluate(() => [...document.querySelectorAll("#taskList .task-card:not(.dragging)")].some((e) => e.getAnimations().length > 0 || /transform/.test(getComputedStyle(e).transitionProperty) && e.style.transform));
  assert(anim, "les autres cartes glissent en douceur");
  await p.mouse.up();
  eq(await titlesOf(p), ["H", "B", "A", "C", "D"]);
  eq(await p.locator("#taskList .task-card.dragging").count(), 0);
  return p;
});
spec("A13", "insérer des tâches après une carte", async () => {
  const p = await open();
  for (const t of ["H", "A", "B"]) await add(p, t + " 10m");
  await card(p, 0).locator("[data-action=insert]").click();
  const inp = p.locator("#taskList .insert-row input");
  assert(await inp.isVisible(), "champ sous la carte");
  eq(await p.evaluate(() => document.activeElement.closest(".insert-row") !== null), true, "champ actif");
  await inp.fill("X 5m"); await inp.press("Enter");
  eq(await titlesOf(p), ["H", "A", "X", "B"]);
  await p.locator("#taskList .insert-row input").fill("Y"); await p.locator("#taskList .insert-row input").press("Enter");
  eq(await titlesOf(p), ["H", "A", "X", "Y", "B"]);
  eq(await p.evaluate(() => document.querySelector("#taskList .insert-row").previousElementSibling.querySelector(".task-title").value), "Y", "le champ suit la nouvelle tâche");
  await p.locator("#taskList .insert-row input").press("Escape");
  eq(await p.locator("#taskList .insert-row").count(), 0);
  return p;
});
spec("C13", "prévenir avant la fin : couleur d'alerte et son unique", async () => {
  const p = await open();
  await p.click("[data-tab=settings]");
  await p.selectOption("#setWarn", "20");
  await p.click("[data-tab=list]");
  await add(p, "A 10m");
  await p.click("#nowToggle");
  await p.clock.runFor(7 * 60000);
  assert(!(await p.locator("#nowClockBox").evaluate((e) => e.classList.contains("warn"))), "pas encore");
  const before = await p.evaluate(() => window.__sablierWarns || 0);
  await p.clock.runFor(61000);
  assert(await p.locator("#nowClockBox").evaluate((e) => e.classList.contains("warn")), "horloge en couleur d'alerte");
  const stroke = await p.locator("#miniRing").evaluate((e) => getComputedStyle(e).stroke);
  const warn = await p.evaluate(() => { const d = document.createElement("div"); d.style.color = "var(--warn)"; document.body.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c; });
  eq(stroke, warn, "anneau couleur d'alerte");
  await p.clock.runFor(30000);
  eq(await p.evaluate(() => window.__sablierWarns) - before, 1, "un seul son");
  await p.click("#nowPlus5");
  await p.clock.runFor(1000);
  assert(!(await p.locator("#nowClockBox").evaluate((e) => e.classList.contains("warn"))), "réarmé après +5");
  return p;
});
spec("G3", "un appareil rouvert avec un état périmé adopte l'état distant au lieu de l'écraser", async () => {
  const t0 = T0.getTime();
  const task = (id, title, minutes) => ({ id, emoji: "🧠", title, minutes, spentSec: 0 });
  const local = { version: 3, lists: [{ id: "main", name: "Ma liste", tasks: [task("a", "A", 1), task("b", "B", 10)], active: { taskId: "a", startedAtMs: t0 - 300000 }, alertedTaskId: null }],
    currentListId: "main", later: [], done: [], routines: [], settings: {}, updatedAtMs: t0 - 300000, writer: "tel" };
  const remote = { ...local, lists: [{ id: "main", name: "Ma liste", tasks: [task("b", "B", 10)], active: { taskId: "b", startedAtMs: null }, alertedTaskId: null }],
    done: [{ ...task("a", "A", 1), completedAtMs: t0 - 120000, listId: "main", listName: "Ma liste" }], updatedAtMs: t0 - 120000, writer: "pc" };
  const p = await open({ db: { initial: remote }, storage: JSON.stringify(local) });
  await p.clock.runFor(5000);
  eq(await titlesOf(p), ["B"], "état du PC affiché");
  eq(await p.evaluate(() => window.__dbDoc().lists[0].tasks.map((t) => t.id)), ["b"], "la base n'est pas écrasée");
  eq(await p.evaluate(() => window.__sablierChimes), 0, "pas de signal pour une tâche déjà terminée ailleurs");
  return p;
});
// ================================================================ v21 — synchro sans écrasement
const tk = (id, title, minutes) => ({ id, emoji: "🧠", title, minutes, spentSec: 0 });
const gone = (t, at) => ({ ...t, deletedAtMs: at, how: "delete", listId: "main", listName: "Ma liste" });
spec("G7", "un appareil périmé qui modifie une liste ne l'écrase pas : fusion avec la version du serveur", async () => {
  const t0 = T0.getTime();
  const yesterday = { version: 3, lists: [{ id: "main", name: "Ma liste", tasks: [tk("a", "Hier A", 10), tk("b", "Hier B", 10)], active: null, alertedTaskId: null }],
    currentListId: "main", later: [], done: [], trash: [], routines: [], settings: {}, updatedAtMs: t0 - 86400000, writer: "pc" };
  const p = await open({ db: { initial: yesterday } });
  await p.clock.runFor(1000);
  eq(await titlesOf(p), ["Hier A", "Hier B"]);
  // l'ordinateur n'écoute plus (veille) ; ce matin, le téléphone a replanifié la journée
  const today = { ...yesterday, lists: [{ ...yesterday.lists[0], tasks: [tk("p1", "Plan A", 30), tk("p2", "Plan B", 30)] }],
    trash: [gone(tk("a", "Hier A", 10), t0 - 3600000), gone(tk("b", "Hier B", 10), t0 - 3600000)], updatedAtMs: t0 - 3600000, writer: "tel" };
  await p.evaluate((d) => { window.__dbMute = true; window.__dbSilent(d); }, today);
  await add(p, "Ajout PC"); // modifié sur l'ordinateur avant d'avoir reçu la nouvelle version
  await p.clock.runFor(2000);
  eq(await p.evaluate(() => window.__dbDoc().lists[0].tasks.map((t) => t.title)), ["Plan A", "Plan B", "Ajout PC"], "journée du téléphone gardée, ajout du PC en plus");
  eq(await titlesOf(p), ["Plan A", "Plan B", "Ajout PC"]);
  // le même cas avec Firestore (transaction)
  const f = await openFirebase({ users: { "flo@ex.fr": { pw: "secret1", uid: "u1" } }, docs: { "users/u1": yesterday } });
  await f.fill("#authEmail", "flo@ex.fr"); await f.fill("#authPassword", "secret1"); await f.click("#authLogin");
  await f.waitForFunction(() => document.getElementById("nowTitle").textContent.includes("Hier A"));
  await f.evaluate((d) => { window.__fbMuteAll = true; window.__fbSet("users/u1", d); }, today);
  await f.fill("#quickAdd", "Ajout PC"); await f.press("#quickAdd", "Enter");
  await f.waitForFunction(() => (window.__fbDoc("users/u1").lists[0].tasks || []).length === 3);
  eq(await f.evaluate(() => window.__fbDoc("users/u1").lists[0].tasks.map((t) => t.title)), ["Plan A", "Plan B", "Ajout PC"]);
  await f.context().close();
  return p;
});
spec("G8", "réveil après une veille : l'appareil relit le serveur avant de signaler ou d'écrire", async () => {
  const t0 = T0.getTime();
  const yesterday = { version: 3, lists: [{ id: "main", name: "Ma liste", tasks: [tk("a", "Hier A", 5), tk("b", "Hier B", 10)], active: { taskId: "a", startedAtMs: t0 }, alertedTaskId: null }],
    currentListId: "main", later: [], done: [], trash: [], routines: [], settings: {}, updatedAtMs: t0, writer: "pc" };
  const p = await open({ db: { initial: yesterday } });
  await p.clock.runFor(1000);
  // l'ordinateur s'endort ; le téléphone termine « Hier A », supprime « Hier B » et replanifie
  const phone = { ...yesterday, lists: [{ ...yesterday.lists[0], tasks: [tk("p1", "Plan A", 30)], active: null }],
    done: [{ ...tk("a", "Hier A", 5), completedAtMs: t0 + 60000, listId: "main", listName: "Ma liste" }],
    trash: [gone(tk("b", "Hier B", 10), t0 + 90000)], updatedAtMs: t0 + 120000, writer: "tel" };
  await p.evaluate((d) => { window.__dbMute = true; window.__dbSilent(d); }, phone);
  const reads = await p.evaluate(() => window.__dbReads);
  await p.clock.fastForward("30:00"); // 30 min de veille : « Hier A » aurait fini pendant ce temps
  await p.clock.runFor(1000);
  assert(await p.evaluate(() => window.__dbReads) > reads, "le serveur est relu au réveil");
  eq(await titlesOf(p), ["Plan A"], "la version du téléphone est adoptée");
  eq(await p.evaluate(() => window.__sablierChimes), 0, "pas de signal pour une tâche finie ailleurs");
  eq(await p.evaluate(() => window.__dbDoc().lists[0].tasks.map((t) => t.title)), ["Plan A"], "la base n'est pas écrasée");
  return p;
});
spec("G10", "un envoi qui ne répond jamais ou une écoute coupée ne bloquent pas la synchro", async () => {
  const t0 = Date.now();
  const start = { version: 3, lists: [{ id: "main", name: "Ma liste", tasks: [tk("a", "Tâche A", 10)], active: null, alertedTaskId: null }],
    currentListId: "main", later: [], done: [], trash: [], routines: [], settings: {}, updatedAtMs: t0 - 60000, writer: "tel" };
  const context = await browser.newContext({ viewport: { width: 420, height: 860 } });
  context.setDefaultTimeout(8000);
  const f = await context.newPage();
  f.errors = []; f.on("pageerror", (e) => f.errors.push(e.message));
  await f.addInitScript(() => { window.__SABLIER_TX_TIMEOUT = 600; window.__SABLIER_RETRY_MS = 400; window.__SABLIER_RELISTEN_MS = 300; });
  await f.addInitScript(FIREBASE_MOCK, { users: { "flo@ex.fr": { pw: "secret1", uid: "u1" } }, docs: { "users/u1": start } });
  await f.goto(URL_, { waitUntil: "domcontentloaded" });
  await f.waitForSelector("#app[data-ready='1']");
  await f.fill("#authEmail", "flo@ex.fr"); await f.fill("#authPassword", "secret1"); await f.click("#authLogin");
  await f.waitForFunction(() => document.getElementById("nowTitle").textContent.includes("Tâche A"));
  const other = (title) => f.evaluate(({ title }) => {
    const d = window.__fbDoc("users/u1");
    d.lists[0].tasks.push({ id: "x" + Math.random().toString(36).slice(2, 7), emoji: "📌", title, minutes: 5, spentSec: 0 });
    d.updatedAtMs = Date.now(); d.writer = "tel";
    window.__SABLIER_FIREBASE_MOCK.setDoc({ path: "users/u1" }, d);
  }, { title });
  const serverTitles = () => f.evaluate(() => window.__fbDoc("users/u1").lists[0].tasks.map((t) => t.title));
  // 1. l'envoi reste bloqué (réseau coupé en plein envoi) : abandonné puis relancé
  await f.evaluate(() => { window.__fbHangNextTx = true; });
  await f.fill("#quickAdd", "Ajout ici"); await f.press("#quickAdd", "Enter");
  await f.waitForTimeout(200);
  await other("Ajout ailleurs"); // l'autre appareil écrit pendant ce temps
  await f.waitForFunction(() => window.__fbDoc("users/u1").lists[0].tasks.some((t) => t.title === "Ajout ici"), null, { timeout: 6000 });
  eq((await serverTitles()).sort(), ["Ajout ailleurs", "Ajout ici", "Tâche A"].sort(), "les deux ajouts sont sur le serveur");
  await f.waitForFunction(() => [...document.querySelectorAll("#taskList .task-title")].some((e) => e.value.includes("Ajout ailleurs")));
  // 2. l'écoute du serveur est coupée par une erreur : rétablie, et les changements suivants arrivent
  const listens = await f.evaluate(() => window.__fbListens);
  await f.evaluate(() => window.__fbBreakListeners());
  await f.waitForFunction((n) => window.__fbListens > n, listens, { timeout: 4000 });
  await other("Après coupure");
  await f.waitForFunction(() => [...document.querySelectorAll("#taskList .task-title")].some((e) => e.value.includes("Après coupure")), null, { timeout: 4000 });
  return f;
});
spec("G9", "horloge en retard : une suppression faite ici n'est pas prise pour plus ancienne", async () => {
  const ahead = T0.getTime() + 10 * 60000; // l'autre appareil avance de 10 min
  const remote = { version: 3, lists: [{ id: "main", name: "Ma liste", tasks: [tk("a", "A", 10), tk("b", "B", 10)], active: null, alertedTaskId: null }],
    currentListId: "main", later: [], done: [], trash: [], routines: [], settings: {}, updatedAtMs: ahead, writer: "pc" };
  const p = await open({ db: { initial: remote } });
  await p.clock.runFor(1000);
  await card(p, 0).locator("[data-action=delete]").click();
  await p.clock.runFor(2000);
  const doc = await p.evaluate(() => window.__dbDoc());
  eq(doc.lists[0].tasks.map((t) => t.title), ["A"]);
  assert(doc.updatedAtMs > ahead, "datée après la version dont elle part : " + (doc.updatedAtMs - ahead));
  return p;
});
spec("N2", "Android : alarmes seulement pour les tâches démarrées sur ce téléphone", async () => {
  const context = await browser.newContext({ viewport: { width: 420, height: 860 } });
  context.setDefaultTimeout(5000);
  const p = await context.newPage();
  p.errors = [];
  p.on("pageerror", (e) => p.errors.push(e.message));
  await p.clock.install({ time: T0 });
  await p.addInitScript(CAPACITOR_MOCK);
  await p.clock.pauseAt(new Date(T0.getTime() + 1000));
  await p.goto(URL_, { waitUntil: "domcontentloaded" });
  await p.waitForSelector("#app[data-ready='1']");
  await p.click("[data-tab=settings]");
  assert(await p.locator("#setAlarmScope").isVisible(), "réglage visible dans l'appli Android");
  await p.selectOption("#setAlarmScope", "mine");
  await p.click("[data-tab=list]");
  await add(p, "Emails 10m");
  await p.click("#nowToggle");
  await p.clock.runFor(1000);
  eq(await p.evaluate(() => window.__lnPending().length), 1, "démarrée ici : alarme");
  // la même liste, démarrée par un autre appareil (état reçu)
  await p.evaluate(() => {
    const s = JSON.parse(localStorage.getItem("sablier.v2"));
    s.lists[0].active.startedBy = "autre-appareil";
    localStorage.setItem("sablier.v2", JSON.stringify(s));
  });
  await p.reload({ waitUntil: "domcontentloaded" });
  await p.waitForSelector("#app[data-ready='1']");
  await p.clock.runFor(5000);
  eq(await p.evaluate(() => window.__lnPending().length), 0, "démarrée ailleurs : pas d'alarme");
  eq(await p.evaluate(() => localStorage.getItem("sablier.alarmScope")), "mine", "réglage propre à l'appareil");
  return p;
});

// ================================================================ v17
spec("N3", "Android : notification « minuteur en cours » avec Pause et Terminer", async () => {
  const context = await browser.newContext({ viewport: { width: 420, height: 860 } });
  context.setDefaultTimeout(5000);
  const p = await context.newPage();
  p.errors = [];
  p.on("pageerror", (e) => p.errors.push(e.message));
  await p.clock.install({ time: T0 });
  await p.addInitScript(CAPACITOR_MOCK);
  await p.clock.pauseAt(new Date(T0.getTime() + 1000));
  await p.goto(URL_, { waitUntil: "domcontentloaded" });
  await p.waitForSelector("#app[data-ready='1']");
  const last = () => p.evaluate(() => window.__timerCalls.at(-1) || null);
  await add(p, "Emails 10m"); await add(p, "Rapport 20m");
  await p.clock.runFor(500);
  assert((await p.evaluate(() => window.__timerCalls.filter((c) => c.m === "show").length)) === 0, "rien tant que rien ne tourne");
  await p.click("#nowToggle");
  await p.clock.runFor(500);
  let c = await last();
  eq(c.m, "show");
  eq(c.data.title, "📧 Emails");
  eq(c.data.text, "Ma liste");
  const startedAt = await p.evaluate(() => JSON.parse(localStorage.getItem("sablier.v2")).lists[0].active.startedAtMs);
  eq(c.data.endAtMs - startedAt, 10 * 60000, "fin exacte");
  const n = await p.evaluate(() => window.__timerCalls.length);
  await p.clock.runFor(5000);
  eq(await p.evaluate(() => window.__timerCalls.length), n, "pas de mise à jour inutile chaque seconde");
  // « Terminer » depuis la notification
  await p.evaluate((id) => window.__timerEmit({ action: "done", listId: id }), c.data.listId);
  await p.clock.runFor(500);
  eq(await titlesOf(p), ["Rapport"]);
  c = await last();
  eq(c.m, "show"); assert(c.data.title.endsWith("Rapport"), "la suivante s'affiche : " + c.data.title);
  // « Pause » depuis la notification : plus rien ne tourne → notification retirée
  await p.evaluate((id) => window.__timerEmit({ action: "pause", listId: id }), c.data.listId);
  await p.clock.runFor(500);
  eq((await last()).m, "hide");
  eq(await text(p, "#nowLabel"), "En pause");
  // réglages propres au téléphone
  await p.click("#nowToggle");
  await p.click("[data-tab=settings]");
  assert(await p.locator("#ongoingRow").isVisible(), "réglage visible");
  await p.locator("#setOngoing").uncheck();
  await p.clock.runFor(300);
  eq((await last()).m, "hide", "désactivée");
  await p.locator("#setOngoing").check();
  await p.clock.runFor(300);
  eq((await last()).m, "show", "réactivée");
  assert((await text(p, "#batteryState")).toLowerCase().includes("restreinte"), "état batterie affiché");
  await p.click("#batteryBtn");
  await p.clock.runFor(300);
  eq((await last()).m, "battery");
  return p;
});

// ================================================================ v18
spec("U10", "pas de bandeau en haut ; champ d'ajout sous la carte « Maintenant »", async () => {
  const p = await openPhone();
  await add(p, "A 10m"); await add(p, "B 10m");
  eq(await p.locator("header.topbar, .topbar").count(), 0, "plus d'en-tête");
  const r = await p.evaluate(() => {
    const b = (el) => el.getBoundingClientRect();
    return { chips: b(document.getElementById("listBarWrap")), hero: b(document.getElementById("nowCard")), add: b(document.getElementById("quickAdd")), queue: b(document.querySelector("#taskList .task-card")) };
  });
  assert(r.chips.top < 60, "les listes en haut de l'écran : " + r.chips.top);
  assert(r.add.top > r.hero.bottom && r.add.bottom < r.queue.top, "champ entre la carte et la file");
  await p.click("[data-tab=settings]");
  assert(await p.locator("#syncNote").isVisible(), "état de la synchro dans les réglages");
  return p;
});
spec("A8", "supprimer la tâche en cours en un clic (annulable)", async () => {
  const p = await open();
  await add(p, "A 10m"); await add(p, "B 10m");
  await p.click("#nowToggle");
  await p.click("#nowDelete");
  eq(await titlesOf(p), ["B"]);
  eq(await text(p, "#nowLabel"), "En cours", "la suivante enchaîne");
  await p.click("#toastUndo");
  eq(await titlesOf(p), ["A", "B"]);
  return p;
});
spec("A10", "glisser sur le champ d'ajout (au-dessus de la file) en fait aussi la tâche en cours", async () => {
  const p = await open();
  for (const t of ["A", "B", "C"]) await add(p, t + " 10m");
  await p.click("#nowToggle");
  await dragTo(p, card(p, 1).locator(".move-col"), p.locator("#quickAdd"));
  eq(await titlesOf(p), ["C", "A", "B"]);
  return p;
});
spec("T3", "descendre une tâche au-dessus d'un jalon : elle reste au-dessus", async () => {
  const p = await open();
  for (const t of ["H", "A", "B", "C"]) await add(p, t + " 10m");
  await menuFor(p, "B"); await p.fill("#tsFinishBy", "11:00"); await p.click("#tsSave");
  const shape = () => p.evaluate(() => [...document.querySelectorAll("#taskList > li")].map((x) => x.classList.contains("milestone") ? "|" : x.querySelector(".task-title").value).join(""));
  eq(await shape(), "AB|C");
  await card(p, 0).locator("[data-action=down]").click();
  eq(await shape(), "BA|C");
  return p;
});
spec("C7", "vue maximisée : glisser vers le haut supprime la tâche (annulable)", async () => {
  const p = await openPhone();
  await add(p, "Emails 10m"); await add(p, "Rapport 10m");
  await p.click("#nowFocus");
  const b = await p.locator("#focusCard").boundingBox();
  const x = b.x + b.width / 2, y = b.y + b.height / 2;
  await p.mouse.move(x, y); await p.mouse.down();
  await p.mouse.move(x, y - 40, { steps: 4 }); await p.mouse.up();
  await p.clock.runFor(400);
  eq(await text(p, "#focusTitle"), "Emails", "trop court : rien");
  await p.mouse.move(x, y); await p.mouse.down();
  await p.mouse.move(x, y - 230, { steps: 8 }); await p.mouse.up();
  await p.clock.runFor(600);
  assert(await p.locator("#viewFocus").isVisible(), "reste en vue maximisée");
  eq(await text(p, "#focusTitle"), "Rapport");
  assert((await text(p, "#toastMsg")).includes("supprimée"), "bandeau");
  await p.click("#toastUndo");
  eq(await text(p, "#focusTitle"), "Emails");
  return p;
});
spec("C7", "vue maximisée : l'écran reste allumé (verrou de veille)", async () => {
  const context = await browser.newContext({ viewport: { width: 420, height: 860 } });
  context.setDefaultTimeout(5000);
  const p = await context.newPage();
  p.errors = [];
  p.on("pageerror", (e) => p.errors.push(e.message));
  await p.clock.install({ time: T0 });
  await p.addInitScript(() => {
    window.__wake = [];
    Object.defineProperty(navigator, "wakeLock", { configurable: true, value: { request: async (k) => { window.__wake.push("on:" + k); return { released: false, release: async () => { window.__wake.push("off"); }, addEventListener() {} }; } } });
  });
  await p.clock.pauseAt(new Date(T0.getTime() + 1000));
  await p.goto(URL_, { waitUntil: "domcontentloaded" });
  await p.waitForSelector("#app[data-ready='1']");
  await add(p, "A 10m");
  await p.click("#nowFocus");
  await p.clock.runFor(300);
  eq(await p.evaluate(() => window.__wake), ["on:screen"]);
  await p.click("#focusBack");
  await p.clock.runFor(300);
  eq(await p.evaluate(() => window.__wake), ["on:screen", "off"]);
  return p;
});
spec("C7", "appli Android : écran maintenu allumé en vue maximisée (natif)", async () => {
  const context = await browser.newContext({ viewport: { width: 420, height: 860 } });
  context.setDefaultTimeout(5000);
  const p = await context.newPage();
  p.errors = [];
  p.on("pageerror", (e) => p.errors.push(e.message));
  await p.clock.install({ time: T0 });
  await p.addInitScript(CAPACITOR_MOCK);
  await p.clock.pauseAt(new Date(T0.getTime() + 1000));
  await p.goto(URL_, { waitUntil: "domcontentloaded" });
  await p.waitForSelector("#app[data-ready='1']");
  await add(p, "A 10m");
  await p.click("#nowFocus");
  await p.clock.runFor(300);
  assert((await p.evaluate(() => window.__timerCalls.filter((c) => c.m === "awake").map((c) => c.on))).at(-1) === true, "écran allumé");
  await p.keyboard.press("Escape");
  await p.clock.runFor(300);
  assert((await p.evaluate(() => window.__timerCalls.filter((c) => c.m === "awake").map((c) => c.on))).at(-1) === false, "relâché");
  return p;
});

// ================================================================ v19 — notes, heure prévue, journées
function seeded(tasksExtra) {
  const t0 = T0.getTime();
  return JSON.stringify({ version: 3, currentListId: "j", later: [], done: [], routines: [], settings: {}, updatedAtMs: t0 - 1000,
    lists: [{ id: "j", name: "Ven. 5 déc.", date: "2026-12-05", writtenBy: "claude", tasks: tasksExtra, active: null }] });
}
spec("A14", "notes : visibles (carte, « Maintenant », vue maximisée), liens cliquables, modifiables", async () => {
  const p = await open({ storage: seeded([
    { id: "a", emoji: "🎬", title: "Film TIGER", minutes: 106, notes: "Lien : https://festival.example/tiger\nMot de passe : chat42", source: { kind: "cinepride", ref: "TIGER" }, createdBy: "claude" },
    { id: "b", emoji: "📧", title: "Mails pro", minutes: 60, notes: "Trier par date <b>pas de html</b>" },
  ]) });
  const heroNotes = p.locator("#nowNotes");
  assert(await heroNotes.isVisible(), "notes sur la carte « Maintenant »");
  assert((await heroNotes.textContent()).includes("Mot de passe : chat42"), "texte des notes");
  const link = heroNotes.locator("a");
  eq(await link.getAttribute("href"), "https://festival.example/tiger");
  eq(await link.getAttribute("target"), "_blank");
  assert((await link.getAttribute("rel")).includes("noopener"), "rel noopener");
  const cardNotes = card(p, 0).locator(".task-notes");
  assert((await cardNotes.textContent()).includes("<b>pas de html</b>"), "pas d'injection HTML");
  eq(await cardNotes.locator("b").count(), 0);
  await p.click("#nowFocus");
  assert((await text(p, "#focusNotes")).includes("chat42"), "notes en vue maximisée");
  await p.keyboard.press("Escape");
  await menuFor(p, "Mails pro");
  eq(await p.inputValue("#tsNotes"), "Trier par date <b>pas de html</b>");
  await p.fill("#tsNotes", "Commencer par les plus anciens");
  await p.click("#tsSave");
  eq((await card(p, 0).locator(".task-notes").textContent()).trim(), "Commencer par les plus anciens");
  await menuFor(p, "Mails pro");
  await p.fill("#tsNotes", "");
  await p.click("#tsSave");
  eq(await card(p, 0).locator(".task-notes").count(), 0);
  return p;
});
spec("A15", "heure prévue : « ⏰ HH:MM » sur la carte et la carte « Maintenant », modifiable", async () => {
  const p = await open({ storage: seeded([
    { id: "a", emoji: "🎹", title: "Cours de piano", minutes: 60, plannedStart: "10:00" },
    { id: "b", emoji: "💆", title: "Massage", minutes: 60, plannedStart: "12:05" },
  ]) });
  assert((await text(p, "#nowMeta")).includes("⏰ 10:00"), "carte « Maintenant »");
  assert((await card(p, 0).textContent()).includes("⏰ 12:05"), "carte de la file");
  await menuFor(p, "Massage");
  eq(await p.inputValue("#tsPlannedStart"), "12:05");
  await p.fill("#tsPlannedStart", "12:30");
  await p.click("#tsSave");
  assert((await card(p, 0).textContent()).includes("⏰ 12:30"), "modifiée");
  return p;
});
spec("A15", "heure prévue = rendez-vous : les tâches d'avant se resserrent pour qu'il commence à l'heure", async () => {
  const p = await open();
  await add(p, "A 30m"); await add(p, "B 30m"); await add(p, "Kiné 20m");
  await card(p, 1).locator("[data-action=menu]").click(); // la fiche de « Kiné »
  await p.fill("#tsPlannedStart", "09:45");
  await p.click("#tsSave");
  await p.clock.runFor(1000);
  eq(await text(p, "#taskList .task-card:nth-child(2) .task-eta"), "09:45 → 10:05", "le rendez-vous commence à son heure");
  assert(await card(p, 0).evaluate((e) => e.classList.contains("compressed")), "la tâche d'avant est raccourcie");
  assert(await p.locator("#taskList .planned-start").evaluate((e) => e.classList.contains("squeezed") && /raccourcies de 25 %/.test(e.title)), "le badge le signale");
  assert(await p.locator("#listWanted").isHidden(), "ce n'est pas une heure de fin voulue de la liste");
  // la contrainte suit la tâche : remontée en 2e position, elle ne laisse que « A » avant elle (30 min pour 45 dispo)
  await card(p, 1).locator("[data-action=up]").click();
  await p.clock.runFor(500);
  eq(await text(p, "#taskList .task-card:nth-child(1) .task-eta"), "09:45 → 10:05");
  assert(!(await p.locator("#nowCard .adj").count()), "plus rien à raccourcir");
  return p;
});
spec("G6", "modifier une liste dans l'appli note l'heure de modification ; démarrer le minuteur non", async () => {
  const p = await open({ storage: seeded([{ id: "a", title: "A", minutes: 10 }, { id: "b", title: "B", minutes: 10 }]) });
  const upd = () => p.evaluate(() => JSON.parse(localStorage.getItem("sablier.v2")).lists[0].updatedAtMs ?? null);
  eq(await upd(), null);
  await p.click("#nowToggle");
  eq(await upd(), null, "minuteur : pas une modification");
  await card(p, 0).locator(".task-title").fill("B modifiée");
  await card(p, 0).locator(".task-title").press("Enter");
  assert((await upd()) > 0, "titre modifié : heure notée");
  await card(p, 0).locator("[data-action=delete]").click();
  const st = await p.evaluate(() => JSON.parse(localStorage.getItem("sablier.v2")));
  eq(st.trash.map((x) => [x.title, x.how, x.date]), [["B modifiée", "delete", "2026-12-05"]], "suppression notée dans le journal");
  return p;
});

// ================================================================ v20
spec("T3", "au doigt : toucher un jalon ouvre sa fiche (qui reste ouverte), Retirer le supprime", async () => {
  const p = await openPhone();
  for (const t of ["A 30m", "B 30m", "C 20m"]) await add(p, t);
  await p.locator("#quickAdd").blur();
  await p.click("#addDeadline"); await p.fill("#dlTime", "09:40"); await p.click("#dlSave");
  await ms(p).scrollIntoViewIfNeeded();
  await ms(p).locator(".ms-main").tap();
  await p.clock.runFor(500);
  assert(await p.locator("#deadlineSheet").isVisible(), "la fiche reste ouverte après le toucher");
  await p.fill("#dlTime", "09:50");
  await p.click("#dlSave");
  assert((await ms(p).textContent()).includes("09:50"), "heure changée");
  await ms(p).locator(".ms-main").tap();
  await p.clock.runFor(500);
  await p.locator("#dlRemove").tap();
  await p.clock.runFor(300);
  eq(await ms(p).count(), 0, "jalon retiré");
  // un toucher qui bouge un peu (sans changer de place) ouvre aussi la fiche
  await p.click("#addDeadline"); await p.click("#dlSave");
  const b = await ms(p).locator(".ms-main").boundingBox();
  await p.mouse.move(b.x + 30, b.y + b.height / 2); await p.mouse.down();
  await p.mouse.move(b.x + 30, b.y + b.height / 2 + 9, { steps: 3 }); await p.mouse.up();
  await p.clock.runFor(500);
  assert(await p.locator("#deadlineSheet").isVisible(), "petit glissement = toucher");
  assert(await p.evaluate(() => !(document.activeElement && document.activeElement.id === "dlTime")), "pas de focus sur l'heure au doigt (le sélecteur ne s'ouvre pas tout seul)");
  await p.locator("#dlRemove").tap();
  await p.clock.runFor(300);
  // même chose pour l'emoji d'une carte
  await card(p, 0).locator(".task-emoji").tap();
  await p.clock.runFor(500);
  assert(await p.locator("#taskSheet").isVisible(), "le sélecteur d'emoji reste ouvert");
  return p;
});
spec("T3", "retirer une fin voulue d'un geste : × sur le jalon, × dans la fiche (annulables)", async () => {
  const p = await openPhone();
  await add(p, "A 10m"); await add(p, "B 10m"); await add(p, "C 10m");
  await p.click("#addDeadline"); await p.click("#dlSave");
  eq(await p.locator("#taskList .milestone").count(), 1);
  await p.locator("#taskList .milestone [data-ms=remove]").tap();
  eq(await p.locator("#taskList .milestone").count(), 0, "retiré d'un toucher");
  await p.click("#toastUndo");
  eq(await p.locator("#taskList .milestone").count(), 1, "annulable");
  // dans la fiche de la tâche qui porte le jalon : × retire tout de suite, même si on ferme sans enregistrer
  await card(p, 1).locator("[data-action=menu]").tap();
  await p.waitForSelector("#taskSheet:not([hidden])");
  assert((await p.inputValue("#tsFinishBy")) !== "", "heure affichée dans la fiche");
  await p.locator("#tsFinishClear").tap();
  eq(await p.inputValue("#tsFinishBy"), "");
  assert(await p.evaluate(() => document.activeElement && document.activeElement.id !== "tsFinishBy"), "le sélecteur d'heure ne s'ouvre pas");
  eq(await p.locator("#taskList .milestone").count(), 0, "retiré tout de suite");
  await p.click("#tsClose");
  eq(await p.locator("#taskList .milestone").count(), 0, "toujours retiré après fermeture");
  return p;
});
spec("N4", "Android : notifications affichées retirées quand elles ne servent plus", async () => {
  const context = await browser.newContext({ viewport: { width: 420, height: 860 } });
  context.setDefaultTimeout(5000);
  const p = await context.newPage();
  p.errors = [];
  p.on("pageerror", (e) => p.errors.push(e.message));
  await p.clock.install({ time: T0 });
  await p.addInitScript(CAPACITOR_MOCK);
  await p.clock.pauseAt(new Date(T0.getTime() + 1000));
  await p.goto(URL_, { waitUntil: "domcontentloaded" });
  await p.waitForSelector("#app[data-ready='1']");
  await add(p, "Emails 1m"); await add(p, "Rapport 10m");
  await p.click("#nowToggle");
  await p.clock.runFor(59000);
  await p.evaluate(() => window.__lnDeliver(5000)); // Android l'affiche à l'heure de fin
  await p.clock.runFor(3000);
  eq(await p.evaluate(() => window.__lnDelivered().length), 1, "notification de fin affichée");
  // tant que la tâche est en dépassement et que l'appli est en arrière-plan, elle reste
  await p.clock.runFor(2000);
  eq(await p.evaluate(() => window.__lnDelivered().length), 1);
  // tâche terminée → notification retirée
  await p.click("#nowDone");
  await p.clock.runFor(500);
  eq(await p.evaluate(() => window.__lnDelivered().length), 0, "retirée quand la tâche est terminée");
  // retour dans l'appli → tout ce qui est affiché est retiré
  await p.evaluate(() => window.__lnFake({ id: 99, extra: { taskId: "x" } }));
  await p.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, get: () => false }); document.dispatchEvent(new Event("visibilitychange")); });
  await p.clock.runFor(500);
  eq(await p.evaluate(() => window.__lnDelivered().length), 0, "retirées au retour dans l'appli");
  const sched = await p.evaluate(() => window.__lnLastScheduled || []);
  assert(sched.every((n) => n.autoCancel === true && n.extra && n.extra.taskId), "toucher retire, et la tâche est connue");
  return p;
});
spec("H4", "style visuel : rétro skeuomorphique et néobrutaliste (mémorisés, accessibles)", async () => {
  const p = await openPhone();
  await add(p, "A 10m"); await add(p, "B 10m");
  await p.click("[data-tab=settings]");
  eq(await p.inputValue("#setStyle"), "modern");
  await p.selectOption("#setStyle", "brutal");
  eq(await p.evaluate(() => document.documentElement.dataset.style), "brutal");
  await p.click("[data-tab=list]");
  const brutal = await p.locator("#nowCard").evaluate((e) => { const c = getComputedStyle(e); return { bw: parseFloat(c.borderTopWidth), sh: c.boxShadow, r: parseFloat(c.borderTopLeftRadius) }; });
  assert(brutal.bw >= 2, "bordure épaisse : " + brutal.bw);
  assert(/\b0px\)?$|\s0px$/.test(brutal.sh.replace(/rgba?\([^)]*\)\s*/, "").trim()) || /(\d+)px (\d+)px 0px/.test(brutal.sh), "ombre franche sans flou : " + brutal.sh);
  await axe(p, "néobrutaliste clair");
  await p.click("[data-tab=settings]");
  await p.selectOption("#setTheme", "dark");
  await p.click("[data-tab=list]");
  await axe(p, "néobrutaliste sombre");
  await p.click("[data-tab=settings]");
  await p.selectOption("#setStyle", "skeuo");
  await p.selectOption("#setTheme", "light");
  await p.click("[data-tab=list]");
  // skeuomorphisme : bouton bombé (dégradé + reflet en haut + ombre douce), cartes posées (ombre en plusieurs couches),
  // cadran du minuteur creusé, interrupteurs à la place des cases
  const key = await p.locator("#nowToggle").evaluate((e) => { const c = getComputedStyle(e); return { bg: c.backgroundImage, sh: c.boxShadow }; });
  assert(/linear-gradient/.test(key.bg), "bouton bombé (dégradé) : " + key.bg);
  assert(/inset/.test(key.sh) && /\d+px \d+px [1-9]\d*px/.test(key.sh), "reflet + ombre douce : " + key.sh);
  const cardSh = await p.locator("#nowCard").evaluate((e) => getComputedStyle(e).boxShadow);
  assert(cardSh.split(/,(?![^(]*\))/).length >= 3, "carte posée, ombre en plusieurs couches : " + cardSh);
  const dial = await p.locator("#nowClockBox").evaluate((e) => getComputedStyle(e, "::before").boxShadow);
  assert(/inset/.test(dial), "cadran creusé : " + dial);
  await p.click("[data-tab=settings]");
  const sw = await p.locator("#setShowDone").evaluate((e) => getComputedStyle(e).appearance).catch(() => "");
  eq(sw, "none", "cases des réglages en interrupteurs");
  await p.click("[data-tab=list]");
  await axe(p, "skeuomorphique clair");
  await p.click("[data-tab=settings]");
  await p.selectOption("#setTheme", "dark");
  await p.click("[data-tab=list]");
  await axe(p, "skeuomorphique sombre");
  await p.reload(); await p.waitForSelector("#app[data-ready='1']");
  eq(await p.evaluate(() => document.documentElement.dataset.style), "skeuo", "mémorisé");
  return p;
});

spec("H5", "harmonie : trois couleurs tirées de l'accent, choisies d'un geste, mémorisées, lisibles", async () => {
  const p = await openPhone();
  await add(p, "A 10m"); await add(p, "B 10m");
  const v = (name) => p.evaluate((n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim().toLowerCase(), name);
  await p.click("[data-tab=settings]");
  eq(await p.locator("#setAccent button").count(), 16, "16 couleurs");
  eq(await p.locator("#setHarmony button").count(), 9, "9 harmonies");
  eq(await p.locator("#setHarmony [aria-pressed=true]").getAttribute("data-harmony"), "single");
  eq(await v("--accent-2"), await v("--accent"), "unie : une seule couleur");
  await p.locator("#setAccent [data-accent=vermillion]").tap();
  await p.locator("#setHarmony [data-harmony=triadic]").tap();
  const [a1, a2, a3] = [await v("--accent"), await v("--accent-2"), await v("--accent-3")];
  assert(a1 !== a2 && a2 !== a3 && a1 !== a3, `trois couleurs : ${a1} ${a2} ${a3}`);
  const dots = await p.locator("#setHarmony [data-harmony=triadic] .hm-dots i").count();
  eq(dots, 3, "chaque choix montre ses trois couleurs");
  // l'harmonie se voit : les cartes de la file alternent les couleurs, l'anneau passe d'une couleur à l'autre
  await p.click("[data-tab=list]");
  await add(p, "C 10m");
  const tiles = await p.locator("#taskList .task-card .task-emoji").evaluateAll((els) => els.map((e) => getComputedStyle(e).backgroundColor));
  assert(tiles.length >= 2 && tiles[0] !== tiles[1], "tuiles de couleurs différentes : " + tiles.join(" / "));
  eq(await p.locator("#miniRing").evaluate((e) => getComputedStyle(e).stroke), 'url("#ringGradNow")', "anneau en dégradé");
  await p.click("[data-tab=settings]");
  for (const [style, theme] of [["modern", "light"], ["skeuo", "dark"], ["brutal", "light"], ["brutal", "dark"], ["skeuo", "light"]]) {
    await p.selectOption("#setStyle", style); await p.selectOption("#setTheme", theme);
    await p.click("[data-tab=list]");
    await axe(p, `harmonie triade, ${style} ${theme}`);
    await p.click("[data-tab=settings]");
    assert(/gradient/.test(await p.locator("#setAccent button").first().evaluate((e) => getComputedStyle(e).backgroundImage)), `pastilles colorées (${style})`);
  }
  await p.reload(); await p.waitForSelector("#app[data-ready='1']");
  eq(await p.locator("#setHarmony [aria-pressed=true]").getAttribute("data-harmony"), "triadic", "mémorisée");
  eq(await v("--accent-2"), a2);
  return p;
});

// Les emojis sont dessinés pour un fond clair ou sombre : sur une couleur vive de luminosité moyenne, ils se fondent.
// Règle : chaque tuile garde un contraste ≥ 3:1 (WCAG 1.4.11) avec une couleur d'emoji moyenne (luminance 0,2 :
// rouge, bleu, vert, gris des emojis), en clair (tuile claire) comme en sombre (tuile sombre, jamais blanche).
spec("H5", "tuiles des emojis : lisibles dans chaque style, thème et couleur (ni vives ni éblouissantes)", async () => {
  const p = await openPhone();
  await add(p, "A 10m"); await add(p, "B 10m"); await add(p, "C 10m"); await add(p, "D 10m");
  const tiles = () => p.locator("#nowCard .now-emoji, #taskList .task-card .task-emoji").evaluateAll((els) => {
    const cv = document.createElement("canvas"); cv.width = cv.height = 1;
    const g = cv.getContext("2d", { willReadFrequently: true });
    const lin = (v) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    const rgba = (col) => { g.clearRect(0, 0, 1, 1); g.fillStyle = "#000"; g.fillStyle = col; g.fillRect(0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data]; };
    // fond réellement vu : couleurs du dégradé et couleur de fond, posées sur le fond opaque le plus proche
    const under = (e) => { for (let x = e.parentElement; x; x = x.parentElement) { const c = rgba(getComputedStyle(x).backgroundColor); if (c[3] === 255) return c; } return [255, 255, 255, 255]; };
    return els.map((e) => {
      const cs = getComputedStyle(e), base = under(e);
      const cols = [cs.backgroundColor, ...(cs.backgroundImage.match(/(?:rgba?|oklab|oklch|lab|lch|color)\([^()]*\)/g) || [])]
        .map(rgba).filter((c) => c[3] > 0)
        .map((c) => { const a = c[3] / 255; return [0, 1, 2].map((k) => c[k] * a + base[k] * (1 - a)); });
      const ys = cols.map(([r, gg, b]) => 0.2126 * lin(r) + 0.7152 * lin(gg) + 0.0722 * lin(b));
      return { cls: e.className, ys: ys.length ? ys : [0.2126 * lin(base[0]) + 0.7152 * lin(base[1]) + 0.0722 * lin(base[2])] };
    });
  });
  const ratio = (y) => (Math.max(y, 0.2) + 0.05) / (Math.min(y, 0.2) + 0.05);
  const bad = [];
  for (const accent of ["green", "blue", "yellow", "vermillion"]) {
    await p.click("[data-tab=settings]");
    await p.locator(`#setAccent [data-accent=${accent}]`).tap();
    await p.locator("#setHarmony [data-harmony=triadic]").tap();
    for (const [style, tint] of [["modern"], ["skeuo", "soft"], ["skeuo", "vivid"], ["brutal"]]) for (const theme of ["light", "dark"]) {
      await p.click("[data-tab=settings]");
      await p.selectOption("#setStyle", style); await p.selectOption("#setTheme", theme);
      if (tint) await p.selectOption("#setTint", tint);
      await p.click("[data-tab=list]");
      for (const running of [false, true]) {
        if (running !== await p.locator("#nowCard.is-running").count() > 0) await p.click("#nowToggle");
        for (const t of await tiles()) for (const y of t.ys) {
          const r = ratio(y);
          const where = `${style}${tint === "vivid" ? " vif" : ""} ${theme} ${accent}${running ? " (en cours)" : ""} ${t.cls.split(" ")[0]}`;
          if (r < 3) bad.push(`${where} : ${r.toFixed(2)}`);
          if (theme === "dark" && y > 0.2) bad.push(`${where} : tuile claire qui éblouit en sombre`);
        }
      }
    }
  }
  assert(bad.length === 0, "tuiles où l'emoji se fond :\n   " + [...new Set(bad)].join("\n   "));
  return p;
});

spec("H6", "Rétro : couleurs vives comme Retroma (fond coloré, cartes teintées par l'harmonie), lisibles, mémorisées", async () => {
  const p = await openPhone();
  await add(p, "A 10m"); await add(p, "B 10m"); await add(p, "C 10m");
  // « colorimétrie » d'un fond : écart entre la plus forte et la plus faible composante sRGB, et luminosité
  const look = (sel, prop = "backgroundColor") => p.locator(sel).first().evaluate((e, pr) => {
    const m = getComputedStyle(e)[pr].match(/(?:rgba?|oklab|oklch|lab|lch|color)\([^()]*\)/);
    const cv = document.createElement("canvas"); cv.width = cv.height = 1;
    const g = cv.getContext("2d", { willReadFrequently: true }); g.fillStyle = m ? m[0] : "#fff"; g.fillRect(0, 0, 1, 1);
    const [r, gg, b] = g.getImageData(0, 0, 1, 1).data;
    return { sat: Math.max(r, gg, b) - Math.min(r, gg, b), lum: (r + gg + b) / 3 };
  }, prop);
  await p.click("[data-tab=settings]");
  eq(await p.locator("#tintRow").isHidden(), true, "réservé au style Rétro");
  await p.locator("#setAccent [data-accent=blue]").tap();
  await p.locator("#setHarmony [data-harmony=triadic]").tap();
  await p.selectOption("#setStyle", "skeuo"); await p.selectOption("#setTheme", "light");
  eq(await p.locator("#tintRow").isVisible(), true);
  eq(await p.inputValue("#setTint"), "soft", "douces par défaut");
  await p.click("[data-tab=list]");
  const soft = await look("body");
  await p.click("[data-tab=settings]");
  await p.selectOption("#setTint", "vivid");
  eq(await p.evaluate(() => document.documentElement.dataset.tint), "vivid");
  await p.click("[data-tab=list]");
  const vivid = await look("body");
  assert(vivid.sat >= soft.sat * 1.4 && vivid.lum < soft.lum, `fond plus coloré : ${JSON.stringify(soft)} → ${JSON.stringify(vivid)}`);
  const cards = await p.locator("#taskList .task-card").evaluateAll((els) => els.map((e) => getComputedStyle(e).backgroundImage));
  assert(cards.length >= 2 && cards[0] !== cards[1], "cartes teintées par l'harmonie : " + cards.slice(0, 2).join(" / "));
  await axe(p, "rétro vif clair");
  for (const accent of ["yellow", "violet"]) {
    await p.click("[data-tab=settings]");
    await p.locator(`#setAccent [data-accent=${accent}]`).tap();
    for (const theme of ["light", "dark"]) {
      await p.click("[data-tab=settings]"); await p.selectOption("#setTheme", theme);
      await p.click("[data-tab=list]");
      await axe(p, `rétro vif ${theme} ${accent}`);
    }
  }
  await p.click("[data-tab=settings]");
  await p.selectOption("#setStyle", "brutal");
  eq(await p.locator("#tintRow").isHidden(), true);
  eq(await p.evaluate(() => document.documentElement.dataset.tint), "soft", "sans effet hors Rétro");
  await p.selectOption("#setStyle", "skeuo");
  await p.reload(); await p.waitForSelector("#app[data-ready='1']");
  eq(await p.evaluate(() => document.documentElement.dataset.tint), "vivid", "mémorisé");
  return p;
});

spec("H4", "style Jeu retiré : absent des réglages, un appareil qui l'utilisait s'ouvre en Moderne avec ses emojis", async () => {
  const p = await open({ storage: JSON.stringify({ version: 3, lists: [{ id: "main", name: "Ma liste", tasks: [{ id: "a", title: "Emails", emoji: "📧", minutes: 10, spentSec: 0 }] }], settings: { style: "game", theme: "dark" } }) });
  eq(await p.evaluate(() => [document.documentElement.dataset.style, document.documentElement.dataset.theme]), ["modern", "dark"]);
  eq(await text(p, "#nowEmoji"), "📧");
  await p.click("[data-tab=settings]");
  eq(await p.locator("#setStyle option").evaluateAll((els) => els.map((e) => e.value)), ["modern", "skeuo", "brutal"]);
  eq(await p.inputValue("#setStyle"), "modern");
  return p;
});

// ================================================================ v32 — planning (T0 : mardi 17 novembre 2026, 9 h)
const AGENDA = [
  { id: "2026-11-16", label: "télétravail", blocks: [{ start: "08:00", end: "09:30", title: "Parcours dev", kind: "study" }] },
  { id: "2026-11-17", label: "Nickel", blocks: [
    { start: "06:30", end: "08:00", title: "Routine du matin", kind: "routine" }, { start: "08:00", end: "12:00", title: "Travail", kind: "work", note: "réunion à 10 h" },
    { start: "12:00", end: "13:00", title: "Sport", kind: "sport" }, { start: "13:00", end: "13:15", title: "Soin <b>d'Alvin</b>", kind: "pet" },
    { start: "14:00", end: "15:00", title: "Piano", kind: "music" }, { start: "15:00", end: "16:00", title: "Lessives", kind: "chores" }, { start: "16:00", end: "17:00", title: "Repos", kind: "free" },
    { start: "17:00", end: "18:00", title: "Dentiste", kind: "other" }, { start: "18:00", end: "20:00", title: "Ciné", kind: "outing" }, { start: "20:00", end: "24:00", title: "Dîner + film", kind: "film" }] },
  { id: "2026-11-24", blocks: [{ start: "10:00", end: "11:00", title: "Semaine d'après", kind: "other" }] },
];
const withAgenda = (settings = {}) => JSON.stringify({ version: 3, lists: [{ id: "main", name: "Ma liste", tasks: [] }], agenda: AGENDA, settings });
const inWeek = (p) => p.locator("#agGrid .ag-col").evaluateAll((els) => els.map((e) => [...e.querySelectorAll(".ag-title")].map((x) => x.textContent)));

spec("P1", "semaine : sept jours, aujourd'hui en avant avec l'heure, semaines précédente et suivante", async () => {
  const p = await open({ storage: withAgenda() });
  await p.click("nav.tabbar [data-tab=agenda]");
  eq(await text(p, "#agTitle"), "16 – 22 novembre");
  const week = await inWeek(p);
  eq(week.length, 7);
  eq(week[0], ["Parcours dev"]);
  eq(week[1].length, 10);
  eq(week[1][3], "Soin <b>d'Alvin</b>", "titre affiché tel quel, jamais comme du HTML");
  eq(await p.locator(".ag-day[aria-current=date]").getAttribute("data-date"), "2026-11-17");
  const box = async (sel) => p.locator(sel).first().boundingBox();
  const line = await box("#agNow"), col = await box(".ag-col.today"), work = await box(".ag-col.today .ag-block[data-kind=work]");
  assert(Math.abs(line.y - (work.y + work.height / 4)) < 3, "trait à 9 h, au quart du bloc 8 h – 12 h");
  assert(Math.abs(line.x - col.x) < 2 && Math.abs(line.width - col.width) < 2, "trait dans la colonne d'aujourd'hui");
  const area = await box("#agScroll");
  assert(line.y > area.y && line.y < area.y + area.height && col.x < area.x + area.width / 2, "ouvert sur aujourd'hui et maintenant");
  await p.clock.runFor(3600000);
  const later = await box("#agNow"), work2 = await box(".ag-col.today .ag-block[data-kind=work]");
  assert(Math.abs(later.y - (work2.y + work2.height / 2)) < 3, "le trait avance avec l'heure");
  assert(await p.locator("#agToday").isHidden(), "pas de bouton Aujourd'hui sur la semaine en cours");
  await p.click("#agNext");
  eq(await text(p, "#agTitle"), "23 – 29 novembre");
  eq((await inWeek(p))[1], ["Semaine d'après"]);
  await p.click("#agNext");
  eq(await text(p, "#agTitle"), "30 nov. – 6 déc.");
  assert(await p.locator("#agEmpty").isVisible(), "semaine vide");
  await p.click("#agToday");
  eq(await text(p, "#agTitle"), "16 – 22 novembre");
  return p;
});
spec("P2", "jour : horaires et précisions, ouvert depuis l'en-tête d'un jour, choix gardé", async () => {
  const p = await open({ storage: withAgenda() });
  await p.click("nav.tabbar [data-tab=agenda]");
  await p.click(".ag-day[data-date='2026-11-17']");
  eq(await text(p, "#agTitle"), "Mardi 17 novembre");
  eq(await text(p, "#agLabel"), "Nickel");
  eq((await inWeek(p)).length, 1);
  const work = p.locator(".ag-block[data-kind=work]");
  eq(await work.locator(".ag-hours").textContent(), "8h–12h");
  assert(await work.locator(".ag-note").isVisible(), "précision visible");
  await p.click("#agPrev");
  eq(await inWeek(p), [["Parcours dev"]]);
  await p.reload({ waitUntil: "domcontentloaded" });
  await p.waitForSelector("#app[data-ready='1']");
  eq(await text(p, "#agTitle"), "Mardi 17 novembre", "vue Jour gardée, sur aujourd'hui");
  await p.click("#agMode [data-mode=week]");
  eq((await inWeek(p)).length, 7);
  return p;
});
spec("P3", "planning refait par Claude pendant que l'appli est ouverte : affiché aussitôt", async () => {
  const initial = JSON.parse(withAgenda());
  const p = await open({ db: { initial: { ...initial, updatedAtMs: T0.getTime() - 5000, writer: "x" } } });
  await p.click("nav.tabbar [data-tab=agenda]");
  eq((await inWeek(p))[2], []);
  await p.evaluate((s) => window.__dbPush(s), { ...initial, agenda: [...AGENDA, { id: "2026-11-18", blocks: [{ start: "09:00", end: "10:00", title: "Certif", kind: "study" }] }], updatedAtMs: T0.getTime() + 500, writer: "claude-connecteur" });
  await p.clock.runFor(500);
  eq((await inWeek(p))[2], ["Certif"]);
  return p;
});
spec("P1", "planning : rien ne déborde de 320 à 1280 px, accessible dans tous les styles", async () => {
  let p;
  for (const style of ["modern", "skeuo", "brutal"]) for (const theme of ["light", "dark"]) {
    if (p) await p.context().close();
    p = await open({ storage: withAgenda({ style, theme }) });
    await p.click("nav.tabbar [data-tab=agenda]");
    for (const w of [320, 412, 1280]) {
      await p.setViewportSize({ width: w, height: 760 });
      await p.clock.runFor(300);
      const bad = await p.evaluate(() => {
        const out = document.documentElement.scrollWidth > innerWidth + 1 ? ["page"] : [];
        document.querySelectorAll("nav.tabbar button").forEach((b) => { if (b.scrollWidth > b.clientWidth + 1) out.push("onglet " + b.textContent); });
        if (document.getElementById("main").scrollHeight > document.getElementById("main").clientHeight + 1) out.push("double défilement");
        return out;
      });
      eq(bad, [], `${style}, largeur ${w} :`);
    }
    await p.setViewportSize({ width: 412, height: 860 });
    await axe(p, `semaine ${style} ${theme}`);
    await p.click("#agMode [data-mode=day]");
    await axe(p, `jour ${style} ${theme}`);
  }
  return p;
});

// ================================================================ v34 — bonnes pratiques du web
/** Un serveur à part, dont on peut couper ou casser les réponses, et une page contrôlée par le service worker. */
async function openWithServiceWorker() {
  const ctl = { mode: "ok", hits: [] };
  const srv = http.createServer((req, res) => {
    if (ctl.mode === "muet") return; // le réseau est là, mais rien ne répond
    if (ctl.mode === "500") { res.writeHead(500, { "content-type": "text/html" }); return res.end("<h1>Erreur 500</h1>"); }
    server.emit("request", req, res);
  });
  await new Promise((r) => srv.listen(0, r));
  const url = `http://127.0.0.1:${srv.address().port}/`;
  const context = await browser.newContext({ viewport: { width: 420, height: 860 } });
  context.setDefaultTimeout(9000);
  const page = await context.newPage();
  page.errors = [];
  for (let i = 0; i < 2; i++) {
    await page.goto(url, { waitUntil: "commit" });
    await page.waitForSelector("#app[data-ready='1']");
    await page.evaluate(() => navigator.serviceWorker.ready);
  }
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  return { page, ctl, url, stop: () => { srv.closeAllConnections(); srv.close(); } };
}
spec("S4", "réseau qui ne répond pas : l'appli s'ouvre avec la copie de l'appareil", async () => {
  const { page: p, ctl, url, stop } = await openWithServiceWorker();
  ctl.mode = "muet";
  const t = Date.now();
  await p.goto(url, { waitUntil: "commit" });
  await p.waitForSelector("#app[data-ready='1']");
  assert(Date.now() - t < 6000, `ouverte en ${Date.now() - t} ms`);
  stop();
  return p;
});
spec("S4", "erreur 500 du serveur : jamais affichée ni gardée, même hors ligne ensuite", async () => {
  const { page: p, ctl, url, stop } = await openWithServiceWorker();
  ctl.mode = "500";
  await p.goto(url, { waitUntil: "commit" });
  await p.waitForSelector("#app[data-ready='1']");
  stop();
  await p.goto(url, { waitUntil: "commit" });
  await p.waitForSelector("#app[data-ready='1']");
  return p;
});
spec("S5", "polices dans l'appli : aucun appel à un autre site, disponibles dans les trois styles", async () => {
  const p = await open();
  const outside = [];
  p.on("request", (r) => { if (!r.url().startsWith("http://127.0.0.1")) outside.push(r.url()); });
  await p.reload();
  await p.waitForSelector("#app[data-ready='1']");
  await p.click("[data-tab=settings]");
  for (const [style, family] of [["modern", "Manrope"], ["modern", "Space Mono"], ["skeuo", "Atkinson Hyperlegible"], ["brutal", "Space Grotesk"]]) {
    await p.selectOption("#setStyle", style);
    const n = await p.evaluate(async (f) => (await document.fonts.load(`700 16px "${f}"`, "Été")).length, family);
    assert(n > 0, `police ${family} absente`);
  }
  eq(outside, []);
  return p;
});
spec("I3", "connexion : modale, focus dedans, raccourcis coupés, Échap ferme, vrai formulaire", async () => {
  const p = await openFirebase({ users: { "flo@ex.fr": { pw: "secret1", uid: "u1" } } });
  await p.waitForSelector("#authSheet[open]");
  await p.keyboard.press("Escape");
  assert(await p.locator("#authSheet").isHidden(), "Échap ferme la connexion");
  await add(p, "A 5m"); await add(p, "B 5m");
  await p.click("[data-tab=settings]");
  await p.click("#signIn");
  assert(await p.evaluate(() => document.activeElement.closest("#authSheet") !== null), "focus dans la fenêtre");
  await p.locator("#authClose").focus();
  await p.keyboard.press("t");
  await p.keyboard.press("1");
  for (let i = 0; i < 12; i++) {
    await p.keyboard.press("Tab");
    assert(await p.evaluate(() => document.activeElement === document.body || !!document.activeElement.closest("#authSheet")), "Tab ne sort pas dans la page");
  }
  await p.fill("#authEmail", "flo@ex.fr");
  await p.fill("#authPassword", "secret1");
  await p.press("#authPassword", "Enter");
  await p.waitForSelector("#authSheet", { state: "hidden" });
  eq(await text(p, "#accountEmail"), "flo@ex.fr");
  return p;
});
spec("I3", "raccourcis coupés derrière la connexion : aucune tâche terminée", async () => {
  const p = await openFirebase({});
  await p.waitForSelector("#authSheet[open]");
  await p.click("#authSkip");
  await add(p, "A 5m"); await add(p, "B 5m");
  await p.click("[data-tab=settings]");
  await p.click("#signIn");
  await p.evaluate(() => document.activeElement.blur());
  await p.keyboard.press("t");
  await p.keyboard.press("Escape");
  await p.click("[data-tab=list]");
  eq(await titlesOf(p), ["A", "B"]);
  return p;
});
spec("I3", "toutes les fenêtres sont des <dialog> nommés ; focus rendu, clic à côté, glisser depuis un champ", async () => {
  const p = await open();
  eq(await p.evaluate(() => [...document.querySelectorAll(".scrim")].filter((x) => x.tagName !== "DIALOG" || !document.getElementById(x.getAttribute("aria-labelledby"))).map((x) => x.id)), []);
  await add(p, "A 5m");
  await p.click("#nowMenu");
  assert(await p.evaluate(() => document.getElementById("taskSheet").matches(":modal")), "fiche modale");
  await p.keyboard.press("Escape");
  assert(await p.locator("#taskSheet").isHidden(), "fermée");
  eq(await p.evaluate(() => document.activeElement.id), "nowMenu", "focus rendu");
  await p.click("#nowMenu");
  // sélection de texte commencée dans le titre et relâchée à côté : la fiche reste ouverte
  const box = await p.locator("#tsTitle").boundingBox();
  await p.mouse.move(box.x + 20, box.y + 10); await p.mouse.down(); await p.mouse.move(200, 20); await p.mouse.up();
  assert(await p.locator("#taskSheet").isVisible(), "reste ouverte");
  await p.mouse.click(200, 20);
  assert(await p.locator("#taskSheet").isHidden(), "clic à côté");
  return p;
});
spec("I3", "Échap pendant une confirmation : rien n'est supprimé, et la suivante marche", async () => {
  const p = await open();
  await newList(p, "Deux");
  await p.click("#listMenu"); await p.click("#listDelete");
  await p.keyboard.press("Escape");
  eq(await chipNames(p), ["Ma liste", "Deux"]);
  await p.click("#listMenu"); await p.click("#listDelete"); await p.click("#confirmOk");
  eq(await chipNames(p), ["Ma liste"]);
  return p;
});
spec("N5", "Retour (Android) : ferme la fenêtre, puis la vue maximisée, sinon laisse sortir", async () => {
  const p = await open();
  await add(p, "A 5m");
  const back = () => p.evaluate(() => window.sablierRetour());
  eq(await back(), false);
  await p.click("#nowFocus");
  eq(await back(), true);
  assert(await p.locator("#viewList").isVisible(), "retour à la liste");
  await p.click("#nowMenu");
  eq(await back(), true);
  assert(await p.locator("#taskSheet").isHidden(), "fiche fermée");
  eq(await back(), false);
  return p;
});
spec("I4", "monter / descendre au clavier : le focus suit la tâche ; à la souris, Espace reste le minuteur", async () => {
  const p = await open();
  for (const t of ["A", "B", "C", "D"]) await add(p, t + " 5m");
  const focused = () => p.evaluate(() => { const e = document.activeElement; return [e.dataset.action || "", e.closest(".task-card")?.querySelector(".task-title").value || ""]; });
  await card(p, 0).locator("[data-action=emoji]").focus();
  await p.keyboard.press("Shift+Tab"); // bouton « Tout en bas » de B
  await p.keyboard.press("Shift+Tab"); // « Descendre »
  eq(await focused(), ["down", "B"]);
  await p.keyboard.press("Enter");
  eq(await titlesOf(p), ["A", "C", "B", "D"]);
  eq(await focused(), ["down", "B"]);
  await p.keyboard.press("Enter");
  eq(await titlesOf(p), ["A", "C", "D", "B"]);
  eq(await focused(), ["up", "B"], "en bout de liste, le bouton opposé");
  await p.evaluate(() => document.activeElement.blur());
  await card(p, 0).locator("[data-action=down]").click();
  eq(await focused(), ["", ""], "souris : le focus n'est pas repris");
  return p;
});
spec("I4", "le bandeau « Annuler » attend tant que le focus est dedans", async () => {
  const p = await open();
  await add(p, "A 5m");
  await p.click("#nowDelete");
  await p.locator("#toastUndo").focus();
  await p.clock.runFor(20000);
  assert(await p.locator("#toast").isVisible(), "bandeau gardé");
  await p.locator("#quickAdd").focus();
  await p.clock.runFor(7000);
  assert(await p.locator("#toast").isHidden(), "bandeau parti ensuite");
  return p;
});
spec("L2", "fenêtre des listes accessible", async () => {
  const p = await open();
  await newList(p, "Deux");
  await p.click("#listPicker");
  await axe(p, "listes");
  return p;
});
spec("H8", "thème, style et couleurs appliqués avant le premier affichage", async () => {
  const p = await open();
  await p.click("[data-tab=settings]");
  await p.selectOption("#setTheme", "dark");
  await p.selectOption("#setStyle", "brutal");
  await p.locator("#setAccent [data-accent=blue]").click();
  const look = () => p.evaluate(() => [getComputedStyle(document.body).backgroundColor, getComputedStyle(document.documentElement).getPropertyValue("--accent"), document.documentElement.dataset.style]);
  const wanted = await look();
  await p.route("**/app.js", () => {}); // le script de l'appli n'arrive jamais
  await p.goto(URL_, { waitUntil: "commit" });
  await p.waitForSelector("#main", { state: "attached" });
  await p.waitForFunction(() => document.styleSheets.length > 0);
  eq(await look(), wanted);
  return p;
});

// ---------------------------------------------------------------- exécution
const only = process.argv[2];
const known = new Set(SPECS.map((s) => s.id));
let failed = 0;
const results = [];
for (const t of tests) {
  if (only && !only.split(",").some((x) => t.id.startsWith(x))) continue;
  let page;
  try {
    if (!known.has(t.id)) throw new Error("spec inconnue");
    page = await t.fn();
    if (page && page.errors.length) throw new Error("erreurs console : " + page.errors.join(" | "));
    console.log(`✓ [${t.id}] ${t.name}`);
    results.push({ specId: t.id, name: t.name, ok: true });
  } catch (e) {
    failed++;
    console.log(`✗ [${t.id}] ${t.name}\n    → ${e.message.split("\n").slice(0,6).join(" / ")}`);
    results.push({ specId: t.id, name: t.name, ok: false, error: e.message.split("\n")[0] });
  } finally {
    if (page) await page.context().close();
  }
}
fs.writeFileSync(path.join(ROOT, "e2e-results.json"), JSON.stringify({ ranAt: new Date().toISOString(), results }, null, 1));
console.log(`\n${results.length - failed}/${results.length} tests E2E OK`);
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
