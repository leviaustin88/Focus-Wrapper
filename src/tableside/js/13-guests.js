/* ==========================================================================
   Guests: the guest book and the person record.
   Linking is always the person's act. This app never matches two records by phone, device or name,
   and it never shows where else a person is known.
   ========================================================================== */

function guestRow(g) {
  const r = guestTonight(g);
  const meta = r ? `${fmtTime(r.at)} · party of ${r.party} · ${r.table ? 'table ' + r.table : 'no table yet'}` : g.visits ? `${plural(g.visits, 'visit')} · last ${fmtDM(g.last)}` : 'First visit';
  return `<div class="row"><button class="row-main" data-a="guestOpen" data-p="${g.pid}"><span class="b"><span class="name">${gname(g)}</span><span class="meta">${meta}</span>
    <span class="flags">${algPills(g)}${g.tags.includes('VIP') ? pill('VIP') : ''}</span></span></button></div>`;
}
TABS.guests = () => {
  const q = ui.gq.trim(), byName = (a, b) => a.name.localeCompare(b.name);
  const tonight = S.guests.filter(g => guestTonight(g) || S.wait.some(w => w.pid === g.pid && ['waiting', 'notified'].includes(w.status))).sort(byName);
  const hits = q ? findGuests(q).sort(byName) : [];
  const nq = S.guests.filter(g => g.quid).length;
  return page(`<div class="scroll" data-scroll="main">
    ${head(`${esc(VENUE.name)} · Guest book`, 'Guests', { asof: false, sub: `<span class="asof">${S.guests.length} people · ${nq} with a QUID</span>` })}
    <div class="search"><input class="field" data-in="gq" data-focus="gq" placeholder="Name, phone or QUID" value="${esc(ui.gq)}" autocomplete="off" enterkeyhint="search">
      <button class="ib" data-a="quidOpen" data-mode="find" aria-label="Enter a QUID">${I.scan}</button></div>
    ${q ? `<div class="gh"><span class="eyebrow">Found</span><b>${hits.length}</b></div>${hits.map(guestRow).join('') || `<div class="empty"><b>No one by that name</b>Try a phone number, or enter their QUID.</div>`}`
      : `<div class="gh"><span class="eyebrow">Tonight</span><b>${tonight.length}</b></div>${tonight.map(guestRow).join('')}
         <div class="gh"><span class="eyebrow">Everyone</span><b>${S.guests.length}</b></div>${S.guests.slice().sort(byName).map(guestRow).join('')}`}
  </div>`);
};

