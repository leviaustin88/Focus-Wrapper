/* ==========================================================================
   F&BI COMMAND, Today: where the building stands, where it will close, and what needs a person, in order of
   consequence. Each item says what, by when, from what evidence, who owns it, and where to act.
   ========================================================================== */

function alertRow(a) {
  const st = alertState(a.id), [l, tone] = SEV[a.sev];
  return `<div class="row reg"><button class="row-main" data-a="alertOpen" data-id="${esc(a.id)}">${tcol(a.due, { late: a.sev !== 'opp' })}
    <span class="b"><span class="name">${esc(a.title)}</span><span class="meta">${esc(a.why)}</span>
    <span class="flags">${pill(l, tone)}${st && st.st === 'taken' ? pill('Taken by ' + esc(firstName(STAFF[st.by].name)), 'signal') : `<span class="own">${esc(STAFF[a.owner].name)}</span>`}${tag(a.tag)}</span></span></button></div>`;
}
function outletRow(x) {
  const O = OUTLETS[x.o];
  return `<div class="row"><button class="row-main" data-a="outletOpen" data-id="${x.o}"><span class="b"><span class="name">${O.n}</span>
    <span class="meta">${money0(x.A)} so far · ${O.events ? 'booked' : 'forecast'} ${money0(r10(x.close))} against ${money0(x.budget)}</span>
    <span class="flags">${statusPill(x)}${x.state === 'after' ? pill('Closed', '') : x.state === 'before' ? pill('Opens ' + hm(O.open[0]), '') : ''}${tag(x.tag)}</span></span>
    <span class="e"><b>${sgn(x.vsBud)}</b>of 100</span></button></div>`;
}
function daypartRows(o) {
  return dayparts(o).map(d => { const v = d.ly ? Math.round((d.fc / d.ly - 1) * 100) : 0;
    return `<div class="st"><span class="sn">${d.n}<small>${hm(d.a)} to ${hm(d.b)} · ${d.state === 'done' ? 'closed' : d.state === 'now' ? `${money0(d.A)} so far` : 'ahead'}</small></span>
      <span class="sr"><b class="mv">${money0(r10(d.fc))}</b>${d.ly ? `${sgn(v)} on last year` : 'new this year'}${d.state === 'done' ? '' : ' ' + tag('FORECAST')}</span></div>`; }).join('');
}

TABS.today = () => {
  const b = building(), al = openAlerts(), mineL = al.filter(mineA), list = ui.alertAll ? al : mineL;
  const done = Object.entries(S.alerts).filter(([, x]) => x.st === 'done').sort((a, c) => c[1].at - a[1].at);
  return page(`<div class="scroll" data-scroll="main">
    ${head(`${fmtDay(now())} · ${esc(me().role)}`, 'Today')}
    <div class="figs money">
      <div><b>${money0(b.A)}</b><span class="l">So far, ${onBud(b.vsBudTo)} to now</span>${tag('OBSERVED')}</div>
      <div><b>${money0(r10(b.close))}</b><span class="l">Close, ${b.conf.toLowerCase()} confidence</span>${tag('FORECAST')}</div>
      <div><b>${Math.round(b.laborPct)}<small>of 100</small></b><span class="l">Labor, target ${Math.round(b.target)}</span>${tag('CALCULATED')}</div>
    </div>
    <p class="small figline">Budget ${money0(b.budget)} · last year ${money0(r10(b.lyDay))} · range ${range(b)}. Sales against the same weekday last year so far: ${sgn(b.vsLy)} of every 100.</p>
    <div class="tabs" style="margin-top:34px"><button data-a="alertAll" data-v="0" aria-pressed="${!ui.alertAll}">For you<span class="n">${mineL.length}</span></button><button data-a="alertAll" data-v="1" aria-pressed="${ui.alertAll}">Everyone<span class="n">${al.length}</span></button></div>
    ${list.map(alertRow).join('') || `<div class="empty"><b>Nothing needs you</b>${ui.alertAll ? 'Every outlet is on plan.' : `${plural(al.length, 'item')} ${al.length === 1 ? 'is' : 'are'} with others on the team.`}</div>`}
    ${done.length ? fold('closed', 'Closed today', `<b>${done.length}</b>`, done.map(([id, x]) => `<div class="row"><div class="row-main">${tcol((x.at - S.day0) / HR)}<span class="b"><span class="name">${esc(x.title)}</span><span class="meta">Closed by ${esc(STAFF[x.by].name)}</span></span></div><button class="btn sm" data-a="alertReopen" data-id="${esc(id)}">Reopen</button></div>`).join('')) : ''}
    <div class="gh"><span class="eyebrow">Outlets</span><b>${OUTLET_IDS.filter(o => outletDay(o).status === 0).length} of ${OUTLET_IDS.length} on track</b></div>
    ${b.xs.map(outletRow).join('')}
    ${fold('dayparts', 'Dayparts', `<b>${money0(r10(b.close))}</b>`, daypartRows(), { def: true, sub: 'The building, against last year' })}
  </div>`);
};

