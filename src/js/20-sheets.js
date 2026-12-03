/* ==========================================================================
   Bottom sheets
   ========================================================================== */

SHEETS.add = () => sheetHead('Add', 'What just happened at the door?') + `
  <div class="sh-b"><div class="menu-list">
    <button data-a="nrStart">${I.book}<span>New reservation<small>Find a time, then a guest</small></span></button>
    <button data-a="walkinOpen">${I.door}<span>Seat a walk-in<small>Best free table for the party</small></span></button>
    <button data-a="wlOpen">${I.clock}<span>Add to the waitlist<small>With an honest quote</small></span></button>
  </div></div><div class="sh-pad"></div>`;

/* ---------- reservation ---------- */
SHEETS.res = () => {
  const r = resById(ui.sheet.id), g = guestOf(r.pid), st = resStatus(r), isToday = dayKey(r.at) === todayKey();
  const order = ['booked', 'confirmed', 'arrived', 'seated', 'finished'], idx = order.indexOf(r.status);
  const steps = idx >= 0 ? `<div class="steps">${order.map((s, i) => `${i ? `<u class="${i <= idx ? 'on' : ''}"></u>` : ''}<i class="${i <= idx ? 'on' : ''}"></i>`).join('')}</div>
    <div class="steplabels">${['Booked', 'Confirmed', 'Arrived', 'Seated', 'Finished'].map((l, i) => `<span class="${i <= idx ? 'on' : ''}">${l}</span>`).join('')}</div>` : '';
  const up = UPCOMING.includes(r.status);
  let foot;
  if (r.status === 'arrived') foot = `<button class="btn" data-a="resUnarrive">${I.undo}Undo</button><button class="btn primary grow big" data-a="resSeat">Seat now</button>`;
  else if (up && isToday) foot = `${r.status === 'booked' ? `<button class="btn" data-a="resConfirm">Confirm</button>` : ''}<button class="btn primary grow big" data-a="resArrive">Check in</button>`;
  else if (r.status === 'booked') foot = `<button class="btn primary grow big" data-a="resConfirm">Confirm</button>`;
  else if (r.status === 'confirmed') foot = `<button class="btn grow" data-a="resEdit">Change booking</button>`;
  else if (r.status === 'seated') foot = `<button class="btn primary grow big" data-a="resTable">Open table ${r.table}</button>`;
  else foot = `<button class="btn primary grow" data-a="nrStart" data-p="${r.pid}">Book again</button>`;
  return sheetHead(`${esc(g ? g.name : 'Guest')} ${g ? seal(g, 20) : ''}`, `${fmtDay(r.at)} · ${fmtTime(r.at)} · ${plural(r.party, 'guest')} · ${r.table ? 'Table ' + r.table + ', ' + ROOMS[TABLES[r.table].room].name : '<span style="color:var(--warn)">No table yet</span>'}`, true) + `
  <div class="sh-b" data-scroll="sres">
    ${steps}
    <div class="res-f" style="margin:0 0 4px">${st === 'late' ? `<span class="pill late">Late ${fmtDur((now() - r.at) / MIN)}</span>` : pill(st)}${r.occasion ? `<span class="tagc vip">✦ ${esc(r.occasion)}</span>` : ''}${guestFlags(g, { full: 1 })}${(r.seating || []).map(z => `<span class="tagc">${SEATING_NAME[z]}</span>`).join('')}<span class="tagc">via ${esc(r.source)}</span></div>
    ${r.notes ? `<p class="note-l" style="font-size:16.500px;margin:10px 0 4px;line-height:1.35">“${esc(r.notes)}”</p>` : ''}
    ${g && g.notes ? `<p class="muted" style="font-size:13px;margin:8px 0 0;line-height:1.4">${esc(g.notes)}</p>` : ''}
    ${g ? `<button class="pick" style="margin-top:14px" data-a="guestOpen" data-p="${g.pid}">${avatar(g.name, 'sm')}<span class="pb2"><b>${plural(g.visits, 'visit')}${g.visits ? ' · ' + money0(g.spend / g.visits) + ' a visit' : ''}</b><span>${g.quid ? 'QUID ' + quidShort(g.quid) + (g.known.length ? ' · also known at ' + g.known.join(', ') : '') : 'Provisional identity · no QUID yet'}</span></span>${I.chev}</button>` : ''}
    ${up || r.status === 'arrived' ? `<div class="rowbtns">
      <button class="btn" data-a="textOpen" data-id="${r.id}">${I.msg}Text guest</button>
      <button class="btn" data-a="pickTable">${I.floor}${r.table ? 'Move table' : 'Assign table'}</button>
      <button class="btn" data-a="resEdit">${I.edit}Change</button></div>` : ''}
    ${up ? `<div style="display:flex;gap:8px;margin-top:8px"><button class="btn sm danger grow" data-a="resCancel">Cancel booking</button>${isToday ? `<button class="btn sm danger grow" data-a="resNoShow">No-show</button>` : ''}</div>` : ''}
  </div>
  <div class="sh-f">${foot}</div>`;
};

