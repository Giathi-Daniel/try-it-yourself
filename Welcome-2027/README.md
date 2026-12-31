# Welcome 2027

A New Year countdown made with CSS animations. Warp speed into "Goodbye 2026", the 6 gets knocked out, a 3 → 2 → 1 countdown with a different effect on every number, a white flash, and 2027 slams in under fireworks, confetti and a 3D ring of "HAPPY NEW YEAR".

![preview](preview.png)

## How the fireworks work

Each firework is a rocket plus 44 sparks. JavaScript only places the sparks and gives each one its own direction in CSS variables. The motion is pure CSS:

```css
.spark {
  position: absolute;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--c);
  box-shadow: 0 0 10px var(--c), 0 0 22px var(--c);
  animation: burst var(--t) cubic-bezier(0.05, 0.9, 0.3, 1) var(--d) infinite;
}

@keyframes burst {
  0% { transform: translate(0, 0) scale(1.4); opacity: 0; }
  6%, 55% { opacity: 1; }
  100% { transform: translate(var(--dx), calc(var(--dy) + 90px)) scale(0.3); opacity: 0; }
}
```

- `--dx` and `--dy` point each spark outwards, so 44 sparks make a ring
- The easing shoots them out fast and lets them drift, and the extra `90px` pulls them down like gravity
- `--d` delays the sparks until the rocket reaches the top

The whole show is a timeline of classes on `<html>` (`three-on`, `reveal-on`, `finale-on`...). Each class switches on a part of the scene, and its CSS animations start the moment it appears.

## Run it

Open `index.html` in a browser. It loops every 61 seconds.

## Try it yourself

- Change the colours in `PALETTES`
- Raise `n` in `firework` for denser bursts
- Change the times in `SCENES` to make your own countdown
