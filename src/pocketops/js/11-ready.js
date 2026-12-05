/* ==========================================================================
   POCKET OPS, Ready: each outlet against ten checks before it opens. Three are gates: menu accuracy, food safety
   and allergen integrity. A gate is never weighed against the rest, and no score makes up for one. The rest are
   exceptions, released with an owner. Before the opening shift, this is a forecast from what is approved now.
   ========================================================================== */
const QA_MAP = { QA01: ['menu', 'screens', 'signage'], QA02: ['safety'], QA03: ['allergen'], QA04: ['culinary'], QA07: ['visual'], QA08: ['guest', 'assets'], QA10: ['team'] };
const QA_ELSE = { QA05: 'Weighed against expected yield in OUI CHEF, at the pass', QA06: 'Tasted against the sensory standard in each kit, at the pass', QA11: 'Not audited in this prototype', QA12: 'Needs voluntary guest feedback' };

function outletRow(x) {
  const O = OUTLETS[x.o], h = clockH();
  const gateBits = x.gates.filter(c => c.st !== 'ok').map(c => c.n.toLowerCase());
  return `<div class="row"><button class="row-main" data-a="outletOpen" data-id="${x.o}"><span class="b"><span class="name">${O.n}</span>
    <span class="meta">${x.rel ? `Released ${fmtTime(x.rel.at)} by ${esc(x.rel.name)}${x.rel.exc.length ? `, ${plural(x.rel.exc.length, 'exception')}` : ''}` : `Opens ${hm(T(O.open))} · shift ${hm(T(O.shift))}${gateBits.length ? ` · ${gateBits.join(', ')} to clear` : ''}`}</span>
    <span class="flags">${pill(...x.word)}${O.auto ? `<span class="own">Opened by ${esc(TM[LEADS[x.o]].name)}</span>` : ''}${tag(x.rel ? 'VERIFIED' : h < T(O.shift) ? 'FORECAST' : 'INFERRED')}</span></span>
    <span class="e"><b>${x.ok}</b>of 10</span></button></div>`;
}
function checkRow(c, o) {
  return `<div class="st chk ${c.st}"><span class="sn">${c.n}${c.gate ? '<span class="gate">Gate</span>' : ''}<small>${esc(c.why)}</small></span>
    <span class="sr">${stPill(c.st)}${ownerLine(c)}${tag(c.tag)}</span></div>`;
}
function dexRows() {
  return dexterity().map(([n, p, v, d, t]) => `<div class="answer"><p>${n}: ${esc(v)}<small>${esc(p)}. ${esc(d)}</small></p>${tag(t)}</div>`).join('');
}
function qaRows() {
  const xs = OUTLET_IDS.map(o => checks(o));
  return QA_DOMAINS.map(([id, n, d]) => {
    const ks = QA_MAP[id];
    if (id === 'QA09') { const vis = RELEASES().filter(r => r.classes.some(c => ['photo', 'program', 'claim'].includes(c))), ok = vis.filter(r => r.req.find(q => q.key === 'brand' && q.ok));
      return `<div class="st"><span class="sn">${id} · ${n}<small>${d}. Every new photograph, program and claim approved by brand</small></span><span class="sr">${ok.length} of ${vis.length}${tag('VERIFIED')}</span></div>`; }
    if (!ks) return `<div class="st"><span class="sn">${id} · ${n}<small>${d}. ${QA_ELSE[id]}</small></span><span class="sr">${tag('NOT RECORDED')}</span></div>`;
    const ok = xs.filter(cs => cs.filter(c => ks.includes(c.k)).every(c => c.st === 'ok')).length;
    return `<div class="st"><span class="sn">${id} · ${n}<small>${d}</small></span><span class="sr">${ok} of ${OUTLET_IDS.length} outlets${tag(clockH() < 29 ? 'FORECAST' : 'VERIFIED')}</span></div>`;
  }).join('');
}

