/* ==========================================================================
   TABLESIDE PRO: where the house is set. Managed by the admin, GM and manager seats.
   What is set here is what the floor runs on: step windows, the service a room runs, pre-shift approval.
   ========================================================================== */
const CHAPTERS = [['welcome', 'Welcome'], ['intro', 'Setting the table'], ['op', 'Operation type'], ['people', 'Seats, team, associates'], ['staffing', 'Staffing'], ['vendors', 'Vendors'], ['service', 'Service'], ['payroll', 'Payroll and hospitality services']];
const CH_SHORT = { welcome: 'Welcome', intro: 'Setting', op: 'Operation', people: 'People', staffing: 'Staffing', vendors: 'Vendors', service: 'Service', payroll: 'Payroll' };
// A module may add a chapter from its own file: CHAPTERS.splice(i, 0, [id, name]); CH_SHORT[id] = short; CH_STATE[id] = () => 'one line'; PRO_BODY[id] = () => html.
const CH_STATE = {}, chNo = id => CHAPTERS.findIndex(c => c[0] === id) + 1;
const seatsCount = () => { const c = { seat: 0, lead: 0, associate: 0 }; Object.keys(STAFF).forEach(id => { const l = levelOf(id); c[l === 'lead' ? 'lead' : l === 'associate' ? 'associate' : 'seat']++; }); return c; };
const roomsRunning = svc => ROOM_LIST.filter(r => svcOfRoom(r.id) === svc).map(r => r.name);
function preState(key) {
  const p = preshiftFor(key), [a, b] = preCount(key);
  return p.approved ? [`Room ready · approved ${fmtTime(p.approved.at)} by ${esc(p.approved.by)}`, 'sage'] : a ? [`${a} of ${b} ready · not approved`, 'amber'] : ['Pre-shift not started', 'dashed'];
}
function chState(id) {
  const c = seatsCount();
  if (CH_STATE[id]) return CH_STATE[id]();
  return id === 'welcome' ? 'TABLESIDE Services Group' : id === 'intro' ? 'What is set, and what is wired'
    : id === 'op' ? OP_TYPES.find(o => o[0] === S.pro.opType)[1]
    : id === 'people' ? `${plural(c.seat, 'seat')} · ${plural(c.lead, 'lead')} · ${plural(c.associate, 'associate')}`
    : id === 'staffing' ? (o => `${stPool().filter(p => p.home === 'house').length} in the pool · ${o ? o + ' open tomorrow' : 'tomorrow is filled'}`)(sum(staffPlan().openings, x => x.n))
    : id === 'vendors' ? plural(S.pro.vendors.length, 'vendor')
    : id === 'service' ? `${plural(SERVICE_TYPES.length, 'service type')} · ${LIVE_SVC.filter(s => roomsRunning(s).length).length} running`
    : S.pro.payroll ? 'Connected' : 'Reads the floor · no provider connected';
}

// The front door has three permanent tabs beside the chapters: what the house knows, who owns it, and what is happening now.
// A tab shows when its body exists: PRO_HOME.files, PRO_HOME.org and PRO_HOME.now are in 21-master.js.
const PRO_HOME = {}, PRO_TABS = [['chapters', 'Chapters'], ['files', 'Master files'], ['org', 'Organization'], ['now', 'Dashboard']];
PRO_HOME.chapters = () => `<p class="note" style="margin-top:13px">Where the house is set. What is set here is what the floor runs on.</p>
    <div class="gh"><span class="eyebrow">Chapters</span><b>${CHAPTERS.length}</b></div>
    <div class="list">${CHAPTERS.map(([id, n], i) => `<button data-a="proCh" data-c="${id}"><span class="rk">${i + 1}</span><span class="lb"><b>${n}</b><span>${chState(id)}</span></span>${I.chev}</button>`).join('')}</div>`;
