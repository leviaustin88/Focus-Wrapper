/* ==========================================================================
   Staffing: a segment of TABLESIDE PRO. The pool, where people prefer to work, the experiences they bring,
   the network shared between houses, the matrix, and the openings.
   Every person here is made up. A record holds a first name, a last initial, roles, proficiency, availability
   and operational notes. Nothing else belongs in it.

   The schedule thinks like a catering office, not a solver:
   - roles are filled in order: captain, catering attendant, server, bartender, bar back, busser. Runners work AM or PM.
   - setup and breakdown add time to a catering attendant's day. They never add headcount.
   - the same group in the same room keeps the same people. Continuity comes before optimization.
   - overlap is allowed in the same room, an adjacent room, or the same client program. A captain may hold a floor.
   - every event has a captain. One captain may oversee several.
   - a day is one 8.5 hour shift. Training is shown, never a bar to working alone.

   The ratios are the operator's own, with the industry range and the operator's 2015 banquet model beside each.
   A seat may move one inside its range. Runners and stewards are counted by shift, from the busiest moment.

   Three ways a shift is filled, in this order: a manager places someone by hand, a person picks up an opening
   and a manager approves it, and the ratios fill what is left. Hand placements and pick-ups are pins the engine works around.
   ========================================================================== */
const ST_ROLES = ['Captain', 'Catering Attendant', 'Server', 'Bartender', 'Bar Back', 'Busser', 'Runner', 'Steward'], ST_EVENT_ROLES = ST_ROLES.slice(0, 6);
const ST_LEAD = { Captain: [60, 30], 'Catering Attendant': [120, 60], Server: [60, 30], Bartender: [30, 30], 'Bar Back': [45, 30], Busser: [30, 30] };   // minutes before start, after end
const ST_SHIFTS = [360, 420, 660, 840], ST_LEN = 510, ST_PAID = 8;                         // 6:00, 7:00, 11:00 and 2:00 starts, 8.5 hours with the break, 8 of them paid
const ST_STYLE = { coffee: 'Coffee service', buffet: 'Buffet', plated: 'Plated', reception: 'Passed reception' };
// One person per this many. `per` is the house number. lo to hi is how far a seat may move it: the industry range and its tighter band.
// `model` is what the operator's 2015 banquet model used for the same service.
const ST_RATIO = {
  plated: { n: 'Plated', who: 'server', of: 'guests', per: 12, lo: 8, hi: 12, step: 1, range: 'Industry 10 to 12. Fine dining 8 to 10.', model: 'Banquet model 10.', fbba: 'F&BBA 16 to 20, premium 10 to 12.' },
  buffet: { n: 'Buffet', who: 'catering attendant', of: 'guests', per: 20, lo: 20, hi: 25, step: 1, range: 'Industry 20 to 25.', model: 'Banquet model 15 at lunch, 18 at dinner.', fbba: 'F&BBA 25, premium 15.' },
  reception: { n: 'Passed reception', who: 'server', of: 'guests', per: 15, lo: 12, hi: 20, step: 1, range: 'Industry 15 to 20. Heavy flow 12 to 15.', model: 'Banquet model 25, or 15 with a buffet.', fbba: 'F&BBA 30 light, 15 heavy.' },
  coffee: { n: 'Coffee service', who: 'catering attendant', of: 'guests', per: 50, lo: 30, hi: 50, step: 5, src: 'model', range: 'Banquet model: simple 50, complicated 40, continental breakfast 30.' },
  bar: { n: 'Bar', who: 'bartender', of: 'guests', per: 50, lo: 35, hi: 50, step: 5, range: 'Industry 50. Cocktail program 35 to 40.', model: 'Banquet model 75 at a full bar.', fbba: 'F&BBA 50 beer and wine, 40 mixed, 30 craft.' },
  barback: { n: 'Behind the bar', who: 'bar back', of: 'bartenders', per: 2, lo: 1, hi: 2, step: 1, range: 'Industry 1 to 2. Needed at volume.' },
  captain: { n: 'Leading the floor', who: 'captain', of: 'service staff', per: 5, lo: 3, hi: 5, step: 1, range: 'House 4 to 5. Industry 3 to 5, or one per room.', fbba: 'F&BBA counts by guests: 1 per 80, premium 40.' },
  runner: { n: 'Running', who: 'runner', of: 'service staff', per: 3, lo: 2, hi: 3, step: 1, range: 'Industry 2 to 3.', fbba: 'F&BBA counts by guests: 1 per 30 to 40, premium 20.' },
  steward: { n: 'Stewarding', who: 'steward', of: 'guests', per: 100, lo: 75, hi: 100, step: 25, range: 'Industry 75 to 100. Fewer with china and rentals.' },
  action: { n: 'Action station', who: 'station', of: 'guests', per: 50, lo: 50, hi: 50, step: 0, range: 'One chef per station. One support at volume.' },
};
// Not in the house ratios. The plated busser follows the F&BBA standard. The other two are first drafts, shown as drafts.
const ST_DRAFT = { busserPlated: ['Plated', 'busser', 30, 'F&BBA standard: 30 at lunch, 25 at dinner. Premium 15 to 20.'], attendantReception: ['Passed reception', 'catering attendant', 100, ''], busserReception: ['Passed reception', 'busser', 50, ''] };
// The kitchen is not scheduled from this pool. These are the ranges the kitchen is asked against.
const ST_KITCHEN = [['Chef-attended station', 'Carving, or cooked to order', '1 chef per station'], ['Cooks, plated', 'Industry range. No house number yet.', '1 per 25 to 40'], ['Cooks, buffet', 'Industry range. No house number yet.', '1 per 40 to 75']];
// The operator's 2015 banquet model: guests per person on the floor, hours to set and clear, hours of function. No wages are carried over.
const ST_MODEL = [['Simple coffee service', 50, 1, 2], ['Complicated coffee service', 40, 1, 2], ['Continental breakfast', 30, 1.5, 2], ['American breakfast', 24, 1.5, 2, '17 on a split'], ['Lunch buffet', 15, 1.5, 2], ['Served lunch', 10, 1.5, 2],
  ['Dinner buffet', 18, 1.5, 3, '15 on a split'], ['Served dinner', 10, 1.5, 3], ['Dinner dance', 10, 1.5, 4], ['Reception with a buffet', 15, 1, 1], ['Reception with passing', 25, 1, 1], ['Reception, no food', 50, 1, 1], ['Full bar', 75, 2, 2]];
