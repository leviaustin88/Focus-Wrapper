/* ==========================================================================
   Domain logic: lookups, money, table availability, suggestions, wait quotes
   ========================================================================== */

/* ---------- lookups ---------- */
const guestOf = pid => S.guests.find(g => g.pid === pid) || null;
const guestName = pid => { const g = guestOf(pid); return g ? g.name : 'Walk-in'; };
const resById = id => S.res.find(r => r.id === id);
const waitById = id => S.wait.find(w => w.id === id);
const checkById = id => S.checks.find(c => c.id === +id);
const cur = () => checkById(ui.checkId);
const openFor = t => S.checks.find(c => c.status === 'open' && c.table === t);
const me = () => STAFF[S.user];
const isMine = ch => !!ch && ch.server === S.user;
const canEdit = ch => !!ch && ch.status === 'open' && ch.server === S.user;
const roomOf = id => ROOMS[TABLES[id].room];

/* ---------- checks ---------- */
const pending = ch => ch.items.filter(l => !l.sent);
const unit = l => l.price + sum(l.mods, m => m.p || 0);
const lineTotal = l => unit(l) * l.qty;
function totals(ch) {
  const s = sum(ch.items, lineTotal), t = s * TAX, total = s + t;
  const paid = sum(ch.payments || [], p => p.amount), tips = sum(ch.payments || [], p => p.tip || 0);
  return { s, t, total, paid, tips, due: Math.max(0, Math.round((total - paid) * 100) / 100) };
}
const seatName = n => n === 0 ? 'Table' : 'Seat ' + n;
const seatShort = n => n === 0 ? 'T' : 'S' + n;
const modText = l => l.mods.map(m => m.n + (m.p ? ' +' + money(m.p).slice(1) : '')).join(' · ');
const serverCovers = pin => sum(S.checks.filter(c => c.status === 'open' && c.server === pin), c => c.guests);

/* what a dish contains once its options are chosen */
function lineAllergens(iid, mods) {
  const set = new Set(ITEMS[iid].al);
  (mods || []).forEach(m => { const o = optOf(iid, m.g, m.n); if (o && o[2]) o[2].forEach(a => set.add(a)); });
  return [...set];
}
/* allergies on file for whoever is sitting at a seat (seat 0 = shared, so everyone identified at the table) */
function seatAllergies(ch, seat) {
  const pids = seat === 0 ? Object.values(ch.seatPid || {}) : [ch.seatPid && ch.seatPid[seat]].filter(Boolean);
  const set = new Set();
  pids.forEach(pid => { const g = guestOf(pid); g && g.allergies.forEach(a => set.add(a)); });
  return [...set];
}
const allergyHits = (ch, seat, iid, mods) => { const on = seatAllergies(ch, seat); return lineAllergens(iid, mods).filter(a => on.includes(a)); };

/* ---------- reservations ---------- */
const LIVE = ['booked', 'confirmed', 'arrived', 'seated'];
const UPCOMING = ['booked', 'confirmed'];
const isLate = r => UPCOMING.includes(r.status) && now() > r.at + 10 * MIN;
const resStatus = r => UPCOMING.includes(r.status) && isLate(r) ? 'late' : r.status;
const STATUS_LABEL = { booked: 'Booked', confirmed: 'Confirmed', late: 'Late', arrived: 'At the door', seated: 'Seated', finished: 'Finished', cancelled: 'Cancelled', noshow: 'Missed' };
const STATUS_TONE = { booked: 'dashed', confirmed: '', late: 'amber', arrived: 'signal', seated: 'sage', finished: '', cancelled: '', noshow: 'coral' };
const resOn = key => S.res.filter(r => dayKey(r.at) === key);
const todayKey = () => dayKey(now());
const nextRes = id => S.res.filter(r => r.table === id && dayKey(r.at) === todayKey() && ['booked', 'confirmed', 'arrived'].includes(r.status)).sort((a, b) => a.at - b.at)[0] || null;

function tableState(id) {
  const ch = openFor(id);
  if (ch) {
    const tt = totals(ch);
    const stage = ch.printedAt || tt.paid > 0 ? 'paying' : pending(ch).length ? 'unsent' : ch.items.length ? 'dining' : 'seated';
    return { s: 'seated', stage, ch };
  }
  if (S.linger[id]) return { s: 'paid', since: S.linger[id].at, ch: checkById(S.linger[id].id), res: nextRes(id) };
  if (S.dirty[id]) return { s: 'dirty', since: S.dirty[id], res: nextRes(id) };
  const nx = nextRes(id);
  if (nx && (nx.status === 'arrived' || nx.at - now() <= 45 * MIN)) return { s: 'reserved', res: nx };
  return { s: 'open', res: nx };
}

