/* ==========================================================================
   F&BI COMMAND: the model. Every figure on every screen comes from here, and every one is worked from what the
   point of sale, the banquet system and the time clock have sent so far, plus eight weeks of history and last year.
   Nothing reads ahead of the clock.

   The forecast close: where the outlet has got to (A) against where a usual day has got to by now (U) is its pace,
   p = A / U. The rest of the usual day is run at half the gap: rest = (usual day − U) × (1 + (p − 1) / 2). The range
   is the rest of the day's own spread over eight weeks, at 80 of every 100, widened by how far the pace runs from a
   usual day. The building's range adds the outlets' as independent spreads.
   ========================================================================== */

const HR = 3600000;
const clockH = () => (now() - S.day0) / HR;                       // the service day in hours: 13.5 is 1:30 PM, 25 is 1 AM
const atH = h => S.day0 + h * HR;
const hm = h => fmtTime(atH(h));
const SLOTS = [...Array(48)].map((_, i) => 5 + i / 2);             // half hours, 5 AM to 5 AM
const frac = (h, t) => Math.max(0, Math.min(1, t - h));
const r10 = x => Math.round(x / 10) * 10;
const sgn = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
const onBud = n => n ? `${sgn(n)} on budget` : 'level with budget';
const people = n => n === 1 ? 'one person' : `${n} people`;
const isOpen = (o, t) => t >= OUTLETS[o].open[0] && t < OUTLETS[o].open[1];

/* one cache for the minute and the record as it stands */
let MEMO = { k: '' };
function memo(name, fn) {
  const k = `${S.clock.real0}:${S.rev || 0}:${S.ledger.length}:${Math.floor(now() / MIN)}`;
  if (MEMO.k !== k) MEMO = { k };
  return name in MEMO ? MEMO[name] : (MEMO[name] = fn());
}

/* ---------- what the systems have sent: the point of sale each hour, the banquet system as each event is served,
   the time clock as each break is taken. Written to the ledger as the clock passes them. ---------- */
const breakAt = m => m.start + 3.6 + (TEAM.indexOf(m) % 5) * 0.2;
const CLOCK_SKIPS = ['Kofi A.', 'Jules B.', 'Zoe C.'];
function catchUp() {
  const t = clockH(), evs = [];
  for (const [id, o] of Object.entries(OUTLETS)) {
    if (o.events) { EVENTS.filter(e => e.at <= t && !S.served[e.id]).forEach(e => { S.served[e.id] = true; evs.push(['event.served', atH(e.at), { place: `plc_tower.${id}`, thing: e.id, payload: { guests: e.guests, revenue: e.guests * e.pp, floor: e.floor } }]); }); continue; }
    Object.keys(S.day[id].hours).map(Number).filter(h => h + 1 <= t && h > (S.closed[id] ?? -1)).forEach(h => {
      evs.push(['sales.closed', atH(h + 1), { place: `plc_tower.${id}`, payload: { hour: h, sales: S.day[id].hours[h], transactions: S.day[id].txn[h] } }]);
      S.closed[id] = h;
    });
  }
  TEAM.forEach(m => { if (m.end - m.start >= BREAK_SHIFT && !S.breaks[m.id] && !CLOCK_SKIPS.includes(m.name) && breakAt(m) <= t && breakAt(m) < m.end) { S.breaks[m.id] = atH(breakAt(m)); evs.push(['break.recorded', S.breaks[m.id], { actor: m.pid, place: `plc_tower.${m.outlet}`, thing: m.pid, payload: { source: 'time clock' } }]); } });
  if (!evs.length) return;
  evs.sort((a, b) => a[1] - b[1]).forEach(([type, at, o]) => emit(type, { ...o, at }));
  S.rev = (S.rev || 0) + 1; save();
}

