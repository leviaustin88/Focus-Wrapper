/* ==========================================================================
   The school: training and a private certificate for the team.
   The curriculum is the house standard in force. Lessons and the quiz are generated from std() and preItems()
   for the service the dining room runs, so a window changed in TABLESIDE PRO changes the lesson and the right answer.

   Three stages, in the staffing pool's own words: Training, Proficient, Lead.
   - Training is where everyone starts.
   - Proficient: every lesson read, the quiz passed, the reflection submitted.
   - Lead: Proficient, plus an observed service signed off by a GM or admin seat (CAN.team). Nobody signs their own.

   A record holds ids, timestamps, a quiz score and the person's own reflection. The reflection is read by a person,
   never scored, and never written to the ledger. Events carry ids and numbers only.

   Progress belongs to the person, not to the night. It lives under S.school, keyed by staff id, and is mirrored to
   its own key on the device, so "Restart the night" and the next day's fresh book do not take it away.
   ========================================================================== */
const SCHOOL_KEY = 'tableside.school.v1', SCHOOL_Q = 10, SCHOOL_PASS = 8;
const SCHOOL_TONE = { Training: 'dashed', Proficient: '', Lead: 'sage' };
// Three numbers, each in two or three plain sentences. No house targets are stated here: the operator has not set any.
const SCHOOL_NUMBERS = [
  ['prime', 'Prime cost', ['What the house spends on food and drink, plus what it spends on its people.', 'It is the largest cost a team can steer, one shift at a time.']],
  ['waste', 'Waste is two costs', ['A plate that comes back is paid for twice: once in food, once in labor.', 'Someone cooked it, someone carried it, someone cleared it.', 'An accurate order is the least expensive fix in the house.']],
  ['labor', 'Labor per sales dollar', ['Floor labor divided by sales, written as cents of each dollar.', 'Too many people on a shift raises it. Too few costs the guest.', 'The staffing ratios are how the house holds it steady.']],
];

Object.assign(EV, {
  'course.completed': { group: 'house', carries: 'actor + payload' },
  'quiz.passed': { group: 'house', carries: 'actor + payload' },
  'reflection.submitted': { group: 'house', carries: 'actor' },
  'certificate.issued': { group: 'house', carries: 'actor + payload' },
});

/* ---------- state: S.school[staff id], created lazily ---------- */
const schoolBlank = () => ({ since: null, read: {}, done: {}, quiz: { n: 0, cur: null, last: null, passed: null }, why: { text: '', at: null, ev: null, reads: [] }, cert: {} });
function schoolAll() {
  if (!S.school) {                                        // a fresh night: bring back what each person has already done
    let kept = null; try { kept = JSON.parse(localStorage.getItem(SCHOOL_KEY)); } catch (e) {}
    const whole = r => r && typeof r === 'object' && r.read && r.done && r.quiz && r.why && Array.isArray(r.why.reads) && r.cert;
    S.school = Object.fromEntries(Object.entries(kept && typeof kept === 'object' ? kept : {}).filter(([id, r]) => STAFF[id] && whole(r)));
  }
  return S.school;
}
const schoolPeek = id => schoolAll()[id] || schoolBlank();                                   // read without writing
function schoolRec(id) { const all = schoolAll(), r = all[id] || (all[id] = schoolBlank()); if (!r.since) r.since = now(); return r; }
function schoolSave() { save(); try { localStorage.setItem(SCHOOL_KEY, JSON.stringify(S.school)); } catch (e) {} }
const schoolName = id => { const u = STAFF[id]; return u ? `${firstName(u.name)} ${lastName(u.name)[0]}.` : ''; };
const schoolDate = ms => { const d = new Date(ms); return `${d.getDate()} ${MO[d.getMonth()]} ${d.getFullYear()}`; };

