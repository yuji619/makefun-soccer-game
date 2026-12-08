// Keyboard and mouse input. Keys are tracked live; `wasPressed` is
// edge-triggered and cleared once per frame by the main loop.
import { CANVAS_W, CANVAS_H } from './pitch.js';

const GAME_KEYS = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space',
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyX', 'KeyP', 'KeyR', 'KeyM', 'Enter', 'ShiftLeft', 'ShiftRight',
]);

export class Input {
  constructor() {
    this.keys = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0 };
    this.clicked = null;
  }

  attach(canvas) {
    this.canvas = canvas;
    window.addEventListener('keydown', (e) => {
      if (GAME_KEYS.has(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
    });
    canvas.addEventListener('mousemove', (e) => {
      this.mouse = this.toCanvas(e);
    });
    canvas.addEventListener('mousedown', (e) => {
      this.mouse = this.toCanvas(e);
      this.clicked = { x: this.mouse.x, y: this.mouse.y };
    });
  }

  toCanvas(e) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_H,
    };
  }

  dir() {
    let x = 0;
    let y = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) x -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) x += 1;
    if (this.keys.has('ArrowUp') || this.keys.has('KeyW')) y -= 1;
    if (this.keys.has('ArrowDown') || this.keys.has('KeyS')) y += 1;
    if (x !== 0 && y !== 0) {
      const d = Math.hypot(x, y);
      x /= d;
      y /= d;
    }
    return { x, y };
  }

  get sprint() {
    return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
  }

  wasPressed(code) {
    return this.pressed.has(code);
  }

  consumeClick() {
    const click = this.clicked;
    this.clicked = null;
    return click;
  }

  clearPressed() {
    this.pressed.clear();
  }
}
