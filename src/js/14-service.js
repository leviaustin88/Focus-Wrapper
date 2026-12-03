/* ==========================================================================
   Service: ordering by seat, the check, all checks, and guest-facing payment
   ========================================================================== */

function guestStrip(ch, seat) {
  const sp = seat && ch.seatPid && ch.seatPid[seat], r = ch.resId && resById(ch.resId);
  const g = sp ? guestOf(sp) : ch.pid && guestOf(ch.pid);
  const others = Object.entries(ch.seatPid || {}).filter(([, pid]) => pid !== ch.pid).length;
  if (!g) return `<button class="gctx" data-a="seatGuests"><span class="avatar sm" style="width:28px;height:28px">${I.user}</span><b style="font-weight:500;color:var(--ink-2)">Walk-in</b><span class="gx muted" style="font-size:12.500px">Add a guest or QUID to bring their preferences</span>${I.chev.replace('<svg', '<svg class="chv"')}</button>`;
  return `<button class="gctx ${g.quid ? 'q' : ''}" data-a="seatGuests">${sp ? `<span class="eyebrow gold" style="flex:none">Seat ${seat}</span>` : ''}<b>${gname(g, 14)}</b>
    <span class="gx">${algChips(g.allergies)}${r && r.occasion ? `<span class="tagc vip">✦ ${esc(r.occasion)}</span>` : ''}${g.tags.includes('VIP') ? `<span class="tagc vip">VIP</span>` : ''}${others ? `<span class="tagc">+${others} known</span>` : ''}</span>
    ${I.chev.replace('<svg', '<svg class="chv"')}</button>`;
}

