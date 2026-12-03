# Fibonacci Sunflower

![preview](preview.png)

1,500 seeds, each turned by the same angle from the one before. At the golden angle (137.508°) they pack perfectly, like a real sunflower head. Nudge the angle by a fraction of a degree and the pattern breaks into spokes. Plain JavaScript and Canvas, no libraries.

## How it works

- **One rule.** Seed `i` sits at angle `i * turn` and distance `spacing * Math.sqrt(i)`. The square root gives every seed the same amount of area, so the disc fills evenly.
- **The golden angle.** `180 * (3 - Math.sqrt(5))` is 360° divided by the golden ratio squared, about 137.508°. It is the "most irrational" angle: no fraction of a turn comes close to it, so seeds never line up and no gaps form.
- **Why spokes appear.** If the angle is a simple fraction of a turn, the seeds repeat directions. 138° is 23/60 of a turn, so every 60th seed points the same way and you get 60 spokes. 135° (3/8) gives 8, and 144° (2/5) gives 5.
- **The tour.** After the flower grows, the angle slides between stops in `STOPS` with a smoothstep ease, and the label shows the current angle.
- **Colour.** Seeds go from deep brown in the centre to petal yellow outside, and the outer ones are slightly bigger.

Drag left or right to nudge the angle yourself. Double-click to replay.

## Change it

Add your own stops to `STOPS`, raise `SEEDS` for a denser head, or try 222.5° (the golden angle the other way round).

## Run

Open `index.html` in a browser. No build step.

## Files

```
Fibonacci-Sunflower/
├── index.html
├── style.css
├── script.js
└── preview.png
```
