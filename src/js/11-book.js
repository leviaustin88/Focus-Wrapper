/* ==========================================================================
   Book: tonight in one list, the waitlist inside it, the timeline, and booking
   ========================================================================== */

function resRow(r, isToday) {
  const g = guestOf(r.pid), st = resStatus(r), t = fmtT(r.at), n = now();
  const meta = [`Party of ${r.party}`, r.table ? `Table ${r.table}` : '<b>No table yet</b>'];
  if (r.occasion) meta.push(esc(r.occasion));
  let flags = '';
  if (st === 'late') flags += pill(`Late ${fmtDur((n - r.at) / MIN)}`, 'amber');
  else if (st === 'arrived') flags += pill(`Waiting ${fmtDur((n - r.arrivedAt) / MIN)}`, n - r.arrivedAt > 5 * MIN ? 'coral' : 'signal');
  else if (st === 'booked') flags += pill('Not confirmed', 'dashed');
  else if (['cancelled', 'noshow', 'finished'].includes(st)) flags += stPill(st);
  flags += guestFlags(g);
  let act = '';
  if (st === 'arrived') act = `<button class="btn sm" data-a="resSeat" data-id="${r.id}">Seat</button>`;
  else if (isToday && (st === 'late' || UPCOMING.includes(st))) act = `<button class="btn sm" data-a="resArrive" data-id="${r.id}">Check in</button>`;
  else if (st === 'booked') act = `<button class="btn sm" data-a="resConfirm" data-id="${r.id}">Confirm</button>`;
  else if (st === 'seated') act = `<button class="btn sm" data-a="resTable" data-id="${r.id}">Open</button>`;
  return `<div class="row ${['finished', 'cancelled', 'noshow'].includes(st) ? 'done' : ''}">
    <button class="row-main" data-a="resOpen" data-id="${r.id}"><span class="t">${t[0]}<small>${t[1]}</small></span>
      <span class="b"><span class="name">${gname(g)}</span><span class="meta">${meta.join(' · ')}</span><span class="flags">${flags}</span></span></button>${act}</div>`;
}
function waitRow(w) {
  const g = guestOf(w.pid), waited = (now() - w.joined) / MIN;
  return `<div class="row"><button class="row-main" data-a="wlOpen" data-id="${w.id}"><span class="t">${Math.round(waited)}<small>MIN</small></span>
    <span class="b"><span class="name">${gname(g)}</span><span class="meta">Party of ${w.party} · quoted ${w.quote} min${w.notes ? ' · ' + esc(w.notes) : ''}</span>
    <span class="flags">${waited > w.quote ? pill('Past the quote', 'amber') : ''}${w.status === 'notified' ? pill(`Texted ${fmtDur((now() - w.notified) / MIN)} ago`, 'signal') : ''}${guestFlags(g)}</span></span></button>
    <button class="btn sm" data-a="wlSeat" data-id="${w.id}">Seat</button></div>`;
}
const parties = n => n === 1 ? '1 party' : n + ' parties';
function bookList(key, isToday) {
  const list = resOn(key).sort((a, b) => a.at - b.at);
  const wait = isToday ? S.wait.filter(w => ['waiting', 'notified'].includes(w.status)).sort((a, b) => a.joined - b.joined) : [];
  if (!list.length && !wait.length) return `<div class="empty"><b>An open book</b>No reservations for this day yet.</div>`;
  const done = list.filter(r => ['finished', 'cancelled', 'noshow'].includes(r.status));
  const groups = isToday ? [
    ['At the door', list.filter(r => r.status === 'arrived'), ''],
    ['Running late', list.filter(isLate), 'amber'],
    ['Coming up', list.filter(r => UPCOMING.includes(r.status) && !isLate(r)), ''],
    ['Seated', list.filter(r => r.status === 'seated'), ''],
  ] : [['Booked', list.filter(r => UPCOMING.includes(r.status)), '']];
  const gh = (label, rows, cls) => `<div class="gh ${cls}"><span class="eyebrow">${label}</span><b>${parties(rows.length)} · ${sum(rows, r => r.party)} covers</b></div>`;
  let h = '';
  groups.forEach(([label, rows, cls], i) => {
    if (rows.length) h += gh(label, rows, cls) + rows.map(r => resRow(r, isToday)).join('');
    if (i === 0 && wait.length) h += `<div class="gh"><span class="eyebrow">Waitlist</span><b>${parties(wait.length)}</b></div>` + wait.map(waitRow).join('');
  });
  if (done.length) h += ui.showDone ? gh('Closed out', done, '') + done.map(r => resRow(r, isToday)).join('')
    : `<div style="margin-top:21px"><button class="link" data-a="showDone">${parties(done.length)} closed out</button></div>`;
  return h;
}

