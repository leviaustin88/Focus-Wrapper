/* ==========================================================================
   OUI CHEF, Stock: what to order and why, what is on hand with both of its clocks, what arrives at the dock,
   and what is thrown away. Every order is a proposal until a person approves it.
   ========================================================================== */

const propByKey = k => proposals().find(g => g.key === k);
const poById = id => S.pos.find(p => p.id === id);
const overLimit = cost => me().level === 'purchasing' && cost > APPROVE_LIMIT.purchasing;
const caseWord = (n, p) => `${n} × ${esc(p.n.replace(/^[^,]+, /, ''))}`;

function propBlock(g) {
  const t = now(), mins = Math.round((g.del.cutoff - t) / MIN);
  return `<div class="gh ${mins < 120 ? 'amber' : ''}"><span class="eyebrow">${esc(cap(supShort(g.sup)))}</span><b>by ${fmtTime(g.del.cutoff)}${dayOf(g.del.cutoff) ? ' ' + SHORT_DAY(g.del.cutoff) : ''}</b></div>
    ${g.lines.map(l => `<div class="row"><button class="row-main" data-a="reqOpen" data-id="${l.m}"><span class="b"><span class="name">${esc(l.M.n)}</span>
      <span class="meta">${caseWord(l.cases, l.p)} · ${money(l.cost)}</span>
      <span class="flags">${l.loCases !== l.hiCases ? pill(`${l.loCases} to ${l.hiCases} cases`, 'signal') : ''}${l.short > 1e-6 ? pill('Short today', 'coral') : ''}${tag(l.forecast ? 'FORECAST' : 'CALCULATED')}</span></span>${I.chev}</button></div>`).join('')}
    <div class="strip"><span class="x"><span>Delivers ${when(g.del.at)} · <b class="mono" style="font:500 15px var(--mono)">${money(g.cost)}</b></span></span>
      ${can('approve') && !overLimit(g.cost) ? `<button class="btn sm" data-a="poApprove" data-id="${g.key}">Approve</button>` : `<button class="btn sm" data-a="poOpen" data-id="${g.key}">Review</button>`}</div>`;
}
function sentBlock() {
  const ps = S.pos.filter(p => (p.state === 'approved' || p.state === 'placed') && p.lines.some(l => !l.lot && !l.rejected)).sort((a, b) => a.deliverAt - b.deliverAt);
  if (!ps.length) return '';
  return `<div class="gh"><span class="eyebrow">Sent and coming</span><b>${ps.length}</b></div>${ps.map(p => { const late = p.state === 'placed' && p.deliverAt + 30 * MIN < now();
    return `<div class="row"><button class="row-main" data-a="poSent" data-id="${p.id}">${tcol(p.deliverAt)}<span class="b"><span class="name">${esc(cap(supShort(p.sup)))} <span class="qty">${p.id}</span></span>
      <span class="meta">${p.lines.map(l => lc(MATERIALS[l.m].n)).join(', ')} · ${money(p.cost)}</span>
      <span class="flags">${p.state === 'approved' ? pill('Approved, not sent', 'amber') : late ? pill('Late', 'coral') : pill('Placed', 'signal')}${p.note ? pill(esc(p.note)) : ''}</span></span></button>
      ${p.state === 'approved' && can('place') ? `<button class="btn sm" data-a="poSend" data-id="${p.id}">Send</button>` : p.state === 'placed' && can('receive') && p.deliverAt - now() < 2 * 3600000 ? `<button class="btn sm" data-a="receiveOpen" data-id="${p.id}">Receive</button>` : ''}</div>`; }).join('')}`;
}

function orderView() {
  const pr = proposals(), today = pr.filter(g => dayOf(g.del.cutoff) === 0);
  return `<div class="callout quiet" style="margin-top:21px">${pr.length ? `<b>${cap(plural(pr.length, 'order'))} proposed, ${money(sum(pr, g => g.cost))} in all.</b> ` : '<b>Nothing to order.</b> '}Each line is today’s and tomorrow’s plan, less stock still safe when it is needed and what is already coming, plus safety stock, through the supplier’s usable yield, in whole cases.</div>
    ${!can('approve') ? `<p class="small" style="margin-top:8px">Purchasing or the executive chef approves an order.</p>` : ''}
    ${sentBlock()}
    ${today.map(propBlock).join('')}
    ${pr.length > today.length ? fold('later', 'Later', `<b>${pr.length - today.length}</b>`, pr.filter(g => !today.includes(g)).map(propBlock).join(''), { sub: 'Cutoffs after today' }) : ''}`;
}

