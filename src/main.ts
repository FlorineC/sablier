/**
 * Sablier — démarrage de l'appli : l'état enregistré, le magasin, la synchronisation, les vues, le
 * battement du minuteur. Rien d'autre ici : chaque partie est dans son module (voir ARCHITECTURE.md).
 */
import * as D from "./domain/index.ts";
import { Store } from "./application/store.ts";
import { SyncEngine } from "./application/sync-engine.ts";
import * as storage from "./infrastructure/storage.ts";
import * as android from "./infrastructure/android.ts";
import { app, commit, cur, now, onRender, render, state } from "./ui/app.ts";
import { $ } from "./ui/dom.ts";
import { decorateStaticIcons } from "./ui/icons.ts";
import { buildDialMarks } from "./ui/dial.ts";
import { initFeedback, showToast } from "./ui/feedback.ts";
import { loadEmojiData } from "./ui/emoji.ts";
import { initSheets } from "./ui/sheets/sheets.ts";
import { initEmojiPicker } from "./ui/sheets/emoji-picker.ts";
import { initTaskSheet } from "./ui/sheets/task-sheet.ts";
import { initDeadlineSheet } from "./ui/sheets/deadline-sheet.ts";
import { initLaunchSheet } from "./ui/sheets/launch-sheet.ts";
import { initSmallSheets } from "./ui/sheets/small-sheets.ts";
import { initLayout } from "./ui/views/layout.ts";
import { initListBar } from "./ui/views/list-bar.ts";
import { initSummary } from "./ui/views/summary.ts";
import { initNowCard } from "./ui/views/now-card.ts";
import { initQueue } from "./ui/views/queue.ts";
import { initDrag } from "./ui/views/drag.ts";
import { initAgenda } from "./ui/views/agenda.ts";
import { initHistoryViews } from "./ui/views/history-views.ts";
import { initRoutines } from "./ui/views/routines.ts";
import { initRoutineEditor } from "./ui/views/routine-editor.ts";
import { initSettings, renderBattery } from "./ui/views/settings.ts";
import { initFocus } from "./ui/views/focus.ts";
import { initKeyboard } from "./ui/keyboard.ts";
import { alarmOptions, initTabTitle, startHeartbeat } from "./ui/live.ts";
import { connectToServer, initAccount, showSyncStatus } from "./ui/account.ts";
import { completeIn } from "./ui/actions.ts";

const win = window as unknown as Record<string, number | undefined>;

// ---------------------------------------------------------------- état et synchro
const writerId = storage.sessionId();
app.store = new Store(storage.loadState(), {
  now,
  deviceId: storage.deviceId(),
  writerId,
  // « HH:MM » du jour de la liste (ou d'aujourd'hui), en heure locale de l'appareil
  toLocalMs: (date, hhmm) => {
    const m = String(hhmm || "").match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    if (!date) return D.timeOfDayToMs(now(), hhmm);
    const [y, mo, d] = date.split("-").map(Number);
    return new Date(y, mo - 1, d, +m[1], +m[2], 0, 0).getTime();
  },
  save: storage.saveState,
});
app.sync = new SyncEngine(
  {
    writerId,
    getState: () => app.store.state,
    replaceState: (s) => app.store.replaceFromSync(s),
    showStatus: showSyncStatus,
    showConflicts: (names) => {
      if (names.length) showToast(`${names.map((n) => `« ${n} »`).join(", ")} : version de l'autre appareil gardée`);
    },
    loadMemory: storage.loadSyncMemory,
    saveMemory: storage.saveSyncMemory,
  },
  { now, setTimeout: (fn, ms) => setTimeout(fn, ms), clearTimeout: (h) => clearTimeout(h as number) },
  // délais réduits par les tests de bout en bout ; 60 s pour un envoi : avec un gros document, une écriture peut être lente
  { txTimeoutMs: win.__SABLIER_TX_TIMEOUT || 60000, retryMs: win.__SABLIER_RETRY_MS || undefined, relistenMs: win.__SABLIER_RELISTEN_MS || undefined },
);
app.store.attachSync(app.sync);
app.store.subscribe(() => render());

// ---------------------------------------------------------------- interface (l'ordre des vues est l'ordre de rendu)
decorateStaticIcons();
document.querySelectorAll<SVGGElement>(".dial-marks").forEach(buildDialMarks);
initFeedback((previous) => commit(previous));
initSheets();
initLayout();
initListBar();
initQueue();
initDrag();
initAgenda();
initHistoryViews();
initRoutines();
initRoutineEditor();
initSettings();
initFocus();
initSummary();
initNowCard();
initEmojiPicker();
initTaskSheet();
initDeadlineSheet();
initLaunchSheet();
initSmallSheets();
initKeyboard();
initAccount();
initTabTitle();
onRender(() => {
  android.syncAlarms(state(), now(), alarmOptions());
  android.syncOngoing(state(), now(), { enabled: storage.ongoingEnabled() });
});

// ---------------------------------------------------------------- démarrage
render();
$("app").dataset.ready = "1";
startHeartbeat(() => app.sync.refresh());

// Retour sur l'appli (réveil, onglet dégelé, réseau revenu) : on relit le serveur tout de suite.
document.addEventListener("visibilitychange", () => {
  if (document.hidden) return;
  app.sync.refresh();
  android.clearDelivered();
});
window.addEventListener("pageshow", (e) => {
  if (e.persisted) app.sync.refresh();
});
window.addEventListener("online", () => app.sync.online());
window.addEventListener("offline", () => app.sync.offline());
document.addEventListener("resume", () => app.sync.refresh());

void connectToServer();
android.setupAlarms();
// Boutons de la notification « minuteur en cours » (appli Android).
android.setupOngoing(({ action, listId }) => {
  const l = (listId && D.getList(state(), listId)) || cur();
  if (!l) return;
  if (action === "pause") commit(D.pauseTask(state(), l.id, now()));
  if (action === "done") completeIn(l.id);
});
void renderBattery();
void loadEmojiData();
// Appli installable (hors de Claude et hors appli Android) : service worker pour le hors-ligne.
if ("serviceWorker" in navigator && !(window as unknown as { claude?: unknown }).claude && !android.isNative() && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
