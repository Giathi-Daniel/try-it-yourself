# GTA-Style Wanted Stars Police Chase

A top-down neon city chase in plain JavaScript and Canvas. Your wanted level climbs from one to five stars, more police cars join each time, a helicopter arrives with a searchlight at four stars, and at five stars they box you in.

![preview](preview.png)

## How the police AI works

The city is a grid of road intersections. Every time a police car reaches an intersection, it predicts where the player will be shortly and turns toward the neighbouring intersection closest to that point, never doubling back:

```js
function nextNode(cop, player) {
  const ahead = Math.min(1.5, Math.hypot(player.x - cop.x, player.y - cop.y) / cop.speed);
  const tx = player.x + player.vx * ahead;
  const ty = player.y + player.vy * ahead;
  let best = null, bestD = Infinity;
  for (const n of neighbors(cop.to)) {
    if (cop.from && n.i === cop.from.i && n.j === cop.from.j) continue;
    const d = Math.hypot(n.x - tx, n.y - ty);
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}
```

Aiming at the predicted position rather than the current one is what makes them cut you off instead of just trailing behind.

## Run it

Open `index.html` in a browser. Click to restart the chase. No libraries, no build step.

## Try it yourself

- Change `STARS_AT` to make the heat build faster
- Raise the numbers in `COPS_FOR` for a bigger pursuit
- Set `ahead` to `0` and watch the police lose their edge
