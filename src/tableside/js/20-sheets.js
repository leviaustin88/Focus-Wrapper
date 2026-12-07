/* ==========================================================================
   Bottom sheets
   ========================================================================== */

/* the Invite key: bring a guest in */
SHEETS.invite = () => sheetHead('Invite', 'Bring a guest in.') + `
  <div class="sh-b"><div class="list">
    <button data-a="nrStart"><span class="lb"><b>Book a table</b><span>A time first, then the guest</span></span>${I.chev}</button>
    <button data-a="walkinOpen"><span class="lb"><b>Seat a walk-in</b><span>The best free table for the party</span></span>${I.chev}</button>
    <button data-a="wlAdd"><span class="lb"><b>Add to the waitlist</b><span>With a wait they can trust</span></span>${I.chev}</button>
  </div></div><div class="sh-pad"></div>`;

/* ---------- reservation ---------- */
SHEETS.res = () => {
  const r = resById(ui.sheet.id), g = guestOf(r.pid), st = resStatus(r), isToday = dayKey(r.at) === todayKey(), n = now();
  const up = UPCOMING.includes(r.status);
  let foot;
  if (r.status === 'arrived') foot = `<button class="btn" data-a="resUnarrive">Undo</button><button class="btn primary grow" data-a="resSeat">Seat now</button>`;
  else if (up && isToday) foot = `${r.status === 'booked' ? `<button class="btn" data-a="resConfirm">Confirm</button>` : ''}<button class="btn primary grow" data-a="resArrive">Check in</button>`;
  else if (r.status === 'booked') foot = `<button class="btn primary grow" data-a="resConfirm">Confirm</button>`;
  else if (r.status === 'confirmed') foot = `<button class="btn primary grow" data-a="resEdit">Change booking</button>`;
  else if (r.status === 'seated') foot = `<button class="btn primary grow" data-a="resTable">Open table ${r.table}</button>`;
  else foot = `<button class="btn primary grow" data-a="nrStart" data-p="${r.pid}">Book again</button>`;
  return sheetHead(gname(g), `${fmtDay(r.at)} · ${fmtTime(r.at)} · party of ${r.party} · ${r.table ? 'table ' + r.table + ', ' + ROOMS[TABLES[r.table].room].name : 'no table yet'}`, `Booking ${r.id}`) + `
  <div class="sh-b" data-scroll="sres">
    <div class="flags" style="margin:0 0 13px">${st === 'late' ? pill(`Late ${fmtDur((n - r.at) / MIN)}`, 'amber') : stPill(st)}${r.occasion ? pill(esc(r.occasion)) : ''}${(r.seating || []).map(z => pill(SEATING_NAME[z])).join('')}${pill('Via ' + esc(r.source))}</div>
    ${r.notes ? `<p class="note" style="margin-bottom:13px">${esc(r.notes)}</p>` : ''}
    ${g ? `<div class="kv"><div class="f"><span class="eyebrow">Allergies</span><span class="v">${allergyField(g)}</span></div>
      ${g.notes ? `<div class="f"><span class="eyebrow">Notes</span><span class="v">${esc(g.notes)}</span></div>` : ''}</div>
      <div class="links"><button class="link" data-a="guestOpen" data-p="${g.pid}">${g.visits ? plural(g.visits, 'visit') : 'First visit'} · open record</button></div>` : ''}
    ${up || r.status === 'arrived' ? `<div class="links" style="border-top:1px solid var(--line)">
      <button class="link" data-a="textOpen" data-id="${r.id}">Text</button><button class="link" data-a="pickTable">${r.table ? 'Move table' : 'Assign table'}</button><button class="link" data-a="resEdit">Change</button>
      ${up ? `<button class="link warn plain" data-a="resCancel">Cancel</button>${isToday ? `<button class="link warn plain" data-a="resNoShow">Missed</button>` : ''}` : ''}</div>` : ''}
  </div>
  <div class="sh-f">${foot}</div>`;
};

/* ---------- seat a party: ranked tables, each with its reasons ---------- */
SHEETS.seat = () => {
  const sh = ui.sheet;
  let party = sh.party, g = sh.pid ? guestOf(sh.pid) : null, assigned = null, ignoreId, pref = [];
  if (sh.kind === 'res') { const r = resById(sh.id); party = r.party; g = guestOf(r.pid); assigned = r.table; ignoreId = r.id; pref = r.seating || []; }
  if (sh.kind === 'wait') { const w = waitById(sh.id); party = w.party; g = guestOf(w.pid); }
  pref = [...new Set([...pref, ...(g ? g.seating : [])])];
  const sug = suggestTables(party, now(), turnFor(party), { now: true, ignoreId, pref });
  if (assigned) sug.sort((a, b) => (b.t.id === assigned) - (a.t.id === assigned));
  const held = assigned && !sug.some(x => x.t.id === assigned), clean = sug.some(x => !x.warn);
  const rows = sug.map((x, i) => `<button data-a="seatAt" data-t="${x.t.id}" ${x.blocked ? 'disabled' : ''}><span class="rk">${x.t.id}</span>
      <span class="lb"><b>${x.t.label ? esc(x.t.label) : ROOMS[x.t.room].name}${x.t.id === assigned ? pill('Assigned', 'signal') : i === 0 && !x.warn ? pill('Best fit', 'sage') : ''}</b>
      <span>${esc(x.why.join(' · '))}</span>${x.warn ? `<span class="w">${esc(x.warn)}</span>` : ''}</span>${I.chev}</button>`).join('');
  return sheetHead(`Seat ${g ? esc(firstName(g.name)) : 'a walk-in'}`, `Party of ${party}. Ranked by fit, time free and server load.`, g && g.allergies.length ? `Allergy · ${esc(g.allergies.join(', '))}` : '') + `
  <div class="sh-b" data-scroll="sseat">
    ${held ? `<div class="callout amber" style="margin-bottom:13px">Table ${assigned} is not free yet. These are the alternatives.</div>` : ''}
    ${sug.length && !clean ? `<div class="callout amber" style="margin-bottom:13px">Nothing is free for a full ${turnFor(party)} minutes. These would be short seatings.</div>` : ''}
    <div class="list">${rows}</div>${rows ? '' : `<div class="empty"><b>Nothing fits right now</b>About ${quoteWait(party)} minutes for a party of ${party}. ${tag('FORECAST')}</div>`}
  </div><div class="sh-pad"></div>`;
};

