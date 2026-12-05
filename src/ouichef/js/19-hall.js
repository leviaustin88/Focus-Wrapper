/* ==========================================================================
   OUI CHEF, Make › Hall: the market hall as a food hall. Its concepts and when each opens, the channels guests
   order by, order ahead read against its usual pace, the pickup shelf by slot, the kitchen time each concept takes,
   and each station's setup, signed before it opens. Only where a site has a hall.
   ========================================================================== */
const chList = ch => Object.entries(ch).filter(([, q]) => q).map(([k, q]) => `${q} ${k === 'ahead' ? 'ordered ahead' : k === 'cater' ? 'for catering' : lc(CHANNELS[k][0])}`).join(', ');
const stationWord = st => `the ${lc(st.n)}${st.kind === 'shelf' ? '' : ' station'}`;

/* the state of something a setup places: a served item by its next order, a component by its work today */
function placeState(id) {
  const r = R(id);
  if (!r) return '';
  if (r.kind === 'item') {
    const ds = hallDemand(0).filter(d => d.item === id).sort((a, b) => a.at - b.at), d = ds.find(x => atMin(0, x.at) + 60 * MIN > now()) || ds[ds.length - 1];
    if (!d) return '';
    const s = demandState(d); return pill(s[0], s[1]);
  }
  const ws = S.wos.filter(w => w.rid === id && w.day === 0 && (w.pegs || []).some(p => p.outlet === HALL.outlet));
  if (!ws.length) return pill(`${fmtQty(onHand(id), r.u, id)} on hand`);
  const st = ws.map(woState);
  return st.every(s => s === 'done') ? pill('Ready', 'sage') : st.some(s => s !== 'planned') ? pill('In progress', 'amber') : pill('Planned');
}
function setupPill(st) {
  const x = (S.stations || {})[st.key], at = atMin(0, st.by), t = now();
  if (isSet(st.key)) return pill('Set ' + fmtTime(x.at), 'sage');
  if (t >= atMin(0, st.until)) return pill('Closed for the day');
  return t > at ? pill('Not set', 'coral') : t >= at - 45 * MIN ? pill('Set by ' + fmtTime(at), 'amber') : pill('Set by ' + fmtTime(at));
}