/* everything that occupies a table inside a time window */
function tableConflicts(id, start, end, ignoreId) {
  const out = [], n = now();
  S.res.forEach(r => {
    if (r.id === ignoreId || r.table !== id || !LIVE.includes(r.status)) return;
    let a = r.at, b = r.at + r.dur * MIN;
    if (r.status === 'seated') { a = r.seatedAt || a; b = Math.max(a + r.dur * MIN, n + 10 * MIN); }
    if (a < end && b > start) out.push({ at: a, end: b, res: r, occupied: r.status === 'seated' });
  });
  const ch = openFor(id);
  if (ch && !ch.resId) {
    const a = ch.opened, b = Math.max(a + turnFor(ch.guests) * MIN, n + 10 * MIN);
    if (a < end && b > start) out.push({ at: a, end: b, occupied: true });
  }
  /* paid is not gone: the table is theirs until a teammate confirms they have left */
  if (S.linger[id]) { const a = S.linger[id].at, b = n + 8 * MIN; if (a < end && b > start) out.push({ at: a, end: b, occupied: true }); }
  return out.sort((x, y) => x.at - y.at);
}
/* minutes from `from` until the next booking that holds this table */
function freeMinutes(id, from, ignoreId) {
  let best = Infinity;
  S.res.forEach(r => {
    if (r.table !== id || r.id === ignoreId || !['booked', 'confirmed', 'arrived'].includes(r.status) || dayKey(r.at) !== dayKey(from)) return;
    if (r.status !== 'arrived' && r.at + 30 * MIN < from) return;                 // more than 30 minutes overdue: no longer holding it
    best = Math.min(best, Math.max(0, (r.at - from) / MIN));
  });
  return best;
}

/* Rank tables for a party. Smallest table that fits, free for the whole turn, matching what the guest likes,
   and balanced across servers. Returns [{t, score, why[], warn}] best first.                                  */
function suggestTables(party, start, dur, o = {}) {
  const end = start + dur * MIN, out = [];
  TABLE_LIST.forEach(t => {
    if (t.cap < party || t.cap - party > 3) return;
    if (o.now && (openFor(t.id) || S.linger[t.id])) return;
    const conf = tableConflicts(t.id, start, end, o.ignoreId);
    let score = 100 - (t.cap - party) * 14, warn = '';
    const why = [t.cap === party ? 'Exact fit' : `Seats ${t.cap}`];
    if (conf.length) {
      const first = conf[0], mins = Math.round((first.at - start) / MIN);
      if (first.occupied || mins < 45) return;
      score -= 40; warn = `Booked ${fmtTime(first.at)} · ${mins} min only`;
    } else {
      const fm = freeMinutes(t.id, end, o.ignoreId);
      why.push(fm === Infinity ? 'Free for the night' : `Free until ${fmtTime(end + fm * MIN)}`);
    }
    const blocked = !!(o.now && S.dirty[t.id]);                       // nobody is seated at a table that has not been reset
    if (blocked) { score -= 60; warn = 'Waiting on a reset'; }
    if (o.pref && o.pref.some(z => t.zones.includes(z))) { score += 12; why.push(SEATING_NAME[o.pref.find(z => t.zones.includes(z))] + ' as preferred'); }
    const load = serverCovers(t.server);
    score -= load * 1.200;
    why.push(`${firstName(STAFF[t.server].name)} · ${plural(load, 'cover')}`);
    out.push({ t, score, why, warn, blocked });
  });
  return out.sort((a, b) => b.score - a.score);
}

