// Emberwing — waves.js: the wave director. It paces spawns, counts the wave
// down, calls the Storm Herald every fifth wave, and hands out the wave-clear
// bonus. The mix and speed ramp with the wave number, so the patterns stay
// readable while the pressure climbs.

import { GAME, WAVES } from './config.js';
import { StormHerald, spawnWisp } from './wisps.js';

export class WaveDirector {
  constructor(rng) {
    this.rng = rng;
    this.wave = 0;
    this.toSpawn = 0;
    this.spawned = 0;
    this.spawnTimer = 0;
    this.herald = null;
    this.waveActive = false;
    this.bannerTimer = 0;
    this.bannerText = '';
  }

  startRun() {
    this.wave = 0;
    this.herald = null;
    this.startWave(1);
  }

  /** How many wisps a normal wave fields. */
  waveCount(wave) {
    return WAVES.baseCount + WAVES.perWave * wave;
  }

  startWave(n) {
    this.wave = n;
    this.waveActive = true;
    if (n % WAVES.heraldEvery === 0) {
      this.herald = new StormHerald(n, this.rng);
      this.toSpawn = 0;
    } else {
      this.herald = null;
      this.toSpawn = this.waveCount(n);
    }
    this.spawned = 0;
    this.spawnTimer = 0.4;
    this.bannerTimer = 1.6;
    this.bannerText = n % WAVES.heraldEvery === 0 ? `WAVE ${n} — THE STORM HERALD` : `WAVE ${n}`;
  }

  /** Feed wisps into the game list while the wave still has some to send. */
  update(dt, wisps) {
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    if (!this.waveActive) return;
    if (this.herald) {
      if (!wisps.includes(this.herald)) wisps.push(this.herald);
      return;
    }
    if (this.spawned < this.toSpawn) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnTimer = Math.max(0.35, WAVES.spawnInterval - this.wave * 0.04);
        wisps.push(spawnWisp(this.wave, this.rng));
        this.spawned++;
      }
    }
  }

  /** True when every wisp of the wave is gone: the wave is cleared. */
  waveCleared(wisps) {
    if (!this.waveActive) return false;
    if (this.herald) return this.herald.dead;
    return this.spawned >= this.toSpawn && wisps.length === 0;
  }

  /** Advance to the next wave. Returns the wave-clear bonus in points. */
  nextWave() {
    const bonus = 100 + this.wave * 50;
    this.startWave(this.wave + 1);
    return bonus;
  }
}
