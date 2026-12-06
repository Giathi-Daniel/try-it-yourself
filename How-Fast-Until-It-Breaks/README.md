# How Fast Until It Breaks?

![preview](preview.png)

A 3D speed ladder in the browser: eight things break, each at a real speed, from an egg at 11 km/h to a meteor at 69,000 km/h. Three.js, no other libraries. It plays as a 62-second loop.

| What breaks | Speed | Where the number comes from |
|---|---|---|
| Egg | ~11 km/h | a drop from knee height (0.5 m) |
| Phone screen | ~16 km/h | a fall from pocket height (1 m) |
| Watermelon | ~40 km/h | a drop of about 6 m, two floors |
| Car | 64 km/h | the frontal crash-test speed |
| Brick wall | ~320 km/h | wind in an EF4 tornado |
| Window | 1,235 km/h | the speed of sound; sonic booms can shatter glass |
| Space station window | ~28,000 km/h | a tiny paint flake chipped the ISS Cupola in 2016 |
| Meteor | ~69,000 km/h | Chelyabinsk, 2013: it entered at about 19 km/s and exploded in the air |

## How it works

- **Every frame is a function of time.** `render(t)` works out the stage, the speed and every piece's position from `t` alone, so the loop is seamless and any frame can be drawn on its own.
- **Slow motion on impact.** `slowmo(u, hit)` runs time at 30% for 1.2 seconds after each hit, then catches up.
- **Breaking without a physics engine.** `Burst` gives every fragment a start point, a velocity and a spin. Its position is a projectile formula until it lands, then it slides to a stop. Gravity is switched off in space.
- **Cracks.** `cracks()` draws branching cracks on a canvas: random-walk arms that split, plus rings around the impact point.
- **The car crumples.** Vertices in the front 0.95 units of the car are pushed back and wrinkled, more the closer they are to the bumper.
- **The window.** The pane is cut into jittered triangles from the start, so when the boom hits, the same pieces fly apart.
- **Earth's glow.** A small shader brightens the atmosphere only at the edge of the planet, where you look through the most air.

Click to restart.

## Run

ES modules need a web server, so from this folder run:

```
npx serve .
```

or `python3 -m http.server`, then open the address it prints.

## Files

```
How-Fast-Until-It-Breaks/
├── index.html
├── style.css
├── script.js
└── preview.png
```
