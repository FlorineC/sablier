import type { Check } from "./page.ts";

// Firebase sans SDK : connexion (Identity Toolkit), jetons (Secure Token) et Firestore en REST.
// Les requêtes Firestore portent le jeton de l'utilisatrice : ses règles de sécurité s'appliquent.

/** Données JSON (l'état de l'appli tel qu'enregistré). */
type Json = any;
/** Valeur Firestore (API REST). */
type FsValue = Record<string, any>;

// ---------------------------------------------------------------- valeurs Firestore ↔ JSON
export function toValue(v: Json): FsValue {
  if (v === null || v === undefined) return { nullValue: null };
  if (typeof v === "boolean") return { booleanValue: v };
  if (typeof v === "number") {
    if (!Number.isFinite(v)) return { nullValue: null };
    return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  }
  if (typeof v === "string") return { stringValue: v };
  if (Array.isArray(v)) return { arrayValue: { values: v.filter((x) => x !== undefined).map(toValue) } };
  if (typeof v === "object") return { mapValue: { fields: toFields(v) } };
  return { nullValue: null };
}
export function toFields(obj: Record<string, Json>): Record<string, FsValue> {
  const out: Record<string, FsValue> = {};
  for (const [k, v] of Object.entries(obj)) if (v !== undefined) out[k] = toValue(v);
  return out;
}
export function fromValue(v: FsValue | null | undefined): Json {
  if (!v || typeof v !== "object") return null;
  if ("nullValue" in v) return null;
  if ("booleanValue" in v) return v.booleanValue;
  if ("integerValue" in v) return Number(v.integerValue);
  if ("doubleValue" in v) return Number(v.doubleValue);
  if ("stringValue" in v) return v.stringValue;
  if ("timestampValue" in v) return Date.parse(v.timestampValue);
  if ("arrayValue" in v) return (v.arrayValue.values || []).map(fromValue);
  if ("mapValue" in v) return fromFields(v.mapValue.fields || {});
  return null;
}
export function fromFields(fields: Record<string, FsValue> | null | undefined): Record<string, Json> {
  const out: Record<string, Json> = {};
  for (const [k, v] of Object.entries(fields || {})) out[k] = fromValue(v);
  return out;
}

// ---------------------------------------------------------------- configuration
/** Variables du Worker (wrangler.jsonc). */
export interface Env {
  FIREBASE_API_KEY?: string;
  FIREBASE_PROJECT_ID?: string;
  SABLIER_REFERER?: string;
  IDENTITY_URL?: string;
  SECURETOKEN_URL?: string;
  FIRESTORE_URL?: string;
  TZ_NAME?: string;
  CIMD?: string;
  OAUTH_KV?: unknown;
  OAUTH_PROVIDER?: any;
}

export interface FirebaseConfig {
  apiKey: string;
  projectId: string;
  referer: string;
  identityUrl: string;
  tokenUrl: string;
  firestoreUrl: string;
}

type Fetch = typeof fetch;

export function firebaseConfig(env: Env): FirebaseConfig {
  return {
    apiKey: env.FIREBASE_API_KEY || "",
    projectId: env.FIREBASE_PROJECT_ID || "",
    referer: env.SABLIER_REFERER || "",
    identityUrl: env.IDENTITY_URL || "https://identitytoolkit.googleapis.com",
    tokenUrl: env.SECURETOKEN_URL || "https://securetoken.googleapis.com",
    firestoreUrl: env.FIRESTORE_URL || "https://firestore.googleapis.com",
  };
}
// Une clé d'API limitée aux sites web (référents HTTP) exige l'en-tête Referer.
const keyHeaders = (cfg: FirebaseConfig, extra: Record<string, string> = {}): Record<string, string> => (cfg.referer ? { ...extra, Referer: cfg.referer } : extra);

export class FirebaseError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}
const AUTH_MESSAGES: Record<string, string> = {
  EMAIL_NOT_FOUND: "E-mail ou mot de passe incorrect.",
  INVALID_PASSWORD: "E-mail ou mot de passe incorrect.",
  INVALID_LOGIN_CREDENTIALS: "E-mail ou mot de passe incorrect.",
  INVALID_EMAIL: "Adresse e-mail invalide.",
  USER_DISABLED: "Ce compte est désactivé.",
  TOO_MANY_ATTEMPTS_TRY_LATER: "Trop d'essais : réessaie dans quelques minutes.",
  MISSING_PASSWORD: "Saisis ton mot de passe.",
};

