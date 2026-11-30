// The closing breathing cue: three slow breaths, then goodnight. One breath is an inhale
// (the circle grows), a short hold, an exhale (the circle shrinks) and a short hold. The cue
// only knows time and breath counts; the renderer decides how the circle looks.

import { BREATH } from './config.js';

/** The cue's phases, in order, with their lengths in seconds. */
const PHASES = [
  { name: 'in', seconds: BREATH.inSeconds },
  { name: 'hold-in', seconds: BREATH.holdSeconds },
  { name: 'out', seconds: BREATH.outSeconds },
  { name: 'hold-out', seconds: BREATH.holdSeconds },
];

/** A fresh cue: not started, no breath finished, the circle at its smallest. */
export function createBreathing() {
  return { started: false, elapsed: 0, breathsDone: 0, phase: 'in', phaseElapsed: 0, finished: false };
}

/** Begin the cue (called once, when the puzzle completes). */
export function startBreathing(breathing) {
  breathing.started = true;
  breathing.elapsed = 0;
  breathing.breathsDone = 0;
  breathing.phase = 'in';
  breathing.phaseElapsed = 0;
  breathing.finished = false;
}

/**
 * Advance the cue one fixed step. Returns true on the exact step a breath finishes, so the
 * caller can mark it (a small dot, a softening of the sound) without polling.
 */
export function stepBreathing(breathing, dt) {
  if (!breathing.started || breathing.finished) return false;
  breathing.elapsed += dt;
  breathing.phaseElapsed += dt;
  const current = PHASES.find((phase) => phase.name === breathing.phase);
  if (breathing.phaseElapsed < current.seconds) return false;
  breathing.phaseElapsed -= current.seconds;
  const index = PHASES.findIndex((phase) => phase.name === breathing.phase);
  const next = PHASES[(index + 1) % PHASES.length];
  let breathFinished = false;
  if (next.name === 'in') {
    breathing.breathsDone += 1;
    breathFinished = true;
    if (breathing.breathsDone >= BREATH.breaths) {
      breathing.finished = true;
      breathing.phase = 'done';
      return true;
    }
  }
  breathing.phase = next.name;
  return breathFinished;
}

/** The circle's radius right now: it grows while breathing in, shrinks while breathing out. */
export function breathRadius(breathing) {
  if (!breathing.started) return BREATH.radiusOut;
  if (breathing.finished) return BREATH.radiusOut;
  const span = BREATH.radiusIn - BREATH.radiusOut;
  if (breathing.phase === 'in') {
    const progress = breathing.phaseElapsed / BREATH.inSeconds;
    const eased = progress * progress * (3 - 2 * progress);
    return BREATH.radiusOut + span * eased;
  }
  if (breathing.phase === 'hold-in') return BREATH.radiusIn;
  if (breathing.phase === 'out') {
    const progress = breathing.phaseElapsed / BREATH.outSeconds;
    const eased = progress * progress * (3 - 2 * progress);
    return BREATH.radiusIn - span * eased;
  }
  return BREATH.radiusOut;
}

/** The words the cue shows right now: what to do, in the moment. */
export function breathWords(breathing) {
  if (!breathing.started) return '';
  if (breathing.finished) return 'goodnight';
  if (breathing.phase === 'in') return 'breathe in…';
  if (breathing.phase === 'hold-in') return 'hold…';
  if (breathing.phase === 'out') return 'breathe out…';
  return 'rest…';
}

/** Which breath the cue is on, 1-based, for the row of small dots under the circle. */
export function breathNumber(breathing) {
  if (!breathing.started) return 0;
  return Math.min(BREATH.breaths, breathing.breathsDone + 1);
}
