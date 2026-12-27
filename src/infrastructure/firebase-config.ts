/**
 * Configuration Firebase collée par Florine dans l'appli (elle n'est jamais dans le dépôt) :
 * le JSON, ou le bout de code copié depuis la console Firebase.
 */
export interface FirebaseConfig {
  apiKey: string;
  projectId: string;
  authDomain?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
  measurementId?: string;
  databaseURL?: string;
}

const KEYS = ["apiKey", "authDomain", "projectId", "storageBucket", "messagingSenderId", "appId", "measurementId", "databaseURL"] as const;

export function parseFirebaseConfig(text: unknown): FirebaseConfig | null {
  const str = String(text ?? "");
  let cfg: Record<string, string> | null = null;
  try {
    const j = JSON.parse(str);
    if (j && typeof j === "object" && !Array.isArray(j)) cfg = Object.fromEntries(KEYS.filter((k) => typeof j[k] === "string").map((k) => [k, j[k]]));
  } catch {
    // pas du JSON : extrait depuis le code copié dans la console
  }
  if (!cfg) {
    cfg = {};
    const re = /\b(apiKey|authDomain|projectId|storageBucket|messagingSenderId|appId|measurementId|databaseURL)\s*:\s*["'`]([^"'`]+)["'`]/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(str))) cfg[m[1]] = m[2];
  }
  return cfg.apiKey && cfg.projectId ? (cfg as unknown as FirebaseConfig) : null;
}
