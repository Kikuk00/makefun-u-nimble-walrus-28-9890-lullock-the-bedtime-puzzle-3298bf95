// The painting: one canvas, one calm night. A gradient sky with faint stars, a soft gold moon
// at the centre, three rings turning around it, and a slow veil that darkens the scene as the
// puzzle settles. The breathing cue is its own quiet screen. Nothing here changes the puzzle:
// it only draws what the state already says.

import { BREATH, FIELD, FONT, FONT_UI, PALETTE, RINGS } from './config.js';
import { breathNumber, breathRadius, breathWords } from './breathing.js';
import { starBrightness, veilOpacity } from './dimming.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATH = 'breath';
export const SCREEN_DONE = 'done';

/** A point on a ring at `angleDegrees` (0 is up, clockwise positive), in field coordinates. */
function pointOnRing(angleDegrees, radius) {
  const radians = (angleDegrees * Math.PI) / 180;
  return {
    x: FIELD.centreX + radius * Math.sin(radians),
    y: FIELD.centreY - radius * Math.cos(radians),
  };
}

/** A small four-point star, the fixed mark each crescent must meet. */
function drawStarMark(context, x, y, size, colour) {
  context.save();
  context.translate(x, y);
  context.fillStyle = colour;
  context.beginPath();
  context.moveTo(0, -size);
  context.quadraticCurveTo(0, 0, size, 0);
  context.quadraticCurveTo(0, 0, 0, size);
  context.quadraticCurveTo(0, 0, -size, 0);
  context.quadraticCurveTo(0, 0, 0, -size);
  context.fill();
  context.restore();
}

