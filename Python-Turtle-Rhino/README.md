# Python Turtle Rhino

![preview](preview.png)

Part 5, the finale of **The Big Five in Python**: a rhino at dawn, with a snow-capped mountain, mist, a rising sun and distant acacias. Drawn with the built-in `turtle` module and `math`, about 140 lines and nothing to install.

The whole series: [lion](../Python-Turtle-Lion) · [leopard](../Python-Turtle-Leopard) · [elephant](../Python-Turtle-Elephant) · [buffalo](../Python-Turtle-Buffalo) · rhino.

## Run

```
python rhino.py
```

## How it works

- **A dawn in six bands.** The sky goes from deep blue to peach in six rectangles, then the sun sits on the horizon behind the mountain.
- **Mountain and snow from polygons.** The mountain is one five-point `shape()` with two peaks. Each snow cap is a jagged polygon laid over a peak.
- **Mist.** Three wide, flat ovals in pale lavender tones lie across the foot of the mountain, getting lighter towards the front.
- **The rhino's horns.** The front horn is a polygon whose back edge is concave and whose tip leans back toward the head, the way a real rhino horn curves. A smaller second horn sits in front of the eyes.
- **Armour-like skin.** Rhino skin folds at the shoulder and hip. Here those are open arcs drawn with `arc()`, a small helper around `circle(radius, extent)`, in a darker grey over the body.
- **A seamless hump.** As with the buffalo, the body and shoulder ovals are drawn outlined, then again slightly smaller with the outline in the body colour, so only the silhouette shows.

## Files

```
Python-Turtle-Rhino/
├── rhino.py
└── preview.png
```
