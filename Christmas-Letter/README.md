# A Letter For Christmas

![preview](preview.png)

For someone who won't be home this Christmas. Snow falls, an envelope opens, the letter slides out and writes itself in handwriting, then a candle lights next to it. Anyone can put in their own names and message and send it on. Plain JavaScript and Canvas, no libraries.

## Make your own

Click **Make your own**, fill in who it's for, your name and a message, and copy the link. Or build it by hand:

```
index.html?to=Grandma&from=Amina&msg=I%20miss%20your%20cooking
```

`to` defaults to "you", `from` is optional, and `msg` has a default message.

## How it works

- **Names from the link.** `URLSearchParams` reads `to`, `from` and `msg`. `clean()` strips control characters and caps the length. The text is only drawn on the canvas, never put into the page as HTML, so a link can't inject anything.
- **The envelope.** It is drawn in layers: the back, then the letter, then the front pocket, so the letter really looks like it's inside. The flap is a triangle whose tip moves with `cos(open * π)`, so it folds up and over; once it passes halfway it is drawn behind the letter.
- **The letter.** It slides out of the pocket, then grows to the middle of the screen while the envelope drops away.
- **Handwriting.** `typed()` returns how much of a line is written by time `t`, at 24 letters per second, in the Caveat font, wrapped to the letter's width.
- **The candle.** It appears when the last word is written. The flame is two ellipses that flicker with two sine waves, plus a soft radial glow.
- **Snow.** 140 flakes falling at different speeds and swaying a little.

Double-click to replay. Add `?clean` to hide the button (for screen recording).

## Run

Open `index.html` in a browser. No build step.

## Files

```
Christmas-Letter/
├── index.html
├── style.css
├── script.js
└── preview.png
```
