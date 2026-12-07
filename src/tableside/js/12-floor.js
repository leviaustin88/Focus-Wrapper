/* ==========================================================================
   Floor: three views of the same room. Plan (a drawn room, open or with written states),
   List, and Pace (who needs what next). Each person chooses their own in settings.
   ========================================================================== */

function chairs(t, occ) {
  const n = t.cap, W = 4.6, H = 1.8, out = [];
  const one = (x, y, rot) => { const on = out.length < occ; out.push(`<rect class="ch ${on ? 'on' : ''}" x="${(x - W / 2).toFixed(1)}" y="${(y - H / 2).toFixed(1)}" width="${W}" height="${H}" rx=".9"${rot ? ` transform="rotate(${rot} ${x.toFixed(1)} ${y.toFixed(1)})"` : ''}/>`); };
  if (t.shape === 'round') {
    const off = n === 2 ? 0 : n === 4 ? 45 : -90;
    for (let i = 0; i < n; i++) { const d = off + i * 360 / n, a = d * Math.PI / 180; one(t.x + Math.cos(a) * (t.r + 2.5), t.y + Math.sin(a) * (t.r + 2.5), d + 90); }
  } else if (t.w > t.h) {
    const top = Math.floor(n / 2), bot = n - top;
    for (let i = 0; i < top; i++) one(t.x + (i + .5) * t.w / top, t.y - 2.4, 0);
    for (let i = 0; i < bot; i++) one(t.x + (i + .5) * t.w / bot, t.y + t.h + 2.4, 0);
  } else {
    const l = Math.floor(n / 2), r = n - l;
    for (let i = 0; i < l; i++) one(t.x - 2.4, t.y + (i + .5) * t.h / l, 90);
    for (let i = 0; i < r; i++) one(t.x + t.w + 2.4, t.y + (i + .5) * t.h / r, 90);
  }
  return out.join('');
}
function tableSvg(t, detail) {
  const s = tableState(t.id), n = now();
  let cls = 'open', sub = `${t.cap} seats`, occ = 0, q = false, flag = false;
  if (s.s === 'seated') {
    const mine = isMine(s.ch), g = s.ch.pid && guestOf(s.ch.pid), up = nextUp(s.ch);
    cls = (mine ? 'mine' : 'other') + (s.stage === 'paying' ? ' paying' : '');
    flag = s.stage === 'unsent' || needsYou(up);
    sub = s.stage === 'paying' ? 'Paying' : s.stage === 'unsent' ? 'Unsent' : up.kind === 'hold' ? 'Quiet' : up.tone === 'coral' ? 'Behind' : up.tone === 'amber' ? 'Due' : n - s.ch.opened < 2 * MIN ? 'New' : fmtDur((n - s.ch.opened) / MIN);
    occ = s.ch.guests; q = !!(g && g.quid);
    if (ui.mineOnly && !mine) cls += ' dim';
  } else {
    if (s.s === 'paid') { cls = 'paid'; sub = 'Paid'; occ = s.ch ? s.ch.guests : 0; }
    else if (s.s === 'dirty') { cls = 'dirty'; sub = 'Reset'; }
    else if (s.s === 'reserved') { const here = s.res.status === 'arrived'; cls = here ? 'held' : 'reserved'; sub = here ? 'Here' : fmtT(s.res.at)[0]; }
    else if (s.res) sub = fmtT(s.res.at)[0];
    if (ui.mineOnly) cls += ' dim';
  }
  const round = t.shape === 'round', cx = round ? t.x : t.x + t.w / 2, cy = round ? t.y : t.y + t.h / 2;
  const shape = round
    ? `<circle class="ring ${q ? 'q' : ''}" cx="${cx}" cy="${cy}" r="${t.r + 1.1}"/><circle class="sh" cx="${cx}" cy="${cy}" r="${t.r}"/>`
    : `<rect class="ring ${q ? 'q' : ''}" x="${t.x - 1.1}" y="${t.y - 1.1}" width="${t.w + 2.2}" height="${t.h + 2.2}" rx="3"/><rect class="sh" x="${t.x}" y="${t.y}" width="${t.w}" height="${t.h}" rx="2.2"/>`;
  const fx = round ? cx + t.r * .72 : t.x + t.w - .6, fy = round ? cy - t.r * .72 : t.y + .6;
  const hit = round ? `<circle class="hit" cx="${cx}" cy="${cy}" r="${t.r + 4.5}"/>` : `<rect class="hit" x="${t.x - 4}" y="${t.y - 4}" width="${t.w + 8}" height="${t.h + 8}"/>`;   // a larger place to tap than the table drawn
  return `<g class="tb ${cls}" data-a="tableOpen" data-t="${t.id}" role="button" tabindex="0" aria-label="Table ${t.id}, ${sub}${flag ? ', needs you' : ''}${q ? ', guest with a QUID' : ''}">${hit}${chairs(t, occ)}${shape}
    ${detail ? `<text class="tn" x="${cx}" y="${cy - 1.3}">${t.id}</text><text class="ts" x="${cx}" y="${cy + 3.5}">${sub.toUpperCase()}</text>` : `<text class="tn" x="${cx}" y="${cy + .3}">${t.id}</text>`}
    ${flag ? `<circle class="flag" cx="${fx}" cy="${fy}" r="1.5"/>` : ''}</g>`;
}
const plant = (x, y, k = 1) => `<g class="plant" transform="translate(${x} ${y}) scale(${k})">${[0, 45, 90, 135, 180, 225, 270, 315].map(a => `<path d="M0 0c-.9-1.2-.9-2.6 0-3.8.9 1.2.9 2.6 0 3.8z" transform="rotate(${a})"/>`).join('')}</g>`;
/* the room, drawn: walls, windows, the pass, the door, a few plants */
function planSvg(room, detail) {
  const [w, h] = room.vb, X = -5, Y = -3, W = w + 10, H = h + 7, B = Y + H - 1;
  const wins = ys => ys.map(([x, y]) => `<rect class="win" x="${x}" y="${y}" width="1.3" height="11" rx=".5"/>`).join('');
  const shell = `<rect class="wall" x="${X + 1}" y="${Y + 1}" width="${W - 2}" height="${H - 2}" rx="1.6"/><rect class="wall in" x="${X + 2.3}" y="${Y + 2.3}" width="${W - 4.6}" height="${H - 4.6}" rx=".8"/>
    <path class="deco" d="M45 ${B}A9 9 0 0 1 54 ${B - 9}M54 ${B}V${B - 9}"/><text class="lbl" x="49.5" y="${B - 11.5}">ENTRY</text>
    <rect class="deco" x="6" y="3" width="88" height="8" rx="2"/>`;
  const deco = room.id === 'dining'
    ? `${wins([[X + .35, 38], [X + .35, 54], [X + .35, 70], [X + .35, 86]])}<text class="lbl" x="50" y="7.2">KITCHEN</text><text class="lbl" x="13" y="33">WINDOW</text><text class="lbl" x="87.5" y="32">BOOTHS</text>
       ${plant(.5, 2.5)}${plant(99.5, 2.5)}${plant(98.5, h - 1.5)}${plant(1.5, h - 1.5)}`
    : `${wins([[X + .35, 24], [X + .35, 44], [X + .35, 64], [X + W - 1.65, 24], [X + W - 1.65, 44], [X + W - 1.65, 64]])}<text class="lbl" x="50" y="7.2">BAR</text><text class="lbl" x="50" y="98.5">GARDEN</text>
       ${[[6, 21], [94, 21], [5, 47], [95, 47], [6, 73], [94, 73], [14, 99], [86, 99], [50, 47]].map(([x, y]) => plant(x, y, .85)).join('')}`;
  return `<svg viewBox="${X} ${Y} ${W} ${H}" role="group" aria-label="${room.name} floor plan">${shell}${deco}${TABLE_LIST.filter(t => t.room === room.id).map(t => tableSvg(t, detail)).join('')}</svg>`;
}
const LEGEND = [['open', 'Open'], ['res', 'Booked soon'], ['here', 'Here'], ['mine', 'Yours'], ['other', 'Seated'], ['pay', 'Paying or paid'], ['dirty', 'Reset'], ['flag', 'Needs you']];

