/* ==========================================================================
   OUI CHEF, Make: the board of work orders, capacity in five states, the network of kitchens and outlets,
   and in-room dining. A cook sees the next batch and one button; a sous sees the whole day.
   ========================================================================== */

const nextBatch = w => w.batches.find(b => b.state === 'started') || w.batches.find(b => b.state === 'planned' || b.state === 'released');
const readyAt = (w, b) => (b.startedAt || b.start) + R(w.rid).dur * MIN;

function woRow(w) {
  const r = R(w.rid), st = woState(w), nb = nextBatch(w), t = now(), done = w.batches.filter(b => b.state === 'done').length;
  let act = '', left;
  if (st === 'done') left = tcol(w.batches[w.batches.length - 1].doneAt);
  else if (nb.state === 'started') left = `<span class="t">${fmtT(readyAt(w, nb))[0]}<small>READY</small></span>`;
  else left = tcol(nb.start, { late: true });
  if (can('batch') && nb) act = nb.state === 'started' ? `<button class="btn sm" data-a="finishOpen" data-id="${w.id}" data-n="${nb.n}">Finish</button>`
    : nb.start - t < 3 * 3600000 ? `<button class="btn sm" data-a="batchStart" data-id="${w.id}" data-n="${nb.n}">Start</button>` : '';
  const late = nb && nb.state !== 'started' && nb.start < t;
  return `<div class="row ${st === 'done' ? 'done' : ''}"><button class="row-main" data-a="woOpen" data-id="${w.id}">${left}
    <span class="b"><span class="name">${esc(r.n)} <span class="qty">${qtyOf(w.rid, w.q)}</span></span>
    <span class="meta">${w.id} · ${KITCHENS[w.kitchen].n}${w.batches.length > 1 ? ` · ${done} of ${nBatches(w.batches.length)} done` : ''}</span>
    <span class="meta">${esc(w.dawn ? 'Dawn run for the counters' : cap(pegLine(w)))}</span>
    <span class="flags">${late ? pill('Late to start', 'amber') : bPill(st)}${w.added ? pill('Added', 'signal') : ''}</span></span></button>${act}</div>`;
}

function board() {
  const t = now(), k = ui.makeKitchen, ws = S.wos.filter(w => k === 'all' || w.kitchen === k);
  const open = ws.filter(w => woState(w) !== 'done'), done = ws.filter(w => woState(w) === 'done' && dayOf(w.start) <= 0);
  const nb = w => nextBatch(w), at = w => nb(w).state === 'started' ? readyAt(w, nb(w)) : nb(w).start;
  open.sort((a, b) => at(a) - at(b));
  let groups;
  if (pref('board') === 'kitchen') groups = Object.entries(KITCHENS).filter(([id]) => k === 'all' || id === k).map(([id, K]) => [K.n, open.filter(w => w.kitchen === id)]);
  else groups = [
    ['On the line', open.filter(w => nb(w).state === 'started')],
    ['Next two hours', open.filter(w => nb(w).state !== 'started' && nb(w).start - t <= 2 * 3600000)],
    ['Later today', open.filter(w => nb(w).state !== 'started' && nb(w).start - t > 2 * 3600000 && dayOf(nb(w).start) === 0)],
    ['Tomorrow', open.filter(w => nb(w).state !== 'started' && dayOf(nb(w).start) >= 1)],
  ];
  return `<div class="chips" style="margin-top:21px">${[['all', 'All'], ...Object.entries(KITCHENS).map(([id, K]) => [id, K.n.replace(' kitchen', '')])].map(([v, l]) => `<button class="chip" data-a="makeKitchen" data-v="${v}" aria-pressed="${k === v}">${l}</button>`).join('')}</div>
    ${groups.filter(g => g[1].length).map(([l, list]) => `<div class="gh"><span class="eyebrow">${l}</span><b>${plural(list.length, 'work order')}</b></div>${list.map(woRow).join('')}`).join('') || `<div class="empty"><b>The board is clear</b>Nothing left to make here today.</div>`}
    ${done.length ? fold('woDone', 'Done', `<b>${done.length}</b>`, done.sort((a, b) => b.start - a.start).map(woRow).join('')) : ''}`;
}

