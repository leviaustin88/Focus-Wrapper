/* ==========================================================================
   The front door of TABLESIDE PRO: Master files, Organization, Dashboard.
   Master files is the institutional memory: thirteen folders, each file a thing the house holds. A file that lives in
   this app opens where it lives. A folder with nothing in it says so. A seat may link a file kept somewhere else.
   Organization is who and what owns and operates it. Dashboard is what is happening right now.
   Also here: the breakage log, because it is a file every shift writes to.
   ========================================================================== */
const MF_FOLDERS = [['01', 'Executive', 'Admin seat'], ['02', 'Operations', 'GM seat'], ['03', 'Catering and events', 'Manager seat'], ['04', 'Outlets', 'GM seat'], ['05', 'People and labor', 'GM seat'], ['06', 'Finance', 'Admin seat'],
  ['07', 'Culinary and menus', 'GM seat'], ['08', 'Purchasing and vendors', 'GM seat'], ['09', 'Safety and compliance', 'GM seat'], ['10', 'Client experience', 'Manager seat'], ['11', 'Marketing and communications', 'Admin seat'], ['12', 'Projects', 'Admin seat'], ['13', 'Archive', 'Admin seat']];
const BK_TYPES = ['China', 'Glassware', 'Flatware', 'Cookware', 'Equipment', 'Other'], BK_CAUSES = ['Server or attendant', 'Guest', 'Temporary staff', 'Equipment', 'Not known'];
const BK_PLACES = () => ROOM_LIST.map(r => r.name).concat(['Kitchen', 'Back of house']);
const bkTonight = () => (S.pro.breakage || []).filter(b => dayKey(b.at) === todayKey());
// Every file the house holds, by folder: [name, one line of state, action, action data]. Built from what is true now.
function mfFiles() {
  const plan = staffPlan(), t = plan.tot, f = {}, add = (k, ...file) => (f[k] = f[k] || []).push(file), sched = ['mfGo', 'c="staffing" data-t="schedule"'];
  add('02', 'Pre-shift, today', preState(todayKey())[0], 'preshiftOpen', '');
  add('02', 'Steps of service', `${plural(SERVICE_TYPES.length, 'service type')} · ${plural(LIVE_SVC.filter(x => roomsRunning(x).length).length, 'running')}`, 'mfGo', 'c="service"');
  add('03', 'Function schedule, tomorrow', `${plural(t.events, 'event')} · ${plural(t.guests, 'cover')} · ${t.planned} of ${t.needed} assignments planned`, ...sched);
  add('03', 'Event orders', (S.pro.events || []).length ? `${plural(S.pro.events.length, 'order')} added on this device` : 'The sample program. None added yet', ...sched);
  add('03', 'Banquet model', `${plural(ST_MODEL.length, 'function type')}, from 2015`, 'mfGo', 'c="staffing" data-t="matrix"');
  ROOM_LIST.forEach(r => add('04', r.name, `Runs ${SVC[svcOfRoom(r.id)].n.toLowerCase()}`, 'mfGo', 'c="op"'));
  add('05', 'Seats, team, associates', chState('people'), 'mfGo', 'c="people"');
  add('05', 'Staffing pool', `${plural(stPool().filter(p => p.home === 'house').length, 'person')} · ${plural(stPool().filter(p => p.home === 'network').length, 'person')} from the network`, 'mfGo', 'c="staffing" data-t="pool"');
  add('05', 'Staffing matrix', `${plural(Object.keys(S.pro.ratios || {}).length, 'ratio')} moved from the house number`, 'mfGo', 'c="staffing" data-t="matrix"');
  add('05', 'Open shifts', t.open ? `${t.open} open tomorrow` : 'Tomorrow is filled', 'mfGo', 'c="staffing" data-t="openings"');
  if (SCREENS.school) add('05', 'School', 'Courses and the house certificate', 'schoolOpen', '');
  add('06', 'Payroll and hospitality services', chState('payroll'), 'mfGo', 'c="payroll"');
  add('06', 'Function profit', can('payroll') ? `${t.atGoal} of ${plural(t.events, 'function')} at goal` : 'Shown to the admin and GM seats', ...sched);
  if (PRO_BODY.counts) { add('06', 'Counts and waste', chState('counts'), 'mfGo', 'c="counts"'); add('07', 'Menu engineering and tomorrow’s prep', chState('counts'), 'mfGo', 'c="counts"'); }
  add('07', 'The menu', `${plural(Object.keys(ITEMS).length, 'item')} · ${plural(MENU.length, 'course')}. Lives on the order screen`, '', '');
  add('08', 'Vendors', chState('vendors'), 'mfGo', 'c="vendors"');
  add('09', 'Breakage log', bkTonight().length ? `${plural(sum(bkTonight(), b => b.qty), 'piece')} tonight in ${plural(bkTonight().length, 'report')}` : 'Nothing reported tonight', 'breakageOpen', '');
  add('09', 'Identity and allergy rules', 'Lives in the house rules', 'osOpen', '');
  add('10', 'Guest records', `${plural(S.guests.length, 'guest')}. Lives on the Guests tab`, '', '');
  add('13', 'The ledger', `${plural(S.ledger.length, 'event')}, hash-chained`, 'ledgerOpen', '');
  (S.pro.files || []).forEach(x => add(x.folder, x.title, 'Linked. Kept outside this app', 'link', x));
  return f;
}
const MF_WORDS = { 'standard.changed': 'A step window changed', 'ratio.changed': 'A staffing ratio moved', 'preshift.approved': 'Pre-shift was approved', 'service.assigned': 'A room was given a service', 'seat.assigned': 'A seat changed hands', 'shift.requested': 'Someone asked for a shift',
  'shift.assigned': 'A shift was filled', 'shift.declined': 'A pick-up was declined', 'shift.released': 'A shift was released', 'function.booked': 'An event was added', 'function.cancelled': 'An event was removed', 'pool.joined': 'Someone joined the pool', 'pool.left': 'Someone left the pool',
  'breakage.reported': 'Breakage was reported', 'file.linked': 'A file was linked', 'file.unlinked': 'A link was removed' };
