/* ==========================================================================
   Book: tonight's reservations, the waitlist, the timeline, and booking
   ========================================================================== */

function resRow(r, key, tk) {
  const g = guestOf(r.pid), st = resStatus(r), t = fmtT(r.at), isToday = key === tk;
  const sub = [];
  sub.push(r.table ? `<b>Table ${r.table}</b> · ${ROOMS[TABLES[r.table].room].short}` : `<span class="no">No table yet</span>`);
  if (r.occasion) sub.push(`<span class="gold">✦ ${esc(r.occasion)}</span>`);
  let flags = '';
  if (st === 'late') flags += `<span class="pill late">Late ${fmtDur((now() - r.at) / MIN)}</span>`;
  else if (['arrived', 'cancelled', 'noshow', 'finished'].includes(st) || !isToday) flags += pill(st);
  if (st === 'arrived') flags += `<span class="pill">Waiting ${fmtDur((now() - r.arrivedAt) / MIN)}</span>`;
  flags += guestFlags(g);
  let act = '';
  if (st === 'arrived') act = `<button class="res-act teal" data-a="resSeat" data-id="${r.id}">Seat</button>`;
  else if (st === 'late') act = `<button class="res-act go" data-a="resArrive" data-id="${r.id}">Check in</button>`;
  else if (UPCOMING.includes(st) && isToday) act = `<button class="res-act ${r.at - now() < 20 * MIN ? 'go' : ''}" data-a="resArrive" data-id="${r.id}">Check in</button>`;
  else if (st === 'booked') act = `<button class="res-act" data-a="resConfirm" data-id="${r.id}">Confirm</button>`;
  else if (st === 'seated') act = `<button class="res-act" data-a="resTable" data-id="${r.id}">Open</button>`;
  return `<div class="res ${st} ${['finished', 'cancelled', 'noshow'].includes(st) ? 'done' : ''}">
    <button class="res-main" data-a="resOpen" data-id="${r.id}">
      <span class="res-t"><b>${t[0]}</b><i>${t[1]}</i><span class="pty">${I.user}${r.party}</span></span>
      <span class="res-b">
        <span class="res-n">${gname(g)}</span>
        <span class="res-s">${sub.join(' · ')}</span>
        <span class="res-f">${flags}</span>
        ${r.notes ? `<span class="res-s note-l">${esc(r.notes)}</span>` : ''}
      </span>
    </button>${act}
  </div>`;
}

function bookList(key, tk) {
  const list = resOn(key).sort((a, b) => a.at - b.at), f = ui.resFilter;
  if (!list.length) return `<div class="empty"><b>An open book.</b>No reservations for this day yet.</div>`;
  const groups = key === tk ? [
    ['door', 'At the door', list.filter(r => r.status === 'arrived'), ''],
    ['up', 'Running late', list.filter(r => isLate(r)), 'warn'],
    ['up', 'Coming up', list.filter(r => UPCOMING.includes(r.status) && !isLate(r)), ''],
    ['seated', 'Seated', list.filter(r => r.status === 'seated'), ''],
    ['done', 'Closed out', list.filter(r => ['finished', 'cancelled', 'noshow'].includes(r.status)), ''],
  ] : [
    ['up', 'Booked', list.filter(r => UPCOMING.includes(r.status)), ''],
    ['done', 'Cancelled', list.filter(r => ['cancelled', 'noshow'].includes(r.status)), ''],
  ];
  const html = groups.filter(([k, , rows]) => rows.length && (f === 'all' || f === k)).map(([, label, rows, cls]) =>
    `<div class="sec ${cls}"><span>${label}</span><b>${plural(rows.length, 'party').replace('partys', 'parties')} · ${sum(rows, r => r.party)} covers</b></div>` + rows.map(r => resRow(r, key, tk)).join('')).join('');
  return html || `<div class="empty"><b>Nothing here.</b>No parties match this filter.</div>`;
}

