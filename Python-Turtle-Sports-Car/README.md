# Python Turtle Sports Car

![preview](preview.png)

An original wedge-shaped sports coupe on a neon city road at dusk, with a striped retro sun, a skyline full of lit windows, streetlights and pink underglow. Drawn with Python's built-in `turtle`, `math` and `random`, about 120 lines and nothing to install.

## Run

```
python car.py
```

## How it works

- **Three helpers.** `shape()` fills any polygon, `disc()` fills a circle, and `line()` draws a thick path. Everything in the scene is built from these.
- **A retro sun.** A gold circle, then six thin bars in the sky colour across its lower half, each slightly thicker than the last, give the classic striped-sun look.
- **A random skyline that's the same every run.** `random.seed(4)` fixes the city. Each building gets a random width and height, but buildings in the middle are kept low so the sun shows. Windows light up with a 35% chance each, in three neon colours.
- **The car is one polygon.** Thirteen points trace a low wedge from the ducktail spoiler to the nose. A darker side panel, the glass, door line, side vent, headlight strip and taillight are layered on top.
- **Wheels.** Dark wheel wells first, then the tyre, rim, five spokes spaced 72° apart with `cos` and `sin`, and a neon hub.
- **Underglow.** Two lines under the car, a wide pink one and a thin light one on top, give a soft glow without any blur.

## Files

```
Python-Turtle-Sports-Car/
├── car.py
└── preview.png
```