SCREENS.pro = () => { const tab = PRO_HOME[ui.proTab] ? ui.proTab : 'chapters';
  return page(`<div class="scroll" data-scroll="main">
    ${head('TABLESIDE Services Group', 'TABLESIDE PRO', { asof: false, sub: pill(LEVELS[levelOf(S.user)]) + `<span class="asof">${esc(VENUE.name)}</span>` })}
    <div class="hs cats" data-scroll="protabs" style="margin-top:0">${PRO_TABS.filter(([k]) => PRO_HOME[k]).map(([k, l]) => `<button data-a="proTab" data-v="${k}" aria-pressed="${tab === k}">${l}</button>`).join('')}</div>
    ${PRO_HOME[tab]()}
    <div class="foot">${powered()}</div>
  </div>`, { back: ['House', 'osOpen'] }); };

const stRow = (n, small, right, act = '') => `<div class="st"><span class="sn">${n}${small ? `<small>${small}</small>` : ''}</span><span class="sr">${right}</span>${act}</div>`;
function serviceDetail(T) {
  const live = !!T.beats, L = live ? std(T.id) : null, edit = live && can('standard'), rooms = roomsRunning(T.id), changed = live && Object.keys((S.pro.std || {})[T.id] || {}).length;
  const figs = live ? [[`${(T.door[1].match(/\d+/) || [''])[0]}<small>sec</small>`, 'Respond'], [`${L[0].win}<small>min</small>`, 'Water'], [`${L[1].win}<small>min</small>`, 'Beverage']] : null;
  const win = x => x.win == null ? 'Their pace' : edit ? `<span class="stepper"><button class="ib" data-a="stdWin" data-s="${T.id}" data-b="${x.id}" data-d="-1" aria-label="One minute less for ${esc(x.n)}" ${x.win <= 1 ? 'disabled' : ''}>${I.minus}</button><span>${x.win}</span><button class="ib" data-a="stdWin" data-s="${T.id}" data-b="${x.id}" data-d="1" aria-label="One minute more for ${esc(x.n)}">${I.plus}</button></span>` : `${x.win} min`;
  return `${head(`Service · ${T.card ? 'from your card' : 'draft, for operators to correct'}`, T.n, { asof: false, sub: (rooms.length ? pill('Running in ' + rooms.join(', '), 'sage') : pill(live ? 'Ready to run' : 'In the library', 'dashed')) })}
    <p class="note">${T.line}</p><p class="small" style="margin-top:8px">${T.where}</p>
    ${figs ? `<div class="figs" style="margin-top:21px">${figs.map(([v, l]) => `<div><b>${v}</b><span class="l">${l}</span></div>`).join('')}</div><p class="small" style="margin-top:13px">Accuracy: every order, every time.</p>` : ''}
    ${(J => `<div class="gh"><span class="eyebrow">The journey</span><b>${journeyOk(T.id) ? 'door, experience, exit' : 'a phase is missing'}</b></div>
    <div class="kv">${JOURNEY.map(([k, n, d]) => `<div class="f"><span class="eyebrow">${n}</span><span class="v col">${J[k].length ? J[k].map(x => `<span>${esc(x.n)}</span>`).join('') : pill('Missing', 'coral')}<span class="small">${d}</span></span></div>`).join('')}</div>
    <p class="small" style="margin-top:8px">Every journey has at least three points. ${J.before.length || J.after.length ? `${plural(J.before.length + J.after.length, 'point')} happen before the guests arrive or after they leave.` : ''}</p>`)(journeyOf(T.id))}
    <div class="gh"><span class="eyebrow">Steps of service</span><b>${live ? (edit ? 'minutes, yours to set' : 'set by a GM or admin seat') : plural(T.run.length, 'step')}</b></div>
    ${live ? stRow(CHECKPOINT[0], `${CHECKPOINT[2]} · ${CHECKPOINT[3]}`, CHECKPOINT[1]) : ''}
    ${live ? stRow(T.door[0], `${T.door[2]} · ${T.door[3]}`, T.door[1]) + L.map(x => `<div class="st"><span class="sn">${x.n}<small>${x.who} · from ${x.from}${x.tip ? ' · ' + x.tip : ''}${x.win !== x.base ? ` · card says ${x.base}` : ''}</small></span><span class="sr">${win(x)}</span></div>`).join('')
      : T.run.map(([n, when, who, tip]) => stRow(n, `${who} · ${tip}`, when)).join('')}
    ${changed && edit ? `<div class="links"><button class="link plain" data-a="stdReset" data-s="${T.id}">Return to the card</button></div>` : ''}
    <div class="gh"><span class="eyebrow">Pre-shift</span><b>${plural(preItems(T.id).length, 'line')}</b></div>
    ${(T.pre || [['Before opening', PRE_GENERIC]]).map(([sec, items]) => `<p class="eyebrow lh" style="letter-spacing:.3em">${sec}</p>${items.map(n => `<div class="st" style="min-height:34px"><span class="sn" style="font-weight:400">${n}</span></div>`).join('')}`).join('')}
    ${T.room ? `<div class="gh"><span class="eyebrow">The room</span><b>layouts and stations</b></div>${T.room.map(([n, d]) => `<div class="rule"><b>${n}</b>${d}</div>`).join('')}` : ''}
    <div class="gh"><span class="eyebrow">Operational cues</span><b>every service</b></div>
    ${CUES.map(([n, d]) => `<div class="rule"><b>${n}</b>${d}</div>`).join('')}
    <p class="note" style="margin-top:21px">Details are not the details. They make the experience.</p>`;
}

