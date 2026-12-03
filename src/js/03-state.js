/* ==========================================================================
   State, the service clock, the append-only ledger, and the demo night
   ========================================================================== */

const KEY = 'hosted-by-lilli.v1';
let S = null;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

/* The demo runs on a service clock: it opens mid-dinner (7:07 PM tonight) and then ticks in real time,
   so the floor always looks like a live service whatever time of day the prototype is opened.          */
const now = () => S.clock.sim0 + (Date.now() - S.clock.real0);

/* ---------- ledger: append-only, hash-chained, never edited ---------- */
const GENESIS = '0'.repeat(64);
const eventBody = e => JSON.stringify([e.event_id, e.event_type, e.at, e.tenant_id, e.node, e.emitted_by, e.person_id, e.place_id, e.thing_id, e.payload]);
function chainPush(st, e) {
  const prev = st.ledger.length ? st.ledger[st.ledger.length - 1].hash : GENESIS;
  e.prev_hash = prev;
  e.hash = sha256(prev + eventBody(e));
  st.ledger.push(e);
  return e;
}
function mkEvent(st, type, o) {
  const def = EV[type];
  return {
    event_id: 'evt_' + String(++st.seq.evt).padStart(6, '0'), event_type: type, group: def.group, at: isoAt(o.at),
    tenant_id: VENUE.tenant, node: VENUE.node, emitted_by: o.by || def.by || VENUE.node,
    person_id: o.person || null, place_id: o.place || null, thing_id: o.thing || null, payload: o.payload || {},
  };
}
function emit(type, o = {}) { return chainPush(S, mkEvent(S, type, { ...o, at: o.at || now() })).event_id; }
function reversedSet() { return new Set(S.ledger.filter(e => e.event_type === 'event.reversed').map(e => e.payload.event_id)); }
/* "The only way to correct. Never an edit." */
function reverseEvent(eventId, reason) {
  if (!eventId || reversedSet().has(eventId)) return null;
  const src = S.ledger.find(e => e.event_id === eventId);
  if (!src) return null;
  return emit('event.reversed', { payload: { event_id: eventId, event_type: src.event_type, reason } });
}
/* newest event of a type that has not been reversed and matches */
function lastEvent(type, match) {
  const rev = reversedSet();
  for (let i = S.ledger.length - 1; i >= 0; i--) {
    const e = S.ledger[i];
    if (e.event_type === type && !rev.has(e.event_id) && match(e)) return e;
  }
  return null;
}
function verifyChain() {
  let prev = GENESIS;
  for (let i = 0; i < S.ledger.length; i++) {
    const e = S.ledger[i];
    if (e.prev_hash !== prev || sha256(prev + eventBody(e)) !== e.hash) return { ok: false, at: i, id: e.event_id };
    prev = e.hash;
  }
  return { ok: true, n: S.ledger.length };
}
/* Order payloads carry item references and seat numbers only: no names, no contact details. */
const orderPayload = lines => ({
  lines: lines.map(l => ({ item: l.iid, qty: l.qty, seat: l.seat, course: COURSES[l.course], ...(l.mods.length ? { mods: l.mods.map(m => m.n) } : {}), ...(l.allergens.length ? { allergy: l.allergens } : {}) })),
});

