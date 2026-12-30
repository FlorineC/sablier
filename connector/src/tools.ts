/**
 * Outils du connecteur Sablier pour les demandes ponctuelles : lecture et modification de l'état de
 * l'appli, avec la logique métier de l'appli elle-même (src/domain). Chaque modification passe par
 * store.update(), qui l'applique sans écraser une écriture faite entre-temps.
 */
import * as C from "../../src/domain/index.ts";
import type { AppState, Routine, RoutineTiming, Task, TaskList, TaskPatch } from "../../src/domain/index.ts";
import { finalizeChange } from "../../src/application/store.ts";
import type { Store } from "./firebase.ts";
import { fmtTime, fmtDateTime, nextAt, todayAt, sameLocalDay, dateAt } from "./time.ts";

export class ToolError extends Error {}

/** Arguments d'un outil, tels qu'envoyés par Claude (non vérifiés). */
type Args = Record<string, any>;
/** Résultat d'une opération : le nouvel état, le message, la liste à montrer. */
interface Change {
  state: AppState;
  message: string;
  listId?: string;
  /** Message si rien n'a changé. */
  unchanged?: string;
}
const WRITER = "claude-connecteur";

// ---------------------------------------------------------------- références
const norm = (s: unknown): string => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ").trim();
const quoteList = (ls: TaskList[]) => ls.map((l) => `« ${l.name} »`).join(", ");

function findList(state: AppState, ref: unknown): TaskList {
  if (ref === undefined || ref === null || String(ref).trim() === "") return C.currentList(state);
  const r = norm(ref);
  let l: TaskList | undefined = state.lists.find((x) => x.id === ref) || state.lists.find((x) => norm(x.name) === r);
  if (!l) {
    const c = state.lists.filter((x) => norm(x.name).includes(r));
    if (c.length > 1) throw new ToolError(`Plusieurs listes correspondent à « ${ref} » : ${quoteList(c)}.`);
    l = c[0];
  }
  if (!l) throw new ToolError(`Liste « ${ref} » introuvable. Listes existantes : ${quoteList(state.lists)}.`);
  return l;
}

// Tâche par identifiant, par position (« 2 », « #2 » : 1 = tâche en cours ou prochaine) ou par titre.
interface Found {
  list: TaskList;
  task: Task;
  index: number;
}