const TLW = 26;                                               // px per 15 minutes
function bookTimeline(dayMs, isToday) {
  const [s0, e0] = serviceSpan(dayMs), key = dayKey(dayMs), base = dayStart(dayMs) + s0 * MIN, n = now();
  const slots = Math.ceil((e0 - s0) / SERVICE.slot / 4) * 4, W = slots * TLW;
  const x = ms => (ms - base) / MIN / SERVICE.slot * TLW;
  const list = resOn(key).filter(r => !['cancelled', 'noshow'].includes(r.status));
  const blk = r => {
    const st = resStatus(r), g = guestOf(r.pid);
    const a = r.status === 'seated' || r.status === 'finished' ? (r.seatedAt || r.at) : r.at;
    const b = r.status === 'finished' ? (r.doneAt || a + r.dur * MIN) : r.status === 'seated' ? Math.max(a + r.dur * MIN, n + 10 * MIN) : a + r.dur * MIN;
    return `<button class="tl-blk ${st}" style="left:${Math.max(0, x(a)) + 1}px;width:${Math.max(21, x(b) - Math.max(0, x(a)) - 3)}px" data-a="resOpen" data-id="${r.id}" aria-label="${esc(g ? g.name : 'Guest')}, ${STATUS_LABEL[st]}, ${fmtTime(r.at)}"><span>${esc(lastName(g ? g.name : 'Guest'))} · ${r.party}</span></button>`;
  };
  const row = (lab, sub, blocks) => `<div class="tl-row"><div class="tl-lab">${lab}<small>${sub}</small></div><div class="tl-track" style="width:${W}px;background-size:${TLW * 4}px 100%">${blocks}</div></div>`;
  let h = `<div class="tl-head"><div class="tl-lab"></div><div style="display:flex;width:${W}px">${Array.from({ length: slots / 4 }, (_, i) => `<span class="tl-h" style="width:${TLW * 4}px">${fmtT(base + i * 60 * MIN).join(' ')}</span>`).join('')}</div></div>`;
  const un = list.filter(r => !r.table);
  if (un.length) h += `<div class="tl-room eyebrow">No table yet</div>` + un.map(r => row('', r.party, blk(r))).join('');
  ROOM_LIST.forEach(room => {
    h += `<div class="tl-room eyebrow">${room.name}</div>`;
    TABLE_LIST.filter(t => t.room === room.id).forEach(t => {
      let blocks = list.filter(r => r.table === t.id).map(blk).join('');
      if (isToday) S.checks.filter(c => c.table === t.id && !c.resId && dayKey(c.opened) === key).forEach(c => {
        const b = c.status === 'closed' ? c.closed : Math.max(c.opened + turnFor(c.guests) * MIN, n + 10 * MIN);
        blocks += `<button class="tl-blk walkin ${c.status === 'closed' ? 'finished' : ''}" style="left:${Math.max(0, x(c.opened)) + 1}px;width:${Math.max(21, x(b) - Math.max(0, x(c.opened)) - 3)}px" data-a="tableOpen" data-t="${t.id}"><span>Walk-in · ${c.guests}</span></button>`;
      });
      h += row(t.id, t.cap, blocks);
    });
  });
  const nowLine = isToday && n > base && n < base + slots * SERVICE.slot * MIN ? `<i class="tl-now" style="left:${44 + x(n)}px"></i>` : '';
  return `<div class="tl-wrap" data-scroll="tl"><div class="tl">${h}${nowLine}</div></div>
    <p class="small" style="margin-top:13px">Each block is a party, by family name and size. Solid is seated. Dashed is a walk-in. The line is now.</p>`;
}