function hallView() {
  const t = now(), m = minOf(t), dp = daypartAt(m), ps = aheadLines().map(paceOf), got = sum(ps, x => x.got), usual = sum(ps, x => x.usual);
  const share = ps.length ? ps[0].share : 0, sts = stations(), cl = conceptLoad(), C = HALL.concepts;
  const openNow = Object.values(C).filter(c => c.open.some(id => { const p = daypart(id); return m >= p.from && m < p.to; })).length;
  const hallEq = sum(Object.values(cl.out), equipMin), allEq = hallEq + equipMin(cl.rest);
  const D0 = 6 * 60, D1 = HALL.dayparts[HALL.dayparts.length - 1].to, span = D1 - D0, segs = [];
  let at = D0;
  HALL.dayparts.forEach(p => { if (p.from > at) segs.push([at, p.from, 0]); segs.push([p.from, p.to, 3]); at = p.to; });
  const nextP = HALL.dayparts.find(p => p.from > m), slots = slotLoad(), full = slots.filter(x => x.n >= x.cubbies), mx = Math.max(...Object.values(cl.out).map(o => equipMin(o) + (o.mins.cooks || 0)), 1);
  return `<div class="promise"><b>${got}<small>orders</small></b><span>ordered ahead for lunch so far. A usual day has ${usual} by now, ${share} of every 100.</span>${tag('OBSERVED')}</div>
    <div class="figs"><div><b>${openNow}<small>of ${Object.keys(C).length}</small></b><span class="l">Concepts open now</span>${tag('OBSERVED')}</div>
      <div><b>${sts.filter(s => isSet(s.key)).length}<small>of ${sts.length}</small></b><span class="l">Stations set</span>${tag('OBSERVED')}</div>
      <div><b>${allEq ? Math.round(hallEq / allEq * 100) : 0}<small>of 100</small></b><span class="l">Equipment minutes for the hall</span>${tag('CALCULATED')}</div></div>
    <div class="lane" role="img" aria-label="The hall’s dayparts, with now marked">${segs.map(([a, b, c]) => `<i class="c${c}" style="width:${((b - a) / span * 100).toFixed(2)}%"></i>`).join('')}<b class="now" style="left:${Math.max(0, Math.min(100, (m - D0) / span * 100)).toFixed(2)}%"></b></div>
    <p class="small">${dp ? `Now: ${lc(dp.n)}, until ${fmtTime(atMin(0, dp.to))}.` : nextP ? `Next: ${lc(nextP.n)}, from ${fmtTime(atMin(0, nextP.from))}.` : 'Closed for the day.'} ${HALL.dayparts.map(p => `${p.n} ${fmtTime(atMin(0, p.from))} to ${fmtTime(atMin(0, p.to))}`).join(' · ')}.</p>
    <div class="gh"><span class="eyebrow">Concepts</span><b>${plural(Object.keys(C).length, 'station')} on ${floorWord(OUTLETS[HALL.outlet].floor)}</b></div>
    ${sts.filter(s => s.kind === 'concept').map(st => { const o = cl.out[st.key], c = st.c, isOpen = c.open.some(id => { const p = daypart(id); return m >= p.from && m < p.to; });
      const fc = hallDemand(0).some(d => conceptOf(d.item) === st.key && d.basis === 'FORECAST');
      return `<div class="row"><button class="row-main" data-a="stationOpen" data-id="${st.key}"><span class="b"><span class="name">${esc(st.n)}</span><span class="meta">${esc(c.line)}</span>
        <span class="meta">${o.portions} today: ${chList(o.ch)} · ${c.open.map(id => lc(daypart(id).n)).join(', ')}</span>
        <span class="flags">${isOpen ? pill('Open now', 'sage') : ''}${setupPill(st)}${tag(fc ? 'FORECAST' : 'COMMITTED')}</span></span>${I.chev}</button></div>`; }).join('')}
    <div class="gh"><span class="eyebrow">Order ahead</span><b>pickup from ${fmtTime(atMin(0, HALL.ahead.slots.from))}</b></div>
    ${ps.map(x => `<div class="row"><button class="row-main" data-a="paceOpen" data-id="${x.d.id}"><span class="t">${x.got}<small>IN</small></span>
      <span class="b"><span class="name">${esc(R(x.d.item).n)}</span>
      <span class="meta">${x.usual} usual by now · ${x.proj != null ? `points to ${x.proj}` : 'too early to read'} · ${x.d.q} planned${x.d.raised ? `, raised from ${x.d.raised.from}` : ''}${x.d.cap != null ? ` · capped at ${x.d.cap}` : ''}</span>
      <span class="flags">${pill(PACE[x.state][0], PACE[x.state][1])}${tag('FORECAST')}</span></span>${I.chev}</button></div>`).join('')}
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">Pickup shelf</span><span class="small">${HALL.ahead.slots.cubbies} cubbies a slot, first come, first served</span></div>
    <div class="hours" role="img" aria-label="Orders in for each pickup slot, against its cubbies">${slots.map(x => `<div class="${x.n >= x.cubbies ? 'over' : ''}"><i class="av" style="height:100%"></i><i class="ld" style="height:${(Math.min(x.n, x.cubbies) / x.cubbies * 100).toFixed(1)}%"></i><span>${fmtT(atMin(0, x.m))[0]}</span></div>`).join('')}</div>
    <p class="small">${full.length ? `Full: ${full.map(x => fmtTime(atMin(0, x.m))).join(', ')}. The app offers the next slot with a cubby free.` : `No slot is full. ${sum(slots, x => x.n)} orders across ${plural(slots.length, 'slot')}.`}</p>
    <div class="gh"><span class="eyebrow">Kitchen time by concept</span><b>today</b></div>
    ${Object.entries(cl.out).sort((a, b) => equipMin(b[1]) + (b[1].mins.cooks || 0) - equipMin(a[1]) - (a[1].mins.cooks || 0)).map(([k, o]) => {
      const top = Object.entries(o.mins).filter(([r]) => r !== 'cooks' && cl.tot[r]).sort((a, b) => b[1] - a[1])[0], v = equipMin(o) + (o.mins.cooks || 0);
      return `<div class="row"><div class="row-main"><span class="b"><span class="name">${esc(C[k].n)}</span>
        <div class="capbar" role="img" aria-label="${Math.round(v)} minutes"><i class="cm" style="width:${(v / mx * 100).toFixed(1)}%"></i></div>
        <span class="meta">${Math.round(equipMin(o))} min on equipment${o.mins.cooks >= 1 ? ` · ${Math.round(o.mins.cooks)} cook minutes` : ''}${o.counter ? ` · ${Math.round(o.counter)} counter minutes, built to order` : ''}</span>
        ${top ? `<span class="meta">Most on the ${esc(lc(RESOURCES[top[0]].n))}: ${Math.round(top[1] / cl.tot[top[0]] * 100)} of every 100 of its minutes today</span>` : ''}</span></div></div>`; }).join('')}
    <p class="small" style="margin-top:8px">Read from the work pegged to each concept’s orders. A component shared with other outlets is split by how much of it each order takes. The rest of the building takes ${Math.round(equipMin(cl.rest))} equipment minutes. ${tag('CALCULATED')}</p>
    <div class="gh"><span class="eyebrow">In the seating</span><b>the shelf</b></div>
    ${(st => `<div class="row"><button class="row-main" data-a="stationOpen" data-id="shelf"><span class="b"><span class="name">${esc(st.n)}</span><span class="meta">This month: ${esc(HALL.shelf.themes[S.theme.i])}, set ${fmtDay(S.theme.at)}</span>
      <span class="flags">${setupPill(st)}${themeDue() ? pill('New theme due', 'amber') : ''}${tag('OBSERVED')}</span></span>${I.chev}</button></div>`)(stationOf('shelf'))}`;
}

