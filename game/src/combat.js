// Combat resolution: who a strike hits, blocked or clean, hitstop, knockback,
// meter gain, projectiles and the sparks that show it. Pure rules, no drawing.
import { HITSTOP_BLOCK, HITSTOP_CLEAN, MAX_METER, STEP } from './config.js';
import { attackBox, bodyBox, STATE_ATTACK, STATE_HIT, STATE_KO } from './fighters.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_KO = 2;

export function createCombat() {
  return {
    hitstop: 0,
    projectiles: [],
    sparks: [],
    floats: [],
  };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function addSparks(combat, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.6;
    combat.sparks.push({
      x,
      y,
      vx: Math.cos(angle) * speed * (0.4 + Math.random() * 0.8),
      vy: Math.sin(angle) * speed * (0.4 + Math.random() * 0.8) - 60,
      life: 0.28 + Math.random() * 0.2,
      t: 0,
      color,
      size: 3 + Math.random() * 4,
    });
  }
}

function gainMeter(f, amount) {
  f.meter = Math.min(MAX_METER, f.meter + amount);
}

/** Apply one landed strike to `defender`. Returns EVENT_HIT or EVENT_KO. */
export function applyHit(combat, attacker, defender, move, hitX, hitY) {
  const blocked = defender.blocking && defender.facing === -attacker.facing && defender.state !== STATE_HIT;
  if (blocked) {
    const chip = Math.max(1, Math.round(move.damage * 0.1));
    defender.hp = Math.max(1, defender.hp - chip);
    defender.x += attacker.facing * 26;
    combat.hitstop = Math.max(combat.hitstop, HITSTOP_BLOCK);
    addSparks(combat, hitX, hitY, '#9fd8ff', 8, 260);
    combat.floats.push({ x: hitX, y: hitY - 26, text: 'BLOCK', color: '#9fd8ff', t: 0, life: 0.6 });
    gainMeter(defender, 4);
    return EVENT_HIT;
  }
  defender.hp -= move.damage;
  defender.hitstun = 8 + move.damage;
  defender.state = STATE_HIT;
  defender.stateT = 0;
  defender.x += attacker.facing * move.knockback * STEP * 10;
  if (move.launch) {
    defender.vy = -move.launch;
    defender.onGround = false;
  }
  combat.hitstop = Math.max(combat.hitstop, HITSTOP_CLEAN);
  addSparks(combat, hitX, hitY, '#ffe14d', 14, 420);
  addSparks(combat, hitX, hitY, '#ff5a2e', 8, 300);
  combat.floats.push({ x: hitX, y: hitY - 30, text: `-${move.damage}`, color: '#ffe14d', t: 0, life: 0.7 });
  gainMeter(attacker, 8 + move.damage);
  gainMeter(defender, 5);
  if (defender.hp <= 0) {
    defender.hp = 0;
    defender.state = STATE_KO;
    defender.stateT = 0;
    return EVENT_KO;
  }
  return EVENT_HIT;
}

function throwProjectile(combat, attacker, move) {
  combat.projectiles.push({
    x: attacker.x + attacker.facing * (attacker.def.width / 2 + 10),
    y: attacker.y - attacker.def.height + 58,
    vx: attacker.facing * move.projectile.speed,
    damage: move.damage,
    knockback: move.knockback,
    owner: attacker,
    move,
    life: 1.6,
  });
  addSparks(combat, attacker.x + attacker.facing * 40, attacker.y - 110, '#7ee8d2', 5, 180);
}

/** Resolve strikes and projectiles for one step. Returns an event bitmask. */
export function stepCombat(combat, a, b) {
  let events = EVENT_NONE;
  if (combat.hitstop > 0) {
    combat.hitstop -= 1;
    return events;
  }

  for (const [attacker, defender] of [[a, b], [b, a]]) {
    // A keris leaves the hand the moment the throw is active, whatever the range.
    if (attacker.state === STATE_ATTACK && attacker.attack && attacker.attack.projectile && attacker.attackPhase === 'active' && !attacker.projectileThrown) {
      attacker.projectileThrown = true;
      throwProjectile(combat, attacker, attacker.attack);
    }
    const box = attackBox(attacker);
    if (box && !attacker.attackHit && !attacker.attack.projectile) {
      if (boxesOverlap(box, bodyBox(defender))) {
        attacker.attackHit = true;
        const hitX = attacker.facing > 0 ? box.x + box.w : box.x;
        const hitY = box.y + box.h / 2;
        events |= applyHit(combat, attacker, defender, attacker.attack, hitX, hitY);
      }
    }
  }

  for (let i = combat.projectiles.length - 1; i >= 0; i -= 1) {
    const p = combat.projectiles[i];
    p.x += p.vx * STEP;
    p.life -= STEP;
    const target = p.owner === a ? b : a;
    if (boxesOverlap({ x: p.x - 12, y: p.y - 7, w: 24, h: 14 }, bodyBox(target)) && target.state !== STATE_KO) {
      events |= applyHit(combat, p.owner, target, p.move, p.x, p.y);
      combat.projectiles.splice(i, 1);
      continue;
    }
    if (p.life <= 0 || p.x < 20 || p.x > 1260) combat.projectiles.splice(i, 1);
  }

  for (let i = combat.sparks.length - 1; i >= 0; i -= 1) {
    const s = combat.sparks[i];
    s.t += STEP;
    s.x += s.vx * STEP;
    s.y += s.vy * STEP;
    s.vy += 900 * STEP;
    if (s.t >= s.life) combat.sparks.splice(i, 1);
  }
  for (let i = combat.floats.length - 1; i >= 0; i -= 1) {
    const f = combat.floats[i];
    f.t += STEP;
    f.y -= 34 * STEP;
    if (f.t >= f.life) combat.floats.splice(i, 1);
  }
  return events;
}
