# A Letter For You

![preview](preview.png)

A letter for someone who matters: your partner, your best friend, your mum or dad, or anyone you want to thank. Petals fall over a pink sunrise, the envelope opens when they tap the flower, soft music-box music starts, and the letter unfolds line by line, ending with a quote from a classic writer. Anyone can put in their own names and send it on. Plain HTML, CSS and JavaScript, no libraries.

## Make your own

Click **Make your own**, fill in who it's for, who they are to you, your name, a song link and a line of your own, then copy the link. Or build it by hand:

```
index.html?to=Amina&for=partner&from=Brian
index.html?to=Mum&for=family&song=https://open.spotify.com/track/...
index.html?to=Zawadi&for=friend&msg=Thank%20you%20for%20every%20hike
```

| Parameter | What it does |
|---|---|
| `to` | Their name. Defaults to "you". |
| `for` | `partner`, `friend`, `family` or `anyone` (default). Each gets its own letter, title, sign-off and quote. |
| `from` | Your name, under the sign-off. Optional. |
| `msg` | One extra line of your own, added at the end of the letter. Optional. |
| `song` | A link to your song on Boomplay, Spotify, YouTube or Apple Music. Shows a **Listen to our song** button. Optional. |
| `pace` | Milliseconds between lines, 600 to 4000. Default 1400. |
| `clean` | Hides the buttons, for screen recording. |

## The quotes

All from writers whose work is in the public domain:

- **partner**: William Shakespeare, Sonnet 116
- **friend**: Ralph Waldo Emerson, *Friendship*
- **family**: Oliver Wendell Holmes Sr., *Homesick in Heaven*
- **anyone**: George Eliot, *Middlemarch*

## How it works

- **The letters.** `LETTERS` in `script.js` holds one letter per relationship. Change the words or add your own kind there.
- **Safe links.** `URLSearchParams` reads the link. `clean()` strips control characters and caps the length, every value is shown with `textContent`, never as HTML, and the song link must be `http` or `https`, so a link can't run script.
- **The envelope.** Four layers: the back, the letter peeking out, the front pocket cut with `clip-path`, and the flap, which flips with `rotateX(180deg)` and drops behind the letter halfway through.
- **The music box.** No audio file. The Web Audio API plays each note as two sine waves, the note and its octave, with a fast attack and a slow fade, through a 0.33 s echo. Browsers only allow sound after a tap, so it starts when they open the envelope.
- **The scenery.** Petals and butterflies are generated in a loop and animated with CSS custom properties, so each one drifts its own way. Everything stops under `prefers-reduced-motion`.

## Run

Open `index.html` in a browser. No build step. To send a link, host the folder (GitHub Pages works) and use **Make your own**.

## Files

```
A-Letter-For-You/
├── index.html
├── style.css
├── script.js
└── preview.png
```
