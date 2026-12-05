/* ==========================================================================
   OUI CHEF: the leaf, the corner key, the pearl and the lotus. The house (Lilli OS), the scanner, you,
   and the answers OUI CHEF computes from this kitchen's own record.
   ========================================================================== */

const KITCHEN_RULES = [
  ['Every figure says what it is', 'Observed, calculated, forecast, validated, committed, experimental or not recorded. The weakest input decides the tag.'],
  ['Two clocks, never one', 'Best quality and safety are kept apart on every lot. Past best quality is a decision; past safety is a discard.'],
  ['Allergens follow the graph', 'No dish is tagged by hand. Each allergen is carried up from what is bought, with the path it came by.'],
  ['A plan is netted, rounded and scheduled', 'Against stock still safe when it is needed, in batches the kitchen has validated, backward from the moment it is needed.'],
  ['A person approves', 'OUI CHEF proposes orders, batches and changes. Purchasing, a chef or the director decides, and the decision is written down.'],
  ['Blank is not fine', 'A temperature nobody took is shown as not recorded. It is never filled in.'],
  ['Nothing is edited', 'Events are appended and hash-chained. A correction is its own event. Names stay off the ledger.'],
];

SCREENS.os = () => {
  const t = now(), started = S.ledger.filter(e => e.event_type === 'batch.started' && dayOf(Date.parse(e.occurred_at)) === 0);
  const onTime = S.wos.flatMap(w => w.batches).filter(b => b.startedAt && dayOf(b.startedAt) === 0 && b.startedAt - b.start <= 10 * MIN).length;
  const week = sum(S.waste.filter(x => t - x.at < 7 * DAY), x => x.value);
  const local = Object.entries(S.floor.local);
  return page(`<div class="scroll" data-scroll="main">
    ${head(`Lilli OS · ${VENUE.node} · sample`, 'The house')}
    <div class="figs"><div><b>${onTime}<small>of ${started.length}</small></b><span class="l">Started on time</span>${tag('OBSERVED')}</div>
      <div><b>${money0(week)}</b><span class="l">Waste this week</span>${tag('OBSERVED')}</div>
      <div><b>${Object.values(S.decisions).filter(x => x.day === S.day0).length}</b><span class="l">Set aside today</span>${tag('OBSERVED')}</div></div>
    <div class="gh"><span class="eyebrow">Places</span><b>${Object.keys(KITCHENS).length} make · ${Object.keys(OUTLETS).length} serve</b></div>
    <div class="list">${Object.entries(KITCHENS).map(([id, K]) => `<button data-a="kitchenGo" data-v="${id}"><span class="lb"><b>${K.n}</b><span>${Object.values(RESOURCES).filter(r => r.kitchen === id).map(r => r.n).join(', ')}</span></span>${I.chev}</button>`).join('')}
      ${Object.entries(OUTLETS).map(([id, o]) => `<button data-a="outletOpen" data-id="${id}" data-day="0"><span class="lb"><b>${o.n}</b><span>${esc(o.line)}</span></span>${I.chev}</button>`).join('')}</div>
    <div class="gh"><span class="eyebrow">Reserve floor</span><b>minutes held back of every 100</b></div>
    <div class="setrow"><div><b>The house default</b><span>For every resource without its own</span></div>${stepper('floorStep', 'all', S.floor.all, { step: 5, lock: !can('floorAll') })}</div>
    ${local.map(([k, v]) => `<div class="setrow"><div><b>${esc(RESOURCES[k].n)}</b><span>Set for this resource</span></div>${stepper('floorStep', k, v, { step: 5, lock: !can('floorLocal') })}</div>`).join('')}
    <p class="small" style="margin-top:8px">${can('floorAll') ? 'You set the house default. An executive chef sets a resource’s own.' : can('floorLocal') ? 'You set a resource’s own floor, from its capacity sheet. The culinary director sets the house default.' : 'The culinary director sets the house default; an executive chef, a resource’s own.'}</p>
    <div class="gh"><span class="eyebrow">Sample site</span><b>${Object.keys(SITES).length} on this device</b></div>
    <div class="setrow"><div><b>${SITE.label}</b><span>${esc(SITE.line)}</span></div>${pill('Running', 'sage')}</div>
    <div class="list">${Object.values(SITES).filter(x => x.id !== SITE_ID).map(x => `<button data-a="siteOpen" data-v="${x.id}"><span class="lb"><b>${x.label}</b><span>${esc(x.line)}</span></span>${I.chev}</button>`).join('')}</div>
    <div class="gh"><span class="eyebrow">Record</span><b>${S.ledger.length} events</b></div>
    <div class="list"><button data-a="ledgerOpen"><span class="lb"><b>Ledger</b><span>Append-only and hash-chained. Nothing is edited.</span></span>${I.chev}</button>
      <button data-a="resetDemo"><span class="lb"><b>Restart the morning</b><span>Back to 9:10 AM with a fresh plan</span></span>${I.chev}</button></div>
    <div class="gh"><span class="eyebrow">How the kitchen thinks</span><b>${KITCHEN_RULES.length} rules</b></div>
    ${KITCHEN_RULES.map(([t2, d]) => `<div class="rule"><b>${t2}</b>${d}</div>`).join('')}
    <div class="foot"><p class="eyebrow app">${APP}</p>${powered()}${labMark()}<p class="eyebrow">Made in New York</p><p class="small">A sample kitchen. Nothing on this device is live.</p></div>
  </div>`, { back: ['Back', 'osBack'] });
};

