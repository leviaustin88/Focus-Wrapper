/* ==========================================================================
   The leaf, the pearl and the lotus: the house (Lilli OS), you, and LILLI
   ========================================================================== */

const QUID_RULES = [
  ['One QUID per person', 'Checked before any lookup: sixteen digits, scheme version, check digit.'],
  ['Linking is the person’s act', 'Never inferred from a phone number, a device or a name. An anon record merges forward only when they present their QUID.'],
  ['One venue, one view', 'This venue sees what a person shares for dining. It never sees where else they are known.'],
  ['Every read is written', 'Opening a person record adds a line to its access log. The person can ask for it.'],
  ['Blank is not none', 'Not asked, not shared and none are three answers. Each one is shown as itself.'],
  ['Nothing is edited', 'Events are appended and hash-chained. A correction is its own event.'],
  ['No personal data in the ledger', 'Names and numbers stay in the guest book. An invitation address is a hash. A payment is a token.'],
];

SCREENS.os = () => {
  const st = shiftStats(), look = S.settings.look || 'auto';
  return page(`<div class="scroll" data-scroll="main">
    ${head(`Lilli OS · ${VENUE.node} · sample`, 'The house')}
    <div class="figs">${[[st.served, 'Guests served'], [st.turn ? `${st.turn}<small>min</small>` : '—', 'Average turn'], [st.noShows, 'Missed bookings']].map(([v, l]) => `<div><b>${v}</b><span class="l">${l}</span>${tag('OBSERVED')}</div>`).join('')}</div>
    <div class="figs" style="margin-top:21px">${[[money0(st.revenue), 'Closed sales'], [money0(st.openRevenue), 'On the floor']].map(([v, l]) => `<div><b>${v}</b><span class="l">${l}</span>${tag('OBSERVED')}</div>`).join('')}<div></div></div>
    <div class="gh"><span class="eyebrow">Service</span><b>this venue</b></div>
    <div class="setrow"><div><b>Pace</b><span>Covers the kitchen takes per 15 minutes</span></div>
      <div class="stepper"><button class="ib" data-a="pace" data-d="-2" aria-label="Lower">${I.minus}</button><span>${S.settings.pace}</span><button class="ib" data-a="pace" data-d="2" aria-label="Raise">${I.plus}</button></div></div>
    <div class="setrow"><div><b>Light</b><span>Black Pearl is the same material in low light</span></div></div>
    <div class="chips" style="margin-top:13px">${[['auto', 'Follow the device'], ['day', 'Daylight'], ['pearl', 'Black Pearl']].map(([k, l]) => `<button class="chip" data-a="look" data-v="${k}" aria-pressed="${look === k}">${l}</button>`).join('')}</div>
    <div class="gh"><span class="eyebrow">Record</span><b>${S.ledger.length} events</b></div>
    <div class="list"><button data-a="ledgerOpen"><span class="lb"><b>Ledger</b><span>Append-only and hash-chained. Nothing is edited.</span></span>${I.chev}</button>
      <button data-a="resetDemo"><span class="lb"><b>Restart the night</b><span>Back to 7:07 PM with a fresh book</span></span>${I.chev}</button></div>
    <div class="gh"><span class="eyebrow">How identity works here</span><b>${QUID_RULES.length} rules</b></div>
    ${QUID_RULES.map(([t, d]) => `<div class="rule"><b>${t}</b>${d}</div>`).join('')}
    <div class="foot"><p class="eyebrow app">${APP}</p>${powered()}${labMark()}<p class="eyebrow">Made in New York</p><p class="small">A sample venue. Nothing on this device is live.</p></div>
  </div>`, { back: ['Back', 'osBack'] });
};

