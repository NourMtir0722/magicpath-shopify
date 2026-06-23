// Tiny Web Audio cues for the agentic takeover — synthesized, no asset files.
// All calls are wrapped so a missing/blocked AudioContext can never throw.

let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  try {
    if (!ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

// Call from a user gesture (the takeover button) so the context is allowed.
export function primeAudio() {
  getCtx();
}

interface ToneOpts {
  type?: OscillatorType;
  gain?: number;
  delay?: number;
}

function tone(freq: number, dur: number, { type = 'sine', gain = 0.05, delay = 0 }: ToneOpts = {}) {
  const c = getCtx();
  if (!c) return;
  try {
    const t0 = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  } catch {
    /* ignore */
  }
}

/** Soft tick when the agent cursor clicks. */
export function playClick() {
  tone(620, 0.06, { type: 'triangle', gain: 0.04 });
}

/** Bright pop when a product's hero image lands in the gallery (red→green). */
export function playPop() {
  tone(720, 0.07, { type: 'sine', gain: 0.05 });
  tone(1080, 0.09, { type: 'sine', gain: 0.04, delay: 0.05 });
}

/** Rising "tin-tin" chime when the whole takeover finishes. */
export function playChime() {
  tone(880, 0.18, { type: 'sine', gain: 0.06 });
  tone(1320, 0.26, { type: 'sine', gain: 0.06, delay: 0.15 });
}

/** Low whoosh when the takeover begins. */
export function playStart() {
  tone(280, 0.22, { type: 'sine', gain: 0.05 });
  tone(440, 0.18, { type: 'sine', gain: 0.04, delay: 0.06 });
}
