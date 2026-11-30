// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward
// from a fresh puzzle, steered by a slow autopilot that turns the ring furthest from its star
// toward it, so the frame is what a real session looks like and the same seed always gives
// the same frame. No scene is faked: start is the opening puzzle, play is a session most of
// the way to night (two moons resting, the third nearly there), end is the breathing cue at
// its second breath.

import { STEP } from './config.js';
import { startBreathing, stepBreathing } from './breathing.js';
import { breathingDimTarget, stepDimming } from './dimming.js';
import { angleDifference, ringGap, turnRing } from './rings.js';
import { SCREEN_BREATH, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 2;
const PLAY_MAX_SECONDS = 240;
const END_BREATH_SECONDS = 15;
/** The play scene stops once the last ring is this close to its star. */
const PLAY_NEAR_DEGREES = 28;

/** Turn the ring furthest from its star a gentle step toward it. */
function autopilot(state, dt) {
  let worst = null;
  let worstGap = -1;
  for (const ring of state.puzzle.rings) {
    if (ring.settled) continue;
    const gap = ringGap(ring);
    if (gap > worstGap) {
      worstGap = gap;
      worst = ring;
    }
  }
  if (!worst) return;
  const step = Math.sign(angleDifference(worst.angle, worst.starAngle)) * 30 * dt;
  const settled = turnRing(state.puzzle, worst.index, step);
  if (settled) state.onSettled();
}

/** Step the shared rules forward once: puzzle, dimming, and the breathing cue when it runs. */
function advanceOnce(state, dt) {
  state.advance(dt);
}

/** Is the play scene ready: two moons resting and the last one nearly there? */
function playReady(state) {
  if (state.puzzle.settledCount < 2) return false;
  for (const ring of state.puzzle.rings) {
    if (!ring.settled && ringGap(ring) <= PLAY_NEAR_DEGREES) return true;
  }
  return false;
}

/**
 * Set `state` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it. `state` carries the puzzle, dimming, breathing and an advance/onSettled
 * pair the loop owns, so staging and playing share exactly the same rules.
 */
export function stageShot(name, state) {
  if (name !== 'play' && name !== 'end') {
    const steps = Math.round(START_SECONDS / STEP);
    for (let index = 0; index < steps; index += 1) {
      autopilot(state, STEP);
      advanceOnce(state, STEP);
    }
    return SCREEN_TITLE;
  }
  if (name === 'play') {
    const steps = Math.round(PLAY_MAX_SECONDS / STEP);
    for (let index = 0; index < steps; index += 1) {
      if (playReady(state)) break;
      autopilot(state, STEP);
      advanceOnce(state, STEP);
    }
    return SCREEN_PLAY;
  }
  // End: finish the puzzle, then run the breathing cue into its second breath, so the
  // circle is wide open and the words read "breathe in…".
  let guard = 0;
  while (!state.puzzle.complete && guard < 36000) {
    autopilot(state, STEP);
    advanceOnce(state, STEP);
    guard += 1;
  }
  startBreathing(state.breathing);
  for (let index = 0; index < Math.round(END_BREATH_SECONDS / STEP); index += 1) {
    stepBreathing(state.breathing, STEP);
    stepDimming(state.dimming, breathingDimTarget(state.breathing.elapsed), STEP);
  }
  return SCREEN_BREATH;
}
