// Boot and the one loop: input is read every frame, the match advances in
// fixed 1/60 s steps, and the renderer paints what is there. The game moves
// between title, play, paused and match-over screens.
//
// ?seed=N fixes the random stream. ?shot=start|play|clash|end (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createInput, ACTION_CONFIRM, ACTION_PAUSE } from './input.js';
import { createMatch, PHASE_MATCH_END, resetMatch, stepMatch } from './rounds.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createStage } from './stage.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const stage = createStage(random);
const renderer = createRenderer(canvas, stage);
const audio = createAudio();
let match = createMatch(random);

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, random);
  match = scene.match;
  let painted = 0;
  function paint() {
    renderer.draw(match, scene.screen, 4.2);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let t = 0;

  // A small handle for play-testing from the console: the live match and screen.
  window.__duel = {
    match: () => match,
    screen: () => screen,
  };

  function startMatch() {
    match = resetMatch(match);
    screen = SCREEN_PLAY;
    announce('Bertarung! Jaka lawan Sari, ronde 1.');
    audio.unlock();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    t += dt;

    const actions = input.takeActions();
    const click = input.takeClick();
    if (actions & ACTION_CONFIRM || click) {
      audio.unlock();
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startMatch();
      else if (screen === SCREEN_PAUSED) screen = SCREEN_PLAY;
    }
    if (actions & ACTION_PAUSE && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Jeda.');
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Lanjut bertarung.');
    }

    if (screen === SCREEN_PLAY) {
      accumulator += dt;
      // Read the intents once per frame: the press edges belong to the frame,
      // not to whichever fixed step happens to run first.
      const intents = input.read();
      while (accumulator >= STEP) {
        const hpBefore = match.p1.hp + match.p2.hp;
        stepMatch(match, intents);
        const hpAfter = match.p1.hp + match.p2.hp;
        if (hpAfter < hpBefore) audio.hit();
        if (match.phase === PHASE_MATCH_END) screen = SCREEN_OVER;
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
      input.read();
    }

    renderer.draw(match, screen, t);
  }

  announce('Duel Silat Pasar Malam. Tekan Enter atau klik untuk mulai.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
