/**
 * Synchronisation entre appareils : versions et fusion.
 *
 * Chaque modification reçoit une VERSION (`updatedAtMs`) strictement plus grande que celle dont elle
 * part, même si l'horloge de l'appareil retarde (sinon elle passerait pour plus ancienne).
 *
 * Quand deux appareils ont modifié l'état chacun de leur côté, on fusionne à TROIS VOIES :
 *   base   = la dernière version du serveur que cet appareil connaissait (l'ancêtre commun),
 *   local  = cet appareil, modifié depuis,
 *   remote = le serveur, modifié ailleurs entre-temps.
 * Règles (chaque changement fait d'un seul côté est gardé, au niveau le plus fin) :
 *  - tâche : chaque champ modifié d'un seul côté garde sa modification ; le même champ modifié des deux
 *    côtés : la version du serveur (signalé dans `conflicts`) ;
 *  - une tâche supprimée, terminée ou déplacée d'un côté l'est aussi dans la fusion, même si l'autre côté
 *    l'avait modifiée : une suppression l'emporte (les tâches d'hier ne reviennent pas) ;
 *  - une tâche créée d'un côté est gardée, à sa place ; l'ordre est celui du côté qui a réordonné ;
 *  - une liste créée d'un côté est gardée ; supprimée d'un côté et modifiée de l'autre : gardée ;
 *  - routines, planning (jour par jour), « Plus tard », réglages : mêmes règles ; terminées, journal, requêtes : réunis.
 */
import type { AppState, Ms, TaskList } from "./types.ts";
import { HISTORY_MAX } from "./types.ts";
import { normalizeState } from "./normalize.ts";
import { REQUESTS_MAX, TRASH_MAX, compactHistory } from "./history.ts";
import { sortAgenda } from "./agenda.ts";
import { sameData } from "./util.ts";

/** Version suivante : maintenant, mais toujours après `prevMs`. */
export function nextStamp(prevMs: unknown, now: Ms): Ms {
  return Math.max(Math.round(Number(now) || 0), (Number(prevMs) || 0) + 1);
}


type Version = Pick<AppState, "updatedAtMs" | "writer">;
/** Identifiant d'une version : « date:auteur ». */
export const versionId = (v: Version): string => `${v.updatedAtMs}:${v.writer ?? ""}`;
const versionTime = (id: string): number => Number(id.slice(0, id.indexOf(":"))) || 0;

/** Historique d'une nouvelle version faite à partir de `prev` : `prev` en tête. */
const historyAfter = (prev: AppState | null): string[] =>
  prev && prev.updatedAtMs > 0 ? [versionId(prev), ...(prev.history || []).filter((id) => id !== versionId(prev))].slice(0, HISTORY_MAX) : (prev?.history || []);

/** `state` contient-il tout ce qu'avait la version `ancestor` (c'est elle, ou elle fait partie de son historique) ? */
export const descendsFrom = (state: AppState, ancestor: Version | null): boolean =>
  !!ancestor && (sameVersion(state, ancestor) || (ancestor.updatedAtMs > 0 && (state.history || []).includes(versionId(ancestor))));

/** Donne une nouvelle version à l'état. */
export function stamp(state: AppState, now: Ms, writer: string | null): AppState {
  return { ...state, updatedAtMs: nextStamp(state.updatedAtMs, now), writer: writer ?? null, history: historyAfter(state) };
}

/** Ce qui compte comme « contenu » d'une liste (pas le minuteur). */
const listContent = (l: TaskList) =>
  JSON.stringify([l.name, l.date, l.schedule, l.finishByMs, l.tasks.map((t) => [t.id, t.title, t.minutes, t.emoji, t.notes, t.plannedStart, t.finishByMs])]);

/** Date chaque liste dont le CONTENU a changé entre `prev` et `next` (pour le planificateur). */
export function stampLists(prev: AppState | null, next: AppState, now: Ms): AppState {
  if (!prev || !next || prev === next) return next;
  let changed = false;
  const lists = next.lists.map((l) => {
    const p = prev.lists.find((x) => x.id === l.id);
    if (p && listContent(p) === listContent(l)) return l;
    changed = true;
    return { ...l, updatedAtMs: now };
  });
  return changed ? { ...next, lists } : next;
}