function capView() {
  const rows = Object.keys(RESOURCES).map(k => capacity(k)).filter(c => c.available > 0).sort((a, b) => a.ratio - b.ratio), bc = rows[0];
  return `<div class="callout ${bc.head < 0 ? '' : 'amber'}" style="margin-top:21px"><b>${esc(bc.n)} set the pace today.</b> ${Math.round(Math.max(0, bc.head))} minutes free above a floor of ${Math.round(bc.floor)}. ${bc.head < 0 ? 'The floor is already in use: add nothing without a decision.' : 'Anything added that needs them is checked here first.'}</div>
    <div class="links" style="margin:13px 0 0"><button class="link" data-a="whatIfOpen">What if we add an event</button></div>
    <div class="gh"><span class="eyebrow">Resources</span><b>to the end of each one’s day</b></div>
    ${rows.map(c => `<div class="row"><button class="row-main" data-a="capOpen" data-id="${c.rid}"><span class="b"><span class="name">${esc(c.n)}</span>
      ${capBar(c)}<span class="meta">${Math.round(c.committed)} of ${Math.round(c.available)} min committed · ${Math.round(Math.max(0, c.head))} free above the floor${c.down ? ` · ${Math.round(c.down)} down` : ''}</span></span></button></div>`).join('')}
    <div class="legend"><span><i class="cm"></i>Committed</span><span><i class="rs"></i>Free</span><span><i class="fl"></i>Floor</span><span><i class="dn"></i>Down</span></div>`;
}

function networkView() {
  const t = now();
  return `<div class="gh" style="margin-top:21px"><span class="eyebrow">Kitchens</span><b>make</b></div>
    ${Object.entries(KITCHENS).map(([id, K]) => { const ws = S.wos.filter(w => w.kitchen === id && dayOf(w.start) <= 0), d = ws.filter(w => woState(w) === 'done').length;
      return `<div class="row"><button class="row-main" data-a="makeKitchenGo" data-v="${id}"><span class="b"><span class="name">${K.n}</span><span class="meta">${d} of ${plural(ws.length, 'work order')} done today · ${ws.filter(w => woState(w) === 'started').length} on the line</span></span>${I.chev}</button></div>`; }).join('')}
    <div class="gh"><span class="eyebrow">Outlets</span><b>serve</b></div>
    ${Object.entries(OUTLETS).map(([id, o]) => { const ds = S.demand.filter(d => d.day === 0 && d.outlet === id), tr = S.transfers.find(x => x.to === id);
      const next = ds.filter(d => atMin(0, d.at) > t).sort((a, b) => a.at - b.at)[0];
      return `<div class="row"><button class="row-main" data-a="outletOpen" data-id="${id}" data-day="0"><span class="b"><span class="name">${o.n}</span><span class="meta">${esc(o.line)}</span>
        <span class="meta">${sum(ds, d => d.q)} portions today${next ? ` · next at ${fmtTime(atMin(0, next.at))}` : ''}</span>
        <span class="flags">${tr ? (tr.received ? pill('Received ' + fmtTime(tr.received), 'sage') : pill('Not confirmed', 'amber')) : ''}${tag(ds.some(d => d.basis === 'FORECAST') ? 'FORECAST' : 'COMMITTED')}</span></span>${I.chev}</button></div>`; }).join('')}`;
}