/* Service times, universal: the meal periods cover the service day, 5:00 AM to 5:00 AM. A house opens the ones it serves.
   The menu runs by period, some of it all day. A program brings its own specials and its own look. */
// The part of a program's hours the house is open for: all of it, some of it, or none.
function programRuns(a, b) {
  const open = periodList().filter(p => p.open).map(p => [Math.max(a, p.s), Math.min(b, p.e)]).filter(([x, y]) => y > x);
  if (!open.length) return 'Not in this house’s hours';
  const merged = open.reduce((acc, [x, y]) => { const last = acc[acc.length - 1]; if (last && x <= last[1]) last[1] = Math.max(last[1], y); else acc.push([x, y]); return acc; }, []);
  return merged.length === 1 && merged[0][0] === a && merged[0][1] === b ? 'Runs in full' : 'Runs ' + merged.map(([x, y]) => `${hhmm(x)} to ${hhmm(y)}`).join(' and ') + ', while the house is open';
}
function serviceTimes() {
  const ed = can('standard'), L = periodList(), cur0 = periodNow(), menuWhen = c => !c.when || c.when === 'all' ? 'All day' : L.filter(p => c.when.includes(p.id)).map(p => p.n).join(', ');
  const step = (p, i) => ed && i > 0 ? `<span class="stepper"><button class="ib" data-a="periodMove" data-p="${p.id}" data-d="-1" aria-label="${p.n} begins earlier">${I.minus}</button><span>${hhmm(p.s)}</span><button class="ib" data-a="periodMove" data-p="${p.id}" data-d="1" aria-label="${p.n} begins later">${I.plus}</button></span>` : hhmm(p.s);
  return `<div class="gh"><span class="eyebrow">Service times</span><b>${L.filter(p => p.open).length} of ${L.length} open · universal</b></div>
    <p class="small" style="margin-top:8px">The service day runs from ${hhmm(300)} to ${hhmm(300)}. Late night belongs to the evening it follows. On weekends brunch runs heavy, through to the afternoon, in place of lunch. Midweek it is limited, with its own prices.</p>
    ${L.map((p, i) => `<div class="st"><span class="sn">${p.n}${p.id === cur0.id ? pill('Now', 'sage') : ''}<small>${hhmm(p.s)} to ${hhmm(p.e)}${p.open ? '' : ' · closed in this house'}</small></span>${ed ? `<button class="btn sm" data-a="periodOpen" data-p="${p.id}">${p.open ? 'Close' : 'Open'}</button>` : `<span class="sr">${p.open ? 'Open' : 'Closed'}</span>`}</div>
      ${ed && i > 0 ? `<div class="st wide"><span class="sn"><small>${p.n} begins</small></span><span class="sr">${step(p, i)}</span></div>` : ''}`).join('')}
    <p class="small" style="margin-top:8px">${ed ? 'The first period always opens the day. Others move by half an hour.' : 'A GM or admin seat opens a period and moves when it begins.'} Choosing an operation type opens its usual periods.</p>
    <div class="gh"><span class="eyebrow">The menu by period</span><b>${MENU.filter(c => !c.when || c.when === 'all').length} parts all day</b></div>
    ${MENU.map(c => stRow(c.n, `${plural(sum(c.sections, s => s.items.length), 'item')}`, menuWhen(c))).join('')}
    ${programs().map(g => `<div class="gh"><span class="eyebrow">Program</span><b>${g.on ? 'on' : 'off'}</b></div>
      <p class="title" style="margin-top:13px">${esc(g.n)}</p><p class="body2" style="margin-top:5px">${esc(g.line)}</p>
      <div class="kv">${g.hours.map(([n, a, b]) => `<div class="f"><span class="eyebrow">${n}</span><span class="v col"><span>${hhmm(a)} to ${hhmm(b)}</span><span class="small">${programRuns(a, b)}</span></span></div>`).join('')}
        <div class="f"><span class="eyebrow">Specials</span><span class="v col">${Object.entries(g.specials).filter(([id]) => ITEMS[id]).map(([id, p]) => `<span>${esc(ITEMS[id].n)} · <s>${money(ITEMS[id].p)}</s> ${money(p)}</span>`).join('')}</span></div>
        <div class="f"><span class="eyebrow">The look</span><span class="v col"><span>${g.look ? LOOKS.find(l => l[0] === g.look)[1] + ' during its hours' : 'The house look'}</span><span class="small">${g.look ? 'On the guest’s screens always. For the team, when their style follows the device.' : 'This program changes the menu, not the look.'}</span></span></div>${g.days ? `<div class="f"><span class="eyebrow">Days</span><span class="v">${g.days.length === 5 && !g.days.includes(0) && !g.days.includes(6) ? 'Monday to Friday' : g.days.map(x => WD[x]).join(', ')}</span></div>` : ''}</div>
      ${ed && g.look ? `<div class="chips" style="margin-top:13px">${LOOKS.filter(l => l[0] !== 'auto').map(([k, l]) => `<button class="chip" data-a="programSet" data-g="${g.id}" data-k="look" data-v="${k}" aria-pressed="${g.look === k}">${l}</button>`).join('')}</div>` : ''}
      <div class="links" style="margin-top:8px">${g.look ? `<button class="link plain" data-a="lookPreview" data-g="${g.id}">${ui.lookPreview === g.id ? 'End the preview' : 'Preview the look'}</button>` : ''}${ed ? `<button class="link plain" data-a="programSet" data-g="${g.id}" data-k="on">${g.on ? 'Turn it off' : 'Turn it on'}</button>` : ''}</div>`).join('')}`;
}

