/* ==========================================================================
   Fingertip Home: a touch-first sample of the LiQUID frame.
   The four corner keys are instruments. Tap one for its main action, hold it (550 ms) for every choice,
   or flick out of it to choose without waiting; slide to a choice and lift.
   Haptics follow the ONEARTH helper and the Black Pearl test: on iPhone a real switch is toggled in the same
   instant as your own touch, so the tap you feel always arrives when you lift. Elsewhere, navigator.vibrate.
   Grammar: 6 ms a tap, 8 a move between places, a double for a choice, a triple for a commitment, 3 a detent.
   Sound: a short ring on every touch, a soft harp on the big moments, one shared mute key (lilli.sound).
   ========================================================================== */
{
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

/* ---------- the sample: one building, four apps, one clock ---------- */
const T0 = Date.now(), START = 11 * 60 + 42, LUNCH_END = 13 * 60 + 30;
const nowMin = () => START + (Date.now() - T0) / 60000;
const hm = m => { m = Math.round(m); let h = Math.floor(m / 60) % 24; const mm = m % 60, ap = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12; return `${h}:${String(mm).padStart(2, '0')} ${ap}`; };
const DAY = new Date().toLocaleDateString('en-US', { weekday: 'long' });
const APPS = [
  { id: 'floor', app: 'TABLESIDE', name: 'Floor', c: 'var(--c1)' },
  { id: 'kitchen', app: 'OUI CHEF', name: 'Kitchen', c: 'var(--c2)' },
  { id: 'building', app: 'F&BI COMMAND', name: 'Building', c: 'var(--c3)' },
  { id: 'tomorrow', app: 'POCKET OPS', name: 'Tomorrow', c: 'var(--c4)' },
];
const APP = Object.fromEntries(APPS.map(a => [a.id, a]));
const S = {
  view: 'home', card: 0, reach: false,
  settledBefore: 7,
  tables: [
    { id: 14, g: 4, what: 'Asked for the check', d: 'Card on file, split two ways', since: 9, st: '' },
    { id: 7, g: 2, what: 'Mains are due', d: 'Fired at 11:31 AM, the pass says four minutes', since: 11, st: '' },
    { id: 22, g: 6, what: 'Seat 3 allergy, confirmed', d: 'Sesame, on the ticket and flagged at the pass', since: 3, st: '' },
    { id: 31, g: 3, what: 'Seated, no order yet', d: 'Water poured, menus down', since: 6, st: '' },
    { id: 5, g: 2, what: 'Ready for dessert menus', d: 'Plates cleared', since: 2, st: '' },
  ],
  stock: [
    { id: 'bowl', n: 'Grain bowl', p: 'grain bowls', u: 'bowls', left: 7, pace: .25, batch: 22, fired: 0 },
    { id: 'wrap', n: 'Herb chicken wrap', p: 'herb chicken wraps', u: 'wraps', left: 9, pace: .2, batch: 15, fired: 0 },
    { id: 'salad', n: 'Market salad', p: 'market salads', u: 'salads', left: 20, pace: .25, batch: 12, fired: 0 },
    { id: 'soup', n: 'Tomato soup', p: 'cups of tomato soup', u: 'cups', left: 40, pace: .35, batch: 30, fired: 0 },
    { id: 'tart', n: 'Citrus tart', p: 'citrus tarts', u: 'tarts', left: 18, pace: .15, batch: 40, fired: 0 },
    { id: 'tea', n: 'Iced tea', p: 'glasses of iced tea', u: 'glasses', left: 46, pace: .3, batch: 10, fired: 0 },
  ],
  pickId: 'bowl', pickN: 0,
  outlets: [
    { id: 'market', n: 'Market hall', line: 9, staff: ['Lena V.', 'Omar K.'] },
    { id: 'coffee', n: 'Coffee bar', line: 6, staff: ['Hana P.'] },
    { id: 'bistro', n: 'Bistro', line: 1, staff: ['Theo M.', 'Ari D.', 'June L.', 'Mina S.'] },
    { id: 'conf', n: 'Conference level', line: 0, staff: ['Kai B.'] },
  ],
  crew: [
    { who: 'Theo M.', role: 'Server', at: 'bistro' },
    { who: 'Ari D.', role: 'Cashier', at: 'bistro' },
    { who: 'Kai B.', role: 'Attendant', at: 'conf' },
  ],
  moves: [], movesDone: [],
  changes: [
    { id: 'fizz', n: 'Pear ginger fizz joins the juice board', d: 'Market hall: two screens and one counter card', st: '' },
    { id: 'tart', n: 'Citrus tart moves to $7.00', d: 'Bistro and market hall: three menus and two screens', st: '' },
    { id: 'bowlcard', n: 'Grain bowl allergen card adds sesame', d: 'Market hall: verified by the kitchen at 10:10 AM', st: '' },
  ],
  published: false,
};
const TARGET = 4;
const cap = s => s[0].toUpperCase() + s.slice(1);
const listJoin = a => a.length < 2 ? a.join('') : a.length === 2 ? a.join(' and ') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;
const serving = o => o.staff.length - S.movesDone.filter(m => m.from === o.id).length + S.movesDone.filter(m => m.to === o.id).length;
/* the model, kept plain: a batch adds stock when it is ready; one more person serves about three more in ten minutes */
const runOut = s => START + (s.left + s.fired) / s.pace;
const need = s => Math.max(0, Math.ceil(((LUNCH_END - START) * s.pace - s.left - s.fired) / 2) * 2);
const covered = s => runOut(s) >= LUNCH_END - .5;
const inOf = id => S.moves.filter(m => m.to === id).length + S.movesDone.filter(m => m.to === id).length;
const outOf = id => S.moves.filter(m => m.from === id).length + S.movesDone.filter(m => m.from === id).length;
const lineNow = o => Math.max(0, o.line - 3 * S.movesDone.filter(m => m.to === o.id).length + S.movesDone.filter(m => m.from === o.id).length);
const lineSoon = o => Math.max(0, o.line - 3 * inOf(o.id) + outOf(o.id));
const waiting = () => S.tables.filter(t => !t.st);
const decided = () => S.changes.filter(c => c.st).length;
const approved = () => S.changes.filter(c => c.st === 'approved').length;
const ringP = () => ({
  floor: (S.settledBefore + S.tables.filter(t => t.st).length) / (S.settledBefore + S.tables.length),
  kitchen: S.stock.filter(covered).length / S.stock.length,
  building: S.outlets.filter(o => lineNow(o) <= TARGET).length / S.outlets.length,
  tomorrow: S.published ? 1 : decided() / S.changes.length,
});
const RING_READ = {
  floor: () => [`${S.settledBefore + S.tables.filter(t => t.st).length} of ${S.settledBefore + S.tables.length}`, 'tables settled this hour', 'COMMITTED'],
  kitchen: () => [`${S.stock.filter(covered).length} of ${S.stock.length}`, `dishes that last to ${hm(LUNCH_END)}`, 'FORECAST'],
  building: () => [`${S.outlets.filter(o => lineNow(o) <= TARGET).length} of ${S.outlets.length}`, `outlets with ${TARGET} or fewer in line`, 'INFERRED'],
  tomorrow: () => S.published ? ['Published', `goes out at 5:00 PM`, 'COMMITTED'] : [`${decided()} of ${S.changes.length}`, 'changes decided for tomorrow', 'COMMITTED'],
};
const TAGC = { FORECAST: 'fc', INFERRED: 'fc', COMMITTED: 'cm', VERIFIED: 'cm' };
const tag = t => `<span class="tag ${TAGC[t] || ''}">${t}</span>`;

/* what each app asks of you right now, in a line */
const ASKS = {
  floor: () => { const w = waiting(); return w.length ? { h: `Table ${w[0].id}: ${w[0].what.toLowerCase()}`, b: `${word(w.length)} ${plural(w.length, 'table wants', 'tables want')} you. Swipe each one when it is handled.`, t: 'COMMITTED' } : { h: 'Every table is settled', b: `${S.settledBefore + S.tables.length} settled this hour.`, t: 'COMMITTED' }; },
  kitchen: () => { const s = S.stock.filter(x => !covered(x)).sort((a, b) => runOut(a) - runOut(b))[0]; return s ? { h: `${cap(s.p)} run out at ${hm(runOut(s))}`, b: `Fire ${need(s)} now and they last to ${hm(LUNCH_END)}.`, t: 'FORECAST' } : { h: 'Every dish lasts through lunch', b: `Nothing runs out before ${hm(LUNCH_END)} at this pace.`, t: 'FORECAST' }; },
  building: () => { const o = S.outlets.slice().sort((a, b) => lineNow(b) - lineNow(a))[0]; return lineNow(o) > TARGET ? { h: `The ${o.n.toLowerCase()} line is ${lineNow(o)} deep`, b: `Drag a person onto it. Each one takes about three off the line in ten minutes.`, t: 'INFERRED' } : { h: 'Every line is short', b: `No outlet has more than ${TARGET} waiting.`, t: 'INFERRED' }; },
  tomorrow: () => S.published ? { h: 'Tomorrow is published', b: `${word(approved())} ${plural(approved(), 'change goes', 'changes go')} out at 5:00 PM.`, t: 'COMMITTED' }
    : decided() === S.changes.length ? { h: approved() ? `${word(approved())} ${plural(approved(), 'change is', 'changes are')} ready to publish` : 'Every change is held', b: approved() ? 'Hold the long key to publish for 5:00 PM.' : 'Tomorrow keeps today’s versions.', t: 'COMMITTED' }
    : { h: `${word(S.changes.length - decided())} ${plural(S.changes.length - decided(), 'change waits', 'changes wait')} for you`, b: 'Approve or hold each one. They go out at 5:00 PM.', t: 'COMMITTED' },
};
const needsCount = () => (waiting().length ? 1 : 0) + (S.stock.some(s => !covered(s)) ? 1 : 0) + (S.outlets.some(o => lineNow(o) > TARGET) ? 1 : 0) + (!S.published ? 1 : 0);

/* ---------- glyphs ---------- */
const I = {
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

/* ---------- home: read at the top, act in the lower half ---------- */
const RADII = [92, 80, 68, 56];
const C = r => 2 * Math.PI * r;
function homeHTML() {
  const n = needsCount();
  return `<div class="scroll" id="homeScroll">
    <div class="hello" data-g="reach">
      <div class="row"><span class="eyebrow">${esc(DAY)} · Lunch service</span><span class="tag">Sample</span></div>
      <h1 class="h1" id="homeH">${n ? `${word(n)} ${plural(n, 'thing wants', 'things want')} you` : 'The house is settled'}</h1>
    </div>
    <div class="pulse" id="pulse" data-g="pulse" role="img" aria-label="Four rings, one for each app">
      <svg viewBox="0 0 200 200" aria-hidden="true">
                ${APPS.map((a, i) => `<circle class="tr" cx="100" cy="100" r="${RADII[i]}"/>`).join('')}
        ${APPS.map((a, i) => `<circle class="arc" data-r="${a.id}" cx="100" cy="100" r="${RADII[i]}" stroke="${a.c}" stroke-linecap="round" stroke-dasharray="${C(RADII[i]).toFixed(2)}" stroke-dashoffset="${C(RADII[i]).toFixed(2)}" transform="rotate(-90 100 100)"/>`).join('')}
        ${APPS.map(a => `<circle class="head" data-h="${a.id}" r="2.6" fill="${a.c}" stroke="#fff" stroke-opacity=".7" stroke-width=".8" cx="100" cy="8"/>`).join('')}
      </svg>
      <div class="ctr" id="ctr"></div>
    </div>
    <div class="deck" id="deck" aria-label="The four apps">${APPS.map((a, i) => cardHTML(a, i)).join('')}</div>
    <p class="hint">Hold any corner, slide, lift</p>
  </div>`;
}
function cardHTML(a, i) {
  const k = ASKS[a.id]();
  return `<div class="card glass press" data-g="card" data-app="${a.id}" data-i="${i}" role="button" tabindex="0" aria-label="${esc(a.name)}: ${esc(k.h)}" style="--c:${a.c}">
    <div class="ct"><span class="eyebrow"><i></i>${esc(a.app)}</span>${tag(k.t)}</div>
    <h2 class="h2">${esc(k.h)}</h2>
    <p class="body">${esc(k.b)}</p>
    <div class="foot"><span class="small">${esc(a.name)}</span><span class="open">Open ${I.chev}</span></div>
  </div>`;
}
function paintPulse() {
  const p = ringP(), svg = $('#pulse svg'); if (!svg) return;
  APPS.forEach((a, i) => {
    const r = RADII[i], c = C(r), v = clamp(p[a.id], 0, 1), arc = $(`.arc[data-r=${a.id}]`, svg), head = $(`.head[data-h=${a.id}]`, svg);
    arc.style.strokeDashoffset = (c * (1 - v)).toFixed(2);
    const ang = -Math.PI / 2 + v * Math.PI * 2;
    head.setAttribute('cx', (100 + r * Math.cos(ang)).toFixed(2)); head.setAttribute('cy', (100 + r * Math.sin(ang)).toFixed(2));
    head.style.opacity = v > .01 ? 1 : 0;
  });
  centerIdle();
}
let readTimer = 0;
function centerIdle() {
  if (S.reading) return;
  const ctr = $('#ctr'); if (!ctr) return;
  ctr.innerHTML = `<span class="eyebrow">Touch the rings</span><b class="num" style="font-family:var(--serif);font-weight:300">${hm(nowMin())}</b><span>Lunch service</span>`;
}
function centerRead(id) {
  const [big, line, t] = RING_READ[id](), ctr = $('#ctr');
  ctr.innerHTML = `<span class="eyebrow" style="color:${APP[id].c}">${esc(APP[id].name)}</span><b>${esc(big)}</b><span>${esc(line)}</span>${tag(t)}`;
  $$('#pulse .arc').forEach(a => a.classList.toggle('on', a.dataset.r === id));
}
function refreshHome() {
  if (!$('#v-home').children.length) return;
  const n = needsCount();
  $('#homeH').textContent = n ? `${word(n)} ${plural(n, 'thing wants', 'things want')} you` : 'The house is settled';
  $$('#deck .card').forEach(el => { const a = APP[el.dataset.app]; el.outerHTML = cardHTML(a, +el.dataset.i); });
  applyMethod(); paintPulse(); tiltDeck();
}

/* the deck: a native scroller that snaps; cards turn a little as they pass */
let deckRaf = 0;
function tiltDeck() {
  const d = $('#deck'); if (!d || vHome.hidden) return;
  const r = d.getBoundingClientRect(), cx = r.left + r.width / 2; let best = 0, bd = 1e9;
  $$('.card', d).forEach((c, i) => {
    const cr = c.getBoundingClientRect(), t = clamp((cr.left + cr.width / 2 - cx) / cr.width, -1, 1);
    c.style.setProperty('--t', t.toFixed(3)); c.style.setProperty('--a', Math.abs(t).toFixed(3));
    const dist = Math.abs(cr.left - r.left - parseFloat(getComputedStyle(d).paddingLeft)); if (dist < bd) { bd = dist; best = i; }
  });
  if (best !== S.card) { S.card = best; setBead(best); if (!railScrub) fx.detent(); }
}
function deckTo(i, smooth = true) {
  const d = $('#deck'); if (!d) return; const c = $$('.card', d)[i]; if (!c) return;
  d.scrollTo({ left: c.offsetLeft - parseFloat(getComputedStyle(d).paddingLeft), behavior: smooth && !PREF.still ? 'smooth' : 'auto' });
}

/* ---------- the mid key: the rail on Home, the one commitment inside an app ---------- */
function railHTML() {
  return `<div class="rail glass" data-g="rail" role="tablist" aria-label="Places">
    <span class="bead" style="--bi:${S.card}"></span>
    ${APPS.map((a, i) => `<button role="tab" data-i="${i}" aria-selected="${i === S.card}" style="--c:${a.c}">${esc(a.name)}</button>`).join('')}
  </div>`;
}
const setBead = i => { const r = $('.rail'); if (!r) return; r.querySelector('.bead').style.setProperty('--bi', i); $$('button', r).forEach((b, j) => b.setAttribute('aria-selected', j === i)); };
const holdHTML = (id, label, ready, full) => `<div class="hold glass" data-g="hold" data-h="${id}" role="button" tabindex="0" aria-disabled="${!ready}" data-full="${esc(full)}" data-label="${esc(label)}">
  <span class="lb">${esc(label)}</span><span class="fill" aria-hidden="true"><span class="lb">${esc(label)}</span></span></div>`;
function paintMid() {
  if (S.view === 'home') mid.innerHTML = railHTML();
  else if (S.view === 'floor') mid.innerHTML = `<button class="hold glass" data-a="walkIn" style="text-align:center">Seat a walk-in</button>`;
  else if (S.view === 'kitchen') { const s = S.stock.find(x => x.id === S.pickId); mid.innerHTML = holdHTML('fire', `Hold to fire ${S.pickN} ${s.u}`, S.pickN > 0, `Lift to fire ${S.pickN}`); }
  else if (S.view === 'building') { const n = S.moves.length; mid.innerHTML = holdHTML('moves', n ? `Hold to send ${word(n, 1)} ${plural(n, 'move', 'moves')}` : 'Drag a person first', n > 0, `Lift to send ${plural(n, 'it', 'them')}`); }
  else if (S.view === 'tomorrow') {
    const a = approved(), all = decided() === S.changes.length;
    mid.innerHTML = S.published ? `<div class="hold glass" style="text-align:center;color:var(--ink2)">Published for 5:00 PM</div>`
      : holdHTML('publish', all ? (a ? `Hold to publish ${word(a, 1)} ${plural(a, 'change', 'changes')}` : 'Every change is held') : `Decide ${word(S.changes.length - decided(), 1)} more`, all && a > 0, `Lift to publish`);
  }
  applyMethod();
}

/* ---------- inside an app ---------- */
const APPV = {
  floor() {
    const w = waiting();
    return `<div class="ahead" data-g="reach"><span class="eyebrow">TABLESIDE · Floor</span>
      <h1 class="h1">${w.length ? `${word(w.length)} ${plural(w.length, 'table wants', 'tables want')} you` : 'Every table is settled'}</h1>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="body">38 seated, 52 booked by 1:30 PM</span>${tag('COMMITTED')}</div></div>
      <div class="list" id="rows">${S.tables.filter(t => !t.st).map(t => `<div class="sw-row" data-id="${t.id}">
        <div class="sw-under r"><span>${I.check} Handled</span><span></span></div>
        <div class="sw-face glass" data-g="swipe" data-kind="table" data-id="${t.id}">
          <span class="tno">${t.id}</span><span class="lb"><b>${esc(t.what)}</b><span>${t.g} guests · ${esc(t.d)}</span></span><span class="t">${t.since} min</span></div></div>`).join('')}</div>
      <p class="hint" style="margin-top:21px">${w.length ? 'Swipe right when handled, left to call a manager' : 'New tables land here as they need you'}</p>`;
  },
  kitchen() {
    const s = S.stock.find(x => x.id === S.pickId);
    return `<div class="ahead" data-g="reach"><span class="eyebrow">OUI CHEF · Kitchen</span><h1 class="h1">${esc(ASKS.kitchen().h)}</h1>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="body">At the pace of the last 30 minutes</span>${tag('FORECAST')}</div></div>
      <div class="pick glass" style="border-radius:28px">
        <div class="wheel" aria-label="How many to fire"><div class="sc" id="wheel"><div class="sp"></div>${Array.from({ length: 15 }, (_, i) => `<div class="it" data-n="${i * 2 + 2}">${i * 2 + 2}</div>`).join('')}<div class="sp"></div></div></div>
        <div class="lb"><span class="eyebrow">Fire a batch</span><b id="pickN">${esc(s.n)}</b><span class="small" id="pickLine"></span></div>
      </div>
      <div class="sec"><span class="eyebrow">Stock against the lunch pace</span><span class="small">Tap to choose</span></div>
      <div class="bars" id="bars">${S.stock.map(barHTML).join('')}</div>`;
  },
  building() {
    return `<div class="ahead" data-g="reach"><span class="eyebrow">F&amp;BI COMMAND · Building</span><h1 class="h1">${esc(ASKS.building().h)}</h1>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="body">Lines now, and in ten minutes</span>${tag('INFERRED')}</div></div>
      <div class="outlets" id="outlets">${S.outlets.map(outletHTML).join('')}</div>
      <div class="sec"><span class="eyebrow">Who can move</span><span class="small">Drag onto an outlet</span></div>
      <div class="crew" id="crew">${S.crew.map(mateHTML).join('')}</div>`;
  },
  tomorrow() {
    return `<div class="ahead" data-g="reach"><span class="eyebrow">POCKET OPS · Tomorrow</span><h1 class="h1">${esc(ASKS.tomorrow().h)}</h1>
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="body">Publication goes out at 5:00 PM</span>${tag('COMMITTED')}</div></div>
      <div class="list" id="rows">${S.changes.map(c => `<div class="sw-row chg" data-id="${c.id}">
        <div class="sw-under r"><span>${I.check} Approve</span><span></span></div>
        <div class="sw-face glass" data-g="swipe" data-kind="change" data-id="${c.id}">
          <span class="lb"><b>${esc(c.n)}</b><span>${esc(c.d)}</span></span><span class="st">${c.st === 'approved' ? '<span class="pill sage">Approved</span>' : c.st === 'held' ? '<span class="pill amber">Held</span>' : '<span class="pill">Waiting</span>'}</span></div></div>`).join('')}</div>
      <p class="hint" style="margin-top:21px">${S.published ? 'Published. Changes after this ask for approval again' : 'Swipe right to approve, left to hold'}</p>`;
  },
};
function barHTML(s) {
  const r = runOut(s), cov = clamp((r - START) / (LUNCH_END - START), 0, 1), ok = covered(s);
  return `<button class="bar glass ${s.id === S.pickId ? 'sel' : ''}" data-a="pick" data-id="${s.id}" style="--c:${ok ? 'var(--sage)' : 'var(--amber)'}" aria-pressed="${s.id === S.pickId}">
    <b>${esc(s.n)}</b><span class="num">${s.left + s.fired} left · ${ok ? 'lasts' : 'out at'} ${hm(r)}</span>
    <span class="meter"><i style="transform:scaleX(${cov.toFixed(3)})"></i></span></button>`;
}
function outletHTML(o) {
  const now = lineNow(o), soon = lineSoon(o), mv = S.moves.filter(m => m.to === o.id).map(m => m.who), here = o.staff.filter(n => !S.moves.some(m => m.who === n && m.from === o.id) && !S.movesDone.some(m => m.who === n && m.from === o.id));
  const arrived = S.movesDone.filter(m => m.to === o.id).map(m => m.who);
  return `<div class="out glass" data-o="${o.id}"><b>${esc(o.n)}</b>
    <span class="ln"><strong>${now}</strong><span>in line</span></span>${soon !== now ? `<span class="soon">About ${soon} in ten minutes</span>` : ''}
    <span class="who">${[...here, ...arrived].map(n => `<span>${esc(n)}</span>`).join('')}${mv.map(n => `<span class="new">${esc(n)}</span>`).join('')}</span></div>`;
}
function mateHTML(m) {
  const moving = S.moves.find(x => x.who === m.who), done = S.movesDone.find(x => x.who === m.who);
  const at = S.outlets.find(o => o.id === (done ? done.to : m.at)).n;
  return `<div class="mate glass ${moving || done ? 'moved' : ''}" data-g="${moving || done ? '' : 'mate'}" data-who="${esc(m.who)}" aria-label="${esc(m.who)}, ${esc(m.role)}">
    <span class="av">${esc(m.who.split(' ').map(x => x[0]).join(''))}</span><span class="lb"><b>${esc(m.who)}</b><span>${esc(m.role)} · ${moving ? `to ${esc(S.outlets.find(o => o.id === moving.to).n)}` : esc(at)}</span></span></div>`;
}

/* ---------- moving between places ---------- */
const vHome = $('#v-home'), vApp = $('#v-app');
function goHome(e) {
  if (S.view === 'home') { deckTo(S.card); return; }
  S.view = 'home'; S.reach = false; setReach(0);
  vApp.classList.remove('in'); vApp.classList.add('out');
  setTimeout(() => { vApp.hidden = true; vApp.classList.remove('out'); vApp.innerHTML = ''; }, 340);
  vHome.hidden = false; vHome.style.setProperty('--fx', '0px'); vHome.style.setProperty('--fy', '-13px');
  vHome.classList.remove('in'); void vHome.offsetWidth; vHome.classList.add('in');
  refreshHome(); deckTo(S.card, false); paintMid(); paintBack();
}
function openApp(id, fromEl) {
  const i = APPS.findIndex(a => a.id === id); if (i < 0) return;
  S.view = id; S.card = i; S.reach = false; setReach(0);
  if (id === 'kitchen' && !S.pickN) S.pickN = clamp(need(S.stock.find(x => x.id === S.pickId)) || 12, 2, 30);
  vApp.innerHTML = `<div class="scroll" id="appScroll">${APPV[id]()}</div><div class="edge" data-g="edge" aria-hidden="true" style="position:absolute;left:0;top:0;bottom:0;width:21px;z-index:6;touch-action:none"></div>`;
  const ar = app.getBoundingClientRect();
  if (fromEl) { const r = fromEl.getBoundingClientRect(); vApp.style.setProperty('--fx', `${Math.round(r.left + r.width / 2 - ar.left - ar.width / 2) * .4}px`); vApp.style.setProperty('--fy', `${Math.round(r.top + r.height / 2 - ar.top - ar.height / 2) * .4}px`); }
  else { vApp.style.setProperty('--fx', '0px'); vApp.style.setProperty('--fy', '21px'); }
  vApp.hidden = false; vApp.classList.remove('out', 'in'); void vApp.offsetWidth; vApp.classList.add('in');
  vHome.hidden = true;
  paintMid(); paintBack(); afterApp(id);
}
function afterApp(id) {
  if (id === 'kitchen') initWheel();
}
const paintBack = () => { const b = $('.k-back'); b.setAttribute('aria-hidden', S.view === 'home'); b.tabIndex = S.view === 'home' ? -1 : 0; };
function rerenderApp() { if (S.view === 'home') return; const sc = $('#appScroll'), top = sc ? sc.scrollTop : 0; $('#appScroll').innerHTML = APPV[S.view](); $('#appScroll').scrollTop = top; paintMid(); afterApp(S.view); }

/* ---------- reach: pull the frame down so the top keys come to your thumb ---------- */
const unreach = () => { if (S.reach) { S.reach = false; setReach(0); } };
const reachPx = () => Math.round(app.clientHeight * .36);
function setReach(px, dragging) { stage.classList.toggle('drag', !!dragging); root.style.setProperty('--reach', px + 'px'); stage.classList.toggle('reached', px > 0 && !dragging); }

/* ---------- the wheel ---------- */
let wheelLast = 0;
function initWheel() {
  const w = $('#wheel'); if (!w) return;
  const items = $$('.it', w), idx = Math.max(0, items.findIndex(x => +x.dataset.n === S.pickN));
  w.scrollTop = idx * 55; wheelLast = idx; paintPick();
  let raf = 0;
  w.addEventListener('scroll', () => {
    cancelAnimationFrame(raf); raf = requestAnimationFrame(() => {
      const i = clamp(Math.round(w.scrollTop / 55), 0, items.length - 1);
      items.forEach((it, j) => { const d = Math.abs(j - w.scrollTop / 55); it.style.transform = `scale(${(1 - Math.min(d, 2) * .12).toFixed(3)})`; it.style.opacity = (1 - Math.min(d, 2) * .32).toFixed(2); });
      if (i !== wheelLast) { wheelLast = i; S.pickN = +items[i].dataset.n; fx.detent(); paintPick(); paintMid(); }
    });
  }, { passive: true });
  w.dispatchEvent(new Event('scroll'));
}
function paintPick() {
  const s = S.stock.find(x => x.id === S.pickId), l = $('#pickLine'); if (!l) return;
  const ready = nowMin() + s.batch, out = runOut(s), after = START + (s.left + s.fired + S.pickN) / s.pace, gap = Math.max(0, Math.round(ready - out));
  $('#pickN').textContent = s.n;
  l.textContent = `${S.pickN} ready at ${hm(ready)}, then they last to ${hm(after)}${gap ? `. The line goes without for about ${gap} minutes` : ''}.`;
}

/* ---------- the fan of choices at each corner ---------- */
const FANS = {
  leaf: { cap: 'Slide to a place, lift to open', items: () => [{ k: 'home', l: 'Home', s: 'Lilli Lab' }, ...APPS.map(a => ({ k: a.id, l: a.name, s: a.app, c: a.c }))],
    pick: (it, e) => { fx.nav(e); it.k === 'home' ? goHome(e) : openApp(it.k); } },
  invite: { cap: 'Slide to choose, lift to send', items: () => [{ k: 'mate', l: 'Invite a teammate', s: 'QUID' }, { k: 'guest', l: 'Hand to a guest', s: 'Guest view' }, { k: 'share', l: 'Share this view', s: 'Link' }],
    pick: (it, e) => { fx.sel(e); toast(it.k === 'mate' ? 'Invite ready. This is a sample, so nothing was sent.' : it.k === 'guest' ? 'Guest view opens on a handed phone. Sample only.' : 'A link to this view is ready. Sample only.'); } },
  pearl: { cap: 'Slide through the looks, lift to keep one', items: () => LOOKS.map(([k, l, g]) => ({ k, l, sw: g })),
    preview: it => showLook(it ? it.k : PREF.look), pick: (it, e) => { setLook(it.k); fx.sel(e); toast(`${it.l}, kept on this device.`); } },
  lotus: { cap: 'Slide to a question, lift to ask', items: () => Object.entries(ASK).map(([k, q]) => ({ k, l: q.q })),
    pick: (it, e) => { fx.sel(e); openAsk(it.k); } },
};
const fanEl = $('#fan');
const Fan = {
  k: null, items: [], sel: -1, sticky: false,
  open(k, keyEl) {
    const def = FANS[k]; this.k = k; this.items = def.items(); this.sel = -1; this.sticky = false;
    const ar = app.getBoundingClientRect(), kr = keyEl.getBoundingClientRect(), top = k === 'leaf' || k === 'invite', right = k === 'invite' || k === 'lotus';
    this.kx = kr.left + kr.width / 2; this.ky = kr.top + kr.height / 2; this.top = top;
    const R = 377, ROW = 58, W = ar.width;
    let html = '';
    this.items.forEach((it, i) => {
      const off = i * ROW + 25, dx = R - Math.sqrt(R * R - off * off);
      const y = top ? kr.bottom - ar.top + 21 + i * ROW : kr.top - ar.top - 21 - 50 - i * ROW;
      const side = right ? `right:${Math.round(21 + dx)}px` : `left:${Math.round(21 + dx)}px`;
      html += `<button class="fp glass" data-a="fanPick" data-i="${i}" tabindex="-1" style="top:${Math.round(y)}px;${side};--d:${(i * .034).toFixed(3)}s">${it.sw ? `<span class="sw" style="background:${it.sw}"></span>` : it.c ? `<span class="sw" style="background:${it.c};width:8px;height:8px"></span>` : ''}${esc(it.l)}${it.s ? ` <small>${esc(it.s)}</small>` : ''}</button>`;
    });
    const n = this.items.length, capY = top ? kr.bottom - ar.top + 21 + n * ROW + 8 : kr.top - ar.top - 21 - 50 - (n - 1) * ROW - 34;
    fanEl.style.setProperty('--kx', `${Math.round(this.kx - ar.left)}px`); fanEl.style.setProperty('--ky', `${Math.round(this.ky - ar.top)}px`);
    fanEl.innerHTML = `<div class="scrim" data-a="fanClose"></div><span class="halo"></span>${html}<p class="cap" style="top:${Math.round(capY)}px">${esc(def.cap)}</p>`;
    /* each pill flies out of its key */
    $$('.fp', fanEl).forEach(p => { const r = p.getBoundingClientRect(); p.style.setProperty('--ox', `${Math.round(this.kx - (r.left + r.width / 2))}px`); p.style.setProperty('--oy', `${Math.round(this.ky - (r.top + r.height / 2))}px`); });
    void fanEl.offsetWidth; fanEl.classList.add('open');
    if (k === 'lotus') $('.k-lotus').classList.add('bloom');
    H.fire(8, null); Snd.nav();
  },
  pick(x, y) {
    if (!fanEl.classList.contains('open')) return;
    let i = -1;
    if (Math.hypot(x - this.kx, y - this.ky) > 34) {
      let bd = 1e9; $$('.fp', fanEl).forEach((p, j) => { const r = p.getBoundingClientRect(), d = Math.abs(y - (r.top + r.height / 2)); if (d < bd) { bd = d; i = j; } });
      if (bd > 89) i = -1;
    }
    if (i !== this.sel) {
      this.sel = i; $$('.fp', fanEl).forEach((p, j) => p.classList.toggle('on', j === i));
      if (i >= 0) fx.detent();
      if (FANS[this.k].preview) FANS[this.k].preview(i >= 0 ? this.items[i] : null);
    }
  },
  choose(i, e) { const it = this.items[i], def = FANS[this.k]; this.close(true); unreach(); if (it) def.pick(it, e); },
  stay() { this.sticky = true; $$('.fp', fanEl).forEach(p => p.tabIndex = 0); const f = $('.fp', fanEl); if (f) f.focus({ preventScroll: true }); },
  close(chosen) {
    if (!this.k) return;
    if (!chosen && FANS[this.k].preview) FANS[this.k].preview(null);
    fanEl.classList.remove('open'); $('.k-lotus').classList.remove('bloom');
    const k = this.k; this.k = null; setTimeout(() => { if (!Fan.k) fanEl.innerHTML = '<div class="scrim"></div>'; }, 420); return k;
  },
};

/* ---------- the lotus: questions answered from what this device holds, each tagged with its kind of claim ---------- */
const ASK = {
  next: { q: 'What needs me next', a: () => {
    const out = [], w = waiting(), s = S.stock.filter(x => !covered(x)).sort((a, b) => runOut(a) - runOut(b))[0], o = S.outlets.filter(x => lineNow(x) > TARGET).sort((a, b) => lineNow(b) - lineNow(a))[0];
    if (w.length) out.push([`Table ${w[0].id}: ${w[0].what.toLowerCase()}`, `${w[0].since} minutes. ${word(w.length - 1)} more ${plural(w.length - 1, 'table', 'tables')} after it.`, 'COMMITTED']);
    if (s) out.push([`${cap(s.p)} run out at ${hm(runOut(s))}`, `Fire ${need(s)} to last to ${hm(LUNCH_END)}.`, 'FORECAST']);
    if (o) out.push([`The ${o.n.toLowerCase()} line is ${lineNow(o)} deep`, `${serving(o)} serving. Each person added takes about three off in ten minutes.`, 'INFERRED']);
    if (!S.published) out.push([`${word(S.changes.length - decided())} ${plural(S.changes.length - decided(), 'change', 'changes')} for tomorrow`, 'Approve or hold before 5:00 PM.', 'COMMITTED']);
    return out.length ? out : [['Nothing needs you right now', 'The house is settled.', 'COMMITTED']];
  } },
  line: { q: 'Where is the longest line', a: () => S.outlets.slice().sort((a, b) => lineNow(b) - lineNow(a)).map(o => [`${o.n}: ${lineNow(o)} in line`, lineSoon(o) !== lineNow(o) ? `About ${lineSoon(o)} in ten minutes with the moves you are making.` : `${serving(o)} serving.`, lineSoon(o) !== lineNow(o) ? 'FORECAST' : 'INFERRED']) },
  tmrw: { q: 'What changes tomorrow', a: () => S.changes.map(c => [c.n, c.st === 'approved' ? (S.published ? 'Published for 5:00 PM.' : 'Approved, waiting to publish.') : c.st === 'held' ? 'Held. Tomorrow keeps today’s version.' : 'Waiting for you.', 'COMMITTED']) },
  move: { q: 'Who can move', a: () => { const free = S.crew.filter(m => !S.moves.some(x => x.who === m.who) && !S.movesDone.some(x => x.who === m.who)); return free.length ? free.map(m => [`${m.who}, ${m.role.toLowerCase()}`, `At the ${S.outlets.find(o => o.id === m.at).n.toLowerCase()}, where ${lineNow(S.outlets.find(o => o.id === m.at))} wait.`, 'INFERRED']) : [['Everyone free has a place', 'No one else can move without opening a line.', 'INFERRED']]; } },
};

/* ---------- sheets ---------- */
const sheetRoot = $('#sheet'), sheetEl = $('.sheet', sheetRoot);
const Sheet = {
  open(html, label) { sheetEl.innerHTML = `<div class="grab" data-g="sheet" aria-hidden="true"></div>${html}`; sheetEl.setAttribute('aria-label', label); sheetRoot.style.setProperty('--sy', '0px'); sheetRoot.classList.add('open'); applyMethod(); },
  close() { sheetRoot.classList.remove('open'); sheetRoot.classList.remove('drag'); setTimeout(() => { if (!sheetRoot.classList.contains('open')) sheetEl.innerHTML = ''; }, 500); },
  get isOpen() { return sheetRoot.classList.contains('open'); },
};
function openAsk(k) {
  const head = `<div class="sh-h" data-g="sheet"><span class="eyebrow">The Wise Lotus · as of ${hm(nowMin())}</span><h2 class="h2">${k ? esc(ASK[k].q) : 'Ask'}</h2></div>`;
  if (!k) Sheet.open(head + `<div class="sh-b"><div class="qs">${Object.entries(ASK).map(([id, x]) => `<button data-a="askQ" data-q="${id}">${esc(x.q)}${I.chev}</button>`).join('')}</div>
    <p class="small" style="margin-top:21px">Hold the lotus to choose a question without opening this.</p></div>`, 'Ask');
  else Sheet.open(head + `<div class="sh-b">${ASK[k].a().map(([a, d, t]) => `<div class="answer"><p>${esc(a)}<small>${esc(d)}</small></p>${tag(t)}</div>`).join('')}
    <button class="hold glass" data-a="askQ" data-q="" style="margin-top:21px;text-align:center">Ask something else</button></div>`, ASK[k].q);
}
function openYou() {
  const seg = (k, opts) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button data-a="pref" data-k="${k}" data-v="${v}" aria-pressed="${String(prefVal(k)) === v}">${esc(l)}</button>`).join('')}</div>`;
  Sheet.open(`<div class="sh-h" data-g="sheet"><span class="eyebrow">You</span><h2 class="h2">Nadia R.</h2><span class="small">Operations lead · sample person</span></div>
    <div class="sh-b">
      <div class="opt-row"><span class="eyebrow">Look</span><div class="looks">${LOOKS.map(([k, l, g]) => `<button data-a="look" data-v="${k}" aria-pressed="${PREF.look === k}"><i style="background:${g}"></i>${esc(l)}</button>`).join('')}</div></div>
      <div class="opt-row"><span class="eyebrow">Haptics</span>${seg('haptics', [['true', 'On'], ['false', 'Off']])}</div>
      <div class="opt-row"><span class="eyebrow">Sound</span>${seg('sound', [['true', 'On'], ['false', 'Off']])}<span class="small">Shared with every Lilli page on this device.</span></div>
      <div class="opt-row"><span class="eyebrow">Motion</span>${seg('still', [['false', 'Full'], ['true', 'Still']])}</div>
      <div class="opt-row"><span class="eyebrow">On iPhone, the tap comes from</span>${seg('method', [['A', 'The same instant'], ['B', 'A switch under your finger']])}
        <span class="small">The same instant is how ONEARTH does it. Try each pad below to compare.</span></div>
      <div class="opt-row"><span class="eyebrow">Feel test</span><div class="pads">
        <button class="pad glass" data-a="padA">A · Same instant<small>A hidden switch, clicked in your tap</small></button>
        <div class="pad glass" data-a="padB" role="button" tabindex="0">B · Under your finger<small>A real switch over this pad</small><input type="checkbox" switch class="hxo" tabindex="-1" aria-hidden="true"></div>
        <label class="pad glass" for="hxC" data-a="padC">C · Label, hidden<small>This pad is the switch’s label</small></label><input type="checkbox" switch id="hxC" tabindex="-1" aria-hidden="true" style="display:none">
        <label class="pad glass" for="hxD" data-a="padD">D · Label, clipped<small>The switch is clipped to nothing</small></label><input type="checkbox" switch id="hxD" class="hxc" tabindex="-1" aria-hidden="true">
      </div><span class="small">Ringer on, Low Power Mode off, System Haptics on. These pads make the tap one way each, as in the Black Pearl test.</span></div>
      <div class="opt-row"><span class="eyebrow">The grammar</span><div class="qs" style="pointer-events:none">${[
        ['Tap a corner', 'Its main action'], ['Hold a corner', 'Every choice, then slide and lift'], ['Flick out of a corner', 'Choose without waiting'],
        ['Double-tap the leaf', 'Back'], ['Pull the top down', 'The top keys come to your thumb'], ['Slide the rail, then pause', 'The place opens'],
        ['Swipe a row', 'Right to settle, left to hold or call'], ['Hold a long key', 'It fills; lift to commit'], ['Drag from the left edge', 'Back'],
      ].map(([a, b]) => `<button tabindex="-1">${esc(a)}<span class="small" style="font-family:var(--sans)">${esc(b)}</span></button>`).join('')}</div></div>
      <div class="tie">${labMark(21)}${powered()}<span class="small">Sample building, people and clock. Nothing leaves this device.</span></div>
    </div>`, 'You');
}
const prefVal = k => PREF[k];
function openInvite() {
  Sheet.open(`<div class="sh-h" data-g="sheet"><span class="eyebrow">Invite</span><h2 class="h2">Bring someone in</h2></div>
    <div class="sh-b"><div class="qs">${FANS.invite.items().map((it, i) => `<button data-a="invitePick" data-i="${i}">${esc(it.l)}${I.chev}</button>`).join('')}</div>
    <p class="small" style="margin-top:21px">Hold Invite to choose without opening this.</p></div>`, 'Invite');
}
function openWalkIn() {
  Sheet.open(`<div class="sh-h" data-g="sheet"><span class="eyebrow">TABLESIDE · Walk-in</span><h2 class="h2">How many</h2></div>
    <div class="sh-b"><div class="pads" style="grid-template-columns:repeat(4,minmax(0,1fr))">${[1, 2, 3, 4, 5, 6, 7, 8].map(n => `<button class="pad glass" data-a="seat" data-n="${n}" style="align-items:center;font:300 30px/1 var(--serif)">${n}</button>`).join('')}</div>
    <p class="small" style="margin-top:21px">The floor finds the table that fits and holds it for the party.</p></div>`, 'Walk-in');
}

/* ---------- toast ---------- */
let toastT = 0, undoFn = null;
function toast(msg, undo) {
  const t = $('#toast'); undoFn = undo || null;
  t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button data-a="undo">Undo</button>' : ''}`;
  t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), undo ? 5500 : 3400);
}

