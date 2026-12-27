/** Récapitulatif de la liste ouverte : tâches, temps restant, heure de fin, fin voulue, progression. */
import * as D from "../../domain/index.ts";
import { cur, onLiveUpdate, state } from "../app.ts";
import { $, setText } from "../dom.ts";

function update(t: number): void {
  const list = cur();
  const pl = D.plan(state(), list.id, t);
  const tot = D.totals(state(), list.id, t);
  const remaining = pl.tasks.reduce((a, x) => a + Math.max(0, x.adjustedSec), 0);
  setText($("listRemaining"), D.fmtDuration(Math.round(remaining / 60)));
  const last = pl.tasks[pl.tasks.length - 1];
  setText($("listFinish"), last ? D.fmtClock(last.endAtMs) : "—:—");
  const wanted = pl.segments.filter((g) => !g.rdv); // heures de fin voulues (pas les rendez-vous)
  const lastWanted = wanted[wanted.length - 1];
  $("listWanted").hidden = !lastWanted;
  if (lastWanted) {
    setText($("listWanted"), `voulue ${D.fmtClock(lastWanted.deadlineAtMs)}`);
    $("listWanted").classList.toggle("late", wanted.some((g) => g.late));
  }
  setText($("listCount"), String(tot.count));
  setText($("listCountLbl"), tot.count > 1 ? "tâches" : "tâche");
  $("listProgress").querySelector<HTMLElement>(".bar")!.style.width = (tot.progress * 100).toFixed(1) + "%";
  $("listProgress").setAttribute("aria-valuenow", String(Math.round(tot.progress * 100)));
}

export function initSummary(): void {
  onLiveUpdate(update);
}
