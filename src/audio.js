/* Habitat Pets — sound and haptics.
   Everything is synthesised with the Web Audio API, so there are no audio
   files and nothing to download. The master chain is deliberately gentle:
   a low-pass roll-off and a compressor keep every sound warm instead of
   shrill, and high notes are played softer than low ones. Muting is
   honoured everywhere. Haptics use the Web Vibration API where the device
   supports it and do nothing where it does not. */

let ctx = null;
let master = null;
let enabled = true;
const MASTER_LEVEL = 0.12;
const MAX_TONE_HZ = 880;

function ensure() {
  if (ctx) return ctx;
  const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = enabled ? MASTER_LEVEL : 0;
  /* a quiet low-pass shelf and a gentle compressor: soft top end, no spikes */
  const softener = ctx.createBiquadFilter();
  softener.type = 'lowpass';
  softener.frequency.value = 3600;
  softener.Q.value = 0.4;
  const glue = ctx.createDynamicsCompressor();
  glue.threshold.value = -20;
  glue.knee.value = 18;
  glue.ratio.value = 6;
  glue.attack.value = 0.004;
  glue.release.value = 0.2;
  master.connect(softener);
  softener.connect(glue);
  glue.connect(ctx.destination);
  return ctx;
}

export function setMuted(muted) {
  enabled = !muted;
  if (master) master.gain.value = enabled ? MASTER_LEVEL : 0;
}

export function isMuted() { return !enabled; }

export function unlock() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

function safeFreq(freq) {
  return Math.min(MAX_TONE_HZ, Math.max(40, freq));
}

function tone({ freq = 440, dur = 0.12, type = 'sine', gain = 0.5, delay = 0, glide = null, attack = 0.012 }) {
  const c = ensure();
  if (!c || !enabled) return;
  if (c.state === 'suspended') c.resume().catch(() => {});
  const t0 = c.currentTime + delay;
  const f = safeFreq(freq);
  /* higher notes sit softer so nothing pokes out */
  const rolloff = f > 500 ? Math.max(0.5, 500 / f) : 1;
  const level = Math.max(0.0002, gain * rolloff);
  const atk = Math.max(0.004, Math.min(attack, dur * 0.45));
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f, t0);
  if (glide != null) osc.frequency.exponentialRampToValueAtTime(safeFreq(glide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(level, t0 + atk);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.03);
}

function noise({ dur = 0.18, gain = 0.2, delay = 0, filter = 1400, q = 0.7 }) {
  const c = ensure();
  if (!c || !enabled) return;
  if (c.state === 'suspended') c.resume().catch(() => {});
  const t0 = c.currentTime + delay;
  const len = Math.max(1, Math.floor(c.sampleRate * dur));
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const bp = c.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = Math.min(2600, Math.max(400, filter));
  bp.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(bp); bp.connect(g); g.connect(master);
  src.start(t0);
}

/* Every care action has its own voice, built from soft attacks, low notes and
   short decays so the whole set sits together and nothing is shrill. */
