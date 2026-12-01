// Rendering: neon vector art, particles, starfield and every screen (title, HUD,
// pause, game over). Nothing here mutates game state.
import { VIEW, COLORS, BOSS, LIVES_START } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function glow(ctx, color, blur) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}

function drawShip(ctx, x, y, radius, color, tilt, shield) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  glow(ctx, color, 14);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -radius - 6);
  ctx.lineTo(radius * 0.85, radius * 0.8);
  ctx.lineTo(radius * 0.35, radius * 0.35);
  ctx.lineTo(-radius * 0.35, radius * 0.35);
  ctx.lineTo(-radius * 0.85, radius * 0.8);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, -radius * 0.25, radius * 0.28, 0, Math.PI * 2);
  ctx.fill();
  // Engine flame.
  const flick = 6 + Math.random() * 8;
  ctx.fillStyle = '#ffb02e';
  ctx.beginPath();
  ctx.moveTo(-5, radius * 0.7);
  ctx.lineTo(0, radius * 0.7 + flick + 8);
  ctx.lineTo(5, radius * 0.7);
  ctx.closePath();
  ctx.fill();
  if (shield) {
    ctx.strokeStyle = 'rgba(0,240,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 10, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawDrifter(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  glow(ctx, e.color, 12);
  ctx.fillStyle = e.flash > 0 ? '#ffffff' : e.color;
  ctx.beginPath();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + e.t * 0.6;
    const px = Math.cos(a) * e.radius;
    const py = Math.sin(a) * e.radius;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#1a0b12';
  ctx.beginPath();
  ctx.arc(0, 0, e.radius * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWeaver(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  ctx.rotate(Math.sin(e.t * 3) * 0.5);
  glow(ctx, e.color, 12);
  ctx.fillStyle = e.flash > 0 ? '#ffffff' : e.color;
  ctx.beginPath();
  ctx.moveTo(0, -e.radius);
  ctx.lineTo(e.radius * 0.9, 0);
  ctx.lineTo(0, e.radius);
  ctx.lineTo(-e.radius * 0.9, 0);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#241a05';
  ctx.beginPath();
  ctx.arc(0, 0, e.radius * 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCharger(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  const ang = e.state === 'dive'
    ? Math.atan2(e.diveVy, e.diveVx) + Math.PI / 2
    : Math.PI;
  ctx.rotate(ang);
  const charging = e.state === 'aim';
  glow(ctx, charging ? '#ff2e63' : e.color, charging ? 22 : 12);
  ctx.fillStyle = e.flash > 0 ? '#ffffff' : (charging ? '#ff2e63' : e.color);
  ctx.beginPath();
  ctx.moveTo(0, -e.radius - 6);
  ctx.lineTo(e.radius * 0.8, e.radius * 0.6);
  ctx.lineTo(0, e.radius * 0.2);
  ctx.lineTo(-e.radius * 0.8, e.radius * 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, -e.radius * 0.3, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBoss(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  glow(ctx, '#ff2e63', 26);
  ctx.fillStyle = b.flash > 0 ? '#ffffff' : '#ff2e63';
  ctx.beginPath();
  ctx.moveTo(0, -b.radius);
  ctx.lineTo(b.radius * 0.9, -b.radius * 0.3);
  ctx.lineTo(b.radius * 0.6, b.radius * 0.7);
  ctx.lineTo(0, b.radius * 1.05);
  ctx.lineTo(-b.radius * 0.6, b.radius * 0.7);
  ctx.lineTo(-b.radius * 0.9, -b.radius * 0.3);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#2b0512';
  ctx.beginPath();
  ctx.arc(0, -b.radius * 0.1, b.radius * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd319';
  ctx.beginPath();
  ctx.arc(0, -b.radius * 0.1, b.radius * 0.18 + Math.sin(b.t * 6) * 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPowerup(ctx, u) {
  ctx.save();
  ctx.translate(u.x, u.y);
  const pulse = 1 + Math.sin(u.t * 6) * 0.12;
  ctx.scale(pulse, pulse);
  const color = u.kind === 'shield' ? '#00f0ff' : u.kind === 'spread' ? '#ffd319' : '#7dff5e';
  glow(ctx, color, 14);
  ctx.fillStyle = '#0a0f1e';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, u.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = color;
  ctx.font = 'bold 15px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(u.kind === 'shield' ? 'H' : u.kind === 'spread' ? 'S' : 'R', 0, 1);
  ctx.restore();
}

function drawHud(ctx, state) {
  ctx.save();
  ctx.textBaseline = 'alphabetic';
  // Score, top centre, large.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hud;
  ctx.shadowColor = COLORS.accent;
  ctx.shadowBlur = 12;
  ctx.font = 'bold 30px monospace';
  ctx.fillText(String(state.score).padStart(6, '0'), VIEW.width / 2, 38);
  ctx.shadowBlur = 0;
  ctx.font = '12px monospace';
  ctx.fillStyle = COLORS.dim;
  ctx.fillText('SCORE', VIEW.width / 2, 56);

  // Wave, top left.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.accent;
  ctx.font = 'bold 20px monospace';
  ctx.fillText(`WAVE ${state.wave}`, 18, 34);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '12px monospace';
  ctx.fillText(state.boss ? 'VOID MAW' : `${state.enemies.length} HOSTILES`, 18, 54);

  // Lives as ship icons, top right.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.hud;
  ctx.font = 'bold 14px monospace';
  ctx.fillText('LIVES', VIEW.width - 18, 20);
  for (let i = 0; i < LIVES_START; i += 1) {
    const x = VIEW.width - 30 - i * 30;
    const y = 40;
    ctx.save();
    ctx.translate(x, y);
    if (i < state.lives) {
      ctx.fillStyle = '#00f0ff';
      ctx.shadowColor = '#00f0ff';
      ctx.shadowBlur = 8;
    } else {
      ctx.fillStyle = '#2a3352';
    }
    ctx.beginPath();
    ctx.moveTo(0, -9);
    ctx.lineTo(8, 7);
    ctx.lineTo(-8, 7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Combo multiplier, under the score.
  if (state.mult > 1) {
    ctx.textAlign = 'center';
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`x${state.mult} COMBO`, VIEW.width / 2, 82);
  }

  // Shield + weapon meter, bottom left.
  ctx.textAlign = 'left';
  ctx.font = 'bold 13px monospace';
  let my = VIEW.height - 18;
  if (state.shield) {
    ctx.fillStyle = '#00f0ff';
    ctx.fillText('◈ SHIELD READY', 18, my);
    my -= 20;
  }
  if (state.weapon !== 'single') {
    const label = state.weapon === 'spread' ? 'SPREAD SHOT' : 'RAPID FIRE';
    ctx.fillStyle = state.weapon === 'spread' ? COLORS.gold : '#7dff5e';
    ctx.fillText(`${label} ${Math.ceil(state.weaponTime)}s`, 18, my);
    ctx.fillStyle = '#22304f';
    rr(ctx, 18, my + 8, 140, 6, 3);
    ctx.fill();
    ctx.fillStyle = state.weapon === 'spread' ? COLORS.gold : '#7dff5e';
    rr(ctx, 18, my + 8, 140 * (state.weaponTime / 14), 6, 3);
    ctx.fill();
  }
  ctx.restore();
}

function drawBossBar(ctx, state) {
  const b = state.boss;
  if (!b) return;
  const w = 420;
  const x = (VIEW.width - w) / 2;
  const y = 92;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff2e63';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('VOID MAW', VIEW.width / 2, y - 6);
  ctx.fillStyle = '#2b0512';
  rr(ctx, x, y, w, 12, 6);
  ctx.fill();
  ctx.fillStyle = '#ff2e63';
  rr(ctx, x, y, w * Math.max(0, b.hp / b.maxHp), 12, 6);
  ctx.fill();
  ctx.strokeStyle = '#ff2e63';
  ctx.lineWidth = 1.5;
  rr(ctx, x, y, w, 12, 6);
  ctx.stroke();
  ctx.restore();
}

function drawBackground(ctx, state) {
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.save();
  ctx.strokeStyle = COLORS.grid;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.5;
  for (let x = 0; x <= VIEW.width; x += 80) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, VIEW.height); ctx.stroke();
  }
  for (let y = 0; y <= VIEW.height; y += 80) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW.width, y); ctx.stroke();
  }
  ctx.restore();
  for (const s of state.stars) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(s.tw));
    ctx.fillStyle = `rgba(232,246,255,${(a * s.z).toFixed(2)})`;
    ctx.fillRect(s.x, s.y, s.z * 2.2, s.z * 2.2);
  }
  // Vignette.
  const grad = ctx.createRadialGradient(
    VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.45,
    VIEW.width / 2, VIEW.height / 2, VIEW.height * 0.85,
  );
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,10,0.55)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

function drawTitle(ctx, state) {
  ctx.save();
  ctx.textAlign = 'center';
  const cx = VIEW.width / 2;
  ctx.fillStyle = COLORS.accent;
  ctx.shadowColor = COLORS.accent;
  ctx.shadowBlur = 26;
  ctx.font = 'bold 84px monospace';
  ctx.fillText('VOIDSTRIKE', cx, 250);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.warn;
  ctx.font = 'bold 22px monospace';
  ctx.fillText('— NEON SWARM DEFENSE —', cx, 292);
  ctx.fillStyle = COLORS.hud;
  ctx.font = '18px monospace';
  ctx.fillText('ARROWS / WASD or MOUSE — move      SPACE / CLICK — fire', cx, 360);
  ctx.fillText('Graze bullets for bonus. Chain kills for x5 combo.', cx, 390);
  ctx.fillText('Survive the waves. Break the VOID MAW every 5th wave.', cx, 420);
  const blink = Math.sin(state.time * 4) > -0.2;
  if (blink) {
    ctx.fillStyle = COLORS.gold;
    ctx.font = 'bold 24px monospace';
    ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', cx, 500);
  }
  ctx.fillStyle = COLORS.dim;
  ctx.font = '14px monospace';
  ctx.fillText('P pause    R restart    M mute', cx, 560);
  if (state.best > 0) {
    ctx.fillStyle = COLORS.hud;
    ctx.font = 'bold 16px monospace';
    ctx.fillText(`BEST  ${state.best}`, cx, 600);
  }
  ctx.restore();
}

function drawPaused(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(3,4,12,0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hud;
  ctx.font = 'bold 52px monospace';
  ctx.fillText('PAUSED', VIEW.width / 2, 340);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '18px monospace';
  ctx.fillText('Press P to resume — R to restart the run', VIEW.width / 2, 384);
  ctx.restore();
}

function drawGameOver(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(3,4,12,0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  const cx = VIEW.width / 2;
  ctx.fillStyle = COLORS.warn;
  ctx.shadowColor = COLORS.warn;
  ctx.shadowBlur = 22;
  ctx.font = 'bold 64px monospace';
  ctx.fillText('GAME OVER', cx, 210);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.hud;
  ctx.font = 'bold 20px monospace';
  ctx.fillText('FINAL SCORE', cx, 268);
  ctx.fillStyle = COLORS.gold;
  ctx.shadowColor = COLORS.gold;
  ctx.shadowBlur = 18;
  ctx.font = 'bold 72px monospace';
  ctx.fillText(String(state.score), cx, 348);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.hud;
  ctx.font = '20px monospace';
  ctx.fillText(`WAVE REACHED  ${state.wave}      KILLS  ${state.kills}      GRAZES  ${state.grazes}`, cx, 400);
  ctx.fillStyle = state.score >= state.best && state.score > 0 ? COLORS.gold : COLORS.dim;
  ctx.font = 'bold 18px monospace';
  ctx.fillText(state.score >= state.best && state.score > 0 ? '★ NEW BEST ★' : `BEST  ${state.best}`, cx, 436);
  if (state.deathCause) {
    ctx.fillStyle = COLORS.warn;
    ctx.font = 'bold 18px monospace';
    ctx.fillText(state.deathCause, cx, 486);
  }
  const blink = Math.sin(state.time * 4) > -0.2;
  if (blink) {
    ctx.fillStyle = COLORS.hud;
    ctx.font = 'bold 22px monospace';
    ctx.fillText('PRESS R TO FLY AGAIN', cx, 560);
  }
  ctx.restore();
}

function drawBossWarn(ctx, state) {
  if (state.bossWarn <= 0) return;
  const a = Math.min(1, state.bossWarn);
  ctx.save();
  ctx.globalAlpha = a;
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.warn;
  ctx.shadowColor = COLORS.warn;
  ctx.shadowBlur = 20;
  ctx.font = 'bold 44px monospace';
  ctx.fillText('⚠ WARNING ⚠', VIEW.width / 2, 300);
  ctx.font = 'bold 24px monospace';
  ctx.fillText('VOID MAW APPROACHES', VIEW.width / 2, 340);
  ctx.restore();
}

/** Draw one frame of `state` onto `ctx`. */
export function draw(ctx, state) {
  ctx.save();
  if (state.shake > 0) {
    const s = state.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawBackground(ctx, state);

  for (const b of state.bullets) {
    ctx.save();
    glow(ctx, '#00f0ff', 10);
    ctx.fillStyle = '#bff6ff';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const b of state.ebullets) {
    ctx.save();
    glow(ctx, '#ff2e63', 10);
    ctx.fillStyle = '#ff8fb0';
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  for (const u of state.powerups) drawPowerup(ctx, u);
  for (const e of state.enemies) {
    if (e.kind === 'drifter') drawDrifter(ctx, e);
    else if (e.kind === 'weaver') drawWeaver(ctx, e);
    else drawCharger(ctx, e);
  }
  if (state.boss) drawBoss(ctx, state.boss);
  for (const pt of state.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;

  const p = state.player;
  if (p.alive && state.phase !== 'title') {
    const blink = p.invuln > 0 && Math.floor(state.time * 12) % 2 === 0;
    if (!blink) drawShip(ctx, p.x, p.y, p.radius, '#00f0ff', 0, state.shield);
  }

  if (state.phase === 'play' || state.phase === 'paused') {
    drawHud(ctx, state);
    drawBossBar(ctx, state);
    drawBossWarn(ctx, state);
  }
  if (state.phase === 'title') drawTitle(ctx, state);
  if (state.phase === 'paused') drawPaused(ctx, state);
  if (state.phase === 'over') {
    drawHud(ctx, state);
    drawGameOver(ctx, state);
  }

  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255,46,99,${(state.flash * 0.5).toFixed(2)})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
  ctx.restore();
}