function lotRow(l) {
  const w = lotWindow(l), M = l.m ? MATERIALS[l.m] : null;
  return `<div class="row"><button class="row-main" data-a="lotOpen" data-id="${l.id}"><span class="b"><span class="name">${esc(lotName(l))} <span class="qty">${fmtQty(l.q, lotUnit(l), l.m || l.r)}</span></span>
    <span class="meta">${l.id} · ${esc(placeName(l.place))} · ${l.m ? 'received' : 'made'} ${when(l.at)}</span>
    <span class="flags">${pill(w[0], w[1])}${l.state === 'held' ? pill('On hold', 'coral') : ''}${M && M.limit != null && !l.temp && l.src && l.src.startsWith('PO') ? pill('No receiving temperature', 'coral') : ''}</span></span>${I.chev}</button></div>`;
}
function onHandView() {
  const t = now(), live = S.lots.filter(l => (l.state === 'available' || l.state === 'held') && l.q > 1e-6);
  const soon = live.filter(l => l.qualBy - t < 24 * 3600000 || l.safeBy - t < 24 * 3600000 || l.state === 'held').sort((a, b) => a.safeBy - b.safeBy);
  const made = live.filter(l => l.r && !soon.includes(l)).sort((a, b) => a.safeBy - b.safeBy);
  const value = sum(live.filter(l => l.state === 'available'), l => l.m ? lotUsable(l) * effCost(l.prod ? PRODUCT[l.prod] : bestProduct(l.m)) : l.q * costOf(l.r));
  const cats = [...new Set(MATERIAL_LIST.map(m => m[2]))];
  return `<div class="figs" style="margin-top:21px"><div><b>${money0(value)}</b><span class="l">On hand, usable</span>${tag('CALCULATED')}</div><div><b>${soon.length}</b><span class="l">Within a day</span>${tag('OBSERVED')}</div><div><b>${live.length}</b><span class="l">Lots</span>${tag('OBSERVED')}</div></div>
    ${soon.length ? `<div class="gh amber"><span class="eyebrow">Use first, or decide</span><b>${soon.length}</b></div>${soon.map(lotRow).join('')}` : ''}
    ${fold('made', 'Made here', `<b>${made.length}</b>`, made.map(lotRow).join(''), { def: true })}
    ${cats.map(c => { const ls = live.filter(l => l.m && MATERIALS[l.m].cat === c && !soon.includes(l)).sort((a, b) => lotName(a).localeCompare(lotName(b)) || a.safeBy - b.safeBy);
      return ls.length ? fold('cat:' + c, c, `<b>${ls.length}</b>`, ls.map(lotRow).join('')) : ''; }).join('')}`;
}

function receiveView() {
  const due = S.pos.filter(p => p.state === 'placed' && p.lines.some(l => !l.lot && !l.rejected)).sort((a, b) => a.deliverAt - b.deliverAt);
  const recent = S.lots.filter(l => l.m && l.src && l.src.startsWith('PO') && now() - l.at < 30 * 3600000).sort((a, b) => b.at - a.at);
  const rej = S.ledger.filter(e => e.event_type === 'lot.rejected').slice(-5).reverse();
  return `${due.length ? `<div class="gh" style="margin-top:21px"><span class="eyebrow">At the dock</span><b>${due.length}</b></div>${due.map(p => `<div class="row"><button class="row-main" data-a="poSent" data-id="${p.id}">${tcol(p.deliverAt)}<span class="b"><span class="name">${esc(cap(supShort(p.sup)))} <span class="qty">${p.id}</span></span><span class="meta">${p.lines.filter(l => !l.lot && !l.rejected).map(l => `${l.qty} ${MATERIALS[l.m].u === 'ea' ? '' : MATERIALS[l.m].u + ' '}${lc(MATERIALS[l.m].n)}`).join(' · ')}</span></span></button>${can('receive') ? `<button class="btn sm" data-a="receiveOpen" data-id="${p.id}">Receive</button>` : ''}</div>`).join('')}`
    : `<div class="empty"><b>Nothing at the dock</b>The next delivery is ${(() => { const n = S.pos.filter(p => p.state === 'placed').sort((a, b) => a.deliverAt - b.deliverAt)[0]; return n ? 'due ' + when(n.deliverAt) : 'not yet ordered'; })()}.</div>`}
    <div class="callout quiet" style="margin-top:21px">Cold lines are probed at the dock. Over the limit, the line is refused and the refusal is written down with its reading. A lot with no reading is shown as not recorded, never as fine.</div>
    ${recent.length ? `<div class="gh"><span class="eyebrow">Received</span><b>since yesterday</b></div>${recent.map(lotRow).join('')}` : ''}
    ${rej.length ? `<div class="gh"><span class="eyebrow">Refused</span><b>${rej.length}</b></div>${rej.map(e => `<div class="rule"><b>${esc(MATERIALS[e.payload.material].n)}</b>${e.payload.reading_c} °C against ${e.payload.limit_c} °C · ${e.thing_id} · ${when(Date.parse(e.occurred_at))}</div>`).join('')}` : ''}`;
}

