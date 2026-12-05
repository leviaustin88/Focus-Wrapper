/* ==========================================================================
   OUI CHEF, Today: what needs a person now, in order of consequence, and the day each outlet expects.
   Nothing here is typed in. Each item says what, by when, from what evidence, and what to do.
   ========================================================================== */

function regRow(it) {
  const [label, tone] = CONSEQUENCE[it.cls];
  return `<div class="row reg"><button class="row-main" data-a="${it.act[0]}" data-id="${esc(it.act[2])}">${tcol(it.by, { late: it.cls === 'safety' || it.cls === 'promise' || it.cls === 'money' })}
    <span class="b"><span class="name">${esc(it.title)}</span><span class="meta">${esc(it.why)}</span><span class="flags">${pill(label, tone)}${tag(it.tag)}</span></span></button>
    <button class="ib bare" data-a="regAside" data-id="${esc(it.id)}" aria-label="Set aside: ${esc(it.title)}">${I.x}</button></div>`;
}

/* how far along the work for one order is: every work order it pegs, done or not */
function demandState(d) {
  if (d.made) { const tr = S.transfers.find(x => x.to === d.outlet && x.lines.some(l => l[0] === d.item)); return tr ? (tr.received ? ['Received ' + fmtTime(tr.received), 'sage'] : ['Sent ' + fmtTime(tr.at), 'signal']) : ['Made', 'sage']; }
  const ws = S.wos.filter(w => w.pegs.some(p => p.id === d.id));
  if (!ws.length) return R(d.item).mto ? ['Made to order', ''] : ['Covered from stock', 'sage'];
  const st = ws.map(woState);
  if (st.every(x => x === 'done')) return [R(d.item).mto ? 'Components ready' : 'Ready', 'sage'];
  if (st.some(x => x !== 'planned')) return ['In progress', 'amber'];
  return ['Planned', ''];
}
function dayBlock(day) {
  const ds = S.demand.filter(d => d.day === day), by = {};
  ds.forEach(d => { const k = d.outlet + '@' + d.at; (by[k] = by[k] || []).push(d); });
  return Object.values(by).sort((a, b) => a[0].at - b[0].at || OUTLET_ORDER.indexOf(a[0].outlet) - OUTLET_ORDER.indexOf(b[0].outlet)).map(g => {
    const o = OUTLETS[g[0].outlet], at = atMin(day, g[0].at), fc = g.some(d => d.basis === 'FORECAST');
    const st = g.map(demandState), worst = st.find(x => x[1] === 'amber') || st.find(x => x[1] === '') || st[0];
    return `<div class="row"><button class="row-main" data-a="outletOpen" data-id="${g[0].outlet}" data-day="${day}">${tcol(at)}
      <span class="b"><span class="name">${o.n}</span><span class="meta">${g.map(d => `${d.q} × ${esc(lc(R(d.item).n))}${chWord(d)}${d.lo !== d.hi ? ` <span class="muted">(${d.lo} to ${d.hi})</span>` : ''}`).join(' · ')}</span>
      <span class="flags">${day === 0 ? pill(worst[0], worst[1]) : ''}${tag(fc ? 'FORECAST' : 'COMMITTED')}</span></span></button></div>`;
  }).join('');
}
const OUTLET_ORDER = Object.keys(OUTLETS);