/* Covers arriving per 15 minutes against the kitchen's pace. One series; over-pace bars carry their count. */
function paceChart(dayMs, isToday) {
  const open = periodList(dayMs).filter(p => p.open && seatMinutes(dayMs).some(m => m >= p.s && m < p.e)), cp = periodAt(now()), pid = (open.find(p => p.id === ui.pacePeriod) || (isToday && open.find(p => p.id === cp.id)) || open.find(p => p.id === 'dinner') || open[0] || {}).id;
  const pc = pacing(dayMs, pid), lim = S.settings.pace, n = now(), max = Math.max(lim, ...pc.map(p => p.covers)) * 1.2, sel = ui.paceSel != null ? pc[ui.paceSel] : null;
  const bars = pc.map((p, i) => {
    const over = p.covers > lim, past = isToday && p.at + 15 * MIN <= n, cur = isToday && p.at <= n && n < p.at + 15 * MIN, pct = p.covers / max * 100;
    return `<button class="pb ${over ? 'over' : ''} ${past ? 'past' : ''} ${cur ? 'cur' : ''}" data-a="paceSel" data-i="${i}" aria-pressed="${ui.paceSel === i}" title="${fmtTime(p.at)} · ${plural(p.covers, 'cover')}" aria-label="${fmtTime(p.at)}, ${plural(p.covers, 'cover')}${over ? ', over pace' : ''}${cur ? ', now' : ''}"><i style="height:${pct}%"></i>${over ? `<b style="bottom:calc(${pct}% + 3px)">${p.covers}</b>` : ''}</button>`;
  }).join('');
  return `${open.length > 1 ? `<div class="chips" style="margin:8px 0">${open.map(p => `<button class="chip" data-a="pacePeriod" data-v="${p.id}" aria-pressed="${p.id === pid}">${p.n}</button>`).join('')}</div>` : ''}<div class="pacechart" role="group" aria-label="Covers arriving per 15 minutes">
    <div class="pc-plot"><span class="pc-lim" style="bottom:${lim / max * 100}%"><em>Pace ${lim}</em></span>${bars}</div>
    <div class="pc-x">${['5 PM', '6', '7', '8', '9'].map(l => `<span>${l}</span>`).join('')}</div>
    <p class="small" style="margin-top:8px">${sel ? `<b style="color:var(--ink)">${fmtTime(sel.at)}</b> · ${plural(sel.covers, 'cover')} booked${sel.covers > lim ? ' · over pace' : ''}` : 'Covers arriving per 15 minutes. Touch a bar to read it.'} ${tag('COMMITTED')}</p></div>`;
}
const shiftNotes = () => `<div class="gh"><span class="eyebrow">Shift notes</span><button class="link plain" style="min-height:26px" data-a="noteOpen">Add</button></div>
  ${S.notes.map(x => `<div class="row"><div class="row-main" style="min-height:0"><span class="b"><span class="note">${esc(x.text)}</span><span class="meta">${esc(x.by)} · ${fmtTime(x.at)}</span></span></div><button class="ib bare" data-a="noteDone" data-id="${x.id}" aria-label="Clear this note">${I.x}</button></div>`).join('') || `<p class="small" style="margin-top:13px">Nothing for the team yet.</p>`}`;

function bookAside(isToday) {
  if (!isToday) return '';
  const n = now(), tight = overPace(n).find(p => p.at + 15 * MIN > n);
  if (tight) { const d = new Date(tight.at), h = numWord(d.getHours() % 12 || 12), m = d.getMinutes(); return `${h}${m ? ' ' + ({ 15: 'fifteen', 30: 'thirty', 45: 'forty-five' })[m] : ''} is tight`; }
  const door = S.res.filter(r => r.status === 'arrived').length;
  return door ? `${numWord(door)} at the door` : 'an easy night';
}

