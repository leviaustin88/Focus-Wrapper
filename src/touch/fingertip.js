/* ==========================================================================
   Fingertip Home: a touch-first sample of the LiQUID frame. Part two of three: the app.
   The four corner keys are instruments. Tap one for its main action, hold it (550 ms) for every choice,
   or flick out of it to choose without waiting; slide to a choice and lift.
   One building, four apps, one clock: TABLESIDE's floor, OUI CHEF's kitchen, F&BI COMMAND's building and
   POCKET OPS's tomorrow, each asking for one thing at a time.
   ========================================================================== */

/* ---------- the sample: one building, four apps, one clock ---------- */
const T0 = Date.now(), START = 11 * 60 + 42, LUNCH_END = 13 * 60 + 30;
const nowMin = () => START + (Date.now() - T0) / 60000;
const DAY = new Date().toLocaleDateString('en-US', { weekday: 'long' });
const APPS = [
  { id: 'floor', app: 'TABLESIDE', name: 'Floor', c: 'var(--c1)', ic: 'floor' },
  { id: 'kitchen', app: 'OUI CHEF', name: 'Kitchen', c: 'var(--c2)', ic: 'pot' },
  { id: 'building', app: 'F&BI COMMAND', name: 'Building', c: 'var(--c3)', ic: 'store' },
  { id: 'tomorrow', app: 'POCKET OPS', name: 'Tomorrow', c: 'var(--c4)', ic: 'clock' },
];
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

/* ---------- what the frame asks of this app ---------- */
const HOME = {
  eyebrow: () => `${DAY} · Lunch service`,
  head: () => { const n = needsCount(); return n ? `${word(n)} ${plural(n, 'thing wants', 'things want')} you` : 'The house is settled'; },
  idle: () => ['Touch the rings', hm(nowMin()), 'Lunch service'],
  rings: 'Four rings, one for each app', deck: 'The four apps',
};
const ARRIVE = { eyebrow: 'Fingertip Home · Sample', h: 'Welcome in', body: 'Four apps, one frame. Press, hold and slide from any corner. Every touch answers you.' };
const YOU = {
  name: 'Nadia R.', role: 'Operations lead · sample person', note: 'Sample building, people and clock. Nothing leaves this device.',
  grammar: [
    ['Tap a corner', 'Its main action'], ['Hold a corner', 'Every choice, then slide and lift'], ['Flick out of a corner', 'Choose without waiting'],
    ['Double-tap the leaf', 'Back'], ['Pull the top down', 'The top keys come to your thumb'], ['Slide the rail, then pause', 'The place opens'],
    ['Swipe a row', 'Right to settle, left to hold or call'], ['Hold a long key', 'It fills; lift to commit'], ['Drag from the left edge', 'Back'],
  ],
};
const ASK_BY = () => `The Wise Lotus · as of ${hm(nowMin())}`;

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
const MID = {
  floor: () => `<button class="hold glass" data-a="walkIn" style="text-align:center">Seat a walk-in</button>`,
  kitchen: () => { const s = S.stock.find(x => x.id === S.pickId); return holdHTML('fire', `Hold to fire ${S.pickN} ${s.u}`, S.pickN > 0, `Lift to fire ${S.pickN}`); },
  building: () => { const n = S.moves.length; return holdHTML('moves', n ? `Hold to send ${word(n, 1)} ${plural(n, 'move', 'moves')}` : 'Drag a person first', n > 0, `Lift to send ${plural(n, 'it', 'them')}`); },
  tomorrow: () => {
    const a = approved(), all = decided() === S.changes.length;
    return S.published ? `<div class="hold glass" style="text-align:center;color:var(--ink2)">Published for 5:00 PM</div>`
      : holdHTML('publish', all ? (a ? `Hold to publish ${word(a, 1)} ${plural(a, 'change', 'changes')}` : 'Every change is held') : `Decide ${word(S.changes.length - decided(), 1)} more`, all && a > 0, `Lift to publish`);
  },
};
const OPEN = { kitchen: () => { if (!S.pickN) S.pickN = clamp(need(S.stock.find(x => x.id === S.pickId)) || 12, 2, 30); } };
const AFTER = { kitchen: () => initWheel() };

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

/* ---------- invite ---------- */
const INVITE = { cap: 'Slide to choose, lift to send', items: () => [{ k: 'mate', l: 'Invite a teammate', s: 'QUID' }, { k: 'guest', l: 'Hand to a guest', s: 'Guest view' }, { k: 'share', l: 'Share this view', s: 'Link' }],
  pick: (it, e) => { fx.sel(e); toast(it.k === 'mate' ? 'Invite ready. This is a sample, so nothing was sent.' : it.k === 'guest' ? 'Guest view opens on a handed phone. Sample only.' : 'A link to this view is ready. Sample only.'); } };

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

function openWalkIn() {
  Sheet.open(`<div class="sh-h" data-g="sheet"><span class="eyebrow">TABLESIDE · Walk-in</span><h2 class="h2">How many</h2></div>
    <div class="sh-b"><div class="pads" style="grid-template-columns:repeat(4,minmax(0,1fr))">${[1, 2, 3, 4, 5, 6, 7, 8].map(n => `<button class="pad glass" data-a="seat" data-n="${n}" style="align-items:center;font:300 30px/1 var(--serif)">${n}</button>`).join('')}</div>
    <p class="small" style="margin-top:21px">The floor finds the table that fits and holds it for the party.</p></div>`, 'Walk-in');
}

/* ---------- this app's taps ---------- */
const A_APP = {
  pick(d, e) {
    S.pickId = d.id; const s = S.stock.find(x => x.id === d.id); S.pickN = clamp(need(s) || 12, 2, 30);
    fx.sel(e); rerenderApp();
  },
  walkIn(d, e) { fx.tap(e); openWalkIn(); },
  seat(d, e) {
    const n = +d.n, table = n <= 2 ? 12 : n <= 4 ? 18 : n <= 6 ? 24 : 40;
    fx.ok(e); Sheet.close(); toast(`Party of ${n} seated at table ${table}. Held for them for ten minutes.`);
  },
};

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
const HOLD = { fire: { off: 'Choose a number first.' }, moves: { off: 'Drag a person onto an outlet first.' }, publish: { dur: 1300, off: 'Swipe each change right or left first.' } };

/* ---------- swipe rows: what right and left mean here ---------- */
const SWIPE = {
  table: { r: 'Handled', l: 'Call a manager', li: I.hand, leave: true,
    go(id, right, e) {
      const t = S.tables.find(x => String(x.id) === id); t.st = right ? 'done' : 'manager';
      right ? fx.ok(e) : fx.sel(e);
      toast(right ? `Table ${t.id} handled.` : `A manager is on the way to table ${t.id}.`, () => { t.st = ''; rerenderApp(); refreshHome(); });
    } },
  change: { r: 'Approve', l: 'Hold', leave: false,
    go(id, right, e) {
      const c = S.changes.find(x => x.id === id), was = c.st; c.st = right ? 'approved' : 'held';
      if (S.published) S.published = false;
      fx.sel(e);
      toast(right ? `Approved: ${c.n}.` : `Held: ${c.n}. Tomorrow keeps today’s version.`, () => { c.st = was; rerenderApp(); refreshHome(); });
    } },
};

/* ---------- this app's own gesture: drag a person onto an outlet ---------- */
const G_APP = {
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
};
