/* ==========================================================================
   F&BI COMMAND: the leaf, the corner key, the pearl and the lotus. The house (Lilli OS), the brief, you, and the
   answers the command center computes from the building's own record.
   ========================================================================== */

const COMMAND_RULES = [
  ['Read up to the clock, never past it', 'Sales arrive from the point of sale as each hour closes, banquet revenue as each event is served, breaks from the time clock. Every forecast is made from what has arrived.'],
  ['A forecast carries its range', 'The rest of the day is run at half the gap between today’s pace and a usual day. The range is that remainder’s own spread over eight weeks, widened by how far the pace runs from usual.'],
  ['Every figure says what it is', 'Observed, calculated, forecast or committed. The weakest input decides the tag.'],
  ['Labor follows demand', 'An hour needs its forecast transactions over what one labor hour serves, and never fewer than the outlet’s floor. A banquet needs one attendant for every 25 guests, from an hour before it starts.'],
  ['A move is trained, spare and certified', 'Someone moves only to an outlet they are trained at, from one with a person to spare, and never leaves either without a certified member on.'],
  ['A label is a stated rule', 'Popular against the outlet’s average item, profitable against its average margin. Signs of change come first.'],
  ['A person decides', 'The command center proposes. A manager or the director takes, moves, sends and closes, and each act is signed.'],
  ['Pay is open', 'Pay by role is the same for everyone in the role and every seat can read it.'],
  ['Nothing is edited', 'Events are appended and hash-chained. A correction is its own event. Names stay off the ledger.'],
];

SCREENS.os = () => {
  const b = building(), closed = Object.values(S.alerts).filter(x => x.st === 'done').length;
  return page(`<div class="scroll" data-scroll="main">
    ${head(`Lilli OS · ${VENUE.node} · sample`, 'The house')}
    <div class="figs"><div><b>${OUTLET_IDS.length}</b><span class="l">Outlets read</span>${tag('OBSERVED')}</div>
      <div><b>${S.ledger.filter(e => e.event_type === 'sales.closed').length}</b><span class="l">Hours closed today</span>${tag('OBSERVED')}</div>
      <div><b>${closed}</b><span class="l">Items closed today</span>${tag('OBSERVED')}</div></div>
    <div class="gh"><span class="eyebrow">Places</span><b>${OUTLET_IDS.length} outlets · ${b.xs.filter(x => x.state === 'open').length} open now</b></div>
    <div class="list">${OUTLET_IDS.map(o => `<button data-a="outletOpen" data-id="${o}"><span class="lb"><b>${OUTLETS[o].n}</b><span>${esc(OUTLETS[o].line)} · floor ${OUTLETS[o].floor || 'G'}</span></span>${I.chev}</button>`).join('')}</div>
    <div class="gh"><span class="eyebrow">The family</span><b>one platform</b></div>
    <div class="rule"><b>TABLESIDE</b>The dining room: tables, orders and the guest’s QUID.</div>
    <div class="rule"><b>OUI CHEF</b>The kitchen: production, ordering and the recipe map, for this same tower.</div>
    <div class="rule"><b>${APP}</b>The building: sales, labor and the menu, read across every outlet.</div>
    <div class="gh"><span class="eyebrow">Record</span><b>${S.ledger.length} events</b></div>
    <div class="list"><button data-a="ledgerOpen"><span class="lb"><b>Ledger</b><span>Append-only and hash-chained. Nothing is edited.</span></span>${I.chev}</button>
      <button data-a="resetDemo"><span class="lb"><b>Restart the afternoon</b><span>Back to 1:40 PM on a fresh day</span></span>${I.chev}</button></div>
    <div class="gh"><span class="eyebrow">How the command center thinks</span><b>${COMMAND_RULES.length} rules</b></div>
    ${COMMAND_RULES.map(([t2, d]) => `<div class="rule"><b>${t2}</b>${d}</div>`).join('')}
    <div class="gh"><span class="eyebrow">Not in this prototype</span><b>yet</b></div>
    <div class="rule"><b>Catering room maps, building use, data upload and signage</b>Kept for a later build. Nothing here imports a file or drives a screen.</div>
    <div class="foot"><p class="eyebrow app">${APP}</p>${powered()}${labMark()}<p class="eyebrow">Made in New York</p><p class="small">A sample building. Every figure and person here is made up, and nothing on this device is live.</p></div>
  </div>`, { back: ['Back', 'osBack'] });
};