// ---------------------------------------------------------------- connexion
// Configuration incomplète (valeurs d'exemple laissées dans wrangler.jsonc) : message précis, sans appeler Google.
export function configProblem(cfg: FirebaseConfig): string | null {
  if (!cfg.apiKey || /REMPLACE/i.test(cfg.apiKey)) return "Configuration du connecteur : FIREBASE_API_KEY n'est pas rempli dans wrangler.jsonc (valeur apiKey de ta configuration Firebase), puis redéploie.";
  if (!/^AIza[0-9A-Za-z_-]{30,}$/.test(cfg.apiKey)) return "Configuration du connecteur : FIREBASE_API_KEY ne ressemble pas à une clé Firebase (elle commence par « AIza »). Recopie la valeur apiKey, puis redéploie.";
  if (!cfg.projectId || /REMPLACE/i.test(cfg.projectId)) return "Configuration du connecteur : FIREBASE_PROJECT_ID n'est pas rempli dans wrangler.jsonc (valeur projectId), puis redéploie.";
  if (cfg.referer && !/^https:\/\/[^/]+\//.test(cfg.referer)) return "Configuration du connecteur : SABLIER_REFERER doit être l'adresse complète de ton site, avec la barre finale (ex. https://moi.github.io/).";
  return null;
}
// Erreur renvoyée par Google → explication en français, avec le code pour s'y retrouver.
export function explainAuthError(data: Json, cfg: FirebaseConfig): { code: string; message: string } {
  const err = (data && data.error) || {};
  const raw = String(err.message || "UNKNOWN");
  const code = raw.split(/[ :]/)[0];
  const all = raw + " " + JSON.stringify(err.details || err.errors || "");
  if (AUTH_MESSAGES[code]) return { code, message: AUTH_MESSAGES[code] };
  if (/API_KEY_HTTP_REFERRER_BLOCKED|referer/i.test(all)) return { code: "REFERER_BLOCKED", message: cfg.referer
    ? `Ta clé d'API Firebase est limitée à certains sites et « ${cfg.referer} » (SABLIER_REFERER) n'en fait pas partie : mets exactement l'adresse autorisée dans la clé, puis redéploie.`
    : "Ta clé d'API Firebase est limitée à certains sites (référents HTTP) : mets l'adresse de ton site GitHub Pages dans SABLIER_REFERER (ex. https://moi.github.io/), puis redéploie." };
  if (/API_KEY_INVALID|API key not valid/i.test(all)) return { code: "API_KEY_INVALID", message: "Google refuse FIREBASE_API_KEY : recopie exactement la valeur apiKey de ta configuration Firebase, puis redéploie." };
  if (/API_KEY_SERVICE_BLOCKED|are blocked/i.test(all)) return { code: "API_BLOCKED", message: "Ta clé d'API Firebase n'autorise pas « Identity Toolkit API » : ajoute-la dans les restrictions d'API de la clé (Google Cloud → Identifiants)." };
  if (code === "CONFIGURATION_NOT_FOUND") return { code, message: "Firebase Authentication n'est pas activé pour ce projet, ou FIREBASE_API_KEY et FIREBASE_PROJECT_ID viennent de deux projets différents." };
  if (code === "OPERATION_NOT_ALLOWED" || code === "PASSWORD_LOGIN_DISABLED") return { code, message: "La connexion par e-mail et mot de passe n'est pas activée dans Firebase Authentication (Méthodes de connexion)." };
  if (code === "PROJECT_NOT_FOUND") return { code, message: "Projet Firebase introuvable : vérifie FIREBASE_PROJECT_ID." };
  return { code, message: `Connexion refusée par Firebase (${code}).` };
}

export interface SignedIn {
  uid: string;
  email: string;
  idToken: string;
  refreshToken: string;
  expiresIn: number;
}

export async function signIn(cfg: FirebaseConfig, email: string, password: string, fetchImpl: Fetch = fetch): Promise<SignedIn> {
  const problem = configProblem(cfg);
  if (problem) throw new FirebaseError("CONFIG", problem);
  let r: Response;
  try {
    r = await fetchImpl(`${cfg.identityUrl}/v1/accounts:signInWithPassword?key=${encodeURIComponent(cfg.apiKey)}`, {
      method: "POST",
      headers: keyHeaders(cfg, { "Content-Type": "application/json" }),
      body: JSON.stringify({ email, password, returnSecureToken: true }),
    });
  } catch {
    throw new FirebaseError("NETWORK", "Firebase est injoignable depuis le connecteur pour le moment : réessaie dans un instant.");
  }
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    const { code, message } = explainAuthError(data, cfg);
    throw new FirebaseError(code, message);
  }
  return { uid: data.localId, email: data.email, idToken: data.idToken, refreshToken: data.refreshToken, expiresIn: Number(data.expiresIn) || 3600 };
}

// Vérification de la configuration (aucun secret affiché) : valeurs remplies, clé acceptée par Google, stockage.
export async function selfCheck(env: Env, origin: string, fetchImpl: Fetch = fetch): Promise<Check[]> {
  const cfg = firebaseConfig(env);
  const checks: Check[] = [];
  const problem = configProblem(cfg);
  checks.push({ ok: !problem, label: "Valeurs Firebase dans wrangler.jsonc", detail: problem || `Projet « ${cfg.projectId} »${cfg.referer ? `, site ${cfg.referer}` : ""}.` });
  checks.push({ ok: !!env.OAUTH_KV, label: "Stockage des connexions (KV OAUTH_KV)", detail: env.OAUTH_KV ? "Branché." : "Absent : crée-le (npx wrangler kv namespace create OAUTH_KV) et mets son id dans wrangler.jsonc." });
  if (!problem) {
    // Un compte qui n'existe pas : Google doit répondre « identifiants incorrects » si tout est bien configuré.
    try {
      await signIn(cfg, "verification-connecteur@example.com", "pas-un-vrai-mot-de-passe", fetchImpl);
      checks.push({ ok: true, label: "Connexion à Firebase Authentication", detail: "Acceptée." });
    } catch (e) {
      const fine = e instanceof FirebaseError && /incorrect/i.test(e.message);
      checks.push({ ok: fine, label: "Connexion à Firebase Authentication", detail: fine ? "La clé est acceptée et la connexion par e-mail fonctionne." : (e as Error).message });
    }
  }
  checks.push({ ok: true, label: "Adresse à donner à Claude", detail: `${origin}/mcp` });
  return checks;
}

