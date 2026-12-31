# You Can't Build This

A 53 second film in the browser. You start with one switch, every fix breaks something new, and you end up with the chip in your phone. Plain canvas 2D, no libraries.

![preview](preview.png)

## Run

Open `index.html` in a browser. It needs a connection to load the fonts.

## Controls

- **Play** or the space bar to start and stop
- Drag the bar to jump to any moment

The narration shows as captions. There is no sound here.

## How it works

- **One frame is a pure function of time.** `film.draw(T)` works out every shape from `T` alone, so you can scrub anywhere.
- **Pictures follow the words.** `at('tin', 'laser')` finds when a word is spoken, so each action lands on its line.
- **It loops.** The last shot zooms into the phone, whose screen shows the first shot.

## Where the facts come from

- 50,000 tin droplets a second: [ASML](https://www.asml.com/en/technology/lithography-principles/light-and-lasers)
- A mirror as big as Germany with bumps of about 0.1 mm: [ZEISS](https://www.zeiss.com/semiconductor-manufacturing-technology/inspiring-technology/euv-lithography.html)
- Tubes failing every couple of days: [ENIAC](https://en.wikipedia.org/wiki/ENIAC). "18,000 tubes" is rounded.
- 19 billion transistors: [Apple A17 Pro](https://en.wikipedia.org/wiki/Apple_A17_Pro)

The story is simplified. Real EUV machines hold a little hydrogen, not a perfect vacuum.

## Change it

- Scenes: one function each in `F`
- Words and their timing: `data.js`

## Files

```
You-Cant-Build-This/
├── index.html
├── style.css
├── script.js     the film
├── player.js     play and scrub
├── data.js       narration timing
└── preview.png
```