/* ---------- seat a party: ranked tables with reasons ---------- */
SHEETS.seat = () => {
  const sh = ui.sheet;
  let party = sh.party, g = sh.pid ? guestOf(sh.pid) : null, assigned = null, ignoreId, pref = [];
  if (sh.kind === 'res') { const r = resById(sh.id); party = r.party; g = guestOf(r.pid); assigned = r.table; ignoreId = r.id; pref = r.seating || []; }
  if (sh.kind === 'wait') { const w = waitById(sh.id); party = w.party; g = guestOf(w.pid); }
  pref = [...new Set([...pref, ...(g ? g.seating : [])])];
  let sug = suggestTables(party, now(), turnFor(party), { now: true, ignoreId, pref });
  if (assigned) sug.sort((a, b) => (b.t.id === assigned) - (a.t.id === assigned));
  const held = assigned && !sug.some(x => x.t.id === assigned);
  const clean = sug.some(x => !x.warn);
  const rows = sug.map((x, i) => `<button class="pick" data-a="seatAt" data-t="${x.t.id}">
      <span class="rk">${x.t.id}</span>
      <span class="pb2"><b>Table ${x.t.id} · ${x.t.label ? esc(x.t.label) : ROOMS[x.t.room].short}${x.t.id === assigned ? ' <span class="pill confirmed">Assigned</span>' : i === 0 && !x.warn ? ' <span class="pill seated">Best fit</span>' : ''}</b>
      <span>${esc(x.why.join(' · '))}</span>${x.warn ? `<span class="w">${esc(x.warn)}</span>` : ''}</span>${I.chev}</button>`).join('');
  return sheetHead(`Seat ${esc(g ? lastName(g.name) : 'walk-in')} · ${party}`, `${g && g.allergies.length ? g.allergies.join(', ') + ' allergy. ' : ''}${pref.length ? 'Likes: ' + pref.map(z => SEATING_NAME[z].toLowerCase()).join(', ') + '. ' : ''}Tables are ranked by fit, time free and server load.`) + `
  <div class="sh-b" data-scroll="sseat">
    ${held ? `<div class="banner amber" style="margin:0 0 10px">${I.clock}<span>Table ${assigned} isn’t free yet. Here are the alternatives.</span></div>` : ''}
    ${sug.length && !clean ? `<div class="banner amber" style="margin:0 0 10px">${I.clock}<span>Nothing is free for a full ${turnFor(party)}-minute turn. These would be short seatings.</span></div>` : ''}
    ${rows || `<div class="empty"><b>Nothing fits right now.</b>About ${quoteWait(party)} minutes for a party of ${party}.</div>`}
  </div><div class="sh-pad"></div>`;
};