const ST_HALF = { AM: [360, 870], PM: [840, 1350] };
// Sample money, made up: an hourly rate by role, benefits on top, and a price per guest by service. Shown only to the seats that see payroll.
const ST_WAGE = { Captain: 34, 'Catering Attendant': 26, Server: 28, Bartender: 30, 'Bar Back': 24, Busser: 22, Runner: 22, Steward: 21 }, ST_BENEFITS = 0.28;
const ST_PRICE = { coffee: 18, buffet: 58, plated: 135, reception: 75 }, ST_BAR_PRICE = 45;
// The profit solver's sample assumptions, made up: what a sales dollar costs in food and in beverage, a cook's hourly rate,
// guests per cook by service, hours of prep before a function, and the goal the 2015 banquet model solved for.
const ST_COGS = { food: 0.30, bev: 0.22 }, ST_COOK = { wage: 27, prep: 3, per: { coffee: 0, buffet: 60, plated: 30, reception: 60 } }, ST_GOAL = 0.322;
const ST_ROOMS = { '2A': 2, '2B': 2, '3A': 3, Terrace: 3, '4A': 4 };
const ratioOf = k => (S.pro.ratios && S.pro.ratios[k]) || ST_RATIO[k].per;
// The sample program and pool, plus what a seat has added on this device.
const stPool = () => ST_POOL.concat(S.pro.pool || []), stEvents = () => ST_EVENTS.concat(S.pro.events || []);
const ST_ADJ = [['2A', '2B']];
const ST_EVENTS = [
  { id: 'e1', n: 'Working breakfast', group: 'Northfield', room: '2A', floor: 2, s: 480, e: 540, g: 24, style: 'buffet' },
  { id: 'e2', n: 'Coffee service', group: 'Wren', room: '2B', floor: 2, s: 570, e: 600, g: 16, style: 'coffee' },
  { id: 'e3', n: 'Lunch', group: 'Northfield', room: '2A', floor: 2, s: 720, e: 780, g: 24, style: 'buffet' },
  { id: 'e4', n: 'Board lunch', group: 'Harlow', room: '3A', floor: 3, s: 720, e: 840, g: 12, style: 'plated' },
  { id: 'e5', n: 'Coffee break', group: 'Northfield', room: '2A', floor: 2, s: 840, e: 870, g: 24, style: 'coffee' },
  { id: 'e6', n: 'Reception', group: 'Calder', room: 'Terrace', floor: 3, s: 1050, e: 1170, g: 80, style: 'reception', bar: 1, action: 1 },
  { id: 'e7', n: 'Dinner', group: 'Calder', room: '3A', floor: 3, s: 1170, e: 1290, g: 20, style: 'plated' },
];
const P = (id, n, roles, prof, avail, prefers, exp, home, note) => ({ id, n, roles, prof, avail, prefers, exp, home: home || 'house', note: note || '' });
const ST_POOL = [
  P('s1', 'Elena M.', ['Captain', 'Server'], 'Lead', 'AM', ['Level 2'], ['Conference service', 'Executive dining']),
  P('s2', 'Marcus T.', ['Captain', 'Bartender'], 'Lead', 'PM', ['Level 3'], ['Receptions', 'Wine service']),
  P('s3', 'Luis R.', ['Captain', 'Server'], 'Lead', 'Both', ['Level 3'], ['Plated service', 'Executive dining']),
  P('s4', 'Priya S.', ['Catering Attendant'], 'Proficient', 'AM', ['Level 2'], ['Meeting service', 'Coffee']),
  P('s5', 'Jonah K.', ['Catering Attendant', 'Server'], 'Training', 'AM', ['Level 2'], ['Meeting service'], '', 'Second month. Works rooms alone. Elena checks in.'),
  P('s6', 'Aisha B.', ['Catering Attendant'], 'Proficient', 'PM', ['Level 3'], ['Receptions', 'Meeting service']),
  P('s7', 'Hana O.', ['Server', 'Busser'], 'Proficient', 'AM', ['Level 3'], ['Plated service']),
  P('s8', 'Theo W.', ['Server'], 'Training', 'PM', [], ['Receptions']),
  P('s9', 'Camila D.', ['Server'], 'Proficient', 'PM', ['Level 3'], ['Receptions', 'Plated service']),
  P('s10', 'Owen P.', ['Bartender'], 'Proficient', 'PM', ['Level 3'], ['Cocktails', 'Wine service']),
  P('s11', 'Nia F.', ['Bartender', 'Bar Back'], 'Training', 'PM', [], ['Cocktails']),
  P('s12', 'Sam L.', ['Bar Back', 'Runner'], 'Proficient', 'PM', [], ['Receptions']),
  P('s13', 'Ivy C.', ['Busser', 'Runner'], 'Proficient', 'AM', ['Level 3'], ['Plated service']),
  P('s14', 'Dev A.', ['Busser'], 'Proficient', 'PM', ['Level 3'], ['Receptions']),
  P('s15', 'Rosa N.', ['Runner'], 'Proficient', 'AM', [], ['Conference service']),
  P('s16', 'Kai H.', ['Busser', 'Runner'], 'Proficient', 'PM', [], ['Receptions']),
  P('s17', 'Noel G.', ['Server'], 'Proficient', 'PM', ['Level 3'], ['Receptions', 'Wine service']),
  P('s18', 'Tessa Y.', ['Server'], 'Proficient', 'PM', [], ['Receptions']),
  P('s19', 'Bram E.', ['Runner'], 'Proficient', 'PM', [], ['Receptions']),
  P('s20', 'Gia U.', ['Runner'], 'Training', 'PM', [], [], '', 'First month. Learning the back corridors.'),
  P('s21', 'Lena Q.', ['Steward'], 'Proficient', 'AM', [], ['Conference service']),
  P('s22', 'Otis Z.', ['Steward'], 'Proficient', 'PM', [], ['Receptions']),
  P('n1', 'Mina J.', ['Server'], 'Proficient', 'PM', [], ['Receptions', 'Plated service'], 'network'),
  P('n2', 'Arlo V.', ['Server', 'Bartender'], 'Proficient', 'Both', [], ['Receptions', 'Cocktails'], 'network'),
];
const ST_STANDING = [['Catering Attendant', 'Mornings, Level 2', 'Owns a room from the first cup to the last reset.'], ['Captain', 'Evenings', 'Holds a floor. Knows every host by name.'], ['Barista', 'Lobby coffee bar', 'Remembers a regular’s order before they ask.']];
// A person from the floor team who picked up a shift. The record has the same fields as anyone in the pool.
const stU = sid => { const u = STAFF[sid]; return u ? { id: 'u:' + sid, n: `${firstName(u.name)} ${lastName(u.name)[0]}.`, roles: ST_ROLES.slice(), prof: 'Proficient', avail: 'Both', prefers: [], exp: [], home: 'house', note: 'Picked up from the floor team.' } : undefined; };
const stP = id => stPool().find(p => p.id === id) || (String(id).startsWith('u:') ? stU(id.slice(2)) : undefined);
const hm = m => fmtTime(dayStart(now()) + m * MIN);
const stService = n => (n.Server || 0) + (n['Catering Attendant'] || 0);                  // the people a captain leads and a runner feeds
function stNeed(e) {
  const per = x => Math.ceil(e.g / x), n = {};
  if (e.style === 'coffee') n['Catering Attendant'] = per(ratioOf('coffee'));
  if (e.style === 'buffet') n['Catering Attendant'] = per(ratioOf('buffet'));
  if (e.style === 'plated') { n.Server = per(ratioOf('plated')); n.Busser = per(ST_DRAFT.busserPlated[2]); }
  if (e.style === 'reception') { n['Catering Attendant'] = per(ST_DRAFT.attendantReception[2]); n.Server = per(ratioOf('reception')); n.Busser = per(ST_DRAFT.busserReception[2]); }
  if (e.bar) { n.Bartender = per(ratioOf('bar')); n['Bar Back'] = Math.ceil(n.Bartender / ratioOf('barback')); }
  n.Captain = Math.max(1, Math.ceil(stService(n) / ratioOf('captain')));                   // every event has one. A larger crew has more.
  return n;
}
const stKitchen = e => { if (!e.action) return ''; const n = Math.ceil(e.g / ratioOf('action')); return `${plural(n, 'action station')}, ${plural(n, 'chef')}`; };
const stRev = e => e.g * (ST_PRICE[e.style] + (e.bar ? ST_BAR_PRICE : 0));
const stKey = k => { const i = k.indexOf(':'); return [k.slice(0, i), k.slice(i + 1)]; };

