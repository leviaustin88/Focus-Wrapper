/* ==========================================================================
   POCKET OPS, Proof: tomorrow's daily proof. Only what changed asks for attention, and each change says what it
   is, who must approve it and everything it touches. What did not change is confirmed for a whole outlet in one
   act. An allergen change is held until food safety verifies it, and a held item stays whole on the version in
   use. Then the screens, the print center and the systems that read the proof.
   ========================================================================== */
const JOB_ST = { planned: ['Planned', 'dashed'], queued: ['Queued', 'signal'], printed: ['Printed', 'amber'], installed: ['Installed', 'sage'] };

function relMeta(r) {
  if (r.state === 'published') return `Published ${fmtTime(r.pub.at)} by ${esc(r.pub.name)}`;
  if (r.state === 'held') return `Waits on ${waitsOn(r)}. ${esc(keepsN(r))}`;
  if (r.state === 'ready') return `Approved. Goes out with the proof${clockH() < PUBLISH_AT ? ` at ${hm(PUBLISH_AT)}` : ''}`;
  return `Waits on ${waitsOn(r)}`;
}
function relRow(r) {
  return `<div class="row"><button class="row-main" data-a="relOpen" data-id="${r.m}"><span class="b"><span class="name">${esc(r.M.n)}</span>
    <span class="meta">${kindLine(r)} · ${verLine(r)}</span><span class="meta">${relMeta(r)}</span>
    <span class="flags">${pill(...STATE_N[r.state])}${r.classes.map(c => `<span class="cls">${CLASSES[c].n}</span>`).join('')}</span></span>
    <span class="e"><b>${r.hit.length}</b>of ${r.outs.length} outputs</span></button></div>`;
}
function jobRow(j) {
  const P = PRINTS[j.pos], K = PRINT_KINDS[j.kind], st = j.st || 'planned', n = sheetsFor(j);
  return `<div class="row"><div class="row-main"><span class="b"><span class="name">${esc(jobN(j))}</span>
    <span class="meta">${j.copies} × ${K.n.toLowerCase()}, ${K.stock}. ${plural(n, 'sheet')}${K.up > 1 ? `, ${K.up} up` : ''}</span>
    <span class="meta">${j.fallback ? `${esc(SURFACES[j.fallback].where)}` : esc(P.where)}${j.removes ? ` · take down ${j.removes}` : ''}</span>
    <span class="flags">${pill(...JOB_ST[st])}${j.allergen ? pill('Allergen-bearing', 'coral') : ''}${j.by ? `<span class="own">${esc(j.by)}, ${fmtTime(j.installed)}</span>` : st === 'printed' && autoInstall(j) ? `<span class="own">${esc(TM[LEADS[j.outlet]].name)} installs</span>` : ''}</span></span></div>
    ${st === 'printed' && mayInstall(j) ? `<button class="btn sm" data-a="installed" data-id="${esc(j.id)}">Installed</button>` : ''}</div>`;
}
function surfaceRow(d) {
  const s = SURFACES[d], x = surfaceState(d);
  return `<div class="row"><button class="row-main" data-a="surfaceOpen" data-id="${d}"><span class="b"><span class="name">${esc(s.n)}</span>
    <span class="meta">${s.type} · ${SURFACE_TYPES[s.type][0]} · ${esc(s.where)}</span>
    <span class="flags">${pill(x.st.n, x.st.tone)}${x.off ? pill('Offline', 'blocked') : ''}${s.who !== 'guest' ? `<span class="own">${s.who === 'team' ? 'Team' : 'Private'}</span>` : ''}</span></span>
    <span class="e"><b>${s.recs}</b>${s.recs === 1 ? 'record' : 'records'}</span></button></div>`;
}

