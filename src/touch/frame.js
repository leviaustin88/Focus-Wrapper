/* ==========================================================================
   The touch frame, part three: the frame. Home (the rings, the deck, the rail), places, the corner fans, sheets,
   the toast, one table of taps and the gestures. The app before it supplies:
   APPS, S, HOME, ringP, RING_READ, ASKS, APPV, MID, OPEN, AFTER, INVITE, ASK, ASK_BY, YOU, A_APP, COMMIT, HOLD,
   SWIPE, G_APP and ARRIVE.
   ========================================================================== */
const APP = Object.fromEntries(APPS.map(a => [a.id, a]));

/* Tablet and desktop, in portrait and landscape: the whole screen. Inside a place, its head stays full width and the
   rest flows into columns, a phone's width or wider each. The phone keeps one column, so nothing here runs there. */
const WIDEQ = matchMedia('(min-width:700px) and (min-height:560px)');
function flowView(sc) {
  if (!sc || !WIDEQ.matches || sc.querySelector(':scope > .flow')) return;
  const kids = [...sc.children], at = kids.findIndex(k => !k.matches('.ahead,.hello,header'));
  if (at < 0 || kids.length - at < 2) return;
  const f = document.createElement('div'); f.className = 'flow';
  kids.slice(at).forEach(k => f.appendChild(k)); sc.appendChild(f);
}

/* ---------- home: read at the top, act in the lower half ---------- */
const RADII = [92, 80, 68, 56];
const C = r => 2 * Math.PI * r;
function homeHTML() {
  return `<div class="scroll" id="homeScroll"><div class="hl">
    <div class="hello" data-g="reach">
      <div class="row"><span class="eyebrow">${esc(HOME.eyebrow())}</span><span class="tag">Sample</span></div>
      <h1 class="h1" id="homeH">${esc(HOME.head())}</h1>
    </div>
    <div class="pulse" id="pulse" data-g="pulse" role="img" aria-label="${esc(HOME.rings)}">
      <svg viewBox="0 0 200 200" aria-hidden="true">
                ${APPS.map((a, i) => `<circle class="tr" cx="100" cy="100" r="${RADII[i]}"/>`).join('')}
        ${APPS.map((a, i) => `<circle class="arc" data-r="${a.id}" cx="100" cy="100" r="${RADII[i]}" stroke="${a.c}" stroke-linecap="round" stroke-dasharray="${C(RADII[i]).toFixed(2)}" stroke-dashoffset="${C(RADII[i]).toFixed(2)}" transform="rotate(-90 100 100)"/>`).join('')}
        ${APPS.map(a => `<circle class="head" data-h="${a.id}" r="2.6" fill="${a.c}" stroke="#fff" stroke-opacity=".7" stroke-width=".8" cx="100" cy="8"/>`).join('')}
      </svg>
      <div class="ctr" id="ctr"></div>
    </div></div><div class="hr">
    <div class="deck" id="deck" aria-label="${esc(HOME.deck)}">${APPS.map((a, i) => cardHTML(a, i)).join('')}</div>
    ${HOME.below ? `<div id="homeBelow">${HOME.below()}</div>` : ''}
    <p class="hint">Hold any corner, slide, lift</p>
  </div></div>`;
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
  const [ey, big, line] = HOME.idle();
  ctr.innerHTML = `<span class="eyebrow">${esc(ey)}</span><b class="num" style="font-family:var(--serif);font-weight:300">${esc(big)}</b><span>${esc(line)}</span>`;
}
function centerRead(id) {
  const [big, line, t] = RING_READ[id](), ctr = $('#ctr');
  ctr.innerHTML = `<span class="eyebrow" style="color:${APP[id].c}">${esc(APP[id].name)}</span><b>${esc(big)}</b><span>${esc(line)}</span>${tag(t)}`;
  $$('#pulse .arc').forEach(a => a.classList.toggle('on', a.dataset.r === id));
}
function refreshHome() {
  if (!$('#v-home').children.length) return;
  $('#homeH').textContent = HOME.head();
  $$('#deck .card').forEach(el => { const a = APP[el.dataset.app]; el.outerHTML = cardHTML(a, +el.dataset.i); });
  if (HOME.below && $('#homeBelow')) $('#homeBelow').innerHTML = HOME.below();
  applyMethod(); paintPulse(); tiltDeck();
}

