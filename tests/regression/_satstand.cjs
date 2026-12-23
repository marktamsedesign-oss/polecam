/* Shared by tests/regression/satellite-tomtom-closeups.spec.cjs (not a test itself: its name starts with "_"): stand-ins for Esri's satellite
   tiles and tile map and for TomTom's satellite tiles, vector tiles and copyright caption, answered by route interception (no request leaves the
   test). Everything is made up: the pictures are drawn here, the key is "TEST-KEY-0000", the place names are DEMO names.
   - esriDeep(z): how deep Esri's imagery goes (Kabacan: 18, as the owner saw on 16 Dec 2026); tile map answers 1 up to it, 0 below;
   - TomTom answers by o.tt(kind, req) when given (status, body), else a picture with detail, a vector tile with one road and one place;
   - every request kept in log (url, kind, header key, time) for the checks. */
'use strict';
const KEY = 'TEST-KEY-0000';

/* ---- a Mapbox vector tile, written by hand (protobuf): layer "roads" (one line, category street, a name), layer "places" (one point) ---- */
const varint = (n) => { const b = []; n = Math.floor(n); while (n > 127) { b.push((n & 127) | 128); n = Math.floor(n / 128); } b.push(n); return b; };
const zz = (n) => (n << 1) ^ (n >> 31);
const fld = (no, wire) => varint((no << 3) | wire);
const lenD = (no, bytes) => [...fld(no, 2), ...varint(bytes.length), ...bytes];
const str = (no, s) => lenD(no, [...Buffer.from(s, 'utf8')]);
const u32 = (no, n) => [...fld(no, 0), ...varint(n)];
const packed = (no, arr) => lenD(no, arr.flatMap((n) => varint(n)));
function layer(name, feats, keys, values) {
  return [...u32(15, 2), ...str(1, name), ...feats.flatMap((f) => lenD(2, [...packed(2, f.tags), ...u32(3, f.type), ...packed(4, f.geom)])),
    ...keys.flatMap((k) => str(3, k)), ...values.flatMap((v) => lenD(4, str(1, v))), ...u32(5, 4096)];
}
function mvt() {
  const roads = [], places = [];
  for (let i = 1; i < 16; i += 2) { // streets across the tile every 1/8 of it, both ways (so a phone's screen at zoom 19 or 20 crosses some)
    roads.push({ type: 2, tags: [0, 0, 1, 1], geom: [(1 & 7) | (1 << 3), zz(-100), zz(i * 256), (2 & 7) | (1 << 3), zz(4296), zz(0)] });
    roads.push({ type: 2, tags: [0, 1, 1, 2], geom: [(1 & 7) | (1 << 3), zz(i * 256 + 128), zz(-100), (2 & 7) | (1 << 3), zz(0), zz(4296)] });
    for (let j = 1; j < 16; j += 4) places.push({ type: 1, tags: [0, 0], geom: [(1 & 7) | (1 << 3), zz(i * 256 + 64), zz(j * 256 + 96)] });
  }
  return Buffer.from([...lenD(3, layer('roads', roads, ['category', 'name'], ['street', 'primary', 'DEMO STREET'])), ...lenD(3, layer('places', places, ['name'], ['DEMO TOWN']))]);
}

/** Pictures drawn in the browser once: Esri's (green), TomTom's (blue, with detail), a one-colour one (TomTom's "no imagery"). */
async function pictures(browser) {
  const ctx = await browser.newContext(), page = await ctx.newPage();
  const out = await page.evaluate(() => {
    const draw = (bg, fg, label, plain) => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, 256, 256);
      if (!plain) { g.strokeStyle = fg; g.lineWidth = 2; for (let i = 0; i < 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(256 - i, 256); g.stroke(); } g.fillStyle = fg; g.font = 'bold 22px sans-serif'; g.fillText(label, 20, 128); g.strokeRect(1, 1, 254, 254); }
      return c.toDataURL('image/png').split(',')[1]; };
    return { esri: draw('#3d6b3a', '#c9e7b8', 'ESRI (stand-in)'), tt: draw('#24456e', '#9fc3ff', 'TOMTOM (stand-in)'), plain: draw('#808080', '#808080', '', true) };
  });
  await ctx.close();
  return { esri: Buffer.from(out.esri, 'base64'), tt: Buffer.from(out.tt, 'base64'), plain: Buffer.from(out.plain, 'base64') };
}