function wasteView() {
  const week = S.waste.filter(x => now() - x.at < 7 * DAY).sort((a, b) => b.at - a.at), by = {};
  week.forEach(x => by[x.reason] = (by[x.reason] || 0) + x.value);
  const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0];
  return `<div class="figs" style="margin-top:21px"><div><b>${money0(sum(week, x => x.value))}</b><span class="l">This week</span>${tag('OBSERVED')}</div><div><b>${week.length}</b><span class="l">Times recorded</span>${tag('OBSERVED')}</div>${top ? `<div><b>${money0(top[1])}</b><span class="l">${esc(top[0])}</span>${tag('OBSERVED')}</div>` : '<div></div>'}</div>
    ${keptOut()}
    ${can('batch') ? `<div class="links" style="margin-top:21px"><button class="link" data-a="wasteOpen">Record waste</button></div>` : ''}
    <div class="gh"><span class="eyebrow">Recorded</span><b>last seven days</b></div>
    ${week.map(x => `<div class="row"><div class="row-main">${tcol(x.at)}<span class="b"><span class="name">${esc((R(x.id) || MATERIALS[x.id]).n)} <span class="qty">${fmtQty(x.q, x.u, x.id)}</span></span><span class="meta">${esc(x.reason)} · ${esc(STAFF[x.by] ? STAFF[x.by].name : 'the team')} · ${SHORT_DAY(x.at)}</span></span><span class="e"><b>${money(x.value)}</b></span></div></div>`).join('') || `<div class="empty"><b>Nothing thrown away</b>This week, so far.</div>`}`;
}

TABS.stock = () => {
  const v = ui.stockView, pr = proposals(), dock = S.pos.filter(p => p.state === 'placed' && p.lines.some(l => !l.lot && !l.rejected) && p.deliverAt - now() < 2 * 3600000).length;
  return page(`<div class="scroll" data-scroll="main">
    ${head(`${VENUE.name} · stores and dock`, 'Stock')}
    ${tabsRow('stockView', v, [['order', 'Order', pr.filter(g => dayOf(g.del.cutoff) === 0).length], ['hand', 'On hand'], ['recv', 'Receive', dock], ['waste', 'Waste']])}
    ${v === 'hand' ? onHandView() : v === 'recv' ? receiveView() : v === 'waste' ? wasteView() : orderView()}
  </div>`);
};

