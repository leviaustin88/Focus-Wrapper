/* ==========================================================================
   Domain operations (what changes and what the ledger records) and UI actions
   ========================================================================== */

/* ---------- people ---------- */
function blankGuest(o) {
  return { pid: '', quid: null, aliases: [], name: '', phone: '', email: '', tags: ['First visit'], allergies: [], diet: [], seating: [], notes: '', visits: 0, spend: 0, last: null, fav: {}, known: [], member: null, history: [], merged: [], invite: null, ...o };
}
function addGuest(name, phone) {
  const g = blankGuest({ pid: 'prov_' + sha256('prov:' + name + phone + Date.now()).slice(0, 10), name, phone: phone || '' });
  S.guests.push(g);
  return g;
}
/* A QUID was presented. Find the person, bringing them into this venue's guest book if they are new here. */
function resolveQuid(q) {
  let g = guestByQuid(q);
  if (g) return { g, how: 'book' };
  const p = DIRECTORY[q];
  g = blankGuest(p ? { pid: p.pid, quid: q, name: p.name, allergies: [...p.allergies], diet: [...p.diet], seating: [...p.seating], known: [...p.known] }
    : { pid: personIdFor(q), quid: q, name: 'Guest ' + q.slice(-4) });
  S.guests.push(g);
  if (p && (g.allergies.length || g.diet.length || g.seating.length)) emit('preference.captured', { person: g.pid, payload: { kind: 'stated', source: 'quid', allergies: g.allergies, diet: g.diet, seating: g.seating } });
  return { g, how: p ? 'directory' : 'idlayer' };
}
function repoint(oldPid, newPid) {
  S.res.forEach(r => { if (r.pid === oldPid) r.pid = newPid; });
  S.wait.forEach(w => { if (w.pid === oldPid) w.pid = newPid; });
  S.checks.forEach(c => { if (c.pid === oldPid) c.pid = newPid; Object.keys(c.seatPid || {}).forEach(k => { if (c.seatPid[k] === oldPid) c.seatPid[k] = newPid; }); });
  if (ui.guestPid === oldPid) ui.guestPid = newPid;
  if (ui.nr && ui.nr.pid === oldPid) ui.nr.pid = newPid;
}
function mergeGuests(keep, drop, reason) {
  const snap = JSON.parse(JSON.stringify(drop));
  const moved = { res: S.res.filter(r => r.pid === drop.pid).map(r => r.id), wait: S.wait.filter(w => w.pid === drop.pid).map(w => w.id), checks: S.checks.filter(c => c.pid === drop.pid).map(c => c.id) };
  const before = { visits: keep.visits, spend: keep.spend, last: keep.last, allergies: [...keep.allergies], notes: keep.notes, fav: { ...keep.fav }, history: keep.history.slice(), tags: [...keep.tags] };
  repoint(drop.pid, keep.pid);
  keep.visits += drop.visits; keep.spend += drop.spend; keep.last = Math.max(keep.last || 0, drop.last || 0) || null;
  keep.allergies = [...new Set([...keep.allergies, ...drop.allergies])];
  keep.history = [...keep.history, ...drop.history].sort((a, b) => b.at - a.at);
  if (drop.notes && !keep.notes.includes(drop.notes)) keep.notes = [keep.notes, drop.notes].filter(Boolean).join(' ');
  Object.entries(drop.fav).forEach(([k, n]) => keep.fav[k] = (keep.fav[k] || 0) + n);
  if (keep.visits) keep.tags = keep.tags.filter(t => t !== 'First visit');
  S.guests = S.guests.filter(x => x !== drop);
  const ev = emit('person.merged', { person: keep.pid, payload: { kept: keep.pid, merged: drop.pid, reason } });
  keep.merged.push({ snap, moved, before, ev });
}
/* person.merged "must be reversible": put both records back exactly as they were */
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
/* A provisional guest presents a QUID: their identity becomes real and everything they did here moves with it. */
function identify(prov, q) {
  const existing = guestByQuid(q);
  if (existing && existing.pid !== prov.pid) { mergeGuests(existing, prov, 'same person, QUID presented'); return existing; }
  const p = DIRECTORY[q], oldPid = prov.pid, newPid = p ? p.pid : personIdFor(q);
  prov.quid = q; prov.pid = newPid;
  repoint(oldPid, newPid);
  if (p) {
    prov.allergies = [...new Set([...prov.allergies, ...p.allergies])]; prov.diet = [...new Set([...prov.diet, ...p.diet])];
    prov.seating = [...new Set([...prov.seating, ...p.seating])]; prov.known = [...new Set([...prov.known, ...p.known])];
  }
  emit('person.identified', { person: newPid, payload: { from_provisional: oldPid, method: 'quid' } });
  return prov;
}