/* the pearl: who you are here, what you are good at, and your day */
SHEETS.you = () => {
  const u = me(), mineB = S.wos.flatMap(w => w.batches.map(b => [w, b])).filter(([, b]) => b.by === S.user && b.startedAt && dayOf(b.startedAt) === 0);
  return sheetHead(esc(u.name), esc(u.role), 'You · today') + `<div class="sh-b" data-scroll="syou">
    <div class="kv">${kvf('QUID', `<span class="quid">${quidFmt(u.quid)}</span>`)}${kvf('Seat', `<span>${LEVELS[u.level]}</span>`)}${kvf('Available', `<span>${esc(u.avail)}</span>`)}
      ${kvf('Today', mineB.length ? `<span>${nBatches(mineB.length)} started · ${mineB.filter(([, b]) => b.state === 'done').length} done</span>${tag('OBSERVED')}` : `<span class="blank">No batches yet</span>`)}
      ${kvf('For you', `<span>${plural(register().filter(mine).length, 'item')} on Today</span>`)}</div>
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">Skills</span><span class="small">proficiency as recorded</span></div>
    ${u.skills.map(([s, p]) => `<div class="st"><span class="sn">${esc(s)}</span><span class="sr">${pill(p, p === 'Certified' || p === 'Expert' || p === 'Lead' ? 'sage' : '')}</span></div>`).join('')}
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">What you may do</span></div>
    <p class="small">${Object.entries(MAY_WORDS).filter(([k]) => can(k)).map(([, w]) => w).join(', ')}.</p>
  </div><div class="sh-f"><button class="btn grow" data-a="settingsOpen">Your settings</button><button class="btn" data-a="signout">Sign out</button></div>`;
};
const MAY_WORDS = { batch: 'Start and finish batches, log temperatures, record waste', release: 'release work orders', hold: 'hold and release lots', receive: 'receive deliveries', approve: 'approve orders', place: 'send orders', recipe: 'approve recipe versions', reserve: 'reserve capacity', floorLocal: 'set a resource’s floor', floorAll: 'set the house floor', pars: 'send pars to tomorrow’s plan', bufLocal: 'set an outlet’s par buffer', bufAll: 'set the house par buffer' };