/* ---------- the curriculum, read from the standard in force ---------- */
function schoolCourses() {
  const svc = svcOfRoom('dining'), T = SVC[svc] && SVC[svc].beats ? SVC[svc] : SVC.alacarte, L = std(T.id), items = preItems(T.id);
  // v is what the lesson said when it was read. A window changed since then makes the lesson unread again.
  const steps = [{ k: `s:${T.id}:door`, sec: 'At the door', n: T.door[0], lines: [`${T.door[1]} · ${T.door[2]} owns it`, T.door[3]], v: T.door[1] }]
    .concat(L.map((x, i) => ({ k: `s:${T.id}:${x.id}`, sec: 'At the table', n: x.n, lines: [`Step ${i + 1} of ${L.length} · ${stepWindow(x)} · ${x.who} owns it`, x.tip], v: x.win == null ? 'pace' : x.win })));
  const pre = [...new Set(items.map(x => x.sec))].map((sec, i) => { const lines = items.filter(x => x.sec === sec).map(x => x.n); return { k: `p:${T.id}:${i}`, n: sec, lines, v: lines.length }; });
  const num = SCHOOL_NUMBERS.map(([k, n, lines]) => ({ k: 'n:' + k, n, lines, v: 1 }));
  return [
    { id: 'steps', key: 'steps:' + T.id, svc: T.id, n: 'Steps of service', sub: `${T.n} · the standard in force`, lessons: steps },
    { id: 'preshift', key: 'preshift:' + T.id, svc: T.id, n: 'Pre-shift', sub: 'Preparation is the service', lessons: pre },
    { id: 'numbers', key: 'numbers', svc: null, n: 'The numbers', sub: 'What a shift costs, in plain words', lessons: num },
  ];
}
const schoolIsRead = (r, l) => !!r.read[l.k] && r.read[l.k].v === l.v;
function schoolProgress(id) {
  const r = schoolPeek(id), courses = schoolCourses().map(c => ({ ...c, read: c.lessons.filter(l => schoolIsRead(r, l)).length }));
  const total = sum(courses, c => c.lessons.length), read = sum(courses, c => c.read);
  return { r, courses, total, read, lessons: read === total, quiz: !!r.quiz.passed, why: !!r.why.at };
}
const schoolStage = id => { const c = schoolPeek(id).cert; return c.lead ? 'Lead' : c.prof ? 'Proficient' : 'Training'; };
function schoolLine(id) { return schoolStage(id); }                                          // read by the You sheet
/* Proficient is issued the moment the last of the three is done. It is dated, and it stands. */
function schoolCheck(id) {
  const p = schoolProgress(id);
  if (p.r.cert.prof || !(p.lessons && p.quiz && p.why)) return false;
  const pid = STAFF[id].pid;
  schoolRec(id).cert.prof = { at: now(), ev: emit('certificate.issued', { actor: pid, place: VENUE.place, payload: { stage: 'Proficient', person: pid } }) };
  return true;
}

/* ---------- the quiz: ten questions from the standard in force, the same ten for the same person and attempt ----------
   Five windows and five owners. Which steps are asked depends only on the seed. The right answer is read from std()
   when the question is shown, so it follows the standard.                                                              */
const schoolSeed = s => parseInt(sha256('school:' + s).slice(0, 8), 16);
const schoolShuffle = (arr, rng) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
function schoolQuiz(id, n) {
  const L = std(svcOfRoom('dining')).map((x, i) => ({ x, step: i + 1 })), rng = mulberry32(schoolSeed(`${id}:${n}`)), roles = [...new Set(STEPS.map(s => s.who))];
  const wins = schoolShuffle(L.filter(o => o.x.win != null), rng).slice(0, SCHOOL_Q / 2).map(o => ({ ...o, kind: 'win' }));
  const owns = schoolShuffle(L, rng).slice(0, SCHOOL_Q / 2).map(o => ({ ...o, kind: 'who' }));
  return schoolShuffle(wins.concat(owns), rng).map(({ x, step, kind }) => {
    const own = mulberry32(schoolSeed(`${id}:${n}:${kind}:${x.id}`)), w = x.win, q = { k: kind + ':' + x.id, kind, step, n: x.n };
    if (kind === 'who') return { ...q, ask: 'Who owns this step?', right: x.who, said: `The ${x.who.toLowerCase()} owns it`, choices: schoolShuffle([x.who, ...schoolShuffle(roles.filter(v => v !== x.who), own).slice(0, 2)], own).map(v => ({ v, l: v })) };
    const wrong = schoolShuffle([...new Set([w - 2, w - 1, w + 1, w + 2, w + 3, w * 2, Math.round(w / 2)])].filter(v => v > 0 && v !== w), own).slice(0, 2);
    return { ...q, ask: `How long does the house allow, from ${x.from}?`, right: String(w), said: `${plural(w, 'minute')} from ${x.from}`, choices: [w, ...wrong].sort((a, b) => a - b).map(v => ({ v: String(v), l: plural(v, 'minute') })) };
  });
}

