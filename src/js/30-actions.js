/* ==========================================================================
   Domain operations (what changes and what the ledger records) and UI actions
   ========================================================================== */

/* ---------- people ----------
   Linking is always the person's act. Nothing here matches two records by phone, device or name. */
function blankGuest(o) {
  return { pid: '', quid: null, anon: null, name: '', phone: '', tags: [], allergies: [], diet: [], seating: [], asked: null, shares: [], notes: '', visits: 0, last: null, fav: {}, history: [], merged: [], invite: null, ...o };
}
/* someone with no QUID: an anon record, held by this venue until the person claims it */
function addGuest(name, phone) {
  const anon = anonDemo(Math.random), g = blankGuest({ pid: actorIdFor(anon), anon, name, phone: phone || '' });
  S.guests.push(g);
  return g;
}
/* what a person shares for dining, and nothing else */
function sharedFrom(p) {
  const has = k => p.shares.includes(k);
  return { allergies: has('allergies') ? [...p.allergies] : [], diet: has('diet') ? [...p.diet] : [], seating: has('seating') ? [...p.seating] : [], shares: [...p.shares], asked: has('allergies') ? { at: now(), by: 'the guest' } : null };
}
/* A QUID was presented. Find the person, bringing them into this venue's guest book if they are new here. */
function resolveQuid(q, purpose) {
  let g = guestByQuid(q), how = 'book';
  if (!g) {
    const p = DIRECTORY[q];
    g = blankGuest(p ? { pid: p.pid, quid: q, name: p.name, ...sharedFrom(p) } : { pid: actorIdFor(q), quid: q, name: 'Unnamed guest' });
    S.guests.push(g);
    how = p ? 'directory' : 'idlayer';
    if (p && p.shares.length) emit('preference.captured', { actor: g.pid, payload: { kind: 'stated', source: 'quid', shared: p.shares, allergies: g.allergies, diet: g.diet, seating: g.seating } });
  }
  logRead(g.pid, purpose || 'QUID presented');
  return { g, how };
}
function repoint(oldPid, newPid) {
  S.res.forEach(r => { if (r.pid === oldPid) r.pid = newPid; });
  S.wait.forEach(w => { if (w.pid === oldPid) w.pid = newPid; });
  S.checks.forEach(c => { if (c.pid === oldPid) c.pid = newPid; Object.keys(c.seatPid || {}).forEach(k => { if (c.seatPid[k] === oldPid) c.seatPid[k] = newPid; }); });
  S.access.forEach(a => { if (a.pid === oldPid) a.pid = newPid; });
  if (ui.guestPid === oldPid) ui.guestPid = newPid;
  if (ui.nr && ui.nr.pid === oldPid) ui.nr.pid = newPid;
}
/* An anon record merges forward into the person who claimed it. Reversible: nothing is deleted. */
function mergeForward(keep, drop) {
  const snap = JSON.parse(JSON.stringify(drop));
  const moved = { res: S.res.filter(r => r.pid === drop.pid).map(r => r.id), wait: S.wait.filter(w => w.pid === drop.pid).map(w => w.id), checks: S.checks.filter(c => c.pid === drop.pid).map(c => c.id), access: S.access.filter(a => a.pid === drop.pid).length };
  const before = { visits: keep.visits, last: keep.last, allergies: [...keep.allergies], asked: keep.asked, notes: keep.notes, fav: { ...keep.fav }, history: keep.history.slice(), tags: [...keep.tags] };
  repoint(drop.pid, keep.pid);
  keep.visits += drop.visits; keep.last = Math.max(keep.last || 0, drop.last || 0) || null;
  keep.allergies = [...new Set([...keep.allergies, ...drop.allergies])];
  if (!keep.asked && drop.asked) keep.asked = drop.asked;
  keep.history = [...keep.history, ...drop.history].sort((a, b) => b.at - a.at);
  if (drop.notes && !keep.notes.includes(drop.notes)) keep.notes = [keep.notes, drop.notes].filter(Boolean).join(' ');
  Object.entries(drop.fav).forEach(([k, n]) => keep.fav[k] = (keep.fav[k] || 0) + n);
  S.guests = S.guests.filter(x => x !== drop);
  const ev = emit('person.merged', { actor: keep.pid, payload: { kept: keep.pid, merged: drop.pid, reason: 'person presented their QUID' } });
  keep.merged.push({ snap, moved, before, ev });
}
function unmergeGuest(keep, i) {
  const m = keep.merged[i];
  S.guests.push(m.snap);
  S.res.forEach(r => { if (m.moved.res.includes(r.id)) r.pid = m.snap.pid; });
  S.wait.forEach(w => { if (m.moved.wait.includes(w.id)) w.pid = m.snap.pid; });
  S.checks.forEach(c => { if (m.moved.checks.includes(c.id)) { c.pid = m.snap.pid; Object.keys(c.seatPid || {}).forEach(k => { if (c.seatPid[k] === keep.pid) c.seatPid[k] = m.snap.pid; }); } });
  Object.assign(keep, m.before);
  reverseEvent(m.ev, 'merge undone');
  keep.merged.splice(i, 1);
}
/* The guest behind an anon record presents their QUID. Their act: the record becomes theirs and everything moves with it. */
function identify(anonG, q) {
  const existing = guestByQuid(q);
  if (existing && existing.pid !== anonG.pid) { mergeForward(existing, anonG); logRead(existing.pid, 'QUID presented'); return existing; }
  const p = DIRECTORY[q], oldPid = anonG.pid, newPid = p ? p.pid : actorIdFor(q);
  anonG.quid = q; anonG.anon = null; anonG.pid = newPid; anonG.invite = null;
  repoint(oldPid, newPid);
  if (p) {
    const sh = sharedFrom(p);
    anonG.allergies = [...new Set([...anonG.allergies, ...sh.allergies])]; anonG.diet = [...new Set([...anonG.diet, ...sh.diet])];
    anonG.seating = [...new Set([...anonG.seating, ...sh.seating])]; anonG.shares = sh.shares; anonG.asked = sh.asked || anonG.asked;
  } else anonG.shares = ['allergies', 'diet', 'seating'];
  emit('person.identified', { actor: newPid, payload: { from_anon: oldPid, method: 'quid' } });
  logRead(newPid, 'QUID presented');
  return anonG;
}

/* ---------- reservations ---------- */
const resPlace = r => ROOMS[r.table ? TABLES[r.table].room : 'dining'].place;
function doArrive(r) {
  const g = guestOf(r.pid);
  r.prev = r.status; r.status = 'arrived'; r.arrivedAt = now(); r.checkpoint = { at: now(), method: g && g.quid ? 'quid' : 'greeted' };
  if (g && g.quid) emit('door.entered', { actor: g.pid, place: resPlace(r), payload: { reservation: r.id, method: 'quid' } });
}
function undoArrive(r) {
  const e = lastEvent('door.entered', x => x.payload.reservation === r.id);
  if (e) reverseEvent(e.event_id, 'check-in undone');
  r.status = r.prev && UPCOMING.includes(r.prev) ? r.prev : 'confirmed'; r.arrivedAt = null;
}
function seatParty(o, tableId) {
  const n = now();
  let r = null, w = null, g = o.pid ? guestOf(o.pid) : null, guests = o.party || 2;
  if (o.kind === 'res') { r = resById(o.id); g = guestOf(r.pid); guests = r.party; if (r.status !== 'arrived') doArrive(r); r.status = 'seated'; r.seatedAt = n; r.table = tableId; }
  if (o.kind === 'wait') { w = waitById(o.id); g = guestOf(w.pid); guests = w.party; w.status = 'seated'; }
  delete S.dirty[tableId]; delete S.linger[tableId];
  const c = {
    id: ++S.seq.chk, table: tableId, guests, seats: guests, server: TABLES[tableId].server, opened: n, status: 'open', closed: null, payments: [], items: [],
    resId: r ? r.id : null, pid: g ? g.pid : null, seatPid: g ? { 1: g.pid } : {}, printedAt: null, checkpoint: o.checkpoint || null,
    steps: {}, promises: [], hold: null, asked: null,
  };
  S.checks.push(c);
  if (r) r.checkId = c.id;
  if (g) emit('place.visited', { actor: g.pid, place: tablePlace(tableId), thing: 'chk_' + c.id, payload: { party: guests, ...(r ? { reservation: r.id } : {}), ...(w ? { waitlist: w.id } : {}) } });
  return c;
}
function closeCheck(ch) {
  const n = now(), r = ch.resId && resById(ch.resId);
  ch.status = 'closed'; ch.closed = n; ch.hold = null; S.linger[ch.table] = { at: n, id: ch.id };
  if (r) { r.status = 'finished'; r.doneAt = n; }
  emit('check.closed', { place: tablePlace(ch.table), thing: 'chk_' + ch.id, payload: { covers: ch.guests, minutes: Math.round((n - ch.opened) / MIN) } });
  const pids = new Set(Object.values(ch.seatPid || {}));
  if (ch.pid) pids.add(ch.pid);
  pids.forEach(pid => {
    const g = guestOf(pid);
    if (!g) return;
    const seats = Object.entries(ch.seatPid || {}).filter(([, p]) => p === pid).map(([s]) => +s);
    const lines = ch.items.filter(l => seats.includes(l.seat) || (pid === ch.pid && l.seat === 0));
    lines.forEach(l => g.fav[l.iid] = (g.fav[l.iid] || 0) + l.qty);
    if (pid === ch.pid) { g.visits++; g.last = n; g.history.unshift({ at: n, party: ch.guests, table: ch.table, items: [...new Set(lines.map(l => l.name))].slice(0, 4) }); }
    if (lines.length) emit('preference.captured', { actor: pid, payload: { kind: 'revealed', source: 'order', items: [...new Set(lines.map(l => l.iid))] } });
  });
}

