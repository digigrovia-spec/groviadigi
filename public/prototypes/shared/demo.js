/* Shared helpers for the interactive prototypes. Nothing is saved or sent: every app keeps its
   sample data in memory, and "Reset demo" reloads the page. No network calls, no storage. */
(function () {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  let region, live;
  function ensure() {
    if (region) return;
    region = document.createElement('div'); region.className = 'toasts'; document.body.appendChild(region);
    live = document.createElement('div'); live.className = 'sr-only'; live.setAttribute('role', 'status'); live.setAttribute('aria-live', 'polite'); document.body.appendChild(live);
  }
  /** Show a status message. opts: {type:'ok'|'err'|'info', undo: fn, ms} */
  function toast(msg, opts = {}) {
    ensure();
    while (region.children.length >= 2) region.firstElementChild.remove(); // at most two on screen; the newest action keeps its Undo
    const t = document.createElement('div'); t.className = 'toast ' + (opts.type || 'info');
    const s = document.createElement('span'); s.textContent = msg; t.appendChild(s);
    let timer;
    const close = () => { clearTimeout(timer); t.remove(); };
    if (opts.undo) {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Undo';
      b.addEventListener('click', () => { close(); opts.undo(); announce('Undone'); });
      t.appendChild(b);
    }
    const x = document.createElement('button'); x.type = 'button'; x.className = 'toast-x'; x.setAttribute('aria-label', 'Dismiss message'); x.textContent = '×'; x.addEventListener('click', close); t.appendChild(x);
    region.appendChild(t);
    announce(msg);
    timer = setTimeout(close, opts.ms || (opts.undo ? 7000 : 3500));
    return close;
  }
  function announce(msg) { ensure(); live.textContent = ''; setTimeout(() => { live.textContent = msg; }, 30); }
  function banner(limitations) {
    const b = document.querySelector('.demo-banner'); if (!b) return;
    const about = document.getElementById('demoAbout');
    const btnAbout = b.querySelector('[data-demo="about"]'), btnReset = b.querySelector('[data-demo="reset"]');
    if (btnAbout && about) btnAbout.addEventListener('click', () => { const open = about.hidden; about.hidden = !open; btnAbout.setAttribute('aria-expanded', String(open)); });
    if (btnReset) btnReset.addEventListener('click', () => location.reload());
    // keep in-page scrolling clear of the sticky banner (its height changes with wrapping and the About panel)
    const setH = () => document.documentElement.style.setProperty('--demo-banner-h', (getComputedStyle(b).position === 'sticky' ? b.offsetHeight : 0) + 'px');
    setH(); if (window.ResizeObserver) new ResizeObserver(setH).observe(b); else addEventListener('resize', setH);
  }
  const inr = n => '₹' + Math.round(n).toLocaleString('en-IN');
  window.Demo = { toast, announce, banner, inr, reducedMotion: () => reduce.matches, onReducedMotionChange: fn => reduce.addEventListener && reduce.addEventListener('change', e => fn(e.matches)) };
  document.addEventListener('DOMContentLoaded', () => banner());
})();
