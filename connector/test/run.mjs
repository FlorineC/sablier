// Tests du connecteur (Node) : node test/run.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import * as C from "../../src/domain/index.ts";
import { toFields, fromFields, firestoreStore, signIn, idTokenFor, _clearTokenCache, firebaseConfig, configProblem, explainAuthError, selfCheck } from "../src/firebase.ts";
import { todayAt, nextAt, fmtTime } from "../src/time.ts";
import { runTool, TOOLS } from "../src/tools.ts";
import { handleRpc, handleMcpHttp, TOOLS as ALL_TOOLS } from "../src/mcp.ts";
import { runDayTool } from "../src/days.ts";
import { handleKobo, koboView } from "../src/kobo.ts";
import { FirebaseError } from "../src/firebase.ts";
import { loginPage } from "../src/page.ts";

C.registerEmojiData(JSON.parse(fs.readFileSync(new URL("../../docs/vendor/emoji-fr.json", import.meta.url), "utf8")));
const tests = [];
const test = (name, fn) => tests.push({ name, fn });
const TZ = "Europe/Paris";
const NOW = Date.UTC(2026, 11, 3, 13, 0, 0); // 3 déc. 2026, 14:00 à Paris
// Fausse clé assemblée à l'exécution : le texte du fichier n'a pas la forme d'une clé (voir le test « dépôt »).
const FAKE_KEY = ["AIza", "FAUSSE-CLE-DE-TEST", "0".repeat(17)].join("");

// Base en mémoire avec le même contrat que firestoreStore.
function memStore(initial = null) {
  let doc = initial ? JSON.parse(JSON.stringify(initial)) : null;
  return {
    get doc() { return doc; },
    set doc(d) { doc = d; },
    writes: 0,
    async read() { return doc && JSON.parse(JSON.stringify(doc)); },
    async update(fn) {
      const before = doc && JSON.parse(JSON.stringify(doc));
      const after = await fn(before);
      if (!after || after === before) return { before, after: before, changed: false };
      doc = JSON.parse(JSON.stringify(after)); this.writes++;
      return { before, after: doc, changed: true };
    },
  };
}
const call = (store, name, args, now = NOW) => runTool(name, args, store, { now, tz: TZ });
const state = (store) => C.normalizeState(store.doc);
const titles = (store, i = 0) => state(store).lists[i].tasks.map((t) => t.title);

// ---------------------------------------------------------------- Firestore
test("valeurs Firestore : aller-retour d'un état complet", () => {
  let s = C.createState();
  s = C.addTask(s, "main", { title: "Emails", minutes: 25 });
  s = C.updateTask(s, s.lists[0].tasks[0].id, { durationSec: 1182 });
  s = C.startTask(s, "main", null, NOW);
  s = C.stamp(s, NOW, "x");
  const f = toFields(s);
  assert.equal(f.updatedAtMs.integerValue, String(NOW));
  assert.equal(f.lists.arrayValue.values[0].mapValue.fields.tasks.arrayValue.values[0].mapValue.fields.minutes.doubleValue, 19.7);
  assert.deepEqual(fromFields(f), JSON.parse(JSON.stringify(s)));
  assert.deepEqual(fromFields(toFields({ a: [], b: null, c: { d: true } })), { a: [], b: null, c: { d: true } });
});
test("firestoreStore : écriture conditionnelle (comme le SDK), document absent, relance sur conflit, refus", async () => {
  const cfg = firebaseConfig({ FIREBASE_API_KEY: "k", FIREBASE_PROJECT_ID: "p", FIRESTORE_URL: "https://fs" });
  let stored = null, version = 0, sneaky = 1;
  const calls = [];
  const fake = async (url, init) => {
    calls.push([init.method, url.replace("https://fs/v1/projects/p/databases/(default)/documents", ""), init.headers.Authorization, init.body]);
    const J = (status, body) => new Response(JSON.stringify(body), { status });
    if (url.endsWith(":beginTransaction")) return J(403, { error: { status: "PERMISSION_DENIED" } }); // comme Firestore avec un compte utilisateur
    if (url.endsWith(":commit")) {
      const w = JSON.parse(init.body).writes[0];
      if (stored && sneaky-- > 0) version++; // quelqu'un écrit entre la lecture et l'écriture
      const cur = stored ? "t" + version : null;
      if (w.currentDocument.exists === false && cur) return J(409, { error: { status: "ALREADY_EXISTS" } });
      if (w.currentDocument.updateTime && w.currentDocument.updateTime !== cur) return J(400, { error: { status: "FAILED_PRECONDITION" } });
      stored = w.update.fields; version++;
      return J(200, {});
    }
    if (init.method === "GET") return stored ? J(200, { fields: stored, updateTime: "t" + version }) : J(404, { error: { status: "NOT_FOUND" } });
    return J(500, {});
  };
  const store = firestoreStore(cfg, "u1", async () => "TOKEN", fake);
  assert.equal(await store.read(), null);
  const r = await store.update((before) => ({ ...(before || {}), n: 1 }));
  assert.equal(r.changed, true);
  assert.ok(calls.some((c) => c[1] === ":commit" && /"exists":false/.test(c[3])), "création : le document ne doit pas exister");
  const r2 = await store.update((before) => ({ ...before, n: before.n + 1 }));
  assert.equal(r2.changed, true);
  assert.deepEqual(await store.read(), { n: 2 });
  assert.ok(calls.some((c) => c[1] === ":commit" && /"updateTime":"t\d+"/.test(c[3])), "mise à jour conditionnée à l'heure lue");
  assert.equal(calls.filter((c) => c[1] === ":commit").length, 3, "relancée après une écriture concurrente");
  assert.ok(!calls.some((c) => c[1].includes("beginTransaction")), "pas de transaction serveur (refusée aux comptes utilisateurs)");
  assert.ok(calls.every((c) => c[2] === "Bearer TOKEN"), "jeton de l'utilisatrice");
  const same = await store.update((b) => b);
  assert.equal(same.changed, false);
  const denied = firestoreStore(cfg, "u1", async () => "T", async () => new Response("{}", { status: 403 }));
  await assert.rejects(denied.read(), /règles Firestore/);
  const deniedWrite = firestoreStore(cfg, "u1", async () => "T", async (url) => new Response(url.endsWith(":commit") ? JSON.stringify({ error: { status: "PERMISSION_DENIED" } }) : "{}", { status: url.endsWith(":commit") ? 403 : 404 }));
  await assert.rejects(deniedWrite.update(() => ({ n: 1 })), /Écriture refusée par les règles Firestore/);
});
test("connexion Firebase : erreurs en français, Referer, cache du jeton", async () => {
  const cfg = firebaseConfig({ FIREBASE_API_KEY: FAKE_KEY, FIREBASE_PROJECT_ID: "p", SABLIER_REFERER: "https://moi.github.io/", IDENTITY_URL: "https://id", SECURETOKEN_URL: "https://st" });
  const seen = [];
  const fake = async (url, init) => {
    seen.push({ url, referer: init.headers.Referer });
    if (url.startsWith("https://id")) {
      const b = JSON.parse(init.body);
      if (b.password !== "bon") return new Response(JSON.stringify({ error: { message: "INVALID_LOGIN_CREDENTIALS" } }), { status: 400 });
      return Response.json({ localId: "u1", email: b.email, idToken: "ID1", refreshToken: "R1", expiresIn: "3600" });
    }
    return Response.json({ id_token: "ID2", refresh_token: "R1", expires_in: "3600" });
  };
  await assert.rejects(signIn(cfg, "a@b.fr", "faux", fake), /E-mail ou mot de passe incorrect/);
  const u = await signIn(cfg, "a@b.fr", "bon", fake);
  assert.deepEqual([u.uid, u.refreshToken], ["u1", "R1"]);
  _clearTokenCache();
  assert.equal(await idTokenFor(cfg, { uid: "u1", refreshToken: "R1" }, fake, NOW), "ID2");
  assert.equal(await idTokenFor(cfg, { uid: "u1", refreshToken: "R1" }, fake, NOW + 60_000), "ID2");
  assert.equal(seen.filter((x) => x.url.startsWith("https://st")).length, 1, "jeton réutilisé");
  assert.ok(seen.every((x) => x.referer === "https://moi.github.io/"), "en-tête Referer pour une clé limitée aux sites");
});

