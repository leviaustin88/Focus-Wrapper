/* ==========================================================================
   LiQUID platform: what every app's house holds. The ledger and its proof, the lotus, and the taps
   that mean the same thing in every app. An app may override any action by assigning it again.
   ========================================================================== */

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
  </div>`, { back: SHELL.ledgerBack, mid: `<button class="btn primary" data-a="verify">Verify chain</button>` });
};


/* the lotus: answers computed from what this device holds, each tagged with the kind of claim it is */
SHEETS.ask = () => {
  const k = ui.sheet.q, note = SHELL.askNote;
  if (!k) return sheetHead(SHELL.ask, note, 'The Wise Lotus') + `
    <div class="sh-b"><div class="list">${Object.entries(ASK).map(([id, x]) => `<button data-a="askQ" data-q="${id}"><span class="lb"><b>${x.q}</b></span>${I.chev}</button>`).join('')}</div></div><div class="sh-pad"></div>`;
  return sheetHead(ASK[k].q, `As of ${fmtAsOf(now())}`, 'The Wise Lotus') + `
    <div class="sh-b">${ASK[k].a().map(([a, d, t]) => `<div class="answer"><p>${esc(a)}<small>${esc(d)}</small></p>${tag(t)}</div>`).join('')}
      <button class="link" data-a="askQ" data-q="">Ask something else</button></div><div class="sh-pad"></div>`;
};


Object.assign(A, {
  /* ----- the door ----- */
  doorQuid() { ui.sheet = { type: 'passkey' }; render(); },
  doorNone() { ui.sheet = { type: 'doorNone' }; render(); },
  doorHow() { ui.sheet = { type: 'doorHow' }; render(); },
  signout() { if (S.user) emit('session.ended', { actor: me().pid, payload: { kind: 'staff' } }); S.user = null; save(); go('door'); },

  /* ----- the pearl and the lotus ----- */
  you() { ui.sheet = { type: 'you' }; hideToast(); render(); },
  ask() { ui.sheet = { type: 'ask', q: '', k: '' }; hideToast(); render(); },
  askQ(d) { ui.sheet = { type: 'ask', q: d.q, k: d.q }; render(); },

  /* ----- views ----- */
  closeSheet() { ui.sheet = null; render(); },
  fold(d) { ui.fold = ui.fold || {}; ui.fold[d.k] = !foldOpen(d.k, d.def === '1'); render(); },
  look(d) { S.settings.look = d.v; save(); applyLook(); render(); },
  pref(d) { setPref(d.k, d.v); applyLook(); render(); },

  /* ----- the ledger ----- */
  ledgerOpen() { ui.verify = null; ui.ledgerOpen = null; go('ledger'); },
  verify() { ui.verify = verifyChain(); buzz(12); render(); },
  ledgerGroup(d) { ui.ledgerGroup = d.g; resetScroll.add('main'); render(); },
  evtToggle(d) { ui.ledgerOpen = ui.ledgerOpen === d.id ? null : d.id; render(); },
  ledgerCopy() {
    const text = S.ledger.map(e => JSON.stringify(e)).join('\n');
    const done = () => toast(`${S.ledger.length} events copied as JSON Lines.`);
    try { navigator.clipboard.writeText(text).then(done, () => toast('Copy was blocked by the browser.')); }
    catch (e) { toast('Copy is not available in this browser.'); }
  },
});
