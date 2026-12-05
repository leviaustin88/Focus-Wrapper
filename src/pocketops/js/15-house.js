/* ==========================================================================
   POCKET OPS: the leaf, the corner key, the pearl and the lotus. The house (Lilli OS), the library, you, and the
   answers the operating environment computes from its own record.
   ========================================================================== */

const POCKET_RULES = [
  ['One parent record', 'An Experience Master stands behind every dish, drink, program, campaign and event. Every card, screen, label, recipe, briefing and kit is generated from it.'],
  ['A revision says what it touches', 'The next version is compared with the approved one field by field. Only the outputs that read a changed field are remade, approved, reprinted, retrained and redeployed. The rest are carried forward.'],
  ['An approval is bound to what it approved', 'Each approval is signed against the content it saw. Change the content and the approval no longer counts.'],
  ['Each kind of change has its approvers', 'A spelling correction needs the front of house or editorial. A photograph needs brand. An allergen needs food safety. A price needs commercial. A room needs catering.'],
  ['An allergen change is held, whole', 'Until food safety verifies it, every surface, card, pan and the kitchen stay on the version in use. Nothing goes out half changed.'],
  ['Safety is a gate, never a score', 'Menu accuracy, food safety and allergen integrity must pass before an outlet is released. Nothing else outweighs a failing gate. The rest are released as exceptions, each with an owner.'],
  ['A missed change is not an error', 'A change not published by an outlet’s opening shift does not launch there tomorrow. The shift opens on the version in use, whole, and nothing claims the change.'],
  ['Only meaningful change asks for attention','What did not change is confirmed for a whole outlet in one act.'],
  ['An offline screen is never shown as updated', 'A screen counts as updated when it acknowledges, and as showing when it reports playback. A printed sign stands in for one that does not answer.'],
  ['Reuse before buying', 'An experience reserves what the building owns before anything is bought.'],
  ['The camera proposes, a person decides', 'An installation is compared with its approved plan. Each difference is put right or dismissed by a person.'],
  ['Sales are not enjoyment', 'Enjoyment needs voluntary guest feedback. Until there is some, it is not recorded.'],
  ['Nothing is edited', 'Events are appended and hash-chained. A correction is its own event. Names stay off the ledger.'],
];

