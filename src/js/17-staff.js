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
   ========================================================================== */
const ST_ROLES = ['Captain', 'Catering Attendant', 'Server', 'Bartender', 'Bar Back', 'Busser', 'Runner'];
const ST_LEAD = { Captain: [60, 30], 'Catering Attendant': [120, 60], Server: [60, 30], Bartender: [30, 30], 'Bar Back': [45, 30], Busser: [30, 30] };   // minutes before start, after end
const ST_SHIFTS = [360, 420, 660, 840], ST_LEN = 510;                                      // 6:00, 7:00, 11:00 and 2:00 starts, 8.5 hours with the break
const ST_STYLE = { meeting: ['Meeting service', { 'Catering Attendant': 30 }], buffet: ['Buffet', { 'Catering Attendant': 25 }], plated: ['Plated', { Server: 10, Busser: 30 }],
  reception: ['Reception', { 'Catering Attendant': 100, Server: 25, Bartender: 50, 'Bar Back': 100, Busser: 50 }] };   // one person per this many guests
const ST_ADJ = [['2A', '2B']];
const ST_EVENTS = [
  { id: 'e1', n: 'Working breakfast', group: 'Northfield', room: '2A', floor: 2, s: 480, e: 540, g: 24, style: 'buffet' },
  { id: 'e2', n: 'Coffee service', group: 'Wren', room: '2B', floor: 2, s: 570, e: 600, g: 16, style: 'meeting' },
  { id: 'e3', n: 'Lunch', group: 'Northfield', room: '2A', floor: 2, s: 720, e: 780, g: 24, style: 'buffet' },
  { id: 'e4', n: 'Board lunch', group: 'Harlow', room: '3A', floor: 3, s: 720, e: 840, g: 12, style: 'plated' },
  { id: 'e5', n: 'Coffee break', group: 'Northfield', room: '2A', floor: 2, s: 840, e: 870, g: 24, style: 'meeting' },
  { id: 'e6', n: 'Reception', group: 'Calder', room: 'Terrace', floor: 3, s: 1050, e: 1170, g: 80, style: 'reception' },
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
  P('n1', 'Mina J.', ['Server'], 'Proficient', 'PM', [], ['Receptions', 'Plated service'], 'network'),
  P('n2', 'Arlo V.', ['Server', 'Bartender'], 'Proficient', 'Both', [], ['Receptions', 'Cocktails'], 'network'),
];
const ST_STANDING = [['Catering Attendant', 'Mornings, Level 2', 'Owns a room from the first cup to the last reset.'], ['Captain', 'Evenings', 'Holds a floor. Knows every host by name.'], ['Barista', 'Lobby coffee bar', 'Remembers a regular’s order before they ask.']];
const stP = id => ST_POOL.find(p => p.id === id);
const hm = m => fmtTime(dayStart(now()) + m * MIN);
const stNeed = e => ({ Captain: 1, ...Object.fromEntries(Object.entries(ST_STYLE[e.style][1]).map(([r, per]) => [r, Math.ceil(e.g / per)])) });