/* ---------- the demo night ---------- */
function seed() {
  const rng = mulberry32(5550);
  const pick = arr => arr[Math.floor(rng() * arr.length)];
  const real0 = Date.now();
  const d = new Date(); d.setHours(19, 7, 0, 0);
  const sim0 = d.getTime(), day0 = dayStart(sim0);
  const T = (h, m = 0, off = 0) => day0 + off * DAY + (h * 60 + m) * MIN;
  const ago = m => sim0 - m * MIN;
  const st = {
    v: 1, clock: { real0, sim0 }, user: null, seq: { res: 2040, chk: 400049, wl: 30, evt: 0 }, settings: { pace: 14 },
    guests: [], res: [], wait: [], checks: [], dirty: {}, ledger: [], texts: [],
  };
  const evs = [];
  const ev = (type, at, o = {}) => evs.push({ type, o: { ...o, at } });

  /* guests */
  let ph = 10;
  const guest = (name, o = {}) => {
    const quid = o.q ? quidDemo(rng) : null;
    const g = {
      pid: quid ? personIdFor(quid) : 'prov_' + sha256('prov:' + name).slice(0, 10), quid, aliases: [], name,
      phone: o.phone || `(212) 555-01${pad2(ph++)}`, email: '', tags: o.tags || [], allergies: o.al || [], diet: o.diet || [], seating: o.seat || [],
      notes: o.notes || '', visits: o.v || 0, spend: o.s || 0, last: o.last != null ? T(20, 0, -o.last) : null, fav: o.fav || {},
      known: o.known || [], member: o.member || null, history: [], merged: [], invite: null,
    };
    st.guests.push(g);
    return g;
  };
  const maya = guest('Maya Okafor', { q: 1, tags: ['VIP', 'Regular'], al: ['Tree Nuts'], seat: ['window'], v: 14, s: 2380, last: 9, fav: { lions: 6, gspritz: 9, cake: 4, caesar: 5 }, known: ['LAD Studio', 'Cedar Hive'], member: { standing: 'Member', role: 'Forager' }, notes: 'Prefers Sam’s section. Always starts with a Garden Spritz.' });
  const daniel = guest('Daniel Reyes', { q: 1, tags: ['Regular'], v: 6, s: 742, last: 21, fav: { risotto: 3, red: 4 }, phone: '(212) 555-0142' });
  const priya = guest('Priya Nair', { al: ['Shellfish'], v: 1, s: 164, last: 60 });
  const tomas = guest('Tomás Alvarez', { q: 1, tags: ['Industry'], v: 4, s: 1920, last: 30, fav: { tasting: 2, skin: 5 }, known: ['Cedar Hive'], member: { standing: 'Member', role: 'Scout' }, seat: ['booth'] });
  const hannah = guest('Hannah Lindqvist', { q: 1, al: ['Wheat'], diet: ['Vegan', 'Gluten-free'], v: 8, s: 980, last: 14, fav: { cauli: 5, kombucha: 6 }, known: ['NECTAiR'] });
  const kenji = guest('Kenji Watanabe', { v: 2, s: 210, last: 45 });
  const amara = guest('Amara Diallo', { q: 1, tags: ['VIP'], v: 11, s: 4150, last: 12, fav: { tasting: 7, petnat: 6 }, known: ['Cedar Hive', 'LAD Studio'], member: { standing: 'Founding member', role: 'Forager' }, seat: ['kitchen'] });
  const elise = guest('Elise Fontaine', { tags: ['First visit'] });
  const marcus = guest('Marcus Bell', { q: 1, v: 3, s: 505, last: 90, fav: { fish: 2 }, seat: ['quiet'] });
  const sofia = guest('Sofia Rossi', { tags: ['First visit'] });
  const yusuf = guest('Yusuf Demir', { v: 1, s: 188, last: 120 });
  const grace = guest('Grace Kim', { q: 1, tags: ['Regular'], diet: ['Pescatarian'], v: 8, s: 910, last: 18, fav: { fish: 5, oysters: 4 } });
  const oliver = guest('Oliver Brandt', {});
  const leila = guest('Leila Haddad', { q: 1, diet: ['Zero-proof'], v: 5, s: 640, last: 28, fav: { verjus: 5, cauli: 3 }, seat: ['garden'] });
  const noah = guest('Noah Sinclair', { q: 1, v: 7, s: 590, last: 6, fav: { martini: 8, olives: 5 }, known: ['Cedar Hive'] });
  const camille = guest('Camille Laurent', { tags: ['First visit'], seat: ['window'] });
  const ravi = guest('Ravi Menon', { q: 1, al: ['Peanuts'], v: 2, s: 330, last: 75 });
  const zoe = guest('Zoe Achebe', { v: 1, s: 260, last: 200 });
  guest('Dan Reyes', { phone: '(212) 555-0142', v: 1, s: 96, last: 140, notes: 'Booked by phone.' });        // a duplicate of Daniel, to show merging

  st.guests.forEach(g => {
    const favs = Object.keys(g.fav).map(k => ITEMS[k].n);
    for (let i = 0; i < Math.min(g.visits, 3); i++) {
      g.history.push({ at: g.last - i * (19 + Math.floor(rng() * 12)) * DAY, party: pick([2, 2, 3, 4]), table: pick(TABLE_LIST).id, total: Math.round(g.spend / g.visits * (0.8 + rng() * 0.4)), items: favs.slice(0, 3) });
    }
  });

  /* places: the venue's rooms and tables, as registered by the place service */
  ROOM_LIST.forEach(r => ev('place.registered', T(10, 0, -40), { place: r.place, payload: { name: r.name, parent: VENUE.place, reality: 'both' } }));
  TABLE_LIST.forEach(t => ev('place.registered', T(10, 5, -40), { place: tablePlace(t.id), payload: { name: `Table ${t.id}`, parent: ROOMS[t.room].place, seats: t.cap } }));

  /* reservations */
  const res = (g, at, party, table, status, o = {}) => {
    const r = {
      id: 'R-' + (++st.seq.res), pid: g.pid, party, at, dur: turnFor(party), table: table || null, status, occasion: o.occ || '', notes: o.notes || '',
      source: o.src || 'phone', seating: o.seat || [], checkId: null, arrivedAt: o.arr || null, seatedAt: o.sat || null, doneAt: o.done || null,
      by: '1234', created: o.created || dayStart(at) - (1 + Math.floor(rng() * 8)) * DAY + (10 + Math.floor(rng() * 8)) * 3600000,
    };
    st.res.push(r);
    ev('reservation.booked', r.created, { person: g.pid, place: ROOMS[table ? TABLES[table].room : 'canopy'].place, thing: r.id, payload: { party, for: isoAt(at), source: r.source, ...(r.occasion ? { occasion: r.occasion } : {}) } });
    if (!['booked', 'cancelled'].includes(status)) ev('reservation.confirmed', Math.min(r.created + 2 * 3600000, sim0 - MIN), { thing: r.id, payload: { channel: 'text' } });
    if (r.arrivedAt && g.quid) ev('door.entered', r.arrivedAt, { person: g.pid, place: ROOMS[table ? TABLES[table].room : 'canopy'].place, payload: { reservation: r.id, method: 'quid' } });
    return r;
  };
  const rGrace = res(grace, T(17, 30), 3, '24', 'finished', { arr: T(17, 28), sat: T(17, 31), done: ago(17), src: 'lilli' });
  const rAmara = res(amara, T(18, 30), 6, '41', 'seated', { arr: T(18, 26), sat: T(18, 30), occ: 'Celebration', notes: 'Tasting menu for the table. Pét-Nat on arrival.', src: 'lilli', seat: ['kitchen'] });
  const rHannah = res(hannah, T(18, 15), 4, '21', 'seated', { arr: T(18, 17), sat: T(18, 20), src: 'lilli' });
  const rKenji = res(kenji, T(18, 30), 2, '12', 'seated', { arr: T(18, 36), sat: T(18, 38) });
  const rNoah = res(noah, T(18, 45), 2, '52', 'seated', { arr: T(18, 47), sat: T(18, 50), src: 'lilli' });
  res(elise, T(18, 45), 2, '14', 'confirmed', { src: 'online' });
  res(daniel, T(19, 0), 2, '13', 'arrived', { arr: T(19, 2), src: 'lilli' });
  res(priya, T(19, 15), 3, '23', 'confirmed', { notes: 'Bringing a stroller. Mentioned a shellfish allergy on the phone.' });
  res(maya, T(19, 30), 4, '22', 'confirmed', { occ: 'Birthday', notes: 'Her sister’s birthday. Candle with dessert.', src: 'lilli', seat: ['window'] });
  const rOliver = res(oliver, T(19, 30), 2, null, 'cancelled', { src: 'online' });
  res(tomas, T(20, 0), 6, '31', 'confirmed', { occ: 'Business', notes: 'Needs to leave by 9:45.', src: 'lilli', seat: ['booth'] });
  res(ravi, T(20, 0), 4, '24', 'booked', { src: 'online' });
  res(leila, T(20, 15), 4, '61', 'confirmed', { notes: 'Zero-proof pairing for two.', src: 'lilli', seat: ['garden'] });
  res(marcus, T(20, 15), 2, '11', 'confirmed', { occ: 'Anniversary', src: 'lilli', seat: ['quiet'] });
  res(camille, T(21, 0), 2, null, 'booked', { notes: 'Asked for the window if possible.', seat: ['window'] });
  res(zoe, T(21, 15), 5, '32', 'booked', { src: 'online' });
  ev('reservation.cancelled', ago(190), { thing: rOliver.id, payload: { by: 'guest', channel: 'online' } });

  /* open and closed checks */
  const line = (iid, seat, sel = {}, o = {}) => {
    const it = ITEMS[iid], mods = [];
    it.g.forEach(k => (sel[k] || []).forEach(n => { const op = G[k].o.find(x => x[0] === n); mods.push(op[1] ? { g: G[k].n, n, p: op[1] } : { g: G[k].n, n }); }));
    return { lid: 'l' + Math.floor(rng() * 1e9).toString(36), iid, name: it.n, price: it.p, qty: o.qty || 1, seat, course: o.c ?? it.c, mods, allergens: o.al || [], note: o.note || '', sent: o.sent ?? null };
  };
  const check = (table, g, guests, openedAgo, lines, o = {}) => {
    const c = {
      id: ++st.seq.chk, table, guests, seats: guests, server: TABLES[table].server, opened: ago(openedAgo), status: 'open', closed: null, payments: [], items: lines,
      resId: o.res ? o.res.id : null, pid: g ? g.pid : null, seatPid: g ? { 1: g.pid } : {}, printedAt: o.printed ? ago(o.printed) : null,
    };
    st.checks.push(c);
    if (o.res) o.res.checkId = c.id;
    if (g) ev('place.visited', c.opened, { person: g.pid, place: tablePlace(table), thing: 'chk_' + c.id, payload: { party: guests, ...(o.res ? { reservation: o.res.id } : {}) } });
    const bySent = {};
    lines.forEach(l => { if (l.sent) (bySent[l.sent] = bySent[l.sent] || []).push(l); });
    Object.keys(bySent).forEach(ts => ev('order.sent', +ts, { place: tablePlace(table), thing: 'chk_' + c.id, payload: orderPayload(bySent[ts]) }));
    return c;
  };
  let a = ago(42), b = ago(27);
  check('21', hannah, 4, 47, [
    line('kombucha', 1, { kombucha: ['Hibiscus'] }, { sent: a }), line('gspritz', 2, {}, { sent: a }), line('petnat', 3, { pour: ['Glass'] }, { sent: a }), line('water', 0, { water: ['Sparkling'] }, { sent: a }),
    line('caesar', 1, {}, { sent: a, al: ['Wheat'], note: 'No croutons' }), line('scallops', 2, {}, { sent: a }), line('oysters', 3, {}, { sent: a }), line('soup', 4, {}, { sent: a }),
    line('cauli', 1, { sauce: ['Chimichurri'] }, { sent: b, al: ['Wheat'] }), line('lions', 2, { sear: ['Classic'], side: ['Frites'] }, { sent: b }),
    line('fish', 3, { prep: ['Grilled'], sideG: ['Market greens'] }, { sent: b }), line('risotto', 4, { truffle: ['Shaved truffle'] }, { sent: b }),
  ], { res: rHannah });
  check('12', kenji, 2, 29, [
    line('red', 1, { pour: ['Glass'] }, { sent: ago(25) }), line('verjus', 2, {}, { sent: ago(25) }), line('tartine', 0, { tartine: ['Avocado'] }, { sent: ago(25) }),
    line('burger', 1, { cheese: ['Aged cheddar'], side: ['Frites'] }, { sent: ago(12) }), line('moules', 2, {}, { sent: ago(12) }),
    line('sorbet', 2, { sorbet: ['Lemon verbena'] }, {}),
  ], { res: rKenji });
  a = ago(33);
  check('41', amara, 6, 37, [
    line('petnat', 0, { pour: ['Bottle'] }, { sent: a }),
    ...[1, 2, 3, 4, 5, 6].map(s => line('tasting', s, { pairing: [s <= 4 ? 'Wines bL pairing' : 'Zero-Proof bL pairing'] }, { sent: a })),
  ], { res: rAmara });
  a = ago(57); b = ago(40);
  check('31', null, 5, 62, [
    line('skin', 0, { pour: ['Bottle'] }, { sent: a }), line('bread', 0, { bread: ['Sourdough'] }, { sent: a }), line('oysters', 0, {}, { sent: a, qty: 2 }),
    line('lions', 1, { sear: ['Hard char'], side: ['Frites'] }, { sent: b }), line('fish', 2, { prep: ['Pan-roasted'], sideG: ['Sub frites'] }, { sent: b }),
    line('risotto', 3, {}, { sent: b }), line('moules', 4, {}, { sent: b }), line('cauli', 5, { sauce: ['Romesco'] }, { sent: b }),
    line('cake', 0, {}, { sent: ago(15), qty: 2 }), line('sorbet', 0, { sorbet: ['Raspberry'] }, { sent: ago(15) }),
  ], { printed: 4 });
  check('52', noah, 2, 17, [
    line('martini', 1, { spirit: ['Gin'], garnish: ['Twist'] }, { sent: ago(15) }), line('martini', 2, { spirit: ['Vodka'], garnish: ['Olive'] }, { sent: ago(15) }), line('olives', 0, {}, { sent: ago(15) }),
  ], { res: rNoah });
  check('62', null, 3, 85, [
    line('sspritz', 1, {}, { sent: ago(80) }), line('sspritz', 2, {}, { sent: ago(80) }), line('kombucha', 3, { kombucha: ['Jun'] }, { sent: ago(80) }),
    line('toast', 0, {}, { sent: ago(80) }), line('saioli', 0, {}, { sent: ago(80) }), line('burger', 1, { cheese: ['No cheese'], side: ['Frites'] }, { sent: ago(62) }),
    line('risotto', 2, {}, { sent: ago(62) }), line('caesar', 3, { protein: ['Crispy chickpeas'] }, { sent: ago(62) }), line('sorbet', 0, { sorbet: ['Raspberry'] }, { sent: ago(24), qty: 2 }),
  ]);
  check('51', null, 2, 55, [
    line('negroni', 1, {}, { sent: ago(51) }), line('verjus', 2, { ice: ['Light ice'] }, { sent: ago(51) }), line('olives', 0, {}, { sent: ago(51) }), line('toast', 0, {}, { sent: ago(38) }),
  ]);
  check('53', null, 2, 78, [
    line('oldf', 1, {}, { sent: ago(74) }), line('rose', 2, { pour: ['Glass'] }, { sent: ago(74) }), line('saioli', 0, {}, { sent: ago(74) }), line('cheese', 0, {}, { sent: ago(40) }),
  ]);
  check('71', null, 4, 35, [
    line('petnat', 0, { pour: ['Bottle'] }, { sent: ago(31) }), line('bread', 0, { bread: ['Seeded rye'] }, { sent: ago(31) }), line('tartine', 1, {}, { sent: ago(31) }), line('scallops', 2, {}, { sent: ago(31) }),
    line('crudo', 3, {}, { sent: ago(31) }), line('soup', 4, {}, { sent: ago(31) }),
  ]);
  a = ago(45); b = ago(28);
  check('32', null, 6, 50, [
    line('red', 0, { pour: ['Bottle'] }, { sent: a }), line('water', 0, { water: ['Still'] }, { sent: a }), line('bread', 0, { bread: ['Sourdough'] }, { sent: a, qty: 2 }), line('oysters', 0, {}, { sent: a, qty: 2 }),
    line('lions', 1, { sear: ['Classic'], side: ['Frites'] }, { sent: b }), line('lions', 2, { sear: ['Light sear'], side: ['Sub greens'] }, { sent: b }), line('moules', 3, {}, { sent: b }),
    line('burger', 4, { cheese: ['Cashew cheddar'], side: ['Frites'] }, { sent: b }), line('cauli', 5, { sauce: ['Tahini–lemon'] }, { sent: b }), line('fish', 6, { prep: ['Grilled'], sideG: ['Market greens'] }, { sent: b }),
  ]);
  const cg = check('24', grace, 3, 96, [
    line('oysters', 0, {}, { sent: ago(90) }), line('rose', 1, { pour: ['Glass'] }, { sent: ago(90) }), line('rose', 2, { pour: ['Glass'] }, { sent: ago(90) }), line('juice', 3, { juice: ['Green'] }, { sent: ago(90) }),
    line('fish', 1, { prep: ['Grilled'], sideG: ['Market greens'] }, { sent: ago(75) }), line('fish', 2, { prep: ['Pan-roasted'], sideG: ['Market greens'] }, { sent: ago(75) }),
    line('risotto', 3, {}, { sent: ago(75) }), line('pot', 0, {}, { sent: ago(45), qty: 2 }),
  ], { res: rGrace });
  {
    const sub = sum(cg.items, l => (l.price + sum(l.mods, m => m.p || 0)) * l.qty), total = Math.round(sub * (1 + TAX) * 100) / 100, tip = Math.round(total * 20) / 100;
    const token = 'tok_' + sha256('demo' + cg.id).slice(0, 16);
    cg.payments = [{ amount: total, tip, at: ago(17), token }]; cg.status = 'closed'; cg.closed = ago(17);
    st.dirty['24'] = ago(17);
    grace.visits++; grace.spend += total; grace.last = ago(17);
    grace.history.unshift({ at: ago(17), party: 3, table: '24', total, items: ['Chilled Oysters (6)', 'Day-Boat Fish', 'Chocolate Pot de Crème'] });
    ev('payment.recorded', ago(17), { person: grace.pid, thing: 'chk_' + cg.id, payload: { token, amount: total, tip, method: 'contactless' } });
    ev('check.closed', ago(17), { place: tablePlace('24'), thing: 'chk_' + cg.id, payload: { covers: 3, minutes: 79 } });
    ev('preference.captured', ago(17), { person: grace.pid, payload: { kind: 'revealed', source: 'order', items: ['oysters', 'fish', 'pot'] } });
  }

  /* waitlist */
  const wl = (g, party, joinedAgo, quote, notes = '') => {
    const w = { id: 'W-' + (++st.seq.wl), pid: g.pid, party, joined: ago(joinedAgo), quote, notified: null, status: 'waiting', notes };
    st.wait.push(w);
    ev('waitlist.joined', w.joined, { person: g.pid, place: ROOMS.canopy.place, thing: w.id, payload: { party, quote_min: quote } });
  };
  wl(sofia, 2, 9, 15);
  wl(yusuf, 4, 12, 30, 'Waiting at the Sky bar.');

  /* staff already on shift */
  ['5678', '2468', '1357', '1111'].forEach((pin, i) => ev('session.started', T(16, 30 + i * 3), { person: STAFF[pin].pid, place: VENUE.place, payload: { kind: 'staff' } }));

  /* the week ahead: a believable book, auto-assigned by the same table logic the app uses */
  S = st;
  const pool = st.guests.filter(g => !['Dan Reyes', 'Oliver Brandt'].includes(g.name));
  for (let off = 1; off <= 9; off++) {
    const n = 7 + Math.floor(rng() * 7);
    for (let i = 0; i < n; i++) {
      const g = pick(pool), party = pick([2, 2, 2, 3, 4, 4, 4, 5, 6]), at = T(17, 30, off) + Math.floor(rng() * 15) * 15 * MIN;
      if (st.res.some(r => r.pid === g.pid && dayKey(r.at) === dayKey(at))) continue;
      const best = suggestTables(party, at, turnFor(party), { pref: g.seating }).filter(x => !x.warn)[0];
      res(g, at, party, best ? best.t.id : null, rng() < .6 ? 'confirmed' : 'booked', { src: pick(['lilli', 'online', 'phone']), occ: rng() < .15 ? pick(OCCASIONS) : '', created: sim0 - Math.floor(rng() * 6 * DAY) - 3600000 });
    }
  }

  evs.sort((x, y) => x.o.at - y.o.at).forEach(x => chainPush(st, mkEvent(st, x.type, x.o)));
  return st;
}

function loadState() {
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
  const stale = !S || S.v !== 1 || !S.clock || dayKey(Date.now()) !== dayKey(S.clock.real0) || (Date.now() - S.clock.real0) > 3.500 * 3600000;
  if (stale) { S = seed(); save(); }
}
