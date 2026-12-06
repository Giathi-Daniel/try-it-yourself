# CD Music Visualizer

![preview](preview.png)

Drop in a song and a CD spins in a vertical 1080×1920 frame, wrapped in a glowing FFT ring that breathes in quiet parts and punches out on the drop. A particle flow field drifts around it, and a media-player panel shows the title, artist and progress. You can record it straight to a video file for TikTok, Reels or Shorts. Plain JavaScript and Canvas, no libraries.

Your song never leaves your device: the file is read locally with `URL.createObjectURL`, and nothing is uploaded.

## Use it

1. Open `index.html` in Chrome or Edge.
2. **Choose a song.** The title and artist are filled in from a file name like `Artist - Title.mp3`, and you can edit them.
3. **Cover art** (optional) goes on the CD label.
4. **Play** to watch it, or **Record video** to save a 1080×1920 video with the sound. Chrome saves MP4 where it can, otherwise WebM.

## How it works

- **Web Audio FFT.** The song plays through an `AnalyserNode` (`fftSize` 2048). Each frame reads 1,024 frequency bins and the waveform.
- **64 log-spaced bands.** The bins are grouped from 32 Hz to 14 kHz on a log scale, so bass, mids and highs get a fair share of the ring. Each band has its own floor and range, then a power curve, so soft passages stay small and loud ones expand.
- **Fast attack, slow release.** Bars jump up quickly and fall back gently, which is what makes it look like breathing.
- **Kick detection.** A sudden rise in the bass bands fires a kick: the CD pulses, the ring stretches and the particles burst outward.
- **Mirrored ring.** Bass sits at the top and highs at the bottom, mirrored left and right.
- **The CD.** A silver disc with a rotating conic-gradient rainbow, faint grooves, your cover on the label, and a highlight that stays still while the disc spins, the way real light does.
- **Flow field.** Particles follow a smooth value-noise field, faster when the music is louder.
- **Recording.** `canvas.captureStream()` plus a `MediaStreamDestination` from the audio graph go into a `MediaRecorder`.

## Files

```
CD-Music-Visualizer/
├── index.html
├── style.css
├── script.js
└── preview.png
```
