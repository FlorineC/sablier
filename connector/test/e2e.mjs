// Test de bout en bout : le vrai Worker (workerd via « wrangler dev ») avec Firebase simulé.
// Parcours complet d'un client MCP comme Claude : découverte, inscription, connexion, jeton, outils.
import http from "node:http";
import { spawn, execSync } from "node:child_process";
import crypto from "node:crypto";
import assert from "node:assert/strict";
import { fromFields } from "../src/firebase.ts";

const MOCK = 8798, PORT = 8799, BASE = `http://127.0.0.1:${PORT}`;
const REDIRECT = "https://claude.ai/api/mcp/auth_callback";

// ---------------------------------------------------------------- Firebase simulé
const users = { "florine@exemple.fr": { uid: "u-florine", password: "secret123" } };
const docs = new Map(); // uid → fields
const txs = new Map();
const seen = [];
const mock = http.createServer(async (req, res) => {
  let body = "";
  for await (const c of req) body += c;
  const url = new URL(req.url, "http://x");
  const J = (status, data) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(data)); };
  seen.push({ path: url.pathname, referer: req.headers.referer, auth: req.headers.authorization });
  if (url.pathname === "/v1/accounts:signInWithPassword") {
    if (url.searchParams.get("key") !== "AIzaSyTest-000000000000000000000000000") return J(400, { error: { message: "API_KEY_INVALID" } });
    const b = JSON.parse(body), u = users[b.email];
    if (!u || u.password !== b.password) return J(400, { error: { message: "INVALID_LOGIN_CREDENTIALS" } });
    return J(200, { localId: u.uid, email: b.email, idToken: "ID-" + u.uid, refreshToken: "RT-" + u.uid, expiresIn: "3600" });
  }
  if (url.pathname === "/v1/token") {
    const rt = new URLSearchParams(body).get("refresh_token");
    if (!rt || !rt.startsWith("RT-")) return J(400, { error: { message: "INVALID_REFRESH_TOKEN" } });
    return J(200, { id_token: "ID-" + rt.slice(3), refresh_token: rt, expires_in: "3600", user_id: rt.slice(3) });
  }
  const m = url.pathname.match(/^\/v1\/projects\/projet-test\/databases\/\(default\)\/documents(.*)$/);
  if (m) {
    const uid = (req.headers.authorization || "").replace("Bearer ID-", "");
    // comme le vrai Firestore : un compte utilisateur ne peut pas ouvrir de transaction serveur
    if (m[1] === ":beginTransaction") return J(403, { error: { code: 403, status: "PERMISSION_DENIED" } });
    if (m[1] === ":commit") {
      const b = JSON.parse(body), wr = b.writes[0], w = wr.update;
      const target = w.name.split("/").pop();
      if (target !== uid) return J(403, { error: { status: "PERMISSION_DENIED" } });
      const cur = docs.get(uid);
      const pre = wr.currentDocument || {};
      if (pre.exists === false && cur) return J(409, { error: { status: "ALREADY_EXISTS" } });
      if (pre.updateTime && (!cur || cur.t !== pre.updateTime)) return J(400, { error: { status: "FAILED_PRECONDITION" } });
      docs.set(uid, { fields: w.fields, t: new Date().toISOString() + "#" + crypto.randomUUID() });
      return J(200, { commitTime: new Date().toISOString() });
    }
    const dm = m[1].match(/^\/users\/([^/?]+)$/);
    if (dm && req.method === "GET") {
      if (dm[1] !== uid) return J(403, { error: { status: "PERMISSION_DENIED" } });
      return docs.has(uid) ? J(200, { name: "x", fields: docs.get(uid).fields, updateTime: docs.get(uid).t }) : J(404, { error: { status: "NOT_FOUND" } });
    }
  }
  J(404, { error: { message: "inconnu " + url.pathname } });
});
await new Promise((r) => mock.listen(MOCK, "127.0.0.1", r));

// ---------------------------------------------------------------- Worker
// L'arrêt doit emporter tout l'arbre de processus (wrangler lance workerd) :
// Windows : npx est un .cmd (lancé par le shell), arrêté par taskkill /T ; ailleurs, groupe de processus.
const WIN = process.platform === "win32";
const wr = spawn(WIN ? "npx.cmd" : "npx", ["wrangler", "dev", "--config", "wrangler.test.jsonc", "--ip", "127.0.0.1", "--port", String(PORT), "--persist-to", ".wrangler/e2e-" + Date.now()],
  { env: { ...process.env, WRANGLER_SEND_METRICS: "false", CI: "1" }, stdio: ["ignore", "pipe", "pipe"], shell: WIN, detached: !WIN });
