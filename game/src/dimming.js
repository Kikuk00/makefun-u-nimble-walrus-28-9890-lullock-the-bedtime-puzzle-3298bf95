// The dimming: one number, 0 (the room as it opens) to 1 (night), that chases the target the
// puzzle has earned. It moves slowly on purpose — light never jumps in a bedtime game — and
// the breathing cue takes it the last stretch to full night on its own schedule.

import { BREATH, DIM } from './config.js';

/** A fresh dimming: bright, with no target earned yet. */
export function createDimming() {
  return { level: 0, target: 0 };
}

/**
 * Advance the dimming one fixed step toward the target the puzzle earned. The ease rate is
 * deliberately slow (see DIM.easePerSecond) so the room darkens the way evening does.
 */
export function stepDimming(dimming, target, dt) {
  dimming.target = target;
  const rate = DIM.easePerSecond * dt;
  if (dimming.level < target) dimming.level = Math.min(target, dimming.level + rate);
  else if (dimming.level > target) dimming.level = Math.max(target, dimming.level - rate);
  return dimming.level;
}

/** How dark the veil over the scene is, as an opacity from 0 to 1. */
export function veilOpacity(dimming) {
  return dimming.level * 0.75;
}

/** How bright the stars stay: they fade a little with the room, never vanish. */
export function starBrightness(dimming) {
  return 1 - dimming.level * 0.55;
}

/** The breathing cue deepens the room past what the puzzle earned, toward full night. */
export function breathingDimTarget(breathingElapsed) {
  const breathSeconds = BREATH.inSeconds + BREATH.holdSeconds + BREATH.outSeconds + BREATH.holdSeconds;
  const total = BREATH.breaths * breathSeconds;
  const progress = Math.min(1, breathingElapsed / total);
  return DIM.maxWhilePlaying + (1 - DIM.maxWhilePlaying) * progress;
}
