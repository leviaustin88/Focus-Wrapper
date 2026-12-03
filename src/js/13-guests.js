/* ==========================================================================
   Guests: the guest book and the profile, built around the QUID
   ========================================================================== */

function guestRow(g) {
  const r = guestTonight(g);
  const sub = r ? `${fmtTime(r.at)} · ${plural(r.party, 'guest')} · ${r.table ? 'Table ' + r.table : 'no table yet'}` : g.visits ? `${plural(g.visits, 'visit')} · last ${fmtDay(g.last)}` : 'First visit';
  return `<button class="g-row" data-a="guestOpen" data-p="${g.pid}">${avatar(g.name, 'sm')}
    <span class="gb"><b>${gname(g)}</b><span>${sub}</span><span class="res-f">${guestFlags(g)}</span></span>
    <span class="ge">${g.visits ? g.visits + '×' : ''}<br>${g.spend ? money0(g.spend) : ''}</span></button>`;
}
TABS.guests = () => {
  const f = ui.gFilter, q = ui.gq.trim();
  let list = q ? findGuests(q) : S.guests.slice();
  if (!q) {
    if (f === 'tonight') list = list.filter(g => guestTonight(g) || S.wait.some(w => w.pid === g.pid && ['waiting', 'notified'].includes(w.status)));
    if (f === 'quid') list = list.filter(g => g.quid);
    if (f === 'prov') list = list.filter(g => !g.quid);
    if (f === 'vip') list = list.filter(g => g.tags.includes('VIP') || g.member);
  }
  list.sort((a, b) => a.name.localeCompare(b.name));
  const nq = S.guests.filter(g => g.quid).length;
  return mainHdr('Guests', `${S.guests.length} guests · ${nq} QUID`) + `
  <div class="searchrow">
    <input class="field" data-in="gq" data-focus="gq" placeholder="Name, phone or QUID" value="${esc(ui.gq)}" autocomplete="off" enterkeyhint="search">
    <button class="btn sq" style="height:46px;min-height:46px;width:46px" data-a="quidOpen" data-mode="find" aria-label="Enter a QUID">${I.scan}</button>
  </div>
  <div class="hscroll filters" data-scroll="gf">${[['tonight', 'Tonight'], ['all', 'Everyone'], ['quid', 'QUID'], ['prov', 'Provisional'], ['vip', 'VIP & members']].map(([k, l]) => `<button class="chip" data-a="gFilter" data-f="${k}" aria-pressed="${!q && f === k}">${l}</button>`).join('')}</div>
  <div class="scroll" data-scroll="main" style="padding-bottom:20px">
    ${list.map(guestRow).join('') || `<div class="empty"><b>No one by that name.</b>Try a phone number, or enter their QUID.</div>`}
  </div>`;
};

