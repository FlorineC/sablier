// Firebase sans SDK : connexion (Identity Toolkit), jetons (Secure Token) et Firestore en REST.
// Les requêtes Firestore portent le jeton de l'utilisatrice : ses règles de sécurité s'appliquent.

// ---------------------------------------------------------------- valeurs Firestore ↔ JSON
export function toValue(v) {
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
export function toFields(obj) {
  const out = {};
  for (const [k, v] of Object.entries(obj)) if (v !== undefined) out[k] = toValue(v);
  return out;
}
export function fromValue(v) {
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
export function fromFields(fields) {
  const out = {};
  for (const [k, v] of Object.entries(fields || {})) out[k] = fromValue(v);
  return out;
}

// ---------------------------------------------------------------- configuration
export function firebaseConfig(env) {
  return {
    apiKey: env.FIREBASE_API_KEY,
    projectId: env.FIREBASE_PROJECT_ID,
    referer: env.SABLIER_REFERER || "",
    identityUrl: env.IDENTITY_URL || "https://identitytoolkit.googleapis.com",
    tokenUrl: env.SECURETOKEN_URL || "https://securetoken.googleapis.com",
    firestoreUrl: env.FIRESTORE_URL || "https://firestore.googleapis.com",
  };
}
// Une clé d'API limitée aux sites web (référents HTTP) exige l'en-tête Referer.
const keyHeaders = (cfg, extra = {}) => (cfg.referer ? { ...extra, Referer: cfg.referer } : extra);

export class FirebaseError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}
const AUTH_MESSAGES = {
  EMAIL_NOT_FOUND: "E-mail ou mot de passe incorrect.",
  INVALID_PASSWORD: "E-mail ou mot de passe incorrect.",
  INVALID_LOGIN_CREDENTIALS: "E-mail ou mot de passe incorrect.",
  INVALID_EMAIL: "Adresse e-mail invalide.",
  USER_DISABLED: "Ce compte est désactivé.",
  TOO_MANY_ATTEMPTS_TRY_LATER: "Trop d'essais : réessaie dans quelques minutes.",
  MISSING_PASSWORD: "Saisis ton mot de passe.",
};

// ---------------------------------------------------------------- connexion
export async function signIn(cfg, email, password, fetchImpl = fetch) {
  const r = await fetchImpl(`${cfg.identityUrl}/v1/accounts:signInWithPassword?key=${encodeURIComponent(cfg.apiKey)}`, {
    method: "POST",
    headers: keyHeaders(cfg, { "Content-Type": "application/json" }),
    body: JSON.stringify({ email, password, returnSecureToken: true }),
  });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    const code = String((data.error && data.error.message) || "UNKNOWN").split(" ")[0];
    const msg = AUTH_MESSAGES[code] || (/API_KEY|referer|blocked/i.test(code + JSON.stringify(data))
      ? "La clé d'API Firebase refuse le connecteur : vérifie SABLIER_REFERER ou les restrictions de la clé."
      : "Connexion impossible pour le moment.");
    throw new FirebaseError(code, msg);
  }
  return { uid: data.localId, email: data.email, idToken: data.idToken, refreshToken: data.refreshToken, expiresIn: Number(data.expiresIn) || 3600 };
}

// Jeton d'identité à partir du jeton de rafraîchissement (mis en cache par utilisatrice).
const tokenCache = new Map();
export async function idTokenFor(cfg, props, fetchImpl = fetch, now = Date.now()) {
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
// store.read() → état brut (ou null) ; store.update(fn) applique fn(état) dans une transaction
// Firestore (relancée si quelqu'un a écrit entre-temps) et renvoie { before, after }.
export function firestoreStore(cfg, uid, getToken, fetchImpl = fetch) {
  const dbPath = `projects/${cfg.projectId}/databases/(default)`;
  const docName = `${dbPath}/documents/users/${uid}`;
  const base = `${cfg.firestoreUrl}/v1`;
  const call = async (method, path, body) => {
    const token = await getToken();
    const r = await fetchImpl(`${base}/${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await r.json().catch(() => ({}));
    return { ok: r.ok, status: r.status, data };
  };
  const getDoc = async (transaction) => {
    const q = transaction ? `?transaction=${encodeURIComponent(transaction)}` : "";
    const r = await call("GET", `${docName}${q}`);
    if (r.status === 404) return null;
    if (!r.ok) throw new FirebaseError("READ", r.status === 403 ? "Accès refusé par les règles Firestore." : `Lecture impossible (${r.status}).`);
    return fromFields(r.data.fields || {});
  };
  return {
    read: () => getDoc(null),
    async update(fn) {
      for (let attempt = 0; attempt < 4; attempt++) {
        const b = await call("POST", `${dbPath}/documents:beginTransaction`, { options: { readWrite: {} } });
        if (!b.ok) throw new FirebaseError("TX", `Transaction impossible (${b.status}).`);
        const tx = b.data.transaction;
        const before = await getDoc(tx);
        const after = await fn(before);
        if (!after || after === before) {
          await call("POST", `${dbPath}/documents:rollback`, { transaction: tx });
          return { before, after: before, changed: false };
        }
        const c = await call("POST", `${dbPath}/documents:commit`, {
          writes: [{ update: { name: docName, fields: toFields(after) } }],
          transaction: tx,
        });
        if (c.ok) return { before, after, changed: true };
        if (c.status !== 409 && !/ABORTED/.test(JSON.stringify(c.data))) {
          throw new FirebaseError("WRITE", c.status === 403 ? "Écriture refusée par les règles Firestore." : `Écriture impossible (${c.status}).`);
        }
      }
      throw new FirebaseError("BUSY", "Trop de modifications simultanées : réessaie.");
    },
  };
}
