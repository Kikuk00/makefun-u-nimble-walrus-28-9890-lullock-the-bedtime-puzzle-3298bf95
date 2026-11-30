// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The
// session moves through four screens: title, play, the breathing cue, and goodnight.
//
// ?seed=N fixes the night's layout. ?shot=start|play|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { createHum, playSettleTone, setHumLevel, startHum, stopHum } from './audio.js';
import { createBreathing, startBreathing, stepBreathing } from './breathing.js';
import { breathingDimTarget, createDimming, stepDimming } from './dimming.js';
import { createInput } from './input.js';
import { createRenderer, SCREEN_BREATH, SCREEN_DONE, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createPuzzle, createSeededRandom, dimTarget, stepPuzzle, turnRing } from './rings.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;
/** Seconds of stillness after the last moon settles before the breathing cue begins. */
const BREATH_DELAY = 2.5;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createSeededRandom(seed);
const puzzle = createPuzzle(random);
const dimming = createDimming();
const breathing = createBreathing();
const hum = createHum();
const renderer = createRenderer(canvas);
renderer.seedStars(random);

const state = {
  puzzle,
  dimming,
  breathing,
  selectedRing: -1,
  /** Advance the shared rules one fixed step; staging and playing both call this. */
  advance(dt) {
    stepPuzzle(puzzle, dt);
    if (breathing.started) {
      stepBreathing(breathing, dt);
      stepDimming(dimming, breathingDimTarget(breathing.elapsed), dt);
    } else {
      stepDimming(dimming, dimTarget(puzzle), dt);
    }
    if (puzzle.complete && !breathing.started && puzzle.completeTime >= BREATH_DELAY) {
      startBreathing(breathing);
    }
  },
  /** A ring just settled: one soft tone, and the hum quiets a little more with the room. */
  onSettled() {
    playSettleTone(hum);
  },
};

function runShot(name) {
  const screen = stageShot(name, state);
  let painted = 0;
  function paint() {
    renderer.draw(state, screen, performance.now() / 1000);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  input.setPuzzle(puzzle);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;

    const actions = input.takeActions();
    if (actions) startHum(hum);
    state.selectedRing = input.selectedRing;
    const { ring, turn } = input.takeTurn(STEP);
    if (ring >= 0 && turn !== 0) {
      if (turnRing(puzzle, ring, turn)) state.onSettled();
      if (screen === SCREEN_TITLE) {
        screen = SCREEN_PLAY;
        announce('Playing. Turn each moon onto its star.');
      }
    }

    while (accumulator >= STEP) {
      state.advance(STEP);
      accumulator -= STEP;
    }
    if (breathing.started && screen !== SCREEN_BREATH && screen !== SCREEN_DONE) {
      screen = SCREEN_BREATH;
      announce('All three moons are resting. Breathe in… breathe out…');
    }
    if (breathing.finished && screen !== SCREEN_DONE) {
      screen = SCREEN_DONE;
      stopHum(hum);
      announce('Goodnight.');
    }
    setHumLevel(hum, dimming.level);
    renderer.draw(state, screen, now / 1000);
  }

  // Leaving the tab pauses nothing — there is no timer here — but the hum quiets with it.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) setHumLevel(hum, 1);
  });

  announce('Lullock. Drag a ring, or press 1, 2 or 3 and the arrow keys, to turn the moons onto their stars.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