const PRO_BODY = {
  welcome: () => `${head('Chapter 1 · Welcome', 'Welcome to TABLESIDE Services Group', { asof: false })}
    <p class="note">Hospitality for Humanity</p>
    <div class="rule" style="margin-top:21px"><b>The floor holds the evening</b>TABLESIDE is what the team carries: the book, the floor, the steps, the check.</div>
    <div class="rule"><b>PRO sets the house</b>Every service type, its steps and its windows. The people and their seats. The room, approved before the doors open.</div>
    <div class="rule"><b>One standard, wired</b>Change a window here and every table’s clock follows. Nothing is retyped on the floor.</div>
    <div class="rule"><b>Your seat</b>You hold the ${LEVELS[levelOf(S.user)]}. A seat decides what you may change. It never widens what you may read about a guest.</div>
    <div class="foot">${powered()}</div>`,
  intro: () => { const f = (l, v, c) => `<div class="f"><span class="eyebrow">${l}</span><span class="v col"><span>${v}</span>${c ? `<button class="link" style="min-height:26px" data-a="${c[0]}" data-c="${c[1] || ''}">${c[2]}</button>` : ''}</span></div>`, [ps, pt] = preState(todayKey());
    return `${head('Chapter 2 · Intro', 'Setting the table', { asof: false })}
    <p class="body2">Six things are set by the seats. The floor reads them every night.</p>
    <div class="kv" style="margin-top:13px">${f('Operation', chState('op'), ['proCh', 'op', 'Operation type'])}${f('People', chState('people'), ['proCh', 'people', 'Seats, team, associates'])}${f('Staffing', chState('staffing'), ['proCh', 'staffing', 'Staffing'])}${f('Vendors', chState('vendors'), ['proCh', 'vendors', 'Vendors'])}
      ${f('Service', chState('service'), ['proCh', 'service', 'Service'])}${f('Tonight', pill(ps, pt), ['preshiftOpen', '', 'Pre-shift'])}${f('Payroll', chState('payroll'), ['proCh', 'payroll', 'Payroll and hospitality services'])}</div>
    <div class="gh"><span class="eyebrow">What is wired</span><b>to the floor</b></div>
    <div class="rule"><b>Step windows</b>The minutes set under Service are the clocks on every table.</div>
    <div class="rule"><b>A room’s service</b>Each room runs one service type. Its tables follow that standard.</div>
    <div class="rule"><b>Pre-shift</b>The team confirms each line. A seat approves the room before the doors open.</div>
    <div class="rule"><b>Seats</b>Who may approve the room, and who may change the standard.</div>
    <div class="rule"><b>Payroll</b>Reads the hours, covers and gratuity the floor already records.</div>
    <div class="gh"><span class="eyebrow">Not wired yet</span><b>records only</b></div>
    <p class="body2" style="margin-top:13px">Vendor ordering, a payroll provider, and the master file library.</p>`; },
  op: () => { const cur = OP_TYPES.find(o => o[0] === S.pro.opType), ed = can('rooms');
    return `${head('Chapter 3', 'Operation type', { asof: false })}
    <p class="body2">The kind of operation decides which services it usually runs. The platform underneath is the same.</p>
    <div class="chips" style="margin-top:13px">${OP_TYPES.map(([k, l]) => `<button class="chip" data-a="opType" data-v="${k}" aria-pressed="${k === cur[0]}" ${ed ? '' : 'disabled'}>${l}</button>`).join('')}</div>
    <div class="gh"><span class="eyebrow">Usually open</span><b>${cur[3].length === PERIODS.length ? 'around the clock' : plural(cur[3].length, 'meal period')}</b></div>
    <p class="body2" style="margin-top:13px">${PERIODS.filter(p => cur[3].includes(p[0])).map(p => p[1]).join(', ')}. Service times are set under Service.</p>
    <div class="gh"><span class="eyebrow">The door</span><b>${DOOR_POLICY.find(x => x[0] === doorPolicy())[1]}</b></div>
    <div class="opts" style="margin-top:13px">${DOOR_POLICY.map(([k, l, d]) => `<button class="opt" data-a="doorPolicySet" data-v="${k}" aria-pressed="${doorPolicy() === k}" ${ed ? '' : 'disabled'}>${l}<small>${d}</small></button>`).join('')}</div>
    <p class="small" style="margin-top:8px">Either way, nobody is seated before the check at the door, and it comes with a human greeting.</p>
    <div class="gh"><span class="eyebrow">Usually runs</span><b>${plural(cur[2].length, 'service')}</b></div>
    <div class="list">${cur[2].map(s => `<button data-a="proSvc" data-s="${s}"><span class="lb"><b>${SVC[s].n}</b><span>${SVC[s].where}</span></span>${I.chev}</button>`).join('')}</div>
    <div class="gh"><span class="eyebrow">This house</span><b>${esc(VENUE.name)}</b></div>
    ${ROOM_LIST.map(r => `<div class="setrow"><div><b>${r.name}</b><span>${plural(TABLE_LIST.filter(t => t.room === r.id).length, 'table')} · runs ${SVC[svcOfRoom(r.id)].n.toLowerCase()}</span></div></div>
      <div class="chips" style="margin-top:13px">${LIVE_SVC.map(s => `<button class="chip" data-a="roomSvc" data-r="${r.id}" data-s="${s}" aria-pressed="${svcOfRoom(r.id) === s}" ${ed ? '' : 'disabled'}>${SVC[s].n}</button>`).join('')}</div>`).join('')}
    <p class="small" style="margin-top:13px">${ed ? 'Changing a room’s service changes the clocks on its tables at once.' : 'A GM or admin seat chooses what each room runs.'}</p>`; },
  people: () => { const ed = can('seats'), grp = (title, levels, note) => { const ids = Object.keys(STAFF).filter(id => levels.includes(levelOf(id)));
      return `<div class="gh"><span class="eyebrow">${title}</span><b>${note}</b></div>${ids.map(id => `<div class="row"><div class="row-main" style="min-height:0"><span class="b"><span class="name">${esc(STAFF[id].name)}${id === S.user ? pill('You') : ''}</span><span class="meta">${esc(STAFF[id].role)} · ${LEVELS[levelOf(id)]}</span></span></div>${ed ? `<button class="btn sm" data-a="seatOpen" data-id="${id}">Change</button>` : ''}</div>`).join('') || `<p class="small" style="margin-top:13px">Nobody yet.</p>`}`; };
    return `${head('Chapter 4', 'Seats, team, associates', { asof: false })}
    <p class="body2">A seat manages the house. The team leads a section. Associates deliver the service. Everyone signs in with their own QUID.</p>
    ${grp('Seats', ['admin', 'gm', 'manager'], 'manage PRO')}${grp('Team', ['lead'], 'lead a section')}${grp('Associates', ['associate'], 'deliver the service')}
    <div class="gh"><span class="eyebrow">What a seat may do</span><b>${ed ? 'you assign seats' : 'an admin seat assigns seats'}</b></div>
    ${CAN_LABEL.map(([k, l]) => stRow(l, '', CAN[k].map(x => LEVELS[x].replace(' seat', '')).join(', '))).join('')}
    <p class="small" style="margin-top:13px">Anyone on the team may confirm a pre-shift line and mark a step done. A seat never widens what a person may read about a guest.</p>`; },
  vendors: () => `${head(`Chapter ${chNo('vendors')}`, 'Vendors', { asof: false })}
    <p class="body2">Who supplies the house, when they deliver, and when the order closes. Records only: ordering is not connected.</p>
    <div class="gh"><span class="eyebrow">Vendors</span><b>${S.pro.vendors.length}</b></div>
    ${S.pro.vendors.map(v => `<div class="row"><div class="row-main" style="min-height:0"><span class="b"><span class="name">${esc(v.name)}</span><span class="meta">${esc(v.cat)}${v.days ? ' · delivers ' + esc(v.days) : ''}</span><span class="flags">${v.cutoff ? pill('Order by ' + esc(v.cutoff)) : `<span class="blank">Cutoff not recorded</span>`}</span></span></div></div>`).join('')}
    ${can('vendors') ? `<div class="links"><button class="link" data-a="vendorOpen">Add a vendor</button></div>` : `<p class="small" style="margin-top:13px">A GM or admin seat adds vendors.</p>`}`,
  service: () => `${head(`Chapter ${chNo('service')}`, 'Service', { asof: false })}
    <p class="body2">Every service type the house can run, each with its steps, its pre-shift and its numbers. Table service runs live on the floor.</p>
    <div class="gh"><span class="eyebrow">Service types</span><b>${SERVICE_TYPES.length}</b></div>
    <div class="list">${SERVICE_TYPES.map(T => { const rooms = roomsRunning(T.id); return `<button data-a="proSvc" data-s="${T.id}"><span class="lb"><b>${T.n}</b><span>${T.where}</span><span class="flags" style="margin-top:3px">${rooms.length ? pill('Running in ' + rooms.join(', '), 'sage') : pill(T.beats ? 'Ready to run' : 'In the library', 'dashed')}${pill(T.card ? 'From your card' : 'Draft', T.card ? '' : 'dashed')}</span></span>${I.chev}</button>`; }).join('')}</div>
    <div class="links"><button class="link" data-a="preshiftOpen">Tonight’s pre-shift</button></div>
    ${serviceTimes()}`,
  payroll: () => { const rows = payrollRows(), money$ = can('payroll');
    return `${head(`Chapter ${chNo('payroll')}`, 'Payroll and hospitality services', { sub: tag('OBSERVED') })}
    <p class="body2">Payroll starts from what the floor already records: who signed in, when, what they served, and the gratuity on their closed checks.</p>
    <div class="gh"><span class="eyebrow">Tonight, by person</span><b>${money$ ? money(sum(rows, r => r.tips)) + ' gratuity' : 'hours and covers'}</b></div>
    ${rows.map(r => `<div class="row"><div class="row-main" style="min-height:0"><span class="b"><span class="name">${esc(r.name)}</span><span class="meta">${r.start ? `Signed in ${fmtTime(r.start)} · ${r.hours.toFixed(1)} hours` : `<span class="blank">No sign-in recorded today</span>`}</span></span>
      <span class="e"><b>${money$ ? money(r.tips) : plural(r.covers, 'cover')}</b>${plural(r.checks, 'check')} closed</span></div></div>`).join('')}
    ${money$ ? `<div class="links"><button class="link" data-a="payrollCopy">Copy as CSV</button></div>` : `<p class="small" style="margin-top:13px">What one person earned in gratuity is for the GM and admin seats.</p>`}
    <div class="gh"><span class="eyebrow">Pay by role</span><b>sample rates, an hour</b></div>
    ${seesPay() ? Object.entries(ST_WAGE).map(([r, w]) => stRow(r, `${money0(w * ST_PAID)} for an 8 hour shift`, `${money0(w)} an hour`)).join('') : ''}
    <p class="small" style="margin-top:8px">Pay is meant to be right sized and transparent. Every rate is a sample. Benefits add ${Math.round(ST_BENEFITS * 100)}¢ to each dollar of pay.</p>
    <div class="sec-l"><span class="eyebrow">Who sees pay</span><span class="small">${can('payroll') ? 'a GM or admin seat chooses' : 'set by a GM or admin seat'}</span></div>
    <div class="opts">${[['seats', 'Every seat', 'Admin, GM and manager'], ['team', 'The whole team', 'Pay by role on everyone’s own page']].map(([k, l, d]) => `<button class="opt" data-a="payView" data-v="${k}" aria-pressed="${payView() === k}" ${can('payroll') ? '' : 'disabled'}>${l}<small>${d}</small></button>`).join('')}</div>
    <div class="gh"><span class="eyebrow">Connections</span><b>none</b></div>
    <div class="kv"><div class="f"><span class="eyebrow">Payroll</span><span class="v"><span class="blank">No provider connected</span></span></div>
      <div class="f"><span class="eyebrow">Services</span><span class="v"><span class="blank">Not defined yet</span></span></div></div>
    <p class="small" style="margin-top:13px">This chapter is where TABLESIDE Services Group’s payroll and hospitality services will be listed. Nothing here is submitted anywhere.</p>`; },
};

