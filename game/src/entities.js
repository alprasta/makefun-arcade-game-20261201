// Entities: the player ship, enemies, bullets, power-ups and particles, and the
// one fixed-step update that moves them all and resolves every collision.
// Nothing here draws; render.js owns all drawing.
import {
  VIEW, PLAYER, BULLET, ENEMY, EBULLET, COMBO, POWERUP, BOSS, LIVES_START,
} from './config.js';
import { range, pick, chance } from './random.js';
import { sfx } from './audio.js';

export const KIND = { DRIFTER: 'drifter', WEAVER: 'weaver', CHARGER: 'charger' };

/** A fresh run state. `best` comes from localStorage (0 when unavailable). */
export function createState(rng, best) {
  return {
    rng,
    phase: 'title', // title | play | paused | over
    time: 0,
    score: 0,
    best,
    wave: 1,
    lives: LIVES_START,
    combo: 0,
    mult: 1,
    shield: false,
    weapon: 'single', // single | spread | rapid
    weaponTime: 0,
    player: {
      x: PLAYER.startX, y: PLAYER.startY, alive: true,
      invuln: 0, fireCd: 0, radius: PLAYER.radius,
    },
    bullets: [],
    ebullets: [],
    enemies: [],
    powerups: [],
    particles: [],
    stars: [],
    boss: null,
    bossWarn: 0,       // countdown while the WARNING banner shows
    waveState: null,   // owned by waves.js
    shake: 0,
    flash: 0,
    deathCause: '',
    kills: 0,
    shotsFired: 0,
    enemiesSpawned: 0,
    grazes: 0,
    waveClearTimer: 0,
    overAt: 0,
  };
}

export function resetRun(state, rng) {
  const keep = { rng: state.rng, best: state.best, stars: state.stars };
  const fresh = createState(rng, state.best);
  fresh.stars = keep.stars;
  Object.assign(state, fresh);
  state.rng = rng;
}

export function initStars(state) {
  state.stars = [];
  for (let i = 0; i < 110; i += 1) {
    state.stars.push({
      x: state.rng() * VIEW.width,
      y: state.rng() * VIEW.height,
      z: 0.3 + state.rng() * 0.7,
      tw: state.rng() * Math.PI * 2,
    });
  }
}

export function addScore(state, base) {
  state.score += base * state.mult;
}

function burst(state, x, y, color, n, speed) {
  for (let i = 0; i < n; i += 1) {
    const a = state.rng() * Math.PI * 2;
    const v = speed * (0.3 + state.rng() * 0.7);
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: 0.4 + state.rng() * 0.5, max: 0.9, color, size: 2 + state.rng() * 3,
    });
  }
}

export function spawnEnemy(state, kind, x, y) {
  const def = ENEMY[kind];
  const e = {
    kind, x, y, hp: def.hp, radius: def.radius, score: def.score,
    color: def.color, t: 0, baseX: x, shootCd: range(state.rng, 1.2, def.shootEvery),
    vx: 0, vy: def.speed, state: 'enter', diveVx: 0, diveVy: 0, flash: 0,
  };
  if (kind === KIND.WEAVER) e.vx = range(state.rng, 60, 120) * (state.rng() < 0.5 ? -1 : 1);
  state.enemies.push(e);
  state.enemiesSpawned += 1;
  return e;
}

export function spawnBoss(state, wave) {
  const hp = BOSS.baseHp + BOSS.hpPerWave * wave;
  state.boss = {
    x: VIEW.width / 2, y: BOSS.y, hp, maxHp: hp, radius: BOSS.radius,
    t: 0, shootCd: 1.2, burstCd: 3.0, dir: 1, flash: 0,
  };
  state.enemiesSpawned += 1;
  sfx.bossWarn();
}

function enemyShoot(state, e) {
  const p = state.player;
  const dx = p.x - e.x;
  const dy = p.y - e.y;
  const d = Math.hypot(dx, dy) || 1;
  const speed = EBULLET.speed + state.wave * 6;
  state.ebullets.push({
    x: e.x, y: e.y + e.radius * 0.6,
    vx: (dx / d) * speed, vy: (dy / d) * speed,
    radius: EBULLET.radius, grazed: false,
  });
}

