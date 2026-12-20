# Mini GTA-Style Game in the Browser

The whole GTA-style series in one playable game, in plain JavaScript, Canvas and CSS with no engine or libraries. A neon city with a river and bridges, a rotating minimap with an A* GPS route, a phone with missions and cheat codes, a wanted level with police that cut you off, and a CSS death screen.

![preview](preview.png)

## Play

Open `index.html` in a browser.

- **Arrow keys** choose your next turn, **Space** brakes
- **P** opens the phone, **Esc** goes back
- Read the boss's message, open **Map** and press **Set route**
- Pick up the package at the docks, then bring it to the drop-off while the police close in
- Cheats in the phone dialer: `5550199` supercar, `5550123` night to day, `5550100` clear wanted level

Open `index.html?film` to watch the scripted run used in the video.

## What's inside

| System | Function | From |
|---|---|---|
| City grid and roads | `roadsAround` | [Minimap A*](../GTA-Style-Minimap-AStar) |
| GPS route | `findPath` (A*) | [Minimap A*](../GTA-Style-Minimap-AStar) |
| Police AI | `nextTile` | [Wanted Chase](../GTA-Style-Wanted-Chase) |
| Death screen | `.dead` rules in `style.css` | [Death Screen](../GTA-Style-Death-Screen) |
| Phone and cheats | `openApp`, `back`, `dial` | [Phone UI](../GTA-Style-Phone) |

Every car, including yours, moves on the same rails: from the centre of one road tile to the next. The only difference is who picks the next tile. You do with the arrow keys, the GPS does with A*, and the police do with `nextTile`, which aims at where you will be rather than where you are.

## Try it yourself

- Raise the `250 + 28 * sim.stars` police speed in `step` for a harder chase
- Add your own codes to `CHEATS` and handle them in `activate`
- Change `PICKUP`, `DROP` and `HOSPITAL` to move the mission around the city
