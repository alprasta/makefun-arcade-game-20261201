// Wave director: builds each wave's spawn queue, feeds enemies in, and calls the
// next wave when the field is clear. Every 5th wave is a boss wave.
import { VIEW, WAVES, BOSS } from './config.js';
import { range, pick, chance } from './random.js';
import { spawnBoss, spawnEnemy } from './entities.js';
import { KIND } from './entities.js';
import { sfx } from './audio.js';

function buildQueue(state, wave) {
  const queue = [];
  const count = WAVES.baseCount + WAVES.perWave * (wave - 1);
  for (let i = 0; i < count; i += 1) {
    let kind = KIND.DRIFTER;
    const r = state.rng();
    if (wave >= 2 && r < 0.3) kind = KIND.WEAVER;
    else if (wave >= 3 && r < 0.55) kind = KIND.CHARGER;
    else if (wave >= 2 && r < 0.75) kind = KIND.WEAVER;
    queue.push(kind);
  }
  return queue;
}

export function startWave(state, wave) {
  state.wave = wave;
  const isBoss = wave % WAVES.bossEvery === 0;
  state.waveState = {
    queue: buildQueue(state, wave),
    spawnTimer: 0.6,
    gap: Math.max(WAVES.minSpawnGap, WAVES.spawnGap - wave * 0.03),
    between: 0,
    bossSpawned: false,
    isBoss,
  };
  if (isBoss) {
    state.bossWarn = 2.2;
    // A few drifters screen the boss while it arrives.
    state.waveState.queue = [KIND.DRIFTER, KIND.DRIFTER, KIND.DRIFTER, ...state.waveState.queue];
  }
}

function spawnOne(state, kind) {
  // Spawn just above the screen at a random x, never on top of the player.
  let x = range(state.rng, 40, VIEW.width - 40);
  if (Math.abs(x - state.player.x) < 70) x = (x + 200) % (VIEW.width - 80) + 40;
  const y = -30 - state.rng() * 40;
  return spawnEnemy(state, kind, x, y);
}

/** Advance the director for one fixed step; called only while phase is 'play'. */
export function stepWaves(state, dt) {
  const ws = state.waveState;
  if (!ws) {
    startWave(state, state.wave);
    return;
  }
  if (ws.between > 0) {
    ws.between -= dt;
    if (ws.between <= 0) startWave(state, state.wave + 1);
    return;
  }
  if (ws.queue.length > 0) {
    ws.spawnTimer -= dt;
    if (ws.spawnTimer <= 0) {
      ws.spawnTimer = ws.gap * range(state.rng, 0.8, 1.2);
      spawnOne(state, ws.queue.shift());
    }
    return;
  }
  if (ws.isBoss && !ws.bossSpawned) {
    if (state.enemies.length === 0) {
      spawnBoss(state, state.wave);
      ws.bossSpawned = true;
    }
    return;
  }
  if (state.enemies.length === 0 && !state.boss && state.player.alive) {
    // Wave cleared: bonus scaled by wave and combo, then a breather.
    const bonus = WAVES.clearBonus + state.wave * 50;
    state.score += bonus * state.mult;
    sfx.waveClear();
    ws.between = 2.2;
  }
}
