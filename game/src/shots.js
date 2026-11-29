// The screenshot scenes behind ?shot=start|play|clash|end. Each one plays the
// real rules forward from a fresh match, steered by a simple autopilot, so a
// frame is what a real game looks like and the same seed always gives it.
//   start — title screen, both fighters in stance.
//   play  — mid-fight: Sari mid-whip, a keris in the air, health bars moving.
//   clash — Jaka's uppercut meets Sari's block, sparks flying.
//   end   — a KO: Jaka wins the round, winner banner up.
import { STEP } from './config.js';
import { createMatch, PHASE_FIGHT, PHASE_MATCH_END, PHASE_ROUND_END, stepMatch } from './rounds.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** The autopilot's intent for one fighter: close in, strike in range, block
 *  sometimes, spend meter on a special when it is full. */
function autopilot(match, self, foe, aggressive) {
  const intent = { move: 0, jump: false, block: false, attack: null };
  const dist = Math.abs(foe.x - self.x);
  const toward = foe.x > self.x ? 1 : -1;
  const r = match.random;
  if (self.state === 'attack' || self.state === 'hit' || self.state === 'ko') return intent;
  if (foe.state === 'attack' && dist < 190 && r.next() < 0.35) {
    intent.block = true;
    return intent;
  }
  if (self.meter >= 50 && dist < 200 && r.next() < 0.12) {
    intent.attack = 'special';
    return intent;
  }
  if (self.def.id === 'sari') {
    if (dist > 420 && self.meter >= 20 && r.next() < 0.1) {
      intent.attack = 'keris';
      return intent;
    }
    if (dist <= 175 && r.next() < 0.4) {
      intent.attack = r.next() < 0.5 ? 'sweep' : 'whip';
      return intent;
    }
  } else {
    if (dist <= 90 && r.next() < 0.5) {
      intent.attack = r.next() < 0.6 ? 'jab' : 'uppercut';
      return intent;
    }
  }
  if (dist > 130) {
    intent.move = toward;
  } else if (r.next() < 0.02) {
    intent.jump = true;
  }
  if (!aggressive && r.next() < 0.5) intent.move = 0;
  return intent;
}

function runSteps(match, seconds, p1Aggressive, p2Aggressive) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (match.phase === PHASE_MATCH_END) break;
    const intents = {
      p1: autopilot(match, match.p1, match.p2, p1Aggressive),
      p2: autopilot(match, match.p2, match.p1, p2Aggressive),
    };
    stepMatch(match, intents);
  }
  return match;
}

/** Set `match` to the named scene and return the screen to draw over it. */
export function stageShot(name, random) {
  if (name === 'play') {
    const match = createMatch(random);
    runSteps(match, 9, true, true);
    return { match, screen: match.phase === PHASE_FIGHT ? SCREEN_PLAY : SCREEN_OVER };
  }
  if (name === 'clash') {
    const match = createMatch(random);
    // Walk them together, then freeze the frame on a blocked uppercut:
    // Jaka striking, Sari holding block, sparks already in the air.
    runSteps(match, 2.2, true, false);
    match.p1.x = match.p2.x - 150;
    match.p1.facing = 1;
    match.p2.facing = -1;
    match.p1.state = 'attack';
    match.p1.stateT = 10;
    match.p1.attack = match.p1.def.moves.uppercut;
    match.p1.attackPhase = 'active';
    match.p1.attackHit = true;
    match.p2.state = 'block';
    match.p2.blocking = true;
    match.combat.sparks.push(
      { x: match.p2.x - 40, y: match.p2.y - 110, vx: 120, vy: -80, life: 0.4, t: 0.1, color: '#9fd8ff', size: 5 },
      { x: match.p2.x - 30, y: match.p2.y - 95, vx: -160, vy: -40, life: 0.4, t: 0.05, color: '#ffffff', size: 4 },
      { x: match.p2.x - 48, y: match.p2.y - 120, vx: 60, vy: -140, life: 0.4, t: 0.15, color: '#9fd8ff', size: 4 },
    );
    match.combat.floats.push({ x: match.p2.x - 30, y: match.p2.y - 160, text: 'BLOCK', color: '#9fd8ff', t: 0.1, life: 0.6 });
    match.phase = PHASE_FIGHT;
    return { match, screen: SCREEN_PLAY };
  }
  if (name === 'end') {
    const match = createMatch(random);
    // Sari never fights back: Jaka takes two rounds, then the winner banner.
    for (let round = 0; round < 200 && match.phase !== PHASE_MATCH_END; round += 1) {
      runSteps(match, 1, true, false);
    }
    return { match, screen: SCREEN_OVER };
  }
  // 'start' and anything else: the title screen over a fresh match.
  const match = createMatch(random);
  match.phase = PHASE_FIGHT;
  return { match, screen: SCREEN_TITLE };
}
