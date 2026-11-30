// The puzzle itself: three concentric moon-phase rings around one still moon. Each ring has
// a gold crescent that turns with it and a fixed star that marks where the crescent belongs.
// A ring is settled when its crescent rests on its star; the session is done when all three
// have settled. Nothing here knows about drawing, sound or the dimming: it only turns rings
// and answers how aligned they are.

import { ALIGN_TOLERANCE, DIM, RINGS } from './config.js';

/** A small deterministic generator (mulberry32) so one seed always lays out the same night. */
export function createSeededRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** Keep an angle inside (-180, 180]. */
export function wrapAngle(degrees) {
  let angle = degrees % 360;
  if (angle <= -180) angle += 360;
  else if (angle > 180) angle -= 360;
  return angle;
}

/** The shortest signed turn, in degrees, from `from` to `to`. */
export function angleDifference(from, to) {
  return wrapAngle(to - from);
}

/**
 * A fresh puzzle from a seed: each ring's star sits at a fixed angle and its crescent starts
 * somewhere else, at least 70 degrees away, so every ring needs a real turn to settle.
 */
export function createPuzzle(random) {
  const rings = RINGS.map((spec, index) => {
    const starAngle = random() * 360 - 180;
    let start = starAngle + 70 + random() * 220;
    if (start > 180) start -= 360;
    return {
      index,
      radius: spec.radius,
      width: spec.width,
      starAngle,
      angle: wrapAngle(start),
      settled: false,
      settleTime: 0,
      /** How far this ring has been turned, in total, since the session began. */
      turnedDegrees: 0,
    };
  });
  return { rings, settledCount: 0, complete: false, completeTime: 0 };
}

/** How far a ring's crescent still is from its star, in degrees (0 when it rests on it). */
export function ringGap(ring) {
  return Math.abs(angleDifference(ring.angle, ring.starAngle));
}

/** A ring counts as aligned when its crescent is within tolerance of its star. */
export function ringAligned(ring) {
  return ringGap(ring) <= ALIGN_TOLERANCE;
}

/**
 * Turn a ring by `degrees` (positive is clockwise). A ring within its snap window eases
 * itself onto its star instead of overshooting it. The pace cap lives in the input, which
 * carries over what it holds back; this function turns exactly what it is asked. Returns
 * true when this turn settles a ring that was not settled.
 */
export function turnRing(puzzle, index, degrees) {
  const ring = puzzle.rings[index];
  if (!ring || ring.settled) return false;
  ring.angle = wrapAngle(ring.angle + degrees);
  ring.turnedDegrees += Math.abs(degrees);
  if (ringGap(ring) <= RINGS[index].snap) {
    ring.angle = ring.starAngle;
    ring.settled = true;
    ring.settleTime = 0;
    puzzle.settledCount += 1;
    if (puzzle.settledCount === puzzle.rings.length) {
      puzzle.complete = true;
      puzzle.completeTime = 0;
    }
    return true;
  }
  return false;
}

/**
 * Advance the puzzle by one fixed step: settled rings count up their settling time (the
 * renderer uses it to bloom the ring in gently), and a completed puzzle counts up the short
 * pause before the breathing cue begins.
 */
export function stepPuzzle(puzzle, dt) {
  for (const ring of puzzle.rings) {
    if (ring.settled) ring.settleTime += dt;
  }
  if (puzzle.complete) puzzle.completeTime += dt;
}

/** How much of the room's dimming this puzzle has earned, 0 (bright) to 1 (night). */
export function dimTarget(puzzle) {
  let target = 0;
  for (const ring of puzzle.rings) {
    if (ring.settled) target += DIM.perSettledRing;
    else if (ringGap(ring) <= DIM.nearDegrees) target += DIM.nearShare * (1 - ringGap(ring) / DIM.nearDegrees);
  }
  return Math.min(DIM.maxWhilePlaying, target);
}

/** The ring whose track a point (x, y) in field coordinates is nearest, or -1 when none. */
export function ringAtPoint(puzzle, x, y, centreX, centreY) {
  const dx = x - centreX;
  const dy = y - centreY;
  const distance = Math.hypot(dx, dy);
  let best = -1;
  let bestGap = Infinity;
  for (const ring of puzzle.rings) {
    const gap = Math.abs(distance - ring.radius);
    if (gap < ring.width && gap < bestGap) {
      bestGap = gap;
      best = ring.index;
    }
  }
  return best;
}

/** The pointer angle, in degrees, of a point around the centre: 0 is up, clockwise positive. */
export function pointerAngle(x, y, centreX, centreY) {
  return (Math.atan2(x - centreX, -(y - centreY)) * 180) / Math.PI;
}