/* ---------- a table on the floor ---------- */
SHEETS.table = () => {
  const t = TABLES[ui.sheet.t], s = tableState(t.id), room = ROOMS[t.room], srv = STAFF[t.server], n = now();
  const zones = t.zones.map(z => SEATING_NAME[z].toLowerCase()).join(', ');
  const eb = `${t.label ? esc(t.label) + ' · ' : ''}${room.name} · seats ${t.cap}`;
  if (s.s === 'seated') {
    const ch = s.ch, g = ch.pid && guestOf(ch.pid), tt = totals(ch), r = ch.resId && resById(ch.resId), mine = isMine(ch);
    const last = ch.items.filter(l => l.sent).sort((a, b) => b.sent - a.sent)[0];
    const stage = { seated: 'Just seated. Nothing ordered.', unsent: `${plural(pending(ch).length, 'item')} not sent yet.`, dining: last ? `${COURSES[last.course]} sent ${fmtDur((n - last.sent) / MIN)} ago.` : '', paying: 'The check is down.' }[s.stage];
    const fm = r ? freeMinutes(t.id, n, r.id) : Infinity;
    return sheetHead(`Table ${t.id}`, `${plural(ch.guests, 'guest')} · seated ${fmtDur((n - ch.opened) / MIN)} · ${esc(firstName(STAFF[ch.server].name))}${mine ? ' (you)' : ''}`, eb) + `
    <div class="sh-b">
      <div class="kv">
        <div class="f"><span class="eyebrow">Guest</span><span class="v">${g ? `<button class="link" style="min-height:26px" data-a="guestOpen" data-p="${g.pid}">${gname(g)}</button>${r && r.occasion ? pill(esc(r.occasion)) : ''}` : `<span class="blank">Walk-in, nobody attached</span>`}</span></div>
        ${g ? `<div class="f"><span class="eyebrow">Allergies</span><span class="v">${allergyField(g)}</span></div>` : ''}
        <div class="f"><span class="eyebrow">Next</span><span class="v">${(up => `<span>${up.label}${up.due && up.kind !== 'hold' ? ' by ' + fmtTime(up.due) : ''}</span>${pill(up.state, up.tone)}<button class="link" style="min-height:26px;width:100%" data-a="stepsOpen" data-id="${ch.id}">Steps of service</button>`)(nextUp(ch))}</span></div>
        ${s.stage === 'unsent' || s.stage === 'paying' ? `<div class="f"><span class="eyebrow">Now</span><span class="v">${stage}</span></div>` : ''}
        <div class="f"><span class="eyebrow">Check</span><span class="v"><span class="mono">${money(tt.total)}</span><span class="muted mono">· ${ch.id}</span></span></div>
        ${fm < 240 ? `<div class="f"><span class="eyebrow">Next</span><span class="v">Booked again at ${fmtTime(n + fm * MIN)} ${tag('COMMITTED')}</span></div>` : ''}
      </div>
      ${r && r.notes ? `<p class="note" style="margin-top:13px">${esc(r.notes)}</p>` : ''}
    </div>
    <div class="sh-f">${mine
      ? `<button class="btn" data-a="tCheck" data-id="${ch.id}">Check</button><button class="btn primary grow" data-a="tOrder" data-id="${ch.id}">Order</button>`
      : me().home === 'book' ? `<button class="btn" data-a="pickup" data-id="${ch.id}">Take table</button><button class="btn primary grow" data-a="tCheck" data-id="${ch.id}">View check</button>`
      : `<button class="btn" data-a="tCheck" data-id="${ch.id}">View check</button><button class="btn primary grow" data-a="pickup" data-id="${ch.id}">Pick up table</button>`}</div>`;
  }
  if (s.s === 'paid') { const g = s.ch && s.ch.pid && guestOf(s.ch.pid); return sheetHead(`Table ${t.id}`, `Paid ${fmtDur((n - s.since) / MIN)} ago. ${g ? esc(firstName(g.name)) + '’s party is' : 'The party is'} still at the table.`, eb) + `
    <div class="sh-b"><p class="note">Paying closes the check. It does not ask anyone to leave.</p>
      <div class="links"><button class="link" data-a="tCheck" data-id="${s.ch.id}">View the check</button></div></div>
    <div class="sh-f"><button class="btn primary grow" data-a="tableLeft" data-t="${t.id}">They have left</button></div>`; }
  if (s.s === 'dirty') return sheetHead(`Table ${t.id}`, `Finished ${fmtDur((n - s.since) / MIN)} ago. Needs a reset${s.res ? `. Next booking ${fmtTime(s.res.at)}` : ''}.`, eb) + `
    <div class="sh-b"><p class="note">Cleared, wiped, set. Then it goes back on the floor.</p></div>
    <div class="sh-f"><button class="btn primary grow" data-a="tableReady" data-t="${t.id}">Table is ready</button></div>`;
  const nx = s.res, g = nx && guestOf(nx.pid);
  const door = S.res.filter(r => r.status === 'arrived' && r.party <= t.cap && r.id !== (nx && nx.id));
  const wait = S.wait.filter(w => ['waiting', 'notified'].includes(w.status) && w.party <= t.cap);
  const fm = freeMinutes(t.id, n);
  const pk = (kind, id, party, name, sub) => `<button data-a="seatAt" data-t="${t.id}" data-kind="${kind}" data-id="${id}"><span class="rk">${party}</span><span class="lb"><b>${name}</b><span>${sub}</span></span>${I.chev}</button>`;
  return sheetHead(`Table ${t.id}`, `${esc(firstName(srv.name))}’s section${zones ? ' · ' + zones : ''} · ${fm === Infinity ? 'free for the night' : 'free for ' + fmtDur(fm)}`, eb) + `
  <div class="sh-b" data-scroll="stable">
    ${nx || door.length || wait.length ? `<div class="sec-l"><span class="eyebrow">Seat here</span></div><div class="list">
      ${nx ? pk('res', nx.id, nx.party, gname(g), `Booked for this table at ${fmtTime(nx.at)}${nx.status === 'arrived' ? ' · at the door now' : isLate(nx) ? ' · late ' + fmtDur((n - nx.at) / MIN) : ''}`) : ''}
      ${door.map(r => pk('res', r.id, r.party, gname(guestOf(r.pid)), `At the door · booked ${fmtTime(r.at)}${r.table ? ' on table ' + r.table : ''}`)).join('')}
      ${wait.map(w => pk('wait', w.id, w.party, gname(guestOf(w.pid)), `Waitlist · ${fmtDur((n - w.joined) / MIN)} of ${w.quote} min`)).join('')}</div>` : ''}
    <div class="sec-l"><span class="eyebrow">Walk-in party of</span></div>
    <div class="numgrid">${Array.from({ length: Math.min(t.cap + 1, 8) }, (_, i) => i + 1).map(i => `<button class="${i > t.cap ? 'over' : ''}" data-a="seatAt" data-t="${t.id}" data-kind="walkin" data-party="${i}">${i}</button>`).join('')}</div>
  </div><div class="sh-pad"></div>`;
};