SCREENS.order = () => {
  const ch = cur();
  if (!ch) { ui.screen = 'main'; return SCREENS.main(); }
  const edit = canEdit(ch), tt = totals(ch), pend = pending(ch), pendTotal = sum(pend, lineTotal);
  const seats = Array.from({ length: ch.seats }, (_, i) => i + 1), used = new Set(ch.items.map(l => l.seat));
  const onSeat = seatAllergies(ch, ui.seat);
  const row = it => {
    const n = sum(ch.items.filter(l => l.iid === it.id && l.seat === ui.seat && !l.sent), l => l.qty);
    const req = it.g.filter(k => G[k].req).map(k => G[k].n.toLowerCase());
    const opt = it.g.filter(k => !G[k].req).map(k => G[k].n === 'Add' ? 'add ' + G[k].o.slice(0, 2).map(o => o[0].toLowerCase()).join(' or ') : G[k].n.toLowerCase() + ' options');
    const hit = it.al.filter(a => onSeat.includes(a));
    const desc = hit.length ? `<span class="hit">Contains ${hit.join(', ').toLowerCase()} · allergy on file</span>`
      : req.length ? `<span class="req">Choose ${[...new Set(req)].join(' + ')}</span>` : opt.length ? `<span>${(s => s[0].toUpperCase() + s.slice(1))([...new Set(opt)].join(', '))}</span>` : '';
    return `<div class="item ${edit ? '' : 'locked'} ${hit.length ? 'hit' : ''}">
      <button class="im" data-a="add" data-i="${it.id}" ${edit ? '' : 'disabled'}><span class="nm"><b>${esc(it.n)}</b>${desc}</span>${n ? `<span class="ct">×${n}</span>` : `<span class="pr">${money(it.p).slice(1)}</span>`}</button>
      <button class="io" data-a="custom" data-i="${it.id}" aria-label="Options for ${esc(it.n)}" ${edit ? '' : 'disabled'}>${I.tune}</button></div>`;
  };
  let list;
  if (ui.searching && ui.q.trim()) {
    const q = ui.q.trim().toLowerCase(), hits = Object.values(ITEMS).filter(it => it.n.toLowerCase().includes(q));
    list = hits.length ? `<div class="list-h">${plural(hits.length, 'result')}</div>` + hits.map(row).join('') : `<div class="empty"><b>Not on the menu.</b>Try another word.</div>`;
  } else {
    list = MENU.find(c => c.id === ui.cat).sections.map(s => `<div class="list-h">${esc(s.n)}</div>` + s.items.map(row).join('')).join('');
  }
  const banner = ch.status !== 'open' ? `<div class="banner amber">${I.check}<span>This check is closed.</span></div>`
    : !isMine(ch) ? `<div class="banner">${I.guests}<span><b>${esc(firstName(STAFF[ch.server].name))}’s table.</b> Pick it up to add to the order.</span><button class="btn sm" data-a="pickup">Pick up</button></div>` : '';
  const nNew = sum(pend, l => l.qty);
  const dock = pend.length
    ? `<button class="summary new" data-a="tray"><b>${plural(nNew, 'new item')} · ${money(pendTotal)}</b><span>Review before sending</span></button><button class="btn primary big" data-a="send" style="padding:0 22px">Send ${I.arrow}</button>`
    : `<button class="summary" data-a="toCheck"><b>Check · ${money(tt.total)}</b><span>${ch.items.length ? 'Everything is with the kitchen' : 'Nothing ordered yet'}</span></button><button class="btn primary big" data-a="pay" ${ch.items.length && edit ? '' : 'disabled'}>Pay ${I.arrow}</button>`;
  return `
  <header class="hdr">
    <button class="ib" data-a="toMain" aria-label="Back to the floor">${I.back}</button>
    <div class="title"><h1>Table ${ch.table}</h1><p>${plural(ch.guests, 'guest')} · #${ch.id} · ${esc(firstName(STAFF[ch.server].name))}</p></div>
    <button class="btn sm" data-a="toCheck">${I.receipt}<span class="num">${money(tt.total)}</span></button>
  </header>
  ${guestStrip(ch, ui.seat)}
  <div class="seatbar">
    <div class="hscroll" data-scroll="seats">
      <button class="seat" data-a="seat" data-s="0" aria-pressed="${ui.seat === 0}">T<small>TABLE</small>${used.has(0) ? '<i class="dot"></i>' : ''}</button>
      ${seats.map(s => `<button class="seat" data-a="seat" data-s="${s}" aria-pressed="${ui.seat === s}">${s}<small>SEAT</small>${used.has(s) ? '<i class="dot"></i>' : ''}${seatAllergies(ch, s).length ? `<i class="al">${I.warn}</i>` : ''}</button>`).join('')}
      ${edit ? `<button class="seat add" data-a="addSeat" aria-label="Add a seat">${I.plus}</button>` : ''}
    </div>
    <button class="next" data-a="nextSeat">Next ${I.chev}</button>
  </div>
  <div class="hscroll coursebar" data-scroll="course">
    <span class="eyebrow" style="margin-right:4px">Course</span>
    <button class="chip" data-a="course" data-c="auto" aria-pressed="${ui.course === 'auto'}">Auto</button>
    ${COURSES.map((c, i) => `<button class="chip" data-a="course" data-c="${i}" aria-pressed="${ui.course === i}">${c}</button>`).join('')}
  </div>
  ${ui.searching
    ? `<div class="searchrow" style="border-bottom:1px solid var(--line)"><input class="field" data-in="q" data-focus="q" placeholder="Search the menu" value="${esc(ui.q)}" autocomplete="off" enterkeyhint="search"><button class="ib" style="width:46px;height:46px" data-a="searchOff" aria-label="Close search">${I.x}</button></div>`
    : `<div class="hscroll cats" data-scroll="cats"><button class="chip ibs" data-a="searchOn" aria-label="Search the menu">${I.search}</button>${MENU.map(c => `<button class="chip" data-a="cat" data-c="${c.id}" aria-pressed="${ui.cat === c.id}">${c.n}</button>`).join('')}</div>`}
  <div class="scroll" data-scroll="list" style="padding-bottom:12px">${banner}${list}</div>
  <div class="dock">${dock}</div>`;
};