const stopWorker = () => {
  if (!WIN) {
    try { process.kill(-wr.pid, "SIGTERM"); } catch { wr.kill("SIGTERM"); }
    return;
  }
  try { execSync(`taskkill /pid ${wr.pid} /T /F`, { stdio: "ignore" }); } catch { /* déjà arrêté */ }
};
let log = "";
wr.stdout.on("data", (d) => { log += d; });
wr.stderr.on("data", (d) => { log += d; });
for (let i = 0; i < 120 && !/Ready on/.test(log); i++) await new Promise((r) => setTimeout(r, 250));
if (!/Ready on/.test(log)) { console.log(log); stopWorker(); throw new Error("wrangler dev n'a pas démarré"); }

const tests = [];
const test = (name, fn) => tests.push({ name, fn });
const b64url = (buf) => Buffer.from(buf).toString("base64url");
let client, tokens;

async function authorizeUrl(state = "etat-123") {
  const verifier = b64url(crypto.randomBytes(32));
  const challenge = b64url(crypto.createHash("sha256").update(verifier).digest());
  const q = new URLSearchParams({ response_type: "code", client_id: client.client_id, redirect_uri: REDIRECT, code_challenge: challenge,
    code_challenge_method: "S256", state, scope: "sablier", resource: `${BASE}/mcp` });
  return { url: `${BASE}/authorize?${q}`, verifier };
}
const cookiesOf = (res) => (res.headers.getSetCookie ? res.headers.getSetCookie() : []).map((c) => c.split(";")[0]).join("; ");
const handleOf = (html) => html.match(/name="handle" value="([^"]+)"/)[1];
const mcp = (method, params, token = tokens.access_token, id = 1) => fetch(`${BASE}/mcp`, {
  method: "POST",
  headers: { "content-type": "application/json", accept: "application/json, text/event-stream", authorization: `Bearer ${token}`, "mcp-protocol-version": "2025-06-18" },
  body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
});