/* the pearl: who you are here, what you are good at, and your day */
SHEETS.you = () => {
  const u = me(), mineL = openAlerts().filter(mineA), taken = Object.values(S.alerts).filter(x => x.by === S.user);
  return sheetHead(esc(u.name), esc(u.role), 'You · today') + `<div class="sh-b" data-scroll="syou">
    <div class="kv">${kvf('QUID', `<span class="quid">${quidFmt(u.quid)}</span>`)}${kvf('Seat', `<span>${LEVELS[u.level]}</span>`)}${kvf('Available', `<span>${esc(u.avail)}</span>`)}
      ${kvf('Outlets', `<span>${u.outlets.length === OUTLET_IDS.length ? 'Every outlet' : u.outlets.map(o => OUTLETS[o].n).join(', ')}</span>`)}
      ${kvf('For you', `<span>${plural(mineL.length, 'item')} on Today</span>`)}
      ${kvf('Today', taken.length ? `<span>${plural(taken.filter(x => x.st === 'taken').length, 'item')} taken · ${taken.filter(x => x.st === 'done').length} closed</span>${tag('OBSERVED')}` : `<span class="blank">Nothing taken yet</span>`)}</div>
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">Skills</span><span class="small">proficiency as recorded</span></div>
    ${u.skills.map(([s, p]) => `<div class="st"><span class="sn">${esc(s)}</span><span class="sr">${pill(p, p === 'Certified' || p === 'Expert' ? 'sage' : '')}</span></div>`).join('')}
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">What you may do</span></div>
    <p class="small">${(w => w.length ? cap1(w.join(', ')) + '.' : 'Read every view. Acts belong to managers and the director.')(Object.entries(MAY_WORDS).filter(([k]) => can(k)).map(([, w]) => w))}</p>
  </div><div class="sh-f"><button class="btn grow" data-a="settingsOpen">Your settings</button><button class="btn" data-a="signout">Sign out</button></div>`;
};

SHEETS.settings = () => {
  const row = (label, k, opts, cur) => `<div class="sec-l"><span class="eyebrow">${label}</span></div><div class="chips">${opts.map(([v, l]) => `<button class="chip" data-a="${k === 'look' ? 'look' : 'pref'}" data-k="${k}" data-v="${v}" aria-pressed="${cur === v}">${l}</button>`).join('')}</div>`;
  return sheetHead('Your settings', 'Every view stays available. These choose what you see first. Kept for you on this device.', esc(me().name)) + `
  <div class="sh-b" data-scroll="sset">
    ${row('You land on', 'home', [['today', 'Today'], ['outlets', 'Outlets'], ['labor', 'Labor'], ['menu', 'Menu']], pref('home'))}
    ${row('Lists', 'density', [['comfortable', 'Comfortable'], ['compact', 'Compact']], pref('density'))}
    ${row('Style', 'look', LOOKS, S.settings.look || 'auto')}
  </div><div class="sh-pad"></div>`;
};

SHEETS.confirmReset = () => sheetHead('Restart the afternoon', 'Every move, item taken and break recorded on this device goes. The clock returns to 1:40 PM.') + `<div class="sh-b"><p class="small">Your settings stay.</p></div>
  <div class="sh-f" style="border-top:0"><button class="btn grow" data-a="closeSheet">Keep going</button><button class="btn primary grow" data-a="resetDemoGo">Restart</button></div>`;

