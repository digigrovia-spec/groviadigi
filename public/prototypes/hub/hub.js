'use strict';
/* Prototype clips on the hub: posters load first and no video bytes are fetched until a clip is due to play.
   Clips play only while on screen, never on their own with reduced motion or Data Saver, and on phones only
   the clip most in view plays. Every clip has its own play/pause button; one button pauses or resumes all. */
(() => {
  const vids = [...document.querySelectorAll('.hub-video')];
  if (!vids.length) return;
  const rmq = matchMedia('(prefers-reduced-motion: reduce)');
  const conn = navigator.connection || {};
  let allPaused = rmq.matches || !!conn.saveData;
  const allBtn = document.getElementById('clipAll');
  const userPaused = new WeakSet(), userPlayed = new WeakSet(), onScreen = new WeakSet(), ratio = new WeakMap();
  const btnOf = v => v.parentElement.querySelector('.clip-btn');
  const title = v => btnOf(v).getAttribute('aria-label').replace(/^(Play|Pause): /, '');
  const sync = v => { const b = btnOf(v), on = !v.paused; b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', (on ? 'Pause: ' : 'Play: ') + title(v)); };
  const topClip = () => { let best = null, r = 0; vids.forEach(v => { const x = ratio.get(v) || 0; if (onScreen.has(v) && x > r) { r = x; best = v; } }); return best; };
  const want = v => onScreen.has(v) && !userPaused.has(v) && (!allPaused || userPlayed.has(v)) && (innerWidth > 560 || userPlayed.has(v) || v === topClip());
  function apply(v) {
    if (want(v)) { if (v.paused) { if (v.preload !== 'auto') v.preload = 'auto'; const p = v.play(); if (p) p.catch(() => {}); } }
    else if (!v.paused) v.pause();
  }
  const syncAll = () => { allBtn.setAttribute('aria-pressed', String(allPaused)); allBtn.textContent = allPaused ? 'Play all clips' : 'Pause all clips'; };
  vids.forEach(v => {
    v.addEventListener('play', () => sync(v)); v.addEventListener('pause', () => sync(v));
    btnOf(v).addEventListener('click', () => {
      if (v.paused) { userPaused.delete(v); userPlayed.add(v); onScreen.add(v); apply(v); }
      else { userPlayed.delete(v); userPaused.add(v); v.pause(); }
    });
  });
  allBtn.addEventListener('click', () => { allPaused = !allPaused; vids.forEach(v => { userPaused.delete(v); userPlayed.delete(v); apply(v); }); syncAll(); });
  if (rmq.addEventListener) rmq.addEventListener('change', e => { if (e.matches) { allPaused = true; vids.forEach(v => { userPlayed.delete(v); apply(v); }); syncAll(); } });
  const io = new IntersectionObserver(es => {
    es.forEach(e => { ratio.set(e.target, e.intersectionRatio); if (e.isIntersecting && e.intersectionRatio >= .5) onScreen.add(e.target); else onScreen.delete(e.target); });
    vids.forEach(apply);
  }, { threshold: [0, .5, .75, 1] });
  vids.forEach(v => io.observe(v));
  syncAll();
})();
