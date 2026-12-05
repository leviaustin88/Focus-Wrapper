/* ==========================================================================
   F&BI COMMAND, Labor: the people on against the people the forecast needs, the moves that close a gap,
   overtime ahead, open shifts, breaks and food handler cards, and who is trained for what. Pay is by role and
   open to every seat.
   ========================================================================== */

function moveLine(p) {
  const m = TM[p.mid];
  return `${m.name}, ${ROLES[m.role][0].toLowerCase()}: ${lcN(p.from)} to ${lcN(p.to)}, ${hm(p.start)} to ${hm(p.end)}`;
}
const mayMove = p => can('labor') && mineOutlet(p.from) && mineOutlet(p.to);
function memberRow(m, here) {
  const b = breakState(m), lo = here && m.outlet !== here ? ` · from the ${lcN(m.outlet)}` : '';
  return `<button class="st" data-a="memberOpen" data-id="${m.id}"><span class="sn">${esc(m.name)}<small>${ROLES[m.role][0]} · ${hm(m.start)} to ${hm(m.end)}${lo}</small></span>
    <span class="sr">${pill(m.prof, m.prof === 'Certified' ? 'sage' : m.prof === 'Training' ? 'amber' : '')}${b && ['overdue', 'missed'].includes(b.st) ? pill(b.st === 'missed' ? 'Break missed' : 'Break overdue', 'coral') : b && b.st === 'soon' ? pill('Break due ' + hm(b.due), 'amber') : ''}</span></button>`;
}