function staffPlan(extra, evx) {
  const off = (S.pro.staffOff || {}), pins = (S.pro.pins || []).concat(extra || []), A = [], shifts = {}, kept = new Set(), outs = new Set((S.pro.outs || []).map(x => x.key + '|' + x.pid));
  const pool = stPool().filter(p => !off[p.id]).concat([...new Set(pins.map(x => x.pid).filter(id => id.startsWith('u:')))].map(stP).filter(Boolean));
  const natural = p => p.avail === 'AM' ? 420 : p.avail === 'PM' ? 840 : 660;
  const starts = p => p.avail === 'AM' ? [360, 420] : p.avail === 'PM' ? [660, 840] : ST_SHIFTS;
  const adj = (x, y) => x === y || ST_ADJ.some(([m, n]) => (m === x && n === y) || (m === y && n === x));
  const evs = stEvents().concat(evx || []).slice().sort((x, y) => x.s - y.s || x.floor - y.floor).map(e => ({ ...e, need: stNeed(e), crew: Object.fromEntries(ST_EVENT_ROLES.map(r => [r, []])), open: {} }));
  // Can this person take this role at this event, and how good a choice is it. A pin skips the preferences, never the physics.
  const consider = (p, role, e, pinned) => {
    const [lead, trail] = ST_LEAD[role], mine = A.filter(x => x.pid === p.id);
    if (e.crew[role].some(c => c.id === p.id) || mine.some(x => x.role !== role)) return null;       // once per event, one role in a day
    if (!pinned && (!p.roles.includes(role) || p.id.startsWith('u:') || outs.has(e.id + ':' + role + '|' + p.id))) return null;      // a manager took them off this one
    if (!pinned && role === 'Captain' && sum(mine.filter(x => x.ev.s < e.e && x.ev.e > e.s), x => stService(x.ev.need) / x.ev.need.Captain) + stService(e.need) / e.need.Captain > ratioOf('captain')) return null;   // a captain's span, across events at once
    const prev = mine.filter(x => x.ev.group === e.group && x.ev.room === e.room && x.ev.e <= e.s).sort((x, y) => y.ev.e - x.ev.e)[0];
    const a = prev ? Math.max(prev.ev.e, e.s - lead) : e.s - lead, b = e.e + (prev ? Math.min(trail, 30) : trail);
    if (mine.some(x => x.a < b && x.b > a && !(adj(x.ev.room, e.room) || x.ev.group === e.group || (role === 'Captain' && x.ev.floor === e.floor)))) return null;
    const span = arr => { const lo = Math.min(a, ...arr.map(x => x.a)), hi = Math.max(b, ...arr.map(x => x.b)); return starts(p).map(s => ({ s, over: Math.max(0, s - lo) + Math.max(0, hi - (s + ST_LEN)) })).sort((x, y) => x.over - y.over || Math.abs(x.s - natural(p)) - Math.abs(y.s - natural(p)))[0]; };
    const fit = span(mine);
    if (!pinned && span(mine.filter(x => !x.pin)).over > 30) return null;                  // time a manager added by hand is the manager's call. It does not cost the person their own day.
    let score = { Lead: 6, Proficient: 4, Training: 2 }[p.prof] - mine.length; const why = [];
    if (prev) { score += 100; why.push('Same group, same room'); }
    else if (mine.some(x => x.ev.group === e.group)) { score += 60; why.push('Same group'); }
    if (mine.some(x => x.ev.floor === e.floor)) { score += role === 'Captain' ? 80 : 30; if (!why.length) why.push('Already on this floor'); }
    else if (mine.length) score -= 25;                                                    // moving between floors
    if (p.prefers.includes('Level ' + e.floor)) { score += 10; if (!why.length) why.push('Prefers this floor'); }
    if (fit.over) score -= prev ? 10 : 100;
    if (fit.s === natural(p)) score += 5;
    if (p.home === 'network') { score -= 40; why.push('From the network'); }
    return { p, score, why, a, b, fit };
  };
  const commit = (c, role, e, via) => {
    A.push({ pid: c.p.id, ev: e, role, a: c.a, b: c.b, pin: !!via });
    shifts[c.p.id] = { s: c.fit.s, role, over: c.fit.over };
    e.crew[role].push({ id: c.p.id, why: via ? [via === 'pick' ? 'Picked up' : 'Placed by hand'] : c.why, a: c.a, b: c.b, via: via || '' });
  };
  // 1. What a manager decided, and what people picked up. 2. The ratios fill the rest, in role order.
  for (const role of ST_EVENT_ROLES) for (const e of evs) for (const pin of pins.filter(x => x.key === e.id + ':' + role)) {
    const p = pool.find(q => q.id === pin.pid), c = p && consider(p, role, e, true);
    if (c) { commit(c, role, e, pin.via || 'hand'); kept.add(pin.key + '|' + pin.pid); }
  }
  for (const role of ST_EVENT_ROLES) for (const e of evs) for (let k = e.crew[role].length; k < (e.need[role] || 0); k++) {
    let best = null;
    for (const p of pool) { const c = consider(p, role, e, false); if (c && (!best || c.score > best.score)) best = c; }
    if (best) commit(best, role, e); else e.open[role] = (e.open[role] || 0) + 1;
  }
  // Runners and stewards work a shift, not an event. The count comes from the busiest moment of that shift.
  const busy = new Set(A.map(x => x.pid)), floats = {};
  [['Runner', 'runner', e => stService(e.need)], ['Steward', 'steward', e => e.g]].forEach(([role, k, f]) => { floats[role] = {};
    for (const half of ['AM', 'PM']) {
      const es = evs.filter(e => half === 'AM' ? e.s < 840 : e.e > 840), peak = Math.max(0, ...es.map(x => sum(es.filter(e => e.s <= x.s && e.e > x.s), f)));
      const need = Math.ceil(peak / ratioOf(k)), via = {};
      const pinned = pins.filter(x => x.key === half + ':' + role && pool.some(p => p.id === x.pid) && !busy.has(x.pid)).map(x => (via[x.pid] = x.via || 'hand', kept.add(x.key + '|' + x.pid), x.pid)).filter((id, i, a) => a.indexOf(id) === i);
      pinned.forEach(id => busy.add(id));
      const auto = pool.filter(p => p.roles.includes(role) && !p.id.startsWith('u:') && !outs.has(half + ':' + role + '|' + p.id) && !busy.has(p.id) && (p.avail === half || p.avail === 'Both')).sort((x, y) => (x.home === 'network') - (y.home === 'network')).slice(0, Math.max(0, need - pinned.length)).map(p => p.id);
      const ids = pinned.concat(auto);
      ids.forEach(id => { busy.add(id); shifts[id] = { s: ST_HALF[half][0], role, over: 0 }; });
      floats[role][half] = { need, peak, ids, via };
    }
  });
  const openings = [];
  evs.forEach(e => Object.entries(e.open).forEach(([role, n]) => { const [lead, trail] = ST_LEAD[role]; openings.push({ key: e.id + ':' + role, role, n, what: `${esc(e.n)}, ${e.room}`, when: `${hm(e.s - lead)} to ${hm(e.e + trail)}` }); }));
  Object.entries(floats).forEach(([role, halves]) => Object.entries(halves).forEach(([half, f]) => { if (f.need > f.ids.length) openings.push({ key: half + ':' + role, role, n: f.need - f.ids.length, what: `${half} shift, every floor`, when: `${hm(ST_HALF[half][0])} to ${hm(ST_HALF[half][1])}` }); }));
  // Totals. An event carries the hours spent on it. The day pays whole shifts.
  const hrs = x => (x.b - x.a) / 60, cost = 1 + ST_BENEFITS;
  evs.forEach(e => { const c = ST_EVENT_ROLES.flatMap(r => e.crew[r].map(x => ({ ...x, role: r })));
    Object.assign(e, { planned: c.length, needed: sum(Object.values(e.need), v => v), short: sum(Object.values(e.open), v => v), hours: sum(c, hrs), labor: sum(c, x => hrs(x) * ST_WAGE[x.role]) * cost, rev: stRev(e) }); });
  const fl = Object.entries(floats).flatMap(([role, h]) => Object.values(h).map(f => ({ ...f, role }))), paid = id => ST_PAID + (shifts[id].over || 0) / 60;
  // The solver, per function: sales, less cost of sales, less labor in three departments, against the goal. Shift roles are shared out by covers.
  const guests = sum(evs, e => e.g) || 1, shared = role => sum(fl.filter(f => f.role === role), f => f.ids.length) * ST_PAID * ST_WAGE[role] * cost;
  evs.forEach(e => { const food = e.g * ST_PRICE[e.style], bev = e.bar ? e.g * ST_BAR_PRICE : 0, cooks = (ST_COOK.per[e.style] ? Math.ceil(e.g / ST_COOK.per[e.style]) : 0) + (e.action ? Math.ceil(e.g / ratioOf('action')) : 0);
    const kitchen = cooks * ((e.e - e.s) / 60 + ST_COOK.prep) * ST_COOK.wage * cost, runners = shared('Runner') * e.g / guests, steward = shared('Steward') * e.g / guests, cogs = food * ST_COGS.food + bev * ST_COGS.bev;
    const openLabor = sum(Object.entries(e.open), ([r, n]) => n * (e.e - e.s + ST_LEAD[r][0] + ST_LEAD[r][1]) / 60 * ST_WAGE[r]) * cost;
    const laborAll = e.labor + openLabor + runners + kitchen + steward, profit = e.rev - cogs - laborAll;
    Object.assign(e, { cooks, kitchen, runners, steward, cogs, openLabor, laborAll, profit, rental: Math.max(0, ST_GOAL * e.rev - profit) }); });
  const tot = { events: evs.length, guests: sum(evs, e => e.g), planned: sum(evs, e => e.planned) + sum(fl, f => f.ids.length), needed: sum(evs, e => Math.max(e.needed, e.planned)) + sum(fl, f => Math.max(f.need, f.ids.length)), open: sum(openings, o => o.n),
    people: Object.keys(shifts).length, hours: sum(Object.keys(shifts), paid), labor: sum(Object.keys(shifts), id => paid(id) * ST_WAGE[shifts[id].role]) * cost, rev: sum(evs, e => e.rev),
    hand: [...kept].filter(k => !k.includes('|u:')).length, picked: [...kept].filter(k => k.includes('|u:')).length, outs: outs.size,
    atGoal: evs.filter(e => !e.rental).length, rental: sum(evs, e => e.rental) };
  return { evs, shifts, floats, openings, A, kept, tot };
}
const stKeepsAll = (before, after, key, pid) => after.kept.has(key + '|' + pid) && [...before.kept].every(k => after.kept.has(k));
// The hours an opening asks for: an event's window for its role, or a whole shift for runners and stewards.
const stOpenHours = o => { const [id, role] = stKey(o.key), e = stEvents().find(x => x.id === id); return e && ST_LEAD[role] ? (e.e - e.s + ST_LEAD[role][0] + ST_LEAD[role][1]) / 60 : ST_PAID; };
const stCanPlace = (key, pid) => stKeepsAll(staffPlan(), staffPlan([{ key, pid, via: 'hand' }]), key, pid);
// A placement by hand is offered only when it closes a gap without opening another. Returns the day as it would stand.
const stPlaceable = (plan, key, pid) => { const p = stP(pid); if (!p || !p.roles.includes(stKey(key)[1]) || (S.pro.outs || []).some(o => o.key === key && o.pid === pid)) return null; const after = staffPlan([{ key, pid, via: 'hand' }]); return stKeepsAll(plan, after, key, pid) && after.tot.open < plan.tot.open ? after : null; };
const stOver = m => m < 60 ? `${m} min` : stH(m / 60);
// Where a pinned person stands in the plan: the words for one line.
const stWhere = (plan, key) => { const [id, role] = stKey(key), e = plan.evs.find(x => x.id === id); if (!e && !ST_HALF[id]) return { role, what: 'No longer on the schedule', when: '' }; return e ? { role, what: `${esc(e.n)}, ${e.room}`, when: `${hm(e.s - ST_LEAD[role][0])} to ${hm(e.e + ST_LEAD[role][1])}` } : { role, what: `${id} shift, every floor`, when: `${hm(ST_HALF[id][0])} to ${hm(ST_HALF[id][1])}` }; };

