// Pitch geometry and drawing: mowing stripes, markings, goals and the crowd
// in the stands around the pitch.
import { mulberry32 } from './rng.js';

export const CANVAS_W = 1080;
export const CANVAS_H = 680;

// The playing surface, centred on the canvas with room for stands around it.
export const PITCH = { x: 60, y: 40, w: 960, h: 600 };
export const GOAL = { mouth: 150, depth: 30 };

export function pitchCenter() {
  return { x: PITCH.x + PITCH.w / 2, y: PITCH.y + PITCH.h / 2 };
}

const CROWD_COLORS = ['#f87171', '#fbbf24', '#60a5fa', '#a78bfa', '#34d399', '#f472b6', '#e5e7eb', '#fb923c'];

// One fixed crowd, generated once from a seed so every frame (and every
// screenshot) shows the same fans in the same seats.
const crowd = (() => {
  const rng = mulberry32(20261207);
  const dots = [];
  const add = (x, y) => dots.push({
    x, y,
    color: CROWD_COLORS[Math.floor(rng() * CROWD_COLORS.length)],
    phase: rng() * Math.PI * 2,
  });
  for (let x = 10; x < CANVAS_W - 8; x += 9) {
    add(x + (rng() - 0.5) * 5, 8 + rng() * 12);
    add(x + (rng() - 0.5) * 5, 22 + rng() * 12);
    add(x + (rng() - 0.5) * 5, CANVAS_H - 34 + rng() * 12);
    add(x + (rng() - 0.5) * 5, CANVAS_H - 20 + rng() * 12);
  }
  for (let y = PITCH.y + 6; y < PITCH.y + PITCH.h - 4; y += 9) {
    add(8 + rng() * 12, y + (rng() - 0.5) * 5);
    add(22 + rng() * 12, y + (rng() - 0.5) * 5);
    add(CANVAS_W - 34 + rng() * 12, y + (rng() - 0.5) * 5);
    add(CANVAS_W - 20 + rng() * 12, y + (rng() - 0.5) * 5);
  }
  return dots;
})();

function drawGoalNet(ctx, leftSide) {
  const c = pitchCenter();
  const x0 = leftSide ? PITCH.x - GOAL.depth : PITCH.x + PITCH.w;
  const x1 = leftSide ? PITCH.x : PITCH.x + PITCH.w + GOAL.depth;
  const y0 = c.y - GOAL.mouth / 2;
  const y1 = c.y + GOAL.mouth / 2;
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  ctx.fillRect(Math.min(x0, x1), y0, GOAL.depth, GOAL.mouth);
  ctx.strokeStyle = 'rgba(255,255,255,0.55)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let gx = Math.min(x0, x1) + 10; gx < Math.max(x0, x1); gx += 10) {
    ctx.moveTo(gx, y0);
    ctx.lineTo(gx, y1);
  }
  for (let gy = y0 + 10; gy < y1; gy += 10) {
    ctx.moveTo(Math.min(x0, x1), gy);
    ctx.lineTo(Math.max(x0, x1), gy);
  }
  ctx.stroke();
  // Posts and crossbar edges.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(Math.min(x0, x1), y0);
  ctx.lineTo(Math.max(x0, x1), y0);
  ctx.moveTo(Math.min(x0, x1), y1);
  ctx.lineTo(Math.max(x0, x1), y1);
  ctx.stroke();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(leftSide ? PITCH.x : PITCH.x + PITCH.w, y0);
  ctx.lineTo(leftSide ? PITCH.x : PITCH.x + PITCH.w, y1);
  ctx.stroke();
}

// Draw the whole scene background: stands, crowd, pitch, markings, goals.
// `excitement` (0..1) makes the crowd jump, e.g. right after a goal.
export function drawPitch(ctx, excitement, timeMs) {
  ctx.fillStyle = '#14532d';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

  for (const d of crowd) {
    const jump = excitement > 0.03
      ? -Math.abs(Math.sin(timeMs * 0.011 + d.phase)) * 9 * excitement
      : 0;
    ctx.fillStyle = d.color;
    ctx.beginPath();
    ctx.arc(d.x, d.y + jump, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Mowing stripes.
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#3fa45c' : '#35914f';
    ctx.fillRect(PITCH.x + (PITCH.w / stripes) * i, PITCH.y, PITCH.w / stripes + 1, PITCH.h);
  }

  const c = pitchCenter();
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = 3;
  ctx.strokeRect(PITCH.x, PITCH.y, PITCH.w, PITCH.h);

  // Halfway line and centre circle.
  ctx.beginPath();
  ctx.moveTo(c.x, PITCH.y);
  ctx.lineTo(c.x, PITCH.y + PITCH.h);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(c.x, c.y, 85, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(c.x, c.y, 4, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes, goal boxes, penalty spots, corner arcs.
  for (const leftSide of [true, false]) {
    const bx = leftSide ? PITCH.x : PITCH.x + PITCH.w - 140;
    ctx.strokeRect(bx, c.y - 160, 140, 320);
    const gx = leftSide ? PITCH.x : PITCH.x + PITCH.w - 64;
    ctx.strokeRect(gx, c.y - 100, 64, 200);
    ctx.beginPath();
    ctx.arc(leftSide ? PITCH.x + 100 : PITCH.x + PITCH.w - 100, c.y, 4, 0, Math.PI * 2);
    ctx.fill();
    const cx = leftSide ? PITCH.x : PITCH.x + PITCH.w;
    const top = PITCH.y;
    const bottom = PITCH.y + PITCH.h;
    ctx.beginPath();
    ctx.arc(cx, top, 14, leftSide ? 0 : Math.PI / 2, leftSide ? Math.PI / 2 : Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, bottom, 14, leftSide ? -Math.PI / 2 : Math.PI, leftSide ? 0 : Math.PI * 1.5);
    ctx.stroke();
  }

  drawGoalNet(ctx, true);
  drawGoalNet(ctx, false);
}
