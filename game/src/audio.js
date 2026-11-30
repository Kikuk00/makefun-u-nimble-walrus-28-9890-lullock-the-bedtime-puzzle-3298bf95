// The sound: one soft hum, made from oscillators, never from a file. It starts only after
// the player first touches the game (a browser needs a gesture for sound), and its volume
// follows the dimming: as the room darkens, the hum quiets to a whisper. A ring settling
// plays one soft high tone, quiet enough never to startle.

import { HUM } from './config.js';

/** A fresh hum: silent, not started, no audio context yet. */
export function createHum() {
  return { context: null, gain: null, oscillators: [], started: false, settleTimer: 0 };
}

/**
 * Start the hum, on a player gesture. Calling it again does nothing: there is only ever one
 * hum, and it is built once.
 */
export function startHum(hum) {
  if (hum.started) return;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const context = new AudioContext();
    const gain = context.createGain();
    gain.gain.value = 0;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.connect(gain);
    gain.connect(context.destination);
    hum.oscillators = HUM.frequencies.map((frequency) => {
      const oscillator = context.createOscillator();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      oscillator.connect(filter);
      oscillator.start();
      return oscillator;
    });
    hum.context = context;
    hum.gain = gain;
    hum.started = true;
  } catch {
    // Sound is a kindness, not a requirement: a browser without audio still plays in silence.
    hum.started = false;
  }
}

/**
 * Set the hum's volume from the dimming: full at the bright opening, a whisper at night.
 * The change is ramped over a second so the volume never steps.
 */
export function setHumLevel(hum, dimLevel) {
  if (!hum.started || !hum.context || !hum.gain) return;
  const target = HUM.baseGain + (HUM.floorGain - HUM.baseGain) * dimLevel;
  try {
    hum.gain.gain.setTargetAtTime(target, hum.context.currentTime, 0.8);
  } catch {
    // The context may have closed with the tab: silence is fine.
  }
}

/** Play the soft settling tone once, at the moment a ring rests on its star. */
export function playSettleTone(hum) {
  if (!hum.started || !hum.context) return;
  try {
    const context = hum.context;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.value = HUM.settleFrequency;
    gain.gain.setValueAtTime(0, context.currentTime);
    gain.gain.linearRampToValueAtTime(HUM.settleGain, context.currentTime + 0.15);
    gain.gain.linearRampToValueAtTime(0, context.currentTime + HUM.settleSeconds);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + HUM.settleSeconds + 0.1);
  } catch {
    // A missed tone costs nothing.
  }
}

/** Stop the hum altogether (the session has ended on goodnight). */
export function stopHum(hum) {
  if (!hum.started || !hum.context) return;
  try {
    setHumLevel(hum, 1);
    for (const oscillator of hum.oscillators) oscillator.stop(hum.context.currentTime + 2);
    hum.context.close();
  } catch {
    // Already gone.
  }
  hum.started = false;
}