SCREENS.os = () => {
  const h = clockH(), xs = OUTLET_IDS.map(o => outletReady(o));
  return page(`<div class="scroll" data-scroll="main">
    ${head(`Lilli OS · ${VENUE.node} · sample`, 'The house')}
    <div class="figs"><div><b>${Object.keys(MASTERS).length}</b><span class="l">Experience Masters changing</span>${tag('COMMITTED')}</div>
      <div><b>${Object.keys(SURFACES).length + Object.keys(PRINTS).length}</b><span class="l">Surfaces and sign positions</span>${tag('VERIFIED')}</div>
      <div><b>${Object.keys(ASSETS).length}</b><span class="l">Objects in the register</span>${tag('VERIFIED')}</div></div>
    <div class="gh"><span class="eyebrow">Places</span><b>${OUTLET_IDS.length} outlets · ${xs.filter(x => x.rel).length} released for tomorrow</b></div>
    <div class="list">${OUTLET_IDS.map(o => `<button data-a="outletOpen" data-id="${o}"><span class="lb"><b>${OUTLETS[o].n}</b><span>${esc(OUTLETS[o].line)} · floor ${OUTLETS[o].floor}</span></span>${I.chev}</button>`).join('')}</div>
    <div class="gh"><span class="eyebrow">The family</span><b>one platform</b></div>
    <div class="rule"><b>TABLESIDE</b>The dining room: tables, orders and the guest’s QUID.</div>
    <div class="rule"><b>OUI CHEF</b>The kitchen: production, ordering and the recipe map. Its recipes and allergens are what the proof checks against.</div>
    <div class="rule"><b>F&amp;BI COMMAND</b>The building: sales, labor and the menu, read across every outlet.</div>
    <div class="rule"><b>${APP}</b>The operating environment inside Pocket Rocket: publishing, kits, training and readiness, from one parent record.</div>
    <div class="gh"><span class="eyebrow">Record and clock</span><b>${S.ledger.length} events</b></div>
    <div class="list"><button data-a="ledgerOpen"><span class="lb"><b>Ledger</b><span>Append-only and hash-chained. Nothing is edited.</span></span>${I.chev}</button>
      ${h < 29.5 ? `<button data-a="skipAsk"><span class="lb"><b>Skip to tomorrow’s opening</b><span>The clock moves to ${hm(T(6.25))}. What the systems and the opening shifts do in between happens in order</span></span>${I.chev}</button>`
        : h < 36 ? `<button data-a="skipHour"><span class="lb"><b>Skip an hour</b><span>To ${hm(h + 1)}</span></span>${I.chev}</button>` : ''}
      <button data-a="resetDemo"><span class="lb"><b>Restart the afternoon</b><span>Back to 4:00 PM, the proof unreviewed</span></span>${I.chev}</button></div>
    <div class="gh"><span class="eyebrow">How Pocket Ops thinks</span><b>${POCKET_RULES.length} rules</b></div>
    ${POCKET_RULES.map(([t2, d]) => `<div class="rule"><b>${t2}</b>${d}</div>`).join('')}
    <div class="gh"><span class="eyebrow">Not in this prototype</span><b>yet</b></div>
    <div class="rule"><b>Integrations, as candidates only</b>Signage players, point of sale, label printers and building systems are named as candidates in the design. Nothing here drives a screen, a printer or a till.</div>
    <div class="rule"><b>Device and building audits</b>Screen sizes, mounts, sign positions and the reading table’s dimensions are verified on site before anything is installed.</div>
    <div class="foot"><p class="eyebrow app">${APP}</p>${powered()}${labMark()}<p class="eyebrow">Made in New York</p><p class="small">A sample building. Every figure, object and person here is made up, and nothing on this device is live.</p></div>
  </div>`, { back: ['Back', 'osBack'] });
};

/* the corner key: the library behind every kit. Masters, surfaces, stocks, change classes and families */
SHEETS.library = () => {
  const fam = Object.keys(FAM_N).map(f => [f, Object.values(OUT).filter(o => o.fam === f).map(o => o.n).concat(Object.values(EBOM).flatMap(ls => ls.filter(l => l[0] === f && typeof l[2] !== 'string').map(l => l[1])))]);
  return sheetHead('Library', 'What every kit is made from. One register for the building, read by every outlet.', 'Pocket Rocket') + `<div class="sh-b" data-scroll="slib">
    ${fold('lib-m', 'Experience Masters', `<b>${Object.keys(MASTERS).length}</b>`, Object.entries(MASTERS).map(([m, M]) => `<div class="st"><span class="sn">${esc(M.n)}<small>${KIND_N[M.kind]} · ${OUTLETS[M.outlet].n} · ${plural(Object.keys(M.outs).length, 'output')}</small></span><span class="sr">${verLine(release(m))}</span></div>`).join(''), { def: true })}
    ${fold('lib-s', 'Surface types', `<b>S01 to S18</b>`, Object.entries(SURFACE_TYPES).map(([id, [n, size, ori]]) => { const c = Object.values(SURFACES).filter(s => s.type === id).length;
      return `<div class="st${c ? '' : ' later'}"><span class="sn">${id} · ${n}<small>${size} · ${ori.toLowerCase()}</small></span><span class="sr">${c ? `${c} here` : 'none here'}</span></div>`; }).join(''))}
    ${fold('lib-p', 'Print stocks', `<b>${Object.keys(PRINT_KINDS).length}</b>`, Object.values(PRINT_KINDS).map(k => `<div class="st"><span class="sn">${k.n}<small>${k.stock} · ${k.holder.toLowerCase()}</small></span><span class="sr">${k.up} up</span></div>`).join(''))}
    ${fold('lib-c', 'Kinds of change', `<b>${Object.keys(CLASSES).length}</b>`, Object.values(CLASSES).map(c => `<div class="st"><span class="sn">${c.n}<small>${c.any ? `${c.any.map(a => AUTH[a]).join(' or ')}` : c.all.map(a => AUTH[a]).join(' and ')}</small></span><span class="sr">${c.visual ? 'visual' : 'substantive'}</span></div>`).join(''))}
    ${fold('lib-f', 'Asset families', `<b>8</b>`, fam.map(([f, ns]) => `<div class="st"><span class="sn">${FAM_N[f]}<small>${esc(ns.length ? ns.slice(0, 6).join(', ') : f === 'spatial' ? 'Elevations, plans and dimensional drawings' : f === 'quality' ? 'Inspection standards and release criteria' : 'Books, art and objects with a story')}</small></span><span class="sr">${ns.length || ''}</span></div>`).join(''))}
  </div><div class="sh-pad"></div>`;
};

