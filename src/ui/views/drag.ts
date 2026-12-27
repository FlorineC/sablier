/**
 * Glisser-déposer dans la file (souris, doigt, stylet) : une tâche se glisse par sa colonne de flèches,
 * un jalon par son corps. Déposée sur la carte « Maintenant », une tâche devient la tâche en cours.
 */
import * as D from "../../domain/index.ts";
import { commit, cur, now, render, state } from "../app.ts";
import { $, reduceMotion, swallowNextClick } from "../dom.ts";
import { openDeadline } from "../sheets/deadline-sheet.ts";

interface Drag {
  li: HTMLElement;
  pointerId: number;
  y0: number;
  moved: boolean;
  /** Décalage entre le doigt et le haut de la carte. */
  grabDy: number;
  startIndex: number;
  /** Distance avant de considérer que c'est un glisser (et pas un toucher). */
  slop: number;
  /** Pris par la colonne de flèches (une tâche) plutôt que par un jalon. */
  fromArrows: boolean;
  /** Au-dessus de la carte « Maintenant » : en faire la tâche en cours. */
  promote?: boolean;
}

let drag: Drag | null = null;
export const isDragging = (): boolean => drag !== null;

/** Déplace `li` avant `ref` (ou à la fin) en animant les autres cartes depuis leur position visible (FLIP). */
function moveWithAnimation(list: HTMLElement, li: HTMLElement, ref: Element | null): void {
  const siblings = [...list.children].filter((x): x is HTMLElement => x !== li);
  const before = new Map(siblings.map((x) => [x, x.getBoundingClientRect().top]));
  if (ref) list.insertBefore(li, ref);
  else list.appendChild(li);
  if (reduceMotion()) return;
  siblings.forEach((x) => {
    x.style.transition = "none";
    x.style.transform = "";
  });
  const after = siblings.map((x) => x.getBoundingClientRect().top);
  siblings.forEach((x, i) => {
    const dy = before.get(x)! - after[i];
    if (Math.abs(dy) > 0.5) x.style.transform = `translateY(${dy}px)`;
  });
  void list.offsetHeight;
  siblings.forEach((x) => {
    if (x.style.transform) {
      x.style.transition = "transform .18s ease";
      x.style.transform = "";
    } else x.style.transition = "";
  });
}

/** La carte tenue suit le doigt. */
function followPointer(clientY: number): void {
  const li = drag!.li;
  li.style.transform = "";
  const top = li.getBoundingClientRect().top;
  li.style.transform = `translateY(${(clientY - drag!.grabDy - top).toFixed(1)}px) scale(1.02)`;
}

function onPointerDown(e: PointerEvent): void {
  const handle = (e.target as HTMLElement).closest<HTMLElement>(".move-col, .ms-main");
  if (!handle || e.button > 0) return;
  const li = handle.closest<HTMLElement>(".task-card, .milestone")!;
  drag = {
    li, pointerId: e.pointerId, y0: e.clientY, moved: false, grabDy: e.clientY - li.getBoundingClientRect().top,
    startIndex: [...li.parentElement!.children].indexOf(li), slop: e.pointerType === "mouse" ? 6 : 12, fromArrows: handle.classList.contains("move-col"),
  };
  // capture sur la flèche touchée : un simple toucher reste un clic sur cette flèche
  try {
    ((e.target as HTMLElement).closest("button") || handle).setPointerCapture(e.pointerId);
  } catch {
    // ignore
  }
  e.preventDefault();
}

function onPointerMove(e: PointerEvent): void {
  if (!drag || e.pointerId !== drag.pointerId) return;
  if (!drag.moved && Math.abs(e.clientY - drag.y0) < drag.slop) return; // simple toucher, pas encore un glisser
  const list = $("taskList");
  if (!drag.moved) {
    drag.moved = true;
    drag.li.classList.add("dragging");
    list.classList.add("is-dragging");
  }
  // défilement automatique près des bords pendant le glisser
  const main = $("main"), mr = main.getBoundingClientRect();
  if (e.clientY < mr.top + 56) main.scrollTop -= 14;
  else if (e.clientY > mr.bottom - 56) main.scrollTop += 14;
  const hero = $("nowCard");
  const hr = hero.getBoundingClientRect();
  const queueTop = list.getBoundingClientRect().top;
  drag.promote = !drag.li.classList.contains("milestone") && !hero.hidden && e.clientY <= Math.max(hr.bottom + 8, queueTop - 4);
  hero.classList.toggle("drop-target", drag.promote);
  if (!drag.promote) {
    let ref: HTMLElement | null = null;
    for (const sib of [...list.children].filter((x): x is HTMLElement => x !== drag!.li)) {
      const r = sib.getBoundingClientRect();
      const shift = parseFloat((sib.style.transform.match(/translateY\((-?[\d.]+)px/) || [])[1]) || 0;
      if (e.clientY < r.top + r.height / 2 - shift) {
        ref = sib;
        break;
      }
    }
    if (ref ? drag.li.nextSibling !== ref : list.lastElementChild !== drag.li) moveWithAnimation(list, drag.li, ref);
  }
  followPointer(e.clientY);
}

function onPointerEnd(e: PointerEvent): void {
  if (!drag || e.pointerId !== drag.pointerId) return;
  const l = cur();
  const list = $("taskList");
  const ids = (l.tasks[0] ? [l.tasks[0].id] : []).concat([...list.querySelectorAll<HTMLElement>(".task-card")].map((x) => x.dataset.id!));
  const { li, promote, startIndex, fromArrows } = drag;
  const cancelled = e.type === "pointercancel";
  // un glisser qui ramène l'élément à sa place compte comme un simple toucher
  const moved = drag.moved && (!!promote || [...li.parentElement!.children].indexOf(li) !== startIndex);
  li.classList.remove("dragging");
  list.classList.remove("is-dragging");
  [...list.children].forEach((x) => {
    (x as HTMLElement).style.transform = "";
    (x as HTMLElement).style.transition = "";
  });
  $("nowCard").classList.remove("drop-target");
  drag = null;
  if (cancelled) {
    render();
    return;
  }
  if (li.classList.contains("milestone")) {
    const from = li.dataset.task || null;
    if (!moved) {
      swallowNextClick();
      openDeadline(from);
      return;
    }
    let prev = li.previousElementSibling;
    while (prev && !prev.classList.contains("task-card")) prev = prev.previousElementSibling;
    const to = prev ? (prev as HTMLElement).dataset.id : l.tasks[0] && l.tasks[0].id;
    if (!to || !commit(D.moveFinishBy(state(), l.id, from, to))) render();
    return;
  }
  if (!moved) return; // simple toucher d'une flèche : son clic fait l'action
  if (fromArrows) swallowNextClick(); // le relâchement sur une flèche ne doit pas aussi la déclencher
  const next = promote ? D.promoteTask(state(), l.id, li.dataset.id!, now()) : D.reorderTasks(state(), l.id, ids);
  if (!commit(next)) render();
}

export function initDrag(): void {
  $("taskList").addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointermove", onPointerMove);
  window.addEventListener("pointerup", onPointerEnd);
  window.addEventListener("pointercancel", onPointerEnd);
}
