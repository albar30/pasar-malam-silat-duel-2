// Keyboard + mouse input for two players on one keyboard, plus the clicks
// that start the game and rematch. Keys are read as a held set every frame;
// presses are edge-detected so a held attack key does not repeat the move.
import { FIGHTERS } from './config.js';

// Player 1: WASD to move and block, F / G / H to strike.
// Player 2: arrow keys to move and block, , / . / / and Right Shift to strike.
const KEYMAP = {
  p1: {
    left: ['KeyA'],
    right: ['KeyD'],
    jump: ['KeyW'],
    block: ['KeyS'],
    jab: ['KeyF'],
    uppercut: ['KeyG'],
    special: ['KeyH'],
  },
  p2: {
    left: ['ArrowLeft'],
    right: ['ArrowRight'],
    jump: ['ArrowUp'],
    block: ['ArrowDown'],
    sweep: ['Comma'],
    whip: ['Period'],
    keris: ['Slash'],
    special: ['ShiftRight'],
  },
};

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let confirmPressed = false;
  let pausePressed = false;
  let click = null;

  function onKeyDown(event) {
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
    if (event.code === 'Enter' || event.code === 'Space') {
      confirmPressed = true;
      event.preventDefault();
    }
    if (event.code === 'KeyP' || event.code === 'Escape') pausePressed = true;
    // Keep the page from scrolling on game keys.
    if (event.code.startsWith('Arrow') || event.code === 'Space' || event.code === 'Slash') event.preventDefault();
  }

  function onKeyUp(event) {
    held.delete(event.code);
  }

  function onClick(event) {
    const rect = canvas.getBoundingClientRect();
    click = {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('click', onClick);

  function moveFor(player) {
    const map = KEYMAP[player];
    const left = map.left.some((code) => held.has(code));
    const right = map.right.some((code) => held.has(code));
    return (right ? 1 : 0) - (left ? 1 : 0);
  }

  function playerState(player) {
    const map = KEYMAP[player];
    const state = {
      move: moveFor(player),
      jump: map.jump.some((code) => pressed.has(code)),
      block: map.block.some((code) => held.has(code)),
      attack: null,
    };
    const attacks = player === 'p1' ? ['jab', 'uppercut', 'special'] : ['sweep', 'whip', 'keris', 'special'];
    for (const name of attacks) {
      if (map[name].some((code) => pressed.has(code))) {
        state.attack = name;
        break;
      }
    }
    return state;
  }

  return {
    fighterId(player) {
      return player === 'p1' ? FIGHTERS.jaka.id : FIGHTERS.sari.id;
    },
    /** The two fighters' intents this frame; call once per step. */
    read() {
      const out = { p1: playerState('p1'), p2: playerState('p2') };
      pressed.clear();
      return out;
    },
    takeActions() {
      let actions = 0;
      if (confirmPressed) actions |= ACTION_CONFIRM;
      if (pausePressed) actions |= ACTION_PAUSE;
      confirmPressed = false;
      pausePressed = false;
      return actions;
    },
    takeClick() {
      const at = click;
      click = null;
      return at;
    },
  };
}