SCREENS.proch = () => {
  if (ui.proSvc && SVC[ui.proSvc]) return page(`<div class="scroll" data-scroll="main">${serviceDetail(SVC[ui.proSvc])}</div>`, { back: ['Service', 'proSvcBack'] });
  const i = Math.max(0, CHAPTERS.findIndex(c => c[0] === ui.proCh)), id = CHAPTERS[i][0], next = CHAPTERS[i + 1];
  return page(`<div class="scroll" data-scroll="main">${PRO_BODY[id]()}</div>`, { back: ['PRO', 'proHome'],
    mid: next ? `<button class="btn primary" data-a="proCh" data-c="${next[0]}">Next · ${CH_SHORT[next[0]]}</button>` : `<button class="btn primary" data-a="proHome">Done</button>` });
};

/* ---------- pre-shift: the room is confirmed line by line, then approved by a seat ---------- */
SCREENS.preshift = () => {
  const n = now(), tomorrow = ui.preDay === 'tomorrow', key = dayKey(n + (tomorrow ? DAY : 0)), p = preshiftFor(key), T = SVC[p.svc] || SVC.alacarte;
  const items = preItems(p.svc), [a, b] = preCount(key), [ps, pt] = preState(key), open = serviceSpan(n + (tomorrow ? DAY : 0))[0] * MIN + dayStart(n + (tomorrow ? DAY : 0));
  const secs = [...new Set(items.map(x => x.sec))];
  const mid = p.approved ? `<button class="btn primary" data-a="${ui.preFrom === 'pro' ? 'proHome' : 'osOpen'}">Done</button>`
    : `<button class="btn primary" data-a="preApprove" data-k="${key}" ${a === b && can('approve') ? '' : 'disabled'}>${a < b ? `${a} of ${b} ready` : can('approve') ? 'Approve the room' : 'Needs a seat'}</button>`;
  return page(`<div class="scroll ${p.approved ? '' : 'sum'}" data-scroll="main">
    ${head(`${esc(VENUE.name)} · ${T.n}`, 'Pre-shift', { asof: false, sub: pill(ps, pt) })}
    <p class="note">Preparation is the service.</p>
    <div class="tabs" style="margin-top:13px"><button data-a="preDay" data-v="today" aria-pressed="${!tomorrow}">Tonight</button><button data-a="preDay" data-v="tomorrow" aria-pressed="${tomorrow}">Tomorrow</button></div>
    <div class="kv"><div class="f"><span class="eyebrow">Room ready</span><span class="v">By ${fmtTime(open - 15 * MIN)}, 15 minutes before service</span></div>
      <div class="f"><span class="eyebrow">Stations</span><span class="v">Stocked in full before the first guest</span></div>
      <div class="f"><span class="eyebrow">Approval</span><span class="v">${p.approved ? `${esc(p.approved.by)} · ${fmtTime(p.approved.at)}` : `<span class="blank">Required before opening</span>`}</span></div></div>
    ${secs.map(sec => `<div class="gh"><span class="eyebrow">${sec}</span><b>${items.filter(x => x.sec === sec && p.ticks[x.k]).length} of ${items.filter(x => x.sec === sec).length}</b></div>
      ${items.filter(x => x.sec === sec).map(x => { const t = p.ticks[x.k]; return `<div class="st"><span class="sn" style="font-weight:${t ? 400 : 500}">${x.n}</span>${t ? `<span class="sr">${fmtT(t.at)[0]} · ${esc(t.by)}</span>${p.approved ? '' : `<button class="link plain" data-a="preTick" data-k="${key}" data-i="${x.k}">Undo</button>`}` : `<button class="btn sm" data-a="preTick" data-k="${key}" data-i="${x.k}">Ready</button>`}</div>`; }).join('')}`).join('')}
    <p class="small" style="margin-top:13px">If one table is not ready, the room is not ready. Anyone on the team confirms a line. An admin, GM or manager seat approves the room.</p>
  </div>`, { back: [ui.preFrom === 'pro' ? 'PRO' : 'House', ui.preFrom === 'pro' ? 'proHome' : 'osOpen'], mid, sum: p.approved ? '' : `<span>${a < b ? plural(b - a, 'line') + ' still open' : 'Every line is confirmed'}</span><b>${tomorrow ? 'Tomorrow' : 'Tonight'}</b>` });
};