/* ---------- a table on the floor ---------- */
SHEETS.table = () => {
  const t = TABLES[ui.sheet.t], s = tableState(t.id), room = ROOMS[t.room], srv = STAFF[t.server], n = now();
  const zones = t.zones.map(z => SEATING_NAME[z]).join(' · ');
  if (s.s === 'seated') {
    const ch = s.ch, g = ch.pid && guestOf(ch.pid), tt = totals(ch), r = ch.resId && resById(ch.resId), mine = isMine(ch);
    const last = ch.items.filter(l => l.sent).sort((a, b) => b.sent - a.sent)[0];
    const stage = { seated: 'Just seated, nothing ordered', unsent: `${plural(pending(ch).length, 'item')} not sent yet`, dining: last ? `${COURSES[last.course]} sent ${fmtDur((n - last.sent) / MIN)} ago` : '', paying: 'Check is down' }[s.stage];
    return sheetHead(`Table ${t.id}`, `${t.label ? t.label + ' · ' : ''}${room.name} · ${plural(ch.guests, 'guest')} · seated ${fmtDur((n - ch.opened) / MIN)} · ${esc(firstName(STAFF[ch.server].name))}`) + `
    <div class="sh-b">
      ${g ? `<button class="pick" data-a="guestOpen" data-p="${g.pid}">${avatar(g.name, 'sm')}<span class="pb2"><b>${gname(g)}</b><span>${plural(g.visits, 'visit')}${r && r.occasion ? ' · ✦ ' + esc(r.occasion) : ''}</span><span class="res-f">${guestFlags(g)}</span></span>${I.chev}</button>` : `<p class="muted" style="font-size:13.500px;margin-bottom:10px">Walk-in party. No guest attached.</p>`}
      ${r && r.notes ? `<p class="note-l" style="font-size:15.500px;margin:4px 0 10px">“${esc(r.notes)}”</p>` : ''}
      <div class="statgrid two" style="margin:0"><div class="card"><div class="stat ${s.stage === 'unsent' ? '' : 'gold'}"><b style="font-size:13px;line-height:22px;letter-spacing:.04em">${stage}</b><span>Where they are</span></div></div><div class="card"><div class="stat"><b class="mono" style="font-size:19px">${money(tt.total)}</b><span>Check #${ch.id}</span></div></div></div>
      ${r && freeMinutes(t.id, n, r.id) < 240 ? `<p class="muted" style="font-size:12.500px;margin-top:10px">Next booking on this table at ${fmtTime(n + freeMinutes(t.id, n, r.id) * MIN)}.</p>` : ''}
    </div>
    <div class="sh-f">${mine
      ? `<button class="btn grow" data-a="tCheck" data-id="${ch.id}">${I.receipt}Check</button><button class="btn primary grow big" data-a="tOrder" data-id="${ch.id}">Order ${I.arrow}</button>`
      : me().home === 'book' ? `<button class="btn" data-a="pickup" data-id="${ch.id}">Take table</button><button class="btn primary grow" data-a="tCheck" data-id="${ch.id}">${I.receipt}View check</button>`
      : `<button class="btn grow" data-a="tCheck" data-id="${ch.id}">View check</button><button class="btn primary grow" data-a="pickup" data-id="${ch.id}">Pick up table</button>`}</div>`;
  }
  if (s.s === 'dirty') return sheetHead(`Table ${t.id}`, `${room.name} · finished ${fmtDur((n - s.since) / MIN)} ago · needs a reset${s.res ? ` · next booking ${fmtTime(s.res.at)}` : ''}`) + `
    <div class="sh-b"><p class="it" style="font-size:18px;color:var(--ink-2);line-height:1.4">Cleared, wiped, set. Then it goes back on the floor.</p></div>
    <div class="sh-f"><button class="btn primary grow big" data-a="tableReady" data-t="${t.id}">${I.check}Table is ready</button></div>`;
  const nx = s.res, g = nx && guestOf(nx.pid);
  const door = S.res.filter(r => r.status === 'arrived' && r.party <= t.cap && r.id !== (nx && nx.id));
  const wait = S.wait.filter(w => ['waiting', 'notified'].includes(w.status) && w.party <= t.cap);
  const fm = freeMinutes(t.id, n);
  return sheetHead(`Table ${t.id}`, `${t.label ? t.label + ' · ' : ''}${room.name} · seats ${t.cap}${zones ? ' · ' + zones : ''} · ${esc(firstName(srv.name))}’s section`) + `
  <div class="sh-b" data-scroll="stable">
    ${nx ? `<div class="grp-t">Booked for</div><button class="pick" aria-pressed="${nx.status === 'arrived'}" data-a="seatAt" data-t="${t.id}" data-kind="res" data-id="${nx.id}"><span class="rk">${nx.party}</span><span class="pb2"><b>${gname(g)}</b><span>${fmtTime(nx.at)}${nx.status === 'arrived' ? ' · at the door now' : isLate(nx) ? ' · late ' + fmtDur((n - nx.at) / MIN) : ''}</span><span class="res-f">${guestFlags(g)}</span></span><span class="res-act ${nx.status === 'arrived' ? 'teal' : ''}" style="margin:0;display:grid;place-items:center">Seat</span></button>` : ''}
    ${door.length || wait.length ? `<div class="grp-t">Waiting to be seated</div>` : ''}
    ${door.map(r => { const x = guestOf(r.pid); return `<button class="pick" data-a="seatAt" data-t="${t.id}" data-kind="res" data-id="${r.id}"><span class="rk">${r.party}</span><span class="pb2"><b>${gname(x)}</b><span>At the door · booked ${fmtTime(r.at)}${r.table ? ' on table ' + r.table : ''}</span></span>${I.chev}</button>`; }).join('')}
    ${wait.map(w => { const x = guestOf(w.pid); return `<button class="pick" data-a="seatAt" data-t="${t.id}" data-kind="wait" data-id="${w.id}"><span class="rk">${w.party}</span><span class="pb2"><b>${gname(x)}</b><span>Waitlist · ${fmtDur((n - w.joined) / MIN)} of ${w.quote} min</span></span>${I.chev}</button>`; }).join('')}
    <div class="grp-t">Walk-in <span class="tag">${fm === Infinity ? 'Free for the night' : 'Free for ' + fmtDur(fm)}</span></div>
    <div class="numgrid">${Array.from({ length: Math.min(t.cap + 1, 8) }, (_, i) => i + 1).map(i => `<button class="${i > t.cap ? 'over' : ''}" data-a="seatAt" data-t="${t.id}" data-kind="walkin" data-party="${i}">${i}</button>`).join('')}</div>
  </div><div class="sh-pad"></div>`;
};