function waitRow(w) {
  const g = guestOf(w.pid), waited = (now() - w.joined) / MIN, pct = Math.min(100, waited / Math.max(1, w.quote) * 100);
  return `<div class="wl ${w.status}">
    <div class="wl-top"><b>${gname(g)}</b><span class="num">${plural(w.party, 'guest')}</span><span class="num ${waited > w.quote ? 'gold' : ''}">${Math.round(waited)} / ${w.quote} min</span></div>
    ${w.notes ? `<div class="note-l" style="margin-top:4px">${esc(w.notes)}</div>` : ''}
    <div class="res-f">${w.status === 'notified' ? `<span class="pill arrived">Texted ${fmtDur((now() - w.notified) / MIN)} ago</span>` : ''}${guestFlags(g)}</div>
    <div class="bar ${waited > w.quote ? 'over' : ''}"><i style="width:${pct}%"></i></div>
    <div class="wl-act">
      <button class="btn sm" data-a="wlNotify" data-id="${w.id}">${I.bell}${w.status === 'notified' ? 'Text again' : 'Table ready'}</button>
      <button class="btn sm primary" data-a="wlSeat" data-id="${w.id}">Seat</button>
      <button class="btn sm sq quiet" style="width:40px" data-a="wlLeft" data-id="${w.id}" aria-label="Remove">${I.x}</button>
    </div>
  </div>`;
}
function bookWait() {
  const list = S.wait.filter(w => ['waiting', 'notified'].includes(w.status)).sort((a, b) => a.joined - b.joined);
  return `<div class="sec"><span>Quoted wait right now</span><b>Walk-ins</b></div>
    <div class="quotes">${[2, 4, 6].map(p => { const q = quoteWait(p); return `<div class="card"><div class="stat ${q ? '' : 'gold'}"><b>${q ? q + '<small style="font-size:11px"> min</small>' : 'Now'}</b><span>Party of ${p}</span></div></div>`; }).join('')}</div>
    <div class="sec"><span>Waiting</span><b>${plural(list.length, 'party').replace('partys', 'parties')}</b></div>
    ${list.map(waitRow).join('') || `<div class="empty"><b>No one is waiting.</b>Walk-ins you can’t seat right away land here.</div>`}`;
}

const TLW = 27;                                               // px per 15 minutes
function bookTimeline(dayMs, isToday) {
  const key = dayKey(dayMs), base = dayStart(dayMs) + SERVICE.open * MIN, n = now();
  const slots = (SERVICE.close - SERVICE.open) / SERVICE.slot, W = slots * TLW;
  const x = ms => (ms - base) / MIN / SERVICE.slot * TLW;
  const list = resOn(key).filter(r => !['cancelled', 'noshow'].includes(r.status));
  const blk = r => {
    const st = resStatus(r), g = guestOf(r.pid);
    const a = r.status === 'seated' || r.status === 'finished' ? (r.seatedAt || r.at) : r.at;
    const b = r.status === 'finished' ? (r.doneAt || a + r.dur * MIN) : r.status === 'seated' ? Math.max(a + r.dur * MIN, n + 10 * MIN) : a + r.dur * MIN;
    return `<button class="tl-blk ${st}" style="left:${Math.max(0, x(a)) + 1}px;width:${Math.max(24, x(b) - Math.max(0, x(a)) - 3)}px" data-a="resOpen" data-id="${r.id}">
      <b>${esc(lastName(g ? g.name : 'Guest'))}</b><span>${r.party} · ${fmtT(r.at)[0]}</span></button>`;
  };
  const row = (lab, sub, blocks) => `<div class="tl-row"><div class="tl-lab"><b>${lab}</b><span>${sub}</span></div><div class="tl-track" style="width:${W}px;background-size:${TLW * 4}px 100%">${blocks}</div></div>`;
  let h = `<div class="tl-head"><div class="tl-lab"></div><div class="tl-track" style="width:${W}px">${Array.from({ length: slots / 4 }, (_, i) => `<span class="tl-h" style="width:${TLW * 4}px">${fmtT(base + i * 60 * MIN).join(' ')}</span>`).join('')}</div></div>`;
  const un = list.filter(r => !r.table);
  if (un.length) h += `<div class="tl-room" style="color:var(--warn)">No table yet</div>` + un.map(r => row('—', r.party + ' top', blk(r))).join('');
  ROOM_LIST.forEach(room => {
    h += `<div class="tl-room">${room.name}</div>`;
    TABLE_LIST.filter(t => t.room === room.id).forEach(t => {
      let blocks = list.filter(r => r.table === t.id).map(blk).join('');
      if (isToday) S.checks.filter(c => c.table === t.id && !c.resId && dayKey(c.opened) === key).forEach(c => {
        const b = c.status === 'closed' ? c.closed : Math.max(c.opened + turnFor(c.guests) * MIN, n + 10 * MIN);
        blocks += `<button class="tl-blk walkin ${c.status === 'closed' ? 'finished' : ''}" style="left:${Math.max(0, x(c.opened)) + 1}px;width:${Math.max(24, x(b) - Math.max(0, x(c.opened)) - 3)}px" data-a="tableOpen" data-t="${t.id}"><b>Walk-in</b><span>${c.guests} · ${fmtT(c.opened)[0]}</span></button>`;
      });
      h += row(t.id, t.cap + ' top', blocks);
    });
  });
  const nowLine = isToday && n > base && n < base + slots * SERVICE.slot * MIN ? `<i class="tl-now" style="left:${52 + x(n)}px"></i>` : '';
  return `<div class="tl-wrap" data-scroll="tl"><div class="tl">${h}${nowLine}</div></div>
    <div class="legend"><span><i style="border-color:var(--gold)"></i>Booked</span><span><i style="background:var(--teal-2);border-color:var(--teal-2)"></i>At the door</span><span><i style="background:var(--green);border-color:var(--green)"></i>Seated</span><span><i style="background:var(--warn);border-color:var(--warn)"></i>Late</span></div>`;
}

