/**
 * Le battement de l'appli (4 fois par seconde) : signaux de fin et d'avertissement, passage
 * automatique à la tâche suivante, puis mise à jour des minuteurs et des heures affichées.
 */
import * as D from "../domain/index.ts";
import { app, commit, cur, liveUpdate, now, onLiveUpdate, state } from "./app.ts";
import { celebrate, flashTimeUp, showToast } from "./feedback.ts";
import { playSound } from "../infrastructure/audio.ts";
import { deviceId as storedDeviceId, alarmScope } from "../infrastructure/storage.ts";

/** Variables exposées aux tests de bout en bout. */
const testHooks = window as unknown as { __sablierChimes: number; __sablierWarns: number };
testHooks.__sablierChimes = 0;
testHooks.__sablierWarns = 0;

const warned = new Set<string>();
let localOnly = false;
const deviceId = storedDeviceId();

export const alarmOptions = () => ({ deviceId, onlyMine: alarmScope() === "mine" });

/** Sans synchro (données locales seulement), les signaux n'attendent pas le serveur. */
export const setLocalOnly = (on: boolean): void => {
  localOnly = on;
};

/**
 * Données assez fraîches pour sonner ? Au lancement et au retour sur l'appli, on attend la version du
 * serveur (4 s au plus) : sinon on sonnerait pour une tâche déjà terminée sur un autre appareil.
 */
const alertsReady = (): boolean => app.sync.isFresh || localOnly || Date.now() - app.sync.staleSince > 4000;

function onWarn(w: { listId: string; taskId: string }): void {
  testHooks.__sablierWarns++;
  if (state().settings.sound) playSound(state().settings.soundType, 0.45);
  const l = D.getList(state(), w.listId), task = l?.tasks.find((x) => x.id === w.taskId);
  if (l && l.id !== cur().id) showToast(`⏳ ${l.name} — « ${task ? task.title : ""} » : bientôt fini`);
}

function onTimeUp(): void {
  testHooks.__sablierChimes++;
  if (state().settings.sound) playSound(state().settings.soundType);
  flashTimeUp();
}

/** Signaux et passage automatique ; renvoie true si l'état a changé (et a donc été réaffiché). */
function checkTimers(t: number): boolean {
  if (!alertsReady()) return false;
  for (const w of D.warnDue(state(), t)) {
    if (warned.has(w.key)) continue;
    warned.add(w.key);
    onWarn(w);
  }
  const advanced = D.advanceTimeUp(state(), t);
  if (advanced.completed.length) {
    const before = state();
    const titleOf = (id: string) => before.lists.flatMap((l) => l.tasks).find((x) => x.id === id)?.title || "";
    const cleared = [...new Set(advanced.completed.map((c) => c.listId))].map((id) => D.getList(before, id)).filter((l) => l && D.isListCleared(advanced.state, l.id));
    commit(advanced.state, { auto: true });
    cleared.forEach((l) => celebrate(l!.name, state().settings));
    showToast(advanced.completed.map((c) => `✓ « ${titleOf(c.taskId)} » terminée`).join(" · "));
    advanced.completed.forEach(onTimeUp);
    return true;
  }
  const up = D.checkTimeUp(state(), t);
  if (up.fired.length) {
    const msgs = up.fired.map((f) => {
      const l = D.getList(up.state, f.listId);
      const task = l?.tasks.find((x) => x.id === f.taskId);
      return `⏰ ${l ? l.name : ""} — « ${task ? task.title : ""} » : temps écoulé`;
    });
    commit(up.state, { auto: true });
    showToast(msgs.join(" · "));
    up.fired.forEach(onTimeUp);
    return true;
  }
  return false;
}

/** Titre de l'onglet : le minuteur qui finit le plus tôt. */
export function initTabTitle(): void {
  onLiveUpdate((t) => {
    document.title = D.tabTitle(state(), t);
  });
}

export function beat(): void {
  const t = now();
  if (!checkTimers(t)) liveUpdate(t);
}

/**
 * Démarre le battement. Un trou de plus de 15 s entre deux battements veut dire que l'appareil
 * dormait (veille, onglet gelé) : `onWake` est appelé.
 */
export function startHeartbeat(onWake: () => void): void {
  let lastBeat = Date.now();
  setInterval(() => {
    const t = Date.now();
    if (t - lastBeat > 15000) onWake();
    lastBeat = t;
    beat();
  }, 250);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) beat();
  });
}
