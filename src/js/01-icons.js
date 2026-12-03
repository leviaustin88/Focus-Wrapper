/* ==========================================================================
   Icons and brand marks (inline SVG, thin line to match the Lilli hairline style)
   ========================================================================== */
const I = {
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  minus: '<svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg>',
  arrow: '<svg viewBox="0 0 24 24"><path d="M4 12h15M13 6l6 6-6 6"/></svg>',
  chev: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  down: '<svg viewBox="0 0 24 24"><path d="M5 9l7 7 7-7"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>',
  tune: '<svg viewBox="0 0 24 24"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/></svg>',
  print: '<svg viewBox="0 0 24 24"><path d="M7 9V4h10v5M7 17H5a1 1 0 01-1-1v-6a1 1 0 011-1h14a1 1 0 011 1v6a1 1 0 01-1 1h-2"/><path d="M7 14h10v6H7z"/></svg>',
  check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  receipt: '<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/></svg>',
  book: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/><path d="M8.5 14.5h3"/></svg>',
  floor: '<svg viewBox="0 0 24 24"><circle cx="7.5" cy="8" r="3.2"/><circle cx="17" cy="15.5" r="3.6"/><rect x="13" y="4.5" width="7" height="5" rx="1.2"/><rect x="3.5" y="14.5" width="6.5" height="5" rx="1.2"/></svg>',
  guests: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5M16 4.8a3.5 3.5 0 010 6.4M18 14.8c1.8.7 3 2.5 3.5 5.2"/></svg>',
  more: '<svg viewBox="0 0 24 24"><circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/></svg>',
  warn: '<svg viewBox="0 0 24 24"><path d="M12 4l9 16H3z"/><path d="M12 10v4M12 17v.5"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg>',
  wave: '<svg viewBox="0 0 24 24"><path d="M7 8.5a5 5 0 010 7M10.5 6a9 9 0 010 12M14 3.5a13 13 0 010 17"/></svg>',
  hand: '<svg viewBox="0 0 24 24"><path d="M8 13V5.5a1.5 1.5 0 013 0V12M11 11V4.5a1.5 1.5 0 013 0V12M14 11.5V6a1.5 1.5 0 013 0v8a6 6 0 01-6 6h-.5a6 6 0 01-4.8-2.4L3.4 14a1.6 1.6 0 012.4-2.1L8 14"/></svg>',
  out: '<svg viewBox="0 0 24 24"><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/></svg>',
  reset: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.5-5.8M4 4v4h4"/></svg>',
  clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
  msg: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H9l-5 4z"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><path d="M6 3h4l1.5 5-2.2 1.6a12 12 0 005.1 5.1L16 12.5l5 1.5v4a2 2 0 01-2 2A16 16 0 014 5a2 2 0 012-2z"/></svg>',
  star: '<svg viewBox="0 0 24 24"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.8z"/></svg>',
  spark: '<svg viewBox="0 0 24 24"><path d="M12 3c.6 4.8 4.2 8.400 9 9-4.8.6-8.400 4.2-9 9-.6-4.800-4.200-8.400-9-9 4.800-.6 8.400-4.200 9-9z"/></svg>',
  door: '<svg viewBox="0 0 24 24"><path d="M6 21V4.500a1.500 1.500 0 011.500-1.500h9A1.500 1.500 0 0118 4.500V21M3.500 21h17"/><path d="M14.500 12.500v.5"/></svg>',
  chain: '<svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.700-5.700l-1 1"/><path d="M14 10a4 4 0 00-5.700 0l-3 3a4 4 0 005.700 5.700l1-1"/></svg>',
  hex: '<svg viewBox="0 0 24 24"><path d="M12 2.800l7.900 4.600v9.200L12 21.200l-7.900-4.600V7.400z"/></svg>',
  scan: '<svg viewBox="0 0 24 24"><path d="M4 8V5.500A1.500 1.500 0 015.500 4H8M16 4h2.500A1.500 1.500 0 0120 5.500V8M20 16v2.500a1.500 1.500 0 01-1.500 1.500H16M8 20H5.500A1.500 1.500 0 014 18.500V16M4 12h16"/></svg>',
  shield: '<svg viewBox="0 0 24 24"><path d="M12 3l7 2.800v5.400c0 4.300-2.900 8.100-7 9.800-4.100-1.700-7-5.500-7-9.800V5.800z"/><path d="M9 12l2.200 2.200L15 10.400"/></svg>',
  swap: '<svg viewBox="0 0 24 24"><path d="M7 7h13l-3-3M17 17H4l3 3"/></svg>',
  list: '<svg viewBox="0 0 24 24"><path d="M8 6h12M8 12h12M8 18h12M4 6h.5M4 12h.5M4 18h.5"/></svg>',
  time: '<svg viewBox="0 0 24 24"><path d="M3 6h18M3 12h18M3 18h18"/><rect x="6" y="4" width="7" height="4" rx="1" fill="currentColor" stroke="none"/><rect x="11" y="10" width="8" height="4" rx="1" fill="currentColor" stroke="none"/><rect x="5" y="16" width="6" height="4" rx="1" fill="currentColor" stroke="none"/></svg>',
  leaf: '<svg viewBox="0 0 24 24"><path d="M5 19c0-8 5-13 14-14 0 9-5 14-14 14zM5 19l7-7"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 00-2-2H6a2 2 0 00-2 2v8a2 2 0 002 2h2"/></svg>',
  undo: '<svg viewBox="0 0 24 24"><path d="M8 5L4 9l4 4"/><path d="M4 9h10a6 6 0 010 12h-3"/></svg>',
  bell: '<svg viewBox="0 0 24 24"><path d="M6 16V11a6 6 0 0112 0v5l1.500 2h-15zM10 20a2 2 0 004 0"/></svg>',
  user: '<svg viewBox="0 0 24 24"><circle cx="12" cy="8.500" r="3.800"/><path d="M4.500 20.500c1-4 4-6 7.500-6s6.500 2 7.500 6"/></svg>',
};

