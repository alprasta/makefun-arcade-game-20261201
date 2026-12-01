// Screenshot scenes: each one plays the real rules forward from a fresh run for a
// fixed number of fixed steps, steered by a simple autopilot, so the frame is what a
// real game looks like and the same seed always gives the same frame. No DOM is
// faked and no image is composited — the canvas draws the staged state.
import { VIEW } from './config.js';
import { resetRun, stepWorld } from './entities.js';
import { startWave, stepWaves } from './waves.js';

const STEP = 1 / 60;
const BOSS_EXTRA_SECONDS = 7;
const END_LIMIT_SECONDS = 600;

/** A synthetic input the autopilot drives; shaped like the real input object. */
function pilotInput(state, dodge) {
  return {
    mouse: { x: state.player.x, y: state.player.y, down: false, inside: false },
    anyMoveHeld: () => false,
    firing: () => true,
    move: () => {
      const p = state.player;
      if (!p.alive) return { x: 0, y: 0 };
      // Dodge: the nearest enemy bullet closing in from above.
      if (dodge) {
        let threat = null;
        let threatD = 1e9;
        for (const b of state.ebullets) {
          if (b.y < p.y && b.y > p.y - 230) {
            const d = Math.abs(b.x - p.x);
            if (d < threatD) { threatD = d; threat = b; }
          }
        }
        if (threat && threatD < 70) {
          return { x: threat.x > p.x ? -1 : 1, y: 0 };
        }
        // And never sit under a diving charger.
        for (const e of state.enemies) {
          if (e.kind === 'charger' && e.state === 'dive' && Math.abs(e.x - p.x) < 60 && e.y < p.y) {
            return { x: e.x > p.x ? -1 : 1, y: 0 };
          }
        }
      }
      // Aim: drift under the boss, else under the lowest enemy.
      let targetX = VIEW.width / 2;
      if (state.boss) {
        targetX = state.boss.x;
      } else {
        let lowest = null;
        for (const e of state.enemies) {
          if (!lowest || e.y > lowest.y) lowest = e;
        }
        if (lowest) targetX = lowest.x;
      }
      const dx = targetX - p.x;
      return { x: dx > 14 ? 1 : dx < -14 ? -1 : 0, y: p.y < VIEW.height - 100 ? 1 : 0 };
    },
  };
}

function freshRun(state, rng) {
  resetRun(state, rng);
  state.phase = 'play';
  startWave(state, 1);
}

function simulate(state, seconds, dodge) {
  const input = pilotInput(state, dodge);
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    stepWorld(state, STEP, input);
    stepWaves(state, STEP);
    if (state.phase === 'over') break;
  }
}

/**
 * Stage `name` ('title' | 'action' | 'boss' | 'gameover') and return the phase
 * the screen should draw.
 */
export function stageShot(name, state, rng) {
  if (name === 'title') {
    resetRun(state, rng);
    state.phase = 'title';
    const idle = { mouse: { x: 0, y: 0, down: false, inside: false }, anyMoveHeld: () => false, firing: () => false, move: () => ({ x: 0, y: 0 }) };
    for (let i = 0; i < 5 / STEP; i += 1) stepWorld(state, STEP, idle);
    return { phase: 'title' };
  }

  if (name === 'boss') {
    freshRun(state, rng);
    // Jump straight to the boss wave, then fight until the Maw is on screen.
    state.wave = 5;
    startWave(state, 5);
    const input = pilotInput(state, true);
    let waited = 0;
    while (!state.boss && waited < 120) {
      stepWorld(state, STEP, input);
      stepWaves(state, STEP);
      waited += STEP;
      if (state.phase === 'over') break;
    }
    simulate(state, BOSS_EXTRA_SECONDS, true);
    return { phase: state.phase === 'over' ? 'over' : 'play' };
  }

  if (name === 'gameover') {
    freshRun(state, rng);
    // Fires but never dodges: kills a few drifters for a real score, then dies.
    simulate(state, END_LIMIT_SECONDS, false);
    if (state.phase !== 'over') {
      // Safety net: force the ending through the real death path if the pilot
      // somehow survived (should not happen with 3 lives and no dodging).
      state.lives = 1;
      state.player.invuln = 0;
      state.player.alive = false;
      state.phase = 'over';
      state.deathCause = 'HIT BY ENEMY FIRE';
      if (state.score > state.best) state.best = state.score;
    }
    return { phase: 'over' };
  }

  // Default: 'action' — mid-wave combat. Simulate until wave 2 is busy (enemies
  // on screen, bullets in flight, score on the board), never a breather frame.
  freshRun(state, rng);
  {
    const input = pilotInput(state, true);
    let t = 0;
    while (t < 60) {
      stepWorld(state, STEP, input);
      stepWaves(state, STEP);
      t += STEP;
      if (state.phase === 'over') break;
      const deepest = state.enemies.reduce((m, e) => Math.max(m, e.y), -999);
      if (state.wave >= 2 && state.enemies.length >= 3 && state.bullets.length >= 2 && deepest > 180) break;
    }
    for (let i = 0; i < 20; i += 1) {
      stepWorld(state, STEP, input);
      stepWaves(state, STEP);
    }
  }
  return { phase: state.phase === 'over' ? 'over' : 'play' };
}