test("page /verification : tout est vert quand la configuration est bonne (aucun secret affiché)", async () => {
  const r = await fetch(BASE + "/verification");
  const html = await r.text();
  assert.equal(r.status, 200, html);
  assert.match(html, /Tout est en ordre/);
  assert.match(html, /\/mcp/);
  assert.ok(!html.includes("AIzaSyTest"), "la clé n'est pas affichée");
});
test("découverte : 401 qui pointe vers les métadonnées, puis serveur d'autorisation", async () => {
  const r = await fetch(`${BASE}/mcp`, { method: "POST", body: "{}" });
  assert.equal(r.status, 401);
  const meta = r.headers.get("www-authenticate").match(/resource_metadata="([^"]+)"/)[1];
  const prm = await (await fetch(meta)).json();
  assert.equal(prm.resource, `${BASE}/mcp`);
  const as = await (await fetch(`${prm.authorization_servers[0]}/.well-known/oauth-authorization-server`)).json();
  assert.equal(as.registration_endpoint, `${BASE}/register`);
  assert.deepEqual(as.code_challenge_methods_supported, ["S256"]);
});
test("inscription dynamique du client (comme Claude)", async () => {
  const r = await fetch(`${BASE}/register`, { method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ client_name: "Claude", redirect_uris: [REDIRECT], grant_types: ["authorization_code", "refresh_token"], response_types: ["code"], token_endpoint_auth_method: "none" }) });
  assert.equal(r.status, 201);
  client = await r.json();
  assert.ok(client.client_id);
});
test("page de connexion : nom du client, destination, pas d'encadrement", async () => {
  const { url } = await authorizeUrl();
  const r = await fetch(url);
  assert.equal(r.status, 200);
  const html = await r.text();
  assert.match(html, /Connecter Sablier à Claude/);
  assert.match(html, /claude\.ai/);
  assert.match(html, /type="password"/);
  assert.ok(/DENY|frame-ancestors/i.test((r.headers.get("x-frame-options") || "") + (r.headers.get("content-security-policy") || "")), "page non encadrable");
});
test("refuser : retour au client avec access_denied", async () => {
  const { url } = await authorizeUrl("etat-refus");
  const g = await fetch(url);
  const handle = handleOf(await g.text());
  const p = await fetch(url, { method: "POST", redirect: "manual", headers: { cookie: cookiesOf(g), "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ handle, decision: "deny" }) });
  assert.equal(p.status, 302);
  const loc = new URL(p.headers.get("location"));
  assert.equal(loc.origin + loc.pathname, REDIRECT);
  assert.equal(loc.searchParams.get("error"), "access_denied");
  assert.equal(loc.searchParams.get("state"), "etat-refus");
});
test("mauvais mot de passe : message en français, puis bon mot de passe → code → jetons", async () => {
  const { url, verifier } = await authorizeUrl();
  const g = await fetch(url);
  const handle = handleOf(await g.text());
  const post = (password) => fetch(url, { method: "POST", redirect: "manual", headers: { cookie: cookiesOf(g), "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ handle, decision: "approve", email: "florine@exemple.fr", password }) });
  const bad = await post("faux");
  assert.equal(bad.status, 401);
  const badHtml = await bad.text();
  assert.match(badHtml, /E-mail ou mot de passe incorrect/);
  assert.match(badHtml, /florine@exemple\.fr/, "e-mail conservé");
  assert.match(badHtml, /Connecter Sablier à Claude/, "page complète réaffichée");
  const ok = await post("secret123");
  assert.equal(ok.status, 302);
  const loc = new URL(ok.headers.get("location"));
  assert.equal(loc.searchParams.get("state"), "etat-123");
  const code = loc.searchParams.get("code");
  assert.ok(code);
  assert.ok(seen.some((x) => x.path === "/v1/accounts:signInWithPassword" && x.referer === "https://florine.github.io/"), "Referer envoyé à Firebase");
  const t = await fetch(`${BASE}/token`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: REDIRECT, client_id: client.client_id, code_verifier: verifier, resource: `${BASE}/mcp` }) });
  assert.equal(t.status, 200);
  tokens = await t.json();
  assert.ok(tokens.access_token && tokens.refresh_token);
});
test("MCP : initialize et liste des outils avec le jeton", async () => {
  const r = await mcp("initialize", { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "test", version: "1" } });
  assert.equal(r.status, 200);
  const j = await r.json();
  assert.equal(j.result.serverInfo.name, "sablier");
  assert.match(j.result.instructions, /Sablier/);
  const n = await fetch(`${BASE}/mcp`, { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${tokens.access_token}` }, body: JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) });
  assert.equal(n.status, 202);
  const tl = await (await mcp("tools/list", {})).json();
  assert.ok(tl.result.tools.some((t) => t.name === "ajouter_taches"));
});
test("MCP : ajouter des tâches écrit dans le document Firestore de l'utilisatrice", async () => {
  const r = await (await mcp("tools/call", { name: "ajouter_taches", arguments: { taches: [{ titre: "Emails", duree: 15 }, { titre: "Rapport", duree: "1h30" }] } })).json();
  assert.equal(r.result.isError, false, r.result.content[0].text);
  assert.match(r.result.content[0].text, /2 tâches ajoutées/);
  const doc = fromFields(docs.get("u-florine").fields);
  assert.deepEqual(doc.lists[0].tasks.map((t) => [t.title, t.minutes]), [["Emails", 15], ["Rapport", 90]]);
  assert.equal(doc.writer, "claude-connecteur");
  assert.ok(seen.some((x) => x.path.endsWith(":commit") && x.auth === "Bearer ID-u-florine"), "écrit avec le jeton de l'utilisatrice");
  const v = await (await mcp("tools/call", { name: "voir_sablier", arguments: {} })).json();
  assert.match(v.result.content[0].text, /« Ma liste » \(id main\) \[ouverte\] : 2 tâches/);
});
test("MCP : erreur d'outil lisible (isError), sans casser la session", async () => {
  const r = await (await mcp("tools/call", { name: "modifier_tache", arguments: { tache: "Inconnue", duree: 5 } })).json();
  assert.equal(r.result.isError, true);
  assert.match(r.result.content[0].text, /introuvable/);
});
test("MCP : journée écrite puis relue (write_day → get_day), notes absentes des journaux", async () => {
  const date = new Date(Date.now() + 86400000).toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
  const w = await (await mcp("tools/call", { name: "write_day", arguments: { date, mode: "replace", tasks: [
    { title: "Douche", duration_sec: 1200, icon: "🚿", source: { kind: "routine", ref: "douche" } },
    { title: "Film", duration_sec: 5400, notes: "mdp-ultra-secret-42", source: { kind: "cinepride", ref: "TIGER" } },
  ] } })).json();
  assert.equal(w.result.isError, false, w.result.content[0].text);
  const res = JSON.parse(w.result.content[0].text);
  assert.equal(res.created_ids.length, 2);
  const g = JSON.parse((await (await mcp("tools/call", { name: "get_day", arguments: { date } })).json()).result.content[0].text);
  assert.deepEqual(g.tasks.map((t) => t.title), ["Douche", "Film"]);
  assert.equal(g.tasks[1].notes, "mdp-ultra-secret-42");
  const doc = fromFields(docs.get("u-florine").fields);
  assert.equal(doc.lists.find((l) => l.date === date).tasks[1].source.ref, "TIGER");
  assert.ok(!log.includes("mdp-ultra-secret-42"), "notes absentes des journaux du Worker");
});
test("jeton invalide refusé ; rafraîchissement du jeton", async () => {
  assert.equal((await mcp("tools/list", {}, "faux-jeton")).status, 401);
  const t = await fetch(`${BASE}/token`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: tokens.refresh_token, client_id: client.client_id }) });
  assert.equal(t.status, 200);
  const fresh = await t.json();
  const r = await (await mcp("tools/call", { name: "voir_liste", arguments: {} }, fresh.access_token)).json();
  assert.match(r.result.content[0].text, /Emails/);
});

test("liseuse : appairage par code puis état et action, dans le vrai Worker (KV, Firestore)", async () => {
  const post = (path, body, key) => fetch(BASE + path, { method: "POST", headers: { "content-type": "application/json", ...(key ? { authorization: "Bearer " + key } : {}) }, body: JSON.stringify(body || {}) });
  const start = await (await post("/kobo/api/appairer")).json();
  assert.match(start.code, /^\d{6}$/);
  assert.deepEqual(await (await post("/kobo/api/appairer/attendre", start)).json(), { pending: true });
  const page = await fetch(BASE + "/kobo", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code: start.code, email: "florine@exemple.fr", password: "secret123" }) });
  assert.match(await page.text(), /Liseuse connectée/);
  const { key } = await (await post("/kobo/api/appairer/attendre", start)).json();
  assert.ok(key);
  const view = await (await fetch(BASE + "/kobo/api/etat", { headers: { authorization: "Bearer " + key } })).json();
  assert.ok(view.lists[0].queue.some((t) => t.title === "Emails"), "les tâches ajoutées par Claude sont visibles");
  const after = await (await post("/kobo/api/action", { action: "ajouter", list_id: view.lists[0].id, title: "Depuis la liseuse 5m" }, key)).json();
  assert.equal(after.changed, true);
  assert.ok(after.lists[0].queue.some((t) => t.title === "Depuis la liseuse" && t.minutes === 5));
  // l'écriture se termine après la réponse (waitUntil) : relue ensuite, elle est bien là
  let written = false;
  for (let i = 0; i < 20 && !written; i++) {
    await new Promise((r) => setTimeout(r, 250));
    const again = await (await fetch(BASE + "/kobo/api/etat", { headers: { authorization: "Bearer " + key } })).json();
    written = again.lists[0].queue.some((t) => t.title === "Depuis la liseuse");
  }
  assert.ok(written, "écriture terminée après la réponse");
  assert.equal((await fetch(BASE + "/kobo/api/etat", { headers: { authorization: "Bearer faux" } })).status, 401);
});

let failed = 0;
try {
  for (const t of tests) {
    try { await t.fn(); console.log("✓", t.name); }
    catch (e) { failed++; console.log("✗", t.name, "\n   →", String(e.message).split("\n").slice(0, 8).join("\n     ")); }
  }
} finally {
  stopWorker();
  mock.close();
}
if (failed) console.log("\n--- journal wrangler ---\n" + log.split("\n").filter((l) => !/explorer|Useful routes|GET http|POST http|curl/.test(l)).slice(-40).join("\n"));
console.log(`\n${tests.length - failed}/${tests.length} tests de bout en bout OK`);
process.exit(failed ? 1 : 0);
