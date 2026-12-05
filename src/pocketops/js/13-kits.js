/* ==========================================================================
   POCKET OPS, Kits: everything an experience needs to be ready, generated from its master. An item's operating
   kit of twenty-six lines, a program's bill of materials across eight families, a campaign's twelve packages and
   an event's ten. Then the asset register: what the building owns, before anything is bought.
   ========================================================================== */
const lifeOf = a => { const al = S.alloc.filter(x => x.asset === a.id && !x.undone);
  if (al.some(x => x.kit === 'reading') && visualState().done) return 'Inspected';
  if (al.some(x => x.kit === 'reading') && S.jobs['reading:pcard:l-read'] && S.jobs['reading:pcard:l-read'].st === 'installed') return 'Deployed';
  return al.length ? 'Allocated' : a.used ? 'Deployed' : 'Registered'; };

function kitRow(m) {
  const k = kitStatus(m), M = MASTERS[m];
  return `<div class="row"><button class="row-main" data-a="kitOpen" data-id="${m}"><span class="b"><span class="name">${esc(M.n)}</span>
    <span class="meta">${KIND_N[M.kind]} · ${OUTLETS[M.outlet].n}${M.kind === 'program' ? ' · bill of materials' : M.kind === 'dish' || M.kind === 'drink' ? ' · operating kit' : M.kind === 'campaign' ? ' · campaign kit' : M.kind === 'event' ? ' · event kit' : ''}</span>
    <span class="flags">${pill(k.word, k.tone)}${tag(k.tone === 'sage' ? 'VERIFIED' : 'INFERRED')}</span></span>
    <span class="e"><b>${k.ok}</b>of ${k.n}</span></button></div>`;
}
function assetRow(a) {
  const al = allocOf(a.id), free = freeOf(a.id);
  return `<div class="row"><button class="row-main" data-a="assetOpen" data-id="${a.id}"><span class="b"><span class="name">${esc(a.n)}</span>
    <span class="meta">${esc(a.size)} · ${esc(a.store)}</span>
    <span class="flags">${pill(lifeOf(a), al ? 'signal' : '')}${free ? `<span class="own">${free} free</span>` : `<span class="own">none free</span>`}</span></span>
    <span class="e"><b>${a.qty.toLocaleString('en-US')}</b>owned</span></button></div>`;
}

TABS.kits = () => {
  const ms = Object.keys(MASTERS), ks = ms.map(kitStatus), ru = reuse(), rank = { coral: 0, amber: 1, signal: 2, sage: 3 };
  const assets = Object.values(ASSETS), cls = ui.assetCls, shown = assets.filter(a => cls === 'all' || a.cls === cls);
  const body = ui.kitSeg === 'assets'
    ? `<div class="hs cats" data-scroll="ac" style="margin-top:21px">${[['all', 'Everything'], ...Object.entries(ASSET_CLASSES).filter(([k]) => assets.some(a => a.cls === k))].map(([k, l]) => `<button data-a="assetCls" data-v="${k}" aria-pressed="${cls === k}">${l}</button>`).join('')}</div>
      <p class="small" style="margin-top:13px">Every reusable object has an identity: where it is kept, its condition, its care and its cost. An experience reserves from here before anything is bought.</p>
      ${shown.map(assetRow).join('')}`
    : `<div class="gh"><span class="eyebrow">Experience Masters</span><b>${ks.filter(k => k.tone === 'sage').length} of ${ms.length} ready</b></div>
      ${ms.slice().sort((a, b) => rank[kitStatus(a).tone] - rank[kitStatus(b).tone]).map(kitRow).join('')}
      <p class="small" style="margin-top:13px">One parent record stands behind each dish, drink, program, campaign and event. A revision remakes only the lines it touches.</p>`;
  return page(`<div class="scroll" data-scroll="main">
    ${head(`${tomorrowN()} · ${LEVELS[me().level]}`, 'Kits')}
    <div class="figs">
      <div><b>${ms.length}</b><span class="l">Experiences changing</span>${tag('COMMITTED')}</div>
      <div><b>${sum(ks, k => k.ok)}<small>of ${sum(ks, k => k.n)}</small></b><span class="l">Kit lines ready</span>${tag('CALCULATED')}</div>
      <div><b>${ru.owned}<small>of ${ru.units}</small></b><span class="l">Objects from what we own</span>${tag('VERIFIED')}</div>
    </div>
    <div style="margin-top:21px">${tabsRow('kitSeg', ui.kitSeg, [['experiences', 'Experiences', ''], ['assets', 'Assets', assets.length]])}</div>
    ${body}
  </div>`);
};