SHEETS.walkin = () => sheetHead('Walk-in', 'How many guests?') + `
  <div class="sh-b"><div class="numgrid">${Array.from({ length: 8 }, (_, i) => i + 1).map(i => `<button data-a="walkinParty" data-n="${i}">${i}</button>`).join('')}</div></div><div class="sh-pad"></div>`;

SHEETS.wlAdd = () => {
  const sh = ui.sheet, g = sh.pid && guestOf(sh.pid), q = quoteWait(sh.party);
  return sheetHead('Waitlist', `Honest quote for a party of ${sh.party}: ${q ? 'about ' + q + ' minutes' : 'a table is free now'}.`) + `
  <div class="sh-b">
    <div class="grp-t" style="margin-top:2px">Party</div>
    <div class="numgrid">${Array.from({ length: 8 }, (_, i) => i + 1).map(i => `<button data-a="wlParty" data-n="${i}" aria-pressed="${sh.party === i}">${i}</button>`).join('')}</div>
    <div class="grp-t">Guest</div>
    ${g ? `<div class="pick" aria-pressed="true">${avatar(g.name, 'sm')}<span class="pb2"><b>${gname(g)}</b><span>${g.quid ? 'QUID ' + quidShort(g.quid) : 'Provisional'}</span></span><button class="btn sm quiet" data-a="wlClear">Change</button></div>`
      : `<div style="display:flex;gap:8px;margin-bottom:8px"><input class="field" data-in="wlName" data-focus="wlName" placeholder="Name" value="${esc(sh.name)}" autocomplete="off"><button class="btn sq" style="height:46px;min-height:46px;width:46px" data-a="quidOpen" data-mode="wl" aria-label="Enter QUID">${I.scan}</button></div>
         <input class="field" data-in="wlPhone" data-focus="wlPhone" placeholder="Mobile, for the table-ready text" inputmode="tel" value="${esc(sh.phone)}">`}
  </div>
  <div class="sh-f"><div class="stepper"><button data-a="wlQuote" data-d="-5" aria-label="Less">${I.minus}</button><span style="min-width:54px">${sh.quote ?? q}m</span><button data-a="wlQuote" data-d="5" aria-label="More">${I.plus}</button></div>
    <button class="btn primary grow" data-a="wlSave" ${g || sh.name.trim() ? '' : 'disabled'}>Add to waitlist</button></div>`;
};