/* ---------- orders ---------- */
function addLine(ch, iid, o = {}) {
  const it = ITEMS[iid], seat = o.seat ?? ui.seat, course = o.course ?? (ui.course === 'auto' ? it.c : ui.course);
  const mods = o.mods || [], allergens = o.allergens || [], note = o.note || '', qty = o.qty || 1;
  const same = ch.items.find(l => !l.sent && l.iid === iid && l.seat === seat && l.course === course && !l.note && !note && JSON.stringify(l.allergens) === JSON.stringify(allergens) && JSON.stringify(l.mods) === JSON.stringify(mods));
  if (same) { same.qty += qty; return { line: same, prev: same.qty - qty }; }
  const line = { lid: uid('l'), iid, name: it.n, price: priceNow(it), qty, seat, course, mods, allergens, note, sent: null };
  ch.items.push(line);
  return { line, prev: 0 };
}
let lastAdd = null;
function openOrder(ch) {
  ui.checkId = ch.id; ui.seat = 1; ui.course = 'auto'; ui.searching = false; ui.q = '';
  ui.cat = ch.items.length ? 'main' : 'zero';
  go('order');
}
/* ---------- asked twice ----------
   The guest had to ask again while the first ask was still open. No second promise is made: the open one is marked,
   what is left of its window is halved, and nextUp puts it first. p is the open promise, or null for the check.    */
function askAgain(ch, p) {
  const n = now(), x = p ? null : stepInfo(ch).find(s => s.id === 'check');
  if (p ? p.twice : (ch.askedTwice || x.state !== 'pending')) return;
  const left = Math.max(0, (p ? p.due : x.due) - n);
  const ev = emit('promise.repeated', { actor: me().pid, place: tablePlace(ch.table), thing: 'chk_' + ch.id,
    payload: { kind: p ? p.kind : 'check', minutes: Math.round((n - (p ? p.at : ch.asked)) / MIN), from_sec: Math.round(left / 1000), to_sec: Math.round(left / 2000) } });
  // a promise already past its time stays past it: halving what is left only ever brings the time closer
  if (p) Object.assign(p, { twice: n, due0: p.due, due: left > 0 ? n + left / 2 : p.due, twiceEv: ev }); else ch.askedTwice = { at: n, ev };
  save(); buzz(12); render();
}
const keyMs = key => new Date(key + 'T12:00:00').getTime();                     // a day's marker sits at noon
const sheetId = d => d.id || (ui.sheet && ui.sheet.id);
const tgl = (arr, v) => arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v];

