/* ==========================================================================
   Floor: the room as a plan, table state at a glance, and who is next
   ========================================================================== */

function seatDots(t, occ) {
  const dots = [], n = t.cap;
  if (t.shape === 'round') {
    const off = n === 2 ? 0 : n === 4 ? 45 : -90;
    for (let i = 0; i < n; i++) { const a = (off + i * 360 / n) * Math.PI / 180; dots.push([t.x + Math.cos(a) * (t.r + 3.400), t.y + Math.sin(a) * (t.r + 3.400)]); }
  } else if (t.w > t.h) {
    const top = Math.floor(n / 2), bot = n - top;
    for (let i = 0; i < top; i++) dots.push([t.x + (i + .5) * t.w / top, t.y - 3.200]);
    for (let i = 0; i < bot; i++) dots.push([t.x + (i + .5) * t.w / bot, t.y + t.h + 3.200]);
  } else {
    const l = Math.floor(n / 2), r = n - l;
    for (let i = 0; i < l; i++) dots.push([t.x - 3.200, t.y + (i + .5) * t.h / l]);
    for (let i = 0; i < r; i++) dots.push([t.x + t.w + 3.200, t.y + (i + .5) * t.h / r]);
  }
  return dots.map(([x, y], i) => `<circle class="st ${i < occ ? 'on' : ''}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.250"/>`).join('');
}
function tableSvg(t) {
  const s = tableState(t.id), n = now();
  let cls = 'open', sub = `${t.cap} seats`, occ = 0, flag = false, q = false;
  if (s.s === 'seated') {
    const mine = isMine(s.ch), g = s.ch.pid && guestOf(s.ch.pid);
    cls = s.stage === 'paying' ? 'paying' : mine ? 'mine' : 'other';
    sub = s.stage === 'paying' ? 'Paying' : n - s.ch.opened < 2 * MIN ? 'New' : fmtDur((n - s.ch.opened) / MIN);
    occ = s.ch.guests; flag = s.stage === 'unsent'; q = !!(g && g.quid);
    if (ui.mineOnly && !mine) cls += ' dim';
  } else {
    if (s.s === 'dirty') { cls = 'dirty'; sub = 'Reset'; }
    else if (s.s === 'reserved') { const here = s.res.status === 'arrived'; cls = here ? 'held' : 'reserved'; sub = here ? 'Here' : fmtT(s.res.at)[0]; }
    else if (s.res) sub = fmtT(s.res.at)[0];
    if (ui.mineOnly) cls += ' dim';
  }
  const round = t.shape === 'round', cx = round ? t.x : t.x + t.w / 2, cy = round ? t.y : t.y + t.h / 2, rc = q ? 'ringspec' : 'ring';
  const shape = round
    ? `<circle class="${rc}" cx="${cx}" cy="${cy}" r="${t.r + 1.700}"/><circle class="sh" cx="${cx}" cy="${cy}" r="${t.r}"/>`
    : `<rect class="${rc}" x="${t.x - 1.500}" y="${t.y - 1.500}" width="${t.w + 3}" height="${t.h + 3}" rx="3.400"/><rect class="sh" x="${t.x}" y="${t.y}" width="${t.w}" height="${t.h}" rx="2.200"/>`;
  const fx = cx + (round ? t.r * .72 : t.w / 2 - 1), fy = cy - (round ? t.r * .72 : t.h / 2 - 1);
  return `<g class="tb ${cls}" data-a="tableOpen" data-t="${t.id}" role="button" aria-label="Table ${t.id}, ${sub}">${seatDots(t, occ)}${shape}
    <text class="tn" x="${cx}" y="${cy - 1.500}">${t.id}</text><text class="ts" x="${cx}" y="${cy + 3.400}">${sub.toUpperCase()}</text>
    ${flag ? `<circle class="flag" cx="${fx}" cy="${fy}" r="1.600"/>` : ''}</g>`;
}
function planSvg(room) {
  const [w, h] = room.vb, gold = 'rgba(168,138,76,.4)';
  const deco = room.id === 'canopy'
    ? `<rect x="6" y="3" width="88" height="8" rx="2" fill="rgba(168,104,72,.08)" stroke="${gold}" stroke-width=".3"/><text class="lbl" x="50" y="7.200">LIVE KITCHEN</text>
       <text class="lbl" x="50" y="34.800">CHEF’S TABLE</text><text class="lbl" x="13" y="33.400">WINDOW</text><text class="lbl" x="87.500" y="32.200">BOOTHS</text>
       <line x1="1.200" y1="36" x2="1.200" y2="100" stroke="${gold}" stroke-width=".5"/>
       <path d="M44 ${h - .5}a6 6 0 0 1 12 0" fill="none" stroke="${gold}" stroke-width=".35"/><text class="lbl" x="50" y="${h - 9}">THE DOOR</text>`
    : `<rect x="6" y="3" width="88" height="8" rx="2" fill="rgba(63,143,142,.08)" stroke="${gold}" stroke-width=".3"/><text class="lbl" x="50" y="7.200">SKY BAR</text>
       ${[[6, 21], [94, 21], [5, 46], [95, 46], [6, 72], [94, 72], [14, 99], [86, 99], [50, 46]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.700" fill="none" stroke="#5A7C3E" stroke-width=".35"/><circle cx="${x}" cy="${y}" r=".5" fill="#5A7C3E"/>`).join('')}
       <text class="lbl" x="50" y="99.500">GREENHOUSE TABLE</text>`;
  return `<svg viewBox="0 0 ${w} ${h}" role="group" aria-label="${room.name} floor plan">${deco}${TABLE_LIST.filter(t => t.room === room.id).map(tableSvg).join('')}</svg>`;
}
function upNext() {
  const n = now(), tk = todayKey(), items = [];
  S.res.filter(r => r.status === 'arrived').forEach(r => items.push({ k: 'arrived', r, sort: r.arrivedAt }));
  S.wait.filter(w => ['waiting', 'notified'].includes(w.status)).forEach(w => items.push({ k: 'wait', w, sort: 1e14 + w.joined }));
  S.res.filter(r => UPCOMING.includes(r.status) && dayKey(r.at) === tk && r.at - n < 60 * MIN).forEach(r => items.push({ k: 'up', r, sort: 2e14 + r.at }));
  return items.sort((a, b) => a.sort - b.sort).map(it => {
    if (it.k === 'wait') { const g = guestOf(it.w.pid); return `<button class="un" data-a="wlSeat" data-id="${it.w.id}"><div class="eyebrow">Waitlist · ${fmtDur((n - it.w.joined) / MIN)}</div><b>${gname(g, 14)}</b><p>${plural(it.w.party, 'guest')} · quoted ${it.w.quote} min</p></button>`; }
    const r = it.r, g = guestOf(r.pid), late = isLate(r);
    return `<button class="un ${it.k === 'arrived' ? 'arrived' : ''}" data-a="${it.k === 'arrived' ? 'resSeat' : 'resOpen'}" data-id="${r.id}">
      <div class="eyebrow" ${it.k === 'arrived' ? 'style="color:var(--teal-2)"' : late ? 'style="color:var(--warn)"' : ''}>${it.k === 'arrived' ? `At the door · ${fmtDur((n - r.arrivedAt) / MIN)}` : late ? `Late · ${fmtDur((n - r.at) / MIN)}` : fmtTime(r.at)}</div>
      <b>${gname(g, 14)}</b><p>${plural(r.party, 'guest')} · ${r.table ? 'Table ' + r.table : 'No table yet'}</p></button>`;
  }).join('');
}

TABS.floor = () => {
  const st = shiftStats(), room = ROOMS[ui.room], next = upNext();
  return mainHdr('Floor', `${st.seatsFree} of ${st.seats} seats open`) + `
  <div class="scroll" data-scroll="main" style="padding-bottom:24px">
    <div class="seg">${ROOM_LIST.map(r => `<button data-a="room" data-r="${r.id}" aria-pressed="${ui.room === r.id}">${r.name}</button>`).join('')}</div>
    <div class="pad" style="display:flex;align-items:center;gap:10px;margin-bottom:10px">
      <p class="it" style="flex:1;font-size:15.500px;color:var(--ink-2);line-height:1.3">${room.line}</p>
      <button class="chip" data-a="mineOnly" aria-pressed="${ui.mineOnly}">My tables</button>
    </div>
    <div class="plan">${planSvg(room)}</div>
    <div class="legend">
      <span><i></i>Open</span><span><i style="border-color:var(--gold);border-style:dashed"></i>Booked soon</span><span><i style="border-color:var(--teal-2);background:rgba(63,143,142,.4)"></i>Party here</span>
      <span><i style="background:var(--green);border-color:var(--green)"></i>Mine</span><span><i style="background:var(--teal);border-color:var(--teal)"></i>Other server</span>
      <span><i style="background:var(--gold);border-color:var(--gold)"></i>Paying</span><span><i style="border-style:dotted"></i>Reset</span>
      <span><i style="border:0;background:var(--spectrum)"></i>QUID guest</span><span><i style="border:0;background:var(--warn)"></i>Not sent</span>
    </div>
    <div class="mini left"><span class="n">§</span> Up next</div>
    ${next ? `<div class="hscroll upnext" data-scroll="un">${next}</div>` : `<p class="pad muted" style="font-size:13px">No one at the door, and nothing booked in the next hour.</p>`}
  </div>`;
};