/* availability for every 15-minute slot of a day */
function slotInfo(dayMs, party, ignoreId) {
  const base = dayStart(dayMs), key = dayKey(dayMs), n = now(), out = [];
  const dayRes = S.res.filter(r => dayKey(r.at) === key && LIVE.includes(r.status) && r.id !== ignoreId);
  for (const m of seatMinutes(dayMs)) {
    const at = base + m * MIN;
    const covers = sum(dayRes.filter(r => r.at >= at && r.at < at + SERVICE.slot * MIN), r => r.party);
    let state = 'past', fits = 0;
    if (at >= n - 5 * MIN) {
      fits = suggestTables(party, at, turnFor(party), { ignoreId }).filter(x => !x.warn).length;
      state = !fits ? 'full' : covers + party > S.settings.pace ? 'over' : fits <= 1 ? 'tight' : 'open';
    }
    out.push({ at, covers, state, fits });
  }
  return out;
}
/* covers arriving per slot, for the pacing chart */
// Covers arriving per 15 minutes: across the day, or within one period (the pace chart shows one at a time).
function pacing(dayMs, pid) {
  const base = dayStart(dayMs), list = resOn(dayKey(dayMs)).filter(r => !['cancelled', 'noshow'].includes(r.status)), out = [], per = pid && periodList(dayMs).find(p => p.id === pid);
  for (const m of seatMinutes(dayMs).filter(m => !per || (m >= per.s && m < per.e))) {
    const at = base + m * MIN;
    out.push({ at, covers: sum(list.filter(r => r.at >= at && r.at < at + SERVICE.slot * MIN), r => r.party) });
  }
  return out;
}
/* honest wait quote for a walk-in: when will a table that fits be free for at least an hour? */
function quoteWait(party) {
  const n = now();
  let best = Infinity;
  TABLE_LIST.forEach(t => {
    if (t.cap < party || t.cap - party > 3) return;
    const ch = openFor(t.id);
    let free = n;
    if (ch) {
      const r = ch.resId && resById(ch.resId);
      free = (ch.printedAt ? n + 8 * MIN : Math.max(ch.opened + (r ? r.dur : turnFor(ch.guests)) * MIN, n + 8 * MIN)) + 5 * MIN;
    } else if (S.linger[t.id]) free = n + 10 * MIN;
    else if (S.dirty[t.id]) free = n + 4 * MIN;
    if (freeMinutes(t.id, free) < turnFor(party) - 15) return;
    best = Math.min(best, free);
  });
  return best === Infinity ? 60 : Math.max(0, Math.ceil((best - n) / MIN / 5) * 5);
}

/* ---------- guests ---------- */
const digits = s => String(s || '').replace(/\D/g, '');
const gid = g => g.quid || g.anon;
function findGuests(q) {
  q = q.trim().toLowerCase();
  if (!q) return [];
  const qd = digits(q);
  return S.guests.filter(g => g.name.toLowerCase().includes(q) || (qd.length >= 3 && (digits(g.phone).includes(qd) || gid(g).includes(qd))));
}
const guestByQuid = q => S.guests.find(g => g.quid === q) || null;
const favItems = g => Object.entries(g.fav || {}).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, n]) => ({ item: ITEMS[k], n })).filter(x => x.item);
const guestTonight = g => S.res.find(r => r.pid === g.pid && dayKey(r.at) === todayKey() && LIVE.includes(r.status)) || null;
/* Blank means nobody looked. Missing means somebody did. */
const allergyState = g => g.allergies.length ? 'some' : g.asked ? 'none' : g.quid && !g.shares.includes('allergies') ? 'unshared' : 'blank';

function shiftStats() {
  const key = todayKey(), closed = S.checks.filter(c => c.status === 'closed' && dayKey(c.closed) === key), open = S.checks.filter(c => c.status === 'open');
  const today = resOn(key);
  return {
    served: sum(closed, c => c.guests), seated: sum(open, c => c.guests),
    toCome: sum(today.filter(r => ['booked', 'confirmed', 'arrived'].includes(r.status)), r => r.party),
    booked: sum(today.filter(r => !['cancelled', 'noshow'].includes(r.status)), r => r.party),
    revenue: sum(closed, c => totals(c).total), openRevenue: sum(open, c => totals(c).total), tips: sum(closed, c => totals(c).tips),
    turn: closed.length ? Math.round(sum(closed, c => (c.closed - c.opened) / MIN) / closed.length) : 0,
    noShows: today.filter(r => r.status === 'noshow').length, late: today.filter(isLate).length,
    seatsFree: sum(TABLE_LIST.filter(t => !openFor(t.id) && !S.dirty[t.id] && !S.linger[t.id]), t => t.cap), seats: sum(TABLE_LIST, t => t.cap),
  };
}

/* ---------- steps of service ----------
   Each step is an obligation with an anchor and a window. Evidence completes a step where evidence exists
   (drinks sent, payment recorded). The rest take one tap. A course is timed from when it lands, not from the ticket.
   state: done | pending | blank (a later step was marked, this one never was) | skip (not ordered) | later       */
/* ---------- TABLESIDE PRO: who may do what, and which standard a table runs on ---------- */
/* ---------- service times: the periods a house opens, and the program running now ---------- */
const periodSet = () => { const p = (S.pro && S.pro.periods) || {}; return { starts: { ...Object.fromEntries(PERIODS.map(([k, , m]) => [k, m])), ...(p.starts || {}) }, open: p.open || ['brunch', 'dinner', 'late'] }; };
const isWeekend = ms => [0, 6].includes(new Date(dayNoon(ms)).getDay());
// The periods of one service day. On a weekend brunch runs heavy, through to the afternoon, in place of lunch.
const periodList = (ms = now()) => { const P = periodSet(), wk = isWeekend(ms);
  return PERIODS.filter(([id]) => !(wk && id === 'lunch')).map(([id, n]) => ({ id, n, s: P.starts[id], open: P.open.includes(id), heavy: id === 'brunch' && wk, limited: id === 'brunch' && !wk })).map((x, i, a) => ({ ...x, e: i + 1 < a.length ? a[i + 1].s : PERIOD_END })); };