SHEETS.doorCheck = () => { const sh = ui.sheet, mem = doorPolicy() === 'members';
  return sheetHead('At the door', `${plural(sh.party, 'guest')}. Greet them, then check who is hosting.`, 'Checkpoint') + `
  <div class="sh-b"><div class="rule"><b>${mem ? 'Members club' : 'Open door'}</b>${mem ? 'Members enter by QUID. Their guests come in with them.' : 'Every party has a host: the person whose QUID is scanned, or who is named here. They are the one who pays.'}</div>
    <div class="links" style="margin-top:13px"><button class="btn" data-a="quidOpen" data-mode="door">Scan their QUID</button></div>
    ${mem ? '' : `<div class="sec-l"><span class="eyebrow">Or name the host</span><span class="small">first and last name</span></div>
    <input class="field" data-in="doorName" data-focus="doorName" placeholder="First and last name" value="${esc(sh.name || '')}" autocomplete="off">
    <div class="links" style="margin-top:8px"><button class="btn" data-a="doorHost">They are hosting</button></div>`}
    <p class="small" style="margin-top:13px">First come, first served: walk-ins take whatever is free and not booked.</p></div><div class="sh-pad"></div>`; };
SHEETS.walkin = () => sheetHead('Walk-in', 'How many guests') + `
  <div class="sh-b"><div class="numgrid">${Array.from({ length: 8 }, (_, i) => i + 1).map(i => `<button data-a="walkinParty" data-n="${i}">${i}</button>`).join('')}</div></div><div class="sh-pad"></div>`;

SHEETS.wlAdd = () => {
  const sh = ui.sheet, g = sh.pid && guestOf(sh.pid), q = quoteWait(sh.party);
  return sheetHead('Waitlist', `${q ? `About ${q} minutes for a party of ${sh.party}.` : `A table for ${sh.party} is free now.`} ${tag(q ? 'FORECAST' : 'OBSERVED')}`) + `
  <div class="sh-b">
    <div class="sec-l"><span class="eyebrow">Party</span></div>
    <div class="numgrid">${Array.from({ length: 8 }, (_, i) => i + 1).map(i => `<button data-a="wlParty" data-n="${i}" aria-pressed="${sh.party === i}">${i}</button>`).join('')}</div>
    <div class="sec-l"><span class="eyebrow">Guest</span></div>
    ${g ? `<div class="list"><div><span class="lb"><b>${gname(g)}</b><span>${g.visits ? plural(g.visits, 'visit') : 'First visit'}</span></span><button class="link plain" data-a="wlClear">Change</button></div></div>`
      : `<div class="search" style="margin-bottom:8px"><input class="field" data-in="wlName" data-focus="wlName" placeholder="Name" value="${esc(sh.name)}" autocomplete="off"><button class="ib" data-a="quidOpen" data-mode="wl" aria-label="Enter a QUID">${I.scan}</button></div>
         <input class="field" data-in="wlPhone" data-focus="wlPhone" placeholder="Mobile, for the table-ready text" inputmode="tel" value="${esc(sh.phone)}">`}
  </div>
  <div class="sh-f"><div class="stepper"><button class="ib" data-a="wlQuote" data-d="-5" aria-label="Quote less">${I.minus}</button><span style="min-width:50px">${sh.quote ?? q}m</span><button class="ib" data-a="wlQuote" data-d="5" aria-label="Quote more">${I.plus}</button></div>
    <button class="btn primary grow" data-a="wlSave" ${g || sh.name.trim() ? '' : 'disabled'}>Add</button></div>`;
};