SHEETS.settings = () => {
  const row = (label, k, opts, cur) => `<div class="sec-l"><span class="eyebrow">${label}</span></div><div class="chips">${opts.map(([v, l]) => `<button class="chip" data-a="${k === 'look' ? 'look' : 'pref'}" data-k="${k}" data-v="${v}" aria-pressed="${cur === v}">${l}</button>`).join('')}</div>`;
  return sheetHead('Your settings', 'Every view stays available. These choose what you see first. Kept for you on this device.', esc(me().name)) + `
  <div class="sh-b" data-scroll="sset">
    ${row('You land on', 'home', [['today', 'Today'], ['make', 'Make'], ['recipes', 'Recipes'], ['stock', 'Stock']], pref('home'))}
    ${row('The board, grouped by', 'board', [['time', 'Time'], ['kitchen', 'Kitchen']], pref('board'))}
    ${row('Lists', 'density', [['comfortable', 'Comfortable'], ['compact', 'Compact']], pref('density'))}
    ${row('Style', 'look', LOOKS, S.settings.look || 'auto')}
  </div><div class="sh-pad"></div>`;
};

/* the corner key: a label read by the camera. Simulated here. */
SHEETS.scan = () => {
  const lots = S.lots.filter(l => l.state === 'available' && l.q > 1e-6).sort((a, b) => b.at - a.at).slice(0, 6);
  const dock = S.pos.filter(p => p.state === 'placed' && p.lines.some(l => !l.lot && !l.rejected));
  return sheetHead('Scan a label', 'A camera reads the label on this device. This prototype has no camera, so choose one.', 'Simulated scan') + `<div class="sh-b"><div class="list">
    ${dock.map(p => `<button data-a="poSent" data-id="${p.id}"><span class="lb"><b>Delivery note ${p.id}</b><span>${esc(cap(supShort(p.sup)))} · due ${when(p.deliverAt)}</span></span>${I.chev}</button>`).join('')}
    ${lots.map(l => `<button data-a="lotOpen" data-id="${l.id}"><span class="lb"><b>${esc(lotName(l))}</b><span><span class="mono">${l.id}</span> · ${fmtQty(l.q, lotUnit(l), l.m || l.r)}</span></span>${I.chev}</button>`).join('')}
  </div></div><div class="sh-pad"></div>`;
};