/** A crescent moon: a gold disc with a darker disc overlapping it, so it reads as a moon. */
function drawMoon(context, x, y, radius, glow) {
  context.save();
  if (glow > 0) {
    const halo = context.createRadialGradient(x, y, radius * 0.4, x, y, radius * 2.6);
    halo.addColorStop(0, `rgba(236, 210, 143, ${0.22 * glow})`);
    halo.addColorStop(1, 'rgba(236, 210, 143, 0)');
    context.fillStyle = halo;
    context.beginPath();
    context.arc(x, y, radius * 2.6, 0, Math.PI * 2);
    context.fill();
  }
  context.fillStyle = PALETTE.moon;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = PALETTE.moonShadow;
  context.globalAlpha = 0.35;
  context.beginPath();
  context.arc(x - radius * 0.34, y - radius * 0.2, radius * 0.78, 0, Math.PI * 2);
  context.fill();
  context.globalAlpha = 1;
  context.fillStyle = 'rgba(201, 169, 94, 0.5)';
  context.beginPath();
  context.arc(x + radius * 0.3, y + radius * 0.28, radius * 0.12, 0, Math.PI * 2);
  context.arc(x - radius * 0.1, y + radius * 0.42, radius * 0.08, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  let stars = [];

  /** Match the canvas's backing store to its on-screen size, so the painting stays crisp. */
  function resize() {
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
  }
  window.addEventListener('resize', resize);
  resize();

  /** Lay out the night sky once, from the seed: faint stars that never move. */
  function seedStars(random) {
    stars = [];
    for (let index = 0; index < 90; index += 1) {
      stars.push({
        x: random() * FIELD.width,
        y: random() * FIELD.height,
        radius: 0.8 + random() * 1.6,
        phase: random() * Math.PI * 2,
        speed: 0.25 + random() * 0.5,
      });
    }
  }

  function drawSky(time, dimming) {
    const sky = context.createLinearGradient(0, 0, 0, FIELD.height);
    sky.addColorStop(0, PALETTE.skyTop);
    sky.addColorStop(1, PALETTE.skyBottom);
    context.fillStyle = sky;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    const brightness = starBrightness(dimming);
    for (const star of stars) {
      const twinkle = 0.55 + 0.45 * Math.sin(time * star.speed + star.phase);
      context.globalAlpha = brightness * twinkle * 0.8;
      context.fillStyle = PALETTE.star;
      context.beginPath();
      context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawRings(puzzle, selectedRing, time) {
    for (const ring of puzzle.rings) {
      const spec = RINGS[ring.index];
      const isSelected = ring.index === selectedRing;
      // The track: a quiet circle, brighter once the ring has settled.
      context.save();
      context.lineWidth = ring.width;
      context.strokeStyle = ring.settled ? PALETTE.ringTrackSettled : PALETTE.ringTrack;
      context.globalAlpha = isSelected ? 1 : 0.75;
      context.beginPath();
      context.arc(FIELD.centreX, FIELD.centreY, ring.radius, 0, Math.PI * 2);
      context.stroke();
      context.restore();

      // The fixed star the crescent must meet.
      const star = pointOnRing(ring.starAngle, ring.radius);
      drawStarMark(context, star.x, star.y, 11, PALETTE.starMark);

      // The gold crescent arc that turns with the ring: a soft band of moonlight.
      const arcHalf = 26;
      const from = ((ring.angle - arcHalf) * Math.PI) / 180;
      const to = ((ring.angle + arcHalf) * Math.PI) / 180;
      context.save();
      context.lineWidth = ring.width - 6;
      context.strokeStyle = PALETTE.crescent;
      context.lineCap = 'round';
      context.shadowColor = PALETTE.crescentGlow;
      context.shadowBlur = ring.settled ? 26 : 12;
      context.beginPath();
      // Canvas arcs run from the positive x-axis; convert from "0 is up, clockwise" by
      // rotating the frame -90 degrees.
      context.arc(FIELD.centreX, FIELD.centreY, ring.radius, from - Math.PI / 2, to - Math.PI / 2);
      context.stroke();
      context.restore();

      // A small gold dot at the crescent's exact centre, so the player can aim it.
      const centre = pointOnRing(ring.angle, ring.radius);
      context.save();
      context.fillStyle = PALETTE.crescent;
      context.beginPath();
      context.arc(centre.x, centre.y, 5, 0, Math.PI * 2);
      context.fill();
      context.restore();

      // A settled ring blooms gently: its glow grows over its first second at rest.
      if (ring.settled) {
        const bloom = Math.min(1, ring.settleTime / spec.settleSeconds);
        context.save();
        context.globalAlpha = 0.22 * bloom;
        context.lineWidth = ring.width + 10;
        context.strokeStyle = PALETTE.crescent;
        context.beginPath();
        context.arc(FIELD.centreX, FIELD.centreY, ring.radius, 0, Math.PI * 2);
        context.stroke();
        context.restore();
        // A small "resting" tick beside the star, once the bloom has finished.
        if (bloom >= 1) {
          context.save();
          context.strokeStyle = PALETTE.crescent;
          context.lineWidth = 3;
          context.lineCap = 'round';
          const tick = pointOnRing(ring.starAngle, ring.radius + 26);
          context.beginPath();
          context.moveTo(tick.x - 6, tick.y);
          context.lineTo(tick.x - 1, tick.y + 5);
          context.lineTo(tick.x + 7, tick.y - 5);
          context.stroke();
          context.restore();
        }
      }
      void time;
    }
  }

  function drawVeil(dimming) {
    const opacity = veilOpacity(dimming);
    if (opacity <= 0) return;
    context.save();
    context.globalAlpha = opacity;
    context.fillStyle = PALETTE.dimVeil;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.restore();
  }

  function drawTitleText() {
    context.save();
    context.textAlign = 'center';
    context.fillStyle = PALETTE.text;
    context.font = `64px ${FONT}`;
    context.fillText('Lullock', FIELD.centreX, 78);
    context.fillStyle = PALETTE.muted;
    context.font = `21px ${FONT_UI}`;
    context.fillText('a bedtime puzzle · turn the moons until they rest', FIELD.centreX, 112);
    context.restore();
  }

  function drawHint(selectedRing, puzzle) {
    context.save();
    context.textAlign = 'center';
    context.fillStyle = PALETTE.muted;
    context.font = `19px ${FONT_UI}`;
    const ringWord = selectedRing >= 0 ? `ring ${selectedRing + 1} chosen · ` : '';
    context.fillText(`${ringWord}drag a ring to turn it · keys 1 2 3 choose a ring · ← → turn it`, FIELD.centreX, 692);
    context.fillStyle = PALETTE.faint;
    context.font = `16px ${FONT_UI}`;
    const settled = puzzle.settledCount;
    const line =
      settled === 0
        ? 'the room dims as each moon settles — there is no hurry, no score, no timer'
        : settled < 3
          ? `${settled} moon${settled === 1 ? '' : 's'} resting · the room is dimming, gently`
          : 'all three moons resting';
    context.fillText(line, FIELD.centreX, 664);
    context.restore();
  }

  function drawSettledDots(puzzle) {
    context.save();
    for (let index = 0; index < puzzle.rings.length; index += 1) {
      const x = FIELD.width - 96 + index * 30;
      const y = 40;
      context.beginPath();
      context.arc(x, y, 8, 0, Math.PI * 2);
      if (puzzle.rings[index].settled) {
        context.fillStyle = PALETTE.crescent;
        context.fill();
      } else {
        context.strokeStyle = PALETTE.faint;
        context.lineWidth = 2;
        context.stroke();
      }
    }
    context.fillStyle = PALETTE.faint;
    context.font = `15px ${FONT_UI}`;
    context.textAlign = 'right';
    context.fillText('moons at rest', FIELD.width - 126, 45);
    context.restore();
  }

  function drawBreathing(breathing, dimming) {
    // The night at its deepest: the sky is nearly gone, the circle is the only light.
    context.save();
    context.fillStyle = PALETTE.skyBottom;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.globalAlpha = 1 - dimming.level * 0.35;
    for (const star of stars) {
      context.globalAlpha = (1 - dimming.level * 0.6) * 0.5;
      context.fillStyle = PALETTE.star;
      context.beginPath();
      context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
    context.restore();

    const radius = breathRadius(breathing);
    const words = breathWords(breathing);
    context.save();
    context.textAlign = 'center';
    if (breathing.finished) {
      drawMoon(context, FIELD.centreX, 250, 46, 0.5);
      context.fillStyle = PALETTE.goodnight;
      context.font = `72px ${FONT}`;
      context.fillText('goodnight', FIELD.centreX, 420);
      context.fillStyle = PALETTE.muted;
      context.font = `20px ${FONT_UI}`;
      context.fillText('sleep well — the moons are resting', FIELD.centreX, 462);
    } else {
      // The breathing circle: a soft ring that grows and shrinks with the breath.
      const glow = context.createRadialGradient(FIELD.centreX, FIELD.centreY, radius * 0.4, FIELD.centreX, FIELD.centreY, radius * 1.4);
      glow.addColorStop(0, 'rgba(203, 184, 232, 0.16)');
      glow.addColorStop(1, 'rgba(203, 184, 232, 0)');
      context.fillStyle = glow;
      context.beginPath();
      context.arc(FIELD.centreX, FIELD.centreY, radius * 1.4, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = PALETTE.breathCircle;
      context.globalAlpha = 0.85;
      context.lineWidth = 3;
      context.beginPath();
      context.arc(FIELD.centreX, FIELD.centreY, radius, 0, Math.PI * 2);
      context.stroke();
      context.globalAlpha = 1;
      context.fillStyle = PALETTE.text;
      context.font = `44px ${FONT}`;
      context.fillText(words, FIELD.centreX, FIELD.centreY + 16);
      // One small dot per breath: filled as each breath finishes.
      const total = BREATH.breaths;
      const done = breathing.breathsDone;
      const current = breathNumber(breathing);
      for (let index = 0; index < total; index += 1) {
        const x = FIELD.centreX + (index - (total - 1) / 2) * 34;
        const y = FIELD.centreY + 210;
        context.beginPath();
        context.arc(x, y, 7, 0, Math.PI * 2);
        if (index < done || (index === current - 1 && breathing.phase === 'out')) {
          context.fillStyle = PALETTE.crescent;
          context.fill();
        } else {
          context.strokeStyle = PALETTE.faint;
          context.lineWidth = 2;
          context.stroke();
        }
      }
      context.fillStyle = PALETTE.muted;
      context.font = `19px ${FONT_UI}`;
      context.fillText(`breath ${current} of ${total} · slow, in and out`, FIELD.centreX, FIELD.centreY + 252);
    }
    context.restore();
  }

  /** Paint the whole scene for the current state. `state` carries puzzle, dimming, breathing. */
  function draw(state, screen, time) {
    resize();
    const { puzzle, dimming, breathing, selectedRing } = state;
    context.save();
    const scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    const offsetX = (canvas.width - FIELD.width * scale) / 2;
    const offsetY = (canvas.height - FIELD.height * scale) / 2;
    context.setTransform(scale, 0, 0, scale, offsetX, offsetY);

    if (screen === SCREEN_BREATH || screen === SCREEN_DONE) {
      drawBreathing(breathing, dimming);
      context.restore();
      return;
    }

    drawSky(time, dimming);
    // The moon sits still at the centre while the rings turn around it.
    const moonGlow = 1 - dimming.level * 0.5;
    drawMoon(context, FIELD.centreX, FIELD.centreY, 52, moonGlow);
    drawRings(puzzle, selectedRing, time);
    drawVeil(dimming);
    if (screen === SCREEN_TITLE) drawTitleText();
    else drawSettledDots(puzzle);
    drawHint(selectedRing, puzzle);
    context.restore();
  }

  return { draw, seedStars };
}
