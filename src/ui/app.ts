/**
 * Le cœur de l'interface : l'état affiché, la vue ouverte, et les deux gestes de base que toutes les
 * vues utilisent — `commit` (appliquer une modification) et `render` (tout réafficher).
 *
 * Les vues s'enregistrent ici (`onRender`, `onLiveUpdate`) au lieu d'être appelées directement : ce
 * module ne dépend d'aucune vue.
 */
import type { AppState, Ms, Routine, RoutineTiming, TaskList } from "../domain/types.ts";
import { currentList, getList } from "../domain/state.ts";
import { activeTask } from "../domain/running.ts";
import { isListCleared } from "../domain/history.ts";
import type { Store } from "../application/store.ts";
import type { SyncEngine } from "../application/sync-engine.ts";
import { $ } from "./dom.ts";
import { celebrate, showToast } from "./feedback.ts";

export const VIEWS = ["list", "agenda", "later", "done", "routines", "routine-edit", "settings", "focus"] as const;
export type View = (typeof VIEWS)[number];

/** Routine en cours d'édition (vue « routine-edit »). */
export interface RoutineDraft {
  id: string | null;
  name: string;
  items: Array<{ title: string; emoji: string; minutes: number }>;
  timing: RoutineTiming | null;
  /** Mode d'horaire choisi, en attendant une heure valide. */
  pendingMode?: "none" | "start" | "end";
}

export const app = {
  store: undefined as unknown as Store,
  sync: undefined as unknown as SyncEngine,
  view: "list" as View,
  draft: null as RoutineDraft | null,
};

export const now = (): Ms => Date.now();
export const state = (): AppState => app.store.state;
/** La liste ouverte. */
export const cur = (): TaskList => currentList(state());
export const listOf = (taskId: string): TaskList | null => state().lists.find((l) => l.tasks.some((t) => t.id === taskId)) || null;
export const routineById = (id: string | null): Routine | undefined => state().routines.find((r) => r.id === id);

// ---------------------------------------------------------------- rendu
const renderers: Array<() => void> = [];
const liveUpdaters: Array<(now: Ms) => void> = [];

/** Une vue à réafficher à chaque changement. */
export const onRender = (fn: () => void): void => {
  renderers.push(fn);
};
/** Une partie de l'affichage qui suit l'horloge (minuteurs, heures estimées) : 4 fois par seconde. */
export const onLiveUpdate = (fn: (now: Ms) => void): void => {
  liveUpdaters.push(fn);
};

export function render(): void {
  if (app.view === "focus" && !activeTask(state(), cur().id)) app.view = "list";
  if (app.view === "routine-edit" && !app.draft) app.view = "routines";
  for (const r of renderers) r();
  liveUpdate(now());
}

export function liveUpdate(t: Ms): void {
  for (const u of liveUpdaters) u(t);
}

// ---------------------------------------------------------------- modifications
export interface UiCommitOptions {
  /** Proposer « Annuler » dans le bandeau. */
  undoable?: boolean;
  toast?: string;
  /** Célébrer si cette liste vient d'être vidée. */
  celebrateList?: string;
  /** Changement automatique (minuteur). */
  auto?: boolean;
}

/** Applique une modification (via le magasin) ; renvoie false s'il n'y avait rien à changer. */
export function commit(next: AppState, opts: UiCommitOptions = {}): boolean {
  const previous = state();
  if (!next || next === previous) return false;
  const before = opts.celebrateList ? getList(previous, opts.celebrateList) : null;
  app.store.commit(next, { auto: opts.auto });
  if (opts.toast) showToast(opts.toast, opts.undoable ? previous : null);
  if (before && before.tasks.length > 0 && isListCleared(state(), before.id)) celebrate(before.name, state().settings);
  return true;
}

// ---------------------------------------------------------------- navigation
export function viewFromHash(): View {
  const h = location.hash.replace("#", "");
  return (VIEWS as readonly string[]).includes(h) ? (h as View) : "list";
}

export function go(v: string): void {
  app.view = (VIEWS as readonly string[]).includes(v) ? (v as View) : "list";
  if (location.hash.replace("#", "") !== app.view) {
    try {
      history.replaceState(null, "", "#" + app.view);
    } catch {
      // ignore
    }
  }
  const ae = document.activeElement as HTMLElement | null;
  if (ae && ae !== document.body && ae.blur) ae.blur();
  render();
  $("main").scrollTop = 0;
}
