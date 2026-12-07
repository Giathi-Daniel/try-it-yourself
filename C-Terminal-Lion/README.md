# C Terminal Lion

![preview](preview.png)

The [Python Turtle Lion](../Python-Turtle-Lion), redone in C. There's no turtle and no graphics library: every pixel is worked out with geometry and printed straight into your terminal in 24-bit colour. The lion builds up one shape at a time, so you watch the mane fan out petal by petal.

## Run

```
gcc lion.c -o lion -lm
./lion
```

Make the terminal at least 160 columns wide and 80 rows tall, and use one with true colour (most modern terminals: Windows Terminal, iTerm2, GNOME Terminal, VS Code).

## How it works

- **Shapes as data.** Everything is a `Shape` in an array: a `PETAL`, `DISC`, `ARC`, `LINE` or `TRI`, with its numbers and colours. `main()` fills the array in drawing order, back to front.
- **One question per shape.** `hit()` asks whether a point is inside the shape (fill), on its edge (outline), or outside.
  - A **petal** is the overlap of two circles. A point is inside if it's within the radius of both centres.
  - A **disc** is a distance check.
  - An **arc** checks the distance and the angle from `atan2`.
  - A **line** projects the point onto the segment.
  - A **triangle** checks which side of each edge the point is on.
- **Painter's algorithm.** For each pixel, every shape so far is tested in order and the last one hit wins, so later shapes cover earlier ones.
- **Smooth edges.** Each pixel is sampled 3×3 times (`SS`) and averaged, which is anti-aliasing.
- **Two pixels per character.** `▀` (upper half block) with a foreground colour for the top pixel and a background colour for the bottom one turns 80 rows of text into 160 rows of pixels.
- **Animation.** After each new shape it redraws the whole image: `\x1b[H` moves the cursor home, and `usleep` waits 45 ms.

## Files

```
C-Terminal-Lion/
├── lion.c
└── preview.png
```
