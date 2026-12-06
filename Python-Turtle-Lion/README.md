# Python Turtle Lion

![preview](preview.png)

A lion drawn with Python's built-in `turtle` module: a two-layer mane, ears, amber eyes, a muzzle, a nose and whiskers. About 120 lines and no libraries to install.

## Run

```
python lion.py
```

A window opens and the lion draws itself. Close the window when it's done.

## How it works

- **The mane is 40 petals.** `petal()` draws two arcs of the same circle, `circle(radius, 60)`, `left(120)`, then `circle(radius, 60)` again, which makes a pointed leaf. Twenty dark petals are spread 18° apart, then twenty lighter, shorter ones are offset by 9° so they sit in the gaps.
- **Everything round is a `blob()`.** It moves to the bottom of a circle, then `begin_fill()`, `circle(r)` and `end_fill()`. The ears, face, muzzle, chin and the three layers of each eye are all blobs, drawn back to front.
- **Mirroring with `side`.** Looping over `side in (-1, 1)` and multiplying x by `side` draws the left and right halves with the same code.
- **Details.** The brows and mouth are partial circles (`circle(r, extent)`), with a negative radius to curve the other way. The nose is a filled triangle, and the whiskers are straight lines fanned out by 10°.

## Change it

Try different petal counts and radii in the two mane loops, or swap the colours to make a white lion or a black panther.

## Files

```
Python-Turtle-Lion/
├── lion.py
└── preview.png
```