/* the deck: a native scroller that snaps; cards turn a little as they pass */
let deckRaf = 0;
function tiltDeck() {
  const d = $('#deck'); if (!d || vHome.hidden) return;
  if (WIDEQ.matches) { markCard(S.card); return; }
  const r = d.getBoundingClientRect(), cx = r.left + r.width / 2; let best = 0, bd = 1e9;
  $$('.card', d).forEach((c, i) => {
    const cr = c.getBoundingClientRect(), t = clamp((cr.left + cr.width / 2 - cx) / cr.width, -1, 1);
    c.style.setProperty('--t', t.toFixed(3)); c.style.setProperty('--a', Math.abs(t).toFixed(3));
    const dist = Math.abs(cr.left - r.left - parseFloat(getComputedStyle(d).paddingLeft)); if (dist < bd) { bd = dist; best = i; }
  });
  if (best !== S.card) { S.card = best; setBead(best); if (!railScrub) fx.detent(); }
}
const markCard = i => $$('#deck .card').forEach((c, j) => c.classList.toggle('sel', j === i));
function deckTo(i, smooth = true) {
  const d = $('#deck'); if (!d) return; const c = $$('.card', d)[i]; if (!c) return;
  if (WIDEQ.matches) { markCard(i); c.scrollIntoView({ block: 'nearest', behavior: smooth && !PREF.still ? 'smooth' : 'auto' }); return; }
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
/* held sideways on a tablet or a computer, the places stand in a rail at the left edge, each with its icon, so every
   view keeps its way around. Home first. Navigation, not a key: the four corners stay as they are. */
function paintNav() {
  const t = $('#tnav'); if (!t) return;
  const on = S.view === 'home' ? 'home' : (APP[S.view] ? S.view : S.up);
  t.innerHTML = [{ id: 'home', name: 'Home', ic: 'home' }, ...APPS].map(a => `<button data-a="tnav" data-id="${a.id}" aria-current="${a.id === on}" style="--c:${a.c || 'var(--ink)'}"><span class="ni">${I[a.ic] || ''}</span><span class="nl">${esc(a.name)}</span></button>`).join('');
}
function paintMid() {
  paintNav();
  mid.innerHTML = S.view === 'home' ? railHTML() : MID[S.view]();
  applyMethod();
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
/* a place on the rail, or a view inside one (an app may add views beyond the rail, such as a record); back from such a
   view returns to the place it was opened from */
function openApp(id, fromEl) {
  const i = APPS.findIndex(a => a.id === id); if (i < 0 && !APPV[id]) return;
  if (i >= 0) { S.card = i; S.up = null; } else if (APP[S.view]) S.up = S.view; else if (S.view === 'home') S.up = null;
  S.view = id; S.reach = false; setReach(0); vApp.dataset.view = id;
  if (OPEN[id]) OPEN[id]();
  vApp.innerHTML = `<div class="scroll" id="appScroll">${APPV[id]()}</div><div class="edge" data-g="edge" aria-hidden="true" style="position:absolute;left:0;top:0;bottom:0;width:21px;z-index:6;touch-action:none"></div>`;
  flowView($('#appScroll'));
  const ar = app.getBoundingClientRect();
  if (fromEl) { const r = fromEl.getBoundingClientRect(); vApp.style.setProperty('--fx', `${Math.round(r.left + r.width / 2 - ar.left - ar.width / 2) * .4}px`); vApp.style.setProperty('--fy', `${Math.round(r.top + r.height / 2 - ar.top - ar.height / 2) * .4}px`); }
  else { vApp.style.setProperty('--fx', '0px'); vApp.style.setProperty('--fy', '21px'); }
  vApp.hidden = false; vApp.classList.remove('out', 'in'); void vApp.offsetWidth; vApp.classList.add('in');
  vHome.hidden = true;
  paintMid(); paintBack(); afterApp(id);
}
function afterApp(id) { if (AFTER[id]) AFTER[id](); }
const paintBack = () => { const b = $('.k-back'); b.setAttribute('aria-hidden', S.view === 'home'); b.tabIndex = S.view === 'home' ? -1 : 0; };
function rerenderApp() { if (S.view === 'home') return; const sc = $('#appScroll'), top = sc ? sc.scrollTop : 0; sc.innerHTML = APPV[S.view](); flowView(sc); sc.scrollTop = top; paintMid(); afterApp(S.view); }
/* turning the screen, or a window resized across the line, lays the view out again */
WIDEQ.addEventListener('change', () => { if (S.view === 'home') { refreshHome(); deckTo(S.card, false); } else rerenderApp(); });

/* ---------- reach: pull the frame down so the top keys come to your thumb ---------- */
const unreach = () => { if (S.reach) { S.reach = false; setReach(0); } };
const reachPx = () => Math.round(app.clientHeight * .36);
function setReach(px, dragging) { stage.classList.toggle('drag', !!dragging); root.style.setProperty('--reach', px + 'px'); stage.classList.toggle('reached', px > 0 && !dragging); }

/* ---------- the fan of choices at each corner ---------- */
const FANS = {
  leaf: { cap: 'Slide to a place, lift to open', items: () => [{ k: 'home', l: 'Home', s: 'Lilli Lab' }, ...APPS.map(a => ({ k: a.id, l: a.name, s: a.app, c: a.c }))],
    pick: (it, e) => { fx.nav(e); it.k === 'home' ? goHome(e) : openApp(it.k); } },
  invite: INVITE,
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
    /* the arc bends long pills toward the far edge; pull any that would cross it back inside */
    $$('.fp', fanEl).forEach(p => {
      if (right && p.offsetLeft < 13) p.style.right = `${parseFloat(p.style.right) - (13 - p.offsetLeft)}px`;
      if (!right && p.offsetLeft + p.offsetWidth > W - 13) p.style.left = `${parseFloat(p.style.left) - (p.offsetLeft + p.offsetWidth - (W - 13))}px`;
    });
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

/* ---------- sheets ---------- */
const sheetRoot = $('#sheet'), sheetEl = $('.sheet', sheetRoot);
const Sheet = {
  open(html, label) { sheetEl.innerHTML = `<div class="grab" data-g="sheet" aria-hidden="true"></div>${html}`; sheetEl.setAttribute('aria-label', label); sheetRoot.style.setProperty('--sy', '0px'); sheetRoot.classList.add('open'); applyMethod(); },
  close() { sheetRoot.classList.remove('open'); sheetRoot.classList.remove('drag'); setTimeout(() => { if (!sheetRoot.classList.contains('open')) sheetEl.innerHTML = ''; }, 500); },
  get isOpen() { return sheetRoot.classList.contains('open'); },
};
function openAsk(k) {
  const head = `<div class="sh-h" data-g="sheet"><span class="eyebrow">${esc(ASK_BY())}</span><h2 class="h2">${k ? esc(ASK[k].q) : 'Ask'}</h2></div>`;
  if (!k) Sheet.open(head + `<div class="sh-b"><div class="qs">${Object.entries(ASK).map(([id, x]) => `<button data-a="askQ" data-q="${id}">${esc(x.q)}${I.chev}</button>`).join('')}</div>
    <p class="small" style="margin-top:21px">Hold the lotus to choose a question without opening this.</p></div>`, 'Ask');
  else Sheet.open(head + `<div class="sh-b">${ASK[k].a().map(([a, d, t]) => `<div class="answer"><p>${esc(a)}<small>${esc(d)}</small></p>${tag(t)}</div>`).join('')}
    <button class="hold glass" data-a="askQ" data-q="" style="margin-top:21px;text-align:center">Ask something else</button></div>`, ASK[k].q);
}
function openYou() {
  const seg = (k, opts) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button data-a="pref" data-k="${k}" data-v="${v}" aria-pressed="${String(prefVal(k)) === v}">${esc(l)}</button>`).join('')}</div>`;
  Sheet.open(`<div class="sh-h" data-g="sheet"><span class="eyebrow">You</span><h2 class="h2">${esc(YOU.name)}</h2><span class="small">${esc(YOU.role)}</span></div>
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
      <div class="opt-row"><span class="eyebrow">The grammar</span><div class="qs" style="pointer-events:none">${YOU.grammar.map(([a, b]) => `<button tabindex="-1">${esc(a)}<span class="small" style="font-family:var(--sans)">${esc(b)}</span></button>`).join('')}</div></div>
      <div class="tie">${labMark(21)}${powered()}<span class="small">${esc(YOU.note)}</span></div>
    </div>`, 'You');
}
const prefVal = k => PREF[k];
function openInvite() {
  Sheet.open(`<div class="sh-h" data-g="sheet"><span class="eyebrow">Invite</span><h2 class="h2">Bring someone in</h2></div>
    <div class="sh-b"><div class="qs">${FANS.invite.items().map((it, i) => `<button data-a="invitePick" data-i="${i}">${esc(it.l)}${I.chev}</button>`).join('')}</div>
    <p class="small" style="margin-top:21px">Hold Invite to choose without opening this.</p></div>`, 'Invite');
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
  tnav(d, e) { fx.nav(e); if (d.id === 'home') goHome(e); else openApp(d.id); },
  ...A_APP,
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
  undo(d, e) { fx.tap(e); if (undoFn) { const f = undoFn; undoFn = null; f(); } $('#toast').classList.remove('show'); },
};
const felt = el => { el.classList.remove('felt'); void el.offsetWidth; el.classList.add('felt'); };
function back(e) { if (Sheet.isOpen) { Sheet.close(); return; } if (S.view === 'home') return; if (S.up && APP[S.up] && S.up !== S.view) { const u = S.up; S.up = null; openApp(u); return; } goHome(e); }

/* ---------- gestures: one active touch at a time ---------- */
let act = null, swallowUntil = 0, railScrub = false;
const swallow = () => { swallowUntil = performance.now() + 350; };
const G = {
  ...G_APP,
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
      const n = APPS.length, i = clamp(Math.floor((x - a.r.left) / (a.r.width / n)), 0, n - 1);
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
      const dur = (HOLD[a.el.dataset.h] || {}).dur || 1000; a.t = performance.now(); a.step = 0;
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
      if (a.off) { fx.warn(e); toast((HOLD[a.el.dataset.h] || {}).off || 'Not ready yet.'); return; }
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
      const u = $('.sw-under', a.el.parentNode), def = SWIPE[a.el.dataset.kind], right = (a.side || 'r') === 'r';
      u.className = `sw-under ${right ? 'r' : 'l'}`;
      u.innerHTML = right ? `<span>${I.check} ${esc(def.r)}</span><span></span>` : `<span></span><span>${esc(def.l)} ${def.li || I.pause}</span>`;
      if (a.armed) $$('span', u).forEach(s => s.classList.add('arm'));
    },
    up(a, e, cancel) {
      a.el.classList.remove('drag');
      if (a.dir !== 'x') return;
      swallow();
      if (!a.armed || cancel) { a.el.style.setProperty('--x', '0px'); const r = a.el.parentNode; r._lt = setTimeout(() => r.classList.remove('live'), 460); return; }
      const right = a.side === 'r', id = a.el.dataset.id, row = a.el.parentNode, def = SWIPE[a.el.dataset.kind];
      const leave = typeof def.leave === 'function' ? def.leave(id, right) : def.leave;
      def.go(id, right, e, a.el);
      if (leave) {
        a.el.style.setProperty('--x', `${right ? 110 : -110}%`);
        row.style.height = row.offsetHeight + 'px'; requestAnimationFrame(() => { row.classList.add('gone'); row.style.height = '0px'; row.style.marginBottom = '-8px'; });
        setTimeout(() => { rerenderApp(); refreshHome(); }, 380);
      } else { a.el.style.setProperty('--x', '0px'); setTimeout(() => { rerenderApp(); refreshHome(); }, 300); }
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
      if ((a.armed || fast) && !cancel) { fx.nav(e); back(e); }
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
    <div class="mid"><span class="eyebrow">${esc(ARRIVE.eyebrow)}</span><h1 class="h1">${esc(ARRIVE.h)}</h1>
      <p class="body">${esc(ARRIVE.body)}</p></div>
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