SCREENS.guest = () => {
  const g = guestOf(ui.guestPid);
  if (!g) { ui.screen = 'main'; return SCREENS.main(); }
  const r = guestTonight(g), favs = favItems(g), dupes = dupesOf(g), avg = g.visits ? g.spend / g.visits : 0;
  const upcoming = S.res.filter(x => x.pid === g.pid && UPCOMING.includes(x.status) && dayKey(x.at) !== todayKey() && x.at > now()).sort((a, b) => a.at - b.at);
  const stated = [...g.allergies.map(a => `<span class="alg">${I.warn}${esc(a)}</span>`), ...g.diet.map(d => `<span class="tagc">${esc(d)}</span>`), ...g.seating.map(s => `<span class="tagc">${SEATING_NAME[s]} table</span>`)].join('');
  const quidCard = g.quid
    ? `<div class="card spec quid"><div class="eyebrow gold" style="display:flex;justify-content:space-between"><span>QUID · Verified</span><span>Scheme v${g.quid[0]}</span></div>
        <div class="digits">${quidFmt(g.quid)} ${seal(g, 18)}</div>
        <p>One identity across every Lilli place. Preferences travel with the person, not with the venue.</p>
        ${g.known.length ? `<p style="margin-top:8px">Also known at <b style="color:var(--ink-2);font-weight:500">${g.known.map(esc).join(' · ')}</b></p>` : ''}
        <p class="mono" style="font-size:10.500px;margin-top:8px;letter-spacing:.04em">${g.pid}${g.aliases.length ? ' · ' + plural(g.aliases.length, 'retired QUID') + ' still resolve' : ''}</p></div>`
    : `<div class="card quid prov"><div class="eyebrow">Provisional identity</div>
        <div class="digits">${g.pid}</div>
        <p>No QUID on file. Their history is kept under a provisional identity and moves across, intact, the moment a QUID is presented.</p>
        ${g.invite ? `<p style="margin-top:8px;color:var(--gold-soft)">Invitation issued ${fmtTime(g.invite.at)}. The email is held as a hash until it is accepted.</p>` : ''}
        <div class="row2"><button class="btn sm grow primary" data-a="quidOpen" data-mode="identify" data-p="${g.pid}">${I.scan}Enter QUID</button>
        ${g.invite ? `<button class="btn sm grow" data-a="inviteAccept" data-p="${g.pid}">Simulate accept</button>` : `<button class="btn sm grow" data-a="inviteOpen" data-p="${g.pid}">Invite to Lilli</button>`}</div></div>`;
  return `
  <header class="hdr">
    <button class="ib" data-a="guestBack" aria-label="Back">${I.back}</button>
    <div class="title"><h1>Guest</h1><p>${g.quid ? 'QUID ' + quidShort(g.quid) : 'Provisional'}${g.member ? ' · ' + esc(g.member.standing) : ''}</p></div>
    <button class="ib" data-a="prefsOpen" data-p="${g.pid}" aria-label="Edit preferences">${I.edit}</button>
  </header>
  <div class="scroll" data-scroll="guest" style="padding-bottom:20px">
    <div class="prof">${avatar(g.name, 'lg')}<h2>${esc(g.name)}</h2><div class="sub">${esc(g.phone)}${g.member ? ' · ' + esc(g.member.role) : ''}</div>
      <div class="res-f" style="justify-content:center;margin-top:12px">${guestFlags(g, { full: 1 })}</div></div>
    ${quidCard}
    <div class="statgrid">
      <div class="card"><div class="stat gold"><b>${g.visits}</b><span>Visits</span></div></div>
      <div class="card"><div class="stat"><b>${g.spend ? money0(g.spend) : '—'}</b><span>Spend</span></div></div>
      <div class="card"><div class="stat"><b>${avg ? money0(avg) : '—'}</b><span>Per visit</span></div></div>
      <div class="card"><div class="stat"><b style="font-size:15px;line-height:22px">${g.last ? `${new Date(g.last).getDate()} ${MO[new Date(g.last).getMonth()]}` : '—'}</b><span>Last here</span></div></div>
    </div>
    ${r ? `<div class="mini left"><span class="n">§</span> Tonight</div><button class="pick" style="margin:0 14px;width:calc(100% - 28px)" data-a="resOpen" data-id="${r.id}"><span class="rk">${r.table || '—'}</span><span class="pb2"><b>${fmtTime(r.at)} · ${plural(r.party, 'guest')}</b><span>${r.occasion ? '✦ ' + esc(r.occasion) + ' · ' : ''}${r.table ? 'Table ' + r.table : 'No table yet'}</span></span>${pill(resStatus(r))}</button>` : ''}
    ${dupes.map(d => `<div class="banner amber" style="margin:12px 14px 0">${I.guests}<span><b>${esc(d.name)}</b> has the same phone number. Probably the same person.</span><button class="btn sm" data-a="merge" data-keep="${g.pid}" data-drop="${d.pid}">Merge</button></div>`).join('')}
    ${(g.merged || []).map((m, i) => `<div class="banner" style="margin:12px 14px 0">${I.chain}<span>Merged with <b>${esc(m.snap.name)}</b>. Nothing was deleted, so it can be undone.</span><button class="btn sm" data-a="unmerge" data-p="${g.pid}" data-i="${i}">Undo</button></div>`).join('')}
    <div class="mini left"><span class="n">§</span> Preference</div>
    <div class="card kv"><h3>Stated <small>What they tell us</small></h3>
      <div class="res-f" style="margin:0">${stated || '<span class="muted" style="font-size:13.500px">Nothing on file yet.</span>'}</div></div>
    <div class="card kv"><h3>Revealed <small>What they order</small></h3>
      ${favs.map(f => `<div class="fav"><span>${esc(f.item.n)}</span><span class="num">${f.n}×</span></div>`).join('') || '<p class="muted">Builds from their first order.</p>'}</div>
    <div class="card kv"><h3>Notes</h3><textarea class="field" rows="2" data-in="gNotes" placeholder="What should the floor know?">${esc(g.notes)}</textarea></div>
    ${upcoming.length ? `<div class="mini left"><span class="n">§</span> Booked ahead</div>${upcoming.map(x => `<button class="pick" style="margin:0 14px 8px;width:calc(100% - 28px)" data-a="resOpen" data-id="${x.id}"><span class="rk">${x.table || '—'}</span><span class="pb2"><b>${fmtDay(x.at)} · ${fmtTime(x.at)}</b><span>${plural(x.party, 'guest')}</span></span>${pill(x.status)}</button>`).join('')}` : ''}
    ${g.history.length ? `<div class="mini left"><span class="n">§</span> History</div><div class="card kv">${g.history.map(h => `<div class="fav"><span><b style="font-weight:500">${fmtDay(h.at)}</b> <span class="muted">· table ${h.table} · ${h.party}</span><br><span class="muted" style="font-size:12.500px">${h.items.map(esc).join(', ')}</span></span><span class="num">${money0(h.total)}</span></div>`).join('')}</div>` : ''}
  </div>
  <div class="dock"><button class="btn grow" data-a="textOpen" data-p="${g.pid}">${I.msg}Text</button><button class="btn primary grow" data-a="nrStart" data-p="${g.pid}">Book a table</button></div>`;
};
