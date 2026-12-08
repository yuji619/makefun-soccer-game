// The two teams: formation spots, movement, tackling, passing, shooting,
// and the simple AI that presses, supports, dribbles and shoots.
import { PITCH, pitchCenter } from './pitch.js';
import { kickBall } from './ball.js';

export const HOME_COLOR = '#2563eb';
export const AWAY_COLOR = '#dc2626';
export const HOME_GK_COLOR = '#eab308';
export const AWAY_GK_COLOR = '#16a34a';

const BASE_SPEED = 178;
const SPRINT_SPEED = 252;

function formationSpots(team) {
  const { x, y, w, h } = PITCH;
  const cy = y + h / 2;
  if (team === 'home') {
    return [
      { role: 'GK', x: x + 26, y: cy },
      { role: 'DF', x: x + 190, y: cy - 150 },
      { role: 'DF', x: x + 190, y: cy + 150 },
      { role: 'MF', x: x + 400, y: cy - 95 },
      { role: 'MF', x: x + 400, y: cy + 95 },
    ];
  }
  return [
    { role: 'GK', x: x + w - 26, y: cy },
    { role: 'DF', x: x + w - 190, y: cy - 150 },
    { role: 'DF', x: x + w - 190, y: cy + 150 },
    { role: 'MF', x: x + w - 400, y: cy - 95 },
    { role: 'MF', x: x + w - 400, y: cy + 95 },
  ];
}

export function createTeams() {
  const players = [];
  for (const team of ['home', 'away']) {
    formationSpots(team).forEach((spot, i) => {
      players.push({
        id: `${team}-${i}`,
        team,
        role: spot.role,
        num: i + 1,
        x: spot.x,
        y: spot.y,
        vx: 0,
        vy: 0,
        home: { x: spot.x, y: spot.y },
        face: { x: team === 'home' ? 1 : -1, y: 0 },
        stamina: 100,
        tackleCd: 0,
        shootCd: 0,
        protect: 0,
      });
    });
  }
  return players;
}

// Back to the formation spots: kickoff and the deterministic screenshots.
export function resetFormation(players) {
  for (const p of players) {
    p.x = p.home.x;
    p.y = p.home.y;
    p.vx = 0;
    p.vy = 0;
    p.stamina = 100;
    p.tackleCd = 0;
    p.shootCd = 0;
    p.protect = 0;
    p.face = { x: p.team === 'home' ? 1 : -1, y: 0 };
  }
}

function clampToPitch(p) {
  p.x = Math.max(PITCH.x + 10, Math.min(PITCH.x + PITCH.w - 10, p.x));
  p.y = Math.max(PITCH.y + 10, Math.min(PITCH.y + PITCH.h - 10, p.y));
}

function steer(p, tx, ty, speed, dt) {
  const dx = tx - p.x;
  const dy = ty - p.y;
  const d = Math.hypot(dx, dy);
  if (d < 4) {
    p.vx *= 0.8;
    p.vy *= 0.8;
  } else {
    p.vx = (dx / d) * speed;
    p.vy = (dy / d) * speed;
    p.face.x = dx / d;
    p.face.y = dy / d;
  }
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  clampToPitch(p);
}

function nearestOutfield(players, team, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const p of players) {
    if (p.team !== team || p.role === 'GK') continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { bestD = d; best = p; }
  }
  return best;
}

function nearestOpponentDistance(state, p) {
  let best = Infinity;
  for (const other of state.players) {
    if (other.team === p.team) continue;
    best = Math.min(best, Math.hypot(other.x - p.x, other.y - p.y));
  }
  return best;
}

// Pick the teammate with the most space to receive a pass.
export function playerPass(state, player, sound) {
  const ball = state.ball;
  if (ball.owner !== player) return false;
  let best = null;
  let bestScore = -Infinity;
  for (const mate of state.players) {
    if (mate.team !== player.team || mate === player) continue;
    const openness = nearestOpponentDistance(state, mate);
    const d = Math.hypot(mate.x - player.x, mate.y - player.y);
    const score = openness - d * 0.25;
    if (score > bestScore) { bestScore = score; best = mate; }
  }
  if (!best) return false;
  kickBall(ball, best.x + best.vx * 0.25, best.y + best.vy * 0.25, 430, false);
  player.shootCd = 0.8;
  if (sound) sound.kick();
  return true;
}