/* the lotus: answers computed from this device, each tagged with the kind of claim it is */
const ASK = {
  close: { q: 'Where will today close?', a: () => { const b = building();
    return [[`${money0(r10(b.close))}, between ${money0(r10(b.close - b.hw))} and ${money0(r10(b.close + b.hw))}`, `${b.conf} confidence. Budget ${money0(b.budget)}, last year ${money0(r10(b.lyDay))}. ${money0(b.A)} is in so far.`, 'FORECAST'],
      ...b.xs.slice().sort((a, c) => a.vsBud - c.vsBud).slice(0, 3).map(x => [`${x.n}: ${money0(r10(x.close))}, ${sgn(x.vsBud)} on budget`, OUTLETS[x.o].events ? 'Booked on banquet event orders.' : `Running at ${Math.round(x.p * 100)} of every 100 of a usual day so far.`, x.tag])]; } },
  first: { q: 'Which outlet needs help first?', a: () => { const xs = building().xs.slice().sort((a, c) => c.status - a.status || a.vsBud - c.vsBud), x = xs[0], hi = openAlerts().filter(a => a.outlet === x.o);
    return [[`${x.n}, ${STATUS[x.status][0].toLowerCase()}`, `${sgn(x.vsBud)} on budget for the day, of every 100, and labor ${Math.round(x.laborPct)} against a target of ${OUTLETS[x.o].target}.`, 'FORECAST'], ...hi.slice(0, 3).map(a => [a.title, a.why, a.tag])]; } },
  move: { q: 'Who could move to cover a gap?', a: () => { const p = proposals();
    return p.length ? p.map(x => [moveLine(x), `The ${lcN(x.to)} is short then; the ${lcN(x.from)} has a person to spare. Trained at both.`, 'CALCULATED']) : [['Nobody needs to move', 'No outlet ahead is short where another has someone trained to spare.', 'CALCULATED']]; } },
  why: { q: 'Why is the weakest outlet under budget?', a: () => { const x = building().xs.filter(y => !OUTLETS[y.o].events).sort((a, c) => a.vsBud - c.vsBud)[0];
    const tr = x.txnU ? Math.round((x.txnA / x.txnU - 1) * 100) : 0, ck = x.usualCheck ? Math.round((x.check / x.usualCheck - 1) * 100) : 0;
    return [[`${x.n}: ${sgn(x.vsBud)} on budget, of every 100`, `Forecast ${money0(r10(x.close))} against ${money0(x.budget)}.`, 'FORECAST'],
      [`Guests ${sgn(tr)} against a usual day`, `${Math.round(x.txnA)} so far where a usual day has ${Math.round(x.txnU)} by now.`, 'OBSERVED'],
      [`Average check ${sgn(ck)}`, `${money(x.check)} against ${money(x.usualCheck)}.`, 'CALCULATED'],
      [Math.abs(tr) >= Math.abs(ck) ? 'Fewer guests is the larger part' : 'A smaller check is the larger part', Math.abs(tr) >= Math.abs(ck) ? (up => up.length ? `Look at what is drawing guests elsewhere: ${up.map(y => 'the ' + lcN(y.o)).join(' and ')} ${up.length === 1 ? 'is' : 'are'} well ahead of last year.` : 'Look at what is drawing guests away at the hours it is down.')(building().xs.filter(y => y.o !== x.o && !OUTLETS[y.o].events && y.vsLy >= 10).slice(0, 2)) : 'Look at add-ons and the upsell at the counter.', 'INFERRED']]; } },
  out: { q: 'Will anything sell out today?', a: () => { const g = gng().filter(x => x.at != null);
    return g.length ? g.map(x => [`${x.it.n}, ${OUTLETS[x.o].n}: ${x.out ? 'sold out at' : 'out about'} ${hm(x.at)}`, `${x.sold} of ${x.par} sold so far${x.proj ? `, running toward ${x.proj}` : ''}.`, x.out ? 'OBSERVED' : 'FORECAST']) : [['Nothing, as the day now runs', 'Every grab-and-go item is on pace to last to close.', 'FORECAST']]; } },
  ot: { q: 'Who is heading into overtime?', a: () => { const ot = overtime();
    return [[`${sum(ot, otH)} hours this week, against ${sum(Object.values(OT_LAST_WEEK), x => x)} last week`, `${cap1(people(ot.length))} past 40 hours as scheduled.`, 'CALCULATED'], ...ot.map(m => [`${m.name}, ${OUTLETS[m.outlet].n}: ${weekH(m)} hours`, `${otH(m)} over 40. ${m.rest ? `Taking ${otH(m) >= m.rest ? 'the next shift' : otH(m) + ' hours'} off the rest of the week would hold it to 40.` : 'Nothing left this week to trade.'}`, 'CALCULATED'])]; } },
  menu: { q: 'Which items should the culinary team look at?', a: () => { const xs = Object.values(menu()).filter(x => ['fatigue', 'cut', 'rising'].includes(x.label)).sort((a, c) => LABEL_ORDER.indexOf(c.label) - LABEL_ORDER.indexOf(a.label));
    return xs.map(x => [`${x.it.n}, ${OUTLETS[x.it.outlet].n}: ${LABELS[x.label][0].toLowerCase()}`, `${Math.round(x.u4 / 4)} a week, ${sgn(x.ch)} on the four weeks before, ${money(x.cm)} margin.`, 'CALCULATED']); } },
  ly: { q: 'How does today compare with last year?', a: () => { const b = building();
    return [[`${sgn(b.vsLy)} on the same weekday last year so far, of every 100`, `${money0(b.A)} against ${money0(r10(b.lyTo))} by this hour.`, 'OBSERVED'], ...b.xs.slice().sort((a, c) => c.vsLy - a.vsLy).map(x => [`${x.n}: ${sgn(x.vsLy)}`, `${money0(x.A)} against ${money0(r10(x.lyTo))}.`, 'OBSERVED'])]; } },
};