const IRD_ITEMS = ['benedict', 'ftoast', 'croiss', 'salmonplate'];
function irdView() {
  const item = ui.irdItem || 'benedict', floor = ui.irdFloor || 14, p = irdPromise(item, floor), t = now();
  const out = S.ird.trays.filter(x => x.state === 'out'), late = out.filter(x => t - x.out > TRAY_LIMIT * MIN), dirty = S.ird.trays.filter(x => x.state === 'dirty');
  return `<div class="chips" style="margin-top:21px">${IRD_ITEMS.map(id => `<button class="chip" data-a="irdItem" data-v="${id}" aria-pressed="${item === id}">${esc(R(id).n)}</button>`).join('')}</div>
    <div class="setrow"><div><b>Floor</b><span>The lift takes ${p.travel} minutes to get there</span></div>${stepper('irdFloor', 'f', floor)}</div>
    <div class="promise"><b>${p.total}<small>min</small></b><span>to the door of a room on floor ${floor}</span>${tag('CALCULATED')}</div>
    <div class="kv">
      ${kvf('Station', p.station ? `<span>Free in ${p.station} min</span>` : '<span>Free now</span>')}
      ${kvf('Cook', `<span>${p.ready - p.station} min to cook and plate</span>`)}
      ${kvf('Runner', p.runner ? `<span>Back in ${p.runner} min</span>${p.bound === 'runner' ? pill('Sets the time', 'amber') : ''}` : '<span>One is free</span>')}
      ${kvf('Tray', p.trays ? `<span>${p.trays} clean</span>` : `<span>None clean</span>${pill('Wash trays', 'coral')}`)}
      ${kvf('Portions', p.portions > 0 ? `<span>${p.portions} can be made from stock</span>` : `<span>None from stock</span>${pill('86 it', 'coral')}`)}
    </div>
    <div class="links" style="margin-top:13px"><button class="link" data-a="irdPromise">Promise ${p.total} minutes to a guest</button></div>
    <div class="gh"><span class="eyebrow">Trays</span><b>${S.ird.trays.length} in the cycle</b></div>
    <div class="figs"><div><b>${S.ird.trays.length - out.length - dirty.length}</b><span class="l">Clean</span>${tag('OBSERVED')}</div><div><b>${out.length}</b><span class="l">In rooms</span>${tag('OBSERVED')}</div><div><b>${dirty.length}</b><span class="l">To wash</span>${tag('OBSERVED')}</div></div>
    ${late.length ? `<div class="callout amber" style="margin-top:21px"><b>${plural(late.length, 'tray')} out more than ${TRAY_LIMIT} minutes.</b> Floors ${[...new Set(late.map(x => x.floor))].sort((a, b) => a - b).join(', ')}.</div>
      <div class="links" style="margin-top:8px"><button class="link" data-a="traysCollect">Record ${late.length === 1 ? 'it' : 'all ' + numWord(late.length)} as collected</button></div>` : ''}
    ${dirty.length ? `<div class="links" style="margin-top:8px"><button class="link plain" data-a="traysWash">${plural(dirty.length, 'tray')} washed and back</button></div>` : ''}`;
}

TABS.make = () => {
  const t = now(), v = ui.makeView, open = S.wos.filter(w => woState(w) !== 'done' && dayOf(nextBatch(w).start) <= 0).length;
  return page(`<div class="scroll" data-scroll="main">
    ${head(FLOW ? `${VENUE.name} · ${plural(Object.values(KITCHENS).filter(K => !K.nonfood).length, 'kitchen')} · ${plural(Object.keys(OUTLETS).length, 'outlet')}` : Object.values(KITCHENS).map(K => K.n).join(' · '), 'Make', { sub: `<span class="asof">${plural(open, 'work order')} open today</span>` })}
    ${tabsRow('makeView', v, SITE.makeTabs)}
    ${v === 'cap' ? capView() : v === 'net' ? networkView() : v === 'ird' && S.ird ? irdView() : v === 'flow' && FLOW ? flowView() : v === 'pars' ? parsView() : v === 'hall' && HALL ? hallView() : board()}
  </div>`);
};

