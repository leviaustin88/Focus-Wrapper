/* ==========================================================================
   OUI CHEF, Make › Flow: the building's day on its lifts. What rides lift A up, when, with how many carts,
   and whether lunch is on its floors before the peak; what lift B brings down. Only where a site has a flow.
   ========================================================================== */
const FLOW_RULES = [
  ['Clean up, dirty down', 'Finished food and supplies ride lift A up. Wares, waste and empties ride lift B down. The two never share a car.'],
  ['Hubs make, floors finish', 'Bulk work is done in the hubs. A service kitchen upstairs finishes and cooks to order. A protected kitchen is never given bulk prep: the plan refuses it.'],
  ['Build before demand', 'Lunch is on its floor before the peak. The peak carries one cart at a time, to top up and to bring returns down.'],
  ['Every run is planned backward', 'From the moment its food is needed on its floor, through the lift, to the kitchen that makes it, to the batch that starts it.'],
];

function runRow(run) {
  const p = runProj(run), st = runState(run);
  const send = canSend(run) ? `<button class="btn sm" data-a="runSend" data-id="${esc(run.id)}">Send</button>` : '';
  return `<div class="row ${p.received ? 'done' : ''}"><button class="row-main" data-a="runOpen" data-id="${esc(run.id)}">${tcol(p.sent ? p.depart : run.depart)}
    <span class="b"><span class="name">${esc(runTo(run))} <span class="qty">${plural(run.carts, 'cart')}</span></span>
    <span class="meta">${cap(floorWord(run.fromFloor))} to ${floorWord(run.to)}${run.stops > 1 ? `, ${run.stops} stops` : ''} · needed by ${fmtTime(run.landBy)}</span>
    <span class="meta">${esc(cap(runWhat(run)))}</span>
    <span class="flags">${pill(st[0], st[1])}${run.mise ? pill('Mise en place') : ''}${!p.sent && p.slipped ? pill('Now leaves ' + fmtTime(p.depart), 'amber') : ''}${run.parts > 1 ? pill(`Part ${run.part} of ${run.parts}`) : ''}</span></span></button>${send}</div>`;
}

function flowView() {
  const t = now(), runs = liftPlan(0), b = buildShare(), cur = phaseAt(minOf(t)), sent = runs.filter(r => runTr(r)).length;
  const next = runs.filter(r => !runTr(r) && runProj(r).depart >= t - 5 * MIN)[0];
  const d0 = atMin(0, FLOW.phases[0].from), span = atMin(0, FLOW.phases[FLOW.phases.length - 1].to) - d0;
  const tomorrow = liftPlan(1);
  return `${b ? `<div class="promise"><b>${b.proj}<small>of 100</small></b><span>portions on their floor by ${fmtTime(b.by)}, ${t < b.by ? 'as the board now runs' : 'as it ran'}. The target is ${FLOW.buildShare}.</span>${tag('CALCULATED')}</div>` : ''}
    <div class="figs"><div><b>${b ? b.planned : 0}<small>of 100</small></b><span class="l">Planned by ${fmtTime(atMin(0, FLOW.buildBy))}</span>${tag('CALCULATED')}</div>
      <div><b>${sent}<small>of ${runs.length}</small></b><span class="l">Runs sent</span>${tag('OBSERVED')}</div>
      <div><b>${next ? fmtT(runProj(next).depart)[0] : 'None'}${next ? `<small>${fmtT(runProj(next).depart)[1]}</small>` : ''}</b><span class="l">Next run up</span>${tag('CALCULATED')}</div></div>
    ${b && b.proj < FLOW.buildShare && t < b.by ? `<div class="callout" style="margin-top:21px"><b>The build slips.</b> ${b.late.length ? `Late: ${esc(b.late.map(r => `${lc(runWhat(r))} for ${OUTLETS[r.outlet].n}`).join('; '))}. ` : ''}Start what they wait on, or send them on an earlier lift.</div>` : ''}
    <div class="lane" role="img" aria-label="The day on lift A, by phase">${FLOW.phases.map(p => `<i class="c${p.carts}" style="width:${((p.to - p.from) * MIN / span * 100).toFixed(2)}%"></i>`).join('')}<b class="now" style="left:${Math.max(0, Math.min(100, (t - d0) / span * 100)).toFixed(2)}%"></b></div>
    <p class="small">${cur ? `Now: ${esc(cur.n.toLowerCase())}. ${esc(cur.note)}` : 'Before the first phase. Nothing rides yet.'}</p>
    <div class="gh"><span class="eyebrow">${FLOW.lifts.A.n}</span><b>${plural(runs.length, 'run')} up today</b></div>
    ${runs.map(runRow).join('') || `<div class="empty"><b>Nothing rides up today</b>Every order is made on the floor it is served on.</div>`}
    ${tomorrow.length ? `<p class="small" style="margin-top:8px">Tomorrow: ${plural(tomorrow.length, 'run')}, the first at ${fmtTime(tomorrow[0].depart)}.</p>` : ''}
    <div class="gh"><span class="eyebrow">${FLOW.lifts.B.n}</span><b>returns, down</b></div>
    ${returnsPlan().map(x => `<div class="row"><div class="row-main">${tcol(x.at)}<span class="b"><span class="name">${esc(x.what)}</span><span class="meta">${x.from == null ? 'Every floor' : cap(floorWord(x.from))} to the dock · lift B only</span></span></div></div>`).join('')}
    ${recoveryRow()}
    <p class="small" style="margin-top:8px">Planned from when each service ends. The dock records what comes down${RECOVERY ? '; the recovery room weighs in the grounds' : ''}.</p>
    ${fold('phases', 'The day on lift A', `<b>${plural(FLOW.phases.length, 'phase')}</b>`, FLOW.phases.map(p => `<div class="row"><div class="row-main">${tcol(atMin(0, p.from))}<span class="b"><span class="name">${esc(p.n)}</span>
      <span class="meta">${esc(p.note)}</span><span class="meta">${p.carts ? `Up to ${plural(p.carts, 'cart')} a run up${p.gap ? `, ${p.gap} minutes apart` : ''}` : 'Nothing goes up'} · until ${fmtTime(atMin(0, p.to))}</span>
      ${cur === p ? `<span class="flags">${pill('Now', 'signal')}</span>` : ''}</span></div></div>`).join(''))}
    <div class="gh"><span class="eyebrow">How the building moves</span><b>${FLOW_RULES.length} rules</b></div>
    ${FLOW_RULES.map(([h, d]) => `<div class="rule"><b>${h}</b>${d}</div>`).join('')}`;
}