SHEETS.wait = () => {
  const w = waitById(ui.sheet.id), g = guestOf(w.pid), n = now();
  return sheetHead(gname(g), `Party of ${w.party} · waiting ${fmtDur((n - w.joined) / MIN)} · quoted ${w.quote} min`, 'Waitlist') + `
  <div class="sh-b"><div class="flags" style="margin:0 0 13px">${w.status === 'notified' ? pill(`Texted ${fmtDur((n - w.notified) / MIN)} ago`, 'signal') : pill('Waiting')}${guestFlags(g)}</div>
    <div class="links"><button class="link" data-a="wlNotify" data-id="${w.id}">${w.status === 'notified' ? 'Text again' : 'Text: your table is ready'}</button><button class="link" data-a="guestOpen" data-p="${g.pid}">Open record</button><button class="link warn plain" data-a="wlLeft" data-id="${w.id}">Remove</button></div></div>
  <div class="sh-f"><button class="btn primary grow" data-a="wlSeat" data-id="${w.id}">Seat now</button></div>`;
};

/* ---------- QUID entry: validated before any lookup ---------- */
SHEETS.quid = () => {
  const sh = ui.sheet, v = sh.val, chk = quidCheck(v), full = v.length === 16;
  let msg = 'Type the sixteen digits, or have the guest show their QUID.';
  if (v.length && !full) msg = `${v.length} of 16 digits`;
  if (full && !chk.ok) msg = `${chk.why}. This will not be accepted.`;
  if (chk.ok) {
    const g = guestByQuid(v), p = DIRECTORY[v];
    msg = `${chk.why}. ${g ? esc(g.name) + ', in your guest book.' : p ? esc(p.name) + ', first visit here.' : 'Resolves at the id layer.'}`;
  }
  const title = { identify: 'Their QUID', find: 'Find by QUID', nr: 'Guest QUID', wl: 'Guest QUID', door: 'Their QUID, at the door', pay: 'Pay with QUID', seat: `QUID for seat ${sh.seat}` }[sh.mode] || 'Their QUID';
  const keysL = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'go'];
  return sheetHead(title, msg, sh.mode === 'identify' ? 'The person’s act' : '') + `
  <div class="sh-b">
    <div class="readout">${v ? quidFmt(v) : '<span class="ph">0000 0000 0000 0000</span>'}</div>
    <div class="keypad">${keysL.map(k => k === 'del' ? `<button class="ghost" data-a="quidDel" aria-label="Delete">${I.back}</button>`
      : k === 'go' ? `<button class="go" data-a="quidGo" ${full ? '' : 'disabled'} aria-label="Continue">${I.arrow}</button>` : `<button data-a="quidKey" data-d="${k}">${k}</button>`).join('')}</div>
    <div class="links" style="justify-content:center;margin-top:8px"><button class="link plain" data-a="quidDemo">Simulate a guest showing theirs</button></div>
  </div><div class="sh-pad"></div>`;
};

SHEETS.text = () => {
  const sh = ui.sheet, r = sh.id && resById(sh.id), g = guestOf(r ? r.pid : sh.pid);
  const msgs = r && r.status === 'arrived' ? ['Your table is ready. Please see the host.', 'A few more minutes. Thank you for your patience.']
    : r && isLate(r) ? ['Running late? We are holding your table for 15 more minutes.', 'We could not hold your table any longer. Reply to rebook.']
    : r ? ['Looking forward to hosting you. Reply YES to confirm.', 'A reminder of your table tonight. See you soon.'] : ['Thank you for dining with us.', 'A table has opened up tonight. Reply to book.'];
  return sheetHead(`Text ${esc(firstName(g.name))}`, `${g.phone ? `<span class="mono">${esc(g.phone)}</span>` : 'No mobile number recorded'} · simulated, nothing is sent`) + `
  <div class="sh-b"><div class="list">${msgs.map(m => `<button data-a="textSend" data-m="${esc(m)}"><span class="lb"><span style="font-size:16px;color:var(--text)">${esc(m)}</span></span>${I.chev}</button>`).join('')}</div></div><div class="sh-pad"></div>`;
};

SHEETS.join = () => {
  const g = guestOf(ui.sheet.pid);
  return sheetHead('Join with QUID', `${esc(firstName(g.name))} gets a QUID when they accept, on their own device. Until then the address is kept only as a hash.`, 'Invitation') + `
  <div class="sh-b"><input class="field" data-in="inviteEmail" data-focus="inviteEmail" placeholder="Email address" inputmode="email" autocomplete="off" value="${esc(ui.sheet.email || '')}"></div>
  <div class="sh-f"><button class="btn primary grow" data-a="inviteSend">Send invitation</button></div>`;
};

