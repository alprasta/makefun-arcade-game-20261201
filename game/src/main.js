// VOIDSTRIKE — game loop, states and the screenshot hook.
// Wires config + input + audio + entities + waves + render together. The loop runs
// on a fixed 1/60 s step so a seeded run replays identically every time.
import { VIEW } from './config.js';
import { makeRng } from './random.js';
import { createInput } from './input.js';
import { unlockAudio, setMuted } from './audio.js';
import { createState, resetRun, initStars, stepWorld } from './entities.js';
import { startWave, stepWaves } from './waves.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';

const STEP = 1 / 60;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '20261201') >>> 0;
const shotName = params.get('shot');
const rng = makeRng(seed);

let best = 0;
try { best = Number(localStorage.getItem('voidstrike-best') || '0') || 0; } catch { /* no storage */ }

const state = createState(rng, best);
initStars(state);
const input = createInput(canvas);

let muted = false;
let accumulator = 0;
let last = performance.now();
let shotReady = false;

function startRun() {
  resetRun(state, rng);
  state.phase = 'play';
  startWave(state, 1);
  unlockAudio();
}

function togglePause() {
  if (state.phase === 'play') state.phase = 'paused';
  else if (state.phase === 'paused') state.phase = 'play';
}

function step(dt) {
  if (state.phase === 'play') {
    stepWorld(state, dt, input);
    stepWaves(state, dt);
  } else if (state.phase === 'title' || state.phase === 'over') {
    // Keep the starfield alive behind the screens.
    stepWorld(state, dt, input);
  }
}

function handleKeys() {
  if (input.wasPressed('Enter') || input.wasPressed('NumpadEnter')) {
    if (state.phase === 'title') startRun();
    else if (state.phase === 'over') startRun();
    unlockAudio();
  }
  if (input.wasPressed('KeyR')) {
    if (state.phase === 'over' || state.phase === 'paused' || state.phase === 'play') startRun();
  }
  if (input.wasPressed('KeyP') || input.wasPressed('Escape')) togglePause();
  if (input.wasPressed('KeyM')) {
    muted = !muted;
    setMuted(muted);
  }
  if (input.mouse.down && state.phase === 'title') {
    startRun();
    input.mouse.down = false;
  }
}

function frame(now) {
  const elapsed = Math.min(0.25, (now - last) / 1000);
  last = now;
  accumulator += elapsed;
  handleKeys();
  while (accumulator >= STEP) {
    step(STEP);
    accumulator -= STEP;
  }
  draw(ctx, state);
  input.endFrame();
  if (!shotReady) {
    shotReady = true;
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

// Screenshot mode: stage a real scene through the game's own code paths, then
// freeze it. The driver waits for window.__shotReady before capturing.
if (shotName) {
  const staged = stageShot(shotName, state, rng, input);
  state.phase = staged.phase;
  for (let i = 0; i < 30; i += 1) step(STEP); // let particles/stars settle one half-second
  draw(ctx, state);
  window.__shotReady = true;
  shotReady = true;
  // Keep rendering so the frame stays live, but do not advance gameplay.
  requestAnimationFrame(function hold() {
    draw(ctx, state);
    requestAnimationFrame(hold);
  });
} else {
  requestAnimationFrame(frame);
}

// Playtest + debugging handle: the driver reads state through this, never by DOM.
window.__voidstrike = {
  state,
  start: startRun,
  step: (n = 1) => { for (let i = 0; i < n; i += 1) step(STEP); },
  get phase() { return state.phase; },
};