const stName = (id, extra = '') => { const p = stP(id); return `<span>${esc(p.n)}${p.prof === 'Training' ? ' ' + pill('Training', 'dashed') : ''}${extra}</span>`; };
const stH = h => `${Math.round(h * 10) / 10} h`;
const ST_TABS = [['schedule', 'Schedule'], ['pool', 'Pool'], ['matrix', 'Matrix'], ['network', 'Network'], ['openings', 'Openings']];
PRO_BODY.staffing = () => {
  const plan = staffPlan(), t = plan.tot, tab = ui.stTab || 'schedule', ed = can('staff'), pay = seesPay(), off = S.pro.staffOff || {}, asks = S.pro.asks || [];
  const fr = (b, small, warn) => `<b>${b}</b><small${warn ? ' class="warn"' : ''}>${small}</small>`;
  const release = (key, id) => ed ? `<button class="link plain" data-a="staffRelease" data-k="${key}" data-id="${id}">Release</button>` : '';
  const poolRow = p => `<div class="row ${off[p.id] ? 'done' : ''}"><div class="row-main" style="min-height:0"><span class="b"><span class="name">${esc(p.n)}${p.home === 'network' ? pill('Network', 'signal') : ''}${p.prof === 'Training' ? pill('Training', 'dashed') : p.prof === 'Lead' ? pill('Lead') : ''}</span>
      <span class="meta">${p.roles.join(', ')} · ${p.avail === 'Both' ? 'AM or PM' : p.avail}${p.prefers.length ? ' · prefers ' + p.prefers.join(', ') : ''}</span>
      <span class="meta">${p.exp.length ? 'Experiences: ' + p.exp.join(', ').toLowerCase() : `<span class="blank">No experiences recorded</span>`}</span>${p.note ? `<span class="small">${esc(p.note)}</span>` : ''}
      <span class="flags">${off[p.id] ? pill('Off tomorrow', 'amber') : plan.shifts[p.id] ? pill(`${plan.shifts[p.id].role} · ${hm(plan.shifts[p.id].s)} to ${hm(plan.shifts[p.id].s + ST_LEN)}`, 'sage') : pill('Not scheduled', 'dashed')}</span></span></div>
      ${ed ? `<button class="btn sm" data-a="staffOff" data-id="${p.id}">${off[p.id] ? 'Back on' : 'Mark off'}</button>` : ''}</div>${ed && (S.pro.pool || []).includes(p) ? `<div class="links"><button class="link plain warn" data-a="ppRemove" data-id="${p.id}">Remove ${esc(p.n)} from the pool</button></div>` : ''}`;
  let body;
  if (tab === 'schedule') {
    const run = e => { const c = ST_EVENT_ROLES.flatMap(r => e.crew[r]); return c.length ? `Setup from ${hm(Math.min(...c.map(x => x.a)))} · room set by ${hm(e.s - 30)} · service ${hm(e.s)} to ${hm(e.e)} · clear by ${hm(Math.max(...c.map(x => x.b)))}` : `Service ${hm(e.s)} to ${hm(e.e)}. Nobody is planned yet`; };
    const evBody = e => `<p class="small">${esc(e.group)} · Level ${e.floor} · ${ST_STYLE[e.style].toLowerCase()}${e.bar ? ' with a bar' : ''}</p><p class="small mono" style="margin-top:5px">${run(e)}</p>
      <div class="kv">${ST_EVENT_ROLES.filter(r => e.need[r] || e.crew[r].length).map(r => `<div class="f"><span class="eyebrow">${r}</span><span class="v col">${e.crew[r].map(c => stName(c.id, c.why.length ? ` <span class="small">${c.why[0]}</span>` : '') + `<span class="small mono">${hm(c.a)} to ${hm(c.b)}</span>` + (c.via ? release(e.id + ':' + r, c.id) : ed && ui.stEdit === e.id ? `<button class="link plain" data-a="staffOut" data-k="${e.id}:${r}" data-id="${c.id}">Take off</button>` : '')).join('')}${e.open[r] ? pill(`${e.open[r]} needed`, 'coral') + (ed ? `<button class="btn sm" data-a="staffPlaceOpen" data-k="${e.id}:${r}">Place someone</button>` : '') : ''}</span></div>`).join('')}${stKitchen(e) ? `<div class="f"><span class="eyebrow">Kitchen</span><span class="v col"><span>${stKitchen(e)}</span><span class="small">Asked of the kitchen. Not scheduled from this pool.</span></span></div>` : ''}</div>
      <p class="small mono" style="margin-top:13px">${stH(e.hours)} on this event</p>
      ${pay ? `<div class="gh" style="margin-top:21px"><span class="eyebrow">Function profit</span><b>sample prices and rates</b></div>
      <div class="kv">${[['Sales', `<span class="mono">${money0(e.rev)}</span>`], ['Cost of sales', `<span class="mono">${money0(e.cogs)}</span>`],
        ['Labor', `<span class="mono">${money0(e.laborAll)}</span><span class="small">Floor ${money0(e.labor)}${e.openLabor ? ` · ${money0(e.openLabor)} for ${plural(e.short, 'open position')}, at its rate` : ''} · runners ${money0(e.runners)} · kitchen ${money0(e.kitchen)}${e.cooks ? ` for ${plural(e.cooks, 'cook')}` : ''} · stewarding ${money0(e.steward)}</span>`],
        ['Profit', e.profit >= 0 ? `<span class="mono">${money0(e.profit)}</span><span class="small">${Math.round(e.profit / e.rev * 100)}¢ of each sales dollar. The goal is ${Math.round(ST_GOAL * 100)}¢.</span>` : `<span class="mono">A loss of ${money0(-e.profit)}</span><span class="small">The goal is ${Math.round(ST_GOAL * 100)}¢ of each sales dollar.</span>`],
        ['Goal', e.rental ? pill(`Room rental needed ${money0(e.rental)}`, 'amber') : pill('At goal', 'sage')]].map(([l, v]) => `<div class="f"><span class="eyebrow">${l}</span><span class="v col">${v}</span></div>`).join('')}</div>` : ''}
      ${ed ? `<div class="links"><button class="link plain" data-a="stEdit" data-id="${e.id}">${ui.stEdit === e.id ? 'Done changing the crew' : 'Change the crew'}</button>${(S.pro.events || []).includes(ST_EVENTS.concat(S.pro.events || []).find(x => x.id === e.id)) ? `<button class="link plain warn" data-a="fnRemove" data-id="${e.id}">Remove this event</button>` : ''}</div>` : ''}`;
    const flBody = (role, k, of) => `<p class="small">One per ${ratioOf(k)} ${of}, counted at the busiest moment of the shift.</p>
      <div class="kv">${['AM', 'PM'].map(h => { const f = plan.floats[role][h]; return `<div class="f"><span class="eyebrow">${h}</span><span class="v col">${f.need || f.ids.length ? f.ids.map(id => stName(id, f.via[id] ? ` <span class="small">${f.via[id] === 'pick' ? 'Picked up' : 'Placed by hand'}</span>` : '') + `<span class="small mono">${hm(ST_HALF[h][0])} to ${hm(ST_HALF[h][1])}</span>` + (f.via[id] ? release(h + ':' + role, id) : '')).join('') + (f.need > f.ids.length ? pill(`${f.need - f.ids.length} needed`, 'coral') + (ed ? `<button class="btn sm" data-a="staffPlaceOpen" data-k="${h}:${role}">Place someone</button>` : '') : '') : `<span class="blank">No events this shift</span>`}<span class="small">${f.need ? `${f.peak} ${of} at the peak` : ''}</span></span></div>`; }).join('')}</div>`;
    const keys = plan.evs.map(e => 'ev:' + e.id).concat(['fl:Runner', 'fl:Steward', 'shifts']).join(',');
    const flTot = role => { const h = Object.values(plan.floats[role]), have = sum(h, f => f.ids.length), need = sum(h, f => Math.max(f.need, f.ids.length)); return fr(`${have} of ${need}`, have < need ? `${need - have} open` : 'planned', have < need); };
    body = `<p class="body2" style="margin-top:13px">Tomorrow’s sample program. Captains first, then the people who hold a room, then everyone built around them.</p>
    <div class="figs" style="margin-top:13px">${[[`${t.planned}<small>of ${t.needed}</small>`, 'Assignments planned'], [t.people, 'People'], [`${Math.round(t.hours)}<small>h</small>`, 'Paid hours']].map(([v, l]) => `<div><b>${v}</b><span class="l">${l}</span></div>`).join('')}</div>
    ${pay ? `<div class="figs money" style="margin-top:21px">${[[money0(t.rev), 'Sales booked'], [money0(t.labor), 'Floor labor'], [`${Math.round(t.labor / t.rev * 100)}<small>¢</small>`, 'Labor per sales dollar']].map(([v, l]) => `<div><b>${v}</b><span class="l">${l}</span>${tag('FORECAST')}</div>`).join('')}</div>
    <p class="small" style="margin-top:8px">Sample prices and rates. The day pays whole shifts. An event carries only the hours spent on it.</p>
    <p class="small" style="margin-top:8px">${t.atGoal} of ${plural(t.events, 'function')} reach the profit goal${t.rental ? `. ${money0(t.rental)} in room rental would close the rest` : ''}.</p>` : ''}
    <p class="small" style="margin-top:13px">${plural(t.events, 'event')} · ${plural(t.guests, 'cover')}. Staffed from the ratios${t.hand ? ` · ${t.hand} placed by hand` : ''}${t.picked ? ` · ${t.picked} picked up` : ''}${t.outs ? ` · ${t.outs} taken off` : ''}${t.open ? ` · ${t.open} open` : ''}.</p>
    <div class="links"><button class="link plain" data-a="foldAll" data-keys="${keys}" data-v="1">Open all</button><button class="link plain" data-a="foldAll" data-keys="${keys}" data-v="0">Close all</button>${ed && (t.hand || t.outs) ? `<button class="link plain" data-a="staffAuto">Return to the ratios</button>` : ''}${ed ? `<button class="link plain" data-a="fnOpen">Add an event</button>` : ''}</div>
    ${plan.evs.map(e => fold('ev:' + e.id, `${hm(e.s)} · ${esc(e.n)}`, fr(`${e.planned} of ${Math.max(e.needed, e.planned)}`, e.short ? `${e.short} open` : 'planned', e.short), evBody(e), { sub: `${e.room} · ${plural(e.g, 'guest')} · ${esc(e.group)}` })).join('')}
    ${fold('fl:Runner', 'Runners', flTot('Runner'), flBody('Runner', 'runner', 'service staff'), { sub: 'By shift, not by event' })}
    ${fold('fl:Steward', 'Stewards', flTot('Steward'), flBody('Steward', 'steward', 'guests'), { sub: 'By shift, not by event' })}
    ${fold('shifts', 'Shifts', fr(t.people, 'people'), Object.entries(plan.shifts).sort((a, b) => a[1].s - b[1].s).map(([id, sh]) => { const mine = plan.A.filter(x => x.pid === id); return stRow(esc(stP(id).n), `${sh.role}${mine.length ? ` · ${plural(mine.length, 'assignment')}: ` + mine.map(x => esc(x.ev.n.toLowerCase())).join(', ') : ' · every floor'}${sh.over ? ` · runs ${stOver(sh.over)} past the shift` : ''}`, `${hm(sh.s)} to ${hm(sh.s + ST_LEN)}`); }).join(''), { sub: '8.5 hours, with the break' })}`;
  }
  else if (tab === 'pool') body = `<p class="body2" style="margin-top:13px">Everyone who can be scheduled, where they prefer to work, and the experiences they bring.</p>
    ${ed ? `<div class="links"><button class="link plain" data-a="ppOpen">Add a person</button></div>` : ''}
    ${ST_ROLES.map(r => { const ps = stPool().filter(p => p.home === 'house' && p.roles[0] === r), on = ps.filter(p => plan.shifts[p.id]).length; return ps.length ? fold('pool:' + r, `${r}s`, fr(ps.length, `${on} scheduled`), ps.map(poolRow).join('')) : ''; }).join('')}
    <p class="small" style="margin-top:13px">A record holds a first name, a last initial, roles, proficiency, availability and operational notes. Nothing else belongs here. Every person shown is made up.</p>`;
  else if (tab === 'matrix') { const moved = Object.keys(S.pro.ratios || {}).length;
    const rrow = k => { const r = ST_RATIO[k], v = ratioOf(k);
      return stRow(r.n, `1 ${r.who} per ${v} ${r.of}${v !== r.per ? ` · ${r.src === 'model' ? 'the model says' : 'house ratio is'} ${r.per}` : ''}<br>${[r.range, r.model, r.fbba].filter(Boolean).join(' ')}`, ed && r.step ? `<span class="stepper"><button class="ib" data-a="ratioStep" data-k="${k}" data-d="-1" aria-label="${r.n}: more people" ${v <= r.lo ? 'disabled' : ''}>${I.minus}</button><span>${v}</span><button class="ib" data-a="ratioStep" data-k="${k}" data-d="1" aria-label="${r.n}: fewer people" ${v >= r.hi ? 'disabled' : ''}>${I.plus}</button></span>` : `1 per ${v}`); };
    body = `<p class="body2" style="margin-top:13px">The house ratios, with the industry range and the 2015 banquet model beside each. ${ed ? 'Move one inside its range and tomorrow’s schedule follows.' : 'A manager, GM or admin seat moves one inside its range.'}</p>
    ${moved && ed ? `<div class="links"><button class="link plain" data-a="ratioReset">Return to the house ratios</button></div>` : ''}
    ${fold('mx:event', 'People per event', fr(6, 'house ratios'), ['plated', 'buffet', 'reception', 'bar', 'barback', 'captain'].map(rrow).join('') + `<p class="small" style="margin-top:8px">Service staff are the servers and catering attendants on an event. Every event has a captain, whatever its size.</p>`, { def: 1 })}
    ${fold('mx:shift', 'By shift', fr(2, 'from the busiest moment'), ['runner', 'steward'].map(rrow).join(''))}
    ${fold('mx:model', 'The banquet model', fr(ST_MODEL.length, 'function types'), rrow('coffee') + `<p class="small" style="margin:8px 0 13px">Coffee service runs on the model, since the house ratios do not cover it. The rest is reference: guests per person on the floor, as the 2015 model staffed each function.</p>` + ST_MODEL.map(([n, per, set, len, alt]) => stRow(n, `Set and clear ${set} h · function ${len} h${alt ? ' · ' + alt : ''}`, `1 per ${per}`)).join(''))}
    ${fold('mx:kitchen', 'The kitchen', fr(1 + ST_KITCHEN.length, 'asked, not scheduled'), rrow('action') + ST_KITCHEN.map(([n, d, v]) => stRow(n, d, v)).join(''))}
    ${fold('mx:draft', 'Not in the house ratios', fr(Object.keys(ST_DRAFT).length, 'one standard, two drafts'), Object.values(ST_DRAFT).map(([n, who, per, src]) => stRow(n, `1 ${who} per ${per} guests${src ? '<br>' + src : ''}`, src ? pill('F&BBA') : pill('Draft', 'dashed'))).join(''))}
    ${fold('mx:floor', 'On the floor', fr(ST_EVENT_ROLES.length + 1, 'before start, after end'), Object.entries(ST_LEAD).map(([r, [a, b]]) => stRow(r, r === 'Catering Attendant' ? 'Setup and breakdown live here, and only here' : '', `${a} min before, ${b} after`)).join('') + stRow('Runner, steward', 'A floating shift across events and floors', 'AM or PM'))}
    ${fold('mx:how', 'How the schedule thinks', fr(8, 'in this order'), [['By hand, first', 'A manager’s placement and a picked-up shift stand. The ratios fill around them.'], ['Captains first', 'Every event has a captain. One captain may hold a floor, or stay with a group all day.'], ['Then the room', 'Catering attendants anchor a room. Setup and breakdown lengthen their day. They never add headcount.'], ['Continuity before optimization', 'The same group in the same room keeps the same people.'], ['Overlap, when it is real', 'Same room, adjacent rooms or the same client program may overlap. It is not a conflict.'], ['One shift', 'A day is 8.5 hours with the break. Not fragments.'], ['Training is a stage', 'It is shown, and support is suggested. It never stops someone running a room alone.'], ['Less shuffling', 'Movement between floors counts against a choice.']].map(([h, d]) => `<div class="rule"><b>${h}</b>${d}</div>`).join(''))}`; }
  else if (tab === 'network') { const net = stPool().filter(p => p.home === 'network'), used = new Set(plan.A.map(x => x.pid));
    body = `<p class="body2" style="margin-top:13px">People shared between houses. The schedule turns to the network only when the house cannot fill a role.</p>
    <div class="gh"><span class="eyebrow">From the network</span><b>${net.filter(p => used.has(p.id)).length} scheduled tomorrow</b></div>${net.map(poolRow).join('')}
    <div class="gh"><span class="eyebrow">Ours, open to other houses</span><b>by their own choice</b></div>
    ${stPool().filter(p => p.home === 'house' && !plan.shifts[p.id] && !off[p.id]).map(poolRow).join('') || `<p class="small" style="margin-top:13px">Everyone in the house is scheduled tomorrow.</p>`}`; }
  else { const picked = (S.pro.pins || []).filter(x => x.via === 'pick' && plan.kept.has(x.key + '|' + x.pid));
    body = `<p class="note" style="margin-top:13px">We hire people who love delighting people.</p>
    <p class="small" style="margin-top:8px">An opening is filled three ways: a manager places someone, a person picks it up and a manager approves, or the ratios fill it once someone is free.</p>
    <div class="gh"><span class="eyebrow">Open tomorrow</span><b>${t.open} from the schedule</b></div>
    ${plan.openings.map(o => stRow(`${o.n} ${o.role.toLowerCase()}${o.n > 1 ? 's' : ''}`, `${o.what}<br>${o.when}`, '', ed ? `<button class="btn sm" data-a="staffPlaceOpen" data-k="${o.key}">Place</button>` : '') +
      asks.filter(a => a.key === o.key && STAFF[a.who]).map(a => `<div class="st"><span class="sn">${esc(stU(a.who).n)}<small>Asked to pick this up · ${fmtTime(a.at)}</small></span>${ed ? `<button class="btn sm primary" data-a="shiftApprove" data-k="${o.key}" data-id="${a.who}">Approve</button><button class="btn sm" data-a="shiftDecline" data-k="${o.key}" data-id="${a.who}">Decline</button>` : pill('Asked', 'amber')}</div>`).join('')).join('') || `<p class="small" style="margin-top:13px">Every role is filled.</p>`}
    ${picked.length ? `<div class="gh"><span class="eyebrow">Picked up</span><b>${picked.length} approved</b></div>` + picked.map(x => { const w = stWhere(plan, x.key); return stRow(esc(stP(x.pid).n), `${w.role} · ${w.what}<br>${w.when}`, '', release(x.key, x.pid)); }).join('') : ''}
    <div class="gh"><span class="eyebrow">Standing openings</span><b>sample</b></div>
    ${ST_STANDING.map(([r, w, d]) => `<div class="rule"><b>${r}</b>${w}. ${d}</div>`).join('')}
    <p class="small" style="margin-top:13px">An opening the schedule cannot fill appears here first, and on every team member’s own page. Posting it outside the house is not connected.</p>`; }
  return `${head('Chapter 5', 'Staffing', { asof: false, sub: `<span class="asof">${stPool().filter(p => p.home === 'house').length} in the pool</span>` + (t.open ? pill(`${t.open} open tomorrow`, 'coral') : pill('Tomorrow is filled', 'sage')) + (asks.filter(a => plan.openings.some(o => o.key === a.key)).length ? pill(`${asks.filter(a => plan.openings.some(o => o.key === a.key)).length} asked`, 'amber') : '') })}
    <div class="hs cats" data-scroll="sttabs" style="margin-top:0">${ST_TABS.map(([k, l]) => `<button data-a="stTab" data-v="${k}" aria-pressed="${tab === k}">${l}</button>`).join('')}</div>${body}`;
};

