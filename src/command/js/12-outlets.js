/* ==========================================================================
   F&BI COMMAND, Outlets: the building's retail performance, then one outlet at a time. Sales against budget and
   last year, guests and the average check, by the hour and by daypart, and the people each hour needs.
   ========================================================================== */

TABS.outlets = () => {
  const v = ui.outletView, b = building();
  const chips = `<div class="hs cats" data-scroll="oc" style="margin-top:21px">${[['all', 'Building'], ...OUTLET_IDS.map(o => [o, OUTLETS[o].n])].map(([k, l]) => `<button data-a="outletView" data-v="${k}" aria-pressed="${v === k}">${l}</button>`).join('')}</div>`;
  if (v !== 'all') return page(`<div class="scroll" data-scroll="main">
    ${head(`${esc(OUTLETS[v].line)} · floor ${OUTLETS[v].floor || 'G'}`, OUTLETS[v].n)}${chips}${outletBody(v)}</div>`);
  const retail = b.xs.filter(x => !OUTLETS[x.o].events), rA = sum(retail, x => x.A), rT = sum(retail, x => x.txnA), rLy = sum(retail, x => x.lyTo), rLyT = sum(retail, x => x.lyTxnTo);
  return page(`<div class="scroll" data-scroll="main">
    ${head(`${fmtDay(now())} · ${plural(OUTLET_IDS.length, 'outlet')}`, 'Outlets')}${chips}
    <div class="figs money">
      <div><b>${money0(rA)}</b><span class="l">Retail so far, ${sgn(rLy ? Math.round((rA / rLy - 1) * 100) : 0)} on last year</span>${tag('OBSERVED')}</div>
      <div><b>${Math.round(rT).toLocaleString('en-US')}</b><span class="l">Guests, ${sgn(rLyT ? Math.round((rT / rLyT - 1) * 100) : 0)} on last year</span>${tag('OBSERVED')}</div>
      <div><b>${money(rT ? rA / rT : 0)}</b><span class="l">Average check, ${money(rLyT ? rLy / rLyT : 0)} last year</span>${tag('CALCULATED')}</div>
    </div>
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">Retail by the hour</span><span class="small">the conference center is by event</span></div>
    ${hourChart()}
    <div class="gh"><span class="eyebrow">Against budget and last year</span><b>so far · close</b></div>
    <div class="tbl" role="table">
      <div class="tr th" role="row"><span role="columnheader">Outlet</span><span role="columnheader">So far</span><span role="columnheader">Budget</span><span role="columnheader">Last year</span><span role="columnheader">Close</span></div>
      ${b.xs.map(x => `<button class="tr" role="row" data-a="outletView" data-v="${x.o}"><span role="cell"><b>${x.n}</b>${statusPill(x)}</span><span role="cell">${money0(x.A)}</span><span role="cell">${vs(x.vsBudTo)}</span><span role="cell">${vs(x.vsLy)}</span><span role="cell">${money0(r10(x.close))}</span></button>`).join('')}
      <div class="tr tf" role="row"><span role="cell"><b>Building</b></span><span role="cell">${money0(b.A)}</span><span role="cell">${vs(b.vsBudTo)}</span><span role="cell">${vs(b.vsLy)}</span><span role="cell">${money0(r10(b.close))}</span></div>
    </div>
    <p class="small" style="margin-top:8px">Budget and last year are to this hour, of every 100. Close is the forecast, or the banquet orders where an outlet runs by event.</p>
    <div class="gh"><span class="eyebrow">Dayparts</span><b>the building</b></div>
    ${daypartRows()}
  </div>`);
};
