// Duel Silat Pasar Malam — tuning constants and the two fighters' move data.
// Every move is data: reach, damage and frame timings live here, so the
// match-up (Jaka closes in, Sari keeps him out) can be read from this file.
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const GROUND_Y = 600;
export const STAGE_LEFT = 60;
export const STAGE_RIGHT = 1220;
export const STEP = 1 / 60;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const MAX_HP = 100;
export const MAX_METER = 100;
export const GRAVITY = 2200;
export const WALK_SPEED = 260;
export const JUMP_SPEED = 820;

/** Frames of freeze on a clean hit (hitstop): the punch lands, the world holds. */
export const HITSTOP_CLEAN = 5;
export const HITSTOP_BLOCK = 3;

/** A move's numbers: reach in pixels, damage, and its three phases in frames. */
export function makeMove(name, label, range, damage, startup, active, recovery, options = {}) {
  return {
    name,
    label,
    range,
    damage,
    startup,
    active,
    recovery,
    knockback: options.knockback ?? 180,
    launch: options.launch ?? 0,
    meterCost: options.meterCost ?? 0,
    projectile: options.projectile ?? null,
    lunge: options.lunge ?? 0,
  };
}

export const FIGHTERS = {
  jaka: {
    id: 'jaka',
    name: 'JAKA',
    fullName: 'Jaka — Silat Betawi',
    color: '#e8442e',
    dark: '#8f1d10',
    accent: '#ffd23e',
    skin: '#c98d5a',
    height: 210,
    width: 80,
    walkSpeed: 300,
    style: 'close-range brawler: fast fists, lunging jab, uppercut that launches',
    moves: {
      jab: makeMove('jab', 'Pukulan Kilat', 78, 5, 4, 3, 8, { knockback: 120, lunge: 130 }),
      uppercut: makeMove('uppercut', 'Pukulan Langit', 86, 9, 9, 4, 16, { knockback: 260, launch: 620 }),
      special: makeMove('special', 'Pukulan Petir', 118, 16, 14, 4, 24, { knockback: 420, launch: 300, meterCost: 50, lunge: 200 }),
    },
  },
  sari: {
    id: 'sari',
    name: 'SARI',
    fullName: 'Sari — Silat Minang',
    color: '#2e7fe8',
    dark: '#123f7d',
    accent: '#7ee8d2',
    skin: '#d9a06b',
    height: 195,
    width: 70,
    walkSpeed: 250,
    style: 'reach zoner: long sweep, selendang whip, thrown keris, spinning special',
    moves: {
      sweep: makeMove('sweep', 'Sapuan Sabit', 122, 7, 8, 4, 14, { knockback: 220 }),
      whip: makeMove('whip', 'Selendang Panjang', 172, 6, 11, 3, 18, { knockback: 160 }),
      keris: makeMove('keris', 'Lempar Keris', 999, 6, 12, 2, 20, { knockback: 140, meterCost: 20, projectile: { speed: 640, height: 14 } }),
      special: makeMove('special', 'Tendangan Sabit', 152, 15, 13, 5, 22, { knockback: 400, launch: 260, meterCost: 50 }),
    },
  },
};

export const CONTROLS = {
  p1: [
    { keys: 'A / D', action: 'Gerak' },
    { keys: 'W', action: 'Lompat' },
    { keys: 'S', action: 'Tahan (block)' },
    { keys: 'F', action: 'Pukulan Kilat' },
    { keys: 'G', action: 'Pukulan Langit' },
    { keys: 'H', action: 'Pukulan Petir (special)' },
  ],
  p2: [
    { keys: '← / →', action: 'Gerak' },
    { keys: '↑', action: 'Lompat' },
    { keys: '↓', action: 'Tahan (block)' },
    { keys: ',', action: 'Sapuan Sabit' },
    { keys: '.', action: 'Selendang Panjang' },
    { keys: '/', action: 'Lempar Keris' },
    { keys: 'Shift Kanan', action: 'Tendangan Sabit (special)' },
  ],
};