SHEETS.seatLevel = () => { const id = ui.sheet.id, s = STAFF[id], cur = levelOf(id);
  return sheetHead(esc(s.name), `${esc(s.role)}. A seat manages the house. It does not change what they may read about a guest.`, 'Seat') + `
  <div class="sh-b"><div class="chips">${Object.entries(LEVELS).map(([k, l]) => `<button class="chip" data-a="seatSet" data-id="${id}" data-v="${k}" aria-pressed="${cur === k}">${l}</button>`).join('')}</div></div><div class="sh-pad"></div>`; };
SHEETS.vendor = () => sheetHead('Add a vendor', 'A record for the team. Nothing is ordered from here.') + `
  <div class="sh-b"><input class="field" data-in="vendorName" data-focus="vendorName" placeholder="Vendor name" value="${esc(ui.sheet.name)}" autocomplete="off">
    <div class="sec-l"><span class="eyebrow">Supplies</span></div><div class="chips">${VENDOR_CATS.map(c => `<button class="chip" data-a="vendorCat" data-v="${c}" aria-pressed="${ui.sheet.cat === c}">${c}</button>`).join('')}</div></div>
  <div class="sh-f"><button class="btn primary grow" data-a="vendorSave" ${ui.sheet.name.trim() ? '' : 'disabled'}>Add</button></div>`;
