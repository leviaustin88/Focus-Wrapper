/* ==========================================================================
   POCKET OPS, Learn: what is new tomorrow, made from what changes. A card exists only while its change goes live,
   and goes to the people whose station it touches. A new technique is made for guests only after a demonstration
   the chef has signed. An allergen change is acknowledged, not only read.
   ========================================================================== */
function cardBlock(d, id) {
  const live = deltaLive(d), done = trainedBy(d, id), demo = demoBy(d, id), r = release(d.m);
  return `<div class="card${done ? ' done' : ''}${live ? '' : ' later'}">
    <p class="eyebrow">${d.kind} · ${d.min} min · ${d.levels.join(' ')}</p><h3>${esc(d.title)}</h3>
    ${live ? `<ol>${d.steps.map(([a, b]) => `<li><b>${esc(a)}</b>${esc(b)}</li>`).join('')}</ol><p class="say">“${esc(d.say)}”</p>` : `<p class="small">${r.state === 'held' ? 'On hold with the change. Nothing to learn until it is verified.' : `Waiting for approval from ${esc(waitsOn(r).toLowerCase())}. It appears here once the change is approved.`}</p>`}
    <div class="cf">${done ? pill(`${d.ack ? 'Acknowledged' : 'Read'} ${fmtTime(done.at)}`, 'sage') : live ? `<button class="btn primary sm" data-a="cardDone" data-id="${d.id}">${d.ack ? 'I understand the allergen change' : 'Read it'}</button>` : pill(r.state === 'held' ? 'On hold' : 'Waiting for approval', r.state === 'held' ? 'coral' : 'amber')}
      ${d.demo && live ? (demo ? pill(`Demonstrated, signed by ${esc(firstName(STAFF.theo.name))}`, 'sage') : `<span class="own">Make one for ${esc(STAFF.theo.name)} to sign before serving it</span>`) : ''}</div></div>`;
}
function deltaRow(d) {
  const ps = deltaPeople(d), live = deltaLive(d), rd = ps.filter(p => trainedBy(d, p.id)).length, dm = ps.filter(p => demoBy(d, p.id)).length;
  return `<div class="row"><button class="row-main" data-a="cardOpen" data-id="${d.id}"><span class="b"><span class="name">${esc(d.title)}</span>
    <span class="meta">${d.kind} · ${OUTLETS[MASTERS[d.m].outlet].n} · ${d.min} min</span>
    <span class="flags">${live ? (rd === ps.length && (!d.demo || dm === ps.length) ? pill('Ready', 'sage') : pill(`${rd} of ${ps.length} read`, 'signal')) : pill(release(d.m).state === 'held' ? 'On hold' : 'Waiting for approval', release(d.m).state === 'held' ? 'coral' : 'amber')}${d.demo && live ? pill(`${dm} of ${ps.length} demonstrated`, dm === ps.length ? 'sage' : 'amber') : ''}${d.ack ? `<span class="own">Acknowledged</span>` : ''}</span></span>
    <span class="e"><b>${ps.length}</b>${ps.length === 1 ? 'person' : 'people'}</span></button></div>`;
}

