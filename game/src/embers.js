// Emberwing — embers.js: the things that fall and sparkle. Embers are the score
// pickups wisps drop; sparks are the Herald's slow bullets; particles and
// floating texts are the game's juice — they never affect the score.

import { GAME } from './config.js';
import { range } from './random.js';

export class Ember {
  constructor(x, y, rng) {
    this.x = x;
    this.y = y;
    this.vx = range(rng, -30, 30);
    this.vy = range(rng, 40, 90);
    this.radius = 7;
    this.age = 0;
    this.dead = false;
  }

  update(dt, player) {
    this.age += dt;
    // Embers drift down, then lean toward the moth when it comes close.
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const d = Math.hypot(dx, dy);
    if (d < 130 && d > 1) {
      const pull = (1 - d / 130) * 320;
      this.vx += (dx / d) * pull * dt;
      this.vy += (dy / d) * pull * dt;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vx *= 0.98;
    if (this.y > GAME.height + 20) this.dead = true;
  }
}

export class Spark {
  constructor(x, y, vx, vy) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.radius = 6;
    this.age = 0;
    this.dead = false;
  }

  update(dt) {
    this.age += dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    if (this.y > GAME.height + 20 || this.x < -20 || this.x > GAME.width + 20) this.dead = true;
  }
}

export class Particle {
  constructor(x, y, vx, vy, life, size, color) {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.life = life;
    this.maxLife = life;
    this.size = size;
    this.color = color;
  }

  update(dt) {
    this.life -= dt;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vx *= 0.96;
    this.vy *= 0.96;
  }

  get dead() {
    return this.life <= 0;
  }
}

/** A short-lived score popup that floats up and fades. */
export class FloatText {
  constructor(x, y, text, color) {
    this.x = x;
    this.y = y;
    this.text = text;
    this.color = color;
    this.life = 0.9;
    this.maxLife = 0.9;
  }

  update(dt) {
    this.life -= dt;
    this.y -= 42 * dt;
  }

  get dead() {
    return this.life <= 0;
  }
}

/** Burst of particles from an (x, y) point: the wisp-pop explosion. */
export function burst(particles, x, y, color, count, rng) {
  for (let i = 0; i < count; i++) {
    const a = range(rng, 0, Math.PI * 2);
    const speed = range(rng, 60, 260);
    particles.push(new Particle(
      x, y,
      Math.cos(a) * speed, Math.sin(a) * speed,
      range(rng, 0.3, 0.7), range(rng, 2, 5), color,
    ));
  }
}