/* Bookings cover every open period, first come, first served. Adjoining open periods are one stretch; the last seating is 75 minutes before a stretch closes. */
const LAST_SEAT = 75;
const spansOf = dayMs => periodList(dayMs).filter(p => p.open).reduce((acc, p) => { const l = acc[acc.length - 1]; if (l && l[1] === p.s) l[1] = p.e; else acc.push([p.s, p.e]); return acc; }, []);
const seatMinutes = dayMs => spansOf(dayMs).flatMap(([s, e]) => { const out = []; for (let m = s; m <= Math.max(s, e - LAST_SEAT); m += SERVICE.slot) out.push(m); return out; });
const serviceSpan = dayMs => { const sp = spansOf(dayMs); return sp.length ? [sp[0][0], sp[sp.length - 1][1]] : [SERVICE.open, SERVICE.close]; };
const minuteOf = ms => Math.round((ms - dayStart(ms)) / MIN);                                 // minutes from the midnight that opens the service day: 300 to 1739
const periodAt = ms => { const m = minuteOf(ms), L = periodList(ms); return L.find(p => m >= p.s && m < p.e) || L[0]; };
const periodNow = () => periodAt(now());
const programs = () => PROGRAMS.map(P => { const o = ((S.pro && S.pro.programs) || {})[P.id] || {}; return { ...P, on: o.on !== false, look: o.look || P.look }; });
const programAt = ms => { const m = minuteOf(ms), per = periodAt(ms), wd = new Date(dayNoon(ms)).getDay(); if (!per.open) return null; return programs().find(P => P.on && (!P.days || P.days.includes(wd)) && P.hours.some(([, a, b]) => m >= a && m < b)) || null; };
const programNow = () => programAt(now());
const hhmm = m => fmtTime(dayStart(now()) + m * MIN);
const serviceLabel = () => { const p = periodNow(), g = programNow(); return p.open ? p.n + (g ? ' · ' + g.n : '') : 'Closed now'; };
/* the menu, now: a part runs in its periods, or all day whenever the house is open. A program's specials price what it covers. */
const servedAt = (it, ms) => { const per = periodAt(ms); return per.open && (it.when === 'all' || it.when.includes(per.id)) && !(per.limited && it.cat === 'brunch' && !it.mid); };
const servedNow = it => servedAt(it, now());
const specialNow = it => { const g = programNow(); return g && g.specials[it.id] != null && g.specials[it.id] < it.p ? { price: g.specials[it.id], program: g } : null; };
const priceNow = it => { const s = specialNow(it); return s ? s.price : it.p; };
const servedWhen = it => { if (it.when === 'all') return 'Served all day'; if (it.cat === 'brunch' && !it.mid && periodNow().limited) return 'Weekend brunch only'; const ps = periodList().filter(p => it.when.includes(p.id) && p.open); return ps.length ? 'Served at ' + ps.map(p => `${p.n.toLowerCase()}, from ${hhmm(p.s)}`).join('; ') : 'Not served in this house’s hours'; };
const doorPolicy = () => (S.pro && S.pro.door === 'members') ? 'members' : 'open';
const levelOf = id => (S.pro.levels && S.pro.levels[id]) || (STAFF[id] ? STAFF[id].level : 'associate');
const can = what => !!S.user && CAN[what].includes(levelOf(S.user));
/* Pay is transparent by design. Labor dollars and pay by role are shown to every seat, or, where the house chooses, to the whole team.
   What one person earned (their gratuity) stays with the payroll seats. */
