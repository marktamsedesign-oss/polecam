  /* ================= GPS ================= */
  let fix = null, watchId = 0, gpsErr = 0, gpsPolling = false;
  const quality = (acc) => (acc == null ? '' : acc <= 5 ? 'good' : acc <= 15 ? 'fair' : 'poor');
  function startGps() {
    if (!('geolocation' in navigator)) { $('gpsText').textContent = 'No GPS on this device'; return; }
    if (watchId) return;
    watchId = navigator.geolocation.watchPosition(onFix, onGpsErr, { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
  }
  function onGpsErr(err) {
    gpsErr = err.code;
    const msg = err.code === 1 ? 'Location is off or blocked — turn it on and allow G-eSAA' : 'Searching for GPS…';
    $('gpsText').textContent = msg; $('camGpsText').textContent = msg;
    if (err.code === 1 && watchId) { navigator.geolocation.clearWatch(watchId); watchId = 0; }
    shutterState();
  }
  function stopGps() { if (watchId) { navigator.geolocation.clearWatch(watchId); watchId = 0; } }
  function onFix(pos) {
    const c = pos.coords, again = !!fix && pos.timestamp === fix.t && c.latitude === fix.lat && c.longitude === fix.lon; // (some phones hand the last position again: not a new fix)
    // beta 5.9: rx, when the fix reached the phone: its age counts from then, not from its own time (some phones' GPS clock is a few seconds off)
    fix = { lat: c.latitude, lon: c.longitude, acc: c.accuracy, alt: c.altitude, t: pos.timestamp, rx: again ? fix.rx : Date.now() }; gpsErr = 0;
    const q = quality(fix.acc), txt = `±${fix.acc < 10 ? fix.acc.toFixed(1) : Math.round(fix.acc)} m`;
    $('gpsDot').className = 'dot ' + q; $('gpsText').textContent = 'GPS ' + txt;
    $('camGpsDot').className = 'dot ' + q; $('camGpsText').textContent = 'GPS ' + txt;
    gpsLayer.clearLayers();
    L.circle([fix.lat, fix.lon], { pane: 'gpsPane', radius: fix.acc, color: '#1c7ed6', weight: 1, fillOpacity: 0.12, interactive: false }).addTo(gpsLayer);
    L.circleMarker([fix.lat, fix.lon], { pane: 'gpsPane', radius: 7, color: '#fff', weight: 2, fillColor: '#1c7ed6', fillOpacity: 1, interactive: false }).addTo(gpsLayer);
    shutterState();
    if (typeof visitGpsTick === 'function') visitGpsTick();
  }
  /** Asks the phone for a new fix now (some phones report rarely while standing still); it arrives through onFix. */
  function gpsPoll(ms) {
    if (gpsPolling || !('geolocation' in navigator) || gpsErr === 1) return;
    gpsPolling = true;
    try { navigator.geolocation.getCurrentPosition((p) => { gpsPolling = false; onFix(p); }, () => { gpsPolling = false; }, { enableHighAccuracy: true, maximumAge: 0, timeout: ms || 8000 }); } catch (e) { gpsPolling = false; }
  }
  /* beta 6.7 (owner: "do not accept if not the latest gps location. 5 second max"): every photo that needs a location, survey or PAT,
     cleanup and FAT, is kept only with a fix that reached the phone within GPS_WINDOW_MS of the shutter (see gpsNear). The beta 5.9
     rule (a survey photo kept with an older fix, refined in the 20 s after the shutter) is gone. A fix's age still counts from when
     it reached the phone (rx), not from its own time: some phones' GPS clock is a few seconds off. */
  const gpsAgeMs = () => (fix ? Date.now() - fix.rx : Infinity);
  const fmtAcc = (a) => `${a < 10 ? a.toFixed(1) : Math.round(a)} m`;
  /** The line about the fix of a record taken in beta 5.9–6.6 with an old fix, or one refined after the shutter (gpsAge, gpsRef);
      empty for a fresh one, so for every photo taken since beta 6.7. Shown on the record's map, for information. */
  function gpsNoteOf(g) {
    const ago = (s) => (s >= 90 ? `${Math.round(s / 60)} min` : `${s} s`);
    if (!g) return '';
    if (g.ref != null) return g.age == null ? `No GPS at the shutter: fix found ${g.ref} s later` : g.age * 1000 > GPS_WINDOW_MS ? `GPS ${ago(g.age)} old at the shutter, refined ${g.ref} s later` : `GPS refined ${g.ref} s after the shutter`;
    if (g.age != null && g.age * 1000 > GPS_WINDOW_MS) return `GPS was ${ago(g.age)} old at the shutter`;
    return '';
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopGps(); else startGps(); });

  /* ================= camera ================= */
  /* Capture rules: a photo is kept only if a GPS update reached the phone within GPS_WINDOW_MS of the shutter (beta 6.7: survey, PAT,
     cleanup, FAT and visits alike; by when it arrived, beta 5.9), waiting up to GPS_WAIT_MS for one; then it is checked for blur and
     exposure, and the painted Pole ID inside the guide box is read. */
  const GPS_WINDOW_MS = 5000, GPS_WAIT_MS = 5300;
  /* ================= beta 3.5: several photos per pin =================
     Photos per pin (1–4, 2 by default): after photo 1 the camera offers the next ones, up to that many; Done stops at any time.
     Photo 2 is the pole ID close-up by default (the old ID step): the green shutter keeps it as Pole tag and the ID is read from it.
     The record's first photo is the main one (stored under the record's id, as before); the others are listed in its photos, each
     with its label. A field partner's phone takes his coordinator's setting for the projects the coordinator sends (Set by).
     beta 6.7 (owner: "by default the app should capture one then displays that photo to add a model or edit some text"): photos per
     pin is how many the camera takes one after the other, 1 by default: after photo 1 the record opens with the photo full size (model,
     box, text), on its Photo/Model tab. More
     photos come from + Add photo in the record, up to PH_PIN_MAX a pin (a tower, OLT or ODC: PH_SITE_N), whatever that setting is;
     in PAT, cleanup and FAT the as-found, after and verification photos of a defect likewise. The setting is S.phN, written only by a
     tap on Settings → Camera → Photos per pin: a phone with none stored never chose (the old default 2 was never stored) and now gets
     1; a phone with one stored keeps it, 2 included. */
  const PH_DOC_DEF = { report: 'all', compl: 'all', defpdf: 'all', kmz: 'all', zip: 'main', ai: 'all' };
  const PH_DOCS = [['report', 'Photo report'], ['compl', 'Completion report'], ['defpdf', 'Deficiency List and progress of the fixes (PDF)'], ['kmz', 'Google Earth map (KMZ) balloon'], ['zip', 'Photos with their locations (ZIP)'], ['ai', 'Photos for teaching the app (ZIP)'], ['dxf', 'Plan drawing and its PDF']]; // (beta 6.7, UX step 3: the Export rows' names)
  function phSetOf(name) {
    const P = name ? pmeta(name).phSet : null, T = name && typeof tmTeam === 'function' ? tmTeam(name) : null;
    if (P && !P.free && T && T.role === 'fp') return { n: P.n, idp: P.idp === true && P.idpV === 2, docs: P.docs || {}, by: P.byName || 'your coordinator', locked: true }; // (beta 5.0: only a coordinator who ticked it since 2.44.5)
    return { n: S.phN || 1, idp: S.phIdp === true, docs: S.phDocs || {}, by: '', locked: false }; // (2.44.5: the pole ID close-up as photo 2 is off unless turned on; beta 6.7: 1 photo unless chosen)
  }
  const phN = (name) => Math.max(1, Math.min(4, Math.round(+phSetOf(name || S.project).n) || 1));
  const phIdp = (name) => phN(name) >= 2 && phSetOf(name || S.project).idp;
  const PH_SITE_N = 10, PH_PIN_MAX = 4; // 2.44.5: a tower, OLT or ODC keeps up to 10 photos (beta 6.7: any other pin up to 4, with + Add photo)
  const phNOf = (el) => (el === 'Site' || el === 'ODC' ? PH_SITE_N : PH_PIN_MAX);
  const phDoc = (k, name) => (k === 'dxf' ? 'main' : phSetOf(name || S.project).docs[k] || PH_DOC_DEF[k] || 'all');
  const phMine = () => ({ n: S.phN || 1, idp: S.phIdp === true, idpV: 2, docs: { ...PH_DOC_DEF, ...(S.phDocs || {}) }, byName: (S.user && S.user.name) || '', free: S.phBy === 'phone', at: new Date().toISOString() }); // (free: the coordinator lets each phone choose)
  const phOf = (r, k) => { const L = photosOf(r); return phDoc(k, r.project) === 'main' ? L.slice(0, 1) : L; }; // a record's photos for a document
  let stream = null, imageCapture = null, torchOn = false, wakeLock = null, camTarget = 'new', camBusy = false, camTick = 0, camPending = null, camSeq = 0;
  let photoOpts = null; // still-photo size: phones with 48–200 MP sensors are asked for about 12 MP (photos are kept at 2048 px anyway)
  const STILL_MAX_W = 4032, TAKE_MS = 6000;
  /* beta 5.9: the live picture is about 1920 px wide (it was asked for 4096 × 3072, which made the preview and the shutter slow);
     the photo itself is the camera's full-size still (takePhoto). A phone without stills (no ImageCapture, or a camera that
     stalled) keeps a frame of the live picture as the photo: it gets 2560 px, more than the 2048 px a photo is kept at. */
  const camPreviewSize = (still) => (still ? { width: { ideal: 1920 }, height: { ideal: 1440 } } : { width: { ideal: 2560 }, height: { ideal: 1920 } });
  function framesForStills() {
    const t = stream && stream.getVideoTracks()[0]; if (!t || !t.applyConstraints) return;
    t.applyConstraints(camPreviewSize(false)).then(() => { const st = t.getSettings ? t.getSettings() : {}; LOG.info('camera.frameSize', { video: `${st.width || '?'}×${st.height || '?'}` }); }).catch((e) => LOG.warn('camera.frameSize.fail', errInfo(e)));
  }
  async function takeStill() {
    try { return await imageCapture.takePhoto(photoOpts || undefined); }
    catch (e) { if (photoOpts) { photoOpts = null; return await imageCapture.takePhoto(); } throw e; }
  }
  const scanStep = () => camTarget === 'scan' || camTarget === 'newid';
  /** v2.19: the ID scan after each photo is set apart for surveys and for PAT / cleanup / FAT (where the ID is optional). */
  // v2.21: in PAT, cleanup and FAT the photo is of the defect: no ID scan after it unless turned on (Scan ID in the record stays)
  const readIdOn = () => (isAcc() ? S.readIdAcc === true : S.readId !== false);
  const gpsFresh = () => !!fix && gpsAgeMs() <= GPS_WINDOW_MS && gpsErr !== 1;
  /** beta 6.7: why the shutter is red, on the line over it ('' while the GPS is fresh). */
  function gpsWhy() {
    if (gpsErr === 1) return 'Location is off: turn it on for G-eSAA to take photos';
    if (!fix) return 'No GPS fix yet: wait for the green shutter';
    if (gpsFresh()) return '';
    const s = Math.round(gpsAgeMs() / 1000);
    return `No GPS update for ${s >= 90 ? `${Math.round(s / 60)} min` : `${s} s`}: wait for the green shutter`;
  }
  /** Shutter colour: green = GPS updated within 5 s (ready), red = GPS old, off or blocked (beta 6.7: survey, PAT, cleanup and FAT
      alike; the reason shows over the shutter, and a press waits up to 5 s for a fresh fix, else the photo is not kept); white while
      scanning an ID. Busy (a ring) from the press until the photo is kept (beta 5.9). */
  function shutterState() {
    const b = $('shutter'); if (!b) return;
    const ph2 = camTarget === 'newid' && camPending && camPending.ph, add = camTarget === 'add' && ed && !ed.acc, more = camTarget === 'newmore' || add; // beta 3.5 (beta 5.0: + Add photo needs no GPS: the pin has its place)
    const st = ph2 || more ? 'ok' : scanStep() ? 'scan' : gpsFresh() ? 'ok' : 'bad';
    b.className = st; b.classList.toggle('busy', b.getAttribute('aria-busy') === 'true');
    b.setAttribute('aria-label', ph2 ? 'Take photo 2 (Pole tag) and read the ID' : more ? `Take photo ${add ? 2 + (ed.photos || []).length : camPending ? camPending.k : ''}` : st === 'scan' ? 'Read the ID' : st === 'ok' ? 'Take photo (GPS ready)'
      : gpsErr === 1 ? 'Take photo (location is off: the photo is not kept without a GPS fix)' : 'Take photo (no fresh GPS fix: the photo waits up to 5 seconds for one, and is not kept without it)');
    const w = $('camGpsWhy'); if (w) { const t = st === 'bad' ? gpsWhy() : ''; if (w.textContent !== t) w.textContent = t; w.hidden = !t; }
  }
  /** beta 5.9: the press is seen at once: a white flash over the picture, a short buzz, and the shutter busy until the photo is kept. */
  function shutterFlash() {
    const f = $('camFlash'); if (f) { f.classList.remove('on'); void f.offsetWidth; f.classList.add('on'); }
    try { if (navigator.vibrate) navigator.vibrate(30); } catch (e) { /* not on this phone */ }
  }
  /** beta 5.9: work that can wait (preparing a photo for storage, redrawing the map) runs when the phone is idle, not at the press. */
  const idle = (fn, ms) => (window.requestIdleCallback ? requestIdleCallback(() => fn(), { timeout: ms || 2500 }) : setTimeout(fn, 300));
  function shutterBusy(on) {
    const b = $('shutter'); b.disabled = on; b.classList.toggle('busy', on);
    if (on) b.setAttribute('aria-busy', 'true'); else b.removeAttribute('aria-busy');
  }
  /** The guide box's shape and the H / V buttons follow the ID's orientation. */
  function setOrientUi() {
    $('idGuide').classList.toggle('v', S.idOrient === 'v');
    $('orientH').setAttribute('aria-pressed', String(S.idOrient !== 'v'));
    $('orientV').setAttribute('aria-pressed', String(S.idOrient === 'v'));
  }
  function showGuide() {
    const on = scanStep();
    $('idGuide').hidden = !on;
    setOrientUi();
    $('idGuideText').textContent = S.idOrient === 'v' ? 'Vertical ID inside the box' : `Fit the ${idWord()} inside the box`;
    const ph2 = camTarget === 'newid' && camPending && camPending.ph, add = camTarget === 'add' && ed && !ed.acc, more = camTarget === 'newmore' || add, N = phN(); // beta 3.5: photo 2 (the ID close-up), photos 3–4 (beta 5.0: + Add photo: the next ones, up to the pin's limit)
    $('scanPrompt').hidden = !(on || more);
    $('scanTitle').textContent = add ? `Photo ${2 + (ed.photos || []).length} of ${phNOf(ed.element || 'Pole')} · detail` : more ? `Photo ${camPending ? camPending.k : 2} of ${N} · detail` : ph2 ? `Photo 2 of ${N} · pole ID` : camTarget === 'newid' ? 'Photo kept · scan the ID' : 'Scan the ID';
    $('scanSkip').hidden = !(camTarget === 'newid' || more); $('scanSkip').textContent = ph2 || more ? 'Done' : 'Skip';
    $('scanSkip').setAttribute('aria-label', ph2 || more ? 'Done: save with the photos taken' : 'Skip the ID scan');
    ['orientH', 'orientV', 'scanHelp'].forEach((id) => { $(id).hidden = more; });
    $('scanShot').hidden = ph2 || more;
    $('camCount').hidden = !(camTarget === 'new' && N >= 2); if (!$('camCount').hidden) { $('camCountT').textContent = `Photo 1 of ${N} · Overview`; $('camCountD').textContent = Array.from({ length: N }, (_, i) => (i ? '○' : '●')).join(''); }
    $('scanPhoto').hidden = ph2 || more || !((camTarget === 'newid' && camPending && !isAcc()) || (camTarget === 'scan' && ed && !ed.acc && (ed.newBlob || ed.srcBlob))); // v2.17
    $('camReadId').hidden = camTarget !== 'new';
    $('camReadId').setAttribute('aria-pressed', String(readIdOn()));
    $('camNative').hidden = true; // v2.28: the phone's own camera app is no longer offered (photos are taken live, with the GPS check)
    shutterState();
    if (on && stream) { if (!finder.on) setZoom(S.scanZoom || 1); finderStart(); }
    else { finderStop(); if (stream && zoomLevel > zoomMax()) setZoom(1); else renderZoomBar(); }
  }
  function camGpsTick() {
    shutterState();
    if (!fix) return;
    const age = gpsAgeMs() / 1000, stale = age * 1000 > GPS_WINDOW_MS;
    $('camGpsDot').className = 'dot ' + (stale ? 'poor' : quality(fix.acc));
    $('camGpsText').textContent = `GPS ±${fmtAcc(fix.acc)} · ${age < 1.5 ? 'now' : age >= 90 ? `${Math.round(age / 60)} min ago` : `${Math.round(age)} s ago`}`;
    // Some phones report rarely while standing still: ask for a new fix so the shutter can turn green (and a photo just taken gets it).
    if (age > 2.5 && !scanStep()) gpsPoll(8000);
  }
  // a tap on H or V fixes the box's shape for this scan (otherwise it turns by itself to fit the ID, v2.16)
  $('orientH').addEventListener('click', () => { S.idOrient = 'h'; persist(); finderStop(); showGuide(); finder.manual = true; });
  $('scanHelp').addEventListener('click', () => { const on = $('scanSub').hidden; $('scanSub').hidden = !on; $('scanHelp').setAttribute('aria-expanded', String(on)); });
  $('orientV').addEventListener('click', () => { S.idOrient = 'v'; persist(); finderStop(); showGuide(); finder.manual = true; });
  $('scanSkip').addEventListener('click', () => { if (camTarget === 'newmore') guard(morePhotosDone, 'Not done'); else closeSheet(); }); // the photo is kept; the editor opens without an ID reading (beta 3.5: Done keeps the photos taken)
  // v2.17: read the ID on the photo instead (tap or swipe it there): the editor opens with the photo ready for that
  let photoReadNext = false;
  $('scanPhoto').addEventListener('click', async () => {
    finderStop();
    if (camTarget === 'newid') { photoReadNext = true; await closeSheet(); return; }
    await closeSheet(); openPhotoRead();
  });
  /* v2.19: ID photo — the camera focuses on the box and takes a full-size still; the ID is read from the box on the still, which is
     sharper than the live picture. Nothing sure read: the still opens, to tap the ID on it or draw a box round it. */
  $('scanShot').addEventListener('click', () => guard(takeIdShot, 'ID photo not taken'));
  /** The guide box (or the box drawn by hand) as shares of the camera picture. */
  function guideShare() {
    const v = $('video'), g = $('idGuide'); if (g.hidden || !v.videoWidth) return null;
    const vr = v.getBoundingClientRect(), st0 = $('camStage').getBoundingClientRect();
    const gr = finder.user ? { left: st0.left + finder.user.x, top: st0.top + finder.user.y, width: finder.user.w, height: finder.user.h } : g.getBoundingClientRect();
    const sc = Math.max(vr.width / v.videoWidth, vr.height / v.videoHeight), ox = vr.left + (vr.width - v.videoWidth * sc) / 2, oy = vr.top + (vr.height - v.videoHeight * sc) / 2;
    return { x: (gr.left - ox) / sc / v.videoWidth, y: (gr.top - oy) / sc / v.videoHeight, w: gr.width / sc / v.videoWidth, h: gr.height / sc / v.videoHeight,
      cx: gr.left + gr.width / 2, cy: gr.top + gr.height / 2, va: v.videoWidth / v.videoHeight };
  }
  /** The box on the still: the live picture is taken as the centre of the still when their shapes differ (a 16:9 preview of a 4:3 photo). */
  function shareOnStill(b, IW, IH) {
    let x0 = 0, y0 = 0, w = IW, h = IH;
    const sa = IW / IH;
    if (Math.abs(sa - b.va) > 0.02) { if (sa > b.va) { w = IH * b.va; x0 = (IW - w) / 2; } else { h = IW / b.va; y0 = (IH - h) / 2; } }
    return { x: x0 + b.x * w, y: y0 + b.y * h, w: b.w * w, h: b.h * h };
  }
  async function takeIdShot() {
    if (camBusy || !stream || !scanStep()) return;
    const b = guideShare(); if (!b) return;
    camBusy = true; shutterBusy(true); $('scanShot').disabled = true;
    const seq = camSeq, orient = S.idOrient === 'v' ? 'v' : 'h', t0 = Date.now();
    try {
      finderStop(); focusAt(b.cx, b.cy); camCheck('Focusing on the ID…');
      await new Promise((r) => setTimeout(r, 900)); // the focus settles
      if (seq !== camSeq) return;
      camCheck('Taking the ID photo…'); shutterFlash(); // (beta 5.9: the moment the still is taken)
      let blob = null;
      if (imageCapture) { try { blob = await withTimeout(takeStill(), TAKE_MS, 'slow'); } catch (e) { blob = null; LOG.warn('idshot.still.fail', errInfo(e)); } }
      if (!blob) { const v = $('video'), cv = document.createElement('canvas'); cv.width = v.videoWidth; cv.height = v.videoHeight; cv.getContext('2d').drawImage(v, 0, 0); blob = await toBlob(cv, 0.95); cv.width = cv.height = 0; }
      if (seq !== camSeq || !blob) return;
      const im = await loadImage(blob), { w: IW, h: IH } = dims(im), m = shareOnStill(b, IW, IH);
      const pad = Math.max(m.w, m.h) * 0.12, box = clipBox({ x: m.x - pad, y: m.y - pad, w: m.w + 2 * pad, h: m.h + 2 * pad }, IW, IH);
      const crop = cropOf(im, box, orient);
      // a second, separate reading: the ID found on the still around the box, else the box cut closer (used by itself only when both agree)
      const near = idNear(im, IW, IH, (m.x + m.w / 2) / IW, (m.y + m.h / 2) / IH), nb = near && clipBox(near, IW, IH);
      if (nb && nb.w > 8 && nb.h > 8) crop._second = cropOf(im, nb, near.v ? 'v' : 'h');
      else { const p2 = Math.max(m.w, m.h) * 0.04; crop._second = cropOf(im, clipBox({ x: m.x - p2, y: m.y - p2, w: m.w + 2 * p2, h: m.h + 2 * p2 }, IW, IH), orient); }
      if (im.close) im.close();
      LOG.info('idshot', { ms: Date.now() - t0, still: !!imageCapture, px: `${IW}×${IH}`, box: [Math.round(box.w), Math.round(box.h)], near: !!near, orient });
      camCheck(false);
      if (camTarget === 'newid' && camPending && camPending.ph) { // beta 3.5: photo 2, kept as Pole tag
        camPending.crop = crop; camPending.idShot = blob; camPending.idAt = new Date().toISOString(); idle(() => prepImages(blob)); // (beta 5.9: when the phone is idle)
        if (phN() > 2) enterMore(camPending, 3); else await closeSheet();
      } else if (camTarget === 'newid' && camPending) { camPending.crop = crop; camPending.live = null; camPending.idShot = blob; await closeSheet(); }
      else if (camTarget === 'scan') { await closeSheet(); readIdShot(crop, blob); }
    } finally { camBusy = false; shutterBusy(false); $('scanShot').disabled = false; camCheck(false); shutterState(); if (seq === camSeq && scanStep() && !$('camera').hidden) finderStart(); }
  }
  /** Reads the ID photo twice (the box, and the ID found around it); the ID is filled only when both readings agree. Otherwise
      the readings are offered as chips and the ID photo opens for a tap on the ID or a box round it. */
  async function readIdShot(crop, blob) {
    if (!ed) return;
    const token = ed.ocrToken = uid(), before = $('poleId').value; renderIdCands('reading'); // v2.42.4: before: what the field held
    let a = [], b = [];
    try { a = await readIdFrom(crop); if (crop._second) b = await readIdFrom(crop._second); } catch (e) { LOG.warn('idshot.read.fail', errInfo(e)); }
    if (!ed || ed.ocrToken !== token) return;
    const ta = a[0], tb = b[0], list = mergeIds(a, b), same = !!(ta && tb && ta.id === tb.id), best = same ? (ta.score >= tb.score ? ta : tb) : null;
    LOG.info('idshot.read', { a: ta ? `${ta.id} ${ta.conf}` : '', b: tb ? `${tb.id} ${tb.conf}` : '', same });
    if (best && best.conf >= (best.fits ? 55 : 80) && $('poleId').value === before) { // v2.42.4: not over an ID typed meanwhile
      $('poleId').value = best.id; ed.idTouched = true; ed.idRead = { id: best.id, conf: best.conf }; syncFromId(); checkDup();
      const rest = list.filter((c) => c.id !== best.id && (c.fits || c.conf >= 60));
      renderIdCands('done', rest, `Filled ${best.id} from the ID photo (read the same twice, ${best.conf}% sure) — check it.${rest.length ? ' Other readings:' : ''}`);
      return;
    }
    renderIdCands('done', list, list.length ? `${ta && tb ? 'The two readings of the ID photo differ' : 'Not read for sure'}: tap the right ID below, or tap the ID on the photo.` : undefined);
    if (editorSaving || pvOpen || stack[stack.length - 1] !== 'editor') return; // v2.21: not over a save, another sheet or a photo already open
    pvReadBlob = null; showBlob(blob, 'ID photo'); pvReadBlob = blob; setPhotoRead(true);
    toast(list.length ? 'Not read for sure: tap the ID on the photo (or close it and pick a reading)' : 'ID not read: tap the ID on the photo, or draw a box round it', 4500);
  }
  async function openCamera(target) {
    camTarget = target || 'new'; camPending = null; camSeq++; finder.manual = false; photoReadNext = false; // the box turns by itself until H / V is tapped
    const overPhoto = pvOpen; if (overPhoto) { pvOpen = false; hidePhotoView(); } // beta 6.7: the photo shown full size (after one photo) closes for the camera, which takes its place in the history
    openSheet('camera', overPhoto); startGps();
    $('camMsg').hidden = true; $('camTorch').hidden = true; $('qualBox').hidden = true; camCheck(false);
    showGuide();
    if ((camTarget === 'new' && readIdOn()) || camTarget === 'scan') ocrWarm();
    clearInterval(camTick); camTick = setInterval(camGpsTick, 1000); camGpsTick();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { useNativeCamera(); return; }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, ...camPreviewSize('ImageCapture' in window) } }); // beta 5.9: a lighter live picture (the still is full size)
      if ($('camera').hidden) { stopCamera(); return; } // closed while starting
      const v = $('video'); v.srcObject = stream; await v.play().catch(() => {});
      const track = stream.getVideoTracks()[0];
      imageCapture = 'ImageCapture' in window ? new ImageCapture(track) : null;
      photoOpts = null;
      { const st = track.getSettings ? track.getSettings() : {}; LOG.info('camera.open', { target: camTarget, video: `${st.width || '?'}×${st.height || '?'}`, fps: st.frameRate, imageCapture: !!imageCapture, mem: memMB() }); }
      if (imageCapture && imageCapture.getPhotoCapabilities) {
        withTimeout(imageCapture.getPhotoCapabilities(), 3000, 'slow').then((pc) => {
          const w = pc && pc.imageWidth, h = pc && pc.imageHeight;
          LOG.info('camera.photoCaps', { w: w ? `${w.min}–${w.max}/${w.step}` : null, h: h ? `${h.min}–${h.max}/${h.step}` : null });
          if (!w || !h || !(w.max > STILL_MAX_W + 200)) return;
          const snap = (r, v) => Math.max(r.min || 0, (r.min || 0) + Math.floor((v - (r.min || 0)) / (r.step || 1)) * (r.step || 1));
          const W = snap(w, STILL_MAX_W); photoOpts = { imageWidth: W, imageHeight: snap(h, Math.round(W * h.max / w.max)) };
          LOG.info('camera.photoOpts', photoOpts);
        }).catch((e) => LOG.warn('camera.photoCaps.fail', errInfo(e)));
      }
      const caps = track.getCapabilities ? track.getCapabilities() : {};
      if ((caps.focusMode || []).includes('continuous')) track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {}); // v2.17: keep refocusing
      LOG.info('camera.focus', { modes: caps.focusMode || null, poi: !!(track.getSettings && 'pointsOfInterest' in track.getSettings()) });
      $('camTorch').hidden = !caps.torch;
      zoomCaps = caps.zoom && (caps.zoom.max > (caps.zoom.min || 1) * 1.2 || caps.zoom.min < 0.95) ? caps.zoom : null; zoomLevel = 1; $('video').style.transform = '';
      LOG.info('camera.zoom', zoomCaps ? { min: zoomCaps.min, max: zoomCaps.max, step: zoomCaps.step } : { digital: true });
      showGuide(); // the zoom buttons and the live ID reader need the stream
      try { wakeLock = await navigator.wakeLock.request('screen'); } catch (e) { /* optional */ }
    } catch (e) {
      LOG.warn('camera.open.fail', errInfo(e));
      $('camMsg').hidden = false;
      $('camMsg').textContent = 'The in-app camera is blocked. Tap the camera button on the left to use your phone camera app.';
    }
  }
  /** Main photo accepted: keep the camera open and ask for the ID (pole, ODF or any other). */
  function enterIdStep(pending) {
    camPending = pending; camTarget = 'newid'; shotDraft(pending); // v2.21: the photo is kept while the ID is scanned
    $('qualBox').hidden = true; showGuide();
  }
  /** beta 3.5: the photos after photo 2 (or after photo 1 when photo 2 is not the ID close-up): the camera stays for photo k. */
  function enterMore(pending, k) {
    camPending = pending; pending.more = pending.more || []; pending.k = k; camTarget = 'newmore'; if (k === 2) shotDraft(pending);
    finderStop(); $('qualBox').hidden = true; showGuide();
  }
  /** The last photo taken, or Done: the record opens (a survey with the ID scan on and no ID photo: the ID step first, as before). */
  async function morePhotosDone() {
    const p = camPending;
    if (p && !isAcc() && !p.ph && !p.idAsked && readIdOn()) { p.idAsked = true; enterIdStep(p); return; }
    await closeSheet();
  }
  function stopCamera() {
    camSeq++; // anything still waiting for this camera (GPS, photo check) is dropped
    if (stream) stream.getTracks().forEach((t) => t.stop());
    finderStop(); persist(); // keeps the zoom used for reading IDs
    stream = null; imageCapture = null; torchOn = false; zoomCaps = null; zoomLevel = 1;
    $('video').srcObject = null; $('video').style.transform = ''; $('zoomBar').hidden = true;
    clearInterval(camTick);
    if (qualResolve) { qualResolve(false); qualResolve = null; }
    if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; }
    if (camPending) { // the camera closed during the ID step (Skip, X or Back): the photo is still used, once its check is done
      const p = camPending; camPending = null;
      setTimeout(async () => {
        const q = p.q || (p.qp ? await p.qp : null);
        if (q && q.flags && q.flags.length) { draftClear(); toast(`${QUAL_TITLE[q.flags[0]] || 'Photo not accepted'}. ${QUAL_TEXT[q.flags[0]] || 'Take it again.'}`, 7000); return; }
        await Promise.all((p.more || []).map((m) => m.qp)).catch(() => {}); // beta 5.9: photos 2… checked in the background (one that failed has been taken out)
        gotPhoto(p.blob, p.gps, p.source || 'camera', { q, takenAt: p.takenAt, crop: p.crop || null, live: p.live || null, idShot: p.idShot || null, ph2: !!p.ph, idAt: p.idAt || '', more: p.more || [] }); // (beta 3.5: photo 2 and the photos after it)
      }, 0);
    }
  }
  function camCheck(text) { $('camCheck').hidden = !text; if (text) $('camCheckText').textContent = text; }
  $('camClose').addEventListener('click', () => closeSheet());
  $('camReadId').addEventListener('click', () => {
    const on = !readIdOn(), k = isAcc() ? 'readIdAcc' : 'readId'; S[k] = on; persist(); showGuide();
    toast(on ? `After each photo you will be asked to scan the ID${isAcc() ? ' (PAT, cleanup and FAT)' : ''}` : `ID scan after each photo turned off${isAcc() ? ' for PAT, cleanup and FAT' : ''}`, 2600);
  });
  $('camTorch').addEventListener('click', async () => {
    if (!stream) return; torchOn = !torchOn;
    try { await stream.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: torchOn }] }); } catch (e) { toast('Flashlight not supported'); }
  });

  /** A fix that reached the phone within GPS_WINDOW_MS before the shot, or one that comes within GPS_WAIT_MS after it (beta 5.9: by
      when it arrived, not by its own time); null without one: the photo is not kept (beta 6.7: every photo with a location). */
  function gpsNear(shotAt) {
    const W = GPS_WINDOW_MS, ok = (f) => !!f && f.rx >= shotAt - W && gpsErr !== 1;
    const out = () => ({ lat: fix.lat, lon: fix.lon, acc: fix.acc, alt: fix.alt, age: Math.max(0, Math.round((shotAt - fix.rx) / 1000)) });
    if (ok(fix)) return Promise.resolve(out());
    camCheck('Checking GPS…');
    return new Promise((res) => {
      let done = false, tm = 0, iv = 0;
      const finish = (v) => { if (done) return; done = true; clearTimeout(tm); clearInterval(iv); camCheck(false); res(v); };
      tm = setTimeout(() => finish(ok(fix) ? out() : null), GPS_WAIT_MS);
      iv = setInterval(() => { if (ok(fix)) finish(out()); }, 200);
      try {
        navigator.geolocation.getCurrentPosition((p) => { onFix(p); if (ok(fix)) finish(out()); }, () => {},
          { enableHighAccuracy: true, maximumAge: 0, timeout: GPS_WAIT_MS - 300 });
      } catch (e) { /* the watch may still deliver */ }
    });
  }

  /** Crop of what is inside the guide box, taken from the live video frame (what the user sees). */
  function grabGuideCrop() {
    const v = $('video'), g = $('idGuide');
    if (g.hidden || !v.videoWidth) return null;
    const vr = v.getBoundingClientRect(), st0 = $('camStage').getBoundingClientRect();
    const gr = finder.user ? { left: st0.left + finder.user.x, top: st0.top + finder.user.y, width: finder.user.w, height: finder.user.h } : g.getBoundingClientRect(); // v2.17: a swiped box as marked
    const sc = Math.max(vr.width / v.videoWidth, vr.height / v.videoHeight); // object-fit: cover
    const ox = (vr.width - v.videoWidth * sc) / 2, oy = (vr.height - v.videoHeight * sc) / 2;
    const sx = Math.max(0, (gr.left - vr.left - ox) / sc), sy = Math.max(0, (gr.top - vr.top - oy) / sc);
    const sw = Math.min(v.videoWidth - sx, gr.width / sc), sh = Math.min(v.videoHeight - sy, gr.height / sc);
    if (sw < 20 || sh < 10) return null;
    const cv = document.createElement('canvas'); cv.width = Math.round(sw); cv.height = Math.round(sh);
    cv.getContext('2d').drawImage(v, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
    cv._orient = S.idOrient === 'v' ? 'v' : 'h';
    return cv;
  }


  /* ================= zoom ================= */
  /* The phone's own camera zoom when the camera offers it (the photo is zoomed too); otherwise a digital zoom of the
     picture, offered only while reading the ID (the ID is read from what is on screen, so it gains the same detail). */
  let zoomCaps = null, zoomLevel = 1, zoomBusy = false, zoomWant = null;
  /* v2.28: 1× is the main camera; a camera that zooms out below 1 (its wide lens, e.g. 0.5×) offers 0.5× too */
  const zoomBase = () => (zoomCaps ? (zoomCaps.min < 0.95 ? 1 : zoomCaps.min || 1) : 1);
  const zoomMin = () => (zoomCaps && zoomCaps.min < 0.95 ? Math.max(0.3, zoomCaps.min) : 1);
  const zoomMax = () => (zoomCaps ? Math.min(10, zoomCaps.max / zoomBase()) : scanStep() ? 4 : 1);
  async function setZoom(z) {
    const nz = Math.max(zoomMin(), Math.min(zoomMax(), z || 1));
    if (Math.abs(nz - zoomLevel) > 0.05 && finder.on) { finder.box = null; finder.user = null; finder.read = null; finder.agree = 0; finder.stable = 0; guideReset(); finderLabel('Looking for the ID…'); } // a reading from before the zoom no longer matches the box
    zoomLevel = nz;
    const v = $('video');
    if (zoomCaps && stream) {
      if (zoomBusy) { zoomWant = zoomLevel; renderZoomBar(); return; } // a pinch sends many steps: keep only the last
      zoomBusy = true;
      try {
        const base = zoomBase(), step = zoomCaps.step || 0.1;
        await stream.getVideoTracks()[0].applyConstraints({ advanced: [{ zoom: Math.min(zoomCaps.max, Math.max(zoomCaps.min, Math.round((base * zoomLevel) / step) * step)) }] });
        v.style.transform = '';
      } catch (e) { LOG.warn('camera.zoom.fail', errInfo(e)); zoomCaps = null; } // use the digital zoom instead
      finally { zoomBusy = false; }
      if (zoomWant != null) { const w = zoomWant; zoomWant = null; if (Math.abs(w - zoomLevel) > 0.01 || !zoomCaps) return setZoom(w); }
    }
    if (!zoomCaps) v.style.transform = zoomLevel > 1.01 ? `scale(${zoomLevel.toFixed(3)})` : '';
    if (scanStep()) S.scanZoom = zoomLevel;
    renderZoomBar();
  }
  function renderZoomBar() {
    const max = zoomMax(), bar = $('zoomBar'); bar.hidden = !stream || max <= 1.01;
    let preset = false;
    bar.querySelectorAll('button').forEach((b) => { const z = +b.dataset.z, on = Math.abs(z - zoomLevel) < 0.05; b.hidden = z > max + 0.01 || z < zoomMin() - 0.01; b.setAttribute('aria-pressed', String(on)); preset = preset || on; });
    $('zoomVal').hidden = preset; $('zoomVal').textContent = `${zoomLevel.toFixed(1)}×`;
  }
  $('zoomBar').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) setZoom(+b.dataset.z); });
  /* pinch to zoom; a tap points the ID reader (and the focus, where the camera allows it) at that spot */
  const camPtrs = new Map(); let pinch0 = null, tap0 = null, swipe = null;
  const ptrDist = () => { const [a, b] = [...camPtrs.values()]; return Math.hypot(a.x - b.x, a.y - b.y) || 1; };
  $('camStage').addEventListener('pointerdown', (e) => {
    if (e.target.closest('#zoomBar')) return;
    camPtrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (camPtrs.size === 2) { pinch0 = { d: ptrDist(), z: zoomLevel }; tap0 = null; swipe = null; drawRect($('swipeLine'), null); } else tap0 = { x: e.clientX, y: e.clientY, t: Date.now() };
  });
  $('camStage').addEventListener('pointermove', (e) => {
    if (!camPtrs.has(e.pointerId)) return;
    camPtrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch0 && camPtrs.size === 2) setZoom(pinch0.z * ptrDist() / pinch0.d);
    else if (tap0 && camPtrs.size === 1 && scanStep() && (swipe || Math.hypot(e.clientX - tap0.x, e.clientY - tap0.y) > 20)) { // v2.18: a drag draws a box round the ID
      swipe = { x0: tap0.x, y0: tap0.y, x1: e.clientX, y1: e.clientY }; drawRect($('swipeLine'), swipe, $('camStage').getBoundingClientRect());
    }
  });
  const ptrEnd = (e) => {
    if (!camPtrs.has(e.pointerId)) return;
    camPtrs.delete(e.pointerId);
    if (camPtrs.size < 2) pinch0 = null;
    if (swipe) { const sw = swipe; swipe = null; drawRect($('swipeLine'), null); if (e.type === 'pointerup' && !camPtrs.size) markDrawn(sw); }
    else if (tap0 && e.type === 'pointerup' && Math.hypot(e.clientX - tap0.x, e.clientY - tap0.y) < 12 && Date.now() - tap0.t < 450) camTap(e.clientX, e.clientY);
    tap0 = null;
  };
  $('camStage').addEventListener('pointerup', ptrEnd); $('camStage').addEventListener('pointercancel', ptrEnd);
  function camTap(cx, cy) {
    const st = $('camStage').getBoundingClientRect(), nx = (cx - st.left) / st.width, ny = (cy - st.top) / st.height;
    const ring = $('tapRing'); ring.hidden = true; void ring.offsetWidth; ring.style.left = `${cx - st.left}px`; ring.style.top = `${cy - st.top}px`; ring.hidden = false;
    finder.focus = { x: nx, y: ny, until: Date.now() + 6000 }; finder.box = null; finder.read = null; finder.agree = 0; finder.user = null;
    focusAt(cx, cy); // the camera focuses there, on phones that allow it
  }
  /** The box being drawn between two corners (el: #swipeLine on the camera, #pvMark on the photo); sw null hides it. rel: the parent's box. */
  function drawRect(el, sw, rel) {
    if (!sw) { el.hidden = true; return; }
    const ox = rel ? rel.left : 0, oy = rel ? rel.top : 0, r = rectOf(sw);
    el.hidden = false; Object.assign(el.style, { left: `${r.x - ox}px`, top: `${r.y - oy}px`, width: `${r.w}px`, height: `${r.h}px` });
  }
  /** Two corners -> {x, y, w, h, v}: v (a vertical ID) when the box is taller than wide. */
  const rectOf = (sw) => { const x = Math.min(sw.x0, sw.x1), y = Math.min(sw.y0, sw.y1), w = Math.abs(sw.x1 - sw.x0), h = Math.abs(sw.y1 - sw.y0); return { x, y, w, h, v: h > w }; };
  const clipBox = (b, W, H) => { const x0 = Math.max(0, b.x), y0 = Math.max(0, b.y), x1 = Math.min(W, b.x + b.w), y1 = Math.min(H, b.y + b.h); return { x: x0, y: y0, w: Math.max(0, x1 - x0), h: Math.max(0, y1 - y0), v: b.v }; };
  /** A box drawn round the ID on the camera (v2.18; a swipe in v2.17): the box stays where it was drawn (no searching), a taller
      than wide box means a vertical ID, the camera focuses on it, and what is in it is read until the ID is clear. A tap, a new
      box or a zoom change releases it. */
  function markDrawn(sw) {
    const st = $('camStage').getBoundingClientRect(), b = rectOf({ x0: sw.x0 - st.left, y0: sw.y0 - st.top, x1: sw.x1 - st.left, y1: sw.y1 - st.top });
    if (b.w < 24 || b.h < 24) return;
    // room round the drawn box, mostly across the ID (a box drawn tight on the characters still reads)
    const ps = Math.min(b.w, b.h) * 0.25 + 6, pl = Math.max(b.w, b.h) * 0.05 + 4, padX = b.v ? ps : pl, padY = b.v ? pl : ps;
    const box = clipBox({ x: b.x - padX, y: b.y - padY, w: b.w + 2 * padX, h: b.h + 2 * padY, v: b.v }, st.width, st.height); if (box.w < 20 || box.h < 20) return;
    S.idOrient = b.v ? 'v' : 'h'; persist(); setOrientUi();
    Object.assign(finder, { manual: true, user: { x: box.x, y: box.y, w: box.w, h: box.h }, box: { x: box.x, y: box.y, w: box.w, h: box.h }, stable: 2, read: null, list: null, agree: 0, way: null, misses: 0, flip: 0, flipS: 0, focus: null, lastOcrAt: 0 });
    $('idGuide').classList.add('fixed'); guidePlace(finder.box); finderLabel(b.v ? 'Reading the boxed ID (vertical)…' : 'Reading the boxed ID…');
    focusAt(st.left + box.x + box.w / 2, st.top + box.y + box.h / 2);
    LOG.info('finder.box', { v: b.v, w: Math.round(box.w), h: Math.round(box.h) });
  }
  /** v2.17: the camera focuses (and sets the light) on a point given in screen pixels, then after a few seconds focuses by
      itself again. Phones that do not allow it simply ignore it. */
  let focusTimer = 0;
  function focusAt(cx, cy) {
    const v = $('video'); if (!stream || !v.videoWidth) return;
    const vr = v.getBoundingClientRect(), sc = Math.max(vr.width / v.videoWidth, vr.height / v.videoHeight);
    const ox = vr.left + (vr.width - v.videoWidth * sc) / 2, oy = vr.top + (vr.height - v.videoHeight * sc) / 2;
    const x = Math.max(0, Math.min(1, (cx - ox) / sc / v.videoWidth)), y = Math.max(0, Math.min(1, (cy - oy) / sc / v.videoHeight)); // in the camera picture, not the screen
    const track = stream.getVideoTracks()[0], caps = track.getCapabilities ? track.getCapabilities() : {}, modes = caps.focusMode || [];
    const one = { pointsOfInterest: [{ x, y }] }; if (modes.includes('single-shot')) one.focusMode = 'single-shot';
    track.applyConstraints({ advanced: [one] }).catch(() => track.applyConstraints({ advanced: [{ pointsOfInterest: [{ x, y }] }] }).catch(() => {}));
    clearTimeout(focusTimer);
    if (modes.includes('continuous')) focusTimer = setTimeout(() => { if (stream) stream.getVideoTracks()[0].applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {}); }, 6000);
  }