SCREENS.check = () => {
  const ch = cur();
  if (!ch) { ui.screen = 'main'; return SCREENS.main(); }
  const tt = totals(ch), edit = canEdit(ch), pend = pending(ch), byCourse = ui.checkView === 'course', groups = {};
  ch.items.forEach(l => { const k = byCourse ? l.course : l.seat; (groups[k] = groups[k] || []).push(l); });
  const lines = Object.keys(groups).map(Number).sort((a, b) => a - b).map(k => {
    const ls = groups[k].sort((a, b) => byCourse ? a.seat - b.seat : a.course - b.course);
    const who = !byCourse && k > 0 && ch.seatPid && ch.seatPid[k] ? ' · ' + firstName(guestName(ch.seatPid[k])) : '';
    return `<div class="grp"><div class="grp-h"><span>${byCourse ? COURSES[k] : seatName(k) + esc(who)}</span><span class="num">${money(sum(ls, lineTotal))}</span></div>
      ${ls.map(l => `<div class="line"><span class="sb ${l.seat === 0 ? 't' : ''}">${byCourse ? seatShort(l.seat) : COURSE_SHORT[l.course]}</span>
        <div class="ln"><b><span class="q">${l.qty}</span>${esc(l.name)}</b>${l.mods.length ? `<div class="mods">${esc(modText(l))}</div>` : ''}${l.note ? `<div class="note">“${esc(l.note)}”</div>` : ''}${l.allergens.length ? `<div class="alg-l">${I.warn} Allergy: ${esc(l.allergens.join(', '))}</div>` : ''}</div>
        <div class="lp">${money(lineTotal(l)).slice(1)}<span class="st ${l.sent ? '' : 'new'}">${l.sent ? 'Sent ' + fmtT(l.sent)[0] : 'Not sent'}</span></div></div>`).join('')}</div>`;
  }).join('');
  let banner = '';
  if (ch.status !== 'open') banner = `<div class="banner amber" style="margin-top:0">${I.check}<span><b>Closed ${fmtTime(ch.closed)}.</b> Paid ${money(tt.paid)} plus ${money(tt.tips)} gratuity.</span></div>`;
  else if (!isMine(ch)) banner = `<div class="banner" style="margin-top:0">${I.guests}<span><b>${esc(firstName(STAFF[ch.server].name))}’s check.</b> View only until you pick it up.</span><button class="btn sm" data-a="pickup">Pick up</button></div>`;
  let dock;
  if (ch.status !== 'open') dock = `<button class="btn sq" data-a="print" aria-label="Print">${I.print}</button><button class="btn grow" data-a="reopen">Reopen</button><button class="btn primary grow" data-a="toMain">Done</button>`;
  else if (!isMine(ch)) dock = `<button class="btn sq" data-a="print" aria-label="Print">${I.print}</button><button class="btn grow" data-a="toMain">${I.back}Back</button><button class="btn primary grow" data-a="pickup">Pick up table</button>`;
  else dock = `<button class="btn sq" data-a="print" aria-label="Print the check">${I.print}</button><button class="btn grow" data-a="toOrder">${I.plus}Add</button>
    ${pend.length ? `<button class="btn primary grow big" data-a="send">Send ${pend.length} ${I.arrow}</button>` : `<button class="btn primary grow big" data-a="pay" ${ch.items.length ? '' : 'disabled'}>Pay <span class="num">${money(tt.due)}</span></button>`}`;
  return `
  <header class="hdr">
    <button class="ib" data-a="${ch.status === 'open' && isMine(ch) ? 'toOrder' : 'toMain'}" aria-label="Back">${I.back}</button>
    <div class="title"><h1>Check ${ch.id}</h1><p>${esc(STAFF[ch.server].name)} · opened ${fmtTime(ch.opened)}</p></div>
    ${ch.items.some(l => l.sent) ? `<button class="btn sm" data-a="ticket" data-all="1">Ticket</button>` : ''}
  </header>
  ${guestStrip(ch)}
  <div class="infochips">
    <button class="ichip" data-a="moveOpen" ${edit ? '' : 'disabled'}>Table ${ch.table} ${edit ? I.edit : ''}</button>
    <button class="ichip" data-a="countOpen" ${edit ? '' : 'disabled'}>${plural(ch.guests, 'guest')} ${edit ? I.edit : ''}</button>
  </div>
  <div class="seg"><button data-a="checkView" data-v="course" aria-pressed="${byCourse}">By course</button><button data-a="checkView" data-v="seat" aria-pressed="${!byCourse}">By seat</button></div>
  <div class="scroll" data-scroll="check">${banner}
    ${lines || `<div class="empty"><b>The table is set.</b>Tap Add to start the order.</div>`}
    <div class="totals"><div><span>Subtotal</span><span>${money(tt.s)}</span></div><div><span>Tax</span><span>${money(tt.t)}</span></div>
      ${tt.paid ? `<div><span>Paid</span><span>−${money(tt.paid)}</span></div>` : ''}
      <div class="big"><span>${tt.paid && ch.status === 'open' ? 'Balance' : 'Total'}</span><span>${money(tt.paid && ch.status === 'open' ? tt.due : tt.total)}</span></div></div>
  </div>
  <div class="dock">${dock}</div>`;
};

