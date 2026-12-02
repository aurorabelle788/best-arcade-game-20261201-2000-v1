// Emberwing — audio.js: every sound is synthesized with WebAudio oscillators and
// filtered noise, so the game ships no audio files. Music is a small looping
// bass-and-arp sequencer; effects are one-shot blips, chimes and sweeps.

import { AUDIO } from './config.js';

// Note frequencies for the music sequencer (A minor pentatonic-ish).
const BASS_LINE = [110.0, 0, 110.0, 130.81, 98.0, 0, 110.0, 146.83];
const ARP_LINE = [440.0, 523.25, 659.25, 523.25, 587.33, 659.25, 880.0, 659.25];

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicGain = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.unlocked = false;
  }

  /** Create the audio context on the first user gesture (browsers require it). */
  unlock() {
    if (this.unlocked) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = AUDIO.masterGain;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.16;
      this.musicGain.connect(this.master);
      this.unlocked = true;
      this.startMusic();
    } catch {
      // No audio on this browser: the game plays silently, never crashes.
      this.unlocked = false;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master && this.ctx) this.master.gain.value = this.muted ? 0 : AUDIO.masterGain;
    return this.muted;
  }

  /** One oscillator blip: frequency slides from `from` to `to` over `dur`. */
  blip({ from = 440, to = 440, dur = 0.08, type = 'square', gain = 0.2, when = 0 }) {
    if (!this.unlocked || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t0 + dur);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  /** A short burst of filtered noise, for impacts and explosions. */
  noise({ dur = 0.2, gain = 0.25, freq = 1200, when = 0 }) {
    if (!this.unlocked || this.muted) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t0);
  }

  shoot() {
    this.blip({ from: 920, to: 620, dur: 0.06, type: 'square', gain: 0.07 });
  }

  wispPop(combo) {
    const base = 420 + Math.min(combo, 8) * 45;
    this.blip({ from: base, to: base * 1.8, dur: 0.12, type: 'triangle', gain: 0.22 });
    this.blip({ from: base * 2, to: base * 2.4, dur: 0.1, type: 'sine', gain: 0.14, when: 0.03 });
  }

  emberPickup(combo) {
    const base = 660 + Math.min(combo, 8) * 30;
    this.blip({ from: base, to: base * 1.5, dur: 0.09, type: 'sine', gain: 0.18 });
  }

  grazeShimmer() {
    this.blip({ from: 1400, to: 2100, dur: 0.14, type: 'sine', gain: 0.12 });
  }

  flareSweep() {
    this.noise({ dur: 0.5, gain: 0.3, freq: 3200 });
    this.blip({ from: 220, to: 1760, dur: 0.45, type: 'sawtooth', gain: 0.12 });
  }

  playerHit() {
    this.noise({ dur: 0.35, gain: 0.35, freq: 700 });
    this.blip({ from: 320, to: 60, dur: 0.4, type: 'sawtooth', gain: 0.25 });
  }

  waveClear() {
    [523.25, 659.25, 783.99].forEach((f, i) =>
      this.blip({ from: f, to: f, dur: 0.16, type: 'triangle', gain: 0.18, when: i * 0.09 }));
  }

  gameOver() {
    [392.0, 311.13, 233.08, 155.56].forEach((f, i) =>
      this.blip({ from: f, to: f * 0.94, dur: 0.3, type: 'triangle', gain: 0.2, when: i * 0.16 }));
  }

  /** The music loop: an 8-step bass line with a quiet arp on top. */
  startMusic() {
    if (this.musicTimer || !this.ctx) return;
    const stepDur = 60 / AUDIO.musicBpm / 2;
    this.musicTimer = window.setInterval(() => {
      if (this.muted) return;
      const i = this.musicStep % 8;
      const bass = BASS_LINE[i];
      if (bass) this.musicNote(bass, stepDur * 0.95, 'triangle', 0.5);
      const arp = ARP_LINE[i];
      if (this.musicStep % 2 === 0) this.musicNote(arp, stepDur * 0.8, 'sine', 0.16);
      this.musicStep++;
    }, stepDur * 1000);
  }

  musicNote(freq, dur, type, gain) {
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(this.musicGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }
}
