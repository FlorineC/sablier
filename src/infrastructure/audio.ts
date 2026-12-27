/**
 * Sons de fin et d'avertissement : synthèse additive (aucun fichier à charger) et légère réverbération.
 * Une ou deux notes par son, rien au-dessus de 3 kHz, aigus adoucis, son centré (même signal à gauche
 * et à droite).
 */
import type { Settings } from "../domain/types.ts";

type SoundType = Settings["soundType"];

/** Variables exposées aux tests de bout en bout (`window.__sablier…`). */
const testHooks = window as unknown as Record<string, unknown>;
/** Partiel : [rapport de fréquence, gain relatif, facteur de durée]. */
type Partial = [ratio: number, gain: number, durationFactor: number];
interface Note {
  /** Fréquence (Hz). */
  f: number;
  /** Départ (s). */
  at: number;
  /** Durée (s). */
  dur: number;
  gain: number;
  attack?: number;
  p: Partial[];
}

const BELL: Partial[] = [[0.5, 0.16, 1.2], [1, 1, 1], [1.183, 0.28, 0.7], [1.506, 0.18, 0.6], [2, 0.22, 0.5], [2.514, 0.08, 0.35], [3.011, 0.05, 0.25]];
const SOFT: Partial[] = [[1, 1, 1], [2, 0.2, 0.6], [3, 0.05, 0.35]];
const WOOD: Partial[] = [[1, 1, 1], [3.93, 0.18, 0.2]];
const PLUCK: Partial[] = [[1, 1, 1], [2, 0.35, 0.55], [3, 0.12, 0.35]];

export const SOUND_DEFS: Record<SoundType, { level: number; notes: Note[] }> = {
  chime: { level: 1.35, notes: [{ f: 659, at: 0, dur: 1.8, gain: 0.3, p: SOFT }, { f: 988, at: 0.32, dur: 2.4, gain: 0.3, p: SOFT }] },
  bell: { level: 1, notes: [{ f: 880, at: 0, dur: 3, gain: 0.3, p: BELL }] },
  bowl: { level: 1, notes: [{ f: 523, at: 0, dur: 4, gain: 0.3, attack: 0.05, p: [[1, 1, 1], [1.004, 0.7, 1], [2.71, 0.28, 0.6], [5.15, 0.08, 0.35]] }] },
  marimba: { level: 1, notes: [{ f: 440, at: 0, dur: 1, gain: 0.42, p: WOOD }, { f: 659, at: 0.2, dur: 1.2, gain: 0.42, p: WOOD }] },
  harp: { level: 1, notes: [{ f: 523, at: 0, dur: 1.8, gain: 0.32, p: PLUCK }, { f: 784, at: 0.16, dur: 2.2, gain: 0.32, p: PLUCK }] },
};

const soundLength = (type: SoundType): number => Math.max(...SOUND_DEFS[type].notes.map((n) => n.at + n.dur));

/** Réponse impulsionnelle de la réverbération (bruit qui décroît, identique sur les deux canaux). */
function impulse(ctx: BaseAudioContext, seconds: number): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds), buf = ctx.createBuffer(2, len, ctx.sampleRate);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  const mono = new Float32Array(len);
  for (let i = 0; i < len; i++) mono[i] = rnd() * Math.pow(1 - i / len, 3);
  buf.copyToChannel(mono, 0);
  buf.copyToChannel(mono, 1);
  return buf;
}

/** Chaîne de sortie : filtre adoucissant + son direct + réverbération. Renvoie l'entrée. */
function soundChain(ctx: BaseAudioContext): AudioNode {
  const input = ctx.createGain(), dry = ctx.createGain(), wet = ctx.createGain(), conv = ctx.createConvolver();
  const soften = ctx.createBiquadFilter(), master = ctx.createGain();
  soften.type = "lowpass";
  soften.frequency.value = 3200;
  soften.Q.value = 0.5;
  dry.gain.value = 0.9;
  wet.gain.value = 0.18;
  master.gain.value = 0.55;
  conv.normalize = true;
  conv.buffer = impulse(ctx, 1.4);
  input.connect(soften);
  soften.connect(dry).connect(master);
  soften.connect(conv).connect(wet).connect(master);
  master.connect(ctx.destination);
  return input;
}

