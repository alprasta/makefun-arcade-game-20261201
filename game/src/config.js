// VOIDSTRIKE — tuning constants. One place for every number that shapes the game,
// so balance changes never mean hunting through the update code.
export const VIEW = { width: 960, height: 720 };

export const PLAYER = {
  radius: 14,
  speed: 340,          // px per second
  fireCooldown: 0.16,  // seconds between shots (base weapon)
  rapidCooldown: 0.085,
  invulnSeconds: 2.0,  // spawn protection after a death
  startX: VIEW.width / 2,
  startY: VIEW.height - 90,
};

export const BULLET = {
  speed: 640,
  radius: 4,
};

// Enemy table: each type is a distinct readable shape, motion and threat.
export const ENEMY = {
  drifter: { hp: 1, speed: 78, radius: 16, score: 100, color: '#ff5d8f', shootEvery: 2.6 },
  weaver:  { hp: 2, speed: 85, radius: 15, score: 150, color: '#ffb02e', shootEvery: 3.4 },
  charger: { hp: 1, speed: 70, radius: 15, score: 200, color: '#b06bff', shootEvery: 99 },
};

export const EBULLET = { speed: 190, radius: 5 };

// Combo: every 8 kills without taking a hit raises the multiplier, up to x5.
export const COMBO = { perLevel: 8, maxMult: 5, grazeRadius: 30, grazeScore: 25 };

export const POWERUP = {
  fallSpeed: 90,
  radius: 13,
  // kinds: 'spread' (3-way shot), 'rapid' (fast fire), 'shield' (one free hit)
  kinds: ['spread', 'rapid', 'shield'],
  dropChance: 0.14,   // chance an enemy drops one
  weaponSeconds: 14,  // how long spread / rapid last
};

export const WAVES = {
  baseCount: 6,        // enemies in wave 1
  perWave: 2,          // extra enemies each later wave
  spawnGap: 0.55,      // seconds between spawns (shrinks with wave)
  minSpawnGap: 0.22,
  clearBonus: 250,     // flat bonus per wave cleared
  bossEvery: 5,        // a boss on every 5th wave
};

export const BOSS = {
  radius: 46,
  baseHp: 60,
  hpPerWave: 12,
  score: 5000,
  y: 110,
};

export const COLORS = {
  bg: '#05060f',
  grid: '#0d1030',
  hud: '#e8f6ff',
  dim: '#7d8db3',
  accent: '#00f0ff',
  warn: '#ff2e63',
  gold: '#ffd319',
};

export const LIVES_START = 3;