/* ---------- sheets ---------- */
/* the resolution sequence for one material, every step with its number */
SHEETS.req = () => {
  const x = requirements().find(r => r.m === ui.sheet.id), M = MATERIALS[ui.sheet.id];
  if (!x) return sheetHead(esc(M.n), 'Nothing in the plan calls for it now.', 'Requirement') + `<div class="sh-pad"></div>`;
  const prop = proposals().flatMap(g => g.lines).find(l => l.m === x.m), ch = chooseProduct(x.m, x.needBy), u = M.u;
  const step = (n, t, v, d) => `<div class="seq"><span class="sn">${n}</span><span class="sb"><b>${t}</b>${d ? `<span>${d}</span>` : ''}</span><span class="sv">${v}</span></div>`;
  const q = v => fmtQty(v, u, x.m);
  return sheetHead(esc(M.n), `Needed by ${when(x.needBy)}${x.short > 1e-6 ? ', and short for today' : ''}`, 'How much to order, and why') + `<div class="sh-b" data-scroll="sreq">
    ${step(1, 'Demand', q(x.gross), `${q(x.today)} today, ${q(x.tomorrow)} tomorrow, from ${plural(x.calls.length, 'call')}${x.forecast ? ', part of it forecast' : ''}`)}
    <div class="calls">${x.calls.slice(0, 8).map(c => `<span>${fmtTime(c.due)}${dayOf(c.due) ? ' +1' : ''} · ${q(c.q)} · ${c.src}</span>`).join('')}${x.calls.length > 8 ? `<span>and ${x.calls.length - 8} more</span>` : ''}</div>
    ${step(2, 'Explode', 'level by level', 'From served items through each component to what is bought, batch rounding included')}
    ${step(3, 'Net', '− ' + q(x.have + x.coming), `${q(x.have)} on hand and still safe when it is needed${x.coming ? `, ${q(x.coming)} already coming` : ''}`)}
    ${step(4, 'Safety stock', '+ ' + q(x.safety), 'Held for a bad yield or a late truck')}
    ${step(5, 'Net requirement', q(x.net), x.lo !== x.hi ? `${q(x.lo)} to ${q(x.hi)} across tomorrow’s forecast range` : 'No forecast range on this line')}
    ${prop ? step(6, 'Usable yield', q(prop.purchase), `${Math.round(prop.p.yld * 100)} of every 100 bought is usable`) : ''}
    ${prop ? `<div class="seq"><span class="sn">7</span><span class="sb"><b>Supplier</b><span>The lowest usable cost that lands in time</span></span></div>
      ${ch.opts.map(o => `<div class="opt-row ${o.p === prop.p ? 'on' : ''}"><b>${esc(o.p.n)}</b><span>${esc(cap(supShort(o.p.sup)))} · ${money(o.eff)} usable · lands ${when(o.del.at)}${o.del.inTime ? '' : ', too late'}</span></div>`).join('')}` : ''}
    ${prop ? step(8, 'Whole cases', `${prop.cases} × ${fmtQty(prop.p.pack, u, x.m)}`, `${money(prop.cost)} · order by ${when(prop.del.cutoff)}`) : step(6, 'Nothing to buy', '', 'Stock and what is coming cover it')}
    ${x.short > 1e-6 ? `<div class="callout" style="margin-top:21px"><b>Short ${q(x.short)} for today.</b> No delivery lands before ${fmtTime(x.due)}. Move a batch, use a substitute the chef approves, or buy locally.</div>` : ''}
  </div><div class="sh-pad"></div>`;
};

SHEETS.po = () => {
  const g = propByKey(ui.sheet.id);
  if (!g) return sheetHead('This order has moved on', 'It was approved, or the plan no longer calls for it.', 'Order') + `<div class="sh-pad"></div>`;
  return sheetHead(`Order from ${supShort(g.sup)}`, `By ${when(g.del.cutoff)}. Delivers ${when(g.del.at)}.`, 'Proposed') + `<div class="sh-b">
    ${g.lines.map(l => `<div class="row"><button class="row-main" data-a="reqOpen" data-id="${l.m}"><span class="b"><span class="name">${esc(l.M.n)}</span><span class="meta">${caseWord(l.cases, l.p)} · ${money(l.cost)}</span><span class="flags">${l.loCases !== l.hiCases ? pill(`${l.loCases} to ${l.hiCases} cases`, 'signal') : ''}${tag(l.forecast ? 'FORECAST' : 'CALCULATED')}</span></span>${I.chev}</button></div>`).join('')}
    <div class="totals"><div class="big"><span>Total</span><span>${money(g.cost)}</span></div></div>
    ${overLimit(g.cost) ? `<p class="small" style="margin-top:8px">Over your approval limit of ${money0(APPROVE_LIMIT.purchasing)}. The executive chef approves it.</p>` : !can('approve') ? `<p class="small" style="margin-top:8px">Purchasing or the executive chef approves an order.</p>` : ''}
  </div>${can('approve') && !overLimit(g.cost) ? `<div class="sh-f"><button class="btn primary grow" data-a="poApprove" data-id="${g.key}">Approve ${money(g.cost)}</button></div>` : '<div class="sh-pad"></div>'}`;
};

