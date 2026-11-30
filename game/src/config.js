// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
// The palette is deliberately low-contrast and calm: deep indigo and navy, a soft gold moon,
// muted lavender stars. Nothing bright, nothing that flashes.

export const FIELD = { width: 1280, height: 720, centreX: 640, centreY: 372 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The three moon-phase rings, inner to outer. Each ring turns on its own and settles when its
 * gold crescent meets its star. `radius` is where the ring sits, `snap` how close (degrees) the
 * crescent must be to the star before it eases itself into place. */
export const RINGS = [
  { radius: 108, width: 30, snap: 5, settleSeconds: 0.9 },
  { radius: 172, width: 30, snap: 5, settleSeconds: 0.9 },
  { radius: 236, width: 30, snap: 5, settleSeconds: 0.9 },
];

/** How fast a dragged ring follows the pointer, and how fast the arrow keys turn a ring. */
export const TURN = {
  dragFollow: 7.0,
  keyDegreesPerSecond: 42,
  /** A ring never turns faster than this, even when the pointer jumps: the pace stays gentle. */
  maxDegreesPerSecond: 90,
};

/** How close, in degrees, a crescent must be to its star to count as aligned. */
export const ALIGN_TOLERANCE = 6;

/** The room dims as rings settle: each settled ring adds this much of the way to night. */
export const DIM = {
  perSettledRing: 0.3,
  /** A ring that is close but not settled yet contributes part of its share. */
  nearShare: 0.12,
  nearDegrees: 24,
  /** How fast the dim level chases its target (per second): slow, so light never jumps. */
  easePerSecond: 0.22,
  /** The deepest the room ever gets while the puzzle is still open. */
  maxWhilePlaying: 0.86,
};

/** The closing breathing cue: three slow breaths, then goodnight. */
export const BREATH = {
  breaths: 3,
  inSeconds: 4,
  outSeconds: 6,
  holdSeconds: 0.8,
  /** The circle's radius at a full breath in, and at a full breath out. */
  radiusIn: 150,
  radiusOut: 62,
};

/** The hum: two soft low oscillators whose gain fades as the room dims. */
export const HUM = {
  frequencies: [110, 164.81],
  baseGain: 0.045,
  /** Gain left when the room is at its dimmest: a whisper, never silence mid-session. */
  floorGain: 0.008,
  /** A settled ring plays one soft tone, this quiet, so it never startles. */
  settleGain: 0.03,
  settleFrequency: 523.25,
  settleSeconds: 1.6,
};

export const PALETTE = {
  skyTop: '#232a4d',
  skyBottom: '#0c0f24',
  star: '#b9b3dd',
  ringTrack: '#3a4066',
  ringTrackSettled: '#6d6390',
  crescent: '#e8c97a',
  crescentGlow: 'rgba(232, 201, 122, 0.35)',
  starMark: '#f4e3ae',
  moon: '#ecd28f',
  moonShadow: '#c9a95e',
  text: '#e6e2f2',
  muted: '#a9a3c4',
  faint: '#7d779e',
  dimVeil: 'rgba(4, 5, 16, 1)',
  breathCircle: '#cbb8e8',
  goodnight: '#ecd28f',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';
