// The ball: rolling, bouncing, lifting on shots, and going in the net.
import { PITCH, GOAL, pitchCenter } from './pitch.js';

export function createBall() {
  return {
    x: 0, y: 0, z: 0,
    vx: 0, vy: 0, vz: 0,
    owner: null,
    freeTimer: 0,
  };
}

// Send the ball flying from its current spot toward (tx, ty).
// `lift` gives a shot some height so it rises off the turf.
export function kickBall(ball, tx, ty, power, lift = false) {
  const dx = tx - ball.x;
  const dy = ty - ball.y;
  const d = Math.hypot(dx, dy) || 1;
  ball.vx = (dx / d) * power;
  ball.vy = (dy / d) * power;
  ball.vz = lift ? 260 : 0;
  ball.owner = null;
  ball.freeTimer = 0.22;
}

function tryPickup(ball, players) {
  if (ball.owner || ball.z > 16 || ball.freeTimer > 0) return;
  if (Math.hypot(ball.vx, ball.vy) > 380) return;
  let best = null;
  let bestD = 27;
  for (const p of players) {
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (d < bestD) { bestD = d; best = p; }
  }
  if (best) {
    ball.owner = best;
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    best.protect = 0.8;
  }
}

// Advance the ball one step. Returns 'home' or 'away' when a goal is scored
// (the team that scored), otherwise null.
export function updateBall(ball, players, dt) {
  const c = pitchCenter();
  if (ball.owner) {
    const o = ball.owner;
    ball.x = o.x + o.face.x * 24;
    ball.y = o.y + o.face.y * 24;
    ball.z = Math.max(0, ball.z - 300 * dt);
    ball.vx = 0;
    ball.vy = 0;
    return null;
  }
  if (ball.freeTimer > 0) ball.freeTimer -= dt;

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  if (ball.z > 0 || ball.vz !== 0) {
    ball.vz -= 1500 * dt;
    ball.z += ball.vz * dt;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = Math.abs(ball.vz) > 120 ? -ball.vz * 0.35 : 0;
    }
  }
  const damp = ball.z > 0 ? 0.12 : 1.15;
  const f = Math.exp(-damp * dt);
  ball.vx *= f;
  ball.vy *= f;

  const top = PITCH.y + 9;
  const bottom = PITCH.y + PITCH.h - 9;
  if (ball.y < top) { ball.y = top; ball.vy = Math.abs(ball.vy) * 0.7; }
  if (ball.y > bottom) { ball.y = bottom; ball.vy = -Math.abs(ball.vy) * 0.7; }

  const inMouth = Math.abs(ball.y - c.y) < GOAL.mouth / 2;
  const left = PITCH.x + 9;
  const right = PITCH.x + PITCH.w - 9;
  if (ball.x < left) {
    if (inMouth && ball.x <= PITCH.x + 2) {
      ball.x = PITCH.x - 12;
      ball.vx = 0;
      return 'away';
    }
    if (!inMouth) { ball.x = left; ball.vx = Math.abs(ball.vx) * 0.7; }
  }
  if (ball.x > right) {
    if (inMouth && ball.x >= PITCH.x + PITCH.w - 2) {
      ball.x = PITCH.x + PITCH.w + 12;
      ball.vx = 0;
      return 'home';
    }
    if (!inMouth) { ball.x = right; ball.vx = -Math.abs(ball.vx) * 0.7; }
  }

  tryPickup(ball, players);
  return null;
}

export function drawBall(ctx, ball) {
  const lift = ball.z * 0.8;
  ctx.fillStyle = 'rgba(0,0,0,0.30)';
  ctx.beginPath();
  ctx.ellipse(ball.x, ball.y + 5, 7, 3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - lift, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.arc(ball.x, ball.y - lift, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(ball.x - 4.5, ball.y - lift - 3.5, 1.4, 0, Math.PI * 2);
  ctx.arc(ball.x + 4.5, ball.y - lift - 3.5, 1.4, 0, Math.PI * 2);
  ctx.arc(ball.x - 4.5, ball.y - lift + 3.5, 1.4, 0, Math.PI * 2);
  ctx.arc(ball.x + 4.5, ball.y - lift + 3.5, 1.4, 0, Math.PI * 2);
  ctx.fill();
}