function firePlayer(state) {
  const p = state.player;
  const cd = state.weapon === 'rapid' ? PLAYER.rapidCooldown : PLAYER.fireCooldown;
  if (p.fireCd > 0) return;
  p.fireCd = cd;
  state.shotsFired += 1;
  const mk = (vx) => state.bullets.push({
    x: p.x, y: p.y - 18, vx, vy: -BULLET.speed, radius: BULLET.radius,
  });
  if (state.weapon === 'spread') {
    mk(-140);
    mk(0);
    mk(140);
  } else {
    mk(0);
  }
  sfx.shoot();
}

function dropPowerup(state, x, y) {
  if (!chance(state.rng, POWERUP.dropChance)) return;
  state.powerups.push({
    x, y, kind: pick(state.rng, POWERUP.kinds),
    vy: POWERUP.fallSpeed, radius: POWERUP.radius, t: 0,
  });
}

function killEnemy(state, e, index) {
  state.enemies.splice(index, 1);
  state.kills += 1;
  state.combo += 1;
  state.mult = Math.min(COMBO.maxMult, 1 + Math.floor(state.combo / COMBO.perLevel));
  addScore(state, e.score);
  burst(state, e.x, e.y, e.color, 18, 220);
  burst(state, e.x, e.y, '#ffffff', 6, 140);
  sfx.enemyDown();
  dropPowerup(state, e.x, e.y);
}

function killPlayer(state, cause) {
  const p = state.player;
  if (!p.alive || p.invuln > 0) return;
  if (state.shield) {
    state.shield = false;
    p.invuln = 1.5;
    state.flash = 0.25;
    burst(state, p.x, p.y, '#00f0ff', 24, 260);
    sfx.shieldPop();
    return;
  }
  state.lives -= 1;
  state.combo = 0;
  state.mult = 1;
  state.weapon = 'single';
  state.weaponTime = 0;
  state.deathCause = cause;
  state.shake = 14;
  state.flash = 0.4;
  burst(state, p.x, p.y, '#00f0ff', 30, 320);
  burst(state, p.x, p.y, '#ff2e63', 20, 240);
  burst(state, p.x, p.y, '#ffffff', 10, 180);
  sfx.playerHit();
  p.alive = false;
  p.invuln = 0;
  if (state.lives <= 0) {
    state.phase = 'over';
    state.overAt = state.time;
    if (state.score > state.best) state.best = state.score;
    try { localStorage.setItem('voidstrike-best', String(state.best)); } catch { /* storage may be unavailable */ }
  }
}

function respawnPlayer(state) {
  const p = state.player;
  p.x = PLAYER.startX;
  p.y = PLAYER.startY;
  p.alive = true;
  p.invuln = PLAYER.invulnSeconds;
  p.fireCd = 0;
}