// Shoot at (tx, ty); with no target, aim at the opponent goal with some error.
export function playerShoot(state, player, tx, ty, sound) {
  const ball = state.ball;
  if (ball.owner !== player) return false;
  const c = pitchCenter();
  const goalX = player.team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
  const aimX = tx === undefined ? goalX : tx;
  const aimY = ty === undefined ? c.y + (Math.random() - 0.5) * 140 : ty;
  kickBall(ball, aimX, aimY, 640, true);
  player.shootCd = 1.2;
  if (sound) sound.kick();
  return true;
}

function aiTarget(p, state) {
  const ball = state.ball;
  const c = pitchCenter();
  const myGoalX = p.team === 'home' ? PITCH.x : PITCH.x + PITCH.w;
  const oppGoalX = p.team === 'home' ? PITCH.x + PITCH.w : PITCH.x;

  if (p.role === 'GK') {
    const gx = myGoalX + (p.team === 'home' ? 26 : -26);
    let tx = gx;
    let ty = Math.max(c.y - 95, Math.min(c.y + 95, ball.y));
    if (!ball.owner && Math.abs(ball.x - myGoalX) < 170 && Math.abs(ball.y - c.y) < 200) {
      tx = ball.x;
      ty = ball.y;
    }
    return { x: tx, y: ty, speed: 190 };
  }

  if (ball.owner === p) {
    return {
      x: oppGoalX,
      y: c.y + Math.sin(state.time * 2 + p.num) * 40,
      speed: 175,
    };
  }

  if (ball.owner && ball.owner.team === p.team) {
    // Support the carrier: hold a shifted formation spot.
    const s = 0.35;
    return {
      x: p.home.x + (ball.x - p.home.x) * s,
      y: p.home.y + (ball.y - p.home.y) * s,
      speed: 165,
    };
  }

  if (ball.owner) {
    // Defending: the nearest outfield player presses the carrier.
    if (nearestOutfield(state.players, p.team, ball.x, ball.y) === p) {
      return { x: ball.x, y: ball.y, speed: 186 };
    }
    return {
      x: p.home.x * 0.6 + myGoalX * 0.4 + (ball.x - p.home.x) * 0.15,
      y: p.home.y + (ball.y - p.home.y) * 0.3,
      speed: 165,
    };
  }

  // Loose ball: the two nearest of each team chase it.
  const chasers = [...state.players]
    .filter((q) => q.team === p.team && q.role !== 'GK')
    .sort((a, b) => Math.hypot(a.x - ball.x, a.y - ball.y) - Math.hypot(b.x - ball.x, b.y - ball.y))
    .slice(0, 2);
  if (chasers.includes(p)) return { x: ball.x, y: ball.y, speed: 186 };
  return {
    x: p.home.x + (ball.x - p.home.x) * 0.25,
    y: p.home.y + (ball.y - p.home.y) * 0.25,
    speed: 160,
  };
}