/* ---------- QUID entry ---------- */
SHEETS.quid = () => {
  const sh = ui.sheet, v = sh.val, chk = quidCheck(v), full = v.length === 16;
  let msg = 'Type the 16 digits, or have the guest show their QUID.', who = '';
  if (v.length && !full) msg = `${v.length} of 16 digits`;
  if (full && !chk.ok) msg = `<span style="color:var(--warn)">${chk.why}. This QUID will not be accepted.</span>`;
  if (chk.ok) {
    const g = guestByQuid(v), p = DIRECTORY[v];
    who = g ? `${esc(g.name)} · in your guest book` : p ? `${esc(p.name)} · first visit here · known at ${p.known.join(', ')}` : 'Valid QUID · resolves at the id layer';
    msg = `<span style="color:var(--green)">${chk.why}.</span> ${who}`;
  }
  const title = { identify: 'Link a QUID', find: 'Find by QUID', nr: 'Guest QUID', wl: 'Guest QUID', seat: `QUID · seat ${sh.seat}` }[sh.mode];
  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'go'];
  return sheetHead(title, msg) + `
  <div class="sh-b">
    <div class="readout ${chk.ok ? 'ok' : ''}">${v ? quidFmt(v) : '<span class="ph">0000 0000 0000 0000</span>'}</div>
    <button class="btn sm quiet" style="width:100%;margin-bottom:10px" data-a="quidDemo">${I.scan}Scan (demo: fills a real QUID)</button>
    <div class="keypad" style="max-width:none">${keys.map(k => k === 'del' ? `<button class="ghost" data-a="quidDel" aria-label="Delete">${I.back}</button>`
      : k === 'go' ? `<button class="go" data-a="quidGo" ${full ? '' : 'disabled'} aria-label="Continue">${I.arrow}</button>` : `<button data-a="quidKey" data-d="${k}">${k}</button>`).join('')}</div>
  </div><div class="sh-pad"></div>`;
};

SHEETS.text = () => {
  const sh = ui.sheet, r = sh.id && resById(sh.id), g = guestOf(r ? r.pid : sh.pid);
  const msgs = r && r.status === 'arrived' ? ['Your table is ready. Please see the host.', 'A few more minutes. Thank you for your patience.']
    : r && isLate(r) ? ['Running late? We are holding your table for 15 more minutes.', 'We could not hold your table any longer. Reply to rebook.']
    : r ? ['Looking forward to hosting you. Reply YES to confirm.', 'A reminder of your table tonight. See you soon.'] : ['Thank you for dining with us.', 'A table has opened up tonight. Reply to book.'];
  return sheetHead(`Text ${esc(firstName(g.name))}`, `${esc(g.phone || 'No mobile number on file')} · simulated in this prototype`) + `
  <div class="sh-b"><div class="menu-list">${msgs.map(m => `<button data-a="textSend" data-m="${esc(m)}">${I.msg}<span style="font-weight:400;line-height:1.35">${esc(m)}</span></button>`).join('')}</div></div><div class="sh-pad"></div>`;
};

SHEETS.invite = () => {
  const g = guestOf(ui.sheet.pid);
  return sheetHead('Invite to Lilli', `${esc(g.name)} gets a QUID when they accept. Until then the email is kept only as a hash.`) + `
  <div class="sh-b"><input class="field" data-in="inviteEmail" data-focus="inviteEmail" placeholder="Email address" inputmode="email" autocomplete="off" value="${esc(ui.sheet.email || '')}">
    <p class="muted" style="font-size:12.500px;margin-top:10px;line-height:1.45">Writes <span class="mono gold">invitation.issued</span> with you as the inviter and this venue as the place.</p></div>
  <div class="sh-f"><button class="btn primary grow" data-a="inviteSend">Issue invitation</button></div>`;
};

SHEETS.prefs = () => {
  const sh = ui.sheet, g = guestOf(sh.pid);
  const set = (list, key, cls = '') => list.map(x => { const [k, l] = Array.isArray(x) ? x : [x, x]; return `<button class="chip ${cls}" data-a="prefToggle" data-k="${key}" data-v="${k}" aria-pressed="${sh[key].includes(k)}">${l}</button>`; }).join('');
  return sheetHead('Stated preference', `${esc(g.name)} · saved against the person, so it follows them`) + `
  <div class="sh-b" data-scroll="sprefs">
    <div class="grp-t" style="margin-top:2px">Allergies <span class="tag al">Flagged at the table</span></div><div class="chips">${set(ALLERGENS, 'allergies', 'al')}</div>
    <div class="grp-t">Dietary</div><div class="chips">${set(DIETS, 'diet')}</div>
    <div class="grp-t">Seating</div><div class="chips">${set(SEATING, 'seating')}</div>
    <div class="grp-t">Tags</div><div class="chips">${set(TAGS, 'tags')}</div>
  </div>
  <div class="sh-f"><button class="btn primary grow" data-a="prefSave">Save</button></div>`;
};