/* ---------- sales ---------- */
const hoursOf = o => [...new Set([...Object.keys(S.hist[o][0].hours), ...Object.keys(S.day[o].hours), ...Object.keys(S.ly[o].hours)])].map(Number).sort((a, b) => a - b);
const usualH = (o, h) => sum(S.hist[o], w => w.hours[h] || 0) / S.hist[o].length;
const usualTxnH = (o, h) => sum(S.hist[o], w => w.txn[h] || 0) / S.hist[o].length;
const usualDay = o => sum(hoursOf(o), h => usualH(o, h));
const usualTo = (o, t) => sum(hoursOf(o), h => usualH(o, h) * frac(h, t));
const lyTo = (o, t) => sum(hoursOf(o), h => (S.ly[o].hours[h] || 0) * frac(h, t));
const lyTxnTo = (o, t) => sum(hoursOf(o), h => (S.ly[o].txn[h] || 0) * frac(h, t));
/* the conference center: an event's revenue lands when it is served */
const servedTo = t => EVENTS.filter(e => e.at <= t);
function salesTo(o, t) {
  if (OUTLETS[o].events) return sum(servedTo(t), e => e.guests * e.pp);
  return sum(hoursOf(o), h => (S.day[o].hours[h] || 0) * frac(h, t));
}
function txnTo(o, t) {
  if (OUTLETS[o].events) return sum(servedTo(t), e => e.guests);
  return sum(hoursOf(o), h => (S.day[o].txn[h] || 0) * frac(h, t));
}

/* an outlet's day as the command center sees it now */
function outletDay(o) { return memo('od:' + o, () => {
  const O = OUTLETS[o], t = clockH(), F0 = usualDay(o), U = usualTo(o, t), A = salesTo(o, t), budget = S.budget[o];
  const x = { o, n: O.n, t, F0, U, A, budget, budTo: budget * (F0 ? U / F0 : 0), lyTo: lyTo(o, t), lyDay: sum(hoursOf(o), h => S.ly[o].hours[h] || 0), txnA: txnTo(o, t), txnU: sum(hoursOf(o), h => usualTxnH(o, h) * frac(h, t)) };
  x.lyTxnTo = lyTxnTo(o, t);
  if (O.events) {
    x.close = sum(EVENTS, e => e.guests * e.pp); x.rest = x.close - A; x.hw = 0; x.p = 1; x.adj = 1; x.conf = 'Committed'; x.tag = 'COMMITTED';
    x.events = EVENTS.map(e => ({ ...e, served: e.at <= t }));
  } else {
    x.p = U > F0 * 0.03 ? A / U : 1;
    x.adj = 1 + (x.p - 1) / 2;
    x.rest = (F0 - U) * x.adj; x.close = A + x.rest;
    const rem = S.hist[o].map(w => sum(Object.keys(w.hours).map(Number), h => w.hours[h] * (1 - frac(h, t)))), m = sum(rem, v => v) / rem.length;
    const sd = Math.sqrt(sum(rem, v => (v - m) ** 2) / rem.length), sdRel = m > 0 ? sd / m : 0;
    x.hw = x.rest * (1.28 * sdRel + Math.abs(x.p - 1) / 2);
    const rel = x.close ? x.hw / x.close : 0;
    x.conf = rel <= 0.04 ? 'High' : rel <= 0.09 ? 'Medium' : 'Low'; x.tag = x.rest > 0 ? 'FORECAST' : 'OBSERVED';
  }
  x.check = x.txnA ? x.A / x.txnA : 0; x.usualCheck = x.txnU ? x.U / x.txnU : 0;
  x.vsBud = Math.round((x.close - budget) / budget * 100);
  x.vsBudTo = x.budTo ? Math.round((A - x.budTo) / x.budTo * 100) : 0;
  x.vsLy = x.lyTo ? Math.round((A - x.lyTo) / x.lyTo * 100) : 0;
  x.vsLyDay = x.lyDay ? Math.round((x.close - x.lyDay) / x.lyDay * 100) : 0;
  const L = laborOf(o);
  x.labor = L; x.laborPct = x.close ? L.day / x.close * 100 : 0; x.laborOver = x.laborPct - O.target;
  x.state = t < O.open[0] ? 'before' : t >= O.open[1] ? 'after' : 'open';
  let s = x.vsBud >= -2 ? 0 : x.vsBud >= -6 ? 1 : 2;
  if (x.laborOver >= 3) s = Math.max(s, 1);
  x.status = s;
  return x;
}); }
const STATUS = [['On track', 'sage'], ['Watch', 'amber'], ['At risk', 'coral']];
const statusPill = x => pill(STATUS[x.status][0], STATUS[x.status][1]);

