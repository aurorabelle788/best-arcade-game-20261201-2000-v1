// Emberwing — player.js: the lantern moth. It steers, auto-fires light bolts,
// grazes wisps to charge its Lumen meter, and spends a full meter on FLARE — a
// screen-clearing burst. Deaths are always named: the game records what hit it.

import { GAME, PLAYER } from './config.js';

export class Player {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = GAME.width / 2;
    this.y = GAME.height - 110;
    this.vx = 0;
    this.vy = 0;
    this.radius = PLAYER.radius;
    this.lives = PLAYER.maxLives;
    this.invulnerable = 0;
    this.fireTimer = 0;
    this.flare = 0;
    this.flareReady = false;
    this.wingPhase = 0;
    this.dead = false;
    this.lastDeathCause = '';
    this.thrust = 0;
  }

  /** Steer with keys, or follow the pointer while it is held down. */
  update(dt, input) {
    if (this.dead) return;
    const steer = input.steerVector();
    if (steer.x !== 0 || steer.y !== 0) {
      this.vx = steer.x * PLAYER.speed;
      this.vy = steer.y * PLAYER.speed;
      this.thrust = 1;
    } else if (input.pointer.active && input.pointer.down) {
      const dx = input.pointer.x - this.x;
      const dy = input.pointer.y - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 6) {
        const speed = Math.min(PLAYER.speed * 1.15, dist * 8);
        this.vx = (dx / dist) * speed;
        this.vy = (dy / dist) * speed;
        this.thrust = 0.7;
      } else {
        this.vx = 0;
        this.vy = 0;
        this.thrust = 0;
      }
    } else {
      this.vx = 0;
      this.vy = 0;
      this.thrust = 0;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    const m = this.radius + 4;
    this.x = Math.max(m, Math.min(GAME.width - m, this.x));
    this.y = Math.max(GAME.hudHeight + m, Math.min(GAME.floorY - m, this.y));
    this.wingPhase += dt * (10 + this.thrust * 14);
    if (this.invulnerable > 0) this.invulnerable -= dt;
    this.fireTimer -= dt;
  }

  /** The moth fires on its own: true when a bolt should spawn this frame. */
  wantsToFire() {
    if (this.dead || this.fireTimer > 0) return false;
    this.fireTimer = PLAYER.fireInterval;
    return true;
  }

  /** Charge the Lumen meter; a full meter arms the FLARE. Returns true on arming. */
  addFlare(amount) {
    if (this.dead) return false;
    this.flare = Math.min(PLAYER.flareNeed, this.flare + amount);
    if (this.flare >= PLAYER.flareNeed && !this.flareReady) {
      this.flareReady = true;
      return true;
    }
    return false;
  }

  /** Spend a full meter on FLARE. Returns false when the meter is not full. */
  spendFlare() {
    if (!this.flareReady) return false;
    this.flare = 0;
    this.flareReady = false;
    this.invulnerable = Math.max(this.invulnerable, 1.2);
    return true;
  }

  /** Kill the moth: record the cause, lose a life, respawn or stay dead. */
  die(cause) {
    if (this.dead || this.invulnerable > 0) return false;
    this.lastDeathCause = cause;
    this.lives -= 1;
    this.flare = Math.max(0, this.flare - 40);
    this.flareReady = false;
    if (this.lives <= 0) {
      this.dead = true;
      return true;
    }
    this.invulnerable = PLAYER.respawnInvulnerable;
    this.x = GAME.width / 2;
    this.y = GAME.height - 110;
    this.vx = 0;
    this.vy = 0;
    return true;
  }
}