function findTask(state: AppState, ref: unknown, listRef?: unknown): Found {
  if (ref === undefined || ref === null || String(ref).trim() === "") throw new ToolError("Précise la tâche (identifiant, position ou titre).");
  const lists = listRef ? [findList(state, listRef)] : [C.currentList(state), ...state.lists.filter((l) => l.id !== state.currentListId)];
  for (const l of state.lists) {
    const i = l.tasks.findIndex((t) => t.id === ref);
    if (i >= 0) return { list: l, task: l.tasks[i], index: i };
  }
  const pos = String(ref).trim().match(/^#?(\d+)$/);
  if (pos) {
    const l = lists[0], i = Number(pos[1]) - 1;
    if (!l.tasks[i]) throw new ToolError(`Pas de tâche n° ${pos[1]} dans « ${l.name} » (${l.tasks.length} tâche${l.tasks.length > 1 ? "s" : ""}).`);
    return { list: l, task: l.tasks[i], index: i };
  }
  const r = norm(ref);
  const pick = (pred: (x: Found) => boolean): Found[] => lists.flatMap((l) => l.tasks.map((t, i) => ({ list: l, task: t, index: i }))).filter(pred);
  let found = pick((x) => norm(x.task.title) === r);
  if (!found.length) found = pick((x) => norm(x.task.title).includes(r));
  // sans liste précisée, une correspondance dans la liste ouverte l'emporte
  if (found.length > 1 && !listRef) { const here = found.filter((x) => x.list.id === lists[0].id); if (here.length === 1) found = here; }
  if (found.length === 1) return found[0];
  if (found.length > 1) throw new ToolError(`Plusieurs tâches correspondent à « ${ref} » : ${found.map((x) => `« ${x.task.title} » (${x.list.name}, id ${x.task.id})`).join(" ; ")}. Utilise l'identifiant.`);
  throw new ToolError(`Tâche « ${ref} » introuvable${listRef ? ` dans « ${lists[0].name} »` : ""}.`);
}
function findLater(state: AppState, ref: unknown): Task {
  const r = norm(ref);
  const c = state.later.filter((t) => t.id === ref || norm(t.title) === r);
  const d = c.length ? c : state.later.filter((t) => norm(t.title).includes(r));
  if (d.length === 1) return d[0];
  if (!d.length) throw new ToolError(`« ${ref} » n'est pas dans « Plus tard ».`);
  throw new ToolError(`Plusieurs tâches « Plus tard » correspondent : ${d.map((t) => `« ${t.title} » (id ${t.id})`).join(" ; ")}.`);
}
function findRoutine(state: AppState, ref: unknown): Routine {
  const r = norm(ref);
  const c = state.routines.filter((x) => x.id === ref || norm(x.name) === r);
  const d = c.length ? c : state.routines.filter((x) => norm(x.name).includes(r));
  if (d.length === 1) return d[0];
  if (!d.length) throw new ToolError(`Routine « ${ref} » introuvable. Routines : ${state.routines.map((x) => `« ${x.name} »`).join(", ") || "aucune"}.`);
  throw new ToolError(`Plusieurs routines correspondent : ${d.map((x) => `« ${x.name} »`).join(", ")}.`);
}

// Durée : nombre = minutes ; texte = « 25 », « 25:00 », « 1:30:00 », « 1h30 », « 15m ».
function durationSec(v: unknown): number | null {
  if (v === undefined || v === null || v === "") return null;
  const sec = typeof v === "number" ? Math.round(v * 60) : C.parseDurationInput(String(v));
  if (sec === null || !C.isFiniteNumber(sec) || sec < 1) throw new ToolError(`Durée « ${v} » non reconnue (exemples : 25, "25:00", "1h30", "1:30:00").`);
  return Math.min(sec, C.MAX_MINUTES * 60);
}
function hourMs(now: number, v: unknown, tz: string, { future = true } = {}): number {
  const ms = future ? nextAt(now, v, tz) : todayAt(now, v, tz);
  if (ms === null) throw new ToolError(`Heure « ${v} » non reconnue (format HH:MM, ex. "15:30").`);
  return ms;
}

// ---------------------------------------------------------------- affichage
const plural = (n: number, w: string) => `${n} ${w}${n > 1 ? "s" : ""}`;
const timer = (sec: number) => C.fmtTimer(C.shownSec(sec));

function listStatus(state: AppState, l: TaskList): string {
  if (!l.active) return "pas démarrée";
  return C.isRunning(state, l.id) ? "minuteur en marche" : "en pause";
}

export function listView(state: AppState, l: TaskList, now: number, tz: string): string {
  const pl = C.plan(state, l.id, now);
  const rem = pl.tasks.reduce((a, x) => a + Math.max(0, x.adjustedSec), 0);
  const last = pl.tasks[pl.tasks.length - 1];
  const wanted = pl.segments.filter((g) => !g.rdv); // fins voulues (les rendez-vous sont indiqués sur leur tâche)
  const seg = wanted[wanted.length - 1];
  const head = [
    `Liste « ${l.name} » (id ${l.id})${l.id === state.currentListId ? " — ouverte dans l'appli" : ""} — ${listStatus(state, l)}`,
    l.tasks.length
      ? `${plural(l.tasks.length, "tâche")} · ${C.fmtDuration(Math.round(rem / 60))} restantes · fin estimée ${fmtTime(last.endAtMs, tz)}${seg ? ` · fin voulue ${fmtTime(seg.deadlineAtMs, tz)}${wanted.some((g) => g.late) ? " (dépassée)" : ""}` : ""}`
      : "Liste vide.",
  ];
  const rows: string[] = [];
  l.tasks.forEach((t, i) => {
    const x = pl.tasks[i];
    const el = C.elapsedSec(state, t.id, now);
    const isAct = l.active && l.active.taskId === t.id;
    const tag = isAct ? (C.isRunning(state, l.id) ? " · EN COURS" : " · EN PAUSE") : i === 0 ? " · prochaine" : "";
    const squeezed = x.factor < 0.9995;
    rows.push(`${i + 1}. ${t.emoji} ${t.title} — id ${t.id} — prévu ${C.fmtTimer(Math.round(t.minutes * 60))}${squeezed ? ` (ajusté ${timer(x.budgetSec)})` : ""}`
      + `${el > 0 ? ` · ${C.fmtTimer(el)} passées` : ""} · reste ${timer(x.adjustedSec)} · ${fmtTime(x.startAtMs, tz)}→${fmtTime(x.endAtMs, tz)}${tag}`
      + (t.plannedStart ? ` · ⏰ ${t.plannedStart}${(pl.segments.find((g) => g.endIndex === i - 1) || {}).late ? " (dépassée)" : ""}` : ""));
    const g = pl.segments.find((s) => s.endIndex === i);
    const own = C.isFiniteNumber(t.finishByMs) || (i === l.tasks.length - 1 && C.isFiniteNumber(l.finishByMs));
    if (g && own) {
      rows.push(`   ⚑ Fin voulue ${fmtTime(g.deadlineAtMs, tz)} — ${g.late ? "heure dépassée" : g.factor < 0.9995
        ? `${C.fmtDuration(Math.round(g.plannedSec / 60))} prévues pour ${C.fmtDuration(Math.round(g.availableSec / 60))} dispo (−${Math.round((1 - g.factor) * 100)} %)`
        : `dans les temps, marge ${C.fmtDuration(Math.max(0, Math.round((g.availableSec - g.plannedSec) / 60)))}`}`);
    }
  });
  return head.concat(rows).join("\n");
}

function overview(state: AppState, now: number, tz: string): string {
  const out = [`Il est ${fmtTime(now, tz)} (${fmtDateTime(now, tz).slice(0, 10)}).`, ""];
  out.push(`Listes (${state.lists.length}) :`);
  for (const l of state.lists) {
    const pl = C.plan(state, l.id, now);
    const a = C.activeTask(state, l.id);
    const rem = pl.tasks.reduce((s, x) => s + Math.max(0, x.adjustedSec), 0);
    const last = pl.tasks[pl.tasks.length - 1];
    const cur = a ? ` · ${C.isRunning(state, l.id) ? "en cours" : "en pause"} : ${a.emoji} ${a.title} (reste ${timer(pl.tasks[0].adjustedSec)})` : "";
    out.push(`- « ${l.name} » (id ${l.id})${l.id === state.currentListId ? " [ouverte]" : ""} : ${plural(l.tasks.length, "tâche")}`
      + `${l.tasks.length ? `, ${C.fmtDuration(Math.round(rem / 60))} restantes, fin ≈ ${fmtTime(last.endAtMs, tz)}` : ""}${cur}`);
  }
  out.push("");
  out.push(state.later.length ? `Plus tard (${state.later.length}) : ${state.later.map((t) => `${t.emoji} ${t.title} (${C.fmtTimer(Math.round(t.minutes * 60))})`).join(", ")}` : "Plus tard : vide.");
  out.push(state.routines.length
    ? `Routines : ${state.routines.map((r) => { const w = C.routineWindow(r); return `« ${r.name} » (${plural(r.items.length, "étape")}, ${C.fmtDuration(r.items.reduce((s, it) => s + it.minutes, 0))}${w ? `, ${w.start}→${w.end}` : ""})`; }).join(", ")}`
    : "Routines : aucune.");
  const today = state.done.filter((d) => sameLocalDay(d.completedAtMs, now, tz));
  out.push(`Terminées aujourd'hui : ${today.length}${today.length ? ` (${C.fmtTimer(Math.floor(today.reduce((s, d) => s + (d.spentSec || 0), 0)))} passées)` : ""}.`);
  return out.join("\n");
}

function routineView(r: Routine): string {
  const w = C.routineWindow(r);
  return [`Routine « ${r.name} » (id ${r.id}) — ${plural(r.items.length, "étape")}, ${C.fmtDuration(r.items.reduce((s, it) => s + it.minutes, 0))}`
    + (r.timing && w ? ` — ${r.timing.mode === "start" ? "commence" : "finit"} à ${r.timing.time} (${w.start}→${w.end})` : "")]
    .concat(r.items.map((it, i) => `${i + 1}. ${it.emoji} ${it.title} — ${C.fmtTimer(it.minutes * 60)}`)).join("\n");
}

// ---------------------------------------------------------------- schémas
const S = {
  liste: { type: "string", description: "Liste visée : nom (ou début du nom) ou identifiant. Par défaut : la liste ouverte dans l'appli." },
  tache: { type: "string", description: "Tâche : identifiant (le plus sûr), position dans la liste (« 1 » = tâche en cours ou prochaine) ou titre." },
  duree: { type: ["string", "number"], description: "Durée prévue : nombre = minutes, ou texte « 25 », « 25:00 », « 1:30:00 », « 1h30 »." },
  heure: { type: "string", description: "Heure locale au format HH:MM (ex. « 17:30 »)." },
};
const taskItem = {
  type: "object",
  properties: { titre: { type: "string" }, duree: S.duree, emoji: { type: "string", description: "Facultatif : sinon choisi d'après le titre." } },
  required: ["titre"],
};

export const TOOLS = [
  {
    name: "voir_sablier", title: "Voir Sablier",
    description: "Vue d'ensemble de Sablier (appli de listes de tâches minutées de l'utilisatrice) : heure actuelle, chaque liste (tâche en cours, temps restant, fin estimée), « Plus tard », routines, terminées aujourd'hui. À appeler en premier.",
    inputSchema: { type: "object", properties: {} },
    annotations: { readOnlyHint: true },
  },
  {
    name: "voir_liste", title: "Voir une liste",
    description: "Détail d'une liste : tâches dans l'ordre avec identifiant, durée prévue (et ajustée par une heure de fin voulue), temps passé, créneau estimé début→fin, jalons « Fin voulue ».",
    inputSchema: { type: "object", properties: { liste: S.liste } },
    annotations: { readOnlyHint: true },
  },
  {
    name: "ajouter_taches", title: "Ajouter des tâches",
    description: "Ajoute une ou plusieurs tâches (dans l'ordre donné) : en fin de liste, au début (juste après la tâche en cours), ou après une tâche précise. Peut créer la liste si elle n'existe pas.",
    inputSchema: {
      type: "object",
      properties: {
        liste: S.liste,
        taches: { type: "array", items: taskItem, minItems: 1 },
        position: { type: "string", enum: ["fin", "debut", "apres"], description: "Par défaut « fin »." },
        apres: { type: "string", description: "Avec position « apres » : la tâche après laquelle insérer (identifiant, position ou titre)." },
        creer_liste: { type: "boolean", description: "Créer la liste si elle n'existe pas (sans changer la liste ouverte dans l'appli)." },
      },
      required: ["taches"],
    },
  },
  {
    name: "modifier_tache", title: "Modifier une tâche",
    description: "Change le titre, la durée prévue, l'emoji d'une tâche, ou l'heure avant laquelle la finir (jalon « Fin voulue » placé juste après elle ; chaîne vide pour le retirer). Un emoji automatique suit le nouveau titre.",
    inputSchema: {
      type: "object",
      properties: { tache: S.tache, liste: S.liste, titre: { type: "string" }, duree: S.duree, emoji: { type: "string" }, finir_avant: { type: "string", description: "HH:MM, ou \"\" pour retirer l'heure." } },
      required: ["tache"],
    },
  },
  {
    name: "deplacer_tache", title: "Déplacer une tâche",
    description: "Réordonne une tâche : en faire la tâche en cours (« en_cours », démarre si la liste tournait), en tête de file (« haut »), en fin (« bas »), d'un cran (« monter », « descendre »), après une autre tâche (« apres »), ou vers une autre liste (« liste »). Les jalons « Fin voulue » restent à leur place.",
    inputSchema: {
      type: "object",
      properties: {
        tache: S.tache, liste: S.liste,
        vers: { type: "string", enum: ["en_cours", "haut", "bas", "monter", "descendre", "apres", "liste"] },
        apres: { type: "string", description: "Avec « apres » : la tâche de référence." },
        liste_cible: { type: "string", description: "Avec « liste » : la liste de destination." },
      },
      required: ["tache", "vers"],
    },
  },
  {
    name: "action_tache", title: "Terminer, supprimer, démarrer une tâche",
    description: "Action sur une tâche : « terminer » (archive avec son temps réel), « supprimer », « plus_tard » (mise de côté), « demarrer » (devient la tâche en cours et son minuteur démarre), « remettre_a_zero » (temps passé remis à zéro).",
    inputSchema: {
      type: "object",
      properties: { tache: S.tache, liste: S.liste, action: { type: "string", enum: ["terminer", "supprimer", "plus_tard", "demarrer", "remettre_a_zero"] } },
      required: ["tache", "action"],
    },
    annotations: { destructiveHint: true },
  },
  {
    name: "minuteur", title: "Minuteur d'une liste",
    description: "Minuteur de la tâche en cours d'une liste : « demarrer » / « reprendre », « pause », « terminer » (la tâche en cours), « passer » (l'envoie en fin de liste), « ajouter » des minutes (négatif pour retirer), « regler » le temps restant affiché.",
    inputSchema: {
      type: "object",
      properties: {
        liste: S.liste,
        action: { type: "string", enum: ["demarrer", "reprendre", "pause", "terminer", "passer", "ajouter", "regler"] },
        minutes: { type: "number", description: "Avec « ajouter »." },
        temps: { type: ["string", "number"], description: "Avec « regler » : temps restant (« 12:30 », « 20 »)." },
      },
      required: ["action"],
    },
  },
  {
    name: "heure_de_fin", title: "Heure de fin voulue",
    description: "Pose, change ou retire une heure de fin voulue (jalon) : les tâches jusqu'au jalon sont raccourcies au prorata pour finir à l'heure, sans changer leurs durées prévues. Par défaut après la dernière tâche. heure vide ou absente avec « retirer » pour enlever.",
    inputSchema: {
      type: "object",
      properties: {
        liste: S.liste,
        heure: S.heure,
        apres: { type: "string", description: "La tâche juste avant le jalon. Par défaut : la dernière de la liste." },
        retirer: { type: "boolean", description: "Retire le jalon placé après « apres », ou tous les jalons de la liste si « apres » est absent." },
      },
    },
  },
  {
    name: "gerer_listes", title: "Gérer les listes",
    description: "« creer » une liste, la « renommer », la « supprimer » (avec ses tâches ; impossible pour la dernière) ou l'« ouvrir » dans l'appli.",
    inputSchema: {
      type: "object",
      properties: { action: { type: "string", enum: ["creer", "renommer", "supprimer", "ouvrir"] }, liste: S.liste, nom: { type: "string", description: "Nom de la nouvelle liste, ou nouveau nom." } },
      required: ["action"],
    },
  },
  {
    name: "routines", title: "Routines",
    description: "Routines (listes types) : « voir », « creer » ou « modifier » (nom, étapes, horaire « commencer »/« finir » à HH:MM), « supprimer », « lancer » (crée une nouvelle liste et la démarre ; quand = maintenant, finir_a HH:MM → pose l'heure de fin voulue, commencer_a HH:MM → liste en pause), « charger » dans une liste existante.",
    inputSchema: {
      type: "object",
      properties: {
        action: { type: "string", enum: ["voir", "creer", "modifier", "supprimer", "lancer", "charger"] },
        routine: { type: "string", description: "Routine visée (nom ou identifiant)." },
        nom: { type: "string" },
        etapes: { type: "array", items: taskItem },
        horaire: { type: "object", properties: { mode: { type: "string", enum: ["aucun", "commencer", "finir"] }, heure: S.heure } },
        quand: { type: "string", enum: ["maintenant", "finir_a", "commencer_a"], description: "Avec « lancer ». Par défaut : l'horaire de la routine, sinon maintenant." },
        heure: S.heure,
        liste: S.liste,
        mode_chargement: { type: "string", enum: ["fin", "debut", "remplacer"], description: "Avec « charger ». Par défaut « fin »." },
      },
      required: ["action"],
    },
  },
  {
    name: "plus_tard", title: "Plus tard",
    description: "Tâches mises de côté : « voir », « reactiver » (remet la tâche dans une liste, à la fin), « supprimer ».",
    inputSchema: { type: "object", properties: { action: { type: "string", enum: ["voir", "reactiver", "supprimer"] }, tache: { type: "string" }, liste: S.liste }, required: ["action"] },
  },
  {
    name: "historique", title: "Tâches terminées",
    description: "Tâches terminées sur les N derniers jours (1 = aujourd'hui) : liste d'origine, heure, durée prévue et temps réel, avec les totaux.",
    inputSchema: { type: "object", properties: { jours: { type: "number", minimum: 1, maximum: 60 } } },
    annotations: { readOnlyHint: true },
  },
];

// ---------------------------------------------------------------- exécution
export async function runTool(name: string, args: Args, store: Store, { now = Date.now(), tz = "Europe/Paris" }: { now?: number; tz?: string } = {}): Promise<string> {
  const a: Args = args && typeof args === "object" ? args : {};
  const load = async (): Promise<AppState> => { const raw = await store.read(); return raw ? C.normalizeState(raw) : C.createState(); };
  // op(état) → { state, message, listId } ; état inchangé = rien n'est écrit
  const change = async (op: (s: AppState) => Change | Promise<Change>): Promise<string> => {
    let result: Change | null = null;
    const r = await store.update(async (raw) => {
      const cur = raw ? C.normalizeState(raw) : C.createState();
      result = await op(cur);
      if (!result.state || result.state === cur) return null;
      // heures prévues → instants (fuseau de Florine), version datée après celle lue (horloges décalées)
      return finalizeChange(cur, result.state, { now, writer: WRITER, toLocalMs: (d, hhmm) => (d ? dateAt(d, hhmm, tz) : todayAt(now, hhmm, tz)) });
    });
    const done = result as Change | null;
    if (!done) return "Rien à changer.";
    const s = r.after ? C.normalizeState(r.after) : C.createState();
    const l = done.listId ? s.lists.find((x) => x.id === done.listId) : null;
    return [r.changed ? done.message : done.unchanged || "Rien à changer.", l ? "\n" + listView(s, l, now, tz) : ""].join("\n").trim();
  };

  switch (name) {
    case "voir_sablier": return overview(await load(), now, tz);
    case "voir_liste": { const s = await load(); return listView(s, findList(s, a.liste), now, tz); }

    case "ajouter_taches": return change((s) => {
      const items = Array.isArray(a.taches) ? a.taches : [];
      if (!items.length) throw new ToolError("Donne au moins une tâche (taches: [{ titre, duree }]).");
      let st = s, l;
      try { l = findList(st, a.liste); } catch (e) {
        if (!a.creer_liste || !a.liste) throw e;
        const keep = st.currentListId;
        st = { ...C.createList(st, a.liste), currentListId: keep };
        l = st.lists[st.lists.length - 1];
      }
      const pos = a.position || "fin";
      let afterId = pos === "apres" ? findTask(st, a.apres, l.id).task.id : null;
      const added = [];
      for (const it of items) {
        const sec = durationSec(it.duree);
        const before = new Set(C.getList(st, l.id)!.tasks.map((t) => t.id));
        const next = C.addTask(st, l.id, { title: String(it.titre ?? ""), minutes: sec !== null ? Math.max(1, Math.round(sec / 60)) : undefined, emoji: it.emoji },
          { position: pos === "debut" && !afterId ? "top" : "bottom", afterId });
        if (next === st) throw new ToolError(`Titre vide ou invalide : « ${it.titre ?? ""} ».`);
        st = next;
        const t = C.getList(st, l.id)!.tasks.find((x) => !before.has(x.id))!;
        if (sec !== null && sec % 60) st = C.updateTask(st, t.id, { durationSec: sec });
        added.push(t);
        if (pos !== "fin") afterId = t.id; // les suivantes s'enchaînent derrière
      }
      return { state: st, listId: l.id, message: `${added.length > 1 ? `${added.length} tâches ajoutées` : "Tâche ajoutée"} dans « ${l.name} » : ${added.map((t) => `${t.emoji} ${t.title}`).join(", ")}.` };
    });

    case "modifier_tache": return change((s) => {
      const { list, task } = findTask(s, a.tache, a.liste);
      const patch: TaskPatch = {};
      if (a.titre !== undefined) patch.title = a.titre;
      if (a.emoji !== undefined && a.emoji !== "") patch.emoji = a.emoji;
      const sec = durationSec(a.duree);
      if (sec !== null) patch.durationSec = sec;
      let st = Object.keys(patch).length ? C.updateTask(s, task.id, patch) : s;
      if ("finir_avant" in a) st = C.setTaskFinishBy(st, task.id, a.finir_avant ? hourMs(now, a.finir_avant, tz) : null);
      return { state: st, listId: list.id, message: `« ${task.title} » modifiée.` };
    });

    case "deplacer_tache": return change((s) => {
      const { list, task, index } = findTask(s, a.tache, a.liste);
      let st;
      switch (a.vers) {
        case "en_cours": st = list.active ? C.promoteTask(s, list.id, task.id, now) : C.moveTaskToEdge(s, task.id, "top"); break;
        case "haut": st = C.moveTaskToEdge(s, task.id, "top"); break;
        case "bas": st = C.moveTaskToEdge(s, task.id, "bottom"); break;
        case "monter": st = C.moveTask(s, task.id, -1); break;
        case "descendre": st = C.moveTask(s, task.id, 1); break;
        case "apres": {
          const ref = findTask(s, a.apres, list.id).task;
          if (ref.id === task.id) throw new ToolError("Une tâche ne peut pas se placer après elle-même.");
          const ids = list.tasks.map((t) => t.id).filter((id) => id !== task.id);
          ids.splice(ids.indexOf(ref.id) + 1, 0, task.id);
          st = C.reorderTasks(s, list.id, ids);
          break;
        }
        case "liste": {
          const target = findList(s, a.liste_cible);
          st = C.moveTaskToList(s, task.id, target.id, now);
          return { state: st, listId: target.id, message: `« ${task.title} » déplacée vers « ${target.name} ».`, unchanged: "Déjà dans cette liste." };
        }
        default: throw new ToolError("« vers » doit valoir en_cours, haut, bas, monter, descendre, apres ou liste.");
      }
      return { state: st, listId: list.id, message: `« ${task.title} » déplacée.`, unchanged: index === 0 && list.active ? "C'est la tâche en cours : elle reste en tête." : "Déjà à cette place." };
    });

    case "action_tache": return change((s) => {
      const { list, task } = findTask(s, a.tache, a.liste);
      const actions: Record<string, () => [AppState, string]> = {
        terminer: () => [C.completeTask(s, list.id, now, task.id), `« ${task.title} » terminée.`],
        supprimer: () => [C.deleteTask(s, task.id, now), `« ${task.title} » supprimée.`],
        plus_tard: () => [C.moveToLater(s, task.id, now), `« ${task.title} » mise de côté (Plus tard).`],
        demarrer: () => [C.startTask(s, list.id, task.id, now), `« ${task.title} » démarrée.`],
        remettre_a_zero: () => [C.resetTime(s, task.id, now), `Temps de « ${task.title} » remis à zéro.`],
      };
      const act = actions[a.action];
      if (!act) throw new ToolError("action : terminer, supprimer, plus_tard, demarrer ou remettre_a_zero.");
      const [st, message] = act();
      return { state: st, listId: list.id, message, unchanged: "Déjà fait." };
    });

    case "minuteur": return change((s) => {
      const l = findList(s, a.liste);
      if (!l.tasks.length) throw new ToolError(`La liste « ${l.name} » est vide.`);
      const head = C.activeTask(s, l.id) || l.tasks[0];
      let st, message;
      switch (a.action) {
        case "demarrer": case "reprendre": st = C.startTask(s, l.id, null, now); message = `Minuteur de « ${l.name} » démarré (${head.title}).`; break;
        case "pause": st = C.pauseTask(s, l.id, now); message = `Minuteur de « ${l.name} » en pause.`; break;
        case "terminer": st = C.completeTask(s, l.id, now, head.id); message = `« ${head.title} » terminée.`; break;
        case "passer": st = C.skipTask(s, l.id, now); message = `« ${head.title} » envoyée en fin de liste.`; break;
        case "ajouter": {
          const m = Number(a.minutes);
          if (!C.isFiniteNumber(m) || !m) throw new ToolError("Donne « minutes » (ex. 5 ou -5).");
          const deadline = C.isFiniteNumber(l.finishByMs) || l.tasks.some((t) => C.isFiniteNumber(t.finishByMs));
          st = deadline ? C.setShownRemaining(s, l.id, Math.max(60, C.effectiveRemainingSec(s, head.id, now) + m * 60), now).state : C.adjustTime(s, l.id, m);
          message = `${m > 0 ? "+" : ""}${m} min sur « ${head.title} ».`;
          break;
        }
        case "regler": {
          const sec = durationSec(a.temps);
          if (sec === null) throw new ToolError("Donne « temps » (ex. « 12:30 » ou 20).");
          const r = C.setShownRemaining(s, l.id, sec, now);
          st = r.state;
          message = `Temps restant de « ${head.title} » réglé à ${C.fmtTimer(sec)}${r.capped ? " (limité par l'heure de fin voulue)" : ""}.`;
          break;
        }
        default: throw new ToolError("action : demarrer, reprendre, pause, terminer, passer, ajouter ou regler.");
      }
      return { state: st, listId: l.id, message, unchanged: a.action === "pause" ? "Le minuteur n'était pas en marche." : "Rien à changer." };
    });

    case "heure_de_fin": return change((s) => {
      const l = findList(s, a.liste);
      if (!l.tasks.length) throw new ToolError(`La liste « ${l.name} » est vide.`);
      if (a.retirer || !a.heure) {
        if (!a.retirer) throw new ToolError("Donne « heure » (HH:MM), ou « retirer: true ».");
        let st = s;
        if (a.apres) st = C.setTaskFinishBy(st, findTask(s, a.apres, l.id).task.id, null);
        else { for (const t of l.tasks) st = C.setTaskFinishBy(st, t.id, null); st = C.setListFinishBy(st, l.id, null); }
        return { state: st, listId: l.id, message: "Heure de fin voulue retirée.", unchanged: "Aucune heure de fin à retirer." };
      }
      const carrier = a.apres ? findTask(s, a.apres, l.id).task : l.tasks[l.tasks.length - 1];
      const ms = hourMs(now, a.heure, tz);
      return { state: C.setTaskFinishBy(s, carrier.id, ms), listId: l.id, message: `Fin voulue ${fmtTime(ms, tz)} après « ${carrier.title} ».` };
    });

    case "gerer_listes": return change((s) => {
      switch (a.action) {
        case "creer": {
          if (!String(a.nom || a.liste || "").trim()) throw new ToolError("Donne le nom de la liste (nom).");
          const keep = s.currentListId;
          const st = { ...C.createList(s, a.nom || a.liste), currentListId: keep };
          const l = st.lists[st.lists.length - 1];
          return { state: st, listId: l.id, message: `Liste « ${l.name} » créée.` };
        }
        case "renommer": { const l = findList(s, a.liste); return { state: C.renameList(s, l.id, a.nom), listId: l.id, message: `Liste renommée en « ${a.nom} ».` }; }
        case "supprimer": {
          const l = findList(s, a.liste);
          if (s.lists.length < 2) throw new ToolError("C'est la seule liste : elle ne peut pas être supprimée.");
          return { state: C.deleteList(s, l.id, now), message: `Liste « ${l.name} » supprimée (${plural(l.tasks.length, "tâche")}).` };
        }
        case "ouvrir": { const l = findList(s, a.liste); return { state: C.setCurrentList(s, l.id), listId: l.id, message: `« ${l.name} » ouverte dans l'appli.`, unchanged: "Déjà ouverte." }; }
        default: throw new ToolError("action : creer, renommer, supprimer ou ouvrir.");
      }
    });

    case "routines": {
      if (a.action === "voir") {
        const s = await load();
        if (a.routine) return routineView(findRoutine(s, a.routine));
        return s.routines.length ? s.routines.map(routineView).join("\n\n") : "Aucune routine.";
      }
      const items = (list: unknown) => (Array.isArray(list) ? list : []).map((it: Args) => {
        const sec = durationSec(it.duree);
        return { title: it.titre, emoji: it.emoji, minutes: sec !== null ? Math.max(1, Math.round(sec / 60)) : undefined };
      });
      const timing = (h: Args | undefined): RoutineTiming | null => {
        if (!h || !h.mode || h.mode === "aucun") return null;
        if (!h.heure || todayAt(now, h.heure, tz) === null) throw new ToolError("Horaire : donne « heure » au format HH:MM.");
        const [hh, mm] = String(h.heure).split(/[:hH.]/);
        return { mode: h.mode === "commencer" ? "start" : "end", time: `${String(Number(hh)).padStart(2, "0")}:${(mm || "00").padStart(2, "0")}` };
      };
      return change((s) => {
        switch (a.action) {
          case "creer": {
            const st = C.createRoutine(s, a.nom, items(a.etapes), timing(a.horaire));
            if (st === s) throw new ToolError("Donne un nom et au moins une étape.");
            return { state: st, message: routineView(st.routines[st.routines.length - 1]) + "\n(routine créée)" };
          }
          case "modifier": {
            const r = findRoutine(s, a.routine);
            const st = C.updateRoutine(s, r.id, {
              name: a.nom ?? r.name,
              items: a.etapes ? items(a.etapes) : r.items,
              timing: a.horaire ? timing(a.horaire) : r.timing,
            });
            return { state: st, message: routineView(st.routines.find((x) => x.id === r.id)!) + "\n(routine modifiée)" };
          }
          case "supprimer": { const r = findRoutine(s, a.routine); return { state: C.deleteRoutine(s, r.id), message: `Routine « ${r.name} » supprimée.` }; }
          case "lancer": {
            const r = findRoutine(s, a.routine);
            const quand = a.quand || (r.timing ? (r.timing.mode === "end" ? "finir_a" : "commencer_a") : "maintenant");
            const heure = a.heure || (r.timing && r.timing.time);
            let opts: { start: boolean; finishByMs: number | null } = { start: true, finishByMs: null };
            if (quand === "finir_a") {
              const at = hourMs(now, heure, tz, { future: false });
              if (at <= now) throw new ToolError(`${heure} est déjà passée.`);
              opts = { start: true, finishByMs: at };
            } else if (quand === "commencer_a") {
              const at = hourMs(now, heure, tz, { future: false });
              opts = { start: at <= now, finishByMs: null };
            }
            const st = C.launchRoutine(s, r.id, now, opts);
            const l = st.lists[st.lists.length - 1];
            return { state: st, listId: l.id, message: `Routine « ${r.name} » lancée${opts.start ? "" : " (en pause, à démarrer à l'heure)"}.` };
          }
          case "charger": {
            const r = findRoutine(s, a.routine);
            const l = findList(s, a.liste);
            const modes: Record<string, "append" | "top" | "replace"> = { fin: "append", debut: "top", remplacer: "replace" };
            const mode = modes[a.mode_chargement || "fin"];
            return { state: C.loadRoutine(s, r.id, l.id, mode), listId: l.id, message: `Routine « ${r.name} » chargée dans « ${l.name} ».` };
          }
          default: throw new ToolError("action : voir, creer, modifier, supprimer, lancer ou charger.");
        }
      });
    }

    case "plus_tard": {
      if (a.action === "voir" || !a.action) {
        const s = await load();
        return s.later.length ? s.later.map((t) => `- ${t.emoji} ${t.title} — id ${t.id} — ${C.fmtTimer(Math.round(t.minutes * 60))}`).join("\n") : "« Plus tard » est vide.";
      }
      return change((s) => {
        const t = findLater(s, a.tache);
        if (a.action === "reactiver") { const l = findList(s, a.liste); return { state: C.reactivateLater(s, t.id, l.id), listId: l.id, message: `« ${t.title} » remise dans « ${l.name} ».` }; }
        if (a.action === "supprimer") return { state: C.deleteLater(s, t.id), message: `« ${t.title} » supprimée.` };
        throw new ToolError("action : voir, reactiver ou supprimer.");
      });
    }

    case "historique": {
      const s = await load();
      const days = Math.max(1, Math.min(60, Math.round(Number(a.jours) || 1)));
      const from = todayAt(now - (days - 1) * 86400000, "00:00", tz);
      const items = s.done.filter((d) => d.completedAtMs >= from!).sort((x, y) => x.completedAtMs - y.completedAtMs);
      if (!items.length) return days === 1 ? "Aucune tâche terminée aujourd'hui." : `Aucune tâche terminée sur les ${days} derniers jours.`;
      const est = items.reduce((t, d) => t + Math.round(d.minutes * 60), 0), real = Math.floor(items.reduce((t, d) => t + (d.spentSec || 0), 0));
      return items.map((d) => `- ${fmtDateTime(d.completedAtMs, tz)} · ${d.emoji} ${d.title} (${d.listName}) — prévu ${C.fmtTimer(Math.round(d.minutes * 60))}, réel ${C.fmtTimer(Math.floor(d.spentSec || 0))}`)
        .concat([`Total : ${plural(items.length, "tâche")}, prévu ${C.fmtTimer(est)}, réel ${C.fmtTimer(real)}.`]).join("\n");
    }
    default: throw new ToolError(`Outil inconnu : ${name}`);
  }
}

export const INSTRUCTIONS = `Sablier est l'appli de listes de tâches minutées (timeboxing, façon Llama Life) de Florine, synchronisée entre son téléphone Android et le web. Chaque liste a une tâche en cours (en tête) avec un minuteur ; plusieurs listes peuvent tourner en parallèle. Les heures sont en heure de Paris.
Planifier une journée : list_routines / get_routine pour les modèles, get_day pour lire une date, write_day pour écrire la journée (mode replace la nuit, replace_pending pour replanifier sans toucher à ce qui est fait), add_tasks pour un petit ajout, get_history pour savoir ce qui a été fait (done) ou abandonné (deleted = à reporter). Ces outils répondent en JSON.
Planning de la semaine (onglet Planning, grosse maille, façon emploi du temps) : chaque fois que tu écris ou replanifies une journée, refais aussi avec write_week le planning de ce jour et des jours que cela change ; get_week pour le lire.
Les autres outils (voir_sablier, voir_liste, ajouter_taches, modifier_tache, minuteur…) servent aux demandes ponctuelles sur n'importe quelle liste.
Toute modification apparaît dans l'appli en une seconde : ne démarre, ne termine ou ne supprime rien sans que Florine l'ait demandé.`;