test("connexion qui échoue : la cause exacte est expliquée (configuration, clé limitée, projet, méthode)", async () => {
  const env = { FIREBASE_API_KEY: FAKE_KEY, FIREBASE_PROJECT_ID: "sablier-flo", IDENTITY_URL: "https://id" };
  assert.match(configProblem(firebaseConfig({ ...env, FIREBASE_API_KEY: "REMPLACE_PAR_TON_API_KEY" })), /FIREBASE_API_KEY n'est pas rempli/);
  assert.match(configProblem(firebaseConfig({ ...env, FIREBASE_API_KEY: "k" })), /commence par « AIza »/);
  assert.match(configProblem(firebaseConfig({ ...env, FIREBASE_PROJECT_ID: "REMPLACE_PAR_TON_PROJECT_ID" })), /FIREBASE_PROJECT_ID/);
  assert.match(configProblem(firebaseConfig({ ...env, SABLIER_REFERER: "moi.github.io" })), /SABLIER_REFERER/);
  assert.equal(configProblem(firebaseConfig(env)), null);
  const cfg = firebaseConfig(env);
  const referer = { error: { code: 403, message: "Requests from referer <empty> are blocked.", status: "PERMISSION_DENIED", details: [{ reason: "API_KEY_HTTP_REFERRER_BLOCKED" }] } };
  assert.match(explainAuthError(referer, cfg).message, /SABLIER_REFERER/);
  assert.match(explainAuthError({ error: { message: "API key not valid. Please pass a valid API key." } }, cfg).message, /recopie/);
  assert.match(explainAuthError({ error: { message: "CONFIGURATION_NOT_FOUND" } }, cfg).message, /Authentication n'est pas activé|deux projets/);
  assert.match(explainAuthError({ error: { message: "OPERATION_NOT_ALLOWED" } }, cfg).message, /e-mail et mot de passe/);
  assert.match(explainAuthError({ error: { message: "WEIRD_THING" } }, cfg).message, /WEIRD_THING/);
  // à la connexion : la page dit exactement quoi corriger
  await assert.rejects(signIn(firebaseConfig({ ...env, FIREBASE_API_KEY: "REMPLACE_PAR_TON_API_KEY" }), "a@b.fr", "x", async () => { throw new Error("pas d'appel"); }), /n'est pas rempli/);
  await assert.rejects(signIn(cfg, "a@b.fr", "x", async () => new Response(JSON.stringify(referer), { status: 403 })), /SABLIER_REFERER/);
  await assert.rejects(signIn(cfg, "a@b.fr", "x", async () => { throw new TypeError("fetch failed"); }), /injoignable/);
  // page /verification
  const good = await selfCheck({ ...env, OAUTH_KV: {} }, "https://c.example", async () => new Response(JSON.stringify({ error: { message: "INVALID_LOGIN_CREDENTIALS" } }), { status: 400 }));
  assert.ok(good.every((c) => c.ok), JSON.stringify(good));
  const bad = await selfCheck({ ...env }, "https://c.example", async () => new Response(JSON.stringify(referer), { status: 403 }));
  assert.deepEqual(bad.filter((c) => !c.ok).map((c) => c.label), ["Stockage des connexions (KV OAUTH_KV)", "Connexion à Firebase Authentication"]);
  const tpl = await selfCheck({ FIREBASE_API_KEY: "REMPLACE_PAR_TON_API_KEY", FIREBASE_PROJECT_ID: "x", OAUTH_KV: {} }, "https://c.example");
  assert.equal(tpl[0].ok, false);
});

// ---------------------------------------------------------------- heures
test("heures locales (Europe/Paris, hiver et été)", () => {
  assert.equal(fmtTime(NOW, TZ), "14:00");
  assert.equal(todayAt(NOW, "15:30", TZ), Date.UTC(2026, 11, 3, 14, 30));
  assert.equal(todayAt(Date.UTC(2026, 6, 1, 10), "15:30", TZ), Date.UTC(2026, 6, 1, 13, 30));
  assert.equal(todayAt(NOW, "17h", TZ), Date.UTC(2026, 11, 3, 16, 0));
  assert.equal(nextAt(NOW, "09:00", TZ), Date.UTC(2026, 11, 4, 8, 0), "heure passée : demain");
  assert.equal(todayAt(NOW, "25:00", TZ), null);
});

// ---------------------------------------------------------------- outils
test("voir_sablier sur un compte vide, puis ajouter des tâches (création du document)", async () => {
  const st = memStore();
  assert.match(await call(st, "voir_sablier", {}), /Il est 14:00/);
  const out = await call(st, "ajouter_taches", { taches: [{ titre: "Emails", duree: 15 }, { titre: "Rapport", duree: "1h30" }, { titre: "Girafe", duree: "19:42" }] });
  assert.match(out, /3 tâches ajoutées/);
  assert.match(out, /1\. 📧 Emails — id \S+ — prévu 15:00/);
  assert.match(out, /prévu 01:30:00/);
  assert.match(out, /prévu 19:42/);
  assert.match(out, /🦒 Girafe/);
  assert.deepEqual(titles(st), ["Emails", "Rapport", "Girafe"]);
  assert.equal(state(st).writer, "claude-connecteur");
  assert.equal(state(st).updatedAtMs, NOW);
  assert.match(out, /fin estimée 16:04/);
});
test("ajouter : au début, après une tâche (ordre conservé), dans une nouvelle liste sans changer la liste ouverte", async () => {
  const st = memStore();
  await call(st, "ajouter_taches", { taches: [{ titre: "A" }, { titre: "B" }, { titre: "C" }] });
  await call(st, "ajouter_taches", { position: "apres", apres: "A", taches: [{ titre: "X" }, { titre: "Y" }] });
  assert.deepEqual(titles(st), ["A", "X", "Y", "B", "C"]);
  await call(st, "ajouter_taches", { position: "debut", taches: [{ titre: "P" }, { titre: "Q" }] });
  assert.deepEqual(titles(st), ["P", "Q", "A", "X", "Y", "B", "C"]);
  await call(st, "ajouter_taches", { liste: "Cuisine", creer_liste: true, taches: [{ titre: "Cuire" }] });
  const s = state(st);
  assert.deepEqual(s.lists.map((l) => l.name), ["Ma liste", "Cuisine"]);
  assert.equal(s.currentListId, "main", "la liste ouverte ne change pas");
  await assert.rejects(call(st, "ajouter_taches", { liste: "Inconnue", taches: [{ titre: "Z" }] }), /introuvable/);
  await assert.rejects(call(st, "ajouter_taches", { taches: [{ titre: "Z", duree: "abc" }] }), /non reconnue/);
});
test("références : identifiant, position, titre approché, ambiguïté", async () => {
  const st = memStore();
  await call(st, "ajouter_taches", { taches: [{ titre: "Appeler la banque" }, { titre: "Appeler maman" }, { titre: "Courses" }] });
  const id = state(st).lists[0].tasks[2].id;
  await call(st, "modifier_tache", { tache: id, duree: 45 });
  await call(st, "modifier_tache", { tache: "2", titre: "Appeler Mamie" });
  await call(st, "modifier_tache", { tache: "courses", emoji: "🥕" });
  const t = state(st).lists[0].tasks;
  assert.deepEqual([t[1].title, t[2].minutes, t[2].emoji], ["Appeler Mamie", 45, "🥕"]);
  await assert.rejects(call(st, "modifier_tache", { tache: "Appeler", duree: 5 }), /Plusieurs tâches/);
  await assert.rejects(call(st, "modifier_tache", { tache: "9", duree: 5 }), /Pas de tâche n° 9/);
});
test("minuteur, terminer, passer, régler, et action sur une tâche", async () => {
  const st = memStore();
  await call(st, "ajouter_taches", { taches: [{ titre: "A", duree: 10 }, { titre: "B", duree: 20 }, { titre: "C", duree: 5 }] });
  let out = await call(st, "minuteur", { action: "demarrer" });
  assert.match(out, /minuteur en marche/);
  assert.match(out, /1\. .* A .*EN COURS/);
  out = await call(st, "minuteur", { action: "ajouter", minutes: 5 }, NOW + 60_000);
  assert.match(out, /reste 14:00/);
  out = await call(st, "minuteur", { action: "regler", temps: "3:30" }, NOW + 60_000);
  assert.match(out, /reste 03:30/);
  out = await call(st, "minuteur", { action: "pause" }, NOW + 120_000);
  assert.match(out, /en pause/);
  assert.match(await call(st, "minuteur", { action: "pause" }, NOW + 130_000), /n'était pas en marche/);
  await call(st, "action_tache", { tache: "C", action: "demarrer" }, NOW + 180_000);
  assert.deepEqual(titles(st), ["C", "A", "B"]);
  await call(st, "minuteur", { action: "terminer" }, NOW + 240_000);
  assert.deepEqual(titles(st), ["A", "B"]);
  assert.equal(state(st).done[0].title, "C");
  await call(st, "minuteur", { action: "passer" }, NOW + 250_000);
  assert.deepEqual(titles(st), ["B", "A"]);
  await call(st, "action_tache", { tache: "A", action: "plus_tard" }, NOW + 260_000);
  assert.match(await call(st, "plus_tard", { action: "voir" }), /A — id/);
  await call(st, "plus_tard", { action: "reactiver", tache: "A" });
  assert.deepEqual(titles(st), ["B", "A"]);
  await call(st, "action_tache", { tache: "B", action: "supprimer" }, NOW + 270_000);
  assert.deepEqual(titles(st), ["A"]);
  assert.match(await call(st, "historique", {}, NOW + 280_000), /C \(Ma liste\) — prévu 05:00, réel 01:00/);
});
test("déplacer : en cours, haut, bas, après, autre liste ; jalons à leur place", async () => {
  const st = memStore();
  await call(st, "ajouter_taches", { taches: ["A", "B", "C", "D"].map((t) => ({ titre: t, duree: 10 })) });
  await call(st, "minuteur", { action: "demarrer" });
  await call(st, "deplacer_tache", { tache: "D", vers: "en_cours" }, NOW + 1000);
  assert.deepEqual(titles(st), ["D", "A", "B", "C"]);
  assert.equal(C.activeTask(state(st), "main").title, "D");
  await call(st, "deplacer_tache", { tache: "C", vers: "haut" });
  assert.deepEqual(titles(st), ["D", "C", "A", "B"]);
  await call(st, "deplacer_tache", { tache: "C", vers: "apres", apres: "B" });
  assert.deepEqual(titles(st), ["D", "A", "B", "C"]);
  await call(st, "heure_de_fin", { heure: "14:30", apres: "B" });
  await call(st, "deplacer_tache", { tache: "A", vers: "descendre" });
  assert.deepEqual(state(st).lists[0].tasks.map((t) => t.title + (t.finishByMs ? "|" : "")), ["D", "B", "A|", "C"]);
  await call(st, "gerer_listes", { action: "creer", nom: "Soir" });
  await call(st, "deplacer_tache", { tache: "C", vers: "liste", liste_cible: "soir" });
  assert.deepEqual(state(st).lists[1].tasks.map((t) => t.title), ["C"]);
});
test("heure de fin voulue : raccourci affiché, retrait, heure invalide", async () => {
  const st = memStore();
  await call(st, "ajouter_taches", { taches: [{ titre: "A", duree: 30 }, { titre: "B", duree: 30 }] });
  let out = await call(st, "heure_de_fin", { heure: "14:40" });
  assert.match(out, /Fin voulue 14:40 après « B »/);
  assert.match(out, /prévu 30:00 \(ajusté 20:00\)/);
  assert.match(out, /⚑ Fin voulue 14:40 — 1 h prévues pour 40 min dispo \(−33 %\)/);
  assert.match(out, /fin voulue 14:40/);
  out = await call(st, "modifier_tache", { tache: "A", finir_avant: "14:15" });
  assert.match(out, /⚑ Fin voulue 14:15/);
  out = await call(st, "heure_de_fin", { retirer: true });
  assert.doesNotMatch(out, /⚑/);
  await assert.rejects(call(st, "heure_de_fin", { heure: "demain" }), /non reconnue/);
});
test("listes et routines : créer, renommer, horaire, lancer « finir à », charger", async () => {
  const st = memStore();
  await call(st, "gerer_listes", { action: "renommer", liste: "Ma liste", nom: "Boulot" });
  assert.equal(state(st).lists[0].name, "Boulot");
  let out = await call(st, "routines", { action: "creer", nom: "Soirée", etapes: [{ titre: "Dîner", duree: 45 }, { titre: "Vaisselle", duree: 15 }], horaire: { mode: "finir", heure: "15:30" } });
  assert.match(out, /finit à 15:30 \(14:30→15:30\)/);
  out = await call(st, "routines", { action: "lancer", routine: "soiree" });
  assert.match(out, /Routine « Soirée » lancée/);
  assert.match(out, /fin voulue 15:30/);
  const s = state(st);
  assert.equal(s.lists.length, 2);
  assert.equal(s.currentListId, s.lists[1].id);
  assert.equal(C.isRunning(s, s.lists[1].id), true);
  await assert.rejects(call(st, "routines", { action: "lancer", routine: "Soirée", quand: "finir_a", heure: "13:00" }), /déjà passée/);
  out = await call(st, "routines", { action: "lancer", routine: "Soirée", quand: "commencer_a", heure: "18:00" });
  assert.match(out, /en pause, à démarrer à l'heure/);
  await call(st, "routines", { action: "charger", routine: "Soirée", liste: "Boulot", mode_chargement: "debut" });
  assert.deepEqual(state(st).lists[0].tasks.map((t) => t.title), ["Dîner", "Vaisselle"]);
  await call(st, "routines", { action: "modifier", routine: "Soirée", horaire: { mode: "aucun" } });
  assert.equal(state(st).routines[0].timing, undefined);
  assert.match(await call(st, "routines", { action: "voir" }), /1\. 🍽️|1\. .* Dîner — 45:00/);
  await assert.rejects(call(st, "gerer_listes", { action: "supprimer", liste: "Inconnue" }), /introuvable/);
});
test("aucune écriture quand rien ne change", async () => {
  const st = memStore();
  await call(st, "ajouter_taches", { taches: [{ titre: "A" }] });
  const w = st.writes;
  assert.match(await call(st, "gerer_listes", { action: "ouvrir", liste: "Ma liste" }), /Déjà ouverte/);
  assert.equal(st.writes, w);
});
test("toutes les définitions d'outils sont valides", () => {
  assert.ok(TOOLS.length >= 10);
  for (const t of TOOLS) {
    assert.match(t.name, /^[a-z_]+$/);
    assert.equal(t.inputSchema.type, "object");
    assert.ok(t.description.length > 30);
  }
});

// ---------------------------------------------------------------- MCP
test("MCP : initialisation, liste d'outils, appel, erreurs", async () => {
  const st = memStore();
  const ctx = { store: st, tz: TZ, now: () => NOW };
  const init = await handleRpc({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t" } } }, ctx);
  assert.equal(init.result.protocolVersion, "2025-06-18");
  assert.ok(init.result.capabilities.tools);
  const future = await handleRpc({ jsonrpc: "2.0", id: 2, method: "initialize", params: { protocolVersion: "2099-01-01" } }, ctx);
  assert.equal(future.result.protocolVersion, "2025-11-25");
  assert.equal(await handleRpc({ jsonrpc: "2.0", method: "notifications/initialized" }, ctx), null);
  const list = await handleRpc({ jsonrpc: "2.0", id: 3, method: "tools/list" }, ctx);
  assert.equal(list.result.tools.length, ALL_TOOLS.length);
  assert.ok(ALL_TOOLS.some((t) => t.name === "write_day"));
  const r = await handleRpc({ jsonrpc: "2.0", id: 4, method: "tools/call", params: { name: "ajouter_taches", arguments: { taches: [{ titre: "A" }] } } }, ctx);
  assert.equal(r.result.isError, false);
  assert.match(r.result.content[0].text, /Tâche ajoutée/);
  const bad = await handleRpc({ jsonrpc: "2.0", id: 5, method: "tools/call", params: { name: "voir_liste", arguments: { liste: "Nope" } } }, ctx);
  assert.equal(bad.result.isError, true);
  assert.match(bad.result.content[0].text, /introuvable/);
  assert.equal((await handleRpc({ jsonrpc: "2.0", id: 6, method: "nope" }, ctx)).error.code, -32601);
  // HTTP
  const res = await handleMcpHttp(new Request("https://x/mcp", { method: "POST", body: JSON.stringify([{ jsonrpc: "2.0", id: 7, method: "ping" }, { jsonrpc: "2.0", method: "notifications/x" }]) }), ctx);
  assert.deepEqual(await res.json(), [{ jsonrpc: "2.0", id: 7, result: {} }]);
  assert.equal((await handleMcpHttp(new Request("https://x/mcp", { method: "POST", body: JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) }), ctx)).status, 202);
  assert.equal((await handleMcpHttp(new Request("https://x/mcp"), ctx)).status, 405);
});

// ---------------------------------------------------------------- journées (spécification « Sablier MCP »)
const day = (store, name, args, now = NOW) => runDayTool(name, args, store, { now, tz: TZ });
const T = (title, min, extra = {}) => ({ title, duration_sec: min * 60, ...extra });
const TODAY = "2026-12-03", TOMORROW = "2026-12-04", YESTERDAY = "2026-12-02";
function withRoutine() {
  let s = C.createState();
  const steps = [{ title: "Téléphone", minutes: 2 }, { title: "Douche", minutes: 20 }];
  for (let i = 3; i <= 50; i++) steps.push({ title: `Étape ${i}`, minutes: 1 });
  s = C.createRoutine(s, "Journée de travail", steps);
  return memStore(s);
}
test("journées 1 — lire les routines", async () => {
  const st = withRoutine();
  const r = await day(st, "list_routines", {});
  assert.equal(r.routines[0].name, "Journée de travail");
  assert.equal(r.routines[0].steps_count, 50);
  assert.equal(r.routines[0].schedule_mode, "none");
  const g = await day(st, "get_routine", { routine_id: r.routines[0].id });
  const douche = g.steps.find((x) => x.id === "douche");
  assert.deepEqual([douche.title, douche.duration_sec, douche.order], ["Douche", 1200, 2]);
  assert.equal((await day(st, "get_routine", { routine_id: "journee de travail" })).steps.length, 50);
  await assert.rejects(day(st, "get_routine", { routine_id: "nope" }), (e) => e.code === "not_found");
});
test("journées 2 — écrire la nuit : liste datée, ordre, notes, sources", async () => {
  const st = withRoutine();
  const r = await day(st, "write_day", { date: TOMORROW, mode: "replace", schedule_mode: "start_at", schedule_time: "07:30", tasks: [
    T("Téléphone", 2, { icon: "📱", source: { kind: "routine", ref: "telephone" } }),
    T("Nettoyer la cage d'Alvin (hebdo)", 20, { icon: "🐰", source: { kind: "clickup", ref: "86bzdxq60" } }),
    T("Finir TIGER", 106, { icon: "🎬", notes: "https://festival.example/tiger mdp chat42", source: { kind: "cinepride", ref: "TIGER" }, planned_start: "20:30" }),
  ] });
  assert.equal(r.ok, true);
  assert.equal(r.created, true);
  assert.equal(r.created_ids.length, 3);
  assert.equal(r.total_duration_sec, 128 * 60);
  assert.equal(r.estimated_end, "09:38");
  const s = state(st);
  const l = s.lists.find((x) => x.date === TOMORROW);
  assert.equal(l.name, "Ven. 4 déc.");
  assert.equal(s.currentListId, "main", "demain : la liste ouverte ne change pas");
  assert.deepEqual(l.tasks.map((t) => t.title), ["Téléphone", "Nettoyer la cage d'Alvin (hebdo)", "Finir TIGER"]);
  assert.equal(l.tasks[2].notes, "https://festival.example/tiger mdp chat42");
  assert.deepEqual(l.tasks[1].source, { kind: "clickup", ref: "86bzdxq60" });
  assert.equal(l.tasks[2].plannedStart, "20:30");
  assert.equal(l.tasks[0].createdBy, "claude");
  assert.equal(s.writer, "claude-connecteur");
  const g = await day(st, "get_day", { date: TOMORROW });
  assert.deepEqual([g.schedule_mode, g.schedule_time, g.written_by], ["start_at", "07:30", "claude"]);
  assert.deepEqual(g.tasks.map((t) => [t.order, t.status, t.duration_sec]), [[1, "todo", 120], [2, "todo", 1200], [3, "todo", 6360]]);
  assert.equal(await day(st, "get_day", { date: "2026-12-20" }), null);
  // aujourd'hui : la journée devient la liste ouverte
  await day(st, "write_day", { date: TODAY, mode: "replace", tasks: [T("A", 10)] });
  assert.equal(state(st).currentListId, state(st).lists.find((x) => x.date === TODAY).id);
});
test("journées 3 — rejouer : aucun doublon, request_id", async () => {
  const st = withRoutine();
  const args = { date: TOMORROW, mode: "replace", tasks: [T("A", 10), T("B", 20)] };
  const a = await day(st, "write_day", args);
  const w = st.writes;
  const b = await day(st, "write_day", args);
  assert.deepEqual(b.created_ids, a.created_ids);
  assert.equal(b.unchanged, true);
  assert.equal(st.writes, w, "rien d'écrit");
  assert.equal(state(st).lists.filter((l) => l.date === TOMORROW).length, 1);
  assert.equal(state(st).lists.find((l) => l.date === TOMORROW).tasks.length, 2);
  const add = { date: TOMORROW, tasks: [T("C", 5)], request_id: "req-1" };
  const c1 = await day(st, "add_tasks", add);
  const c2 = await day(st, "add_tasks", add);
  assert.equal(c2.replayed, true);
  assert.deepEqual(c2.created_ids, c1.created_ids);
  assert.equal(state(st).lists.find((l) => l.date === TOMORROW).tasks.length, 3);
});
test("journées 4 — protéger le fait : day_started, replace_pending garde fait et supprimé", async () => {
  const st = withRoutine();
  const w = await day(st, "write_day", { date: TODAY, mode: "replace", tasks: ["A", "B", "C", "D", "E", "F"].map((x) => T(x, 10, { source: { kind: "clickup", ref: "cu-" + x } })) });
  // Florine coche 3 tâches et en supprime 1 dans l'appli
  let s = state(st);
  const L = s.lists.find((l) => l.date === TODAY).id;
  s = C.startTask(s, L, null, NOW);
  for (let k = 0; k < 3; k++) s = C.completeTask(s, L, NOW + (k + 1) * 600000);
  s = C.deleteTask(s, C.getList(s, L).tasks[1].id, NOW + 1900000); // E
  st.doc = JSON.parse(JSON.stringify(C.stamp(s, NOW + 1900000, "tel")));
  await assert.rejects(day(st, "write_day", { date: TODAY, mode: "replace", tasks: [T("X", 5)] }, NOW + 2000000),
    (e) => e.code === "day_started" && e.extra.current.tasks.length === 6);
  const running = C.getList(state(st), L).tasks[0]; // D, en cours depuis la fin de C
  const r = await day(st, "write_day", { date: TODAY, mode: "replace_pending", tasks: [T("Nouvelle", 15)] }, NOW + 2000000);
  assert.ok(r.warnings && r.warnings[0].includes("entamée"), "tâche en cours gardée");
  const g = await day(st, "get_day", { date: TODAY }, NOW + 2000000);
  assert.deepEqual(g.tasks.filter((t) => t.status === "todo").map((t) => t.title), [running.title, "Nouvelle"]);
  assert.deepEqual(g.tasks.filter((t) => t.status === "done").map((t) => t.title).sort(), ["A", "B", "C"]);
  assert.deepEqual(g.tasks.filter((t) => t.status === "deleted").map((t) => [t.title, t.deleted_how]), [["E", "delete"]]);
  assert.deepEqual(w.created_ids.slice(0, 3), g.tasks.filter((t) => t.status === "done").map((t) => t.id).sort((x, y) => w.created_ids.indexOf(x) - w.created_ids.indexOf(y)));
  // garder une tâche existante par son id (temps passé conservé), et la modifier
  const r2 = await day(st, "write_day", { date: TODAY, mode: "replace_pending", tasks: [{ id: running.id, notes: "garde" }, T("Autre", 5)] }, NOW + 2100000);
  assert.equal(r2.warnings, undefined);
  const kept = C.getList(state(st), L).tasks[0];
  assert.equal(kept.id, running.id);
  assert.equal(kept.notes, "garde");
  assert.ok(C.elapsedSec(state(st), kept.id, NOW + 2100000) > 0);
  await assert.rejects(day(st, "write_day", { date: TODAY, mode: "replace_pending", tasks: [{ id: "inconnu" }] }), (e) => e.code === "not_found");
});
test("journées 5 — historique : faites et supprimées avec leur source", async () => {
  const st = withRoutine();
  await day(st, "write_day", { date: YESTERDAY, mode: "replace", tasks: [T("Aspirateur", 20, { source: { kind: "clickup", ref: "86bzdxqpu" } }), T("Film", 90, { notes: "mdp secret", source: { kind: "cinepride", ref: "MASC" } }), T("Reste", 5)] }, NOW - 86400000);
  let s = state(st);
  const L = s.lists.find((l) => l.date === YESTERDAY).id;
  s = C.completeTask(s, L, NOW - 80000000, C.getList(s, L).tasks[0].id);
  s = C.moveToLater(s, C.getList(s, L).tasks[0].id, NOW - 79000000);
  st.doc = JSON.parse(JSON.stringify(s));
  const h = await day(st, "get_history", { from: YESTERDAY, to: YESTERDAY });
  assert.deepEqual(h.tasks.map((t) => [t.title, t.status, t.source && t.source.ref]), [["Reste", "todo", undefined], ["Aspirateur", "done", "86bzdxqpu"], ["Film", "deleted", "MASC"]]);
  assert.equal(h.tasks.find((t) => t.title === "Film").deleted_how, "later");
  assert.ok(h.tasks.every((t) => !("notes" in t)), "pas de notes (mots de passe) dans l'historique");
  assert.equal((await day(st, "get_history", { from: YESTERDAY, to: TODAY, status: "done" })).count, 1);
  await assert.rejects(day(st, "get_history", { from: "2026-10-01", to: TODAY }), (e) => e.code === "invalid_input" && /31 jours/.test(e.message));
});
test("journées 6 — conflit : modifiée dans l'appli depuis la lecture", async () => {
  const st = withRoutine();
  await day(st, "write_day", { date: TOMORROW, mode: "replace", tasks: [T("A", 10), T("B", 10)] });
  const g = await day(st, "get_day", { date: TOMORROW });
  assert.ok(g.updated_at.endsWith("+01:00"));
  // Florine renomme une tâche dans l'appli
  let s = state(st);
  const L = s.lists.find((l) => l.date === TOMORROW);
  s = C.stampLists(s, C.updateTask(s, L.tasks[1].id, { title: "B modifiée" }), NOW + 60000);
  st.doc = JSON.parse(JSON.stringify(s));
  await assert.rejects(day(st, "write_day", { date: TOMORROW, mode: "replace", tasks: [T("C", 10)], if_updated_at: g.updated_at }, NOW + 120000),
    (e) => e.code === "conflict" && e.extra.current.tasks[1].title === "B modifiée");
  const g2 = await day(st, "get_day", { date: TOMORROW }, NOW + 120000);
  const ok = await day(st, "write_day", { date: TOMORROW, mode: "replace", tasks: [T("C", 10)], if_updated_at: g2.updated_at }, NOW + 120000);
  assert.equal(ok.ok, true);
});
test("journées — validations, heure de fin, ajout après, nettoyage des journées passées vides", async () => {
  const st = withRoutine();
  const bad = async (args, re) => assert.rejects(day(st, "write_day", { date: TOMORROW, mode: "replace", tasks: [T("A", 1)], ...args }), (e) => e.code === "invalid_input" && re.test(e.message));
  await bad({ date: "04/12/2026" }, /YYYY-MM-DD/);
  await bad({ mode: "ajouter" }, /mode/);
  await bad({ tasks: [{ title: "A", duration_sec: 0 }] }, /duration_sec/);
  await bad({ tasks: [{ title: "x".repeat(121), duration_sec: 60 }] }, /120/);
  await bad({ tasks: [{ title: "A", duration_sec: 60, notes: "x".repeat(1001) }] }, /1000/);
  await bad({ tasks: [{ title: "A", duration_sec: 60, source: { kind: "gmail" } }] }, /source/);
  await bad({ tasks: Array.from({ length: 151 }, () => T("A", 1)) }, /150/);
  await bad({ schedule_mode: "end_at" }, /schedule_time/);
  const r = await day(st, "write_day", { date: TODAY, mode: "replace", schedule_mode: "end_at", schedule_time: "15:00", tasks: [T("A", 60), T("B", 60)] });
  const l = state(st).lists.find((x) => x.date === TODAY);
  assert.equal(l.finishByMs, Date.UTC(2026, 11, 3, 14, 0));
  assert.equal(r.estimated_end, "15:00", "raccourci pour finir à l'heure");
  const add = await day(st, "add_tasks", { date: TODAY, after_task_id: l.tasks[0].id, tasks: [T("X", 5), T("Y", 5)] });
  assert.deepEqual(state(st).lists.find((x) => x.date === TODAY).tasks.map((t) => t.title), ["A", "X", "Y", "B"]);
  assert.equal(add.created_ids.length, 2);
  await assert.rejects(day(st, "add_tasks", { date: TODAY, after_task_id: "zz", tasks: [T("Z", 5)] }), (e) => e.code === "not_found");
  // une journée passée vide disparaît quand une nouvelle journée est écrite
  let s = state(st);
  s = { ...s, lists: [...s.lists, { id: "jold", name: "Lun.", date: "2026-11-30", tasks: [], active: null, alertedTaskId: null }] };
  st.doc = JSON.parse(JSON.stringify(s));
  await day(st, "write_day", { date: TOMORROW, mode: "replace", tasks: [T("A", 1)] });
  assert.equal(state(st).lists.some((x) => x.id === "jold"), false);
});
test("MCP — outils « journée » en JSON, erreurs avec code", async () => {
  const st = withRoutine();
  const ctx = { store: st, tz: TZ, now: () => NOW };
  const r = await handleRpc({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "list_routines", arguments: {} } }, ctx);
  assert.equal(JSON.parse(r.result.content[0].text).routines[0].steps_count, 50);
  const e = await handleRpc({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "write_day", arguments: { date: "x", mode: "replace", tasks: [] } } }, ctx);
  assert.equal(e.result.isError, true);
  assert.equal(JSON.parse(e.result.content[0].text).error.code, "invalid_input");
  const n = await handleRpc({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "get_day", arguments: { date: "2026-12-25" } } }, ctx);
  assert.equal(n.result.content[0].text, "null");
});

test("écritures datées après la version lue, même si un appareil avait l'horloge en avance", async () => {
  const ahead = NOW + 10 * 60000;
  const store = memStore({ ...C.createState(), updatedAtMs: ahead, writer: "pc" });
  const r = await day(store, "add_tasks", { date: TODAY, tasks: [T("A", 10)] });
  assert.ok(store.doc.updatedAtMs > ahead, "jour : " + (store.doc.updatedAtMs - ahead));
  const list = store.doc.lists.find((l) => l.id === r.list_id);
  assert.equal(list.updatedAtMs, store.doc.updatedAtMs);
  const before = store.doc.updatedAtMs;
  const ctx = { store, now: () => NOW, tz: TZ };
  await handleRpc({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "ajouter_taches", arguments: { taches: [{ titre: "B" }] } } }, ctx);
  assert.ok(store.doc.updatedAtMs > before, "outil général aussi");
});

test("planned_start = rendez-vous : les tâches d'avant sont raccourcies pour qu'il commence à l'heure", async () => {
  const store = memStore(C.createState());
  await day(store, "write_day", { date: TODAY, mode: "replace", tasks: [T("Mails", 60), T("Ménage", 60), T("Kiné", 30, { planned_start: "15:30" }), T("Film", 90)] });
  const d = await day(store, "get_day", { date: TODAY });
  const todo = d.tasks.filter((t) => t.status === "todo");
  assert.deepEqual(todo.map((t) => [t.title, t.eta_start, t.eta_end]), [["Mails", "14:00", "14:45"], ["Ménage", "14:45", "15:30"], ["Kiné", "15:30", "16:00"], ["Film", "16:00", "17:30"]]);
  // avec de la marge : le rendez-vous reste à son heure, rien n'est allongé
  await day(store, "write_day", { date: TODAY, mode: "replace", tasks: [T("Mails", 15), T("Kiné", 30, { planned_start: "15:30" })] });
  const d2 = await day(store, "get_day", { date: TODAY });
  assert.deepEqual(d2.tasks.filter((t) => t.status === "todo").map((t) => [t.eta_start, t.eta_end]), [["14:00", "14:15"], ["15:30", "16:00"]]);
  // journée de demain : l'heure vaut pour ce jour-là
  await day(store, "write_day", { date: TOMORROW, mode: "replace", tasks: [T("A", 30), T("Rdv", 30, { planned_start: "09:00" })] });
  const l = C.normalizeState(store.doc).lists.find((x) => x.date === TOMORROW);
  assert.equal(l.tasks[1].plannedStartMs, Date.UTC(2026, 11, 4, 8, 0, 0));
});

test("emojis des routines : repris sur les tâches du planificateur et des outils (même titre ou étape citée)", async () => {
  const s0 = C.createRoutine(C.createState(), "Matin", [{ title: "Douche", emoji: "🫧", minutes: 10 }, { title: "Nettoyer la cage d'Alvin", emoji: "🐰", minutes: 20 }]);
  const st = memStore(s0);
  await day(st, "write_day", { date: TOMORROW, mode: "replace", tasks: [
    T("douche", 10, { icon: "🚿" }),
    T("Nettoyer la cage d'Alvin (hebdo)", 20),
    T("Se laver", 10, { source: { kind: "routine", ref: "douche" } }),
    T("Répondre aux emails", 15),
    T("Film", 90, { icon: "🎬" }),
  ] });
  const l = state(st).lists.find((x) => x.date === TOMORROW);
  assert.deepEqual(l.tasks.map((t) => t.emoji), ["🫧", "🐰", "🫧", "📧", "🎬"]);
  await call(st, "ajouter_taches", { taches: [{ titre: "Douche" }] });
  assert.equal(state(st).lists[0].tasks.at(-1).emoji, "🫧");
});

// ---------------------------------------------------------------- dépôt public
// GitHub (et d'autres scanners) signalent tout texte de la forme d'une clé Google : AIza + 35 caractères.
// Aucune fausse clé de test ne doit avoir cette forme ; la vraie reste dans wrangler.jsonc, jamais commité.
test("dépôt : aucun texte en forme de clé Google (alerte « secret » de GitHub)", () => {
  const root = new URL("../../", import.meta.url);
  const skip = /(^|\/)(node_modules|\.git|build|\.gradle|\.wrangler)(\/|$)|^android\/app\/src\/main\/assets\/public\/|^connector\/wrangler\.jsonc$/;
  const text = /\.(m?js|jsonc?|html|css|md|rules|webmanifest|toml|ya?ml|xml|gradle|properties|txt)$/;
  const shape = new RegExp("AI" + "za[0-9A-Za-z_-]{35}");
  const hits = [];
  const walk = (rel) => {
    for (const e of fs.readdirSync(new URL(rel || ".", root), { withFileTypes: true })) {
      const p = rel + e.name + (e.isDirectory() ? "/" : "");
      if (skip.test(p)) continue;
      if (e.isDirectory()) walk(p);
      else if (text.test(e.name)) fs.readFileSync(new URL(p, root), "utf8").split("\n").forEach((line, i) => { if (shape.test(line)) hits.push(`${p}:${i + 1}`); });
    }
  };
  walk("");
  assert.deepEqual(hits, []);
});

// ---------------------------------------------------------------- liseuse (plugin KOReader)
function memKv() {
  const m = new Map();
  return { m, async get(k) { return m.has(k) ? m.get(k) : null; }, async put(k, v) { m.set(k, v); }, async delete(k) { m.delete(k); } };
}
function koboSetup(initial) {
  const kv = memKv(), store = memStore(initial);
  let now = NOW;
  const deps = {
    kv, tz: TZ, now: () => now,
    signIn: async (email, password) => { if (password !== "bon") throw new FirebaseError("AUTH", "E-mail ou mot de passe incorrect."); return { uid: "u1", email, refreshToken: "R1" }; },
    storeFor: (acc) => { assert.equal(acc.uid, "u1"); return store; },
  };
  const req = (path, { method = "GET", body, key, form } = {}) => {
    const headers = {};
    if (key) headers.Authorization = "Bearer " + key;
    let b;
    if (form) { b = new URLSearchParams(form); headers["Content-Type"] = "application/x-www-form-urlencoded"; }
    else if (body) { b = JSON.stringify(body); headers["Content-Type"] = "application/json"; }
    return handleKobo(new Request("https://c.example" + path, { method, headers, body: b }), deps);
  };
  return { kv, store, req, tick: (ms) => { now += ms; } };
}
async function koboPaired(initial) {
  const k = koboSetup(initial);
  const { code, secret } = await (await k.req("/kobo/api/appairer", { method: "POST" })).json();
  await k.req("/kobo", { method: "POST", form: { code, email: "a@b.fr", password: "bon" } });
  const { key } = await (await k.req("/kobo/api/appairer/attendre", { method: "POST", body: { code, secret } })).json();
  return { ...k, key };
}

test("liseuse : appairage par code (mauvais mot de passe, attente, clé donnée une seule fois, oubli)", async () => {
  const k = koboSetup();
  assert.equal(await k.req("/autre"), null, "les autres adresses ne sont pas pour la liseuse");
  const start = await (await k.req("/kobo/api/appairer", { method: "POST" })).json();
  assert.match(start.code, /^\d{6}$/);
  assert.equal(start.url, "https://c.example/kobo");
  const wait = () => k.req("/kobo/api/appairer/attendre", { method: "POST", body: { code: start.code, secret: start.secret } }).then((r) => r.json());
  assert.deepEqual(await wait(), { pending: true });
  assert.equal((await k.req("/kobo/api/appairer/attendre", { method: "POST", body: { code: start.code, secret: "faux" } })).status, 404, "le secret du plugin est exigé");
  const page = await k.req("/kobo?code=" + start.code);
  assert.match(await page.text(), new RegExp(`value="${start.code}"`));
  const refused = await k.req("/kobo", { method: "POST", form: { code: start.code, email: "a@b.fr", password: "faux" } });
  assert.match(await refused.text(), /mot de passe incorrect/);
  assert.match(await (await k.req("/kobo", { method: "POST", form: { code: "000000", email: "a@b.fr", password: "bon" } })).text(), /Code inconnu ou expiré/);
  assert.match(await (await k.req("/kobo", { method: "POST", form: { code: start.code.slice(0, 3) + " " + start.code.slice(3), email: "a@b.fr", password: "bon" } })).text(), /Liseuse connectée/, "le code peut être tapé avec une espace");
  const { key } = await wait();
  assert.match(key, /^[0-9a-f]{48}$/);
  assert.equal((await k.req("/kobo/api/appairer/attendre", { method: "POST", body: { code: start.code, secret: start.secret } })).status, 404, "clé donnée une seule fois");
  assert.ok(![...k.kv.m.values()].some((v) => v.includes(key)), "seule l'empreinte de la clé est gardée");
  assert.ok(![...k.kv.m.values()].some((v) => v.includes("bon")), "le mot de passe n'est pas gardé");
  assert.equal((await k.req("/kobo/api/etat", { key })).status, 200);
  assert.equal((await k.req("/kobo/api/etat", { key: "autre" })).status, 401);
  assert.equal((await k.req("/kobo/api/etat")).status, 401);
  await k.req("/kobo/api/oublier", { method: "POST", key });
  assert.equal((await k.req("/kobo/api/etat", { key })).status, 401, "liseuse oubliée");
});

test("liseuse : état prêt à afficher, actions (basculer, terminer, passer, ajouter, ouvrir), écritures datées « kobo »", async () => {
  let s = C.createState();
  for (const [t, m] of [["Mails", 20], ["Rapport", 30], ["Appel", 10]]) s = C.addTask(s, "main", { title: t, minutes: m });
  s = C.createList(s, "Maison");
  s = C.addTask(s, s.lists[1].id, { title: "Linge", minutes: 15 });
  s = C.setCurrentList(s, "main");
  const k = await koboPaired(s);
  const act = (action, extra = {}) => k.req("/kobo/api/action", { method: "POST", key: k.key, body: { action, list_id: "main", ...extra } }).then((r) => r.json());
  let v = await (await k.req("/kobo/api/etat", { key: k.key })).json();
  assert.equal(v.now, "14:00");
  assert.equal(typeof v.server_ms, "number", "temps passé dans le connecteur, pour le chronomètre de la liseuse");
  assert.deepEqual(v.lists.map((l) => [l.name, l.open]), [["Ma liste", true], ["Maison", false]]);
  assert.equal(v.lists[0].active, null);
  assert.deepEqual(v.lists[0].queue.map((t) => [t.title, t.start, t.end]), [["Mails", "14:00", "14:20"], ["Rapport", "14:20", "14:50"], ["Appel", "14:50", "15:00"]]);
  v = await act("basculer");
  assert.equal(v.changed, true);
  assert.deepEqual([v.lists[0].running, v.lists[0].active.title, v.lists[0].active.end], [true, "Mails", "14:20"]);
  assert.deepEqual(v.lists[0].queue.map((t) => t.title), ["Rapport", "Appel"]);
  k.tick(5 * 60000);
  v = await act("basculer"); // pause
  assert.deepEqual([v.lists[0].running, v.lists[0].active.remaining_sec], [false, 15 * 60]);
  v = await act("terminer");
  assert.deepEqual([v.lists[0].active.title, v.lists[0].running], ["Rapport", false]);
  v = await act("passer");
  assert.deepEqual(v.lists[0].active.title, "Appel");
  v = await act("ajouter", { title: "Courses 25m" });
  assert.deepEqual(v.lists[0].queue.map((t) => [t.title, t.minutes]).at(-1), ["Courses", 25]);
  v = await act("ouvrir", { list_id: v.lists[1].id });
  assert.deepEqual(v.lists.map((l) => l.open), [false, true]);
  const st = C.normalizeState(k.store.doc);
  assert.equal(st.writer, "kobo");
  assert.deepEqual(st.done.map((d) => d.title), ["Mails"]);
  // rien à faire : pas d'écriture
  const writes = k.store.writes;
  v = await act("terminer", { list_id: st.lists[1].id }); // « Maison » n'a pas de tâche en cours
  assert.equal(v.changed, false);
  assert.equal(k.store.writes, writes);
  assert.equal((await k.req("/kobo/api/action", { method: "POST", key: k.key, body: { action: "supprimer" } })).status, 400);
});

test("liseuse : réponse avant la fin de l'écriture (waitUntil), sans écraser une modification faite entre-temps", async () => {
  let s = C.createState();
  for (const t of ["Mails", "Rapport"]) s = C.addTask(s, "main", { title: t, minutes: 10 });
  const k = await koboPaired(s);
  const pending = [];
  const kv = k.kv;
  const deps = { kv, tz: TZ, now: () => NOW, signIn: async () => ({}), storeFor: () => k.store, waitUntil: (p) => pending.push(p) };
  const post = (body) => handleKobo(new Request("https://c.example/kobo/api/action", { method: "POST", headers: { Authorization: "Bearer " + k.key, "Content-Type": "application/json" }, body: JSON.stringify(body) }), deps).then((r) => r.json());
  const v = await post({ action: "basculer", list_id: "main" });
  assert.deepEqual([v.changed, v.lists[0].running, v.lists[0].active.title], [true, true, "Mails"], "la réponse montre déjà le résultat");
  assert.equal(pending.length, 1, "l'écriture continue après la réponse");
  // modification faite ailleurs avant que l'écriture n'ait lieu : gardée
  k.store.doc = C.commitStamp(state(k.store), C.addTask(state(k.store), "main", { title: "Ajout téléphone" }), NOW, "tel");
  await Promise.all(pending);
  const after = state(k.store);
  assert.deepEqual([C.isRunning(after, "main"), titles(k.store)], [true, ["Mails", "Rapport", "Ajout téléphone"]]);
  // rien à faire (« ajouter » sans titre) : pas d'écriture programmée
  const n = pending.length;
  const none = await post({ action: "ajouter", list_id: "main", title: "  " });
  assert.deepEqual([none.changed, pending.length], [false, n]);
});

// Firestore lent (~3 s avec un gros document) : l'écriture n'est faite que quand le test le dit.
async function koboSlow(tasks, now = () => NOW) {
  let s = C.createState();
  for (const t of tasks) s = C.addTask(s, "main", { title: t, minutes: 10 });
  s = C.startTask(s, "main", null, NOW);
  const k = await koboPaired(s);
  const waiting = [], background = [];
  let sleeps = 0;
  const flush = async () => { while (waiting.length) await waiting.shift()(); };
  const slow = {
    read: () => k.store.read(),
    update: (fn) => new Promise((resolve, reject) => waiting.push(() => k.store.update(fn).then(resolve, reject))),
  };
  const deps = {
    kv: k.kv, tz: TZ, now, signIn: async () => ({}), storeFor: () => slow, waitUntil: (p) => background.push(p),
    sleep: async () => { if (++sleeps % 2 === 0) await flush(); }, // l'écriture arrive pendant l'attente
  };
  const call = (path, body) => handleKobo(new Request("https://c.example" + path, { method: body ? "POST" : "GET", headers: { Authorization: "Bearer " + k.key, "Content-Type": "application/json" }, body: body && JSON.stringify(body) }), deps).then((r) => r.json());
  return {
    k, deps, flush, waiting,
    sleeps: () => sleeps,
    act: (action, extra = {}) => call("/kobo/api/action", { action, list_id: "main", ...extra }),
    state: (apres) => call("/kobo/api/etat" + (apres ? "?apres=" + encodeURIComponent(apres) : "")),
    done: () => C.normalizeState(k.store.doc).done.map((d) => d.title).reverse(),
  };
}
const shown = (v) => v.lists[0].active && v.lists[0].active.title;

test("liseuse : une tâche terminée ne revient pas en haut quand l'écriture précédente n'est pas encore faite", async () => {
  const x = await koboSlow(["A", "B", "C", "D"]);
  let v = await x.act("terminer", { task_id: x.k.store.doc.lists[0].tasks[0].id });
  assert.equal(shown(v), "B");
  assert.ok(v.version, "la réponse dit quelle version attendre");
  // la suite arrive avant la fin de l'écriture : le connecteur l'attend au lieu de répondre avec l'ancien état
  v = await x.act("terminer", { task_id: v.lists[0].active.id, apres: v.version });
  assert.equal(shown(v), "C", "B est terminée : elle ne se réaffiche pas");
  v = await x.state(v.version); // actualiser juste après : pareil
  assert.equal(shown(v), "C");
  await x.flush();
  assert.deepEqual(x.done(), ["A", "B"], "ni plus, ni moins");
});

test("liseuse : rien à attendre, pas d'attente ; une modification faite ailleurs ensuite n'y change rien", async () => {
  const x = await koboSlow(["A", "B"]);
  const v = await x.act("terminer");
  await x.flush();
  x.k.store.doc = C.commitStamp(state(x.k.store), C.addTask(state(x.k.store), "main", { title: "Téléphone" }), NOW + 5, "tel");
  assert.equal(shown(await x.state(v.version)), "B");
  assert.equal(x.sleeps(), 0);
});

test("liseuse : une version venue d'ailleurs ne passe pas pour notre écriture", async () => {
  const x = await koboSlow(["A", "B"]);
  const v = await x.act("terminer");
  x.k.store.doc = C.commitStamp(state(x.k.store), C.addTask(state(x.k.store), "main", { title: "Téléphone" }), NOW + 60000, "tel");
  assert.equal(shown(await x.state(v.version)), "B");
  assert.ok(x.sleeps() > 0);
});

test("liseuse : une action vise la tâche affichée, jamais celle qui a pris sa place", async () => {
  const x = await koboSlow(["A", "B", "C"]);
  const a = x.k.store.doc.lists[0].tasks[0].id;
  // terminée sur le téléphone entre-temps
  x.k.store.doc = C.commitStamp(state(x.k.store), C.completeTask(state(x.k.store), "main", NOW), NOW, "tel");
  for (const action of ["terminer", "passer", "basculer"]) {
    const v = await x.act(action, { task_id: a });
    assert.deepEqual([v.changed, shown(v), v.lists[0].running], [false, "B", true], action);
  }
  await x.flush();
  assert.deepEqual(x.done(), ["A"]);
});

test("liseuse : un seul « Terminer », retour sur l'écran, puis nouvel appui bien plus tard : la tâche suivante n'est pas touchée", async () => {
  const x = await koboSlow(["A", "B", "C"]);
  const a = x.k.store.doc.lists[0].tasks[0].id;
  const v = await x.act("terminer", { task_id: a });
  // retour sur l'écran avant la fin de l'écriture, sans savoir quoi attendre (KOReader relancé) : A est encore là…
  assert.equal(shown(await x.state()), "A");
  await x.flush();
  // … et l'écran reste ainsi jusqu'à l'actualisation : valider A ne termine pas B
  assert.equal(shown(await x.act("terminer", { task_id: a })), "B");
  assert.deepEqual(x.done(), ["A"]);
  assert.equal(shown(await x.state(v.version)), "B", "avec la version à attendre, B tout de suite");
});

test("liseuse : ancien plugin (sans task_id), deux « Terminer » sur le même état : une seule tâche terminée", async () => {
  const x = await koboSlow(["A", "B", "C"]);
  await x.act("terminer");
  await x.act("terminer"); // calculé sur l'état d'avant : c'est encore A
  await x.flush();
  assert.deepEqual(x.done(), ["A"]);
});

test("liseuse : écriture perdue : on n'attend pas sans fin, et la liseuse est prévenue", async () => {
  const x = await koboSlow(["A", "B"]);
  const v = await x.act("terminer");
  x.waiting.length = 0; // jamais écrite
  const again = await x.state(v.version);
  assert.deepEqual([shown(again), again.lost], ["A", true]);
  assert.ok(x.sleeps() < 30);
  assert.equal((await x.state()).lost, undefined);
});

test("liseuse : vue d'une liste en retard sous une heure limite, file limitée à 8 tâches", () => {
  let s = C.createState();
  for (let i = 0; i < 12; i++) s = C.addTask(s, "main", { title: "T" + i, minutes: 10 });
  s = C.setListFinishBy(s, "main", NOW + 30 * 60000);
  s = C.startTask(s, "main", null, NOW);
  const v = koboView(s, NOW, TZ).lists[0];
  assert.equal(v.finish_by, "14:30");
  assert.equal(v.queue.length, 8);
  assert.equal(v.more, 3);
  assert.equal(v.active.title, "T0");
});

// `npm ci` (utilisé par maj.cmd) refuse un package-lock.json qui ne correspond pas à package.json.
test("dépôt : chaque package-lock.json correspond à son package.json (npm ci possible)", () => {
  for (const dir of ["../../", "../"]) {
    const pkg = JSON.parse(fs.readFileSync(new URL(dir + "package.json", import.meta.url), "utf8"));
    const lock = JSON.parse(fs.readFileSync(new URL(dir + "package-lock.json", import.meta.url), "utf8"));
    const root = lock.packages[""] || {};
    for (const k of ["dependencies", "devDependencies"]) assert.deepEqual(root[k] || {}, pkg[k] || {}, `${dir}package-lock.json, ${k}`);
    for (const name of [...Object.keys(pkg.dependencies || {}), ...Object.keys(pkg.devDependencies || {})]) assert.ok(lock.packages["node_modules/" + name], `${dir}package-lock.json : ${name} absent`);
  }
});

// ---------------------------------------------------------------- planning de la semaine (P3)
const B = (start, end, title, kind, extra = {}) => ({ start, end, title, kind, ...extra });
test("semaine 1 — écrire puis lire ; les autres jours et les listes ne bougent pas", async () => {
  const st = withRoutine();
  await day(st, "write_day", { date: TODAY, mode: "replace", tasks: [T("Emails", 10)] });
  const before = state(st);
  const r = await day(st, "write_week", { days: [
    { date: TOMORROW, label: "télétravail", blocks: [B("12:00", "13:00", "Sport", "sport"), B("08:00", "09:30", "Parcours dev", "study", { note: "2 × 45 min" })] },
    { date: TODAY, blocks: [B("19:00", "24:00", "Amis", "outing")] },
  ] });
  assert.deepEqual([r.ok, r.unchanged, r.days_written], [true, false, [TODAY, TOMORROW]]);
  const w = await day(st, "get_week", { date: TODAY });
  assert.deepEqual([w.from, w.to, w.days.length], ["2026-11-30", "2026-12-06", 7]);
  assert.deepEqual(w.days[4], { date: TOMORROW, weekday: "vendredi", label: "télétravail", blocks: [B("08:00", "09:30", "Parcours dev", "study", { note: "2 × 45 min" }), B("12:00", "13:00", "Sport", "sport")] });
  assert.deepEqual(w.days[0].blocks, []);
  const after = state(st);
  assert.deepEqual(after.lists, before.lists);
  assert.equal(after.currentListId, before.currentListId);
  assert.ok(after.updatedAtMs > before.updatedAtMs);
  // un seul jour refait : l'autre reste ; un tableau vide vide le jour
  await day(st, "write_week", { days: [{ date: TOMORROW, blocks: [] }] });
  assert.deepEqual(state(st).agenda.map((d) => d.id), [TODAY]);
  // rejouer à l'identique n'écrit rien
  const n = st.writes;
  assert.equal((await day(st, "write_week", { days: [{ date: TOMORROW, blocks: [] }] })).unchanged, true);
  assert.equal(st.writes, n);
});
test("semaine 2 — blocs refusés avec une explication, rien n'est écrit", async () => {
  const st = withRoutine();
  const bad = async (days, re) => assert.rejects(day(st, "write_week", { days }), (e) => e.code === "invalid_input" && re.test(e.message));
  await bad([], /au moins un jour/);
  await bad([{ date: "demain", blocks: [] }], /YYYY-MM-DD/);
  await bad([{ date: "2026-02-31", blocks: [] }], /YYYY-MM-DD/);
  await bad([{ date: TODAY }], /blocks/);
  await bad([{ date: TODAY, blocks: [] }, { date: TODAY, blocks: [] }], /deux fois/);
  await bad([{ date: "2027-12-01", blocks: [] }], /entre/);
  await bad([{ date: TODAY, blocks: [B("9h", "10:00", "A", "work")] }], /start/);
  await bad([{ date: TODAY, blocks: [B("10:00", "10:00", "A", "work")] }], /après/);
  await bad([{ date: TODAY, blocks: [B("10:00", "11:00", "", "work")] }], /title/);
  await bad([{ date: TODAY, blocks: [B("10:00", "11:00", "x".repeat(61), "work")] }], /title/);
  await bad([{ date: TODAY, blocks: [B("10:00", "11:00", "A", "travail")] }], /kind/);
  await bad([{ date: TODAY, blocks: [B("10:00", "11:00", "A", "work"), B("10:30", "12:00", "B", "work")] }], /chevauche/);
  assert.equal(st.writes, 0);
});

// Entrée déclenche le premier bouton d'envoi du formulaire, dans l'ordre du HTML (30 déc. : c'était « Refuser »).
test("page de connexion — la touche Entrée autorise, elle ne refuse pas", () => {
  const html = loginPage({ details: { clientName: "Claude", redirectHost: "claude.ai", redirectIsLoopback: false }, handle: "h" });
  const decisions = [...html.matchAll(/<button[^>]*name="decision"[^>]*value="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(decisions, ["approve", "deny"]);
});

let failed = 0;
for (const t of tests) {
  try { await t.fn(); console.log("✓", t.name); }
  catch (e) { failed++; console.log("✗", t.name, "\n   →", e.message.split("\n").slice(0, 6).join("\n     ")); }
}
console.log(`\n${tests.length - failed}/${tests.length} tests OK`);
process.exit(failed ? 1 : 0);
