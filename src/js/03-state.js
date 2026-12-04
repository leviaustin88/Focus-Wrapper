/* ==========================================================================
   State, the service clock, the append-only ledger, and the demo night
   ========================================================================== */

const KEY = 'tableside.v5';
let S = null;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };

/* The demo runs on a service clock: it opens mid-dinner (7:07 PM tonight) and then ticks in real time,
   so the floor always looks like a live service whatever time of day the prototype is opened.          */
const now = () => S.clock.sim0 + (Date.now() - S.clock.real0);

/* ---------- ledger: append-only, hash-chained, never edited ----------
   Five identifiers on every event: actor_id (who), place_id (where), thing_id (what), event_id (happened),
   tenant_id (whose). The chain fields prev_hash and hash are this node's proof that nothing was edited.     */
const GENESIS = '0'.repeat(64);
const eventBody = e => JSON.stringify([e.event_id, e.event_type, e.actor_id, e.place_id, e.thing_id, e.tenant_id, e.node_id, e.occurred_at, e.received_at, e.payload]);
function chainPush(st, e) {
  const prev = st.ledger.length ? st.ledger[st.ledger.length - 1].hash : GENESIS;
  e.prev_hash = prev;
  e.hash = sha256(prev + eventBody(e));
  st.ledger.push(e);
  return e;
}
function mkEvent(type, o, rng) {
  const def = EV[type], at = isoAt(o.at);
  return {
    event_id: ulid(o.at, rng), event_type: type, actor_id: o.actor || null, place_id: o.place || null, thing_id: o.thing || null,
    tenant_id: VENUE.tenant, node_id: VENUE.node, occurred_at: at, received_at: at,
    payload: { ...(o.payload || {}), ...(def.by ? { emitter: def.by, simulated: true } : {}) },
  };
}
function emit(type, o = {}) { return chainPush(S, mkEvent(type, { ...o, at: o.at || now() })).event_id; }
function reversedSet() { return new Set(S.ledger.filter(e => e.event_type === 'event.reversed').map(e => e.payload.event_id)); }
/* The only way to correct. Never an edit. */
function reverseEvent(eventId, reason) {
  if (!eventId || reversedSet().has(eventId)) return null;
  const src = S.ledger.find(e => e.event_id === eventId);
  if (!src) return null;
  return emit('event.reversed', { actor: me() ? me().pid : null, payload: { event_id: eventId, event_type: src.event_type, reason } });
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
/* Every read of a person record is written down, and the person can ask to see it. */
function logRead(pid, purpose) {
  const u = me();
  if (!pid || !u) return;
  const last = S.access[S.access.length - 1];
  if (last && last.pid === pid && last.by === u.pid && last.purpose === purpose && now() - last.at < MIN) return;
  S.access.push({ pid, by: u.pid, name: firstName(u.name), at: now(), purpose });
}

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
    v: 5, clock: { real0, sim0 }, user: null, seq: { res: 2040, chk: 400049, wl: 30 }, settings: { pace: 14, look: 'auto' }, prefs: {},
    pro: { opType: 'campus', rooms: { dining: 'alacarte', garden: 'alacarte' }, std: {}, levels: {}, payroll: null,
      vendors: [['Produce', 'Tuesday, Thursday, Saturday', '2 PM the day before'], ['Dairy and eggs', 'Monday, Thursday', 'Noon the day before'], ['Fish', 'Daily', '9 PM the night before'], ['Bakery', 'Daily', '4 PM the day before'], ['Linen', 'Monday, Friday', 'Standing order']].map(([cat, days, cutoff], i) => ({ id: 'v' + i, name: `Sample ${cat.toLowerCase()} supplier`, cat, days, cutoff })) },
    preshift: {},
    guests: [], res: [], wait: [], checks: [], dirty: {}, linger: {}, ledger: [], texts: [], access: [], notes: [],
  };
  const evs = [];
  const ev = (type, at, o = {}) => evs.push({ type, o: { ...o, at } });

  /* guests: a QUID where the person has one, an anon id where they do not */
  let ph = 10;
  const guest = (name, o = {}) => {
    const id = o.q ? quidDemo(rng) : anonDemo(rng), al = o.al || [];
    const shares = o.q ? (o.shares || ['allergies', 'diet', 'seating']) : [];
    const asked = o.q ? (shares.includes('allergies') ? { at: T(12, 0, -(o.last ?? 2)), by: 'the guest' } : null) : (al.length || o.asked ? { at: T(19, 0, -(o.last ?? 1)), by: 'Alex' } : null);
    const g = {
      pid: actorIdFor(id), quid: o.q ? id : null, anon: o.q ? null : id, name,
      phone: o.phone || `(212) 555-01${pad2(ph++)}`, tags: o.tags || [], allergies: al, diet: o.diet || [], seating: o.seat || [], asked, shares,
      notes: o.notes || '', visits: o.v || 0, last: o.last != null ? T(20, 0, -o.last) : null, fav: o.fav || {}, history: [], merged: [], invite: null,
    };
    st.guests.push(g);
    return g;
  };
  const maya = guest('Maya Okafor', { q: 1, tags: ['VIP', 'Regular'], al: ['Tree Nuts'], seat: ['window'], v: 14, last: 9, fav: { lions: 6, gspritz: 9, cake: 4, caesar: 5 }, notes: 'Prefers Sam’s section. Starts with a Garden Spritz.' });
  const daniel = guest('Daniel Reyes', { q: 1, tags: ['Regular'], v: 6, last: 21, fav: { risotto: 3, red: 4 }, shares: ['seating'] });
  const priya = guest('Priya Nair', { al: ['Shellfish'], v: 1, last: 60 });
  const tomas = guest('Tomás Alvarez', { q: 1, tags: ['Industry'], v: 4, last: 30, fav: { tasting: 2, skin: 5 }, seat: ['booth'] });
  const hannah = guest('Hannah Lindqvist', { q: 1, al: ['Wheat'], diet: ['Plant-based', 'Gluten-free'], v: 8, last: 14, fav: { cauli: 5, kombucha: 6 } });
  const kenji = guest('Kenji Watanabe', { v: 2, last: 45, asked: 1 });
  const amara = guest('Amara Diallo', { q: 1, tags: ['VIP'], v: 11, last: 12, fav: { tasting: 7, petnat: 6 }, seat: ['kitchen'] });
  const elise = guest('Elise Fontaine', {});
  const marcus = guest('Marcus Bell', { q: 1, v: 3, last: 90, fav: { fish: 2 }, seat: ['quiet'] });
  const sofia = guest('Sofia Rossi', {});
  const yusuf = guest('Yusuf Demir', { v: 1, last: 120 });
  const grace = guest('Grace Kim', { q: 1, tags: ['Regular'], diet: ['Pescatarian'], v: 8, last: 18, fav: { fish: 5, oysters: 4 } });
  const oliver = guest('Oliver Brandt', {});
  const leila = guest('Leila Haddad', { q: 1, diet: ['Zero-proof'], v: 5, last: 28, fav: { verjus: 5, cauli: 3 }, seat: ['garden'] });
  const noah = guest('Noah Sinclair', { q: 1, v: 7, last: 6, fav: { martini: 8, olives: 5 }, shares: [] });
  const camille = guest('Camille Laurent', { seat: ['window'] });
  const ravi = guest('Ravi Menon', { q: 1, al: ['Peanuts'], v: 2, last: 75 });
  const zoe = guest('Zoe Achebe', { v: 1, last: 200 });

  st.guests.forEach(g => {
    const favs = Object.keys(g.fav).map(k => ITEMS[k].n);
    for (let i = 0; i < Math.min(g.visits, 3); i++) {
      g.history.push({ at: g.last - i * (19 + Math.floor(rng() * 12)) * DAY, party: pick([2, 2, 3, 4]), table: pick(TABLE_LIST).id, items: favs.slice(0, 3) });
    }
  });

  /* places: the venue's rooms and tables, as registered by the place service */
  ROOM_LIST.forEach(r => ev('place.registered', T(10, 0, -40), { place: r.place, payload: { name: r.name, parent: VENUE.place } }));
  TABLE_LIST.forEach(t => ev('place.registered', T(10, 5, -40), { place: tablePlace(t.id), payload: { name: `Table ${t.id}`, parent: ROOMS[t.room].place, seats: t.cap } }));

  /* reservations */
  const res = (g, at, party, table, status, o = {}) => {
    const r = {
      id: 'R-' + (++st.seq.res), pid: g.pid, party, at, dur: turnFor(party), table: table || null, status, occasion: o.occ || '', notes: o.notes || '',
      source: o.src || 'phone', seating: o.seat || [], checkId: null, arrivedAt: o.arr || null, seatedAt: o.sat || null, doneAt: o.done || null,
      by: 'alex', created: o.created || dayStart(at) - (1 + Math.floor(rng() * 8)) * DAY + (10 + Math.floor(rng() * 8)) * 3600000,
    };
    st.res.push(r);
    ev('reservation.booked', r.created, { person: g.pid, place: ROOMS[table ? TABLES[table].room : 'dining'].place, thing: r.id, payload: { party, for: isoAt(at), source: r.source, ...(r.occasion ? { occasion: r.occasion } : {}) } });
    if (!['booked', 'cancelled'].includes(status)) ev('reservation.confirmed', Math.min(r.created + 2 * 3600000, sim0 - MIN), { thing: r.id, payload: { channel: 'text' } });
    if (r.arrivedAt && g.quid) ev('door.entered', r.arrivedAt, { person: g.pid, place: ROOMS[table ? TABLES[table].room : 'dining'].place, payload: { reservation: r.id, method: 'quid' } });
    return r;
  };
  const rGrace = res(grace, T(17, 30), 3, '24', 'finished', { arr: T(17, 28), sat: T(17, 31), done: ago(17), src: 'quid' });
  const rAmara = res(amara, T(18, 30), 6, '41', 'seated', { arr: T(18, 26), sat: T(18, 30), occ: 'Celebration', notes: 'Tasting menu for the table. Pét-Nat on arrival.', src: 'quid', seat: ['kitchen'] });
  const rHannah = res(hannah, T(18, 15), 4, '21', 'seated', { arr: T(18, 17), sat: T(18, 20), src: 'quid' });
  const rKenji = res(kenji, T(18, 30), 2, '12', 'seated', { arr: T(18, 36), sat: T(18, 38) });
  const rNoah = res(noah, T(18, 45), 2, '52', 'seated', { arr: T(18, 47), sat: T(18, 50), src: 'quid' });
  res(elise, T(18, 45), 2, '14', 'confirmed', { src: 'online' });
  res(daniel, T(19, 0), 2, '13', 'arrived', { arr: T(19, 2), src: 'quid' });
  res(priya, T(19, 15), 3, '23', 'confirmed', { notes: 'Bringing a stroller. Mentioned a shellfish allergy on the phone.' });
  res(maya, T(19, 30), 4, '22', 'confirmed', { occ: 'Birthday', notes: 'Her sister’s birthday. Candle with dessert.', src: 'quid', seat: ['window'] });
  const rOliver = res(oliver, T(19, 30), 2, null, 'cancelled', { src: 'online' });
  res(tomas, T(20, 0), 6, '31', 'confirmed', { occ: 'Business', notes: 'Needs to leave by 9:45.', src: 'quid', seat: ['booth'] });
  res(ravi, T(20, 0), 4, '24', 'booked', { src: 'online' });
  res(leila, T(20, 15), 4, '61', 'confirmed', { notes: 'Zero-proof pairing for two.', src: 'quid', seat: ['garden'] });
  res(marcus, T(20, 15), 2, '11', 'confirmed', { occ: 'Anniversary', src: 'quid', seat: ['quiet'] });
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
      steps: {}, promises: [], hold: null, asked: o.printed ? ago(o.printed + 2) : null,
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
    ...[1, 2, 3, 4, 5, 6].map(s => line('tasting', s, { pairing: [s <= 4 ? 'Wine pairing' : 'Zero-proof pairing'] }, { sent: a })),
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
    line('burger', 4, { cheese: ['Cashew cheddar'], side: ['Frites'] }, { sent: b }), line('cauli', 5, { sauce: ['Tahini and lemon'] }, { sent: b }), line('fish', 6, { prep: ['Grilled'], sideG: ['Market greens'] }, { sent: b }),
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
    grace.visits++; grace.last = ago(17);
    grace.history.unshift({ at: ago(17), party: 3, table: '24', items: ['Chilled Oysters (6)', 'Day-Boat Fish', 'Chocolate Pot de Crème'] });
    ev('payment.recorded', ago(17), { person: grace.pid, thing: 'chk_' + cg.id, payload: { token, amount: total, tip, method: 'contactless' } });
    ev('check.closed', ago(17), { place: tablePlace('24'), thing: 'chk_' + cg.id, payload: { covers: 3, minutes: 79 } });
    ev('preference.captured', ago(17), { person: grace.pid, payload: { kind: 'revealed', source: 'order', items: ['oysters', 'fish', 'pot'] } });
  }

  /* where each table stands in the steps of service, read back from what was sent and when */
  st.checks.forEach(c => {
    const sentC = k => { const t = c.items.filter(l => l.sent && l.course === k).map(l => l.sent); return t.length ? Math.min(...t) : null; };
    const s0 = sentC(0), s1 = sentC(1), s2 = sentC(2), s3 = sentC(3), lim = (c.closed || sim0) - MIN;
    const put = (id, at) => (at && at <= lim ? (c.steps[id] = { at, late: 0, by: c.server }) : null);
    put('greet', c.opened + MIN);
    if (s0) put('pour', s0 + 4 * MIN);
    if (s1 && put('first', s1 + 9 * MIN)) { put('back1', s1 + 11 * MIN); put('clear1', s1 + 23 * MIN); }
    if (s2 && (!s1 || c.steps.clear1)) {
      const m = Math.max(s2 + 14 * MIN, c.steps.clear1 ? c.steps.clear1.at + 6 * MIN : 0);
      if (put('main', m)) { put('back2', m + 2 * MIN); put('clear2', s3 ? Math.min(m + 18 * MIN, Math.max(s3 + 2 * MIN, m + 12 * MIN)) : m + 20 * MIN); }
    }
    const cleared = s2 ? c.steps.clear2 : c.steps.clear1;
    if (cleared && !s3) put('sweet', cleared.at + 3 * MIN);
    if (cleared && s3) put('dessert', Math.max(s3 + 8 * MIN, cleared.at + 5 * MIN));
  });
  {
    const by = t => st.checks.find(c => c.table === t);
    Object.assign(by('21').steps.back1, { at: by('21').steps.back1.at + 3 * MIN, late: 3 });            // one honest miss on the record
    by('21').promises.push({ id: 'p1', kind: 'answer', at: ago(4), due: sim0 + MIN, by: 'sam', done: null });
    by('41').hold = { at: ago(6), until: T(19, 20), by: 'jordan' };                                     // a toast in progress
    delete by('71').steps.clear1; delete by('71').steps.sweet;                                          // a table running behind
    cg.steps.farewell = { at: ago(14), late: 0, by: 'alex' };
  }
  /* tonight's pre-shift: every line confirmed by the team, then the room approved by the GM seat before opening */
  {
    const who = ['Sam', 'Jordan', 'Riley', 'Alex'], items = SERVICE_TYPES[0].pre.flatMap(([, list], i) => list.map((_, j) => `${i}.${j}`)), ticks = {};
    items.forEach((k, i) => ticks[k] = { by: who[i % 4], at: T(16, 6) + i * 70000 });
    st.preshift[dayKey(sim0)] = { svc: 'alacarte', ticks, approved: { by: 'Noor', at: T(16, 46) } };
    ev('preshift.approved', T(16, 46), { person: STAFF.noor.pid, place: VENUE.place, payload: { service: 'alacarte', items: items.length, for: dayKey(sim0) } });
  }
  st.notes.push({ id: 'n1', text: 'Table 22 is a birthday. Candle with dessert, on the host’s signal.', by: 'Noor', at: T(16, 40) });

  /* waitlist */
  const wl = (g, party, joinedAgo, quote, notes = '') => {
    const w = { id: 'W-' + (++st.seq.wl), pid: g.pid, party, joined: ago(joinedAgo), quote, notified: null, status: 'waiting', notes };
    st.wait.push(w);
    ev('waitlist.joined', w.joined, { person: g.pid, place: ROOMS.dining.place, thing: w.id, payload: { party, quote_min: quote } });
  };
  wl(sofia, 2, 9, 15);
  wl(yusuf, 4, 12, 30, 'Waiting at the bar.');

  /* staff already on shift */
  ['sam', 'jordan', 'riley', 'noor'].forEach((id, i) => ev('session.started', T(16, 30 + i * 3), { person: STAFF[id].pid, place: VENUE.place, payload: { kind: 'staff' } }));

  /* reads already on the access log */
  st.access.push({ pid: maya.pid, by: STAFF.noor.pid, name: 'Noor', at: T(16, 42), purpose: 'pre-shift review' }, { pid: amara.pid, by: STAFF.noor.pid, name: 'Noor', at: T(16, 44), purpose: 'pre-shift review' }, { pid: amara.pid, by: STAFF.jordan.pid, name: 'Jordan', at: T(18, 31), purpose: 'seated at table 41' });

  /* the week ahead: a believable book, auto-assigned by the same table logic the app uses */
  S = st;
  const pool = st.guests.filter(g => g.name !== 'Oliver Brandt');
  for (let off = 1; off <= 9; off++) {
    const n = 7 + Math.floor(rng() * 7);
    for (let i = 0; i < n; i++) {
      const g = pick(pool), party = pick([2, 2, 2, 3, 4, 4, 4, 5, 6]), at = T(17, 30, off) + Math.floor(rng() * 15) * 15 * MIN;
      if (st.res.some(r => r.pid === g.pid && dayKey(r.at) === dayKey(at))) continue;
      const best = suggestTables(party, at, turnFor(party), { pref: g.seating }).filter(x => !x.warn)[0];
      res(g, at, party, best ? best.t.id : null, rng() < .6 ? 'confirmed' : 'booked', { src: pick(['quid', 'online', 'phone']), occ: rng() < .15 ? pick(OCCASIONS) : '', created: sim0 - Math.floor(rng() * 6 * DAY) - 3600000 });
    }
  }

  evs.sort((x, y) => x.o.at - y.o.at).forEach(x => chainPush(st, mkEvent(x.type, { ...x.o, actor: x.o.person }, rng)));
  return st;
}

function loadState() {
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
  const stale = !S || S.v !== 5 || !S.clock || dayKey(Date.now()) !== dayKey(S.clock.real0) || (Date.now() - S.clock.real0) > 3.500 * 3600000;
  if (stale) {
    const keep = S && S.v === 5 ? { pro: S.pro, school: S.school, look: S.settings && S.settings.look, prefs: S.prefs } : null;
    S = seed();
    if (keep) {                                                         // the house as it was set up; tomorrow's plan and tonight's counts start fresh
      if (keep.pro) ['opType', 'rooms', 'std', 'levels', 'payroll', 'vendors', 'ratios', 'pool', 'files', 'fnSeq', 'ppSeq'].forEach(k => { if (keep.pro[k] !== undefined) S.pro[k] = keep.pro[k]; });
      if (keep.school) S.school = keep.school; if (keep.look) S.settings.look = keep.look; if (keep.prefs) S.prefs = keep.prefs;
    }
    save();
  }
}
