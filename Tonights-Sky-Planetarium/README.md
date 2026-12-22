# Tonight's Sky Planetarium

A planetarium in the browser that shows the real sky above you and gives a guided tour of what is up tonight. Plain JavaScript, WebGL and Canvas, no framework and no server.

![preview](preview.png)

## Run

Open `index.html` in a browser. No build step.

## Controls

- **Start the guided tour** for up to 11 stops, in time order, with when and where to look
- **Drag** to look around, **scroll** or pinch to zoom, **tap** anything for its details
- **Search** for a star, planet or constellation
- **Play** or drag the time strip to run through the night
- **Change place or date** to see the sky from anywhere
- **View** has layers, sky darkness and a red light mode for use outside

## How it works

1. **Every star is an arrow.** `eqj` turns a star's two sky coordinates into an x, y, z vector of length 1.
2. **One matrix makes it your sky.** The `Horizon` class builds a rotation matrix from your place and the time, and `turn` applies it to every star.
3. **Flat screen, round sky.** `project` is a stereographic projection, which keeps constellations in shape as you zoom.
4. **A shader paints the background.** Twilight, moonlight, the Milky Way and the hills are one WebGL fragment shader. Stars, lines and labels go on top in a 2D canvas.
5. **The tour writes itself.** `makeTour` samples the night every 5 minutes, scores what is well placed, and sorts the best stops by time. Planets and meteor showers join when they are visible.

The page guesses your city from your time zone. Nothing you enter leaves your browser.

## Change it

- Write your own stops in `STOPS`, or add your town to `CITIES`, in `content.js`
- Raise `room` in `makeTour` for a longer tour
- Change `hill` in `sky.js` for a new skyline (the shader has a matching copy)

## Files

```
Tonights-Sky-Planetarium/
├── index.html
├── style.css
├── script.js      tour, time, search and controls
├── sky.js         sky maths and drawing
├── content.js     tour text, clusters, meteor showers, cities
├── stars.js       5,044 stars and 88 constellations
├── milkyway.js    Milky Way brightness map
├── vendor/        Astronomy Engine and licences
└── preview.png
```

## Credits

Positions of the Sun, Moon and planets: [Astronomy Engine](https://github.com/cosinekitty/astronomy) (MIT). Star, constellation and Milky Way data: [d3-celestial](https://github.com/ofrohn/d3-celestial) (BSD). Keep `vendor/LICENSES.txt` if you reuse them. The Moon's surface and the glows of nebulae and galaxies are illustrations.
