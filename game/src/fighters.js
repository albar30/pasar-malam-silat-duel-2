// One fighter: stance, walk, jump, block, attack phases, hitstun and KO.
// The fighter knows nothing about the match; combat.js decides the hits.
import { FIGHTERS, GRAVITY, GROUND_Y, JUMP_SPEED, STAGE_LEFT, STAGE_RIGHT, STEP } from './config.js';

export const STATE_IDLE = 'idle';
export const STATE_WALK = 'walk';
export const STATE_JUMP = 'jump';
export const STATE_ATTACK = 'attack';
export const STATE_BLOCK = 'block';
export const STATE_HIT = 'hit';
export const STATE_KO = 'ko';
export const STATE_WIN = 'win';

export function createFighter(defId, x, facing) {
  const def = FIGHTERS[defId];
  return {
    def,
    x,
    y: GROUND_Y,
    vx: 0,
    vy: 0,
    facing,
    hp: 100,
    meter: 0,
    roundsWon: 0,
    state: STATE_IDLE,
    stateT: 0,
    hitstun: 0,
    attack: null,
    attackHit: false,
    projectileThrown: false,
    attackPhase: 'none',
    blocking: false,
    onGround: true,
  };
}

/** The fighter's body box, for hits and for keeping the two apart. */
export function bodyBox(f) {
  const w = f.def.width;
  return { x: f.x - w / 2, y: f.y - f.def.height, w, h: f.def.height };
}

/** The active attack's reach box, in front of the fighter. Null when not striking. */
export function attackBox(f) {
  if (f.state !== STATE_ATTACK || !f.attack || f.attackPhase !== 'active') return null;
  const reach = f.attack.range;
  const x = f.facing > 0 ? f.x + f.def.width / 2 - 6 : f.x - f.def.width / 2 + 6 - reach;
  return { x, y: f.y - f.def.height + 18, w: reach, h: 74 };
}

export function isBusy(f) {
  return f.state === STATE_ATTACK || f.state === STATE_HIT || f.state === STATE_KO;
}

function startAttack(f, move) {
  f.state = STATE_ATTACK;
  f.stateT = 0;
  f.attack = move;
  f.attackHit = false;
  f.projectileThrown = false;
  f.attackPhase = 'startup';
  if (move.lunge) f.x += f.facing * move.lunge * 0.25;
}

/** One fixed step of this fighter from its player's intent. */
export function stepFighter(f, intent, hitstop) {
  if (hitstop > 0 || f.state === STATE_KO || f.state === STATE_WIN) return;
  f.stateT += 1;

  if (f.state === STATE_ATTACK) {
    const total = f.attack.startup + f.attack.active + f.attack.recovery;
    f.attackPhase = f.stateT <= f.attack.startup ? 'startup' : f.stateT <= f.attack.startup + f.attack.active ? 'active' : 'recovery';
    if (f.attack.lunge && f.attackPhase === 'startup') f.x += f.facing * f.attack.lunge * STEP * 3;
    if (f.stateT >= total) {
      f.state = STATE_IDLE;
      f.stateT = 0;
      f.attack = null;
      f.attackPhase = 'none';
    }
    return;
  }

  if (f.state === STATE_HIT) {
    if (f.stateT >= f.hitstun) {
      f.state = STATE_IDLE;
      f.stateT = 0;
    }
    return;
  }

  // Grounded movement, block and strikes.
  f.blocking = false;
  if (f.onGround) {
    if (intent.block) {
      f.state = STATE_BLOCK;
      f.blocking = true;
      f.vx = 0;
    } else if (intent.attack) {
      const move = f.def.moves[intent.attack];
      if (move && f.meter >= move.meterCost) {
        if (move.meterCost) f.meter -= move.meterCost;
        startAttack(f, move);
        return;
      }
    } else if (intent.jump) {
      f.vy = -JUMP_SPEED;
      f.onGround = false;
      f.state = STATE_JUMP;
    } else if (intent.move !== 0) {
      f.state = STATE_WALK;
      f.vx = intent.move * f.def.walkSpeed;
    } else {
      f.state = STATE_IDLE;
      f.vx = 0;
    }
  } else {
    f.state = STATE_JUMP;
  }

  // Air and ground physics.
  if (!f.onGround) {
    f.vy += GRAVITY * STEP;
    f.y += f.vy * STEP;
    if (f.y >= GROUND_Y) {
      f.y = GROUND_Y;
      f.vy = 0;
      f.onGround = true;
      f.state = STATE_IDLE;
      f.stateT = 0;
    }
  }
  f.x += f.vx * STEP;
  if (f.x < STAGE_LEFT) f.x = STAGE_LEFT;
  if (f.x > STAGE_RIGHT) f.x = STAGE_RIGHT;
}

/** Keep the two fighters from walking through each other. */
export function separate(a, b) {
  const minGap = (a.def.width + b.def.width) / 2 - 4;
  const gap = b.x - a.x;
  if (Math.abs(gap) < minGap) {
    const push = (minGap - Math.abs(gap)) / 2;
    const dir = gap >= 0 ? 1 : -1;
    a.x -= dir * push;
    b.x += dir * push;
    if (a.x < STAGE_LEFT) a.x = STAGE_LEFT;
    if (b.x > STAGE_RIGHT) b.x = STAGE_RIGHT;
  }
}

/** Face each other whenever both are free to turn. */
export function faceEachOther(a, b) {
  if (a.state !== STATE_ATTACK && a.state !== STATE_HIT && a.state !== STATE_KO) a.facing = b.x >= a.x ? 1 : -1;
  if (b.state !== STATE_ATTACK && b.state !== STATE_HIT && b.state !== STATE_KO) b.facing = a.x >= b.x ? 1 : -1;
}
