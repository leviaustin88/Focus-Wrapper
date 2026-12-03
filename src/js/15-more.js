/* ==========================================================================
   More: the shift at a glance, Lilli OS (ledger and QUID rules), settings
   ========================================================================== */

const QUID_RULES = [
  [I.hex, 'One QUID per person.', 'Checked before any lookup: scheme version, 16 digits, Luhn check digit. A retired QUID still resolves to the same person.'],
  [I.user, 'No QUID is not a dead end.', 'Phone and walk-in guests get a provisional identity. It becomes a real one the moment a QUID is presented, and their history moves with it.'],
  [I.chain, 'Append-only and hash-chained.', 'Every event carries the hash of the one before. Nothing is edited. A correction is its own event (event.reversed).'],
  [I.shield, 'No personal data in the ledger.', 'Names and phone numbers stay in this venue’s guest book. Invitation emails are held as a hash. Payments are a token, never a card.'],
  [I.door, 'The door is an identity crossing.', 'A verified QUID at the host stand writes door.entered. A QUID that fails writes door.refused with no person attached.'],
  [I.floor, 'Every event knows its place.', 'Tenant, node and place_id come from the Places Register. Each table is a child place of its room.'],
  [I.leaf, 'Stated and revealed preference.', 'Allergies and seating are stated. What a guest actually orders is revealed. Both are captured against the person, with consent implied by the QUID.'],
];

TABS.more = () => {
  const u = me(), st = shiftStats(), prop = Object.values(EV).filter(e => !e.core).length;
  const tile = (v, l, c = '') => `<div class="card"><div class="stat ${c}"><b>${v}</b><span>${l}</span></div></div>`;
  return mainHdr('More', `Node ${VENUE.node}`) + `
  <div class="scroll" data-scroll="main">
    <div class="card stripe" style="margin:0 14px;display:flex;gap:16px;align-items:center;padding-left:20px">${avatar(u.name)}
      <div style="flex:1;min-width:0"><b class="it" style="font-size:23px;font-weight:500;line-height:1.1">${esc(u.name)}</b><div class="eyebrow" style="margin-top:7px">${esc(u.role)}</div>
        <div class="mono muted" style="font-size:10.500px;margin-top:7px">QUID ${quidShort(u.quid)} ${seal(u, 13)}</div></div>
      <button class="btn sm" data-a="signout">Switch</button></div>
    <div class="mini left"><span class="n">§</span> Tonight so far</div>
    <div class="statgrid">${tile(st.served, 'Served', 'gold')}${tile(st.seated, 'Seated now')}${tile(st.turn ? st.turn + '<small style="font-size:11px">m</small>' : '—', 'Avg turn')}${tile(st.noShows, 'No-shows')}</div>
    <div class="statgrid two">${tile(money0(st.revenue), 'Closed sales')}${tile(money0(st.openRevenue), 'On the floor')}</div>
    <div class="mini left"><span class="n">§</span> Lilli OS</div>
    <div class="card menu-list" style="margin:0 14px;padding:2px 14px">
      <button data-a="ledgerOpen">${I.chain}<span>Ledger<small>Append-only, hash-chained event stream</small></span><span class="sub">${S.ledger.length}</span></button>
      <button data-a="rulesToggle">${I.shield}<span>QUID compatibility<small>How this app treats identity</small></span><span class="sub">${ui.rulesOpen ? 'Hide' : 'Show'}</span></button>
    </div>
    ${ui.rulesOpen ? `<div class="card spec" style="margin:10px 14px 0">${QUID_RULES.map(([ic, t, d]) => `<div class="rule">${ic}<span><b>${t}</b> ${d}</span></div>`).join('')}
      <div class="rule">${I.warn}<span><b>${prop} event types are proposed, not yet in the vocabulary.</b> Reservations, the waitlist, orders and closed checks have no core type, so this app adds a hospitality group. They are marked “proposed” in the ledger for review.</span></div></div>` : ''}
    <div class="mini left"><span class="n">§</span> Service</div>
    <div class="card split" style="margin:0 14px"><div><b style="font-weight:600">Pace limit</b><div class="muted" style="font-size:13px;margin-top:2px">Covers arriving per 15 minutes</div></div>
      <div class="stepper"><button data-a="pace" data-d="-2" aria-label="Lower">${I.minus}</button><span>${S.settings.pace}</span><button data-a="pace" data-d="2" aria-label="Raise">${I.plus}</button></div></div>
    <div class="card menu-list" style="margin:10px 14px 0;padding:2px 14px">
      <button data-a="resetDemo">${I.reset}<span>Restart the demo night<small>Back to 7:07 PM with a fresh book</small></span></button>
      <button data-a="signout">${I.out}<span>Sign out</span></button>
    </div>
    <div class="footer">${wordmark()}<p class="tag">Genuine hospitality, and service excellence.</p><p>Hosted by Lilli<br>Restore systems · Cultivate flourishing<br>${VENUE.tenant} · ${VENUE.node} · prototype</p></div>
  </div>`;
};

