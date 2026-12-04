# For Mum

![preview](preview.png)

A stem grows, two leaves unfold, and a flower blooms petal by petal. Then a short note writes itself: *"Everything good in me started with you."* Anyone can change the names and the message and send their own copy. Plain JavaScript and Canvas, no libraries.

## Make your own

Click **Make your own**, fill in who it's for, your name and a message, and copy the link. Or build the link by hand:

```
index.html?to=Mama&from=Wanjiru&msg=Thank%20you%20for%20everything
```

`to` defaults to "Mum", `from` is optional, and `msg` has a default message.

## How it works

- **Petals on the golden angle.** Petal `i` is rotated by `i * GOLDEN` (137.5°), the same rule a sunflower uses for its seeds, so the petals never stack on top of each other. Petal length grows with `Math.sqrt(i / PETALS)`, so small petals sit in the middle and big ones outside, like a dahlia.
- **Drawing order.** The loop runs from the outermost petal to the innermost, so inner petals sit on top.
- **Blooming.** Each petal starts 0.08 s after the one before and grows with a small overshoot (`easeBack`), which makes it look like it pops open.
- **Stem and leaves.** The stem is drawn point by point along a gentle curve. Each leaf is the same petal shape in green.
- **The message.** It's written one letter at a time in the Caveat handwriting font and wrapped to fit the screen. Wide screens put the words beside the flower; phones put them underneath.
- **Safe input.** Names and messages come from the URL, but they are only drawn on the canvas, never put into the page as HTML. Control characters are stripped and lengths are capped.

Double-click to replay. Add `?clean` to hide the button (for screen recording).

## Run

Open `index.html` in a browser. No build step.

## Files

```
For-Mum/
├── index.html
├── style.css
├── script.js
└── preview.png
```
