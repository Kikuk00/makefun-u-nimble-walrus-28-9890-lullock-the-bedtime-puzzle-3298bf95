// Input: the mouse and the keyboard, both slow on purpose. A drag turns the ring under the
// pointer; keys 1, 2 and 3 (or Tab) choose a ring and the arrow keys turn it. Nothing here
// moves a ring by itself: it only reports what the player asked for, and the loop applies it.

import { FIELD, TURN } from './config.js';
import { pointerAngle, ringAtPoint } from './rings.js';

export const ACTION_START_SOUND = 1 << 0;

/** Read the pointer's position in the canvas's logical field coordinates. */
function fieldPoint(event, canvas) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = FIELD.width / rect.width;
  const scaleY = FIELD.height / rect.height;
  return {
    x: (event.clientX - rect.left) * scaleX,
    y: (event.clientY - rect.top) * scaleY,
  };
}

/**
 * Listen on `canvas` and the window. The caller reads the frame's input with `takeTurn()` (how
 * far the selected ring should turn, in degrees, this frame) and `takeSelected()` (which ring
 * the player chose), and `takeActions()` for one-off gestures like starting the sound.
 */
export function createInput(canvas) {
  let selectedRing = -1;
  let dragging = false;
  let dragRing = -1;
  let lastPointerAngle = 0;
  let pendingTurn = 0;
  let pendingKeys = 0;
  let actions = 0;
  const keysHeld = new Set();

  function pressRing(index) {
    selectedRing = index;
    actions |= ACTION_START_SOUND;
  }

  canvas.addEventListener('pointerdown', (event) => {
    const point = fieldPoint(event, canvas);
    const ring = ringAtPoint(currentPuzzle, point.x, point.y, FIELD.centreX, FIELD.centreY);
    if (ring < 0) return;
    pressRing(ring);
    dragging = true;
    dragRing = ring;
    lastPointerAngle = pointerAngle(point.x, point.y, FIELD.centreX, FIELD.centreY);
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!dragging || dragRing < 0) return;
    const point = fieldPoint(event, canvas);
    const angle = pointerAngle(point.x, point.y, FIELD.centreX, FIELD.centreY);
    let delta = angle - lastPointerAngle;
    if (delta > 180) delta -= 360;
    else if (delta < -180) delta += 360;
    // A drag turns its own ring, even if another ring was chosen with the keys meanwhile.
    pendingTurn += delta;
    pendingKeys = dragRing;
    lastPointerAngle = angle;
  });

  function endDrag() {
    dragging = false;
    dragRing = -1;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    if (event.key === '1' || event.key === '2' || event.key === '3') {
      pressRing(Number(event.key) - 1);
      event.preventDefault();
    } else if (event.key === 'Tab') {
      pressRing(selectedRing < 0 ? 0 : (selectedRing + 1) % 3);
      event.preventDefault();
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      if (selectedRing < 0) pressRing(0);
      keysHeld.add(event.key);
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    keysHeld.delete(event.key);
  });
  window.addEventListener('blur', () => keysHeld.clear());

  // The puzzle the input reads against: set once by the loop, so pointer hits test the live rings.
  let currentPuzzle = null;

  return {
    setPuzzle(puzzle) {
      currentPuzzle = puzzle;
    },
    /** The ring the player chose most recently, or -1 when none yet. */
    get selectedRing() {
      return selectedRing;
    },
    /** One-off gestures since the last call, as a bitmask. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /**
     * How far, in degrees, the ring should turn this frame, and which ring: a drag's turn
     * first, then the arrow keys' slow turn of the chosen ring. A turn is capped per frame
     * so the piece never spins fast, and what the cap holds back carries over to the next
     * frame instead of being lost: a quick drag still arrives, just at a gentle pace.
     */
    takeTurn(dt) {
      const cap = TURN.maxDegreesPerSecond * dt;
      if (pendingTurn !== 0) {
        const turn = Math.max(-cap, Math.min(cap, pendingTurn));
        pendingTurn -= turn;
        const ring = pendingKeys;
        pendingKeys = pendingTurn === 0 ? -1 : pendingKeys;
        return { ring, turn };
      }
      if (selectedRing >= 0 && (keysHeld.has('ArrowLeft') || keysHeld.has('ArrowRight'))) {
        const direction = keysHeld.has('ArrowRight') ? 1 : -1;
        return { ring: selectedRing, turn: direction * TURN.keyDegreesPerSecond * dt };
      }
      return { ring: -1, turn: 0 };
    },
  };
}
