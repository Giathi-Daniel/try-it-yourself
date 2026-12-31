// Play, pause and scrub. The film itself is film.draw(seconds).
(async () => {
  while (!window.film) await new Promise(r => setTimeout(r, 30));
  const btn = document.getElementById('play'), bar = document.getElementById('bar'), end = film.TOTAL;
  let t = 0, last = 0, on = false;
  const show = () => { film.draw(Math.min(t, end - .001)); bar.value = t / end; };
  const tick = now => {
    if (!on) return;
    t += Math.min(.1, (now - last) / 1000); last = now;
    if (t >= end) { t = end; set(false); }
    show(); requestAnimationFrame(tick);
  };
  const set = v => {
    if (v && t >= end) t = 0;
    on = v; btn.textContent = v ? 'Pause' : 'Play';
    if (v) { last = performance.now(); requestAnimationFrame(tick); }
  };
  btn.onclick = () => set(!on);
  bar.oninput = () => { set(false); t = bar.value * end; show(); };
  addEventListener('keydown', e => { if (e.code === 'Space' && e.target !== btn) { e.preventDefault(); set(!on); } });
  btn.disabled = bar.disabled = false; show();
})();