function scheduleSound(ctx: BaseAudioContext, dest: AudioNode, type: SoundType, t0: number, volume = 1): void {
  const def = SOUND_DEFS[type] || SOUND_DEFS.chime;
  const out = ctx.createGain();
  out.gain.value = def.level * volume;
  out.connect(dest);
  for (const n of def.notes) {
    for (const [ratio, g, dk] of n.p) {
      const o = ctx.createOscillator(), env = ctx.createGain();
      const start = t0 + n.at, d = n.dur * dk, atk = n.attack || 0.006;
      o.type = "sine";
      o.frequency.value = n.f * ratio;
      env.gain.setValueAtTime(0.0001, start);
      env.gain.exponentialRampToValueAtTime(n.gain * g, start + atk);
      env.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(atk + 0.05, d));
      o.connect(env).connect(out);
      o.start(start);
      o.stop(start + d + 0.1);
    }
  }
}

let audioCtx: AudioContext | null = null;
let liveChain: AudioNode | null = null;

/** À appeler lors d'un geste de Florine : les navigateurs n'autorisent le son qu'après. */
export function unlockAudio(): void {
  if (audioCtx) return;
  try {
    const A = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (A) audioCtx = new A();
  } catch {
    audioCtx = null;
  }
}

export function playSound(type: SoundType, volume = 1): void {
  testHooks.__sablierLastSound = type;
  if (!audioCtx) return;
  try {
    if (audioCtx.state === "suspended") void audioCtx.resume();
    if (!liveChain) liveChain = soundChain(audioCtx);
    scheduleSound(audioCtx, liveChain, type, audioCtx.currentTime + 0.03, volume);
  } catch {
    // son indisponible
  }
}

// ---------------------------------------------------------------- outils de vérification (tests de bout en bout)
async function renderOffline(k: SoundType, tail: number): Promise<AudioBuffer> {
  const ctx = new OfflineAudioContext(2, Math.ceil(44100 * (soundLength(k) + tail)), 44100);
  scheduleSound(ctx, soundChain(ctx), k, 0.01);
  return ctx.startRendering();
}

Object.assign(testHooks, {
  __sablierSoundStats: () =>
    Object.fromEntries(
      (Object.keys(SOUND_DEFS) as SoundType[]).map((k) => {
        const def = SOUND_DEFS[k];
        const counts: Record<number, number> = {};
        def.notes.forEach((n) => {
          counts[n.f] = (counts[n.f] || 0) + 1;
        });
        const freqs = def.notes.flatMap((n) => n.p.map(([r]) => n.f * r));
        return [k, { minFreq: Math.min(...freqs), maxFreq: Math.round(Math.max(...freqs)), notes: def.notes.length, maxRepeat: Math.max(...Object.values(counts)), duration: Math.round(soundLength(k) * 100) / 100 }];
      }),
    ),
  __sablierRenderBalance: async () => {
    const out: Record<string, { left: number; right: number }> = {};
    for (const k of Object.keys(SOUND_DEFS) as SoundType[]) {
      const buf = await renderOffline(k, 1.5);
      const rms = (ch: number) => {
        const d = buf.getChannelData(ch);
        let a = 0;
        for (const v of d) a += v * v;
        return Math.sqrt(a / d.length);
      };
      out[k] = { left: Math.round(rms(0) * 1e5) / 1e5, right: Math.round(rms(1) * 1e5) / 1e5 };
    }
    return out;
  },
  __sablierRenderPeaks: async () => {
    const out: Record<string, number> = {};
    for (const k of Object.keys(SOUND_DEFS) as SoundType[]) {
      const buf = await renderOffline(k, 1.7);
      let peak = 0;
      for (let ch = 0; ch < 2; ch++) for (const v of buf.getChannelData(ch)) peak = Math.max(peak, Math.abs(v));
      out[k] = Math.round(peak * 1000) / 1000;
    }
    return out;
  },
});
