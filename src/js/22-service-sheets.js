/* ==========================================================================
   Sold out tonight: the list a team lead or a seat keeps, and what a server sees when a guest asks for something that is gone.
   ========================================================================== */
SHEETS.soldOut = () => { const cat = MENU.find(c => c.id === ui.sheet.cat) || MENU[0], ed = can('soldout'), n = soldOutItems().length;
  return sheetHead('Sold out tonight', ed ? 'Mark what the kitchen has run out of. Everyone sees it at once.' : 'A team lead or a manager, GM or admin seat marks an item. Everyone reads it.', n ? `${n} sold out` : 'The menu') + `
  <div class="sh-b" data-scroll="ssold"><div class="hs cats" style="margin-top:0">${MENU.map(c => `<button data-a="soldOutCat" data-c="${c.id}" aria-pressed="${c.id === cat.id}">${esc(c.n)}</button>`).join('')}</div>
    ${cat.sections.map(s => `<p class="eyebrow lh">${esc(s.n)}</p>` + s.items.map(it => { const so = isSoldOut(it.id);
      return `<div class="st"><span class="sn">${esc(it.n)}<small>${so ? `Sold out since ${fmtTime(so.at)}` : 'On the menu'}</small></span>${ed ? `<button class="btn sm" data-a="soldOutSet" data-i="${it.id}" data-v="${so ? 0 : 1}">${so ? 'Bring back' : 'Sold out'}</button>` : so ? pill('Sold out', 'coral') : ''}</div>`; }).join('')).join('')}</div><div class="sh-pad"></div>`; };

SHEETS.soldItem = () => { const sh = ui.sheet, it = ITEMS[sh.iid], ch = cur(), g0 = ch && canEdit(ch) ? seatGuest(ch, sh.seat) : null, g = g0 && participates(ch, g0) ? g0 : null, has = !!g && (g.notes || '').includes(wantedNote(sh.iid, now()));
  return sheetHead(esc(it.n), 'Sold out tonight. It cannot be added to an order.', 'The menu') + `
  <div class="sh-b"><p class="body2">${g ? `${esc(firstName(g.name))} wanted it. A line on their record means the next booking shows it.` : g0 ? 'Only the reservationist, or a guest with a QUID, is noted for next time.' : 'Nobody identified is at this seat, so there is no record to note it on.'}</p>
    ${can('soldout') ? `<div class="links"><button class="link plain" data-a="soldOutSet" data-i="${it.id}" data-v="0">It is back. Bring it back</button></div>` : ''}</div>
  <div class="sh-f">${g ? `<button class="btn primary grow" data-a="wantNext" ${has ? 'disabled' : ''}>${has ? 'Already noted' : 'Note it for next time'}</button>` : `<button class="btn grow" data-a="closeSheet">Close</button>`}</div>`; };
