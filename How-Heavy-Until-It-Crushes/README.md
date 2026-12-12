# How Heavy Until It Crushes?

![preview](preview.png)

A 3D mass ladder from a feather to a black hole. Things land on a digital scale, then on the floor, then the camera moves out to space: the Moon hits Earth, Earth falls into the Sun, and a black hole swallows the Sun. Three.js, no other libraries. It plays as a 64-second loop.

| What lands | Mass | What happens |
|---|---|---|
| Feather | under 1 g | the scale barely moves |
| Apple | ~200 g | the scale reads 0.2 |
| Bowling ball | ~7 kg | the scale flinches and reads 7.3 |
| Car | ~1,500 kg | the scale is crushed and shows Err |
| Elephant | ~6,000 kg | the floor cracks |
| Blue whale | ~150,000 kg | it leaves a crater |
| The Moon | 7.3 × 10²² kg | Earth's surface turns molten |
| The Sun | 2 × 10³⁰ kg | Earth vaporises |
| Black hole | ~4 million Suns, 8.5 × 10³⁶ kg | the Sun is pulled apart and swallowed |

## How it works

- **Every frame is a function of time.** `render(t)` works out the stage, the mass, every object's position and the camera from `t` alone, so the loop is seamless.
- **A counter across 40 orders of magnitude.** `massAt()` interpolates `log10` of the mass, not the mass itself, so the count climbs steadily through every power of ten. `fmtMass()` switches from grams to kilograms to scientific notation with superscript digits.
- **A live scale display.** The scale's screen is a small canvas texture, redrawn only when the reading changes; after the car lands it shows a cracked "Err".
- **The crater.** The floor is a 140 × 140 grid. During the whale stage each vertex is pushed down in a bowl shape with a raised rim, `(1 - r²)` inside and a Gaussian ridge at the edge.
- **Cracks.** Branching random-walk lines drawn on a canvas, used for the cracked floor, the broken scale screen and Earth's glowing lava.
- **The black hole.** A black sphere, a tilted, spinning accretion disk textured with a hot-to-cool gradient, and a bright photon ring. The Sun stretches as it falls in, and a spiral of glowing particles feeds the disk.
- **Particles without state.** Dust, glass, rocks and sparks follow closed-form projectile paths from the moment of impact, so any frame can be drawn on its own.

Click to restart.

## Run

ES modules need a web server, so from this folder run:

```
npx serve .
```

or `python3 -m http.server`, then open the address it prints.

## Files

```
How-Heavy-Until-It-Crushes/
├── index.html
├── style.css
├── script.js
└── preview.png
```