TABS.learn = () => {
  const u = me();
  if (u.tm) {
    const mine = cardsFor(u.tm), live = mine.filter(deltaLive), left = live.filter(d => !trainedBy(d, u.tm)), t = TM[u.tm];
    return page(`<div class="scroll" data-scroll="main">
      ${head(`${tomorrowN()} · ${esc(t.role)}, ${hm(T(t.start))}`, 'What’s new tomorrow')}
      <div class="figs"><div><b>${live.length}</b><span class="l">Cards for you</span>${tag('COMMITTED')}</div>
        <div><b>${sum(left, d => d.min)}<small>min</small></b><span class="l">Left to read</span>${tag('CALCULATED')}</div>
        <div><b>${live.length - left.length}</b><span class="l">Read</span>${tag('VERIFIED')}</div></div>
      <p class="small" style="margin-top:13px">Made from tomorrow’s changes at your station. Nothing else.</p>
      ${mine.map(d => cardBlock(d, u.tm)).join('') || `<div class="empty"><b>Nothing new tomorrow</b>Your station runs as it did today.</div>`}
    </div>`);
  }
  const live = DELTAS.filter(deltaLive), pairs = live.flatMap(d => deltaPeople(d).map(p => ({ d, p }))), rd = pairs.filter(x => trainedBy(x.d, x.p.id)).length;
  const toSign = can('demo') ? demosToSign() : [];
  return page(`<div class="scroll" data-scroll="main">
    ${head(`${tomorrowN()} · ${LEVELS[u.level]}`, 'Learn')}
    <div class="figs"><div><b>${live.length}<small>of ${DELTAS.length}</small></b><span class="l">Cards live</span>${tag('COMMITTED')}</div>
      <div><b>${rd}<small>of ${pairs.length}</small></b><span class="l">Read</span>${tag('VERIFIED')}</div>
      <div><b>${sum(pairs, x => x.d.min)}<small>min</small></b><span class="l">Across the team</span>${tag('CALCULATED')}</div></div>
    <p class="small" style="margin-top:13px">What’s new tomorrow, made from what changes. Each card goes only to the people whose station it touches, and is read at clock-in if not before.</p>
    ${toSign.length ? `<div class="gh"><span class="eyebrow">Demonstrations to sign</span><b>${toSign.length}</b></div>
      ${toSign.map(x => `<div class="row"><div class="row-main"><span class="b"><span class="name">${esc(x.p.name)}</span><span class="meta">${esc(x.d.title)} · ${esc(x.p.role)}, ${x.p.prof.toLowerCase()} · starts ${hm(T(x.p.start))}</span>
        <span class="flags">${trainedBy(x.d, x.p.id) ? pill('Card read', 'sage') : pill('Card not read yet', 'amber')}</span></span></div>
        ${trainedBy(x.d, x.p.id) ? `<button class="btn sm" data-a="demoSign" data-id="${x.d.id}" data-p="${x.p.id}">Sign</button>` : ''}</div>`).join('')}` : ''}
    <div class="gh"><span class="eyebrow">What’s new tomorrow</span><b>${plural(new Set(pairs.map(x => x.p.id)).size, 'person')}</b></div>
    ${DELTAS.slice().sort((a, b) => deltaLive(b) - deltaLive(a)).map(deltaRow).join('')}
    ${fold('levels', 'Training levels', `<b>T01 to T12</b>`, TRAINING_LEVELS.map(([id, n, d]) => { const ds = DELTAS.filter(x => x.levels.includes(id));
      return `<div class="st"><span class="sn">${id} · ${n}<small>${d}${ds.length ? `. Tomorrow: ${esc(ds.map(x => x.title).join(', '))}` : ''}</small></span><span class="sr">${ds.length || ''}</span></div>`; }).join(''), { sub: 'From the organization down to a technique' })}
  </div>`);
};

/* one card: its steps, its words for the guest, and everyone it goes to */
SHEETS.card = () => {
  const d = DELTAS.find(x => x.id === ui.sheet.id), live = deltaLive(d), ps = deltaPeople(d), r = release(d.m);
  return sheetHead(esc(d.title), `${d.kind} · ${d.min} min · ${d.levels.join(' ')}`, `${OUTLETS[MASTERS[d.m].outlet].n} · what’s new tomorrow`) + `<div class="sh-b" data-scroll="scard">
    ${live ? '' : `<div class="callout ${r.state === 'held' ? '' : 'amber'}">${r.state === 'held' ? '<b>On hold.</b> The change is held for allergen verification, so nobody learns it yet.' : `<b>Not live.</b> The change waits on ${esc(waitsOn(r).toLowerCase())}.`}</div>`}
    <ol class="steps">${d.steps.map(([a, b]) => `<li><b>${esc(a)}</b>${esc(b)}</li>`).join('')}</ol>
    <p class="say">“${esc(d.say)}”</p>
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">Who it goes to</span><span class="small">${ps.filter(p => trainedBy(d, p.id)).length} of ${ps.length} read</span></div>
    ${ps.map(p => { const t = trainedBy(d, p.id), dm = demoBy(d, p.id);
      return `<div class="st"><span class="sn">${esc(p.name)}<small>${esc(p.role)}${p.station ? `, ${CONCEPTS[p.station][0].toLowerCase()}` : ''} · ${p.prof.toLowerCase()} · starts ${hm(T(p.start))}</small></span>
        <span class="sr">${t ? pill(`${d.ack ? 'Acknowledged' : 'Read'} ${fmtTime(t.at)}`, 'sage') : live ? pill(T(p.start) > clockH() ? 'At clock-in' : 'Not read', T(p.start) > clockH() ? '' : 'amber') : ''}
        ${d.demo && live ? (dm ? pill('Demonstrated', 'sage') : can('demo') && t ? `<button class="btn sm" data-a="demoSign" data-id="${d.id}" data-p="${p.id}">Sign</button>` : pill('Not demonstrated', 'amber')) : ''}</span></div>`; }).join('')}
  </div><div class="sh-f"><button class="btn grow" data-a="relOpen" data-id="${d.m}" data-stack="1">Open the change</button></div>`;
};
