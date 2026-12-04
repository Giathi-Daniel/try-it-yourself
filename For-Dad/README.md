# For Dad

![preview](preview.png)

A sturdy stem grows, leaves unfold, and a sunflower opens petal by petal while its seed disc fills in from the middle. Then a short note writes itself: *"You never said much, but you were always there."* Anyone can change the names and the message and send their own copy. Plain JavaScript and Canvas, no libraries.

It's a companion to [For-Mum](../For-Mum), with its own look: yellow and brown on a deep blue-green night instead of pink on plum.

## Make your own

Click **Make your own**, fill in who it's for, your name and a message, and copy the link. Or build it by hand:

```
index.html?to=Baba&from=Kevin&msg=Thank%20you%20for%20showing%20up
```

`to` defaults to "Dad", `from` is optional, and `msg` has a default message.

## How it works

- **The seed disc is a real sunflower pattern.** Seed `i` sits at angle `i * GOLDEN` (137.5°) and distance `Math.sqrt(i / SEEDS)`, the same rule as the [Fibonacci-Sunflower](../Fibonacci-Sunflower) project. The disc fills in from the middle.
- **34 petals.** 34 is a Fibonacci number, like many real sunflowers. Each petal is rotated by the golden angle too, then moved out to the edge of the disc. Odd petals are a bit longer and deeper in colour, which gives two rings.
- **Blooming.** Each petal starts 0.1 s after the one before and grows with a small overshoot (`easeBack`).
- **The message.** It's written one letter at a time in the Caveat handwriting font. Wide screens put the words beside the flower; phones put them underneath.
- **Safe input.** Names and messages come from the URL, but they are only drawn on the canvas, never put into the page as HTML. Control characters are stripped and lengths are capped.

Double-click to replay. Add `?clean` to hide the button (for screen recording).

## Run

Open `index.html` in a browser. No build step.

## Files

```
For-Dad/
├── index.html
├── style.css
├── script.js
└── preview.png
```
