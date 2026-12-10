# Python Turtle Leopard

![preview](preview.png)

Part 2 of **The Big Five in Python**: a leopard drawn with the built-in `turtle` module, peering out of jungle leaves. About 130 lines and nothing to install. Part 1 is the [lion](../Python-Turtle-Lion).

## Run

```
python leopard.py
```

## How it works

- **Leaves from two arcs.** `leaf()` draws `circle(size, 60)`, `left(120)`, then `circle(size, 60)` again, which makes a pointed leaf. Eleven of them point in from the edges, in three greens, before anything else is drawn.
- **A wider jaw.** The head is one big circle, plus two cheek circles in the same colour lower down, so the face widens at the bottom like a real cat's.
- **Rosettes.** `rosette()` fills a small darker circle, then walks around it three times, drawing 80° of the ring and skipping 40°. That gives the broken ring that makes a leopard spot.
- **Tear lines.** A thick dark arc runs from each eye down beside the nose: `circle(side * 81, 35)`, with `side` flipping the curve for the left and right.
- **Mirrored detail.** Ears, cheeks, muzzle, eyes, whisker dots and whiskers all loop over `side in (-1, 1)`.

## Files

```
Python-Turtle-Leopard/
├── leopard.py
└── preview.png
```