TABS.checks = () => {
  const q = ui.checksQ.trim().toLowerCase();
  let list = S.checks.filter(c => ui.checksTab === 'open' ? c.status === 'open' : c.status !== 'open');
  if (ui.checksMine) list = list.filter(isMine);
  if (q) list = list.filter(c => `${c.table} ${c.id} ${STAFF[c.server].name} ${guestName(c.pid)}`.toLowerCase().includes(q));
  list.sort((a, b) => (b.closed || b.opened) - (a.closed || a.opened));
  const nOpen = S.checks.filter(c => c.status === 'open').length, open = S.checks.filter(c => c.status === 'open');
  const rows = list.map(c => {
    const tt = totals(c), g = c.pid && guestOf(c.pid), un = pending(c).length;
    return `<button class="g-row" data-a="openCheck" data-id="${c.id}"><span class="pick" style="width:auto;padding:0;border:0;background:none;margin:0"><span class="rk" style="${isMine(c) ? 'color:var(--green);border-color:rgba(123,170,82,.6)' : ''}">${c.table}</span></span>
      <span class="gb"><b>${gname(g)}</b><span>#${c.id} · ${plural(c.guests, 'guest')} · ${esc(firstName(STAFF[c.server].name))} · ${c.status === 'open' ? fmtDur((now() - c.opened) / MIN) : 'closed ' + fmtTime(c.closed)}</span></span>
      <span class="ge"><span style="color:var(--ink);font-size:13px">${money(tt.total)}</span><br><span ${un ? 'style="color:var(--warn)"' : ''}>${c.status !== 'open' ? 'Paid' : un ? 'Not sent' : c.printedAt ? 'Check down' : 'Open'}</span></span></button>`;
  }).join('');
  return mainHdr('Checks', `${nOpen} open · ${money0(sum(open, c => totals(c).total))}`) + `
  <div class="seg"><button data-a="checksTab" data-t="open" aria-pressed="${ui.checksTab === 'open'}">Open<span class="n">${nOpen}</span></button><button data-a="checksTab" data-t="closed" aria-pressed="${ui.checksTab !== 'open'}">Closed<span class="n">${S.checks.length - nOpen}</span></button></div>
  <div class="searchrow"><input class="field" data-in="checksQ" data-focus="checksQ" placeholder="Table, check, server or guest" value="${esc(ui.checksQ)}"><button class="chip" style="height:46px" data-a="checksMine" aria-pressed="${ui.checksMine}">Mine</button></div>
  <div class="scroll" data-scroll="main" style="padding-bottom:20px">${rows || `<div class="empty"><b>Nothing here.</b>${q ? 'No check matches that search.' : 'No checks yet.'}</div>`}</div>`;
};

