// Everything drawn on the canvas: pitch, players, ball, the TV-style
// scoreboard, and the title / goal / pause / full-time screens.
import { CANVAS_W, CANVAS_H, PITCH } from './pitch.js';
import { drawPitch } from './pitch.js';
import { drawBall } from './ball.js';
import { drawPlayers } from './players.js';
import { formatClock, MATCH_SECONDS } from './match.js';

function text(ctx, str, x, y, size, color, align = 'center', weight = 700) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawScoreBug(ctx, state) {
  const x = PITCH.x + 10;
  const y = PITCH.y + 10;
  const w = 322;
  const h = 46;
  ctx.fillStyle = 'rgba(8,20,13,0.85)';
  roundRect(ctx, x, y, w, h, 8);
  ctx.fill();
  ctx.fillStyle = '#2563eb';
  roundRect(ctx, x + 10, y + 10, 62, 26, 5);
  ctx.fill();
  text(ctx, 'HARBOR', x + 41, y + 24, 13, '#ffffff');
  text(ctx, `${state.score.home} - ${state.score.away}`, x + 122, y + 24, 22, '#ffffff');
  ctx.fillStyle = '#dc2626';
  roundRect(ctx, x + 168, y + 10, 54, 26, 5);
  ctx.fill();
  text(ctx, 'CLIFF', x + 195, y + 24, 13, '#ffffff');
  const clock = state.phase === 'fulltime' ? '90:00' : formatClock(state.clock);
  text(ctx, clock, x + 288, y + 24, 20, '#fde047');
  // Match progress bar.
  const frac = Math.min(1, state.clock / MATCH_SECONDS);
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.fillRect(x + 10, y + h - 7, w - 20, 3);
  ctx.fillStyle = '#fde047';
  ctx.fillRect(x + 10, y + h - 7, (w - 20) * frac, 3);
}

function drawStamina(ctx, state) {
  const me = state.controlled;
  if (!me || state.phase !== 'play') return;
  const x = PITCH.x + 10;
  const y = PITCH.y + PITCH.h - 30;
  text(ctx, 'SPRINT', x, y, 12, 'rgba(255,255,255,0.85)', 'left');
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  roundRect(ctx, x + 62, y - 6, 120, 12, 6);
  ctx.fill();
  ctx.fillStyle = me.stamina > 30 ? '#4ade80' : '#f87171';
  roundRect(ctx, x + 64, y - 4, 116 * (me.stamina / 100), 8, 4);
  ctx.fill();
  text(ctx, 'WASD move · SPACE shoot · X pass · SHIFT sprint · P pause', CANVAS_W - 70, y, 12, 'rgba(255,255,255,0.75)', 'right', 400);
}

function dim(ctx, alpha) {
  ctx.fillStyle = `rgba(4,12,7,${alpha})`;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
}

function panel(ctx, w, h) {
  const x = (CANVAS_W - w) / 2;
  const y = (CANVAS_H - h) / 2;
  ctx.fillStyle = 'rgba(8,20,13,0.92)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();
  return { x, y, w, h };
}

function drawTitle(ctx, state) {
  dim(ctx, 0.55);
  const p = panel(ctx, 640, 340);
  text(ctx, 'HARBOR CITY SOCCER', CANVAS_W / 2, p.y + 52, 40, '#ffffff');
  text(ctx, 'Harbor City  vs  Cliff Town  ·  5-a-side  ·  90-second match', CANVAS_W / 2, p.y + 100, 16, '#fde047');
  text(ctx, 'You are Harbor City, in blue — the ringed player is yours.', CANVAS_W / 2, p.y + 148, 15, '#d1fae5', 'center', 400);
  text(ctx, 'WASD / arrows — move      SPACE — shoot      X — pass', CANVAS_W / 2, p.y + 180, 15, '#d1fae5', 'center', 400);
  text(ctx, 'SHIFT — sprint (uses stamina)      Click — shoot at that spot', CANVAS_W / 2, p.y + 208, 15, '#d1fae5', 'center', 400);
  text(ctx, 'Win the ball, work it up the pitch, and beat the keeper.', CANVAS_W / 2, p.y + 236, 15, '#d1fae5', 'center', 400);
  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) text(ctx, 'PRESS ENTER OR CLICK TO KICK OFF', CANVAS_W / 2, p.y + 292, 18, '#ffffff');
}

function drawGoalBanner(ctx, state) {
  const pulse = 1 + 0.08 * Math.sin(state.time * 10);
  ctx.save();
  ctx.translate(CANVAS_W / 2, 190);
  ctx.scale(pulse, pulse);
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(0,0,0,0.55)';
  ctx.strokeText('GOAL!', 0, 0);
  ctx.fillStyle = '#fde047';
  ctx.fillText('GOAL!', 0, 0);
  ctx.restore();
  text(ctx, state.message, CANVAS_W / 2, 258, 22, '#ffffff');
  text(ctx, `Harbor ${state.score.home} - ${state.score.away} Cliff`, CANVAS_W / 2, 292, 18, '#ffffff');
}

function drawPaused(ctx) {
  dim(ctx, 0.5);
  const p = panel(ctx, 420, 170);
  text(ctx, 'PAUSED', CANVAS_W / 2, p.y + 58, 36, '#ffffff');
  text(ctx, 'P — resume      R — restart the match', CANVAS_W / 2, p.y + 118, 15, '#d1fae5', 'center', 400);
}

function drawFullTime(ctx, state) {
  dim(ctx, 0.55);
  const p = panel(ctx, 560, 320);
  text(ctx, 'FULL TIME', CANVAS_W / 2, p.y + 50, 30, '#ffffff');
  const result = state.result === 'win'
    ? 'YOU WIN!'
    : state.result === 'loss' ? 'CLIFF TOWN WINS' : 'IT IS A DRAW';
  const color = state.result === 'win' ? '#4ade80' : state.result === 'loss' ? '#f87171' : '#fde047';
  text(ctx, result, CANVAS_W / 2, p.y + 118, 44, color);
  text(ctx, `Harbor City ${state.score.home}  -  ${state.score.away} Cliff Town`, CANVAS_W / 2, p.y + 178, 22, '#ffffff');
  const note = state.result === 'win'
    ? 'Three points for the Harbor. The crowd goes home happy.'
    : state.result === 'loss'
      ? 'Cliff Town takes it. Run it back and settle the score.'
      : 'Honours even after ninety seconds of end-to-end football.';
  text(ctx, note, CANVAS_W / 2, p.y + 222, 15, '#d1fae5', 'center', 400);
  const blink = Math.floor(state.time * 2) % 2 === 0;
  if (blink) text(ctx, 'PRESS R OR CLICK TO PLAY AGAIN', CANVAS_W / 2, p.y + 278, 17, '#ffffff');
}

export function drawGame(ctx, state, timeMs) {
  drawPitch(ctx, state.excitement, timeMs);
  drawPlayers(ctx, state);
  drawBall(ctx, state.ball);
  drawScoreBug(ctx, state);
  if (state.phase === 'play' || state.phase === 'goal' || state.phase === 'paused') {
    drawStamina(ctx, state);
  }
  if (state.phase === 'title') drawTitle(ctx, state);
  else if (state.phase === 'goal') drawGoalBanner(ctx, state);
  else if (state.phase === 'paused') drawPaused(ctx);
  else if (state.phase === 'fulltime') drawFullTime(ctx, state);
}