function changesSeg() {
  const rs = RELEASES(), mine = myPending(), sec = sections(), order = ['held', 'pending', 'ready', 'published'];
  const unc = unconfirmed();
  return `${mine.length ? `<div class="gh"><span class="eyebrow">For you</span><b>${plural(mine.length, 'approval')}</b></div>${mine.map(relRow).join('')}` : ''}
    <div class="gh"><span class="eyebrow">${mine.length ? 'Every change' : 'Changes'}</span><b>${rs.filter(r => r.state === 'published').length} of ${rs.length} published</b></div>
    ${rs.slice().sort((a, b) => order.indexOf(a.state) - order.indexOf(b.state)).filter(r => !mine.includes(r)).map(relRow).join('') || `<div class="empty"><b>Every change is above</b></div>`}
    <div class="gh"><span class="eyebrow">Unchanged</span><b>${unc.length ? `${plural(unc.length, 'outlet')} to confirm` : 'confirmed'}</b></div>
    <p class="small" style="margin:8px 0 5px">Carried forward as they read today. One act confirms them all.</p>
    ${sec.map(x => `<div class="st"><span class="sn">${OUTLETS[x.o].n}<small>${x.unchanged.toLocaleString('en-US')} of ${x.total.toLocaleString('en-US')} records unchanged · ${x.changed} remade</small></span>
      <span class="sr">${x.conf ? pill(`Confirmed ${fmtTime(x.conf.at)}`, 'sage') : pill('To confirm', 'amber')}</span></div>`).join('')}
    ${unc.length && can('publish') ? `<button class="btn grow" style="margin-top:13px;width:100%" data-a="confirmAll">Confirm all unchanged, ${sum(unc, x => x.unchanged).toLocaleString('en-US')} records</button>` : ''}`;
}
function screensSeg() {
  const v = ui.screenOutlet, ids = Object.keys(SURFACES).filter(d => v === 'all' || SURFACES[d].outlet === v);
  const changing = ids.filter(d => reaching(d).length), offl = ids.filter(d => offlineAt(d, clockH()));
  const groups = OUTLET_IDS.filter(o => v === 'all' || o === v).map(o => [o, ids.filter(d => SURFACES[d].outlet === o)]).filter(([, ds]) => ds.length);
  return `<div class="hs cats" data-scroll="sc" style="margin-top:21px">${[['all', 'Building'], ...OUTLET_IDS.map(o => [o, OUTLETS[o].n])].map(([k, l]) => `<button data-a="screenOutlet" data-v="${k}" aria-pressed="${v === k}">${l}</button>`).join('')}</div>
    <p class="small" style="margin-top:13px">${plural(ids.length, 'surface')}, ${changing.length} changing tomorrow${offl.length ? `, ${offl.length} not answering` : ''}. A screen counts as updated only when it says so.</p>
    ${groups.map(([o, ds]) => `<div class="gh"><span class="eyebrow">${OUTLETS[o].n}</span><b>${ds.filter(d => reaching(d).length).length} of ${ds.length} changing</b></div>
      ${ds.slice().sort((a, b) => (reaching(b).length > 0) - (reaching(a).length > 0)).map(surfaceRow).join('')}`).join('')}`;
}
function printSeg() {
  const jobs = Object.values(S.jobs), planned = RELEASES().filter(r => !['published', 'held'].includes(r.state)).flatMap(plannedJobs);
  const show = jobs.concat(planned.filter(p => !S.jobs[p.id]));
  const by = OUTLET_IDS.map(o => [o, show.filter(j => j.outlet === o)]).filter(([, js]) => js.length);
  const held = RELEASES().filter(r => r.state === 'held').flatMap(plannedJobs);
  return `<div class="figs" style="margin-top:21px">
      <div><b>${sum(show, j => j.copies)}</b><span class="l">Pieces</span>${tag(jobs.length ? 'COMMITTED' : 'FORECAST')}</div>
      <div><b>${sum(show, sheetsFor)}</b><span class="l">Sheets, imposed</span>${tag('CALCULATED')}</div>
      <div><b>${sum(show, j => j.removes)}</b><span class="l">To take down</span>${tag('CALCULATED')}</div></div>
    <p class="small" style="margin-top:13px">${jobs.length ? `Queued from the published proof. Printed for each opening shift, installed and photographed in place.` : `Queued when the proof is published, and only for what changes.`}${held.length ? ` ${plural(sum(held, j => j.copies), 'piece')} held with the ${listAnd([...new Set(held.map(j => MASTERS[j.m].n.toLowerCase()))])}, not printed.` : ''}</p>
    ${by.map(([o, js]) => `<div class="gh"><span class="eyebrow">${OUTLETS[o].n}</span><b>${hm(T(OUTLETS[o].shift))} · ${sum(js, j => j.copies)} pieces</b></div>${js.map(jobRow).join('')}`).join('')
      || `<div class="empty"><b>Nothing to print</b>No approved change has a printed output.</div>`}`;
}