// What needs a seat today: [words, action, action data].
function mfAttention() {
  const plan = staffPlan(), t = plan.tot, out = [], tm = dayKey(now() + DAY), asks = (S.pro.asks || []).filter(a => plan.openings.some(o => o.key === a.key)).length;
  if (!preshiftFor(todayKey()).approved) out.push(['Tonight’s pre-shift is not approved', 'preshiftOpen', '']);
  if (!preshiftFor(tm).approved) out.push(['Tomorrow’s pre-shift is not approved', 'preshiftOpen', '']);
  if (asks) out.push([`${plural(asks, 'person')} asked to pick up a shift`, 'mfGo', 'c="staffing" data-t="openings"']);
  if (t.open) out.push([`${t.open} open ${t.open === 1 ? 'shift' : 'shifts'} tomorrow`, 'mfGo', 'c="staffing" data-t="openings"']);
  if (can('payroll') && t.atGoal < t.events) out.push([`${plural(t.events - t.atGoal, 'function')} short of the profit goal`, 'mfGo', 'c="staffing" data-t="schedule"']);
  return out;
}
const mfRow = ([n, state, act, data]) => act === 'link'
  ? `<div class="st"><span class="sn">${esc(n)}<small>${state}</small></span><a class="btn sm" href="${esc(data.url)}" target="_blank" rel="noopener noreferrer">Open</a>${can('pro') ? `<button class="btn sm" data-a="mfUnlink" data-id="${data.id}">Remove</button>` : ''}</div>`
  : stRow(n, state, '', act ? `<button class="btn sm" data-a="${act}" ${data ? 'data-' + data : ''}>Open</button>` : '');