/* an outlet whole: used by its sheet from Today and by the Outlets tab */
function outletBody(o) {
  const x = outletDay(o), O = OUTLETS[o], sn = staffNow(o);
  const traffic = x.txnU ? Math.round((x.txnA / x.txnU - 1) * 100) : 0, chk = x.usualCheck ? Math.round((x.check / x.usualCheck - 1) * 100) : 0;
  return `<div class="figs money">
      <div><b>${money0(x.A)}</b><span class="l">So far, ${onBud(x.vsBudTo)} to now</span>${tag('OBSERVED')}</div>
      <div><b>${money0(r10(x.close))}</b><span class="l">${O.events ? 'Booked for the day' : `Close, ${x.conf.toLowerCase()} confidence`}</span>${tag(x.tag)}</div>
      <div><b>${Math.round(x.laborPct)}<small>of 100</small></b><span class="l">Labor, target ${O.target}</span>${tag('CALCULATED')}</div></div>
    <div class="kv" style="margin-top:21px">
      ${kvf('Status', `${statusPill(x)}<span>${x.vsBud ? `${Math.abs(x.vsBud)} ${x.vsBud > 0 ? 'over' : 'under'} budget, of every 100` : 'Level with budget'}${x.laborOver >= 3 ? `, and labor ${pct1(x.laborOver)} points over target` : ''}</span>`)}
      ${kvf('Budget', `<span>${money0(x.budget)}</span>`)}
      ${O.events ? '' : kvf('Range', `<span>${range(x)}</span>${tag('FORECAST')}`)}
      ${kvf('Last year', `<span>${money0(r10(x.lyDay))} for the day · ${sgn(x.vsLy)} so far, of every 100</span>${tag('OBSERVED')}`)}
      ${O.events ? kvf('Guests', `<span>${sum(EVENTS, e => e.guests)} on ${plural(EVENTS.length, 'banquet event order')}</span>${tag('COMMITTED')}`) : kvf('Guests', `<span>${Math.round(x.txnA).toLocaleString('en-US')} so far, ${sgn(traffic)} against a usual day</span>${tag('OBSERVED')}`)}
      ${O.events ? '' : kvf('Average check', `<span>${money(x.check)}, ${sgn(chk)} against ${money(x.usualCheck)}</span>${tag('CALCULATED')}`)}
      ${kvf('On now', sn.open ? `<span>${sn.on} on, ${sn.need} needed</span>${sn.on < sn.need ? pill('Short ' + (sn.need - sn.on), 'coral') : sn.on > sn.need ? pill((sn.on - sn.need) + ' over', 'amber') : pill('Matched', 'sage')}` : `<span class="blank">${x.state === 'before' ? 'Opens at ' + hm(O.open[0]) : 'Closed for the day'}</span>`)}
    </div>
    ${O.events ? `<div class="sec-l" style="margin-top:21px"><span class="eyebrow">Banquet event orders</span></div>${x.events.map(e => `<div class="st"><span class="sn">${e.n}<small>${e.id} · floor ${e.floor} · ${hm(e.at)} to ${hm(e.end)}</small></span><span class="sr">${e.guests} × ${money0(e.pp)}<br>${e.served ? pill('Served', 'sage') : pill('Booked', '')}</span></div>`).join('')}`
      : `<div class="sec-l" style="margin-top:21px"><span class="eyebrow">By the hour</span></div>${hourChart(o)}`}
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">Dayparts</span></div>${daypartRows(o)}
    ${o === 'market' ? `<div class="sec-l" style="margin-top:21px"><span class="eyebrow">Stations so far</span><span class="small">from each item’s sales</span></div>${(st => st.map(s => `<div class="st"><span class="sn">${s.n}<small>${s.ids.map(id => ITEMS[id].n).join(', ')}</small></span><span class="sr">${money0(s.sales)}<br>${s.units} sold</span></div>`).join(''))(stations())}` : ''}
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">People needed</span><span class="small">by the half hour</span></div>${staffChart(o)}`;
}

SHEETS.outlet = () => { const o = ui.sheet.id, O = OUTLETS[o];
  return sheetHead(O.n, esc(O.line), `Floor ${O.floor || 'G'} · open ${hm(O.open[0])} to ${hm(O.open[1])}`) + `<div class="sh-b" data-scroll="soutlet">${outletBody(o)}</div>
  <div class="sh-f"><button class="btn grow" data-a="outletGo" data-id="${o}">Open in Outlets</button><button class="btn grow" data-a="laborGo" data-id="${o}">Labor</button></div>`; };

