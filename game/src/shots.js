// Deterministic screenshot states: ?shot=start|play|goal|end&seed=N renders
// one frozen, scripted moment of the match — the same pixels every run.
import { PITCH, pitchCenter } from './pitch.js';
import { mulberry32, jitter } from './rng.js';
import { resetFormation } from './players.js';

function scatter(state, rng, amount) {
  for (const p of state.players) {
    p.x = Math.max(PITCH.x + 14, Math.min(PITCH.x + PITCH.w - 14, p.x + jitter(rng, amount)));
    p.y = Math.max(PITCH.y + 14, Math.min(PITCH.y + PITCH.h - 14, p.y + jitter(rng, amount)));
  }
}

export function applyShot(state, shot, seed) {
  const rng = mulberry32(seed);
  const c = pitchCenter();
  state.shotMode = shot;
  state.time = 1.2;
  resetFormation(state.players);

  if (shot === 'start') {
    state.phase = 'title';
    state.clock = 0;
    state.score = { home: 0, away: 0 };
    state.ball.x = c.x;
    state.ball.y = c.y;
    state.ball.owner = null;
    state.controlled = state.players[3];
    return;
  }

  if (shot === 'play') {
    // Mid-second-half, Harbor leading 1-0, their midfielder driving at the box.
    state.phase = 'play';
    state.clock = 47.35;
    state.score = { home: 1, away: 0 };
    state.excitement = 0.15;
    const carrier = state.players[4];
    carrier.x = 830;
    carrier.y = c.y - 40;
    carrier.face = { x: 1, y: -0.2 };
    state.ball.owner = carrier;
    state.controlled = carrier;
    const gk = state.players[5];
    gk.x = PITCH.x + PITCH.w - 34;
    gk.y = c.y - 30;
    state.players[6].x = 880;
    state.players[6].y = c.y + 60;
    state.players[1].x = 700;
    state.players[1].y = c.y + 120;
    state.players[8].x = 760;
    state.players[8].y = c.y - 150;
    scatter(state, rng, 14);
    // Keep the scripted actors where the scene needs them.
    carrier.x = 830;
    carrier.y = c.y - 40;
    state.ball.x = carrier.x + carrier.face.x * 24;
    state.ball.y = carrier.y + carrier.face.y * 24;
    return;
  }

  if (shot === 'goal') {
    // The ball is in the net, the crowd is on its feet.
    state.phase = 'goal';
    state.goalTimer = 1.2;
    state.clock = 78.4;
    state.score = { home: 2, away: 1 };
    state.lastScorer = 'home';
    state.message = 'Harbor City scores!';
    state.excitement = 1;
    state.ball.owner = null;
    state.ball.x = PITCH.x + PITCH.w + 12;
    state.ball.y = c.y + 12;
    state.ball.z = 0;
    state.players[4].x = 880;
    state.players[4].y = c.y - 60;
    state.players[3].x = 820;
    state.players[3].y = c.y + 80;
    state.players[5].x = PITCH.x + PITCH.w - 30;
    state.players[5].y = c.y + 40;
    scatter(state, rng, 18);
    state.ball.x = PITCH.x + PITCH.w + 12;
    state.ball.y = c.y + 12;
    return;
  }

  if (shot === 'end') {
    state.phase = 'fulltime';
    state.clock = 90;
    state.score = { home: 2, away: 1 };
    state.result = 'win';
    state.excitement = 0.4;
    state.ball.x = c.x;
    state.ball.y = c.y;
    state.ball.owner = null;
    scatter(state, rng, 26);
    return;
  }

  // Unknown ?shot=: fall back to the title screen.
  state.phase = 'title';
  state.ball.x = c.x;
  state.ball.y = c.y;
  state.ball.owner = null;
}
