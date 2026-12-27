// Construit l'appli servie par GitHub Pages (docs/) à partir du code TypeScript (src/) :
//   docs/app.js   ← src/main.ts      (l'appli)
//   docs/tests.js ← tests/browser.ts (la page « Spécifications & tests », qui lance les tests unitaires)
// Usage : npm run build   (ou : node scripts/build.mjs --watch pendant le développement)
import { build, context } from "esbuild";

const common = { bundle: true, format: "esm", target: "es2022", logLevel: "warning", legalComments: "none" };
const outputs = [
  { entryPoints: ["src/main.ts"], outfile: "docs/app.js" },
  { entryPoints: ["tests/browser.ts"], outfile: "docs/tests.js" },
];

if (process.argv.includes("--watch")) {
  for (const o of outputs) await (await context({ ...common, ...o })).watch();
  console.log("Construction en continu : docs/app.js et docs/tests.js (Ctrl+C pour arrêter).");
} else {
  await Promise.all(outputs.map((o) => build({ ...common, ...o })));
  console.log("docs/app.js et docs/tests.js construits.");
}
