/**
 * Sablier sur liseuse (plugin KOReader) : une petite API JSON, en plus du serveur MCP.
 *
 * Appairage, sans rien taper de long sur la liseuse :
 *   1. le plugin demande un code (POST /kobo/api/appairer) et l'affiche, avec un secret qu'il garde ;
 *   2. sur l'ordinateur ou le téléphone, Florine ouvre <connecteur>/kobo, tape ce code et se connecte
 *      avec son compte Sablier ;
 *   3. le plugin, qui attend (POST /kobo/api/appairer/attendre), reçoit alors sa clé, une seule fois.
 * La clé donne accès au compte comme le connecteur de Claude ; seule son empreinte (SHA-256) est
 * gardée. « Oublier cette liseuse » (POST /kobo/api/oublier) la supprime.
 *
 * Ensuite : GET /kobo/api/etat (les listes, prêtes à afficher) et POST /kobo/api/action
 * (basculer, terminer, passer, ajouter, ouvrir), avec l'en-tête « Authorization: Bearer <clé> ».
 * Les modifications passent par la même règle que l'appli (finalizeChange).
 *
 * La réponse part avant la fin de l'écriture (~3 s) : sans précaution, l'échange suivant relirait l'ancien
 * état et la tâche tout juste terminée reviendrait en haut. D'où deux règles :
 *   - une action répond avec sa « version » ; la liseuse la renvoie (`apres`) à l'échange suivant, et le
 *     connecteur attend que cette écriture soit faite avant de lire ;
 *   - une action vise la tâche affichée (`task_id`), jamais celle qui aurait pris sa place depuis.
 */
import * as C from "../../src/domain/index.ts";
import type { AppState, TaskList } from "../../src/domain/index.ts";
import { finalizeChange } from "../../src/application/store.ts";
import type { AccountProps, SignedIn, Store } from "./firebase.ts";
import { FirebaseError } from "./firebase.ts";
import { escape } from "./page.ts";
import { dateAt, fmtTime, todayAt } from "./time.ts";

const WRITER = "kobo";
const CODE_TTL_SEC = 600;
const QUEUE_MAX = 8;
// Attente de l'écriture précédente : ~8 s en tout avec les lectures, sous le délai de la liseuse (10 s).
const WRITE_POLL_MS = 500;
const WRITE_POLLS = 5;

/** Le minimum de Cloudflare KV dont on a besoin. */
export interface Kv {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
  delete(key: string): Promise<void>;
}

export interface KoboDeps {
  kv: Kv;
  signIn(email: string, password: string): Promise<SignedIn>;
  storeFor(account: AccountProps): Store;
  now(): number;
  tz: string;
  /** Laisse une écriture se terminer après la réponse (Workers : ctx.waitUntil). Absent : on attend. */
  waitUntil?(work: Promise<unknown>): void;
  /** Pause entre deux lectures (remplacée dans les tests). */
  sleep?(ms: number): Promise<void>;
}

interface Pairing {
  secret: string; // empreinte du secret du plugin
  key?: string; // clé, en attendant que le plugin vienne la chercher
}

// ---------------------------------------------------------------- outils
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
const fail = (status: number, code: string, message: string) => json({ error: { code, message } }, status);