/* the build rule, checked from the recipe's own lines: on the recipe page of anything that names one */
function buildSection(id) {
  const r = R(id);
  if (!r || !r.build || !SITE.builds || !SITE.builds[r.build]) return '';
  const b = buildCheck(id), g = (x, i) => `${esc(i ? labelName(x.m) : cap(labelName(x.m)))} ${Math.round(x.kg * 1000)} g`;
  return `<div class="sec-l" style="margin-top:34px"><span class="eyebrow">The build rule</span><span class="small">${esc(b.B.n.replace(/^The /, '').toLowerCase())}</span></div>
    ${b.rows.map(x => `<div class="rule"><b>${cap(numWord(x.n))} ${esc(lc(x.label))}${x.n > 1 ? 's' : ''} ${x.ok ? pill('Holds', 'sage') : pill('Breaks', 'coral')}</b>${x.have.length ? x.have.map(g).join(', ') : 'None in the recipe'}${x.ok ? '' : `. ${esc(x.why)}`}.</div>`).join('')}
    ${b.opt.map(x => `<div class="rule"><b>${esc(x.label)}, if wanted ${pill(x.have.length ? 'In the recipe' : 'Left out')}</b>${x.have.length ? x.have.map(g).join(', ') : 'Not used'}.</div>`).join('')}
    <p class="small" style="margin-top:8px">Read from the recipe’s lines each time it changes. An accent weighs no more than half the lighter primary. ${tag('CALCULATED')}</p>`;
}

