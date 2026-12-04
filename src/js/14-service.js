/* ==========================================================================
   Service: ordering by seat, the check, all checks, and guest-facing payment
   ========================================================================== */

function guestStrip(ch, seat) {
  const sp = seat && ch.seatPid && ch.seatPid[seat];
  const g = sp ? guestOf(sp) : ch.pid && guestOf(ch.pid);
  if (!g) return `<button class="strip" data-a="seatGuests"><span>Walk-in. Add a guest to bring what they shared.</span><span class="x"></span>${I.chev}</button>`;
  const st = allergyState(g);
  return `<button class="strip" data-a="seatGuests"><b>${gname(g)}</b>
    <span class="x">${st === 'some' ? algPills(g) : st === 'none' ? pill('No allergies', 'sage') : pill(st === 'unshared' ? 'Allergies not shared' : 'Allergies not asked', 'dashed')}</span>${I.chev}</button>`;
}

SCREENS.order = () => {
  const ch = cur();
  if (!ch) { ui.screen = 'main'; return SCREENS.main(); }
  const edit = canEdit(ch), tt = totals(ch), pend = pending(ch), pendTotal = sum(pend, lineTotal);
  const seats = Array.from({ length: ch.seats }, (_, i) => i + 1);
  const onSeat = seatAllergies(ch, ui.seat);
  const row = it => {
    const n = sum(ch.items.filter(l => l.iid === it.id && l.seat === ui.seat && !l.sent), l => l.qty);
    const req = it.g.filter(k => G[k].req).map(k => G[k].n.toLowerCase());
    const hit = it.al.filter(a => onSeat.includes(a)), gone = isSoldOut(it.id) || !servedNow(it), sp = specialNow(it);
    const desc = isSoldOut(it.id) ? `<span class="so">Sold out tonight</span>` : !servedNow(it) ? `<span>${servedWhen(it)}</span>` : hit.length ? `<span class="hit">Contains ${hit.join(', ').toLowerCase()} · allergy on file</span>`
      : req.length ? `<span>Choose ${[...new Set(req)].join(' and ')}</span>` : it.al.length ? `<span>Contains ${it.al.join(', ').toLowerCase()}</span>` : '';
    return `<div class="item${gone ? ' gone' : ''}">
      <button class="im" data-a="add" data-i="${it.id}" ${edit ? '' : 'disabled'}><span class="nm"><b>${esc(it.n)}</b>${desc}</span>${n ? `<span class="ct">×${n}</span>` : gone ? '' : sp ? `<span class="pr sp"><s>${money(it.p).slice(1)}</s> ${money(sp.price).slice(1)}</span>` : `<span class="pr">${money(it.p).slice(1)}</span>`}</button>
      <button class="io" data-a="custom" data-i="${it.id}" aria-label="Options for ${esc(it.n)}" ${edit && !gone ? '' : 'disabled'}>${I.tune}</button></div>`;
  };
  let list;
  if (ui.searching && ui.q.trim()) {
    const q = ui.q.trim().toLowerCase(), hits = Object.values(ITEMS).filter(it => it.n.toLowerCase().includes(q));
    list = hits.length ? hits.map(row).join('') : `<div class="empty"><b>Not on the menu</b>Try another word.</div>`;
  } else {
    list = (MENU.find(c => c.id === ui.cat) || MENU[0]).sections.map(s => `<p class="eyebrow lh">${esc(s.n)}</p>` + s.items.map(row).join('')).join('');
  }
  { const g = programNow(); if (g && !ui.searching) list = `<div class="callout quiet" style="margin:8px 0" data-program>${esc(g.n)}. Specials are priced as they are ordered.</div>` + list; }
  list += `<div class="links"><button class="link plain" data-a="soldOutOpen">${soldOutItems().length ? `Sold out tonight: ${soldOutItems().length}` : 'Sold out tonight'}</button></div>`;
  const srv = esc(firstName(STAFF[ch.server].name));
  const banner = ch.status !== 'open' ? `<div class="callout quiet" style="margin:8px 0">This check is closed.</div>`
    : !isMine(ch) ? `<div class="callout quiet" style="margin:8px 0"><b>${srv}’s table.</b> Pick it up to add to the order.</div>` : '';
  const nNew = sum(pend, l => l.qty);
  let mid, sm;
  if (ch.status === 'open' && !isMine(ch)) { mid = `<button class="btn primary" data-a="pickup">Pick up table</button>`; sm = `<span>${srv} is serving</span><button class="link" data-a="toCheck">Check <b>${money(tt.total)}</b></button>`; }
  else if (pend.length) { mid = `<button class="btn primary" data-a="send">Send ${nNew}</button>`; sm = `<span>${plural(nNew, 'new item')}, not sent</span><button class="link" data-a="tray">Review <b>${money(pendTotal)}</b></button>`; }
  else { mid = `<button class="btn primary" data-a="pay" ${ch.items.length && edit ? '' : 'disabled'}>Pay <span class="num">${money(tt.due)}</span></button>`; sm = `<span>${ch.items.length ? 'Everything is with the kitchen' : 'Nothing ordered yet'}</span><button class="link" data-a="toCheck">Check</button>`; }
  return page(`<div class="top">
      <header class="head" style="padding-bottom:13px"><p class="eyebrow">Check ${ch.id} · ${plural(ch.guests, 'guest')} · ${srv}</p><h1 class="display sm">Table ${ch.table}</h1></header>
      ${guestStrip(ch, ui.seat)}${ch.status === 'open' ? nextLine(ch) : ''}
      <div class="hs seats" data-scroll="seats">
        <button class="seat" data-a="seat" data-s="0" aria-pressed="${ui.seat === 0}" aria-label="Whole table">T</button>
        ${seats.map(s => `<button class="seat" data-a="seat" data-s="${s}" aria-pressed="${ui.seat === s}" aria-label="Seat ${s}${seatAllergies(ch, s).length ? ', allergy on file' : ''}">${s}${seatAllergies(ch, s).length ? '<i></i>' : ''}</button>`).join('')}
        ${edit ? `<button class="seat add" data-a="addSeat" aria-label="Add a seat">${I.plus}</button>` : ''}
      </div>
      ${ui.searching
        ? `<div class="search" style="margin-top:13px"><input class="field" data-in="q" data-focus="q" placeholder="Search the menu" value="${esc(ui.q)}" autocomplete="off" enterkeyhint="search"><button class="ib" data-a="searchOff" aria-label="Close search">${I.x}</button></div>`
        : `<div class="hs cats" data-scroll="cats"><button class="ic" data-a="searchOn" aria-label="Search the menu">${I.search}</button>${(per => { const now0 = c => per.open && (!c.when || c.when === 'all' || c.when.includes(per.id)); return MENU.filter(now0).concat(MENU.filter(c => !now0(c))).map(c => `<button data-a="cat" data-c="${c.id}" aria-pressed="${ui.cat === c.id}"${now0(c) ? '' : ' class="later"'}>${c.n}</button>`).join(''); })(periodNow())}</div>`}
    </div>
    <div class="scroll inner sum" data-scroll="list">${banner}${list}</div>`, { back: ['Floor', 'toMain'], mid, sum: sm });
};

