/**
 * Le modèle de données de Sablier.
 *
 * Tout l'état de l'appli tient dans un seul objet `AppState`, enregistré tel quel en local et dans
 * Firestore (`users/{uid}`). Le domaine ne fait que des fonctions pures : chacune reçoit un état et
 * renvoie un NOUVEL état (ou le même objet si rien ne change). L'heure n'est jamais lue ici : elle
 * est passée en paramètre (`now`, en millisecondes depuis 1970).
 */

/** Instant, en millisecondes depuis le 1er janvier 1970 (comme `Date.now()`). */
export type Ms = number;
/** Heure du jour « HH:MM ». */
export type HHMM = string;
/** Jour « YYYY-MM-DD » (date locale). */
export type IsoDate = string;

export const SOURCE_KINDS = ["routine", "clickup", "cinepride", "goal", "calendar", "manual"] as const;
export type SourceKind = (typeof SOURCE_KINDS)[number];

/** D'où vient une tâche (renseigné par le planificateur Claude). */
export interface TaskSource {
  kind: SourceKind;
  ref?: string;
}

export interface Task {
  id: string;
  emoji: string;
  title: string;
  /** Durée prévue, en minutes (fractionnaire quand on a réglé le temps restant à la seconde). */
  minutes: number;
  /** Temps déjà passé, en secondes, sans compter la course en cours (voir `ActiveTimer`). */
  spentSec: number;
  /** « Fin voulue » posée juste après cette tâche : les tâches jusqu'à elle doivent finir avant. */
  finishByMs?: Ms;
  notes?: string;
  /** Heure prévue (rendez-vous) : la tâche doit commencer à cette heure. */
  plannedStart?: HHMM;
  /** L'heure prévue convertie en instant (le jour de la liste, ou le jour où elle a été posée). */
  plannedStartMs?: Ms;
  source?: TaskSource;
  createdBy?: "claude" | "florine";
  /**
   * Budget figé, en secondes (temps passé compris). Sous une heure limite, la tâche garde ce temps au
   * lieu d'être raccourcie au prorata : posé quand on règle son temps à la main (−5/+5, saisie).
   * Les autres tâches absorbent l'écart.
   */
  lockedBudgetSec?: number;
}

/** Minuteur d'une liste : la tâche en cours (toujours en tête de liste), en marche ou en pause. */
export interface ActiveTimer {
  taskId: string;
  /** Instant du dernier démarrage ; `null` = en pause. */
  startedAtMs: Ms | null;
  /** Appareil qui a lancé le minuteur (pour « alarmes seulement pour mes tâches »). */
  startedBy?: string;
}

export interface ListSchedule {
  mode: "start_at" | "end_at";
  time: HHMM;
}

export interface TaskList {
  id: string;
  name: string;
  tasks: Task[];
  active: ActiveTimer | null;
  /** Tâche dont la fin a déjà été signalée (pas de second signal). Propre à chaque appareil. */
  alertedTaskId: string | null;
  /** Fin voulue de toute la liste. */
  finishByMs?: Ms;
  /** Journée planifiée par Claude (liste datée). */
  date?: IsoDate;
  schedule?: ListSchedule;
  writtenBy?: "claude" | "florine";
  /** Dernière modification du CONTENU (tâches, titres, durées…), pas du minuteur. */
  updatedAtMs?: Ms;
}

export interface DoneTask extends Task {
  completedAtMs: Ms;
  listId: string;
  listName: string;
  date?: IsoDate;
}

export type RemovalKind = "delete" | "later" | "list";

/** Tâche sortie d'une liste sans être faite (journal pour le planificateur). */
export interface RemovedTask extends Task {
  deletedAtMs: Ms;
  how: RemovalKind;
  listId?: string;
  listName?: string;
  date?: IsoDate;
}

/** Réponse déjà donnée à une requête du connecteur (pour rejouer sans doublon). */
export interface RequestLog {
  id: string;
  atMs: Ms;
  result: string;
}

export interface RoutineItem {
  title: string;
  emoji: string;
  minutes: number;
}

export interface RoutineTiming {
  mode: "start" | "end";
  time: HHMM;
}