/* ---------- the screen ---------- */
SCREENS.school = () => {
  const id = S.user, p = schoolProgress(id), r = p.r, stage = schoolStage(id), c = r.cert, qz = r.quiz, seat = can('team');
  const fr = (b, small, warn) => `<b>${b}</b><small${warn ? ' class="warn"' : ''}>${small}</small>`;
  const f = (l, v) => `<div class="f"><span class="eyebrow">${l}</span><span class="v">${v}</span></div>`;
  const lesson = l => { const read = schoolIsRead(r, l), changed = !read && !!r.read[l.k];
    return `<div class="row"><div class="row-main" style="min-height:0"><span class="b"><span class="name">${l.n}${changed ? pill('Changed', 'amber') : ''}</span>${l.lines.filter(Boolean).map(x => `<span class="meta">${x}</span>`).join('')}</span></div>
      ${read ? `<span class="e"><b>Read</b></span>` : `<button class="btn sm" data-a="schoolRead" data-k="${l.k}">${changed ? 'Read again' : 'Mark read'}</button>`}</div>`; };
  const course = (co, i) => fold('school:' + co.id, co.n, fr(`${co.read} of ${co.lessons.length}`, 'read'),
    co.lessons.map((l, j) => (l.sec && (!j || co.lessons[j - 1].sec !== l.sec) ? `<div class="sec-l"><span class="eyebrow">${l.sec}</span></div>` : '') + lesson(l)).join(''), { sub: co.sub, def: !i });

  /* why we serve: written by the person, read by a person */
  const why = r.why.at
    ? `<p class="body2 school-text" style="margin-top:8px">${esc(r.why.text)}</p>
      <div class="kv">${f('Submitted', `${fmtTime(r.why.at)} · ${schoolDate(r.why.at)}`)}${f('Read by', r.why.reads.length ? r.why.reads.map(x => `<span>${esc(schoolName(x.by))} · ${schoolDate(x.at)}</span>`).join('') : `<span class="blank">Not read yet</span>`)}</div>
      ${c.prof ? `<p class="small" style="margin-top:8px">It stands with your certificate.</p>` : `<div class="links"><button class="link plain" data-a="schoolReopen">Write it again</button></div>`}`
    : `<div class="rule"><b>Watch</b>Bittersweet. The Bear. The Menu.</div>
      <div class="rule"><b>Then write</b>Why you do this work. Introspective, in your own words, what it means to you.</div>
      <div class="rule"><b>Who reads it</b>A person: a GM or admin seat. It is never scored by length, and it never goes into the ledger.</div>
      <textarea class="field" rows="7" style="margin-top:13px" data-in="schoolWhy" data-focus="schoolWhy" placeholder="Why I do this work" aria-label="Your reflection">${esc(r.why.text)}</textarea>
      <div class="links" style="margin-top:8px"><button class="btn" data-a="schoolSubmit" ${r.why.text.trim() ? '' : 'disabled'}>Submit</button><span class="small">Kept on this device as you write.</span></div>`;
  const whyHead = r.why.at ? fr('Submitted', schoolDate(r.why.at)) : r.why.text.trim() ? fr('Draft', 'on this device') : fr('Not written', 'one reflection');

  /* the quiz: one question at a time, then the result */
  let quiz, quizHead;
  if (qz.cur) { const qs = qz.cur.qs || schoolQuiz(id, qz.cur.n), q = qs[qz.cur.a.length];
    quizHead = fr(`${qz.cur.a.length} of ${qs.length}`, 'answered');
    quiz = `<p class="eyebrow" style="letter-spacing:.3em;margin-top:8px">Question ${qz.cur.a.length + 1} of ${qs.length} · step ${q.step}</p>
      <p class="title" style="margin-top:8px">${q.n}</p><p class="body2" style="margin-top:5px">${q.ask}</p>
      <div class="opts" style="grid-template-columns:1fr;margin-top:13px">${q.choices.map(ch => `<button class="opt" data-a="schoolAnswer" data-v="${ch.v}">${ch.l}</button>`).join('')}</div>`; }
  else if (qz.last) { const L = qz.last, pass = L.score >= SCHOOL_PASS;
    quizHead = qz.passed ? fr(`${qz.passed.score} of ${SCHOOL_Q}`, 'passed') : fr(`${L.score} of ${SCHOOL_Q}`, `pass mark ${SCHOOL_PASS}`, 1);
    quiz = `<div class="figs"><div><b>${L.score}<small>of ${SCHOOL_Q}</small></b><span class="l">${pass ? 'Passed' : 'Not passed yet'} · attempt ${L.n} · ${schoolDate(L.at)}</span></div></div>
      ${L.miss.length ? `<div class="sec-l"><span class="eyebrow">Worth another look</span><span class="small">${plural(L.miss.length, 'answer')}</span></div>` + L.miss.map(m => stRow(m.n, `Step ${m.step} · you said ${m.said.toLowerCase()}`, m.right)).join('') : `<p class="small" style="margin-top:13px">Every answer matched the standard.</p>`}
      ${qz.passed ? '' : `<div class="links" style="margin-top:13px"><button class="btn" data-a="schoolQuizStart">Try again</button><span class="small">A new set of ten.</span></div>`}`; }
  else { quizHead = fr('Not taken', `pass mark ${SCHOOL_PASS} of ${SCHOOL_Q}`);
    quiz = `<div class="rule"><b>Ten questions</b>Five windows and five owners, drawn from the standard in force. Three choices each.</div>
      <div class="rule"><b>The pass mark is ${SCHOOL_PASS} of ${SCHOOL_Q}</b>An attempt that falls short can be taken again, with a new set of ten.</div>
      <div class="links" style="margin-top:13px"><button class="btn" data-a="schoolQuizStart">Start the quiz</button></div>`; }

  /* the team, for the seats that sign off an observed service */
  let team = '';
  if (seat) { const rows = Object.keys(STAFF).map(sid => ({ sid, st: schoolStage(sid), pr: schoolProgress(sid) })), ready = rows.filter(x => x.st === 'Proficient' && x.sid !== id).length;
    team = fold('school:team', 'Team', fr(plural(rows.length, 'person').replace('persons', 'people'), ready ? `${ready} ready to sign off` : 'none ready to sign off'), rows.map(({ sid, st, pr }) => { const q = pr.r.quiz;
      return `<div class="row"><div class="row-main" style="min-height:0"><span class="b"><span class="name">${esc(schoolName(sid))}${sid === id ? pill('You') : ''}${pill(st, SCHOOL_TONE[st])}</span>
        <span class="meta">${esc(STAFF[sid].role)}</span><span class="meta">${pr.read} of ${pr.total} lessons · ${q.passed ? `quiz passed, ${q.passed.score} of ${SCHOOL_Q}` : q.last ? `quiz ${q.last.score} of ${SCHOOL_Q}, not passed` : 'quiz not taken'} · reflection ${pr.why ? 'submitted' : 'not submitted'}</span></span></div>
        ${sid === id ? '' : st === 'Proficient' ? `<button class="btn sm primary" data-a="schoolPerson" data-id="${sid}">Sign off</button>` : pr.why ? `<button class="btn sm" data-a="schoolPerson" data-id="${sid}">Read</button>` : ''}</div>`; }).join('') +
      `<p class="small" style="margin-top:13px">Lead is signed by a GM or admin seat who observed a full service. Another seat signs yours.</p>`, { sub: 'Stages, and who is ready for Lead' }); }

  const T = SVC[p.courses[0].svc];
  return page(`<div class="scroll" data-scroll="main">
    ${head(`${esc(VENUE.name)} · training and certificate`, 'The school', { asof: false, sub: pill(stage, SCHOOL_TONE[stage]) + `<span class="asof">${T.n}</span>` })}
    <p class="note">We hire people who love delighting people.</p>
    <div class="school-cert"><p class="eyebrow">${esc(VENUE.name)}</p><p class="school-name">${esc(schoolName(id))}</p><p class="title">${stage}</p>
      <p class="small mono">${c.lead ? schoolDate(c.lead.at) : c.prof ? schoolDate(c.prof.at) : r.since ? `Since ${schoolDate(r.since)}` : `<span class="blank">Not started yet</span>`}</p>
      ${c.lead ? `<p class="small">Observed service signed by ${esc(schoolName(c.lead.by))}</p>` : ''}<p class="note">A private certificate of this house.</p></div>
    <div class="gh"><span class="eyebrow">${stage === 'Lead' ? 'Your record' : stage === 'Proficient' ? 'To Lead' : 'To Proficient'}</span><b>${stage === 'Training' ? `${[p.lessons, p.quiz, p.why].filter(Boolean).length} of 3 done` : stage === 'Proficient' ? 'one observed service' : 'complete'}</b></div>
    <div class="kv">${f('Lessons', `${p.read} of ${p.total} read`)}${f('Quiz', qz.passed ? `Passed · ${qz.passed.score} of ${SCHOOL_Q}` : `<span class="blank">Not passed yet</span>`)}${f('Reflection', r.why.at ? 'Submitted' : `<span class="blank">Not submitted</span>`)}
      ${f('Observed', c.lead ? `Signed by ${esc(schoolName(c.lead.by))} · ${schoolDate(c.lead.at)}` : `<span class="blank">${c.prof ? 'Not signed yet' : 'After Proficient'}</span>`)}</div>
    <div class="gh"><span class="eyebrow">Courses</span><b>${p.read} of ${p.total} lessons read</b></div>
    <div>${p.courses.map(course).join('')}${fold('school:why', 'Why we serve', whyHead, why, { sub: 'A reflection, in your own words' })}${fold('school:quiz', 'The quiz', quizHead, quiz, { sub: 'From the standard in force' })}${team}</div>
    <p class="small" style="margin-top:13px">The lessons are read from the standard set in TABLESIDE PRO. When a seat changes a window, the lesson and the quiz change with it.</p>
    <div class="foot"><p class="note">A new generation of chefs. Chefs who love to code.</p><p class="eyebrow">${APP} school</p></div>
  </div>`, { back: ['Back', 'schoolBack'] });
};