SHEETS.poSent = () => {
  const p = poById(ui.sheet.id), late = p.state === 'placed' && p.deliverAt + 30 * MIN < now();
  return sheetHead(`${p.id} · ${supShort(p.sup)}`, `${p.state === 'approved' ? 'Approved' : 'Placed'}, delivering ${when(p.deliverAt)}`, late ? 'Late' : cap(p.state)) + `<div class="sh-b">
    <div class="kv">${kvf('Approved', `<span>${when(p.approvedAt)} by ${esc(STAFF[p.approvedBy].name)}</span>`)}${kvf('Sent', p.placedAt ? `<span>${when(p.placedAt)}</span>` : '<span class="blank">Not yet</span>')}${p.note ? kvf('Supplier', `<span>${esc(cap(p.note))}</span>`) : ''}</div>
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">Lines</span></div>
    ${p.lines.map(l => `<div class="ln"><span class="lq">${l.cases}</span><span class="lnn">${esc(PRODUCT[l.prod].n)}<small>${l.lot ? 'Received as ' + l.lot : l.rejected ? 'Refused at the dock' : 'Not yet received'}</small></span></div>`).join('')}
    <div class="totals"><div class="big"><span>Total</span><span>${money(p.cost)}</span></div></div>
  </div><div class="sh-f">${p.state === 'approved' && can('place') ? `<button class="btn primary grow" data-a="poSend" data-id="${p.id}">Send to the supplier</button>` : p.state === 'placed' && can('receive') && p.lines.some(l => !l.lot && !l.rejected) ? `<button class="btn primary grow" data-a="receiveOpen" data-id="${p.id}">Receive it</button>` : `<p class="small grow">${p.state === 'approved' ? 'Purchasing or the executive chef sends it.' : 'Nothing left to receive.'}</p>`}</div>`;
};

/* receiving, one line at a time: probe the cold ones, accept or refuse */
SHEETS.receive = () => {
  const p = poById(ui.sheet.id), open = p.lines.filter(l => !l.lot && !l.rejected), l = open[0];
  if (!l) return sheetHead(`${p.id} received`, 'Every line is accounted for.', supShort(p.sup)) + `<div class="sh-pad"></div>`;
  const M = MATERIALS[l.m], cold = M.limit != null, c = ui.sheet.c, over = cold && c > M.limit;
  return sheetHead(esc(M.n), `${l.cases} × ${esc(PRODUCT[l.prod].n)} · line ${p.lines.indexOf(l) + 1} of ${p.lines.length}`, `Receiving ${p.id}`) + `<div class="sh-b">
    ${cold ? `<div class="setrow"><div><b>Probe reading</b><span>${M.limit} °C or colder</span></div>${stepper('recvC', 'c', c.toFixed(1) + ' °C', { step: 0.5 })}</div>` : `<p class="small">Not a cold-chain line. Check the pack and the date.</p>`}
    <p class="small" style="margin-top:13px">${esc(M.spec)}</p>
    ${over ? `<div class="callout" style="margin-top:13px"><b>Over the limit.</b> Accepting is not offered. Refusing writes the reading and a failed control.</div>` : ''}
  </div><div class="sh-f"><button class="btn warn" data-a="recvLine" data-ok="0">Refuse</button>${over ? '' : `<button class="btn primary grow" data-a="recvLine" data-ok="1">Accept${cold ? ' at ' + c.toFixed(1) + ' °C' : ''}</button>`}</div>`;
};

