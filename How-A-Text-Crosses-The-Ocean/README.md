# How A Text Crosses The Ocean

A 3D film in the browser that follows one text message across the world: letters to bits, encryption, laser light, the inside of a glass fibre, the sea floor, and a race against a satellite. Three.js, no other libraries.

![preview](preview.png)

## Run

Open `index.html` in a browser. It needs a connection the first time, to load Three.js.

## Controls

- **Play** or drag the bar to any moment
- **Message** changes the text, up to 8 characters. Emoji work too, and take 4 bytes
- **From** and **To** pick from 26 cities, and the route is worked out again

Open `index.html?film` for the clean version used in the video.

## How it works

- **One frame is a pure function of time.** `draw(T)` works out every object, camera and caption from `T` alone, so you can scrub anywhere. The film is a list of scenes in `SCENES`.
- **The bits are real.** Your message is turned into UTF-8 bytes, and each cube is one bit.
- **The scrambling is real.** It uses AES-GCM from the browser's Web Crypto, with a new key each time, so the coloured cubes are the true encrypted bits of your message. The 16-byte seal that follows them is left out of the picture.
- **The route is Dijkstra's algorithm.** `findRoute` finds the shortest way along the cables in `world.js`.
- **The time is physics.** Distance divided by the speed of light in glass, about 204,000 km/s. The satellite is a hop up to 35,786 km and back down at 300,000 km/s.
- **The land is one spiral.** 46,000 dots on a Fibonacci sphere, keeping only those on land.

## What's simplified

- The 34 routes follow real cable corridors, but are not a map of actual cables. There are over 500 in reality.
- Times are for light alone. Real messages take longer: cables are not straight, and routers, servers and the phone networks at each end add delay.
- A real laser packs in far more than one flash per bit, and the light is invisible infrared, inside a cable you can't see through.
- The satellite here is a high, geostationary one. Low orbit satellites such as Starlink are much closer and much faster.

## Change it

- Add a city to `CITIES` and join it up in `CABLES`, in `world.js`
- Change a scene's length, the second value in each `SCENES` entry
- Swap the two signal colours, `HOT` and `ICE`

## Files

```
How-A-Text-Crosses-The-Ocean/
├── index.html
├── style.css
├── script.js     the film
├── world.js      cities and cable routes
├── land.js       which dots are land (Natural Earth, public domain)
└── preview.png
```