/* an hour's sales: what has come in, then the rest of the usual hour at the outlet's pace */
function hourFc(o, h) {
  const x = outletDay(o), t = x.t;
  if (OUTLETS[o].events) return { a: sum(EVENTS.filter(e => Math.floor(e.at) === h && e.at <= t), e => e.guests * e.pp), f: sum(EVENTS.filter(e => Math.floor(e.at) === h && e.at > t), e => e.guests * e.pp) };
  const a = (S.day[o].hours[h] || 0) * frac(h, t);
  return { a, f: usualH(o, h) * (1 - frac(h, t)) * x.adj };
}
function txnFc(o, h) {
  const x = outletDay(o), t = x.t;
  return (S.day[o].txn[h] || 0) * frac(h, t) + usualTxnH(o, h) * (1 - frac(h, t)) * x.adj;
}

function building() { return memo('bld', () => {
  const xs = OUTLET_IDS.map(outletDay), b = { xs };
  ['A', 'U', 'F0', 'budget', 'budTo', 'lyTo', 'lyDay', 'close', 'rest', 'txnA', 'lyTxnTo'].forEach(k => b[k] = sum(xs, x => x[k]));
  b.hw = Math.sqrt(sum(xs, x => x.hw ** 2));
  const rel = b.close ? b.hw / b.close : 0;
  b.conf = rel <= 0.04 ? 'High' : rel <= 0.09 ? 'Medium' : 'Low';
  b.vsBud = Math.round((b.close - b.budget) / b.budget * 100);
  b.vsBudTo = b.budTo ? Math.round((b.A - b.budTo) / b.budTo * 100) : 0;
  b.vsLy = b.lyTo ? Math.round((b.A - b.lyTo) / b.lyTo * 100) : 0;
  b.vsLyDay = Math.round((b.close - b.lyDay) / b.lyDay * 100);
  b.laborSoFar = sum(xs, x => x.labor.soFar); b.laborDay = sum(xs, x => x.labor.day); b.hoursSoFar = sum(xs, x => x.labor.hoursSoFar);
  b.laborPct = b.close ? b.laborDay / b.close * 100 : 0; b.laborPctSoFar = b.A ? b.laborSoFar / b.A * 100 : 0;
  b.target = sum(xs, x => OUTLETS[x.o].target * x.budget) / b.budget;
  b.splh = b.hoursSoFar ? b.A / b.hoursSoFar : 0;
  return b;
}); }

/* the dayparts: done, under way, or ahead, with last year beside each */
function daypart(o, a, b) {
  const t = clockH(), hs = hoursOf(o).filter(h => h >= a && h < b);
  let A = 0, Fr = 0; hs.forEach(h => { const f = hourFc(o, h); A += f.a; Fr += f.f; });
  return { a, b, A, fc: A + Fr, ly: sum(hs, h => S.ly[o].hours[h] || 0), budget: S.budget[o] * (usualDay(o) ? sum(hs, h => usualH(o, h)) / usualDay(o) : 0), state: t >= b ? 'done' : t >= a ? 'now' : 'ahead' };
}
function dayparts(o) {
  const ids = o ? [o] : OUTLET_IDS;
  return DAYPARTS.map(([k, n, a, b]) => { const ps = ids.map(id => daypart(id, a, b)); return { k, n, a, b, A: sum(ps, p => p.A), fc: sum(ps, p => p.fc), ly: sum(ps, p => p.ly), budget: sum(ps, p => p.budget), state: ps[0].state }; }).filter(d => d.fc > 0 || d.ly > 0);
}

/* ---------- labor ---------- */
const paidH = m => (m.end - m.start) - (m.end - m.start >= BREAK_SHIFT ? 0.5 : 0);
const rate = m => ROLES[m.role][1];
const onAt = (m, s) => s >= m.start && s + 0.5 <= m.end;
const liveMoves = () => S.moves.filter(x => !x.undone);
const locAt = (m, s, moves) => { const mv = moves.find(x => x.mid === m.id && s >= x.start && s < x.end); return mv ? mv.to : m.outlet; };
function minAt(o, s) {
  const O = OUTLETS[o];
  if (O.minBy) { const r = O.minBy.find(([a, b]) => s >= a && s < b); return r ? r[2] : O.min || 0; }
  return O.min || 0;
}
/* who is on, by half hour and outlet, and how many of them are certified */
function schedule(moves) {
  const n = {}, cert = {};
  OUTLET_IDS.forEach(o => { n[o] = SLOTS.map(() => 0); cert[o] = SLOTS.map(() => 0); });
  TEAM.forEach(m => SLOTS.forEach((s, i) => { if (!onAt(m, s)) return; const o = locAt(m, s, moves); n[o][i]++; if (m.prof === 'Certified') cert[o][i]++; }));
  return { n, cert };
}
const sched = () => memo('sched', () => schedule(liveMoves()));
/* what the outlet needs at a half hour: its floor, or the forecast transactions over what one labor hour serves.
   Outside its open hours an outlet's crew is preparing or closing, and is not counted against a need. */