const PAY_VIEW = { seats: ['admin', 'gm', 'manager'], team: ['admin', 'gm', 'manager', 'lead', 'associate'] };
const payView = () => (S.pro && PAY_VIEW[S.pro.payView]) ? S.pro.payView : 'seats';
const seesPay = () => !!S.user && PAY_VIEW[payView()].includes(levelOf(S.user));
const svcOfRoom = room => (S.pro.rooms && S.pro.rooms[room]) || 'alacarte';
const svcOf = ch => svcOfRoom(TABLES[ch.table].room);
/* the standard in force for a service type: the card, then whatever a GM or admin seat has changed */
function std(id) {
  const T = SVC[id] && SVC[id].beats ? SVC[id] : SVC.alacarte, ov = (S.pro.std && S.pro.std[T.id]) || {};
  return STEPS.map(b => { const [n, win, tip] = T.beats[b.id] || [b.n, b.win, b.tip]; return { ...b, n, tip: tip || '', win: b.win == null ? null : (ov[b.id] ?? win), base: win }; });
}
const stdWin = (svc, id) => std(svc).find(x => x.id === id).win;
/* A service type's journey: its points by phase. A table service runs the checkpoint, the host's welcome and the steps. */
function journeyOf(id) {
  const T = SVC[id], J = { before: [], door: [], exp: [], exit: [], after: [] }, pt = (n, when, who, tip) => ({ n, when, who, tip });
  if (T.beats) { J.door.push(pt(...CHECKPOINT)); J.exp.push(pt(...T.door)); std(id).forEach(x => J[['farewell', 'reset'].includes(x.id) ? 'exit' : 'exp'].push(pt(x.n, stepWindow(x), x.who, x.tip))); }
  else (T.run || []).forEach((r, i) => J[(RUN_PHASE[id] || [])[i] || 'exp'].push(pt(...r)));
  return J;
}
const journeyOk = id => { const J = journeyOf(id); return J.door.length > 0 && J.exp.length > 0 && J.exit.length > 0; };
/* The door checkpoint of a table: scanned, or greeted with the reservation confirmed, or a walk-in greeted. */
function checkpointOf(ch) {
  const r = ch.resId ? S.res.find(x => x.id === ch.resId) : null, g = ch.pid ? guestOf(ch.pid) : null, k = r && r.checkpoint;
  const k2 = ch.checkpoint || k, method = k2 ? k2.method : g && g.quid ? 'quid' : r ? 'greeted' : 'walkin';
  return { at: (k2 && k2.at) || (r && r.arrivedAt) || ch.opened, method, words: method === 'quid' ? 'QUID scanned, with a greeting' : method === 'greeted' ? 'Greeted, reservation confirmed' : method === 'named' ? 'Walk-in, host named at the door' : 'Walk-in, greeted at the door' };
}
/* Only the reservationist, or a guest with a QUID, takes part: noted for next time, or paying. */
const participates = (ch, g) => !!g && (g.pid === ch.pid || !!g.quid);
function payersOf(ch) {
  const out = [], seen = new Set(), add = (g, why) => { if (g && !seen.has(g.pid)) { seen.add(g.pid); out.push({ g, why }); } };
  if (ch.pid) add(guestOf(ch.pid), 'Reservationist');
  Object.values(ch.seatPid || {}).map(guestOf).filter(g => g && g.quid).forEach(g => add(g, 'QUID'));
  return out;
}
/* pre-shift: one flat list of everything that must be true before the doors open */
const preItems = svc => { const T = SVC[svc] || SVC.alacarte; return T.pre ? T.pre.flatMap(([sec, items], i) => items.map((n, j) => ({ k: `${i}.${j}`, sec, n }))) : PRE_GENERIC.map((n, j) => ({ k: `0.${j}`, sec: 'Before opening', n })); };
function preshiftFor(key) {
  S.preshift = S.preshift || {};
  return S.preshift[key] || (S.preshift[key] = { svc: svcOfRoom('dining'), ticks: {}, approved: null });
}
const preCount = key => { const p = preshiftFor(key), it = preItems(p.svc); return [it.filter(x => p.ticks[x.k]).length, it.length]; };
/* what the floor already records that payroll needs: tonight, by person */
function payrollRows() {
  const key = todayKey(), n = now();
  return Object.entries(STAFF).map(([id, s]) => {
    const start = S.ledger.filter(e => e.event_type === 'session.started' && e.actor_id === s.pid && dayKey(Date.parse(e.occurred_at)) === key).map(e => Date.parse(e.occurred_at)).sort((a, b) => a - b)[0] || null;
    const closed = S.checks.filter(c => c.server === id && c.status === 'closed' && dayKey(c.closed) === key);
    return { id, name: s.name, level: levelOf(id), start, hours: start ? (n - start) / 3600000 : null, checks: closed.length, covers: sum(closed, c => c.guests), tips: sum(closed, c => totals(c).tips) };
  });
}