function floorList(room) {
  const n = now();
  return TABLE_LIST.filter(t => t.room === room.id).map(t => {
    const s = tableState(t.id); let name = 'Open', meta = `Seats ${t.cap}${t.zones.length ? ' · ' + t.zones.map(z => SEATING_NAME[z].toLowerCase()).join(', ') : ''}`, flags = '';
    if (s.s === 'seated') { const up = nextUp(s.ch); name = gname(s.ch.pid && guestOf(s.ch.pid)); meta = `${plural(s.ch.guests, 'guest')} · ${esc(firstName(STAFF[s.ch.server].name))}${isMine(s.ch) ? ' (you)' : ''} · ${fmtDur((n - s.ch.opened) / MIN)} · ${up.label.toLowerCase()}`; flags = pill(up.state, up.tone) + (s.stage === 'unsent' ? pill('Not sent', 'coral') : ''); }
    else if (s.s === 'paid') { name = gname(s.ch && s.ch.pid && guestOf(s.ch.pid)); meta = `Paid ${fmtDur((n - s.since) / MIN)} ago · still at the table`; flags = pill('Paid', 'amber'); }
    else if (s.s === 'dirty') { name = 'Needs a reset'; meta = `Left ${fmtDur((n - s.since) / MIN)} ago`; flags = pill('Reset', 'dashed'); }
    else if (s.s === 'reserved') { name = gname(guestOf(s.res.pid)); meta = `${fmtTime(s.res.at)} · party of ${s.res.party}`; flags = s.res.status === 'arrived' ? pill('At the door', 'signal') : pill('Booked soon', 'dashed'); }
    else if (s.res) meta += ` · booked ${fmtTime(s.res.at)}`;
    return `<div class="row ${ui.mineOnly && !(s.s === 'seated' && isMine(s.ch)) ? 'done' : ''}"><button class="row-main" data-a="tableOpen" data-t="${t.id}"><span class="t big">${t.id}</span>
      <span class="b"><span class="name">${name}</span><span class="meta">${meta}</span><span class="flags">${flags}</span></span></button></div>`;
  }).join('');
}

