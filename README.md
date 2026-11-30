[![make.fun](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/Kikuk00/makefun-u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/Kikuk00/makefun-u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
# Lullock — a bedtime puzzle

One slow rotating puzzle that dims you to sleep. Three moon-phase rings turn around a
still moon; drag a ring (or press `1` `2` `3` to choose one, then `←` `→` to turn it)
until each gold crescent rests on its star. As the moons settle, the room gradually dims
and the soft hum quiets. When all three rest, a short breathing cue closes the session —
three slow breaths, then goodnight.

There is no score, no timer, no fail state and no fast action: the whole point is a calm
wind down for an adult who plays to switch off.

## How to open it

Serve `game/` with any static server and open `index.html` in desktop Chrome. No install,
no network: every file the game loads sits under `game/`, and the hum is generated with
WebAudio, not loaded from a file.

```sh
node serve.ts
# then open http://localhost:8080
```

## The session

1. **Turn** — the puzzle opens bright, the three rings out of alignment.
2. **Dim** — each settled moon darkens the room a little more and quiets the hum.
3. **Breathe** — three slow breaths (about 4 seconds in, 6 out), then goodnight.

## Files

- `game/src/config.js` — every tuning number and colour
- `game/src/rings.js` — the puzzle: rings, turning, alignment
- `game/src/dimming.js` — the slow fall from bright to night
- `game/src/breathing.js` — the closing breathing cue
- `game/src/audio.js` — the generated hum, quieting as the room dims
- `game/src/render.js` — the painting: sky, moon, rings, breathing circle
- `game/src/input.js` — mouse drag and keyboard turning
- `game/src/shots.js` — the three screenshot scenes, staged from the real rules
- `game/src/main.js` — boot and the one loop