SCREENS.pay = () => {
  const ch = cur(), P = ui.pay, tt = totals(ch);
  if (P.step === 'amount') {
    const share = Math.round(tt.due / P.split * 100) / 100;
    return `
    <header class="hdr"><button class="ib" data-a="payBack" aria-label="Back">${I.back}</button><div class="title"><h1>Payment</h1><p>Table ${ch.table} · #${ch.id}</p></div></header>
    <div class="scroll" style="padding:4px 14px 12px;display:flex;flex-direction:column;gap:10px">
      <div class="card stripe paycard"><div class="k">Balance due</div><div class="v">${money(tt.due)}</div>${tt.paid ? `<div class="k" style="margin-top:10px">${money(tt.paid)} already paid</div>` : ''}</div>
      <div class="card split"><div><b style="font-weight:600">Split evenly</b><div class="muted" style="font-size:13px;margin-top:2px">${P.split === 1 ? 'One payment' : `${P.split} ways · ${money(share)} each`}</div></div>
        <div class="stepper"><button data-a="split" data-d="-1" aria-label="Fewer">${I.minus}</button><span>${P.split}</span><button data-a="split" data-d="1" aria-label="More">${I.plus}</button></div></div>
      <div class="card" style="display:flex;gap:12px;align-items:center;color:var(--ink-2);font-size:13.500px;line-height:1.4">${I.hand}<span>The next screen is for the guest. Hand them the device for gratuity and tap to pay.</span></div>
    </div>
    <div class="dock"><button class="btn primary grow big" data-a="toGuest">Charge <span class="num">${money(share)}</span> ${I.arrow}</button></div>`;
  }
  const head = back => `<header class="hdr">${back ? `<button class="ib" data-a="payCancel" aria-label="Cancel">${I.x}</button>` : '<span style="width:44px"></span>'}<div class="title" style="text-align:center">${wordmark('sm" style="margin:0 auto;width:92px', true)}</div><span style="width:44px"></span></header>`;
  if (P.step === 'tip') return head(1) + `<div class="pay-c"><div class="eyebrow">Your total · Table ${ch.table}</div><div class="amt">${money(P.amount)}</div><h2 style="margin-top:10px">Would you like to add a gratuity?</h2>
      <div class="tipgrid">${[18, 20, 22].map(p => `<button data-a="tip" data-p="${p}"><b>${p}%</b><span>${money(P.amount * p / 100)}</span></button>`).join('')}</div>
      <button class="gbtn" data-a="tip" data-p="0">No gratuity</button></div>`;
  if (P.step === 'tap') return head(1) + `<div class="pay-c" data-a="tapCard" style="cursor:pointer"><div class="eyebrow">Total with gratuity</div><div class="amt">${money(P.amount + P.tip)}</div>
      <div class="tap">${I.wave}</div><h2>Tap, insert or swipe</h2><p>Hold your card or phone near the device.</p><p class="eyebrow" style="margin-top:14px">Prototype · tap anywhere to simulate</p></div>`;
  if (P.step === 'processing') return head(0) + `<div class="pay-c"><div class="spin"></div><h2>One moment…</h2><p>Please keep your card in place.</p></div>`;
  if (P.step === 'receipt') return head(0) + `<div class="pay-c"><div class="okc">${I.check}</div><h2 style="margin-top:6px">Approved</h2><p class="mono">${money(P.amount + P.tip)} paid</p>
      <div class="eyebrow" style="margin-top:14px">Would you like a receipt?</div>
      ${P.receiptKind ? `<input class="field" data-in="receiptTo" data-focus="receiptTo" placeholder="${P.receiptKind === 'email' ? 'Email address' : 'Mobile number'}" inputmode="${P.receiptKind === 'email' ? 'email' : 'tel'}" value="${esc(P.receiptTo || '')}">
        <button class="gbtn dark" data-a="receiptDone">Send receipt</button><button class="gbtn" data-a="receipt" data-k="">Back</button>`
      : `<button class="gbtn dark" data-a="receipt" data-k="email">Email</button><button class="gbtn" data-a="receipt" data-k="text">Text message</button><button class="gbtn" data-a="receiptDone">Printed</button><button class="gbtn" data-a="receiptDone">No receipt</button>`}</div>`;
  return `<div class="pay-c" style="padding-top:calc(var(--st) + 40px)">${wordmark('', true).replace('<svg', '<svg style="width:150px;color:#A88A4C"')}
      <h2 style="font-size:40px;margin-top:26px">Thank you.</h2><p class="it" style="font-size:19px;color:#3b3626">It was a pleasure to host you.</p><p style="margin-top:8px">Please hand this device back to your server.</p></div>
    <div class="dock" style="background:transparent;border:0"><button class="gbtn dark" style="min-height:60px" data-a="serverBack">I’m the server · continue ${I.arrow}</button></div>`;
};