/* Place someone by hand: the people who can take this role and are free to. */
SHEETS.staffPlace = () => { const key = ui.sheet.key, plan = staffPlan(), w = stWhere(plan, key), off = S.pro.staffOff || {};
  const c = stPool().filter(p => !off[p.id]).map(p => [p, stPlaceable(plan, key, p.id)]).filter(x => x[1]);
  return sheetHead(`Place a ${w.role.toLowerCase()}`, `${w.what}. ${w.when}.`, 'By hand') + `
  <div class="sh-b">${c.map(([p, after]) => { const sh = plan.shifts[p.id], over = after.shifts[p.id].over; return `<button class="row" data-a="staffPlace" data-k="${key}" data-id="${p.id}"><span class="row-main" style="min-height:0"><span class="b"><span class="name">${esc(p.n)}${p.home === 'network' ? pill('Network', 'signal') : ''}${p.prof === 'Training' ? pill('Training', 'dashed') : p.prof === 'Lead' ? pill('Lead') : ''}${over > 30 ? pill(`${stOver(over)} past their shift`, 'amber') : ''}</span>
      <span class="meta">${sh ? `${sh.role} tomorrow · ${hm(sh.s)} to ${hm(sh.s + ST_LEN)}` : 'Free tomorrow'}${p.prefers.length ? ' · prefers ' + p.prefers.join(', ') : ''}</span></span></span></button>`; }).join('') || `<p class="small" style="margin-top:13px">No one in the pool is free for this. It stays open for the team to pick up.</p>`}
    <p class="small" style="margin-top:13px">A placement by hand stands. The ratios fill around it.</p></div><div class="sh-pad"></div>`; };