function need(o, s) {
  const O = OUTLETS[o];
  if (!isOpen(o, s)) return null;
  if (O.events) return Math.max(1, sum(EVENTS.filter(e => s >= e.at - 1 && s < e.end + 0.5), e => Math.ceil(e.guests / GUESTS_PER_ATTENDANT)));
  return Math.max(minAt(o, s), Math.round(txnFc(o, Math.floor(s)) / O.tplh));
}
const needs = () => memo('needs', () => Object.fromEntries(OUTLET_IDS.map(o => [o, SLOTS.map(s => need(o, s))])));
/* labor cost: paid hours at each role's rate, wherever the person was working */
function laborOf(o) { return memo('lab:' + o, () => {
  const t = clockH(), moves = liveMoves();
  let soFar = 0, day = 0, hoursSoFar = 0, hoursDay = 0;
  TEAM.forEach(m => { const pf = paidH(m) / (m.end - m.start); SLOTS.forEach(s => { if (!onAt(m, s) || locAt(m, s, moves) !== o) return;
    const done = Math.max(0, Math.min(0.5, t - s)); day += 0.5 * pf * rate(m); hoursDay += 0.5 * pf; soFar += done * pf * rate(m); hoursSoFar += done * pf; }); });
  return { soFar, day, hoursSoFar, hoursDay };
}); }
/* now, and the half hours still ahead today */
const slotNow = () => Math.max(0, Math.min(47, Math.floor((clockH() - 5) * 2)));
const nextSlot = () => Math.max(0, Math.ceil((clockH() - 5) * 2 - 1e-9));
function staffNow(o) { const i = slotNow(), sc = sched(), nd = needs()[o][i]; return { on: sc.n[o][i], need: nd, open: nd != null }; }

/* moves the command center would make: someone trained at both outlets, from one with a person to spare to one a
   person short, for an hour or more, never leaving either without a certified member when it had one */
function proposals() { return memo('props', () => {
  const moves = liveMoves().slice(), out = [], from = nextSlot(), nd = needs(), cand = TEAM.filter(m => m.role !== 'lead' && m.prof !== 'Training');
  for (let pass = 0; pass < 8; pass++) {
    const sc = schedule(moves);
    let best = null;
    OUTLET_IDS.forEach(o => { for (let i = from; i < 48; i++) {
      const short = nd[o][i] != null && nd[o][i] - sc.n[o][i] >= 1;
      if (!short || (i > from && nd[o][i - 1] != null && nd[o][i - 1] - sc.n[o][i - 1] >= 1)) continue;
      cand.forEach(m => {
        if (m.outlet === o || !m.quals.includes(o) || moves.some(x => x.mid === m.id)) return;
        let j = i;
        while (j < 48) {
          const s = SLOTS[j], src = locAt(m, s, moves), ns = nd[src][j];
          if (!onAt(m, s) || src !== m.outlet || nd[o][j] == null || nd[o][j] - sc.n[o][j] < 1 || ns == null || sc.n[src][j] - ns < 1) break;
          if (m.prof === 'Certified' && sc.cert[src][j] <= 1) break;
          j++;
        }
        const len = (j - i) / 2;
        if (len >= 1 && (!best || len > best.end - best.start || (len === best.end - best.start && SLOTS[i] < best.start))) best = { mid: m.id, from: m.outlet, to: o, start: SLOTS[i], end: SLOTS[i] + len };
      });
    } });
    if (!best) break;
    moves.push(best); out.push(best);
  }
  return out;
}); }
/* the half hours ahead where an outlet is short, in runs */
function shortRuns(o, hours = 24) {
  const sc = sched(), nd = needs()[o], from = nextSlot(), runs = [];
  for (let i = from; i < 48 && SLOTS[i] < clockH() + hours; i++) {
    const g = nd[i] != null ? nd[i] - sc.n[o][i] : 0;
    if (g >= 1) { const r = runs[runs.length - 1]; if (r && r.end === SLOTS[i] && r.gap === g) r.end += 0.5; else runs.push({ o, start: SLOTS[i], end: SLOTS[i] + 0.5, gap: g }); }
  }
  return runs;
}
/* the half hours ahead where an outlet has more on than it needs: hours a manager could cut, and what they cost */
function spare(o) {
  const sc = sched(), nd = needs()[o], from = nextSlot();
  let h = 0; for (let i = from; i < 48; i++) if (nd[i] != null) h += Math.max(0, sc.n[o][i] - nd[i]) * 0.5;
  const avg = (r => r.n ? r.c / r.n : 0)(TEAM.filter(m => m.outlet === o).reduce((a, m) => ({ c: a.c + rate(m), n: a.n + 1 }), { c: 0, n: 0 }));
  return { h, cost: h * avg };
}

