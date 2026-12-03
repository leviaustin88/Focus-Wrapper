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

   The ratios are the operator's own, with the industry range beside each. A seat may move one inside its range.
   Runners and stewards are counted by shift, from the busiest moment of that shift.
   ========================================================================== */
const ST_ROLES = ['Captain', 'Catering Attendant', 'Server', 'Bartender', 'Bar Back', 'Busser', 'Runner', 'Steward'], ST_EVENT_ROLES = ST_ROLES.slice(0, 6);
const ST_LEAD = { Captain: [60, 30], 'Catering Attendant': [120, 60], Server: [60, 30], Bartender: [30, 30], 'Bar Back': [45, 30], Busser: [30, 30] };   // minutes before start, after end
const ST_SHIFTS = [360, 420, 660, 840], ST_LEN = 510;                                      // 6:00, 7:00, 11:00 and 2:00 starts, 8.5 hours with the break
const ST_STYLE = { meeting: 'Meeting service', buffet: 'Buffet', plated: 'Plated', reception: 'Passed reception' };
// One person per this many. `per` is the house number. lo to hi is how far a seat may move it: the industry range and its tighter band.
const ST_RATIO = {
  plated: { n: 'Plated', who: 'server', of: 'guests', per: 12, lo: 8, hi: 12, step: 1, range: 'Industry 10 to 12. Fine dining 8 to 10.' },
  buffet: { n: 'Buffet', who: 'catering attendant', of: 'guests', per: 20, lo: 20, hi: 25, step: 1, range: 'Industry 20 to 25.' },
  reception: { n: 'Passed reception', who: 'server', of: 'guests', per: 15, lo: 12, hi: 20, step: 1, range: 'Industry 15 to 20. Heavy flow 12 to 15.' },
  bar: { n: 'Bar', who: 'bartender', of: 'guests', per: 50, lo: 35, hi: 50, step: 5, range: 'Industry 50. Cocktail program 35 to 40.' },
  barback: { n: 'Behind the bar', who: 'bar back', of: 'bartenders', per: 2, lo: 1, hi: 2, step: 1, range: 'Industry 1 to 2. Needed at volume.' },
  captain: { n: 'Leading the floor', who: 'captain', of: 'service staff', per: 5, lo: 3, hi: 5, step: 1, range: 'House 4 to 5. Industry 3 to 5, or one per room.' },
  runner: { n: 'Running', who: 'runner', of: 'service staff', per: 3, lo: 2, hi: 3, step: 1, range: 'Industry 2 to 3.' },
  steward: { n: 'Stewarding', who: 'steward', of: 'guests', per: 100, lo: 75, hi: 100, step: 25, range: 'Industry 75 to 100. Fewer with china and rentals.' },
  action: { n: 'Action station', who: 'station', of: 'guests', per: 50, lo: 50, hi: 50, step: 0, range: 'One chef per station. One support at volume.' },
};
// Not in the house ratios yet. First drafts, shown as drafts.
const ST_DRAFT = { meeting: ['Meeting service', 'catering attendant', 30], attendantReception: ['Passed reception', 'catering attendant', 100], busserPlated: ['Plated', 'busser', 30], busserReception: ['Passed reception', 'busser', 50] };
// The kitchen is not scheduled from this pool. These are the ranges the kitchen is asked against.
const ST_KITCHEN = [['Chef-attended station', 'Carving, or cooked to order', '1 chef per station'], ['Cooks, plated', 'Industry range. No house number yet.', '1 per 25 to 40'], ['Cooks, buffet', 'Industry range. No house number yet.', '1 per 40 to 75']];
const ST_HALF = { AM: [360, 870], PM: [840, 1350] };
const ratioOf = k => (S.pro.ratios && S.pro.ratios[k]) || ST_RATIO[k].per;
const ST_ADJ = [['2A', '2B']];
const ST_EVENTS = [
  { id: 'e1', n: 'Working breakfast', group: 'Northfield', room: '2A', floor: 2, s: 480, e: 540, g: 24, style: 'buffet' },
  { id: 'e2', n: 'Coffee service', group: 'Wren', room: '2B', floor: 2, s: 570, e: 600, g: 16, style: 'meeting' },
  { id: 'e3', n: 'Lunch', group: 'Northfield', room: '2A', floor: 2, s: 720, e: 780, g: 24, style: 'buffet' },
  { id: 'e4', n: 'Board lunch', group: 'Harlow', room: '3A', floor: 3, s: 720, e: 840, g: 12, style: 'plated' },
  { id: 'e5', n: 'Coffee break', group: 'Northfield', room: '2A', floor: 2, s: 840, e: 870, g: 24, style: 'meeting' },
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
const stP = id => ST_POOL.find(p => p.id === id);
const hm = m => fmtTime(dayStart(now()) + m * MIN);
const stService = n => (n.Server || 0) + (n['Catering Attendant'] || 0);                  // the people a captain leads and a runner feeds
function stNeed(e) {
  const per = x => Math.ceil(e.g / x), n = {};
  if (e.style === 'meeting') n['Catering Attendant'] = per(ST_DRAFT.meeting[2]);
  if (e.style === 'buffet') n['Catering Attendant'] = per(ratioOf('buffet'));
  if (e.style === 'plated') { n.Server = per(ratioOf('plated')); n.Busser = per(ST_DRAFT.busserPlated[2]); }
  if (e.style === 'reception') { n['Catering Attendant'] = per(ST_DRAFT.attendantReception[2]); n.Server = per(ratioOf('reception')); n.Busser = per(ST_DRAFT.busserReception[2]); }
  if (e.bar) { n.Bartender = per(ratioOf('bar')); n['Bar Back'] = Math.ceil(n.Bartender / ratioOf('barback')); }
  n.Captain = Math.max(1, Math.ceil(stService(n) / ratioOf('captain')));                   // every event has one. A larger crew has more.
  return n;
}
const stKitchen = e => { if (!e.action) return ''; const n = Math.ceil(e.g / ratioOf('action')); return `${plural(n, 'action station')}, ${plural(n, 'chef')}`; };

function staffPlan() {
  const off = (S.pro.staffOff || {}), pool = ST_POOL.filter(p => !off[p.id]), A = [], shifts = {};
  const natural = p => p.avail === 'AM' ? 420 : p.avail === 'PM' ? 840 : 660;
  const starts = p => p.avail === 'AM' ? [360, 420] : p.avail === 'PM' ? [660, 840] : ST_SHIFTS;
  const adj = (x, y) => x === y || ST_ADJ.some(([m, n]) => (m === x && n === y) || (m === y && n === x));
  const evs = ST_EVENTS.slice().sort((x, y) => x.s - y.s || x.floor - y.floor).map(e => ({ ...e, need: stNeed(e), crew: {}, open: {} }));
  for (const role of ST_EVENT_ROLES) for (const e of evs) {
    e.crew[role] = [];
    const [lead, trail] = ST_LEAD[role];
    for (let k = 0; k < (e.need[role] || 0); k++) {
      let best = null;
      for (const p of pool) {
        if (!p.roles.includes(role) || e.crew[role].some(c => c.id === p.id)) continue;
        const mine = A.filter(x => x.pid === p.id);
        if (mine.some(x => x.role !== role)) continue;                                   // one role in a day
        if (role === 'Captain' && sum(mine.filter(x => x.ev.s < e.e && x.ev.e > e.s), x => stService(x.ev.need) / x.ev.need.Captain) + stService(e.need) / e.need.Captain > ratioOf('captain')) continue;   // a captain's span, across events at once
        const prev = mine.filter(x => x.ev.group === e.group && x.ev.room === e.room).sort((x, y) => y.ev.e - x.ev.e)[0];
        const a = prev ? Math.max(prev.ev.e, e.s - lead) : e.s - lead, b = e.e + (prev ? Math.min(trail, 30) : trail);
        if (mine.some(x => x.a < b && x.b > a && !(adj(x.ev.room, e.room) || x.ev.group === e.group || (role === 'Captain' && x.ev.floor === e.floor)))) continue;
        const lo = Math.min(a, ...mine.map(x => x.a)), hi = Math.max(b, ...mine.map(x => x.b));
        const fit = starts(p).map(s => ({ s, over: Math.max(0, s - lo) + Math.max(0, hi - (s + ST_LEN)) })).sort((x, y) => x.over - y.over || Math.abs(x.s - natural(p)) - Math.abs(y.s - natural(p)))[0];
        if (fit.over > 30) continue;
        let score = { Lead: 6, Proficient: 4, Training: 2 }[p.prof] - mine.length; const why = [];
        if (prev) { score += 100; why.push('Same group, same room'); }
        else if (mine.some(x => x.ev.group === e.group)) { score += 60; why.push('Same group'); }
        if (mine.some(x => x.ev.floor === e.floor)) { score += role === 'Captain' ? 80 : 30; if (!why.length) why.push('Already on this floor'); }
        else if (mine.length) score -= 25;                                                // moving between floors
        if (p.prefers.includes('Level ' + e.floor)) { score += 10; if (!why.length) why.push('Prefers this floor'); }
        if (fit.over) score -= prev ? 10 : 100;
        if (fit.s === natural(p)) score += 5;
        if (p.home === 'network') { score -= 40; why.push('From the network'); }
        if (!best || score > best.score) best = { p, score, why, a, b, fit };
      }
      if (!best) { e.open[role] = (e.open[role] || 0) + 1; continue; }
      A.push({ pid: best.p.id, ev: e, role, a: best.a, b: best.b });
      shifts[best.p.id] = { s: best.fit.s, role, over: best.fit.over };
      e.crew[role].push({ id: best.p.id, why: best.why, a: best.a, b: best.b });
    }
  }
  // Runners and stewards work a shift, not an event. The count comes from the busiest moment of that shift.
  const busy = new Set(A.map(x => x.pid)), floats = {};
  [['Runner', 'runner', e => stService(e.need)], ['Steward', 'steward', e => e.g]].forEach(([role, k, f]) => { floats[role] = {};
    for (const half of ['AM', 'PM']) {
      const es = evs.filter(e => half === 'AM' ? e.s < 840 : e.e > 840), peak = Math.max(0, ...es.map(x => sum(es.filter(e => e.s <= x.s && e.e > x.s), f)));
      const need = Math.ceil(peak / ratioOf(k));
      const ids = pool.filter(p => p.roles.includes(role) && !busy.has(p.id) && (p.avail === half || p.avail === 'Both')).sort((x, y) => (x.home === 'network') - (y.home === 'network')).slice(0, need).map(p => p.id);
      ids.forEach(id => { busy.add(id); shifts[id] = { s: ST_HALF[half][0], role, over: 0 }; });
      floats[role][half] = { need, peak, ids };
    }
  });
  const openings = [];
  evs.forEach(e => Object.entries(e.open).forEach(([role, n]) => { const [lead, trail] = ST_LEAD[role]; openings.push({ role, n, what: `${e.n}, ${e.room}`, when: `${hm(e.s - lead)} to ${hm(e.e + trail)}` }); }));
  Object.entries(floats).forEach(([role, halves]) => Object.entries(halves).forEach(([half, f]) => { if (f.need > f.ids.length) openings.push({ role, n: f.need - f.ids.length, what: `${half} shift, every floor`, when: `${hm(ST_HALF[half][0])} to ${hm(ST_HALF[half][1])}` }); }));
  return { evs, shifts, floats, openings, A };
}

const stName = (id, extra = '') => { const p = stP(id); return `<span>${esc(p.n)}${p.prof === 'Training' ? ' ' + pill('Training', 'dashed') : ''}${extra}</span>`; };
const ST_TABS = [['schedule', 'Schedule'], ['pool', 'Pool'], ['matrix', 'Matrix'], ['network', 'Network'], ['openings', 'Openings']];
PRO_BODY.staffing = () => {
  const plan = staffPlan(), tab = ui.stTab || 'schedule', ed = can('staff'), off = S.pro.staffOff || {};
  const poolRow = p => `<div class="row ${off[p.id] ? 'done' : ''}"><div class="row-main" style="min-height:0"><span class="b"><span class="name">${esc(p.n)}${p.home === 'network' ? pill('Network', 'signal') : ''}${p.prof === 'Training' ? pill('Training', 'dashed') : p.prof === 'Lead' ? pill('Lead') : ''}</span>
      <span class="meta">${p.roles.join(', ')} · ${p.avail === 'Both' ? 'AM or PM' : p.avail}${p.prefers.length ? ' · prefers ' + p.prefers.join(', ') : ''}</span>
      <span class="meta">${p.exp.length ? 'Experiences: ' + p.exp.join(', ').toLowerCase() : `<span class="blank">No experiences recorded</span>`}</span>${p.note ? `<span class="small">${esc(p.note)}</span>` : ''}
      <span class="flags">${off[p.id] ? pill('Off tomorrow', 'amber') : plan.shifts[p.id] ? pill(`${plan.shifts[p.id].role} · ${hm(plan.shifts[p.id].s)} to ${hm(plan.shifts[p.id].s + ST_LEN)}`, 'sage') : pill('Not scheduled', 'dashed')}</span></span></div>
      ${ed ? `<button class="btn sm" data-a="staffOff" data-id="${p.id}">${off[p.id] ? 'Back on' : 'Mark off'}</button>` : ''}</div>`;
  let body;
  if (tab === 'schedule') body = `<p class="body2" style="margin-top:13px">Tomorrow’s sample program. Captains first, then the people who hold a room, then everyone built around them.</p>
    ${plan.evs.map(e => `<div class="gh"><span class="eyebrow">${hm(e.s)} · ${e.n}</span><b>${e.room} · ${e.g} guests</b></div>
      <p class="small" style="margin-top:8px">${e.group} · Level ${e.floor} · ${ST_STYLE[e.style].toLowerCase()}${e.bar ? ' with a bar' : ''} · ends ${hm(e.e)}</p>
      <div class="kv">${ST_EVENT_ROLES.filter(r => e.need[r]).map(r => `<div class="f"><span class="eyebrow">${r}</span><span class="v col">${e.crew[r].map(c => stName(c.id, c.why.length ? ` <span class="small">${c.why[0]}</span>` : '') + `<span class="small mono">${hm(c.a)} to ${hm(c.b)}</span>`).join('')}${e.open[r] ? pill(`${e.open[r]} needed`, 'coral') : ''}</span></div>`).join('')}${stKitchen(e) ? `<div class="f"><span class="eyebrow">Kitchen</span><span class="v col"><span>${stKitchen(e)}</span><span class="small">Asked of the kitchen. Not scheduled from this pool.</span></span></div>` : ''}</div>`).join('')}
    ${[['Runner', 'runner', 'service staff'], ['Steward', 'steward', 'guests']].map(([role, k, of]) => `<div class="gh"><span class="eyebrow">${role}s</span><b>by shift, not by event</b></div>
    <p class="small" style="margin-top:8px">One per ${ratioOf(k)} ${of}, counted at the busiest moment of the shift.</p>
    <div class="kv">${['AM', 'PM'].map(h => { const f = plan.floats[role][h]; return `<div class="f"><span class="eyebrow">${h}</span><span class="v col">${f.need ? f.ids.map(id => stName(id) + `<span class="small mono">${hm(ST_HALF[h][0])} to ${hm(ST_HALF[h][1])}</span>`).join('') + (f.need > f.ids.length ? pill(`${f.need - f.ids.length} needed`, 'coral') : '') : `<span class="blank">No events this shift</span>`}<span class="small">${f.need ? `${f.peak} ${of} at the peak` : ''}</span></span></div>`; }).join('')}</div>`).join('')}
    <div class="gh"><span class="eyebrow">Shifts</span><b>8.5 hours, with the break</b></div>
    ${Object.entries(plan.shifts).sort((a, b) => a[1].s - b[1].s).map(([id, sh]) => stRow(esc(stP(id).n), `${sh.role}${plan.A.some(x => x.pid === id) ? ' · ' + plan.A.filter(x => x.pid === id).map(x => x.ev.n.toLowerCase()).join(', ') : ' · every floor'}${sh.over ? ` · runs ${sh.over} min past the shift` : ''}`, `${hm(sh.s)} to ${hm(sh.s + ST_LEN)}`)).join('')}`;
  else if (tab === 'pool') body = `<p class="body2" style="margin-top:13px">Everyone who can be scheduled, where they prefer to work, and the experiences they bring.</p>
    ${ST_ROLES.map(r => { const ps = ST_POOL.filter(p => p.home === 'house' && p.roles[0] === r); return ps.length ? `<div class="gh"><span class="eyebrow">${r}s</span><b>${ps.length}</b></div>${ps.map(poolRow).join('')}` : ''; }).join('')}
    <p class="small" style="margin-top:13px">A record holds a first name, a last initial, roles, proficiency, availability and operational notes. Nothing else belongs here. Every person shown is made up.</p>`;
  else if (tab === 'matrix') { const moved = Object.keys(S.pro.ratios || {}).length;
    const rrow = k => { const r = ST_RATIO[k], v = ratioOf(k);
      return stRow(r.n, `1 ${r.who} per ${v} ${r.of}${v !== r.per ? ` · house ratio is ${r.per}` : ''}<br>${r.range}`, ed && r.step ? `<span class="stepper"><button class="ib" data-a="ratioStep" data-k="${k}" data-d="-1" aria-label="${r.n}: more people" ${v <= r.lo ? 'disabled' : ''}>${I.minus}</button><span>${v}</span><button class="ib" data-a="ratioStep" data-k="${k}" data-d="1" aria-label="${r.n}: fewer people" ${v >= r.hi ? 'disabled' : ''}>${I.plus}</button></span>` : `1 per ${v}`); };
    body = `<p class="body2" style="margin-top:13px">The house ratios, with the industry range beside each. ${ed ? 'Move one inside its range and tomorrow’s schedule follows.' : 'A manager, GM or admin seat moves one inside its range.'}</p>
    <div class="gh"><span class="eyebrow">People per event</span><b>house ratios</b></div>
    ${['plated', 'buffet', 'reception', 'bar', 'barback', 'captain'].map(rrow).join('')}
    <p class="small" style="margin-top:8px">Service staff are the servers and catering attendants on an event. Every event has a captain, whatever its size.</p>
    <div class="gh"><span class="eyebrow">By shift</span><b>from the busiest moment</b></div>
    ${['runner', 'steward'].map(rrow).join('')}
    ${moved && ed ? `<div class="links"><button class="link plain" data-a="ratioReset">Return to the house ratios</button></div>` : ''}
    <div class="gh"><span class="eyebrow">The kitchen</span><b>asked, not scheduled here</b></div>
    ${rrow('action')}${ST_KITCHEN.map(([n, d, v]) => stRow(n, d, v)).join('')}
    <div class="gh"><span class="eyebrow">Drafts</span><b>not in the house ratios yet</b></div>
    ${Object.values(ST_DRAFT).map(([n, who, per]) => stRow(n, `1 ${who} per ${per} guests`, pill('Draft', 'dashed'))).join('')}
    <div class="gh"><span class="eyebrow">On the floor</span><b>before start, after end</b></div>
    ${Object.entries(ST_LEAD).map(([r, [a, b]]) => stRow(r, r === 'Catering Attendant' ? 'Setup and breakdown live here, and only here' : '', `${a} min before, ${b} after`)).join('')}
    ${stRow('Runner, steward', 'A floating shift across events and floors', 'AM or PM')}
    <div class="gh"><span class="eyebrow">How the schedule thinks</span><b>in this order</b></div>
    ${[['Captains first', 'Every event has a captain. One captain may hold a floor, or stay with a group all day.'], ['Then the room', 'Catering attendants anchor a room. Setup and breakdown lengthen their day. They never add headcount.'], ['Continuity before optimization', 'The same group in the same room keeps the same people.'], ['Overlap, when it is real', 'Same room, adjacent rooms or the same client program may overlap. It is not a conflict.'], ['One shift', 'A day is 8.5 hours with the break. Not fragments.'], ['Training is a stage', 'It is shown, and support is suggested. It never stops someone running a room alone.'], ['Less shuffling', 'Movement between floors counts against a choice.']].map(([t, d]) => `<div class="rule"><b>${t}</b>${d}</div>`).join('')}`; }
  else if (tab === 'network') { const net = ST_POOL.filter(p => p.home === 'network'), used = new Set(plan.A.map(x => x.pid));
    body = `<p class="body2" style="margin-top:13px">People shared between houses. The schedule turns to the network only when the house cannot fill a role.</p>
    <div class="gh"><span class="eyebrow">From the network</span><b>${net.filter(p => used.has(p.id)).length} scheduled tomorrow</b></div>${net.map(poolRow).join('')}
    <div class="gh"><span class="eyebrow">Ours, open to other houses</span><b>by their own choice</b></div>
    ${ST_POOL.filter(p => p.home === 'house' && !plan.shifts[p.id] && !off[p.id]).map(poolRow).join('') || `<p class="small" style="margin-top:13px">Everyone in the house is scheduled tomorrow.</p>`}`; }
  else body = `<p class="note" style="margin-top:13px">We hire people who love delighting people.</p>
    <div class="gh"><span class="eyebrow">Open tomorrow</span><b>${sum(plan.openings, o => o.n)} from the schedule</b></div>
    ${plan.openings.map(o => stRow(`${o.n} ${o.role.toLowerCase()}${o.n > 1 ? 's' : ''}`, o.what, o.when)).join('') || `<p class="small" style="margin-top:13px">Every role is filled.</p>`}
    <div class="gh"><span class="eyebrow">Standing openings</span><b>sample</b></div>
    ${ST_STANDING.map(([r, w, d]) => `<div class="rule"><b>${r}</b>${w}. ${d}</div>`).join('')}
    <p class="small" style="margin-top:13px">An opening the schedule cannot fill appears here first. Posting it outside the house is not connected.</p>`;
  return `${head('Chapter 5', 'Staffing', { asof: false, sub: `<span class="asof">${ST_POOL.filter(p => p.home === 'house').length} in the pool</span>` + (sum(plan.openings, o => o.n) ? pill(`${sum(plan.openings, o => o.n)} open tomorrow`, 'coral') : pill('Tomorrow is filled', 'sage')) })}
    <div class="hs cats" data-scroll="sttabs" style="margin-top:0">${ST_TABS.map(([k, l]) => `<button data-a="stTab" data-v="${k}" aria-pressed="${tab === k}">${l}</button>`).join('')}</div>${body}`;
};