SHEETS.lot = () => {
  const l = lotOf(ui.sheet.id), M = l.m ? MATERIALS[l.m] : null, w = lotWindow(l);
  const recvd = M && l.src && l.src.startsWith('PO');
  return sheetHead(esc(lotName(l)), `${fmtQty(l.q, lotUnit(l), l.m || l.r)} · ${esc(placeName(l.place))}`, `Lot ${l.id}`) + `<div class="sh-b">
    <div class="kv">
      ${kvf(recvd ? 'Received' : 'Made', `<span>${when(l.at)}${l.src ? ' · ' + l.src : ''}</span>`)}
      ${kvf('Best by', `<span>${when(l.qualBy)}</span>${l.qualBy <= now() ? pill('Past', 'amber') : ''}`)}
      ${kvf('Safe until', `<span>${when(l.safeBy)}</span>${l.safeBy <= now() ? pill('Past', 'coral') : ''}`)}
      ${M && M.limit != null ? kvf('Temperature', l.temp ? `<span>${l.temp.c} °C at ${fmtTime(l.temp.at)}</span>${tag('OBSERVED')}` : `<span class="blank">Not recorded</span>${tag('NOT RECORDED')}`) : ''}
      ${l.prod ? kvf('Product', `<span>${esc(PRODUCT[l.prod].n)} · ${Math.round(PRODUCT[l.prod].yld * 100)} of 100 usable</span>`) : ''}
      ${kvf('State', l.state === 'held' ? pill('On hold', 'coral') : pill(w[0], w[1]))}
    </div>
    ${l.r && R(l.r).hot ? `<p class="small" style="margin-top:13px">Hot held at 60 to 63 °C. Four hours at most, then discarded.</p>` : ''}
    ${l.m && pinned(l.m) && l.prod && l.prod !== STD[l.m] ? `<div class="callout amber" style="margin-top:13px"><b>Not the house standard.</b> The standard is ${esc(PRODUCT[STD[l.m]].n)}. ${esc(Object.entries(SITE.claims || {}).filter(([id, cs]) => R(id) && flat(id)[l.m] && cs.some(c => claimCheck(id, c).ok && !claimCheck(id, c, { [l.m]: PRODUCT[l.prod].organic ? 1 : 0 }).ok)).map(([id]) => R(id).n).join(', ') || 'No claim rides on it')}${Object.keys(SITE.claims || {}).some(id => R(id) && flat(id)[l.m]) ? ': made from this lot, the label prints without its claim.' : '.'}</div>` : ''}
  </div><div class="sh-f">${l.r ? `<button class="btn" data-a="labelOpen" data-id="${l.r}" data-lot="${l.id}">Label</button>` : ''}
    ${M && M.limit != null && !l.temp && recvd && can('receive') ? `<button class="btn grow" data-a="tempOpen" data-id="lot:${l.id}">Log temperature</button>` : ''}
    ${can('hold') && l.state === 'available' ? `<button class="btn" data-a="lotHold" data-id="${l.id}">Hold</button>` : can('hold') && l.state === 'held' ? `<button class="btn" data-a="lotRelease" data-id="${l.id}">Release</button>` : ''}
    ${can('batch') ? `<button class="btn ${l.safeBy <= now() + 90 * MIN ? 'primary' : ''} grow" data-a="wasteOpen" data-id="${l.id}">${l.safeBy <= now() ? 'Discard' : 'Record waste'}</button>` : ''}
  </div>`;
};

const WASTE_REASONS = ['Past its safety window', 'Overproduction', 'Quality', 'Dropped', 'Failed control'];
SHEETS.waste = () => {
  const s = ui.sheet;
  if (!s.lot) {
    const live = S.lots.filter(l => (l.state === 'available' || l.state === 'held') && l.q > 1e-6).sort((a, b) => a.safeBy - b.safeBy);
    return sheetHead('Record waste', 'Choose the lot. First expiring first.', 'Waste') + `<div class="sh-b" data-scroll="swl">${live.map(l => `<button class="strip" data-a="wastePick" data-id="${l.id}"><b>${esc(lotName(l))}</b><span class="x"><span>${fmtQty(l.q, lotUnit(l), l.m || l.r)}</span>${pill(lotWindow(l)[0], lotWindow(l)[1])}</span>${I.chev}</button>`).join('')}</div><div class="sh-pad"></div>`;
  }
  const l = lotOf(s.lot), u = lotUnit(l), step = u === 'kg' || u === 'L' ? 0.1 : 1;
  const value = s.q * (l.m ? (l.prod ? PRODUCT[l.prod].price : effCost(bestProduct(l.m))) : costOf(l.r));
  return sheetHead(`Waste: ${esc(lc(lotName(l)))}`, `Lot ${l.id} · ${fmtQty(l.q, u, l.m || l.r)} in it`, 'Waste') + `<div class="sh-b">
    <div class="setrow"><div><b>Quantity</b><span>${money(value)} at cost</span></div>${stepper('wasteQ', 'q', fmtQty(s.q, u, l.m || l.r), { step })}</div>
    <div class="sec-l"><span class="eyebrow">Why</span></div><div class="chips">${WASTE_REASONS.map(r => `<button class="chip" data-a="wasteReason" data-v="${r}" aria-pressed="${s.reason === r}">${r}</button>`).join('')}</div>
  </div><div class="sh-f"><button class="btn primary grow" data-a="wasteSave" ${s.reason ? '' : 'disabled'}>${s.reason ? `Record ${fmtQty(s.q, u, l.m || l.r)}` : 'Choose why'}</button></div>`;
};
