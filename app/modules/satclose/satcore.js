/* G-eSAA satellite close-ups (beta 7.60): the parts with no screen. The owner (17 Dec 2026): "esri will be the main satellite service and tomtom
   will takeover if the tiles on a specific zoom is not available on the esri and is available on the tomtom." Here: Esri's tile map read in blocks
   of 32 × 32 tiles (which tiles Esri really has), the choice of Esri or TomTom for the view on screen (a quarter missing: TomTom; back under a
   tenth), Esri's deepest real level for a tile it lacks, the free-use counters (UTC day and month) and caps, the pauses after TomTom's answers
   (401/403, 429, quota), TomTom's own queue (2 at a time, 5 a second, newest first) and the key kept out of every text. Run by the page
   (window.GeSatCore, with modules/satclose/satmap.js) and by the tests (require). No place, key or URL goes to a log from here. */
(function (root, make) { const api = make(); if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GeSatCore = api; })(typeof self !== 'undefined' ? self : this, function () {
'use strict';
const ESRI_TILE = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
const ESRI_TILEMAP = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tilemap/{z}/{row}/{col}/{w}/{h}?f=json';
const TT_SAT = 'https://api.tomtom.com/maps/orbis/display/satellite/tile/{z}/{x}/{y}?apiVersion=2';
const TT_VEC = 'https://api.tomtom.com/maps/orbis/display/vector/tile/{z}/{x}/{y}?apiVersion=2';
const TT_CAPTION = 'https://api.tomtom.com/maps/orbis/copyrights/caption?apiVersion=2';
const TERMS_URL = 'https://www.tomtom.com/en_gb/thirdpartyproductterms/';
const BLOCK = 32, NATIVE_MAX = 19;
const DEFAULTS = { fromZoom: 15, esriEnd: 19, satDay: 300, vecDay: 150, satMonth: 180000, vecMonth: 180000 };
const fill = (t, o) => t.replace(/\{(\w+)\}/g, (m, k) => (o[k] !== undefined ? String(o[k]) : m));

/* ---- the sheet's settings (an answer of sheet v2.43.12 or later; anything else: TomTom off) ---- */
const num = (v, d, lo, hi) => { const n = Math.round(Number(String(v === undefined || v === null ? '' : v).trim() || NaN)); return Number.isFinite(n) && n >= lo && n <= hi ? n : d; };
/** j: the sheet's tt object ({on, fromZoom, esriEnd, satDay, vecDay, satMonth, vecMonth, monthSat, monthVec}), never the key. */
function cfgFrom(j) {
  const o = j && typeof j === 'object' ? j : {};
  return { on: o.on === true, fromZoom: num(o.fromZoom, DEFAULTS.fromZoom, 1, 19), esriEnd: num(o.esriEnd, DEFAULTS.esriEnd, 1, 23),
    satDay: num(o.satDay, DEFAULTS.satDay, 0, 1e7), vecDay: num(o.vecDay, DEFAULTS.vecDay, 0, 1e7), satMonth: num(o.satMonth, DEFAULTS.satMonth, 0, 1e9), vecMonth: num(o.vecMonth, DEFAULTS.vecMonth, 0, 1e9),
    monthSat: num(o.monthSat, 0, 0, 1e10), monthVec: num(o.monthVec, 0, 0, 1e10) };
}

/* ---- the key: shown as "…" and its last 4 characters, and taken out of any text ---- */
const keyTail = (k) => { const s = String(k || ''); return s ? `…${s.slice(-4)}` : ''; };
function scrub(text, key) {
  const k = String(key || ''); let s = String(text === undefined || text === null ? '' : text);
  if (k.length >= 4) s = s.split(k).join(keyTail(k));
  return s.replace(/([?&](?:key|apiKey)=)[^&#\s"']+/gi, '$1…').replace(/(tomtom-api-key["']?\s*[:=]\s*["']?)[^"'\s,}]+/gi, '$1…');
}
/** Any value (log entry, error) with the key taken out of its text (a copy; non-JSON values as text). */
function scrubAny(v, key) {
  if (v === undefined || v === null) return v;
  if (typeof v === 'string') return scrub(v, key);
  try { const j = JSON.stringify(v), c = scrub(j, key); return c === j ? v : JSON.parse(c); } catch (e) { return scrub(String(v), key); }
}

/* ---- Esri's tile map: which tiles are real ---- */
/** The 32 × 32 block of tile (z, x, y): its corner (row = y, col = x) and its key. */
function blockOf(z, x, y) { const n = 2 ** z, w = Math.min(BLOCK, n), row = Math.floor(y / w) * w, col = Math.floor(x / w) * w; return { z, row, col, w, h: w, key: `${z}/${row}/${col}` }; }
const tilemapUrl = (b) => fill(ESRI_TILEMAP, { z: b.z, row: b.row, col: b.col, w: b.w, h: b.h });
/** Esri's answer for block b: { data: Uint8Array(w*h) of 1 (a real tile) / 0 } or null (unreadable). A 422 means "no tiles". */
function parseTilemap(b, status, j) {
  const n = b.w * b.h, out = new Uint8Array(n);
  if (status === 422) return { data: out };
  if (status !== 200 || !j || typeof j !== 'object' || !Array.isArray(j.data)) return null;
  const L = j.location && typeof j.location === 'object' ? j.location : { left: b.col, top: b.row, width: b.w, height: b.h };
  const lw = +L.width || b.w, lh = +L.height || b.h, l0 = +L.left, t0 = +L.top;
  if (!(Number.isFinite(l0) && Number.isFinite(t0)) || j.data.length < lw * lh) return null;
  for (let r = 0; r < lh; r++) for (let c = 0; c < lw; c++) {
    const rr = t0 + r - b.row, cc = l0 + c - b.col; if (rr < 0 || cc < 0 || rr >= b.h || cc >= b.w) continue;
    out[rr * b.w + cc] = j.data[r * lw + c] ? 1 : 0;
  }
  return { data: out };
}
/** What is known of Esri's tiles this session, in memory only (a capped Map of blocks). */
class Coverage {
  /** cap: blocks kept; floor: Esri has every tile up to this level (not asked) */
  constructor(cap, floor) { this.cap = cap || 400; this.floor = floor === undefined ? -1 : floor; this.m = new Map(); this.failed = false; }
  has(key) { return this.m.has(key); }
  put(b, parsed) { if (!parsed) return; if (this.m.has(b.key)) this.m.delete(b.key); this.m.set(b.key, { b, d: parsed.data }); while (this.m.size > this.cap) this.m.delete(this.m.keys().next().value); }
  /** 1: Esri has tile (z, x, y); 0: it has none; undefined: not known. */
  get(z, x, y) { if (z <= this.floor) return 1; const b = blockOf(z, x, y), e = this.m.get(b.key); if (!e) return undefined; return e.d[(y - b.row) * b.w + (x - b.col)] ? 1 : 0; }
  clear() { this.m.clear(); }
}
/** Esri's word on tile (z, x, y), with esriEnd ("Esri ends at zoom") where its tile map could not be read. */
function esriHas(cov, z, x, y, esriEnd, failed) { const v = cov.get(z, x, y); if (v !== undefined) return v; return failed ? (z <= esriEnd ? 1 : 0) : undefined; }
/** The deepest level ≤ z where Esri has the tile over (z, x, y): { level, sure } (sure: false where a level above is not known yet: taken as real). */
function deepestOf(cov, z, x, y, esriEnd, failed) {
  for (let d = z; d >= 0; d--) { const k = z - d, v = esriHas(cov, d, x >> k, y >> k, esriEnd, failed); if (v === 1) return { level: d, sure: true }; if (v === undefined) return { level: d, sure: false }; }
  return { level: 0, sure: true };
}
const deepest = (cov, z, x, y, esriEnd, failed) => deepestOf(cov, z, x, y, esriEnd, failed).level;
/** The tile zoom shown at map zoom z (tiles of level 19 at most, enlarged beyond). */
const tileZoom = (z) => Math.max(0, Math.min(NATIVE_MAX, Math.round(z)));
/** The tiles on screen at tile zoom tz: bounds of the view in tile numbers (minX, minY, maxX, maxY, inclusive) → [{x, y}]. */
function tilesIn(r) { const out = []; for (let y = r.minY; y <= r.maxY; y++) for (let x = r.minX; x <= r.maxX; x++) out.push({ x, y }); return out; }
/** The tiles of a view centred on lon/lat at map zoom z, w × h CSS pixels (tile zoom: tileZoom(z)). */
function viewTiles(lat, lon, z, w, h) {
  const tz = tileZoom(z), s = 2 ** (z - tz) * 256, n = 2 ** tz, X = (lon + 180) / 360 * n, sl = Math.sin(lat * Math.PI / 180), Y = (0.5 - Math.log((1 + sl) / (1 - sl)) / (4 * Math.PI)) * n;
  const hx = w / 2 / s, hy = h / 2 / s;
  return { tz, tiles: tilesIn({ minX: Math.floor(X - hx), minY: Math.floor(Y - hy), maxX: Math.floor(X + hx - 1e-9), maxY: Math.floor(Y + hy - 1e-9) }) };
}

/* ---- the choice: Esri or TomTom for the view ---- */
/** o: { z (map zoom), tiles: [{x, y}] at tileZoom(z), cov, cfg, failed, current: 'esri'|'tomtom', zoomedOut, ttUsable }.
    → { use: 'esri'|'tomtom', missing (0..1 of the known tiles), known (false: wait for Esri's tile map), why }. */
function decide(o) {
  const cfg = o.cfg || cfgFrom(null), tz = tileZoom(o.z);
  if (!o.ttUsable) return { use: 'esri', missing: 0, known: true, why: 'off' };
  if (o.z < cfg.fromZoom) return { use: 'esri', missing: 0, known: true, why: 'zoom' };
  let miss = 0, known = 0;
  for (const t of o.tiles || []) { const v = esriHas(o.cov, tz, t.x, t.y, cfg.esriEnd, o.failed); if (v === undefined) continue; known++; if (!v) miss++; }
  const total = (o.tiles || []).length;
  if (!total) return { use: 'esri', missing: 0, known: true, why: 'none' };
  if (known < total) return { use: o.current === 'tomtom' && !o.zoomedOut ? 'tomtom' : 'esri', missing: known ? miss / known : 0, known: false, why: 'wait' };
  const f = miss / total, cur = o.zoomedOut ? 'esri' : o.current;
  if (!miss) return { use: 'esri', missing: 0, known: true, why: 'all' };
  if (cur === 'tomtom') return f < 0.1 ? { use: 'esri', missing: f, known: true, why: 'tenth' } : { use: 'tomtom', missing: f, known: true, why: 'stay' };
  return f >= 0.25 ? { use: 'tomtom', missing: f, known: true, why: 'quarter' } : { use: 'esri', missing: f, known: true, why: 'enlarged' };
}

/* ---- UTC days and months ---- */
const utcDay = (t) => new Date(t).toISOString().slice(0, 10);
const utcMonth = (t) => new Date(t).toISOString().slice(0, 7);
const nextUtcDay = (t) => { const d = new Date(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1); };
const nextUtcMonth = (t) => { const d = new Date(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1); };

const DW = () => ((typeof window !== 'undefined' && window.GESAA_DEV) || {}).kind || 'phone'; // (beta 7.68) phone, tablet or computer (index.html)
/* ---- the counters: this phone's requests per UTC day and month, and the ones not yet sent to the sheet (no place, key or URL) ---- */
const KINDS = ['sat', 'vec', 'oth'];
const zero = () => ({ sat: 0, vec: 0, oth: 0 });
/** u: the saved counters (S.ttUse) or nothing → a clean object for time t. */
function useRoll(u, t) {
  const o = u && typeof u === 'object' ? u : {}, day = utcDay(t), mon = utcMonth(t), r = { day, mon, d: zero(), m: zero(), q: {} };
  if (o.mon === mon && o.m) KINDS.forEach((k) => { r.m[k] = Math.max(0, Math.round(+o.m[k] || 0)); });
  if (o.day === day && o.d) KINDS.forEach((k) => { r.d[k] = Math.max(0, Math.round(+o.d[k] || 0)); });
  if (o.q && typeof o.q === 'object') Object.keys(o.q).filter((k) => /^\d{4}-\d\d-\d\d$/.test(k)).sort().slice(-40).forEach((k) => { const v = o.q[k] || {}; const z = zero(); KINDS.forEach((c) => { z[c] = Math.max(0, Math.round(+v[c] || 0)); }); if (z.sat || z.vec || z.oth) r.q[k] = z; });
  return r;
}
function useAdd(u, kind, t) { const r = useRoll(u, t), k = KINDS.includes(kind) ? kind : 'oth'; r.d[k]++; r.m[k]++; const q = r.q[r.day] || (r.q[r.day] = zero()); q[k]++; return r; }
/** The counts not yet sent: [{date, sat, vec, oth}], oldest first. */
const useUnsent = (u) => Object.keys((u && u.q) || {}).sort().map((date) => ({ date, ...u.q[date] }));
/** The sheet confirmed rows (by date and their counts): taken off the queue. */
function useSent(u, rows, t) { const r = useRoll(u, t); for (const x of rows || []) { const q = r.q[x.date]; if (!q) continue; KINDS.forEach((k) => { q[k] = Math.max(0, q[k] - (+x[k] || 0)); }); if (!q.sat && !q.vec && !q.oth) delete r.q[x.date]; } return r; }
/** This month's unsent counts (the sheet does not know them yet). */
function unsentMonth(u, t) { const mon = utcMonth(t), z = zero(); useUnsent(u).filter((x) => x.date.slice(0, 7) === mon).forEach((x) => KINDS.forEach((k) => { z[k] += x[k] || 0; })); return z; }
/** A cap reached for kind ('sat' | 'vec')? → { why: 'day'|'month', until } or null. The month: the sheet's total + this phone's unsent ones. */
function capHit(u, cfg, kind, t) {
  const r = useRoll(u, t), c = cfg || cfgFrom(null), dayCap = kind === 'vec' ? c.vecDay : c.satDay, monCap = kind === 'vec' ? c.vecMonth : c.satMonth;
  const monNow = (kind === 'vec' ? c.monthVec : c.monthSat) + unsentMonth(r, t)[kind];
  if (monNow >= monCap) return { why: 'month', until: nextUtcMonth(t) };
  if (r.d[kind] >= dayCap) return { why: 'day', until: nextUtcDay(t) };
  return null;
}

/* ---- TomTom's answers ---- */
/** A 429: 'quota' (the free use is used up) or 'rate' (too many at once). By its text or headers. */
function kind429(body, headers) {
  const h = headers || {}, get = (n) => (typeof h.get === 'function' ? h.get(n) : h[n] || h[n.toLowerCase()]) || '';
  const s = `${String(body || '')} ${get('x-ratelimit-reason') || ''} ${get('tomtom-quota') || ''}`.toLowerCase();
  if (/quota|daily|monthly|limit exceeded for|exceeded (the )?(free|daily|monthly)|over limit|developer over/.test(s) && !/qps|per second|rate limit|too many requests per/.test(s)) return 'quota';
  return 'rate';
}
/** Did TomTom send no imagery for the tile? (status, content type, size in bytes; uniform: the picture is one colour) */
const noImagery = (status, type, size, uniform) => status === 204 || status === 404 || (status === 200 && (!/^image\//i.test(String(type || '')) || !(size > 120) || !!uniform));

/** The pauses (kept in S.ttGuard: no key, only its last 4 characters). */
function guardOf(g) { const o = g && typeof g === 'object' ? g : {}; return { pause: o.pause && typeof o.pause === 'object' ? { why: String(o.pause.why || ''), until: +o.pause.until || 0, tail: String(o.pause.tail || '') } : null, r429: { day: String((o.r429 && o.r429.day) || ''), streak: +(o.r429 && o.r429.streak) || 0, pauses: +(o.r429 && o.r429.pauses) || 0 }, probe: !!o.probe }; }
/** The pause now: null, or { why: 'key'|'day'|'month'|'quota'|'rate'|'rateday', until }. A 'key' pause lasts until the key changes. */
function pausedNow(g, t, tail) {
  const p = guardOf(g).pause; if (!p) return null;
  if (p.why === 'key') return tail && tail !== p.tail ? null : p;
  return t < p.until ? p : null;
}
/** TomTom answered a tile with status (body: its text, for a 429). → { g (new guard), act: 'ok'|'retry'|'pause'|'noimg'|'fail', pause } */
function onAnswer(g0, status, t, tail, body, headers, retried) {
  const g = guardOf(g0), day = utcDay(t);
  if (g.r429.day !== day) g.r429 = { day, streak: 0, pauses: 0 };
  const pause = (why, until) => { g.pause = { why, until, tail }; g.probe = true; return { g, act: 'pause', pause: g.pause }; };
  if (status === 401 || status === 403) return pause('key', 0);
  if (status === 429) {
    if (kind429(body, headers) === 'quota') return pause('quota', nextUtcDay(t));
    if (!retried) return { g, act: 'retry' };
    g.r429.streak++;
    if (g.r429.streak >= 3) { g.r429.streak = 0; g.r429.pauses++; return g.r429.pauses >= 3 ? pause('rateday', nextUtcDay(t)) : pause('rate', t + 15 * 60000); }
    return { g, act: 'fail' };
  }
  if (status >= 500) return { g, act: 'fail' };
  if (status >= 200 && status < 300) { g.r429.streak = 0; if (g.pause && t >= g.pause.until && g.pause.why !== 'key') g.pause = null; g.probe = false; return { g, act: 'ok' }; }
  if (status === 404) return { g, act: 'noimg' };
  return { g, act: 'fail' };
}
/** The toast for a pause, said once per pause. */
function pauseText(why) {
  if (why === 'month') return 'TomTom close-ups are paused until next month (free use for this month is used up). Showing the closest Esri has.';
  if (why === 'key') return 'TomTom close-ups are paused: TomTom refused the key, tell your admin. Showing the closest Esri has.';
  if (why === 'rate') return 'TomTom close-ups are paused for 15 minutes (TomTom is busy). Showing the closest Esri has.';
  return 'TomTom close-ups are paused until tomorrow (free use for today is used up). Showing the closest Esri has.';
}
/** Administration's words for a pause. */
function pauseWhy(p) {
  if (!p) return 'not paused';
  if (p.why === 'key') return 'paused: TomTom refused the key';
  if (p.why === 'month') return 'paused until next month (the month\'s cap is reached)';
  if (p.why === 'day') return `paused until tomorrow (this ${DW()}\'s cap for today is reached)`;
  if (p.why === 'quota') return 'paused until tomorrow (TomTom said the free use is used up)';
  if (p.why === 'rate') return 'paused for 15 minutes (TomTom refused 3 tiles in a row: too many at once)';
  if (p.why === 'rateday') return 'paused until tomorrow (3 pauses for too many at once today)';
  return 'paused';
}

/* ---- attribution: the provider on screen ---- */
const ESRI_ATTR = 'Imagery © Esri, Vantor, Earthstar Geographics';
const TT_FALLBACK = '©TomTom, ©OpenStreetMap contributors, Imagery ©Vantor';
function ttAttr(caption) { const c = String(caption || '').replace(/[<>]/g, '').trim().slice(0, 200); return !c ? TT_FALLBACK : /vantor|imagery/i.test(c) ? c : `${c}, Imagery ©2025 Vantor`; }

/* ---- TomTom's own queue: at most 2 at a time and 5 a second, newest first; a job whose tile left the screen is dropped ---- */
class RateQueue {
  /** o: { par (2), perSec (5), now(), later(fn, ms) } */
  constructor(o) { o = o || {}; this.par = o.par || 2; this.perSec = o.perSec || 5; this.now = o.now || (() => Date.now()); this.later = o.later || ((f, ms) => setTimeout(f, ms)); this.q = []; this.run = 0; this.starts = []; this.timer = false; }
  /** job: { go: () => Promise, alive: () => bool }. → a promise of go()'s answer, or of null when dropped. */
  add(job) { return new Promise((res, rej) => { this.q.push({ job, res, rej }); this.pump(); }); }
  get waiting() { return this.q.length; }
  clear() { const q = this.q; this.q = []; q.forEach((e) => e.res(null)); }
  pump() {
    this.q = this.q.filter((e) => { if (e.job.alive && !e.job.alive()) { e.res(null); return false; } return true; });
    while (this.run < this.par && this.q.length) {
      const t = this.now(); this.starts = this.starts.filter((s) => t - s < 1000);
      if (this.starts.length >= this.perSec) { if (!this.timer) { this.timer = true; this.later(() => { this.timer = false; this.pump(); }, 1000 - (t - this.starts[0]) + 1); } return; }
      const e = this.q.pop(); // newest first
      if (e.job.alive && !e.job.alive()) { e.res(null); continue; }
      this.starts.push(t); this.run++;
      Promise.resolve().then(() => e.job.go()).then((v) => { this.run--; e.res(v); this.pump(); }, (err) => { this.run--; e.rej(err); this.pump(); });
    }
  }
}

/** One typical screen: the satellite tiles and the vector tiles (levelDiff 1, data up to vecMax) a w × h view at map zoom z needs. */
function screenCount(lat, lon, z, w, h, vecMax) {
  const sat = viewTiles(lat, lon, z, w, h).tiles.length, dz = Math.min(Math.round(z) - 1, vecMax || 16), s = 2 ** (z - dz) * 256;
  const n = 2 ** dz, X = (lon + 180) / 360 * n, sl = Math.sin(lat * Math.PI / 180), Y = (0.5 - Math.log((1 + sl) / (1 - sl)) / (4 * Math.PI)) * n, hx = w / 2 / s, hy = h / 2 / s;
  const vec = (Math.floor(X + hx - 1e-9) - Math.floor(X - hx) + 1) * (Math.floor(Y + hy - 1e-9) - Math.floor(Y - hy) + 1);
  return { sat, vec, vecZoom: dz };
}

return { ESRI_TILE, ESRI_TILEMAP, TT_SAT, TT_VEC, TT_CAPTION, TERMS_URL, BLOCK, NATIVE_MAX, DEFAULTS, fill, cfgFrom, keyTail, scrub, scrubAny,
  blockOf, tilemapUrl, parseTilemap, Coverage, esriHas, deepestOf, deepest, tileZoom, tilesIn, viewTiles, decide,
  utcDay, utcMonth, nextUtcDay, nextUtcMonth, useRoll, useAdd, useUnsent, useSent, unsentMonth, capHit,
  kind429, noImagery, guardOf, pausedNow, onAnswer, pauseText, pauseWhy, ESRI_ATTR, TT_FALLBACK, ttAttr, RateQueue, screenCount };
});
