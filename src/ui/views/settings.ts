/** Onglet « Réglages » : son, minuteur, apparence (thème, style, couleur, harmonie), appli Android. */
import * as D from "../../domain/index.ts";
import type { Settings } from "../../domain/index.ts";
import { commit, now, onRender, state } from "../app.ts";
import { $, $input } from "../dom.ts";
import { ACCENT_NAMES, HARMONY_NAMES } from "../theme.ts";
import { playSound, unlockAudio } from "../../infrastructure/audio.ts";
import { batteryStatus, isNative, openBatterySettings, syncAlarms, syncOngoing } from "../../infrastructure/android.ts";
import { alarmScope, ongoingEnabled, setAlarmScope, setOngoingEnabled } from "../../infrastructure/storage.ts";
import { alarmOptions } from "../live.ts";

const checkbox = (id: string) => $input(id);
const select = (id: string) => $<HTMLSelectElement>(id);
/** Les choix d'harmonie montrent les couleurs de l'accent pour lequel ils ont été dessinés. */
let harmoniesDrawnFor = "";

function renderHarmonies(s: Settings): void {
  if (harmoniesDrawnFor !== s.accent) {
    harmoniesDrawnFor = s.accent;
    $("setHarmony").innerHTML = D.HARMONIES.map((h) => {
      const p = D.palette(s.accent, h);
      return `<button type="button" data-harmony="${h}" aria-pressed="false"><span class="hm-dots" aria-hidden="true"><i style="background:${p.accent}"></i><i style="background:${p.accent2}"></i><i style="background:${p.accent3}"></i></span><span class="hm-name">${HARMONY_NAMES[h]}</span></button>`;
    }).join("");
  }
  $("setHarmony").querySelectorAll<HTMLElement>("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.harmony === s.harmony)));
}

function renderSettings(): void {
  const s = state().settings;
  checkbox("setSound").checked = s.sound;
  checkbox("setAuto").checked = s.autoStartNext;
  checkbox("setShowDone").checked = s.showDone;
  checkbox("setAutoAdvance").checked = s.autoAdvance;
  select("setClock").value = s.clockStyle;
  select("setSoundType").value = s.soundType;
  select("setRoutineInsert").value = s.routineInsert;
  select("setWarn").value = String(s.warnPercent);
  $("alarmScopeRow").hidden = !isNative();
  $("ongoingRow").hidden = !isNative();
  $("batteryRow").hidden = !isNative();
  checkbox("setOngoing").checked = ongoingEnabled();
  select("setAlarmScope").value = alarmScope();
  $("setAccent").querySelectorAll<HTMLElement>("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.accent === s.accent)));
  renderHarmonies(s);
  if (document.activeElement !== $("setDefault")) $input("setDefault").value = String(s.defaultMinutes);
  select("setTheme").value = s.theme;
  select("setStyle").value = s.style;
  $("tintRow").hidden = s.style !== "skeuo";
  select("setTint").value = s.tint;
}

/** Appli Android : la batterie restreinte ralentit la synchro en veille. */
export async function renderBattery(): Promise<void> {
  if (!isNative()) return;
  const st = await batteryStatus();
  $("batteryState").textContent = !st ? "" : st.unrestricted ? "Non restreinte" : "Restreinte : synchro ralentie en veille";
  $("batteryBtn").hidden = !st || st.unrestricted;
}

const update = (patch: Parameters<typeof D.updateSettings>[1]) => commit(D.updateSettings(state(), patch));
const onChange = (id: string, fn: (el: HTMLInputElement) => void) => $(id).addEventListener("change", (e) => fn(e.target as HTMLInputElement));

export function initSettings(): void {
  onRender(renderSettings);
  // Pastille : la teinte vive et la teinte lisible de chaque couleur.
  $("setAccent").innerHTML = D.ACCENTS.map((k) => {
    const p = D.palette(k);
    return `<button type="button" data-accent="${k}" style="--sw:linear-gradient(135deg,${p.pop} 50%,${p.accent} 50%);background:var(--sw)" title="${ACCENT_NAMES[k]}" aria-label="${ACCENT_NAMES[k]}" aria-pressed="false"></button>`;
  }).join("");
  $("setAccent").addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("[data-accent]");
    if (b) update({ accent: b.dataset.accent });
  });
  $("setHarmony").addEventListener("click", (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>("[data-harmony]");
    if (b) update({ harmony: b.dataset.harmony });
  });
  onChange("setSound", (el) => update({ sound: el.checked }));
  onChange("setAuto", (el) => update({ autoStartNext: el.checked }));
  onChange("setShowDone", (el) => update({ showDone: el.checked }));
  onChange("setAutoAdvance", (el) => update({ autoAdvance: el.checked }));
  onChange("setClock", (el) => update({ clockStyle: el.value }));
  onChange("setRoutineInsert", (el) => update({ routineInsert: el.value }));
  onChange("setWarn", (el) => update({ warnPercent: el.value }));
  onChange("setTheme", (el) => update({ theme: el.value }));
  onChange("setStyle", (el) => update({ style: el.value }));
  onChange("setTint", (el) => update({ tint: el.value }));
  onChange("setDefault", (el) => {
    if (!update({ defaultMinutes: el.value })) el.value = String(state().settings.defaultMinutes);
  });
  onChange("setSoundType", (el) => {
    unlockAudio();
    update({ soundType: el.value });
    playSound(state().settings.soundType);
  });
  $("testSound").addEventListener("click", () => {
    unlockAudio();
    playSound(state().settings.soundType);
  });
  // réglages propres à cet appareil (appli Android)
  onChange("setOngoing", (el) => {
    setOngoingEnabled(el.checked);
    syncOngoing(state(), now(), { enabled: ongoingEnabled() });
  });
  onChange("setAlarmScope", (el) => {
    setAlarmScope(el.value);
    syncAlarms(state(), now(), alarmOptions());
  });
  $("batteryBtn").addEventListener("click", () => {
    openBatterySettings();
    setTimeout(() => void renderBattery(), 1500);
  });
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) void renderBattery();
  });
}