/* one person's record, for the seat who signs. Opening it is how a reflection gets read by a person. */
SHEETS.schoolPerson = () => { const id = ui.sheet.id;
  if (!can('team') || !STAFF[id]) return sheetHead('School', 'A GM or admin seat reads the team’s records.') + `<div class="sh-pad"></div>`;
  const pr = schoolProgress(id), r = pr.r, st = schoolStage(id), q = r.quiz, own = id === S.user;
  const f = (l, v) => `<div class="f"><span class="eyebrow">${l}</span><span class="v">${v}</span></div>`;
  return sheetHead(esc(schoolName(id)), esc(STAFF[id].role), 'School') + `
  <div class="sh-b" data-scroll="sschool"><div class="kv">
    ${f('Stage', pill(st, SCHOOL_TONE[st]) + (r.cert.lead ? `<span>${schoolDate(r.cert.lead.at)}</span>` : r.cert.prof ? `<span>${schoolDate(r.cert.prof.at)}</span>` : ''))}
    ${f('Lessons', `${pr.read} of ${pr.total} read`)}
    ${f('Quiz', q.passed ? `Passed · ${q.passed.score} of ${SCHOOL_Q} · attempt ${q.passed.n}` : `<span class="blank">Not passed yet</span>`)}
    ${f('Reflection', r.why.at ? `Submitted ${schoolDate(r.why.at)}` : `<span class="blank">Not submitted</span>`)}</div>
    ${r.why.at ? `<div class="sec-l"><span class="eyebrow">Why they serve</span><span class="small">in their own words</span></div><p class="body2 school-text">${esc(r.why.text)}</p>
    <p class="small" style="margin-top:13px">Read it as a person would. It is not scored, and it is not in the ledger.</p>` : ''}
    ${st === 'Proficient' && !own ? `<p class="small" style="margin-top:13px">Signing says you observed a full service by ${esc(schoolName(id))}, and it met the standard.</p>` : ''}
  </div>
  ${st === 'Proficient' && !own ? `<div class="sh-f"><button class="btn primary grow" data-a="schoolSign" data-id="${id}">Sign off as Lead</button></div>` : `<div class="sh-pad"></div>`}`; };