const lastClosed = t => S.checks.filter(c => c.table === t && c.status === 'closed').sort((a, b) => b.closed - a.closed)[0] || null;
/* asking for the check a second time halves what was left of its window at that moment */
const checkDue = (ch, win) => { const due = ch.asked + win, t = ch.askedTwice; return t && t.at < due ? t.at + (due - t.at) / 2 : due; };
function stepInfo(ch) {
  const sentC = c => { const t = ch.items.filter(l => l.sent && l.course === c).map(l => l.sent); return t.length ? Math.min(...t) : null; };
  const s0 = sentC(0), s1 = sentC(1), s2 = sentC(2), s3 = sentC(3);
  const food = [s1, s2, s3].filter(Boolean), firstFood = food.length ? Math.min(...food) : null;
  const all = [s0, ...food].filter(Boolean), firstSent = all.length ? Math.min(...all) : null;
  const m = ch.steps || {}, at = id => m[id] ? m[id].at : null, M = MIN, closed = ch.status === 'closed';
  const L = std(svcOf(ch)), W = Object.fromEntries(L.map(x => [x.id, (x.win || 0) * M]));
  const prevClear = s2 ? at('clear2') : s1 ? at('clear1') : null;
  const presented = ch.printedAt || (ch.payments.length ? ch.payments[0].at : null) || (closed ? ch.closed : null);
  /* id: [applies, anchor satisfied, due, evidence time] */
  const D = {
    greet: [1, 1, ch.opened + W.greet, firstSent],
    drinks: [!!s0 || !firstFood, 1, ch.opened + W.drinks, s0],
    pour: [!!s0, !!s0, s0 + W.pour, null],
    order: [1, 1, ch.opened + W.order, firstFood],
    first: [!!s1, !!s1, s1 + W.first, null],
    back1: [!!s1, !!at('first'), at('first') + W.back1, null],
    clear1: [!!s1, !!at('first'), at('first') + W.clear1, null],
    main: [!!s2, !!s2 && (!s1 || !!at('clear1')), Math.max(s2 + W.main, s1 ? at('clear1') + 6 * M : 0), null],
    back2: [!!s2, !!at('main'), at('main') + W.back2, null],
    clear2: [!!s2, !!at('main'), at('main') + W.clear2, null],
    sweet: [!!(s1 || s2), !!prevClear, prevClear + W.sweet, s3],
    dessert: [!!s3, !!s3 && (!(s1 || s2) || !!prevClear), Math.max(s3 + W.dessert, prevClear ? prevClear + 5 * M : 0), null],
    check: [1, !!ch.asked, ch.asked ? checkDue(ch, W.check) : null, presented],
    pay: [1, !!presented, presented + W.pay, closed ? ch.closed : null],
    farewell: [1, closed, null, null],
    reset: [1, !!at('farewell'), at('farewell') + W.reset, null],
  };
  const lastMarked = Math.max(-1, ...L.map((st, i) => m[st.id] ? i : -1));
  return L.map((st, i) => {
    const [applies, ready, due, ev] = D[st.id], rec = m[st.id];
    if (rec) return { ...st, state: 'done', at: rec.at, late: rec.late || 0, by: rec.by };
    if (ev) return { ...st, state: 'done', at: ev, late: due ? Math.max(0, Math.round((ev - due) / MIN)) : 0, auto: true };
    if (!applies) return { ...st, state: 'skip' };
    if (i < lastMarked || (closed && i < 13)) return { ...st, state: 'blank' };
    if (ready) return { ...st, state: 'pending', due };
    return { ...st, state: 'later' };
  });
}
const dueState = (due, n) => due == null ? ['At their pace', ''] : due - n > 2 * MIN ? ['On pace', 'sage'] : due >= n ? ['Due', 'amber'] : [`Behind ${fmtDur((n - due) / MIN)}`, 'coral'];
/* The one thing this table needs next: a promise owed, a quiet to protect, or the next step.
   Anything a guest had to ask for twice goes first, whatever else is due sooner, and is never read as on pace. */