/** Date une modification `prev → next` : l'état et les listes dont le contenu a changé reçoivent la même version. */
export function commitStamp(prev: AppState | null, next: AppState, now: Ms, writer: string | null): AppState {
  const t = nextStamp(Math.max(Number(prev && prev.updatedAtMs) || 0, Number(next.updatedAtMs) || 0), now);
  return { ...stampLists(prev, next, t), updatedAtMs: t, writer: writer ?? null, history: historyAfter(prev ?? next) };
}

/** Deux états sont-ils la même version ? */
export const sameVersion = (a: Pick<AppState, "updatedAtMs" | "writer"> | null | undefined, b: Pick<AppState, "updatedAtMs" | "writer"> | null | undefined): boolean =>
  !!a && !!b && a.updatedAtMs === b.updatedAtMs && (a.writer || null) === (b.writer || null);

type Item = { id: string };
type Clash = () => void;
const ignore: Clash = () => {};

/** Objet plat : chaque champ modifié d'un seul côté garde sa modification (champs `skip` : ceux du serveur). */
function mergeFields<T extends object>(local: T, remote: T, base: T | undefined, clash: Clash, skip: string[] = []): T {
  const out: Record<string, unknown> = {};
  const l = local as Record<string, unknown>, r = remote as Record<string, unknown>, b = base as Record<string, unknown> | undefined;
  for (const k of new Set([...Object.keys(r), ...Object.keys(l)])) {
    const lv = l[k], rv = r[k], bv = b ? b[k] : undefined;
    let v: unknown;
    if (skip.includes(k) || sameData(lv, bv)) v = rv;
    else if (sameData(rv, bv)) v = lv;
    else {
      v = rv;
      if (!sameData(lv, rv)) clash();
    }
    if (v !== undefined) out[k] = v;
  }
  return out as T;
}

/**
 * Éléments à identifiant (tâches, routines) : ajouts, suppressions, champs et ordre fusionnés.
 * `known` : ids que le serveur ou la base connaissaient (un élément absent du serveur mais connu a été
 * supprimé ailleurs, il ne doit pas revenir).
 */
function mergeItems<T extends Item>(lItems: T[], rItems: T[], bItems: T[] | null, known: Set<string>, clash: Clash): T[] {
  const bI = new Map((bItems || []).map((x) => [x.id, x]));
  const lI = new Map(lItems.map((x) => [x.id, x]));
  const rI = new Map(rItems.map((x) => [x.id, x]));
  const kept = new Map<string, T>();
  for (const x of rItems) {
    const bx = bI.get(x.id), lx = lI.get(x.id);
    if (bx && !lx) continue; // supprimé ici : la suppression l'emporte
    kept.set(x.id, lx ? mergeFields(lx, x, bx, clash) : x);
  }
  for (const x of lItems) {
    if (rI.has(x.id)) continue;
    if (bI.has(x.id) || known.has(x.id)) {
      // supprimé ailleurs : la suppression l'emporte, même si on l'avait modifié ici
      if (bI.has(x.id) && !sameData(x, bI.get(x.id))) clash();
      continue;
    }
    kept.set(x.id, x); // créé ici
  }
  // ordre : celui du côté qui a réordonné les éléments communs ; les nouveaux s'insèrent avant leur voisin d'après
  const common = (arr: T[]) => arr.map((x) => x.id).filter((id) => bI.has(id) && lI.has(id) && rI.has(id));
  const lMoved = !sameData(common(lItems), common(bItems || []));
  const rMoved = !sameData(common(rItems), common(bItems || []));
  const [first, second] = lMoved && !rMoved ? [lItems, rItems] : [rItems, lItems];
  const seq = first.map((x) => x.id).filter((id) => kept.has(id));
  const ids = second.map((x) => x.id);
  ids.forEach((id, i) => {
    if (!kept.has(id) || seq.includes(id)) return;
    let at = -1;
    for (let j = i + 1; j < ids.length && at < 0; j++) {
      const k = seq.indexOf(ids[j]);
      if (k >= 0) at = k;
    }
    seq.splice(at < 0 ? seq.length : at, 0, id);
  });
  return seq.map((id) => kept.get(id)!);
}

/** Réunion de deux journaux, sans doublon, triés du plus récent au plus ancien. */
function unionBy<T>(a: T[], b: T[], key: (x: T) => string, time: (x: T) => number, max?: number): T[] {
  const seen = new Set<string>(), out: T[] = [];
  for (const x of [...a, ...b]) {
    const k = key(x);
    if (seen.has(k)) continue;
    seen.add(k);
    out.push(x);
  }
  out.sort((x, y) => (time(y) || 0) - (time(x) || 0));
  return max ? out.slice(0, max) : out;
}