SCREENS.ledger = () => {
  const rev = reversedSet(), grp = ui.ledgerGroup, v = ui.verify;
  let list = S.ledger.slice().reverse();
  if (grp === 'proposed') list = list.filter(e => !EV[e.event_type].core);
  else if (grp !== 'all') list = list.filter(e => e.group === grp);
  const rows = list.slice(0, 150).map(e => {
    const def = EV[e.event_type], open = ui.ledgerOpen === e.event_id;
    return `<button class="evt ${rev.has(e.event_id) ? 'rev' : ''}" data-a="evtToggle" data-id="${e.event_id}">
      <div class="evt-top"><span class="et">${e.event_type}</span>${rev.has(e.event_id) ? '<span class="pill late">reversed</span>' : ''}<span class="pill ${def.core ? 'core' : 'prop'}">${def.core ? e.group : 'proposed'}</span></div>
      <div class="evt-m"><span>${fmtDay(Date.parse(e.at))} ${fmtTime(Date.parse(e.at))}</span>${e.person_id ? `<span>${e.person_id}</span>` : ''}${e.place_id ? `<span>${e.place_id}</span>` : ''}${e.thing_id ? `<span>${e.thing_id}</span>` : ''}<span style="margin-left:auto;flex:none;color:var(--ink-4)">${e.hash.slice(0, 8)}</span></div>
      ${open ? `<div class="json">${esc(JSON.stringify(e, null, 2))}</div>` : ''}</button>`;
  }).join('');
  return `
  <header class="hdr"><button class="ib" data-a="toMain" aria-label="Back">${I.back}</button>
    <div class="title"><h1>Ledger</h1><p>${S.ledger.length} events · ${VENUE.tenant} / ${VENUE.node}</p></div>
    <button class="ib" data-a="ledgerCopy" aria-label="Copy as JSON Lines">${I.copy}</button></header>
  <div class="verify"><button class="btn sm ${v ? '' : 'primary'}" data-a="verify">${I.shield}Verify chain</button>
    <div class="v">${v ? (v.ok ? `<b>Chain intact.</b> ${v.n} events re-hashed with SHA-256; every link matches.` : `<b class="bad">Chain broken at ${v.id}.</b>`) : 'Each event stores the hash of the one before it. Nothing here is ever edited.'}</div></div>
  <div class="hscroll filters" data-scroll="lf">${[['all', 'All'], ...EV_GROUPS.map(g => [g, g]), ['proposed', 'Proposed types']].map(([k, l]) => `<button class="chip" data-a="ledgerGroup" data-g="${k}" aria-pressed="${grp === k}" style="text-transform:capitalize">${l}</button>`).join('')}</div>
  <div class="scroll" data-scroll="main" style="padding-bottom:20px">${rows || `<div class="empty"><b>Nothing in this group yet.</b></div>`}${list.length > 150 ? `<p class="muted pad" style="text-align:center;font-size:12.500px;padding-top:8px">Showing the newest 150 of ${list.length}.</p>` : ''}</div>`;
};
