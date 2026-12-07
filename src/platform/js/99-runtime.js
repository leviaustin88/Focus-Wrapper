/* ==========================================================================
   LiQUID platform: the render loop, the event wiring and the boot. Read last.
   ========================================================================== */
const app = $('#app'), sheetEl = $('#sheet');
let lastSheet = null, lastView = null;

/* Daylight by default. Black Pearl in low light: by the device setting, or by choice. An app may change the look. */
function applyLook() {
  let look = (S && S.settings && S.settings.look) || 'auto';
  if (S) look = SHELL.lookFor(look);
  if (look === 'auto') delete document.documentElement.dataset.look; else document.documentElement.dataset.look = look;
  document.documentElement.dataset.density = S && S.user ? pref('density') : 'comfortable';
}

/* Tablet and desktop: what a view lists flows into columns. Its head stays above them, full width. The phone keeps one
   column, so nothing here runs there. A view can keep one column by marking its scroll data-flow="none". */
const WIDE = matchMedia('(min-width:700px) and (min-height:560px)');
function flowWide(root) {
  root.querySelectorAll('.scroll:not(.inner)').forEach(sc => {
    if (sc.dataset.flow === 'none' || sc.querySelector(':scope > .flow')) return;
    const kids = [...sc.children], at = kids.findIndex(k => !k.matches('.head,.top,header'));
    if (at < 0 || kids.length - at < 2) return;
    const f = document.createElement('div'); f.className = 'flow';
    kids.slice(at).forEach(k => f.appendChild(k));
    sc.appendChild(f);
  });
}
WIDE.addEventListener('change', () => render());

function render() {
  const keep = {};
  document.querySelectorAll('[data-scroll]').forEach(el => keep[el.dataset.scroll] = [el.scrollTop, el.scrollLeft]);
  const ae = document.activeElement, focusKey = ae && ae.dataset && ae.dataset.focus, caret = focusKey ? ae.selectionStart : null;

  if (!S.user && ui.screen !== 'door') ui.screen = 'door';
  applyLook();
  app.innerHTML = SCREENS[ui.screen]();
  if (WIDE.matches) flowWide(app);
  const view = SHELL.viewKey();
  if (view !== lastView) { const pg = app.querySelector('.page'); pg && pg.classList.add('enter'); lastView = view; }
  $('#toast').classList.toggle('up', !!app.querySelector('.sumline'));

  if (ui.sheet && ui.toast) hideToast();
  if (!ui.sheet) { if (lastSheet) { sheetEl.innerHTML = ''; lastSheet = null; } }
  else {
    const key = ui.sheet.type + ':' + (ui.sheet.k || '');
    if (lastSheet !== key) { sheetEl.innerHTML = `<div class="scrim" data-a="closeSheet"></div><div class="sheet" role="dialog" aria-modal="true"></div>`; lastSheet = key; }
    sheetEl.querySelector('.sheet').innerHTML = SHEETS[ui.sheet.type]();
  }
  sheetEl.classList.toggle('open', !!ui.sheet);

  document.querySelectorAll('[data-scroll]').forEach(el => {
    const k = el.dataset.scroll;
    if (!resetScroll.has(k) && keep[k]) { el.scrollTop = keep[k][0]; el.scrollLeft = keep[k][1]; }
  });
  resetScroll.clear();
  SHELL.afterRender();
  if (focusKey) { const el = document.querySelector(`[data-focus="${focusKey}"]`); if (el) { el.focus({ preventScroll: true }); try { el.setSelectionRange(caret, caret); } catch (e) {} } }
}

document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]');
  if (!el || el.disabled) return;
  const fn = A[el.dataset.a];
  if (fn) { e.preventDefault(); fn(el.dataset, el, e); }
});
document.addEventListener('input', e => { const k = e.target.dataset && e.target.dataset.in; if (k && IN[k]) IN[k](e.target.value, e.target); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && ui.sheet) A.closeSheet();
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('g[data-a]')) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
});
/* keep clocks and timers fresh without disturbing someone who is typing or in a sheet */
setInterval(() => {
  const typing = document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName);
  if (!ui.sheet && !typing && SHELL.live()) render();
}, 20000);

/* nothing outside a list ever scrolls: put the frame back if a focus or scrollIntoView nudges it */
['#shell', '#app'].forEach(sel => $(sel).addEventListener('scroll', e => { e.target.scrollTop = 0; e.target.scrollLeft = 0; }));

loadState();
applyLook();
SHELL.boot();
applyLook();
render();
