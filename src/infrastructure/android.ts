/**
 * Appli Android (Capacitor) : alarmes à la fin des tâches (elles sonnent téléphone verrouillé),
 * notification « minuteur en cours », batterie, écran allumé. Dans un navigateur, tout est sans effet.
 */
import type { AppState, Ms } from "../domain/types.ts";
import { upcomingAlarms, ongoingInfo } from "../domain/alerts.ts";
import { isListRunning } from "../domain/running.ts";

/** API des plugins natifs (non typée). */
type Plugin = any;

function notifications(): Plugin | null {
  const cap = (window as any).Capacitor;
  const native = cap && typeof cap.isNativePlatform === "function" && cap.isNativePlatform();
  return (native && cap.Plugins && cap.Plugins.LocalNotifications) || null;
}

/** Plugin natif de l'appli (service de premier plan) : garde l'appli active tant qu'un minuteur tourne. */
function timerPlugin(): Plugin | null {
  if (!notifications()) return null;
  const cap = (window as any).Capacitor;
  return (cap.Plugins && cap.Plugins.SablierTimer) || (typeof cap.registerPlugin === "function" ? cap.registerPlugin("SablierTimer") : null);
}

export const isNative = (): boolean => !!notifications();

let ready: Promise<void> = Promise.resolve();
/** Les appels au plugin s'exécutent l'un après l'autre. */
let queue: Promise<unknown> = Promise.resolve();
let lastAlarmsKey: string | null = null;
let deliveredKey: string | null = null;
type Ongoing = NonNullable<ReturnType<typeof ongoingInfo>>;
let lastOngoing: Ongoing | "none" | null = null;

export function setupAlarms(): void {
  const ln = notifications();
  if (!ln) return;
  ready = (async () => {
    try {
      await ln.requestPermissions();
    } catch {
      // refusé : l'appli reste utilisable
    }
    try {
      await ln.createChannel({ id: "sablier", name: "Fin des tâches", importance: 5, visibility: 1, vibration: true });
    } catch {
      // ancien Android
    }
  })();
}

/** Notifications déjà affichées : on ne garde que celles de tâches encore en cours. */
function cleanDelivered(ln: Plugin, state: AppState): void {
  const live = state.lists.filter(isListRunning).map((l) => l.active!.taskId);
  const key = JSON.stringify(live);
  if (key === deliveredKey || typeof ln.getDeliveredNotifications !== "function") return;
  deliveredKey = key;
  queue = queue.then(async () => {
    try {
      const { notifications: shown } = await ln.getDeliveredNotifications();
      const stale = (shown || []).filter((n: any) => !(n.extra && live.includes(n.extra.taskId)));
      if (stale.length) await ln.removeDeliveredNotifications({ notifications: stale });
    } catch {
      // indisponible
    }
  });
}

/** Retour dans l'appli : les notifications affichées ne servent plus. */
export function clearDelivered(): void {
  const ln = notifications();
  if (!ln || typeof ln.removeAllDeliveredNotifications !== "function") return;
  deliveredKey = null;
  queue = queue.then(() => ln.removeAllDeliveredNotifications()).catch(() => {});
}

/** Programme les alarmes des tâches en cours (et des suivantes avec le passage automatique). */
export function syncAlarms(state: AppState, now: Ms, opts: { deviceId?: string; onlyMine?: boolean } = {}): void {
  const ln = notifications();
  if (!ln) return;
  cleanDelivered(ln, state);
  const alarms = upcomingAlarms(state, now, opts);
  const key = JSON.stringify(alarms.map((a) => [a.id, a.atMs, a.title, a.listName, a.kind]));
  if (key === lastAlarmsKey) return;
  lastAlarmsKey = key;
  queue = queue.then(async () => {
    await ready;
    try {
      const pending = await ln.getPending();
      if (pending.notifications.length) await ln.cancel({ notifications: pending.notifications.map((n: any) => ({ id: n.id })) });
      if (!alarms.length) return;
      await ln.schedule({
        notifications: alarms.map((a) => ({
          id: a.id,
          title: a.kind === "warn" ? `⏳ ${a.listName}` : `⏰ ${a.listName}`,
          body: a.kind === "warn" ? `${a.emoji} « ${a.title} » : plus que ${a.leftMin} min` : `${a.emoji} « ${a.title} » : temps écoulé`,
          channelId: "sablier",
          autoCancel: true, // toucher la notification la retire
          extra: { taskId: a.taskId, listId: a.listId, kind: a.kind },
          schedule: { at: new Date(a.atMs), allowWhileIdle: true },
        })),
      });
    } catch {
      // notification indisponible
    }
  });
}

/** Boutons de la notification « minuteur en cours » (pause, terminer). */
export function setupOngoing(onAction: (d: { action?: string; listId?: string }) => void): void {
  const tp = timerPlugin();
  if (!tp || typeof tp.addListener !== "function") return;
  try {
    tp.addListener("action", (d: any) => onAction(d || {}));
  } catch {
    // indisponible
  }
}

export function syncOngoing(state: AppState, now: Ms, { enabled = true }: { enabled?: boolean } = {}): void {
  const tp = timerPlugin();
  if (!tp) return;
  const info = enabled ? ongoingInfo(state, now) : null;
  if (!info) {
    if (lastOngoing !== "none") {
      lastOngoing = "none";
      Promise.resolve(tp.hide()).catch(() => {});
    }
    return;
  }
  const prev = lastOngoing && lastOngoing !== "none" ? lastOngoing : null;
  if (prev && prev.listId === info.listId && prev.title === info.title && prev.text === info.text && Math.abs(prev.endAtMs - info.endAtMs) < 1500) return;
  lastOngoing = info;
  Promise.resolve(tp.show(info)).catch(() => {
    lastOngoing = null; // refusé en arrière-plan : réessayé au prochain rendu
  });
}

export async function batteryStatus(): Promise<{ unrestricted: boolean } | null> {
  const tp = timerPlugin();
  if (!tp || typeof tp.batteryStatus !== "function") return null;
  try {
    return await tp.batteryStatus();
  } catch {
    return null;
  }
}

export function openBatterySettings(): void {
  const tp = timerPlugin();
  if (tp && typeof tp.openBatterySettings === "function") Promise.resolve(tp.openBatterySettings()).catch(() => {});
}

export function keepAwake(on: boolean): void {
  const tp = timerPlugin();
  if (tp && typeof tp.keepAwake === "function") Promise.resolve(tp.keepAwake({ on: !!on })).catch(() => {});
}
