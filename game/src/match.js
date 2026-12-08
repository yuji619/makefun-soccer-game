// The match: phases (title, play, goal, paused, full time), the 90-second
// clock (one real second = one match minute), the score and kickoffs.
import { PITCH, pitchCenter } from './pitch.js';
import { createBall, updateBall } from './ball.js';
import { createTeams, resetFormation, updatePlayers } from './players.js';

export const MATCH_SECONDS = 90;

export function createMatch(seed = 1) {
  const players = createTeams();
  const ball = createBall();
  const c = pitchCenter();
  const state = {
    phase: 'title',
    clock: 0,
    score: { home: 0, away: 0 },
    goalTimer: 0,
    lastScorer: null,
    message: '',
    ball,
    players,
    controlled: players[3],
    excitement: 0,
    result: null,
    time: 0,
    switchTimer: 0,
    prevOwner: null,
    seed,
    shotMode: null,
  };
  ball.x = c.x;
  ball.y = c.y;
  return state;
}

export function kickoff(state, teamWithBall) {
  resetFormation(state.players);
  const c = pitchCenter();
  const ball = state.ball;
  ball.x = c.x;
  ball.y = c.y;
  ball.z = 0;
  ball.vx = 0;
  ball.vy = 0;
  ball.vz = 0;
  ball.freeTimer = 0;
  const kicker = state.players[teamWithBall === 'home' ? 3 : 8];
  ball.owner = kicker;
  kicker.protect = 1.5;
  state.controlled = state.players[3];
  state.switchTimer = 0.6;
}

export function startMatch(state) {
  state.score = { home: 0, away: 0 };
  state.clock = 0;
  state.goalTimer = 0;
  state.lastScorer = null;
  state.message = '';
  state.result = null;
  state.excitement = 0;
  kickoff(state, 'home');
  state.phase = 'play';
}

export function restartMatch(state) {
  startMatch(state);
}

export function togglePause(state) {
  if (state.phase === 'play') state.phase = 'paused';
  else if (state.phase === 'paused') state.phase = 'play';
}

export function endMatch(state) {
  state.phase = 'fulltime';
  state.clock = MATCH_SECONDS;
  state.excitement = 0.4;
  state.result = state.score.home > state.score.away
    ? 'win'
    : state.score.home < state.score.away ? 'loss' : 'draw';
}

export function updateMatch(state, dt, input, sound) {
  state.time += dt;
  if (state.excitement > 0 && state.phase !== 'goal') {
    state.excitement = Math.max(0, state.excitement - dt * 0.25);
  }
  if (state.phase === 'play') {
    state.clock += dt;
    updatePlayers(state, dt, input, sound);
    const scorer = updateBall(state.ball, state.players, dt);
    // The player you control gets a slightly longer shield after winning it.
    if (state.ball.owner && state.ball.owner !== state.prevOwner) {
      if (state.ball.owner === state.controlled) {
        state.ball.owner.protect = Math.max(state.ball.owner.protect, 1.2);
      }
      state.prevOwner = state.ball.owner;
    } else if (!state.ball.owner) {
      state.prevOwner = null;
    }
    if (scorer) {
      state.score[scorer]++;
      state.lastScorer = scorer;
      state.message = scorer === 'home' ? 'Harbor City scores!' : 'Cliff Town scores!';
      state.phase = 'goal';
      state.goalTimer = 2.4;
      state.excitement = 1;
      if (sound) {
        sound.whistle(1);
        sound.cheer();
      }
    } else if (state.clock >= MATCH_SECONDS) {
      endMatch(state);
      if (sound) sound.whistle(3);
    }
  } else if (state.phase === 'goal') {
    state.goalTimer -= dt;
    updateBall(state.ball, state.players, dt);
    if (state.goalTimer <= 0) {
      if (state.clock >= MATCH_SECONDS) {
        endMatch(state);
        if (sound) sound.whistle(3);
      } else {
        kickoff(state, state.lastScorer === 'home' ? 'away' : 'home');
        state.phase = 'play';
      }
    }
  }
}

// "47:21" — one real second is one match minute, so the seconds tick fast.
export function formatClock(clock) {
  const minutes = Math.floor(clock);
  const seconds = Math.floor((clock - minutes) * 60);
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}