function randomHex(bytes: number): string {
  const a = new Uint8Array(bytes);
  crypto.getRandomValues(a);
  return [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function sha256(text: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function newCode(): string {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return String(a[0] % 1_000_000).padStart(6, "0");
}
const cleanCode = (v: unknown) => String(v ?? "").replace(/\D/g, "");
const codeKey = (code: string) => `kobo:code:${code}`;
const accountKey = (hash: string) => `kobo:cle:${hash}`;

async function readJson<T>(kv: Kv, key: string): Promise<T | null> {
  const raw = await kv.get(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- vue pour la liseuse
export interface KoboTask {
  id: string;
  title: string;
  emoji: string;
  /** Durée prévue, en minutes. */
  minutes: number;
  /** Temps restant affiché, en secondes (négatif = dépassement). */
  remaining_sec: number;
  start: string;
  end: string;
}
export interface KoboList {
  id: string;
  name: string;
  open: boolean;
  running: boolean;
  /** La tâche en cours (en marche ou en pause), sinon null. */
  active: KoboTask | null;
  /** Les suivantes (la première est la « prochaine » s'il n'y a pas de tâche en cours). */
  queue: KoboTask[];
  more: number;
  finish_by: string | null;
  late: boolean;
  end: string | null;
}
export interface KoboView {
  now: string;
  lists: KoboList[];
}

export function koboView(state: AppState, now: number, tz: string): KoboView {
  const lists = state.lists.map((l): KoboList => {
    const p = C.plan(state, l.id, now);
    const task = (i: number): KoboTask => {
      const t = l.tasks[i], x = p.tasks[i];
      return { id: t.id, title: t.title, emoji: t.emoji, minutes: t.minutes, remaining_sec: C.shownSec(x.adjustedSec), start: fmtTime(x.startAtMs, tz), end: fmtTime(x.endAtMs, tz) };
    };
    const hasActive = !!l.active && l.tasks[0]?.id === l.active.taskId;
    const queueFrom = hasActive ? 1 : 0;
    const queue = l.tasks.slice(queueFrom, queueFrom + QUEUE_MAX).map((_, k) => task(queueFrom + k));
    const last = p.tasks[p.tasks.length - 1];
    return {
      id: l.id,
      name: l.name,
      open: l.id === state.currentListId,
      running: C.isRunning(state, l.id),
      active: hasActive ? task(0) : null,
      queue,
      more: Math.max(0, l.tasks.length - queueFrom - queue.length),
      finish_by: C.isFiniteNumber(l.finishByMs) ? fmtTime(l.finishByMs, tz) : null,
      late: p.segments.some((g) => g.late),
      end: last ? fmtTime(last.endAtMs, tz) : null,
    };
  });
  return { now: fmtTime(now, tz), lists };
}

// ---------------------------------------------------------------- actions
const ACTIONS = ["basculer", "terminer", "passer", "ajouter", "ouvrir"] as const;
type Action = (typeof ACTIONS)[number];

/** `taskId` : la tâche affichée sur la liseuse. Si elle n'est plus là (ou plus en tête), l'action ne fait rien. */
function applyAction(s: AppState, action: Action, list: TaskList, taskId: string | undefined, body: Record<string, unknown>, now: number): AppState {
  const isHead = !!taskId && C.headTask(list)?.id === taskId;
  switch (action) {
    case "basculer": return isHead ? C.toggleTimer(s, list.id, now) : s;
    case "terminer": return taskId ? C.completeTask(s, list.id, now, taskId) : s;
    case "passer": return isHead && list.tasks.length > 1 ? C.skipTask(s, list.id, now) : s;
    case "ajouter": return C.addTask(s, list.id, { title: String(body.title ?? "") }); // « Linge 20m » : durée comprise
    case "ouvrir": return C.setCurrentList(s, list.id);
  }
}

/**
 * L'écriture de la liseuse datée `stamp` est-elle dans ce document ? Recalculée sur un état plus récent,
 * elle peut porter une date un peu plus tardive ; une version d'un autre appareil ne compte pas.
 */
function hasOurWrite(raw: AppState | null, stamp: number): boolean {
  if (!raw) return false;
  return [C.versionId(raw), ...(raw.history || [])].some((id) => {
    const cut = id.indexOf(":");
    return id.slice(cut + 1) === WRITER && Number(id.slice(0, cut)) >= stamp;
  });
}

// ---------------------------------------------------------------- page d'appairage
function pairPage({ error, done, code }: { error?: string; done?: boolean; code?: string } = {}): Response {
  const body = done
    ? `<h1>📖 Liseuse connectée</h1><p>Tu peux revenir sur la liseuse : Sablier s'y ouvre tout seul.</p>`
    : `<h1>📖 Connecter une liseuse à Sablier</h1>
<p>Tape le code affiché par le plugin Sablier de KOReader, puis connecte-toi avec ton compte Sablier.</p>
<form method="post" autocomplete="on">
<label for="code">Code de la liseuse</label><input id="code" name="code" inputmode="numeric" autocomplete="off" required value="${escape(code || "")}">
<label for="email">E-mail de ton compte Sablier</label><input id="email" name="email" type="email" autocomplete="username" required>
<label for="password">Mot de passe</label><input id="password" name="password" type="password" autocomplete="current-password" required>
${error ? `<p class="err" role="alert">${escape(error)}</p>` : ""}
<div class="row"><button class="ok">Connecter la liseuse</button></div></form>
<p style="font-size:13px">Ton mot de passe sert seulement à te connecter à Firebase ; il n'est pas conservé. La liseuse pourra lire et modifier tes listes.</p>`;
  return new Response(`<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Connecter une liseuse</title>
<style>body{font:16px/1.45 system-ui,sans-serif;max-width:420px;margin:24px auto;padding:0 16px}label{display:block;font-weight:700;margin:14px 0 6px}input{width:100%;min-height:44px;font-size:16px;padding:0 10px;box-sizing:border-box}button{margin-top:18px;width:100%;min-height:48px;font-weight:800;font-size:16px}.err{color:#b3261e;font-weight:700}</style>
</head><body><main>${body}</main></body></html>`,
    { status: error ? 400 : 200, headers: { "Content-Type": "text/html; charset=utf-8", "X-Frame-Options": "DENY", "Content-Security-Policy": "frame-ancestors 'none'", "Cache-Control": "no-store" } });
}

// ---------------------------------------------------------------- routes
/** Répond aux adresses /kobo… ; null pour les autres. */
export async function handleKobo(request: Request, deps: KoboDeps): Promise<Response | null> {
  const started = Date.now(); // pour « server_ms » : le temps passé dans le connecteur (Firestore compris)
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "");
  if (path !== "/kobo" && !path.startsWith("/kobo/")) return null;
  const { kv } = deps;

  // page d'appairage (ordinateur ou téléphone)
  if (path === "/kobo") {
    if (request.method === "GET") return pairPage({ code: cleanCode(url.searchParams.get("code")) });
    if (request.method !== "POST") return pairPage({ error: "Méthode non prise en charge." });
    const form = await request.formData();
    const code = cleanCode(form.get("code"));
    const pairing = code ? await readJson<Pairing>(kv, codeKey(code)) : null;
    if (!pairing || pairing.key) return pairPage({ error: "Code inconnu ou expiré : demande un nouveau code sur la liseuse.", code });
    let user: SignedIn;
    try {
      user = await deps.signIn(String(form.get("email") || "").trim(), String(form.get("password") || ""));
    } catch (e) {
      if (e instanceof FirebaseError) return pairPage({ error: e.message, code });
      throw e;
    }
    const key = randomHex(24);
    const account: AccountProps = { uid: user.uid, email: user.email, refreshToken: user.refreshToken };
    await kv.put(accountKey(await sha256(key)), JSON.stringify(account));
    await kv.put(codeKey(code), JSON.stringify({ ...pairing, key }), { expirationTtl: CODE_TTL_SEC });
    return pairPage({ done: true });
  }

  if (!path.startsWith("/kobo/api/")) return fail(404, "introuvable", "Adresse inconnue.");
  const body = request.method === "POST" ? ((await request.json().catch(() => ({}))) as Record<string, unknown>) : {};

  if (path === "/kobo/api/appairer" && request.method === "POST") {
    const secret = randomHex(16);
    let code = newCode();
    for (let i = 0; i < 5 && (await kv.get(codeKey(code))); i++) code = newCode();
    await kv.put(codeKey(code), JSON.stringify({ secret: await sha256(secret) } satisfies Pairing), { expirationTtl: CODE_TTL_SEC });
    return json({ code, secret, url: `${url.origin}/kobo`, expires_in: CODE_TTL_SEC });
  }
  if (path === "/kobo/api/appairer/attendre" && request.method === "POST") {
    const code = cleanCode(body.code);
    const pairing = code ? await readJson<Pairing>(kv, codeKey(code)) : null;
    if (!pairing || pairing.secret !== (await sha256(String(body.secret ?? "")))) return fail(404, "code_expire", "Code inconnu ou expiré.");
    if (!pairing.key) return json({ pending: true });
    await kv.delete(codeKey(code)); // la clé n'est donnée qu'une fois
    return json({ key: pairing.key });
  }

  // le reste demande la clé de la liseuse
  const auth = request.headers.get("Authorization") || "";
  const key = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  const account = key ? await readJson<AccountProps>(kv, accountKey(await sha256(key))) : null;
  if (!account) return fail(401, "cle_inconnue", "Liseuse non connectée : refais l'appairage.");

  if (path === "/kobo/api/oublier" && request.method === "POST") {
    await kv.delete(accountKey(await sha256(key)));
    return json({ ok: true });
  }

  const store = deps.storeFor(account);
  const sleep = deps.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
  // Lit le document, une fois l'écriture précédente de la liseuse arrivée (`apres`). `lost` : jamais arrivée.
  const after = Number(url.searchParams.get("apres") ?? body.apres) || 0;
  const readFresh = async () => {
    let raw = await store.read();
    for (let i = 0; after && !hasOurWrite(raw, after) && i < WRITE_POLLS; i++) {
      await sleep(WRITE_POLL_MS);
      raw = await store.read();
    }
    return { raw, lost: after && !hasOurWrite(raw, after) ? { lost: true } : {} };
  };
  const parse = (raw: unknown) => (raw ? C.normalizeState(raw) : C.createState());
  try {
    if (path === "/kobo/api/etat" && request.method === "GET") {
      const { raw, lost } = await readFresh();
      return json({ ...koboView(parse(raw), deps.now(), deps.tz), ...lost, server_ms: Date.now() - started });
    }
    if (path === "/kobo/api/action" && request.method === "POST") {
      const action = String(body.action ?? "") as Action;
      if (!ACTIONS.includes(action)) return fail(400, "action_inconnue", `Action inconnue : ${action}.`);
      const { raw: before, lost } = await readFresh();
      const now = deps.now(), tz = deps.tz;
      let missing = false;
      // Fixée une fois pour toutes : l'écriture recalcule l'action, elle doit viser la même tâche. Un ancien
      // plugin n'envoie pas `task_id` : c'est alors la tâche en cours au moment de la réponse.
      let taskId = typeof body.task_id === "string" ? body.task_id : undefined;
      const change = (raw: unknown) => {
        const cur = parse(raw);
        const list = C.getList(cur, String(body.list_id ?? "")) || C.currentList(cur);
        if (!list) {
          missing = true;
          return null;
        }
        taskId ??= action === "terminer" ? list.active?.taskId : C.headTask(list)?.id;
        const next = applyAction(cur, action, list, taskId, body, now);
        if (next === cur) return null;
        return finalizeChange(cur, next, { now, writer: WRITER, toLocalMs: (d, hhmm) => (d ? dateAt(d, hhmm, tz) : todayAt(now, hhmm, tz)) });
      };
      if (deps.waitUntil) {
        // Comme l'appli : on répond tout de suite avec le résultat calculé, l'écriture (la partie lente,
        // plusieurs secondes avec un gros document) se termine après la réponse. Elle relit et recalcule,
        // donc une modification faite ailleurs entre-temps n'est pas écrasée.
        const result = change(before);
        if (missing) return fail(404, "liste_introuvable", "Liste introuvable.");
        if (!result) return json({ changed: false, ...koboView(parse(before), now, tz), ...lost, server_ms: Date.now() - started });
        deps.waitUntil(store.update(change).catch((e) => console.warn("Sablier liseuse : écriture échouée", e instanceof Error ? e.message : e)));
        return json({ changed: true, version: String(result.updatedAtMs), ...koboView(C.normalizeState(result), now, tz), ...lost, server_ms: Date.now() - started });
      }
      const r = await store.update(change);
      if (missing) return fail(404, "liste_introuvable", "Liste introuvable.");
      return json({ changed: r.changed, ...koboView(parse(r.after), now, tz), ...lost, server_ms: Date.now() - started });
    }
  } catch (e) {
    if (e instanceof FirebaseError) return fail(e.code === "TOKEN" ? 401 : 502, String(e.code).toLowerCase(), e.message);
    throw e;
  }
  return fail(404, "introuvable", "Adresse inconnue.");
}
