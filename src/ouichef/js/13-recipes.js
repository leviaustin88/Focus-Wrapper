/* ==========================================================================
   OUI CHEF, Recipes: the graph from purchased material to what is served. Allergens, cost and time are
   carried up the graph, never typed onto a dish. A variant records only what it changes.
   ========================================================================== */

const KIND = { item: 'Served', prep: 'Component' };
const perUnit = id => R(id).u === 'portion' ? 'a portion' : R(id).u === 'ea' ? 'each' : 'a ' + R(id).u;
const unitCost = id => `${money(costOf(id))} ${perUnit(id)}`;
const matCost = m => { if (MATERIALS[m].recovered) return 'Recovered in the building, at no cost'; const p = bestProduct(m); return `${money(effCost(p))} a usable ${MATERIALS[m].u === 'ea' ? (COUNT_NOUN[m] || 'piece').replace(/s$/, '') : MATERIALS[m].u}`; };
const draftOf = id => (VERSIONS[id] || []).find(v => (S.recipeState[id + ':' + v[0]] || v[2]) === 'draft');

function recipeRow(r) {
  const outs = outletsOf(r.id), d = draftOf(r.id);
  const meta = r.kind === 'item' ? `${unitCost(r.id)} · ${fmtDur(leadOf(r.id))} raw to ready${outs.length ? ' · ' + outs.map(o => OUTLETS[o].n).join(', ') : ''}`
    : `${unitCost(r.id)} · ${qtyOf(r.id, r.out)} a batch · used in ${plural(usedIn(r.id).length, 'recipe')}`;
  return `<div class="row"><button class="row-main" data-a="recipeOpen" data-id="${r.id}"><span class="b"><span class="name">${esc(r.n)}</span><span class="meta">${meta}</span>
    <span class="flags">${r.master ? pill('Variant of ' + esc(R(r.master).n), 'signal') : ''}${d ? pill('Version ' + d[0] + ' in draft', 'amber') : ''}${r.mto ? pill('Made to order') : ''}${r.hot ? pill('Hot held') : ''}${al(r.id)}</span></span>${I.chev}</button></div>`;
}
function materialRow(M) {
  const have = onHand(M.id), req = requirements().find(x => x.m === M.id);
  return `<div class="row"><button class="row-main" data-a="matOpen" data-id="${M.id}"><span class="b"><span class="name">${esc(M.n)}</span>
    <span class="meta">${fmtQty(have, M.u, M.id)} on hand and safe · ${matCost(M.id)}</span>
    <span class="flags">${req && req.short > 1e-6 ? pill('Short today', 'coral') : have < M.safety ? pill('Below safety stock', 'amber') : ''}${productsOf(M.id).length > 1 ? pill(productsOf(M.id).length + ' suppliers') : ''}${M.al.map(a => pill(a, 'coral')).join('')}</span></span>${I.chev}</button></div>`;
}

TABS.recipes = () => {
  const v = ui.recipeList || 'served';
  const cats = [...new Set(MATERIAL_LIST.map(m => m[2]))];
  return page(`<div class="scroll" data-scroll="main">
    ${head('The recipe graph · sample', 'Recipes', { sub: `<span class="asof">${SERVED.length} served · ${PREPS.length} components · ${MATERIAL_LIST.length} materials</span>` })}
    ${tabsRow('recipeList', v, [['served', 'Served', SERVED.length], ['comp', 'Components', PREPS.length], ['mat', 'Materials', MATERIAL_LIST.length]])}
    ${v === 'served' ? SERVED.slice().sort((a, b) => a.n.localeCompare(b.n)).map(recipeRow).join('')
      : v === 'comp' ? PREPS.slice().sort((a, b) => LEVEL[b.id] - LEVEL[a.id] || a.n.localeCompare(b.n)).map(recipeRow).join('')
      : cats.map(c => `<div class="gh"><span class="eyebrow">${c}</span><b>${MATERIAL_LIST.filter(m => m[2] === c).length}</b></div>${MATERIAL_LIST.filter(m => m[2] === c).map(m => materialRow(MATERIALS[m[0]])).join('')}`).join('')}
  </div>`);
};

