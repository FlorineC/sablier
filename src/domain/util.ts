/** Petits outils partagés par tout le domaine. */

/** Identifiant aléatoire court (unique en pratique pour une personne). */
export function newId(): string {
  return Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 5);
}

export const clamp = (n: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, n));
export const pad2 = (n: number): string => String(n).padStart(2, "0");

/** Copie profonde d'un objet de données (l'état ne contient que du JSON). */
export const deepCopy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

/**
 * Modifie une COPIE de `value` et la renvoie ; `value` reste intact. Toutes les opérations du domaine
 * passent par là : on écrit la modification simplement, sans se soucier de l'immutabilité.
 */
export function produce<T>(value: T, change: (draft: T) => void): T {
  const draft = deepCopy(value);
  change(draft);
  return draft;
}

/**
 * Mêmes données ? Égalité profonde de valeurs JSON, indépendante de l'ordre des clés ; une clé absente
 * et une clé `undefined` sont équivalentes (comme une fois enregistré).
 */
export function sameData(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a)) {
    const y = b as unknown[];
    return a.length === y.length && a.every((v, i) => sameData(v, y[i]));
  }
  const x = a as Record<string, unknown>, y = b as Record<string, unknown>;
  const keys = (o: Record<string, unknown>) => Object.keys(o).filter((k) => o[k] !== undefined);
  const kx = keys(x), ky = keys(y);
  return kx.length === ky.length && kx.every((k) => sameData(x[k], y[k]));
}
export const isFiniteNumber = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

/** Minuscules, sans accents, apostrophe droite : pour comparer des textes saisis. */
export function normalizeText(str: unknown): string {
  return String(str ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’]/g, "'");
}

export const isIsoDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v);

/** Entier positif sur 31 bits tiré d'un texte (identifiants de notifications Android). */
export function hashId(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 1 || 1;
}
