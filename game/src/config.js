// Emberwing — config.js: every tuning number in one place, so the wave director,
// the moth and the wisps all agree on the game's feel. No code runs here.

export const GAME = {
  width: 960,
  height: 640,
  // The playfield is fixed at 960x640 and letterboxed into the browser window.
  hudHeight: 64,
  floorY: 600,
};

export const PALETTE = {
  skyTop: '#0b1030',
  skyMid: '#171233',
  skyBottom: '#2a1040',
  star: '#cfe6ff',
  emberGold: '#ffc23d',
  emberOrange: '#ff7a1a',
  wispRed: '#ff4d5e',
  wispPink: '#ff7ad9',
  mothCyan: '#7df9ff',
  mothWhite: '#eafcff',
  mothWing: '#39c6d6',
  flareViolet: '#b78cff',
  hudText: '#f4f1ff',
  hudDim: '#9d94c7',
  danger: '#ff5d5d',
};

export const PLAYER = {
  radius: 15,
  speed: 340,
  // The moth fires on its own: the player steers, dodges and grazes.
  fireInterval: 0.16,
  boltSpeed: 560,
  boltDamage: 1,
  maxLives: 3,
  respawnInvulnerable: 2.0,
  grazeRadius: 34,
  flareNeed: 100,
};

export const SCORING = {
  ember: 10,
  graze: 25,
  wispDrifter: 50,
  wispWeaver: 80,
  wispSplitter: 120,
  wispMini: 30,
  wispDasher: 150,
  herald: 1000,
  // A kill within this window of the last one raises the combo; the combo
  // multiplies every score event, so chaining kills pays for risk.
  comboWindow: 2.5,
  maxCombo: 8,
};

export const WAVES = {
  // Wave n fields 6 + 2n wisps, a little faster and denser each wave.
  baseCount: 6,
  perWave: 2,
  spawnInterval: 0.85,
  speedBase: 55,
  speedPerWave: 6,
  // Every 5th wave the Storm Herald arrives instead of a normal pack.
  heraldEvery: 5,
  heraldHp: 26,
};

export const AUDIO = {
  musicBpm: 112,
  masterGain: 0.5,
};
