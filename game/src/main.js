// Harbor City Soccer: boot, the game loop, and wiring input to the match.
//
// ?shot=start|play|goal|end&seed=N renders one frozen deterministic frame
// for screenshots; without it, this is the playable game.
import { createMatch, updateMatch, startMatch, restartMatch, togglePause } from './match.js';
import { playerShoot, playerPass } from './players.js';
import { Input } from './input.js';
import { SoundFX } from './sound.js';
import { drawGame } from './render.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot');

const state = createMatch(seed);
const input = new Input();
const sound = new SoundFX();
input.attach(canvas);

// Read-only inspection hook for play-testing (never used by the game itself).
window.__soccer = state;

function playInput() {
  const me = state.controlled;
  if (input.wasPressed('Space')) {
    if (me) playerShoot(state, me, undefined, undefined, sound);
  }
  if (input.wasPressed('KeyX')) {
    if (me) playerPass(state, me, sound);
  }
  const click = input.consumeClick();
  if (click && me && state.ball.owner === me) {
    playerShoot(state, me, click.x, click.y, sound);
  }
}

function phaseInput() {
  if (input.wasPressed('KeyM')) {
    sound.muted = !sound.muted;
  }
  if (state.phase === 'title') {
    if (input.wasPressed('Enter') || input.wasPressed('Space') || input.consumeClick()) {
      sound.ensure();
      sound.click();
      startMatch(state);
    }
  } else if (state.phase === 'play' || state.phase === 'paused') {
    if (input.wasPressed('KeyP') || input.wasPressed('Escape')) {
      togglePause(state);
      sound.click();
    }
    if (input.wasPressed('KeyR')) {
      restartMatch(state);
      sound.click();
    }
  } else if (state.phase === 'fulltime') {
    if (input.wasPressed('KeyR') || input.wasPressed('Enter') || input.consumeClick()) {
      sound.click();
      restartMatch(state);
    }
  }
  if (state.phase === 'goal') {
    input.consumeClick();
  }
}

if (shot) {
  applyShot(state, shot, seed);
  drawGame(ctx, state, 1200);
} else {
  let last = performance.now();
  function frame(now) {
    const dt = Math.min((now - last) / 1000, 1 / 20);
    last = now;
    phaseInput();
    if (state.phase === 'play') playInput();
    updateMatch(state, dt, input, sound);
    drawGame(ctx, state, now);
    input.clearPressed();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
