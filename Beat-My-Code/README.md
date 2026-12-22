# Can You Beat My Code?

A pause-the-video timing challenge made entirely with code. A beam fires from the centre, and you have to stop it at the exact moment every ring's gap lines up so the beam hits the star. Five levels, each faster, with more rings and a smaller window.

![preview](preview.png)

## Play

Press **Space** or click to stop and see if you won. Press again to keep going. The video version never shows the answer, only the question.

| Episode | Page | Goal |
|---|---|---|
| 01 Three Rings | `index.html` | Stop when every gap lines up and the beam hits the star |
| 02 Perfect Shot | `perfect-shot.html` | Stop when the ball is inside the hoop. Some shots rim out, and Level 4 needs both balls in at once |
| 03 Sword Gap | `sword-gap.html` | Stop when the sword fits its glowing outline: swinging, spinning, sliding, two at once, then thrown |
| 04 Match the Sketch | `match-the-sketch.html` | Stop when the animal lands exactly on its pencil sketch: same place, same size, same legs |

## How it's built

`engine.js` is a reusable challenge engine: the hook, the five level timeline, the HUD, the win and miss messages and the playable controls. A challenge only provides two functions:

```js
defineChallenge({ draw, check });
```

- `draw(level, t, result)` renders the scene for a level at time `t`
- `check(level, t)` returns `'win'`, `'close'` or `null`
- `hook` and `hint` are the two lines of instructions

`three-rings.js` is the first challenge. Each ring spins a whole number of turns per period, so every gap points straight up at the same instant:

```js
function ringAngles(level, t) {
  const L = LEVELS[level];
  const w = (Math.PI * 2) / L.period;
  return L.turns.map((k) => k * w * (t - L.first));
}
```

`winFrames()` scans every 60 fps frame of the video and lists the winning ones, so every level is guaranteed to be beatable on a real frame:

| Level | Chances | Window |
|---|---|---|
| 1 Easy | 3 | 15 frames |
| 2 Normal | 3 | 7 frames |
| 3 Hard | 2 | 5 frames |
| 4 Expert | 2 | 3 frames |
| 5 Extreme | 2 | 2 frames |

Perfect Shot aims every shot so the ball passes the middle of the net at an exact moment. Rim-outs aim at the front of the rim instead, so they can never be won.

## Try it yourself

- Change `turns`, `period` and `gap` in `LEVELS` to design your own levels
- Make a new challenge file with its own `draw` and `check`, and swap it into `index.html`
