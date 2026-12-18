# GTA-Style Death Screen in CSS

A top-down neon city where your car meets three different ends: a truck, the river and a police ram. Each one triggers the same death screen. The game fades to grey, slowly zooms and tilts, and a big red title slams in, all done with CSS transitions on one class.

![preview](preview.png)

## How the effect works

JavaScript only adds a `dead` class to the game container. Everything you see after that is CSS:

```css
.dead .scene {
  filter: grayscale(1) contrast(1.2) brightness(1.15);
  transform: scale(1.18) rotate(-2deg);
  transition: filter 1.4s ease-out, transform 6s ease-out;
}

.death {
  opacity: 0;
  transform: scale(3);
  letter-spacing: 0.8em;
}

.dead .death {
  opacity: 1;
  transform: scale(1);
  letter-spacing: 0.06em;
  transition: all 0.45s cubic-bezier(0.2, 1.7, 0.4, 1) 0.8s;
}
```

- The scene loses its colour quickly (1.4s) but zooms slowly (6s), which gives the slow-motion feel
- The title starts huge, invisible and spread out, then snaps in after a 0.8s delay
- The `cubic-bezier` with `1.7` overshoots, so the title bounces past its final size before settling
- The transitions only live on the `.dead` rules, so removing the class snaps everything back instantly for the respawn

## Run it

Open `index.html` in a browser. Click to restart. No libraries, no build step.

## Try it yourself

- Change the title in `index.html` and the reasons in `CAUSES`
- Swap `grayscale(1)` for `sepia(1) hue-rotate(-30deg)` for a different mood
- Add `blur(2px)` to the filter for a dazed look