SHEETS.prefs = () => {
  const sh = ui.sheet, g = guestOf(sh.pid);
  const set = (list, key, cls = '') => list.map(x => { const [k, l] = Array.isArray(x) ? x : [x, x]; return `<button class="chip ${cls}" data-a="prefToggle" data-k="${key}" data-v="${k}" aria-pressed="${sh[key].includes(k)}">${l}</button>`; }).join('');
  return sheetHead('What they told us', g.quid ? `Saved against ${esc(firstName(g.name))}’s QUID. They can see and change it.` : `Held by this venue until ${esc(firstName(g.name))} claims the record.`, 'Stated preference') + `
  <div class="sh-b" data-scroll="sprefs">
    <div class="sec-l"><span class="eyebrow">Allergies</span>${sh.allergies.length ? '' : `<button class="chip" data-a="prefNone" aria-pressed="${!!sh.none}">Asked: none</button>`}</div><div class="chips">${set(ALLERGENS, 'allergies', 'al')}</div>
    <div class="sec-l"><span class="eyebrow">Diet</span></div><div class="chips">${set(DIETS, 'diet')}</div>
    <div class="sec-l"><span class="eyebrow">Seating</span></div><div class="chips">${set(SEATING, 'seating')}</div>
    <div class="sec-l"><span class="eyebrow">Tags</span><span class="small">this venue only</span></div><div class="chips">${set(TAGS, 'tags')}</div>
  </div>
  <div class="sh-f"><button class="btn primary grow" data-a="prefSave">Save</button></div>`;
};

/* who is sitting where: a QUID on a seat brings what that guest shares */
SHEETS.seatGuests = () => {
  const ch = cur(), edit = canEdit(ch);
  return sheetHead('Who is here', 'A QUID on a seat brings what that guest shares for dining.', `Table ${ch.table}`) + `
  <div class="sh-b" data-scroll="ssg"><div class="list">${Array.from({ length: ch.seats }, (_, i) => i + 1).map(s => {
    const pid = ch.seatPid && ch.seatPid[s], g = pid && guestOf(pid);
    return g ? `<div><span class="rk">${s}</span><button class="lb" data-a="guestOpen" data-p="${g.pid}"><b>${gname(g)}</b><span class="flags" style="margin-top:3px">${algPills(g) || (allergyState(g) === 'none' ? pill('No allergies', 'sage') : pill('Allergies not asked', 'dashed'))}</span></button>${edit && pid !== ch.pid ? `<button class="ib bare" data-a="seatClear" data-s="${s}" aria-label="Remove from seat ${s}">${I.x}</button>` : ''}</div>`
      : `<div><span class="rk muted">${s}</span><span class="lb"><span class="blank">Nobody attached</span></span>${edit ? `<button class="link plain" data-a="quidOpen" data-mode="seat" data-s="${s}">Add QUID</button>` : ''}</div>`;
  }).join('')}</div></div><div class="sh-pad"></div>`;
};

SHEETS.alert = () => {
  const sh = ui.sheet, it = ITEMS[sh.iid], ch = cur();
  const pid = ch.seatPid && ch.seatPid[sh.seat], who = pid ? firstName(guestName(pid)) : 'A guest at this table', al = sh.hits.join(' and ').toLowerCase();
  return sheetHead('Allergy on file', '', seatName(sh.seat)) + `
  <div class="sh-b"><div class="callout"><b>${esc(who)} has a ${esc(al)} allergy.</b> ${esc(it.n)} contains ${esc(al)}.</div>
    <p class="small" style="margin-top:13px">If you add it, the allergy prints inverted on the kitchen ticket.</p></div>
  <div class="sh-f"><button class="btn primary grow" data-a="closeSheet">Leave it off</button><button class="btn warn" data-a="alertAdd">Add with alert</button></div>`;
};