Object.assign(A, {
  schoolOpen() { if (!S.user) return; if (ui.screen !== 'school') ui.schoolFrom = ui.screen; if (schoolCheck(S.user)) { schoolSave(); toast('Proficient. Your certificate is issued.'); } go('school'); },
  schoolBack() { const from = ui.schoolFrom; go(from === 'os' || (['order', 'check'].includes(from) && cur()) ? from : 'main'); },
  /* a lesson is marked read by the person. Reading is not an event. Finishing a course is. */
  schoolRead(d) {
    if (!S.user) return;
    const co = schoolCourses().find(x => x.lessons.some(l => l.k === d.k)); if (!co) return;
    const l = co.lessons.find(x => x.k === d.k), r = schoolRec(S.user); if (schoolIsRead(r, l)) return;
    r.read[l.k] = { at: now(), v: l.v };
    const done = co.lessons.every(x => schoolIsRead(r, x)) && !r.done[co.key];
    if (done) { r.done[co.key] = now(); emit('course.completed', { actor: me().pid, place: VENUE.place, payload: { course: co.id, ...(co.svc ? { service: co.svc } : {}), lessons: co.lessons.length } }); }
    const cert = schoolCheck(S.user);
    schoolSave(); buzz(); render();
    if (cert) toast('Proficient. Your certificate is issued.'); else if (done) toast(`${co.n}: every lesson read.`);
  },
  schoolQuizStart() {
    if (!S.user) return; const q = schoolRec(S.user).quiz; if (q.passed || q.cur) return;
    q.n++; q.cur = { n: q.n, a: [], qs: schoolQuiz(S.user, q.n), svc: svcOfRoom('dining') }; ui.fold['school:quiz'] = true;
    schoolSave(); render();
  },
  schoolAnswer(d) {
    if (!S.user) return; const r = schoolRec(S.user), q = r.quiz, cur = q.cur; if (!cur) return;
    const qs = cur.qs || schoolQuiz(S.user, cur.n), x = qs[cur.a.length]; if (!x || !x.choices.some(ch => ch.v === d.v)) return;
    cur.a.push(d.v); buzz();
    if (cur.a.length < qs.length) { schoolSave(); render(); return toast(d.v === x.right ? `Right. ${x.said}.` : `The standard says: ${x.said.toLowerCase()}.`); }
    const lab = (y, v) => (y.choices.find(ch => ch.v === v) || { l: String(v) }).l;
    const miss = qs.map((y, i) => ({ y, a: cur.a[i] })).filter(o => o.a !== o.y.right).map(o => ({ n: o.y.n, step: o.y.step, said: lab(o.y, o.a), right: lab(o.y, o.y.right) }));
    const score = qs.length - miss.length, pass = score >= SCHOOL_PASS;
    q.last = { n: cur.n, score, at: now(), miss }; q.cur = null;
    if (pass) { q.passed = { n: cur.n, score, at: now() }; emit('quiz.passed', { actor: me().pid, place: VENUE.place, payload: { score, of: qs.length, attempt: cur.n, service: cur.svc || svcOfRoom('dining') } }); }
    const cert = schoolCheck(S.user);
    schoolSave(); render();
    toast(cert ? 'Proficient. Your certificate is issued.' : pass ? `${score} of ${qs.length}. Passed.` : `${score} of ${qs.length}. The pass mark is ${SCHOOL_PASS}. Try again when you are ready.`);
  },
  /* the reflection: the event says it was submitted, and nothing about what it says or how long it is */
  schoolSubmit() {
    if (!S.user) return; const w = schoolRec(S.user).why; if (w.at || !w.text.trim()) return;
    w.at = now(); w.reads = []; w.ev = emit('reflection.submitted', { actor: me().pid, place: VENUE.place, payload: {} });
    const cert = schoolCheck(S.user);
    schoolSave(); render(); toast(cert ? 'Proficient. Your certificate is issued.' : 'Submitted. A person reads it.');
  },
  schoolReopen() {
    if (!S.user) return; const r = schoolRec(S.user), w = r.why; if (!w.at) return;
    if (r.cert.prof) return;                                            // it stands with the certificate it earned
    reverseEvent(w.ev, 'reflection reopened'); w.at = null; w.ev = null; w.reads = [];
    schoolSave(); render(); toast('Open again. It counts once you submit it.');
  },
  /* the seats: read a record, sign off an observed service */
  schoolPerson(d) {
    if (!can('team') || !STAFF[d.id]) return;
    const w = schoolPeek(d.id).why;
    if (w.at && d.id !== S.user && !w.reads.some(x => x.by === S.user)) { w.reads.push({ by: S.user, at: now() }); schoolSave(); }
    ui.sheet = { type: 'schoolPerson', id: d.id, k: d.id }; hideToast(); render();
  },
  schoolSign(d) {
    if (!can('team')) return toast('A GM or admin seat signs off an observed service.');
    if (!STAFF[d.id] || d.id === S.user) return toast('Another seat signs yours.');
    const c = schoolPeek(d.id).cert; if (!c.prof || c.lead) return;
    c.lead = { at: now(), by: S.user, ev: emit('certificate.issued', { actor: me().pid, place: VENUE.place, payload: { stage: 'Lead', person: STAFF[d.id].pid } }) };
    schoolSave(); ui.sheet = null; buzz([15, 30, 15]); render();
    toast(`${esc(schoolName(d.id))} is signed off as Lead.`, 'schoolUnsign', 'Undo', `data-id="${d.id}"`);
  },
  schoolUnsign(d) {
    if (!can('team') || !STAFF[d.id]) return; const c = schoolPeek(d.id).cert; if (!c.lead || c.lead.by !== S.user) return;
    reverseEvent(c.lead.ev, 'sign-off undone'); delete c.lead;
    schoolSave(); hideToast(); render();
  },
});

Object.assign(IN, {
  /* saved as it is written, on this device only. The page is not redrawn while someone is typing. */
  schoolWhy(v) {
    if (!S.user) return; const w = schoolRec(S.user).why; if (w.at) return;
    w.text = v; schoolSave();
    const b = document.querySelector('[data-a=schoolSubmit]'), h = document.querySelector('[data-k="school:why"] .fh-r');
    if (b) b.disabled = !v.trim();
    if (h) h.innerHTML = v.trim() ? '<b>Draft</b><small>on this device</small>' : '<b>Not written</b><small>one reflection</small>';
  },
});
