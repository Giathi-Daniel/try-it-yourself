# Outside Round Corner Card

![preview](preview.png)

A card with scooped-out corners and an inner frame that follows the same curves, in pure CSS. The page slowly cycles through colours. Hover the card and the corners open wider while the number fills up from the bottom.

## How it works

- **The corners are a mask.** Four `radial-gradient`s, one per corner, are each sized to a quarter of the card. Each is transparent inside a circle centred on its corner, so that circle is cut away.
- **One trick for every layer.** The card, `::before` and `::after` share the same mask. A variable `--o` pushes each layer in from the edge (`inset: var(--o)`) and grows its cut by the same amount, so every curve is concentric.
- **The frame** is a coloured `::before` at 16px with a white `::after` at 19px on top. The 3px gap between them is the line.
- **The outline number** is `color: transparent` plus `-webkit-text-stroke`. The hover fill is a `background-clip: text` gradient whose `background-size` grows from `0%` to `100%`.
- **`@property`** registers `--clr` as a colour and `--r` as a length. That's what lets the background colour animate smoothly in `@keyframes`, and lets the corner radius *transition* on hover. An unregistered custom property just jumps.

## Change it

- Corner size: `--r` in `@property --r` (default `40px`) and in `.box:hover` (`70px`).
- Frame position and thickness: the `--o` values on `::before` (16px) and `::after` (19px).
- Colours: the three stops in `@keyframes colors`.

## Run

Open `index.html` in a browser. No build step, no JavaScript.

## Files

```
Outside-Round-Corner-Card/
├── index.html
├── style.css
└── preview.png
```