SCREENS.guest = () => {
  const g = guestOf(ui.guestPid);
  if (!g) { ui.screen = 'main'; return SCREENS.main(); }
  const r = guestTonight(g), favs = favItems(g), n = now();
  const upcoming = S.res.filter(x => x.pid === g.pid && UPCOMING.includes(x.status) && dayKey(x.at) !== todayKey() && x.at > n).sort((a, b) => a.at - b.at);
  const reads = S.access.filter(a => a.pid === g.pid).slice().reverse();
  const f = (label, v, col) => `<div class="f"><span class="eyebrow">${label}</span><span class="v ${col ? 'col' : ''}">${v}</span></div>`;
  const list = (arr, map = x => x) => arr.length ? arr.map(x => `<span>${esc(map(x))}</span>`).join('<span class="muted">·</span>') : `<span class="blank">${g.quid ? 'Nothing shared' : 'Not asked'}</span>`;
  const idv = g.quid
    ? `${quidLine(g)}<span class="small">Person · 16 digits · check digit valid</span>`
    : `<span><span class="anon-tag">ANON</span> ${quidLine(g)}</span><span class="small">Merges forward on the person’s act. Expires if never claimed.</span>
       ${g.invite ? `<span class="small">Invitation issued ${fmtTime(g.invite.at)}. The address is held as a hash.</span>` : ''}
       <span class="links"><button class="link" data-a="quidOpen" data-mode="identify" data-p="${g.pid}">Enter their QUID</button>${g.invite ? `<button class="link" data-a="inviteAccept" data-p="${g.pid}">Simulate accept</button>` : `<button class="link" data-a="inviteOpen" data-p="${g.pid}">Invite</button>`}</span>`;
  return page(`<div class="scroll" data-scroll="main">
    ${head(g.visits ? `Guest · ${plural(g.visits, 'visit')}` : 'Guest · first visit', esc(g.name), { asof: false, sub: g.tags.map(t => pill(esc(t))).join('') })}
    ${(g.merged || []).map((m, i) => `<div class="callout quiet" style="margin-bottom:21px">An anon record for <b>${esc(m.snap.name)}</b> merged forward when they presented this QUID. Nothing was deleted. <button class="link" style="min-height:34px" data-a="unmerge" data-p="${g.pid}" data-i="${i}">Undo</button></div>`).join('')}
    <div class="kv">
      ${f(g.quid ? 'QUID' : 'Identity', idv, 1)}
      ${r ? f('Tonight', `<button class="link" data-a="resOpen" data-id="${r.id}">${fmtTime(r.at)} · party of ${r.party} · ${r.table ? 'table ' + r.table : 'no table yet'}</button>`) : ''}
      ${f('Allergies', allergyField(g))}
      ${f('Diet', list(g.diet))}
      ${f('Seating', list(g.seating, z => SEATING_NAME[z]))}
      ${f('Orders', favs.length ? favs.map(x => `<span>${esc(x.item.n)} <span class="mono muted">×${x.n}</span></span>`).join('<span class="muted">·</span>') + `<span style="width:100%;margin-top:3px">${tag('OBSERVED')}</span>` : `<span class="blank">No orders yet</span>`)}
      ${f('Phone', g.phone ? `<span class="mono">${esc(g.phone)}</span>` : `<span class="blank">Not recorded</span>`)}
    </div>
    <p class="small" style="margin-top:13px">${g.quid ? 'Stated by the guest and shared for dining. They can see it, change it, or take it back.' : 'Held by this venue alone. It moves to the person the moment they claim it.'}</p>
    <div class="links"><button class="link" data-a="prefsOpen" data-p="${g.pid}">Edit what they told us</button><button class="link" data-a="textOpen" data-p="${g.pid}">Text</button></div>
    <div class="gh"><span class="eyebrow">Notes</span><b>this venue only</b></div>
    <textarea class="field" style="margin-top:13px" rows="2" data-in="gNotes" placeholder="What should the floor know">${esc(g.notes)}</textarea>
    ${upcoming.length ? `<div class="gh"><span class="eyebrow">Booked ahead</span><b>${upcoming.length}</b></div>${upcoming.map(x => `<div class="row"><button class="row-main" data-a="resOpen" data-id="${x.id}"><span class="t">${fmtT(x.at)[0]}<small>${fmtT(x.at)[1]}</small></span><span class="b"><span class="name">${fmtDay(x.at)}</span><span class="meta">Party of ${x.party} · ${x.table ? 'Table ' + x.table : 'no table yet'}</span><span class="flags">${x.status === 'booked' ? pill('Not confirmed', 'dashed') : stPill(x.status)}</span></span></button></div>`).join('')}` : ''}
    ${g.history.length ? `<div class="gh"><span class="eyebrow">Visits</span><b>${plural(g.visits, 'visit')}</b></div><div class="kv">${g.history.map(h => f(fmtDM(h.at), `<span>Party of ${h.party} · table ${h.table}</span><span class="small">${h.items.map(esc).join(', ')}</span>`, 1)).join('')}</div>` : ''}
    <div class="gh"><span class="eyebrow">Access log</span><b>${plural(reads.length, 'read')}</b></div>
    <div class="kv">${reads.slice(0, 5).map(a => f(fmtTime(a.at), `<span>${esc(a.name)} · ${esc(a.purpose)}</span>`)).join('')}</div>
    <p class="small" style="margin-top:13px">Every read of this record is written down. ${esc(firstName(g.name))} can ask to see who looked, and why.</p>
  </div>`, { back: [ui.guestFrom === 'order' || ui.guestFrom === 'check' ? 'Table' : ui.guestFrom === 'main' && ui.tab !== 'guests' ? ui.tab : 'Guests', 'guestBack'],
    mid: `<button class="btn primary" data-a="nrStart" data-p="${g.pid}">Book a table</button>` });
};
