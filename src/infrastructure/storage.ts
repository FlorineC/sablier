/**
 * Ce que l'appli garde sur l'appareil (localStorage). Toutes les clés sont ici.
 * Le stockage peut être indisponible ou plein : chaque accès est protégé et l'appli continue sans.
 */
import type { AppState } from "../domain/types.ts";
import { createState } from "../domain/state.ts";
import { normalizeState } from "../domain/normalize.ts";
import { newId } from "../domain/util.ts";
import type { SyncMemory } from "../application/sync-engine.ts";

const KEYS = {
  /** L'état de l'appli (même clé depuis la v2 : les anciennes données sont migrées à la lecture). */
  state: "sablier.v2",
  /** Mémoire de la synchro : dernière version connue du serveur, envois non confirmés. */
  syncMemory: "sablier.syncBase",
  /** Identifiant persistant de l'appareil. */
  device: "sablier.device",
  /** Configuration Firebase collée dans l'appli. */
  firebaseConfig: "sablier.firebaseConfig",
  recentEmoji: "sablier.recentEmoji",
  /** Appli Android : notification « minuteur en cours » (on/off). */
  ongoing: "sablier.ongoing",
  /** Appli Android : alarmes de toutes les tâches, ou seulement de celles lancées ici. */
  agendaMode: "sablier.agendaMode",
  alarmScope: "sablier.alarmScope",
  /** Apparence affichée, relue par index.html avant le premier affichage. */
  look: "sablier.look",
} as const;

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // stockage indisponible ou plein
  }
}
function readJson(key: string): unknown {
  try {
    return JSON.parse(read(key) ?? "null");
  } catch {
    return null;
  }
}

export function loadState(): AppState {
  try {
    return normalizeState(readJson(KEYS.state));
  } catch {
    return createState();
  }
}
export const saveState = (state: AppState): void => write(KEYS.state, JSON.stringify(state));

export function loadSyncMemory(accountKey: string): SyncMemory | null {
  const raw = readJson(KEYS.syncMemory) as { key?: string; state?: unknown; unconfirmed?: unknown; unconfirmedStates?: unknown; lastUnconfirmed?: unknown } | null;
  if (!raw || raw.key !== accountKey || !raw.state) return null;
  const unconfirmed = Array.isArray(raw.unconfirmed) ? raw.unconfirmed.filter((v) => v && typeof v.updatedAtMs === "number") : [];
  // `lastUnconfirmed` : enregistré par la v26
  const contents = Array.isArray(raw.unconfirmedStates) ? raw.unconfirmedStates : raw.lastUnconfirmed ? [raw.lastUnconfirmed] : [];
  return { base: normalizeState(raw.state), unconfirmed, unconfirmedStates: contents.map((x) => normalizeState(x)) };
}
export function saveSyncMemory(accountKey: string, memory: SyncMemory): void {
  write(KEYS.syncMemory, JSON.stringify({ key: accountKey, state: memory.base, unconfirmed: memory.unconfirmed, unconfirmedStates: memory.unconfirmedStates }));
}

/** Appareil (persistant) : sert à savoir quel téléphone a lancé un minuteur. */
export function deviceId(): string {
  let id = read(KEYS.device);
  if (!id) {
    id = newId();
    write(KEYS.device, id);
    if (read(KEYS.device) !== id) return id; // stockage indisponible : identifiant de la session
  }
  return id;
}

/** Session de l'appli (un onglet) : auteur des versions écrites. */
export function sessionId(): string {
  try {
    let id = sessionStorage.getItem("sablier.client");
    if (!id) {
      id = newId();
      sessionStorage.setItem("sablier.client", id);
    }
    return id;
  } catch {
    return newId();
  }
}

export const loadFirebaseConfig = (): unknown => readJson(KEYS.firebaseConfig);
export const hasSavedFirebaseConfig = (): boolean => read(KEYS.firebaseConfig) !== null;
export const saveFirebaseConfig = (cfg: object | null): void => write(KEYS.firebaseConfig, cfg ? JSON.stringify(cfg) : null);

export function recentEmoji(): string[] {
  const r = readJson(KEYS.recentEmoji);
  return Array.isArray(r) ? r.filter((x) => typeof x === "string") : [];
}
export function pushRecentEmoji(emoji: string): void {
  write(KEYS.recentEmoji, JSON.stringify([emoji, ...recentEmoji().filter((x) => x !== emoji)].slice(0, 16)));
}

export const ongoingEnabled = (): boolean => read(KEYS.ongoing) !== "off";
export const setOngoingEnabled = (on: boolean): void => write(KEYS.ongoing, on ? "on" : "off");
export const alarmScope = (): string => read(KEYS.alarmScope) || "all";
export const setAlarmScope = (scope: string): void => write(KEYS.alarmScope, scope);

/** Planning : vue « semaine » ou « jour », propre à l'appareil. */
export const agendaMode = (): "week" | "day" => (read(KEYS.agendaMode) === "day" ? "day" : "week");
export const setAgendaMode = (mode: "week" | "day"): void => write(KEYS.agendaMode, mode);

/** Apparence (attributs de la page et variables de couleurs) : écrite seulement si elle a changé. */
let savedLook: string | null = null;
export function saveLook(look: { data: Record<string, string>; palette: string }): void {
  const json = JSON.stringify(look);
  if (json === savedLook) return;
  savedLook = json;
  write(KEYS.look, json);
}