/* the lotus: answers computed from this device, each tagged with the kind of claim it is */
const ASK = {
  binding: { q: 'What limits us today?', a: () => Object.keys(RESOURCES).map(k => capacity(k)).filter(c => c.available > 0).sort((a, b) => a.ratio - b.ratio).slice(0, 3).map((c, i) =>
    [`${i === 0 ? 'First: ' : ''}${c.n}, ${Math.round(Math.max(0, c.head))} minutes free above the floor`, `${Math.round(c.committed)} of ${Math.round(c.available)} minutes left today are committed. The floor holds ${Math.round(c.floor)}.`, 'CALCULATED']) },
  fit: { q: 'Can we add 30 conference bowls at 12:30?', a: () => { const x = whatIf('bowlconf', 30, 12 * 60 + 30), w = x.worst;
    const say = { fits: 'Yes. Every resource keeps its floor.', floor: 'Yes, inside the reserve floor. A chef decides.', no: 'No. At least one resource runs out today.', late: 'Not in time. A batch would have to start before now.', lift: 'Not by lift. No run on lift A gets it upstairs in time.' }[x.verdict];
    const alt = ['late', 'no', 'lift'].includes(x.verdict) ? earliestFit('bowlconf', 30, WHATIF_AT) : null;
    const L = x.lift && !x.lift.bad ? [[`${FLOW.lifts.A.n} at ${fmtTime(x.lift.depart)}`, `${plural(x.lift.carts, 'cart')} to ${floorWord(OUTLETS[x.lift.outlet].floor)}, landing by ${fmtTime(x.lift.landBy)}.`, 'CALCULATED']] : [];
    return [[say, alt != null ? `The earliest it fits today is ${fmtTime(atMin(0, alt))}. Roasted chicken takes ${fmtDur(R('roastchix').dur)} from raw.` : w ? `${w.n} would have ${Math.round(w.head)} minutes above the floor after it.` : 'No resource is touched.', 'CALCULATED'], ...L, ...(x.late.length ? x.late : x.p.wos).slice(0, 3).map(o => [`${R(o.rid).n}: ${qtyOf(o.rid, o.q)}`, `${o.start < now() ? 'Would have had to start' : 'Starts'} ${when(o.start)}`, 'CALCULATED'])]; } },
  short: { q: 'What are we short of?', a: () => { const xs = requirements().filter(x => x.short > 1e-6), low = requirements().filter(x => x.short <= 1e-6 && x.net > 1e-6).slice(0, 3);
    return [...(xs.length ? xs.map(x => [`${x.M.n}: short ${fmtQty(x.short, x.M.u, x.m)} for today`, `Needed by ${when(x.due)}. No delivery lands in time.`, 'CALCULATED']) : [['Nothing for today', 'Every material called for today is on hand and safe, or arriving in time.', 'CALCULATED']]),
      ...low.map(x => [`To order: ${lc(x.M.n)}`, `${fmtQty(x.net, x.M.u, x.m)} by ${when(x.needBy)}.`, x.forecast ? 'FORECAST' : 'CALCULATED'])]; } },
  sesame: { q: 'Which dishes carry sesame, and from where?', a: () => SERVED.filter(r => allergensOf(r.id).Sesame).map(r => [r.n, allergensOf(r.id).Sesame.map(p => p.join(' › ')).join('; '), 'CALCULATED']) },
  chicken: { q: 'Why are we ordering chicken?', a: () => { const x = requirements().find(y => y.m === 'chix'), l = proposals().flatMap(g => g.lines).find(y => y.m === 'chix');
    if (!x || !l) return [['We are not, today', 'Stock and what is coming cover the plan.', 'CALCULATED']];
    return [[`${plural(l.cases, 'case')}, ${money(l.cost)}, by ${fmtTime(l.del.cutoff)}`, `${fmtQty(x.gross, 'kg')} called for, ${fmtQty(x.have, 'kg')} on hand and safe, ${fmtQty(x.safety, 'kg')} safety stock, ${Math.round(l.p.yld * 100)} of every 100 kg usable.`, 'FORECAST'],
      [l.loCases === l.hiCases ? `${plural(l.hiCases, 'case')} across the range` : `${l.loCases} to ${l.hiCases} cases across the range`, (d => d ? `Most of it is tomorrow’s ${OUTLETS[d.outlet].n.toLowerCase()} order, forecast at ${d.lo} to ${d.hi} portions${d.outlet === 'conf' ? ' until the guarantee arrives' : ''}.` : 'Tomorrow’s forecast sets the range.')(
        S.demand.filter(y => y.day === 1 && y.basis === 'FORECAST' && y.lo !== y.hi && uses(y.item, 'chix')).sort((a, b) => b.q - a.q)[0]), 'FORECAST']]; } },
  waste: { q: 'What did we throw away this week?', a: () => { const wk = S.waste.filter(x => now() - x.at < 7 * DAY), by = {};
    wk.forEach(x => by[x.reason] = (by[x.reason] || 0) + x.value);
    return [[`${money(sum(wk, x => x.value))} in ${plural(wk.length, 'record')}`, 'At cost, as recorded.', 'OBSERVED'], ...Object.entries(by).sort((a, b) => b[1] - a[1]).map(([r, v]) => [r, money(v), 'OBSERVED'])]; } },
  ird: { q: 'How long for eggs Benedict to floor 14?', a: () => { const p = irdPromise('benedict', 14);
    return [[`${p.total} minutes`, `${p.ready} to cook and plate, ${p.runner ? `a runner back in ${p.runner}` : 'a runner free'}, ${p.travel} in the lift. ${p.bound === 'runner' ? 'The runner sets the time.' : 'The kitchen sets the time.'}`, 'CALCULATED'], [`${p.trays} clean trays`, `${S.ird.trays.filter(x => x.state === 'out').length} in rooms.`, 'OBSERVED']]; } },
  lift: { q: 'Will lunch be on its floors by 11?', a: () => { const b = buildShare(), late = liftPlan(0).filter(r => runProj(r).late && !runTr(r));
    if (!b) return [['Nothing rides up today', 'Every order is made on the floor it is served on.', 'CALCULATED']];
    return [[`${b.proj} of every 100 portions, as the board now runs`, `The target is ${FLOW.buildShare}. Planned: ${b.planned}.`, 'CALCULATED'],
      ...(late.length ? late.slice(0, 3).map(r => [`Late: ${runTo(r)}`, `The ${fmtTime(r.depart)} run lands about ${fmtTime(runProj(r).land)}. Needed by ${fmtTime(r.landBy)}.`, 'CALCULATED']) : [['No run lands late', `${plural(liftPlan(0).length, 'run')} on ${FLOW.lifts.A.n} today.`, 'CALCULATED']])]; } },
  pars: { q: 'What should the counters start with tomorrow?', a: () => { const ps = pars(), ch = parsChanged();
    return [[`${sum(ps, p => p.par)} portions across ${plural(new Set(ps.map(p => p.outlet)).size, 'counter')}`, `${PAR.driver.n}: ${PAR.driver.now.toLocaleString('en-US')} against a usual ${PAR.driver.avg.toLocaleString('en-US')}. House buffer ${bufAll()}.${ch.length ? ` ${plural(ch.length, 'par')} not yet sent to the plan.` : ''}`, 'FORECAST'],
      ...ps.filter(p => p.risk !== 'normal').sort((a, b) => (a.risk === 'stockout' ? 0 : 1) - (b.risk === 'stockout' ? 0 : 1)).slice(0, 3).map(p => [`${R(p.item).n} at ${OUTLETS[p.outlet].n}: ${p.par}`, `${PAR_RISK[p.risk][0]}. ${p.fc} forecast; the last ${WEEKS} averaged ${Math.round(p.m)}.`, 'FORECAST'])]; } },
  cost: { q: 'What does a conference bowl cost to make?', a: () => [[money(costOf('bowlconf')), Object.keys(STD).length ? 'A portion, from the house’s supply: its standard where it keeps one, the cheapest usable elsewhere.' : 'A portion, from the cheapest usable supply of each material.', 'CALCULATED'],
    ...R('bowlconf').lines.map(l => [lineName(l), money(l.q * (l.m ? effCost(bestProduct(l.m)) : costOf(l.r))), 'CALCULATED'])] },
};
/* a recipe that reaches a material, through its lines or an add-on */
const uses = (id, m, depth = 0) => { const r = R(id); return !!r && depth < 6 && ((r.lines || []).some(l => l.m === m || (l.r && uses(l.r, m, depth + 1))) || (r.adds || []).some(a => uses(a.r, m, depth + 1))); };
if (!SITE.ird) delete ASK.ird;
if (!FLOW) delete ASK.lift;
/* where a site declares claims: which hold, which do not, and what on hand would break one */
if (SITE.claims) ASK.claims = { q: 'What may our labels claim?', a: () => {
  const rows = Object.entries(SITE.claims).filter(([id]) => R(id)).flatMap(([id, cs]) => cs.map(c => { const x = claimCheck(id, c); return [`${R(id).n}: ${CLAIMS[c].n}`, `${x.ok ? 'Holds' : 'Not printed'}. ${x.why}.`, 'CALCULATED']; }));
  const lots = register().filter(x => x.id.startsWith('std:')).map(x => [x.title, x.why, 'OBSERVED']);
  return [...rows.filter(r => r[1].startsWith('Not')), ...lots, ...rows.filter(r => !r[1].startsWith('Not'))];
} };

/* the sample sites: each keeps its own record on this device */
SHEETS.site = () => {
  const x = SITES[ui.sheet.id];
  return sheetHead(`Switch to the ${x.label.toLowerCase()}`, esc(x.line), 'Sample site') + `<div class="sh-b">
    <p class="small">Each sample keeps its own record on this device. The ${SITE.label.toLowerCase()} stays as you leave it until its morning has passed. You sign in again there.</p>
  </div><div class="sh-f"><button class="btn grow" data-a="closeSheet">Stay here</button><button class="btn primary grow" data-a="siteGo" data-v="${x.id}">Switch</button></div>`;
};