/* ---------- taps: one table of actions ---------- */
let leafTaps = 0, leafT = 0;
const A = {
  key(d, e, el) {
    const k = el.dataset.k;
    if (k === 'leaf') {
      /* one tap: Home. Two: back. The first waits a breath to see if a second comes. */
      leafTaps++; clearTimeout(leafT);
      if (leafTaps === 2) { leafTaps = 0; fx.nav(e); back(e); return; }
      fx.tap(e); leafT = setTimeout(() => { leafTaps = 0; goHome(); }, 280); return;
    }
    if (k === 'back') { fx.nav(e); back(e); return; }
    if (k === 'invite') { fx.tap(e); openInvite(); return; }
    if (k === 'pearl') { fx.tap(e); openYou(); return; }
    if (k === 'lotus') { fx.tap(e); openAsk(''); }
  },
  card(d, e, el) { fx.nav(e); openApp(el.dataset.app, el); },
  fanPick(d, e) { Fan.choose(+d.i, e); },
  fanClose(d, e) { fx.tap(e); Fan.close(); },
  askQ(d, e) { fx.tap(e); openAsk(d.q); },
  look(d, e) { setLook(d.v); fx.sel(e); $$('.looks button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === d.v)); },
  pref(d, e) {
    const v = d.k === 'method' ? d.v : d.v === 'true';
    PREF[d.k] = v;
    store.set({ haptics: 'fingertip.haptics', sound: 'lilli.sound', still: 'fingertip.still', method: 'fingertip.method' }[d.k], d.k === 'method' ? v : (v ? 'on' : 'off'));
    if (d.k === 'still') root.classList.toggle('still', v);
    if (d.k === 'sound' && v) Snd.wake();
    if (d.k === 'method') applyMethod();
    $$(`.seg button[data-k=${d.k}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset.v === d.v));
    fx.sel(e);
  },
  padA(d, e, el) { if (PREF.haptics) H.sw(); felt(el); Snd.tap(); },
  padB(d, e, el) { felt(el); Snd.tap(); },
  padC(d, e, el) { felt(el); Snd.tap(); },
  padD(d, e, el) { felt(el); Snd.tap(); },
  invitePick(d, e) { Sheet.close(); FANS.invite.pick(FANS.invite.items()[+d.i], e); },
  pick(d, e) {
    S.pickId = d.id; const s = S.stock.find(x => x.id === d.id); S.pickN = clamp(need(s) || 12, 2, 30);
    fx.sel(e); rerenderApp();
  },
  walkIn(d, e) { fx.tap(e); openWalkIn(); },
  seat(d, e) {
    const n = +d.n, table = n <= 2 ? 12 : n <= 4 ? 18 : n <= 6 ? 24 : 40;
    fx.ok(e); Sheet.close(); toast(`Party of ${n} seated at table ${table}. Held for them for ten minutes.`);
  },
  undo(d, e) { fx.tap(e); if (undoFn) { const f = undoFn; undoFn = null; f(); } $('#toast').classList.remove('show'); },
};
const felt = el => { el.classList.remove('felt'); void el.offsetWidth; el.classList.add('felt'); };
function back(e) { if (Sheet.isOpen) { Sheet.close(); return; } if (S.view !== 'home') goHome(e); }

/* ---------- commitments ---------- */
const COMMIT = {
  fire(e) {
    const s = S.stock.find(x => x.id === S.pickId), n = S.pickN, ready = nowMin() + s.batch;
    s.fired += n; fx.ok(e);
    /* the wheel moves on to the next dish that runs out, with the number that carries it through lunch */
    const next = S.stock.filter(x => !covered(x)).sort((a, b) => runOut(a) - runOut(b))[0];
    if (next) { S.pickId = next.id; S.pickN = clamp(need(next), 2, 30); }
    rerenderApp(); refreshHome();
    toast(`${cap(String(n))} ${s.p} fired. Ready at ${hm(ready)}.`, () => { s.fired -= n; S.pickId = s.id; S.pickN = n; rerenderApp(); refreshHome(); });
  },
  moves(e) {
    const done = S.moves.splice(0); S.movesDone.push(...done); fx.ok(e); rerenderApp(); refreshHome();
    toast(`${word(done.length)} ${plural(done.length, 'move', 'moves')} sent. ${listJoin(done.map(m => m.who))} ${plural(done.length, 'has', 'have')} it on their phone.`, () => { done.forEach(m => S.movesDone.splice(S.movesDone.indexOf(m), 1)); S.moves.push(...done); rerenderApp(); refreshHome(); });
  },
  publish(e) {
    S.published = true; fx.ok(e); rerenderApp(); refreshHome();
    toast(`${word(approved())} ${plural(approved(), 'change', 'changes')} published for 5:00 PM.`, () => { S.published = false; rerenderApp(); refreshHome(); });
  },
};

/* ---------- gestures: one active touch at a time ---------- */
let act = null, swallowUntil = 0, railScrub = false;
const swallow = () => { swallowUntil = performance.now() + 350; };
const G = {
  /* a corner key: tap, hold for the fan, or flick straight into it */
  key: {
    down(a) { a.el.classList.add('down'); if (FANS[a.el.dataset.k]) a.timer = setTimeout(() => { a.fan = true; a.how = 'hold'; Fan.open(a.el.dataset.k, a.el); }, 550); },
    move(a, e) {
      if (!a.fan && FANS[a.el.dataset.k] && a.d > 13) { clearTimeout(a.timer); a.fan = true; a.how = 'flick'; Fan.open(a.el.dataset.k, a.el); }
      if (a.fan) Fan.pick(e.clientX, e.clientY);
    },
    up(a, e, cancel) {
      clearTimeout(a.timer); a.el.classList.remove('down');
      if (!a.fan) return; /* a tap: the click that follows does the work */
      swallow();
      if (cancel) { Fan.close(); return; }
      if (Fan.sel >= 0) Fan.choose(Fan.sel, e);
      else if (a.how === 'hold') { Fan.stay(); fx.tap(e); }
      else { Fan.close(); fx.tap(e); }
    },
  },
  /* the rail: slide along it; pause on a place and it opens */
  rail: {
    down(a, e) { railScrub = true; a.r = a.el.getBoundingClientRect(); a.i = -1; a.el.classList.add('scrub'); this.at(a, e.clientX); },
    at(a, x) {
      const i = clamp(Math.floor((x - a.r.left) / (a.r.width / 4)), 0, 3);
      if (i !== a.i) { if (a.i >= 0) fx.detent(); a.i = i; setBead(i); deckTo(i); clearTimeout(a.pause); a.pause = setTimeout(() => { a.opened = true; a.el.classList.remove('scrub'); railScrub = false; Snd.nav(); H.fire(8, null); openApp(APPS[i].id); }, 750); }
    },
    move(a, e) {
      if (!a.dir && a.d > 10) a.dir = Math.abs(a.dy) > Math.abs(a.dx) * 1.3 && a.dy > 0 ? 'down' : 'x';
      if (a.dir === 'down') { clearTimeout(a.pause); setReach(clamp(a.dy * .6, 0, reachPx() * 1.1), true); a.armed = a.dy > 89; return; }
      this.at(a, e.clientX);
    },
    up(a, e, cancel) {
      clearTimeout(a.pause); a.el.classList.remove('scrub'); railScrub = false;
      if (a.opened) { swallow(); return; }
      if (a.dir === 'down') { swallow(); if (a.armed && !cancel) { S.reach = true; setReach(reachPx()); fx.nav(e); } else setReach(0); return; }
      swallow(); if (!cancel) { fx.nav(e); S.card = a.i; deckTo(a.i); }
    },
  },
  /* hold to commit: the key fills; at full, lift to commit; lift early and nothing happens */
  hold: {
    down(a) {
      if (a.el.getAttribute('aria-disabled') === 'true') { a.off = true; return; }
      const dur = a.el.dataset.h === 'publish' ? 1300 : 1000; a.t = performance.now(); a.step = 0;
      const tick = () => {
        const p = clamp((performance.now() - a.t) / dur, 0, 1); a.el.style.setProperty('--p', p.toFixed(3));
        const st = Math.floor(p * 3); if (st > a.step) { a.step = st; fx.detent(); }
        if (p >= 1) { a.full = true; a.el.classList.add('full'); $$('.lb', a.el).forEach(l => l.textContent = a.el.dataset.full); Snd.nav(); H.fire([4, 30, 4], null); return; }
        a.raf = requestAnimationFrame(tick);
      };
      a.raf = requestAnimationFrame(tick);
    },
    move(a) { if (!a.off && a.d > 34 && !a.full) this.up(a, null, true); },
    up(a, e, cancel) {
      if (a.done) return; a.done = true; cancelAnimationFrame(a.raf); swallow();
      if (a.off) { fx.warn(e); toast(a.el.dataset.h === 'moves' ? 'Drag a person onto an outlet first.' : a.el.dataset.h === 'publish' ? 'Swipe each change right or left first.' : 'Choose a number first.'); return; }
      if (a.full && !cancel) { a.el.classList.add('done'); COMMIT[a.el.dataset.h](e); return; }
      a.el.style.transition = 'none'; const from = parseFloat(a.el.style.getPropertyValue('--p')) || 0, t0 = performance.now();
      const back = () => { const p = Math.max(0, from * (1 - (performance.now() - t0) / 260)); a.el.style.setProperty('--p', p.toFixed(3)); if (p > 0) requestAnimationFrame(back); };
      requestAnimationFrame(back); a.el.classList.remove('full'); $$('.lb', a.el).forEach(l => l.textContent = a.el.dataset.label);
      if (!cancel && performance.now() - a.t < 700) toast('Keep holding until it fills, then lift.');
    },
  },
  /* swipe a row: right to settle or approve, left to call a manager or hold; armed at 89 px */
  swipe: {
    capture: false,
    down(a) { a.x = 0; },
    move(a, e) {
      if (!a.dir) { if (a.d < 10) return; a.dir = Math.abs(a.dx) > Math.abs(a.dy) * 1.3 ? 'x' : 'y'; if (a.dir === 'x') { try { a.el.setPointerCapture(e.pointerId); } catch (x) {} a.el.classList.add('drag'); a.el.parentNode.classList.add('live'); clearTimeout(a.el.parentNode._lt); this.under(a); } }
      if (a.dir !== 'x') return;
      const dx = a.dx, lim = 144, x = Math.abs(dx) > lim ? Math.sign(dx) * (lim + (Math.abs(dx) - lim) * .3) : dx;
      a.el.style.setProperty('--x', `${x.toFixed(1)}px`);
      const side = x > 0 ? 'r' : 'l', armed = Math.abs(x) > 89;
      if (side !== a.side) { a.side = side; this.under(a); }
      if (armed !== !!a.armed) { a.armed = armed; $$('.sw-under span', a.el.parentNode).forEach(s => s.classList.toggle('arm', armed)); if (armed) fx.detent(); }
    },
    under(a) {
      const u = $('.sw-under', a.el.parentNode), kind = a.el.dataset.kind, right = (a.side || 'r') === 'r';
      u.className = `sw-under ${right ? 'r' : 'l'}`;
      u.innerHTML = right ? `<span>${I.check} ${kind === 'table' ? 'Handled' : 'Approve'}</span><span></span>` : `<span></span><span>${kind === 'table' ? 'Call a manager' : 'Hold'} ${kind === 'table' ? I.hand : I.pause}</span>`;
      if (a.armed) $$('span', u).forEach(s => s.classList.add('arm'));
    },
    up(a, e, cancel) {
      a.el.classList.remove('drag');
      if (a.dir !== 'x') return;
      swallow();
      if (!a.armed || cancel) { a.el.style.setProperty('--x', '0px'); const r = a.el.parentNode; r._lt = setTimeout(() => r.classList.remove('live'), 460); return; }
      const right = a.side === 'r', id = a.el.dataset.id, row = a.el.parentNode;
      if (a.el.dataset.kind === 'table') {
        const t = S.tables.find(x => String(x.id) === id); t.st = right ? 'done' : 'manager';
        right ? fx.ok(e) : fx.sel(e);
        a.el.style.setProperty('--x', `${right ? 110 : -110}%`);
        row.style.height = row.offsetHeight + 'px'; requestAnimationFrame(() => { row.classList.add('gone'); row.style.height = '0px'; row.style.marginBottom = '-8px'; });
        setTimeout(() => { rerenderApp(); refreshHome(); }, 380);
        toast(right ? `Table ${t.id} handled.` : `A manager is on the way to table ${t.id}.`, () => { t.st = ''; rerenderApp(); refreshHome(); });
      } else {
        const c = S.changes.find(x => x.id === id), was = c.st; c.st = right ? 'approved' : 'held';
        if (S.published) S.published = false;
        fx.sel(e); a.el.style.setProperty('--x', '0px'); setTimeout(() => { rerenderApp(); refreshHome(); }, 300);
        toast(right ? `Approved: ${c.n}.` : `Held: ${c.n}. Tomorrow keeps today’s version.`, () => { c.st = was; rerenderApp(); refreshHome(); });
      }
    },
  },
  /* drag a person onto an outlet */
  mate: {
    down(a) { a.rects = $$('.out').map(o => [o.dataset.o, o.getBoundingClientRect(), o]); },
    move(a, e) {
      if (!a.ghost) {
        if (a.d < 8) return;
        const r = a.el.getBoundingClientRect(), ar = app.getBoundingClientRect();
        a.ghost = a.el.cloneNode(true); a.ghost.classList.add('ghost'); a.ghost.removeAttribute('data-g');
        a.ghost.style.left = `${r.left - ar.left}px`; a.ghost.style.top = `${r.top - ar.top}px`; a.ghost.style.width = `${r.width}px`; app.appendChild(a.ghost);
        a.el.classList.add('lift'); fx.detent(); Snd.nav();
      }
      a.ghost.style.setProperty('--gx', `${a.dx}px`); a.ghost.style.setProperty('--gy', `${a.dy}px`);
      const hit = a.rects.find(([, r]) => e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom);
      const id = hit ? hit[0] : null;
      if (id !== a.over) { a.over = id; a.rects.forEach(([o, , el]) => el.classList.toggle('hot', o === id)); if (id) fx.detent(); }
    },
    up(a, e, cancel) {
      if (!a.ghost) { if (!cancel && a.d < 8) toast('Drag them onto an outlet to move them.'); return; }
      swallow(); a.rects.forEach(([, , el]) => el.classList.remove('hot'));
      const who = a.el.dataset.who, m = S.crew.find(x => x.who === who);
      if (a.over && a.over !== m.at && !cancel) {
        a.ghost.remove(); S.moves.push({ who, from: m.at, to: a.over }); fx.sel(e); rerenderApp();
      } else {
        a.ghost.style.transition = 'transform .4s var(--ease)'; a.ghost.style.setProperty('--gx', '0px'); a.ghost.style.setProperty('--gy', '0px');
        setTimeout(() => { a.ghost.remove(); a.el.classList.remove('lift'); }, 400); if (a.over === m.at) toast(`${who} is already there.`);
      }
    },
  },
  /* touch the rings and slide to read each one */
  pulse: {
    down(a, e) { S.reading = true; clearTimeout(readTimer); $('#pulse').classList.add('reading'); a.r = $('#pulse svg').getBoundingClientRect(); this.at(a, e); },
    at(a, e) {
      const s = a.r.width / 200, d = Math.hypot(e.clientX - (a.r.left + a.r.width / 2), e.clientY - (a.r.top + a.r.height / 2)) / s;
      let id = null, bd = 9; APPS.forEach((ap, i) => { const dd = Math.abs(d - RADII[i]); if (dd < bd) { bd = dd; id = ap.id; } });
      if (d < 40) id = a.ring || null;
      if (id && id !== a.ring) { a.ring = id; centerRead(id); fx.detent(); }
    },
    move(a, e) { this.at(a, e); },
    up(a, e) {
      if (a.ring) { swallow(); fx.tap(e); if (a.d < 8 && performance.now() - a.t0 < 300) { deckTo(APPS.findIndex(x => x.id === a.ring)); } }
      readTimer = setTimeout(() => { S.reading = false; const p = $('#pulse'); if (p) p.classList.remove('reading'); $$('#pulse .arc').forEach(x => x.classList.remove('on')); centerIdle(); }, 2600);
    },
  },
  /* a card: press feedback; the click opens it */
  card: { capture: false, down(a) { a.el.classList.add('down'); }, move(a) { if (a.d > 8) a.el.classList.remove('down'); }, up(a) { a.el.classList.remove('down'); } },
  /* pull the top of a view down: reach */
  reach: {
    capture: false,
    move(a, e) {
      if (!a.dir) { if (a.d < 10) return; const sc = a.el.closest('.scroll'); a.dir = a.dy > 0 && Math.abs(a.dy) > Math.abs(a.dx) * 1.3 && (!sc || sc.scrollTop <= 0) ? 'down' : 'no'; if (a.dir === 'down') try { a.el.setPointerCapture(e.pointerId); } catch (x) {} }
      if (a.dir !== 'down') return;
      const base = S.reach ? reachPx() : 0; setReach(clamp(base + a.dy * .6, 0, reachPx() * 1.1), true);
      const armed = a.dy > 89; if (armed !== !!a.armed) { a.armed = armed; if (armed) fx.detent(); }
    },
    up(a, e, cancel) {
      if (a.dir !== 'down') return; swallow();
      if (a.armed && !cancel) { S.reach = true; setReach(reachPx()); fx.nav(e); } else setReach(S.reach ? reachPx() : 0);
    },
  },
  /* drag from the left edge: back */
  edge: {
    move(a, e) {
      const v = $('#v-app'), x = Math.max(0, a.dx) * .55; v.style.transition = 'none'; v.style.transform = `translate3d(${x}px,0,0)`; v.style.opacity = String(Math.max(.65, 1 - x / 400));
      const armed = a.dx > 90; if (armed !== !!a.armed) { a.armed = armed; if (armed) fx.detent(); }
    },
    up(a, e, cancel) {
      const v = $('#v-app'), fast = a.dx > 40 && a.dx / Math.max(1, performance.now() - a.t0) > .6; swallow();
      v.style.transition = 'transform .22s var(--out),opacity .22s'; v.style.transform = ''; v.style.opacity = '';
      if ((a.armed || fast) && !cancel) { fx.nav(e); goHome(e); }
      setTimeout(() => { v.style.transition = ''; }, 240);
    },
  },
  /* the sheet: drag its top to let it go */
  sheet: {
    move(a) { sheetRoot.classList.add('drag'); sheetRoot.style.setProperty('--sy', `${a.dy > 0 ? a.dy : a.dy * .2}px`); },
    up(a, e, cancel) {
      sheetRoot.classList.remove('drag'); if (a.d < 6) { sheetRoot.style.setProperty('--sy', '0px'); return; }
      swallow(); const v = a.dy / Math.max(1, performance.now() - a.t0);
      if (!cancel && (a.dy > 120 || (v > .6 && a.dy > 40))) { fx.nav(e); Sheet.close(); } else sheetRoot.style.setProperty('--sy', '0px');
    },
  },
  /* arrival: touch and hold until the ring closes, then lift */
  arrive: {
    down(a) {
      Snd.wake(); const orb = a.el; a.t = performance.now();
      const tick = () => { const p = clamp((performance.now() - a.t) / 1200, 0, 1); orb.style.setProperty('--p', p.toFixed(3)); if (p >= 1) { a.full = true; $('#orbCap').textContent = 'Lift to enter'; Snd.nav(); H.fire([4, 30, 4], null); return; } if (Math.floor(p * 4) > (a.q || 0)) { a.q = Math.floor(p * 4); fx.detent(); } a.raf = requestAnimationFrame(tick); };
      a.raf = requestAnimationFrame(tick);
    },
    up(a, e, cancel) {
      cancelAnimationFrame(a.raf); swallow(); Snd.wake();
      if (a.full && !cancel) { enter(e); return; }
      a.el.style.setProperty('--p', 0); $('#orbCap').textContent = 'Hold until the ring closes';
    },
  },
};
function enter(e) {
  Snd.wake(); fx.ok(e);
  const ar = $('#arrive'); ar.classList.add('gone'); setTimeout(() => ar.remove(), 900); stage.inert = false;
  vHome.classList.remove('in'); void vHome.offsetWidth; vHome.classList.add('in');
  keys.classList.add('enter'); setTimeout(() => keys.classList.remove('enter'), 1300);
  const big = document.createElement('i'); big.className = 'rip big'; const r = app.getBoundingClientRect(); big.style.left = `${r.width / 2}px`; big.style.top = `${r.height * .72}px`; big.style.width = big.style.height = '377px'; big.style.margin = '-188px 0 0 -188px'; $('#ripples').appendChild(big); setTimeout(() => big.remove(), 950);
}

/* ---------- the event plumbing ---------- */
let litT = 0, auraRaf = 0;
const aura = $('#aura');
function light(e, on) {
  const r = app.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  cancelAnimationFrame(auraRaf); auraRaf = requestAnimationFrame(() => { aura.style.setProperty('--ax', `${x}px`); aura.style.setProperty('--ay', `${y}px`); });
  const g = e.target.closest && e.target.closest('.glass');
  if (g) { const gr = g.getBoundingClientRect(); g.style.setProperty('--lx', `${Math.round(e.clientX - gr.left)}px`); g.style.setProperty('--ly', `${Math.round(e.clientY - gr.top)}px`); }
  if (on) { app.classList.add('lit'); clearTimeout(litT); }
}
function ripple(e) {
  if (PREF.still || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const el = e.target.closest && e.target.closest('[data-a],[data-g],button,.key'); if (!el || /^(reach|edge|sheet)$/.test(el.dataset.g || '')) return;
  const r = app.getBoundingClientRect(), er = el.getBoundingClientRect(), s = Math.min(233, Math.max(er.width, er.height) * 2.2);
  const i = document.createElement('i'); i.className = 'rip';
  i.style.cssText = `left:${e.clientX - r.left}px;top:${e.clientY - r.top}px;width:${s}px;height:${s}px;margin:${-s / 2}px 0 0 ${-s / 2}px;border:0;background:radial-gradient(closest-side,color-mix(in srgb,var(--glow) 45%,transparent),transparent)`;
  $('#ripples').appendChild(i); setTimeout(() => i.remove(), 650);
}
document.addEventListener('pointerdown', e => {
  if (e.button > 0) return;
  swallowUntil = 0; /* a new touch is its own: only the click that ends a gesture is swallowed */
  light(e, true); ripple(e);
  if (act) return;
  const el = e.target.closest && e.target.closest('[data-g]');
  if (!el || !el.dataset.g || !G[el.dataset.g]) return;
  if (el.dataset.g !== 'key' && el.dataset.g !== 'arrive' && Fan.k) return;
  const g = G[el.dataset.g];
  act = { g, el, id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0, d: 0, t0: performance.now() };
  if (g.capture !== false) try { el.setPointerCapture(e.pointerId); } catch (x) {}
  g.down && g.down(act, e);
});
document.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || e.buttons) light(e);
  if (!act || e.pointerId !== act.id) return;
  act.dx = e.clientX - act.x0; act.dy = e.clientY - act.y0; act.d = Math.hypot(act.dx, act.dy);
  act.g.move && act.g.move(act, e);
}, { passive: true });
const endTouch = cancel => e => {
  litT = setTimeout(() => app.classList.remove('lit'), 700);
  if (!act || e.pointerId !== act.id) return;
  const a = act; act = null;
  a.g.up && a.g.up(a, e, cancel);
};
document.addEventListener('pointerup', endTouch(false));
document.addEventListener('pointercancel', endTouch(true));
document.addEventListener('click', e => {
  if (performance.now() < swallowUntil) { e.preventDefault(); e.stopPropagation(); return; }
  Snd.wake();
  const el = e.target.closest && e.target.closest('[data-a],[data-k],.rail button');
  if (!el) return;
  if (el.matches('.rail button')) { fx.nav(e); S.card = +el.dataset.i; setBead(S.card); deckTo(S.card); return; }
  if (el.dataset.k && !el.dataset.a) { unreach(); return A.key(el.dataset, e, el); }
  const f = A[el.dataset.a]; if (f) f(el.dataset, e, el);
}, true);
document.addEventListener('click', e => { const c = e.target.closest && e.target.closest('.card[data-g=card]'); if (c && performance.now() >= swallowUntil) A.card(c.dataset, e, c); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (Fan.k) Fan.close(); else if (Sheet.isOpen) Sheet.close(); else if (S.reach) { S.reach = false; setReach(0); } else back(e); return; }
  const el = document.activeElement;
  if ((e.key === 'Enter' || e.key === ' ') && el && el.getAttribute('role') === 'button' && !/^(BUTTON|LABEL)$/.test(el.tagName)) {
    e.preventDefault();
    if (el.dataset.g === 'hold') { if (el.getAttribute('aria-disabled') !== 'true') COMMIT[el.dataset.h](e); }
    else if (el.id === 'orb') enter(e);
    else el.click();
  }
});
$('#reachcatch').addEventListener('click', e => { S.reach = false; setReach(0); fx.tap(e); });
let deckBound = false;
function bindDeck() { const d = $('#deck'); if (!d || d._b) return; d._b = 1; d.addEventListener('scroll', () => { cancelAnimationFrame(deckRaf); deckRaf = requestAnimationFrame(tiltDeck); }, { passive: true }); }
new MutationObserver(bindDeck).observe(vHome, { childList: true, subtree: true });

/* Method B: a real switch under the finger on the keys and the long keys; method A needs nothing here */
function applyMethod() {
  $$('.hxo:not(.pad .hxo)').forEach(x => x.remove());
  if (PREF.method !== 'B') return;
  $$('.key,.card,.hold[data-g=hold]').forEach(el => { if (el.querySelector(':scope > .hxo')) return; const i = document.createElement('input'); i.type = 'checkbox'; i.setAttribute('switch', ''); i.className = 'hxo'; i.tabIndex = -1; i.setAttribute('aria-hidden', 'true'); el.appendChild(i); });
}

/* ---------- arrival ---------- */
function arriveHTML() {
  return `<div class="top">${labMark(21)}</div>
    <div class="mid"><span class="eyebrow">Fingertip Home · Sample</span><h1 class="h1">Welcome in</h1>
      <p class="body">Four apps, one frame. Press, hold and slide from any corner. Every touch answers you.</p></div>
    <div><div class="orb" id="orb" data-g="arrive" role="button" tabindex="0" aria-label="Hold to arrive">
      <svg viewBox="0 0 144 144" aria-hidden="true"><circle class="tr" cx="72" cy="72" r="60"/><circle class="pr" cx="72" cy="72" r="60" stroke-linecap="round" style="stroke-dasharray:377;stroke-dashoffset:calc(377 - var(--p,0) * 377)"/></svg>
      <span class="core"></span></div>
      <p class="eyebrow orb-cap" id="orbCap">Touch and hold to arrive</p>
      <div class="orb-foot">${powered()}</div></div>`;
}

/* ---------- start ---------- */
vHome.innerHTML = homeHTML();
paintMid(); paintBack(); paintPulse(); bindDeck(); applyMethod();
$('#arrive').innerHTML = arriveHTML(); stage.inert = true;
requestAnimationFrame(() => tiltDeck());
setInterval(() => { centerIdle(); }, 20000);
}