/* a station's setup: where everything goes, what to check, and the signature */
SHEETS.station = () => {
  const st = stationOf(ui.sheet.id), su = st.setup, x = (S.stations || {})[st.key], set = isSet(st.key), tick = ui.sheet.tick || [], left = su.kit.length - tick.length;
  const opens = st.kind === 'concept' ? st.c.open.map(id => { const p = daypart(id); return `${p.n} ${fmtTime(atMin(0, p.from))} to ${fmtTime(atMin(0, p.to))}`; }).join('<br>') : `Every day, set by ${fmtTime(atMin(0, st.by))}`;
  const T = HALL.shelf.themes;
  return sheetHead(esc(st.n), esc(st.line), set ? `Set ${fmtTime(x.at)}` : `Setup · by ${fmtTime(atMin(0, st.by))}`) + `<div class="sh-b" data-scroll="sstation">
    <div class="kv">${kvf('Open', `<span>${opens}</span>`)}${kvf('Set', set ? `<span>${fmtTime(x.at)} by ${esc(STAFF[x.by] ? STAFF[x.by].name : 'the team')}</span>${tag('OBSERVED')}` : `<span class="blank">Not yet today</span>${tag('NOT RECORDED')}`)}
      ${st.key === 'juice' && R('concmint') ? kvf('Frozen blocks', `<span>${fmtQty(onHand('concmint'), 'ea', 'concmint')} on hand, two to a dispenser</span>${tag('OBSERVED')}`) : ''}</div>
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">Where everything goes</span><span class="small">${plural(su.place.length, 'place')}</span></div>
    ${su.place.map(([what, where, id], i) => `<div class="seq"><span class="sn">${i + 1}</span><span class="sb"><b>${esc(what)}</b><span>${esc(where)}</span></span>${id ? `<span class="sv">${placeState(id)}</span>` : ''}</div>`).join('')}
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">Check before it opens</span><span class="small">${set ? 'checked and signed' : `${tick.length} of ${su.kit.length}`}</span></div>
    ${su.kit.map((k, i) => `<button class="tick" data-a="stationTick" data-i="${i}" aria-pressed="${set || tick.includes(i)}"${set ? ' disabled' : ''}><i></i><span>${esc(k)}</span></button>`).join('')}
    ${su.notes.length ? `<div class="sec-l" style="margin-top:21px"><span class="eyebrow">Keep in mind</span></div>${su.notes.map(n => `<div class="rule">${esc(n)}.</div>`).join('')}` : ''}
    ${st.kind === 'shelf' ? `<div class="sec-l" style="margin-top:21px"><span class="eyebrow">This month’s theme</span><span class="small">changes on the first</span></div>
      <div class="rule"><b>${esc(T[S.theme.i])}</b>${S.theme.by && STAFF[S.theme.by] ? `${esc(STAFF[S.theme.by].name)} set it on` : 'Set on'} ${fmtDay(S.theme.at)}.${themeDue() ? ` It is ${monthName(S.theme.at)}’s. ${monthName(now())} opens a new one.` : ''}</div>
      ${themeDue() ? (can('theme') ? `<div class="links" style="margin-top:8px"><button class="link" data-a="themeNext">Change it to ${esc(lc(T[nextTheme()]))}</button></div>` : `<p class="small" style="margin-top:8px">A sous chef, the executive chef or the culinary director changes the theme.</p>`) : ''}
      <p class="small" style="margin-top:8px">The year’s turn: ${T.map((n, i) => i === S.theme.i ? `<b>${esc(n)}</b>` : esc(n)).join(', ')}.</p>` : ''}
  </div><div class="sh-f">${set ? `<p class="small grow">Signed. A change after this is written as its own event.</p>`
    : !can('batch') ? `<p class="small grow">A cook or a chef signs the setup.</p>`
    : left ? `<button class="btn primary grow" disabled>${plural(left, 'check')} to go</button>` : `<button class="btn primary grow" data-a="stationSign">Sign it set</button>`}</div>`;
};