SCREENS.check = () => {
  const ch = cur();
  if (!ch) { ui.screen = 'main'; return SCREENS.main(); }
  const tt = totals(ch), edit = canEdit(ch), pend = pending(ch), byCourse = ui.checkView === 'course', groups = {}, open = ch.status === 'open', mine = isMine(ch);
  ch.items.forEach(l => { const k = byCourse ? l.course : l.seat; (groups[k] = groups[k] || []).push(l); });
  const lines = Object.keys(groups).map(Number).sort((a, b) => a - b).map(k => {
    const ls = groups[k].sort((a, b) => byCourse ? a.seat - b.seat : a.course - b.course);
    const who = !byCourse && k > 0 && ch.seatPid && ch.seatPid[k] ? ' · ' + firstName(guestName(ch.seatPid[k])) : '';
    return `<div class="gh" style="margin-top:21px"><span class="eyebrow">${byCourse ? COURSES[k] : seatName(k) + esc(who)}</span><b>${money(sum(ls, lineTotal))}</b></div>
      ${ls.map(l => `<div class="line"><span class="sb">${byCourse ? seatShort(l.seat) : COURSE_SHORT[l.course]}</span>
        <div class="ln"><b><span class="q">${l.qty}</span>${esc(l.name)}</b>${l.mods.length ? `<div class="mods">${esc(modText(l))}</div>` : ''}${l.note ? `<div class="rq">${esc(l.note)}</div>` : ''}${l.allergens.length ? `<div class="alg">Allergy · ${esc(l.allergens.join(', '))}</div>` : ''}</div>
        <div class="lp">${money(lineTotal(l)).slice(1)}<small class="${l.sent ? '' : 'new'}">${l.sent ? 'Sent ' + fmtT(l.sent)[0] : 'Not sent'}</small></div></div>`).join('')}`;
  }).join('');
  const state = !open ? pill(`Closed ${fmtTime(ch.closed)}`) : pend.length ? pill(`${pend.length} not sent`, 'coral') : ch.printedAt ? pill('Check is down', 'amber') : pill('Open', 'sage');
  let mid;
  if (!open) mid = `<button class="btn primary" data-a="toMain">Done</button>`;
  else if (!mine) mid = `<button class="btn primary" data-a="pickup">Pick up table</button>`;
  else if (pend.length) mid = `<button class="btn primary" data-a="send">Send ${sum(pend, l => l.qty)}</button>`;
  else mid = `<button class="btn primary" data-a="pay" ${ch.items.length ? '' : 'disabled'}>Pay <span class="num">${money(tt.due)}</span></button>`;
  return page(`<div class="scroll" data-scroll="main">
    ${head(`Table ${ch.table} · ${plural(ch.guests, 'guest')} · ${esc(firstName(STAFF[ch.server].name))}`, `Check ${ch.id}`, { asof: false, sub: state + `<span class="asof">Opened ${fmtTime(ch.opened)}</span>` })}
    ${!open ? `<div class="callout quiet" style="margin-bottom:13px">Paid ${money(tt.paid)}, plus ${money(tt.tips)} gratuity.</div>` : !mine ? `<div class="callout quiet" style="margin-bottom:13px">View only until you pick it up.</div>` : ''}
    ${guestStrip(ch)}${open || S.linger[ch.table] ? nextLine(ch) : ''}
    <div class="links">
      ${open && mine ? `<button class="link" data-a="toOrder">Add</button>` : ''}
      ${ch.items.some(l => l.sent) ? `<button class="link" data-a="ticket" data-all="1">Ticket</button>` : ''}
      <button class="link" data-a="print">Print</button>
      ${edit ? `<button class="link" data-a="moveOpen">Move</button><button class="link" data-a="countOpen">Guests</button>` : ''}
      ${!open ? `<button class="link" data-a="reopen">Reopen</button>` : ''}
    </div>
    <div class="tabs"><button data-a="checkView" data-v="course" aria-pressed="${byCourse}">By course</button><button data-a="checkView" data-v="seat" aria-pressed="${!byCourse}">By seat</button></div>
    ${lines || `<div class="empty"><b>The table is set</b>Add the first round.</div>`}
    <div class="totals"><div><span>Subtotal</span><span>${money(tt.s)}</span></div><div><span>Tax</span><span>${money(tt.t)}</span></div>
      ${tt.paid ? `<div><span>Paid</span><span>−${money(tt.paid)}</span></div>` : ''}
      <div class="big"><span>${tt.paid && open ? 'Balance' : 'Total'}</span><span>${money(tt.paid && open ? tt.due : tt.total)}</span></div></div>
  </div>`, { back: open && mine ? ['Order', 'toOrder'] : ['Checks', 'toChecks'], mid });
};

