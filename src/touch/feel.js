/* ==========================================================================
   The touch frame, part one: feel. Shared by every touch sample.
   Haptics follow the ONEARTH helper and the Black Pearl test: on iPhone a real switch is toggled in the same
   instant as your own touch, so the tap you feel always arrives when you lift. Elsewhere, navigator.vibrate.
   Grammar: 6 ms a tap, 8 a move between places, a double for a choice, a triple for a commitment, 3 a detent.
   Sound: a short ring on every touch, a soft harp on the big moments, one shared mute key (lilli.sound).
   Then the app (its data, views and commitments), then frame.js (the home, keys, fans, sheets and gestures).
   ========================================================================== */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const NUMW = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
const word = (n, lower) => { const w = NUMW[n] || String(n); return lower ? w.toLowerCase() : w; };
const plural = (n, one, many) => n === 1 ? one : many;
const app = $('#app'), stage = $('#stage'), keys = $('#keys'), mid = $('#mid'), root = document.documentElement;
const IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

/* ---------- preferences: kept on this device only ---------- */
const store = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const PREF = {
  look: store.get('fingertip.look', 'pearl'),
  sound: store.get('lilli.sound', 'on') !== 'off',
  haptics: store.get('fingertip.haptics', 'on') !== 'off',
  method: store.get('fingertip.method', 'A'),
  still: store.get('fingertip.still', 'off') === 'on',
};
const LOOKS = [
  ['pearl', 'Black Pearl', 'radial-gradient(circle at 34% 30%,#fff 0 6%,#e9e4da 16%,#9d978c 44%,#3d3b37 72%,#161615)'],
  ['beyond', 'Beyond', 'radial-gradient(circle at 34% 30%,#fff 0 9%,#f4efff 18%,#d8cff7 46%,#a99ee0 74%,#6f63b8)'],
  ['mariana', 'Mariana', 'radial-gradient(circle at 34% 30%,#fff 0 8%,#d9f6f8 18%,#8fe8d6 46%,#2d9bb0 74%,#0a2c40)'],
  ['oldmoney', 'Old Money', 'radial-gradient(circle at 34% 30%,#fff 0 8%,#f3ece0 18%,#e7d6b2 46%,#8a7a52 74%,#0d2c2f)'],
  ['ivory', 'Ivory & Champagne', 'radial-gradient(circle at 34% 30%,#fff 0 9%,#fdf9f2 20%,#efe7d8 48%,#c9b38a 76%,#8a7240)'],
];
const THEME = { pearl: '#0A0A0A', beyond: '#04030B', mariana: '#020A12', oldmoney: '#06191B', ivory: '#F6F1E7' };
const showLook = k => { root.dataset.look = k; const m = $('meta[name=theme-color]'); if (m) m.content = THEME[k] || '#0A0A0A'; };
const setLook = k => { PREF.look = k; store.set('fingertip.look', k); showLook(k); };
showLook(LOOKS.some(l => l[0] === PREF.look) ? PREF.look : 'pearl');
root.classList.toggle('still', PREF.still);

/* ---------- haptics, after ONEARTH: one persistent hidden switch, clicked inside your own event ---------- */
const H = (() => {
  let last = 0, lab = null;
  const sw = () => {
    if (!lab) {
      lab = document.createElement('label'); lab.setAttribute('aria-hidden', 'true');
      lab.style.cssText = 'position:fixed;left:-99px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
      const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1;
      lab.appendChild(i); document.body.appendChild(lab);
    }
    lab.click();
  };
  /* e: the user's own event. Without one (a detent during a drag) iPhone has nothing to give, so it stays silent. */
  const fire = (p, e, gap) => {
    if (!PREF.haptics) return;
    const n = performance.now(); if (n - last < (gap || 35)) return; last = n;
    try {
      if (navigator.vibrate) navigator.vibrate(p);
      else if (IOS && e) {
        if (PREF.method === 'B' && e.type === 'click' && e.target && e.target.classList && e.target.classList.contains('hxo')) return; /* your touch already toggled the switch under it */
        sw();
      }
    } catch (x) {}
  };
  return { fire, sw };
})();

/* ---------- sound: synthesized, so nothing loads; wakes on your first touch ---------- */
const Snd = (() => {
  let ctx = null, out = null, lastTick = 0;
  const wake = () => {
    if (!PREF.sound) return;
    try {
      if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = .9; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; out.connect(lp); lp.connect(ctx.destination); }
      if (ctx.state === 'suspended') ctx.resume();
    } catch (e) {}
  };
  const note = (f, v, d, type = 'sine', at = 0) => {
    if (!PREF.sound || !ctx || ctx.state === 'closed') return; /* notes scheduled while the context wakes play as it resumes */
    const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + d + .02);
  };
  /* a ring: a glassy partial pair */
  const ring = (f, v, d) => { note(f, v, d); note(f * 2.76, v * .28, d * .6); };
  return {
    wake,
    tap: () => ring(1568, .035, .09),
    nav: () => ring(1046.5, .04, .14),
    sel: () => { ring(1318.5, .032, .1); ring(1760, .028, .12); },
    warn: () => { ring(392, .05, .2); },
    tick: () => { const n = performance.now(); if (n - lastTick < 28) return; lastTick = n; note(2637, .012, .025); },
    /* the harp: a rising open chord, each string with a soft triangle body */
    harp: (notes = [523.25, 659.25, 783.99, 1046.5, 1318.5]) => notes.forEach((f, i) => { note(f, .045, 1.6, 'triangle', i * .055); note(f * 2, .012, .9, 'sine', i * .055); }),
  };
})();