/* Add an event to tomorrow. The ratios staff it the moment it is saved. */
const fnNeedText = d => { if (!(d.g >= 1)) return 'Enter the guest count to see the crew.'; const need = stNeed(fnDraft(d)), c = fnCover(d);
  return 'The ratios ask for ' + ST_EVENT_ROLES.filter(r => need[r]).map(r => `${need[r]} ${r.toLowerCase()}${need[r] > 1 ? 's' : ''}`).join(', ') + `. The pool covers ${c.have} of ${c.need}${c.have < c.need ? '. The rest open for the team to pick up' : ''}.`; };
const fnDraft = d => ({ id: 'draft', n: d.n, group: d.group, room: d.room, floor: ST_ROOMS[d.room], s: d.s, e: d.s + d.len, g: d.g, style: d.style, bar: d.bar ? 1 : 0, action: d.action ? 1 : 0 });
const FN_FIRST = 480, FN_LAST = 1290, FN_MAX = 360;                                        // starts from 8:00 AM, ends by 9:30 PM, runs at most six hours: setup and breakdown still fit a shift
const fnOk = d => !!d.n.trim() && d.g >= 1 && d.g <= 600 && d.s >= FN_FIRST && d.s + d.len <= FN_LAST && d.len <= FN_MAX;
const fnCover = d => { if (!(d.g >= 1)) return null; const e = staffPlan(null, [fnDraft(d)]).evs.find(x => x.id === 'draft'); return { have: e.planned, need: Math.max(e.needed, e.planned) }; };
SHEETS.staffEvent = () => { const d = ui.sheet, need = stNeed(fnDraft(d)), chips = (k, opts) => `<div class="chips">${opts.map(([v, l]) => `<button class="chip" data-a="fnSet" data-k="${k}" data-v="${v}" aria-pressed="${String(d[k]) === String(v)}">${l}</button>`).join('')}</div>`;
  const step = (k, label, val, lo, hi) => `<div class="setrow"><div><b>${label}</b><span>${val}</span></div><div class="stepper"><button class="ib" data-a="fnSet" data-k="${k}" data-d="-1" aria-label="${label}: less" ${lo ? 'disabled' : ''}>${I.minus}</button><button class="ib" data-a="fnSet" data-k="${k}" data-d="1" aria-label="${label}: more" ${hi ? 'disabled' : ''}>${I.plus}</button></div></div>`;
  return sheetHead('Add an event', 'For tomorrow. The ratios staff it as soon as it is saved.', 'Event order') + `
  <div class="sh-b"><input class="field" data-in="fnName" data-focus="fnName" placeholder="Event name" value="${esc(d.n)}" autocomplete="off" maxlength="40">
    <input class="field" style="margin-top:8px" data-in="fnGroup" data-focus="fnGroup" placeholder="Group or host" value="${esc(d.group)}" autocomplete="off" maxlength="40">
    <div class="sec-l"><span class="eyebrow">Service</span></div>${chips('style', Object.entries(ST_STYLE))}
    <div class="chips" style="margin-top:8px"><button class="chip" data-a="fnSet" data-k="bar" data-v="t" aria-pressed="${!!d.bar}">With a bar</button><button class="chip" data-a="fnSet" data-k="action" data-v="t" aria-pressed="${!!d.action}">Action stations</button></div>
    <div class="sec-l"><span class="eyebrow">Room</span></div>${chips('room', Object.keys(ST_ROOMS).map(r => [r, `${r} · Level ${ST_ROOMS[r]}`]))}
    ${step('s', 'Starts', hm(d.s), d.s <= FN_FIRST, d.s + d.len >= FN_LAST)}${step('len', 'Runs', `${stH(d.len / 60)}, to ${hm(d.s + d.len)}`, d.len <= 30, d.len >= FN_MAX || d.s + d.len >= FN_LAST)}
    <div class="setrow"><div><b>Guests</b><span>The guarantee</span></div><input class="field" style="width:89px;text-align:right" data-in="fnGuests" data-focus="fnGuests" inputmode="numeric" value="${d.g || ''}" maxlength="3" aria-label="Guests"></div>
    <p class="small" id="fn-need" style="margin-top:13px">${fnNeedText(d)}</p>
    <p class="small" style="margin-top:5px">Events start from ${hm(FN_FIRST)} and end by ${hm(FN_LAST)}, so setup and breakdown fit a shift.</p></div>
  <div class="sh-f"><button class="btn primary grow" data-a="fnSave" ${fnOk(d) ? '' : 'disabled'}>Add to tomorrow</button></div>`; };

