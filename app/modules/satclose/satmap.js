/* G-eSAA satellite close-ups (beta 7.60): the map side. The main map's Satellite is one layer (GeSatMap.layer(o)): Esri, and TomTom's close-ups
   where Esri has no tiles at that zoom (modules/satclose/satcore.js decides). Esri's missing tiles are drawn from its deepest real level, enlarged
   (never Esri's gray "Map data not yet available" tile). TomTom's tiles come by fetch() with the key in the TomTom-Api-Key header, through TomTom's
   own queue, and are shown through object URLs freed when the tile leaves; nothing of TomTom is stored (no IndexedDB, no Cache Storage, no-store).
   Roads and names on TomTom's close-ups: its Orbis vector tiles, drawn by protomaps-leaflet (vendor/protomaps). No place, key or URL is logged. */
(function () {
'use strict';
const SC = window.GeSatCore;
if (!SC || !window.L) return;
const L = window.L;
const COV_FLOOR = 12; // Esri has every tile up to this level (its tile map is read from level 13)
const urlOf = (t, c) => SC.fill(t, { z: c.z, x: c.x, y: c.y });

/* What one session knows, shared by the maps (the main map and the pin's map): Esri's tile map (memory only), TomTom's queue, what was said. */
const cov = new SC.Coverage(400, COV_FLOOR), asked = new Set(), waiters = new Map(), PUMPS = new Set();
let running = 0, fails = 0, deadMap = false, failLogged = false;
let termsAsked = false, enlargedSaid = false, firstTT = true, caption = '', captionAsked = false, pauseSaid = '', probeBusy = false;
const ttDead = new Set(), noimg = new Map();
const q = new SC.RateQueue({ par: 2, perSec: 5 });

/** o: { cfg(): sheet config or null, key(): the key ('' none), usable(): admin switch, key, online, user's switch, agreed(): the user agreed to TomTom's terms, roads(): bool,
    askTerms(): Promise<bool> (the terms screen; false: not now), useGet/useSet, guardGet/guardSet, toast(msg), log(ev, d), onProvider(name),
    fetch (window.fetch) } → an L.Layer for the main map. */
function layer(o) {
  const fetchFn = o.fetch || ((u, i) => window.fetch(u, i));
  const wanted = new Set();
  let map = null, esri = null, tt = null, roads = null, provider = 'esri', moving = false, timer = 0, lastZ = null;
  const cfg = () => o.cfg() || SC.cfgFrom(null);

  /* ---- Esri's tile map, read once a block, 2 at a time, after the map has been still for 300 ms ---- */
  function synth(b) { const n = b.w * b.h, d = new Uint8Array(n).fill(b.z <= cfg().esriEnd ? 1 : 0); cov.put(b, { data: d }); }
  function settle(b) { const w = waiters.get(b.key); if (w) { waiters.delete(b.key); w.forEach((f) => { try { f(); } catch (e) { /* a tile gone */ } }); } }
  function failBlock(b, why) { cov.failed = true; synth(b); if (!failLogged) { failLogged = true; o.log('sat.esri.tilemap.unread', { why }); } if (++fails >= 3) deadMap = true; }
  async function readBlock(b) {
    running++; asked.add(b.key);
    const ac = new AbortController(), to = setTimeout(() => ac.abort(), 5000);
    try {
      const r = await fetchFn(SC.tilemapUrl(b), { mode: 'cors', credentials: 'omit', signal: ac.signal });
      let j = null; if (r.status === 200) { try { j = await r.json(); } catch (e) { j = null; } }
      const p = SC.parseTilemap(b, r.status, j);
      if (p) { cov.put(b, p); fails = 0; } else failBlock(b, `status ${r.status}`);
    } catch (e) { failBlock(b, e && e.name === 'AbortError' ? 'timeout' : 'network'); }
    finally { clearTimeout(to); running--; settle(b); PUMPS.forEach((f) => f()); }
  }
  function inView(b) {
    if (!map) return false; const pb = map.getPixelBounds(), s = 2 ** (map.getZoom() - b.z) * 256;
    const x0 = Math.floor(pb.min.x / s) - 1, x1 = Math.floor(pb.max.x / s) + 1, y0 = Math.floor(pb.min.y / s) - 1, y1 = Math.floor(pb.max.y / s) + 1;
    return !(b.col + b.w < x0 || b.col > x1 || b.row + b.h < y0 || b.row > y1);
  }
  function pump() {
    if (moving) return;
    for (const k of [...wanted]) {
      if (running >= 2) return;
      wanted.delete(k); if (asked.has(k) || cov.has(k)) { settle(blockKey(k)); continue; }
      const b = blockKey(k);
      if (deadMap) { synth(b); settle(b); continue; }
      if (!inView(b)) continue; // the map moved on: asked again when needed
      readBlock(b);
    }
  }
  const blockKey = (k) => { const [z, row, col] = k.split('/').map(Number); return SC.blockOf(z, col, row); };
  function kick() { clearTimeout(timer); if (!moving) timer = setTimeout(pump, 300); }
  /** Resolves when Esri's word on tile (z, x, y) is known (or read failed). */
  function need(z, x, y) {
    if (z <= COV_FLOOR || cov.get(z, x, y) !== undefined) return Promise.resolve();
    const b = SC.blockOf(z, x, y);
    return new Promise((res) => { const w = waiters.get(b.key) || []; w.push(res); waiters.set(b.key, w); if (!asked.has(b.key)) { wanted.add(b.key); kick(); } });
  }
  /** Esri's deepest real level over tile c, once known. */
  async function deepestFor(c) {
    for (let i = 0; i < 25; i++) { const d = SC.deepestOf(cov, c.z, c.x, c.y, cfg().esriEnd, false); if (d.sure) return d.level; const k = c.z - d.level; await need(d.level, c.x >> k, c.y >> k); }
    return Math.min(c.z, cfg().esriEnd);
  }

  /* ---- a tile drawn from Esri: its own, or its deepest real level enlarged ---- */
  function drawEsri(tile, c, done, level) {
    const k = c.z - level, img = document.createElement('img'), n = 2 ** k;
    img.alt = ''; img.setAttribute('role', 'presentation'); img.draggable = false;
    img.style.cssText = k ? `position:absolute;left:${-(c.x - ((c.x >> k) << k)) * 256}px;top:${-(c.y - ((c.y >> k) << k)) * 256}px;width:${256 * n}px;height:${256 * n}px;max-width:none` : 'width:256px;height:256px';
    img.onload = () => { if (!tile._dead) done(null, tile); };
    img.onerror = () => { if (tile._dead) return; if (level > 0) { img.remove(); drawEsri(tile, c, done, level - 1); } else done(new Error('esri'), tile); };
    img.src = SC.fill(SC.ESRI_TILE, { z: level, x: c.x >> k, y: c.y >> k });
    tile.textContent = ''; tile.appendChild(img);
  }
  const box = () => { const t = document.createElement('div'); t.style.cssText = 'overflow:hidden;width:256px;height:256px'; return t; };
  const EsriLayer = L.TileLayer.extend({
    createTile(c, done) { const t = box(); deepestFor(c).then((lv) => { if (!t._dead) drawEsri(t, c, done, lv); }, () => { if (!t._dead) drawEsri(t, c, done, Math.min(c.z, 12)); }); return t; },
  });

  /* ---- TomTom ---- */
  const tail = () => SC.keyTail(o.key());
  function guard() { return SC.guardOf(o.guardGet()); }
  function pausedNow() { return SC.pausedNow(o.guardGet(), Date.now(), tail()); }
  function sayPause(p) { const id = `${p.why}:${p.until}`; if (pauseSaid === id) return; pauseSaid = id; o.toast(SC.pauseText(p.why === 'quota' || p.why === 'rateday' ? 'day' : p.why), 6000); o.log('sat.tomtom.paused', { why: p.why }); }
  function pauseFor(why, until) { const g = guard(); g.pause = { why, until, tail: tail() }; g.probe = true; o.guardSet(g); sayPause(g.pause); later(); }
  /** May a TomTom request of this kind go now? (no network use otherwise) */
  function mayAsk(kind) {
    if (!o.key() || !o.usable() || !cfg().on || (typeof navigator !== 'undefined' && navigator.onLine === false)) return false;
    if (o.agreed && !o.agreed()) return false; // never before the user agreed to TomTom's terms
    const p = pausedNow(); if (p) { sayPause(p); return false; }
    if (kind !== 'oth') { const h = SC.capHit(o.useGet(), cfg(), kind, Date.now()); if (h) { pauseFor(h.why, h.until); return false; } }
    return true;
  }
  /** One TomTom request (counted) through the queue → { status, blob } | null (not asked, dropped or failed). */
  function ttGet(url, kind, alive, signal) {
    if (!mayAsk(kind)) return Promise.resolve(null);
    if (guard().probe) { if (probeBusy) return Promise.resolve(null); probeBusy = true; }
    const probe = guard().probe;
    const one = async (retried) => {
      if (!mayAsk(kind)) return null;
      o.useSet(SC.useAdd(o.useGet(), kind, Date.now()));
      let r;
      try { r = await fetchFn(url, { headers: { 'TomTom-Api-Key': o.key() }, cache: 'no-store', credentials: 'omit', mode: 'cors', signal }); }
      catch (e) { if (e && e.name === 'AbortError') return null; o.log('sat.tomtom.neterr', { kind }); return null; }
      const body = r.status === 429 || r.status === 401 || r.status === 403 ? await r.text().catch(() => '') : '';
      if (r.status === 429) o.log('sat.tomtom.429', { kind: SC.kind429(body, r.headers) }); // quota or rate (no key, no URL)
      const a = SC.onAnswer(o.guardGet(), r.status, Date.now(), tail(), body, r.headers, retried);
      o.guardSet(a.g);
      if (a.act === 'pause') { sayPause(a.pause); if (a.pause.why === 'key') o.log('sat.tomtom.keyrefused', { status: r.status }); later(); return null; }
      if (a.act === 'retry') { await new Promise((res) => setTimeout(res, 2000)); return alive() ? one(true) : null; }
      if (a.act === 'fail') return null;
      if (a.act === 'noimg') return { status: r.status, blob: null };
      return { status: r.status, blob: await r.blob(), type: r.headers.get('content-type') || '' };
    };
    return q.add({ alive, go: () => one(false) }).finally(() => { if (probe) probeBusy = false; });
  }
  /** Is this picture one colour (TomTom's "no imagery")? */
  function uniform(img) {
    try { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'); g.drawImage(img, 0, 0, 16, 16); const d = g.getImageData(0, 0, 16, 16).data; let s = 0, s2 = 0; const n = d.length / 4; for (let i = 0; i < d.length; i += 4) { const v = (d[i] + d[i + 1] + d[i + 2]) / 3; s += v; s2 += v * v; } const m = s / n; return s2 / n - m * m < 4; } catch (e) { return false; }
  }
  function noteNoImg(c, none) {
    const b = SC.blockOf(c.z, c.x, c.y), e = noimg.get(b.key) || { n: 0, bad: 0 }; e.n++; if (none) e.bad++; noimg.set(b.key, e);
    if (e.n >= 4 && e.bad / e.n > 0.5 && !ttDead.has(b.key)) { ttDead.add(b.key); o.log('sat.tomtom.noimagery', {}); later(); }
  }
  const TTLayer = L.TileLayer.extend({
    createTile(c, done) {
      const t = box(), alive = () => !t._dead && !!map && provider === 'tomtom';
      t._ac = new AbortController();
      const esriHere = () => deepestFor(c).then((lv) => { if (!t._dead) drawEsri(t, c, done, lv); });
      if (c.z < cfg().fromZoom) { esriHere(); return t; } // (zoomed out: Esri, until the choice is made again)
      ttGet(urlOf(SC.TT_SAT, c), 'sat', alive, t._ac.signal).then((r) => {
        if (t._dead) return;
        if (!r || !r.blob || SC.noImagery(r.status, r.type, r.blob.size, false)) { if (r) noteNoImg(c, true); return esriHere(); }
        const img = document.createElement('img'); img.alt = ''; img.setAttribute('role', 'presentation'); img.style.cssText = 'width:256px;height:256px';
        t._ou = URL.createObjectURL(r.blob);
        img.onload = () => { if (t._dead) return; if (uniform(img)) { noteNoImg(c, true); URL.revokeObjectURL(t._ou); t._ou = null; img.remove(); return esriHere(); } noteNoImg(c, false); done(null, t); };
        img.onerror = () => { if (t._dead) return; esriHere(); };
        img.src = t._ou; t.appendChild(img);
      }, () => { if (!t._dead) esriHere(); });
      return t;
    },
  });
  /* ---- roads and names on TomTom's close-ups: Orbis vector tiles, drawn by protomaps-leaflet ---- */
  const ROAD = { motorway: 6, trunk: 5.5, primary: 5, secondary: 4.2, tertiary: 3.6, street: 2.6, service: 1.8, track: 1.4, path: 1.1, pedestrian: 1.6, bus: 2 };
  const roadW = (f) => ROAD[String(f.props.category || '').replace(/_link$/, '')] || 2;
  const roadC = (f) => { const c = String(f.props.category || '').replace(/_link$/, ''); return c === 'motorway' || c === 'trunk' ? '#ffd27a' : c === 'primary' || c === 'secondary' ? '#fff1b8' : '#ffffff'; };
  function roadsLayer() {
    const P = window.protomapsL; if (!P || !P.leafletLayer) return null;
    try {
      const src = { getZxy: async (z, x, y, signal) => { const r = await ttGet(urlOf(SC.TT_VEC, { z, x, y }), 'vec', () => !!map && provider === 'tomtom' && !!roads, signal); return r && r.blob ? { data: await r.blob.arrayBuffer() } : undefined; } };
      const paintRules = [
        { dataLayer: 'roads', symbolizer: new P.LineSymbolizer({ color: 'rgba(0,0,0,0.55)', width: (z, f) => roadW(f) * (z >= 18 ? 1.6 : 1.1) + 2 }) },
        { dataLayer: 'roads', symbolizer: new P.LineSymbolizer({ color: (z, f) => roadC(f), width: (z, f) => roadW(f) * (z >= 18 ? 1.6 : 1.1) }) },
      ];
      const labelRules = [
        { dataLayer: 'roads', symbolizer: new P.LineLabelSymbolizer({ labelProps: ['name_en', 'name'], fill: '#ffffff', stroke: '#000000', width: 3, font: '600 12px sans-serif' }), filter: (z, f) => !!(f.props.name || f.props.name_en) },
        { dataLayer: 'places', symbolizer: new P.CenteredTextSymbolizer({ labelProps: ['name_en', 'name'], fill: '#ffffff', stroke: '#000000', width: 3, font: '700 13px sans-serif' }) },
      ];
      return P.leafletLayer({ url: src, paintRules, labelRules, maxDataZoom: 16, maxZoom: 21, devicePixelRatio: Math.min(2, window.devicePixelRatio || 1), attribution: '' });
    } catch (e) { o.log('sat.tomtom.roads.failed', { msg: String(e && e.message || e).slice(0, 120) }); return null; }
  }

  /* ---- the choice, and the hand-over ---- */
  function viewTiles() { const z = map.getZoom(), tz = SC.tileZoom(z), pb = map.getPixelBounds(), s = 2 ** (z - tz) * 256; return { z, tz, tiles: SC.tilesIn({ minX: Math.floor(pb.min.x / s), minY: Math.floor(pb.min.y / s), maxX: Math.floor((pb.max.x - 1) / s), maxY: Math.floor((pb.max.y - 1) / s) }) }; }
  function ttUsable(v) {
    if (!o.key() || !o.usable() || !cfg().on || pausedNow() || (typeof navigator !== 'undefined' && navigator.onLine === false)) return false;
    const mid = v.tiles[Math.floor(v.tiles.length / 2)]; return !(mid && ttDead.has(SC.blockOf(v.tz, mid.x, mid.y).key));
  }
  let evalTimer = 0;
  function later() { clearTimeout(evalTimer); evalTimer = setTimeout(evaluate, 320); }
  async function evaluate() {
    if (!map) return;
    const v = viewTiles(), zoomedOut = lastZ !== null && v.z < lastZ; lastZ = v.z;
    const use = ttUsable(v);
    if (v.tz > COV_FLOOR) await Promise.all(v.tiles.slice(0, 60).map((t) => need(v.tz, t.x, t.y))); // (the blocks Esri's tiles on screen wait for anyway)
    if (!map) return;
    const d = SC.decide({ z: v.z, tiles: v.tiles, cov, cfg: cfg(), failed: false, current: provider, zoomedOut, ttUsable: use });
    if (d.use === 'esri' && !enlargedSaid && !pausedNow() && v.tiles.length && v.tiles.every((t) => SC.esriHas(cov, v.tz, t.x, t.y, cfg().esriEnd, false) === 0)) { enlargedSaid = true; o.toast('No closer imagery here, showing the closest Esri has.'); } // the whole screen enlarged: said once a session
    if (d.use === provider) return;
    if (d.use === 'tomtom') {
      if (o.agreed && !o.agreed()) { if (termsAsked || !o.askTerms) return; termsAsked = true; const ok = await o.askTerms(); if (!ok) return; termsAsked = false; }
      if (!map || !ttUsable(viewTiles())) return;
      swap('tomtom');
    } else swap('esri');
  }
  function swap(to) {
    const outE = to === 'tomtom' ? esri : null, outT = to === 'tomtom' ? null : tt, outR = to === 'tomtom' ? null : roads;
    const inc = to === 'tomtom' ? (tt = new TTLayer('', ttOpts())) : (esri = new EsriLayer('', esriOpts()));
    inc.on('tileunload', unload); provider = to;
    if (to === 'tomtom') { if (!captionAsked) getCaption(); inc.options.attribution = SC.ttAttr(caption); }
    let gone = false; const drop = () => {
      if (gone) return; gone = true;
      [outE, outT, outR].forEach((l) => { if (l && map && map.hasLayer(l)) map.removeLayer(l); });
      if (outE && esri === outE) esri = null; if (outT && tt === outT) tt = null; if (outR && roads === outR) roads = null;
    };
    inc.once('tileload', drop); inc.once('load', drop); setTimeout(drop, 8000); // the outgoing layer stays until the first tiles of the new one are in
    inc.addTo(map); if (inc.bringToBack) inc.bringToBack();
    if (to === 'tomtom') {
      if (o.roads() && !roads) { roads = roadsLayer(); if (roads) roads.addTo(map); }
      if (firstTT) { firstTT = false; o.toast('Closer imagery here comes from TomTom.', 3500); }
      o.log('sat.provider', { p: 'tomtom' });
    } else o.log('sat.provider', { p: 'esri' });
    o.onProvider(to);
  }
  async function getCaption() {
    captionAsked = true;
    const r = await ttGet(SC.TT_CAPTION, 'oth', () => true);
    if (!r || !r.blob) return;
    try { const j = JSON.parse(await r.blob.text()); caption = String(j.copyrightsCaption || ''); } catch (e) { caption = ''; }
    if (tt && map && map.hasLayer(tt) && map.attributionControl) { map.attributionControl.removeAttribution(tt.options.attribution); tt.options.attribution = SC.ttAttr(caption); map.attributionControl.addAttribution(tt.options.attribution); }
  }
  const esriOpts = () => ({ maxZoom: 21, maxNativeZoom: 19, tileSize: 256, attribution: SC.ESRI_ATTR });
  const ttOpts = () => ({ maxZoom: 21, maxNativeZoom: 19, tileSize: 256, keepBuffer: 1, updateWhenZooming: false, updateWhenIdle: true, detectRetina: false, attribution: SC.TT_FALLBACK });
  const unload = (e) => { e.tile._dead = true; if (e.tile._ac) try { e.tile._ac.abort(); } catch (x) { /* done */ } if (e.tile._ou) { URL.revokeObjectURL(e.tile._ou); e.tile._ou = null; } };

  const Layer = L.Layer.extend({
    onAdd(m) {
      PUMPS.add(pump); map = m; provider = 'esri'; lastZ = null; esri = new EsriLayer('', esriOpts()); esri.on('tileunload', unload); esri.addTo(m); esri.bringToBack();
      m.on('movestart zoomstart', onStart); m.on('moveend zoomend', onEnd); o.onProvider('esri'); later();
    },
    onRemove(m) {
      m.off('movestart zoomstart', onStart); m.off('moveend zoomend', onEnd);
      [esri, tt, roads].forEach((l) => { if (l && m.hasLayer(l)) m.removeLayer(l); }); esri = tt = roads = null; map = null; PUMPS.delete(pump); if (!PUMPS.size) q.clear(); clearTimeout(timer); clearTimeout(evalTimer);
    },
    bringToBack() { [esri, tt].forEach((l) => { if (l && l.bringToBack) l.bringToBack(); }); return this; },
    provider: () => provider,
    /** The settings changed (switches, the sheet's answer, a pause lifted): choose again; roads on/off. */
    refresh() { if (!map) return; if (provider === 'tomtom') { if (o.roads() && !roads) { roads = roadsLayer(); if (roads) roads.addTo(map); } else if (!o.roads() && roads) { map.removeLayer(roads); roads = null; } } later(); },
    /** For Administration: is Esri's tile map readable (null: not tried yet). */
    esriReadable: () => (asked.size ? !cov.failed : null),
    _cov: cov, _queue: q,
  });
  function onStart() { moving = true; clearTimeout(timer); }
  function onEnd() { moving = false; kick(); later(); }
  return new Layer();
}
/** A new session of the website (tests): what was known and said is forgotten. */
function reset() { cov.clear(); cov.failed = false; asked.clear(); waiters.clear(); running = 0; fails = 0; deadMap = false; failLogged = false; termsAsked = false; enlargedSaid = false; firstTT = true; caption = ''; captionAsked = false; pauseSaid = ''; probeBusy = false; ttDead.clear(); noimg.clear(); q.clear(); }
/** Ask the terms again this session (the user agreed later in Settings). */
function termsAgain() { termsAsked = false; }
window.GeSatMap = { layer, reset, termsAgain, coverage: cov };
})();