/* the week: hours worked, today's shift, and what is scheduled after it. Over 40 is overtime. */
const weekH = m => m.wk + paidH(m) + m.rest;
const otH = m => Math.max(0, weekH(m) - 40);
const overtime = () => TEAM.filter(m => otH(m) > 0).sort((a, b) => otH(b) - otH(a));
/* a meal break before the end of the fifth hour of a shift of six hours or more */
function breakState(m) {
  if (m.end - m.start < BREAK_SHIFT) return null;
  const t = clockH(), due = m.start + BREAK_BY;
  if (S.breaks[m.id]) return { st: 'taken', at: S.breaks[m.id], due };
  if (S.missed[m.id]) return { st: 'noted', at: S.missed[m.id].at, due };
  if (t < m.start) return { st: 'later', due };
  if (t >= m.end && t > due) return { st: 'missed', due };
  if (t > due) return { st: 'overdue', due };
  if (t > due - 0.5) return { st: 'soon', due };
  return { st: 'later', due };
}
const breaksOpen = () => TEAM.map(m => [m, breakState(m)]).filter(([, b]) => b && ['overdue', 'missed', 'soon'].includes(b.st));
const cardsDue = () => TEAM.filter(m => m.cert <= 30).sort((a, b) => a.cert - b.cert);
/* who could take an open shift: trained there, open to more hours, free then, and not pushed past 40 */
function shiftTakers(os) {
  const len = os.end - os.start, paid = len - (len >= BREAK_SHIFT ? 0.5 : 0);
  return TEAM.filter(m => m.quals.includes(os.outlet) && /extra|Part time/i.test(m.avail) && weekH(m) + paid <= 40 && (os.day !== 0 || m.end <= os.start || m.start >= os.end))
    .sort((a, b) => (b.role === os.role) - (a.role === os.role) || weekH(a) - weekH(b));
}
/* training: of everyone on today, how many work their role without supervision */
function training() {
  const by = {};
  TEAM.forEach(m => { const r = by[m.role] = by[m.role] || { role: m.role, n: 0, cert: 0, prof: 0, tr: 0 }; r.n++; r[m.prof === 'Certified' ? 'cert' : m.prof === 'Proficient' ? 'prof' : 'tr']++; });
  return Object.values(by).sort((a, b) => b.n - a.n);
}
/* the open half hours ahead with no certified member on */
function uncertified(o) { const sc = sched(), nd = needs()[o], from = nextSlot(); let h = 0; for (let i = from; i < 48; i++) if (nd[i] != null && sc.n[o][i] > 0 && sc.cert[o][i] === 0) h += 0.5; return h; }

/* ---------- the menu ----------
   Popular: four weeks' units at least 70 of every 100 of the outlet's average item. Profitable: a margin at or above
   the outlet's average margin, weighted by units. Hero is both, traffic driver popular only, hidden gem profitable
   only, cut candidate neither. Two signs of change come first: menu fatigue (popular, three weeks running down, and
   down 15 of every 100 in all) and rising star (up 15 of every 100 on the four weeks before, and not already a hero). */
