/* The school: lessons from the standard in force, a quiz, a reflection, and a private certificate in three stages.
   Runs from a fresh night with nobody signed in. */
module.exports = async ({ p, ok, tap, ev, voice, as }) => {
  const openSchool = async id => { await as(id); await tap('[data-a=you]'); await tap('.sheet [data-a=schoolOpen]'); };
  const openAll = () => ev(() => { ['steps', 'preshift', 'numbers', 'why', 'quiz', 'team'].forEach(k => { ui.fold['school:' + k] = true; }); render(); });
  const readAll = async () => { while (await p.locator('[data-a=schoolRead]').count()) await p.locator('[data-a=schoolRead]').first().click(); };
  /* answer the question on screen, rightly or wrongly, by tapping one of its three choices */
  const answer = async right => {
    const v = await ev(() => { const c = S.school[S.user].quiz.cur, q = (c.qs || schoolQuiz(S.user, c.n))[c.a.length]; return { right: q.right, wrong: q.choices.find(x => x.v !== q.right).v }; });
    await tap(`[data-a=schoolAnswer][data-v="${right ? v.right : v.wrong}"]`);
  };
  /* tap targets under 44 high, and anything wider than the frame, on whatever is showing */
  const small = [], wide = [];
  const frame = async where => {
    const f = await p.evaluate(() => ({
      small: [...document.querySelectorAll('button,[role=button]')].filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(), a = getComputedStyle(e, '::after'); const ext = a.content !== 'none' && a.position === 'absolute' ? [parseFloat(a.top) || 0, parseFloat(a.left) || 0] : [0, 0]; return { a: e.dataset.a, h: r.height - 2 * Math.min(0, ext[0]) }; }).filter(x => x.h < 43.5).map(x => x.a + ':' + Math.round(x.h)),
      wide: [...document.querySelectorAll('.scroll,.sh-b')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.className + ' +' + (e.scrollWidth - e.clientWidth))
        .concat([...document.querySelectorAll('.scroll *,.sheet *')].filter(e => e.getClientRects().length && e.getBoundingClientRect().right > innerWidth + .5).slice(0, 3).map(e => e.className || e.tagName)),
    }));
    f.small.forEach(x => small.push(where + ' ' + x)); f.wide.forEach(x => wide.push(where + ' ' + x));
  };
  const frames = async who => {
    for (const [w, h] of [[390, 844], [320, 568]]) for (const look of ['day', 'pearl']) {
      await p.setViewportSize({ width: w, height: h });
      await p.evaluate(look => { S.settings.look = look; applyLook(); render(); }, look);
      await frame(`${who} ${w} ${look}`);
    }
    await p.setViewportSize({ width: 390, height: 844 });
    await ev(() => { S.settings.look = 'auto'; applyLook(); render(); });
  };

  /* an associate finds the school on their own page */
  await as('sam'); await tap('[data-a=you]');
  const you = await ev(() => document.querySelector('.sheet').innerText);
  await voice('you with the school');
  await tap('.sheet [data-a=schoolOpen]');
  ok(/School\s+Training/i.test(you) && you.includes('Courses and your certificate') && await ev(() => ui.screen === 'school' && !ui.sheet && S.user === 'sam' && levelOf('sam') === 'associate' && schoolLine('sam') === 'Training'), 'an associate opens the school from the You sheet, and starts in Training');
  ok(await ev(() => ['.k-leaf', '.k-invite', '.k-pearl', '.k-lotus'].every(s => document.querySelectorAll('.keys ' + s).length === 1) && !!document.querySelector('.keys .k-back')) && await ev(() => { const r = document.querySelector('.k-lotus').getBoundingClientRect(); return Math.round(r.width) === 55 && Math.round(innerWidth - r.right) === 21 && Math.round(innerHeight - r.bottom) === 21; }), 'the four corner keys stay in their corners on the school screen, with a way back');
  await voice('school');
  ok(await ev(() => { const c = document.querySelector('.school-cert').innerText, all = document.querySelector('#shell').innerText; return c.includes('Sam P.') && !c.includes('Patel') && c.includes('Training') && c.includes('Not started yet') && c.includes('A private certificate of this house.') && !/accredit/i.test(all); }), 'the certificate is a plain card: first name and last initial, the stage, a date line, and the line of the house');

  /* lessons are read from the standard in force */
  await openAll();
  ok(await ev(() => { const svc = svcOfRoom('dining'), L = std(svc), fold = k => document.querySelector(`[data-k="school:${k}"]`).closest('.fold'), names = [...fold('steps').querySelectorAll('.row .name')].map(e => e.innerText.trim()), drinks = fold('steps').querySelector('[data-k="s:alacarte:drinks"]').closest('.row').innerText;
    return svc === 'alacarte' && names.length === L.length + 1 && names[0] === SVC[svc].door[0] && L.every((x, i) => names[i + 1] === x.n) && drinks.includes('3 min from seating') && drinks.includes('Server owns it') && drinks.includes(L[1].tip); }), 'steps of service is one lesson per step, read from the standard the dining room runs: the name, the window, the owner, the tip');
  ok(await ev(() => { const fold = k => document.querySelector(`[data-k="school:${k}"]`).closest('.fold'), items = preItems(svcOfRoom('dining')), pre = fold('preshift'), num = fold('numbers');
    return pre.querySelectorAll('.row').length === new Set(items.map(x => x.sec)).size && items.every(x => pre.innerText.includes(x.n)) && num.querySelectorAll('.row').length === 3 && ['Prime cost', 'Waste is two costs', 'Labor per sales dollar'].every(t => num.innerText.includes(t)) && [...num.querySelectorAll('.row')].every(r => { const n = r.querySelectorAll('.meta').length; return n === 2 || n === 3; }); }), 'pre-shift is taught from the pre-shift lines of that service, and the numbers are three lessons of two or three sentences');
  await voice('school, every section open');
  const len0 = await ev(() => S.ledger.length);
  await tap('[data-a=schoolRead][data-k="s:alacarte:door"]');
  ok(await p.evaluate(n => S.ledger.length === n && S.school.sam.read['s:alacarte:door'] && document.querySelector('[data-k="school:steps"] .fh-r b').textContent === '1 of 17' && !document.querySelector('[data-k="s:alacarte:door"]'), len0), 'a lesson is marked read by the person, the header counts it, and reading is not an event');
  await ev(() => { ['preshift', 'numbers', 'why', 'quiz'].forEach(k => { ui.fold['school:' + k] = false; }); render(); });
  await readAll();
  ok(await ev(() => { const e = S.ledger[S.ledger.length - 1]; return e.event_type === 'course.completed' && e.actor_id === STAFF.sam.pid && e.payload.course === 'steps' && e.payload.service === 'alacarte' && e.payload.lessons === 17 && !JSON.stringify(e).includes('Sam') && schoolStage('sam') === 'Training'; }), 'reading every lesson of a course writes course.completed, with ids and a count and no name');

  /* the quiz is generated from the standard in force */
  ok(await ev(() => { const q = schoolQuiz('sam', 1), j = x => JSON.stringify(x);
    return q.length === 10 && q.filter(x => x.kind === 'win').length === 5 && q.every(x => x.choices.length === 3 && new Set(x.choices.map(c => c.v)).size === 3 && x.choices.filter(c => c.v === x.right).length === 1)
      && q.filter(x => x.kind === 'win').every(x => +x.right === stdWin('alacarte', x.k.split(':')[1])) && q.filter(x => x.kind === 'who').every(x => x.right === STEP[x.k.split(':')[1]].who)
      && j(q) === j(schoolQuiz('sam', 1)) && j(q) !== j(schoolQuiz('sam', 2)) && j(q) !== j(schoolQuiz('riley', 1)); }), 'the quiz is ten questions from the step windows and owners, three choices each with one right, and the same ten for the same person and attempt');
  await openAll(); await tap('[data-a=schoolQuizStart]');
  await voice('quiz question');
  const pick = await ev(() => { const q = schoolQuiz('sam', 1), i = q.findIndex(x => x.kind === 'win'); return { i, id: q[i].k.split(':')[1], right: +q[i].right }; });
  await as('noor'); await ev(() => A.proSvc({ s: 'alacarte' }));
  await tap(`[data-a=stdWin][data-b=${pick.id}][data-d="1"]`);
  ok(await p.evaluate(({ i, id, right }) => { const q = schoolQuiz('sam', 1)[i], e = S.ledger[S.ledger.length - 1]; return e.event_type === 'standard.changed' && e.payload.step === id && q.k === 'win:' + id && +q.right === right + 1 && +q.right === stdWin('alacarte', id) && q.choices.length === 3 && q.choices.filter(c => c.v === q.right).length === 1 && !q.choices.some(c => +c.v === right && right === +q.right); }, pick), 'a GM seat changes a window in PRO, and the right answer to the same question follows it');
  await openSchool('sam');
  ok(await p.evaluate(({ id, right }) => { const b = document.querySelector(`[data-a=schoolRead][data-k="s:alacarte:${id}"]`), row = b && b.closest('.row').innerText; return !!b && row.includes(`${right + 1} min from`) && /changed/i.test(row) && document.querySelector('[data-k="school:steps"] .fh-r b').textContent === '16 of 17'; }, pick), 'the lesson shows the new window, and asks to be read again');

  /* 7 of 10 does not pass. 8 does. */
  for (let i = 0; i < 10; i++) await answer(i < 7);
  await voice('quiz not passed');
  ok(await ev(() => { const q = S.school.sam.quiz; return q.last.score === 7 && q.last.miss.length === 3 && !q.passed && !q.cur && !S.ledger.some(e => e.event_type === 'quiz.passed') && schoolStage('sam') === 'Training' && document.querySelector('[data-k="school:quiz"] .fh-r b').textContent === '7 of 10' && document.querySelector('[data-a=schoolQuizStart]').innerText === 'Try again'; }), '7 of 10 does not pass, and the attempt can be taken again');
  await tap('[data-a=schoolQuizStart]');
  for (let i = 0; i < 10; i++) await answer(i >= 2);
  await voice('quiz passed');
  ok(await ev(() => { const q = S.school.sam.quiz, e = S.ledger[S.ledger.length - 1]; return q.n === 2 && q.passed.score === 8 && q.passed.n === 2 && e.event_type === 'quiz.passed' && e.actor_id === STAFF.sam.pid && e.payload.score === 8 && e.payload.of === 10 && e.payload.attempt === 2 && !document.querySelector('[data-a=schoolQuizStart]') && schoolStage('sam') === 'Training'; }), '8 of 10 passes on the second attempt, and quiz.passed carries the score');

  /* the reflection: kept on the device, read by a person, never in the ledger */
  const words = 'Marigold. Because my grandmother fed everyone.';
  await p.fill('[data-in=schoolWhy]', words);
  ok(await p.evaluate(w => S.school.sam.why.text === w && !S.school.sam.why.at && !document.querySelector('[data-a=schoolSubmit]').disabled && document.querySelector('[data-k="school:why"] .fh-r b').textContent === 'Draft' && JSON.parse(localStorage.getItem('tableside.v5')).school.sam.why.text === w, words), 'the reflection is kept on the device as it is written, and six words are enough to submit');
  await tap('[data-a=schoolSubmit]');
  await voice('reflection submitted');
  ok(await p.evaluate(w => { const e = S.ledger[S.ledger.length - 1], all = JSON.stringify(S.ledger); return e.event_type === 'reflection.submitted' && e.actor_id === STAFF.sam.pid && Object.keys(e.payload).length === 0 && !!S.school.sam.why.at && !all.includes(w) && !/marigold|grandmother/i.test(all) && document.querySelector('[data-k="school:why"]').closest('.fold').innerText.includes(w); }, words), 'submitting writes reflection.submitted with nothing in it, and the words are nowhere in the ledger');

  /* Proficient: every lesson, the quiz and the reflection */
  const before = await ev(() => schoolStage('sam') + ' ' + schoolProgress('sam').read);
  await readAll();
  ok(before === 'Training 16' && await ev(() => { const e = S.ledger[S.ledger.length - 1], c = document.querySelector('.school-cert').innerText, pr = schoolProgress('sam'); return pr.read === 26 && pr.total === 26 && schoolStage('sam') === 'Proficient' && schoolLine('sam') === 'Proficient' && e.event_type === 'certificate.issued' && e.actor_id === STAFF.sam.pid && e.payload.stage === 'Proficient' && e.payload.person === STAFF.sam.pid && !JSON.stringify(e).includes('Sam') && c.includes('Proficient') && c.includes(schoolDate(now())) && S.ledger.filter(x => x.event_type === 'course.completed').length === 3; }), 'Proficient is issued once every lesson is read, the quiz is passed and the reflection is submitted, and not before');
  await voice('school, proficient');
  await frame('sam proficient');

  /* who can sign off an observed service */
  ok(await ev(() => !document.querySelector('[data-k="school:team"]')), 'an associate has no Team section');
  await openSchool('alex'); await openAll();
  ok(await ev(() => { const n = S.ledger.length; A.schoolPerson({ id: 'sam' }); const sheet = !!ui.sheet; A.schoolSign({ id: 'sam' }); return !document.querySelector('[data-k="school:team"]') && !sheet && S.ledger.length === n && schoolStage('sam') === 'Proficient' && !can('team') && can('approve') && !S.school.sam.why.reads.length; }), 'a manager seat has no Team section, cannot read a reflection and cannot sign off');
  await openSchool('noor'); await openAll();
  await voice('school, team');
  ok(await ev(() => { const rows = [...document.querySelector('[data-k="school:team"]').closest('.fold').querySelectorAll('.row')].map(r => ({ t: r.innerText, b: r.querySelector('button') })), sam = rows.find(r => r.t.includes('Sam P.'));
    return can('team') && rows.length === 6 && rows.every(r => /^[A-Z][a-z]+ [A-Z]\./.test(r.t.trim()) && !/Patel|Haddad|Rivera/.test(r.t)) && /proficient/i.test(sam.t) && sam.b.innerText === 'Sign off' && sam.b.dataset.id === 'sam' && rows.filter(r => r.b).length === 1 && rows.filter(r => /training/i.test(r.t)).length === 5; }), 'a GM seat sees every person’s stage by first name and last initial, with Sign off only beside the one who is Proficient');
  await tap('[data-a=schoolPerson][data-id=sam]');
  await voice('sign-off sheet');
  ok(await p.evaluate(w => { const s = document.querySelector('.sheet').innerText, r = S.school.sam.why.reads; return ui.sheet.type === 'schoolPerson' && s.includes('Sam P.') && s.includes(w) && r.length === 1 && r[0].by === 'noor' && !!document.querySelector('.sheet [data-a=schoolSign]') && !JSON.stringify(S.ledger).includes(w); }, words), 'the seat reads the reflection before signing, and the read is written on the record');
  await frames('noor, sign-off sheet');
  await tap('.sheet [data-a=schoolSign]');
  ok(await ev(() => { const e = S.ledger[S.ledger.length - 1]; return schoolStage('sam') === 'Lead' && S.school.sam.cert.lead.by === 'noor' && e.event_type === 'certificate.issued' && e.actor_id === STAFF.noor.pid && e.payload.stage === 'Lead' && e.payload.person === STAFF.sam.pid && !/Sam|Noor|Patel|Haddad/.test(JSON.stringify(e)) && !ui.sheet; }), 'signing off issues Lead: the seat is the actor, the person is an id in the payload, and nobody is named');
  await tap('#toast [data-a=schoolUnsign]');
  ok(await ev(() => { const e = S.ledger[S.ledger.length - 1]; return schoolStage('sam') === 'Proficient' && e.event_type === 'event.reversed' && e.payload.event_type === 'certificate.issued'; }), 'a sign-off is undone with a reversal, never an edit');
  await tap('[data-a=schoolPerson][data-id=sam]'); await tap('.sheet [data-a=schoolSign]');
  ok(await ev(() => { const n = S.ledger.length; schoolRec('noor').cert.prof = { at: now(), ev: null }; render(); const own = !document.querySelector('[data-a=schoolPerson][data-id=noor]'); A.schoolSign({ id: 'noor' }); A.schoolSign({ id: 'riley' }); A.schoolSign({ id: 'sam' });
    return own && S.ledger.length === n && schoolStage('noor') === 'Proficient' && schoolStage('riley') === 'Training' && schoolStage('sam') === 'Lead'; }), 'nobody signs their own, Lead needs Proficient first, and a certificate is issued once');
  await ev(() => { A.schoolQuizStart(); hideToast(); });
  await frames('noor, team and a question');

  /* the person sees it */
  await openSchool('sam'); await openAll();
  ok(await ev(() => { const c = document.querySelector('.school-cert').innerText, why = document.querySelector('[data-k="school:why"]').closest('.fold').innerText; return c.includes('Sam P.') && c.includes('Lead') && c.includes(schoolDate(now())) && c.includes('signed by Noor H.') && c.includes('A private certificate of this house.') && why.includes('Noor H.') && schoolLine('sam') === 'Lead' && !/accredit/i.test(document.querySelector('#shell').innerText); }), 'the certificate reads Lead, with the date and who signed, and the writer sees who read the reflection');
  await voice('school, lead');
  await frames('sam, lead');
  ok(small.length === 0, 'tap targets under 44 high in the school: ' + [...new Set(small)].join(' · '));
  ok(wide.length === 0, 'the school fits 390 and 320 wide, in daylight and Black Pearl: ' + [...new Set(wide)].join(' · '));

  /* progress belongs to the person, not to the night */
  await p.reload();
  const kept = await p.evaluate(w => verifyChain().ok && schoolStage('sam') === 'Lead' && S.school.sam.why.text === w, words);
  await ev(() => A.resetDemoGo());
  ok(kept && await p.evaluate(w => !S.ledger.some(e => ['certificate.issued', 'quiz.passed', 'course.completed', 'reflection.submitted'].includes(e.event_type)) && schoolStage('sam') === 'Lead' && schoolLine('sam') === 'Lead' && S.school.sam.why.text === w && S.school.sam.quiz.passed.score === 8 && schoolProgress('sam').read === 25 && verifyChain().ok, words), 'a reload keeps the school, and restarting the night clears the ledger and the changed window but not what a person has earned and written');
};