TABS.checks = () => {
  const isOpen = ui.checksTab === 'open';
  let list = S.checks.filter(c => isOpen ? c.status === 'open' : c.status !== 'open');
  if (ui.mineOnly) list = list.filter(isMine);
  list.sort((a, b) => (b.closed || b.opened) - (a.closed || a.opened));
  const open = S.checks.filter(c => c.status === 'open'), nOpen = open.length;
  const rows = list.map(c => {
    const tt = totals(c), g = c.pid && guestOf(c.pid), un = pending(c).length;
    const st = c.status !== 'open' ? pill('Paid') : un ? pill('Not sent', 'coral') : c.printedAt ? pill('Check is down', 'amber') : '';
    return `<div class="row"><button class="row-main" data-a="openCheck" data-id="${c.id}"><span class="t big">${c.table}</span>
      <span class="b"><span class="name">${gname(g)}</span><span class="meta">${plural(c.guests, 'guest')} · ${esc(firstName(STAFF[c.server].name))}${isMine(c) ? ' (you)' : ''} · ${c.status === 'open' ? fmtDur((now() - c.opened) / MIN) : 'closed ' + fmtTime(c.closed)}</span><span class="flags">${st}</span></span>
      <span class="e"><b>${money(tt.total)}</b>${c.id}</span></button></div>`;
  }).join('');
  return page(`<div class="scroll" data-scroll="main">
    ${head(`${esc(VENUE.name)} · ${serviceLabel()}`, 'Checks', { sub: `<span class="asof">${nOpen} open · ${money0(sum(open, c => totals(c).total))}</span>` })}
    <div class="tabs"><button data-a="checksTab" data-t="open" aria-pressed="${isOpen}">Open<span class="n">${nOpen}</span></button><button data-a="checksTab" data-t="closed" aria-pressed="${!isOpen}">Closed<span class="n">${S.checks.length - nOpen}</span></button>
      <span class="sp"></span><button data-a="mineOnly" aria-pressed="${ui.mineOnly}">${ui.mineOnly ? 'Mine only' : 'Everyone'}</button></div>
    ${rows || `<div class="empty"><b>Nothing here</b>${ui.mineOnly ? 'None of these are yours.' : 'No checks yet.'}</div>`}
  </div>`);
};

