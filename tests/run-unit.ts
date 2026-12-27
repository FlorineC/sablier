/** Lance les tests unitaires dans Node : npm test */
import { runAll } from "./testkit.ts";
import { SPECS } from "./specs.ts";
import "./all.ts";

const results = await runAll();
const known = new Set(SPECS.map((s) => s.id));
const quiet = process.argv.includes("--quiet");
let failed = 0;
for (const r of results) {
  if (!known.has(r.specId)) {
    failed++;
    console.log(`✗ [${r.specId}] spec inconnue — ${r.name}`);
  } else if (!r.ok) {
    failed++;
    console.log(`✗ [${r.specId}] ${r.name}\n    → ${r.error}`);
  } else if (!quiet) console.log(`✓ [${r.specId}] ${r.name}`);
}
console.log(`\n${results.length - failed}/${results.length} tests unitaires OK`);
process.exit(failed ? 1 : 0);