/* the pearl: who you are here, what you approve, and what you may do */
SHEETS.you = () => {
  const u = me(), mine = myPending();
  return sheetHead(esc(u.name), esc(u.role), 'You · today') + `<div class="sh-b" data-scroll="syou">
    <div class="kv">${kvf('QUID', `<span class="quid">${quidFmt(u.quid)}</span>`)}${kvf('Seat', `<span>${LEVELS[u.level]}</span>`)}${kvf('Available', `<span>${esc(u.avail)}</span>`)}
      ${kvf('Approves as', u.auth.length ? `<span>${u.auth.map(a => AUTH[a]).join(', ')}</span>` : `<span class="blank">Nothing. A team member reads and confirms</span>`)}
      ${kvf('Outlets', `<span>${u.outlets.length === OUTLET_IDS.length ? 'Every outlet' : u.outlets.map(o => OUTLETS[o].n).join(', ')}</span>`)}
      ${u.auth.length ? kvf('For you', `<span>${plural(mine.length, 'approval')} on the proof</span>`) : ''}</div>
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">Skills</span><span class="small">proficiency as recorded</span></div>
    ${u.skills.map(([s, p]) => `<div class="st"><span class="sn">${esc(s)}</span><span class="sr">${pill(p, p === 'Certified' || p === 'Expert' ? 'sage' : '')}</span></div>`).join('')}
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">What you may do</span></div>
    <p class="small">${(w => w.length ? cap1(w.join(', ')) + '.' : 'Read every view.')(Object.entries(MAY_WORDS).filter(([k]) => can(k)).map(([, w]) => w))}</p>
  </div><div class="sh-f"><button class="btn grow" data-a="settingsOpen">Your settings</button><button class="btn" data-a="signout">Sign out</button></div>`;
};

SHEETS.settings = () => {
  const row = (label, k, opts, cur) => `<div class="sec-l"><span class="eyebrow">${label}</span></div><div class="chips">${opts.map(([v, l]) => `<button class="chip" data-a="${k === 'look' ? 'look' : 'pref'}" data-k="${k}" data-v="${v}" aria-pressed="${cur === v}">${l}</button>`).join('')}</div>`;
  return sheetHead('Your settings', 'Every view stays available. These choose what you see first. Kept for you on this device.', esc(me().name)) + `
  <div class="sh-b" data-scroll="sset">
    ${row('You land on', 'home', [['ready', 'Ready'], ['proof', 'Proof'], ['kits', 'Kits'], ['learn', 'Learn']], pref('home'))}
    ${row('Lists', 'density', [['comfortable', 'Comfortable'], ['compact', 'Compact']], pref('density'))}
    ${row('Style', 'look', LOOKS, S.settings.look || 'auto')}
  </div><div class="sh-pad"></div>`;
};

SHEETS.confirmReset = () => sheetHead('Restart the afternoon', 'Every approval, publication, print job and release made on this device goes. The clock returns to 4:00 PM.') + `<div class="sh-b"><p class="small">Your settings stay.</p></div>
  <div class="sh-f" style="border-top:0"><button class="btn grow" data-a="closeSheet">Keep going</button><button class="btn primary grow" data-a="resetDemoGo">Restart</button></div>`;

