# GTA-Style Minimap GPS with A*

A top-down neon city with a rotating circular minimap and a GPS route, in plain JavaScript and Canvas. Each new destination drops a pin, A* searches the road grid (you can watch the tiles it checks light up), the route is drawn in purple, and the car drives it. On one trip a bridge closes mid-drive and A* reroutes around it.

![preview](preview.png)

## How the route is found

The city is a grid of tiles. Roads are walkable, while buildings, parks and the river are not. A* always expands the tile with the lowest `f = g + h`, where `g` is the distance travelled so far and `h` is the straight-line street distance left to the goal:

```js
function findPath(start, goal, explored = []) {
  const h = (n) => Math.abs(n.x - goal.x) + Math.abs(n.y - goal.y);
  const open = [{ ...start, g: 0, f: h(start), prev: null }];
  const best = new Map([[id(start), 0]]);
  while (open.length) {
    open.sort((a, b) => a.f - b.f);
    const cur = open.shift();
    explored.push(cur);
    if (cur.x === goal.x && cur.y === goal.y) return trace(cur);
    for (const n of roadsAround(cur)) {
      const g = cur.g + 1;
      if (g >= (best.get(id(n)) ?? Infinity)) continue;
      best.set(id(n), g);
      open.push({ ...n, g, f: g + h(n), prev: cur });
    }
  }
  return null;
}
```

Because `h` never overestimates, the first time the goal comes off the list the path is the shortest one. A closed bridge is simply excluded in `roadsAround`, so rerouting is just calling `findPath` again.

## Run it

Open `index.html` in a browser. Click to restart. No libraries, no build step.

## Try it yourself

- Set `h` to return `0` and watch it turn into Dijkstra and check far more tiles
- Multiply `h` by `3` and it gets faster but stops guaranteeing the shortest route
- Add more entries to `BRIDGES` or remove some from `AVENUES` to change the city