PRO_HOME.files = () => { const files = mfFiles(), q = (ui.mfQ || '').trim().toLowerCase(), att = mfAttention();
  const recent = S.ledger.filter(e => MF_WORDS[e.event_type]).slice(-3).reverse();
  const hits = q ? MF_FOLDERS.flatMap(([k, n]) => (files[k] || []).filter(x => (x[0] + ' ' + n).toLowerCase().includes(q)).map(x => [x, n])) : [];
  return `<p class="note" style="margin-top:13px">Everything the house knows, in one place.</p>
    <input class="field" style="margin-top:13px" data-in="mfSearch" data-focus="mfSearch" placeholder="Search files and folders" value="${esc(ui.mfQ || '')}" autocomplete="off" aria-label="Search files and folders">
    ${q ? `<div class="gh"><span class="eyebrow">Found</span><b>${hits.length}</b></div>${hits.map(([x, n]) => mfRow([x[0], `${n} · ${x[1]}`, x[2], x[3]])).join('') || `<p class="small" style="margin-top:13px">No file by that name. A folder with nothing in it is still listed below.</p>`}` : `
    <div class="gh"><span class="eyebrow">Needs attention</span><b>${att.length}</b></div>
    ${att.map(([w, act, data]) => stRow(w, '', '', `<button class="btn sm" data-a="${act}" ${data ? 'data-' + data : ''}>Open</button>`)).join('') || `<p class="small" style="margin-top:13px">Nothing is waiting on a seat.</p>`}
    <div class="gh"><span class="eyebrow">Recently updated</span><b>from the ledger</b></div>
    ${recent.map(e => stRow(MF_WORDS[e.event_type], '', fmtTime(Date.parse(e.occurred_at)))).join('') || `<p class="small" style="margin-top:13px">No house file has changed tonight.</p>`}
    <div class="gh"><span class="eyebrow">Pinned</span><b>3</b></div>
    <div class="links"><button class="link" data-a="preshiftOpen">Pre-shift</button><button class="link" data-a="mfGo" data-c="staffing" data-t="schedule">Staffing assignments</button><button class="link" data-a="mfGo" data-c="payroll">Payroll</button></div>`}
    <div class="gh"><span class="eyebrow">Master files</span><b>${MF_FOLDERS.length} folders · ${sum(Object.values(files), x => x.length)} files</b></div>
    ${MF_FOLDERS.map(([k, n, owner]) => { const fs = files[k] || []; return fold('mf:' + k, `${k} · ${n}`, `<b>${fs.length}</b><small>${fs.length === 1 ? 'file' : 'files'}</small>`, fs.map(mfRow).join('') || `<p class="small"><span class="blank">No file yet</span></p>`, { sub: owner }); }).join('')}
    ${can('pro') ? `<div class="links" style="margin-top:13px"><button class="link plain" data-a="mfLinkOpen">Link a file kept elsewhere</button></div>` : ''}
    <p class="small" style="margin-top:8px">A file that lives in this app opens where it lives. Uploading is not built: a link points to where the file is kept.</p>`; };