function staffPlan() {
  const off = (S.pro.staffOff || {}), pool = ST_POOL.filter(p => !off[p.id]), A = [], shifts = {};
  const natural = p => p.avail === 'AM' ? 420 : p.avail === 'PM' ? 840 : 660;
  const starts = p => p.avail === 'AM' ? [360, 420] : p.avail === 'PM' ? [660, 840] : ST_SHIFTS;
  const adj = (x, y) => x === y || ST_ADJ.some(([m, n]) => (m === x && n === y) || (m === y && n === x));
  const evs = ST_EVENTS.slice().sort((x, y) => x.s - y.s || x.floor - y.floor).map(e => ({ ...e, need: stNeed(e), crew: {}, open: {} }));
  for (const role of ST_ROLES.slice(0, 6)) for (const e of evs) {
    e.crew[role] = [];
    const [lead, trail] = ST_LEAD[role];
    for (let k = 0; k < (e.need[role] || 0); k++) {
      let best = null;
      for (const p of pool) {
        if (!p.roles.includes(role) || e.crew[role].some(c => c.id === p.id)) continue;
        const mine = A.filter(x => x.pid === p.id);
        if (mine.some(x => x.role !== role)) continue;                                   // one role in a day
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
  const busy = new Set(A.map(x => x.pid)), runners = {};
  [['AM', 360], ['PM', 840]].forEach(([half, s]) => {
    if (!evs.some(e => half === 'AM' ? e.s < 840 : e.e > 840)) return;
    const p = pool.filter(p => p.roles.includes('Runner') && !busy.has(p.id) && (p.avail === half || p.avail === 'Both')).sort((x, y) => (x.home === 'network') - (y.home === 'network'))[0];
    runners[half] = p ? p.id : null;
    if (p) { busy.add(p.id); shifts[p.id] = { s, role: 'Runner', over: 0 }; }
  });
  const openings = [];
  evs.forEach(e => Object.entries(e.open).forEach(([role, n]) => { const [lead, trail] = ST_LEAD[role]; openings.push({ role, n, what: `${e.n}, ${e.room}`, when: `${hm(e.s - lead)} to ${hm(e.e + trail)}` }); }));
  Object.entries(runners).forEach(([half, id]) => { if (!id) openings.push({ role: 'Runner', n: 1, what: `${half} shift, every floor`, when: half === 'AM' ? `${hm(360)} to ${hm(870)}` : `${hm(840)} to ${hm(1350)}` }); });
  return { evs, shifts, runners, openings, A };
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
      <p class="small" style="margin-top:8px">${e.group} · Level ${e.floor} · ${ST_STYLE[e.style][0].toLowerCase()} · ends ${hm(e.e)}</p>
      <div class="kv">${ST_ROLES.slice(0, 6).filter(r => e.need[r]).map(r => `<div class="f"><span class="eyebrow">${r}</span><span class="v col">${e.crew[r].map(c => stName(c.id, c.why.length ? ` <span class="small">${c.why[0]}</span>` : '') + `<span class="small mono">${hm(c.a)} to ${hm(c.b)}</span>`).join('')}${e.open[r] ? pill(`${e.open[r]} needed`, 'coral') : ''}</span></div>`).join('')}</div>`).join('')}
    <div class="gh"><span class="eyebrow">Runners</span><b>by shift, not by event</b></div>
    <div class="kv">${['AM', 'PM'].map(h => `<div class="f"><span class="eyebrow">${h}</span><span class="v">${plan.runners[h] ? stName(plan.runners[h]) + `<span class="small mono">${h === 'AM' ? hm(360) + ' to ' + hm(870) : hm(840) + ' to ' + hm(1350)}</span>` : pill('1 needed', 'coral')}</span></div>`).join('')}</div>
    <div class="gh"><span class="eyebrow">Shifts</span><b>8.5 hours, with the break</b></div>
    ${Object.entries(plan.shifts).sort((a, b) => a[1].s - b[1].s).map(([id, sh]) => stRow(esc(stP(id).n), `${sh.role}${sh.role === 'Runner' ? '' : ' · ' + plan.A.filter(x => x.pid === id).map(x => x.ev.n.toLowerCase()).join(', ')}${sh.over ? ` · runs ${sh.over} min past the shift` : ''}`, `${hm(sh.s)} to ${hm(sh.s + ST_LEN)}`)).join('')}`;
  else if (tab === 'pool') body = `<p class="body2" style="margin-top:13px">Everyone who can be scheduled, where they prefer to work, and the experiences they bring.</p>
    ${ST_ROLES.map(r => { const ps = ST_POOL.filter(p => p.home === 'house' && p.roles[0] === r); return ps.length ? `<div class="gh"><span class="eyebrow">${r}s</span><b>${ps.length}</b></div>${ps.map(poolRow).join('')}` : ''; }).join('')}
    <p class="small" style="margin-top:13px">A record holds a first name, a last initial, roles, proficiency, availability and operational notes. Nothing else belongs here. Every person shown is made up.</p>`;
  else if (tab === 'matrix') body = `<div class="gh"><span class="eyebrow">People per event</span><b>draft ratios</b></div>
    ${stRow('Every event', 'One may oversee several, on a floor or for a group', '1 captain')}
    ${Object.values(ST_STYLE).map(([n, r]) => stRow(n, '', Object.entries(r).map(([role, per]) => `1 ${role.toLowerCase()} per ${per}`).join('<br>'))).join('')}
    <div class="gh"><span class="eyebrow">On the floor</span><b>before start, after end</b></div>
    ${Object.entries(ST_LEAD).map(([r, [a, b]]) => stRow(r, r === 'Catering Attendant' ? 'Setup and breakdown live here, and only here' : '', `${a} min before, ${b} after`)).join('')}
    ${stRow('Runner', 'A floating shift across events and floors', 'AM or PM')}
    <div class="gh"><span class="eyebrow">How the schedule thinks</span><b>in this order</b></div>
    ${[['Captains first', 'Every event has a captain. One captain may hold a floor, or stay with a group all day.'], ['Then the room', 'Catering attendants anchor a room. Setup and breakdown lengthen their day. They never add headcount.'], ['Continuity before optimization', 'The same group in the same room keeps the same people.'], ['Overlap, when it is real', 'Same room, adjacent rooms or the same client program may overlap. It is not a conflict.'], ['One shift', 'A day is 8.5 hours with the break. Not fragments.'], ['Training is a stage', 'It is shown, and support is suggested. It never stops someone running a room alone.'], ['Less shuffling', 'Movement between floors counts against a choice.']].map(([t, d]) => `<div class="rule"><b>${t}</b>${d}</div>`).join('')}`;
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