// Jeton d'identité à partir du jeton de rafraîchissement (mis en cache par utilisatrice).
/** Ce que le jeton OAuth du connecteur garde du compte Sablier. */
export interface AccountProps {
  uid: string;
  email?: string;
  refreshToken: string;
}

const tokenCache = new Map<string, { refreshToken: string; idToken: string; expiresAt: number }>();
export async function idTokenFor(cfg: FirebaseConfig, props: AccountProps, fetchImpl: Fetch = fetch, now = Date.now()): Promise<string> {
  const hit = tokenCache.get(props.uid);
  if (hit && hit.refreshToken === props.refreshToken && hit.expiresAt > now + 60_000) return hit.idToken;
  const r = await fetchImpl(`${cfg.tokenUrl}/v1/token?key=${encodeURIComponent(cfg.apiKey)}`, {
    method: "POST",
    headers: keyHeaders(cfg, { "Content-Type": "application/x-www-form-urlencoded" }),
    body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(props.refreshToken)}`,
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new FirebaseError("TOKEN", "Session Sablier expirée : reconnecte le connecteur (mot de passe changé ?).");
  const idToken = data.id_token;
  tokenCache.set(props.uid, { refreshToken: props.refreshToken, idToken, expiresAt: now + (Number(data.expires_in) || 3600) * 1000 });
  return idToken;
}
export const _clearTokenCache = () => tokenCache.clear();

// ---------------------------------------------------------------- document de l'utilisatrice
// store.read() → état brut (ou null) ; store.update(fn) applique fn(état) et renvoie { before, after, changed }.
// Écriture « optimiste », comme le SDK Firebase lui-même : on lit le document (avec son heure de mise à jour),
// puis on n'écrit que s'il n'a pas changé entre-temps (précondition updateTime / exists) ; sinon on recommence.
// (Les transactions serveur — beginTransaction — sont refusées avec un compte utilisateur : 403.)
/** Le document de Florine : lecture, et modification en lecture-modification-écriture. */
export interface Store {
  read(): Promise<Json | null>;
  update(fn: (before: Json | null) => Promise<Json | null> | Json | null): Promise<{ before: Json | null; after: Json | null; changed: boolean }>;
}

export function firestoreStore(cfg: FirebaseConfig, uid: string, getToken: () => Promise<string>, fetchImpl: Fetch = fetch): Store {
  const dbPath = `projects/${cfg.projectId}/databases/(default)`;
  const docName = `${dbPath}/documents/users/${uid}`;
  const base = `${cfg.firestoreUrl}/v1`;
  const call = async (method: string, path: string, body?: Json) => {
    const token = await getToken();
    const r = await fetchImpl(`${base}/${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await r.json().catch(() => ({}));
    return { ok: r.ok, status: r.status, data };
  };
  const getDoc = async () => {
    const r = await call("GET", docName);
    if (r.status === 404) return { data: null, updateTime: null };
    if (!r.ok) throw new FirebaseError("READ", r.status === 403 ? "Accès refusé par les règles Firestore." : `Lecture impossible (${r.status}).`);
    return { data: fromFields(r.data.fields || {}), updateTime: r.data.updateTime || null };
  };
  const conflict = (c: { status: number; data: Json }) => [400, 404, 409].includes(c.status) && /FAILED_PRECONDITION|ALREADY_EXISTS|NOT_FOUND|ABORTED/.test(JSON.stringify(c.data));
  return {
    read: async () => (await getDoc()).data,
    async update(fn) {
      for (let attempt = 0; attempt < 5; attempt++) {
        const { data: before, updateTime } = await getDoc();
        const after = await fn(before);
        if (!after || after === before) return { before, after: before, changed: false };
        const c = await call("POST", `${dbPath}/documents:commit`, {
          writes: [{ update: { name: docName, fields: toFields(after) }, currentDocument: updateTime ? { updateTime } : { exists: false } }],
        });
        if (c.ok) return { before, after, changed: true };
        if (!conflict(c)) {
          throw new FirebaseError("WRITE", c.status === 403 ? "Écriture refusée par les règles Firestore." : `Écriture impossible (${c.status}).`);
        }
        // modifié ailleurs entre la lecture et l'écriture : on relit et on recommence
      }
      throw new FirebaseError("BUSY", "Trop de modifications simultanées : réessaie.");
    },
  };
}