/* ---------- sheets ---------- */
SHEETS.wo = () => {
  const w = woById(ui.sheet.id), r = R(w.rid), st = woState(w), nb = nextBatch(w), t = now();
  const sc = nb ? scale(w.rid, nb.q) : null;
  return sheetHead(esc(r.n), `${w.id} · ${qtyOf(w.rid, w.q)} · ${KITCHENS[w.kitchen].n}`, BSTATE[st][0]) + `<div class="sh-b" data-scroll="swo">
    <div class="kv">
      ${kvf('For', `<span>${esc(w.dawn ? 'The counters, sent at 7:50 AM' : cap(pegLine(w)))}</span>`)}
      ${kvf('Needed', `<span>On the line by ${when(w.due)}</span>`)}
      ${r.kind === 'prep' && !w.dawn ? kvf('Netted', `<span>${qtyOf(w.rid, w.gross)} asked · ${qtyOf(w.rid, w.have)} on hand · ${qtyOf(w.rid, w.q)} to make</span>${tag('CALCULATED')}`) : ''}
      ${kvf('Recipe', `<span>Version ${r.v} · ${fmtDur(r.dur)} start to ready${r.lead ? ' · ' + esc(lc(r.lead)) : ''}</span>`)}
      ${allergenList(w.rid).length ? kvf('Allergens', al(w.rid)) : kvf('Allergens', '<span>None of the fourteen</span>')}
    </div>
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">Batches</span></div>
    ${w.batches.map(b => { let act = '';
      if (can('batch')) act = b.state === 'started' ? `<button class="btn sm" data-a="finishOpen" data-id="${w.id}" data-n="${b.n}">Finish</button>` : (b.state === 'planned' || b.state === 'released') && b === nb ? `<button class="btn sm" data-a="batchStart" data-id="${w.id}" data-n="${b.n}">Start</button>` : b.state === 'done' && r.cool && !b.temp ? `<button class="btn sm" data-a="tempOpen" data-id="${w.id}:${b.n}">Log cooling</button>` : '';
      const line = b.state === 'done' ? `Made ${fmtTime(b.doneAt)}${b.yieldQ != null ? ` · ${qtyOf(w.rid, b.yieldQ)} measured` : ''}${b.temp ? ` · ${b.temp.c} °C at ${fmtTime(b.temp.at)}` : ''}${b.lot ? ' · lot ' + b.lot : ''}`
        : b.state === 'started' ? `Started ${fmtTime(b.startedAt)} by ${esc(STAFF[b.by] ? STAFF[b.by].name : 'the team')} · ready ${fmtTime(readyAt(w, b))}` : `Start ${when(b.start)} · ready ${when(b.start + r.dur * MIN)}`;
      return `<div class="row"><div class="row-main"><span class="t">${b.n}<small>BATCH</small></span><span class="b"><span class="name">${qtyOf(w.rid, b.q)}</span><span class="meta">${line}</span><span class="flags">${bPill(b.state)}${b.state !== 'done' && b.start < t && b.state !== 'started' ? pill('Late to start', 'amber') : ''}</span></span></div>${act}</div>`; }).join('')}
    ${sc ? `<div class="sec-l" style="margin-top:21px"><span class="eyebrow">For batch ${nb.n}</span><span class="small">checked against stock now</span></div>
      ${sc.lines.map(x => { const id = lineId(x.l), have = onHand(id), q = x.l.q * nb.q / r.out, short = have + 1e-6 < q;
        return `<div class="ln"><span class="lq">${fmtQty(q, lineUnit(x.l), id)}</span><span class="lnn">${esc(lineName(x.l))}${x.chef ? '<small>Set by the chef per batch</small>' : ''}</span>${short ? pill('Short ' + fmtQty(q - have, lineUnit(x.l), id), 'coral') : pill('In stock', 'sage')}</div>`; }).join('')}` : ''}
    ${r.steps ? `<div class="sec-l" style="margin-top:21px"><span class="eyebrow">Method</span><span class="small">${esc(r.commit)} commits the inputs</span></div><ol class="steps">${r.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}
  </div><div class="sh-f"><button class="btn grow" data-a="recipeOpen" data-id="${w.rid}">Open the recipe</button>${r.kind === 'item' && !r.mto && w.batches.some(b => b.state === 'done') ? (b => `<button class="btn" data-a="labelOpen" data-id="${w.rid}" data-wo="${w.id}" data-b="${b.n}">Label</button>`)(w.batches.filter(b => b.state === 'done').pop()) : ''}${can('release') && st === 'planned' && !w.released ? `<button class="btn" data-a="woRelease" data-id="${w.id}">Release</button>` : ''}</div>`;
};

/* finishing a batch: what came out, weighed */
SHEETS.finish = () => {
  const w = woById(ui.sheet.id), b = w.batches.find(x => x.n === +ui.sheet.n), r = R(w.rid), q = ui.sheet.q;
  const short = q < b.q * 0.95;
  return sheetHead(`Finish batch ${b.n}`, `${esc(r.n)} · ${qtyOf(w.rid, b.q)} planned`, w.id) + `<div class="sh-b">
    <div class="setrow"><div><b>Measured</b><span>${r.u === 'kg' ? 'Weighed after cooking' : 'Counted off the line'}</span></div>${stepper('finishQ', 'q', qtyOf(w.rid, q), { step: r.u === 'kg' ? 0.1 : 1 })}</div>
    ${short ? `<div class="callout amber" style="margin-top:13px"><b>Short of the plan.</b> ${qtyOf(w.rid, b.q - q)} less than the recipe expects. The plan for what this feeds is netted again from what you weigh.</div>` : ''}
    ${r.cool ? `<p class="small" style="margin-top:13px">This batch is cooled. Its cooling temperature is due within two hours of now.</p>` : ''}
  </div><div class="sh-f"><button class="btn primary grow" data-a="batchDone" data-id="${w.id}" data-n="${b.n}">Record ${qtyOf(w.rid, q)}</button></div>`;
};

/* a cooling or receiving temperature, read off the probe */
SHEETS.temp = () => {
  const c = ui.sheet.c, lim = ui.sheet.limit, over = c > lim;
  return sheetHead(ui.sheet.title, ui.sheet.sub, ui.sheet.point === 'cooling' ? 'Cooling log' : 'Receiving log') + `<div class="sh-b">
    <div class="setrow"><div><b>Probe reading</b><span>${lim} °C or colder</span></div>${stepper('tempC', 'c', c.toFixed(1) + ' °C', { step: 0.5 })}</div>
    ${over ? `<div class="callout" style="margin-top:13px"><b>Over the limit.</b> Recording it writes a failed control. ${ui.sheet.point === 'cooling' ? 'The batch goes on hold until a chef decides.' : 'The lot goes on hold until a chef decides.'}</div>` : ''}
  </div><div class="sh-f"><button class="btn primary grow" data-a="tempSave">Record ${c.toFixed(1)} °C</button></div>`;
};

SHEETS.cap = () => {
  const c = capacity(ui.sheet.id), res = RESOURCES[c.rid], hrs = hourly(c.rid), mx = Math.max(1, ...hrs.map(h => Math.max(h.avail, h.load)));
  const local = S.floor.local[c.rid] != null;
  return sheetHead(esc(c.n), esc(res.why), KITCHENS[res.kitchen].n) + `<div class="sh-b" data-scroll="scap">
    ${capBar(c)}
    <div class="kv" style="margin-top:8px">
      ${kvf('Theoretical', `<span class="mono">${Math.round(c.theo)} min</span><span class="small">${res.roster ? 'Cooks on the roster' : plural(res.units, 'unit')}, to ${fmtTime(atMin(0, res.to))}</span>`)}
      ${kvf('Validated', `<span class="mono">${Math.round(c.validated)} min</span><span class="small">${res.valid} kept of every 100, as proven here</span>`)}
      ${kvf('Available', `<span class="mono">${Math.round(c.available)} min</span>${c.down ? `<span class="small">${Math.round(c.down)} down</span>` : ''}`)}
      ${kvf('Committed', `<span class="mono">${Math.round(c.committed)} min</span><span class="small">by the board</span>`)}
      ${kvf('Reserve', `<span class="mono">${Math.round(c.reserve)} min</span><span class="small">${Math.round(c.floor)} of it held as the floor</span>`)}
    </div>
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">By the hour</span><span class="small">committed against available</span></div>
    <div class="hours" role="img" aria-label="Load by the hour">${hrs.map(h => `<div class="${h.load > h.avail ? 'over' : ''} ${h.a <= now() && now() < h.a + 3600000 ? 'cur' : ''}"><i class="av" style="height:${(Math.max(0, h.avail) / mx * 100).toFixed(1)}%"></i><i class="ld" style="height:${(Math.min(h.load, mx) / mx * 100).toFixed(1)}%"></i><span>${fmtT(h.a)[0].replace(':00', '')}</span></div>`).join('')}</div>
    ${DOWN.filter(d => d.r === c.rid).map(d => `<div class="rule"><b>${esc(d.why)}</b>${fmtTime(atMin(0, d.from))} to ${fmtTime(atMin(0, d.to))} · ${plural(d.units, res.roster ? 'cook' : 'unit')}</div>`).join('')}
    <div class="setrow"><div><b>Reserve floor</b><span>${local ? 'Set for this resource' : 'The house default'}: minutes held back of every 100</span></div>${stepper('floorStep', c.rid, floorFor(c.rid), { step: 5, lock: !can('floorLocal') })}</div>
    ${local && can('floorLocal') ? `<div class="links"><button class="link plain" data-a="floorClear" data-k="${c.rid}">Use the house default, ${S.floor.all}</button></div>` : ''}
    ${!can('floorLocal') ? `<p class="small" style="margin-top:8px">An executive chef or the culinary director sets the floor.</p>` : ''}
  </div><div class="sh-f"><button class="btn grow" data-a="whatIfOpen">What if we add an event</button></div>`;
};

const WHATIF_ITEMS = ['bowlconf', 'bowlplant', 'wrap', 'salad', 'granolacup'];
const WHATIF_AT = [11 * 60 + 30, 12 * 60 + 30, 14 * 60, 17 * 60, 19 * 60];
SHEETS.whatif = () => {
  const s = ui.sheet, x = whatIf(s.item, s.q, s.at), past = atMin(0, s.at) <= now();
  const bad = past || ['no', 'late', 'lift'].includes(x.verdict), alt = bad ? earliestFit(s.item, s.q, WHATIF_AT) : null, L = x.lift;
  const words = { fits: ['It fits.', 'sage', `Every resource it needs keeps its floor${L ? ', and lift A has a run for it' : ''}.`], floor: ['It fits, inside the floor.', 'amber', 'It uses the reserve floor. A sous chef or the executive chef decides.'], no: ['It does not fit.', 'coral', 'At least one resource runs out of minutes today.'], late: ['Too late to make in time.', 'coral', 'Its first batch would have to start before now.'],
    lift: ['The lift cannot take it.', 'coral', `No run on lift A gets ${L ? plural(L.carts, 'cart') : 'it'} to ${L ? floorWord(OUTLETS[L.outlet].floor) : 'its floor'} in time: in the peak only one cart rides at a time, and the earlier runs are taken.`] }[past ? 'late' : x.verdict];
  return sheetHead('What if we add an event', 'Planned on the board as it stands, without netting stock: what is on hand is already promised.', 'Capacity') + `<div class="sh-b" data-scroll="swi">
    <div class="sec-l"><span class="eyebrow">Item</span></div><div class="chips">${WHATIF_ITEMS.map(id => `<button class="chip" data-a="wiSet" data-k="item" data-v="${id}" aria-pressed="${s.item === id}">${esc(R(id).n)}</button>`).join('')}</div>
    <div class="setrow"><div><b>Portions</b><span>${esc(R(s.item).n)}</span></div>${stepper('wiQ', 'q', s.q, { step: 10 })}</div>
    <div class="sec-l"><span class="eyebrow">Served at</span></div><div class="chips">${WHATIF_AT.map(m => `<button class="chip" data-a="wiSet" data-k="at" data-v="${m}" aria-pressed="${s.at === m}">${fmtTime(atMin(0, m))}</button>`).join('')}</div>
    <div class="callout ${words[1] === 'sage' ? 'quiet' : words[1] === 'amber' ? 'amber' : ''}" style="margin-top:21px"><b>${words[0]}</b> ${words[2]}${alt != null ? ` The earliest it fits today is ${fmtTime(atMin(0, alt))}.` : bad ? ' Nothing later today fits either.' : ''}</div>
    ${L && !L.bad && !past ? `<div class="row"><div class="row-main"><span class="b"><span class="name">${FLOW.lifts.A.n}</span><span class="meta">${L.runs.map(r => `Leaves ${fmtTime(r.depart)} with ${plural(r.carts, 'cart')}, lands ${fmtTime(r.land)}`).join('; ')} · needed on ${floorWord(OUTLETS[L.outlet].floor)} by ${fmtTime(L.landBy)}</span></span></div></div>` : ''}
    ${x.rows.map(c => `<div class="row"><div class="row-main"><span class="b"><span class="name">${esc(c.n)}</span><span class="meta">Needs ${Math.round(c.extra)} min · ${c.head >= 0 ? `${Math.round(c.head)} left above the floor` : c.reserve - c.extra >= 0 ? `${Math.round(c.floor + c.head)} of the floor’s ${Math.round(c.floor)} left` : `${Math.round(c.extra - c.reserve)} min short`}</span></span></div></div>`).join('')}
    ${x.p.wos.length ? `<div class="sec-l" style="margin-top:21px"><span class="eyebrow">It would add</span></div>${x.p.wos.map(w => `<div class="ln"><span class="lq">${fmtTime(w.start)}</span><span class="lnn">${esc(R(w.rid).n)}<small>${qtyOf(w.rid, w.q)}${w.batches.length > 1 ? ' in ' + w.batches.length + ' batches' : ''}</small></span></div>`).join('')}` : ''}
  </div><div class="sh-f">${can('reserve') && !bad ? `<button class="btn primary grow" data-a="reserve">Reserve it</button>` : `<p class="small grow">${!can('reserve') ? 'A sous chef or the executive chef reserves capacity.' : 'Change the event to find a fit.'}</p>`}</div>`;
};

SHEETS.tr = () => {
  const x = S.transfers.find(y => y.id === ui.sheet.id), o = OUTLETS[x.to];
  return sheetHead(`Transfer ${x.id}`, `${KITCHENS[x.from].n} to ${o.n}`, x.received ? 'Received' : 'Not confirmed') + `<div class="sh-b">
    <div class="kv">${kvf('Sent', `<span>${when(x.at)} by ${esc(STAFF[x.by].name)}</span>`)}${kvf('Received', x.received ? `<span>${when(x.received)}</span>` : '<span class="blank">Not recorded</span>')}</div>
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">Lines</span></div>
    ${x.lines.map(([i, q]) => `<div class="ln"><span class="lq">${q}</span><span class="lnn">${esc(R(i).n)}<small>${allergenList(i).join(', ') || 'No listed allergens'}</small></span></div>`).join('')}
    ${!x.received ? `<p class="small" style="margin-top:13px">The counter records it as received. If nobody there can, a sous chef records it for them, signed as themselves.</p>` : ''}
  </div>${!x.received && can('receive') ? `<div class="sh-f"><button class="btn primary grow" data-a="trReceive" data-id="${x.id}">Record as received</button></div>` : '<div class="sh-pad"></div>'}`;
};
