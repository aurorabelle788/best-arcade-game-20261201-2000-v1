// Emberwing — wisps.js: the cinder wisps, the game's threats. Four flyers with
// readable movement patterns, plus the Storm Herald that closes every fifth
// wave. Each wisp knows its own score value and what a death by it is called.

import { GAME, WAVES } from './config.js';
import { range, rangeInt } from './random.js';

export const WISP_TYPES = {
  drifter: { hp: 1, radius: 16, score: 50, speed: 1.0, emberDrops: 1 },
  weaver: { hp: 2, radius: 15, score: 80, speed: 0.9, emberDrops: 2 },
  splitter: { hp: 3, radius: 19, score: 120, speed: 0.75, emberDrops: 2 },
  dasher: { hp: 2, radius: 14, score: 150, speed: 0.8, emberDrops: 2 },
  mini: { hp: 1, radius: 10, score: 30, speed: 1.25, emberDrops: 1 },
};

export class Wisp {
  constructor(type, x, y, speedMul, rng) {
    const spec = WISP_TYPES[type];
    this.type = type;
    this.x = x;
    this.y = y;
    this.hp = spec.hp;
    this.maxHp = spec.hp;
    this.radius = spec.radius;
    this.score = spec.score;
    this.emberDrops = spec.emberDrops;
    this.baseSpeed = 60 * spec.speed * speedMul;
    this.vx = 0;
    this.vy = this.baseSpeed;
    this.age = range(rng, 0, Math.PI * 2);
    this.phase = range(rng, 0, Math.PI * 2);
    this.state = 'drift';
    this.stateTimer = rangeInt(rng, 0, 1);
    this.flash = 0;
    this.grazed = false;
    this.dead = false;
    this.rng = rng;
  }

  /** Move one step: each type flies its own readable pattern. */
  update(dt, player) {
    this.age += dt;
    if (this.flash > 0) this.flash -= dt;
    if (this.type === 'weaver') {
      this.x += Math.sin(this.age * 2.4 + this.phase) * 95 * dt;
      this.y += this.baseSpeed * dt;
    } else if (this.type === 'dasher') {
      this.stateTimer -= dt;
      if (this.state === 'drift') {
        this.y += this.baseSpeed * dt;
        if (this.stateTimer <= 0) {
          this.state = 'aim';
          this.stateTimer = 0.45;
        }
      } else if (this.state === 'aim') {
        // Telegraph the charge: the dasher trembles and glows before it lunges.
        this.x += Math.sin(this.age * 40) * 2;
        if (this.stateTimer <= 0) {
          const dx = player.x - this.x;
          const dy = player.y - this.y;
          const d = Math.hypot(dx, dy) || 1;
          this.vx = (dx / d) * 330;
          this.vy = (dy / d) * 330;
          this.state = 'charge';
          this.stateTimer = 0.7;
        }
      } else {
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        if (this.stateTimer <= 0) {
          this.state = 'drift';
          this.stateTimer = rangeInt(this.rng, 1, 2);
          this.vx = 0;
          this.vy = this.baseSpeed;
        }
      }
    } else {
      this.y += this.baseSpeed * dt;
      this.x += Math.sin(this.age * 1.1 + this.phase) * 12 * dt;
    }
  }

  /** What the game-over screen names when this wisp kills the moth. */
  deathCause() {
    return {
      drifter: 'a drifting cinder wisp',
      weaver: 'a weaving cinder wisp',
      splitter: 'a splitting cinder wisp',
      dasher: 'a charging dasher wisp',
      mini: 'a cinder spark',
    }[this.type];
  }

  get offscreen() {
    return this.y > GAME.height + 40 || this.x < -60 || this.x > GAME.width + 60;
  }
}

export class StormHerald {
  constructor(wave, rng) {
    this.type = 'herald';
    this.x = GAME.width / 2;
    this.y = -50;
    this.hp = WAVES.heraldHp + Math.floor(wave / 5) * 6;
    this.maxHp = this.hp;
    this.radius = 44;
    this.score = 1000;
    this.emberDrops = 8;
    this.age = 0;
    this.phase = rng() * Math.PI * 2;
    this.state = 'enter';
    this.stateTimer = 1.2;
    this.burstTimer = 1.6;
    this.flash = 0;
    this.dead = false;
  }

  /** The Herald sweeps across the top and fires radial ember bursts. */
  update(dt, player, spawnSpark) {
    this.age += dt;
    if (this.flash > 0) this.flash -= dt;
    if (this.state === 'enter') {
      this.y += 70 * dt;
      if (this.y >= 130) this.state = 'sweep';
    } else {
      this.x = GAME.width / 2 + Math.sin(this.age * 0.7 + this.phase) * 300;
      this.y = 130 + Math.sin(this.age * 1.3) * 26;
      this.burstTimer -= dt;
      if (this.burstTimer <= 0) {
        this.burstTimer = 1.7;
        // A ring of slow sparks: dodge through the gaps, never tank it.
        const count = 10;
        for (let i = 0; i < count; i++) {
          const a = (i / count) * Math.PI * 2 + this.age;
          spawnSpark(this.x, this.y, Math.cos(a) * 95, Math.sin(a) * 95 + 40);
        }
      }
    }
  }

  deathCause() {
    return "the Storm Herald's ember burst";
  }

  get offscreen() {
    return false;
  }
}

/** Pick the wisp type for a spawn slot: the mix opens up as waves climb. */
export function pickWispType(wave, rng) {
  const roll = rng();
  if (wave >= 4 && roll < 0.14) return 'dasher';
  if (wave >= 3 && roll < 0.34) return 'splitter';
  if (wave >= 2 && roll < 0.58) return 'weaver';
  return 'drifter';
}

/** Spawn one wisp at a random x along the top, just above the screen. */
export function spawnWisp(wave, rng) {
  const type = pickWispType(wave, rng);
  const speedMul = 1 + (wave - 1) * 0.09;
  return new Wisp(type, range(rng, 40, GAME.width - 40), -30, speedMul, rng);
}
