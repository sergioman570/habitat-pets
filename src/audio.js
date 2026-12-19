/* Habitat Pets — sound.
   Everything is synthesised with the Web Audio API, so there are no audio
   files and nothing to download. Muting is honoured everywhere. */

let ctx = null;
let master = null;
let enabled = true;

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.16;
  master.connect(ctx.destination);
  return ctx;
}

export function setMuted(muted) {
  enabled = !muted;
  if (master) master.gain.value = enabled ? 0.16 : 0;
}

export function isMuted() { return !enabled; }

export function unlock() {
  const c = ensure();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

function tone({ freq = 440, dur = 0.12, type = 'sine', gain = 0.5, delay = 0, glide = null, attack = 0.008 }) {
  const c = ensure();
  if (!c || !enabled) return;
  if (c.state === 'suspended') c.resume().catch(() => {});
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (glide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, glide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g);
  g.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise({ dur = 0.18, gain = 0.25, delay = 0, filter = 1400, q = 0.8 }) {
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
  bp.frequency.value = filter;
  bp.Q.value = q;
  const g = c.createGain();
  g.gain.value = gain;
  src.connect(bp); bp.connect(g); g.connect(master);
  src.start(t0);
}

const SOUNDS = {
  tap: () => tone({ freq: 520, dur: 0.05, type: 'triangle', gain: 0.16 }),
  pet: () => { tone({ freq: 660, dur: 0.1, type: 'sine', gain: 0.3, glide: 880 }); tone({ freq: 990, dur: 0.14, type: 'sine', gain: 0.14, delay: 0.06 }); },
  feed: () => { noise({ dur: 0.12, gain: 0.2, filter: 2400 }); tone({ freq: 420, dur: 0.1, type: 'triangle', gain: 0.22, delay: 0.09 }); },
  water: () => { noise({ dur: 0.16, gain: 0.16, filter: 1200, q: 1.4 }); tone({ freq: 720, dur: 0.09, type: 'sine', gain: 0.12, delay: 0.05, glide: 980 }); },
  brush: () => { for (let i = 0; i < 3; i++) noise({ dur: 0.09, gain: 0.1, filter: 3000, delay: i * 0.07 }); },
  sleep: () => { tone({ freq: 300, dur: 0.5, type: 'sine', gain: 0.16, glide: 200 }); tone({ freq: 240, dur: 0.6, type: 'sine', gain: 0.1, delay: 0.2, glide: 170 }); },
  happy: () => { [523, 659, 784].forEach((f, i) => tone({ freq: f, dur: 0.13, type: 'triangle', gain: 0.22, delay: i * 0.07 })); },
  levelup: () => { [523, 659, 784, 1046].forEach((f, i) => tone({ freq: f, dur: 0.18, type: 'triangle', gain: 0.2, delay: i * 0.085 })); },
  ribbon: () => { [659, 784, 988, 1318].forEach((f, i) => tone({ freq: f, dur: 0.24, type: 'sine', gain: 0.18, delay: i * 0.1 })); },
  sad: () => { tone({ freq: 340, dur: 0.22, type: 'sine', gain: 0.2, glide: 240 }); tone({ freq: 260, dur: 0.3, type: 'sine', gain: 0.14, delay: 0.16, glide: 190 }); },
  wrong: () => { tone({ freq: 240, dur: 0.14, type: 'square', gain: 0.1, glide: 190 }); },
  right: () => { tone({ freq: 740, dur: 0.09, type: 'triangle', gain: 0.2 }); tone({ freq: 988, dur: 0.13, type: 'triangle', gain: 0.16, delay: 0.07 }); },
  throw: () => { tone({ freq: 320, dur: 0.12, type: 'sine', gain: 0.14, glide: 720 }); },
  catch: () => { tone({ freq: 880, dur: 0.08, type: 'triangle', gain: 0.18 }); noise({ dur: 0.06, gain: 0.1, filter: 3200 }); },
  tapHaptic: () => {},
  chime: () => { tone({ freq: 880, dur: 0.3, type: 'sine', gain: 0.14 }); tone({ freq: 1320, dur: 0.34, type: 'sine', gain: 0.1, delay: 0.12 }); },
  quest: () => { [784, 988, 1174].forEach((f, i) => tone({ freq: f, dur: 0.2, type: 'triangle', gain: 0.16, delay: i * 0.1 })); },
  page: () => noise({ dur: 0.07, gain: 0.06, filter: 1800 }),
};

export function sfx(name) {
  if (!enabled) return;
  const fn = SOUNDS[name];
  if (fn) {
    try { fn(); } catch (e) { /* audio is a nicety, never a failure */ }
  }
}

export function haptic(kind = 'light') {
  try {
    if (navigator.vibrate) navigator.vibrate(kind === 'heavy' ? 22 : 10);
  } catch (e) {}
}
