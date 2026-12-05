/* ==========================================================================
   F&BI COMMAND: UI state, the tabs, and the pieces only a command center needs: the hour chart, the staffing
   chart and the eight-week bars. The kit itself is the platform's (09-kit.js).
   ========================================================================== */
let ui = {
  screen: 'door', tab: 'today', alertAll: false, outletView: 'all', menuOutlet: 'all', laborOutlet: 'market',
  ledgerGroup: 'all', ledgerOpen: null, verify: null, osFrom: null, fold: {},
  sheet: null, toast: null,
};

/* Today, Outlets, Labor, Menu. You are the pearl; Ask F&BI is the lotus. */
function navBar() {
  const mineN = openAlerts().filter(mineA).filter(a => a.sev !== 'opp').length, atRisk = OUTLET_IDS.filter(o => outletDay(o).status === 2).length;
  const moves = can('labor') ? proposals().filter(p => mineOutlet(p.to)).length : 0, fat = Object.values(menu()).filter(x => x.label === 'fatigue').length;
  return `<nav class="nav">${[['today', 'Today', mineN], ['outlets', 'Outlets', atRisk], ['labor', 'Labor', moves], ['menu', 'Menu', fat]].map(([k, l, n]) =>
    `<button data-a="tab" data-t="${k}" aria-current="${ui.screen === 'main' && ui.tab === k}">${l}${n ? `<sup>${n}</sup>` : ''}</button>`).join('')}</nav>`;
}

/* ---------- small pieces ---------- */
const tabsRow = (act, cur, opts) => `<div class="tabs">${opts.map(([k, l, n]) => `<button data-a="${act}" data-v="${k}" aria-pressed="${cur === k}">${l}${n ? `<span class="n">${n}</span>` : ''}</button>`).join('')}</div>`;
const kvf = (l, v) => `<div class="f"><span class="eyebrow">${l}</span><span class="v">${v}</span></div>`;
/* a time on the left of a row, from a service-day hour */
function tcol(h, o = {}) {
  if (h == null) return `<span class="t"><small>${o.none || 'TODAY'}</small></span>`;
  const d = Math.floor((h - 5) / 24), hh = h - d * 24, t = fmtT(atH(hh)), late = o.late && h <= clockH();
  return `<span class="t${late ? ' late' : ''}">${t[0]}<small>${late ? 'LATE' : t[1]}${d >= 1 ? ' +' + d : ''}</small></span>`;
}
const vs = (n, o = {}) => `<span class="vs ${n > 0 ? 'up' : n < 0 ? 'dn' : ''}${o.flip ? ' flip' : ''}">${sgn(n)}</span>`;
const outletN = o => OUTLETS[o].n;
const lcN = o => OUTLETS[o].n.toLowerCase();
const range = x => x.hw >= 5 ? `${money0(r10(x.close - x.hw))} to ${money0(r10(x.close + x.hw))}` : money0(r10(x.close));
const pct1 = n => Math.round(n * 10) / 10;

/* the day by the hour: what has come in is solid, the rest of the forecast is outlined, last year is the tick */
function hourChart(o) {
  const ids = o ? [o] : OUTLET_IDS.filter(id => !OUTLETS[id].events), t = clockH();
  const hs = [...new Set(ids.flatMap(hoursOf))].sort((a, b) => a - b).filter(h => h < 23 || ids.some(id => usualH(id, h) > 20));
  const rows = hs.map(h => { let a = 0, f = 0, ly = 0; ids.forEach(id => { const x = hourFc(id, h); a += x.a; f += x.f; ly += S.ly[id].hours[h] || 0; }); return { h, a, f, ly }; });
  const top = Math.max(1, ...rows.map(r => Math.max(r.a + r.f, r.ly)));
  const H = v => (v / top * 100).toFixed(1);
  return `<div class="hrs" role="img" aria-label="Sales by the hour against last year">${rows.map(r => `<div class="${t >= r.h && t < r.h + 1 ? 'cur' : ''}">
    <i class="fc" style="height:${H(r.a + r.f)}%"></i><i class="ac" style="height:${H(r.a)}%"></i>${r.ly ? `<i class="ly" style="bottom:${H(r.ly)}%"></i>` : ''}<span>${fmtT(atH(r.h))[0].replace(':00', '')}</span></div>`).join('')}</div>
    <div class="legend"><span><i class="ac"></i>So far</span><span><i class="fc"></i>Forecast</span><span><i class="ly"></i>Last year</span></div>`;
}
/* staff against need, by the half hour: the outline is who is on, the fill is who is needed */
function staffChart(o) {
  const sc = sched(), nd = needs()[o], i0 = SLOTS.findIndex(s => s >= Math.floor(OUTLETS[o].open[0])), i1 = SLOTS.findIndex(s => s >= OUTLETS[o].open[1]);
  const idx = SLOTS.map((s, i) => i).filter(i => i >= Math.max(0, i0 - 1) && i < (i1 < 0 ? 48 : i1 + 1) && (sc.n[o][i] || nd[i]));
  const top = Math.max(1, ...idx.map(i => Math.max(sc.n[o][i], nd[i] || 0))), now = slotNow();
  return `<div class="hours staff" role="img" aria-label="People on against people needed, by the half hour">${idx.map(i => { const on = sc.n[o][i], n = nd[i];
    return `<div class="${n != null && n > on ? 'over' : ''}${i === now ? ' cur' : ''}${n == null ? ' off' : ''}"><i class="av" style="height:${(on / top * 100).toFixed(1)}%"></i>${n != null ? `<i class="ld" style="height:${(n / top * 100).toFixed(1)}%"></i>` : ''}<span>${SLOTS[i] % 1 ? '' : fmtT(atH(SLOTS[i]))[0].replace(':00', '')}</span></div>`; }).join('')}</div>
    <div class="legend"><span><i class="on"></i>On</span><span><i class="cm"></i>Needed</span><span><i class="ov"></i>Short</span></div>`;
}
/* eight weeks of the same item */
function weekBars(w) {
  const top = Math.max(...w);
  return `<div class="weeks" role="img" aria-label="Units a week, eight weeks">${w.map((v, i) => `<div class="${i >= 4 ? 'par' : ''}"><i style="height:${(v / top * 100).toFixed(1)}%"></i><b style="bottom:calc(${(v / top * 100).toFixed(1)}% + 4px)">${v}</b><span>${i === 7 ? 'Last' : '−' + (7 - i)}</span></div>`).join('')}</div>`;
}
/* a bar that fills from zero: a share of something */
const bar = (v, max, tone = '') => `<span class="mbar ${tone}"><i style="width:${Math.max(0, Math.min(100, v / Math.max(1e-9, max) * 100)).toFixed(1)}%"></i></span>`;