/* who is sitting where: a QUID per seat brings that guest's allergies to the order */
SHEETS.seatGuests = () => {
  const ch = cur(), edit = canEdit(ch);
  return sheetHead(`Table ${ch.table} · who’s here`, 'A QUID on a seat brings that guest’s allergies and preferences to the order.') + `
  <div class="sh-b" data-scroll="ssg">${Array.from({ length: ch.seats }, (_, i) => i + 1).map(s => {
    const pid = ch.seatPid && ch.seatPid[s], g = pid && guestOf(pid);
    return g ? `<div class="pick"><span class="rk">${s}</span><button class="pb2" data-a="guestOpen" data-p="${g.pid}"><b>${gname(g)}</b><span>${g.quid ? 'QUID ' + quidShort(g.quid) : 'Provisional'}</span><span class="res-f">${guestFlags(g)}</span></button>${edit && pid !== ch.pid ? `<button class="edit" data-a="seatClear" data-s="${s}" aria-label="Remove">${I.x}</button>` : ''}</div>`
      : `<div class="pick"><span class="rk" style="color:var(--ink-3)">${s}</span><span class="pb2"><b style="font-weight:500;color:var(--ink-2)">Guest</b><span>Not identified</span></span>${edit ? `<button class="btn sm" data-a="quidOpen" data-mode="seat" data-s="${s}">${I.scan}QUID</button>` : ''}</div>`;
  }).join('')}</div><div class="sh-pad"></div>`;
};

SHEETS.alert = () => {
  const sh = ui.sheet, it = ITEMS[sh.iid], ch = cur();
  const pid = ch.seatPid && ch.seatPid[sh.seat], who = pid ? firstName(guestName(pid)) : 'A guest at this table';
  return sheetHead('Allergy on file', '') + `
  <div class="sh-b"><div class="banner alert" style="margin:0">${I.warn}<span><b>${esc(who)} has a ${esc(sh.hits.join(' and ').toLowerCase())} allergy.</b><br>${esc(it.n)} contains ${esc(sh.hits.join(' and ').toLowerCase())}.</span></div>
    <p class="muted" style="font-size:13px;margin-top:12px;line-height:1.45">If you add it, the allergy prints inverted on the kitchen ticket for ${seatName(sh.seat).toLowerCase()}.</p></div>
  <div class="sh-f"><button class="btn grow" data-a="closeSheet">Don’t add</button><button class="btn danger grow" data-a="alertAdd">Add with alert</button></div>`;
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
  return sheetHead(esc(it.n), `${money(it.p)}${it.al.length ? ' · contains ' + it.al.join(', ').toLowerCase() : ''}${sh.lid ? ' · editing' : ''}`) + `
  <div class="sh-b" data-scroll="mod">
    ${hits.length ? `<div class="banner alert" style="margin:0 0 6px">${I.warn}<span><b>${esc(hits.join(', '))} allergy on file for ${seatName(sh.seat).toLowerCase()}.</b> It will print on the ticket.</span></div>` : ''}
    ${groups.map(g => {
      const sel = sh.sel[g.n] || [];
      return `<div class="grp-t">${g.n} ${g.req ? `<span class="tag ${sel.length ? 'ok' : 'req'}">${sel.length ? 'Done' : 'Required'}</span>` : `<span class="tag">${g.t === 'many' ? 'Any' : 'Optional'}</span>`}</div>
      <div class="opts ${g.o.length > 4 && g.o.every(o => o[0].length < 11) ? 'three' : ''}">${g.o.map(o => {
        const bad = (o[2] || []).some(a => on.includes(a));
        return `<button class="opt ${bad ? 'hit' : ''}" data-a="mOpt" data-g="${esc(g.n)}" data-o="${esc(o[0])}" aria-pressed="${sel.includes(o[0])}">${esc(o[0])}<small>${bad ? '⚠ ' + o[2].join(', ').toLowerCase() : o[1] ? '+' + money(o[1]).slice(1) : ''}</small></button>`;
      }).join('')}</div>`;
    }).join('')}
    <div class="grp-t" >Seat</div>
    <div class="hscroll" style="padding:3px 0">${seats.map(s => `<button class="seat" style="height:44px;min-width:44px;font-size:16px" data-a="mSeat" data-s="${s}" aria-pressed="${sh.seat === s}">${s === 0 ? 'T' : s}${seatAllergies(ch, s).length && s ? `<i class="al">${I.warn}</i>` : ''}</button>`).join('')}</div>
    <div class="grp-t">Course</div>
    <div class="chips">${COURSES.map((c, i) => `<button class="chip" data-a="mCourse" data-c="${i}" aria-pressed="${sh.course === i}">${c}</button>`).join('')}</div>
    <div class="grp-t">Allergy alert <span class="tag al">Prints on the ticket</span></div>
    <div class="chips">${algs.map(a => `<button class="chip al" data-a="mAlg" data-v="${a}" aria-pressed="${sh.allergens.includes(a) || hits.includes(a)}">${a}</button>`).join('')}</div>
    <div class="grp-t">Special request</div>
    <div class="chips">${reqs.map(r => `<button class="chip" data-a="mReq" data-v="${r}" aria-pressed="${sh.reqs.includes(r)}">${r}</button>`).join('')}</div>
    <textarea class="field" rows="2" style="margin-top:8px" data-in="mNote" placeholder="Anything else for the kitchen…">${esc(sh.note)}</textarea>
  </div>
  <div class="sh-f">
    <div class="stepper"><button data-a="mQty" data-d="-1" aria-label="Less">${I.minus}</button><span>${sh.qty}</span><button data-a="mQty" data-d="1" aria-label="More">${I.plus}</button></div>
    <button class="btn primary grow" data-a="mSave" ${missing.length ? 'disabled' : ''}>${missing.length ? 'Choose ' + esc(missing[0]) : `${sh.lid ? 'Update' : 'Add · ' + (sh.seat === 0 ? 'table' : 'seat ' + sh.seat)} <span class="num">${money(unitP * sh.qty)}</span>`}</button>
  </div>`;
};