/**
 * Tâches que `side` a terminées ou supprimées depuis `base` (et qui n'y sont plus nulle part) :
 *  - elles étaient dans une liste ou dans « Plus tard » de la base ;
 *  - ou elles sont dans ses terminées ou son journal des suppressions, et pas dans ceux de la base
 *    (utile quand la base est ancienne : une tâche créée puis supprimée depuis).
 * Celles d'une liste supprimée en entier ne comptent pas : la règle des listes s'applique (supprimée
 * d'un côté et modifiée de l'autre, elle est gardée).
 */
function removedTasks(base: AppState | null, side: AppState): string[] {
  const present = new Set([...side.lists.flatMap((l) => l.tasks.map((t) => t.id)), ...side.later.map((t) => t.id)]);
  const sideLists = new Set(side.lists.map((l) => l.id));
  const out: string[] = [];
  if (base) {
    for (const l of base.lists) if (sideLists.has(l.id)) for (const t of l.tasks) if (!present.has(t.id)) out.push(t.id);
    for (const t of base.later) if (!present.has(t.id)) out.push(t.id);
  }
  const ended = (s: AppState | null) => new Set(s ? [...s.done.map((t) => t.id), ...s.trash.filter((t) => t.how === "delete").map((t) => t.id)] : []);
  const before = ended(base);
  for (const id of ended(side)) if (!before.has(id) && !present.has(id)) out.push(id);
  return out;
}

/** Sans les champs de version. */
const withoutVersion = (s: AppState) => ({ ...s, updatedAtMs: 0, writer: null, history: [] });