const SOUNDS = {
  tap: () => tone({ freq: 440, dur: 0.045, type: 'triangle', gain: 0.13 }),
  pet: () => { tone({ freq: 520, dur: 0.11, type: 'sine', gain: 0.2, glide: 660 }); tone({ freq: 660, dur: 0.14, type: 'sine', gain: 0.1, delay: 0.07 }); },
  feed: () => { noise({ dur: 0.11, gain: 0.13, filter: 1400 }); tone({ freq: 300, dur: 0.13, type: 'triangle', gain: 0.16, delay: 0.09, glide: 340 }); },
  water: () => { tone({ freq: 480, dur: 0.1, type: 'sine', gain: 0.13, glide: 680 }); noise({ dur: 0.14, gain: 0.07, filter: 850, q: 1.3, delay: 0.03 }); },
  brush: () => { for (let i = 0; i < 3; i++) noise({ dur: 0.08, gain: 0.06, filter: 1700, delay: i * 0.07 }); },
  wash: () => { noise({ dur: 0.18, gain: 0.09, filter: 900, q: 1.1 }); tone({ freq: 330, dur: 0.13, type: 'sine', gain: 0.1, glide: 420, delay: 0.05 }); tone({ freq: 420, dur: 0.16, type: 'sine', gain: 0.08, glide: 520, delay: 0.15 }); },
  play: () => { tone({ freq: 392, dur: 0.09, type: 'triangle', gain: 0.15, glide: 494 }); tone({ freq: 523, dur: 0.14, type: 'triangle', gain: 0.11, delay: 0.09, glide: 622 }); },
  train: () => { tone({ freq: 523, dur: 0.07, type: 'triangle', gain: 0.14 }); tone({ freq: 659, dur: 0.12, type: 'triangle', gain: 0.1, delay: 0.08 }); },
  sleep: () => { tone({ freq: 262, dur: 0.5, type: 'sine', gain: 0.13, glide: 196 }); tone({ freq: 220, dur: 0.6, type: 'sine', gain: 0.08, delay: 0.18, glide: 165 }); },
  lie: () => { tone({ freq: 294, dur: 0.34, type: 'sine', gain: 0.12, glide: 233 }); tone({ freq: 233, dur: 0.5, type: 'sine', gain: 0.08, delay: 0.12, glide: 196 }); },
  getup: () => { tone({ freq: 280, dur: 0.12, type: 'sine', gain: 0.1, glide: 370 }); tone({ freq: 370, dur: 0.16, type: 'triangle', gain: 0.09, delay: 0.09, glide: 466 }); },
  winddown: () => { [440, 370, 294].forEach((f, i) => tone({ freq: f, dur: 0.24, type: 'sine', gain: 0.1, delay: i * 0.14 })); },
  walk: () => { noise({ dur: 0.06, gain: 0.05, filter: 1300 }); tone({ freq: 280, dur: 0.08, type: 'sine', gain: 0.06, delay: 0.05, glide: 330 }); },
  shutter: () => { noise({ dur: 0.05, gain: 0.12, filter: 2000 }); tone({ freq: 720, dur: 0.04, type: 'triangle', gain: 0.09 }); noise({ dur: 0.04, gain: 0.07, filter: 1500, delay: 0.09 }); },
  happy: () => { [392, 523, 659].forEach((f, i) => tone({ freq: f, dur: 0.14, type: 'triangle', gain: 0.14, delay: i * 0.08 })); },
  levelup: () => { [392, 523, 659, 784].forEach((f, i) => tone({ freq: f, dur: 0.2, type: 'triangle', gain: 0.13, delay: i * 0.09 })); },
  ribbon: () => { [440, 554, 659, 784].forEach((f, i) => tone({ freq: f, dur: 0.26, type: 'sine', gain: 0.12, delay: i * 0.11 })); },
  sad: () => { tone({ freq: 320, dur: 0.24, type: 'sine', gain: 0.13, glide: 230 }); tone({ freq: 240, dur: 0.32, type: 'sine', gain: 0.09, delay: 0.18, glide: 180 }); },
  wrong: () => { tone({ freq: 220, dur: 0.16, type: 'triangle', gain: 0.13, glide: 180 }); },
  right: () => { tone({ freq: 587, dur: 0.09, type: 'triangle', gain: 0.14 }); tone({ freq: 740, dur: 0.13, type: 'triangle', gain: 0.1, delay: 0.07 }); },
  throw: () => { tone({ freq: 280, dur: 0.12, type: 'sine', gain: 0.1, glide: 520 }); },
  catch: () => { tone({ freq: 660, dur: 0.08, type: 'triangle', gain: 0.12 }); noise({ dur: 0.06, gain: 0.05, filter: 1900 }); },
  chime: () => { tone({ freq: 660, dur: 0.3, type: 'sine', gain: 0.1 }); tone({ freq: 880, dur: 0.34, type: 'sine', gain: 0.07, delay: 0.12 }); },
  quest: () => { [523, 659, 784].forEach((f, i) => tone({ freq: f, dur: 0.22, type: 'triangle', gain: 0.11, delay: i * 0.11 })); },
  care: () => { tone({ freq: 440, dur: 0.1, type: 'triangle', gain: 0.12 }); tone({ freq: 554, dur: 0.15, type: 'triangle', gain: 0.09, delay: 0.07 }); },
  page: () => noise({ dur: 0.06, gain: 0.045, filter: 1300 }),
};

export function sfx(name) {
  if (!enabled) return;
  const fn = SOUNDS[name];
  if (fn) {
    try { fn(); } catch (e) { /* audio is a nicety, never a failure */ }
  }
}

/* Haptic patterns, one per kind of moment. Short taps for care, a small
   two-beat for success, a low double for a mistake. */
const HAPTIC_PATTERNS = {
  soft: [6],
  light: [10],
  medium: [16],
  heavy: [26],
  success: [10, 45, 16],
  pop: [8, 30, 8],
  error: [16, 55, 14],
};

export function haptic(kind = 'light') {
  try {
    const pattern = HAPTIC_PATTERNS[kind] || HAPTIC_PATTERNS.light;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(pattern);
  } catch (e) {}
}
