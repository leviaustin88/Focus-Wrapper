/* ==========================================================================
   OUI CHEF, labels and the building's own supply. A label is read off the graph and the lot, and a claim is
   printed only when the graph holds it. Below the label, what it was checked against. Grounds recovered at the
   espresso bar are recorded where lift B brings them down.
   ========================================================================== */
const labelDate = x => `${fmtDay(x)}, ${fmtTime(x)}`;
const lifeWord = h => h >= 48 && h % 24 === 0 ? plural(h / 24, 'day') : plural(h, 'hour');

/* what a label may claim, on the recipe page: each declared claim, whether the graph holds it, and what the standard costs */
function claimsSection(id) {
  const cs = declared(id), extra = stdCost(id);
  if (!cs.length) return '';
  return `<div class="sec-l" style="margin-top:34px"><span class="eyebrow">What its label claims</span><span class="small">checked against the graph</span></div>
    ${cs.map(c => { const x = claimCheck(id, c);
      return `<div class="rule"><b>${CLAIMS[c].n} ${x.ok ? pill('Holds', 'sage') : pill('Not printed', 'coral')}</b>${CLAIMS[c].rule} ${esc(x.why)}.</div>`; }).join('')}
    ${extra > 0.005 ? `<p class="small" style="margin-top:8px">The house standard costs ${money(extra)} more ${perUnit(id)} than the cheapest usable products. ${tag('CALCULATED')}</p>` : ''}`;
}
/* a drink's standard: what it holds to, what breaks it, what is said when it is set down */
const stdSection = r => r.std ? `<div class="sec-l" style="margin-top:34px"><span class="eyebrow">The standard</span><span class="small">what it holds to, and what breaks it</span></div>
  <div class="rule"><b>Holds to</b>${r.std.holds.map(esc).join('<br>')}</div>
  <div class="rule"><b>Breaks it</b>${r.std.breaks.map(esc).join('<br>')}</div>
  ${r.std.say ? `<div class="rule"><b>When it is set down</b>“${esc(r.std.say)}”</div>` : ''}` : '';

/* the label: for a recipe, a made lot, or a finished batch of a served item */
SHEETS.label = () => {
  const o = ui.sheet, x = labelOf(o.id, o), r = x.r, K = KITCHENS[r.kitchen], held = x.claims.filter(c => c.ok);
  const d = (k, v, rel) => `<div><span>${k}</span><b>${v != null ? labelDate(v) : rel}</b></div>`;
  return sheetHead(`Label: ${esc(r.n)}`, x.code ? (x.lot ? `Lot ${x.code}` : `Batch ${x.code}`) : 'As the recipe prints it, before a batch', x.traced ? 'Traced' : 'Standard') + `<div class="sh-b" data-scroll="slabel">
    <div class="lbl" id="lbl" aria-label="The label as printed">
      <div class="lbl-h"><b>${esc(r.n)}</b><span>Net ${esc(x.net)}</span></div>
      ${held.length ? `<div class="lbl-cl">${held.map(c => `<span>${CLAIMS[c.c].n}</span>`).join('')}</div>` : ''}
      <p><b>Ingredients:</b> ${esc(cap(x.ingredients))}.</p>
      ${r.nonfood ? `<p class="lbl-w"><b>For external use only. Not food.</b> Patch test before first use.</p>` : `<p><b>Contains:</b> ${x.contains.length ? x.contains.join(', ') : 'none of the fourteen'}.</p>`}
      <div class="lbl-d">${d('Made', x.made, 'At the batch')}${d('Best by', x.qualBy, `${lifeWord(r.life[0])} after`)}${d('Use by', x.safeBy, `${lifeWord(r.life[1])} after`)}</div>
      <p class="lbl-s">${esc(x.store)}</p>
      <div class="lbl-f"><span>${esc(K.n)} · ${esc(VENUE.name)}</span><span class="mono">${x.code || 'LOT AT THE BATCH'}</span></div>
    </div>
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">Read off</span><span class="small">${x.traced ? 'the lots that went in' : 'the recipe and the house’s products'}</span></div>
    <div class="rule"><b>Ingredients</b>Every line of the recipe, down to what is bought, heaviest first. A component lists its own in brackets.</div>
    ${r.nonfood ? `<div class="rule"><b>Not food</b>Made in the ${esc(K.n.toLowerCase())}, which makes no food. Nothing made here can go into food: the recipe book refuses it.</div>`
      : `<div class="rule"><b>Contains</b>${x.contains.length ? `Carried up the graph: ${x.contains.map(a => `${a}, from ${esc(allergensOf(r.id)[a].map(p => p[p.length - 1]).join(', '))}`).join('; ')}.` : 'No line in the graph carries one of the fourteen.'}</div>`}
    ${x.claims.map(c => `<div class="rule"><b>${CLAIMS[c.c].n} ${c.ok ? pill('Printed', 'sage') : pill('Not printed', 'coral')}</b>${CLAIMS[c.c].rule} ${esc(c.why)}.${!c.ok && x.traced ? ' Read from the lots this batch was made from.' : ''}</div>`).join('')}
    ${!declared(r.id).length ? `<p class="small" style="margin-top:8px">The house declares no claim for it, so none is printed.</p>` : ''}
  </div><div class="sh-f"><button class="btn primary grow" data-a="labelPrint">Print</button></div>`;
};