/* ---------- reservations ---------- */
const resPlace = r => ROOMS[r.table ? TABLES[r.table].room : 'canopy'].place;
function doArrive(r) {
  const g = guestOf(r.pid);
  r.prev = r.status; r.status = 'arrived'; r.arrivedAt = now();
  if (g && g.quid) emit('door.entered', { person: g.pid, place: resPlace(r), payload: { reservation: r.id, method: 'quid' } });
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
  delete S.dirty[tableId];
  const c = {
    id: ++S.seq.chk, table: tableId, guests, seats: guests, server: TABLES[tableId].server, opened: n, status: 'open', closed: null, payments: [], items: [],
    resId: r ? r.id : null, pid: g ? g.pid : null, seatPid: g ? { 1: g.pid } : {}, printedAt: null,
  };
  S.checks.push(c);
  if (r) r.checkId = c.id;
  if (g) emit('place.visited', { person: g.pid, place: tablePlace(tableId), thing: 'chk_' + c.id, payload: { party: guests, ...(r ? { reservation: r.id } : {}), ...(w ? { waitlist: w.id } : {}) } });
  return c;
}
function closeCheck(ch) {
  const n = now(), tt = totals(ch), r = ch.resId && resById(ch.resId);
  ch.status = 'closed'; ch.closed = n; S.dirty[ch.table] = n;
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
    g.tags = g.tags.filter(t => t !== 'First visit');
    if (pid === ch.pid) { g.visits++; g.spend += tt.total; g.last = n; g.history.unshift({ at: n, party: ch.guests, table: ch.table, total: Math.round(tt.total), items: [...new Set(lines.map(l => l.name))].slice(0, 4) }); }
    if (lines.length) emit('preference.captured', { person: pid, payload: { kind: 'revealed', source: 'order', items: [...new Set(lines.map(l => l.iid))] } });
  });
}

/* ---------- orders ---------- */
function addLine(ch, iid, o = {}) {
  const it = ITEMS[iid], seat = o.seat ?? ui.seat, course = o.course ?? (ui.course === 'auto' ? it.c : ui.course);
  const mods = o.mods || [], allergens = o.allergens || [], note = o.note || '', qty = o.qty || 1;
  const same = ch.items.find(l => !l.sent && l.iid === iid && l.seat === seat && l.course === course && !l.note && !note && JSON.stringify(l.allergens) === JSON.stringify(allergens) && JSON.stringify(l.mods) === JSON.stringify(mods));
  if (same) { same.qty += qty; return { line: same, prev: same.qty - qty }; }
  const line = { lid: uid('l'), iid, name: it.n, price: it.p, qty, seat, course, mods, allergens, note, sent: null };
  ch.items.push(line);
  return { line, prev: 0 };
}
let lastAdd = null;
function openOrder(ch) {
  ui.checkId = ch.id; ui.seat = 1; ui.course = 'auto'; ui.searching = false; ui.q = '';
  ui.cat = ch.items.length ? 'hearth' : 'zero';
  go('order');
}
const keyMs = key => new Date(key + 'T00:00:00').getTime();
const sheetId = d => d.id || (ui.sheet && ui.sheet.id);
const tgl = (arr, v) => arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v];