// One step for every player: the controlled player follows the keyboard,
// everyone else follows the AI, and contact with the carrier can win the ball.
export function updatePlayers(state, dt, input, sound) {
  const ball = state.ball;
  const c = pitchCenter();

  for (const p of state.players) {
    if (p.tackleCd > 0) p.tackleCd -= dt;
    if (p.shootCd > 0) p.shootCd -= dt;
    if (p.protect > 0) p.protect -= dt;
  }

  // The player you control: move with WASD/arrows, sprint with Shift.
  const me = state.controlled;
  if (me && state.phase === 'play') {
    const dir = input.dir();
    const wantSprint = input.sprint && me.stamina > 1 && (dir.x !== 0 || dir.y !== 0);
    const speed = wantSprint ? SPRINT_SPEED : BASE_SPEED;
    if (wantSprint) me.stamina = Math.max(0, me.stamina - 26 * dt);
    else me.stamina = Math.min(100, me.stamina + 14 * dt);
    if (dir.x !== 0 || dir.y !== 0) {
      me.vx = dir.x * speed;
      me.vy = dir.y * speed;
      me.face.x = dir.x;
      me.face.y = dir.y;
      me.x += me.vx * dt;
      me.y += me.vy * dt;
      clampToPitch(me);
    } else {
      me.vx *= 0.8;
      me.vy *= 0.8;
    }
  }

  for (const p of state.players) {
    if (p === state.controlled && state.phase === 'play') continue;
    if (state.phase !== 'play') continue;
    const t = aiTarget(p, state);
    steer(p, t.x, t.y, t.speed, dt);
  }

  // AI with the ball: shoot when close (and sometimes miss), pass when pressed.
  const owner = ball.owner;
  if (owner && owner !== state.controlled && state.phase === 'play') {
    const goalX = owner.team === 'home' ? PITCH.x + PITCH.w : PITCH.x;
    const dGoal = Math.hypot(goalX - owner.x, c.y - owner.y);
    const pressured = nearestOpponentDistance(state, owner) < 60;
    if (owner.role === 'GK') {
      playerPass(state, owner, sound);
    } else if (dGoal < 280 && owner.shootCd <= 0) {
      const miss = Math.random() < 0.2;
      const aimY = miss
        ? c.y + (Math.random() < 0.5 ? -1 : 1) * (95 + Math.random() * 60)
        : c.y + (Math.random() - 0.5) * 140;
      playerShoot(state, owner, goalX, aimY, sound);
      owner.shootCd = 3.0;
    } else if (pressured && Math.random() < dt * 0.8) {
      playerPass(state, owner, sound);
    }
  }

  // Tackling: running into the carrier wins a loose ball, unless the
  // carrier just won it and is still protected. The player you control is
  // a little harder to dispossess than the AI.
  if (ball.owner && state.phase === 'play') {
    const carrier = ball.owner;
    const tackleRadius = carrier === state.controlled ? 22 : 26;
    for (const p of state.players) {
      if (p.team === carrier.team || p.tackleCd > 0 || carrier.protect > 0) continue;
      if (Math.hypot(p.x - carrier.x, p.y - carrier.y) < tackleRadius) {
        const dx = p.x - carrier.x;
        const dy = p.y - carrier.y;
        const d = Math.hypot(dx, dy) || 1;
        ball.owner = null;
        ball.vx = (dx / d) * 170;
        ball.vy = (dy / d) * 170;
        ball.freeTimer = 0.25;
        p.tackleCd = 1.1;
        p.protect = 0.8;
        if (sound) sound.kick();
        break;
      }
    }
  }

  // Goalkeeper saves: a fast ball heading for the goal is parried away —
  // but a hard shot beats the keeper more often than not.
  if (!ball.owner && state.phase === 'play') {
    for (const p of state.players) {
      if (p.role !== 'GK') continue;
      const towardGoal = (p.team === 'home' && ball.vx < -80) || (p.team === 'away' && ball.vx > 80);
      const ballSpeed = Math.hypot(ball.vx, ball.vy);
      const saveChance = ballSpeed > 500 ? 0.45 : 0.9;
      if (towardGoal && Math.hypot(p.x - ball.x, p.y - ball.y) < 30 && Math.random() < saveChance) {
        ball.vx = (p.team === 'home' ? 1 : -1) * (220 + Math.random() * 120);
        ball.vy = (Math.random() - 0.5) * 420;
        ball.vz = 120;
        ball.freeTimer = 0.3;
        if (sound) sound.kick();
      }
    }
  }

  // Keep the controlled player on the home player nearest the action.
  state.switchTimer -= dt;
  if (state.phase === 'play' && state.switchTimer <= 0) {
    state.switchTimer = 0.6;
    if (ball.owner) {
      if (ball.owner.team === 'home') state.controlled = ball.owner;
      else state.controlled = nearestOutfield(state.players, 'home', ball.x, ball.y) || state.controlled;
    } else {
      state.controlled = nearestOutfield(state.players, 'home', ball.x, ball.y) || state.controlled;
    }
  }
}

export function drawPlayers(ctx, state) {
  const sorted = [...state.players].sort((a, b) => a.y - b.y);
  for (const p of sorted) {
    const color = p.role === 'GK'
      ? (p.team === 'home' ? HOME_GK_COLOR : AWAY_GK_COLOR)
      : (p.team === 'home' ? HOME_COLOR : AWAY_COLOR);
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + 9, 11, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    if (p === state.controlled && state.phase === 'play') {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 18, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 30);
      ctx.lineTo(p.x - 6, p.y - 21);
      ctx.lineTo(p.x + 6, p.y - 21);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = color;
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(p.num), p.x, p.y + 0.5);
    // Facing tick: which way this player is looking.
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(p.x + p.face.x * 13, p.y + p.face.y * 13);
    ctx.lineTo(p.x + p.face.x * 19, p.y + p.face.y * 19);
    ctx.stroke();
  }
}