TABS.book = () => {
  const n = now(), tk = todayKey(), key = ui.day || tk, isToday = key === tk, today0 = dayNoon(n);
  const days = Array.from({ length: 10 }, (_, i) => today0 + i * DAY), idx = Math.max(0, days.findIndex(d => dayKey(d) === key)), dayMs = days[idx];
  const live = resOn(key).filter(r => !['cancelled', 'noshow'].includes(r.status));
  const st = shiftStats(), q2 = quoteWait(2);
  const dl = i => i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : fmtDay(days[i]).slice(0, -4);
  const figs = isToday
    ? [[st.seated, 'Seated now', 'OBSERVED'], [st.toCome, 'Covers to come', 'COMMITTED'], [q2 ? `${q2}<small>min</small>` : 'Now', 'Wait for two', q2 ? 'FORECAST' : 'OBSERVED']]
    : [[sum(live, r => r.party), 'Covers booked', 'COMMITTED'], [live.length, 'Parties', 'COMMITTED'], [live.filter(r => !r.table).length, 'No table yet', 'OBSERVED']];
  const tight = isToday ? overPace(n).filter(p => p.at + 15 * MIN > n).slice(0, 2) : overPace(dayMs).slice(0, 2);
  return page(`<div class="scroll" data-scroll="main">
    ${head(`${esc(VENUE.name)} · ${serviceLabel()}`, isToday ? 'Tonight' : fmtDay(dayMs), { aside: bookAside(isToday), sub: idx < 2 ? (([l, t]) => pill(l.replace(/ by .*/, ''), t))(preState(key)) : '' })}
    <div class="daynav"><button data-a="day" data-k="${dayKey(days[Math.max(0, idx - 1)])}" ${idx === 0 ? 'disabled aria-hidden="true"' : ''}>${idx === 0 ? '' : '‹ ' + dl(idx - 1)}</button>
      <button data-a="day" data-k="${dayKey(days[Math.min(9, idx + 1)])}" ${idx === 9 ? 'disabled' : ''}>${dl(idx + 1)} ›</button></div>
    <div class="figs">${figs.map(([v, l, t]) => `<div><b>${v}</b><span class="l">${l}</span>${tag(t)}</div>`).join('')}</div>
    ${pref('pace') === 'chart' ? paceChart(dayMs, isToday) : tight.map(p => `<div class="callout amber" style="margin-top:21px"><b>${fmtTime(p.at)} is over pace.</b> ${p.covers} covers booked. The kitchen takes ${S.settings.pace} per 15 minutes.</div>`).join('')}
    ${isToday ? shiftNotes() : ''}
    <div class="tabs" style="margin-top:34px"><button data-a="bookView" data-v="list" aria-pressed="${ui.bookView !== 'time'}">Book<span class="n">${live.length}</span></button><button data-a="bookView" data-v="time" aria-pressed="${ui.bookView === 'time'}">Timeline</button></div>
    ${ui.bookView === 'time' ? bookTimeline(dayMs, isToday) : `<div style="margin-top:21px">${bookList(key, isToday)}</div>`}
  </div>`);
};