PRO_HOME.org = () => { const by = lv => Object.keys(STAFF).filter(id => levelOf(id) === lv), pool = stPool();
  return `<p class="note" style="margin-top:13px">Who and what owns and operates it.</p>
    <div class="gh"><span class="eyebrow">Seats</span><b>manage the house</b></div>
    ${['admin', 'gm', 'manager'].map(lv => stRow(LEVELS[lv], by(lv).map(id => esc(STAFF[id].name)).join(', ') || '<span class="blank">Nobody holds this seat</span>', String(by(lv).length))).join('')}
    <div class="gh"><span class="eyebrow">Team</span><b>runs the floor</b></div>
    ${['lead', 'associate'].map(lv => stRow(LEVELS[lv], by(lv).map(id => esc(STAFF[id].name)).join(', ') || '<span class="blank">Nobody yet</span>', String(by(lv).length))).join('')}
    <div class="gh"><span class="eyebrow">Outlets</span><b>${ROOM_LIST.length}</b></div>
    ${ROOM_LIST.map(r => stRow(r.name, `Runs ${SVC[svcOfRoom(r.id)].n.toLowerCase()}`, `${TABLE_LIST.filter(x => x.room === r.id).length} tables`)).join('')}
    <div class="gh"><span class="eyebrow">Staffing pool</span><b>${pool.length}</b></div>
    ${ST_ROLES.map(r => stRow(`${r}s`, '', String(pool.filter(p => p.roles[0] === r).length))).join('')}
    <div class="gh"><span class="eyebrow">Vendors</span><b>${S.pro.vendors.length}</b></div>
    ${VENDOR_CATS.filter(c => S.pro.vendors.some(v => v.cat === c)).map(c => stRow(c, S.pro.vendors.filter(v => v.cat === c).map(v => esc(v.name)).join(', '), String(S.pro.vendors.filter(v => v.cat === c).length))).join('')}
    <div class="gh"><span class="eyebrow">Who owns each folder</span><b>${MF_FOLDERS.length}</b></div>
    ${MF_FOLDERS.map(([k, n, owner]) => stRow(`${k} · ${n}`, '', owner)).join('')}
    <div class="links" style="margin-top:13px"><button class="link" data-a="mfGo" data-c="people">Change who holds a seat</button></div>`; };

PRO_HOME.now = () => { const st = shiftStats(), plan = staffPlan(), t = plan.tot, open = S.checks.filter(c => c.status === 'open'), ups = open.map(nextUp), bk = bkTonight();
  const fig = rows => `<div class="figs" style="margin-top:13px">${rows.map(([v, l, tg]) => `<div><b>${v}</b><span class="l">${l}</span>${tag(tg)}</div>`).join('')}</div>`;
  return `<p class="note" style="margin-top:13px">What is happening right now.</p>
    <div class="gh"><span class="eyebrow">Tonight</span><b>${esc(VENUE.service)} · ${fmtTime(now())}</b></div>
    ${fig([[st.seated, 'Seated now', 'OBSERVED'], [st.served, 'Served', 'OBSERVED'], [st.toCome, 'Still to come', 'COMMITTED']])}
    ${stRow('Tables open', `${plural(ups.filter(u => u.tone === 'coral').length, 'table')} past a window · ${plural(ups.filter(u => u.tone === 'amber').length, 'table')} due now`, String(open.length))}
    ${stRow('Promises open', 'Asked for and not yet delivered', String(sum(open, c => (c.promises || []).filter(x => !x.kept).length)))}
    ${stRow('Pre-shift', preState(todayKey())[0], '', `<button class="btn sm" data-a="preshiftOpen">Open</button>`)}
    ${stRow('Breakage', bk.length ? `${plural(sum(bk, b => b.qty), 'piece')} in ${plural(bk.length, 'report')}` : 'Nothing reported tonight', '', `<button class="btn sm" data-a="breakageOpen">Report</button>`)}
    <div class="gh"><span class="eyebrow">Tomorrow</span><b>catering and events</b></div>
    ${fig([[t.events, 'Events', 'COMMITTED'], [t.guests, 'Covers', 'COMMITTED'], [`${t.planned}<small>of ${t.needed}</small>`, 'Assignments', 'FORECAST']])}
    ${stRow('Open shifts', t.open ? 'On every team member’s own page' : 'Every shift is filled', String(t.open), `<button class="btn sm" data-a="mfGo" data-c="staffing" data-t="openings">Open</button>`)}
    ${can('payroll') ? stRow('Labor per sales dollar', 'Whole shifts against sales booked. Sample prices and rates', `${Math.round(t.labor / t.rev * 100)}¢`) + stRow('Functions at the profit goal', t.rental ? `${money0(t.rental)} in room rental would close the rest` : 'Every function reaches it', `${t.atGoal} of ${t.events}`) : ''}
    ${PRO_BODY.counts ? `<div class="gh"><span class="eyebrow">Counts and waste</span><b>tonight</b></div>${stRow('End of day', chState('counts'), '', `<button class="btn sm" data-a="mfGo" data-c="counts">Open</button>`)}` : ''}
    <p class="small" style="margin-top:13px">Read from this device. Occupancy, weather and budget are not connected.</p>`; };

