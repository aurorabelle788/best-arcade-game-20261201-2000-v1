// Emberwing — render.js: everything the player sees. The night sky, the moth,
// the wisps, the HUD (score at the top, wave at the left, lives at the right),
// and the title, pause and game-over screens. All art is drawn in code.

import { GAME, PALETTE, PLAYER } from './config.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.stars = [];
    for (let i = 0; i < 90; i++) {
      this.stars.push({
        x: Math.random() * GAME.width,
        y: Math.random() * GAME.height,
        size: Math.random() * 1.8 + 0.4,
        twinkle: Math.random() * Math.PI * 2,
        depth: Math.random() * 0.6 + 0.2,
      });
    }
  }

  /** Draw one whole frame for the current game state. */
  draw(state) {
    const ctx = this.ctx;
    this.drawSky(ctx, state.time);
    if (state.mode === 'title') this.drawTitle(ctx, state);
    if (state.mode === 'playing' || state.mode === 'paused' || state.mode === 'over') {
      this.drawWorld(ctx, state);
      this.drawHud(ctx, state);
    }
    if (state.mode === 'playing' && state.waves.bannerTimer > 0) this.drawWaveBanner(ctx, state);
    if (state.mode === 'paused') this.drawPaused(ctx);
    if (state.mode === 'over') this.drawGameOver(ctx, state);
  }

  drawSky(ctx, time) {
    const g = ctx.createLinearGradient(0, 0, 0, GAME.height);
    g.addColorStop(0, PALETTE.skyTop);
    g.addColorStop(0.55, PALETTE.skyMid);
    g.addColorStop(1, PALETTE.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, GAME.width, GAME.height);
    // Twinkling stars, two depths for a slow parallax drift.
    for (const s of this.stars) {
      const a = 0.35 + 0.45 * Math.abs(Math.sin(time * 0.7 * s.depth + s.twinkle));
      ctx.globalAlpha = a;
      ctx.fillStyle = PALETTE.star;
      ctx.fillRect(s.x, (s.y + time * 4 * s.depth) % GAME.height, s.size, s.size);
    }
    ctx.globalAlpha = 1;
    // A low moon, the moth's lantern-light in the distance.
    const mg = ctx.createRadialGradient(830, 90, 6, 830, 90, 70);
    mg.addColorStop(0, 'rgba(255, 240, 200, 0.9)');
    mg.addColorStop(0.25, 'rgba(255, 220, 150, 0.35)');
    mg.addColorStop(1, 'rgba(255, 220, 150, 0)');
    ctx.fillStyle = mg;
    ctx.fillRect(750, 10, 160, 160);
  }

  drawWorld(ctx, state) {
    for (const ember of state.embers) this.drawEmber(ctx, ember, state.time);
    for (const spark of state.sparks) this.drawSpark(ctx, spark);
    for (const bolt of state.bolts) this.drawBolt(ctx, bolt);
    for (const wisp of state.wisps) this.drawWisp(ctx, wisp, state.time);
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (!state.player.dead) this.drawMoth(ctx, state.player, state.time);
    for (const t of state.texts) {
      ctx.globalAlpha = Math.max(0, t.life / t.maxLife);
      ctx.fillStyle = t.color;
      ctx.font = 'bold 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
    // FLARE flash: a violet wash that fades over the whole screen.
    if (state.flareFlash > 0) {
      ctx.globalAlpha = Math.min(0.45, state.flareFlash * 0.6);
      ctx.fillStyle = PALETTE.flareViolet;
      ctx.fillRect(0, 0, GAME.width, GAME.height);
      ctx.globalAlpha = 1;
    }
  }

  drawMoth(ctx, player, time) {
    const blink = player.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.35;
    const flap = Math.sin(player.wingPhase) * 0.55;
    const x = player.x;
    const y = player.y;
    ctx.save();
    ctx.translate(x, y);
    // Glow of the lantern body.
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 46);
    glow.addColorStop(0, 'rgba(125, 249, 255, 0.5)');
    glow.addColorStop(1, 'rgba(125, 249, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 46, 0, Math.PI * 2);
    ctx.fill();
    // Wings: two sweeping arcs that flap with wingPhase.
    ctx.fillStyle = PALETTE.mothWing;
    for (const side of [-1, 1]) {
      ctx.save();
      ctx.rotate(side * (0.5 + flap * 0.5));
      ctx.beginPath();
      ctx.ellipse(side * 16, -4, 17, 9, side * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body and head, bright against the dark sky.
    ctx.fillStyle = PALETTE.mothWhite;
    ctx.beginPath();
    ctx.ellipse(0, 2, 7, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0b1030';
    ctx.beginPath();
    ctx.arc(-2.5, -8, 1.8, 0, Math.PI * 2);
    ctx.arc(2.5, -8, 1.8, 0, Math.PI * 2);
    ctx.fill();
    // Antennae.
    ctx.strokeStyle = PALETTE.mothCyan;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-3, -12);
    ctx.quadraticCurveTo(-9, -20, -13, -18);
    ctx.moveTo(3, -12);
    ctx.quadraticCurveTo(9, -20, 13, -18);
    ctx.stroke();
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  drawWisp(ctx, wisp, time) {
    const x = wisp.x;
    const y = wisp.y;
    const flicker = 1 + Math.sin(time * 9 + wisp.phase) * 0.08;
    ctx.save();
    ctx.translate(x, y);
    const hot = wisp.type === 'herald' ? PALETTE.wispPink : wisp.type === 'dasher' ? PALETTE.wispRed : PALETTE.emberOrange;
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, wisp.radius * 2.4);
    glow.addColorStop(0, wisp.flash > 0 ? 'rgba(255,255,255,0.85)' : hot);
    glow.addColorStop(1, 'rgba(255, 122, 26, 0)');
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, wisp.radius * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // Flame teardrop body.
    ctx.fillStyle = wisp.flash > 0 ? '#ffffff' : hot;
    ctx.beginPath();
    ctx.moveTo(0, -wisp.radius * flicker);
    ctx.bezierCurveTo(wisp.radius, -wisp.radius * 0.4, wisp.radius * 0.9, wisp.radius * 0.7, 0, wisp.radius);
    ctx.bezierCurveTo(-wisp.radius * 0.9, wisp.radius * 0.7, -wisp.radius, -wisp.radius * 0.4, 0, -wisp.radius * flicker);
    ctx.fill();
    // Eyes: the nearest threat is always readable, even at a glance.
    ctx.fillStyle = '#1c0a12';
    const eyeY = -wisp.radius * 0.15;
    const eyeDX = wisp.radius * 0.38;
    const eyeR = Math.max(2, wisp.radius * 0.16);
    ctx.beginPath();
    ctx.arc(-eyeDX, eyeY, eyeR, 0, Math.PI * 2);
    ctx.arc(eyeDX, eyeY, eyeR, 0, Math.PI * 2);
    ctx.fill();
    if (wisp.type === 'dasher' && wisp.state === 'aim') {
      // The telegraph: a pulsing ring says "it is about to charge".
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.5 + 0.4 * Math.sin(time * 18);
      ctx.beginPath();
      ctx.arc(0, 0, wisp.radius + 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    if (wisp.type === 'herald') {
      // The Herald wears a crown of horns and a health bar below its body,
      // clear of the HUD strip at the top of the screen.
      ctx.strokeStyle = PALETTE.wispPink;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-wisp.radius, -wisp.radius * 0.7);
      ctx.lineTo(-wisp.radius - 12, -wisp.radius - 14);
      ctx.moveTo(wisp.radius, -wisp.radius * 0.7);
      ctx.lineTo(wisp.radius + 12, -wisp.radius - 14);
      ctx.stroke();
      const barW = 110;
      const barY = wisp.radius + 16;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      roundRect(ctx, -barW / 2, barY, barW, 9, 4);
      ctx.fill();
      ctx.fillStyle = PALETTE.wispPink;
      roundRect(ctx, -barW / 2, barY, barW * Math.max(0, wisp.hp / wisp.maxHp), 9, 4);
      ctx.fill();
    }
    ctx.restore();
  }

  drawEmber(ctx, ember, time) {
    const pulse = 1 + Math.sin(time * 6 + ember.age * 3) * 0.15;
    ctx.save();
    ctx.translate(ember.x, ember.y);
    const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 20);
    glow.addColorStop(0, 'rgba(255, 194, 61, 0.8)');
    glow.addColorStop(1, 'rgba(255, 194, 61, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 20, 0, Math.PI * 2);
    ctx.fill();
    // A four-point star: the pickup reads as "worth catching" at any size.
    ctx.fillStyle = PALETTE.emberGold;
    ctx.beginPath();
    ctx.moveTo(0, -9 * pulse);
    ctx.quadraticCurveTo(2, -2, 9 * pulse, 0);
    ctx.quadraticCurveTo(2, 2, 0, 9 * pulse);
    ctx.quadraticCurveTo(-2, 2, -9 * pulse, 0);
    ctx.quadraticCurveTo(-2, -2, 0, -9 * pulse);
    ctx.fill();
    ctx.restore();
  }

  drawSpark(ctx, spark) {
    ctx.save();
    ctx.translate(spark.x, spark.y);
    ctx.fillStyle = PALETTE.wispPink;
    ctx.beginPath();
    ctx.arc(0, 0, spark.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, 0, spark.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawBolt(ctx, bolt) {
    ctx.save();
    ctx.translate(bolt.x, bolt.y);
    ctx.fillStyle = '#bff6ff';
    ctx.shadowColor = PALETTE.mothCyan;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.ellipse(0, 0, 3.5, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawHud(ctx, state) {
    const { player, score, waves } = state;
    // Top bar: a dark strip so the score always reads against the sky.
    ctx.fillStyle = 'rgba(6, 8, 26, 0.72)';
    ctx.fillRect(0, 0, GAME.width, GAME.hudHeight);
    ctx.fillStyle = 'rgba(125, 249, 255, 0.25)';
    ctx.fillRect(0, GAME.hudHeight, GAME.width, 2);

    // Wave, top left.
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('WAVE', 18, 22);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText(String(waves.wave), 18, 50);

    // Score, top centre, biggest thing on the bar.
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('SCORE', GAME.width / 2, 22);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillText(String(score.score).padStart(6, '0'), GAME.width / 2, 52);

    // Combo, under the score, only while a chain is alive.
    if (score.combo > 1) {
      ctx.fillStyle = PALETTE.emberGold;
      ctx.font = 'bold 14px system-ui, sans-serif';
      ctx.fillText(`COMBO x${score.combo}`, GAME.width / 2, 76);
      ctx.fillStyle = 'rgba(255, 194, 61, 0.3)';
      ctx.fillRect(GAME.width / 2 - 40, 82, 80, 4);
      ctx.fillStyle = PALETTE.emberGold;
      ctx.fillRect(GAME.width / 2 - 40, 82, 80 * (score.comboTimer / 2.5), 4);
    }

    // Lives, top right, as little moths.
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('LIVES', GAME.width - 18, 22);
    for (let i = 0; i < PLAYER.maxLives; i++) {
      const cx = GAME.width - 30 - i * 26;
      const cy = 42;
      ctx.fillStyle = i < player.lives ? PALETTE.mothCyan : 'rgba(125, 249, 255, 0.18)';
      ctx.beginPath();
      ctx.ellipse(cx, cy, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx - 7, cy - 3, 6, 3.5, -0.5, 0, Math.PI * 2);
      ctx.ellipse(cx + 7, cy - 3, 6, 3.5, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Lumen meter, bottom centre: fills as you graze and catch embers.
    const meterW = 220;
    const meterX = (GAME.width - meterW) / 2;
    const meterY = GAME.height - 22;
    ctx.textAlign = 'center';
    ctx.fillStyle = player.flareReady ? PALETTE.flareViolet : PALETTE.hudDim;
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillText(player.flareReady ? 'FLARE READY — press SPACE / SHIFT' : 'LUMEN', GAME.width / 2, meterY - 6);
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    roundRect(ctx, meterX, meterY, meterW, 8, 4);
    ctx.fill();
    ctx.fillStyle = player.flareReady ? PALETTE.flareViolet : PALETTE.mothCyan;
    roundRect(ctx, meterX, meterY, meterW * (player.flare / 100), 8, 4);
    ctx.fill();
  }

  drawWaveBanner(ctx, state) {
    const a = Math.min(1, state.waves.bannerTimer);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(183, 140, 255, 0.9)';
    ctx.shadowBlur = 24;
    ctx.fillText(state.waves.bannerText, GAME.width / 2, GAME.height / 2 - 40);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }

  drawTitle(ctx, state) {
    // The attract scene behind the title: wisps drifting, embers floating.
    for (const ember of state.embers) this.drawEmber(ctx, ember, state.time);
    for (const wisp of state.wisps) this.drawWisp(ctx, wisp, state.time);
    if (!state.player.dead) this.drawMoth(ctx, state.player, state.time);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(125, 249, 255, 0.8)';
    ctx.shadowBlur = 30;
    ctx.fillText('EMBERWING', GAME.width / 2, 190);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.emberGold;
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('a lantern-moth arcade game', GAME.width / 2, 226);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = '17px system-ui, sans-serif';
    ctx.fillText('Steer with WASD, arrows or mouse — your moth fires on its own.', GAME.width / 2, 300);
    ctx.fillText('Catch falling embers. Graze wisps for Lumen. Spend a full meter on FLARE.', GAME.width / 2, 328);
    ctx.fillText('Dodge the wisps — one touch costs a life. Three lives, then the dark.', GAME.width / 2, 356);
    const blink = Math.floor(state.time * 1.6) % 2 === 0;
    if (blink) {
      ctx.fillStyle = PALETTE.mothCyan;
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.fillText('PRESS ENTER OR CLICK TO PLAY', GAME.width / 2, 430);
    }
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('P pause   ·   M mute   ·   SPACE / SHIFT flare when the meter is full', GAME.width / 2, 590);
    ctx.fillText('WAVE 5 brings the Storm Herald. Good hunting, little light.', GAME.width / 2, 612);
  }

  drawPaused(ctx) {
    ctx.fillStyle = 'rgba(6, 8, 26, 0.6)';
    ctx.fillRect(0, 0, GAME.width, GAME.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 48px system-ui, sans-serif';
    ctx.fillText('PAUSED', GAME.width / 2, GAME.height / 2);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Press P or Esc to keep flying', GAME.width / 2, GAME.height / 2 + 36);
  }

  drawGameOver(ctx, state) {
    ctx.fillStyle = 'rgba(6, 8, 26, 0.72)';
    ctx.fillRect(0, 0, GAME.width, GAME.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = 'bold 56px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(255, 93, 93, 0.7)';
    ctx.shadowBlur = 26;
    ctx.fillText('GAME OVER', GAME.width / 2, 210);
    ctx.shadowBlur = 0;
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(`The dark took your light — struck by ${state.player.lastDeathCause || 'a cinder wisp'}.`, GAME.width / 2, 250);
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText('FINAL SCORE', GAME.width / 2, 310);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 54px system-ui, sans-serif';
    ctx.fillText(String(state.score.score).padStart(6, '0'), GAME.width / 2, 368);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = '17px system-ui, sans-serif';
    const best = Math.max(state.score.score, state.best);
    ctx.fillText(`Best ${String(best).padStart(6, '0')}   ·   Wave ${state.waves.wave}   ·   ${state.score.kills} wisps popped   ·   ${state.score.embersCollected} embers   ·   best combo x${state.score.bestCombo}`, GAME.width / 2, 412);
    const blink = Math.floor(state.time * 1.6) % 2 === 0;
    if (blink) {
      ctx.fillStyle = PALETTE.mothCyan;
      ctx.font = 'bold 22px system-ui, sans-serif';
      ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', GAME.width / 2, 480);
    }
    ctx.fillStyle = PALETTE.hudDim;
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText('R restarts instantly — no menus, no waiting.', GAME.width / 2, 540);
  }
}