TABS.book = () => {
  const n = now(), tk = todayKey(), key = ui.day || tk, isToday = key === tk;
  const days = Array.from({ length: 10 }, (_, i) => dayStart(n) + i * DAY);
  const dayMs = days.find(d => dayKey(d) === key) || days[0];
  const live = resOn(key).filter(r => !['cancelled', 'noshow'].includes(r.status));
  const st = shiftStats(), waitN = S.wait.filter(w => ['waiting', 'notified'].includes(w.status)).length;
  const pc = pacing(dayMs), lim = S.settings.pace, max = Math.max(lim, ...pc.map(p => p.covers)) * 1.150;
  const stats = isToday
    ? [[st.booked, 'Booked', ''], [st.seated, 'Seated now', ''], [st.toCome, 'To come', 'gold'], [waitN, 'Waiting', '']]
    : [[sum(live, r => r.party), 'Covers', 'gold'], [live.length, 'Parties', ''], [live.filter(r => !r.table).length, 'No table', ''], [live.filter(r => r.status === 'booked').length, 'Unconfirmed', '']];
  const view = ui.bookView;
  const filters = isToday ? [['all', 'All'], ['door', 'At the door'], ['up', 'Upcoming'], ['seated', 'Seated'], ['done', 'Closed']] : [['all', 'All'], ['up', 'Booked'], ['done', 'Cancelled']];
  return mainHdr(isToday ? 'Tonight' : fmtDay(dayMs), `${VENUE.name} · Dinner`) + `
  <div class="scroll" data-scroll="main" style="padding-bottom:90px">
    <div class="hscroll datestrip" data-scroll="days">${days.map(d => {
      const k = dayKey(d), dt = new Date(d), cv = sum(resOn(k).filter(r => !['cancelled', 'noshow'].includes(r.status)), r => r.party);
      return `<button class="day" data-a="day" data-k="${k}" aria-pressed="${k === key}"><span class="wd">${k === tk ? 'Today' : WD[dt.getDay()]}</span><span class="dn">${dt.getDate()}</span><span class="cv">${cv} cv</span></button>`;
    }).join('')}</div>
    <div class="card pace">
      <div class="pace-stats">${stats.map(([v, l, c]) => `<div class="stat ${c}"><b>${v}</b><span>${l}</span></div>`).join('')}</div>
      <div class="eyebrow" style="display:flex;justify-content:space-between;margin-bottom:8px"><span>Pacing · covers per 15 min</span><span style="color:var(--warn)">Limit ${lim}</span></div>
      <div class="pace-bars"><i class="lim" style="bottom:${lim / max * 100}%"></i>${pc.map(p => `<i class="pb ${p.covers > lim ? 'over' : ''} ${isToday && p.at + 15 * MIN < n ? 'past' : ''} ${isToday && p.at <= n && n < p.at + 15 * MIN ? 'cur' : ''}" style="height:${p.covers / max * 100}%" title="${fmtTime(p.at)} · ${p.covers}"></i>`).join('')}</div>
      <div class="pace-x"><span>5 PM</span><span>6</span><span>7</span><span>8</span><span>9</span><span>9:45</span></div>
    </div>
    <div class="seg">
      <button data-a="bookView" data-v="list" aria-pressed="${view === 'list'}">Book<span class="n">${live.length}</span></button>
      <button data-a="bookView" data-v="wait" aria-pressed="${view === 'wait'}">Waitlist<span class="n">${waitN}</span></button>
      <button data-a="bookView" data-v="time" aria-pressed="${view === 'time'}">Timeline</button>
    </div>
    ${view === 'list' ? `<div class="hscroll filters" data-scroll="rf">${filters.map(([k, l]) => `<button class="chip" data-a="resFilter" data-f="${k}" aria-pressed="${ui.resFilter === k}">${l}</button>`).join('')}</div>${bookList(key, tk)}`
      : view === 'wait' ? bookWait() : bookTimeline(dayMs, isToday)}
  </div>
  <button class="fab" data-a="addMenu" aria-label="Add">${I.plus}</button>`;
};