/* order ahead for one item: the arithmetic of the pace, and what to do about it */
SHEETS.pace = () => {
  const d = S.demand.find(x => x.id === ui.sheet.id), pc = paceOf(d), r = R(d.item), t = now();
  const x = pc.state === 'ahead' ? raiseCheck(d, pc.raise) : null, ok = x && ['fits', 'floor'].includes(x.verdict) && x.by > t, cap2 = Math.max(d.q, pc.got);
  const steps = [
    ['Ordered so far', 'Counted as they arrive, each with a pickup slot', pc.got],
    ['Usually in by now', `${pc.share} of every 100 of the day’s orders, the last eight weeks`, `${pc.usual} of ${d.q}`],
    ['Where it points', pc.proj != null ? `${pc.got} is ${pc.share} of every 100 of a day of ${pc.proj}` : 'Read once 15 of every 100 are usually in', pc.proj != null ? pc.proj : 'Not yet'],
    ['Planned', d.raised ? `Raised from ${d.raised.from} at ${fmtTime(d.raised.at)}` : 'Today’s order-ahead forecast', d.q],
  ];
  const mine = aheadIn(d), sl = aheadSlots().map(m => [m, mine.filter(o => o.slot === m).length]).filter(z => z[1]);
  const say = { ahead: ok ? ['amber', `Raise it to ${pc.proj}.`, `The extra ${pc.raise} need this work started by ${fmtTime(x.by)}. ${x.verdict === 'floor' ? 'It uses the reserve floor: a chef decides.' : 'Every resource it needs keeps its floor.'}`]
      : ['', 'Too late to make more.', `${x && x.late.length ? `${R(x.late[0].rid).n} would have had to start ${when(x.late[0].start)}.` : 'The hubs have no room for it today.'} Cap order ahead at ${cap2}: the app takes no order past it, and every pickup already promised is kept.`],
    on: ['quiet', 'On pace.', 'The plan holds.'], behind: ['quiet', 'Running behind.', `It points to ${pc.proj}, against ${d.q} planned. Nothing is cut: what is not ordered ahead sells at the counter.`],
    early: ['quiet', 'Too early to read.', 'Before 15 of every 100 orders are usually in, a few orders say little.'], capped: ['quiet', `Capped at ${d.cap}.`, 'The app takes no order past it.'], closed: ['quiet', 'All in.', `Order ahead for lunch has closed with ${pc.got} orders.`] }[pc.state];
  return sheetHead(esc(r.n), `Order ahead · ${OUTLETS[d.outlet].n} · pickup from ${fmtTime(atMin(0, d.at))}`, PACE[pc.state][0]) + `<div class="sh-b" data-scroll="space">
    ${steps.map(([b, s, v], i) => `<div class="seq"><span class="sn">${i + 1}</span><span class="sb"><b>${b}</b><span>${s}</span></span><span class="sv">${v}</span></div>`).join('')}
    <div class="callout ${say[0]}" style="margin-top:21px"><b>${say[1]}</b> ${say[2]} ${tag('FORECAST')}</div>
    ${ok ? `<div class="sec-l" style="margin-top:21px"><span class="eyebrow">It would add</span><span class="small">planned on the board as it stands</span></div>
      ${[...x.p.wos].sort((a, b) => a.start - b.start).map(w => `<div class="ln"><span class="lq">${fmtTime(w.start)}</span><span class="lnn">${esc(R(w.rid).n)}<small>${qtyOf(w.rid, w.q)} · ${KITCHENS[R(w.rid).kitchen].n}</small></span></div>`).join('')}` : ''}
    ${sl.length ? `<div class="sec-l" style="margin-top:21px"><span class="eyebrow">Pickup slots</span><span class="small">its orders so far</span></div>
      ${sl.map(([m, n]) => `<div class="ln"><span class="lq">${fmtTime(atMin(0, m))}</span><span class="lnn">${plural(n, 'order')}</span></div>`).join('')}` : ''}
  </div>${pc.state === 'ahead' && can('demand') ? `<div class="sh-f"><button class="btn primary grow" data-a="${ok ? 'paceRaise' : 'paceCap'}">${ok ? `Raise to ${pc.proj}` : `Cap at ${cap2}`}</button></div>`
    : pc.state === 'ahead' ? `<div class="sh-f"><p class="small grow">A sous chef or the executive chef raises or caps the plan.</p></div>` : '<div class="sh-pad"></div>'}`;
};