/* Add a person to the pool. The form has the safe fields and no others. */
const ppName = d => { const f = d.first.replace(/[^A-Za-z]/g, ''), l = d.last.replace(/[^A-Za-z]/g, ''); return f.length >= 2 && l.length === 1 ? `${f[0].toUpperCase()}${f.slice(1).toLowerCase()} ${l.toUpperCase()}.` : ''; };
const ppOk = d => !!ppName(d) && d.roles.length > 0;
SHEETS.staffPerson = () => { const d = ui.sheet;
  return sheetHead('Add a person', 'First name and last initial. Roles, proficiency and availability. Nothing else is kept.', 'Staffing pool') + `
  <div class="sh-b"><div style="display:flex;gap:8px"><input class="field" style="flex:1" data-in="ppFirst" data-focus="ppFirst" placeholder="First name" value="${esc(d.first)}" autocomplete="off" maxlength="20"><input class="field" style="width:89px" data-in="ppLast" data-focus="ppLast" placeholder="Initial" value="${esc(d.last)}" autocomplete="off" maxlength="1" aria-label="Last initial"></div>
    <div class="sec-l"><span class="eyebrow">Roles</span></div><div class="chips">${ST_ROLES.map(r => `<button class="chip" data-a="ppSet" data-k="roles" data-v="${r}" aria-pressed="${d.roles.includes(r)}">${r}</button>`).join('')}</div>
    <div class="sec-l"><span class="eyebrow">Proficiency</span></div><div class="chips">${['Training', 'Proficient', 'Lead'].map(v => `<button class="chip" data-a="ppSet" data-k="prof" data-v="${v}" aria-pressed="${d.prof === v}">${v}</button>`).join('')}</div>
    <div class="sec-l"><span class="eyebrow">Availability</span></div><div class="chips">${[['AM', 'AM'], ['PM', 'PM'], ['Both', 'AM or PM']].map(([v, l]) => `<button class="chip" data-a="ppSet" data-k="avail" data-v="${v}" aria-pressed="${d.avail === v}">${l}</button>`).join('')}</div>
    <p class="small" style="margin-top:13px">Training is a stage. It never stops someone working a room alone.</p></div>
  <div class="sh-f"><button class="btn primary grow" data-a="ppSave" ${ppOk(d) ? '' : 'disabled'}>Add to the pool</button></div>`; };