Object.assign(A, {
  /* ----- sign in ----- */
  pin(d) {
    if (ui.pin.length >= 4) return;
    buzz(); ui.pin += d.d; ui.pinErr = false;
    if (ui.pin.length < 4) return render();
    if (STAFF[ui.pin]) {
      S.user = ui.pin; ui.pin = ''; ui.tab = STAFF[S.user].home;
      emit('session.started', { person: me().pid, place: VENUE.place, payload: { kind: 'staff' } });
      save(); go('main'); toast(`Good evening, ${firstName(me().name)}.`);
      return;
    }
    ui.pinErr = true; render(); buzz(60);
    setTimeout(() => { ui.pin = ''; render(); }, 450);
  },
  pinDel() { ui.pin = ui.pin.slice(0, -1); ui.pinErr = false; render(); },
  signout() { if (S.user) emit('session.ended', { person: me().pid, payload: { kind: 'staff' } }); S.user = null; save(); ui.pin = ''; go('login'); },
  resetDemo() { if (!confirm('Restart the demo night? Everything goes back to 7:07 PM.')) return; const u = S.user; S = seed(); S.user = u; save(); ui.day = null; ui.checkId = null; ui.verify = null; go('main'); toast('A fresh night. It is 7:07 PM.'); },

  /* ----- navigation ----- */
  tab(d) { ui.tab = d.t; if (d.t === 'book') ui.tlInit = true; go('main'); },
  toMain() { go('main'); },
  closeSheet() { ui.sheet = null; render(); },
  addMenu() { ui.sheet = { type: 'add' }; render(); },

  /* ----- book ----- */
  day(d) { ui.day = d.k === todayKey() ? null : d.k; ui.resFilter = 'all'; ui.tlInit = true; render(); },
  bookView(d) { ui.bookView = d.v; ui.tlInit = true; render(); },
  resFilter(d) { ui.resFilter = d.f; render(); },
  resOpen(d) { ui.sheet = { type: 'res', id: d.id, k: d.id }; hideToast(); render(); },
  resConfirm(d) { const r = resById(sheetId(d)); r.status = 'confirmed'; emit('reservation.confirmed', { thing: r.id, payload: { channel: 'host' } }); save(); render(); toast(`${esc(firstName(guestName(r.pid)))} confirmed.`); },
  resArrive(d) {
    const r = resById(sheetId(d)), g = guestOf(r.pid);
    doArrive(r); save(); buzz(12);
    if (ui.sheet && ui.sheet.type === 'res') ui.sheet = null;
    render();
    toast(`${esc(firstName(g.name))} is here${g.quid ? ' · QUID verified at the door' : ''}.`, 'resSeat', 'Seat', `data-id="${r.id}"`);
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
    r.prev = r.status; r.status = 'noshow'; r.endEv = emit('reservation.no_show', { thing: r.id, payload: { minutes_late: Math.round((now() - r.at) / MIN) } });
    save(); ui.sheet = null; render(); toast(`Marked as a no-show${r.table ? `. Table ${r.table} is released.` : '.'}`, 'resRestore', 'Undo', `data-id="${r.id}"`);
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
    save(); ui.sheet = null; render(); toast(`Text sent to ${esc(firstName(g.name))} (simulated).`);
  },

  /* ----- waitlist and walk-ins ----- */
  wlOpen() { ui.sheet = { type: 'wlAdd', party: 2, name: '', phone: '', pid: null, quote: null }; render(); },
  wlParty(d) { ui.sheet.party = +d.n; ui.sheet.quote = null; render(); },
  wlClear() { ui.sheet.pid = null; render(); },
  wlQuote(d) { const sh = ui.sheet; sh.quote = Math.max(0, (sh.quote ?? quoteWait(sh.party)) + +d.d); render(); },
  wlSave() {
    const sh = ui.sheet, g = sh.pid ? guestOf(sh.pid) : addGuest(sh.name.trim(), sh.phone.trim());
    const w = { id: 'W-' + (++S.seq.wl), pid: g.pid, party: sh.party, joined: now(), quote: sh.quote ?? quoteWait(sh.party), notified: null, status: 'waiting', notes: '' };
    S.wait.push(w);
    emit('waitlist.joined', { person: g.pid, place: ROOMS.canopy.place, thing: w.id, payload: { party: w.party, quote_min: w.quote } });
    save(); ui.tab = 'book'; ui.bookView = 'wait'; ui.day = null; go('main'); toast(`${esc(firstName(g.name))} is on the list. Quoted ${w.quote} minutes.`);
  },
  wlNotify(d) {
    const w = waitById(d.id), g = guestOf(w.pid);
    w.status = 'notified'; w.notified = now();
    emit('waitlist.notified', { thing: w.id, payload: { channel: 'text' } });
    S.texts.push({ pid: g.pid, at: now(), msg: 'Your table is ready.' });
    save(); render(); toast(`Texted ${esc(firstName(g.name))}: your table is ready (simulated).`);
  },
  wlSeat(d) { ui.sheet = { type: 'seat', kind: 'wait', id: d.id, k: 'w' + d.id }; hideToast(); render(); },
  wlLeft(d) { const w = waitById(d.id); w.status = 'left'; emit('waitlist.left', { thing: w.id, payload: { waited_min: Math.round((now() - w.joined) / MIN) } }); save(); render(); toast('Removed from the waitlist.'); },
  walkinOpen() { ui.sheet = { type: 'walkin' }; render(); },
  walkinParty(d) { ui.sheet = { type: 'seat', kind: 'walkin', party: +d.n, k: 'wi' + d.n }; render(); },
  seatAt(d) {
    const sh = ui.sheet || {}, o = { kind: d.kind || sh.kind, id: d.id || sh.id, party: +d.party || sh.party, pid: sh.pid };
    const c = seatParty(o, d.t);
    save(); buzz([15, 30, 15]); ui.sheet = null;
    if (c.server === S.user) { openOrder(c); toast(`Table ${c.table} is yours. ${plural(c.guests, 'guest')} seated.`); return; }
    render();
    toast(`Seated at table ${c.table} · ${esc(firstName(STAFF[c.server].name))}’s section.`, 'openCheck', 'Check', `data-id="${c.id}"`);
  },

  /* ----- new reservation ----- */
  nrStart(d) {
    ui.nr = { party: 2, day: ui.day ? keyMs(ui.day) : dayStart(now()), at: null, pid: (d && d.p) || null, q: '', newName: '', newPhone: '', occasion: '', seating: [], notes: '', table: 'auto', editId: null, from: ui.screen };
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
    const nr = ui.nr, g = nr.pid ? guestOf(nr.pid) : addGuest(nr.newName.trim(), nr.newPhone.trim());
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
    emit('reservation.booked', { person: g.pid, place: resPlace(r), thing: r.id, payload: { party: r.party, for: isoAt(r.at), source: 'host', ...(r.occasion ? { occasion: r.occasion } : {}), ...(nr.editId ? { supersedes: true } : {}) } });
    save();
    ui.day = dayKey(r.at) === todayKey() ? null : dayKey(r.at); ui.bookView = 'list'; ui.resFilter = 'all'; ui.tab = 'book'; ui.nr = null;
    go('main');
    toast(`${nr.editId ? 'Changed' : 'Booked'}: ${esc(firstName(g.name))}, ${fmtDay(r.at)} at ${fmtTime(r.at)}${table ? ` · table ${table}` : ''}.`, 'resOpen', 'View', `data-id="${r.id}"`);
  },

  /* ----- floor ----- */
  room(d) { ui.room = d.r; render(); },
  mineOnly() { ui.mineOnly = !ui.mineOnly; render(); },
  tableOpen(d) { ui.sheet = { type: 'table', t: d.t, k: d.t }; hideToast(); render(); },
  tableReady(d) { delete S.dirty[d.t]; save(); ui.sheet = null; render(); toast(`Table ${d.t} is back on the floor.`); },
  tOrder(d) { const ch = checkById(d.id); ui.sheet = null; openOrder(ch); },
  tCheck(d) { ui.checkId = +d.id; go('check'); },
  pickup(d) {
    const ch = d.id ? checkById(d.id) : cur(), from = firstName(STAFF[ch.server].name);
    ch.server = S.user; save(); openOrder(ch); toast(`You picked up table ${ch.table} from ${esc(from)}.`);
  },

  /* ----- guests and QUID ----- */
  gFilter(d) { ui.gFilter = d.f; ui.gq = ''; resetScroll.add('main'); render(); },
  guestOpen(d) { if (ui.screen !== 'guest') ui.guestFrom = ui.screen; ui.guestPid = d.p; go('guest'); },
  guestBack() { go(ui.guestFrom && SCREENS[ui.guestFrom] && ui.guestFrom !== 'newres' ? ui.guestFrom : 'main'); },
  prefsOpen(d) { const g = guestOf(d.p); ui.sheet = { type: 'prefs', pid: g.pid, allergies: [...g.allergies], diet: [...g.diet], seating: [...g.seating], tags: [...g.tags] }; render(); },
  prefToggle(d) { ui.sheet[d.k] = tgl(ui.sheet[d.k], d.v); render(); },
  prefSave() {
    const sh = ui.sheet, g = guestOf(sh.pid);
    Object.assign(g, { allergies: sh.allergies, diet: sh.diet, seating: sh.seating, tags: sh.tags });
    emit('preference.captured', { person: g.pid, payload: { kind: 'stated', source: 'host', allergies: g.allergies, diet: g.diet, seating: g.seating } });
    save(); ui.sheet = null; render(); toast('Preferences saved to the person.');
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
      emit('door.refused', { place: VENUE.place, payload: { reason: chk.why, at: 'host stand' } });
      save(); buzz(80); sh.val = ''; render(); toast(`QUID not accepted: ${chk.why.toLowerCase()}.`);
      return;
    }
    if (sh.mode === 'identify') {
      const g = identify(guestOf(sh.pid), q);
      ui.guestPid = g.pid; ui.sheet = null; save(); render();
      toast(`${esc(firstName(g.name))} is verified. Their history moved across intact.`);
      return;
    }
    const { g, how } = resolveQuid(q), first = esc(firstName(g.name));
    const note = how === 'directory' ? `${first}’s first visit here. Preferences came with the QUID.` : how === 'idlayer' ? 'Valid QUID. Resolved at the id layer (simulated).' : `${first} is in your guest book.`;
    if (sh.mode === 'find') { ui.sheet = null; save(); A.guestOpen({ p: g.pid }); toast(note); return; }
    if (sh.mode === 'nr') { ui.nr.pid = g.pid; ui.nr.newName = ''; ui.sheet = null; save(); render(); toast(note); return; }
    if (sh.mode === 'wl') { ui.sheet = { ...sh.prev, pid: g.pid }; save(); render(); toast(note); return; }
    if (sh.mode === 'seat') {
      const ch = cur();
      ch.seatPid = ch.seatPid || {}; ch.seatPid[sh.seat] = g.pid;
      if (!ch.pid) ch.pid = g.pid;
      emit('door.entered', { person: g.pid, place: tablePlace(ch.table), payload: { method: 'quid', seat: sh.seat, check: 'chk_' + ch.id } });
      ui.sheet = { type: 'seatGuests' }; save(); render();
      toast(`${first} is at seat ${sh.seat}${g.allergies.length ? ` · ${g.allergies.join(', ')} allergy on file` : ''}.`);
    }
  },
  seatGuests() { ui.sheet = { type: 'seatGuests' }; render(); },
  seatClear(d) { const ch = cur(); delete ch.seatPid[+d.s]; save(); render(); },
  inviteOpen(d) { ui.sheet = { type: 'invite', pid: d.p, email: '' }; render(); },
  inviteSend() {
    const sh = ui.sheet, g = guestOf(sh.pid), email = (sh.email || '').trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return toast('Enter a valid email address.');
    const hash = sha256(email);                         // the address itself is never stored
    g.invite = { at: now(), hash, ev: emit('invitation.issued', { person: me().pid, place: VENUE.place, payload: { invitee_hash: hash, for_provisional: g.pid } }) };
    save(); ui.sheet = null; render(); toast('Invitation issued. The email is held as a hash.');
  },
  inviteAccept(d) {
    const g = guestOf(d.p), q = quidDemo(mulberry32(parseInt(g.invite.hash.slice(0, 8), 16))), oldPid = g.pid, newPid = personIdFor(q);
    emit('invitation.accepted', { person: newPid, payload: { invitation: g.invite.ev } });
    emit('quid.issued', { person: newPid, payload: { scheme: 1, simulated: true } });
    g.quid = q; g.pid = newPid; g.invite = null;
    repoint(oldPid, newPid);
    emit('person.identified', { person: newPid, payload: { from_provisional: oldPid, method: 'invitation' } });
    save(); render(); toast(`${esc(firstName(g.name))} accepted. A QUID was issued by the id layer (simulated).`);
  },
  merge(d) { const keep = guestOf(d.keep), drop = guestOf(d.drop), name = drop.name; mergeGuests(keep, drop, 'same phone number'); save(); render(); toast(`Merged ${esc(name)} into ${esc(keep.name)}.`); },
  unmerge(d) { unmergeGuest(guestOf(d.p), +d.i); save(); render(); toast('Merge undone. Both records are back.'); },
  algRemember(d) {
    const g = guestOf(d.p), list = d.v.split('|');
    g.allergies = [...new Set([...g.allergies, ...list])];
    emit('preference.captured', { person: g.pid, payload: { kind: 'stated', source: 'server', allergies: g.allergies } });
    save(); hideToast(); render(); toast(`Saved to ${esc(firstName(g.name))}’s profile for next time.`);
  },

  /* ----- ordering ----- */
  seat(d) { ui.seat = +d.s; buzz(); render(); },
  nextSeat() { const ch = cur(); ui.seat = ui.seat >= ch.seats ? 1 : ui.seat + 1; buzz(); render(); const el = document.querySelector('.seatbar .seat[aria-pressed=true]'); el && el.scrollIntoView({ inline: 'nearest', block: 'nearest' }); },
  addSeat() { const ch = cur(); ch.seats++; if (ch.seats > ch.guests) ch.guests = ch.seats; ui.seat = ch.seats; save(); render(); const el = document.querySelector('.seatbar .seat[aria-pressed=true]'); el && el.scrollIntoView({ inline: 'nearest', block: 'nearest' }); },
  course(d) { ui.course = d.c === 'auto' ? 'auto' : +d.c; render(); },
  cat(d) { ui.cat = d.c; resetScroll.add('list'); render(); },
  searchOn() { ui.searching = true; ui.q = ''; render(); const i = document.querySelector('[data-focus=q]'); i && i.focus(); },
  searchOff() { ui.searching = false; ui.q = ''; resetScroll.add('list'); render(); },
  add(d) {
    const it = ITEMS[d.i], ch = cur();
    if (it.g.some(k => G[k].req)) return A.custom(d);
    const hits = allergyHits(ch, ui.seat, d.i, []);
    if (hits.length) { ui.sheet = { type: 'alert', iid: d.i, seat: ui.seat, hits, k: d.i }; hideToast(); buzz(60); return render(); }
    const r = addLine(ch, d.i);
    lastAdd = { lid: r.line.lid, prev: r.prev }; save(); buzz(12); render();
    toast(`${esc(it.n)} → ${seatName(r.line.seat)}`, 'undo', 'Undo');
  },
  alertAdd() {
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
  mQty(d) { ui.sheet.qty = Math.max(1, ui.sheet.qty + +d.d); render(); },
  mSave() {
    const sh = ui.sheet, it = ITEMS[sh.iid], ch = cur(), mods = [];
    it.g.forEach(k => { const g = G[k]; (sh.sel[g.n] || []).forEach(n => { const o = g.o.find(x => x[0] === n); mods.push(o[1] ? { g: g.n, n, p: o[1] } : { g: g.n, n }); }); });
    const on = seatAllergies(ch, sh.seat), hits = lineAllergens(sh.iid, mods).filter(a => on.includes(a));
    const allergens = [...new Set([...sh.allergens, ...hits])], note = [...sh.reqs, sh.note.trim()].filter(Boolean).join(', ');
    if (sh.lid) {
      Object.assign(ch.items.find(x => x.lid === sh.lid), { mods, allergens, note, qty: sh.qty, seat: sh.seat, course: sh.course });
      save(); ui.sheet = sh.back === 'tray' ? { type: 'tray' } : null; render(); toast('Item updated.');
      return;
    }
    const r = addLine(ch, sh.iid, { seat: sh.seat, course: sh.course, mods, allergens, note, qty: sh.qty });
    lastAdd = { lid: r.line.lid, prev: r.prev }; save(); ui.sheet = null; buzz(12); render();
    const pid = sh.seat && ch.seatPid && ch.seatPid[sh.seat], fresh = allergens.filter(a => !on.includes(a));
    if (pid && fresh.length) toast(`Added. Remember ${esc(fresh.join(', ').toLowerCase())} for ${esc(firstName(guestName(pid)))}?`, 'algRemember', 'Save', `data-p="${pid}" data-v="${esc(fresh.join('|'))}"`);
    else toast(`${esc(it.n)} → ${seatName(sh.seat)}${hits.length ? ' · allergy alert on' : ''}`, 'undo', 'Undo');
  },
  tray() { ui.sheet = { type: 'tray' }; hideToast(); render(); },
  qty(d) { const ch = cur(), l = ch.items.find(x => x.lid === d.l); l.qty += +d.d; if (l.qty <= 0) ch.items = ch.items.filter(x => x !== l); save(); if (!pending(ch).length) ui.sheet = null; render(); },
  send() {
    const ch = cur(), pend = pending(ch);
    if (!pend.length) return;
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
  checkView(d) { ui.checkView = d.v; render(); },
  print() { ui.sheet = { type: 'print' }; render(); },
  printTo(d) { const ch = cur(); if (ch.status === 'open') ch.printedAt = now(); save(); ui.sheet = null; render(); toast(`Check printed at ${esc(d.p)}.`); },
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
  checksMine() { ui.checksMine = !ui.checksMine; render(); },
  reopen() {
    const ch = cur(), r = ch.resId && resById(ch.resId);
    if (openFor(ch.table)) return toast(`Table ${ch.table} has an open check. Move it first.`);
    ch.status = 'open'; ch.server = S.user; ch.closed = null; delete S.dirty[ch.table];
    if (r) { r.status = 'seated'; r.doneAt = null; }
    const e = lastEvent('check.closed', x => x.thing_id === 'chk_' + ch.id);
    if (e) reverseEvent(e.event_id, 'check reopened');
    save(); render(); toast(`Check ${ch.id} reopened.`);
  },

  /* ----- payment ----- */
  pay() { const ch = cur(); if (pending(ch).length) return toast('Send the new items before taking payment.', 'send', 'Send'); ui.pay = { step: 'amount', split: 1 }; go('pay'); },
  split(d) { const ch = cur(); ui.pay.split = Math.min(Math.max(1, ui.pay.split + +d.d), Math.max(ch.guests, 2) + 2); render(); },
  payBack() { ui.pay = null; go('check'); },
  toGuest() { ui.pay.amount = Math.round(totals(cur()).due / ui.pay.split * 100) / 100; ui.pay.step = 'tip'; render(); },
  payCancel() { ui.pay.step = 'amount'; render(); },
  tip(d) { ui.pay.tip = Math.round(ui.pay.amount * +d.p) / 100; ui.pay.step = 'tap'; render(); },
  tapCard() { ui.pay.step = 'processing'; render(); buzz(30); setTimeout(() => { if (ui.pay && ui.pay.step === 'processing') { ui.pay.step = 'receipt'; buzz([30, 60, 30]); render(); } }, 1300); },
  receipt(d) { ui.pay.receiptKind = d.k || null; render(); if (d.k) { const i = document.querySelector('[data-focus=receiptTo]'); i && i.focus(); } },
  receiptDone() {
    const ch = cur(), P = ui.pay, token = 'tok_' + sha256(uid() + ch.id).slice(0, 16);
    ch.payments.push({ amount: P.amount, tip: P.tip, at: now(), token });
    emit('payment.recorded', { person: ch.pid, thing: 'chk_' + ch.id, payload: { token, amount: P.amount, tip: P.tip, method: 'contactless' } });
    if (totals(ch).due < 0.02) closeCheck(ch);
    save(); P.step = 'done'; render();
  },
  serverBack() {
    const ch = cur(), P = ui.pay;
    ui.pay = null;
    if (ch.status === 'closed') { ui.tab = 'floor'; ui.room = TABLES[ch.table].room; go('main'); toast(`Table ${ch.table} is closed and needs a reset. ${money(totals(ch).tips)} gratuity.`); }
    else { go('check'); toast(`${money(P.amount)} paid. ${money(totals(ch).due)} still to pay.`); }
  },

  /* ----- more ----- */
  ledgerOpen() { ui.verify = null; ui.ledgerOpen = null; go('ledger'); },
  rulesToggle() { ui.rulesOpen = !ui.rulesOpen; render(); },
  pace(d) { S.settings.pace = Math.min(30, Math.max(6, S.settings.pace + +d.d)); save(); render(); },
  verify() { ui.verify = verifyChain(); buzz(12); render(); },
  ledgerGroup(d) { ui.ledgerGroup = d.g; resetScroll.add('main'); render(); },
  evtToggle(d) { ui.ledgerOpen = ui.ledgerOpen === d.id ? null : d.id; render(); },
  ledgerCopy() {
    const text = S.ledger.map(e => JSON.stringify(e)).join('\n');
    const done = () => toast(`${S.ledger.length} events copied as JSON Lines.`);
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => toast('Copy was blocked by the browser.'));
    else toast('Copy is not available in this browser.');
  },
});

Object.assign(IN, {
  nrQ(v) { ui.nr.q = v; render(); },
  nrPhone(v) { ui.nr.newPhone = v; },
  nrNotes(v) { ui.nr.notes = v; },
  gq(v) { ui.gq = v; resetScroll.add('main'); render(); },
  gNotes(v) { const g = guestOf(ui.guestPid); if (g) { g.notes = v; save(); } },
  q(v) { ui.q = v; resetScroll.add('list'); render(); },
  checksQ(v) { ui.checksQ = v; render(); },
  receiptTo(v) { ui.pay.receiptTo = v; },
  wlName(v) { ui.sheet.name = v; const b = document.querySelector('[data-a=wlSave]'); if (b) b.disabled = !v.trim(); },
  wlPhone(v) { ui.sheet.phone = v; },
  inviteEmail(v) { ui.sheet.email = v; },
  mNote(v) { ui.sheet.note = v; },
});