Object.assign(A, {
  hallGo() { ui.tab = 'make'; ui.makeView = HALL ? 'hall' : 'board'; ui.sheet = null; resetScroll.add('main'); go('main'); },
  stationOpen(d) { if (!stationOf(d.id)) return; openSheet('station', { id: d.id, tick: [] }, !!ui.sheet); },
  stationTick(d) { if (isSet(ui.sheet.id)) return; const i = +d.i, tk = ui.sheet.tick; ui.sheet.tick = tk.includes(i) ? tk.filter(x => x !== i) : [...tk, i]; render(); },
  stationSign() {
    const st = stationOf(ui.sheet.id);
    if (!st || !can('batch') || isSet(st.key) || ui.sheet.tick.length < st.setup.kit.length) return;
    signStation(st.key, S.user, now()); changed(); toast(`${cap(stationWord(st))} is set, signed by you.`); render();
  },
  themeNext() { if (!can('theme') || !themeDue()) return; changeTheme(S.user, now()); changed(); toast(`The shelf’s theme is now ${lc(HALL.shelf.themes[S.theme.i])}.`); render(); },
  paceOpen(d) { if (!S.demand.some(x => x.id === d.id)) return; openSheet('pace', { id: d.id }, !!ui.sheet); },
  paceRaise() {
    const d = S.demand.find(x => x.id === ui.sheet.id), pc = paceOf(d);
    if (!can('demand') || pc.state !== 'ahead') return;
    const x = raiseCheck(d, pc.raise);
    if (!['fits', 'floor'].includes(x.verdict) || x.by <= now()) return;
    const res = raiseAhead(d, S.user); changed(); ui.sheet = null;
    toast(`Raised from ${res.from} to ${res.to}. ${plural(res.wos.length, 'work order')} added to the board.`); render();
  },
  paceCap() {
    const d = S.demand.find(x => x.id === ui.sheet.id);
    if (!can('demand') || paceOf(d).state !== 'ahead') return;
    const c = capAhead(d, S.user); changed(); ui.sheet = null; toast(`Order ahead capped at ${c}. The app takes no order past it.`); render();
  },
});

/* the lotus, where a site has a hall */
if (HALL) Object.assign(ASK, {
  ahead: { q: 'Is order ahead running to plan?', a: () => [...aheadLines().map(d => { const x = paceOf(d);
      return [`${R(d.item).n}: ${x.got} ordered, ${x.proj != null ? `pointing to ${x.proj}` : 'too early to read'}`, `${PACE[x.state][0]}. A usual day has ${x.usual} by now; ${d.q} planned.`, 'FORECAST']; }),
    (s => [s.some(x => x.n >= x.cubbies) ? `Full: ${s.filter(x => x.n >= x.cubbies).map(x => fmtTime(atMin(0, x.m))).join(', ')}` : 'No pickup slot is full', `${sum(s, x => x.n)} orders across ${plural(s.length, 'slot')} of ${HALL.ahead.slots.cubbies} cubbies.`, 'OBSERVED'])(slotLoad())] },
  concepts: { q: 'Which concept takes the most kitchen time?', a: () => { const cl = conceptLoad();
    return Object.entries(cl.out).sort((a, b) => equipMin(b[1]) - equipMin(a[1])).map(([k, o]) => [`${HALL.concepts[k].n}: ${Math.round(equipMin(o))} minutes on equipment`,
      `${o.portions} portions today${o.mins.cooks >= 1 ? `, ${Math.round(o.mins.cooks)} cook minutes` : ''}${o.counter ? `, and ${Math.round(o.counter)} counter minutes, built to order` : ''}.`, 'CALCULATED']); } },
});
Object.assign(MAY_WORDS, { demand: 'raise or cap an order-ahead plan', theme: 'change a display’s theme' });