TABS.today = () => {
  const t = now(), reg = register(), mineR = reg.filter(mine), list = ui.regAll ? reg : mineR;
  const todays = S.wos.flatMap(w => w.batches.filter(b => dayOf(b.start) === 0)), made = todays.filter(b => b.state === 'done').length;
  const bc = binding(), toOrder = proposals().filter(g => dayOf(g.del.cutoff) === 0);
  const decided = Object.entries(S.decisions).filter(([, x]) => x.day === S.day0).sort((a, b) => b[1].at - a[1].at);
  return page(`<div class="scroll" data-scroll="main">
    ${head(`${fmtDay(t)} · ${esc(me().role)}`, 'Today')}
    <div class="figs">
      <div><b>${made}<small>of ${todays.length}</small></b><span class="l">Batches made</span>${tag('OBSERVED')}</div>
      <div><b>${Math.round(Math.max(0, bc.head))}<small>min</small></b><span class="l">Free on the ${esc(lc(bc.n))}</span>${tag('CALCULATED')}</div>
      <div><b>${money0(sum(toOrder, g => g.cost))}</b><span class="l">To order today</span>${tag(toOrder.some(g => g.forecast) ? 'FORECAST' : 'CALCULATED')}</div>
    </div>
    <div class="tabs" style="margin-top:34px"><button data-a="regAll" data-v="0" aria-pressed="${!ui.regAll}">For you<span class="n">${mineR.length}</span></button><button data-a="regAll" data-v="1" aria-pressed="${ui.regAll}">Everyone<span class="n">${reg.length}</span></button></div>
    ${list.map(regRow).join('') || `<div class="empty"><b>Nothing needs you</b>${ui.regAll ? 'Every batch is on time and every control is logged.' : `${plural(reg.length, 'item')} ${reg.length === 1 ? 'is' : 'are'} with others on the team.`}</div>`}
    ${decided.length ? fold('decided', 'Set aside today', `<b>${decided.length}</b>`, decided.map(([id, x]) => `<div class="row"><div class="row-main">${tcol(x.at)}<span class="b"><span class="name">${esc(x.title)}</span><span class="meta">${esc(x.choice)} by ${esc(STAFF[x.by] ? STAFF[x.by].name : 'the team')}</span></span></div><button class="btn sm" data-a="regBack" data-id="${esc(id)}">Bring back</button></div>`).join('')) : ''}
    <div class="gh"><span class="eyebrow">The day</span><b>${plural(new Set(S.demand.filter(d => d.day === 0).map(d => d.outlet)).size, 'outlet')}</b></div>
    ${dayBlock(0)}
    ${fold('tomorrow', 'Tomorrow', `<b>${sum(S.demand.filter(d => d.day === 1), d => d.q)}</b><small>portions</small>`, dayBlock(1), { sub: 'Planned now, from forecasts' })}
  </div>`);
};

/* an outlet: what it expects, from where, and how sure the number is */
SHEETS.outlet = () => {
  const o = OUTLETS[ui.sheet.id], day = ui.sheet.day, ds = S.demand.filter(d => d.outlet === ui.sheet.id && d.day === day);
  const trs = S.transfers.filter(x => x.to === ui.sheet.id);
  return sheetHead(o.n, esc(o.line), SHORT_DAY(atMin(day, 12 * 60))) + `<div class="sh-b">
    ${ds.map(d => { const st = day === 0 ? demandState(d) : null; return `<div class="row"><div class="row-main">${tcol(atMin(d.day, d.at))}<span class="b"><span class="name">${d.q} × ${esc(lc(R(d.item).n))}${chWord(d)}</span>
      <span class="meta">${d.lo !== d.hi ? `Between ${d.lo} and ${d.hi}. ` : ''}${esc(d.origin)}</span><span class="flags">${st ? pill(st[0], st[1]) : ''}${tag(d.basis)}${al(d.item)}</span></span></div></div>`; }).join('')}
    ${trs.length && day === 0 ? `<div class="sec-l" style="margin-top:21px"><span class="eyebrow">Transfers</span></div>${trs.map(x => `<button class="strip" data-a="trOpen" data-id="${x.id}"><b>${x.id}</b><span class="x"><span>Sent ${fmtTime(x.at)}</span>${x.received ? pill('Received ' + fmtTime(x.received), 'sage') : pill('Not confirmed', 'amber')}</span>${I.chev}</button>`).join('')}` : ''}
  </div><div class="sh-pad"></div>`;
};
