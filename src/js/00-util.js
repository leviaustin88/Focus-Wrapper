/* ==========================================================================
   TABLESIDE — utilities: formatting, time, hashing, identifiers
   ========================================================================== */
'use strict';

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = n => { const v = Math.round(n * 100) / 100; return (v < 0 ? '−' : '') + '$' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
const money0 = n => { const v = Math.round(n); return (v < 0 ? '−' : '') + '$' + Math.abs(v).toLocaleString('en-US'); };
const pad2 = n => String(n).padStart(2, '0');
const sum = (arr, fn) => arr.reduce((a, x) => a + fn(x), 0);
const uid = (p = '') => p + Math.random().toString(36).slice(2, 10);
const buzz = (ms = 8) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };
const initials = name => String(name || '?').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
const firstName = name => String(name || '').split(/\s+/)[0];
const lastName = name => { const p = String(name || '').split(/\s+/); return p[p.length - 1]; };
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/* ---------- time ---------- */
const MIN = 60000, DAY = 86400000;
/* A day here is a service day: it opens at 5:00 AM and closes at 5:00 AM. Late night, 11 PM to 5 AM, belongs to the evening it follows.
   dayKey names the service day of a moment. dayStart is the midnight that opens that service day's date, so dayStart + 17 hours is its 5:00 PM.
   A marker for a whole day sits at noon (dayNoon), which is in its own service day whichever way it is read. */
const DAY_ROLL = 5 * 60 * MIN;
const calStart = ms => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };
const calKey = ms => { const d = new Date(ms); return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; };
const dayStart = ms => calStart(ms - DAY_ROLL);
const dayKey = ms => calKey(ms - DAY_ROLL);
const dayNoon = ms => dayStart(ms) + 12 * 60 * MIN;
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fmtT = ms => { const d = new Date(ms), h = d.getHours(); return [`${h % 12 || 12}:${pad2(d.getMinutes())}`, h < 12 ? 'AM' : 'PM']; };
const fmtTime = ms => fmtT(ms).join(' ');
const fmtDay = ms => { const d = new Date(ms); return `${WD[d.getDay()]} ${d.getDate()} ${MO[d.getMonth()]}`; };
const fmtDM = ms => { const d = new Date(ms); return `${d.getDate()} ${MO[d.getMonth()]}`; };
const fmtAsOf = ms => { const d = new Date(ms); return `${fmtTime(ms)} · ${d.getDate()} ${MO[d.getMonth()]} ${d.getFullYear()}`; };
const fmtDur = m => m < 60 ? `${Math.max(0, Math.round(m))}m` : `${Math.floor(m / 60)}h ${pad2(Math.round(m % 60))}`;
const isoAt = ms => new Date(ms).toISOString();

/* ---------- deterministic random (stable demo data) ---------- */
function mulberry32(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/* ---------- SHA-256 (synchronous, so the ledger chain can be built and verified inline) ---------- */
function sha256(str) {
  let ascii = unescape(encodeURIComponent(String(str)));       // UTF-8 bytes as a binary string
  const rr = (v, a) => (v >>> a) | (v << (32 - a));
  const mw = Math.pow(2, 32);
  const words = [], bitLen = ascii.length * 8;
  let hash = sha256.h = sha256.h || [];
  const k = sha256.k = sha256.k || [];
  let pc = k.length;
  const comp = {};
  for (let c = 2; pc < 64; c++) {
    if (!comp[c]) {
      for (let i = 0; i < 313; i += c) comp[i] = c;
      hash[pc] = (Math.pow(c, .5) * mw) | 0;
      k[pc++] = (Math.pow(c, 1 / 3) * mw) | 0;
    }
  }
  ascii += '\x80';
  while (ascii.length % 64 - 56) ascii += '\x00';
  for (let i = 0; i < ascii.length; i++) words[i >> 2] |= ascii.charCodeAt(i) << ((3 - i) % 4) * 8;
  words[words.length] = (bitLen / mw) | 0;
  words[words.length] = bitLen;
  for (let j = 0; j < words.length;) {
    const w = words.slice(j, j += 16), old = hash;
    hash = hash.slice(0, 8);
    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15], w2 = w[i - 2], a = hash[0], e = hash[4];
      const t1 = hash[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & hash[5]) ^ (~e & hash[6])) + k[i] +
        (w[i] = i < 16 ? w[i] : (w[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
      const t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
      hash = [(t1 + t2) | 0].concat(hash);
      hash[4] = (hash[4] + t1) | 0;
    }
    for (let i = 0; i < 8; i++) hash[i] = (hash[i] + old[i]) | 0;
  }
  let out = '';
  for (let i = 0; i < 8; i++) for (let j = 3; j + 1; j--) { const b = (hash[i] >> (j * 8)) & 255; out += (b < 16 ? '0' : '') + b.toString(16); }
  return out;
}

/* ---------- identifiers ----------
   Four-group display, Luhn check digit, never truncated. A person's QUID is 16 digits (an organization's is 20,
   an agent's 24). Read here as: 1 digit of scheme version, 14 random digits, 1 Luhn (mod 10) check digit.
   This node never mints a QUID. It validates one before any lookup; minting belongs to the id layer.
   A guest with no QUID is a QUID ANON: the same shape, opening 0000, which merges forward on the person's act. */
const QUID_VERSIONS = ['1'];
function luhnDigit(payload) {
  let s = 0, dbl = true;
  for (let i = payload.length - 1; i >= 0; i--) { let d = +payload[i]; if (dbl) { d *= 2; if (d > 9) d -= 9; } s += d; dbl = !dbl; }
  return (10 - s % 10) % 10;
}
const quidClean = q => String(q || '').replace(/\D/g, '');
function quidCheck(q) {
  q = quidClean(q);
  if (q.length !== 16) return { ok: false, why: `${q.length} of 16 digits` };
  if (q.startsWith('0000')) return { ok: false, why: 'That is an anon id, not a QUID' };
  if (!QUID_VERSIONS.includes(q[0])) return { ok: false, why: `Unknown scheme version ${q[0]}` };
  if (luhnDigit(q.slice(0, 15)) !== +q[15]) return { ok: false, why: 'Check digit does not match' };
  return { ok: true, why: 'Scheme 1 · check digit valid' };
}
const quidFmt = q => quidClean(q).replace(/(\d{4})(?=\d)/g, '$1 ');
function quidDemo(rng) {            // sample data only: stands in for QUIDs the id layer would have issued
  let s = '1';
  for (let i = 0; i < 14; i++) s += Math.floor(rng() * 10);
  return s + luhnDigit(s);
}
function anonDemo(rng) {            // sample data only: stands in for an anon id from the id layer
  let s = '0000';
  for (let i = 0; i < 11; i++) s += Math.floor(rng() * 10);
  return s + luhnDigit(s);
}
const actorIdFor = id => (id.startsWith('0000') ? 'anon_' : 'per_') + sha256('quid:' + id).slice(0, 12);

/* event_id is a ULID: 48 bits of time, 80 of randomness, Crockford base 32. Sorts by time. */
const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
function ulid(ms, rng = Math.random) {
  let t = '', r = '';
  for (let i = 0; i < 10; i++) { t = B32[ms % 32] + t; ms = Math.floor(ms / 32); }
  for (let i = 0; i < 16; i++) r += B32[Math.floor(rng() * 32)];
  return t + r;
}
