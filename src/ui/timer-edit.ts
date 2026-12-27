/** Toucher le grand minuteur pour taper le temps restant (« 25 », « 19:30 », « 1:02:03 »). */
import * as D from "../domain/index.ts";
import { cur, now, state } from "./app.ts";
import { $, $input } from "./dom.ts";
import { showToast } from "./feedback.ts";
import { setShown } from "./actions.ts";

/** `displayId` : le minuteur ; `wrapId`/`inputId` : la saisie ; `areaId` : zone qui ouvre aussi la saisie. */
export function setupTimerEdit(displayId: string, wrapId: string, inputId: string, areaId?: string): void {
  const disp = $(displayId), wrap = $(wrapId), inp = $input(inputId);
  let initial = "";
  const open = () => {
    if (!wrap.hidden) return;
    const l = cur();
    const head = D.activeTask(state(), l.id) || l.tasks[0];
    if (!head) return;
    initial = D.fmtTimer(Math.max(0, D.effectiveRemainingSec(state(), head.id, now())));
    inp.value = initial;
    disp.hidden = true;
    wrap.hidden = false;
    inp.focus();
    inp.select();
  };
  // N'applique que si la valeur a vraiment été modifiée : un toucher involontaire ne change rien.
  const close = (apply: boolean) => {
    if (wrap.hidden) return;
    const v = inp.value.trim();
    wrap.hidden = true;
    disp.hidden = false;
    if (!apply || v === initial) return;
    const sec = D.parseClock(v);
    if (sec === null) {
      showToast("Temps non reconnu");
      return;
    }
    setShown(sec);
  };
  disp.addEventListener("click", open);
  if (areaId)
    $(areaId).addEventListener("click", (e) => {
      if (!(e.target as HTMLElement).closest(".timer-input-wrap")) open();
    });
  disp.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      e.stopPropagation();
      open();
    }
  });
  inp.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      close(true);
    }
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      close(false);
    }
  });
  inp.addEventListener("blur", () => close(true));
}
