# How Hot Until It Melts?

![preview](preview.png)

A 3D heat ladder in the browser. A hot plate gets hotter and hotter, and each object on it melts at its real melting point: ice, chocolate, candle wax, a tin soldier, a soda can, gold bars, a steel anvil, tungsten, and finally the surface of the Sun. Three.js, no other libraries. It plays as a 64-second loop.

| Object | Melts at | Compared with |
|---|---|---|
| Ice | 0 °C | |
| Chocolate | ~34 °C | your hand (about 34–37 °C) |
| Candle wax | ~60 °C | a car parked in the sun |
| Tin | 232 °C | a home oven (up to ~250 °C) |
| Aluminium | 660 °C | a campfire |
| Gold | 1,064 °C | |
| Steel | ~1,450 °C | |
| Tungsten | 3,422 °C | the highest melting point of any metal |
| The Sun's surface | ~5,500 °C | |

## How it works

- **One frame is a pure function of time.** `render(t)` works out everything from `t` alone: the temperature, which object is on the plate, how far it has melted, the camera, the captions. So any frame can be drawn on its own, and the loop is seamless.
- **Melting.** Every object keeps a copy of its original vertices. `melt(item, m)` rebuilds them each frame: the top sinks the most, the bottom spreads out the most, and nothing spreads past the edge of the plate. Shapes are tessellated first (`TessellateModifier`) so there are enough vertices to bend smoothly.
- **Real glow colours.** `heatColor()` turns a temperature into the colour of a glowing black body (Tanner Helland's fit), and nothing glows below about 500 °C, the Draper point. So aluminium at 660 °C barely glows red, gold is orange, and tungsten is white-hot.
- **The temperature pauses while things melt.** While an object melts, the heat goes into melting it, not warming it (latent heat), so the counter holds still.
- **New objects land cold.** Each one warms up to the plate's temperature after it lands, so it doesn't arrive already glowing.
- **Particles without state.** Steam and sparks are positioned by a formula of time and a random seed per particle, not by a simulation.
- **Bloom.** `UnrealBloomPass` makes the hot metal and the Sun glow. Squashed triangles get an upward normal; a zero-length normal would turn into NaN in the shader, and bloom would spread it across the whole screen.

Click to restart.

## Run

ES modules need a web server, so from this folder run:

```
npx serve .
```

or `python3 -m http.server`, then open the address it prints.

## Files

```
How-Hot-Until-It-Melts/
├── index.html
├── style.css
├── script.js
└── preview.png
```
