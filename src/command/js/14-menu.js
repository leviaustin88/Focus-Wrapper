/* ==========================================================================
   F&BI COMMAND, Menu: what each item is doing, by a rule anyone can read. Units over four weeks against the
   outlet's average item, margin against the outlet's average margin, and the direction of the last weeks.
   Then grab and go today: sold so far against the par, and when an item will run out.
   ========================================================================== */

function itemRow(x) {
  const [l, tone] = LABELS[x.label], f = S.flags[x.it.id];
  return `<button class="st" data-a="itemOpen" data-id="${x.it.id}"><span class="sn">${esc(x.it.n)}<small>${OUTLETS[x.it.outlet].n} · ${Math.round(x.u4 / 4).toLocaleString('en-US')} a week, ${sgn(x.ch)} of every 100 · ${money(x.cm)} margin</small></span>
    <span class="sr">${pill(l, tone)}${f ? pill('Sent', 'signal') : ''}</span></button>`;
}

TABS.menu = () => {
  const v = ui.menuOutlet, all = Object.values(menu()).filter(x => v === 'all' || x.it.outlet === v), g = gng().filter(x => v === 'all' || x.o === v);
  const by = Object.fromEntries(LABEL_ORDER.map(k => [k, all.filter(x => x.label === k)]));
  const outs = Object.keys(ITEM_ROWS);
  return page(`<div class="scroll" data-scroll="main">
    ${head(`${plural(all.length, 'item')} · four weeks against the four before`, 'Menu')}
    <div class="hs cats" data-scroll="mc" style="margin-top:21px">${[['all', 'All outlets'], ...outs.map(o => [o, OUTLETS[o].n])].map(([k, l]) => `<button data-a="menuOutlet" data-v="${k}" aria-pressed="${v === k}">${l}</button>`).join('')}</div>
    <div class="lbls">${LABEL_ORDER.map(k => `<span>${pill(LABELS[k][0], LABELS[k][1])}<b>${by[k].length}</b></span>`).join('')}</div>
    ${LABEL_ORDER.filter(k => by[k].length).map(k => `<div class="gh"><span class="eyebrow">${LABELS[k][0]}</span><b>${by[k].length}</b></div><p class="small lblw">${LABELS[k][2]}</p>${by[k].sort((a, c) => c.u4 - a.u4).map(itemRow).join('')}`).join('')}
    ${g.length ? fold('gng', 'Grab and go today', `<b>${g.filter(x => x.at != null).length}</b><small>run out</small>`, g.map(x => `<button class="st" data-a="itemOpen" data-id="${x.it.id}"><span class="sn">${esc(x.it.n)}<small>${OUTLETS[x.o].n} · ${x.sold} of ${x.par} sold${x.out ? '' : x.proj != null ? `, running toward ${x.proj}` : ''}</small></span>
      <span class="sr">${bar(x.sold, x.par, x.at != null ? 'coral' : '')}${x.out ? pill('Sold out ' + hm(x.at), 'coral') : x.at != null ? pill('Out about ' + hm(x.at), 'coral') : x.proj != null ? `${x.endLeft} left at close` : 'Too early to read'}</span></button>`).join('') + `<p class="small" style="margin-top:8px">The par is the usual day and five more of every 100. Each item sells along its outlet’s day, so sold so far against where the day usually is says where it will end.</p>`, { def: true, sub: 'Sold so far against the par' }) : ''}
    <div class="gh"><span class="eyebrow">The rule</span><b>stated, not tuned</b></div>
    <div class="rule"><b>Popular</b>Four weeks of units at least 70 of every 100 of the outlet’s average item.</div>
    <div class="rule"><b>Profitable</b>A margin at or above the outlet’s average, weighted by units sold.</div>
    <div class="rule"><b>Signs of change come first</b>Menu fatigue: popular, three weeks running down, and down 15 of every 100 in all. Rising star: up 15 of every 100 on the four weeks before, and not already a hero item.</div>
  </div>`);
};

SHEETS.item = () => {
  const x = menu()[ui.sheet.id], it = x.it, [l, tone, what] = LABELS[x.label], g = gng().find(y => y.it.id === it.id), f = S.flags[it.id], may = can('menu') && mineOutlet(it.outlet);
  const why = x.label === 'fatigue' ? `Popular (${Math.round(x.u4 / 4)} a week against an outlet average of ${Math.round(x.avgU / 4)}), and down three weeks running: ${x.w.slice(4).join(', ')}.`
    : x.label === 'rising' ? `Up ${x.ch} of every 100 on the four weeks before. ${x.quad === 'gem' ? 'It earns well too.' : x.quad === 'traffic' ? 'It sells often already.' : 'Not yet popular or profitable by the outlet’s averages.'}`
    : `${x.popular ? 'Popular' : 'Not popular'}: ${Math.round(x.u4 / 4)} a week against an outlet average of ${Math.round(x.avgU / 4)}. ${x.profitable ? 'Profitable' : 'Below the average margin'}: ${money(x.cm)} against ${money(x.avgCm)}.`;
  return sheetHead(esc(it.n), `${OUTLETS[it.outlet].n} · ${money(it.price)}`, 'Menu item') + `<div class="sh-b">
    <div class="kv">${kvf('Label', `${pill(l, tone)}${tag('CALCULATED')}`)}${kvf('Why', `<span>${why}</span>`)}${kvf('What to do', `<span>${what}</span>`)}</div>
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">Units a week</span><span class="small">the last four are the ones read</span></div>
    ${weekBars(x.w)}
    <div class="kv">
      ${kvf('Margin', `<span>${money(x.cm)} on ${money(it.price)}, ${x.cmOf} of every 100</span>`)}
      ${kvf('Food cost', `<span>${money(it.cost)}</span>`)}
      ${kvf('Four weeks', `<span>${x.u4.toLocaleString('en-US')} sold against ${x.p4.toLocaleString('en-US')} the four before: ${sgn(x.ch)} of every 100</span>${tag('OBSERVED')}`)}
      ${g ? kvf('Today', `<span>${g.sold} of ${g.par} sold${g.out ? `, sold out at ${hm(g.at)}` : g.at != null ? `, out about ${hm(g.at)}` : g.proj != null ? `, ${g.endLeft} left at close` : ''}</span>${tag(g.at != null && !g.out ? 'FORECAST' : 'OBSERVED')}`) : ''}
      ${f ? kvf('Sent', `<span>To the culinary team by ${esc(STAFF[f.by].name)}, ${fmtTime(f.at)}</span>`) : ''}
    </div>
    ${!may && !f ? `<p class="small" style="margin-top:13px">${can('menu') ? `The ${lcN(it.outlet)}’s manager sends its items.` : 'Your seat reads the menu. A manager or the director sends items to the culinary team.'}</p>` : ''}
  </div><div class="sh-f">${may && !f ? `<button class="btn primary grow" data-a="itemFlag" data-id="${it.id}">Send to the culinary team</button>` : `<button class="btn grow" data-a="closeSheet">Done</button>`}</div>`;
};
