// The match: intro, fight, round end and match end, best of 3 with a 60 s
// clock. Rounds are won by KO or by more health when the clock runs out.
import { MAX_HP, ROUND_TIME, ROUNDS_TO_WIN, STEP } from './config.js';
import { createFighter, faceEachOther, separate, STATE_KO, STATE_WIN, stepFighter } from './fighters.js';
import { createCombat, EVENT_KO, stepCombat } from './combat.js';

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

const INTRO_SECONDS = 1.6;
const ROUND_END_SECONDS = 2.6;

export function createMatch(random) {
  return {
    random,
    round: 1,
    phase: PHASE_INTRO,
    phaseT: 0,
    timeLeft: ROUND_TIME,
    winner: null,
    roundWinner: null,
    endReason: '',
    p1: createFighter('jaka', 420, 1),
    p2: createFighter('sari', 860, -1),
    combat: createCombat(),
  };
}

function resetRoundPositions(match) {
  match.p1.x = 420;
  match.p1.y = 600;
  match.p1.hp = MAX_HP;
  match.p1.meter = 0;
  match.p1.state = 'idle';
  match.p1.stateT = 0;
  match.p1.attack = null;
  match.p1.facing = 1;
  match.p1.vx = 0;
  match.p1.vy = 0;
  match.p1.onGround = true;
  match.p2.x = 860;
  match.p2.y = 600;
  match.p2.hp = MAX_HP;
  match.p2.meter = 0;
  match.p2.state = 'idle';
  match.p2.stateT = 0;
  match.p2.attack = null;
  match.p2.facing = -1;
  match.p2.vx = 0;
  match.p2.vy = 0;
  match.p2.onGround = true;
  match.combat.projectiles = [];
  match.combat.sparks = [];
  match.combat.floats = [];
  match.combat.hitstop = 0;
  match.timeLeft = ROUND_TIME;
}

function endRound(match, winner, reason) {
  match.phase = PHASE_ROUND_END;
  match.phaseT = 0;
  match.roundWinner = winner;
  match.endReason = reason;
  if (winner) {
    winner.roundsWon += 1;
    winner.state = STATE_WIN;
    winner.stateT = 0;
  }
  if (winner && winner.roundsWon >= ROUNDS_TO_WIN) {
    match.winner = winner;
  }
}

function endRoundByTime(match) {
  if (match.p1.hp === match.p2.hp) {
    // Dead even on the clock: the fighter with the fuller meter takes it.
    endRound(match, match.p1.meter >= match.p2.meter ? match.p1 : match.p2, 'WAKTU HABIS');
  } else {
    endRound(match, match.p1.hp > match.p2.hp ? match.p1 : match.p2, 'WAKTU HABIS');
  }
}

/** One fixed step of the match from the two players' intents. */
export function stepMatch(match, intents) {
  match.phaseT += STEP;
  if (match.phase === PHASE_INTRO) {
    if (match.phaseT >= INTRO_SECONDS) {
      match.phase = PHASE_FIGHT;
      match.phaseT = 0;
    }
    return;
  }
  if (match.phase === PHASE_ROUND_END) {
    // The loser stays down; the winner's pose holds.
    match.p1.stateT += 1;
    match.p2.stateT += 1;
    if (match.phaseT >= ROUND_END_SECONDS) {
      if (match.winner) {
        match.phase = PHASE_MATCH_END;
        match.phaseT = 0;
      } else {
        match.round += 1;
        resetRoundPositions(match);
        match.phase = PHASE_INTRO;
        match.phaseT = 0;
      }
    }
    return;
  }
  if (match.phase === PHASE_MATCH_END) return;

  // PHASE_FIGHT
  match.timeLeft -= STEP;
  faceEachOther(match.p1, match.p2);
  stepFighter(match.p1, intents.p1, match.combat.hitstop);
  stepFighter(match.p2, intents.p2, match.combat.hitstop);
  separate(match.p1, match.p2);
  const events = stepCombat(match.combat, match.p1, match.p2);
  if (events & EVENT_KO) {
    const winner = match.p1.state === STATE_KO ? match.p2 : match.p1;
    endRound(match, winner, 'K.O.!');
    return;
  }
  if (match.timeLeft <= 0) {
    match.timeLeft = 0;
    endRoundByTime(match);
  }
}

/** Start a fresh match (rematch from the winner screen). */
export function resetMatch(match) {
  const fresh = createMatch(match.random);
  fresh.p1.roundsWon = 0;
  fresh.p2.roundsWon = 0;
  return fresh;
}