/* a kit whole, line by line, with the act each missing line needs */
SHEETS.kit = () => {
  const m = ui.sheet.id, M = MASTERS[m], r = release(m), k = kitStatus(m), groups = [...new Set(k.ls.map(x => x.g))];
  const title = M.kind === 'program' ? 'Bill of materials' : M.kind === 'campaign' ? 'Campaign kit' : M.kind === 'event' ? 'Event kit' : M.kind === 'dish' || M.kind === 'drink' ? 'Operating kit' : 'What it touches';
  const act = x => {
    if (x.st === 'missing' && x.need && can('reserve') && candidates(x.need.kind, M.outlet).length) { const c = candidates(x.need.kind, M.outlet)[0];
      return `<button class="btn sm" data-a="reserve" data-id="${m}" data-k="${x.need.kind}">Reserve from ${esc(c.store.split(',')[0].toLowerCase())}</button>`; }
    if (x.swap && can('swap')) return `<button class="btn sm" data-a="swapOpen" data-id="${m}">Feature one on hand</button>`;
    return '';
  };
  return sheetHead(esc(M.n), `${title} · ${KIND_N[M.kind]}, ${OUTLETS[M.outlet].n.toLowerCase()}`, `Experience Master · ${verLine(r)}`) + `<div class="sh-b" data-scroll="skit">
    <div class="callout quiet"><b>${k.ok} of ${k.n} lines ready.</b> Generated from the master. ${isNew(m) ? 'Everything is new, so every line is made.' : `This revision touches ${plural(r.hit.length, 'output')}. The other ${r.still.length} ${r.still.length === 1 ? 'is' : 'are'} carried forward as approved.`}</div>
    ${M.kind === 'program' ? `<div class="sec-l" style="margin-top:21px"><span class="eyebrow">Approved plan</span><span class="small">top down</span></div>${planSvg()}<p class="small">${esc(EBOM_RECORDS[m].dims)}.</p>` : ''}
    ${groups.map(g => `<div class="sec-l" style="margin-top:21px"><span class="eyebrow">${g}</span><span class="small">${k.ls.filter(x => x.g === g && (x.st === 'ok' || x.st === 'nr')).length} of ${k.ls.filter(x => x.g === g).length}</span></div>
      ${k.ls.filter(x => x.g === g).map(x => `<div class="st kl ${x.st}"><span class="sn">${esc(x.n)}<small>${esc(x.why)}</small>${act(x)}</span><span class="sr">${pill(...KIT_ST[x.st])}${tag(x.tag)}</span></div>`).join('')}`).join('')}
    ${KIT_RECORDS[m] ? `<div class="st kl nr"><span class="sn">Nutrition<small>Withheld rather than guessed. Nothing is printed until it is calculated from the verified recipe</small></span><span class="sr">${pill('Not recorded', 'dashed')}${tag('NOT RECORDED')}</span></div>` : ''}
  </div><div class="sh-f"><button class="btn grow" data-a="relOpen" data-id="${m}" data-stack="1">Open the change</button></div>`;
};

SHEETS.swap = () => {
  const m = ui.sheet.id, cur = S.next[m].featured;
  return sheetHead('Feature a book on hand', `${FEATURED_ORDER.title} is on order and arrives ${FEATURED_ORDER.arrives}. Any of these five is on the back shelf now. The change asks the front of house to approve again.`, 'The reading table') + `<div class="sh-b">
    <div class="list">${BOOKS_ON_HAND.map(b => `<button data-a="swapGo" data-id="${m}" data-v="${esc(b)}" aria-pressed="${cur === b}"><span class="lb"><b>${esc(b)}</b><span>Books on tea · lobby café, back shelf</span></span>${I.chev}</button>`).join('')}</div>
  </div><div class="sh-pad"></div>`;
};

SHEETS.asset = () => {
  const a = ASSETS[ui.sheet.id], al = S.alloc.filter(x => x.asset === a.id && !x.undone), life = lifeOf(a);
  return sheetHead(esc(a.n), `${ASSET_CLASSES[a.cls]} · ${esc(a.size)}`, 'Asset register') + `<div class="sh-b" data-scroll="sasset">
    <div class="kv">${kvf('Owned', `<span>${a.qty.toLocaleString('en-US')}</span>${tag('VERIFIED')}`)}${kvf('In use', `<span>${a.used.toLocaleString('en-US')}</span>`)}
      ${kvf('Reserved', `<span>${allocOf(a.id)}</span>`)}${kvf('Free', `<span>${freeOf(a.id)}</span>${tag('CALCULATED')}`)}
      ${kvf('Kept', `<span>${esc(a.store)}</span>`)}${kvf('Home', `<span>${a.outlet ? OUTLETS[a.outlet].n : 'The building'}</span>`)}
      ${kvf('Condition', `<span>${esc(a.cond)}</span>`)}${kvf('Replace at', `<span>${money(a.cost)} each</span>`)}
      ${kvf('Care', `<span>${esc(a.clean)}</span>`)}${kvf('Last seen to', `<span>${esc(a.maint)}</span>`)}</div>
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">Lifecycle</span><span class="small">${life}</span></div>
    <div class="life">${LIFECYCLE.map(s => `<span class="${s === life ? 'on' : LIFECYCLE.indexOf(s) < LIFECYCLE.indexOf(life) ? 'past' : ''}">${s}</span>`).join('')}</div>
    ${al.length ? `<div class="sec-l" style="margin-top:21px"><span class="eyebrow">Reserved for</span></div>${al.map(x => `<div class="st"><span class="sn">${esc(MASTERS[x.kit].n)}<small>${fmtTime(x.at)} by ${esc(STAFF[x.by].name)}</small></span><span class="sr">${x.qty}</span></div>`).join('')}` : ''}
  </div><div class="sh-pad"></div>`;
};
