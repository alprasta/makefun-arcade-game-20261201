// WebAudio synth SFX — no audio assets, everything is an oscillator envelope.
// Safe in headless: the context is created lazily on the first user gesture and
// every call is guarded, so a missing AudioContext can never throw.
let ctx = null;
let muted = false;

function ac() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    return null;
  }
  return ctx;
}

export function unlockAudio() {
  const c = ac();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

export function setMuted(m) {
  muted = m;
}

function blip(freqA, freqB, dur, type, vol, when = 0) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  try {
    const t0 = c.currentTime + when;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqA, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqB), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch {
    // Audio must never break the game.
  }
}

function noise(dur, vol, lowpass = 1200) {
  if (muted) return;
  const c = ac();
  if (!c) return;
  try {
    const t0 = c.currentTime;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(c.destination);
    src.start(t0);
  } catch {
    // Audio must never break the game.
  }
}

export const sfx = {
  shoot() { blip(880, 320, 0.07, 'square', 0.05); },
  enemyDown() { blip(520, 90, 0.16, 'sawtooth', 0.09); noise(0.12, 0.08, 900); },
  playerHit() { blip(220, 40, 0.4, 'sawtooth', 0.16); noise(0.35, 0.2, 700); },
  shieldPop() { blip(1200, 300, 0.2, 'triangle', 0.12); },
  powerup() { blip(523, 523, 0.08, 'sine', 0.1); blip(784, 784, 0.1, 'sine', 0.1, 0.08); blip(1046, 1046, 0.14, 'sine', 0.1, 0.16); },
  graze() { blip(1800, 2400, 0.05, 'sine', 0.05); },
  waveClear() { blip(392, 392, 0.1, 'square', 0.08); blip(523, 523, 0.1, 'square', 0.08, 0.1); blip(659, 659, 0.18, 'square', 0.08, 0.2); },
  bossWarn() { blip(110, 55, 0.5, 'sawtooth', 0.14); blip(110, 55, 0.5, 'sawtooth', 0.14, 0.55); },
  bossDown() { noise(0.7, 0.22, 500); blip(160, 30, 0.7, 'sawtooth', 0.14); },
};
