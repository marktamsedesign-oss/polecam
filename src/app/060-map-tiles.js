  /* ================= map tiles (cached in IndexedDB) ================= */
  /* Online street map: several free tile servers; when one stops answering the app moves to the next (or the user picks one). */
  const STREET_SOURCES = [
    { id: 'osm', name: 'OpenStreetMap', url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png', max: 19, attr: '© OpenStreetMap contributors', key: 'street' },
    { id: 'carto', name: 'CARTO Voyager', url: 'https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png', max: 19, attr: '© OpenStreetMap contributors © CARTO', key: 'carto' },
    { id: 'esri', name: 'Esri World Street Map', url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', max: 19, attr: 'Map © Esri, HERE, Garmin, OpenStreetMap contributors', key: 'esristreet' },
  ];
  const SAT_SOURCE = { id: 'sat', name: 'Esri World Imagery', url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', max: 19, attr: 'Imagery © Esri' };
  const streetState = { auto: 0, fails: 0, ok: 0, failed: 0, lastWarn: 0, lastOk: 0 };
  let streetStuck = null; // ((2.45.45, offline) set with the layers (goOfflineIfPossible): the online map does not come → the offline map, where a pack covers the place)
  /** The street source in use: the one chosen in Settings, or the first one still answering. */
  function streetSource() {
    const want = S.streetSrc && S.streetSrc !== 'auto' ? STREET_SOURCES.find((x) => x.id === S.streetSrc) : null;
    return want || STREET_SOURCES[Math.min(streetState.auto, STREET_SOURCES.length - 1)];
  }
  const SOURCES = { get street() { const x = streetSource(); return { url: x.url, max: x.max, attr: x.attr }; }, satellite: { url: SAT_SOURCE.url, max: SAT_SOURCE.max, attr: SAT_SOURCE.attr } };
  const TILE_KEEP_MS = 7 * 24 * 3600 * 1000;
  const SITE = window.POLECAM_SITE || new URL('./', location.href).href;
  const APP_VER = '2.45.88';
  /* v2.43: the beta app. G-eSAA Beta is the same code built from the beta branch: its APK build sets GESAA_CHANNEL (and a
     different Android app ID, so it installs beside G-eSAA with its own projects); the beta website runs on its own address. */
  const APP_BETA = '7.86'; // which beta of APP_VER this is (shown only in G-eSAA Beta)
  const BETA = BETA_APP; // the beta APK, the beta website (…/beta/)
  const APP_NAME = BETA ? 'G-eSAA Beta' : 'G-eSAA';
  const VER_LABEL = BETA ? `${APP_VER} beta ${APP_BETA}` : APP_VER;
  /* The APK shows its screens from https://localhost, and OpenStreetMap's tile servers refuse map requests from such pages.
     In the APK the tiles are therefore fetched by Android itself, identified as PoleCam (OSM asks apps to identify themselves). */
  const APP_UA = () => `G-eSAA/${APP_VER}${BETA ? '-beta' : ''} (+${SITE})`;
  function b64ToBytes(b) { const s = atob(b); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  function nativeBytes(d) {
    if (typeof d === 'string') return b64ToBytes(d.replace(/^data:[^,]*,/, ''));
    if (d instanceof ArrayBuffer) return new Uint8Array(d);
    if (d && d.buffer instanceof ArrayBuffer) return new Uint8Array(d.buffer);
    throw new Error('Unexpected download data');
  }
  /** GET through Android's own HTTP stack (no browser restrictions); data comes back as base64 for binary responses. */
  const nativeGet = (url, headers, responseType) => nativeCall('CapacitorHttp', 'request',
    { url, method: 'GET', headers: { 'User-Agent': APP_UA(), ...(headers || {}) }, responseType: responseType || 'blob', connectTimeout: 20000, readTimeout: 60000 });
  const tileUrl = (src, z, x, y) => SOURCES[src].url.replace('{z}', z).replace('{x}', x).replace('{y}', y);
  /* Tile requests: at most TILE_PAR at a time, newest first (the view the user is looking at now), tiles that left the
     screen are dropped, and nothing new starts while the app is saving. */
  const TILE_PAR = 8, TILE_MS = 15000; let tileBusy = 0; const tileQueue = [];
  const STREET_SLOW_MS = 8000; // ((2.45.45, offline) no street tile for this long: the online map is taken as not coming)
  function pumpTiles() {
    while (!tileHold && tileBusy < TILE_PAR && tileQueue.length) {
      const j = tileQueue.pop();
      if (j.alive && !j.alive()) { j.res(false); continue; }
      tileBusy++; j.res(true);
    }
  }
  const tileSlot = (alive) => new Promise((res) => { tileQueue.push({ res, alive }); pumpTiles(); });
  const tileFree = () => { tileBusy = Math.max(0, tileBusy - 1); pumpTiles(); };
  /** One tile image. Only OpenStreetMap in the APK goes through Android's HTTP stack (OSM refuses the APK's localhost page);
      everything else is a plain browser request, which keeps the bytes off the app's main thread. */
  async function getTileBlob(url, viaNative) {
    if (viaNative) {
      const r = await withTimeout(nativeGet(url, null, 'blob'), TILE_MS, 'timeout');
      if (r.status !== 200) throw new Error(`HTTP ${r.status}`);
      return new Blob([nativeBytes(r.data)], { type: 'image/png' });
    }
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), TILE_MS);
    try {
      const r = await fetch(url, { mode: 'cors', credentials: 'omit', signal: ctl.signal });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.blob();
    } catch (e) { throw new Error(e.name === 'AbortError' ? 'timeout' : e.message || String(e)); } finally { clearTimeout(t); }
  }
  function streetFailed() {
    streetState.fails++; streetState.failed++;
    if (streetState.fails < 6) return;
    streetState.fails = 0;
    const auto = !S.streetSrc || S.streetSrc === 'auto';
    if (auto && streetState.auto < STREET_SOURCES.length - 1) {
      const from = STREET_SOURCES[streetState.auto].name; streetState.auto++;
      toast(`Street map: ${from} is not answering — trying ${streetSource().name}`, 4000);
      if (mainBase && mainBase.options && mainBase.options.src === 'street') mainBase.redraw();
      if (pinBase && pinBase.options && pinBase.options.src === 'street') pinBase.redraw();
    } else if (navigator.onLine !== false && Date.now() - streetState.lastWarn > 300000) { // the browser believes it is online, yet no server answers
      streetState.lastWarn = Date.now();
      toast(shownPacks().length ? 'Map servers not reachable — switch to the offline map (layers button)' : 'Map servers not reachable: check the internet connection, or get an offline map pack', 5000);
    }
  }
  async function fetchTile(src, z, x, y, alive) {
    // Satellite imagery is never stored: Esri allows offline imagery only in its own ArcGIS apps.
    if (src === 'satellite') return null;
    const ssrc = streetSource(), k = `${ssrc.key}/${z}/${x}/${y}`;
    let hit = null;
    try { hit = await dbGet('tiles', k); } catch (e) { /* ignore */ }
    // Viewed tiles are reused for 7 days (the tile servers' caching rules), then refreshed; a stale tile is still shown when the server fails.
    if (hit && Date.now() - (hit.t || 0) < TILE_KEEP_MS) return hit.blob;
    if (hit && navigator.onLine === false) return hit.blob; // the browser is sure there is no connection
    if (!(await tileSlot(alive))) return hit ? hit.blob : null; // the tile left the screen while waiting
    const slow = setTimeout(() => { if (Date.now() - streetState.lastOk > STREET_SLOW_MS && streetStuck) streetStuck('slow'); }, STREET_SLOW_MS); // ((2.45.45, offline) the phone shows a signal, no data comes)
    try {
      const url = ssrc.url.replace('{z}', z).replace('{x}', x).replace('{y}', y), viaNative = NATIVE && ssrc.id === 'osm';
      const blob = await getTileBlob(url, viaNative);
      streetState.fails = 0; streetState.ok++; streetState.lastOk = Date.now();
      dbPut('tiles', { k, blob, t: Date.now() }).catch(() => {});
      return blob;
    } catch (e) {
      streetFailed();
      if (!/^HTTP /.test(e.message || '') && Date.now() - streetState.lastOk > STREET_SLOW_MS && streetStuck) streetStuck(e.message); // (no answer at all; a server's own error is not that)
      return hit ? hit.blob : null;
    } finally { clearTimeout(slow); tileFree(); }
  }
  /** Tries one small tile from every map server, for the Maps screen ("why is the map blank?"). */
  async function mapCheck() {
    const out = [];
    for (const src of STREET_SOURCES.concat([SAT_SOURCE])) {
      const url = src.url.replace('{z}', 6).replace('{x}', 54).replace('{y}', 30), t0 = Date.now(); // a tile over Mindanao
      try { const b = await withTimeout(getTileBlob(url, NATIVE && src.id === 'osm'), 12000, 'timeout'); out.push({ src, ok: b.size > 0, ms: Date.now() - t0 }); }
      catch (e) { out.push({ src, ok: false, ms: Date.now() - t0, err: e.message || String(e) }); }
    }
    return out;
  }
  const CachedLayer = L.TileLayer.extend({
    createTile(coords, done) {
      const img = document.createElement('img');
      img.alt = ''; img.setAttribute('role', 'presentation');
      img.onload = () => done(null, img);
      img.onerror = (e) => done(e, img);
      const src = this.options.src;
      // Satellite imagery is loaded by the browser itself (never stored, Esri terms); street tiles go through the cache.
      if (src === 'satellite') { img.src = tileUrl(src, coords.z, coords.x, coords.y); return img; }
      fetchTile(src, coords.z, coords.x, coords.y, () => !img._dead).then((blob) => {
        if (img._dead) return;
        if (blob) { img._ou = URL.createObjectURL(blob); img.src = img._ou; }
        else done(new Error('offline'), img);
      });
      return img;
    },
  });
  /* (beta 7.60, satellite close-ups) The owner (17 Dec 2026): "esri will be the main satellite service and tomtom will takeover if the tiles on a
     specific zoom is not available on the esri and is available on the tomtom." Satellite on the main map and on the pin's map is one layer
     (vendor/satclose/satmap.js): Esri, its missing tiles drawn from its deepest real level, and TomTom's close-ups where Esri has none at that zoom.
     TomTom only when the online sheet turns it on and sends the key (sheet v2.43.12), the user agreed to TomTom's terms and kept close-ups on,
     the phone is online and nothing paused it; counted per UTC day and month (S.ttUse), capped (the sheet's caps), the counts sent to the sheet
     at sync (S.ttSend, the "Map use" tab). The key: in memory and its own storage (TT_KEY_STORE), never in S, a backup, a share or a log
     (logScrub), shown as "…" and its last 4 characters. Never in the Drawing, the vicinity or CEF map, exports, packs or the Globe. */
  const SAT = window.GeSatCore;
  const TT_KEY_STORE = `${STORE}.ttkey`;
  let ttKey = (() => { try { return localStorage.getItem(TT_KEY_STORE) || ''; } catch (e) { return ''; } })();
  function ttKeySet(k) {
    const v = String(k || '').trim().slice(0, 200); if (v === ttKey) return; ttKey = v;
    try { if (v) localStorage.setItem(TT_KEY_STORE, v); else localStorage.removeItem(TT_KEY_STORE); } catch (e) { /* kept in memory */ }
  }
  if (SAT) logScrub = (v) => (ttKey ? SAT.scrubAny(v, ttKey) : v);
  /** The sheet's TomTom settings (sheet v2.43.12, of this phone's online sheet), or null: TomTom off. */
  function ttCfg() { try { const c = S.cloud, t = c && c.tt; return SAT && t && c.src === sheetUrl() ? SAT.cfgFrom(t) : null; } catch (e) { return null; } }
  const ttTermsKey = () => ((S.user && S.user.email) || 'phone').toLowerCase();
  const ttAgreed = () => !!(S.ttTerms && S.ttTerms[ttTermsKey()] === (SAT && SAT.TERMS_URL));
  const ttDeclined = () => !!(S.ttTermsNo && S.ttTermsNo[ttTermsKey()] === (SAT && SAT.TERMS_URL)); // Not now: asked again only from Settings → Maps
  /** TomTom may be asked (apart from the zoom, the caps and the pauses): the admin's switch, a key, online, the user's switch, the terms. */
  const ttUsable = (forTerms) => { const c = ttCfg(); return !!(c && c.on && ttKey && navigator.onLine !== false && S.ttClose !== false && (forTerms || ttAgreed())); };
  let ttTermsOpen = null;
  /** The terms screen before the first TomTom request (once per user; again only when the link changes). */
  function ttAskTerms(fromSettings) {
    if (ttAgreed()) return Promise.resolve(true);
    if (!ttUsable(true) || (ttDeclined() && fromSettings !== true)) return Promise.resolve(false);
    if (ttTermsOpen) return ttTermsOpen;
    ttTermsOpen = (async () => {
      for (;;) {
        const v = await ask('TomTom close-ups', `Where Esri has no closer imagery, the satellite map can show TomTom's satellite close-ups, with roads and names. They need internet and are never kept on this ${DEV} or put in any export. TomTom's end-user terms apply: ${SAT.TERMS_URL}\n\nAgree to use TomTom's close-ups? (Not now: Esri only; Settings → Maps asks again.)`,
          [{ label: 'Read the terms', value: 'read', row: true }, { label: 'Not now', value: false, row: true }, { label: 'Agree', value: true, primary: true, row: true }]);
        if (v === 'read') { try { openExternal(SAT.TERMS_URL); } catch (e) { window.open(SAT.TERMS_URL, '_blank', 'noopener'); } continue; }
        if (v === true) { S.ttTerms = { ...(S.ttTerms || {}), [ttTermsKey()]: SAT.TERMS_URL }; if (S.ttTermsNo) delete S.ttTermsNo[ttTermsKey()]; persist(); LOG.info('sat.tomtom.terms', { agreed: true }); }
        else { S.ttTermsNo = { ...(S.ttTermsNo || {}), [ttTermsKey()]: SAT.TERMS_URL }; persist(); LOG.info('sat.tomtom.terms', { agreed: false }); }
        renderTT(); return v === true;
      }
    })().finally(() => { ttTermsOpen = null; });
    return ttTermsOpen;
  }
  const satLayers = new Set();
  /** The satellite layer of a live map (the main map, the pin's map): Esri with TomTom's close-ups. */
  function satLayer(which) {
    if (!SAT || !window.GeSatMap) return null;
    const l = window.GeSatMap.layer({
      cfg: ttCfg, key: () => ttKey, usable: () => ttUsable(true), agreed: ttAgreed, roads: () => S.ttRoads !== false,
      askTerms: ttAskTerms, useGet: () => S.ttUse, useSet: (u) => { S.ttUse = u; persist(); renderTTUse(); },
      guardGet: () => S.ttGuard, guardSet: (g) => { S.ttGuard = g; persist(); },
      toast: (m, ms) => { try { toast(m, ms || 4000); } catch (e) { /* early */ } },
      log: (ev, d) => LOG.info(ev, d),
      onProvider: (p) => { l._prov = p; try { satPill(); if (which === 'pin') pinAttr(p); } catch (e) { /* before the pin's map */ } },
    });
    l._which = which; satLayers.add(l); l.on('remove', () => satLayers.delete(l));
    return l;
  }
  /** The pin's map shows no attribution, except TomTom's while its close-ups are on screen. */
  let pinAttrCtl = null;
  function pinAttr(p) {
    if (!pinMap) return;
    if (p === 'tomtom' && !pinAttrCtl) { pinAttrCtl = L.control.attribution({ prefix: false }).addTo(pinMap); }
    else if (p !== 'tomtom' && pinAttrCtl) { pinMap.removeControl(pinAttrCtl); pinAttrCtl = null; }
  }
  /** The layer pill: "Satellite" or "Satellite · TomTom" (the pin's map). */
  function satPill() {
    const el = $('pinLayerName'); if (!el || S.base !== 'satellite') return;
    const pl = [...satLayers].find((l) => l._which === 'pin'); el.textContent = pl && pl._prov === 'tomtom' ? 'Satellite · TomTom' : 'Satellite';
  }
  /** The switches, the sheet's answer or a pause changed: every satellite layer chooses again. */
  function ttRefresh() { satLayers.forEach((l) => { try { l.refresh(); } catch (e) { /* gone */ } }); }
  function baseLayer(src, live) {
    if (src === 'offline') { const o = offlineLayer(); if (o) return o; src = 'street'; }
    if (src === 'satellite' && live) { const sl = satLayer(live); if (sl) return sl; }
    const l = new CachedLayer('', { src, maxZoom: 21, maxNativeZoom: SOURCES[src].max, attribution: SOURCES[src].attr });
    l.on('tileunload', (e) => { e.tile._dead = true; if (e.tile._ou) URL.revokeObjectURL(e.tile._ou); });
    return l;
  }