/* the map: every line down to what is bought, with what it brings */
function mapTree(id, mult, depth) {
  const r = R(id);
  return (r.lines || []).map(l => {
    const q = l.q * mult, sub = l.r ? R(l.r) : null, swapped = r.swap && Object.values(r.swap).some(x => x.r === l.r);
    const brings = l.m ? MATERIALS[l.m].al : allergenList(l.r);
    return `<div class="node" style="--d:${depth}"><button class="nd" data-a="${l.m ? 'matOpen' : 'recipeOpen'}" data-id="${lineId(l)}"><span class="lq">${l.scale === 'chef' && /^0 /.test(fmtQty(q, lineUnit(l), lineId(l))) ? 'To taste' : fmtQty(q, lineUnit(l), lineId(l))}</span>
      <span class="lnn">${esc(lineName(l))}<small>${l.m ? matCost(l.m) : `${KIND[sub.kind]} · version ${sub.v}`}${l.scale === 'chef' ? ' · set by the chef per batch' : ''}</small></span>
      ${swapped ? pill('Swapped in', 'signal') : ''}${brings.map(a => pill(a, 'coral')).join('')}</button></div>${sub && depth < 3 ? mapTree(l.r, q / sub.out, depth + 1) : ''}`;
  }).join('');
}

SCREENS.recipe = () => {
  const id = ui.recipeId, r = R(id), v = ui.recipeView, als = allergensOf(id), vs = VERSIONS[id] || (r.master ? VERSIONS[r.master] : null);
  const per = r.kind === 'item' ? 1 : r.out, d = draftOf(id);
  let body = '';
  if (v === 'map') body = `${r.master ? `<div class="callout quiet" style="margin-top:21px"><b>A variant of ${esc(R(r.master).n)}.</b> ${esc(r.changes)}. Everything else follows the master, so a change there reaches this.</div>` : ''}
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">${r.kind === 'item' ? (r.u === 'ea' ? 'One ' + unitWord(id) : 'One portion') : 'One batch, ' + qtyOf(id, r.out)}</span><span class="small">tap a line to follow it</span></div>
    <div class="tree">${mapTree(id, 1, 0)}</div>
    ${r.adds ? `<div class="sec-l" style="margin-top:34px"><span class="eyebrow">Add-ons a guest can choose</span><span class="small">of every 100 sold, the last ${WEEKS} weeks</span></div>
      ${addAllergens(r).map(({ a, al: xs }) => `<div class="row"><button class="row-main" data-a="recipeOpen" data-id="${a.r}"><span class="t">${a.rate}<small>OF 100</small></span><span class="b"><span class="name">${esc(a.n)} <span class="qty">${fmtQty(a.q, R(a.r).u, a.r)}</span></span>
        <span class="meta">${esc(R(a.r).n)} · ${money(a.q * costOf(a.r))} a portion · planned into production at this rate</span><span class="flags">${tag('OBSERVED')}${xs.map(x => pill(x, 'coral')).join('')}</span></span>${I.chev}</button></div>`).join('')}` : ''}
    <div class="sec-l" style="margin-top:34px"><span class="eyebrow">Allergens, and where they come from</span></div>
    ${r.nonfood ? `<div class="rule"><b>Not food</b>Made in a room that makes no food, from nothing that may go into food. Its label says so: for external use only.</div>` : Object.keys(als).length ? Object.entries(als).sort().map(([a, paths]) => `<div class="rule"><b>${a}</b>${paths.map(p => p.map(esc).join(' › ')).join('<br>')}</div>`).join('') : `<div class="rule"><b>None of the fourteen</b>No line in the graph carries one. Cross-contact is managed on the line, not here.</div>`}
    ${r.adds && addAllergens(r).some(x => x.al.length) ? `<div class="rule"><b>Only with an add-on</b>${addAllergens(r).filter(x => x.al.length).map(x => `${esc(x.a.n)}: ${x.al.join(', ')}`).join('<br>')}<br>Not the dish’s own. Asked for at the counter, and printed on the label when chosen.</div>` : ''}
    ${buildSection(id)}
    ${claimsSection(id)}
    ${!r.mto ? `<div class="links" style="margin-top:13px"><button class="link" data-a="labelOpen" data-id="${id}">See its label</button></div>` : ''}
    ${r.steps ? `<div class="sec-l" style="margin-top:34px"><span class="eyebrow">${r.std ? 'The build' : 'Method'}</span><span class="small">${r.std ? `${r.steps.length} steps${r.mto ? ', in the glass' : ''}` : `${esc(r.commit)} commits the inputs`}</span></div><ol class="steps">${r.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}
    ${stdSection(r)}`;
  else if (v === 'scale') {
    const q = ui.scaleQ ?? (r.kind === 'item' ? 120 : r.out * 2), sc = scale(id, q), step = r.kind === 'item' ? 10 : r.u === 'kg' ? r.out / 2 : r.round || 1;
    const ex = plan([{ day: 0, item: id, q, at: 23 * 60 }], { net: false });
    body = `<div class="setrow" style="margin-top:21px"><div><b>Make</b><span>${r.maxBatch ? `Validated up to ${qtyOf(id, r.maxBatch)} a batch` : 'No batch limit'}</span></div>${stepper('scaleQ', 'q', qtyOf(id, q), { step })}</div>
      ${sc.split ? `<div class="callout amber" style="margin-top:13px"><b>Splits into ${nBatches(sc.batches.length)}:</b> ${sc.batches.map(b => qtyOf(id, b)).join(', ')}. Above the validated batch the lines are not multiplied further.</div>` : ''}
      <div class="sec-l" style="margin-top:21px"><span class="eyebrow">Lines</span><span class="small">${sc.split ? 'in all · per batch' : 'in all'}</span></div>
      ${sc.lines.map(x => `<div class="ln"><span class="lq">${fmtQty(x.q, lineUnit(x.l), lineId(x.l))}</span><span class="lnn">${esc(lineName(x.l))}${x.chef ? '<small>Set by the chef per batch, never multiplied</small>' : sc.split ? `<small>${fmtQty(x.per, lineUnit(x.l), lineId(x.l))} a batch</small>` : ''}</span></div>`).join('')}
      <div class="sec-l" style="margin-top:34px"><span class="eyebrow">From raw</span><span class="small">every level, before stock</span></div>
      ${Object.entries(ex.mats).sort((a, b) => MATERIALS[a[0]].n.localeCompare(MATERIALS[b[0]].n)).map(([m, x]) => { const p = bestProduct(m); return `<div class="ln"><span class="lq">${fmtQty(x.q, MATERIALS[m].u, m)}</span><span class="lnn">${esc(MATERIALS[m].n)}<small>${fmtQty(x.q / p.yld, MATERIALS[m].u, m)} as bought, ${money(x.q * effCost(p))}</small></span></div>`; }).join('')}
      <div class="totals"><div class="big"><span>Cost</span><span>${money(costOf(id) * q)}</span></div></div>
      ${ex.wos.filter(w => w.rid !== id).length ? `<p class="small" style="margin-top:8px">${plural(ex.wos.filter(w => w.rid !== id).length, 'component')} would be made for it, the longest ${fmtDur(leadOf(id))} from raw.</p>` : ''}`;
  } else if (v === 'used') {
    const up = usedIn(id), served = servedFrom(id).filter(x => x.id !== id), outs = outletsOf(id);
    body = `<div class="sec-l" style="margin-top:21px"><span class="eyebrow">Served at</span></div>
      ${outs.length ? outs.map(o => `<div class="rule"><b>${OUTLETS[o].n}</b>${esc(OUTLETS[o].line)}</div>`).join('') : `<div class="rule"><b>Nowhere directly</b>${r.kind === 'item' ? 'A master: its variants are what is served.' : 'It reaches guests through the items below.'}</div>`}
      ${up.length ? `<div class="sec-l" style="margin-top:21px"><span class="eyebrow">Used in</span></div>${up.map(recipeRow).join('')}` : ''}
      ${served.length ? `<div class="sec-l" style="margin-top:21px"><span class="eyebrow">Reaches</span><span class="small">every served item it ends up in</span></div>${served.map(recipeRow).join('')}` : ''}`;
  } else body = `<div class="sec-l" style="margin-top:21px"><span class="eyebrow">Versions</span><span class="small">the newest approved is the one made</span></div>
    ${(vs || [[r.v, 'First written', 'approved']]).slice().reverse().map(x => { const st = (VERSIONS[id] && S.recipeState[id + ':' + x[0]]) || x[2];
      return `<div class="row"><div class="row-main"><span class="t">v${x[0]}</span><span class="b"><span class="name">${esc(x[1])}</span><span class="flags">${pill(cap(st), st === 'approved' ? 'sage' : st === 'draft' ? 'amber' : st === 'rejected' ? 'coral' : '')}${st === 'draft' ? tag('EXPERIMENTAL') : st === 'approved' ? tag('VALIDATED') : ''}</span></span></div>
        ${st === 'draft' && VERSIONS[id] && can('recipe') ? `<button class="btn sm" data-a="verApprove" data-id="${id}" data-v="${x[0]}">Approve</button>` : ''}</div>`; }).join('')}
    ${d && !can('recipe') ? `<p class="small" style="margin-top:13px">The culinary director or the executive chef approves a version.</p>` : ''}
    ${d ? `<p class="small" style="margin-top:8px">Approving it changes ${plural(servedFrom(id).length, 'served item')} and the cost of each.</p>` : ''}`;
  return page(`<div class="scroll" data-scroll="main">
    ${head(`${r.nonfood ? 'Retail, not food' : KIND[r.kind]} · version ${r.v} · ${KITCHENS[r.kitchen].n}`, esc(r.n), { asof: false })}
    <div class="figs"><div><b>${money(costOf(id))}</b><span class="l">Cost ${perUnit(id)}</span>${tag('CALCULATED')}</div>
      <div><b>${fmtDur(leadOf(id))}</b><span class="l">Raw to ready</span>${tag('VALIDATED')}</div>
      <div><b>${Object.keys(als).length}</b><span class="l">${Object.keys(als).length === 1 ? 'Allergen' : 'Allergens'}</span>${tag('CALCULATED')}</div></div>
    <div style="margin-top:21px">${tabsRow('recipeView', v, [['map', 'Map'], ['scale', 'Scale'], ['used', 'Where used'], ['ver', 'Versions', d ? 'draft' : '']])}</div>
    ${body}
  </div>`, { back: ['Recipes', 'recipeBack'] });
};

SHEETS.mat = () => {
  const M = MATERIALS[ui.sheet.id], lots = S.lots.filter(l => l.m === M.id && l.state === 'available' && l.q > 1e-6).sort((a, b) => a.safeBy - b.safeBy);
  const best = bestProduct(M.id), req = requirements().find(x => x.m === M.id);
  return sheetHead(esc(M.n), esc(M.spec), M.cat) + `<div class="sh-b" data-scroll="smat">
    <div class="kv">${kvf('Allergens', M.al.length ? M.al.map(a => pill(a, 'coral')).join('') : '<span>None of the fourteen</span>')}
      ${kvf('Stored', `<span>${M.store === 'cold' ? 'Cold' : 'Dry'}${M.limit != null ? ` · received at ${M.limit} °C or colder` : ''}</span>`)}
      ${kvf('Safety stock', `<span>${fmtQty(M.safety, M.u, M.id)} usable</span>`)}</div>
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">Who sells it</span><span class="small">${pinned(M.id) ? 'the house standard decides' : M.recovered ? 'the building supplies it' : 'usable cost decides'}</span></div>
    ${productsOf(M.id).map(p => `<div class="row"><div class="row-main"><span class="b"><span class="name">${esc(p.n)}</span>
      <span class="meta">${esc(SUPPLIERS[p.sup].n)} · ${money(p.price)} ${M.u === 'ea' ? 'each' : 'a ' + M.u} as bought · ${p.yld * 100 === 100 ? 'all of it usable' : `${Math.round(p.yld * 100)} of every 100 usable`}</span>
      <span class="flags">${pill(`${money(effCost(p))} usable`, p === best ? 'sage' : '')}${p === best && pinned(M.id) ? pill('The house standard', 'sage') : p === best && productsOf(M.id).length > 1 ? pill('Lowest usable cost', 'sage') : ''}${p.organic ? pill('Organic', 'sage') : ''}</span></span></div></div>`).join('')}
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">On hand</span><span class="small">first expiring first</span></div>
    ${lots.map(l => { const w = lotWindow(l); return `<button class="strip" data-a="lotOpen" data-id="${l.id}"><b>${fmtQty(l.q, M.u, M.id)}</b><span class="x"><span class="mono">${l.id}</span>${pill(w[0], w[1])}${M.limit != null && !l.temp ? pill('No receiving temperature', 'coral') : ''}</span>${I.chev}</button>`; }).join('') || `<p class="small">None on hand.</p>`}
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">Used in</span></div>
    ${usedIn(M.id).map(r => `<button class="strip" data-a="recipeOpen" data-id="${r.id}"><b>${esc(r.n)}</b>${I.chev}</button>`).join('')}
  </div>${req ? `<div class="sh-f"><button class="btn grow" data-a="reqOpen" data-id="${M.id}">How much to order, and why</button></div>` : '<div class="sh-pad"></div>'}`;
};
