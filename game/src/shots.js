// Emberwing — shots.js: staged scenes for the entry's screenshots. Each scene is
// a real state of the game, built by its own code with a fixed seed: the title
// screen, a mid-wave fight, the Storm Herald, and the game-over screen. The
// game never shows these to a player; they exist so the screenshots are honest
// renders of the game itself, reproducible shot for shot.
//
// Usage: index.html?shot=start|play|storm|end&seed=7

import { GAME } from './config.js';
import { makeRng, range } from './random.js';
import { Ember, burst } from './embers.js';
import { Wisp } from './wisps.js';

/** A synthetic input that plays the moth: chase embers, shy from wisps. */
class AutoPilot {
  constructor(game) {
    this.game = game;
    this.pointer = { x: 0, y: 0, down: false, active: false };
  }

  held() { return false; }
  wasPressed() { return false; }
  endFrame() {}

  steerVector() {
    const { player, wisps, embers } = this.game;
    let x = 0;
    let y = 0;
    let best = null;
    let bestD = Infinity;
    for (const e of embers) {
      const d = Math.hypot(e.x - player.x, e.y - player.y);
      if (d < bestD) { bestD = d; best = e; }
    }
    if (best) {
      x += (best.x - player.x) / (bestD || 1);
      y += (best.y - player.y) / (bestD || 1);
    }
    for (const w of wisps) {
      if (w.dead) continue;
      const dx = player.x - w.x;
      const dy = player.y - w.y;
      const d = Math.hypot(dx, dy) || 1;
      if (d < 130) {
        const push = (1 - d / 130) * 2.2;
        x += (dx / d) * push;
        y += (dy / d) * push;
      }
    }
    // Stay inside the lower two thirds, where the embers fall.
    if (player.y < GAME.height * 0.55) y += 0.6;
    const len = Math.hypot(x, y) || 1;
    return { x: x / len, y: y / len };
  }
}

/** Run the game forward `seconds` at 60 Hz under the autopilot. */
function simulate(game, seconds) {
  const pilot = new AutoPilot(game);
  const steps = Math.round(seconds * 60);
  for (let i = 0; i < steps; i++) {
    game.step(1 / 60, pilot);
    if (game.mode !== 'playing') break;
  }
}

function scatterWisps(game, count, types) {
  const rng = game.rng;
  for (let i = 0; i < count; i++) {
    const type = types[i % types.length];
    game.wisps.push(new Wisp(type, range(rng, 50, GAME.width - 50), range(rng, 90, 380), 1, rng));
  }
}

function scatterEmbers(game, count) {
  const rng = game.rng;
  for (let i = 0; i < count; i++) {
    game.embers.push(new Ember(range(rng, 60, GAME.width - 60), range(rng, 120, 480), rng));
  }
}

/**
 * Stage one screenshot scene on a fresh game. After staging, the game is
 * frozen: the loop keeps drawing the same frame, so the capture is stable.
 */
export function stageShot(game, name, seed) {
  game.rng = makeRng(seed);
  game.frozen = true;

  if (name === 'start') {
    game.mode = 'title';
    game.player.x = GAME.width / 2;
    game.player.y = 500;
    scatterWisps(game, 6, ['drifter', 'weaver', 'drifter', 'splitter', 'weaver', 'drifter']);
    scatterEmbers(game, 7);
    return;
  }

  if (name === 'play') {
    game.startGame();
    game.waves.wave = 3;
    game.score.score = 2450;
    game.score.combo = 4;
    game.score.comboTimer = 2.0;
    game.score.kills = 19;
    game.player.flare = 62;
    scatterWisps(game, 9, ['drifter', 'weaver', 'splitter', 'drifter', 'weaver', 'dasher', 'drifter', 'weaver', 'splitter']);
    scatterEmbers(game, 6);
    game.frozen = false;
    simulate(game, 3.5);
    game.frozen = true;
    return;
  }

  if (name === 'storm') {
    game.startGame();
    game.waves.startWave(5);
    game.score.score = 7830;
    game.score.combo = 6;
    game.score.comboTimer = 2.2;
    game.score.kills = 52;
    game.player.flare = 88;
    game.player.lives = 2;
    scatterEmbers(game, 5);
    game.frozen = false;
    simulate(game, 4.5);
    game.frozen = true;
    return;
  }

  if (name === 'end') {
    game.startGame();
    game.score.score = 12840;
    game.score.kills = 47;
    game.score.embersCollected = 63;
    game.score.bestCombo = 7;
    game.waves.wave = 6;
    game.player.lives = 0;
    game.player.dead = true;
    game.player.lastDeathCause = 'a charging dasher wisp';
    scatterWisps(game, 5, ['drifter', 'weaver', 'drifter', 'splitter', 'drifter']);
    burst(game.particles, GAME.width / 2, GAME.height - 160, '#7df9ff', 36, game.rng);
    game.mode = 'over';
    return;
  }

  // Unknown scene: fall back to the title.
  game.mode = 'title';
}