/* ---------- item options ---------- */
SHEETS.mod = () => {
  const sh = ui.sheet, it = ITEMS[sh.iid], ch = cur(), groups = it.g.map(k => G[k]);
  const missing = groups.filter(g => g.req && !(sh.sel[g.n] || []).length).map(g => g.n.toLowerCase());
  const mods = [];
  groups.forEach(g => (sh.sel[g.n] || []).forEach(n => { const o = g.o.find(x => x[0] === n); mods.push({ g: g.n, n, p: o[1] || 0 }); }));
  const unitP = it.p + sum(mods, m => m.p);
  const on = seatAllergies(ch, sh.seat), hits = lineAllergens(sh.iid, mods).filter(a => on.includes(a));
  const algs = [...new Set([...(it.bev ? ALLERGENS_BEV : ALLERGENS), ...sh.allergens, ...hits])], reqs = it.bev ? REQ_BEV : REQ_FOOD;
  const seats = [0, ...Array.from({ length: ch.seats }, (_, i) => i + 1)];
  return sheetHead(esc(it.n), `<span class="mono">${money(it.p)}</span>${it.al.length ? ' · contains ' + it.al.join(', ').toLowerCase() : ''}`, sh.lid ? 'Editing' : '') + `
  <div class="sh-b" data-scroll="mod">
    ${hits.length ? `<div class="callout" style="margin-bottom:13px"><b>${esc(hits.join(', '))} allergy on file for ${seatName(sh.seat).toLowerCase()}.</b> It will print on the ticket.</div>` : ''}
    ${groups.map(g => {
      const sel = sh.sel[g.n] || [];
      return `<div class="sec-l"><span class="eyebrow">${g.n}</span>${g.req ? (sel.length ? '' : pill('Required', 'amber')) : `<span class="small">${g.t === 'many' ? 'any' : 'optional'}</span>`}</div>
      <div class="opts ${g.o.length > 4 && g.o.every(o => o[0].length < 11) ? 'three' : ''}">${g.o.map(o => {
        const bad = (o[2] || []).some(a => on.includes(a));
        return `<button class="opt ${bad ? 'hit' : ''}" data-a="mOpt" data-g="${esc(g.n)}" data-o="${esc(o[0])}" aria-pressed="${sel.includes(o[0])}">${esc(o[0])}${bad || o[1] ? `<small>${bad ? 'allergy · ' + o[2].join(', ').toLowerCase() : '+' + money(o[1]).slice(1)}</small>` : ''}</button>`;
      }).join('')}</div>`;
    }).join('')}
    <div class="sec-l"><span class="eyebrow">Seat</span></div>
    <div class="hs" style="gap:8px">${seats.map(s => `<button class="seat" data-a="mSeat" data-s="${s}" aria-pressed="${sh.seat === s}">${s === 0 ? 'T' : s}${seatAllergies(ch, s).length && s ? '<i></i>' : ''}</button>`).join('')}</div>
    <div class="sec-l"><span class="eyebrow">Course</span></div>
    <div class="chips">${COURSES.map((c, i) => `<button class="chip" data-a="mCourse" data-c="${i}" aria-pressed="${sh.course === i}">${c}</button>`).join('')}</div>
    <div class="sec-l"><span class="eyebrow">Allergy alert</span><span class="small">prints on the ticket</span></div>
    <div class="chips">${algs.map(a => `<button class="chip al" data-a="mAlg" data-v="${a}" aria-pressed="${sh.allergens.includes(a) || hits.includes(a)}">${a}</button>`).join('')}</div>
    <div class="sec-l"><span class="eyebrow">Request</span></div>
    <div class="chips">${reqs.map(r => `<button class="chip" data-a="mReq" data-v="${r}" aria-pressed="${sh.reqs.includes(r)}">${r}</button>`).join('')}</div>
    <textarea class="field" rows="2" style="margin-top:13px" data-in="mNote" placeholder="Anything else for the kitchen">${esc(sh.note)}</textarea>
  </div>
  <div class="sh-f">
    <div class="stepper"><button class="ib" data-a="mQty" data-d="-1" aria-label="Less">${I.minus}</button><span>${sh.qty}</span><button class="ib" data-a="mQty" data-d="1" aria-label="More">${I.plus}</button></div>
    <button class="btn primary grow" data-a="mSave" ${missing.length ? 'disabled' : ''}>${missing.length ? 'Choose ' + esc(missing[0]) : `${sh.lid ? 'Update' : 'Add'} <span class="num">${money(unitP * sh.qty)}</span>`}</button>
  </div>`;
};

SHEETS.tray = () => {
  const ch = cur(), pend = pending(ch);
  if (!pend.length) return sheetHead('Nothing to send', 'Everything is already with the kitchen.') + `<div class="sh-pad"></div>`;
  const bySeat = {};
  pend.forEach(l => (bySeat[l.seat] = bySeat[l.seat] || []).push(l));
  return sheetHead('Review', 'Not sent yet.', `Table ${ch.table}`) + `
  <div class="sh-b" data-scroll="tray">${Object.keys(bySeat).map(Number).sort((a, b) => a - b).map(s => `
    <div class="sec-l" style="margin-bottom:0"><span class="eyebrow">${seatName(s)}${s && ch.seatPid && ch.seatPid[s] ? ' · ' + esc(firstName(guestName(ch.seatPid[s]))) : ''}</span></div>
    ${bySeat[s].map(l => `<div class="line"><div class="ln"><b>${esc(l.name)}</b>
        <div class="mods">${COURSES[l.course]}${l.mods.length ? ' · ' + esc(modText(l)) : ''}</div>${l.note ? `<div class="rq">${esc(l.note)}</div>` : ''}${l.allergens.length ? `<div class="alg">Allergy · ${esc(l.allergens.join(', '))}</div>` : ''}</div>
      <button class="ib bare" data-a="editLine" data-l="${l.lid}" aria-label="Edit ${esc(l.name)}">${I.edit}</button>
      <div class="minis"><button class="ib" data-a="qty" data-l="${l.lid}" data-d="-1" aria-label="${l.qty === 1 ? 'Remove' : 'Less'}">${l.qty === 1 ? I.x : I.minus}</button><span>${l.qty}</span><button class="ib" data-a="qty" data-l="${l.lid}" data-d="1" aria-label="More">${I.plus}</button></div></div>`).join('')}`).join('')}
  </div>
  <div class="sh-f"><button class="btn primary grow" data-a="send">Send ${sum(pend, l => l.qty)} to the kitchen <span class="num">${money(sum(pend, lineTotal))}</span></button></div>`;
};

SHEETS.ticket = () => {
  const ch = cur(), all = ui.sheet.all;
  const ls = ch.items.filter(l => l.sent && (all || l.sent === ui.ticketTs)).sort((a, b) => a.course - b.course || a.seat - b.seat), by = {};
  ls.forEach(l => (by[l.course] = by[l.course] || []).push(l));
  return sheetHead('Kitchen ticket', 'By course, then seat.') + `
  <div class="sh-b"><div class="ticket">
    <div class="c">TABLE ${ch.table} · ${ch.guests} GUESTS</div><div class="c">${ch.id} · ${esc(firstName(STAFF[ch.server].name)).toUpperCase()} · ${fmtTime(all ? now() : ui.ticketTs)}</div>${all ? '<div class="c">REPRINT</div>' : ''}<hr>
    ${Object.keys(by).map(c => `<div class="k">${COURSES[c].toUpperCase()}</div>` + by[c].map(l => `<div>${seatShort(l.seat).padEnd(3, ' ').replace(/ /g, '&nbsp;')} ${l.qty} ${esc(l.name.toUpperCase())}</div>
      ${l.mods.map(m => `<div class="m">${esc(m.n.toUpperCase())}</div>`).join('')}${l.note ? `<div class="m">${esc(l.note.toUpperCase())}</div>` : ''}${l.allergens.length ? `<div class="m"><span class="a">ALLERGY: ${esc(l.allergens.join(', ').toUpperCase())}</span></div>` : ''}`).join('')).join('')}
    <hr><div class="c">${sum(ls, l => l.qty)} ITEMS</div></div></div><div class="sh-pad"></div>`;
};