/* an item on Today: what, the evidence, who owns it, and the act */
SHEETS.alert = () => {
  const a = alerts().find(x => x.id === ui.sheet.id) || { id: ui.sheet.id, title: (S.alerts[ui.sheet.id] || {}).title || 'Resolved', why: 'The condition has cleared since this was opened.', sev: 'low', kind: 'Cleared', owner: 'priya', outlet: 'lobby', due: clockH(), tag: 'CALCULATED', act: null, gone: true };
  const st = alertState(a.id), mayAct = can('alert') && mineOutlet(a.outlet) && !a.gone, [l, tone] = SEV[a.sev];
  const go = a.act ? { outletOpen: 'Open the outlet', tab: a.act[1] === 'labor' ? 'Open Labor' : 'Open', itemOpen: 'Open the item', memberOpen: 'Open the team member' }[a.act[0]] : null;
  return sheetHead(esc(a.title), '', `${a.kind} · ${l}`) + `<div class="sh-b">
    <p class="body2">${esc(a.why)}</p>
    <div class="kv" style="margin-top:13px">
      ${kvf('Severity', pill(l, tone))}
      ${kvf('Owner', `<span>${esc(STAFF[a.owner].name)}</span><span class="small">${esc(LEVELS[STAFF[a.owner].level])}</span>`)}
      ${kvf('By', `<span>${hm(a.due)}${a.due >= 29 ? ', ' + fmtDay(atH(a.due)) : ''}</span>`)}
      ${kvf('Evidence', tag(a.tag))}
      ${kvf('State', st && st.st === 'taken' ? `<span>Taken by ${esc(STAFF[st.by].name)} at ${fmtTime(st.at)}</span>` : st && st.st === 'done' ? `<span>Closed by ${esc(STAFF[st.by].name)}</span>` : pill('Open', 'amber'))}
    </div>
    ${mayAct ? '' : `<p class="small" style="margin-top:13px">${can('alert') ? `This is for ${esc(STAFF[a.owner].name)}’s outlets. You can read it here.` : 'Your seat reads Today. A manager or the director takes and closes items.'}</p>`}
  </div><div class="sh-f">${go ? `<button class="btn grow" data-a="alertGo" data-id="${esc(a.id)}">${go}</button>` : ''}
    ${mayAct && !st ? `<button class="btn primary grow" data-a="alertTake" data-id="${esc(a.id)}">Take it</button>` : ''}
    ${mayAct && st && st.st === 'taken' ? `<button class="btn primary grow" data-a="alertDone" data-id="${esc(a.id)}">Close it</button>` : ''}</div>`;
};

/* the corner key: the day as a brief, to read or to send */
function brief() {
  const b = building(), al = openAlerts(), hi = al.filter(a => a.sev === 'high'), xs = b.xs.slice().sort((a, c) => c.status - a.status || a.vsBud - c.vsBud);
  const moved = liveMoves(), closed = Object.values(S.alerts).filter(x => x.st === 'done').length;
  return [
    `The building at ${fmtTime(now())}, ${fmtDay(now())}`,
    `Sales ${money0(b.A)} so far, ${onBud(b.vsBudTo)} to now and ${sgn(b.vsLy)} on last year, of every 100.`,
    `Forecast close ${money0(r10(b.close))}, range ${range(b)}, ${b.conf.toLowerCase()} confidence, against a budget of ${money0(b.budget)}.`,
    `Labor ${Math.round(b.laborPct)} of every 100 of sales for the day, target ${Math.round(b.target)}.`,
    '',
    'Outlets',
    ...xs.map(x => `${x.n}: ${STATUS[x.status][0].toLowerCase()}, ${OUTLETS[x.o].events ? 'booked' : 'forecast'} ${money0(r10(x.close))} against ${money0(x.budget)}${x.laborOver >= 3 ? `, labor ${Math.round(x.laborPct)} against ${OUTLETS[x.o].target}` : ''}.`),
    '',
    `Needs a person now: ${hi.length ? '' : 'nothing at high severity.'}`,
    ...hi.map(a => `${a.title}, for ${STAFF[a.owner].name}`),
    '',
    `Moves made: ${moved.length ? moved.map(m => `${TM[m.mid].name} to the ${lcN(m.to)}, ${hm(m.start)} to ${hm(m.end)}`).join('; ') : 'none'}. Items closed today: ${closed}.`,
    'Figures are sample data, computed on this device.',
  ].join('\n');
}
SHEETS.brief = () => sheetHead('The day, as a brief', 'Written from this device’s record as it stands. Copy it into a message or a report.', `As of ${fmtAsOf(now())}`) + `<div class="sh-b"><pre class="brief">${esc(brief())}</pre></div>
  <div class="sh-f"><button class="btn primary grow" data-a="briefCopy">Copy the brief</button></div>`;