SHEETS.tray = () => {
  const ch = cur(), pend = pending(ch);
  if (!pend.length) return sheetHead('Nothing to send', 'Everything is already with the kitchen.') + `<div class="sh-pad"></div>`;
  const bySeat = {};
  pend.forEach(l => (bySeat[l.seat] = bySeat[l.seat] || []).push(l));
  return sheetHead('Review', `Table ${ch.table} · not sent yet`) + `
  <div class="sh-b" data-scroll="tray">${Object.keys(bySeat).map(Number).sort((a, b) => a - b).map(s => `
    <div class="grp-t">${seatName(s)}${s && ch.seatPid && ch.seatPid[s] ? ' · ' + esc(firstName(guestName(ch.seatPid[s]))) : ''}</div>
    ${bySeat[s].map(l => `<div class="tline"><div class="ln"><b>${esc(l.name)}</b> <span class="muted" style="font-size:12.500px">· ${COURSES[l.course]}</span>
        ${l.mods.length ? `<div class="mods">${esc(modText(l))}</div>` : ''}${l.note ? `<div class="note">“${esc(l.note)}”</div>` : ''}${l.allergens.length ? `<div class="alg-l">${I.warn} ${esc(l.allergens.join(', '))}</div>` : ''}</div>
      <button class="edit" data-a="editLine" data-l="${l.lid}" aria-label="Edit">${I.edit}</button>
      <div class="minis"><button data-a="qty" data-l="${l.lid}" data-d="-1" aria-label="Less">${l.qty === 1 ? I.x : I.minus}</button><span>${l.qty}</span><button data-a="qty" data-l="${l.lid}" data-d="1" aria-label="More">${I.plus}</button></div></div>`).join('')}`).join('')}
  </div>
  <div class="sh-f"><button class="btn primary grow big" data-a="send">Send ${sum(pend, l => l.qty)} to the kitchen <span class="num">${money(sum(pend, lineTotal))}</span></button></div>`;
};

