/* ==========================================================================
   OUI CHEF, Make › Pars: what each counter starts tomorrow with. The forecast, the driver that moves it, and
   the two buffers on top of it, compounded. A sous chef sends changed pars to tomorrow's plan.
   ========================================================================== */
const xf = f => '× ' + f.toFixed(2);

function parRow(p) {
  const r = PAR_RISK[p.risk], moved = p.planned != null && p.planned !== p.par;
  return `<div class="row"><button class="row-main" data-a="parOpen" data-id="${p.key}"><span class="t">${p.par}<small>PAR</small></span>
    <span class="b"><span class="name">${esc(R(p.item).n)}</span>
    <span class="meta">${p.fc} forecast · the last ${WEEKS} averaged ${Math.round(p.m)}${p.soldOut ? ` · sold out ${p.soldOut === 1 ? 'once' : p.soldOut === 2 ? 'twice' : p.soldOut + ' times'}` : ''}</span>
    ${moved ? `<span class="meta">Tomorrow’s plan still says ${p.planned}</span>` : ''}
    <span class="flags">${r[0] !== 'Normal' ? pill(r[0], r[1]) : ''}${moved ? pill('Not sent', 'amber') : ''}${tag('FORECAST')}</span></span>${I.chev}</button></div>`;
}

function parsView() {
  const ps = pars(), ch = parsChanged(), D = PAR.driver, U = bufAll(), day = fmtWeekday(atMin(1, 0));
  const outs = [...new Set(PAR.lines.map(l => l[0]))], withOwn = outs.find(o => bufOf(o));
  return `<div class="callout quiet" style="margin-top:21px"><b>${esc(D.n)}: ${D.now.toLocaleString('en-US')}.</b> A usual ${day} has ${D.avg.toLocaleString('en-US')}, so each forecast is moved ${xf(driverF())}. ${tag('FORECAST')}</div>
    ${ch.length ? `<div class="callout amber" style="margin-top:13px"><b>${plural(ch.length, 'par')} differ${ch.length === 1 ? 's' : ''} from tomorrow’s plan.</b> The board and the orders carry the old numbers until they are sent.</div>
      ${can('pars') ? `<div class="links" style="margin-top:8px"><button class="link" data-a="parsSend">Send the pars to tomorrow’s plan</button></div>` : `<p class="small" style="margin-top:8px">A sous chef or the executive chef sends the pars.</p>`}` : ''}
    <div class="gh"><span class="eyebrow">Buffers</span><b>on top of the forecast, compounded</b></div>
    <div class="setrow"><div><b>The house</b><span>Every outlet, of every 100 forecast</span></div>${stepper('bufStep', 'all', U, { step: 5, lock: !can('bufAll') })}</div>
    ${outs.map(o => `<div class="setrow"><div><b>${OUTLETS[o].n}</b><span>${bufOf(o) ? 'Its own, on top of the house’s' : 'None of its own'}</span></div>${stepper('bufStep', o, bufOf(o), { step: 5, lock: !can('bufLocal') })}</div>`).join('')}
    <p class="small" style="margin-top:8px">${withOwn ? `Compounded: the house’s ${U} and ${OUTLETS[withOwn].n}’s ${bufOf(withOwn)} make 100 into ${Math.ceil(100 * (1 + U / 100) * (1 + bufOf(withOwn) / 100) - 1e-9)}, not ${100 + U + bufOf(withOwn)}. ` : ''}${can('bufAll') ? 'You set the house buffer and each outlet’s.' : can('bufLocal') ? 'You set an outlet’s buffer. The culinary director sets the house’s.' : 'The culinary director sets the house buffer; an executive chef, an outlet’s.'}</p>
    ${outs.map(o => { const list = ps.filter(p => p.outlet === o);
      return `<div class="gh"><span class="eyebrow">${OUTLETS[o].n}</span><b>${sum(list, p => p.par)} for ${fmtTime(atMin(1, list[0].at))} tomorrow</b></div>${list.map(parRow).join('')}`; }).join('')}`;
}

