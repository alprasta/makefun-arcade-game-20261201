# VOIDSTRIKE — Neon Swarm Defense

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/alprasta/makefun-arcade-game-20261201/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/alprasta/makefun-arcade-game-20261201/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

A neon vertical space shooter for the make.fun bounty
`best-arcade-game-20261201-2000` ($100, 50 places).

You are the last interceptor above a neon void. Hold the line against
escalating enemy waves, chain kills into a combo, graze bullets for
bonus points, and face the VOID MAW boss every fifth wave. Survive as
long as you can — the swarm does not stop.

## Play

Open `game/index.html` in desktop Chrome (or `node serve.ts` and visit
http://localhost:8080). No network request, no build step.

- **Move**: arrow keys or WASD. **Fire**: Space, or click and hold the
  mouse (the ship follows the cursor while you hold). **Pause**: P.
  **Mute**: M. **Restart** after game over: R.
- **Enemies**: drifters cruise straight down, weavers sine-wave across
  the screen, chargers telegraph and then lunge at you.
- **Power-ups**: spread shot, rapid fire, and shield — dropped by
  destroyed enemies.
- **Combo**: kills in quick succession raise the combo multiplier up to
  x5; it decays if you stop scoring. **Graze**: skim close to an enemy
  bullet without being hit for +25 points per graze.
- **Waves**: each wave ends when its enemies are destroyed; every 5th
  wave is a boss fight against VOID MAW, with a health bar at the top.
- **Lives**: you have 3 lives. Losing all of them ends the run. The
  game-over screen shows your FINAL SCORE, wave reached, kills, grazes,
  and what killed you. Press R for an instant restart.
- **HUD**: score top-center, wave top-left, lives top-right.
- **Sound** is synthesized with WebAudio — no sound files.

## How it works

- `game/src/config.js` — tuning constants: player speed and fire rate,
  enemy stats, wave scaling, combo and graze scoring, boss settings.
- `game/src/random.js` — seeded random number generator, so runs and
  screenshots are reproducible from a fixed seed.
- `game/src/input.js` — keyboard and mouse input: movement, firing,
  pause, mute, and restart.
- `game/src/audio.js` — WebAudio synthesized sound effects: shots,
  explosions, power-up pickups, graze ticks, and the boss alarm.
- `game/src/entities.js` — the player ship, bullets, and the three enemy
  types (drifter, weaver, charger), plus power-ups and the VOID MAW
  boss.
- `game/src/waves.js` — wave composition and spawning: enemy counts and
  mix scale with the wave number, and every 5th wave spawns the boss.
- `game/src/render.js` — canvas drawing: the neon starfield, ships,
  bullets and particles, the boss health bar, the HUD (score, wave,
  lives), and the title, pause and game-over screens.
- `game/src/main.js` — boot and the fixed-step loop: updates, collisions
  (bullets, graze, power-ups), combo decay, lives, and win/lose state.
- `game/src/shots.js` — the four staged screenshot scenes; each builds
  with the same calls the game uses and runs the real simulation a fixed
  number of steps from a fixed seed, so screenshots are reproducible.
- `main.ts` — the entry program: copies `game/` and `screenshots/` to
  `/output` (or `$MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` with
  the vendored make.fun library. Run it twice: the output is byte-identical.

## Screenshots

1. `1-title.jpg` — the title screen: VOIDSTRIKE over the neon
   starfield, with the controls listed.
2. `2-action.jpg` — WAVE 2 action: score 001825, x2 combo, the ship
   firing a spread shot through a swarm of drifters and weavers.
3. `3-boss.jpg` — WAVE 5: the VOID MAW boss with its health bar across
   the top, bullets filling the screen.
4. `4-gameover.jpg` — GAME OVER: final score 7450, wave 4, kills 29,
   grazes 7, and the death cause shown.

## License

MIT — see `LICENSE`.

<sub>Entered on [make.fun](https://make.fun/?ref=58yp00jq&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