TABS.ready = () => {
  const h = clockH(), pre = h < 29, xs = OUTLET_IDS.map(o => outletReady(o)), rel = xs.filter(x => x.rel).length;
  const gates = sum(xs, x => x.gates.filter(c => c.st === 'ok').length), exc = sum(xs, x => x.rel ? x.rel.exc.length : x.exc.length);
  const order = xs.slice().sort((a, b) => (!!a.rel - !!b.rel) || (b.gateFail.length - a.gateFail.length) || (b.canRel - a.canRel) || OUTLETS[a.o].open - OUTLETS[b.o].open);
  return page(`<div class="scroll" data-scroll="main">
    ${head(pre ? `${tomorrowN()} · the opening` : `${fmtDay(now())} · ${LEVELS[me().level]}`, pre ? 'Tomorrow' : 'Opening')}
    <div class="figs">
      <div><b>${rel}<small>of ${OUTLET_IDS.length}</small></b><span class="l">Outlets released</span>${tag('VERIFIED')}</div>
      <div><b>${gates}<small>of ${OUTLET_IDS.length * 3}</small></b><span class="l">Gates passing</span>${tag(pre ? 'FORECAST' : 'VERIFIED')}</div>
      ${pre ? `<div><b>${sum(xs, x => x.cs.filter(c => c.st === 'due').length)}</b><span class="l">Checks still to do</span>${tag('FORECAST')}</div>` : `<div><b>${exc}</b><span class="l">${rel ? 'Exceptions, each owned' : 'Exceptions open'}</span>${tag('INFERRED')}</div>`}
    </div>
    ${pre ? `<div class="callout quiet" style="margin-top:21px">A forecast from what is approved and scheduled now. The opening shifts start at ${hm(T(5.5))}. This morning every outlet opened on its gates: ${Object.keys(S.morning).length} of ${OUTLET_IDS.length} released.</div>` : ''}
    <div class="gh"><span class="eyebrow">Outlets</span><b>${xs.filter(x => x.gateFail.length).length ? `${plural(xs.filter(x => x.gateFail.length).length, 'gate')} failing` : 'by what is left'}</b></div>
    ${order.map(outletRow).join('')}
    ${fold('cycle', 'The cycle', `<b>${hm(PUBLISH_AT)} publish</b>`, cadence(), { def: pre, sub: 'Submitted, validated, approved, published, installed, verified' })}
    ${fold('dex', 'Dexterity', `<b>6 measures</b>`, dexRows(), { sub: 'How gracefully the operation changes' })}
    ${fold('qa', 'Quality domains', `<b>12</b>`, qaRows(), { sub: 'Each outlet against the twelve domains' })}
    ${fold('morning', 'This morning', `<b>${Object.keys(S.morning).length} released</b>`, OUTLET_IDS.map(o => { const x = S.morning[o];
      return `<div class="st">${tcol((x.at - S.day0) / HR, { plain: true })}<span class="sn">${OUTLETS[o].n}<small>Every gate passed, released by ${esc(TM[x.by].name)}</small></span><span class="sr">${tag('VERIFIED')}</span></div>`; }).join(''))}
  </div>`);
};