/* one par: eight weeks of the same weekday, and the arithmetic from them to the number */
SHEETS.par = () => {
  const p = pars().find(x => x.key === ui.sheet.id);
  if (!p) return sheetHead('This par has changed', 'Open it again from the pars.', 'Pars') + `<div class="sh-pad"></div>`;
  const day = fmtWeekday(atMin(1, 0)), mx = Math.max(p.fc, p.par, ...p.hist), h = v => (v / mx * 100).toFixed(1);
  const steps = [
    [`Average of the last ${WEEKS} ${day}s`, 'Every week counts the same', r1(p.m)],
    ['Weighted', 'The most recent week counts eight times the oldest', r1(p.w)],
    [`${xf(p.f)}, ${lc(PAR.driver.n)}`, `${PAR.driver.now.toLocaleString('en-US')} against a usual ${PAR.driver.avg.toLocaleString('en-US')}`, p.fc],
    [`${xf(1 + p.U / 100)}, the house buffer`, `${p.U} of every 100`, r1(p.fc * (1 + p.U / 100))],
    ...(p.L ? [[`${xf(1 + p.L / 100)}, ${OUTLETS[p.outlet].n}’s own`, `${p.L} more, on top of the house’s`, r1(p.fc * (1 + p.U / 100) * (1 + p.L / 100))]] : []),
    ['Par', 'Rounded up to a whole portion', p.par],
  ];
  return sheetHead(esc(R(p.item).n), `${OUTLETS[p.outlet].n} · from ${fmtTime(atMin(1, p.at))} tomorrow`, PAR_RISK[p.risk][0]) + `<div class="sh-b" data-scroll="spar">
    <div class="sec-l"><span class="eyebrow">Sold on the last ${WEEKS} ${day}s</span><span class="small">oldest first</span></div>
    <div class="weeks" role="img" aria-label="Sold on each of the last ${WEEKS} ${day}s, then tomorrow’s forecast and par">${p.hist.map((v, i) => `<div><b style="bottom:calc(${h(v)}% + 3px)">${v}</b><i style="height:${h(v)}%"></i><span>${WEEKS - i}w</span></div>`).join('')}
      <div class="fc"><b style="bottom:calc(${h(p.fc)}% + 3px)">${p.fc}</b><i style="height:${h(p.fc)}%"></i><span>Fcst</span></div>
      <div class="par"><b style="bottom:calc(${h(p.par)}% + 3px)">${p.par}</b><i style="height:${h(p.par)}%"></i><span>Par</span></div></div>
    ${p.soldOut ? `<div class="callout amber" style="margin-top:13px"><b>Sold out on ${p.soldOut === 1 ? 'one' : numWord(p.soldOut)} of the ${WEEKS}.</b> On those days the count is what there was, not what was wanted, so the history reads low.</div>` : ''}
    <div class="sec-l" style="margin-top:21px"><span class="eyebrow">How the par is made</span>${tag('FORECAST')}</div>
    ${steps.map(([b, s, v], i) => `<div class="seq"><span class="sn">${i + 1}</span><span class="sb"><b>${b}</b><span>${s}</span></span><span class="sv">${v}</span></div>`).join('')}
    <div class="kv" style="margin-top:13px">${kvf('Tomorrow’s plan', p.planned == null ? '<span class="blank">Not in the plan</span>' : `<span>${p.planned}</span>${p.planned !== p.par ? pill('Not sent', 'amber') : pill('Matches', 'sage')}`)}</div>
  </div>${p.planned != null && p.planned !== p.par && can('pars') ? `<div class="sh-f"><button class="btn primary grow" data-a="parsSend">Send ${plural(parsChanged().length, 'par')} to tomorrow’s plan</button></div>` : '<div class="sh-pad"></div>'}`;
};