/** The stand-ins on a browser context. o: { pics, esriDeep (18), tilemapFail, tt(kind, req) → {status, body?, headers?} | null, log }. */
async function route(ctx, o) {
  const log = o.log || [], deep = o.esriDeep == null ? 18 : o.esriDeep, cors = { 'Access-Control-Allow-Origin': '*' };
  await ctx.route('https://server.arcgisonline.com/**', async (r) => {
    const u = new URL(r.request().url()), m = /\/tilemap\/(\d+)\/(\d+)\/(\d+)\/(\d+)\/(\d+)/.exec(u.pathname), t = /\/tile\/(\d+)\/(\d+)\/(\d+)/.exec(u.pathname);
    if (m) {
      const [z, row, col, w, h] = m.slice(1).map(Number), e = { kind: 'tilemap', z, row, col, w, h, at: Date.now() }; log.push(e);
      if (o.tilemapFail) return r.abort();
      if (z > deep && o.tilemap422) return r.fulfill({ status: 422, headers: cors, contentType: 'application/json', body: '{"error":{"code":422,"message":"No tile available for the specified boundary"}}' });
      await new Promise((res) => setTimeout(res, 60)); e.end = Date.now();
      return r.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify({ data: Array(w * h).fill(z <= deep ? 1 : 0), location: { left: col, top: row, width: w, height: h }, valid: true }) });
    }
    if (t) { const [z, y, x] = t.slice(1).map(Number); log.push({ kind: 'esri', z, x, y }); return r.fulfill({ status: 200, headers: cors, contentType: 'image/png', body: o.pics.esri }); }
    return r.fulfill({ status: 404, headers: cors, body: '' });
  });
  await ctx.route('https://api.tomtom.com/**', async (r) => {
    const req = r.request(), u = new URL(req.url()), h = req.headers(), key = h['tomtom-api-key'] || '';
    const kind = /\/satellite\/tile\//.test(u.pathname) ? 'sat' : /\/vector\/tile\//.test(u.pathname) ? 'vec' : /copyrights/.test(u.pathname) ? 'caption' : 'other';
    log.push({ kind: `tt-${kind}`, url: req.url(), key, cache: h['cache-control'] || '', at: Date.now() });
    if (req.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { ...cors, 'Access-Control-Allow-Headers': 'tomtom-api-key,tomtom-api-version', 'Access-Control-Allow-Methods': 'GET,HEAD' } });
    const own = o.tt ? o.tt(kind, req, key) : null;
    if (own) return r.fulfill({ status: own.status, headers: { ...cors, ...(own.headers || {}) }, contentType: own.type || 'application/json', body: own.body === undefined ? '' : own.body });
    if (key !== (o.key || KEY)) return r.fulfill({ status: 401, headers: cors, contentType: 'application/json', body: '{"detailedError":{"code":"Unauthorized","message":"You are missing valid authentication credentials"}}' });
    if (kind === 'sat') return r.fulfill({ status: 200, headers: { ...cors, 'Cache-Control': 'max-age=86400' }, contentType: 'image/jpeg', body: o.pics.tt });
    if (kind === 'vec') return r.fulfill({ status: 200, headers: cors, contentType: 'application/vnd.mapbox-vector-tile', body: mvt() });
    if (kind === 'caption') return r.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: '{"formatVersion":"0.0.1","copyrightsCaption":"©TomTom, ©OpenStreetMap"}' });
    return r.fulfill({ status: 404, headers: cors, body: '' });
  });
  return log;
}

module.exports = { KEY, mvt, pictures, route };