TABS.proof = () => {
  const rs = RELEASES(), sec = sections(), pubs = rs.filter(r => r.state === 'published'), h = clockH(), ready = readyToPublish(), unc = unconfirmed();
  const heldN = rs.filter(r => r.held && r.state !== 'published').length, nScr = Object.keys(SURFACES).filter(d => reaching(d).length).length;
  const line = pubs.length ? `Published ${fmtTime(Math.max(...pubs.map(r => r.pub.at)))}. ${h < PUBLISH_AT ? `Delivers at ${hm(PUBLISH_AT)}.` : 'Delivered.'}${ready.length ? ` ${plural(ready.length, 'change')} approved since, to publish.` : ''}`
    : h < PUBLISH_AT ? `Approve by ${hm(APPROVE_BY)}. The proof publishes at ${hm(PUBLISH_AT)}.` : `Not published. Anything published now goes out at once.`;
  const sumBar = can('publish') && ready.length ? `<span>${plural(ready.length, 'change')} approved${unc.length ? ', unchanged to confirm' : ''}</span><button class="btn primary sm" data-a="publishAsk">Publish</button>` : '';
  return page(`<div class="scroll${sumBar ? ' sum' : ''}" data-scroll="main">
    ${head(`${tomorrowN()} · ${LEVELS[me().level]}`, 'Proof')}
    <div class="figs">
      <div><b>${rs.length}</b><span class="l">Changes for tomorrow</span>${tag('COMMITTED')}</div>
      <div><b>${sum(sec, x => x.changed)}</b><span class="l">Records remade</span>${tag('CALCULATED')}</div>
      <div><b>${sum(sec, x => x.unchanged).toLocaleString('en-US')}</b><span class="l">Carried forward</span>${tag('CALCULATED')}</div>
    </div>
    <div class="callout ${heldN ? 'amber' : 'quiet'}" style="margin-top:21px">${line}${heldN ? ` <b>${plural(heldN, 'change')} held</b> for allergen verification: nothing of ${heldN === 1 ? 'it' : 'them'} goes out half changed.` : ''}</div>
    <div style="margin-top:21px">${tabsRow('proofSeg', ui.proofSeg, [['changes', 'Changes', myPending().length || ''], ['screens', 'Screens', nScr], ['print', 'Print', Object.keys(S.jobs).length || '']])}</div>
    ${ui.proofSeg === 'screens' ? screensSeg() : ui.proofSeg === 'print' ? printSeg() : changesSeg()}
  </div>`, sumBar ? { sum: sumBar } : undefined);
};