/* every response at once: what you feel, what you hear, and the light under your finger */
const fx = {
  tap: e => { H.fire(6, e); Snd.tap(); },
  nav: e => { H.fire(8, e); Snd.nav(); },
  sel: e => { H.fire([6, 24, 6], e, 70); Snd.sel(); },
  ok: e => { H.fire([10, 40, 10], e, 90); Snd.harp(); },
  warn: e => { H.fire([18, 60, 18], e, 90); Snd.warn(); },
  detent: () => { H.fire(3, null, 28); Snd.tick(); },
};

/* time, words and claims */
const hm = m => { m = Math.round(m); let h = Math.floor(m / 60) % 24; const mm = m % 60, ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return `${h}:${String(mm).padStart(2, '0')} ${ap}`; };
const cap = s => s[0].toUpperCase() + s.slice(1);
const listJoin = a => a.length < 2 ? a.join('') : a.length === 2 ? a.join(' and ') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;
const TAGC = { FORECAST: 'fc', INFERRED: 'fc', COMMITTED: 'cm', VERIFIED: 'cm', CALCULATED: 'cm', 'NOT RECORDED': 'ex' };
const tag = t => `<span class="tag ${TAGC[t] || ''}">${t}</span>`;

/* ---------- glyphs ---------- */
const I = {
  home: '<svg viewBox="0 0 24 24"><path d="M3.5 11L12 4l8.5 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/></svg>',
  floor: '<svg viewBox="0 0 24 24"><circle cx="7.5" cy="8" r="3.2"/><circle cx="17" cy="15.5" r="3.6"/><rect x="13" y="4.5" width="7" height="5" rx="1.2"/><rect x="3.5" y="14.5" width="6.5" height="5" rx="1.2"/></svg>',
  pot: '<svg viewBox="0 0 24 24"><path d="M4 10h16v6a4 4 0 01-4 4H8a4 4 0 01-4-4z"/><path d="M2 10h2M20 10h2M9 6.5c0-1 1-1.5 1-2.5M14 6.5c0-1 1-1.5 1-2.5"/></svg>',
  store: '<svg viewBox="0 0 24 24"><path d="M4 10v10h16V10"/><path d="M3 10l1.8-5.5h14.4L21 10c0 1.4-1.1 2.5-2.5 2.5S16 11.4 16 10c0 1.4-1.8 2.5-4 2.5S8 11.4 8 10c0 1.4-1.1 2.5-2.5 2.5S3 11.4 3 10z"/><path d="M10 20v-5h4v5"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  cycle: '<svg viewBox="0 0 24 24"><path d="M19.5 12a7.5 7.5 0 01-13 5.1M4.5 12a7.5 7.5 0 0113-5.1"/><path d="M17.5 3.5v3.6h-3.6M6.5 20.5v-3.6h3.6"/></svg>',
  snow: '<svg viewBox="0 0 24 24"><path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9"/><path d="M9.5 4.5L12 6.5l2.5-2M9.5 19.5L12 17.5l2.5 2"/></svg>',
  probe: '<svg viewBox="0 0 24 24"><path d="M14 14.8V5a2 2 0 10-4 0v9.8a4 4 0 104 0z"/><path d="M12 9v7"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1"/></svg>',
  chev: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="M7 14l5-5 5 5"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  hand: '<svg viewBox="0 0 24 24"><path d="M8 13V5.5a1.5 1.5 0 013 0V12M11 11V4.5a1.5 1.5 0 013 0V12M14 11.5V6a1.5 1.5 0 013 0v8a6 6 0 01-6 6h-.5a6 6 0 01-4.8-2.4L3.4 14a1.6 1.6 0 012.4-2.1L8 14"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M9 6v12M15 6v12"/></svg>',
};
const LOTUS = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 5.5c-3.6 4.4-3.6 10.6 0 16 3.6-5.4 3.6-11.6 0-16z"/><path d="M16 21.5c-5.6-.6-9.4-4.6-9.8-10 3.8.7 7.4 4.6 9.8 10z"/><path d="M16 21.5c5.6-.6 9.4-4.6 9.8-10-3.8.7-7.4 4.6-9.8 10z"/><path d="M16 22.6c-5 1.5-10.4.2-13.4-3.3 4.5-.8 9.4.6 13.4 3.3z"/><path d="M16 22.6c5 1.5 10.4.2 13.4-3.3-4.5-.8-9.4.6-13.4 3.3z"/><path d="M5 26.6c3.6-1.3 7.6-1.3 11 0s7.4 1.3 11 0" opacity=".7"/></svg>';
const labMark = h => `<img class="pw-pearl" src="${BRAND.labNacre}" alt="Lilli Lab" style="height:${h}px;width:auto"><img class="pw-day" src="${BRAND.labInk}" alt="" style="height:${h}px;width:auto">`;
const powered = () => `<a href="https://gotquid.com" target="_blank" rel="noopener" aria-label="Powered by LiQUID"><img class="pw-pearl" src="${BRAND.poweredPearl}" alt="Powered by LiQUID" style="height:30px;width:auto"><img class="pw-day" src="${BRAND.poweredLight}" alt="" style="height:30px;width:auto"></a>`;
$('#leafImg').src = BRAND.leaf;
$('.k-lotus').innerHTML = LOTUS;
