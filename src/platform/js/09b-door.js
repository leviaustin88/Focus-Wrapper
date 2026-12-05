/* ==========================================================================
   LiQUID platform: the door, the sign-in standard. One solid pill, one outlined, no password.
   The same door opens every app; only the name and the line under the greeting change.
   ========================================================================== */
SCREENS.door = () => `<div class="page"><div class="door">
    <div class="ring" aria-hidden="true"><i></i></div>
    <div class="place"><span class="eyebrow">${APP}</span></div>
    <h1 class="display">Welcome back</h1>
    <p class="venue">${SHELL.doorLine()}</p>
    <button class="btn primary" data-a="doorQuid">Continue with QUID</button>
    <button class="btn" data-a="doorNone">I don’t have a QUID</button>
    <p class="lines">One key. Every door.<br>Free for life. No passwords.<br>Your privacy, finally.</p>
    <button class="link plain" data-a="doorHow">How it works</button>
    <div class="pw">${powered()}</div>
  </div></div>`;

SHEETS.passkey = () => sheetHead('Who is signing in', 'A passkey on your own device answers here. This prototype has no passkeys, so choose a person.', 'Simulated passkey') + `
  <div class="sh-b"><div class="list">${Object.entries(STAFF).map(([id, s]) => `<button data-a="signin" data-id="${id}">
    <span class="lb"><b>${esc(s.name)}</b><span>${esc(s.role)}</span><span class="quid">${quidFmt(s.quid)}</span></span>${I.chev}</button>`).join('')}</div></div><div class="sh-pad"></div>`;

SHEETS.doorNone = () => sheetHead('Join with QUID', 'A QUID is issued to a person, by the person. This app never creates one for you.') + `
  <div class="sh-b"><div class="rule"><b>It takes a minute</b>You join at gotquid.com on your own device, then come back to this door.</div>
    <div class="rule" style="border:0"><b>A manager invites staff</b>An invitation ties your QUID to this venue. Nothing else about you comes with it.</div></div>
  <div class="sh-f"><a class="btn grow" href="https://gotquid.com" target="_blank" rel="noopener">Open gotquid.com</a></div>`;

SHEETS.doorHow = () => sheetHead('How it works', '') + `
  <div class="sh-b"><div class="rule"><b>One key</b>A QUID is sixteen digits with a check digit. The same key opens every door on LiQUID.</div>
    <div class="rule"><b>No passwords</b>You sign in with a passkey held on your own device. Never a text message.</div>
    <div class="rule" style="border:0"><b>Your record, your rules</b>You choose what a venue sees. You can read who looked.</div></div><div class="sh-pad"></div>`;
