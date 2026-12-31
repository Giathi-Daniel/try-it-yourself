# Phone Projector

A 30 second DIY film in the browser: turn a phone into a projector with a shoebox and a magnifying glass. Three.js for the craft table, canvas 2D for the titles and the movie on the phone.

![preview](preview.png)

## Run

Open `index.html` in a browser. It needs a connection to load Three.js and the fonts.

## Controls

- **Play** or the space bar to start and stop
- Drag the bar to jump to any moment

The narration shows as captions. There is no sound here.

## Build the real one

1. Trace the lens on one end of the box and cut it out.
2. Tape the lens in.
3. Stand the phone inside, screen facing the lens, brightness all the way up.
4. Lights off. Slide the phone until the picture is sharp.
5. Lock screen rotation and turn the phone upside down.
6. Lid on.

It needs a dark room, and the picture is soft and dim. Words come out mirrored.

**Never leave the lens in sunlight. It can start a fire.**

## How it works

- **One frame is a pure function of time.** `film.draw(T)` places every object, light and camera from `T` alone.
- **The picture behaves like real optics.** Light crosses over in the lens and the phone faces the wall, so the image starts upside down. Turning the phone puts it upright, but leaves it mirrored.
- **The cartoon look** is `MeshToonMaterial` with a four step ramp, plus a slightly larger dark copy of each shape, drawn inside out, for the outline.

## Change it

- Camera shots: the `shots` list
- The movie on the phone: `movie(T)`
- Words and their timing: `data.js`

## Files

```
Phone-Projector/
├── index.html
├── style.css
├── script.js     the 3D scene
├── draw2d.js     2D drawing helpers
├── player.js     play and scrub
├── data.js       narration timing
└── preview.png
```