/** Fusion à trois voies (voir en tête de fichier). Renvoie le serveur tel quel s'il n'y a rien de neuf. */
export function mergeStates(local: AppState, remote: AppState, base: AppState | null, now: Ms, writer: string | null): { state: AppState; conflicts: string[] } {
  const B = base || null;
  const bLists = new Map((B ? B.lists : []).map((l) => [l.id, l]));
  const lLists = new Map(local.lists.map((l) => [l.id, l]));
  const rIds = new Set(remote.lists.map((l) => l.id));
  // tâches que le serveur ou la base connaissent, où qu'elles soient
  const known = new Set<string>();
  for (const l of remote.lists) for (const t of l.tasks) known.add(t.id);
  for (const t of [...remote.later, ...remote.done, ...(remote.trash || [])]) known.add(t.id);
  if (B) for (const l of B.lists) for (const t of l.tasks) known.add(t.id);
  if (B) for (const t of B.later) known.add(t.id);

  const conflicts: string[] = [];
  const lists: TaskList[] = [];
  for (const r of remote.lists) {
    const l = lLists.get(r.id), b = bLists.get(r.id);
    const rChanged = !b || !sameData(r, b);
    if (!l) {
      if (!b || rChanged) lists.push(r); // créée sur le serveur, ou modifiée là-bas après sa suppression ici
      continue; // supprimée ici, inchangée là-bas : reste supprimée
    }
    const lChanged = !b || !sameData(l, b);
    if (!lChanged || sameData(l, r)) {
      lists.push(r);
      continue;
    }
    if (!rChanged) {
      lists.push(l);
      continue;
    }
    let clashed = false;
    const clash = b ? () => { clashed = true; } : ignore;
    const { tasks: lt, ...lf } = l, { tasks: rt, ...rf } = r, { tasks: bt, ...bf } = b || ({ tasks: [] } as unknown as TaskList);
    const merged = { ...mergeFields(lf, rf, b ? bf : undefined, clash, ["updatedAtMs"]), tasks: mergeItems(lt, rt, bt, known, clash) } as TaskList;
    if (merged.active && !merged.tasks.some((t) => t.id === merged.active!.taskId)) merged.active = null;
    lists.push(merged);
    if (clashed) conflicts.push(r.name);
  }
  local.lists.forEach((l, i) => {
    if (rIds.has(l.id)) return;
    const b = bLists.get(l.id);
    if (b && sameData(l, b)) return; // supprimée sur le serveur, inchangée ici
    const before = local.lists.slice(0, i).reverse().find((x) => lists.some((y) => y.id === x.id));
    const at = before ? lists.findIndex((y) => y.id === before.id) + 1 : 0;
    lists.splice(at, 0, l); // créée ici (ou modifiée ici après sa suppression là-bas), à sa place
  });
  if (!lists.length) lists.push(remote.lists[0] || local.lists[0]);
  // une tâche terminée ou supprimée d'un côté ne revient pas parce que l'autre côté l'a déplacée
  // (dans une autre liste, ou via « Plus tard »)
  const removed = new Set([...removedTasks(B, local), ...removedTasks(B, remote)]);
  if (removed.size) {
    for (let i = 0; i < lists.length; i++) {
      const l = lists[i];
      if (!l.tasks.some((t) => removed.has(t.id))) continue;
      const tasks = l.tasks.filter((t) => !removed.has(t.id));
      lists[i] = { ...l, tasks, active: l.active && tasks.some((t) => t.id === l.active!.taskId) ? l.active : null };
    }
  }

  const inLists = new Set(lists.flatMap((l) => l.tasks.map((t) => t.id)));
  // une tâche rouverte (de nouveau dans une liste) n'est plus terminée ; une tâche terminée n'est plus « pour plus tard »
  const done = unionBy(remote.done, local.done, (t) => t.id, (t) => t.completedAtMs).filter((t) => !inLists.has(t.id));
  const doneIds = new Set(done.map((t) => t.id));
  const later = mergeItems(local.later, remote.later, B ? B.later : null, known, ignore).filter((t) => !inLists.has(t.id) && !doneIds.has(t.id) && !removed.has(t.id));
  const routineIds = new Set([...remote.routines, ...(B ? B.routines : [])].map((x) => x.id));
  const routines = mergeItems(local.routines, remote.routines, B ? B.routines : null, routineIds, ignore);
  const agendaIds = new Set([...remote.agenda, ...(B ? B.agenda : [])].map((x) => x.id));
  const agenda = sortAgenda(mergeItems(local.agenda, remote.agenda, B ? B.agenda : null, agendaIds, ignore));
  const settings = mergeFields(local.settings, remote.settings, B ? B.settings : undefined, ignore);
  const trash = unionBy(remote.trash || [], local.trash || [], (t) => t.id + "@" + t.deletedAtMs, (t) => t.deletedAtMs, TRASH_MAX);
  const requests = unionBy(remote.requests || [], local.requests || [], (x) => x.id, (x) => x.atMs, REQUESTS_MAX);

  const merged: AppState = { ...remote, lists, later, done, trash, requests, routines, agenda, settings };
  // la liste ouverte est la même sur tous les appareils : celle choisie en dernier (ici si on en a changé)
  const exists = (id: string) => lists.some((l) => l.id === id);
  const switchedHere = !B || local.currentListId !== B.currentListId;
  merged.currentListId = switchedHere && exists(local.currentListId) ? local.currentListId
    : exists(remote.currentListId) ? remote.currentListId
    : exists(local.currentListId) ? local.currentListId : lists[0].id;
  // l'union des deux historiques peut dépasser la taille permise : on la recompacte
  const compacted = compactHistory(merged, now);
  if (compacted !== merged) Object.assign(merged, { done: compacted.done, trash: compacted.trash });
  // rien de plus que le serveur : on reprend sa version telle quelle (pas de nouvelle écriture)
  if (sameData(withoutVersion(normalizeState(merged)), withoutVersion(normalizeState(remote)))) return { state: remote, conflicts };
  const t = nextStamp(Math.max(Number(local.updatedAtMs) || 0, Number(remote.updatedAtMs) || 0), now);
  // la fusion descend des deux versions
  const ids = [...historyAfter(local), ...historyAfter(remote)];
  const history = [...new Set(ids)].sort((a, b) => versionTime(b) - versionTime(a)).slice(0, HISTORY_MAX);
  return { state: normalizeState(stampLists(remote, { ...merged, updatedAtMs: t, writer: writer ?? null, history }, t)), conflicts };
}

/** Garde, dans un état reçu du serveur, les signaux de fin déjà donnés sur cet appareil. */
export function carryLocalFlags(local: AppState | null, remote: AppState): AppState {
  if (!local || !remote) return remote;
  let changed = false;
  const lists = remote.lists.map((rl) => {
    const ll = local.lists.find((x) => x.id === rl.id);
    if (ll && rl.active && ll.alertedTaskId === rl.active.taskId && rl.alertedTaskId !== ll.alertedTaskId) {
      changed = true;
      return { ...rl, alertedTaskId: ll.alertedTaskId };
    }
    return rl;
  });
  return changed ? { ...remote, lists } : remote;
}
