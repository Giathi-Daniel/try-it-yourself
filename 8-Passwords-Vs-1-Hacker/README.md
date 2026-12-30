# 8 Passwords Vs 1 Hacker

A 3D film in the browser. Eight characters stand on pillars, a graphics card guesses their passwords, and they fall one by one. It covers hashing, password reuse, slow hashes, phishing and passkeys. Three.js, no other libraries.

![preview](preview.png)

## Run

Open `index.html` in a browser. It needs a connection, to load Three.js and the fonts.

## Controls

- **Play** or the space bar to start and stop
- Drag the bar to jump to any moment

The narration shows as text under the film. Open `index.html?film` for the clean version used in the video.

## How it works

- **One frame is a pure function of time.** `draw(T)` works out every object, camera and label from `T` alone, so you can scrub anywhere.
- **The hashes are real.** Each one in the stolen table is the MD5 of that character's password, stored in `data.js`. The bcrypt hashes after the rewind are only for show.
- **Pictures follow the words.** `at('eli', 'Eleven')` finds when a phrase is spoken, so each fall lands on its line.

## Where the numbers come from

| | Guesses a second | 8 random characters (95^8) |
|---|---|---|
| MD5, one RTX 4090 | about 164 billion | 11.2 hours |
| bcrypt cost 10, same card | about 5,750 | 36,560 years |

- The MD5 speed is a hashcat benchmark figure. The bcrypt speed is worked out from the cost 5 benchmark, about 184,000 a second, divided by 32.
- Six random words means 7,776^6 combinations.
- Times are the longest case, trying everything. On average it takes half as long, and more cards make it faster.

## For your own website

Store passwords with Argon2id, scrypt or bcrypt, never MD5, and offer passkeys. The people, passwords and websites here are made up. Don't use any password shown.

## Change it

- Characters: names in `NM` and colours in `COL`
- Scenes: one function each in `F`
- Extra pause after a scene: `TAIL`

## Files

```
8-Passwords-Vs-1-Hacker/
├── index.html
├── style.css
├── script.js     the film and the player
├── data.js       passwords, hashes and narration timing
└── preview.png
```