/* The LILLI wordmark, redrawn from the brand PNG ("Lilli Multicolor"): five monoline strokes, L I L L I,
   each with one rounded corner, set very wide, in the mint → cyan → violet → magenta spectrum.            */
function wordmark(cls = '', mono = false) {
  const L = x => `M${x} 6V65a35 35 0 0 0 35 35H${x + 70}`;
  const Ig = x => `M${x} 6V65a35 35 0 0 0 35 35h2`;
  const d = [L(6), Ig(196), L(353), L(543), Ig(733)].join('');
  return `<svg class="wordmark ${cls}" viewBox="0 0 776 106" role="img" aria-label="LILLI">
    <path d="${d}" fill="none" stroke="${mono ? 'currentColor' : 'url(#lilli-spectrum)'}" stroke-width="11" stroke-linecap="butt" stroke-linejoin="round"/></svg>`;
}

/* Gradient definitions shared by every inline SVG on the page. */
const SVG_DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <linearGradient id="lilli-spectrum" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="776" y2="0">
    <stop offset="0" stop-color="#4DFFA6"/><stop offset=".12" stop-color="#63FFB8"/><stop offset=".27" stop-color="#49EDBC"/>
    <stop offset=".46" stop-color="#2DEFDC"/><stop offset=".56" stop-color="#45F4FF"/><stop offset=".71" stop-color="#AE90FF"/>
    <stop offset=".8" stop-color="#F95CF6"/><stop offset=".95" stop-color="#FF22FF"/>
  </linearGradient>
  <linearGradient id="spec" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#4DFFA6"/><stop offset=".45" stop-color="#2DEFDC"/><stop offset=".75" stop-color="#AE90FF"/><stop offset="1" stop-color="#FF22FF"/>
  </linearGradient>
</defs></svg>`;

/* QUID seal: a spectrum hexagon for a verified QUID, a dashed outline for a provisional identity. */
function seal(g, size = 16) {
  if (g && g.quid) return `<svg class="seal" style="width:${size}px;height:${size}px" viewBox="0 0 24 24" aria-label="QUID verified"><path d="M12 2.800l7.900 4.600v9.200L12 21.200l-7.900-4.600V7.400z" fill="none" stroke="url(#spec)" stroke-width="2.200"/><path d="M8.400 12.300l2.500 2.500 4.800-5.200" fill="none" stroke="url(#spec)" stroke-width="2.200"/></svg>`;
  return `<svg class="seal prov" style="width:${size}px;height:${size}px" viewBox="0 0 24 24" aria-label="Provisional identity"><path d="M12 2.800l7.900 4.600v9.200L12 21.200l-7.900-4.600V7.400z" fill="none" stroke="currentColor" stroke-width="1.600" stroke-dasharray="3 2.600"/></svg>`;
}