const LABELS = {
  hero: ['Hero item', 'sage', 'Sells often and earns well. Protect it: keep it on, keep it consistent.'],
  traffic: ['Traffic driver', 'signal', 'Sells often, earns less on each. Look at its cost or its price before its place.'],
  gem: ['Hidden gem', '', 'Earns well, sells less. Give it a better place, a name on the board, or a sample.'],
  rising: ['Rising star', 'sage', 'Selling more each week. Check its par and its prep before it runs short.'],
  fatigue: ['Menu fatigue', 'amber', 'Popular, and falling three weeks running. Refresh it or rest it before guests move on.'],
  cut: ['Cut candidate', 'coral', 'Neither sells often nor earns well. A candidate to replace at the next menu.'],
};
const LABEL_ORDER = ['hero', 'rising', 'traffic', 'gem', 'fatigue', 'cut'];
function menu() { return memo('menu', () => {
  const out = {};
  Object.keys(ITEM_ROWS).forEach(o => {
    const its = ITEM_ROWS[o].map(r => ITEMS[r[0]]).map(it => { const w = S.weeks[it.id], u4 = sum(w.slice(4), x => x), p4 = sum(w.slice(0, 4), x => x);
      return { it, w, u4, p4, ch: Math.round((u4 / p4 - 1) * 100), cm: it.price - it.cost, cmOf: Math.round((it.price - it.cost) / it.price * 100) }; });
    const avgU = sum(its, x => x.u4) / its.length, avgCm = sum(its, x => x.cm * x.u4) / sum(its, x => x.u4);
    its.forEach(x => {
      x.avgU = avgU; x.avgCm = avgCm;
      x.popular = x.u4 >= 0.7 * avgU; x.profitable = x.cm >= avgCm;
      const w = x.w; x.falling = w[7] < w[6] && w[6] < w[5] && w[5] < w[4] && w[7] <= 0.85 * w[4];
      const quad = x.popular && x.profitable ? 'hero' : x.popular ? 'traffic' : x.profitable ? 'gem' : 'cut';
      x.label = x.popular && x.falling ? 'fatigue' : x.ch >= 15 && quad !== 'hero' ? 'rising' : quad;
      x.quad = quad;
      out[x.it.id] = x;
    });
  });
  return out;
}); }
/* grab and go: each item sells along its outlet's day. Sold so far against the par says whether it lasts. */
function shareTo(o, t) { const F0 = usualDay(o); return F0 ? usualTo(o, t) / F0 : 0; }
function gng() { return memo('gng', () => Object.values(ITEMS).filter(it => S.par[it.id]).map(it => {
  const o = it.outlet, t = clockH(), par = S.par[it.id], dem = S.demand[it.id], sh = shareTo(o, t);
  const sold = Math.min(par, Math.round(dem * sh));
  const x = { it, o, par, sold, left: par - sold, share: sh };
  const when = (rate, from) => { for (let h = from; h <= OUTLETS[o].open[1] + 1e-9; h += 1 / 12) if (Math.round(rate * shareTo(o, h)) >= par) return h; return null; };
  if (sold >= par) { x.out = true; x.at = when(dem, OUTLETS[o].open[0]) ?? t; x.proj = null; }
  else if (sh > 0.05) { x.proj = Math.round(sold / sh); x.at = x.proj > par ? when(sold / sh, t) : null; x.endLeft = Math.max(0, par - x.proj); }
  else { x.proj = null; x.at = null; }
  return x;
}).sort((a, b) => (a.at ?? 99) - (b.at ?? 99))); }

/* the market hall by station: units and sales so far, from each item's day */
function stations() { const t = clockH(), sh = shareTo('market', t);
  return Object.entries(STATIONS).map(([k, [n, ids]]) => { const units = sum(ids, id => Math.round(S.demand[id] * sh)); return { k, n, ids, units, sales: sum(ids, id => Math.round(S.demand[id] * sh) * ITEMS[id].price) }; }); }