SHEETS.print = () => { const ch = cur(); return sheetHead('Print the check', `<span class="mono">${money(totals(ch).total)}</span> · prints at any station`, `Check ${ch.id}`) + `
  <div class="sh-b"><div class="list">${PRINTERS.map((p, i) => `<button data-a="printTo" data-p="${p}"><span class="lb"><b>${p}${i === 0 ? pill('Nearest') : ''}</b></span>${I.chev}</button>`).join('')}</div></div><div class="sh-pad"></div>`; };

SHEETS.move = () => {
  const ch = cur(), free = TABLE_LIST.filter(t => !openFor(t.id) && !S.linger[t.id] && !S.dirty[t.id] && t.cap >= ch.guests - 1);
  return sheetHead('Move the table', `${plural(ch.guests, 'guest')}. The check moves with them.`, `Table ${ch.table}`) + `
  <div class="sh-b"><div class="numgrid">${free.map(t => `<button data-a="moveTo" data-t="${t.id}" class="${nextRes(t.id) ? 'over' : ''}">${t.id}</button>`).join('')}</div>
    <p class="small" style="margin-top:13px">Dashed tables have a booking later tonight. A table waiting on a reset is not offered.</p></div><div class="sh-pad"></div>`;
};

SHEETS.count = () => { const ch = cur(), t = TABLES[ch.table]; return sheetHead('Guests', `Table ${ch.table} seats ${t.cap}.`) + `
  <div class="sh-b"><div class="numgrid">${Array.from({ length: Math.max(8, t.cap + 2) }, (_, i) => i + 1).map(i => `<button data-a="setCount" data-n="${i}" class="${i > t.cap ? 'over' : ''}" aria-pressed="${i === ch.guests}">${i}</button>`).join('')}</div></div><div class="sh-pad"></div>`; };

/* choose or change the table for a booking */
SHEETS.pickTable = () => {
  const r = resById(ui.sheet.id), g = guestOf(r.pid);
  const sug = suggestTables(r.party, Math.max(r.at, now()), r.dur, { ignoreId: r.id, pref: [...(r.seating || []), ...(g ? g.seating : [])] });
  return sheetHead('Table', `${esc(g ? g.name : 'Guest')} · ${fmtTime(r.at)} · party of ${r.party}`) + `
  <div class="sh-b" data-scroll="spt"><div class="list">${sug.map(x => `<button data-a="resSetTable" data-t="${x.t.id}" aria-pressed="${r.table === x.t.id}"><span class="rk">${x.t.id}</span><span class="lb"><b>${x.t.label ? esc(x.t.label) : ROOMS[x.t.room].name}</b><span>${esc(x.why.join(' · '))}</span>${x.warn ? `<span class="w">${esc(x.warn)}</span>` : ''}</span></button>`).join('')}
    <button data-a="resSetTable" data-t="" aria-pressed="${!r.table}"><span class="rk">—</span><span class="lb"><b>Decide later</b><span>Keeps the booking without a table</span></span></button></div>
    ${sug.length ? '' : `<p class="small" style="margin-top:13px">No table fits that time.</p>`}</div><div class="sh-pad"></div>`;
};

SHEETS.confirmReset = () => sheetHead('Restart the night', 'Everything goes back to 7:07 PM: the book, the floor, the guest book and the ledger. Changes made in this demo are cleared.') + `
  <div class="sh-f" style="border-top:0"><button class="btn grow" data-a="closeSheet">Keep going</button><button class="btn primary grow" data-a="resetDemoGo">Restart</button></div>`;

