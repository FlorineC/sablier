/** Mini framework de test, sans dépendance, utilisable dans Node et dans le navigateur (page des tests). */

export interface TestResult {
  specId: string;
  name: string;
  ok: boolean;
  error?: string;
}

interface Registered {
  specId: string;
  name: string;
  fn: () => unknown;
}

const registry: Registered[] = [];

/** Déclare un test rattaché à une spécification (`specs.ts`). */
export function spec(specId: string, name: string, fn: () => unknown): void {
  registry.push({ specId, name, fn });
}

class AssertionError extends Error {}

function show(v: unknown): string {
  try {
    return JSON.stringify(v);
  } catch {
    return String(v);
  }
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== "object") return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const x = a as Record<string, unknown>, y = b as Record<string, unknown>;
  const ka = Object.keys(x), kb = Object.keys(y);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => deepEqual(x[k], y[k]));
}

export function expect(actual: any) {
  const fail = (msg: string): never => {
    throw new AssertionError(msg);
  };
  return {
    toBe(exp: unknown) { if (actual !== exp) fail(`attendu ${show(exp)}, obtenu ${show(actual)}`); },
    toEqual(exp: unknown) { if (!deepEqual(actual, exp)) fail(`attendu ${show(exp)}, obtenu ${show(actual)}`); },
    toBeTruthy() { if (!actual) fail(`attendu une valeur vraie, obtenu ${show(actual)}`); },
    toBeFalsy() { if (actual) fail(`attendu une valeur fausse, obtenu ${show(actual)}`); },
    toBeNull() { if (actual !== null) fail(`attendu null, obtenu ${show(actual)}`); },
    toContain(x: unknown) { if (!actual || !actual.includes(x)) fail(`${show(actual)} ne contient pas ${show(x)}`); },
    toBeGreaterThan(n: number) { if (!(actual > n)) fail(`attendu plus de ${n}, obtenu ${show(actual)}`); },
    toBeLessThan(n: number) { if (!(actual < n)) fail(`attendu moins de ${n}, obtenu ${show(actual)}`); },
    toBeCloseTo(n: number, tolerance = 1e-6) { if (!(Math.abs(actual - n) <= tolerance)) fail(`attendu ${n} (± ${tolerance}), obtenu ${show(actual)}`); },
    toHaveLength(n: number) { if (!actual || actual.length !== n) fail(`longueur attendue ${n}, obtenue ${actual && actual.length}`); },
    not: {
      toBe(exp: unknown) { if (actual === exp) fail(`ne devait pas valoir ${show(exp)}`); },
      toEqual(exp: unknown) { if (deepEqual(actual, exp)) fail(`ne devait pas égaler ${show(exp)}`); },
    },
  };
}

export async function runAll(): Promise<TestResult[]> {
  const results: TestResult[] = [];
  for (const t of registry) {
    try {
      await t.fn();
      results.push({ specId: t.specId, name: t.name, ok: true });
    } catch (e) {
      results.push({ specId: t.specId, name: t.name, ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  }
  return results;
}
