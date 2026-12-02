// Emberwing — collide.js: every meeting of two things, and the score they make.
// Bolts kill wisps, wisps and sparks kill the moth, embers feed the score, and a
// wisp that passes close without touching is a graze — the game's risk-reward.

import { PLAYER, SCORING } from './config.js';
import { Ember, FloatText, burst } from './embers.js';
import { Wisp } from './wisps.js';

export class ScoreKeeper {
  constructor() {
    this.reset();
  }

  reset() {
    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.kills = 0;
    this.grazes = 0;
    this.embersCollected = 0;
    this.bestCombo = 0;
  }

  /** A kill refreshes the combo clock and raises the multiplier. */
  registerKill() {
    this.combo = Math.min(SCORING.maxCombo, this.combo + 1);
    this.comboTimer = SCORING.comboWindow;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.kills++;
  }

  tick(dt) {
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
  }

  /** Every score event is multiplied by the combo (x1 when no combo). */
  award(base) {
    const mult = Math.max(1, this.combo);
    const points = base * mult;
    this.score += points;
    return points;
  }
}

function circlesHit(a, b, slack = 0) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const r = a.radius + b.radius - slack;
  return dx * dx + dy * dy < r * r;
}

/**
 * Resolve one frame of collisions. `world` carries the live lists (bolts,
 * wisps, embers, sparks, particles, texts), the player, the score keeper, the
 * sound bank and the rng; `onPlayerDeath(cause)` is called once per death.
 */
export function resolveCollisions(world, onPlayerDeath) {
  const { player, score, sounds, rng } = world;

  // --- bolts vs wisps -------------------------------------------------------
  for (const bolt of world.bolts) {
    if (bolt.dead) continue;
    for (const wisp of world.wisps) {
      if (wisp.dead || wisp.offscreen) continue;
      if (circlesHit(bolt, wisp, 2)) {
        bolt.dead = true;
        wisp.hp -= bolt.damage;
        wisp.flash = 0.12;
        if (wisp.hp <= 0) killWisp(world, wisp);
        break;
      }
    }
  }

  // --- wisps and sparks vs the moth ----------------------------------------
  if (!player.dead && player.invulnerable <= 0) {
    for (const wisp of world.wisps) {
      if (wisp.dead) continue;
      if (circlesHit(player, wisp, 6)) {
        if (player.die(wisp.deathCause())) onPlayerDeath(wisp.deathCause());
        break;
      }
    }
    if (!player.dead) {
      for (const spark of world.sparks) {
        if (spark.dead) continue;
        if (circlesHit(player, spark, 2)) {
          spark.dead = true;
          if (player.die("the Storm Herald's ember burst")) onPlayerDeath("the Storm Herald's ember burst");
          break;
        }
      }
    }
  }

  // --- graze: close, not touching, and not grazed before --------------------
  if (!player.dead && player.invulnerable <= 0) {
    for (const wisp of world.wisps) {
      if (wisp.dead || wisp.grazed) continue;
      const dx = player.x - wisp.x;
      const dy = player.y - wisp.y;
      const d = Math.hypot(dx, dy);
      if (d < PLAYER.grazeRadius + wisp.radius && d > player.radius + wisp.radius - 6) {
        wisp.grazed = true;
        score.grazes++;
        const points = score.award(SCORING.graze);
        player.addFlare(12);
        sounds.grazeShimmer();
        world.texts.push(new FloatText(player.x, player.y - 26, `GRAZE +${points}`, '#b78cff'));
      }
    }
  }

  // --- embers vs the moth ----------------------------------------------------
  for (const ember of world.embers) {
    if (ember.dead) continue;
    if (circlesHit(player, ember, 4)) {
      ember.dead = true;
      score.embersCollected++;
      const points = score.award(SCORING.ember);
      player.addFlare(6);
      sounds.emberPickup(score.combo);
      world.texts.push(new FloatText(ember.x, ember.y - 10, `+${points}`, '#ffc23d'));
    }
  }

  // --- sweep the dead --------------------------------------------------------
  world.bolts = world.bolts.filter((b) => !b.dead && b.y > -20);
  world.wisps = world.wisps.filter((w) => !w.dead && !w.offscreen);
  world.embers = world.embers.filter((e) => !e.dead);
  world.sparks = world.sparks.filter((s) => !s.dead);
}

/** Kill a wisp: score it, drop its embers, split splitters, burst particles. */
function killWisp(world, wisp) {
  wisp.dead = true;
  const { score, sounds, rng } = world;
  score.registerKill();
  const points = score.award(wisp.score);
  sounds.wispPop(score.combo);
  world.texts.push(new FloatText(wisp.x, wisp.y, `+${points}`, '#ffe9a8'));
  burst(world.particles, wisp.x, wisp.y, wisp.type === 'herald' ? '#ff7ad9' : '#ff7a1a', wisp.type === 'herald' ? 40 : 14, rng);
  for (let i = 0; i < wisp.emberDrops; i++) {
    world.embers.push(new Ember(wisp.x + (rng() - 0.5) * 24, wisp.y, rng));
  }
  if (wisp.type === 'splitter') {
    for (const side of [-1, 1]) {
      const mini = new Wisp('mini', wisp.x + side * 22, wisp.y, 1, rng);
      mini.vx = side * 60;
      world.wisps.push(mini);
    }
  }
}

/** FLARE: clear every wisp and spark on screen for their full score. */
export function unleashFlare(world) {
  const { score, sounds, rng } = world;
  sounds.flareSweep();
  for (const wisp of [...world.wisps]) {
    if (!wisp.dead) killWisp(world, wisp);
  }
  for (const spark of world.sparks) spark.dead = true;
  burst(world.particles, world.player.x, world.player.y, '#b78cff', 50, rng);
}
