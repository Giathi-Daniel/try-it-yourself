# Python Turtle Buffalo

![preview](preview.png)

Part 4 of **The Big Five in Python**: a Cape buffalo at a waterhole on a bright afternoon, with an oxpecker riding on its back. Drawn with the built-in `turtle` module and `math`, about 140 lines and nothing to install. Earlier parts: [lion](../Python-Turtle-Lion), [leopard](../Python-Turtle-Leopard) and [elephant](../Python-Turtle-Elephant).

## Run

```
python buffalo.py
```

## How it works

- **The same three helpers as the elephant.** `shape()` fills a polygon, `oval()` builds an ellipse from 48 `cos`/`sin` points (with optional tilt), and `stroke()` draws a thick path.
- **A seamless hump.** The body and shoulder hump are two overlapping ovals. Each is drawn once with a dark outline, then again slightly smaller with the outline in the body colour, which hides the line where they overlap and leaves only the outer silhouette.
- **Horns that hook.** Each horn is a path drawn segment by segment with a narrowing pen (26 → 9): it starts at the boss on the forehead, drops beside the face, then curls up at the tip, where the colour lightens. The far horn is darker and drawn first, so it sits behind the head.
- **The oxpecker.** A tilted oval body, a head dot, a red beak and feet, and a yellow eye. These birds really do ride buffalo, eating ticks.
- **Keeping grass off the water.** The grass loop skips any tuft inside the pond with the ellipse test `((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1`.

## Files

```
Python-Turtle-Buffalo/
├── buffalo.py
└── preview.png
```