/* a release whole: what changed, who approves it, how it will read, and everything it touches */
SHEETS.rel = () => {
  const r = release(ui.sheet.id), M = r.M, mine = mineReq(r), x = merged(r.m), ds = deltasOf(r.m), jobs = plannedJobs(r);
  const auths = [...new Set(mine.map(p => p.auths.find(hasAuth)))];
  const call = r.state === 'held' ? `<div class="callout"><b>Held.</b> ${esc(keepsN(r))}. Every surface, card, pan and the kitchen read the same version until food safety verifies the change.</div>`
    : r.state === 'published' ? `<div class="callout quiet"><b>${esc(dot(`Published ${fmtTime(r.pub.at)} by ${r.pub.name}`))}</b> ${clockH() < PUBLISH_AT ? `Delivers at ${hm(PUBLISH_AT)}.` : 'Delivered.'}</div>`
    : r.state === 'ready' ? `<div class="callout quiet"><b>Approved.</b> Goes out with the proof${clockH() < PUBLISH_AT ? ` at ${hm(PUBLISH_AT)}` : ''}.</div>`
    : `<div class="callout amber"><b>Waits on ${esc(waitsOn(r))}.</b> ${isNew(r.m) ? 'Until it is approved, it does not launch.' : `Until it is approved, version ${M.cur.v} stays in use.`}</div>`;
  return sheetHead(esc(M.n), `${kindLine(r)}${M.beo ? ` · ${M.beo}` : ''}`, `${verLine(r)} · ${STATE_N[r.state][0]}`) + `<div class="sh-b" data-scroll="srel">
    ${call}
    ${M.private ? `<p class="small" style="margin-top:13px">Private. Guest surfaces show only “${esc(M.line || 'the public line')}”. No guest name or meeting detail is stored.</p>` : ''}
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">${isNew(r.m) ? 'New' : 'What changed'}</span><span class="small">${plural(r.d.length, 'field')}</span></div>
    ${r.d.map(f => `<div class="st"><span class="sn">${FIELDS[f][0]}<small>${isNew(r.m) ? esc(fmtVal(x[f])) : `${esc(fmtVal(M.cur[f]))}<br>to ${esc(fmtVal(x[f]))}`}</small></span><span class="sr">${CLASSES[FIELDS[f][1]].n}</span></div>`).join('')}
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">Approvals</span><span class="small">${r.req.filter(q => q.ok).length} of ${r.req.length}</span></div>
    ${r.req.map(q => `<div class="st"><span class="sn">${esc(reqN(q))}<small>${q.cls.map(c => CLASSES[c].n).join(', ')}${q.ok ? ` · ${esc(STAFF[q.ok.by].name)}, ${fmtTime(q.ok.at)}` : q.stale ? ` · approved an earlier version, so asked again` : ''}</small></span>
      <span class="sr">${q.ok ? pill('Approved', 'sage') : q.key === 'safety' ? pill('Holding', 'coral') : pill('Needed', 'amber')}${tag(q.ok ? 'VERIFIED' : 'NOT RECORDED')}</span></div>`).join('')}
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">Proof</span><span class="small">today against tomorrow</span></div>
    ${proofs(r)}
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">Impact</span><span class="small">${r.hit.length} remade · ${r.still.length} still valid</span></div>
    ${r.hit.map(o => `<div class="st"><span class="sn">${OUT[o.k].n}<small>${esc(o.dest.map(destN).join(', '))}</small></span><span class="sr">${pill('Remade', 'signal')}</span></div>`).join('')}
    ${r.still.map(o => `<div class="st later"><span class="sn">${OUT[o.k].n}<small>Reads ${listAnd(OUT[o.k].deps.filter(f => f in x).map(f => FIELDS[f][0].toLowerCase()))}, which did not change</small></span><span class="sr">${pill('Carried forward', '')}</span></div>`).join('')}
    ${jobs.length ? `<p class="small" style="margin-top:8px">Prints ${plural(sum(jobs, j => j.copies), 'piece')}${sum(jobs, j => j.removes) ? ` and takes down ${sum(jobs, j => j.removes)}` : ''}.</p>` : ''}
    ${ds.length ? `<div class="sec-l" style="margin-top:21px"><span class="eyebrow">What the team learns</span><span class="small">${deltaLive(ds[0]) ? 'live' : 'once approved'}</span></div>
      ${ds.map(d => `<div class="st"><span class="sn">${esc(d.title)}<small>${d.kind} · ${d.min} min · ${plural(deltaPeople(d).length, 'person')}${d.demo ? ' · a signed demonstration' : ''}${d.ack ? ' · an allergen acknowledgment' : ''}</small></span><span class="sr">${d.levels.join(' ')}</span></div>`).join('')}` : ''}
  </div>${auths.length ? `<div class="sh-f"><button class="btn primary grow" data-a="approve" data-id="${r.m}">Approve as ${esc(listAnd(auths.map(a => AUTH[a].toLowerCase())))}</button></div>` : '<div class="sh-pad"></div>'}`;
};

