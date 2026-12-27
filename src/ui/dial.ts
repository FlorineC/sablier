/** Géométrie des cadrans du minuteur (fonctions pures, testées sans navigateur). */
import { clamp } from "../domain/util.ts";

/** Tracé SVG du camembert : part restante `fraction` (0 à 1), depuis midi, dans le sens horaire. */
export function piePath(fraction: number, cx: number, cy: number, r: number): string {
  const f = clamp(Number(fraction) || 0, 0, 1);
  const n = (v: number) => String(Math.round(v * 100) / 100);
  if (f <= 0) return "";
  if (f >= 1) return `M${n(cx)} ${n(cy - r)} A${n(r)} ${n(r)} 0 1 1 ${n(cx - 0.01)} ${n(cy - r)} Z`;
  const a = f * 2 * Math.PI;
  const x = cx + r * Math.sin(a), y = cy - r * Math.cos(a);
  return `M${n(cx)} ${n(cy)} L${n(cx)} ${n(cy - r)} A${n(r)} ${n(r)} 0 ${f > 0.5 ? 1 : 0} 1 ${n(x)} ${n(y)} Z`;
}

/** Cadran type Time Timer : part du cadran de 60 minutes encore à écouler. */
export const dialFraction = (remainingSec: number): number => clamp((Number(remainingSec) || 0) / 3600, 0, 1);

/** Cadran minuteur (SVG) : 60 graduations, chiffres 0 à 55 dans le sens inverse des aiguilles (comme un Time Timer). */
export function buildDialMarks(g: SVGGElement): void {
  const NS = "http://www.w3.org/2000/svg";
  for (let m = 0; m < 60; m++) {
    const a = (m / 60) * 2 * Math.PI, major = m % 5 === 0;
    const r1 = 95, r2 = major ? 83 : 89;
    const l = document.createElementNS(NS, "line");
    l.setAttribute("class", major ? "tick major" : "tick");
    l.setAttribute("x1", (120 - r1 * Math.sin(a)).toFixed(2));
    l.setAttribute("y1", (120 - r1 * Math.cos(a)).toFixed(2));
    l.setAttribute("x2", (120 - r2 * Math.sin(a)).toFixed(2));
    l.setAttribute("y2", (120 - r2 * Math.cos(a)).toFixed(2));
    g.appendChild(l);
  }
  for (let m = 0; m < 60; m += 5) {
    const a = (m / 60) * 2 * Math.PI;
    const t = document.createElementNS(NS, "text");
    t.setAttribute("class", "dial-num");
    t.setAttribute("x", (120 - 106 * Math.sin(a)).toFixed(2));
    t.setAttribute("y", (120 - 106 * Math.cos(a)).toFixed(2));
    t.textContent = String(m);
    g.appendChild(t);
  }
}

/** Part du cadran restante, dessinée en camembert. */
export function setDial(path: Element, remainingSec: number): void {
  const f = dialFraction(remainingSec);
  path.setAttribute("d", piePath(f, 120, 120, 80));
  path.setAttribute("data-frac", String(Math.round(f * 1e4) / 1e4));
}