/* ---------- new or changed reservation ---------- */
SCREENS.newres = () => {
  const nr = ui.nr, n = now(), g = nr.pid ? guestOf(nr.pid) : null;
  const days = Array.from({ length: 14 }, (_, i) => dayStart(n) + i * DAY);
  const slots = slotInfo(nr.day, nr.party, nr.editId);
  const pref = [...new Set([...(nr.seating || []), ...(g ? g.seating : [])])];
  const sug = nr.at ? suggestTables(nr.party, nr.at, turnFor(nr.party), { ignoreId: nr.editId, pref }) : [];
  const best = sug.filter(x => !x.warn)[0];
  const lab = { open: 'Open', tight: 'Last table', over: 'Over pace', full: 'Full', past: 'Past' };
  const hits = !g && nr.q.trim().length >= 2 ? findGuests(nr.q).slice(0, 4) : [];
  const ready = nr.at && (g || nr.newName.trim());
  let guestBlock;
  if (g) guestBlock = `<div class="pick" aria-pressed="true">${avatar(g.name, 'sm')}<span class="pb2"><b>${gname(g)}</b><span>${g.quid ? 'QUID ' + quidShort(g.quid) : 'Provisional identity'} · ${plural(g.visits, 'visit')}</span><span class="res-f">${guestFlags(g)}</span></span><button class="btn sm quiet" data-a="nrClear">Change</button></div>`;
  else if (nr.newName) guestBlock = `<div class="pick" aria-pressed="true">${avatar(nr.newName, 'sm')}<span class="pb2"><b><span>${esc(nr.newName)}</span>${seal(null, 15)}</b><span>New guest · provisional identity until a QUID is presented</span></span><button class="btn sm quiet" data-a="nrClear">Change</button></div>
      <input class="field" data-in="nrPhone" data-focus="nrPhone" placeholder="Mobile number (for confirmation text)" inputmode="tel" value="${esc(nr.newPhone)}">`;
  else guestBlock = `<div class="searchrow" style="padding:0 0 8px"><input class="field" data-in="nrQ" data-focus="nrQ" placeholder="Name, phone or QUID" value="${esc(nr.q)}" autocomplete="off"><button class="btn sq" style="height:46px;min-height:46px;width:46px" data-a="quidOpen" data-mode="nr" aria-label="Enter QUID">${I.scan}</button></div>
      ${hits.map(x => `<button class="pick" data-a="nrGuest" data-p="${x.pid}">${avatar(x.name, 'sm')}<span class="pb2"><b>${gname(x)}</b><span>${esc(x.phone)} · ${plural(x.visits, 'visit')}</span><span class="res-f">${guestFlags(x)}</span></span></button>`).join('')}
      ${nr.q.trim().length >= 2 ? `<button class="pick" data-a="nrNew">${I.plus}<span class="pb2"><b>New guest “${esc(nr.q.trim())}”</b><span>Creates a provisional identity</span></span></button>` : ''}`;
  return `
  <header class="hdr">
    <button class="ib" data-a="nrBack" aria-label="Back">${I.back}</button>
    <div class="title"><h1>${nr.editId ? 'Change booking' : 'New reservation'}</h1><p>${VENUE.name} · ${nr.editId || 'Dinner'}</p></div>
  </header>
  <div class="scroll" data-scroll="newres" style="padding-bottom:20px">
    <div class="form-sec"><div class="eyebrow"><span>§ 01 · Party</span><span>${plural(nr.party, 'guest')} · ${turnFor(nr.party)} min</span></div>
      <div class="hscroll" data-scroll="nrp">${Array.from({ length: 10 }, (_, i) => i + 1).map(p => `<button class="seat" style="min-width:48px;height:48px" data-a="nrParty" data-n="${p}" aria-pressed="${nr.party === p}">${p}</button>`).join('')}</div></div>
    <div class="form-sec"><div class="eyebrow"><span>§ 02 · Date</span><span>${fmtDay(nr.day)}</span></div></div>
    <div class="hscroll datestrip" data-scroll="nrd" style="padding-bottom:0">${days.map(d => { const dt = new Date(d); return `<button class="day" style="height:62px" data-a="nrDay" data-d="${d}" aria-pressed="${d === nr.day}"><span class="wd">${d === dayStart(n) ? 'Today' : WD[dt.getDay()]}</span><span class="dn">${dt.getDate()}</span></button>`; }).join('')}</div>
    <div class="form-sec"><div class="eyebrow"><span>§ 03 · Time</span><span>${nr.at ? fmtTime(nr.at) : 'Choose a time'}</span></div>
      <div class="slots">${slots.map(s => `<button class="slot ${s.state}" data-a="nrTime" data-at="${s.at}" aria-pressed="${s.at === nr.at}" ${['full', 'past'].includes(s.state) ? 'disabled' : ''}><b>${fmtT(s.at)[0]}</b><i>${lab[s.state]}</i></button>`).join('')}</div></div>
    <div class="form-sec"><div class="eyebrow"><span>§ 04 · Guest</span><span>${g ? (g.quid ? 'QUID verified' : 'Provisional') : ''}</span></div>${guestBlock}</div>
    <div class="form-sec"><div class="eyebrow"><span>§ 05 · The occasion</span></div>
      <div class="chips">${OCCASIONS.map(o => `<button class="chip" data-a="nrOcc" data-v="${o}" aria-pressed="${nr.occasion === o}">${o}</button>`).join('')}</div>
      <div class="chips" style="margin-top:8px">${SEATING.map(([k, l]) => `<button class="chip" data-a="nrSeat" data-v="${k}" aria-pressed="${pref.includes(k)}">${l}</button>`).join('')}</div>
      <textarea class="field" rows="2" style="margin-top:10px" data-in="nrNotes" placeholder="Notes for the floor and the kitchen">${esc(nr.notes)}</textarea></div>
    ${nr.at ? `<div class="form-sec"><div class="eyebrow"><span>§ 06 · Table</span><span>${nr.table === 'auto' ? 'Best fit' : nr.table === 'none' ? 'Assign later' : 'Table ' + nr.table}</span></div>
      <div class="chips">
        <button class="chip" data-a="nrTable" data-t="auto" aria-pressed="${nr.table === 'auto'}">${best ? `Best fit · Table ${best.t.id}` : 'Best fit · none free'}</button>
        ${sug.slice(0, 5).map(x => `<button class="chip" data-a="nrTable" data-t="${x.t.id}" aria-pressed="${nr.table === x.t.id}" ${x.warn ? 'style="border-style:dashed"' : ''}>${x.t.id} · ${x.t.cap} top</button>`).join('')}
        <button class="chip" data-a="nrTable" data-t="none" aria-pressed="${nr.table === 'none'}">Assign later</button>
      </div>
      ${best && nr.table === 'auto' ? `<p class="muted" style="font-size:12.500px;margin:10px 2px 0">${esc(best.why.join(' · '))}</p>` : ''}</div>` : ''}
  </div>
  <div class="dock"><button class="btn primary grow big" data-a="nrSave" ${ready ? '' : 'disabled'}>${nr.editId ? 'Save change' : 'Book'}${nr.at ? ` <span class="num">${fmtDay(nr.at)} · ${fmtTime(nr.at)} · ${nr.party}</span>` : ''}</button></div>`;
};