SCREENS.ledger = () => {
  const rev = reversedSet(), grp = ui.ledgerGroup, v = ui.verify;
  let list = S.ledger.slice().reverse();
  if (grp !== 'all') list = list.filter(e => EV[e.event_type].group === grp);
  const rows = list.slice(0, 120).map(e => {
    const open = ui.ledgerOpen === e.event_id, at = Date.parse(e.occurred_at);
    return `<button class="evt ${rev.has(e.event_id) ? 'rev' : ''}" data-a="evtToggle" data-id="${e.event_id}">
      <div class="evt-top"><span class="et">${e.event_type}</span>${rev.has(e.event_id) ? pill('Reversed', 'amber') : ''}</div>
      <div class="evt-m"><span>${fmtDM(at)} ${fmtTime(at)}</span>${e.actor_id ? `<span class="id">${e.actor_id}</span>` : ''}${e.place_id ? `<span>${e.place_id}</span>` : ''}${e.thing_id ? `<span>${e.thing_id}</span>` : ''}</div>
      ${open ? `<div class="json">${esc(JSON.stringify(e, null, 2))}</div>` : ''}</button>`;
  }).join('');
  return page(`<div class="scroll" data-scroll="main">
    ${head(`${VENUE.tenant} · ${VENUE.node}`, 'Ledger', { sub: `<span class="asof">${S.ledger.length} events</span>` })}
    ${v ? `<div class="callout ${v.ok ? 'quiet' : ''}" style="margin-bottom:13px">${v.ok ? `<b>Chain intact.</b> ${v.n} events re-hashed with SHA-256. Every link matches.` : `<b>Chain broken at ${v.id}.</b>`}</div>` : `<p class="body2" style="margin-bottom:13px">Each event stores the hash of the one before it. Tap an event to read it whole.</p>`}
    <div class="hs cats" data-scroll="lf" style="margin-top:0">${[['all', 'All'], ...EV_GROUPS.map(g => [g, g[0].toUpperCase() + g.slice(1)])].map(([k, l]) => `<button data-a="ledgerGroup" data-g="${k}" aria-pressed="${grp === k}">${l}</button>`).join('')}</div>
    ${rows || `<div class="empty"><b>Nothing in this group yet</b></div>`}
    ${list.length > 120 ? `<p class="small" style="margin-top:13px">Showing the newest 120 of ${list.length}.</p>` : ''}
    <div class="links" style="margin-top:13px"><button class="link" data-a="ledgerCopy">Copy as JSON Lines</button></div>
  </div>`, { back: ['House', 'osOpen'], mid: `<button class="btn primary" data-a="verify">Verify chain</button>` });
};

/* the pearl: your QUID, today */
SHEETS.you = () => {
  const u = me(), mine = S.checks.filter(c => c.server === S.user), open = mine.filter(c => c.status === 'open'), closed = mine.filter(c => c.status === 'closed' && dayKey(c.closed) === todayKey());
  const f = (l, v) => `<div class="f"><span class="eyebrow">${l}</span><span class="v">${v}</span></div>`;
  return sheetHead(esc(u.name), esc(u.role), 'You · today') + `
  <div class="sh-b"><div class="kv">
    ${f('QUID', `<span class="quid">${quidFmt(u.quid)}</span>`)}
    ${f('Tables', `<span>${open.length} open · ${plural(sum(open, c => c.guests), 'guest')}</span>`)}
    ${f('Closed', `<span>${plural(closed.length, 'check')}</span>`)}
    ${f('Gratuity', closed.length ? `<span class="mono">${money(sum(closed, c => totals(c).tips))}</span>${tag('OBSERVED')}` : `<span class="blank">None yet</span>`)}
  </div></div>
  <div class="sh-f"><button class="btn grow" data-a="signout">Sign out</button></div>`;
};

/* the lotus: LILLI */
SHEETS.ask = () => {
  const k = ui.sheet.q, note = 'Read from tonight’s book on this device. No model is called in this prototype.';
  if (!k) return sheetHead('Ask LILLI', note, 'The Wise Lotus') + `
    <div class="sh-b"><div class="list">${Object.entries(ASK).map(([id, x]) => `<button data-a="askQ" data-q="${id}"><span class="lb"><b>${x.q}</b></span>${I.chev}</button>`).join('')}</div></div><div class="sh-pad"></div>`;
  return sheetHead(ASK[k].q, `As of ${fmtAsOf(now())}`, 'The Wise Lotus') + `
    <div class="sh-b">${ASK[k].a().map(([a, d, t]) => `<div class="answer"><p>${esc(a)}<small>${esc(d)}</small></p>${tag(t)}</div>`).join('')}
      <button class="link" data-a="askQ" data-q="">Ask something else</button></div><div class="sh-pad"></div>`;
};