/* ---------- new or changed reservation ---------- */
SCREENS.newres = () => {
  const nr = ui.nr, n = now(), g = nr.pid ? guestOf(nr.pid) : null;
  const days = Array.from({ length: 14 }, (_, i) => dayNoon(n) + i * DAY);
  const slots = slotInfo(nr.day, nr.party, nr.editId).filter(s => s.state !== 'past');
  const pref = [...new Set([...(nr.seating || []), ...(g ? g.seating : [])])];
  const sug = nr.at ? suggestTables(nr.party, nr.at, turnFor(nr.party), { ignoreId: nr.editId, pref }) : [];
  const best = sug.filter(x => !x.warn)[0];
  const lab = { open: 'Open', tight: 'Last table', over: 'Over pace', full: 'Full' };
  const hits = !g && nr.q.trim().length >= 2 ? findGuests(nr.q).slice(0, 4) : [];
  const ready = nr.at && (g || nr.newName.trim());
  const sec = (l, r = '') => `<div class="sec-l" style="margin-top:34px"><span class="eyebrow">${l}</span><span class="small mono">${r}</span></div>`;
  let guestBlock;
  if (g) guestBlock = `<div class="list"><div><span class="lb"><b>${gname(g)}</b><span>${g.visits ? plural(g.visits, 'visit') : 'First visit'}</span><span class="flags">${guestFlags(g)}</span></span><button class="link plain" data-a="nrClear">Change</button></div></div>`;
  else if (nr.newName) guestBlock = `<div class="list"><div><span class="lb"><b>${esc(nr.newName)}<span class="anon-tag">ANON</span></b><span>New here. Held as an anon record until they present a QUID.</span></span><button class="link plain" data-a="nrClear">Change</button></div></div>
      <input class="field" style="margin-top:8px" data-in="nrPhone" data-focus="nrPhone" placeholder="Mobile, for the confirmation text" inputmode="tel" value="${esc(nr.newPhone)}">`;
  else guestBlock = `<div class="search"><input class="field" data-in="nrQ" data-focus="nrQ" placeholder="Name, phone or QUID" value="${esc(nr.q)}" autocomplete="off"><button class="ib" data-a="quidOpen" data-mode="nr" aria-label="Enter a QUID">${I.scan}</button></div>
      <div class="list">${hits.map(x => `<button data-a="nrGuest" data-p="${x.pid}"><span class="lb"><b>${gname(x)}</b><span>${esc(x.phone)} · ${x.visits ? plural(x.visits, 'visit') : 'first visit'}</span></span></button>`).join('')}
      ${nr.q.trim().length >= 2 ? `<button data-a="nrNew"><span class="lb"><b>New guest, ${esc(nr.q.trim())}</b><span>Starts an anon record</span></span>${I.plus}</button>` : ''}</div>`;
  return page(`<div class="scroll ${nr.at ? 'sum' : ''}" data-scroll="main">
    ${head(`${esc(VENUE.name)} · ${serviceLabel()}`, nr.editId ? 'Change booking' : 'New booking', { asof: false })}
    <div class="sec-l"><span class="eyebrow">Party</span><span class="small mono">${plural(nr.party, 'guest')} · ${turnFor(nr.party)} min</span></div>
    <div class="hs" style="gap:8px" data-scroll="nrp">${Array.from({ length: 10 }, (_, i) => i + 1).map(p => `<button class="seat" style="width:50px;height:50px" data-a="nrParty" data-n="${p}" aria-pressed="${nr.party === p}">${p}</button>`).join('')}</div>
    ${sec('Date', fmtDay(nr.day))}
    <div class="hs days" data-scroll="nrd">${days.map(d => { const dt = new Date(d); return `<button class="dayb" data-a="nrDay" data-d="${d}" aria-pressed="${d === nr.day}"><small>${d === dayNoon(n) ? 'Today' : WD[dt.getDay()]}</small><b>${dt.getDate()}</b></button>`; }).join('')}</div>
    ${sec('Time', nr.at ? fmtTime(nr.at) : 'Choose a time')}
    ${slots.length ? (per => periodList(nr.day).filter(p => p.open).map(p => { const ss = slots.filter(x => { const m = minuteOf(x.at); return m >= p.s && m < p.e; }); return ss.length ? `<p class="eyebrow lh">${p.n}${p.heavy ? ' · the full brunch' : p.limited ? ' · limited, midweek' : ''}</p><div class="slots">${ss.map(s => `<button class="slot ${s.state}" data-a="nrTime" data-at="${s.at}" aria-pressed="${s.at === nr.at}" ${s.state === 'full' ? 'disabled' : ''}><b>${fmtT(s.at)[0]}</b><i>${lab[s.state]}</i></button>`).join('')}</div>` : ''; }).join(''))() + `<p class="small" style="margin-top:13px">First come, first served. Every table can be booked, in every open period.</p>` : `<p class="body2">Service has ended for this day.</p>`}
    ${sec('Guest', g ? (g.quid ? 'QUID' : 'Anon') : '')}${guestBlock}
    ${sec('Occasion')}<div class="chips">${OCCASIONS.map(o => `<button class="chip" data-a="nrOcc" data-v="${o}" aria-pressed="${nr.occasion === o}">${o}</button>`).join('')}</div>
    ${sec('Seating')}<div class="chips">${SEATING.map(([k, l]) => `<button class="chip" data-a="nrSeat" data-v="${k}" aria-pressed="${pref.includes(k)}">${l}</button>`).join('')}</div>
    ${sec('Notes')}<textarea class="field" rows="2" data-in="nrNotes" placeholder="For the floor and the kitchen">${esc(nr.notes)}</textarea>
    ${nr.at ? `${sec('Table', nr.table === 'auto' ? 'Best fit' : nr.table === 'none' ? 'Later' : 'Table ' + nr.table)}
      <div class="chips"><button class="chip" data-a="nrTable" data-t="auto" aria-pressed="${nr.table === 'auto'}">${best ? `Best fit · ${best.t.id}` : 'Best fit · none free'}</button>
        ${sug.slice(0, 5).map(x => `<button class="chip" data-a="nrTable" data-t="${x.t.id}" aria-pressed="${nr.table === x.t.id}" ${x.warn ? 'style="border-style:dashed"' : ''}>${x.t.id} · seats ${x.t.cap}</button>`).join('')}
        <button class="chip" data-a="nrTable" data-t="none" aria-pressed="${nr.table === 'none'}">Decide later</button></div>
      ${best && nr.table === 'auto' ? `<p class="small" style="margin-top:13px">${esc(best.why.join(' · '))}</p>` : ''}` : ''}
  </div>`, { back: [nr.from === 'guest' ? 'Guest' : 'Book', 'nrBack'],
    mid: `<button class="btn primary" data-a="nrSave" ${ready ? '' : 'disabled'}>${nr.editId ? 'Save' : 'Book'}${nr.at ? ` <span class="num">${fmtTime(nr.at)}</span>` : ''}</button>`,
    sum: nr.at ? `<span>${fmtDay(nr.at)} · ${plural(nr.party, 'guest')}</span><b>${nr.table === 'auto' ? (best ? 'Table ' + best.t.id : 'No table') : nr.table === 'none' ? 'Table later' : 'Table ' + nr.table}</b>` : '' });
};