/* one run: what it carries, when it leaves and lands, and what it is waiting on */
SHEETS.run = () => {
  const run = runById(ui.sheet.id);
  if (!run) return sheetHead('This run has changed', 'The plan moved since it was opened. Open it again from the flow.', 'Lift A') + `<div class="sh-pad"></div>`;
  const p = runProj(run), tr = runTr(run), ws = runWos(run), ph = FLOW.phases.find(x => x.id === run.phase), t = now();
  const built = !run.mise && run.at >= FLOW.buildBy && run.landBy <= atMin(run.day, FLOW.buildBy);
  return sheetHead(`The ${fmtTime(run.depart)} lift to ${esc(runTo(run))}`, `${KITCHENS[run.from].n}, ${floorWord(run.fromFloor)} to ${floorWord(run.to)}${run.parts > 1 ? ` · part ${run.part} of ${run.parts}` : ''}`, runState(run)[0]) + `<div class="sh-b" data-scroll="srun">
    <div class="kv">
      ${kvf('Leaves', `<span>${tr ? `Sent ${when(tr.at)}` : p.slipped ? `${fmtTime(run.depart)} planned, now about ${fmtTime(p.depart)}` : when(run.depart)}</span>`)}
      ${kvf('Lands', `<span>${p.received ? `Received ${when(p.received)}` : `About ${fmtTime(p.land)}`}</span>${tag(p.received ? 'OBSERVED' : 'CALCULATED')}`)}
      ${kvf('Needed', `<span>On ${floorWord(run.to)} by ${fmtTime(run.landBy)}: ${run.mise ? `an hour before service at ${fmtTime(atMin(run.day, run.at))}` : built ? `lunch is built by ${fmtTime(atMin(run.day, FLOW.buildBy))}` : `${FLOW.stage} minutes before service at ${fmtTime(atMin(run.day, run.at))}`}</span>`)}
      ${kvf('Carts', `<span>${run.carts} of ${MAX_CARTS} a car holds${ph ? ` · ${lc(ph.n)}, up to ${ph.carts}` : ''}</span>`)}
      ${kvf('Ride', `<span>${run.off} min: ${LOAD} to load, ${ride(run.fromFloor, run.to)} up, ${STOP} at ${run.stops > 1 ? `each of ${run.stops} stops` : 'the stop'}</span>`)}
    </div>
    ${p.late && !tr ? `<div class="callout" style="margin-top:21px"><b>It lands late.</b> ${p.micro ? `Inside the peak only one cart rides at a time, so ${run.carts} carts land by ${fmtTime(p.land)}.` : `About ${fmtTime(p.land)}, ${Math.round((p.land - run.landBy) / MIN)} minutes after it is needed.`} Start what it waits on, or send part of it earlier.</div>` : ''}
    ${run.bad ? `<div class="callout" style="margin-top:21px"><b>No run fits on lift A.</b> Every phase that lets ${plural(run.carts, 'cart')} ride is taken or past. Split it, or carry it by hand with a chef’s decision.</div>` : ''}
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">${run.mise ? 'Mise en place for' : 'Carries'}</span><span class="small">${run.mise ? 'components, by weight' : plural(run.portions, 'portion')}</span></div>
    ${run.lines.map(([i, q]) => `<div class="ln"><span class="lq">${q}</span><span class="lnn">${esc(R(i).n)}<small>${allergenList(i).join(', ') || 'No listed allergens'}</small></span></div>`).join('')}
    ${ws.length ? `<div class="sec-l" style="margin-top:21px"><span class="eyebrow">Waiting on</span><span class="small">${p.ready && p.ready > t && !tr ? `ready about ${fmtTime(p.ready)}` : 'made'}</span></div>${ws.map(woRow).join('')}` : ''}
  </div><div class="sh-f">${tr ? `<button class="btn grow" data-a="trOpen" data-id="${tr.id}">Open the transfer</button>` : canSend(run) ? `<button class="btn primary grow" data-a="runSend" data-id="${esc(run.id)}">Send it on lift A</button>`
    : `<p class="small grow">${!can('batch') ? 'The line sends a run.' : runReady(run) > t ? 'It is sent once what it carries is made.' : run.depart - t > 60 * MIN ? 'It is sent within the hour before it leaves.' : 'Nothing goes up on the lift now.'}</p>`}</div>`;
};