/* ---------- steps of service for one table ---------- */
SHEETS.steps = () => {
  const ch = checkById(ui.sheet.id);
  if (!ch) return sheetHead('Steps of service', '') + `<div class="sh-pad"></div>`;
  const info = stepInfo(ch), up = nextUp(ch), g = ch.pid && guestOf(ch.pid), n = now(), open = ch.status === 'open';
  const owed = (ch.promises || []).filter(p => !p.done && !(up.kind === 'promise' && up.pid === p.id)), tip = up.kind === 'step' ? ((info.find(x => x.id === up.id) || {}).tip || '') : '';
  /* asked twice is written out where the promise shows, with a way back for three minutes */
  const openP = k => (ch.promises || []).find(p => p.kind === k && !p.done), chkOpen = !!ch.asked && info.find(x => x.id === 'check').state === 'pending';
  const twice = (ch.promises || []).filter(p => !p.done && p.twice).map(p => ({ what: PROMISES[p.kind][0].toLowerCase(), at: p.twice, p: p.id }))
    .concat(chkOpen && ch.askedTwice ? [{ what: 'the check', at: ch.askedTwice.at, p: '' }] : []), mayUndo = canEdit(ch) || can('twice');
  const again = Object.keys(PROMISES).some(k => openP(k) && !openP(k).twice) || (chkOpen && !ch.askedTwice);
  const row = x => {
    const r = x.state === 'done' ? `${fmtT(x.at)[0]} · ${x.late ? x.late + ' min late' : 'on time'}` : x.state === 'pending' ? (x.due ? 'by ' + fmtT(x.due)[0] : 'their pace')
      : x.state === 'blank' ? 'Not recorded' : x.state === 'skip' ? 'Not ordered' : stepWindow(x).toLowerCase();
    const act = x.state === 'pending' && !x.go && !['farewell', 'reset'].includes(x.id) && !(up.kind === 'step' && up.id === x.id) ? `<button class="link plain" data-a="stepDone" data-id="${ch.id}" data-s="${x.id}">Done</button>`
      : x.state === 'done' && !x.auto && n - x.at < 3 * MIN && !['farewell', 'reset'].includes(x.id) ? `<button class="link plain" data-a="stepUndo" data-id="${ch.id}" data-s="${x.id}">Undo</button>` : '';
    return `<div class="st ${x.state}"><span class="sn">${x.n}<small>${x.who}</small></span><span class="sr">${r}</span>${act}</div>`;
  };
  return sheetHead(`Table ${ch.table}`, `${g ? esc(g.name) : 'Walk-in'} · ${plural(ch.guests, 'guest')} · seated ${fmtDur((n - ch.opened) / MIN)}`, 'Steps of service') + `
  <div class="sh-b" data-scroll="ssteps">
    <div class="answer" style="border-top:1px solid var(--line)"><p>${up.label}<small>${up.kind === 'hold' ? 'A quiet table can be exactly on pace.' : up.due ? 'By ' + fmtTime(up.due) : 'Never presented unasked.'}${tip ? ' ' + tip : ''}</small></p>${pill(up.state, up.tone)}</div>
    ${twice.map(t => `<div class="st pending"><span class="sn">Asked twice: ${t.what}<small>They had to ask again at ${fmtTime(t.at)}. What was left of the window was halved.</small></span>${mayUndo && n - t.at < 3 * MIN ? `<button class="link plain undo" data-a="askedOnce" data-id="${ch.id}" data-p="${t.p}">Undo</button>` : ''}</div>`).join('')}
    ${owed.map(p => `<div class="st pending"><span class="sn">Owed: ${PROMISES[p.kind][0].toLowerCase()}<small>Asked ${fmtDur((n - p.at) / MIN)} ago</small></span><span class="sr">by ${fmtT(p.due)[0]}</span><button class="link plain" data-a="promiseKept" data-id="${ch.id}" data-p="${p.id}">Kept</button></div>`).join('')}
    ${open ? `<div class="sec-l"><span class="eyebrow">They asked for</span><span class="small">starts a clock</span></div>
    <div class="chips">${Object.entries(PROMISES).map(([k, [l]]) => { const o = openP(k); return `<button class="chip" data-a="promise" data-id="${ch.id}" data-k="${k}" ${o && o.twice ? 'disabled' : ''}>${l}${o ? ' again' : ''}</button>`; }).join('')}<button class="chip" data-a="askCheck" data-id="${ch.id}" aria-pressed="${!!ch.asked}" ${ch.asked && (ch.askedTwice || !chkOpen) ? 'disabled' : ''}>The check${chkOpen ? ' again' : ''}</button></div>
    ${again ? `<p class="small" style="margin-top:8px">Again means they had to ask twice. It is marked asked twice, what is left of its window is halved, and it goes first.</p>` : ''}
    <div class="sec-l"><span class="eyebrow">Give them space</span><span class="small">the whole team sees it</span></div>
    <div class="chips">${ch.hold ? `<button class="chip" data-a="holdEnd" data-id="${ch.id}" aria-pressed="true">End the quiet</button>` : [[10, '10 minutes'], [15, '15 minutes'], [0, 'Until they signal']].map(([m, l]) => `<button class="chip" data-a="hold" data-id="${ch.id}" data-m="${m}">${l}</button>`).join('')}</div>` : ''}
    <div class="sec-l"><span class="eyebrow">The standard</span><button class="link plain" style="min-height:26px" data-a="standardOpen">Windows</button></div>
    ${(k => `<p class="eyebrow lh">Door</p><div class="st done"><span class="sn">Checkpoint<small>${k.words}</small></span><span class="sr">${fmtT(k.at)[0]}</span></div>`)(checkpointOf(ch))}
    <p class="eyebrow lh">Arrival and experience</p>${info.filter(x => !['farewell', 'reset'].includes(x.id)).map(row).join('')}
    <p class="eyebrow lh">Exit</p>${info.filter(x => ['farewell', 'reset'].includes(x.id)).map(row).join('')}
  </div>
  ${up.act ? `<div class="sh-f"><button class="btn primary grow" data-a="${up.act[0]}" data-id="${ch.id}" data-s="${up.id || ''}" data-p="${up.pid || ''}" data-t="${ch.table}">${up.act[1] === 'Done' ? 'Mark done' : up.act[1]}</button></div>` : `<div class="sh-pad"></div>`}`;
};

SHEETS.note = () => sheetHead('Shift note', 'For everyone on tonight. Keep guests\u2019 private details out of it.') + `
  <div class="sh-b"><textarea class="field" rows="3" data-in="noteText" data-focus="noteText" placeholder="What should the whole team know">${esc(ui.sheet.text || '')}</textarea></div>
  <div class="sh-f"><button class="btn primary grow" data-a="noteSave">Add the note</button></div>`;
