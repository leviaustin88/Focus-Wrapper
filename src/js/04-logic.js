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
    if (o.now && openFor(t.id)) return;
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
    if (o.now && S.dirty[t.id]) { score -= 18; warn = warn || 'Needs a reset first'; }
    if (o.pref && o.pref.some(z => t.zones.includes(z))) { score += 12; why.push(SEATING_NAME[o.pref.find(z => t.zones.includes(z))] + ' as preferred'); }
    const load = serverCovers(t.server);
    score -= load * 1.200;
    why.push(`${firstName(STAFF[t.server].name)} · ${plural(load, 'cover')}`);
    out.push({ t, score, why, warn });
  });
  return out.sort((a, b) => b.score - a.score);
}

/* availability for every 15-minute slot of a day */
function slotInfo(dayMs, party, ignoreId) {
  const base = dayStart(dayMs), key = dayKey(dayMs), n = now(), out = [];
  const dayRes = S.res.filter(r => dayKey(r.at) === key && LIVE.includes(r.status) && r.id !== ignoreId);
  for (let m = SERVICE.open; m <= SERVICE.lastSeat; m += SERVICE.slot) {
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
function pacing(dayMs) {
  const base = dayStart(dayMs), list = resOn(dayKey(dayMs)).filter(r => !['cancelled', 'noshow'].includes(r.status)), out = [];
  for (let m = SERVICE.open; m <= SERVICE.lastSeat; m += SERVICE.slot) {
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
    } else if (S.dirty[t.id]) free = n + 4 * MIN;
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
    seatsFree: sum(TABLE_LIST.filter(t => !openFor(t.id) && !S.dirty[t.id]), t => t.cap), seats: sum(TABLE_LIST, t => t.cap),
  };
}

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