function paceRow({ t, ch, up }) {
  const g = ch && ch.pid && guestOf(ch.pid), open = ch && ch.status === 'open';
  const btn = up.act ? `<button class="btn sm" data-a="${up.act[0]}" data-id="${ch ? ch.id : ''}" data-s="${up.id || ''}" data-p="${up.pid || ''}" data-t="${t}">${up.act[1]}</button>` : '';
  return `<div class="row"><button class="row-main" data-a="${open ? 'stepsOpen' : 'tableOpen'}" data-id="${ch ? ch.id : ''}" data-t="${t}"><span class="t big">${t}</span>
    <span class="b"><span class="name">${up.label}</span><span class="meta">${g ? esc(g.name) : open ? 'Walk-in' : 'Empty table'}${up.due && !['hold'].includes(up.kind) ? ` · by ${fmtTime(up.due)}` : ''}</span>
    <span class="flags">${pill(up.state, up.tone)}</span></span></button>${btn}</div>`;
}
function paceList() {
  const all = paceRows(false), mineT = r => (r.ch && r.ch.status === 'open' ? isMine(r.ch) : TABLES[r.t].server === S.user);
  const mine = all.filter(mineT), rest = all.filter(r => !mineT(r));
  const gh = (l, rows) => { const k = rows.filter(r => needsYou(r.up)).length; return `<div class="gh"><span class="eyebrow">${l}</span><b>${k ? (k === 1 ? '1 needs you' : k + ' need you') : 'all on pace'}</b></div>`; };
  let h = '';
  if (mine.length) h += gh('Your section', mine) + mine.map(paceRow).join('');
  if (!ui.mineOnly && rest.length) h += gh(mine.length ? 'The rest of the room' : 'The room', rest) + rest.map(paceRow).join('');
  return h || `<div class="empty"><b>Nothing owed</b>No table needs anything right now.</div>`;
}

function upNext() {
  const n = now(), tk = todayKey(), items = [];
  S.res.filter(r => r.status === 'arrived').forEach(r => items.push({ k: 'arrived', r, sort: r.arrivedAt }));
  S.wait.filter(w => ['waiting', 'notified'].includes(w.status)).forEach(w => items.push({ k: 'wait', w, sort: 1e14 + w.joined }));
  S.res.filter(r => UPCOMING.includes(r.status) && dayKey(r.at) === tk && r.at - n < 60 * MIN).forEach(r => items.push({ k: 'up', r, sort: 2e14 + r.at }));
  return items.sort((a, b) => a.sort - b.sort).slice(0, 6).map(it => it.k === 'wait' ? waitRow(it.w) : resRow(it.r, true)).join('');
}

