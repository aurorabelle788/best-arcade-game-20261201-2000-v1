// Emberwing — main.js: boot, the game loop and the state machine. It owns the
// world (player, wisps, bolts, embers, sparks, particles, texts), steps it every
// frame, and hands it to the renderer. Title, playing, paused and game-over are
// the four modes; R restarts instantly from game over, Enter starts from title.

import { GAME, PLAYER } from './config.js';
import { makeRng } from './random.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { Player } from './player.js';
import { StormHerald, spawnWisp } from './wisps.js';
import { FloatText, Spark } from './embers.js';
import { WaveDirector } from './waves.js';
import { ScoreKeeper, resolveCollisions, unleashFlare } from './collide.js';
import { Renderer } from './render.js';
import { stageShot } from './shots.js';

const BEST_KEY = 'emberwing-best';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.rng = makeRng((Math.random() * 0xffffffff) >>> 0);
    this.sounds = new SoundBank();
    this.input = new Input(canvas);
    this.renderer = new Renderer(canvas);
    this.player = new Player();
    this.score = new ScoreKeeper();
    this.waves = new WaveDirector(this.rng);
    this.bolts = [];
    this.wisps = [];
    this.embers = [];
    this.sparks = [];
    this.particles = [];
    this.texts = [];
    this.mode = 'title';
    this.time = 0;
    this.flareFlash = 0;
    this.frozen = false;
    this.best = this.loadBest();
    this.titleDrift = 0;
    this.announce('Emberwing. Press Enter to play.');
  }

  loadBest() {
    try {
      return Number(window.localStorage.getItem(BEST_KEY)) || 0;
    } catch {
      return 0;
    }
  }

  saveBest() {
    try {
      if (this.score.score > this.best) {
        this.best = this.score.score;
        window.localStorage.setItem(BEST_KEY, String(this.best));
      }
    } catch {
      // No storage on this host: the best score just lives for the session.
    }
  }

  announce(text) {
    const el = document.getElementById('status');
    if (el) el.textContent = text;
  }

  /** Begin a fresh run from the title screen. */
  startGame() {
    this.player.reset();
    this.score.reset();
    this.bolts = [];
    this.wisps = [];
    this.embers = [];
    this.sparks = [];
    this.particles = [];
    this.texts = [];
    this.flareFlash = 0;
    this.waves = new WaveDirector(this.rng);
    this.waves.startRun();
    this.mode = 'playing';
    this.announce('Wave 1. Dodge the wisps, catch the embers.');
  }

  /** The moth's last life is gone: show the final score. */
  endGame() {
    this.mode = 'over';
    this.saveBest();
    this.sounds.gameOver();
    this.announce(`Game over. Final score ${this.score.score}. Press R to fly again.`);
  }

  /** One fixed step of the world. `input` is the real Input or an autopilot. */
  step(dt, input) {
    this.time += dt;
    if (this.flareFlash > 0) this.flareFlash -= dt * 1.8;

    if (this.mode === 'title') {
      // Attract mode: the moth hovers, wisps drift, embers float.
      this.titleDrift += dt;
      this.player.x = GAME.width / 2 + Math.sin(this.titleDrift * 0.7) * 60;
      this.player.y = 500 + Math.sin(this.titleDrift * 1.1) * 12;
      this.player.wingPhase += dt * 12;
      for (const w of this.wisps) w.update(dt, this.player);
      this.wisps = this.wisps.filter((w) => !w.offscreen);
      if (this.wisps.length < 5) this.wisps.push(spawnWisp(1, this.rng));
      for (const e of this.embers) e.update(dt, this.player);
      this.embers = this.embers.filter((e) => !e.dead);
      return;
    }

    if (this.mode !== 'playing') return;

    this.player.update(dt, input);
    this.score.tick(dt);
    this.waves.update(dt, this.wisps);

    // The moth fires on its own; each bolt is a thin streak of light.
    if (this.player.wantsToFire()) {
      this.bolts.push({
        x: this.player.x, y: this.player.y - 18,
        vy: -PLAYER.boltSpeed, damage: PLAYER.boltDamage, radius: 4, dead: false,
      });
      this.sounds.shoot();
    }
    for (const b of this.bolts) b.y += b.vy * dt;

    for (const w of this.wisps) {
      if (w instanceof StormHerald) w.update(dt, this.player, (x, y, vx, vy) => this.sparks.push(new Spark(x, y, vx, vy)));
      else w.update(dt, this.player);
    }
    for (const e of this.embers) e.update(dt, this.player);
    for (const s of this.sparks) s.update(dt);
    for (const p of this.particles) p.update(dt);
    for (const t of this.texts) t.update(dt);
    this.particles = this.particles.filter((p) => !p.dead);
    this.texts = this.texts.filter((t) => !t.dead);

    resolveCollisions(this, (cause) => {
      this.sounds.playerHit();
      if (this.player.dead) this.endGame();
      else this.announce(`Hit by ${cause}. ${this.player.lives} ${this.player.lives === 1 ? 'life' : 'lives'} left.`);
    });

    // A cleared wave pays a bonus and opens the next one at once.
    if (this.mode === 'playing' && this.waves.waveCleared(this.wisps)) {
      const bonus = this.waves.nextWave();
      this.score.score += bonus;
      this.sounds.waveClear();
      this.texts.push(new FloatText(GAME.width / 2, GAME.height / 2 + 10, `WAVE CLEAR +${bonus}`, '#ffc23d'));
    }
  }

  /** Read the menu and action keys for the current mode. */
  handleKeys() {
    const input = this.input;
    if (input.wasPressed('KeyM')) {
      const muted = this.sounds.toggleMute();
      this.announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (this.mode === 'title') {
      if (input.wasPressed('Enter', 'Space') || (input.pointer.down && input.pointer.active)) {
        this.sounds.unlock();
        this.startGame();
      }
      return;
    }
    if (this.mode === 'playing') {
      if (input.wasPressed('KeyP', 'Escape')) {
        this.mode = 'paused';
        this.announce('Paused. Press P to keep flying.');
        return;
      }
      if (input.wasPressed('Space', 'ShiftLeft', 'ShiftRight', 'KeyX')) {
        if (this.player.spendFlare()) {
          this.flareFlash = 1;
          unleashFlare(this);
          this.announce('FLARE!');
        }
      }
      return;
    }
    if (this.mode === 'paused') {
      if (input.wasPressed('KeyP', 'Escape', 'Enter')) this.mode = 'playing';
      return;
    }
    if (this.mode === 'over') {
      if (input.wasPressed('KeyR', 'Enter', 'Space') || (input.pointer.down && input.pointer.active)) {
        this.sounds.unlock();
        this.startGame();
      }
    }
  }

  frame(now) {
    const dt = Math.min(1 / 30, Math.max(0, (now - this.lastNow) / 1000 || 0.016));
    this.lastNow = now;
    if (!this.frozen) {
      this.handleKeys();
      this.step(dt, this.input);
      this.input.endFrame();
    }
    this.renderer.draw(this);
    window.requestAnimationFrame((t) => this.frame(t));
  }

  run() {
    this.lastNow = performance.now();
    window.requestAnimationFrame((t) => this.frame(t));
  }
}

function boot() {
  const canvas = document.getElementById('game');
  const params = new URLSearchParams(window.location.search);
  const game = new Game(canvas);
  const shot = params.get('shot');
  if (shot) {
    const seed = Number(params.get('seed') || '7') >>> 0;
    stageShot(game, shot, seed);
    game.renderer.draw(game);
  }
  game.run();
}

boot();