export interface Routine {
  id: string;
  name: string;
  items: RoutineItem[];
  timing?: RoutineTiming;
}

/** Grandes catégories du planning (une couleur chacune). */
export const AGENDA_KINDS = ["routine", "work", "study", "sport", "music", "film", "chores", "outing", "free", "pet", "other"] as const;
export type AgendaKind = (typeof AGENDA_KINDS)[number];

/** Un bloc du planning en grosse maille. `end` peut valoir « 24:00 ». */
export interface AgendaBlock {
  start: HHMM;
  end: HHMM;
  title: string;
  kind: AgendaKind;
  note?: string;
}

/** Un jour du planning ; `id` est sa date (la synchro fusionne donc jour par jour). */
export interface AgendaDay {
  id: IsoDate;
  /** Précision sur la journée : « télétravail », « repos »… */
  label?: string;
  blocks: AgendaBlock[];
}

export const THEMES = ["auto", "light", "dark"] as const;
export const CLOCK_STYLES = ["ring", "pie", "digital"] as const;
export const SOUNDS = ["chime", "bell", "bowl", "marimba", "harp"] as const;
export const ROUTINE_INSERTS = ["bottom", "top"] as const;
export const STYLES = ["modern", "skeuo", "brutal"] as const;
/** Intensité des couleurs du style Rétro : douces, ou vives comme Retroma. */
export const TINTS = ["soft", "vivid"] as const;
export const WARN_PERCENTS = [0, 10, 20, 25, 33, 50] as const;
/** Les 16 teintes du thème Obsidian Retroma, dans l'ordre du cercle chromatique. */
export const ACCENT_HEX = {
  red: "#d32f2f", vermillion: "#ff5722", orange: "#ff9800", amber: "#ffb300", yellow: "#ffeb3b", lime: "#8bc34a",
  green: "#4caf50", teal: "#009688", cyan: "#00bcd4", blue: "#2196f3", indigo: "#3f51b5", purple: "#673ab7",
  violet: "#9c27b0", magenta: "#e91e63", rose: "#f48fb1", gray: "#79777e",
} as const;
export type Accent = keyof typeof ACCENT_HEX;
export const ACCENTS = Object.keys(ACCENT_HEX) as Accent[];
/** Harmonies (Retroma) : deux couleurs d'appoint tirées de l'accent. */
export const HARMONIES = ["single", "analogous", "analogous-flip", "split", "split-flip", "triadic", "triadic-flip", "mono", "mono-flip"] as const;

export interface Settings {
  sound: boolean;
  autoStartNext: boolean;
  defaultMinutes: number;
  theme: (typeof THEMES)[number];
  showDone: boolean;
  clockStyle: (typeof CLOCK_STYLES)[number];
  accent: Accent;
  autoAdvance: boolean;
  routineInsert: (typeof ROUTINE_INSERTS)[number];
  soundType: (typeof SOUNDS)[number];
  warnPercent: (typeof WARN_PERCENTS)[number];
  style: (typeof STYLES)[number];
  harmony: (typeof HARMONIES)[number];
  tint: (typeof TINTS)[number];
}

export interface AppState {
  version: 3;
  lists: TaskList[];
  currentListId: string;
  later: Task[];
  done: DoneTask[];
  trash: RemovedTask[];
  requests: RequestLog[];
  routines: Routine[];
  /** Planning en grosse maille, trié par date. */
  agenda: AgendaDay[];
  settings: Settings;
  /** Version de l'état : instant de la dernière modification, strictement croissant (voir sync). */
  updatedAtMs: Ms;
  /** Versions dont celle-ci descend (« date:auteur », de la plus récente à la plus ancienne). */
  history: string[];
  /** Appareil (ou connecteur) auteur de cette version. */
  writer: string | null;
}

/** Durées prévues : bornes en minutes. */
export const MIN_MINUTES = 1;
export const MAX_MINUTES = 600;
export const NOTES_MAX = 1000;
/** Versions passées retenues dans `AppState.history`. */
export const HISTORY_MAX = 30;
export const MAIN_LIST_ID = "main";
export const MAIN_LIST_NAME = "Ma liste";