/* Report breakage: what kind, how many, why, where. What exactly broke stays on this device. */
SHEETS.breakage = () => { const d = ui.sheet, chips = (k, opts) => `<div class="chips">${opts.map(v => `<button class="chip" data-a="breakageSet" data-k="${k}" data-v="${v}" aria-pressed="${d[k] === v}">${v}</button>`).join('')}</div>`, log = bkTonight();
  return sheetHead('Report breakage', 'It is a count, not a charge. Nobody is named in the ledger.', 'Breakage log') + `
  <div class="sh-b"><div class="sec-l"><span class="eyebrow">What kind</span></div>${chips('kind', BK_TYPES)}
    <div class="setrow"><div><b>How many</b><span>${plural(d.qty, 'piece')}</span></div><div class="stepper"><button class="ib" data-a="breakageSet" data-k="qty" data-d="-1" aria-label="Fewer" ${d.qty <= 1 ? 'disabled' : ''}>${I.minus}</button><span>${d.qty}</span><button class="ib" data-a="breakageSet" data-k="qty" data-d="1" aria-label="More">${I.plus}</button></div></div>
    <div class="sec-l"><span class="eyebrow">Cause</span></div>${chips('cause', BK_CAUSES)}
    <div class="sec-l"><span class="eyebrow">Where</span></div>${chips('room', BK_PLACES())}
    <input class="field" style="margin-top:13px" data-in="breakageWhat" data-focus="breakageWhat" placeholder="What exactly broke (stays on this device)" value="${esc(d.what)}" autocomplete="off" maxlength="60">
    ${log.length ? `<div class="gh"><span class="eyebrow">Tonight</span><b>${plural(sum(log, b => b.qty), 'piece')}</b></div>${log.slice().reverse().map(b => stRow(`${b.qty} · ${esc(b.kind)}`, `${esc(b.room)} · ${esc(b.cause.toLowerCase())}${b.what ? ' · ' + esc(b.what) : ''}`, fmtTime(b.at))).join('')}` : ''}</div>
  <div class="sh-f"><button class="btn primary grow" data-a="breakageSave" ${d.kind && d.cause && d.room ? '' : 'disabled'}>Record it</button></div>`; };

/* Link a file kept somewhere else into a folder. The title and the address stay on this device. */
const mfUrlOk = u => /^https:\/\/[^\s<>"']{4,300}$/.test(u.trim());
SHEETS.mfLink = () => { const d = ui.sheet;
  return sheetHead('Link a file', 'A link to where the file is kept. Nothing is uploaded, and the address stays on this device.', 'Master files') + `
  <div class="sh-b"><input class="field" data-in="mfTitle" data-focus="mfTitle" placeholder="File name" value="${esc(d.title)}" autocomplete="off" maxlength="60">
    <input class="field" style="margin-top:8px" data-in="mfUrl" data-focus="mfUrl" placeholder="https://" value="${esc(d.url)}" autocomplete="off" inputmode="url" maxlength="300">
    <div class="sec-l"><span class="eyebrow">Folder</span></div><div class="chips">${MF_FOLDERS.map(([k, n]) => `<button class="chip" data-a="mfLinkSet" data-v="${k}" aria-pressed="${d.folder === k}">${k} · ${n}</button>`).join('')}</div></div>
  <div class="sh-f"><button class="btn primary grow" data-a="mfLinkSave" ${d.title.trim() && mfUrlOk(d.url) ? '' : 'disabled'}>Link it</button></div>`; };
