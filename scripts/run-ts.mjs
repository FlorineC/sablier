// Lance un script de test écrit en TypeScript (ou qui en importe), quelle que soit la version de Node :
// il est d'abord rassemblé en un seul fichier par esbuild, à côté de l'original (les chemins relatifs
// à import.meta.url restent justes), puis exécuté.
// Usage : node scripts/run-ts.mjs <fichier> [arguments…]
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const entry = process.argv[2];
if (!entry) {
  console.error("Usage : node scripts/run-ts.mjs <fichier> [arguments…]");
  process.exit(2);
}
const out = path.join(path.dirname(entry), "." + path.basename(entry).replace(/\.[cm]?[jt]s$/, "") + ".bundle.mjs");
await build({ entryPoints: [entry], outfile: out, bundle: true, format: "esm", platform: "node", target: "node18", packages: "external", logLevel: "warning" });
process.argv.splice(2, 1); // le script lancé voit ses propres arguments en argv[2]…
process.on("exit", () => fs.rmSync(out, { force: true }));
await import(pathToFileURL(path.resolve(out)).href);