SHEETS.skipAsk = () => {
  const rs = RELEASES(), pubs = rs.filter(r => r.state === 'published').length, notYet = rs.length - pubs;
  return sheetHead('Skip to tomorrow’s opening', `The clock moves to ${hm(T(6.25))}. Delivery, acknowledgment, the print run, the opening shifts and the morning delivery happen in order, at their own times.`) + `<div class="sh-b">
    ${notYet ? `<div class="callout amber"><b>${plural(notYet, 'change')} not published.</b> ${notYet === rs.length ? 'Nothing has been published, so tomorrow opens on today’s versions.' : 'Those stay on the version in use, or do not launch.'}</div>` : '<p class="body2">Everything approved is published.</p>'}
  </div><div class="sh-f" style="border-top:0"><button class="btn grow" data-a="closeSheet">Stay at ${fmtTime(now())}</button><button class="btn primary grow" data-a="skipGo">Skip</button></div>`;
};

/* the lotus: answers computed from this device, each tagged with the kind of claim it is */
const ASK = {
  need: { q: 'What needs me now?', a: () => { const mine = myPending(), unc = can('publish') ? unconfirmed() : [], ready = can('publish') ? readyToPublish() : [], h = clockH();
    const rel = can('release') ? OUTLET_IDS.filter(o => outletReady(o).canRel) : [], myCards = me().tm ? DELTAS.filter(d => deltaLive(d) && d.who(TM[me().tm]) && !trainedBy(d, me().tm)) : [];
    const out = [...mine.map(r => [`Approve ${r.M.n.toLowerCase()}`, `${listAnd(mineReq(r).map(p => CLASSES[p.cls[0]].n.toLowerCase()))}.${h < APPROVE_BY ? ` By ${hm(APPROVE_BY)}.` : ''}`, 'COMMITTED']),
      ...(unc.length ? [[`Confirm ${sum(unc, x => x.unchanged).toLocaleString('en-US')} unchanged records`, `${listAnd(unc.map(x => OUTLETS[x.o].n))}. One act.`, 'CALCULATED']] : []),
      ...(ready.length ? [[`Publish ${plural(ready.length, 'approved change')}`, h < PUBLISH_AT ? `Delivered at ${hm(PUBLISH_AT)}.` : 'Delivered at once.', 'COMMITTED']] : []),
      ...rel.map(o => [`Release ${OUTLETS[o].n.toLowerCase()}`, `Its gates pass, with ${plural(outletReady(o).exc.length, 'exception')}.`, 'VERIFIED']),
      ...myCards.map(d => [`Read ${d.title.toLowerCase()}`, `${d.min} minutes, before your shift.`, 'COMMITTED'])];
    return out.length ? out : [['Nothing needs you now', 'Everything you approve, publish or release is done or with someone else.', 'CALCULATED']]; } },
  held: { q: 'What is held, and why?', a: () => { const hs = RELEASES().filter(r => r.state === 'held');
    return hs.length ? hs.map(r => [`${r.M.n}: ${r.classes.map(c => CLASSES[c].n.toLowerCase()).join(', ')}`, `${keepsN(r)}. Waits on ${waitsOn(r)}.`, 'VERIFIED']) : [['Nothing is held', 'Every allergen change is verified.', 'VERIFIED']]; } },
  impact: { q: 'What does the grain bowl change touch?', a: () => { const r = release('bowl');
    return [[`${r.hit.length} of ${r.outs.length} outputs, to ${plural(sum(r.hit, o => o.dest.length), 'place')}`, `It changes the ${listAnd(r.d.map(f => FIELDS[f][0].toLowerCase()))}.`, 'CALCULATED'],
      ...r.hit.map(o => [OUT[o.k].n, `Remade for ${o.dest.map(destN).join(', ')}.`, 'CALCULATED']),
      ...r.still.map(o => [`${OUT[o.k].n}, carried forward`, `Reads only the ${listAnd(OUT[o.k].deps.filter(f => f in merged('bowl')).map(f => FIELDS[f][0].toLowerCase()))}, which did not change.`, 'CALCULATED'])]; } },
  print: { q: 'What prints for the opening?', a: () => { const js = Object.values(S.jobs), pl = js.length ? js : RELEASES().filter(r => !['published', 'held'].includes(r.state)).flatMap(plannedJobs);
    return pl.length ? [[`${plural(sum(pl, j => j.copies), 'piece')} on ${plural(sum(pl, sheetsFor), 'sheet')}`, `${sum(pl, j => j.removes)} old ones come down. ${js.length ? 'Queued from the published proof.' : 'A forecast: queued when the proof is published.'}`, js.length ? 'COMMITTED' : 'FORECAST'],
      ...OUTLET_IDS.map(o => [o, pl.filter(j => j.outlet === o)]).filter(([, j]) => j.length).map(([o, j]) => [`${OUTLETS[o].n}: ${plural(sum(j, x => x.copies), 'piece')}`, `${j.map(x => jobN(x)).join('. ')}. Printed at ${hm(T(OUTLETS[o].shift))}.`, 'CALCULATED'])]
      : [['Nothing yet', 'No approved change has a printed output.', 'CALCULATED']]; } },
  far: { q: 'Which outlet is furthest from opening?', a: () => { const xs = OUTLET_IDS.map(o => outletReady(o)).filter(x => !x.rel).sort((a, b) => b.gateFail.length - a.gateFail.length || b.gateDue.length - a.gateDue.length || a.ok - b.ok);
    if (!xs.length) return [['Every outlet is released', 'Each with its exceptions owned.', 'VERIFIED']];
    const x = xs[0];
    return [[`${OUTLETS[x.o].n}, ${x.ok} of 10 ready`, `Opens ${hm(T(OUTLETS[x.o].open))}. ${x.gateFail.length ? `${plural(x.gateFail.length, 'gate')} failing.` : x.gateDue.length ? `${plural(x.gateDue.length, 'gate')} still due.` : 'Its gates pass.'}`, clockH() < 29 ? 'FORECAST' : 'VERIFIED'],
      ...x.cs.filter(c => c.st !== 'ok').map(c => [`${c.n}${c.gate ? ', a gate' : ''}`, dot(`${c.why}${c.owner ? `. ${whoN(c.owner)}` : ''}`), c.tag])]; } },
  offline: { q: 'Which screens are not answering?', a: () => { const ds = Object.keys(SURFACES).filter(d => offlineAt(d, clockH()));
    return ds.length ? ds.map(d => { const f = fallbackFor(d); return [`${SURFACES[d].n}, ${OUTLETS[SURFACES[d].outlet].n}`, `Not answering since ${hm(S.offline[d])}. Never counted as updated. ${f ? `A printed sign stands in: ${JOB_ST[f.st][0].toLowerCase()}.` : reaching(d).length ? 'A printed sign is queued when the proof is published.' : 'Nothing on it changes tomorrow.'}`, 'OBSERVED']; })
      : [['Every screen is answering', 'Each acknowledges what it is sent.', 'OBSERVED']]; } },
  buy: { q: 'What does the reading table need to buy?', a: () => { const ru = reuse(), miss = kitLines('reading').filter(x => x.st === 'missing');
    return [[`${ru.owned} of ${ru.units} objects come from what the building owns`, `${ru.met} of ${ru.lines} physical lines are fully reserved from the register.`, 'VERIFIED'],
      ...miss.map(x => [x.n, dot(x.why), x.tag]), ...(miss.length ? [] : [['Nothing to buy', 'The featured book on order joins the table when it arrives.', 'COMMITTED']])]; } },
  enjoy: { q: 'Did guests enjoy the new items?', a: () => [['Not recorded', 'Enjoyment needs voluntary guest feedback, and none is recorded yet. Sales are never read as proof of enjoyment.', 'NOT RECORDED'],
    ['What would count', 'A guest’s own word, given freely: a rating at pickup, a comment card, a reply to a receipt. Each kept with the item’s version.', 'INFERRED']] },
};