/* grounds come down on lift B: the recovery room weighs them in */
SHEETS.recover = () => {
  const kg = ui.sheet.kg, room = recoveryRoom(), jars = Math.floor(kg * PRODUCT['grounds-r'].yld / RECOVERY.perJar + 1e-9);
  return sheetHead('Grounds recovered', `${esc(OUTLETS[RECOVERY.from].n)} to the ${esc(room.n.toLowerCase())}`, 'Lift B') + `<div class="sh-b">
    <div class="setrow"><div><b>Weighed</b><span>Wet, as collected</span></div>${stepper('recoverStep', 'kg', fmtQ(kg, 'kg'), { step: 0.1 })}</div>
    <p class="small" style="margin-top:13px">Dried, ${Math.round(PRODUCT['grounds-r'].yld * 10)} of every 10 kg remain: enough for ${plural(jars, 'jar')} of scrub. Dry it within 24 hours, or it molds. It never goes back into food.</p>
  </div><div class="sh-f">${can('batch') ? `<button class="btn primary grow" data-a="recoverGo">Record ${fmtQ(kg, 'kg')}</button>` : `<p class="small grow">The line records what comes down.</p>`}</div>`;
};
/* lift B's row for it, in the flow */
function recoveryRow() {
  if (!RECOVERY || !recoveryRoom()) return '';
  const today = recoveredIn(1).filter(x => dayOf(x.at) === 0), last = today[today.length - 1];
  return `<div class="row"><button class="row-main" data-a="recoverOpen">${tcol(last ? last.at : atMin(0, 7 * 60 + 45))}<span class="b"><span class="name">${esc(RECOVERY.what)}</span>
    <span class="meta">${cap(floorWord(OUTLETS[RECOVERY.from].floor))} to the ${esc(recoveryRoom().n.toLowerCase())} · lift B only · ${today.length ? `${fmtQ(sum(today, x => x.kg), 'kg')} recorded today` : 'nothing recorded today'}</span>
    <span class="flags">${pill('Recovered', 'sage')}${tag('OBSERVED')}</span></span>${I.chev}</button></div>`;
}
/* the waste view's figure: what the building kept out of the bin */
function keptOut() {
  const wk = recoveredIn(7);
  if (!RECOVERY || !wk.length) return '';
  const kg = sum(wk, x => x.kg), jars = Math.floor(kg * PRODUCT['grounds-r'].yld / RECOVERY.perJar + 1e-9);
  return `<div class="callout quiet" style="margin-top:13px"><b>Kept out of waste: ${fmtQ(kg, 'kg')} of coffee grounds in seven days.</b> Recovered at the espresso bar for the lobby’s scrub: ${plural(jars, 'jar')}’ worth, at ${Math.round(RECOVERY.perJar * 1000)} g a jar once dried. ${tag('OBSERVED')}</div>`;
}

Object.assign(A, {
  labelOpen(d) { if (!R(d.id)) return; openSheet('label', { id: d.id, lot: d.lot || null, wo: d.wo || null, b: d.b || null }, !!ui.sheet); },
  labelPrint() {
    document.body.classList.add('print-label');
    try { window.print(); } finally { setTimeout(() => document.body.classList.remove('print-label'), 400); }
  },
  recoverOpen() { openSheet('recover', { kg: 1.5 }, !!ui.sheet); },
  recoverStep(d) { ui.sheet.kg = Math.max(0.1, Math.min(10, r1(ui.sheet.kg + +d.d))); render(); },
  recoverGo() {
    if (!can('batch')) return;
    const kg = ui.sheet.kg, l = recoverGrounds(kg, S.user, now());
    changed(); ui.sheet = null;
    toast(`${fmtQ(kg, 'kg')} of grounds recorded as lot ${l.id}, in the ${esc(recoveryRoom().n.toLowerCase())}.`); render();
  },
});
