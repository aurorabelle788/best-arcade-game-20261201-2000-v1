// Emberwing — input.js: keyboard, mouse and touch, reduced to one small state
// object the player update reads each frame. Also owns the "any key" edges the
// menus use (start, restart, pause, flare, mute).

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set();
    this.pointer = { x: 0, y: 0, down: false, active: false };
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.pointer.down = false;
    });

    canvas.addEventListener('pointerdown', (e) => {
      this.pointer.down = true;
      this.pointer.active = true;
      this.updatePointer(e);
    });
    window.addEventListener('pointerup', () => { this.pointer.down = false; });
    window.addEventListener('pointermove', (e) => {
      if (this.pointer.down) this.updatePointer(e);
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  updatePointer(e) {
    const rect = this.canvas.getBoundingClientRect();
    // The canvas is letterboxed: convert page pixels back to game pixels.
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    this.pointer.x = (e.clientX - rect.left) * scaleX;
    this.pointer.y = (e.clientY - rect.top) * scaleY;
  }

  /** True while the key is held. */
  held(...codes) {
    return codes.some((c) => this.keys.has(c));
  }

  /** True only on the frame the key went down; consumed by endFrame(). */
  wasPressed(...codes) {
    return codes.some((c) => this.pressed.has(c));
  }

  /** Steering vector from arrows/WASD, normalised; (0,0) when idle. */
  steerVector() {
    let x = 0;
    let y = 0;
    if (this.held('ArrowLeft', 'KeyA')) x -= 1;
    if (this.held('ArrowRight', 'KeyD')) x += 1;
    if (this.held('ArrowUp', 'KeyW')) y -= 1;
    if (this.held('ArrowDown', 'KeyS')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.sqrt(2);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  /** Call once per frame, after the game has read the edges. */
  endFrame() {
    this.pressed.clear();
  }
}