Object.assign(A, {
  /* ----- the door ----- */
  doorQuid() { ui.sheet = { type: 'passkey' }; render(); },
  doorNone() { ui.sheet = { type: 'doorNone' }; render(); },
  doorHow() { ui.sheet = { type: 'doorHow' }; render(); },
  signin(d) {
    if (!STAFF[d.id]) return;
    S.user = d.id; ui.tab = pref('home'); ui.floorView = pref('floor'); ui.mineOnly = false; applyLook();
    emit('session.started', { actor: me().pid, place: VENUE.place, payload: { kind: 'staff', method: 'passkey', simulated: true } });
    save(); go('main'); toast(`Good evening, ${esc(firstName(me().name))}.`);
  },
  signout() { if (S.user) emit('session.ended', { actor: me().pid, payload: { kind: 'staff' } }); S.user = null; save(); go('door'); },
  resetDemo() { ui.sheet = { type: 'confirmReset' }; render(); },
  resetDemoGo() { const u = S.user, school = S.school, look = S.settings.look, prefs = S.prefs; S = seed(); S.user = u; S.settings.look = look; S.prefs = prefs || {}; if (school) S.school = school; save(); ui.day = null; ui.checkId = null; ui.verify = null; ui.tab = pref('home'); go('main'); toast('A fresh night. It is 7:07 PM.'); },

  /* ----- the corner keys ----- */
  os() { if (ui.screen === 'os') return A.osBack(); ui.osFrom = ui.screen; go('os'); },
  osOpen() { go('os'); },
  osBack() { const f = ui.osFrom; go(f && SCREENS[f] && !['os', 'ledger', 'door', 'pro', 'proch', 'preshift'].includes(f) ? f : 'main'); },
  invite() { ui.sheet = { type: 'invite' }; hideToast(); render(); },
  you() { ui.sheet = { type: 'you' }; hideToast(); render(); },
  ask() { ui.sheet = { type: 'ask', q: '', k: '' }; hideToast(); render(); },
  askQ(d) { ui.sheet = { type: 'ask', q: d.q, k: d.q }; render(); },
  look(d) { S.settings.look = d.v; save(); applyLook(); render(); },

  /* ----- navigation ----- */
  tab(d) { ui.tab = d.t; if (d.t === 'book') ui.tlInit = true; go('main'); },
  toMain() { go('main'); },
  closeSheet() { const back = ui.sheet && ui.sheet.back; ui.sheet = back && back.type === 'steps' ? back : null; render(); },

  /* ----- book ----- */
  day(d) { ui.day = d.k === todayKey() ? null : d.k; ui.tlInit = true; ui.showDone = false; resetScroll.add('main'); render(); },
  showDone() { ui.showDone = true; render(); },
  bookView(d) { ui.bookView = d.v; ui.tlInit = true; render(); },
  resOpen(d) { ui.sheet = { type: 'res', id: d.id, k: d.id }; hideToast(); render(); },
  resConfirm(d) { const r = resById(sheetId(d)); r.status = 'confirmed'; emit('reservation.confirmed', { thing: r.id, payload: { channel: 'host' } }); save(); render(); toast(`${esc(firstName(guestName(r.pid)))} confirmed.`); },
  resArrive(d) {
    const r = resById(sheetId(d)), g = guestOf(r.pid);
    doArrive(r); save(); buzz(12);
    if (ui.sheet && ui.sheet.type === 'res') ui.sheet = null;
    render();
    toast(`${esc(firstName(g.name))} is here.`, 'resSeat', 'Seat', `data-id="${r.id}"`);
  },
  resUnarrive(d) { const r = resById(sheetId(d)); undoArrive(r); save(); render(); toast('Check-in undone.'); },
  resSeat(d) { const id = sheetId(d); ui.sheet = { type: 'seat', kind: 'res', id, k: 'r' + id }; hideToast(); render(); },
  resTable(d) {
    const r = resById(sheetId(d)), ch = checkById(r.checkId);
    ui.sheet = null;
    if (canEdit(ch)) return openOrder(ch);
    ui.checkId = ch.id; go('check');
  },
  resCancel(d) {
    const r = resById(sheetId(d));
    r.prev = r.status; r.status = 'cancelled'; r.endEv = emit('reservation.cancelled', { thing: r.id, payload: { by: 'host' } });
    save(); ui.sheet = null; render(); toast('Booking cancelled.', 'resRestore', 'Undo', `data-id="${r.id}"`);
  },
  resNoShow(d) {
    const r = resById(sheetId(d));
    r.prev = r.status; r.status = 'noshow'; r.endEv = emit('reservation.missed', { thing: r.id, payload: { minutes_late: Math.round((now() - r.at) / MIN) } });
    save(); ui.sheet = null; render(); toast(`Marked as missed${r.table ? `. Table ${r.table} is released.` : '.'}`, 'resRestore', 'Undo', `data-id="${r.id}"`);
  },
  resRestore(d) { const r = resById(d.id); reverseEvent(r.endEv, 'restored by host'); r.status = r.prev || 'confirmed'; save(); hideToast(); render(); },
  pickTable() { ui.sheet = { type: 'pickTable', id: ui.sheet.id, k: 'pt' + ui.sheet.id }; render(); },
  resSetTable(d) { const r = resById(ui.sheet.id); r.table = d.t || null; save(); ui.sheet = { type: 'res', id: r.id, k: r.id }; render(); toast(r.table ? `Table ${r.table} held for ${fmtTime(r.at)}.` : 'Table released.'); },
  resEdit(d) {
    const r = resById(sheetId(d));
    ui.nr = { party: r.party, day: dayStart(r.at), at: r.at, pid: r.pid, q: '', newName: '', newPhone: '', occasion: r.occasion, seating: [...(r.seating || [])], notes: r.notes, table: r.table || 'none', editId: r.id, from: ui.screen };
    go('newres');
  },
  textOpen(d) { ui.sheet = { type: 'text', id: d.id || null, pid: d.p || null, k: d.id || d.p }; render(); },
  textSend(d) {
    const sh = ui.sheet, r = sh.id && resById(sh.id), g = guestOf(r ? r.pid : sh.pid);
    S.texts.push({ pid: g.pid, at: now(), msg: d.m });
    save(); ui.sheet = null; render(); toast(`Text to ${esc(firstName(g.name))}, simulated.`);
  },

  /* ----- waitlist and walk-ins ----- */
  wlAdd() { ui.sheet = { type: 'wlAdd', party: 2, name: '', phone: '', pid: null, quote: null }; render(); },
  wlOpen(d) { ui.sheet = { type: 'wait', id: d.id, k: d.id }; hideToast(); render(); },
  wlParty(d) { ui.sheet.party = +d.n; ui.sheet.quote = null; render(); },
  wlClear() { ui.sheet.pid = null; render(); },
  wlQuote(d) { const sh = ui.sheet; sh.quote = Math.max(0, (sh.quote ?? quoteWait(sh.party)) + +d.d); render(); },
  wlSave() {
    const sh = ui.sheet, g = sh.pid ? guestOf(sh.pid) : addGuest(sh.name.trim(), sh.phone.trim());
    const w = { id: 'W-' + (++S.seq.wl), pid: g.pid, party: sh.party, joined: now(), quote: sh.quote ?? quoteWait(sh.party), notified: null, status: 'waiting', notes: '' };
    S.wait.push(w);
    emit('waitlist.joined', { actor: g.pid, place: ROOMS.dining.place, thing: w.id, payload: { party: w.party, quote_min: w.quote } });
    save(); ui.tab = 'book'; ui.bookView = 'list'; ui.day = null; go('main'); toast(`${esc(firstName(g.name))} is on the list. Quoted ${w.quote} minutes.`);
  },
  wlNotify(d) {
    const w = waitById(d.id), g = guestOf(w.pid);
    w.status = 'notified'; w.notified = now();
    emit('waitlist.notified', { thing: w.id, payload: { channel: 'text' } });
    S.texts.push({ pid: g.pid, at: now(), msg: 'Your table is ready.' });
    save(); ui.sheet = null; render(); toast(`Texted ${esc(firstName(g.name))}: your table is ready. Simulated.`);
  },
  wlSeat(d) { ui.sheet = { type: 'seat', kind: 'wait', id: d.id, k: 'w' + d.id }; hideToast(); render(); },
  wlLeft(d) { const w = waitById(d.id); w.status = 'left'; emit('waitlist.left', { thing: w.id, payload: { waited_min: Math.round((now() - w.joined) / MIN) } }); save(); ui.sheet = null; render(); toast('Removed from the waitlist.'); },
  walkinOpen() { ui.sheet = { type: 'walkin' }; render(); },
  walkinParty(d) { ui.sheet = { type: 'doorCheck', party: +d.n, name: '', next: null, k: 'dc' + d.n }; render(); },
  /* past the door: the host is known, and the party goes to a table */
  doorPass(g, method) {
    const sh = ui.sheet, next = sh.next; if (!g) return;
    const k = { at: now(), method };
    if (next && next.t) { ui.sheet = { type: 'seat', kind: 'walkin', party: sh.party, pid: g.pid, checkpoint: k }; return A.seatAt({ t: next.t, kind: 'walkin', party: sh.party }); }
    ui.sheet = { type: 'seat', kind: 'walkin', party: sh.party, pid: g.pid, checkpoint: k, k: 'wi' + sh.party }; render(); toast(`${esc(firstName(g.name))} is hosting a party of ${sh.party}.`);
  },
  doorHost() {
    const sh = ui.sheet; if (!sh || sh.type !== 'doorCheck' || doorPolicy() === 'members') return;
    const n = (sh.name || '').trim(); if (n.split(/\s+/).length < 2) return toast('A first and last name.');
    A.doorPass(addGuest(n), 'named');
  },
  doorPolicySet(d) {
    if (!can('rooms') || !DOOR_POLICY.some(x => x[0] === d.v) || doorPolicy() === d.v) return;
    S.pro.door = d.v; emit('rule.changed', { actor: me().pid, place: VENUE.place, payload: { rule: 'door', to: d.v } }); save(); render();
    toast(d.v === 'members' ? 'Members club: members enter by QUID, and their guests with them.' : 'Open door: every walk-in party’s host is named at the door.');
  },
  pacePeriod(d) { ui.pacePeriod = d.v; ui.paceSel = null; render(); },
  seatAt(d) {
    if (openFor(d.t) || S.linger[d.t] || S.dirty[d.t]) return toast(`Table ${d.t} is not ready to seat.`);
    const sh = ui.sheet || {}, o = { kind: d.kind || sh.kind, id: d.id || sh.id, party: +d.party || sh.party, pid: sh.pid, checkpoint: sh.checkpoint };
    if (o.kind === 'walkin' && !o.pid) { ui.sheet = { type: 'doorCheck', party: o.party, name: '', next: { t: d.t }, k: 'dc' + d.t }; return render(); }     // nobody is seated before the door check
    const c = seatParty(o, d.t);
    save(); buzz([15, 30, 15]); ui.sheet = null;
    if (c.server === S.user) { openOrder(c); toast(`Table ${c.table} is yours. ${plural(c.guests, 'guest')} seated.`); return; }
    render();
    toast(`Seated at table ${c.table}, ${esc(firstName(STAFF[c.server].name))}’s section.`, 'openCheck', 'Check', `data-id="${c.id}"`);
  },

  /* ----- new reservation ----- */
  nrStart(d) {
    ui.nr = { party: 2, day: ui.day ? keyMs(ui.day) : dayNoon(now()), at: null, pid: (d && d.p) || null, q: '', newName: '', newPhone: '', occasion: '', seating: [], notes: '', table: 'auto', editId: null, from: ui.screen };
    go('newres');
  },
  nrBack() { const from = ui.nr.from; ui.nr = null; go(from === 'guest' ? 'guest' : 'main'); },
  nrParty(d) { ui.nr.party = +d.n; render(); },
  nrDay(d) { ui.nr.day = +d.d; ui.nr.at = null; render(); },
  nrTime(d) { ui.nr.at = +d.at; buzz(); render(); },
  nrGuest(d) { ui.nr.pid = d.p; render(); },
  nrNew() { ui.nr.newName = ui.nr.q.trim(); render(); },
  nrClear() { ui.nr.pid = null; ui.nr.newName = ''; render(); },
  nrOcc(d) { ui.nr.occasion = ui.nr.occasion === d.v ? '' : d.v; render(); },
  nrSeat(d) { ui.nr.seating = tgl(ui.nr.seating, d.v); render(); },
  nrTable(d) { ui.nr.table = d.t; render(); },
  nrSave() {
    const nr = ui.nr;
    if (doorPolicy() === 'members' && !(nr.pid && guestOf(nr.pid) && guestOf(nr.pid).quid)) return toast('Members club: a booking is made with the member’s QUID.');
    const g = nr.pid ? guestOf(nr.pid) : addGuest(nr.newName.trim(), nr.newPhone.trim());
    const pref = [...new Set([...nr.seating, ...g.seating])], dur = turnFor(nr.party);
    const best = suggestTables(nr.party, nr.at, dur, { ignoreId: nr.editId, pref }).filter(x => !x.warn)[0];
    const table = nr.table === 'auto' ? (best ? best.t.id : null) : nr.table === 'none' ? null : nr.table;
    let r;
    if (nr.editId) {
      r = resById(nr.editId);
      const old = lastEvent('reservation.booked', e => e.thing_id === r.id);
      if (old) reverseEvent(old.event_id, 'booking changed');
      Object.assign(r, { party: nr.party, at: nr.at, dur, table, occasion: nr.occasion, notes: nr.notes.trim(), seating: nr.seating, pid: g.pid });
    } else {
      r = { id: 'R-' + (++S.seq.res), pid: g.pid, party: nr.party, at: nr.at, dur, table, status: 'booked', occasion: nr.occasion, notes: nr.notes.trim(), source: 'host', seating: nr.seating, checkId: null, arrivedAt: null, seatedAt: null, doneAt: null, by: S.user, created: now() };
      S.res.push(r);
    }
    emit('reservation.booked', { actor: g.pid, place: resPlace(r), thing: r.id, payload: { party: r.party, for: isoAt(r.at), source: 'host', ...(r.occasion ? { occasion: r.occasion } : {}), ...(nr.editId ? { supersedes: true } : {}) } });
    save();
    ui.day = dayKey(r.at) === todayKey() ? null : dayKey(r.at); ui.bookView = 'list'; ui.tab = 'book'; ui.nr = null;
    go('main');
    toast(`${nr.editId ? 'Changed' : 'Booked'}. ${esc(firstName(g.name))}, ${fmtDay(r.at)} at ${fmtTime(r.at)}${table ? `, table ${table}` : ''}.`, 'resOpen', 'View', `data-id="${r.id}"`);
  },

  /* ----- floor ----- */
  room(d) { ui.room = d.r; render(); },
  mineOnly() { ui.mineOnly = !ui.mineOnly; render(); },
  tableOpen(d) { ui.sheet = { type: 'table', t: d.t, k: d.t }; hideToast(); render(); },
  tableReady(d) {
    const c = lastClosed(d.t), n = now();
    if (c && c.steps && c.steps.farewell && !c.steps.reset) {
      const late = Math.max(0, Math.round((n - c.steps.farewell.at) / MIN) - stdWin(svcOf(c), 'reset'));
      c.steps.reset = { at: n, late, by: S.user };
      emit('step.completed', { actor: me().pid, place: tablePlace(d.t), thing: 'chk_' + c.id, payload: { step: 'reset', late_min: late } });
    }
    delete S.dirty[d.t]; save(); ui.sheet = null; hideToast(); render(); toast(`Table ${d.t} is back on the floor.`);
  },
  /* paid, lingering, departed, reset: four states. A teammate confirms the last two. */
  tableLeft(d) {
    const L = S.linger[d.t]; if (!L) return;
    const c = checkById(L.id), n = now();
    if (c) { c.steps = c.steps || {}; c.steps.farewell = { at: n, late: 0, by: S.user }; emit('step.completed', { actor: me().pid, place: tablePlace(d.t), thing: 'chk_' + c.id, payload: { step: 'farewell', late_min: 0 } }); }
    delete S.linger[d.t]; S.dirty[d.t] = n; save(); ui.sheet = null; render(); toast(`Table ${d.t} needs a reset.`, 'tableReady', 'Ready', `data-t="${d.t}"`);
  },

  /* ----- TABLESIDE PRO: set by the seats, read by the floor ----- */
  proOpen() { if (!can('pro')) return toast('TABLESIDE PRO is managed by the admin, GM and manager seats.'); ui.proSvc = null; go('pro'); },
  proHome() { if (!can('pro')) return; ui.proSvc = null; go('pro'); },
  proCh(d) { if (!can('pro')) return; ui.proCh = d.c; ui.proSvc = null; go('proch'); },
  proSvc(d) { ui.proCh = 'service'; ui.proSvc = d.s; go('proch'); },
  proSvcBack() { ui.proSvc = null; go('proch'); },
  stdWin(d) {
    if (!can('standard')) return toast('A GM or admin seat changes the standard.');
    const x = std(d.s).find(s => s.id === d.b), to = Math.min(60, Math.max(1, x.win + +d.d)); if (to === x.win) return;
    S.pro.std[d.s] = S.pro.std[d.s] || {};
    if (to === x.base) delete S.pro.std[d.s][d.b]; else S.pro.std[d.s][d.b] = to;
    emit('standard.changed', { actor: me().pid, place: VENUE.place, payload: { service: d.s, step: d.b, from_min: x.win, to_min: to } });
    save(); render();
  },
  stdReset(d) { if (!can('standard')) return; S.pro.std[d.s] = {}; emit('standard.changed', { actor: me().pid, place: VENUE.place, payload: { service: d.s, returned_to: 'card' } }); save(); render(); toast(`${SVC[d.s].n} is back on the card.`); },
  roomSvc(d) {
    if (!can('rooms') || svcOfRoom(d.r) === d.s || !LIVE_SVC.includes(d.s)) return;
    S.pro.rooms[d.r] = d.s; emit('service.assigned', { actor: me().pid, place: ROOMS[d.r].place, payload: { service: d.s } });
    save(); render(); toast(`${ROOMS[d.r].name} now runs ${SVC[d.s].n.toLowerCase()}.`);
  },
  opType(d) {
    if (!can('rooms')) return; const t = OP_TYPES.find(o => o[0] === d.v); if (!t || S.pro.opType === d.v) return;
    S.pro.opType = d.v; S.pro.periods = { ...(S.pro.periods || {}), open: t[3].slice() }; if (d.v === 'club') S.pro.door = 'members';
    emit('rule.changed', { actor: me().pid, place: VENUE.place, payload: { rule: 'operation', to: d.v, periods_open: t[3].length } });
    save(); render(); toast(`${t[1]}: ${t[3].length === PERIODS.length ? 'open around the clock' : plural(t[3].length, 'meal period') + ' open'}.`);
  },
  /* service times: a GM or admin seat opens a period, moves when one begins, and sets a program's look */
  lookPreview(d) { ui.lookPreview = ui.lookPreview === d.g ? null : d.g; applyLook(); render(); },
  periodOpen(d) {
    if (!can('standard') || !PERIODS.some(p => p[0] === d.p)) return; const P = periodSet(), open = P.open.includes(d.p) ? P.open.filter(x => x !== d.p) : PERIODS.map(p => p[0]).filter(x => x === d.p || P.open.includes(x));
    S.pro.periods = { ...(S.pro.periods || {}), open }; emit('rule.changed', { actor: me().pid, place: VENUE.place, payload: { rule: 'period', period: d.p, open: open.includes(d.p) } }); save(); applyLook(); render();
  },
  periodMove(d) {
    if (!can('standard')) return; const L = periodList(), i = L.findIndex(p => p.id === d.p); if (i <= 0) return;      // the day always opens at 5:00 AM
    const lo = L[i - 1].s + 30, hi = (i + 1 < L.length ? L[i + 1].s : PERIOD_END) - 30, to = Math.max(lo, Math.min(hi, L[i].s + 30 * Math.sign(+d.d))); if (to === L[i].s) return;
    S.pro.periods = { ...(S.pro.periods || {}), starts: { ...((S.pro.periods || {}).starts || {}), [d.p]: to } };
    emit('rule.changed', { actor: me().pid, place: VENUE.place, payload: { rule: 'period', period: d.p, from_min: L[i].s, to_min: to } }); save(); applyLook(); render();
  },
  programSet(d) {
    if (!can('standard')) return; const P = PROGRAMS.find(x => x.id === d.g); if (!P) return; const cur0 = programs().find(x => x.id === d.g);
    const o = { ...(((S.pro.programs || {})[d.g]) || {}) }; if (d.k === 'on') o.on = !cur0.on; else if (d.k === 'look' && LOOKS.some(l => l[0] === d.v && d.v !== 'auto')) o.look = d.v; else return;
    S.pro.programs = { ...(S.pro.programs || {}), [d.g]: o };
    emit('rule.changed', { actor: me().pid, place: VENUE.place, payload: { rule: 'program', program: d.g, ...(d.k === 'on' ? { on: o.on } : { look: o.look }) } }); save(); applyLook(); render();
  },
  seatOpen(d) { if (!can('seats')) return; ui.sheet = { type: 'seatLevel', id: d.id, k: d.id }; render(); },
  seatSet(d) {
    if (!can('seats') || !STAFF[d.id] || !LEVELS[d.v]) return;
    if (levelOf(d.id) === 'admin' && d.v !== 'admin' && !Object.keys(STAFF).some(id => id !== d.id && levelOf(id) === 'admin')) { ui.sheet = null; render(); return toast('The house keeps at least one admin seat.'); }
    S.pro.levels[d.id] = d.v; emit('seat.assigned', { actor: me().pid, place: VENUE.place, payload: { person: STAFF[d.id].pid, level: d.v } });
    save(); ui.sheet = null; render(); toast(`${esc(firstName(STAFF[d.id].name))} now holds: ${LEVELS[d.v]}.`);
  },
  stTab(d) { ui.stTab = d.v; resetScroll.add('main'); render(); },
  fold(d) { ui.fold = ui.fold || {}; ui.fold[d.k] = !foldOpen(d.k, d.def === '1'); render(); },
  foldAll(d) { ui.fold = ui.fold || {}; d.keys.split(',').forEach(k => { ui.fold[k] = d.v === '1'; }); render(); },
  /* three ways a shift is filled: by hand, picked up and approved, or by the ratios */
  staffPlaceOpen(d) { if (!can('staff')) return; ui.sheet = { type: 'staffPlace', key: d.k, k: d.k }; render(); },
  staffPlace(d) {
    if (!can('staff') || !stP(d.id)) return;
    if (!stPlaceable(staffPlan(), d.k, d.id)) { ui.sheet = null; render(); return toast('That placement does not close a gap.'); }
    S.pro.pins = (S.pro.pins || []).filter(x => !(x.key === d.k && x.pid === d.id)); S.pro.pins.push({ key: d.k, pid: d.id, via: 'hand' });
    emit('shift.assigned', { actor: me().pid, place: VENUE.place, payload: { opening: d.k, role: stKey(d.k)[1], person: d.id, via: 'hand' } });
    save(); ui.sheet = null; render(); toast(`${esc(stP(d.id).n)} is placed.`);
  },
  staffRelease(d) {
    if (!can('staff')) return; const had = (S.pro.pins || []).find(x => x.key === d.k && x.pid === d.id); if (!had) return;
    S.pro.pins = S.pro.pins.filter(x => x !== had);
    emit('shift.released', { actor: me().pid, place: VENUE.place, payload: { opening: d.k, role: stKey(d.k)[1], person: d.id.startsWith('u:') ? STAFF[d.id.slice(2)].pid : d.id, by: 'manager' } });
    save(); render(); toast('Released. The ratios fill it if someone is free.');
  },
  staffAuto() {
    if (!can('staff')) return; const n = (S.pro.pins || []).filter(x => x.via === 'hand').length; if (!n) return;
    S.pro.pins = S.pro.pins.filter(x => x.via !== 'hand');
    emit('shift.released', { actor: me().pid, place: VENUE.place, payload: { returned_to: 'ratios', placements: n, by: 'manager' } });
    save(); render(); toast('Back on the ratios. Picked-up shifts stand.');
  },
  shiftAsk(d) {
    const o = staffPlan().openings.find(x => x.key === d.k); if (!o) return toast('That shift is no longer open.');
    S.pro.asks = S.pro.asks || []; if (S.pro.asks.some(x => x.key === d.k && x.who === S.user)) return;
    if (!stCanPlace(d.k, 'u:' + S.user)) return toast('You hold a shift that overlaps this one.');
    S.pro.asks.push({ key: d.k, who: S.user, at: now() });
    emit('shift.requested', { actor: me().pid, place: VENUE.place, payload: { opening: d.k, role: o.role } });
    save(); render(); toast('Asked. A manager approves it.');
  },
  shiftWithdraw(d) {
    const ask = (S.pro.asks || []).find(x => x.key === d.k && x.who === S.user), pin = (S.pro.pins || []).find(x => x.key === d.k && x.pid === 'u:' + S.user); if (!ask && !pin) return;
    if (ask) S.pro.asks = S.pro.asks.filter(x => x !== ask); if (pin) S.pro.pins = S.pro.pins.filter(x => x !== pin);
    emit('shift.released', { actor: me().pid, place: VENUE.place, payload: { opening: d.k, role: stKey(d.k)[1], person: me().pid, by: 'person' } });
    save(); render(); toast(pin ? 'Given back. It is open again.' : 'Withdrawn.');
  },
  shiftApprove(d) {
    if (!can('staff') || !STAFF[d.id]) return; const ask = (S.pro.asks || []).find(x => x.key === d.k && x.who === d.id); if (!ask) return;
    S.pro.asks = S.pro.asks.filter(x => x !== ask);
    if (!staffPlan().openings.some(o => o.key === d.k) || !stCanPlace(d.k, 'u:' + d.id)) { save(); render(); return toast('That shift is no longer open.'); }
    S.pro.pins = S.pro.pins || []; S.pro.pins.push({ key: d.k, pid: 'u:' + d.id, via: 'pick' });
    emit('shift.assigned', { actor: me().pid, place: VENUE.place, payload: { opening: d.k, role: stKey(d.k)[1], person: STAFF[d.id].pid, via: 'pick' } });
    save(); render(); toast(`${esc(stU(d.id).n)} has the shift.`);
  },
  shiftDecline(d) {
    if (!can('staff') || !STAFF[d.id]) return; const ask = (S.pro.asks || []).find(x => x.key === d.k && x.who === d.id); if (!ask) return;
    S.pro.asks = S.pro.asks.filter(x => x !== ask);
    emit('shift.declined', { actor: me().pid, place: VENUE.place, payload: { opening: d.k, role: stKey(d.k)[1], person: STAFF[d.id].pid } });
    save(); render(); toast('Declined. It stays open.');
  },
  ratioStep(d) {
    if (!can('staff')) return toast('A manager, GM or admin seat changes the staffing matrix.');
    const r = ST_RATIO[d.k]; if (!r || !r.step) return;
    const from = ratioOf(d.k), to = Math.min(r.hi, Math.max(r.lo, from + r.step * Math.sign(+d.d))); if (!(to !== from)) return;
    S.pro.ratios = S.pro.ratios || {};
    if (to === r.per) delete S.pro.ratios[d.k]; else S.pro.ratios[d.k] = to;
    emit('ratio.changed', { actor: me().pid, place: VENUE.place, payload: { ratio: d.k, from_per: from, to_per: to } });
    save(); render();
  },
  ratioReset() { if (!can('staff') || !Object.keys(S.pro.ratios || {}).length) return; S.pro.ratios = {}; emit('ratio.changed', { actor: me().pid, place: VENUE.place, payload: { returned_to: 'house ratios' } }); save(); render(); toast('The matrix is back on the house ratios.'); },
  staffOff(d) { if (!can('staff') || !stP(d.id)) return; S.pro.staffOff = S.pro.staffOff || {}; if (S.pro.staffOff[d.id]) delete S.pro.staffOff[d.id]; else { S.pro.staffOff[d.id] = 1; S.pro.pins = (S.pro.pins || []).filter(x => x.pid !== d.id); S.pro.outs = (S.pro.outs || []).filter(x => x.pid !== d.id); } save(); render(); },
  vendorOpen() { if (!can('vendors')) return; ui.sheet = { type: 'vendor', name: '', cat: VENDOR_CATS[0] }; render(); },
  vendorCat(d) { ui.sheet.cat = d.v; render(); },
  vendorSave() { const n = ui.sheet.name.trim(); if (!n || !can('vendors')) return; S.pro.vendors.push({ id: uid('v'), name: n, cat: ui.sheet.cat, days: '', cutoff: '' }); save(); ui.sheet = null; render(); },
  payView(d) {
    if (!can('payroll') || !PAY_VIEW[d.v] || payView() === d.v) return;
    const from = payView(); S.pro.payView = d.v;
    emit('rule.changed', { actor: me().pid, place: VENUE.place, payload: { rule: 'pay_view', from, to: d.v } });
    save(); render(); toast(d.v === 'team' ? 'Pay by role now shows on everyone’s own page.' : 'Pay shows to every seat.');
  },
  payrollCopy() {
    if (!can('payroll')) return;
    const text = ['person,level,signed_in,hours,checks_closed,covers,gratuity', ...payrollRows().map(r => [r.name, r.level, r.start ? fmtTime(r.start) : '', r.hours ? r.hours.toFixed(2) : '', r.checks, r.covers, r.tips.toFixed(2)].join(','))].join('\n');
    try { navigator.clipboard.writeText(text).then(() => toast('Tonight, by person, copied as CSV.'), () => toast('Copy was blocked by the browser.')); } catch (e) { toast('Copy is not available in this browser.'); }
  },
  preshiftOpen() { ui.preFrom = ['pro', 'proch'].includes(ui.screen) ? 'pro' : 'os'; ui.preDay = 'today'; go('preshift'); },
  preDay(d) { ui.preDay = d.v; resetScroll.add('main'); render(); },
  preTick(d) {
    const p = preshiftFor(d.k); if (p.approved) return;
    if (p.ticks[d.i]) delete p.ticks[d.i]; else p.ticks[d.i] = { by: firstName(me().name), at: now() };
    save(); buzz(); render();
  },
  preApprove(d) {
    const p = preshiftFor(d.k), [a, b] = preCount(d.k);
    if (p.approved || a < b) return;
    if (!can('approve')) return toast('An admin, GM or manager seat approves the room.');
    p.approved = { by: firstName(me().name), at: now() };
    emit('preshift.approved', { actor: me().pid, place: VENUE.place, payload: { service: p.svc, items: b, for: d.k } });
    save(); buzz([15, 30, 15]); render(); toast('The room is approved.');
  },

  /* ----- steps of service ----- */
  floorView(d) { ui.floorView = d.v; resetScroll.add('main'); render(); },
  planStyle() { setPref('plan', pref('plan') === 'open' ? 'detail' : 'open'); render(); },
  pref(d) { setPref(d.k, d.v); if (d.k === 'floor') ui.floorView = d.v; applyLook(); render(); },
  settingsOpen() { ui.sheet = { type: 'settings' }; render(); },
  standardOpen() { const from = ui.sheet && ui.sheet.type === 'steps' ? ui.sheet : null, ch = from && checkById(from.id); ui.sheet = { type: 'standard', back: from, svc: ch ? svcOf(ch) : null }; render(); },
  stepsOpen(d) { ui.sheet = { type: 'steps', id: +d.id, k: d.id }; hideToast(); render(); },
  stepDone(d) {
    const ch = checkById(d.id), x = ch && stepInfo(ch).find(s => s.id === d.s);
    if (!x || x.state !== 'pending') return;
    const n = now(), late = x.due && n > x.due ? Math.round((n - x.due) / MIN) : 0;
    ch.steps = ch.steps || {}; ch.steps[d.s] = { at: n, late, by: S.user };
    ch.stepEv = ch.stepEv || {}; ch.stepEv[d.s] = emit('step.completed', { actor: me().pid, place: tablePlace(ch.table), thing: 'chk_' + ch.id, payload: { step: d.s, late_min: late } });
    save(); buzz(12); render();
    if (!ui.sheet) toast(`${x.n}. Table ${ch.table}${late ? `, ${late} min late` : ''}.`, 'stepUndo', 'Undo', `data-id="${ch.id}" data-s="${d.s}"`);
  },
  stepUndo(d) { const ch = checkById(d.id); if (!ch || !ch.steps || !ch.steps[d.s]) return; reverseEvent(ch.stepEv && ch.stepEv[d.s], 'step unmarked'); delete ch.steps[d.s]; save(); hideToast(); render(); },
  promise(d) {
    const ch = checkById(d.id), n = now(), win = PROMISES[d.k][1];
    const open = (ch.promises || []).find(p => p.kind === d.k && !p.done);
    if (open) return askAgain(ch, open);
    ch.promises = ch.promises || []; ch.promises.push({ id: uid('p'), kind: d.k, at: n, due: n + win * MIN, by: S.user, done: null });
    emit('promise.made', { actor: me().pid, place: tablePlace(ch.table), thing: 'chk_' + ch.id, payload: { kind: d.k, due_min: win } });
    save(); buzz(12); render();
  },
  promiseKept(d) {
    const ch = checkById(d.id), p = ch && (ch.promises || []).find(x => x.id === d.p);
    if (!p || p.done) return;
    const n = now(); p.done = n;
    emit('promise.kept', { actor: me().pid, place: tablePlace(ch.table), thing: 'chk_' + ch.id, payload: { kind: p.kind, minutes: Math.round((n - p.at) / MIN), late_min: Math.max(0, Math.round((n - p.due) / MIN)) } });
    save(); buzz(12); render();
    if (!ui.sheet) toast(`${PROMISES[p.kind][0]} is with table ${ch.table}.`);
  },
  askCheck(d) {
    const ch = checkById(d.id); if (!ch) return;
    if (ch.asked) return askAgain(ch, null);
    ch.asked = now(); emit('promise.made', { actor: me().pid, place: tablePlace(ch.table), thing: 'chk_' + ch.id, payload: { kind: 'check', due_min: stdWin(svcOf(ch), 'check') } });
    save(); buzz(12); render();
  },
  /* a slip of the thumb: unmark it. The event is reversed, not erased, and the window goes back to what it was. */
  askedOnce(d) {
    const ch = checkById(d.id), p = ch && d.p ? (ch.promises || []).find(x => x.id === d.p) : null, n = now();
    if (!ch || ch.status !== 'open' || !(canEdit(ch) || can('twice'))) return;                       // the server, or a seat
    if (p && (p.done || !p.twice || n - p.twice >= 3 * MIN)) return;                                   // open, and within three minutes
    if (!d.p && (!ch.askedTwice || n - ch.askedTwice.at >= 3 * MIN)) return;
    if (p && p.twice) { reverseEvent(p.twiceEv, 'asked twice unmarked'); p.due = p.due0; delete p.twice; delete p.due0; delete p.twiceEv; }
    else if (ch && !d.p && ch.askedTwice) { reverseEvent(ch.askedTwice.ev, 'asked twice unmarked'); delete ch.askedTwice; }
    else return;
    save(); render();
  },
  /* the collision forecast: one tap asks the captain to take a table. The request is an event; the floor shows it to leads and seats. */
  handoffAsk() {
    const c = collision(), n = now();
    if (!c) { render(); return toast('Those tables no longer need you at once.'); }
    if (handoffFor(c)) return;
    S.handoffs = S.handoffs || [];
    S.handoffs.push({ id: uid('h'), by: S.user, at: n, tables: c.tables, when: c.at, until: c.until });
    emit('handoff.requested', { actor: me().pid, place: ROOMS[TABLES[c.tables[0]].room].place,
      payload: { tables: c.tables, checks: c.tables.map(t => openFor(t)).filter(Boolean).map(x => 'chk_' + x.id), in_min: Math.round((c.at - n) / MIN), apart_sec: Math.round((c.until - c.at) / 1000) } });
    save(); render(); toast('Asked. The captain sees it on the floor.');
  },
  hold(d) {
    const ch = checkById(d.id), n = now(), m = +d.m;
    ch.hold = { at: n, until: m ? n + m * MIN : null, by: S.user };
    emit('quiet.requested', { actor: me().pid, place: tablePlace(ch.table), thing: 'chk_' + ch.id, payload: m ? { minutes: m } : { until: 'signal' } });
    save(); buzz(12); render();
  },
  holdEnd(d) {
    const ch = checkById(d.id); if (!ch || !ch.hold) return;
    emit('quiet.ended', { actor: me().pid, place: tablePlace(ch.table), thing: 'chk_' + ch.id, payload: { minutes: Math.round((now() - ch.hold.at) / MIN) } });
    ch.hold = null; save(); render();
  },
  noteOpen() { ui.sheet = { type: 'note', text: '' }; render(); },
  noteSave() { const t = (ui.sheet.text || '').trim(); if (!t) return; S.notes.push({ id: uid('n'), text: t, by: firstName(me().name), at: now() }); save(); ui.sheet = null; render(); },
  noteDone(d) { S.notes = S.notes.filter(x => x.id !== d.id); save(); render(); },
  paceSel(d) { ui.paceSel = ui.paceSel === +d.i ? null : +d.i; render(); },
  tOrder(d) { const ch = checkById(d.id); ui.sheet = null; openOrder(ch); },
  tCheck(d) { ui.checkId = +d.id; go('check'); },
  pickup(d) {
    const ch = d.id ? checkById(d.id) : cur(), from = firstName(STAFF[ch.server].name);
    ch.server = S.user; save(); openOrder(ch); toast(`You picked up table ${ch.table} from ${esc(from)}.`);
  },

  /* ----- guests and QUID ----- */
  guestOpen(d) {
    const from = ui.screen, sh = ui.sheet;
    const why = sh && sh.type === 'res' ? 'booking' : sh && sh.type === 'wait' ? 'waitlist' : (from === 'order' || from === 'check' || (sh && ['table', 'seatGuests'].includes(sh.type))) ? 'table service' : from === 'main' && ui.tab === 'guests' ? 'guest book' : 'host stand';
    if (from !== 'guest') ui.guestFrom = from;
    logRead(d.p, why); save();
    ui.guestPid = d.p; go('guest');
  },
  guestBack() { go(ui.guestFrom && SCREENS[ui.guestFrom] && !['newres', 'guest', 'os', 'ledger', 'pay'].includes(ui.guestFrom) && (ui.guestFrom === 'main' || cur()) ? ui.guestFrom : 'main'); },
  prefsOpen(d) { const g = guestOf(d.p); ui.sheet = { type: 'prefs', pid: g.pid, allergies: [...g.allergies], diet: [...g.diet], seating: [...g.seating], tags: [...g.tags], none: !!(g.asked && !g.allergies.length) }; render(); },
  prefToggle(d) { ui.sheet[d.k] = tgl(ui.sheet[d.k], d.v); if (d.k === 'allergies') ui.sheet.none = false; render(); },
  prefNone() { ui.sheet.none = !ui.sheet.none; render(); },
  prefSave() {
    const sh = ui.sheet, g = guestOf(sh.pid), looked = sh.allergies.length || sh.none;
    Object.assign(g, { allergies: sh.allergies, diet: sh.diet, seating: sh.seating, tags: sh.tags, asked: looked ? { at: now(), by: firstName(me().name) } : null });
    emit('preference.captured', { actor: g.pid, payload: { kind: 'stated', source: 'host', allergies: g.allergies, allergies_asked: !!looked, diet: g.diet, seating: g.seating } });
    save(); ui.sheet = null; render(); toast(g.quid ? `Saved to ${esc(firstName(g.name))}’s record. They can see it.` : 'Saved. Held by this venue.');
  },
  quidOpen(d) { ui.sheet = { type: 'quid', mode: d.mode, pid: d.p || null, seat: +d.s || null, val: '', k: d.mode, prev: ui.sheet }; render(); },
  quidKey(d) { if (ui.sheet.val.length < 16) { ui.sheet.val += d.d; buzz(); render(); } },
  quidDel() { ui.sheet.val = ui.sheet.val.slice(0, -1); render(); },
  quidDemo() {
    const fresh = Object.keys(DIRECTORY).find(q => !guestByQuid(q)), known = S.guests.find(g => g.quid);
    ui.sheet.val = ui.sheet.mode === 'find' && known && ui.sheet.val !== known.quid ? (ui.sheet.val === fresh || !fresh ? known.quid : fresh) : (fresh || known.quid);
    buzz(12); render();
  },
  quidGo() {
    const sh = ui.sheet, q = sh.val, chk = quidCheck(q);
    if (!chk.ok) {
      emit('door.refused', { place: VENUE.place, payload: { reason: chk.why } });
      save(); buzz(80); sh.val = ''; render(); toast(`Not accepted. ${chk.why}.`);
      return;
    }
    if (sh.mode === 'identify') {
      const g = identify(guestOf(sh.pid), q);
      ui.guestPid = g.pid; ui.sheet = null; save(); render();
      toast(`The record is ${esc(firstName(g.name))}’s now. Everything moved with it.`);
      return;
    }
    const purpose = { find: 'guest book', nr: 'booking', wl: 'waitlist', seat: 'table service', pay: 'table service', door: 'table service' }[sh.mode];
    const { g, how } = resolveQuid(q, purpose), first = esc(firstName(g.name));
    const note = how === 'directory' ? `${first}’s first visit here. What they share came with the QUID.` : how === 'idlayer' ? 'A valid QUID. Resolved at the id layer, simulated.' : `${first} is in your guest book.`;
    if (sh.mode === 'find') { ui.sheet = null; ui.guestFrom = 'main'; ui.guestPid = g.pid; save(); go('guest'); toast(note); return; }
    if (sh.mode === 'nr') { ui.nr.pid = g.pid; ui.nr.newName = ''; ui.sheet = null; save(); render(); toast(note); return; }
    if (sh.mode === 'wl') { ui.sheet = { ...sh.prev, pid: g.pid }; save(); render(); toast(note); return; }
    if (sh.mode === 'door') { ui.sheet = sh.prev; A.doorPass(g, 'quid'); emit('door.entered', { actor: g.pid, place: VENUE.place, payload: { method: 'quid', at: 'door', party: (sh.prev || {}).party || null } }); save(); return; }
    if (sh.mode === 'pay') {                                            // scanned at payment: they host the table and pay
      const ch = cur(); if (!ch.pid) ch.pid = g.pid;
      emit('door.entered', { actor: g.pid, place: tablePlace(ch.table), payload: { method: 'quid', check: 'chk_' + ch.id, at: 'payment' } });
      if (ui.pay) ui.pay.payer = g.pid; ui.sheet = null; save(); buzz(12); render(); toast(note); return;
    }
    if (sh.mode === 'seat') {
      const ch = cur();
      ch.seatPid = ch.seatPid || {}; ch.seatPid[sh.seat] = g.pid;
      if (!ch.pid) ch.pid = g.pid;
      emit('door.entered', { actor: g.pid, place: tablePlace(ch.table), payload: { method: 'quid', seat: sh.seat, check: 'chk_' + ch.id } });
      ui.sheet = { type: 'seatGuests' }; save(); buzz(12); render();
    }
  },
  seatGuests() { ui.sheet = { type: 'seatGuests' }; render(); },
  seatClear(d) { const ch = cur(); delete ch.seatPid[+d.s]; save(); render(); },
  inviteOpen(d) { ui.sheet = { type: 'join', pid: d.p, email: '' }; render(); },
  inviteSend() {
    const sh = ui.sheet, g = guestOf(sh.pid), email = (sh.email || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return toast('That is not an email address.');
    const hash = sha256(email);                         // the address itself is never stored
    g.invite = { at: now(), hash, ev: emit('invitation.issued', { actor: me().pid, place: VENUE.place, payload: { invitee_hash: hash, for_anon: g.pid } }) };
    save(); ui.sheet = null; render(); toast('Invitation issued. The address is held as a hash.');
  },
  /* stands in for the person accepting on their own device: their act, not the venue's */
  inviteAccept(d) {
    const g = guestOf(d.p), q = quidDemo(mulberry32(parseInt(g.invite.hash.slice(0, 8), 16))), oldPid = g.pid, newPid = actorIdFor(q);
    emit('invitation.accepted', { actor: newPid, payload: { invitation: g.invite.ev, simulated: true } });
    emit('quid.issued', { actor: newPid, payload: { scheme: 1 } });
    g.quid = q; g.anon = null; g.pid = newPid; g.invite = null; g.shares = ['allergies', 'diet', 'seating'];
    repoint(oldPid, newPid);
    emit('person.identified', { actor: newPid, payload: { from_anon: oldPid, method: 'invitation' } });
    save(); render(); toast(`${esc(firstName(g.name))} accepted. The id layer issued a QUID, simulated.`);
  },
  unmerge(d) { unmergeGuest(guestOf(d.p), +d.i); save(); render(); toast('Merge undone. Both records are back.'); },
  algRemember(d) {
    const g = guestOf(d.p), list = d.v.split('|');
    g.allergies = [...new Set([...g.allergies, ...list])]; g.asked = { at: now(), by: firstName(me().name) };
    emit('preference.captured', { actor: g.pid, payload: { kind: 'stated', source: 'server', allergies: g.allergies } });
    save(); hideToast(); render(); toast(`Saved to ${esc(firstName(g.name))}’s record for next time.`);
  },

  /* ----- ordering ----- */
  seat(d) { ui.seat = +d.s; buzz(); render(); },
  addSeat() { const ch = cur(); ch.seats++; if (ch.seats > ch.guests) ch.guests = ch.seats; ui.seat = ch.seats; save(); render(); const el = document.querySelector('.seats .seat[aria-pressed=true]'); el && el.scrollIntoView({ inline: 'nearest', block: 'nearest' }); },
  cat(d) { ui.cat = d.c; resetScroll.add('list'); render(); },
  searchOn() { ui.searching = true; ui.q = ''; render(); const i = document.querySelector('[data-focus=q]'); i && i.focus(); },
  searchOff() { ui.searching = false; ui.q = ''; resetScroll.add('list'); render(); },
  /* sold out tonight: a team lead or a seat marks an item and brings it back. Everyone reads it, nobody can add it. */
  soldOutOpen() { ui.sheet = { type: 'soldOut', cat: 'main' }; hideToast(); render(); },
  soldOutCat(d) { ui.sheet.cat = d.c; resetScroll.add('ssold'); render(); },
  soldOutSet(d) {
    const it = ITEMS[d.i], on = d.v === '1', was = isSoldOut(d.i), n = now();
    if (!can('soldout')) return toast('A team lead or a manager, GM or admin seat marks an item sold out.');
    if (!it || on === !!was) return;
    S.soldOut = S.soldOut || {};
    if (on) S.soldOut[d.i] = { at: n, by: S.user }; else delete S.soldOut[d.i];
    emit(on ? 'item.sold_out' : 'item.restored', { actor: me().pid, place: VENUE.place, thing: 'itm_' + d.i, payload: on ? { item: d.i } : { item: d.i, minutes: Math.round((n - was.at) / MIN) } });
    const list = ui.sheet && ui.sheet.type === 'soldOut';
    save(); if (!list) ui.sheet = null; render();
    if (!list) toast(on ? `${esc(it.n)} is sold out tonight.` : `${esc(it.n)} is back on the menu.`);
  },
  soldItem(d) { ui.sheet = { type: 'soldItem', iid: d.i, seat: d.s != null ? +d.s : ui.seat, k: d.i }; hideToast(); render(); },
  /* the guest wanted it and could not have it: one line in their notes at this venue, so the next booking shows it */
  wantNext() {
    const sh = ui.sheet, ch = cur(), g = sh && canEdit(ch) ? seatGuest(ch, sh.seat) : null;
    if (!g || !isSoldOut(sh.iid) || !participates(ch, g)) return;
    const line = wantedNote(sh.iid, now());
    if (!g.notes.includes(line)) {
      g.notes = [g.notes, line].filter(Boolean).join(' ');
      emit('preference.captured', { actor: g.pid, payload: { kind: 'stated', source: 'server', wanted: [sh.iid], reason: 'sold_out' } });
    }
    save(); ui.sheet = null; render(); toast(`Noted for ${esc(firstName(g.name))}’s next visit.`);
  },
  add(d) {
    const it = ITEMS[d.i], ch = cur();
    if (isSoldOut(d.i)) return A.soldItem(d);
    if (!servedNow(it)) return toast(`${esc(it.n)}: ${servedWhen(it).toLowerCase()}.`);
    if (it.g.some(k => G[k].req)) return A.custom(d);
    const hits = allergyHits(ch, ui.seat, d.i, []);
    if (hits.length) { ui.sheet = { type: 'alert', iid: d.i, seat: ui.seat, hits, k: d.i }; hideToast(); buzz(60); return render(); }
    const r = addLine(ch, d.i);
    lastAdd = { lid: r.line.lid, prev: r.prev }; save(); buzz(12); render();
    toast(`${esc(it.n)}, ${seatName(r.line.seat).toLowerCase()}`, 'undo', 'Undo');
  },
  alertAdd() {
    if (isSoldOut(ui.sheet.iid)) return A.soldItem({ i: ui.sheet.iid, s: ui.sheet.seat });
    const sh = ui.sheet, ch = cur(), r = addLine(ch, sh.iid, { seat: sh.seat, allergens: sh.hits });
    lastAdd = { lid: r.line.lid, prev: r.prev }; save(); ui.sheet = null; render();
    toast(`${esc(ITEMS[sh.iid].n)} added with an allergy alert.`, 'undo', 'Undo');
  },
  undo() {
    const ch = cur();
    if (!ch || !lastAdd) return;
    const l = ch.items.find(x => x.lid === lastAdd.lid);
    if (l && !l.sent) { if (lastAdd.prev) l.qty = lastAdd.prev; else ch.items = ch.items.filter(x => x !== l); save(); }
    lastAdd = null; hideToast(); render();
  },
  custom(d) {
    const it = ITEMS[d.i];
    if (isSoldOut(d.i)) return A.soldItem(d);
    ui.sheet = { type: 'mod', k: d.i, iid: d.i, lid: null, sel: {}, allergens: [], reqs: [], note: '', qty: 1, seat: ui.seat, course: ui.course === 'auto' ? it.c : ui.course };
    hideToast(); render();
  },
  editLine(d) {
    const l = cur().items.find(x => x.lid === d.l), sel = {}, known = ITEMS[l.iid].bev ? REQ_BEV : REQ_FOOD, parts = l.note ? l.note.split(', ') : [];
    l.mods.forEach(m => (sel[m.g] = sel[m.g] || []).push(m.n));
    ui.sheet = { type: 'mod', k: l.lid, iid: l.iid, lid: l.lid, sel, allergens: [...l.allergens], reqs: parts.filter(p => known.includes(p)), note: parts.filter(p => !known.includes(p)).join(', '), qty: l.qty, seat: l.seat, course: l.course, back: 'tray' };
    render();
  },
  mSeat(d) { ui.sheet.seat = +d.s; render(); },
  mCourse(d) { ui.sheet.course = +d.c; render(); },
  mOpt(d) {
    const g = ITEMS[ui.sheet.iid].g.map(k => G[k]).find(x => x.n === d.g), sel = ui.sheet.sel[g.n] || [];
    ui.sheet.sel[g.n] = g.t === 'one' ? (sel[0] === d.o && !g.req ? [] : [d.o]) : tgl(sel, d.o);
    buzz(); render();
  },
  mAlg(d) { ui.sheet.allergens = tgl(ui.sheet.allergens, d.v); buzz(); render(); },
  mReq(d) { ui.sheet.reqs = tgl(ui.sheet.reqs, d.v); render(); },
  mQty(d) { if (+d.d > 0 && isSoldOut(ui.sheet.iid)) return toast(`${esc(ITEMS[ui.sheet.iid].n)} is sold out tonight.`); ui.sheet.qty = Math.max(1, ui.sheet.qty + +d.d); render(); },
  mSave() {
    const sh = ui.sheet, it = ITEMS[sh.iid], ch = cur(), mods = [];
    it.g.forEach(k => { const g = G[k]; (sh.sel[g.n] || []).forEach(n => { const o = g.o.find(x => x[0] === n); mods.push(o[1] ? { g: g.n, n, p: o[1] } : { g: g.n, n }); }); });
    const on = seatAllergies(ch, sh.seat), hits = lineAllergens(sh.iid, mods).filter(a => on.includes(a));
    const allergens = [...new Set([...sh.allergens, ...hits])], note = [...sh.reqs, sh.note.trim()].filter(Boolean).join(', ');
    if (sh.lid) {
      const was = ch.items.find(x => x.lid === sh.lid); if (isSoldOut(sh.iid) && sh.qty > was.qty) return toast(`${esc(it.n)} is sold out tonight.`);
      Object.assign(was, { mods, allergens, note, qty: sh.qty, seat: sh.seat, course: sh.course });
      save(); ui.sheet = sh.back === 'tray' ? { type: 'tray' } : null; render(); toast('Item updated.');
      return;
    }
    if (isSoldOut(sh.iid)) return A.soldItem({ i: sh.iid, s: sh.seat });
    const r = addLine(ch, sh.iid, { seat: sh.seat, course: sh.course, mods, allergens, note, qty: sh.qty });
    lastAdd = { lid: r.line.lid, prev: r.prev }; save(); ui.sheet = null; buzz(12); render();
    const pid = sh.seat && ch.seatPid && ch.seatPid[sh.seat], fresh = allergens.filter(a => !on.includes(a));
    if (pid && fresh.length) toast(`Added. Remember ${esc(fresh.join(', ').toLowerCase())} for ${esc(firstName(guestName(pid)))}?`, 'algRemember', 'Save', `data-p="${pid}" data-v="${esc(fresh.join('|'))}"`);
    else toast(`${esc(it.n)}, ${seatName(sh.seat).toLowerCase()}${hits.length ? '. Allergy alert on' : ''}`, 'undo', 'Undo');
  },
  tray() { ui.sheet = { type: 'tray' }; hideToast(); render(); },
  qty(d) { const ch = cur(), l = ch.items.find(x => x.lid === d.l); if (+d.d > 0 && isSoldOut(l.iid)) return toast(`${esc(l.name)} is sold out tonight.`); l.qty += +d.d; if (l.qty <= 0) ch.items = ch.items.filter(x => x !== l); save(); if (!pending(ch).length) ui.sheet = null; render(); },
  send() {
    const ch = cur(), pend = pending(ch);
    if (!pend.length) return;
    /* an item that sold out while it waited in the tray does not reach the kitchen */
    const gone = pend.find(l => isSoldOut(l.iid));
    if (gone) { ui.sheet = { type: 'tray' }; hideToast(); render(); return toast(`${esc(gone.name)} is sold out tonight. Take it off before sending.`); }
    const ts = now();
    pend.forEach(l => l.sent = ts);
    ui.ticketTs = ts;
    emit('order.sent', { place: tablePlace(ch.table), thing: 'chk_' + ch.id, payload: orderPayload(pend) });
    save(); ui.sheet = null; buzz([20, 40, 20]); render();
    toast(`${plural(sum(pend, l => l.qty), 'item')} sent to the kitchen.`, 'ticket', 'Ticket');
  },
  ticket(d) { ui.sheet = { type: 'ticket', all: !!(d && d.all), k: d && d.all ? 'all' : 'last' }; hideToast(); render(); },

  /* ----- check ----- */
  toCheck() { go('check'); },
  toOrder() { go('order'); },
  toChecks() { ui.tab = 'checks'; go('main'); },
  checkView(d) { ui.checkView = d.v; render(); },
  print() { ui.sheet = { type: 'print' }; render(); },
  printTo(d) { const ch = cur(); if (ch.status === 'open') { ch.printedAt = now(); ch.asked = ch.asked || ch.printedAt; } save(); ui.sheet = null; render(); toast(`Check printed at ${esc(d.p)}.`); },
  moveOpen() { ui.sheet = { type: 'move' }; render(); },
  moveTo(d) {
    const ch = cur(), from = ch.table, r = ch.resId && resById(ch.resId);
    ch.table = d.t; if (r) r.table = d.t; delete S.dirty[d.t];
    save(); ui.sheet = null; render(); toast(`Moved from table ${from} to ${d.t}.`);
  },
  countOpen() { ui.sheet = { type: 'count' }; render(); },
  setCount(d) { const ch = cur(), n = +d.n; ch.guests = n; ch.seats = Math.max(n, ...ch.items.map(l => l.seat), 1); save(); ui.sheet = null; render(); },
  openCheck(d) { const ch = checkById(d.id); ui.checkId = ch.id; hideToast(); if (canEdit(ch)) return openOrder(ch); go('check'); },
  checksTab(d) { ui.checksTab = d.t; resetScroll.add('main'); render(); },
  reopen() {
    const ch = cur(), r = ch.resId && resById(ch.resId);
    if (openFor(ch.table)) return toast(`Table ${ch.table} has an open check. Move it first.`);
    ch.status = 'open'; ch.server = S.user; ch.closed = null; delete S.dirty[ch.table]; delete S.linger[ch.table]; if (ch.steps) { delete ch.steps.farewell; delete ch.steps.reset; }
    if (r) { r.status = 'seated'; r.doneAt = null; }
    const e = lastEvent('check.closed', x => x.thing_id === 'chk_' + ch.id);
    if (e) reverseEvent(e.event_id, 'check reopened');
    save(); render(); toast(`Check ${ch.id} reopened.`);
  },

  /* ----- payment ----- */
  pay() { const ch = cur(); if (pending(ch).length) return toast('Send the new items before taking payment.', 'send', 'Send'); const ps = payersOf(ch); ui.pay = { step: 'amount', split: 1, payer: ps.length ? ps[0].g.pid : null, hostName: '' }; go('pay'); },
  payer(d) { const ch = cur(); if (payersOf(ch).some(x => x.g.pid === d.p)) { ui.pay.payer = d.p; render(); } },
  /* nobody at the table can pay yet: the person hosting it is named here, and holds the table from now on */
  payHost() {
    const ch = cur(), n = (ui.pay.hostName || '').trim(); if (!canEdit(ch) || ch.pid || n.split(/\s+/).length < 2) return toast('A first and last name.');
    const g = addGuest(n); ch.pid = g.pid; ui.pay.payer = g.pid; ui.pay.hostName = ''; save(); render(); toast(`${esc(firstName(n))} is hosting this table.`);
  },
  split(d) { const ch = cur(); ui.pay.split = Math.min(Math.max(1, ui.pay.split + +d.d), Math.max(ch.guests, 2) + 2); render(); },
  payBack() { ui.pay = null; go('check'); },
  toGuest() { const ch = cur(); if (!payersOf(ch).some(x => x.g.pid === ui.pay.payer)) return toast('Choose who is paying first.'); hideToast(); ui.pay.amount = Math.round(totals(cur()).due / ui.pay.split * 100) / 100; ui.pay.step = 'tip'; render(); },
  payCancel() { ui.pay.step = 'amount'; render(); },
  tip(d) { ui.pay.tip = Math.round(ui.pay.amount * +d.p) / 100; ui.pay.step = 'tap'; render(); },
  tapCard() { ui.pay.step = 'processing'; render(); buzz(30); setTimeout(() => { if (ui.pay && ui.pay.step === 'processing') { ui.pay.step = 'receipt'; buzz([30, 60, 30]); render(); } }, 1300); },
  receipt(d) { ui.pay.receiptKind = d.k || null; render(); if (d.k) { const i = document.querySelector('[data-focus=receiptTo]'); i && i.focus(); } },
  receiptDone() {
    const ch = cur(), P = ui.pay, token = 'tok_' + sha256(uid() + ch.id).slice(0, 16);
    ch.payments.push({ amount: P.amount, tip: P.tip, at: now(), token, payer: P.payer || ch.pid });
    emit('payment.recorded', { actor: P.payer || ch.pid, thing: 'chk_' + ch.id, payload: { token, amount: P.amount, tip: P.tip, method: 'contactless' } });
    if (totals(ch).due < 0.02) closeCheck(ch);
    save(); P.step = 'done'; render();
  },
  serverBack() {
    const ch = cur(), P = ui.pay;
    ui.pay = null;
    if (ch.status === 'closed') { ui.tab = 'floor'; ui.room = TABLES[ch.table].room; go('main'); toast(`Table ${ch.table} is paid. They are still at the table.`); }
    else { go('check'); toast(`${money(P.amount)} paid. ${money(totals(ch).due)} still to pay.`); }
  },

  /* ----- more ----- */
  ledgerOpen() { ui.verify = null; ui.ledgerOpen = null; go('ledger'); },
  pace(d) { if (!can('standard')) return; S.settings.pace = Math.min(30, Math.max(6, S.settings.pace + +d.d)); save(); render(); },
  verify() { ui.verify = verifyChain(); buzz(12); render(); },
  ledgerGroup(d) { ui.ledgerGroup = d.g; resetScroll.add('main'); render(); },
  evtToggle(d) { ui.ledgerOpen = ui.ledgerOpen === d.id ? null : d.id; render(); },
  ledgerCopy() {
    const text = S.ledger.map(e => JSON.stringify(e)).join('\n');
    const done = () => toast(`${S.ledger.length} events copied as JSON Lines.`);
    try { navigator.clipboard.writeText(text).then(done, () => toast('Copy was blocked by the browser.')); }
    catch (e) { toast('Copy is not available in this browser.'); }
  },
});

Object.assign(IN, {
  nrQ(v) { ui.nr.q = v; render(); },
  nrPhone(v) { ui.nr.newPhone = v; },
  nrNotes(v) { ui.nr.notes = v; },
  gq(v) { ui.gq = v; resetScroll.add('main'); render(); },
  gNotes(v) { const g = guestOf(ui.guestPid); if (g) { g.notes = v; save(); } },
  q(v) { ui.q = v; resetScroll.add('list'); render(); },
  receiptTo(v) { ui.pay.receiptTo = v; },
  payHostName(v) { ui.pay.hostName = v; },
  doorName(v) { ui.sheet.name = v; },
  wlName(v) { ui.sheet.name = v; const b = document.querySelector('[data-a=wlSave]'); if (b) b.disabled = !v.trim(); },
  wlPhone(v) { ui.sheet.phone = v; },
  inviteEmail(v) { ui.sheet.email = v; },
  mNote(v) { ui.sheet.note = v; },
  noteText(v) { ui.sheet.text = v; },
  vendorName(v) { ui.sheet.name = v; const b = document.querySelector('[data-a=vendorSave]'); if (b) b.disabled = !v.trim(); },
});
