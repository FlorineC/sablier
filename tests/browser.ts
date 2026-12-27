/**
 * Page « Spécifications & tests » (docs/tests.html) : les tests unitaires tournent en direct dans le
 * navigateur ; les tests de bout en bout affichent leur dernier résultat (docs/e2e-results.json).
 */
import { SPECS } from "./specs.ts";
import { runAll } from "./testkit.ts";
import type { TestResult } from "./testkit.ts";
import "./all.ts";

const esc = (s: unknown) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;");
const $ = (id: string) => document.getElementById(id)!;

const unit = await runAll();
let e2e: TestResult[] = [], e2eDate: string | null = null;
try {
  const r = await (await fetch("e2e-results.json")).json();
  e2e = r.results;
  e2eDate = r.ranAt;
} catch {
  // pas encore de résultat
}
const all = [...unit.map((r) => ({ ...r, kind: "unitaire" })), ...e2e.map((r) => ({ ...r, kind: "E2E" }))];

const unitOk = unit.filter((r) => r.ok).length, e2eOk = e2e.filter((r) => r.ok).length;
$("totals").innerHTML =
  `<span class="pill ${unitOk === unit.length ? "ok" : "ko"}">Unitaires : ${unitOk}/${unit.length}</span>` +
  `<span class="pill ${e2eOk === e2e.length ? "ok" : "ko"}">E2E : ${e2eOk}/${e2e.length}${e2eDate ? " · " + new Date(e2eDate).toLocaleDateString("fr-FR") : ""}</span>` +
  `<span class="pill">${SPECS.length} spécifications</span>`;

let html = "", group: string | null = null;
for (const s of SPECS) {
  if (s.group !== group) {
    group = s.group;
    html += `<h2>${esc(group)}</h2>`;
  }
  const ts = all.filter((r) => r.specId === s.id);
  const ko = ts.some((r) => !r.ok);
  html += `<div class="spec ${ko || !ts.length ? "ko" : ""}"><div class="spec-head"><span class="sid">${s.id}</span><span class="stitle">${esc(s.title)}</span>
    <span class="badge">${ts.length ? (ko ? "✗ " : "✓ ") + ts.filter((r) => r.ok).length + "/" + ts.length : "non testée"}</span></div>
    <p class="sdetail">${esc(s.detail)}</p>
    <ul class="tests">${ts.map((r) => `<li class="${r.ok ? "" : "ko"}"><span class="kind">${r.kind}</span>${r.ok ? "✓" : "✗"} ${esc(r.name)}${r.ok ? "" : " — " + esc(r.error || "")}</li>`).join("")}</ul></div>`;
}
$("out").innerHTML = html;
