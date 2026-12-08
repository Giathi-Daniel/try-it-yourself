# Python Turtle Christmas Tree

![preview](preview.png)

A Christmas card drawn with Python's built-in `turtle` module: a starry night, a crescent moon, snowdrifts, a four-layer tree with a garland, baubles and lights, a gold star, presents, and "Merry Christmas". When it's done, the lights twinkle. About 130 lines and nothing to install.

## Run

```
python tree.py
```

## How it works

- **Two helpers do almost everything.** `shape(points, pen, fill)` fills any polygon: the ground, the trunk, the four tree layers, the presents and the star. `blob(x, y, r, fill)` fills a circle: the moon and the snowdrifts.
- **A crescent moon from two circles.** A pale circle, then a second circle in the sky colour, slightly offset, covers part of it.
- **The tree is a list.** Each layer is `(y, half_width, height)`, so the same loop draws the layers and then the garland across each one with `circle(w * 1.9, 40)`.
- **A solid star.** Ten points alternating between an outer radius of 44 and an inner radius of 18, every 36°. Drawing the classic five-line star with `right(144)` leaves a hollow pentagon in the middle, because turtle fills it with the even-odd rule.
- **Twinkling.** After everything is drawn, the lights are re-dotted six times, cycling through three colours with `colors[(i + k) % 3]`.
- **The same sky every time.** `random.seed(7)` makes the stars land in the same places on every run.

## Change it

Write your own message in `write(...)`, add baubles to the list, or change `random.seed` for a different sky.

## Files

```
Python-Turtle-Christmas-Tree/
├── tree.py
└── preview.png
```