/* Two of your tables will want you at once: said calmly before it happens, with one tap to ask for a hand.
   A lead or a seat sees who asked, and can take one of the tables. */
function collideLine() {
  const c = collision(), mine = c && handoffFor(c), asks = can('handoff') ? handoffs().filter(r => r.by !== S.user) : [];
  return (c ? `<div class="callout amber" style="margin-top:13px"><b>Tables ${c.tables.join(' and ')}</b> will both need you around ${fmtTime(c.at)}. Hand one to the captain.
      <div class="links">${mine ? `<span class="small">Asked at ${fmtTime(mine.at)}. The captain sees it on the floor.</span>` : `<button class="link plain" data-a="handoffAsk">Ask the captain</button>`}</div></div>` : '')
    + asks.map(r => `<div class="callout quiet" style="margin-top:13px"><b>${esc(firstName(STAFF[r.by].name))}</b> asked for a hand: tables ${r.tables.join(' and ')} around ${fmtTime(r.when)}.
      <div class="links">${r.tables.map(t => openFor(t) ? `<button class="link plain" data-a="pickup" data-id="${openFor(t).id}">Take table ${t}</button>` : '').join('')}</div></div>`).join('');
}

TABS.floor = () => {
  const st = shiftStats(), room = ROOMS[ui.room], next = upNext(), view = ui.floorView || 'plan', detail = pref('plan') !== 'open';
  const toSeat = S.res.filter(r => r.status === 'arrived').length + S.wait.filter(w => ['waiting', 'notified'].includes(w.status)).length;
  const rooms = `<div class="chips" style="margin-top:13px">${ROOM_LIST.map(r => `<button class="chip" data-a="room" data-r="${r.id}" aria-pressed="${ui.room === r.id}">${r.name}</button>`).join('')}</div>`;
  let body;
  if (view === 'pace') body = `<div style="margin-top:21px">${paceList()}</div>`;
  else if (view === 'list') body = `${rooms}<div style="margin-top:8px">${floorList(room)}</div>`;
  else body = `${rooms}<div class="plan">${planSvg(room, detail)}</div>
    ${detail ? `<p class="small" style="margin-top:13px">Solid is yours. A violet ring is a guest with a QUID. A dot means the table needs someone.</p>`
      : `<div class="legend">${LEGEND.map(([k, l]) => `<span><i class="lg ${k}"></i>${l}</span>`).join('')}</div>`}
    <div class="links"><button class="link plain" data-a="planStyle">${detail ? 'Show numbers only' : 'Show states on tables'}</button></div>`;
  const tabs = `<div class="tabs">${[['plan', 'Plan'], ['list', 'List'], ['pace', 'Pace']].map(([k, l]) => `<button data-a="floorView" data-v="${k}" aria-pressed="${view === k}">${l}</button>`).join('')}<span class="sp"></span>
      <button data-a="mineOnly" aria-pressed="${ui.mineOnly}">${ui.mineOnly ? 'Mine only' : 'Everyone'}</button></div>`;
  const upNextH = view === 'pace' ? '' : `<div class="gh"><span class="eyebrow">Up next</span><b>within the hour</b></div>
    ${next || `<div class="empty"><b>Nothing waiting</b>No one at the door, and nothing booked in the next hour.</div>`}`;
  /* the plan keeps its own layout on a tablet or a computer: large beside the list in landscape, above it in portrait */
  const plan = view === 'plan';
  return page(`<div class="scroll" data-scroll="main"${plan ? ' data-flow="none"' : ''}>
    ${head(`${esc(VENUE.name)} · ${serviceLabel()}`, 'Floor', { aside: toSeat ? `${numWord(toSeat)} to seat` : '', sub: `<span class="asof">${st.seatsFree} of ${st.seats} seats open</span>` })}
    ${collideLine()}
    ${plan ? `<div class="floorwide"><div class="fl-plan">${tabs}${body}</div><div class="fl-next">${upNextH}</div></div>` : `${tabs}${body}${upNextH}`}
  </div>`);
};
