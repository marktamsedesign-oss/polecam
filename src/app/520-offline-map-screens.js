  /* ================= offline map screen ================= */
  const areaLayer = L.layerGroup().addTo(map);
  function tilesFor(b, zmax) { // kept for older saved areas
    const out = [], lon2x = (lon, n) => Math.floor((lon + 180) / 360 * n), lat2y = (lat, n) => { const r = lat * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n); };
    for (let z = 13; z <= zmax; z++) { const n = 2 ** z; for (let x = lon2x(b[1], n); x <= lon2x(b[3], n); x++) for (let y = lat2y(b[2], n); y <= lat2y(b[0], n); y++) out.push([z, x, y]); }
    return out;
  }
  /** The packs' edges are not drawn (2.44.13): the packs shown join into one map, as the user sees it. Clears what an older version drew. */
  function drawAreas() { areaLayer.clearLayers(); }
  async function deleteArea(id) { S.areas = (S.areas || []).filter((x) => x.id !== id); persist(); } // older versions only
  const fmtMB = (b) => (b >= 1073741824 ? `${(b / 1073741824).toFixed(2)} GB` : `${Math.max(0.1, b / 1048576).toFixed(b < 10485760 ? 1 : 0)} MB`);
  const fmtDate8 = (d) => (/^\d{8}$/.test(d || '') ? new Date(`${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6, 8)}T00:00:00`).toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' }) : d || '');
  /* ---- where packs come from: Google Drive links (from the online sheet or pasted), a file on the phone, or a website ---- */
  const DRIVE_ID_RE = /^[A-Za-z0-9_-]{20,}$/;
  function driveId(link) {
    const t = String(link || '').trim();
    const m = /\/d\/([A-Za-z0-9_-]{20,})/.exec(t) || /[?&]id=([A-Za-z0-9_-]{20,})/.exec(t);
    return m ? m[1] : DRIVE_ID_RE.test(t) ? t : null;
  }
  const driveDownloadUrl = (id) => `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`;
  const driveViewUrl = (id) => `https://drive.google.com/file/d/${id}/view`;
  /** v2.35: the Drive API answers browsers (CORS) for files shared "Anyone with the link", with the admin's API key. */
  const driveApiUrl = (id, key) => `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}?alt=media&supportsAllDrives=true&key=${encodeURIComponent(key)}`;
  const webDriveKey = () => (!NATIVE && pol().driveKey) || '';
  const webDriveFailed = new Set(); // Drive files whose one-tap download failed here: Open in Drive is offered again
  const DRIVE_HTML_ERR = 'Google Drive sent a web page instead of the map file. Set the file’s sharing to “Anyone with the link”, or open it in Drive, download it and use Import a pack file.';
  /** Opens a link outside the app (the APK hands it to the phone's browser). */
  /** beta 6.4: Google Street View at a spot, by a Google Maps URL (no API key, no cost): the Google Maps app on a phone, a new tab on a
      computer. Google shows the nearest panorama it has; where it has none, the map. */
  const streetViewUrl = (lat, lon) => `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${(+lat).toFixed(6)},${(+lon).toFixed(6)}`;
  function openExternal(url) { // ((beta 7.85) web pages only: whatever a file or the sheet says)
    try { const u = new URL(String(url || ''), location.href); if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error('no web address'); } catch (e) { toast('This link is not a web address', 3000); return; }
    const a = document.createElement('a'); a.href = url; a.rel = 'noopener';
    if (!NATIVE) a.target = '_blank';
    document.body.appendChild(a); a.click(); a.remove();
  }
  $('pinStreetView').addEventListener('click', () => { // beta 6.4: Street View at the pin as it sits now
    const c = pinMap && pinMap.getCenter(); if (!c || !Number.isFinite(c.lat)) { toast('No position for this record yet', 2500); return; }
    openExternal(streetViewUrl(c.lat, c.lng)); toast('Street View opens in Google Maps (where Google has none here, the map)', 3500);
  });
  /* beta 3.7: the icons of the map packs' buttons (the name shows on a long-press) */
  const PK_KIND = { Download: 'dl', Resume: 'dl', 'Download again': 'again', Repair: 'fix', Use: 'use', Show: 'show', 'Hide on the map': 'show', 'Show on the map': 'hide', Delete: 'del', Remove: 'del', Confirm: 'del', 'Open in Drive': 'drive', 'How to fix': 'help' };
  const PK_ICON = { dl: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3', again: 'M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
    fix: 'M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z', use: 'M12 2 2 7l10 5 10-5-10-5ZM2 17l10 5 10-5M2 12l10 5 10-5',
    show: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8ZM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
    hide: 'M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19M14.12 14.12a3 3 0 1 1-4.24-4.24M1 1l22 22', del: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6',
    drive: 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3', help: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3M12 17h.01' };
  let packIndex = null, packIndexErr = '';
  async function loadPackIndex() { // packs published with the website (older setup); quietly absent otherwise
    try {
      const r = await fetch(new URL('maps/index.json', SITE).href, { cache: 'no-store' });
      packIndex = r.ok ? await r.json() : null; packIndexErr = '';
    } catch (e) { packIndex = null; packIndexErr = navigator.onLine ? '' : 'Offline: connect to see map packs you can download'; }
  }
  /** Every pack this phone knows about: installed, listed in the online sheet, pasted Drive links, or the website list. */
  function packCatalog() {
    const byId = {};
    const add = (p) => { byId[p.id] = { ...(byId[p.id] || {}), ...p }; };
    ((packIndex && packIndex.packs) || []).forEach((p) => add({ id: p.id, name: p.name, size: p.size, date: p.date, bbox: p.bbox, maxzoom: p.maxzoom, url: new URL(`maps/${p.file || p.id + '.pmtiles'}`, SITE).href, from: 'website' }));
    ((S.cloud && S.cloud.packs) || []).forEach((p) => { const id = driveId(p.link); if (id) add({ id: `drive-${id}`, name: p.name || 'Map pack', size: p.sizeMB ? Math.round(p.sizeMB * 1048576) : undefined, sizeApprox: true, notes: p.notes, drive: id, from: 'sheet', ...(p.region ? { region: p.region } : {}) }); }); // (beta 3.8: + its region)
    (pol().packs || []).forEach((p) => add({ id: `drive-${p.d}`, name: p.n || 'Map pack', size: p.mb ? Math.round(p.mb * 1048576) : undefined, sizeApprox: true, drive: p.d, from: 'list' }));
    (S.packLinks || []).forEach((p) => add({ id: `drive-${p.drive}`, name: p.name, drive: p.drive, from: 'link' }));
    Object.values(S.packs).forEach((p) => { byId[p.id] = { ...(byId[p.id] || { id: p.id, name: p.name, size: p.size, date: p.date, bbox: p.bbox, maxzoom: p.maxzoom, from: 'phone' }), installed: p }; });
    return Object.values(byId);
  }
  function renderStreetInfo() {
    const cur = streetSource(), auto = !S.streetSrc || S.streetSrc === 'auto';
    $('streetSrc').value = auto ? 'auto' : S.streetSrc;
    $('streetInfo').textContent = `Using ${cur.name}${auto ? ' (automatic)' : ''} · this session: ${streetState.ok} tiles loaded, ${streetState.failed} failed${NATIVE ? ' · fetched by the Android app' : ''}.`;
  }
  $('streetSrc').addEventListener('change', () => {
    S.streetSrc = $('streetSrc').value; persist(); streetState.auto = 0; streetState.fails = 0;
    if (mainBase && mainBase.options.src === 'street') mainBase.redraw();
    if (pinBase && pinBase.options && pinBase.options.src === 'street') pinBase.redraw();
    renderStreetInfo(); toast(`Street map: ${streetSource().name}`, 2000);
  });
  $('mapCheckBtn').addEventListener('click', async () => {
    const out = $('mapCheckOut'); out.hidden = false; out.textContent = 'Testing map servers…'; $('mapCheckBtn').disabled = true;
    try {
      const res = await mapCheck();
      out.textContent = res.map((r) => `${r.src.name}: ${r.ok ? `OK, ${r.ms} ms` : `FAILED (${r.err || 'no image'})`}`).join('\n')
        + `\n${navigator.onLine === false ? `The ${DEV} reports no internet connection.` : ''}${res.some((r) => r.ok) ? '' : 'No map server answered: check mobile data / Wi-Fi, or use an offline map pack.'}`;
      const firstOk = res.findIndex((r) => r.ok && r.src.id !== 'sat');
      if (firstOk >= 0 && (!S.streetSrc || S.streetSrc === 'auto')) { streetState.auto = firstOk; streetState.fails = 0; if (mainBase && mainBase.options.src === 'street') mainBase.redraw(); }
    } finally { $('mapCheckBtn').disabled = false; renderStreetInfo(); }
  });
  /* (beta 7.60, satellite close-ups) Settings → Maps: the user's two switches and today's count; Administration → Setup › Maps: the status. */
  function renderTTUse() {
    if (!SAT || !$('ttUseLine')) return;
    const c = ttCfg(), u = SAT.useRoll(S.ttUse, Date.now());
    $('ttUseLine').textContent = `TomTom close-ups used today: ${u.d.sat} of ${c ? c.satDay : SAT.DEFAULTS.satDay} on this ${DEV}${u.d.vec ? ` (roads and names: ${u.d.vec} of ${c ? c.vecDay : SAT.DEFAULTS.vecDay})` : ''}`;
  }
  function renderTT() {
    if (!SAT || !$('ttClose')) return;
    const c = ttCfg(), p = SAT.pausedNow(S.ttGuard, Date.now(), SAT.keyTail(ttKey));
    const avail = !!(c && c.on && ttKey), on = avail && S.ttClose !== false && ttAgreed(); // (on once the admin turned it on and the user agreed to the terms)
    $('ttClose').checked = on; $('ttClose').disabled = !avail; $('ttRoads').checked = S.ttRoads !== false; $('ttRoads').disabled = !on;
    $('ttState').textContent = !c || !c.on || !ttKey ? 'Your admin has not turned TomTom close-ups on: the satellite map is Esri only.'
      : S.ttClose === false ? `Off on this ${DEV}: Esri only.` : !ttAgreed() ? (ttDeclined() ? 'TomTom\'s terms not agreed (Not now): Esri only. Tick the switch to read them again.' : 'TomTom\'s terms are asked the first time a close-up is needed.') : p ? `TomTom close-ups are ${SAT.pauseWhy(p)}.` : 'On: TomTom shows where Esri has no closer imagery.';
    renderTTUse();
    if ($('admMapsInfo')) renderAdmMaps();
  }
  function renderAdmMaps() {
    const c = ttCfg(), u = SAT.useRoll(S.ttUse, Date.now()), p = SAT.pausedNow(S.ttGuard, Date.now(), SAT.keyTail(ttKey)), g = SAT.guardOf(S.ttGuard), refused = !!(g.pause && g.pause.why === 'key' && g.pause.tail === SAT.keyTail(ttKey) && ttKey);
    const um = SAT.unsentMonth(S.ttUse, Date.now()), main = [...satLayers].find((l) => l._which === 'main'), er = main && main.esriReadable ? main.esriReadable() : null;
    $('admMapsInfo').textContent = [
      `TomTom close-ups: ${!c ? 'off (the online sheet sends no TomTom settings: script older than v2.43.12, or not read yet)' : c.on ? 'on' : 'off (online sheet: TomTom satellite is not Yes, or no key)'}`,
      `Key: ${ttKey ? SAT.keyTail(ttKey) : 'none'}${refused ? ' · TomTom refused the key' : ''}`,
      `Pause: ${SAT.pauseWhy(p)}`,
      `This ${DEV} today: ${u.d.sat} satellite, ${u.d.vec} roads, ${u.d.oth} other (caps ${c ? c.satDay : SAT.DEFAULTS.satDay} / ${c ? c.vecDay : SAT.DEFAULTS.vecDay})`,
      `This ${DEV} this month: ${u.m.sat} satellite, ${u.m.vec} roads, ${u.m.oth} other`,
      `Company this month: ${c ? c.monthSat + um.sat : um.sat} satellite, ${c ? c.monthVec + um.vec : um.vec} roads (caps ${c ? c.satMonth : SAT.DEFAULTS.satMonth} / ${c ? c.vecMonth : SAT.DEFAULTS.vecMonth})`,
      `Esri's tile map: ${er === null ? 'not read yet this session' : er ? 'readable' : 'could not be read (using "Esri ends at zoom")'}`,
      `From zoom ${c ? c.fromZoom : SAT.DEFAULTS.fromZoom}; never add a card and never buy a Prepaid Package.`,
    ].join('\n');
  }
  if ($('ttClose')) {
    $('ttClose').addEventListener('change', async () => {
      const want = $('ttClose').checked;
      if (want && !ttAgreed()) { const ok = await ttAskTerms(true); if (!ok) { renderTT(); return; } }
      S.ttClose = want; persist(); if (want && window.GeSatMap) window.GeSatMap.termsAgain(); LOG.info('sat.tomtom.switch', { on: want }); renderTT(); ttRefresh();
    });
    $('ttRoads').addEventListener('change', () => { S.ttRoads = $('ttRoads').checked; persist(); renderTT(); ttRefresh(); });
  }
  if ($('admMapsCheck')) $('admMapsCheck').addEventListener('click', async () => { // only when the admin taps it: one TomTom tile (counted) and one Esri tile-map read
    const out = $('admMapsOut'); out.hidden = false; out.textContent = 'Testing…'; $('admMapsCheck').disabled = true;
    const lines = [];
    try {
      const b = SAT.blockOf(15, 27450, 15060); // a block over Mindanao
      try { const r = await withTimeout(fetch(SAT.tilemapUrl(b), { mode: 'cors', credentials: 'omit' }), 8000, 'timeout'); const j = r.status === 200 ? await r.json().catch(() => null) : null; lines.push(`Esri's tile map: ${SAT.parseTilemap(b, r.status, j) ? 'readable' : `not readable (status ${r.status})`}`); }
      catch (e) { lines.push(`Esri's tile map: not readable (${e.message === 'timeout' ? 'no answer in 8 s' : 'no connection'})`); }
      if (!ttKey) lines.push('TomTom: no key (online sheet: TomTom satellite = Yes and TomTom key, then Sync)');
      else {
        S.ttUse = SAT.useAdd(S.ttUse, 'sat', Date.now()); persist();
        try {
          const r = await withTimeout(fetch(SAT.fill(SAT.TT_SAT, { z: 15, x: 27450, y: 15060 }), { headers: { 'TomTom-Api-Key': ttKey }, cache: 'no-store', credentials: 'omit', mode: 'cors' }), 10000, 'timeout');
          if (r.status === 401 || r.status === 403) { const g = SAT.guardOf(S.ttGuard); g.pause = { why: 'key', until: 0, tail: SAT.keyTail(ttKey) }; S.ttGuard = g; persist(); }
          else if (r.ok) { const g = SAT.guardOf(S.ttGuard); if (g.pause && g.pause.why === 'key') { g.pause = null; S.ttGuard = g; persist(); } }
          lines.push(`TomTom: ${r.ok ? 'OK' : r.status === 401 || r.status === 403 ? 'TomTom refused the key' : r.status === 429 ? 'too many requests or free use used up (429)' : `status ${r.status}`}`);
        } catch (e) { lines.push(`TomTom: no answer (${e.message === 'timeout' ? '10 s' : 'no connection'})`); }
      }
    } finally { out.textContent = lines.join('\n'); $('admMapsCheck').disabled = false; renderTT(); }
  });
  setTimeout(() => { try { renderTT(); } catch (e) { /* after start */ } }, 0);
  async function renderOffline() {
    renderStreetInfo(); renderTT(); // (beta 7.60, satellite close-ups)
    const list = $('packList'); list.innerHTML = '';
    const items = packCatalog();
    const listPacks = (pol().packs || []).length, sheetPacks = (S.cloud && S.cloud.packs && S.cloud.packs.length) || 0, own = !S.team || isAdmin();
    $('packSource').textContent = packIndexErr || (listPacks || sheetPacks ? `Map packs from the admin${S.team ? ` (list “${S.team.name}” v${S.team.rev}${sheetPacks ? ` · online sheet read ${fmtTime(S.cloud.at)}` : ''})` : ''}. Tap Sync for new ones.`
      : S.team ? 'No map packs from the admin yet. Tap Sync later, or ask your admin.' : `Map packs: import a file from this ${DEV}, or add a Google Drive link.`);
    $('packLinkBox').hidden = true; // v2.41: no Google Drive links typed on the phone (map packs come from the admin, or Import a pack file)
    if (own && S.team) $('packLinkHint').textContent = words13(`Links added here stay on this ${DEV}. To give a pack to everyone: Settings → Admin settings › Setup → Offline map packs.`);
    if (!items.length) list.innerHTML = '<p class="hint" style="margin:0">No map packs yet.</p>';
    // beta 3.7: two groups, the map packs (the map with no signal) and the road packs (for the plan drawings); in each, the packs on
    //           this phone first
    const isRoadItem = (p) => isRoadPack(p.installed) || (!p.installed && /^roads\b/i.test(p.name || ''));
    const onPhone = (p) => (p.installed && p.installed.done ? 0 : p.installed ? 1 : 2);
    const groups = [['map', 'Map packs', `The map you see with no signal: every pack on this ${DEV}, together`], ['road', 'Road packs', 'Roads, street names and towns for the plan drawings: every pack that covers the project']]
      .map(([k, t, sub]) => ({ k, t, sub, items: items.map((p, i) => [p, i]).filter(([p]) => (k === 'road') === isRoadItem(p)).sort((a, b) => onPhone(a[0]) - onPhone(b[0]) || a[1] - b[1]).map(([p]) => p) }))
      .filter((g) => g.items.length);
    for (const g of groups) {
      const h = document.createElement('div'); h.className = 'pkhead'; h.dataset.group = g.k;
      const ht = document.createElement('b'); ht.textContent = `${g.t} · ${g.items.length}`; const hs = document.createElement('span'); hs.textContent = g.sub; h.append(ht, hs); list.appendChild(h);
    for (const p of g.items) {
      const inst = p.installed, done = inst && inst.done, partial = inst && !inst.done && inst.bytes > 0;
      const row = document.createElement('div'); row.className = 'area-card pk'; row.dataset.group = g.k;
      const d = document.createElement('div');
      const t = document.createElement('span'); t.className = 't'; t.textContent = p.name || p.id;
      const s2 = document.createElement('span'); s2.className = 's';
      const size = (inst && inst.size) || p.size, road = isRoadPack(inst) || (!inst && /^roads\b/i.test(p.name || ''));
      const cn = inst && inst.counts;
      s2.textContent = [road ? 'road pack for the plan drawings' : '', size ? fmtMB(size) : '', p.date || (inst && inst.date) ? `${road ? 'OpenStreetMap' : 'map data'} ${fmtDate8((inst && inst.date) || p.date)}` : '',
        done && road && cn ? `${(cn.roads || 0).toLocaleString()} roads · ${(cn.landmarks || 0).toLocaleString()} landmarks · ${cn.municipalities || 0} cities / municipalities · ${cn.barangays || 0} barangays${inst.barangays && inst.barangays !== 'OpenStreetMap' ? ` (${inst.barangays})` : ''}` : '',
        done && inst.short ? `INCOMPLETE: ${fmtMB(inst.have || 0)} of ${fmtMB(inst.need || 0)} on this ${DEV}, close up parts are missing · download it again` :
        done && inst.damaged === 'parts' ? `DAMAGED: saved wrongly by this ${DEV}'s browser (an iPhone bug), close up the ${road ? 'roads could not be read' : 'map was blank'} · tap Repair (on the ${DEV}, no download)` : // v2.35.7
        done && inst.damaged ? 'DAMAGED: parts of it cannot be read · download it again' :
        done ? (road ? `on this ${DEV}` : packHidden(inst) ? `on this ${DEV} · hidden on the map` : `on this ${DEV} · used`) : partial ? `${size ? Math.round((inst.bytes / size) * 100) + '% ' : fmtMB(inst.bytes) + ' '}downloaded` : `not on this ${DEV}`,
        p.drive && !done ? 'Google Drive' : '', p.notes || ''].filter(Boolean).join(' · ');
      d.append(t, s2);
      const mk = (label, cls, fn) => { // beta 3.7: an icon; its name on a long-press (and for screen readers)
        const b = document.createElement('button'); b.type = 'button'; b.className = `tmtool pkb ${cls || ''}`; b.dataset.pk = PK_KIND[label] || 'x'; b.dataset.tip = label; b.title = label; b.setAttribute('aria-label', `${label} ${p.name || p.id}`);
        b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${PK_ICON[PK_KIND[label]] || PK_ICON.help}"/></svg>`;
        const sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = label; b.appendChild(sr);
        b.addEventListener('click', fn); return b;
      };
      const btns = [];
      if (!done) {
        if (p.url) btns.push(mk(partial ? 'Resume' : 'Download', 'pri', () => downloadPack(p)));
        else if (p.drive && (NATIVE || webDriveKey())) btns.push(mk(partial ? 'Resume' : 'Download', 'pri', () => downloadPack(p)));
        // (beta 3.7: Open in Drive only where Download cannot work)
        if (p.drive && !NATIVE && (!webDriveKey() || webDriveFailed.has(p.drive))) btns.push(mk('Open in Drive', '', () => { openExternal(driveViewUrl(p.drive)); if (!NATIVE) toast(webDriveKey() ? 'Download the file in Drive, then come back and tap Import a pack file' : 'Download the file in Drive, then come back and tap Import a pack file. One-tap Download: ask your admin to add a Google Drive API key.', 7000); }));
      }
      const redo = done && (inst.short || inst.damaged === 'data');
      if (done && inst.damaged === 'parts') btns.push(mk('Repair', 'pri', () => guard(async () => { // v2.35.7
        if (dl) { toast('Wait until the download has finished'); return; }
        if (packRepairing) return;
        try { await repairPack(inst); toast(`${inst.name} is repaired: ${road ? 'the plan drawings can read its roads again' : 'the map draws close up again'}`, 5000); }
        catch (e) { LOG.warn('pack.repair.fail', errInfo(e)); throw new Error(`${e.message || e}. ${inst.fix ? 'Tap Repair again; if it keeps failing, delete' : 'Delete'} it and ${p.drive || p.url ? 'download it again' : 'import the file again'}`); }
        finally { renderOffline(); }
      }, 'Not repaired')));
      if (redo && (p.url || (p.drive && (NATIVE || webDriveKey())))) btns.push(mk('Download again', 'pri', () => guard(async () => { // v2.35.4
        if (dl) { toast('A map pack is already downloading'); return; }
        await deletePack(p.id); renderOffline(); await downloadPack(p);
      }, 'Not downloaded')));
      else if (redo) btns.push(mk(p.drive ? 'Open in Drive' : 'How to fix', '', () => { if (p.drive) openExternal(driveViewUrl(p.drive)); toast('Download the complete file again on Wi-Fi, then Delete this pack and tap Import a pack file.', 8000); }));
      if (done && !road) { // every pack at once: the eye hides a pack on the map, or shows it again (no Use: every pack is used)
        const off = packHidden(inst), eye = mk(off ? 'Show on the map' : 'Hide on the map', '', () => {
          const o = S.packOff = { ...(S.packOff || {}) }; if (off) delete o[p.id]; else o[p.id] = 1; persist();
          if (S.base === 'offline') setBase(shownPacks().length ? 'offline' : 'street', true); else drawAreas();
          renderOffline(); toast(off ? `${p.name || 'The pack'} is shown on the map again` : `${p.name || 'The pack'} is hidden on the map. The plan drawings still use it.`, 3000);
        });
        eye.setAttribute('aria-pressed', String(!off)); btns.push(eye);
      }
      if (inst || p.from === 'link') btns.push(mk(inst ? 'Delete' : 'Remove', 'del', function () {
        const say = (t) => { this.querySelector('.sr').textContent = t; this.dataset.tip = t; this.title = t; };
        if (!this.dataset.armed) { this.dataset.armed = '1'; say('Confirm'); toast(`Tap the bin again to ${inst ? 'delete' : 'remove'} ${p.name || 'this pack'}`, 3500); setTimeout(() => { delete this.dataset.armed; say(inst ? 'Delete' : 'Remove'); }, 4000); return; }
        guard(async () => {
          if (dl && dl.id === p.id) { toast('Wait until the download has stopped'); return; }
          if (inst) { busy('Deleting map pack…'); await deletePack(p.id); }
          if (p.from === 'link' && !inst) S.packLinks = (S.packLinks || []).filter((x) => `drive-${x.drive}` !== p.id);
          persist(); renderOffline(); toast(inst ? 'Map pack deleted' : 'Link removed');
        });
      }));
      const tools = document.createElement('div'); tools.className = 'tmtools pkt'; tools.setAttribute('role', 'group'); tools.setAttribute('aria-label', p.name || p.id); tools.append(...btns);
      row.append(d, tools); list.appendChild(row);
    } }
    try { const n = await dbCount('tiles'); $('offTotal').textContent = `${n.toLocaleString()} viewed street-map tiles kept on this ${DEV}.`; } catch (e) { /* ignore */ }
    try { renderDxfNeed(); } catch (e) { /* not shown */ } // v2.43 beta 2.1: a pack just downloaded
  }
  /** v2.35.4: the packs on this phone that were saved before this check are checked once; an incomplete one says so. */
  async function checkPacks() {
    let warn = null, dmg = null;
    for (const st of Object.values(S.packs || {})) {
      if (!st.done || (st.checked === st.size && st.chkv === PACK_CHECK && !st.fix)) continue;
      const w = await packWhole(st).catch(() => null); if (!w) continue;
      st.checked = st.size; st.chkv = PACK_CHECK; st.short = !!(w.need && w.have < w.need); if (st.short) { st.need = w.need; st.have = w.have; LOG.warn('pack.short', { id: st.id, have: w.have, need: w.need }); }
      else { delete st.need; delete st.have; }
      // v2.35.7: saved wrongly by the iPhone write bug (repairable on the phone), or data that cannot be read (download again)
      let why = '';
      if (!st.short && (w.over || st.fix)) why = 'parts';
      else if (!st.short) { const v = await packVerify(st).catch(() => null); if (v && v.bad.length) { why = 'data'; LOG.warn('pack.unreadable', { id: st.id, checked: v.checked, bad: v.bad.slice(0, 3) }); } }
      if (why) { st.damaged = why; LOG.warn('pack.damaged', { id: st.id, why, parts: w.parts, size: st.size }); } else delete st.damaged;
      if (st.short && !packHidden(st)) warn = warn || st; // (every pack at once: each pack on the map is used)
      if (st.damaged && !packHidden(st)) dmg = dmg || st;
    }
    persist();
    if (dmg) toast(dmg.damaged === 'parts' ? `${dmg.name} was saved wrongly by this ${DEV}'s browser (an iPhone bug), so close up the ${isRoadPack(dmg) ? 'roads could not be read' : 'map was blank'}. Maps → Repair: it is fixed on the ${DEV}, no download.`
      : `${dmg.name} on this ${DEV} cannot be read in places (damaged). Maps → Download again.`, 10000);
    else if (warn) toast(`${warn.name} on this ${DEV} is incomplete (${fmtMB(warn.have)} of ${fmtMB(warn.need)}): close up, parts of the ${isRoadPack(warn) ? 'roads' : 'map'} are missing. Maps → Download again.`, 9000);
    if (!$('offline').hidden) renderOffline();
  }
  setTimeout(() => checkPacks().catch((e) => LOG.warn('pack.check', errInfo(e))), 2500);
  async function deletePack(id) {
    const p = S.packs[id];
    if (p) await removePackData(p);
    delete S.packs[id];
    if (S.packOff && S.packOff[id]) { S.packOff = { ...S.packOff }; delete S.packOff[id]; }
    persist();
    if (S.base === 'offline') setBase(shownPacks().length ? 'offline' : 'street', true);
  }

  /* ---- downloading / importing a pack ---- */
  let dl = null; // the running job: { id, cancelled, detached, ctl, step }
  const CANCEL = new Error('cancelled');
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  /** Runs one download/import. pump(st, getWriter, job, progress) returns the final size; the writer is opened when first needed. */
  async function runPackJob(meta, pump, verb, opt) {
    if (dl) { toast(dl.cancelled ? 'Still stopping the last download; try again in a moment' : 'A map pack is already downloading'); return; }
    const job = dl = { id: meta.id, cancelled: false, detached: false, ctl: new AbortController(), step: 'starting', quiet: !!(opt && opt.quiet) }; // claimed before any wait
    const say = job.say = (t, f, c) => { if (!job.quiet) { busy(t, f, c); return; } if (t === false) return; packProg.set(meta.id, { frac: f || 0, text: String(t || '') }); packProgUi(meta.id); }; // beta 3.8: quiet: no screen over the app
    let wr = null, st = null;
    try {
      st = S.packs[meta.id];
      const exact = meta.size && !meta.sizeApprox;
      if (st && (st.done || (exact && st.size && st.size !== meta.size) || (meta.date && st.date && st.date !== meta.date))) { await removePackData(st); delete S.packs[meta.id]; st = null; } // a new copy: start fresh
      if (st && !st.store) st.store = 'idb';
      if (!st) st = S.packs[meta.id] = { id: meta.id, name: meta.name, size: exact ? meta.size : 0, date: meta.date || '', bbox: meta.bbox || null, maxzoom: meta.maxzoom || 15,
        store: OPFS_OK ? 'opfs' : 'idb', bytes: 0, chunks: 0, ch: PACK_CH, done: false };
      const need = (st.size || meta.size || 0) - st.bytes;
      if (need > 0 && navigator.storage && navigator.storage.estimate) {
        const est = await navigator.storage.estimate().catch(() => null);
        if (est && est.quota && est.quota - est.usage < need * 1.1) throw new Error(`Not enough free space: the pack needs ${fmtMB(need)} more, about ${fmtMB(est.quota - est.usage)} is available to the app.`);
      }
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
      persist();
      const total = () => st.size || meta.size || 0;
      const progress = (pos) => { if (!job.cancelled) say(`${verb} ${st.name}: ${fmtMB(pos)}${total() ? ` of ${fmtMB(total())}` : ''}`, total() ? Math.min(1, pos / total()) : null, true); };
      progress(st.bytes);
      const getWriter = async () => { if (!wr) { job.step = `opening ${DEV} storage`; wr = await packWriter(st); } return wr; };
      const size = await pump(st, getWriter, job, progress);
      if (job.cancelled) throw CANCEL;
      job.step = `saving to ${DEV} storage`;
      await (await getWriter()).finish(size);
      st.size = size; st.bytes = size;
      const head = new Uint8Array((await new PackSource(st.id).getBytes(0, 127)).data), hdr = pmtilesHeader(head);
      { st.done = true; const w = await packWhole(st).catch(() => null); st.done = false; // v2.35.4: whole, or it was cut short
        if (w && w.need && w.have < w.need) { await removePackData(st); delete S.packs[st.id]; persist(); LOG.warn('pack.short', { id: st.id, have: w.have, need: w.need });
          throw new Error(`${st.name} arrived incomplete: ${fmtMB(w.have)} of ${fmtMB(w.need)}. ${verb === 'Importing' ? 'The file was cut short when it was downloaded: download it again on Wi-Fi, then import it.' : 'Tap Download to try again on Wi-Fi. If it happens again, the file on Google Drive is incomplete: ask the admin to upload it again.'}`); }
        if (w) { st.checked = size; st.chkv = PACK_CHECK; delete st.short; delete st.need; delete st.have; delete st.damaged; }
        if (w && w.over) { // v2.35.7: should not happen any more (ownBytes)
          LOG.warn('pack.over', { id: st.id, parts: w.parts });
          try { await repairPack(st); } catch (e) { await removePackData(st); delete S.packs[st.id]; persist(); throw new Error(`${st.name} could not be saved correctly on this ${DEV} (${e.message || e}). Try again; if it happens again, send Settings → App log.`); }
          say(`${verb} ${st.name}…`, 1, false);
        }
        const v = await packVerify(st).catch((e) => ({ checked: 0, bad: [{ why: String(e.message || e).slice(0, 80) }] })); // v2.35.7: the data can be read
        if (v && v.bad.length) { LOG.warn('pack.unreadable', { id: st.id, checked: v.checked, bad: v.bad.slice(0, 3), ua: navigator.userAgent.slice(0, 120) }); await removePackData(st); delete S.packs[st.id]; persist();
          throw new Error(`${st.name} could not be saved correctly on this ${DEV} (${v.bad.length} of ${v.checked} checked pieces unreadable). ${verb === 'Importing' ? 'The file may be damaged: download it again, then import it.' : 'Tap Download to try again.'} If it happens again, send Settings → App log.`); } }
      if (!hdr && roadPackMagic(head)) { // v2.35: a road pack: roads, landmarks and boundaries for the plan drawings
        st.done = true; const h = await roadPackHead(st.id).catch(() => null); st.done = false;
        if (!h || !h.tiles) { await removePackData(st); delete S.packs[st.id]; persist(); throw new Error('This road pack is damaged: download it again'); }
        Object.assign(st, { kind: 'roads', bbox: h.bbox, date: String(h.date || '').replace(/-/g, ''), region: h.region || '', counts: h.counts || {}, barangays: h.barangays || '', done: true });
        persist(); say(false);
        toast(`${st.name} is ready: the plan drawings take their roads, landmarks and barangays from it`, 4500);
        return;
      }
      if (!hdr || hdr.tileType !== 1) {
        await removePackData(st); delete S.packs[st.id]; persist();
        throw new Error(hdr ? 'This map file has picture tiles; G-eSAA needs a vector map pack (.pmtiles from Protomaps)' : 'This file is not a map pack (.pmtiles, PMTiles version 3)');
      }
      Object.assign(st, { bbox: st.bbox || hdr.bbox, maxzoom: hdr.maxzoom, done: true });
      if (S.packOff && S.packOff[st.id]) { S.packOff = { ...S.packOff }; delete S.packOff[st.id]; } // (a new copy is shown)
      persist(); say(false);
      toast(`${st.name} is ready: the offline map now uses it${installedPacks().length > 1 ? `, with the other map packs on this ${DEV}` : ''}`, 3500);
      if (S.base === 'offline') setBase('offline', true);
    } catch (e) {
      if (wr) await wr.stop().catch(() => {});
      if (!job.detached && st && S.packs[st.id] === st && !st.done && !st.bytes) { await removePackData(st).catch(() => {}); delete S.packs[st.id]; } // nothing saved: no half entry
      persist();
      if (!job.cancelled) { say(false); toast(e === CANCEL ? 'Stopped' : (e.message || String(e)), 8000); }
    } finally {
      if (dl === job) dl = null;
      if (!$('offline').hidden) renderOffline();
      if (job.quiet) packDone(meta.id); // beta 3.8
    }
  }
  /* ================= v2.29: download the area on the map as an offline pack =================
     The street map tile servers forbid saving areas for offline use, so the area is cut instead from a Protomaps
     basemap build (OpenStreetMap data, ODbL), the same source as the map packs: like "pmtiles extract --bbox", the app
     reads only the parts of the build file it needs (range requests) and writes them as a .pmtiles pack on the phone.
     The admin can point to the company's own copy of a build instead (Administration → Offline map packs). */
  const AREA_MAXZ = 15, AREA_MAX_TILES = 6000, AREA_PAR = 6, AREA_MAX_BYTES = 400 * 1048576; // a dense city's tiles are big: the download also stops at 400 MB
  const pmBuildUrls = () => { const out = []; const d = new Date(); for (let i = 0; i < 10; i++) { const x = new Date(d.getTime() - i * 86400000); out.push(`https://build.protomaps.com/${x.getUTCFullYear()}${two(x.getUTCMonth() + 1)}${two(x.getUTCDate())}.pmtiles`); } return out; };
  /** Bytes of a remote file by a range request (Android's HTTP stack in the APK); refuses a server that sends the whole file. */
  async function rangeBytes(url, offset, length, signal) {
    const hdr = { Range: `bytes=${offset}-${offset + length - 1}` };
    if (NATIVE) {
      const r = await withTimeout(nativeGet(url, hdr), 90000, 'The map server did not answer');
      if (r.status !== 206) throw new Error(r.status === 200 ? 'The map server sent the whole file instead of a part' : `The map server answered HTTP ${r.status}`);
      return nativeBytes(r.data);
    }
    const ctl = new AbortController(), stop = () => ctl.abort(); if (signal) signal.addEventListener('abort', stop);
    try {
      const r = await withTimeout(fetch(url, { headers: hdr, cache: 'no-store', mode: 'cors', credentials: 'omit', signal: ctl.signal }), 90000, 'The map server did not answer');
      if (r.status !== 206) { ctl.abort(); throw new Error(r.status === 200 ? 'The map server sent the whole file instead of a part' : `The map server answered HTTP ${r.status}`); }
      return new Uint8Array(await r.arrayBuffer());
    } finally { if (signal) signal.removeEventListener('abort', stop); }
  }
  class RangeSource {
    constructor(url, signal) { this.url = url; this.signal = signal; this.n = 0; this.bytes = 0; }
    getKey() { return this.url; }
    async getBytes(offset, length) { const u = await rangeBytes(this.url, offset, length, this.signal); this.n++; this.bytes += u.length; return { data: u.buffer.slice(u.byteOffset, u.byteOffset + u.length) }; }
  }
  /** Tile ID of z/x/y on the PMTiles Hilbert curve (PMTiles v3 specification). */
  function pmTileId(z, x, y) {
    let acc = 0; for (let i = 0; i < z; i++) acc += 4 ** i;
    const n = 2 ** z; let d = 0, tx = x, ty = y;
    for (let s = n / 2; s >= 1; s /= 2) {
      const rx = (tx & s) > 0 ? 1 : 0, ry = (ty & s) > 0 ? 1 : 0;
      d += s * s * ((3 * rx) ^ ry);
      if (ry === 0) { if (rx === 1) { tx = n - 1 - tx; ty = n - 1 - ty; } const t = tx; tx = ty; ty = t; }
    }
    return acc + d;
  }
  const lon2tx = (lon, z) => Math.min(2 ** z - 1, Math.max(0, Math.floor((lon + 180) / 360 * 2 ** z)));
  const lat2ty = (lat, z) => { const r = Math.max(-85.0511, Math.min(85.0511, lat)) * Math.PI / 180; return Math.min(2 ** z - 1, Math.max(0, Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 2 ** z))); };
  /** The tiles of a bbox [w, s, e, n] from zoom 0 to maxz. */
  function areaTiles(b, maxz) {
    const out = [];
    for (let z = 0; z <= maxz; z++) for (let x = lon2tx(b[0], z); x <= lon2tx(b[2], z); x++) for (let y = lat2ty(b[3], z); y <= lat2ty(b[1], z); y++) out.push([z, x, y]);
    return out;
  }
  const isGz = (u) => u.length > 2 && u[0] === 0x1f && u[1] === 0x8b;
  async function gzipBytes(u) {
    if (!('CompressionStream' in window)) return null;
    return new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
  }
  function pushVarint(arr, v) { while (v >= 128) { arr.push((v % 128) | 128); v = Math.floor(v / 128); } arr.push(v); }
  /** A PMTiles v3 directory, serialized (entries: tileId, offset, length, runLength), then gzipped. */
  async function pmDir(entries) {
    const a = []; pushVarint(a, entries.length);
    let last = 0; entries.forEach((e) => { pushVarint(a, e.tileId - last); last = e.tileId; });
    entries.forEach((e) => pushVarint(a, e.runLength));
    entries.forEach((e) => pushVarint(a, e.length));
    entries.forEach((e, i) => { pushVarint(a, i > 0 && e.offset === entries[i - 1].offset + entries[i - 1].length ? 0 : e.offset + 1); });
    const raw = new Uint8Array(a), gz = await gzipBytes(raw);
    return gz ? { bytes: gz, comp: 2 } : { bytes: raw, comp: 1 };
  }
  /** A PMTiles v3 file from tiles [{z, x, y, data}] (vector tiles, gzip), with the source's metadata. */
  async function buildPmtiles(tiles, bbox, minz, maxz, meta) {
    const rows = tiles.map((t) => ({ id: pmTileId(t.z, t.x, t.y), data: t.data })).sort((a, b) => a.id - b.id);
    const seen = new Map(), entries = [], blobs = []; let off = 0;
    for (const r of rows) { // identical tiles (sea, empty land) are stored once
      const key = r.data.length < 2048 ? `${r.data.length}:${Array.from(r.data.subarray(0, 64)).join(',')}:${r.data.length > 64 ? Array.from(r.data.subarray(r.data.length - 64)).join(',') : ''}` : null;
      let e = key && seen.get(key);
      if (e && e.bytes.length === r.data.length && e.bytes.every((v, i) => v === r.data[i])) {
        const prev = entries[entries.length - 1];
        if (prev && prev.offset === e.offset && prev.tileId + prev.runLength === r.id) prev.runLength++; else entries.push({ tileId: r.id, offset: e.offset, length: e.length, runLength: 1 });
        continue;
      }
      e = { offset: off, length: r.data.length, bytes: r.data }; if (key) seen.set(key, e);
      entries.push({ tileId: r.id, offset: off, length: r.data.length, runLength: 1 }); blobs.push(r.data); off += r.data.length;
    }
    let root = await pmDir(entries), leaves = { bytes: new Uint8Array(0) };
    if (127 + root.bytes.length > 16384) { // too many entries for the first 16 KB: leaf directories
      let per = 4096, rootEntries, leafParts;
      for (;;) {
        rootEntries = []; leafParts = []; let lo = 0;
        for (let i = 0; i < entries.length; i += per) { const d = await pmDir(entries.slice(i, i + per)); rootEntries.push({ tileId: entries[i].tileId, offset: lo, length: d.bytes.length, runLength: 0 }); leafParts.push(d.bytes); lo += d.bytes.length; }
        root = await pmDir(rootEntries); if (127 + root.bytes.length <= 16384 || per > entries.length) break; per *= 2;
      }
      const L = leafParts.reduce((t, x) => t + x.length, 0), lb = new Uint8Array(L); let p = 0; leafParts.forEach((x) => { lb.set(x, p); p += x.length; }); leaves = { bytes: lb };
    }
    const mraw = enc8(JSON.stringify({ ...(meta || {}), description: `G-eSAA area pack cut from ${(meta && meta.source) || 'a Protomaps basemap build'}`, 'g-esaa:bbox': bbox })), mgz = (await gzipBytes(mraw)) || mraw;
    const comp = root.comp, H = new Uint8Array(127), dv = new DataView(H.buffer);
    'PMTiles'.split('').forEach((c, i) => { H[i] = c.charCodeAt(0); }); H[7] = 3;
    const u64 = (o, v) => { dv.setUint32(o, v % 4294967296, true); dv.setUint32(o + 4, Math.floor(v / 4294967296), true); };
    const rootOff = 127, metaOff = rootOff + root.bytes.length, leafOff = metaOff + mgz.length, dataOff = leafOff + leaves.bytes.length;
    u64(8, rootOff); u64(16, root.bytes.length); u64(24, metaOff); u64(32, mgz.length); u64(40, leafOff); u64(48, leaves.bytes.length); u64(56, dataOff); u64(64, off);
    u64(72, rows.length); u64(80, entries.length); u64(88, blobs.length);
    H[96] = 1; H[97] = comp; H[98] = rows.length && isGz(rows[0].data) ? 2 : 1; H[99] = 1; H[100] = minz; H[101] = maxz; // tiles: gzip, or none on a phone without gzip
    const e7 = (o, v) => dv.setInt32(o, Math.round(v * 1e7), true);
    e7(102, bbox[0]); e7(106, bbox[1]); e7(110, bbox[2]); e7(114, bbox[3]); H[118] = Math.min(maxz, 14); e7(119, (bbox[0] + bbox[2]) / 2); e7(123, (bbox[1] + bbox[3]) / 2);
    if (comp === 1 && mgz === mraw) H[97] = 1; // no gzip on this phone: nothing compressed
    return new Blob([H, root.bytes, mgz, leaves.bytes, ...blobs], { type: 'application/octet-stream' });
  }
  /** Finds a source build that answers (the admin's own copy, else the newest Protomaps daily build of the last 10 days). */
  async function areaSource(signal) {
    const own = pol().areaSrc, urls = own ? [own] : pmBuildUrls();
    let lastErr = null;
    for (const url of urls) {
      try { const u = await rangeBytes(url, 0, 127, signal); if (pmtilesHeader(u)) return url; } catch (e) { lastErr = e; if (/did not answer/.test(e.message) && !own) break; }
    }
    throw new Error(own ? `The admin's map source did not answer (${lastErr ? lastErr.message : 'not a map file'})` : `No Protomaps build answered${lastErr ? ` (${lastErr.message})` : ''}. ${NATIVE ? 'Check the internet connection.' : 'The website version may be blocked from reading it: use the Android app, or Import a pack file.'}`);
  }
  /** The area to cut: the map view, or the project's records with a margin. */
  function areaBbox(which) {
    if (which === 'project') {
      const pts = projPoints(); if (!pts.length) return null;
      const lat = pts.map((p) => p.lat), lon = pts.map((p) => p.lon), m = 0.01; // about 1 km round it
      return [Math.min(...lon) - m, Math.min(...lat) - m, Math.max(...lon) + m, Math.max(...lat) + m];
    }
    const b = map.getBounds(); return [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()];
  }
  const bboxKm = (b) => { const k = Math.cos(((b[1] + b[3]) / 2) * Math.PI / 180); return [Math.abs(b[2] - b[0]) * 111.32 * k, Math.abs(b[3] - b[1]) * 110.57]; };
  async function downloadArea() {
    if (!window.protomapsL || !window.protomapsL.PMTiles) { toast(`The offline map reader is not loaded on this ${DEV}: open G-eSAA once with internet.`, 5000); return; }
    if (navigator.onLine === false) { toast('Connect to the internet (Wi-Fi is best) to download an area', 4000); return; }
    const hasProj = !!(S.project && projPoints().length);
    const which = await ask('Download an area for offline use', `The street map of the area is cut from the Protomaps basemap build (OpenStreetMap data) and kept on this ${DEV} as an offline map pack. Zoom 0 to ${AREA_MAXZ}; the map stays sharp closer in.\n\nThe map view: about ${bboxKm(areaBbox('view')).map((v) => v.toFixed(1)).join(' × ')} km.${hasProj ? `\nThe project “${S.project}”: about ${bboxKm(areaBbox('project')).map((v) => v.toFixed(1)).join(' × ')} km.` : ''}`,
      [{ label: 'Cancel', value: null }, ...(hasProj ? [{ label: 'The project’s area', value: 'project' }] : []), { label: 'The map view', value: 'view', primary: true }]);
    if (!which) return;
    const bbox = areaBbox(which), tiles = areaTiles(bbox, AREA_MAXZ);
    if (tiles.length > AREA_MAX_TILES) { toast(`That area is too big for one download (${tiles.length.toLocaleString()} tiles; at most ${AREA_MAX_TILES.toLocaleString()}). Zoom the map in, or ask your admin for a map pack.`, 7000); return; }
    const ctl = new AbortController(); let cancelled = false;
    cancelFlag = false; const watch = setInterval(() => { if (cancelFlag && !cancelled) { cancelled = true; ctl.abort(); } }, 200); // Cancel on the busy screen
    busy('Finding the map source…', null, true);
    try {
      const url = await areaSource(ctl.signal), src = new RangeSource(url, ctl.signal), pm = new window.protomapsL.PMTiles(src);
      const hdr = await pm.getHeader();
      if (hdr.tileType !== 1) throw new Error('The map source has picture tiles, not a vector map');
      const maxz = Math.min(AREA_MAXZ, hdr.maxZoom), minz = 0, list = tiles.filter(([z]) => z <= maxz && z >= hdr.minZoom);
      let meta = {}; try { meta = await pm.getMetadata(); } catch (e) { meta = {}; }
      meta = { ...(meta && typeof meta === 'object' ? meta : {}), source: url };
      const got = []; let i = 0, done = 0, bytes = 0, failure = null;
      const work = async () => { try { await work1(); } catch (e) { if (!failure && !cancelled) { failure = e; ctl.abort(); } } }; // one failure stops the others
      const work1 = async () => {
        while (i < list.length && !cancelled && !failure) {
          const [z, x, y] = list[i++];
          let t = null, tries = 0;
          for (;;) { try { t = await pm.getZxy(z, x, y, ctl.signal); break; } catch (e) { if (cancelled || failure) return; if (++tries > 3) throw e; await sleep(1500 * tries); } }
          if (t && t.data && t.data.byteLength) { let u = new Uint8Array(t.data); if (!isGz(u)) u = (await gzipBytes(u)) || u; got.push({ z, x, y, data: u }); bytes += u.length; }
          if (bytes > AREA_MAX_BYTES) throw new Error(`The area passed ${fmtMB(AREA_MAX_BYTES)} before it was complete: zoom the map in and download a smaller area, or ask your admin for a map pack`);
          done++; busy(`Downloading the area: ${done} of ${list.length} tiles · ${fmtMB(bytes)}`, done / list.length, true);
        }
      };
      await Promise.all(Array.from({ length: AREA_PAR }, work));
      if (failure) throw failure;
      if (cancelled) throw CANCEL;
      if (!got.length) throw new Error('The source has no map data for this area');
      busy('Making the map pack…');
      const blob = await buildPmtiles(got, bbox, minz, maxz, meta);
      busy(false);
      const when = new Date(), name = `${which === 'project' ? S.project : 'Area'} ${when.toLocaleDateString([], { month: 'short', day: 'numeric' })}`, id = `area-${when.getTime()}`;
      LOG.info('area.download', { tiles: got.length, of: list.length, mb: +(blob.size / 1048576).toFixed(1), requests: src.n, src: url.replace(/^https:\/\//, '').slice(0, 60) });
      await runPackJob({ id, name, size: blob.size, bbox, maxzoom: maxz, date: '' }, pumpFile(blob), 'Saving');
      renderOffline();
    } catch (e) {
      busy(false);
      if (e === CANCEL || cancelled) { toast('Area download stopped', 2500); return; }
      throw e;
    } finally { clearInterval(watch); }
  }
  /** Cancel answers at once: the screen is released immediately and the job stops at its next step. */
  $('busyCancel').addEventListener('click', () => {
    const job = dl;
    if (!job || job.cancelled) return;
    job.cancelled = true; try { job.ctl.abort(); } catch (e) { /* already stopped */ }
    busy(false);
    if (job.step === 'downloading with Android') { job.detached = true; dl = null; } // Android finishes that download on its own; its file is then thrown away
    toast(`Stopped (it was ${job.step}). Tap Resume to continue later.`, 5000);
    if (!$('offline').hidden) renderOffline();
  });
  /** Ranged download from a web server that allows it (e.g. GitHub Pages); a server that ignores ranges is read in one stream. */
  const PIECE = 4 * 1024 * 1024;
  const pumpUrl = (url) => async (st, getWriter, job, progress) => {
    const w = await getWriter();
    let size = st.size || 0, tries = 0;
    for (;;) {
      if (size && w.pos >= size) return size;
      const from = w.pos, to = (size ? Math.min(size, from + PIECE) : from + PIECE) - 1;
      job.step = 'downloading';
      let r;
      try { r = await withTimeout(fetch(url, { signal: job.ctl.signal, cache: 'no-store', headers: { Range: `bytes=${from}-${to}` } }), 60000, 'The download stalled'); }
      catch (e) {
        if (job.cancelled) throw CANCEL;
        if (++tries > 4) throw new Error(`The download keeps failing (${e.message}). Check the connection and tap Resume.`);
        await sleep(2000 * tries); continue;
      }
      if (r.status === 206) {
        const cr = /bytes (\d+)-(\d+)\/(\d+)/.exec(r.headers.get('content-range') || '');
        if (!cr || +cr[1] !== from) { r.body && r.body.cancel().catch(() => {}); return streamFrom(url, w, job, progress); } // a wrong part: read the file in one stream instead
        size = +cr[3]; st.size = size;
        const buf = new Uint8Array(await withTimeout(r.arrayBuffer(), 120000, 'The download stalled'));
        if (job.cancelled) throw CANCEL;
        if (buf.length !== +cr[2] - +cr[1] + 1) { if (++tries > 4) throw new Error('The server keeps sending incomplete pieces. Tap Resume later.'); continue; }
        job.step = `saving to ${DEV} storage`; await w.write(buf); tries = 0;
        if (job.cancelled) throw CANCEL;
        progress(w.pos);
      } else if (r.status === 200) { r.body && r.body.cancel().catch(() => {}); return streamFrom(url, w, job, progress); } // no range support
      else if (r.status === 416 && size && w.pos >= size) return size;
      else throw new Error(`Map pack download failed (HTTP ${r.status})`);
    }
  };
  /** Whole-file stream (no ranges), skipping the part already saved. */
  async function streamFrom(url, w, job, progress) {
    job.step = 'downloading';
    const r = await withTimeout(fetch(url, { signal: job.ctl.signal, cache: 'no-store' }), 60000, 'The download stalled');
    if (!r.ok) throw new Error(`Map pack download failed (HTTP ${r.status})`);
    const rd = r.body.getReader(); let skip = w.pos, size = 0;
    for (;;) {
      job.step = 'downloading';
      const { done, value } = await withTimeout(rd.read(), 60000, 'The download stalled').catch((e) => { job.ctl.abort(); throw e; });
      if (job.cancelled) throw CANCEL;
      if (done) break;
      size += value.length;
      let v = value;
      if (skip) { const n = Math.min(skip, v.length); skip -= n; v = v.subarray(n); if (!v.length) continue; }
      job.step = `saving to ${DEV} storage`; await w.write(v);
      if (job.cancelled) throw CANCEL;
      progress(w.pos);
    }
    return size;
  }
  /** APK: Google Drive through Android's own HTTP stack (the in-app browser cannot read Drive files), in resumable pieces. */
  const pumpDrive = (fileId) => async (st, getWriter, job, progress) => {
    const url = driveDownloadUrl(fileId);
    job.step = 'contacting Google Drive';
    let h = null;
    try { h = await withTimeout(nativeCall('CapacitorHttp', 'request', { url, method: 'HEAD', headers: { 'User-Agent': APP_UA() } }), 60000, 'Google Drive did not answer'); } catch (e) { h = null; }
    if (job.cancelled) throw CANCEL;
    const hv = (k) => { const H = (h && h.headers) || {}; const key = Object.keys(H).find((x) => x.toLowerCase() === k); return key ? String(H[key]) : ''; };
    if (h && /text\/html/i.test(hv('content-type'))) throw new Error(DRIVE_HTML_ERR);
    const size = +hv('content-length') || 0;
    if (!h || h.status >= 400 || !size || !/bytes/i.test(hv('accept-ranges'))) return pumpNativeFile(url, st, getWriter, job, progress);
    if (st.size && st.size !== size && st.bytes) { throw new Error('The file on Google Drive has changed since this download started. Delete the partial pack and download again.'); }
    st.size = size; persist();
    const w = await getWriter();
    let tries = 0;
    while (w.pos < size) {
      const from = w.pos, to = Math.min(size, from + PIECE) - 1;
      job.step = 'downloading from Google Drive';
      let r;
      try { r = await withTimeout(nativeGet(url, { Range: `bytes=${from}-${to}` }), 120000, 'The download stalled'); }
      catch (e) {
        if (job.cancelled) throw CANCEL;
        if (++tries > 4) throw new Error(`The download keeps failing (${e.message}). Check the connection and tap Resume.`);
        await sleep(2000 * tries); continue;
      }
      if (job.cancelled) throw CANCEL;
      if (r.status !== 206) throw new Error(r.status === 200 ? 'Google Drive sent the whole file at once; use Open in Drive and Import a pack file' : `Google Drive download failed (HTTP ${r.status})`);
      const bytes = nativeBytes(r.data);
      if (bytes.length !== to - from + 1) { if (++tries > 4) throw new Error('Google Drive sent an incomplete piece. Tap Resume.'); continue; }
      job.step = `saving to ${DEV} storage`; await w.write(bytes); tries = 0;
      if (job.cancelled) throw CANCEL;
      progress(w.pos);
    }
    return size;
  };
  /** APK fallback: Android downloads the whole file, then PoleCam copies it (one stream, no ranges) into its map storage. */
  async function pumpNativeFile(url, st, getWriter, job, progress) {
    job.step = 'downloading with Android';
    const path = `packdl/${st.id}-${Date.now()}.pmtiles`, fs = nativePlugin('Filesystem');
    let lis = null;
    try {
      try { if (fs.proxy) lis = await fs.proxy.addListener('progress', (e) => { if (!job.cancelled && e && e.bytes) (job.say || busy)(`Downloading ${st.name}: ${fmtMB(e.bytes)}${e.contentLength > 0 ? ` of ${fmtMB(e.contentLength)}` : ''}`, e.contentLength > 0 ? e.bytes / e.contentLength : null, true); }); } catch (e) { lis = null; }
      await nativeCall('Filesystem', 'downloadFile', { url, path, directory: 'CACHE', progress: true, recursive: true });
      if (lis && lis.remove) lis.remove(); lis = null;
      if (job.cancelled) throw CANCEL;
      const { uri } = await nativeCall('Filesystem', 'getUri', { path, directory: 'CACHE' });
      const w = await getWriter();
      return await streamFrom(window.Capacitor.convertFileSrc(uri), w, job, progress);
    } finally {
      if (lis && lis.remove) lis.remove();
      nativeCall('Filesystem', 'deleteFile', { path, directory: 'CACHE' }).catch(() => {});
    }
  }
  /** A .pmtiles file on this phone (downloaded from Drive, copied by USB, received in a chat app). */
  const pumpFile = (file) => async (st, getWriter, job, progress) => {
    const w = await getWriter();
    const rd = file.slice(w.pos).stream().getReader();
    for (;;) {
      job.step = 'reading the file';
      const { done, value } = await withTimeout(rd.read(), 60000, 'The file could not be read');
      if (job.cancelled) throw CANCEL;
      if (done) break;
      job.step = `saving to ${DEV} storage`; await w.write(value);
      if (job.cancelled) throw CANCEL;
      progress(w.pos);
    }
    return file.size;
  };
  /** v2.35: website / iPhone: a Drive pack in one tap, through the Drive API (resumable pieces), with plain-words errors. */
  const pumpDriveApi = (fileId, key) => async (st, getWriter, job, progress) => {
    try { return await pumpUrl(driveApiUrl(fileId, key))(st, getWriter, job, progress); }
    catch (e) {
      if (e === CANCEL || job.cancelled) throw e;
      webDriveFailed.add(fileId);
      const m = String((e && e.message) || e);
      if (/HTTP 40[34]/.test(m)) throw new Error(`Google Drive refused the download (${/403/.test(m) ? 'HTTP 403' : 'HTTP 404'}): the file must be shared "Anyone with the link", and the admin's Drive API key must allow the Google Drive API and this website. Meanwhile: Open in Drive, then Import a pack file.`);
      if (/Failed to fetch|Load failed|NetworkError|keeps failing/i.test(m)) throw new Error(`Google Drive could not be reached from this browser. Check the connection and tap Resume; if it keeps failing, the admin's Drive API key may not allow this website.`);
      throw e;
    }
  };
  function downloadPack(p, opt) { // (beta 3.8: opt.quiet: it runs while the user works: its progress on the card that started it)
    if (!navigator.onLine) { toast('Connect to the internet (Wi-Fi recommended) to download map packs'); return; }
    if (p.url) return runPackJob(p, pumpUrl(p.url), 'Downloading', opt);
    if (p.drive && NATIVE) return runPackJob(p, pumpDrive(p.drive), 'Downloading', opt);
    if (p.drive && webDriveKey()) return runPackJob(p, pumpDriveApi(p.drive, webDriveKey()), 'Downloading', opt);
    return null;
  }
  /* ================= beta 3.8: the packs for where the map is =================
     A pack is for a region: the sheet's MapPacks Region column (v2.43.4), else its name (Roads · Davao Region, Map · SOCCSKSARGEN ·
     2026-10-25); a pack on the phone also by its own area. Where the map shows a place whose road pack or map pack is not on the
     phone and the admin's list has one, a card over the map offers it (Download, its size on the button); Not now: not again for
     that region until tomorrow. The road pack is also offered in the pole record when the town cannot be read. */
  function packRegions(p) {
    const raw = String(p.region || (p.installed && p.installed.region) || '').trim();
    const L = raw ? raw.split(/[,;/]+|\band\b/i).map((x) => regionKey(x)).filter(Boolean) : [];
    if (L.length) return [...new Set(L)];
    const nm = String(p.name || '').replace(/^\s*(roads?|maps?)\s*[·:\-–]\s*/i, '').replace(/\s*[·\-–]\s*\d{4}-\d\d-\d\d.*$/, '');
    return [...new Set(nm.split(/\s*(?:,|&|\band\b)\s*/i).map((x) => regionKey(x)).filter(Boolean))];
  }
  const packIsRoad = (p) => (p.installed ? isRoadPack(p.installed) : /^\s*roads?\b/i.test(String(p.name || '')));
  const packCanGet = (p) => !!(p.url || (p.drive && (NATIVE || (webDriveKey() && !webDriveFailed.has(p.drive)))));
  /** For the place (lat, lon): its region, and for each kind (road, map) whether the phone has a pack for it, else the pack to get. */
  function packsHere(lat, lon) {
    const R = regionAt(lat, lon); if (!R) return null;
    const cat = packCatalog(), inB = (b) => !!b && lon >= b[0] && lon <= b[2] && lat >= b[1] && lat <= b[3], out = { reg: R };
    for (const kind of ['road', 'map']) {
      const L = cat.filter((p) => packIsRoad(p) === (kind === 'road')), done = (p) => !!(p.installed && p.installed.done);
      const have = L.some((p) => done(p) && (inB(p.installed.bbox) || packRegions(p).includes(R)));
      const get = have ? null : L.filter((p) => !done(p) && (packRegions(p).includes(R) || inB(p.bbox))).sort((a, b) => (b.from === 'sheet') - (a.from === 'sheet') || String(b.name).localeCompare(String(a.name)))[0] || null;
      out[kind] = { have, get };
    }
    return out;
  }
  function packFor(R, kind) { const cat = packCatalog(); return cat.filter((p) => packIsRoad(p) === (kind === 'road') && !(p.installed && p.installed.done) && packRegions(p).includes(R))[0] || null; }
  const packProg = new Map(); // a pack downloading while the user works: id → { frac, text }
  function packProgUi(id) {
    const v = packProg.get(id); document.querySelectorAll(`[data-packprog="${CSS.escape(id)}"]`).forEach((el) => {
      const t = el.querySelector('.pgt'), i = el.querySelector('.pbar i'); if (t) t.textContent = v ? `${Math.round((v.frac || 0) * 100)} %` : ''; if (i) i.style.width = `${Math.round(((v && v.frac) || 0) * 100)}%`; });
  }
  function packStop(id) { const job = dl; if (!job || job.id !== id || job.cancelled) return; job.cancelled = true; try { job.ctl.abort(); } catch (e) { /* stopped */ } if (job.step === 'downloading with Android') { job.detached = true; dl = null; } packProg.delete(id); toast('Stopped. Download again to go on from there.', 4000); packPopSoon(); }
  /** A Download button for a pack (its size on it), or its progress while it downloads, or Open in Drive where Download cannot work. */
  function packGetBtn(p, label) {
    if (packProg.has(p.id)) { const w = document.createElement('div'); w.className = 'packprog'; w.dataset.packprog = p.id; w.innerHTML = '<span class="pgl"></span><span class="pgt"></span><span class="pbar"><i></i></span>';
      w.querySelector('.pgl').textContent = `${label === 'Get the road pack' ? 'Getting the road pack' : 'Downloading'}`; const x = document.createElement('button'); x.type = 'button'; x.className = 'iconbtn sm'; x.setAttribute('aria-label', `Stop downloading ${p.name}`); x.textContent = '×'; x.addEventListener('click', () => packStop(p.id)); w.appendChild(x);
      setTimeout(() => packProgUi(p.id), 0); return w; }
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm packget';
    const mb = p.size ? Math.max(1, Math.round(p.size / 1048576)) : 0;
    if (packCanGet(p)) { b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>';
      b.append(`${label || 'Download'}${mb ? ` · ${mb} MB` : ''}`); b.setAttribute('aria-label', `${label || 'Download'} ${p.name}${mb ? `, ${mb} MB` : ''}`); b.addEventListener('click', () => startPackDl(p)); }
    else if (p.drive) { b.textContent = label && label !== 'Download' ? `${label} in Drive` : 'Open in Drive'; b.addEventListener('click', () => { window.open(`https://drive.google.com/file/d/${p.drive}/view`, '_blank', 'noopener'); toast('Download the file, then Settings → Maps → Import a pack file', 6000); }); }
    else return document.createComment('no way to get it here');
    return b;
  }
  function startPackDl(p) {
    if (dl) { toast(dl.cancelled ? 'Still stopping the last download; try again in a moment' : 'A map pack is already downloading'); return; }
    if (!navigator.onLine) { toast('Connect to the internet (Wi-Fi recommended) to download map packs'); return; }
    packProg.set(p.id, { frac: 0, text: '' }); packPopRender(); try { fillCoopChips(); } catch (e) { /* no record open */ }
    const r = downloadPack(p, { quiet: true }); if (!r) { packProg.delete(p.id); packPopRender(); }
  }
  let pkpTimer = 0, pkpNow = null;
  function packPopSoon(ms) { clearTimeout(pkpTimer); pkpTimer = setTimeout(packPopCheck, ms == null ? 1200 : ms); }
  const localDay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  function packPopCheck() {
    const box = $('packPop'); if (!box) return; pkpNow = null;
    const off = () => { box.hidden = true; };
    if (typeof map === 'undefined' || !map || map.getZoom() < 11) return off();
    if (!$('visitCard').hidden || !$('routeBar').hidden || !$('fixPanel').hidden) return off();
    const c = map.getCenter(), H = packsHere(c.lat, c.lng); if (!H) return off();
    const going = [...packProg.keys()].map((id) => packCatalog().find((p) => p.id === id)).filter((p) => p && packRegions(p).includes(H.reg));
    const miss = [H.road.get, H.map.get].filter(Boolean); going.forEach((p) => { if (!miss.some((x) => x.id === p.id)) miss.push(p); });
    if (!miss.length || ((S.packHide || {})[H.reg] === localDay() && !going.length)) return off();
    pkpNow = { reg: H.reg, list: miss }; packPopRender(); box.hidden = false;
  }
  function packPopRender() {
    const box = $('packPop'); if (!box || !pkpNow) return;
    const R = pkpNow.reg, rn = REGION_BY[R] ? `${REGION_BY[R][2]} (${REGION_BY[R][1]})` : R;
    $('pkpSub').textContent = `${rn} is not on this ${DEV} yet.`;
    const rows = $('pkpRows'); rows.innerHTML = '';
    pkpNow.list.forEach((p) => { const r = document.createElement('div'); r.className = 'pkprow'; const road = packIsRoad(p);
      const ic = document.createElement('span'); ic.className = 'pkpic'; ic.innerHTML = road ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3 4 21M16 3l4 18M12 4v3M12 11v3M12 18v2"/></svg>'
        : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/></svg>';
      const tx = document.createElement('div'); tx.className = 'pkptx'; const b = document.createElement('b'); b.textContent = p.name; const sp = document.createElement('span'); sp.textContent = road ? 'Road pack: towns for the coops, roads for the plan' : 'Map pack: the map with no signal'; tx.append(b, sp);
      r.append(ic, tx, packGetBtn(p, 'Download')); rows.appendChild(r); });
  }
  function packDone(id) { packProg.delete(id); packPopSoon(300); if (ed && document.querySelector('#editor .coopchips')) { coopAreas.clear(); renderBoq(); } }
  $('packImport').addEventListener('click', () => { $('packFileInput').value = ''; $('packFileInput').click(); });
  $('packFileInput').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    const head = new Uint8Array(await f.slice(0, 127).arrayBuffer()), hdr = pmtilesHeader(head);
    if (!hdr && roadPackMagic(head)) { // v2.35: a road pack file
      const base = f.name.replace(/\.roadpack$/i, ''), id = `file-${C.safeName(base).toLowerCase()}-${f.size}`;
      const known = packCatalog().find((x) => x.size && Math.abs(x.size - f.size) < 1048576 && /roads/i.test(x.name || '') && (x.name || '').toLowerCase().replace(/[^a-z]/g, '').includes(base.toLowerCase().replace(/^g-?esaa roads\s*-\s*/, '').replace(/\s*-\s*\d{4}-\d\d-\d\d$/, '').replace(/[^a-z]/g, '')));
      await runPackJob({ id: known && known.drive ? known.id : id, name: known ? known.name : base.replace(/^G-eSAA roads - /i, 'Roads · ').replace(/ - \d{4}-\d\d-\d\d$/, ''), size: f.size }, pumpFile(f), 'Importing');
      return;
    }
    if (!hdr) { toast('That file is not a map pack (.pmtiles) or a road pack (.roadpack). Choose the file you downloaded.', 6000); return; }
    if (hdr.need && f.size < hdr.need) { toast(`That file is incomplete: ${fmtMB(f.size)} of ${fmtMB(hdr.need)}. Its download stopped part way: download it again on Wi-Fi, then import it.`, 9000); LOG.warn('pack.short.file', { name: f.name.slice(0, 60), have: f.size, need: hdr.need }); return; } // v2.35.4
    if (hdr.tileType !== 1) { toast('That map file has picture tiles; G-eSAA needs a vector map pack (.pmtiles from Protomaps)', 6000); return; }
    const base = f.name.replace(/\.pmtiles$/i, ''), id = `file-${C.safeName(base).toLowerCase()}-${f.size}`;
    const known = packCatalog().find((x) => x.size === f.size && (x.name || '').toLowerCase().replace(/[^a-z0-9]/g, '').includes(C.safeName(base).toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8)));
    await runPackJob({ id: known && known.drive ? known.id : id, name: known ? known.name : base.replace(/[_-]+/g, ' '), size: f.size, bbox: hdr.bbox, maxzoom: hdr.maxzoom }, pumpFile(f), 'Importing');
  });
  $('areaDl').addEventListener('click', () => guard(downloadArea, 'Area not downloaded')); // v2.29
  $('packAddLink').addEventListener('click', () => {
    const v = $('packLink').value.trim(), id = driveId(v);
    if (!id) { toast('Paste a Google Drive share link, e.g. https://drive.google.com/file/d/…/view'); return; }
    S.packLinks = (S.packLinks || []).filter((x) => x.drive !== id);
    S.packLinks.push({ drive: id, name: $('packLinkName').value.trim() || 'Map pack from Google Drive' });
    persist(); $('packLink').value = ''; $('packLinkName').value = ''; renderOffline();
    toast(NATIVE || webDriveKey() ? 'Link added. Tap Download.' : 'Link added. Tap Open in Drive, download the file, then Import a pack file.', 4000);
  });
  $('pkpNot').addEventListener('click', () => { if (pkpNow) { S.packHide = { ...(S.packHide || {}), [pkpNow.reg]: localDay() }; persist(); } $('packPop').hidden = true; toast('Not again for this region today. Settings → Maps has the packs.', 4000); });
  $('pkpMaps').addEventListener('click', () => $('offlineBtn').click());
  map.on('moveend', () => packPopSoon());
  setTimeout(() => { Promise.resolve(packIndex || loadPackIndex()).catch(() => {}).finally(() => packPopSoon(0)); }, 4000); // (the website's own packs too, when it lists any)
  $('offlineBtn').addEventListener('click', async () => { openSheet('offline'); $('offGuide').hidden = true; renderOffline(); await Promise.all([loadPackIndex(), cloudSync(false)]); renderOffline(); });
  $('packRefresh').addEventListener('click', async () => { $('packSource').textContent = 'Checking for map packs…'; await Promise.all([loadPackIndex(), cloudSync(true)]); renderOffline(); });
  $('clearTiles').addEventListener('click', () => {
    const b = $('clearTiles');
    if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Tap again to delete viewed tiles'; setTimeout(() => { delete b.dataset.armed; b.textContent = 'Delete viewed map tiles'; }, 4000); return; }
    guard(async () => { await dbClear('tiles'); S.areas = []; persist(); await renderOffline(); toast('Viewed map tiles deleted'); });
  });