TABS.labor = () => {
  const b = building(), props = proposals(), moved = liveMoves(), ot = overtime(), otNow = sum(ot, otH), otLast = sum(Object.values(OT_LAST_WEEK), x => x);
  const lo = ui.laborOutlet, sc = sched(), i = slotNow();
  const onHere = TEAM.filter(m => SLOTS.some(s => onAt(m, s) && locAt(m, s, moved) === lo)).sort((a, c) => a.start - c.start || a.name.localeCompare(c.name));
  const brk = breaksOpen(), cards = cardsDue();
  return page(`<div class="scroll" data-scroll="main">
    ${head(`${fmtDay(now())} · ${people(TEAM.length)} on the schedule`, 'Labor')}
    <div class="figs money">
      <div><b>${Math.round(b.laborPctSoFar)}<small>of 100</small></b><span class="l">Labor so far, of sales</span>${tag('CALCULATED')}</div>
      <div><b>${money0(b.splh)}</b><span class="l">Sales per labor hour</span>${tag('CALCULATED')}</div>
      <div><b>${otNow}<small>hours</small></b><span class="l">Overtime ahead, ${otLast} last week</span>${tag('CALCULATED')}</div>
    </div>
    <div class="gh"><span class="eyebrow">On now</span><b>${hm(SLOTS[i])} to ${hm(SLOTS[i] + 0.5)}</b></div>
    ${OUTLET_IDS.map(o => { const on = sc.n[o][i], nd = needs()[o][i];
      return `<button class="st" data-a="laborOutlet" data-v="${o}"><span class="sn">${OUTLETS[o].n}<small>${nd == null ? (on ? `${on} on, before or after opening` : 'Closed') : `${on} on, ${nd} needed`}</small></span><span class="sr">${nd == null ? '' : on < nd ? pill('Short ' + (nd - on), 'coral') : on > nd ? pill((on - nd) + ' over', 'amber') : pill('Matched', 'sage')}</span></button>`; }).join('')}

    <div class="gh"><span class="eyebrow">Moves</span><b>${props.length ? plural(props.length, 'suggestion') : 'none needed'}</b></div>
    ${props.map(p => `<div class="row"><div class="row-main">${tcol(p.start)}<span class="b"><span class="name">${esc(moveLine(p))}</span>
      <span class="meta">The ${lcN(p.to)} is a person short then and the ${lcN(p.from)} has one to spare. Trained at both. No change to anyone’s hours.</span><span class="flags">${tag('CALCULATED')}</span></span></div>
      ${mayMove(p) ? `<button class="btn sm primary" data-a="moveApply" data-id="${p.mid}">Apply</button>` : ''}</div>`).join('')}
    ${moved.map(p => `<div class="row"><div class="row-main">${tcol(p.start)}<span class="b"><span class="name">${esc(moveLine(p))}</span><span class="meta">Moved by ${esc(STAFF[p.by].name)} at ${fmtTime(p.at)}</span><span class="flags">${pill('Applied', 'sage')}</span></span></div>
      ${can('labor') && mineOutlet(p.from) && mineOutlet(p.to) ? `<button class="btn sm" data-a="moveUndo" data-id="${p.mid}">Undo</button>` : ''}</div>`).join('')}
    ${!props.length && !moved.length ? `<p class="small" style="margin-top:8px">No outlet ahead is short where another, with someone trained for it, has a person to spare.</p>` : ''}
    ${props.some(p => !mayMove(p)) && can('labor') ? `<p class="small" style="margin-top:8px">A manager moves people between their own outlets. The director moves anyone.</p>` : ''}

    <div class="gh"><span class="eyebrow">Staff to demand</span><b>${OUTLETS[lo].n.toLowerCase()}</b></div>
    <div class="hs cats" data-scroll="lc" style="margin-top:8px">${OUTLET_IDS.map(o => `<button data-a="laborOutlet" data-v="${o}" aria-pressed="${lo === o}">${OUTLETS[o].n}</button>`).join('')}</div>
    ${staffChart(lo)}
    ${(r => r.length ? `<div class="callout amber" style="margin:8px 0 13px">${r.map(x => `Short ${x.gap === 1 ? 'one' : numWord(x.gap)} from ${hm(x.start)} to ${hm(x.end)}.`).join(' ')}</div>` : '')(shortRuns(lo))}
    ${(sp => sp.h >= 1 ? `<p class="small" style="margin:8px 0 13px">${sp.h} hours ahead are above what the forecast needs, about ${money0(r10(sp.cost))}.</p>` : '')(spare(lo))}
    ${onHere.map(m => memberRow(m, lo)).join('')}

    ${fold('ot', 'Overtime ahead', `<b>${otNow}</b><small>hours</small>`, ot.length ? ot.map(m => `<button class="st" data-a="memberOpen" data-id="${m.id}"><span class="sn">${esc(m.name)}<small>${ROLES[m.role][0]} · ${OUTLETS[m.outlet].n} · ${weekH(m)} hours this week as scheduled</small></span><span class="sr">${pill(otH(m) + ' over', otH(m) >= 4 ? 'coral' : 'amber')}</span></button>`).join('') + `<p class="small" style="margin-top:8px">Hours worked before today, today’s shift, and what is scheduled after it. Last week the building paid ${otLast} hours of overtime.</p>` : `<div class="empty"><b>Nobody passes 40 hours</b>As scheduled this week.</div>`, { sub: 'Over 40 hours this week' })}
    ${fold('open', 'Open shifts', `<b>${OPEN_SHIFTS.length}</b>`, OPEN_SHIFTS.map(os => { const t = shiftTakers(os), off = S.offers[os.id];
      return `<div class="row"><div class="row-main">${tcol(os.start + 24 * os.day)}<span class="b"><span class="name">${ROLES[os.role][0]}, ${OUTLETS[os.outlet].n}</span><span class="meta">${os.day === 0 ? 'Today' : os.day === 1 ? 'Tomorrow' : fmtDay(atH(os.start + 24 * os.day))}, ${hm(os.start)} to ${hm(os.end)}. ${t.length ? `Could take it: ${t.slice(0, 3).map(m => m.name).join(', ')}.` : 'Nobody trained here has the hours free.'}</span>
        <span class="flags">${off ? pill('Offered to ' + esc(TM[off.mid].name), 'signal') : pill('Open', 'amber')}</span></span></div>
        ${!off && t.length && can('labor') && mineOutlet(os.outlet) ? `<button class="btn sm" data-a="shiftOffer" data-id="${os.id}">Offer</button>` : ''}</div>`; }).join(''), { sub: 'Nobody holds them yet' })}
    ${fold('comp', 'Compliance', `<b>${brk.filter(([, x]) => x.st !== 'soon').length + cards.length}</b>`, `
      <div class="sec-l"><span class="eyebrow">Meal breaks</span><span class="small">by the end of the fifth hour, on six hours or more</span></div>
      ${brk.length ? brk.map(([m]) => memberRow(m)).join('') : `<p class="small">Every break due so far is on the time clock.</p>`}
      <div class="sec-l" style="margin-top:21px"><span class="eyebrow">Food handler cards</span><span class="small">due in 30 days or fewer</span></div>
      ${cards.map(m => `<button class="st" data-a="memberOpen" data-id="${m.id}"><span class="sn">${esc(m.name)}<small>${ROLES[m.role][0]} · ${OUTLETS[m.outlet].n}</small></span><span class="sr">${pill('Due in ' + m.cert + ' days', m.cert <= 14 ? 'coral' : 'amber')}</span></button>`).join('') || `<p class="small">None due.</p>`}
      ${(u => u.length ? `<div class="sec-l" style="margin-top:21px"><span class="eyebrow">Without a certified member on</span></div>${u.map(([o, h]) => `<div class="st"><span class="sn">${OUTLETS[o].n}</span><span class="sr">${h} hours ahead</span></div>`).join('')}` : '')(OUTLET_IDS.map(o => [o, uncertified(o)]).filter(([, h]) => h > 0))}`, { sub: 'Breaks, cards and certified cover' })}
    ${fold('train', 'Training coverage', `<b>${TEAM.filter(m => m.prof !== 'Training').length}</b><small>of ${TEAM.length}</small>`, training().map(r => `<div class="st"><span class="sn">${ROLES[r.role][0]}<small>${r.cert} certified · ${r.prof} proficient · ${r.tr} in training</small></span><span class="sr">${bar(r.cert + r.prof, r.n, 'sage')}${r.cert + r.prof} of ${r.n}</span></div>`).join('') + `<p class="small" style="margin-top:8px">Trained to work the role without supervision, of everyone on today.</p>`, { sub: 'Who works the role without supervision' })}
    ${fold('pay', 'Pay by role', `<b>${Object.keys(ROLES).length}</b><small>roles</small>`, Object.values(ROLES).map(([n, r]) => `<div class="st"><span class="sn">${n}</span><span class="sr">${money(r)} an hour</span></div>`).join('') + `<p class="small" style="margin-top:8px">The same for everyone in the role, and open to every seat. Overtime is paid at one and a half times.</p>`)}
  </div>`);
};