/* an outlet whole: its gates, its other checks, its print jobs, and the acts that are due */
SHEETS.outlet = () => {
  const o = ui.sheet.id, O = OUTLETS[o], h = clockH(), x = outletReady(o), started = h >= T(O.shift), jobs = jobsAt(o);
  const vs = o === 'lobby' && S.obs ? S.obs.items : [];
  const acts = [];
  if (started && !S.controls[o] && can('controls') && o === 'market') acts.push(`<button class="btn grow" data-a="controls" data-id="${o}">Record controls</button>`);
  if (started && !S.walked[o] && can('walk')) acts.push(`<button class="btn grow" data-a="walk" data-id="${o}">Walked it</button>`);
  if (x.canRel && can('release')) acts.push(`<button class="btn primary grow" data-a="releaseAsk" data-id="${o}">Release</button>`);
  return sheetHead(O.n, esc(O.line), `Floor ${O.floor} · opens ${hm(T(O.open))}`) + `<div class="sh-b" data-scroll="soutlet">
    ${x.rel ? `<div class="callout quiet"><b>${esc(dot(`Released ${fmtTime(x.rel.at)} by ${x.rel.name}`))}</b> ${x.rel.exc.length ? `With ${plural(x.rel.exc.length, 'exception')}, each owned: ${esc(x.rel.exc.map(e => `${e.n.toLowerCase()}${e.owner ? `, ${whoN(e.owner)}` : ''}`).join('; '))}.` : 'Nothing open.'}</div>`
      : x.gateFail.length ? `<div class="callout"><b>${plural(x.gateFail.length, 'gate')} failing.</b> ${esc(O.n)} does not open until ${x.gateFail.length === 1 ? 'it passes' : 'they pass'}. Nothing else outweighs a gate.</div>`
      : !started ? `<div class="callout quiet">A forecast. The opening shift starts at ${hm(T(O.shift))}${O.auto ? `, and ${esc(TM[LEADS[o]].name)} opens it` : ''}.</div>` : ''}
    <div class="sec-l"><span class="eyebrow">Gates</span><span class="small">${x.gates.filter(c => c.st === 'ok').length} of 3 passing</span></div>
    ${x.gates.map(c => checkRow(c, o)).join('')}
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">Everything else</span><span class="small">${x.cs.filter(c => !c.gate && c.st === 'ok').length} of 7 ready</span></div>
    ${x.cs.filter(c => !c.gate).map(c => checkRow(c, o)).join('')}
    ${jobs.length ? `<div class="sec-l" style="margin-top:21px"><span class="eyebrow">Print and install</span><span class="small">${jobs.filter(j => j.st === 'installed').length} of ${jobs.length} installed</span></div>${jobs.map(jobRow).join('')}` : ''}
    ${vs.length ? `<div class="sec-l" style="margin-top:21px"><span class="eyebrow">What the camera proposes</span><span class="small">a person decides</span></div>
      ${vs.map((v, i) => `<div class="st"><span class="sn">${esc(v.n)}<small>${esc(v.where)} · compared with the approved plan</small></span><span class="sr">${v.st ? pill(v.st === 'fixed' ? 'Put right' : 'Dismissed', v.st === 'fixed' ? 'sage' : '') : can('vision') ? `<button class="btn sm" data-a="vision" data-i="${i}" data-v="dismissed">Dismiss</button><button class="btn sm primary" data-a="vision" data-i="${i}" data-v="fixed">Put right</button>` : pill('Open', 'amber')}${tag(v.st ? 'VERIFIED' : 'INFERRED')}</span></div>`).join('')}` : ''}
    ${!started && !x.rel ? `<p class="small" style="margin-top:21px">Controls, the walk and the release open with the shift. ${can('release') ? 'You release it when the gates pass.' : 'The front-of-house manager releases it when the gates pass.'}</p>` : ''}
  </div>${acts.length ? `<div class="sh-f">${acts.join('')}</div>` : '<div class="sh-pad"></div>'}`;
};
SHEETS.releaseAsk = () => {
  const o = ui.sheet.id, x = outletReady(o);
  return sheetHead(`Release ${OUTLETS[o].n.toLowerCase()}`, 'The three gates pass. Anything else still open is released as an exception, with its owner.', 'Opening') + `<div class="sh-b">
    ${x.exc.length ? x.exc.map(c => `<div class="st"><span class="sn">${c.n}<small>${esc(c.why)}</small></span><span class="sr">${ownerLine(c) || stPill(c.st)}</span></div>`).join('') : '<p class="body2">Nothing is open. Every check is ready.</p>'}
  </div><div class="sh-f"><button class="btn grow" data-a="closeSheet">Not yet</button><button class="btn primary grow" data-a="releaseGo" data-id="${o}">${x.exc.length ? `Release with ${plural(x.exc.length, 'exception')}` : 'Release'}</button></div>`;
};