SCREENS.pay = () => {
  const ch = cur(), P = ui.pay, tt = totals(ch);
  if (P.step === 'amount') {
    const share = Math.round(tt.due / P.split * 100) / 100;
    return page(`<div class="scroll" data-scroll="main">
      ${head(`Table ${ch.table} · Check ${ch.id}`, 'Payment', { asof: false })}
      <div class="totals" style="margin-top:0">${tt.paid ? `<div><span>Already paid</span><span>${money(tt.paid)}</span></div>` : ''}<div class="big" style="${tt.paid ? '' : 'border:0;margin:0;padding:0'}"><span>Balance due</span><span>${money(tt.due)}</span></div></div>
      <div class="setrow" style="margin-top:34px;border-top:1px solid var(--line)"><div><b>Split evenly</b><span>${P.split === 1 ? 'One payment' : `${P.split} ways · ${money(share)} each`}</span></div>
        <div class="stepper"><button class="ib" data-a="split" data-d="-1" aria-label="Fewer">${I.minus}</button><span>${P.split}</span><button class="ib" data-a="split" data-d="1" aria-label="More">${I.plus}</button></div></div>
      <div class="sec-l" style="margin-top:21px"><span class="eyebrow">Who is paying</span><span class="small">reservationist or QUID</span></div>
      ${(ps => ps.length ? `<div class="opts" style="grid-template-columns:1fr">${ps.map(x => `<button class="opt" data-a="payer" data-p="${x.g.pid}" aria-pressed="${P.payer === x.g.pid}">${esc(x.g.name)}<small>${x.why === 'QUID' ? 'Holds a QUID' : 'Reservationist'}</small></button>`).join('')}</div>`
        : `<p class="body2">Nobody at this table is the reservationist or holds a QUID. Name the person hosting it, or scan their QUID at the table.</p>
          <input class="field" style="margin-top:13px" data-in="payHostName" data-focus="payHostName" placeholder="First and last name" value="${esc(P.hostName || '')}" autocomplete="off">
          <div class="links" style="margin-top:8px"><button class="btn" data-a="payHost">They are hosting</button><button class="link" data-a="quidOpen" data-mode="pay">Scan a QUID</button></div>`)(payersOf(ch))}
      <p class="body2" style="margin-top:21px">The next screen is for the guest. Hand them the device for gratuity and payment.</p>
    </div>`, { back: ['Check', 'payBack'], mid: `<button class="btn primary" data-a="toGuest" ${payersOf(ch).some(x => x.g.pid === P.payer) ? '' : 'disabled'}>Charge <span class="num">${money(share)}</span></button>` });
  }
  /* guest-facing: the corner keys are put away while a guest holds the device */
  const face = (inner, cancel) => `<div class="page"><div class="guestface">${cancel ? `<button class="ib bare x" data-a="payCancel" aria-label="Cancel">${I.x}</button>` : ''}${inner}<div class="pw">${powered()}</div></div></div>`;
  const eb = `<p class="eyebrow">${esc(VENUE.name)} · Table ${ch.table}</p>`;
  if (P.step === 'tip') return face(`${eb}<div class="amt">${money(P.amount)}</div><h2>Add a gratuity</h2>
      <div class="tips">${[18, 20, 22].map(p => `<button data-a="tip" data-p="${p}"><b>${p}%</b><span>${money(P.amount * p / 100)}</span></button>`).join('')}</div>
      <button class="btn" data-a="tip" data-p="0">No gratuity</button>`, 1);
  if (P.step === 'tap') return face(`${eb}<div class="amt">${money(P.amount + P.tip)}</div>
      <button class="tap" data-a="tapCard" aria-label="Tap to pay"><i></i></button><h2>Tap, insert or swipe</h2><p>Hold your card or phone near the device.</p><p class="small" style="margin-top:13px">Prototype. Touch the pearl to simulate.</p>`, 1);
  if (P.step === 'processing') return face(`${eb}<div class="amt">${money(P.amount + P.tip)}</div><div class="tap"><i></i></div><h2>One moment</h2><p>Keep your card in place.</p>`);
  if (P.step === 'receipt') return face(`${eb}<div class="amt">${money(P.amount + P.tip)}</div><h2>Approved</h2>
      ${P.receiptKind ? `<input class="field" data-in="receiptTo" data-focus="receiptTo" placeholder="${P.receiptKind === 'email' ? 'Email address' : 'Mobile number'}" inputmode="${P.receiptKind === 'email' ? 'email' : 'tel'}" value="${esc(P.receiptTo || '')}">
        <button class="btn primary" data-a="receiptDone">Send receipt</button><button class="btn" data-a="receipt" data-k="">Back</button>`
      : `<p>Would you like a receipt</p><button class="btn" data-a="receipt" data-k="email">Email</button><button class="btn" data-a="receipt" data-k="text">Text message</button><button class="btn" data-a="receiptDone">Printed</button><button class="btn" data-a="receiptDone">No receipt</button>`}`);
  return face(`${eb}<h1 class="display" style="margin:34px 0 13px">Thank you</h1><p>Please hand this device back to your server.</p>
      <button class="btn" style="margin-top:55px" data-a="serverBack">I’m the server</button>`);
};