function nextUp(ch) {
  const n = now(), open = ch.status === 'open';
  const stateOf = (due, twice) => { const s = dueState(due, n); return twice && s[1] === 'sage' ? ['Due', 'amber'] : s; };
  const owed = open ? (ch.promises || []).filter(p => !p.done).sort((a, b) => !!b.twice - !!a.twice || a.due - b.due)[0] : null;
  const again = open && ch.askedTwice && !(owed && owed.twice) ? stepInfo(ch).find(x => x.id === 'check' && x.state === 'pending') : null;
  if (again) { const [state, tone] = stateOf(again.due, true); return { kind: 'step', id: 'check', twice: true, label: 'Asked twice: the check', due: again.due, state, tone, act: ['tCheck', 'Check'] }; }
  if (owed) { const [state, tone] = stateOf(owed.due, owed.twice); return { kind: 'promise', pid: owed.id, twice: !!owed.twice, label: `${owed.twice ? 'Asked twice' : 'Owed'}: ${PROMISES[owed.kind][0].toLowerCase()}`, due: owed.due, state, tone, act: ['promiseKept', 'Kept'] }; }
  if (open && ch.hold) {
    if (ch.hold.until == null || n < ch.hold.until) return { kind: 'hold', label: ch.hold.until ? `Give space until ${fmtTime(ch.hold.until)}` : 'Give space until they signal', due: ch.hold.until, state: 'Quiet', tone: 'signal', act: ['holdEnd', 'End'] };
    const [state, tone] = dueState(ch.hold.until + 90000, n);
    return { kind: 'return', label: 'Return, as agreed', due: ch.hold.until + 90000, state, tone, act: ['holdEnd', 'Returned'] };
  }
  const pend = stepInfo(ch).filter(x => x.state === 'pending').sort((a, b) => (a.due == null) - (b.due == null) || a.due - b.due)[0];
  if (!pend) return { kind: 'idle', label: 'Present the check when asked', due: null, state: 'At their pace', tone: '', act: null };
  const [state, tone] = dueState(pend.due, n);
  const act = pend.id === 'farewell' ? ['tableLeft', 'They left'] : pend.id === 'reset' ? ['tableReady', 'Ready'] : pend.go === 'order' ? ['openCheck', 'Order'] : pend.go === 'check' ? ['tCheck', pend.id === 'pay' ? 'Pay' : 'Check'] : ['stepDone', 'Done'];
  return { kind: 'step', id: pend.id, label: pend.n, due: pend.due, state, tone, act };
}
const needsYou = up => ['amber', 'coral'].includes(up.tone);
/* every table with something to do, soonest first: seated, paid and lingering, waiting on a reset */
function paceRows(mine) {
  const rows = [], mineT = t => TABLES[t].server === S.user;
  S.checks.filter(c => c.status === 'open' && (!mine || isMine(c))).forEach(c => rows.push({ t: c.table, ch: c, up: nextUp(c) }));
  Object.keys(S.linger).filter(t => !mine || mineT(t)).forEach(t => { const c = checkById(S.linger[t].id); if (c) rows.push({ t, ch: c, up: nextUp(c) }); });
  Object.keys(S.dirty).filter(t => !mine || mineT(t)).forEach(t => {
    const c = lastClosed(t), due = S.dirty[t] + stdWin(svcOfRoom(TABLES[t].room), 'reset') * MIN, [state, tone] = dueState(due, now());
    rows.push({ t, ch: c, up: { kind: 'step', id: 'reset', label: 'Reset the table', due, state, tone, act: ['tableReady', 'Ready'] } });
  });
  return rows.sort((a, b) => !!b.up.twice - !!a.up.twice || (a.up.due == null) - (b.up.due == null) || a.up.due - b.up.due);
}
const stepWindow = st => st.win == null ? 'Their pace' : `${st.win} min from ${st.from}`;

/* ---------- asked twice, the collision forecast, sold out ----------
   None of this has its own store. Asked twice lives on the promise (or the check), sold out and hand-off requests
   are the night's state on S, added when first used, and a next-time wish is a line in the guest's venue notes.   */
/* tonight's asked-twice moments, read from the record. One that was undone does not count. */
function askedTwiceTonight() {
  const rev = reversedSet(), k = todayKey();
  return S.ledger.filter(e => e.event_type === 'promise.repeated' && !rev.has(e.event_id) && dayKey(Date.parse(e.occurred_at)) === k).length;
}
/* Two of your tables that will each need you inside the same two minutes: the soonest such pair, or null.
   It reads the clock the pace view reads, nextUp(ch).due, and looks ten minutes ahead. What is already due is not a forecast. */
const COLLIDE_MS = 2 * MIN, AHEAD_MS = 10 * MIN;
function collision() {
  const n = now(), rows = paceRows(true).filter(r => r.up.due != null && r.up.due > n && r.up.due - n <= AHEAD_MS).sort((a, b) => a.up.due - b.up.due);
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1], b = rows[i];
    if (a.t !== b.t && b.up.due - a.up.due <= COLLIDE_MS) return { tables: [a.t, b.t], at: a.up.due, until: b.up.due };
  }
  return null;
}
/* who a table belongs to right now: the server on its open check, or the section it sits in */
const tableServer = t => { const c = openFor(t); return c ? c.server : TABLES[t].server; };
/* a hand-off request stays open until one of its tables changes hands, or its moment has passed */
const handoffs = () => { const n = now(); return (S.handoffs || []).filter(r => n <= r.until + COLLIDE_MS && r.tables.every(t => TABLES[t] && tableServer(t) === r.by)); };
const handoffFor = c => handoffs().find(r => r.by === S.user && c.tables.every(t => r.tables.includes(t))) || null;
/* an item the kitchen has run out of tonight: { at, by }, or null */
const isSoldOut = iid => (S.soldOut && S.soldOut[iid]) || null;
const soldOutItems = () => Object.keys(S.soldOut || {}).filter(k => ITEMS[k]).map(k => ITEMS[k]);
/* who an order line is for: the guest attached to that seat, or the party's own guest for the shared line */
const seatGuest = (ch, seat) => { const pid = seat ? ch.seatPid && ch.seatPid[seat] : ch.pid; return (pid && guestOf(pid)) || null; };
const wantedNote = (iid, at) => `Wanted the ${ITEMS[iid].n} on ${fmtDM(at)}, sold out.`;