SHEETS.publishAsk = () => {
  const ready = readyToPublish(), held = RELEASES().filter(r => r.state === 'held'), pend = RELEASES().filter(r => r.state === 'pending'), unc = unconfirmed(), h = clockH();
  return sheetHead('Publish the proof', h < PUBLISH_AT ? `Approved changes are scheduled and delivered at ${hm(PUBLISH_AT)}. Print jobs queue for each opening shift.` : 'It is past 5:00 PM, so approved changes are delivered at once.', tomorrowN()) + `<div class="sh-b">
    ${ready.map(r => `<div class="st"><span class="sn">${esc(r.M.n)}<small>${r.hit.length} outputs to ${plural(sum(r.hit, o => o.dest.length), 'destination')}${plannedJobs(r).length ? `, ${plural(sum(plannedJobs(r), j => j.copies), 'printed piece')}` : ''}</small></span><span class="sr">${pill('Publishes', 'sage')}</span></div>`).join('')}
    ${held.map(r => `<div class="st"><span class="sn">${esc(r.M.n)}<small>${esc(keepsN(r))}</small></span><span class="sr">${pill('Held', 'coral')}</span></div>`).join('')}
    ${pend.map(r => `<div class="st later"><span class="sn">${esc(r.M.n)}<small>Waits on ${esc(waitsOn(r))}. Not in this publication</small></span><span class="sr">${pill('Not yet', 'amber')}</span></div>`).join('')}
    ${unc.length ? `<div class="callout amber" style="margin-top:13px"><b>Unchanged records first.</b> ${listAnd(unc.map(x => OUTLETS[x.o].n))} ${unc.length === 1 ? 'has' : 'have'} unchanged records to confirm. Confirm them all, then publish.</div>` : ''}
  </div><div class="sh-f">${unc.length ? `<button class="btn grow" data-a="confirmAll">Confirm all unchanged</button>` : ''}<button class="btn primary grow" data-a="publish" ${unc.length || !ready.length ? 'disabled' : ''}>Publish ${plural(ready.length, 'change')}</button></div>`;
};

/* one surface: its address, what it is, what it will show, and what it has said */
SHEETS.surface = () => {
  const d = ui.sheet.id, s = SURFACES[d], ty = SURFACE_TYPES[s.type], x = surfaceState(d), O = OUTLETS[s.outlet], fb = fallbackFor(d);
  return sheetHead(esc(s.n), `${s.type} · ${ty[0]}, ${ty[1]}, ${ty[2].toLowerCase()}`, `${O.n} · ${esc(s.where)}`) + `<div class="sh-b" data-scroll="ssurf">
    <div class="kv">${kvf('Address', `<span class="mono">${O.code}-${O.fl}-${d.toUpperCase()}</span>`)}
      ${kvf('Read by', `<span>${s.who === 'guest' ? 'Guests' : s.who === 'team' ? 'The team, back of house' : 'Guests in a private space. No guest name or meeting detail'}</span>`)}
      ${kvf('Shows', `<span>${esc(s.shows)}</span>`)}${kvf('Records', `<span>${s.recs}</span>`)}
      ${kvf('Device', x.off ? `${pill('Offline', 'blocked')}<span>Not answering since ${hm(S.offline[d])}</span>${tag('OBSERVED')}` : `<span>Answering</span>${tag('OBSERVED')}`)}
      ${kvf('Tomorrow', `${pill(x.st.n, x.st.tone)}`)}</div>
    ${x.off && x.rs.length ? `<div class="callout" style="margin-top:13px"><b>Never shown as updated.</b> Whatever is sent here is delivered and not acknowledged. ${fb ? `A printed room sign stands in: ${JOB_ST[fb.st][0].toLowerCase()}${fb.by ? ` by ${esc(fb.by)}` : ''}.` : 'A printed sign is queued in its place when the proof is published.'}</div>` : ''}
    ${x.rs.map(r => { const o = r.hit.find(y => y.dest.includes(d)), dv = delivOf(r, d);
      return `<div class="sec-l" style="margin-top:21px"><span class="eyebrow">${esc(r.M.n)}</span><span class="small">${OUT[o.k].n}</span></div>
        <div class="pf"><div class="pf-ab"><div><small>Today</small>${mock(r.m, o.k, r.M.cur, d)}</div><div><small>${r.state === 'held' ? 'Held' : 'Tomorrow'}</small>${mock(r.m, o.k, merged(r.m), d)}</div></div></div>
        ${dv ? `<p class="small">Delivered ${fmtTime(dv.at)}${dv.ack ? `, acknowledged ${fmtTime(dv.ack)}` : ', not acknowledged'}${dv.ver ? `, playback verified ${fmtTime(dv.ver)}` : ''}.</p>` : `<p class="small">${esc(dot(relMeta(r)))}</p>`}`; }).join('') || '<p class="small" style="margin-top:13px">Nothing on this surface changes tomorrow. It carries forward as it reads today.</p>'}
  </div><div class="sh-pad"></div>`;
};