SHEETS.ticket = () => {
  const ch = cur(), all = ui.sheet.all;
  const ls = ch.items.filter(l => l.sent && (all || l.sent === ui.ticketTs)).sort((a, b) => a.course - b.course || a.seat - b.seat), by = {};
  ls.forEach(l => (by[l.course] = by[l.course] || []).push(l));
  return sheetHead('Kitchen ticket', 'By course, then seat number ascending.') + `
  <div class="sh-b"><div class="ticket">
    <div class="c">TABLE ${ch.table} · ${ch.guests} GUESTS</div><div class="c">#${ch.id} · ${esc(firstName(STAFF[ch.server].name)).toUpperCase()} · ${fmtTime(all ? now() : ui.ticketTs)}</div>${all ? '<div class="c">** REPRINT **</div>' : ''}<hr>
    ${Object.keys(by).map(c => `<div class="k">— ${COURSES[c].toUpperCase()} —</div>` + by[c].map(l => `<div>${seatShort(l.seat).padEnd(3, ' ').replace(/ /g, '&nbsp;')} ${l.qty} ${esc(l.name.toUpperCase())}</div>
      ${l.mods.map(m => `<div class="m">-- ${esc(m.n.toUpperCase())}</div>`).join('')}${l.note ? `<div class="m">-- “${esc(l.note.toUpperCase())}”</div>` : ''}${l.allergens.length ? `<div class="m"><span class="a">!! ALLERGY: ${esc(l.allergens.join(', ').toUpperCase())}</span></div>` : ''}`).join('')).join('')}
    <hr><div class="c">${sum(ls, l => l.qty)} ITEMS</div></div></div><div class="sh-pad"></div>`;
};

SHEETS.print = () => { const ch = cur(); return sheetHead('Print the check', `#${ch.id} · ${money(totals(ch).total)} · prints at any station`) + `
  <div class="sh-b"><div class="menu-list">${PRINTERS.map((p, i) => `<button data-a="printTo" data-p="${p}">${I.print}<span>${p}</span>${i === 0 ? '<span class="sub">Nearest</span>' : ''}</button>`).join('')}</div></div><div class="sh-pad"></div>`; };

SHEETS.move = () => {
  const ch = cur(), free = TABLE_LIST.filter(t => !openFor(t.id) && t.cap >= ch.guests - 1);
  return sheetHead('Move the table', `Table ${ch.table} · ${plural(ch.guests, 'guest')}. The check moves with them.`) + `
  <div class="sh-b"><div class="numgrid">${free.map(t => `<button data-a="moveTo" data-t="${t.id}" class="${nextRes(t.id) || S.dirty[t.id] ? 'over' : ''}">${t.id}</button>`).join('')}</div>
    <p class="muted" style="font-size:12.500px;margin-top:10px">Amber tables have a booking later tonight or need a reset.</p></div><div class="sh-pad"></div>`;
};

SHEETS.count = () => { const ch = cur(), t = TABLES[ch.table]; return sheetHead('Guests', `Table ${ch.table} seats ${t.cap}.`) + `
  <div class="sh-b"><div class="numgrid">${Array.from({ length: Math.max(8, t.cap + 2) }, (_, i) => i + 1).map(i => `<button data-a="setCount" data-n="${i}" class="${i > t.cap ? 'over' : ''}" aria-pressed="${i === ch.guests}">${i}</button>`).join('')}</div></div><div class="sh-pad"></div>`; };

/* choose or change the table for a booking */
SHEETS.pickTable = () => {
  const r = resById(ui.sheet.id), g = guestOf(r.pid);
  const sug = suggestTables(r.party, Math.max(r.at, now()), r.dur, { ignoreId: r.id, pref: [...(r.seating || []), ...(g ? g.seating : [])] });
  return sheetHead('Table', `${esc(g ? g.name : 'Guest')} · ${fmtTime(r.at)} · ${plural(r.party, 'guest')}`) + `
  <div class="sh-b" data-scroll="spt">${sug.map(x => `<button class="pick" data-a="resSetTable" data-t="${x.t.id}" aria-pressed="${r.table === x.t.id}"><span class="rk">${x.t.id}</span><span class="pb2"><b>Table ${x.t.id} · ${x.t.label ? esc(x.t.label) : ROOMS[x.t.room].short}</b><span>${esc(x.why.join(' · '))}</span>${x.warn ? `<span class="w">${esc(x.warn)}</span>` : ''}</span></button>`).join('') || `<div class="empty"><b>No table fits that time.</b></div>`}
    <button class="pick" data-a="resSetTable" data-t="" aria-pressed="${!r.table}"><span class="rk">—</span><span class="pb2"><b>Decide later</b><span>Keeps the booking without a table</span></span></button></div><div class="sh-pad"></div>`;
};

SHEETS.confirmReset = () => sheetHead('Restart the night?', 'Everything goes back to 7:07 PM: the book, the floor, the guest book and the ledger. Changes you made in this demo are cleared.') + `
  <div class="sh-f" style="border-top:0"><button class="btn grow" data-a="closeSheet">Keep going</button><button class="btn primary grow" data-a="resetDemoGo">Restart</button></div>`;