/* slots tonight that take more covers than the kitchen's pace */
const overPace = dayMs => pacing(dayMs).filter(p => p.covers > S.settings.pace);

/* ---------- LILLI: answers read straight from tonight's book. No model is called. ---------- */
const ASK = {
  next: { q: 'Who is next', a() {
    const n = now(), out = [];
    S.res.filter(r => r.status === 'arrived').sort((a, b) => a.arrivedAt - b.arrivedAt).forEach(r => out.push([`${guestName(r.pid)}, party of ${r.party}`, `At the door ${fmtDur((n - r.arrivedAt) / MIN)}${r.table ? ' · table ' + r.table : ''}`, 'OBSERVED']));
    S.wait.filter(w => ['waiting', 'notified'].includes(w.status)).sort((a, b) => a.joined - b.joined).forEach(w => out.push([`${guestName(w.pid)}, party of ${w.party}`, `Waiting ${fmtDur((n - w.joined) / MIN)} of ${w.quote} quoted`, 'OBSERVED']));
    S.res.filter(r => UPCOMING.includes(r.status) && dayKey(r.at) === todayKey() && r.at > n && r.at - n < 45 * MIN).sort((a, b) => a.at - b.at).forEach(r => out.push([`${guestName(r.pid)}, party of ${r.party}`, `Booked ${fmtTime(r.at)}${r.table ? ' · table ' + r.table : ' · no table yet'}`, 'COMMITTED']));
    return out.length ? out.slice(0, 6) : [['No one', 'Nobody at the door, and nothing booked in the next 45 minutes', 'OBSERVED']];
  } },
  wait: { q: 'How long is the wait', a: () => [2, 4, 6].map(p => { const m = quoteWait(p); return [m ? `${m} minutes for ${p}` : `A table for ${p} is free now`, 'From open checks, resets and the next bookings', m ? 'FORECAST' : 'OBSERVED']; }) },
  late: { q: 'Who is late', a() {
    const n = now(), l = S.res.filter(isLate).sort((a, b) => a.at - b.at);
    return l.length ? l.map(r => [`${guestName(r.pid)}, party of ${r.party}`, `Booked ${fmtTime(r.at)} · ${fmtDur((n - r.at) / MIN)} late${r.table ? ' · holding table ' + r.table : ''}`, 'OBSERVED']) : [['No one', 'Every booking so far has arrived', 'OBSERVED']];
  } },
  allergy: { q: 'Any allergies on the floor', a() {
    const out = [];
    S.checks.filter(c => c.status === 'open').forEach(c => {
      const pids = new Set(Object.values(c.seatPid || {})); if (c.pid) pids.add(c.pid);
      pids.forEach(pid => { const g = guestOf(pid); if (!g) return; const st = allergyState(g);
        if (st === 'some') out.push([`Table ${c.table} · ${g.allergies.join(', ').toLowerCase()}`, `${g.name} · stated by ${g.asked ? g.asked.by : 'the guest'}`, 'OBSERVED']); });
    });
    const blank = S.checks.filter(c => c.status === 'open' && !Object.values(c.seatPid || {}).some(pid => { const g = guestOf(pid); return g && ['some', 'none'].includes(allergyState(g)); })).length;
    if (blank) out.push([`${plural(blank, 'table')} not asked`, 'Blank is not the same as none', 'OBSERVED']);
    return out.length ? out : [['None stated', 'Every seated guest has been asked', 'OBSERVED']];
  } },
  pace: { q: 'Where is the night tight', a() {
    const o = overPace(now()), n = now(), up = o.filter(p => p.at + 15 * MIN > n);
    return up.length ? up.map(p => [`${fmtTime(p.at)} · ${p.covers} covers`, `Over the pace of ${S.settings.pace} per 15 minutes`, 'COMMITTED']) : [['Nowhere', `No slot ahead is over ${S.settings.pace} covers`, 'COMMITTED']];
  } },
};