/* a team member: the safe fields only. First name and last initial, role, proficiency, availability. */
SHEETS.member = () => {
  const m = TM[ui.sheet.id], b = breakState(m), may = can('labor') && mineOutlet(m.outlet), mv = liveMoves().find(x => x.mid === m.id);
  return sheetHead(esc(m.name), `${ROLES[m.role][0]} · ${OUTLETS[m.outlet].n}`, 'Team member · today') + `<div class="sh-b">
    <div class="kv">
      ${kvf('Shift', `<span>${hm(m.start)} to ${hm(m.end)}, ${paidH(m)} paid hours</span>`)}
      ${mv ? kvf('Moved', `<span>To the ${lcN(mv.to)}, ${hm(mv.start)} to ${hm(mv.end)}</span>`) : ''}
      ${kvf('Proficiency', pill(m.prof, m.prof === 'Certified' ? 'sage' : m.prof === 'Training' ? 'amber' : ''))}
      ${kvf('Trained at', `<span>${m.quals.map(o => OUTLETS[o].n).join(', ')}</span>`)}
      ${kvf('Available', `<span>${esc(m.avail)}</span>`)}
      ${kvf('This week', `<span>${weekH(m)} hours as scheduled${otH(m) ? `, ${otH(m)} over 40` : ''}</span>`)}
      ${kvf('Meal break', b ? (b.st === 'taken' ? `<span>Taken ${fmtTime(b.at)}</span>${tag('OBSERVED')}` : b.st === 'noted' ? `<span>Missed, written down ${fmtTime(b.at)}</span>` : `<span>${b.st === 'missed' ? `Missed. It was due by ${hm(b.due)}` : b.st === 'overdue' ? `Overdue. It was due by ${hm(b.due)}` : `Due by ${hm(b.due)}`}</span>${b.st === 'later' || b.st === 'soon' ? '' : tag('NOT RECORDED')}`) : `<span class="blank">None due on a shift this short</span>`)}
      ${kvf('Handler card', `<span>Due in ${m.cert} days</span>`)}
      ${kvf('Pay', `<span>${money(rate(m))} an hour, as for every ${ROLES[m.role][0].toLowerCase()}</span>`)}
    </div>
    ${b && ['overdue', 'missed'].includes(b.st) && !may ? `<p class="small" style="margin-top:13px">The manager of the ${lcN(m.outlet)} records breaks here.</p>` : ''}
  </div><div class="sh-f">${b && b.st === 'overdue' && may ? `<button class="btn primary grow" data-a="breakRecord" data-id="${m.id}">Record the break now</button>` : ''}
    ${b && b.st === 'missed' && may ? `<button class="btn primary grow" data-a="breakMissed" data-id="${m.id}">Write it down as missed</button>` : ''}
    ${!(b && ['overdue', 'missed'].includes(b.st) && may) ? `<button class="btn grow" data-a="closeSheet">Done</button>` : ''}</div>`;
};
