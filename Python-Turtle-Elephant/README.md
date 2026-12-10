# Python Turtle Elephant

![preview](preview.png)

Part 3 of **The Big Five in Python**, and the first full-body animal: an elephant on the savanna at sunset, with layered sky bands, the sun on the horizon, an acacia tree, birds and dry grass. Drawn with the built-in `turtle` module and `math`, about 130 lines and nothing to install. Part 1 is the [lion](../Python-Turtle-Lion) and Part 2 is the [leopard](../Python-Turtle-Leopard).

## Run

```
python elephant.py
```

## How it works

- **Ovals with `math`.** Turtle can only draw circles, so `oval()` works out 48 points around an ellipse with `cos` and `sin`, rotates them by `tilt`, and fills the shape. The body, head, ear, tree canopy and shadow are all ovals.
- **Legs and a trunk from thick lines.** `stroke()` draws a path with a wide pen, and turtle's round line ends give rounded legs. The trunk is the same path drawn piece by piece with the pen getting narrower (40 → 20), so it tapers to the tip.
- **Depth from drawing order.** The two far legs are drawn first in a darker grey, then the body covers their tops, then the near legs, the head, trunk, tusk and ear in front.
- **A sunset in six bands.** The sky is six rectangles, each a step warmer from purple to gold, then the sun sits half-hidden behind the horizon.
- **Details.** Toenails are three cream dots per foot, trunk wrinkles are short lines across each segment, the birds are two small arcs each, and the grass blades curve outward with `circle(±90, h)`.

## Files

```
Python-Turtle-Elephant/
├── elephant.py
└── preview.png
```
