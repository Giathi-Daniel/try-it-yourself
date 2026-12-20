# GTA-Style Phone UI in JavaScript

An original in-game smartphone that slides up over a top-down neon street. It has messages from your boss, a GPS map, a contacts list with calls, a bank app, a radio and a dialer that takes cheat codes. Dial one and a supercar drops onto the street, dial another and night turns into day.

![preview](preview.png)

## How it works

The apps are `<section>` elements stacked inside the phone. Opening one adds a class that slides it in. A small stack remembers the order, so the home bar always goes back one screen:

```js
function openApp(name) {
  home.classList.add('behind');
  apps[name].classList.add('open');
  stack.push(name);
}

function back() {
  const name = stack.pop();
  if (!name) return togglePhone(false);
  apps[name].classList.remove('open');
  if (!stack.length) home.classList.remove('behind');
}

function dial(digit) {
  number = (number + digit).slice(-7);
  display.textContent = number;
  if (CHEATS[number]) activate(CHEATS[number]);
}
```

The dialer only keeps the last seven digits, so a cheat fires the moment its code shows up anywhere in what you type.

## Run it

Open `index.html` in a browser. It plays a demo on its own. Click or press any key to take over:

- `↑` or click the street to open and close the phone
- Tap the apps, and use the bar at the bottom to go back
- Cheats: `5550199` spawns a supercar, `5550123` turns night into day

## Try it yourself

- Add your own codes to `CHEATS` and handle them in `activate`
- Add a new `<section class="app" data-app="...">` and a home screen button for it