/** Move the player, fire, and update every entity for one fixed step. */
export function stepWorld(state, dt, input) {
  const p = state.player;
  state.time += dt;

  // Starfield always scrolls, even on the title screen.
  for (const s of state.stars) {
    s.y += 26 * s.z * dt;
    s.tw += dt * 2;
    if (s.y > VIEW.height) { s.y = -2; s.x = state.rng() * VIEW.width; }
  }
  for (const pt of state.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.98;
    pt.vy *= 0.98;
    pt.life -= dt;
  }
  state.particles = state.particles.filter((pt) => pt.life > 0);
  if (state.shake > 0) state.shake = Math.max(0, state.shake - 40 * dt);
  if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);
  if (state.bossWarn > 0) state.bossWarn -= dt;

  if (state.phase !== 'play') return;

  // --- player ---
  if (p.alive) {
    const mv = input.move();
    const usingMouse = input.mouse.inside && input.mouse.down && !input.anyMoveHeld();
    if (usingMouse) {
      // Mouse steering: glide toward the cursor, same frame, no lag.
      const dx = input.mouse.x - p.x;
      const dy = input.mouse.y - p.y;
      const d = Math.hypot(dx, dy);
      const step = Math.min(d, PLAYER.speed * 1.15 * dt);
      if (d > 2) { p.x += (dx / d) * step; p.y += (dy / d) * step; }
    } else {
      const len = Math.hypot(mv.x, mv.y) || 1;
      p.x += (mv.x / len) * PLAYER.speed * dt * (mv.x || mv.y ? 1 : 0);
      p.y += (mv.y / len) * PLAYER.speed * dt * (mv.x || mv.y ? 1 : 0);
    }
    p.x = Math.max(p.radius, Math.min(VIEW.width - p.radius, p.x));
    p.y = Math.max(VIEW.height * 0.35, Math.min(VIEW.height - p.radius - 8, p.y));
    if (p.fireCd > 0) p.fireCd -= dt;
    if (p.invuln > 0) p.invuln -= dt;
    if (input.firing()) firePlayer(state);
  } else if (state.lives > 0) {
    // Brief pause after the explosion, then fly back in.
    state.waveClearTimer += dt;
    if (state.waveClearTimer > 1.1) {
      state.waveClearTimer = 0;
      respawnPlayer(state);
    }
  }

  if (state.weaponTime > 0) {
    state.weaponTime -= dt;
    if (state.weaponTime <= 0) state.weapon = 'single';
  }

  // --- player bullets ---
  for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
    const b = state.bullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y < -12 || b.x < -12 || b.x > VIEW.width + 12) state.bullets.splice(i, 1);
  }

  // --- enemies ---
  for (let i = state.enemies.length - 1; i >= 0; i -= 1) {
    const e = state.enemies[i];
    e.t += dt;
    if (e.flash > 0) e.flash -= dt;
    const speedScale = 1 + (state.wave - 1) * 0.06;
    if (e.kind === KIND.DRIFTER) {
      e.y += e.vy * speedScale * dt;
      e.x += Math.sin(e.t * 1.4) * 18 * dt;
    } else if (e.kind === KIND.WEAVER) {
      e.y += e.vy * 0.55 * speedScale * dt;
      e.x += e.vx * dt;
      if (e.x < e.radius + 6 || e.x > VIEW.width - e.radius - 6) e.vx *= -1;
    } else if (e.kind === KIND.CHARGER) {
      if (e.state === 'enter') {
        e.y += e.vy * speedScale * dt;
        if (e.y > 150) {
          e.state = 'aim';
          e.t = 0;
        }
      } else if (e.state === 'aim') {
        e.x += (p.x - e.x) * 0.8 * dt;
        if (e.t > 0.7) {
          const dx = p.x - e.x;
          const dy = p.y - e.y;
          const d = Math.hypot(dx, dy) || 1;
          e.diveVx = (dx / d) * 430;
          e.diveVy = (dy / d) * 430;
          e.state = 'dive';
        }
      } else {
        e.x += e.diveVx * dt;
        e.y += e.diveVy * dt;
      }
    }
    e.shootCd -= dt;
    if (e.shootCd <= 0 && e.kind !== KIND.CHARGER && e.y > 20 && e.y < VIEW.height * 0.75) {
      enemyShoot(state, e);
      e.shootCd = ENEMY[e.kind].shootEvery * range(state.rng, 0.8, 1.25);
    }
    if (e.y > VIEW.height + 40 || e.x < -60 || e.x > VIEW.width + 60) {
      state.enemies.splice(i, 1);
    }
  }

  // --- boss ---
  const boss = state.boss;
  if (boss) {
    boss.t += dt;
    if (boss.flash > 0) boss.flash -= dt;
    boss.x += boss.dir * 90 * dt;
    if (boss.x < 90 || boss.x > VIEW.width - 90) boss.dir *= -1;
    boss.y = BOSS.y + Math.sin(boss.t * 0.8) * 18;
    boss.shootCd -= dt;
    boss.burstCd -= dt;
    if (boss.shootCd <= 0) {
      enemyShoot(state, { x: boss.x, y: boss.y + 30, radius: 20 });
      boss.shootCd = Math.max(0.5, 1.1 - state.wave * 0.04);
    }
    if (boss.burstCd <= 0) {
      for (let k = 0; k < 10; k += 1) {
        const a = (k / 10) * Math.PI * 2 + boss.t;
        state.ebullets.push({
          x: boss.x, y: boss.y + 20,
          vx: Math.cos(a) * EBULLET.speed * 0.8, vy: Math.sin(a) * EBULLET.speed * 0.8,
          radius: EBULLET.radius, grazed: false,
        });
      }
      boss.burstCd = 3.2;
    }
  }

  // --- enemy bullets ---
  for (let i = state.ebullets.length - 1; i >= 0; i -= 1) {
    const b = state.ebullets[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y < -20 || b.y > VIEW.height + 20 || b.x < -20 || b.x > VIEW.width + 20) {
      state.ebullets.splice(i, 1);
      continue;
    }
    if (p.alive) {
      const d = Math.hypot(b.x - p.x, b.y - p.y);
      if (d < b.radius + p.radius) {
        state.ebullets.splice(i, 1);
        killPlayer(state, 'HIT BY ENEMY FIRE');
        continue;
      }
      // Graze: a bullet that threads past the ship pays for the risk.
      if (!b.grazed && d < COMBO.grazeRadius + p.radius) {
        b.grazed = true;
        state.grazes += 1;
        addScore(state, COMBO.grazeScore);
        burst(state, b.x, b.y, '#ffd319', 4, 90);
        sfx.graze();
      }
    }
  }

  // --- power-ups ---
  for (let i = state.powerups.length - 1; i >= 0; i -= 1) {
    const u = state.powerups[i];
    u.t += dt;
    u.y += u.vy * dt;
    if (u.y > VIEW.height + 20) { state.powerups.splice(i, 1); continue; }
    if (p.alive && Math.hypot(u.x - p.x, u.y - p.y) < u.radius + p.radius) {
      state.powerups.splice(i, 1);
      if (u.kind === 'shield') {
        state.shield = true;
      } else {
        state.weapon = u.kind;
        state.weaponTime = POWERUP.weaponSeconds;
      }
      addScore(state, 50);
      burst(state, u.x, u.y, '#00f0ff', 12, 160);
      sfx.powerup();
    }
  }

  // --- collisions: player bullets vs enemies / boss ---
  for (let bi = state.bullets.length - 1; bi >= 0; bi -= 1) {
    const b = state.bullets[bi];
    let consumed = false;
    for (let ei = state.enemies.length - 1; ei >= 0; ei -= 1) {
      const e = state.enemies[ei];
      if (Math.hypot(b.x - e.x, b.y - e.y) < b.radius + e.radius) {
        state.bullets.splice(bi, 1);
        consumed = true;
        e.hp -= 1;
        e.flash = 0.08;
        burst(state, b.x, b.y, e.color, 4, 120);
        if (e.hp <= 0) killEnemy(state, e, ei);
        break;
      }
    }
    if (consumed) continue;
    if (boss && Math.hypot(b.x - boss.x, b.y - boss.y) < b.radius + boss.radius) {
      state.bullets.splice(bi, 1);
      boss.hp -= 1;
      boss.flash = 0.06;
      burst(state, b.x, b.y, '#ff2e63', 4, 120);
      if (boss.hp <= 0) {
        addScore(state, BOSS.score);
        burst(state, boss.x, boss.y, '#ff2e63', 50, 420);
        burst(state, boss.x, boss.y, '#ffd319', 30, 300);
        state.shake = 18;
        sfx.bossDown();
        state.boss = null;
        dropPowerup(state, VIEW.width / 2, 200);
      }
    }
  }

  // --- collisions: player vs enemies (ramming) ---
  if (p.alive) {
    for (let ei = state.enemies.length - 1; ei >= 0; ei -= 1) {
      const e = state.enemies[ei];
      if (Math.hypot(p.x - e.x, p.y - e.y) < p.radius + e.radius - 4) {
        killEnemy(state, e, ei);
        killPlayer(state, e.kind === KIND.CHARGER ? 'RAMMED BY CHARGER' : `RAMMED BY ${e.kind.toUpperCase()}`);
        break;
      }
    }
    if (boss && p.alive && Math.hypot(p.x - boss.x, p.y - boss.y) < p.radius + boss.radius - 8) {
      killPlayer(state, 'RAMMED BY THE VOID MAW');
    }
  }
}