/* ---------- what needs a person, from every rule above ---------- */
const SEV = { high: ['High', 'coral', 0], medium: ['Medium', 'amber', 1], low: ['Low', '', 2], opp: ['Opportunity', 'sage', 3] };
const ownerOf = o => (Object.entries(STAFF).find(([, s]) => s.level === 'manager' && s.outlets.includes(o)) || ['priya'])[0];
function alerts() { return memo('alerts', () => {
  const t = clockH(), out = [], add = x => out.push({ owner: ownerOf(x.outlet), tag: 'CALCULATED', ...x });
  OUTLET_IDS.forEach(o => {
    const x = outletDay(o), O = OUTLETS[o];
    /* revenue */
    if (x.vsBud <= -3 && !O.events) {
      const traffic = x.txnU ? Math.round((x.txnA / x.txnU - 1) * 100) : 0, chk = x.usualCheck ? Math.round((x.check / x.usualCheck - 1) * 100) : 0;
      const done = x.state === 'after';
      add({ id: 'rev:' + o, kind: 'Revenue', sev: x.vsBud <= -6 ? 'high' : 'medium', outlet: o, due: done ? O.open[0] + 24 : x.state === 'open' ? Math.min(O.open[1], t + 1) : O.open[1], tag: done ? 'OBSERVED' : 'FORECAST',
        title: done ? `${O.n} closed ${money0(r10(x.budget - x.close))} under budget` : `${O.n} heads for ${money0(r10(x.budget - x.close))} under budget`,
        why: done ? `Closed at ${money0(r10(x.close))} against ${money0(x.budget)}. Traffic ran ${sgn(traffic)} and the average check ${sgn(chk)} against a usual day, of every 100. Worth a look before tomorrow’s open.`
          : `Forecast close ${money0(r10(x.close))} against ${money0(x.budget)}. Since opening, traffic runs ${sgn(traffic)} and the average check ${sgn(chk)} against a usual day, of every 100.`,
        act: ['outletOpen', o] });
    }
    /* labor */
    if (x.laborOver >= 3) { const sp = spare(o);
      const done = x.state === 'after';
      add({ id: 'lab:' + o, kind: 'Labor', sev: x.laborOver >= 5 ? 'high' : 'medium', outlet: o, due: done ? O.open[0] + 24 : Math.min(O.open[1], Math.ceil(t * 2) / 2 + 0.5),
        title: `${O.n} labor ${done ? 'ran' : 'runs'} ${Math.round(x.laborPct)} of every 100 of sales, target ${O.target}`,
        why: done ? 'Sales came in under the forecast the schedule was written for. Tomorrow’s schedule can follow the new pace.' : sp.h >= 0.5 ? `${sp.h} hours scheduled after now are above what the forecast needs, about ${money0(r10(sp.cost))}. Early outs would bring it toward target.` : 'Sales are under the forecast the schedule was written for.',
        act: ['outletOpen', o] });
    }
    /* coverage in the next three hours */
    shortRuns(o, 3).forEach(r => { const mv = proposals().find(p => p.to === o && p.start < r.end && p.end > r.start);
      add({ id: `gap:${o}:${r.start}`, kind: 'Coverage', sev: r.gap >= 2 || r.start - t <= 1 ? 'high' : 'medium', outlet: o, due: r.start,
        title: `${O.n} is ${r.gap === 1 ? 'one' : numWord(r.gap)} short from ${hm(r.start)} to ${hm(r.end)}`,
        why: mv ? `${TM[mv.mid].name} could move from the ${OUTLETS[mv.from].n.toLowerCase()} for ${hm(mv.start)} to ${hm(mv.end)}. Trained at both, and the ${OUTLETS[mv.from].n.toLowerCase()} has one to spare then.` : `Forecast transactions need ${r.gap === 1 ? 'one more person' : numWord(r.gap) + ' more people'} than the schedule holds. Nobody trained here has time to spare.`,
        act: ['tab', 'labor'] }); });
  });
  /* stockouts */
  gng().filter(g => g.at != null && g.at < OUTLETS[g.o].open[1] && !g.out).forEach(g => add({ id: 'out:' + g.it.id, kind: 'Stockout', sev: g.at - t <= 2 ? 'high' : g.at - t <= 5 ? 'medium' : 'low', outlet: g.o, due: Math.max(t, g.at - 1), tag: 'FORECAST',
    title: `${g.it.n} at the ${OUTLETS[g.o].n.toLowerCase()} sells out about ${hm(g.at)}`,
    why: `${g.sold} of ${g.par} sold so far, running toward ${g.proj} today. Open until ${hm(OUTLETS[g.o].open[1])}.`, act: ['itemOpen', g.it.id] }));
  gng().filter(g => g.out && OUTLETS[g.o].open[1] - g.at >= 0.5).forEach(g => { const left = OUTLETS[g.o].open[1] - g.at, open = isOpen(g.o, t);
    add({ id: 'out:' + g.it.id, kind: 'Stockout', sev: open ? 'high' : 'medium', outlet: g.o, due: open ? t : OUTLETS[g.o].open[0] + 24, tag: 'OBSERVED',
      title: `${g.it.n} at the ${OUTLETS[g.o].n.toLowerCase()} sold out at ${hm(g.at)}`,
      why: `All ${g.par} sold, ${left >= 1.5 ? Math.round(left) + ' hours' : Math.round(left * 60) + ' minutes'} before close. ${open ? 'Guests asking now go without. ' : ''}Tomorrow’s par can carry the pace.`, act: ['itemOpen', g.it.id] }); });
  /* menu fatigue */
  Object.values(menu()).filter(x => x.label === 'fatigue').forEach(x => add({ id: 'fat:' + x.it.id, kind: 'Menu', sev: 'low', outlet: x.it.outlet, due: 17 + 24 * 7, tag: 'OBSERVED',
    title: `${x.it.n} at the ${OUTLETS[x.it.outlet].n.toLowerCase()}: three weeks down`,
    why: `${x.w[4]}, ${x.w[5]}, ${x.w[6]}, then ${x.w[7]} a week. Still one of its best sellers.`, act: ['itemOpen', x.it.id] }));
  /* overtime, by outlet */
  OUTLET_IDS.forEach(o => { const ms = overtime().filter(m => m.outlet === o); if (!ms.length) return;
    const h = sum(ms, otH);
    add({ id: 'ot:' + o, kind: 'Overtime', sev: h >= 6 ? 'medium' : 'low', outlet: o, due: 17,
      title: `${ms.length === 1 ? 'One person' : cap1(numWord(ms.length)) + ' people'} at the ${OUTLETS[o].n.toLowerCase()} ${ms.length === 1 ? 'heads' : 'head'} for overtime`,
      why: `${ms.map(m => `${m.name} ${weekH(m)} hours`).join(', ')}, as scheduled this week. ${h} hours over 40, about ${money0(r10(sum(ms, m => otH(m) * rate(m) * 0.5)))} in premium.`, act: ['tab', 'labor'] }); });
  /* breaks */
  breaksOpen().filter(([, b]) => b.st !== 'soon').forEach(([m, b]) => add({ id: 'brk:' + m.id, kind: 'Compliance', sev: b.st === 'missed' ? 'high' : 'medium', outlet: m.outlet, due: b.due, tag: 'NOT RECORDED',
    title: b.st === 'missed' ? `${m.name}: meal break missed` : `${m.name}: meal break overdue`,
    why: `${ROLES[m.role][0]} at the ${OUTLETS[m.outlet].n.toLowerCase()}, on from ${hm(m.start)}. A break was due by ${hm(b.due)} and the time clock has none.`, act: ['memberOpen', m.id] }));
  /* the best daypart against last year, still ahead or under way */
  const opp = OUTLET_IDS.filter(o => !OUTLETS[o].events).flatMap(o => DAYPARTS.map(([k, n, a, b]) => ({ o, k, n, ...daypart(o, a, b) }))).filter(d => d.state !== 'done' && d.ly >= 300 && d.fc >= d.ly * 1.15).sort((a, b) => b.fc / b.ly - a.fc / a.ly)[0];
  if (opp) add({ id: `opp:${opp.o}:${opp.k}`, kind: 'Opportunity', sev: 'opp', outlet: opp.o, due: opp.a > t ? opp.a : opp.b, tag: 'FORECAST',
    title: `${opp.n} at the ${OUTLETS[opp.o].n.toLowerCase()} runs ${Math.round((opp.fc / opp.ly - 1) * 100)} above last year, of every 100`,
    why: `Forecast ${money0(r10(opp.fc))} against ${money0(r10(opp.ly))} last year. A feature or a second fill here earns from guests who are already coming.`, act: ['outletOpen', opp.o] });
  return out.sort((a, b) => SEV[a.sev][2] - SEV[b.sev][2] || a.due - b.due);
}); }
const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);
const alertState = id => S.alerts[id] || null;
const openAlerts = () => alerts().filter(a => !(alertState(a.id) && alertState(a.id).st === 'done'));
const mineA = a => mineOutlet(a.outlet);
