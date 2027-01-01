  /* ================= live ID reader ================= */
  /* While the ID is scanned, the box follows the painted ID like a face-detection box: a few times a second a small copy
     of the picture is searched for a row (or column) of high-contrast strokes, and the best one near the centre (or near
     where you tapped) gets the box. When the box holds still, the text inside is read in the background; the reading is
     shown on the box, and when the same known-format ID is read twice it is used by itself (Settings → Camera). */
  const STEADY = 6; // mean grey change per frame below which the picture counts as steady (v2.17; set on test pictures, check the App log on phones)
  const finder = { on: false, timer: 0, box: null, score: 0, misses: 0, stable: 0, reading: false, lastOcrAt: 0, read: null, list: null, crop: null, agree: 0, focus: null, cv: null, n: 0, ms: 0, vway: 0, way: null, reads: 0, t0: 0, flip: 0, manual: false };
  function finderStart() {
    if (finder.on || !stream) return;
    Object.assign(finder, { glyphHits: 0, on: true, box: null, score: 0, misses: 0, stable: 0, read: null, list: null, crop: null, agree: 0, n: 0, ms: 0, way: null, reads: 0, flip: 0, flipS: 0, user: null, prev: null, motion: null, mSum: 0, mN: 0, held: 0, t0: performance.now() });
    ocrWorker(); finderLabel('Looking for the ID…'); finderTick();
  }
  function finderStop() {
    if (finder.on && finder.n) LOG.info('finder', { frames: finder.n, avgMs: Math.round(finder.ms / finder.n), reads: finder.reads, ms: Math.round(performance.now() - finder.t0), read: finder.read ? finder.read.id : null, motion: finder.mN ? +(finder.mSum / finder.mN).toFixed(1) : null, held: finder.held, swipe: !!finder.user, glyph: finder.glyphHits || 0 });
    finder.on = false; clearTimeout(finder.timer); finder.focus = null; guideReset(); $('scanPrompt').classList.remove('found');
  }
  function finderLabel(t, got) { $('idGuideText').textContent = t; $('idGuide').classList.toggle('got', !!got); }
  function guideReset() { const g = $('idGuide'); g.classList.remove('track', 'got', 'fixed'); g.style.left = g.style.top = g.style.width = g.style.height = g.style.right = ''; }
  function guidePlace(b) {
    const g = $('idGuide'); g.classList.add('track');
    g.style.right = 'auto'; g.style.left = `${b.x}px`; g.style.top = `${b.y}px`; g.style.width = `${b.w}px`; g.style.height = `${b.h}px`;
  }
  function finderTick() {
    if (!finder.on) return;
    const t0 = performance.now();
    try { finderStep(); } catch (e) { LOG.warn('finder.fail', errInfo(e)); finderStop(); return; }
    const ms = performance.now() - t0; finder.n++; finder.ms += ms;
    finder.timer = setTimeout(finderTick, Math.max(140, 260 - ms));
  }
  const iou = (a, b) => { const x = Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)), y = Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y)); const i = x * y; return i / (a.w * a.h + b.w * b.h - i || 1); };
  function finderStep() {
    const v = $('video'); if (!v.videoWidth || $('camera').hidden || !scanStep()) return;
    const st = $('camStage').getBoundingClientRect(), vr = v.getBoundingClientRect();
    const sc = Math.max(vr.width / v.videoWidth, vr.height / v.videoHeight), ox = vr.left + (vr.width - v.videoWidth * sc) / 2, oy = vr.top + (vr.height - v.videoHeight * sc) / 2;
    const vx = Math.max(0, (st.left - ox) / sc), vy = Math.max(0, (st.top - oy) / sc), vw = Math.min(v.videoWidth - vx, st.width / sc), vh = Math.min(v.videoHeight - vy, st.height / sc);
    if (vw < 40 || vh < 40) return;
    const W = finder.n > 4 && finder.ms / finder.n > 110 ? 180 : 240, H = Math.max(40, Math.round(W * vh / vw)); // slower phones search a smaller copy
    if (!finder.cv) finder.cv = document.createElement('canvas');
    const cv = finder.cv; if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(v, vx, vy, vw, vh, 0, 0, W, H);
    const focus = finder.focus && Date.now() < finder.focus.until ? finder.focus : null, orient = S.idOrient === 'v' ? 'v' : 'h';
    const px = g.getImageData(0, 0, W, H).data;
    // v2.17: how much the picture moved since the last frame (mean change of a coarse grey copy). Reading waits for a steady
    // picture, so the crop is sharp, but never more than 1.5 s, so a shaky hand still gets a reading
    { const gw = Math.floor(W / 3), gh = Math.floor(H / 3), cur = new Uint8Array(gw * gh), prev = finder.prev && finder.prev.length === cur.length ? finder.prev : null;
      let diff = 0;
      for (let y = 0, k = 0; y < gh; y++) for (let x = 0; x < gw; x++, k++) { const j = (y * 3 * W + x * 3) * 4; cur[k] = (px[j] * 77 + px[j + 1] * 150 + px[j + 2] * 29) >> 8; if (prev) diff += Math.abs(cur[k] - prev[k]); }
      finder.prev = cur;
      if (prev) { const m = diff / cur.length; finder.motion = finder.motion == null ? m : finder.motion * 0.5 + m * 0.5; finder.mSum += m; finder.mN++; } }
    const steady = finder.motion == null || finder.motion < STEADY || Date.now() - finder.lastOcrAt > 1500;
    const readNow = () => {
      if (finder.reading || Date.now() - finder.lastOcrAt <= (nativeReader() || glyphOn() ? 120 : 220)) return;
      if (!steady) { finder.held++; if (!finder.read) finderLabel('Hold steady…'); return; }
      liveRead(orient);
    };
    if (finder.user) { // v2.17: the ID marked with a swipe: the box stays where the swipe put it, nothing is searched
      finder.box = { ...finder.user }; guidePlace(finder.box); $('scanPrompt').classList.add('found');
      readNow(); return;
    }
    // v2.16: a tag painted downwards (characters one above the other) is looked for near the centre, at twice the detail;
    // found while the box is horizontal it turns the box (unless H / V was tapped for this scan), and in vertical mode it
    // places the box, as cables beside the tag can draw the column box off it
    const odd = finder.n % 2 === 1, auto = !finder.manual && !finder.read;
    const stack = orient === 'v' || (auto && !odd) ? stackLook(v, vx, vy, vw, vh, focus, W / vw) : null; // in H: every other frame
    let cand = orient === 'v' && stack && stack.n >= 4 ? { ...stack, stack: true } : C.findIdBox(px, W, H, orient, focus);
    if (auto) {
      let other = null, why = null;
      // a column of five or more characters, seen twice, turns a horizontal box
      if (orient === 'h' && !odd) { finder.flipS = stack && stack.n >= 5 ? (finder.flipS || 0) + 1 : 0; if (finder.flipS >= 2) { other = 'v'; why = { stack: stack.n }; } }
      if (odd && !(cand && cand.stack)) { // the other frames: the other way round is searched too, and a clearly better box there turns it
        const o2 = orient === 'v' ? 'h' : 'v', alt = C.findIdBox(px, W, H, o2, focus);
        const better = alt && alt.score >= 4 && alt.score > 1.3 * (cand ? cand.score : 0) && !(cand && cand.stack);
        finder.flip = better ? (finder.flip || 0) + 1 : 0;
        if (finder.flip >= 2) { other = o2; why = { score: alt.score, was: cand ? cand.score : 0 }; }
      }
      if (other) {
        S.idOrient = other; persist(); LOG.info('finder.turn', { to: other, ...why });
        Object.assign(finder, { flip: 0, flipS: 0, box: null, read: null, list: null, agree: 0, stable: 0, way: null, misses: 0 });
        guideReset(); setOrientUi(); finderLabel(other === 'v' ? 'Vertical ID: box turned' : 'Horizontal ID: box turned');
        return;
      }
    }
    const k = st.width / W; // the visible picture fills the camera area
    if (cand) {
      const padL = (orient === 'h' ? cand.w * 0.1 : cand.w * 0.35) + 4, padS = (orient === 'h' ? cand.h * 0.35 : cand.h * 0.06) + 4;
      // a column of characters gets room above and below: a character the search missed is still in the box to read
      const px = cand.stack ? cand.w * 0.6 + 4 : orient === 'h' ? padL : padS, py = cand.stack ? cand.h * 0.25 + 4 : orient === 'h' ? padS : padL;
      const x0 = Math.max(0, (cand.x - px) * k), y0 = Math.max(0, (cand.y - py) * k);
      const nb = { x: x0, y: y0, w: Math.min(st.width - x0, (cand.w + 2 * px) * k), h: Math.min(st.height - y0, (cand.h + 2 * py) * k) };
      if (finder.box && iou(finder.box, nb) > 0.3) {
        const a = 0.5; finder.box = { x: finder.box.x + (nb.x - finder.box.x) * a, y: finder.box.y + (nb.y - finder.box.y) * a, w: finder.box.w + (nb.w - finder.box.w) * a, h: finder.box.h + (nb.h - finder.box.h) * a };
        finder.stable = iou(finder.box, nb) > 0.6 ? finder.stable + 1 : 0;
      } else if (!finder.box || cand.score > finder.score * 1.3 || finder.misses >= 2) {
        finder.box = nb; finder.stable = 0; finder.read = null; finder.agree = 0;
        finderLabel('Hold steady…');
      }
      finder.score = cand.score; finder.misses = 0;
    } else if (++finder.misses > 6 && finder.box) {
      finder.box = null; finder.read = null; finder.agree = 0; guideReset(); finderLabel('Looking for the ID… tap it, or zoom in');
    }
    if (finder.box) guidePlace(finder.box);
    $('scanPrompt').classList.toggle('found', !!finder.box); // a shorter prompt once the box has found something
    if (finder.box && finder.stable >= 1) readNow();
  }
  /** A column of upright characters near the centre (or the tap) of the camera picture, searched at about twice the detail of
      the box finder (a tag's characters are only a few pixels tall there). The box comes back in the finder's frame pixels. */
  function stackLook(v, vx, vy, vw, vh, focus, toF) {
    const fx = focus ? focus.x : 0.5, fy = focus ? focus.y : 0.45, rw = vw * 0.44, rh = vh * 0.8;
    const rx = Math.max(vx, Math.min(vx + vw - rw, vx + vw * fx - rw / 2)), ry = Math.max(vy, Math.min(vy + vh - rh, vy + vh * fy - rh / 2));
    const SW = Math.max(40, Math.min(200, Math.round(rw))), SH = Math.max(40, Math.round(SW * rh / rw));
    if (!finder.scv) finder.scv = document.createElement('canvas');
    const cv = finder.scv; if (cv.width !== SW || cv.height !== SH) { cv.width = SW; cv.height = SH; }
    const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(v, rx, ry, rw, rh, 0, 0, SW, SH);
    const s = C.findStack(g.getImageData(0, 0, SW, SH).data, SW, SH, null, true);
    if (!s) return null;
    const k = rw / SW; // search pixels → video pixels
    return { x: (rx - vx + s.x * k) * toF, y: (ry - vy + s.y * k) * toF, w: s.w * k * toF, h: s.h * k * toF, n: s.n, score: s.score };
  }
  async function liveRead(orient) {
    finder.reading = true; finder.lastOcrAt = Date.now();
    const box = finder.box && { ...finder.box };
    try {
      const crop = grabGuideCrop(); if (!crop) return;
      if (!finder.read) finderLabel('Reading…');
      // a vertical ID is either a column of upright characters or a sideways line: the way that read the last ID is tried
      // first, the others in turn until one reads, then that way is kept
      finder.reads++;
      // v2.20: the app's own character network first (a few milliseconds); the text reader only when it reads nothing sure
      if (glyphOn()) {
        const gres = glyphReadCanvas(crop, orient === 'v' ? 'v' : 'h', true); // live: no search for raised letters (slow)
        if (gres.length) {
          const gl = C.idCandidates(gres, lastIdForShape(), idOpts()), gb = gl[0];
          if (gres[0].cut) { if (!finder.read) finderLabel('Reading… keep the whole ID in the box'); }
          else if (gb && gb.fits && gb.conf >= 80 && (gb.exact || /X/.test(gb.id))) { liveUse(gb, gl, crop, orient, null, !/[A-Z]/.test(gres[0].words.map((w) => w.text).join('').replace(/X/g, ''))); finder.glyphHits = (finder.glyphHits || 0) + 1; return; }
        }
        if ((finder.glyphHits || 0) > 0 && finder.reads % 3) return; // the network has read this ID before: the slow reader only now and then
      }
      const VW = ['stacked', 'cw', 'ccw'], v0 = Math.max(0, VW.indexOf(S.vWay));
      const way = orient !== 'v' ? 'line' : finder.way || VW[(v0 + finder.vway++) % 3];
      // v2.16: a column of characters is set out as a line first; only when none is found is the column read as it is
      const strip = way === 'stacked' ? stackToLine(crop) : null, column = way === 'stacked' && !strip;
      const src = way === 'cw' ? rotated(crop, 90) : way === 'ccw' ? rotated(crop, -90) : strip || crop;
      let r = null;
      if (nativeReader()) { try { r = strip ? await readStrip(strip, true) : await nativeRead(src); } catch (e) { r = null; } } // ML Kit in the Android app
      if (!r && strip) r = await readStrip(strip, false);
      if (!r) {
        // a smaller picture reads about twice as fast and as well: the text reader scales each line to ~40 px anyway
        const png = column ? await prepStacked(crop, 160) : await prepForOcr(src, strip ? strip.height : 112);
        r = await ocrRun(png, column ? 6 : 7, { thresholding_method: 0 });
      }
      if (!finder.on || !r.ok || !finder.box || iou(box, finder.box) < 0.4) return; // the box moved on meanwhile
      const list = C.idCandidates([column ? { ...r, stacked: true } : r], lastIdForShape(), idOpts()), best = list[0];
      // v2.16: a column read only in part (cut off by the box, or fewer characters read than the column has) is not used
      const said = (r.words || []).filter((w) => w.conf >= 20).map((w) => w.text).join('').replace(/[^A-Za-z0-9-]/g, '');
      if (best && strip && (strip._cut || said.length < strip._chars - 1)) { if (!finder.read) finderLabel('Reading… keep the whole ID in the box'); return; }
      const numOnly = !!best && !/[A-Za-z]/.test(said); // painted without a prefix: two matching readings, never one
      if (best && best.fits && best.conf >= 55) liveUse(best, list, crop, orient, way, numOnly);
      else if (!finder.read) finderLabel('Reading… zoom in or tap the ID');
    } catch (e) { LOG.warn('finder.read.fail', errInfo(e)); }
    finally { finder.reading = false; }
  }
  /** A live reading of a known ID format: shown on the box; used by itself when it is clear enough or read the same twice. */
  function liveUse(best, list, crop, orient, way, numOnly) {
    finder.agree = finder.read && finder.read.id === best.id ? finder.agree + 1 : 1;
    const prev = finder.read; finder.read = best; finder.list = list; finder.crop = crop;
    if (orient === 'v' && way) { finder.way = way; S.vWay = way; }
    finderLabel(`${best.id} · ${best.conf}%`, true);
    // one clear reading of a known ID is enough; otherwise the same ID read twice
    if ((camTarget === 'newid' && camPending && camPending.ph ? S.phAuto !== false : S.idAuto !== false) && ((best.exact && best.conf >= 85 && !numOnly) || (finder.agree >= 2 && Math.min(best.conf, prev ? prev.conf : 0) >= 65))) acceptLive(); // (beta 3.5: photo 2 by itself)
  }
  /** The reading on the box is used: the ID step ends (new photo) or the scan result goes to the editor. */
  function liveResult() { return finder.read ? { best: finder.read, list: finder.list || [finder.read] } : null; }
  async function acceptLive() {
    const live = liveResult(), crop = finder.crop; if (!live) return;
    finderLabel(`Got ${live.best.id}`, true);
    try { if (navigator.vibrate) navigator.vibrate(60); } catch (e) { /* optional */ }
    LOG.info('finder.accept', { id: live.best.id, conf: live.best.conf, auto: true, reads: finder.reads, ms: Math.round(performance.now() - finder.t0) });
    finderStop();
    if (camTarget === 'newid' && camPending && camPending.ph) { camPending.live = live; guard(takeIdShot, 'Photo 2 not taken'); return; } // beta 3.5: the ID read clearly: photo 2 is taken
    if (camTarget === 'newid' && camPending) { camPending.crop = crop; camPending.live = live; await closeSheet(); }
    else if (camTarget === 'scan') { await closeSheet(); applyLiveRead(live); }
  }
  function applyLiveRead(live) {
    if (!ed || !live) return;
    $('poleId').value = live.best.id; ed.idTouched = true; ed.idRead = { id: live.best.id, conf: live.best.conf };
    syncFromId(); checkDup();
    renderIdCands('done', live.list.filter((c) => c.id !== live.best.id), `Read by the live camera: ${live.best.id} (${live.best.conf}% sure) — check it.`); // chips: the other readings only
  }
  /* ---- photo check: dark, blank, overexposed or blurry photos are refused ---- */
  const QUAL_T = { normal: 25, strict: 60 };
  const QUAL_TEXT = {
    blurry: 'Too blurry to read the details. Hold the phone steady, tap the screen to focus, then retake.',
    dark: 'Too dark. Turn on the flashlight or move to better light.',
    bright: 'Overexposed. Avoid pointing the camera at the sun or a bright sky.',
    flat: 'No picture detail. Check that the lens is clean and the subject is in view.',
    error: 'The photo could not be checked. Take it again.',
  };
  const QUAL_TITLE = { error: 'Photo not accepted', blurry: 'Photo not accepted: blurry', dark: 'Photo not accepted: too dark', bright: 'Photo not accepted: overexposed', flat: 'Photo not accepted: no detail' };
  async function checkQuality(blob) {
    const mode = effectiveQuality();
    let src;
    try { src = await createImageBitmap(blob, { resizeWidth: 640, resizeQuality: 'medium', imageOrientation: 'from-image' }); }
    catch (e) { src = await loadImage(blob); }
    const { w: sw, h: sh } = dims(src), W = 640, H = Math.max(8, Math.round(640 * sh / sw));
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g2 = cv.getContext('2d', { willReadFrequently: true }); g2.drawImage(src, 0, 0, W, H); if (src.close) src.close();
    const px = g2.getImageData(0, 0, W, H).data, n = W * H, gray = new Float32Array(n);
    let sum = 0, sum2 = 0, hi = 0, lo = 0;
    for (let i = 0, j = 0; i < n; i++, j += 4) {
      const y = 0.299 * px[j] + 0.587 * px[j + 1] + 0.114 * px[j + 2];
      gray[i] = y; sum += y; sum2 += y * y; if (y >= 250) hi++; if (y <= 8) lo++;
    }
    const mean = sum / n, std = Math.sqrt(Math.max(0, sum2 / n - mean * mean));
    // Laplacian variance per tile of a 3x3 grid; the second-sharpest tile is the score (one noisy tile cannot pass a blurry photo)
    const tiles = [];
    for (let ty = 0; ty < 3; ty++) for (let tx = 0; tx < 3; tx++) {
      let s = 0, s2 = 0, m = 0;
      const y0 = Math.max(1, Math.floor(ty * H / 3)), y1 = Math.min(H - 1, Math.floor((ty + 1) * H / 3));
      const x0 = Math.max(1, Math.floor(tx * W / 3)), x1 = Math.min(W - 1, Math.floor((tx + 1) * W / 3));
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const i = y * W + x, l = 4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - W] - gray[i + W];
        s += l; s2 += l * l; m++;
      }
      tiles.push(m ? s2 / m - (s / m) ** 2 : 0);
    }
    tiles.sort((a, b) => b - a);
    const sharp = Math.round(tiles[1] * 10) / 10, flags = [];
    if (mean < 45 || lo / n > 0.55) flags.push('dark');
    else if (mean > 230 || hi / n > 0.55) flags.push('bright');
    else if (std < 12) flags.push('flat');
    if (!flags.length && sharp < QUAL_T[mode]) flags.push('blurry');
    let w = 0, h = 0;
    try { const i = window.PoleReports.jpegInfo(new Uint8Array(await blob.slice(0, 65536).arrayBuffer())); w = i.w; h = i.h; } catch (e) { /* not a JPEG */ }
    return { sharp, mean: Math.round(mean), std: Math.round(std), flags, level: mode, w, h };
  }
  let qualResolve = null, qualUrl = '';
  /** Shows why the photo was refused; the only way on is Retake. */
  function refusePhoto(blob, q) {
    if (qualUrl) URL.revokeObjectURL(qualUrl);
    qualUrl = URL.createObjectURL(blob); $('qualImg').src = qualUrl;
    $('qualTitle').textContent = QUAL_TITLE[q.flags[0]] || 'Photo not accepted';
    $('qualWhy').textContent = q.flags.map((f) => QUAL_TEXT[f]).join(' ');
    $('qualBox').hidden = false;
    return new Promise((res) => { qualResolve = res; });
  }
  $('qualRetake').addEventListener('click', () => { $('qualBox').hidden = true; if (qualResolve) { qualResolve(false); qualResolve = null; } });

  $('shutter').addEventListener('click', async () => {
    if (camBusy || !$('qualBox').hidden) return;
    if (camTarget === 'newid' && camPending && camPending.ph) { guard(takeIdShot, 'Photo 2 not taken'); return; } // beta 3.5: photo 2, the pole ID close-up
    if (!stream) { if (camTarget !== 'newid') useNativeCamera(); return; } // in-app camera blocked: the phone camera app takes the photo or the ID close-up
    camBusy = true; shutterBusy(true);
    const seq = camSeq, alive = () => seq === camSeq && !$('camera').hidden; // false once the camera was closed meanwhile
    try {
      const shotAt = Date.now();
      if (camTarget === 'scan') { const crop = grabGuideCrop(), live = liveResult(); finderStop(); await closeSheet(); if (live) applyLiveRead(live); else scanResult(crop); return; }
      if (camTarget === 'newid') { if (camPending) { camPending.crop = grabGuideCrop(); camPending.live = liveResult(); } finderStop(); await closeSheet(); return; }
      shutterFlash(); // beta 5.9: the press is seen and felt at once
      let blob = null;
      LOG.step('photo.take', { target: camTarget, still: !!imageCapture, opts: photoOpts, mem: memMB() });
      if (imageCapture) {
        try { blob = await withTimeout(takeStill(), TAKE_MS, 'slow'); LOG.info('photo.still', { ms: Date.now() - shotAt, kb: Math.round(blob.size / 1024), type: blob.type }); }
        catch (e) { blob = null; LOG.warn('photo.still.fail', { ms: Date.now() - shotAt, ...errInfo(e) }); if (e && e.message === 'slow') { imageCapture = null; framesForStills(); } } // a camera that stalls: use the live picture from now on (beta 5.9: a bigger one)
      }
      if (!blob) {
        const v = $('video'), cv = document.createElement('canvas');
        cv.width = v.videoWidth; cv.height = v.videoHeight;
        cv.getContext('2d').drawImage(v, 0, 0);
        blob = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.92));
        cv.width = cv.height = 0;
        LOG.info('photo.frame', { size: `${v.videoWidth}×${v.videoHeight}`, kb: blob ? Math.round(blob.size / 1024) : null });
        if (!blob) { LOG.done('photo.take'); toast('The camera gave no picture. Close the camera and try again.', 5000); return; }
      }
      LOG.done('photo.take');
      if (!alive()) return;
      if (camTarget === 'newmore' && camPending) { // beta 3.5: photo 3 or 4 (or 2): kept with photo 1; no GPS needed (the pin's is photo 1's)
        // beta 5.9: kept at once; its check runs in the background, and a photo that fails it is dropped and asked for again
        const p = camPending, m = { blob, q: null, at: new Date(shotAt).toISOString(), label: 'Detail' };
        m.qp = withTimeout(checkQuality(blob), 15000, 'slow').catch(() => ({ flags: ['error'] })).then((q) => { m.q = q; if (q.flags.length) moreRefused(p, m, q); return q; });
        p.more.push(m); idle(() => { if (p.more.includes(m)) prepImages(blob); });
        p.k = 2 + p.more.length;
        LOG.info('photo.more', { k: p.k - 1, of: phN() });
        if (p.k > phN()) { await morePhotosDone(); return; }
        showGuide(); toast(`Photo ${p.k - 1} kept`, 1500);
        return;
      }
      if (camTarget === 'add' && ed && !ed.acc) { // beta 5.0: + Add photo of a survey pin: added, and the camera stays open for the next one (no GPS wait: the pin has its place)
        const e0 = ed, pid = addEdPhoto(blob, photoMeta(gpsFresh() ? fix : null, new Date(shotAt).toISOString())); // beta 5.9: checked in the background (a photo that fails is taken out again)
        withTimeout(checkQuality(blob), 15000, 'slow').catch(() => ({ flags: ['error'] })).then((q) => addChecked(e0, pid, q));
        const N = phNOf(ed.element || 'Pole'), k = 1 + (ed.photos || []).length;
        LOG.info('photo.add', { k, of: N });
        if (k >= N) { await closeSheet(); toast(`${k} photos — tap Save to keep them`, 2500); return; }
        showGuide(); toast(`Photo ${k} kept · take the next or tap Done`, 1800);
        return;
      }
      perf.capture = Date.now() - shotAt;
      const tg = Date.now(), gps = await gpsNear(shotAt); // beta 6.7: a fix from the last 5 s (or one within 5 s after the press), else the photo is not kept
      LOG.info('photo.gps', { ms: Date.now() - tg, ok: !!gps, age: gps ? gps.age : null, acc: gps && Number.isFinite(gps.acc) ? Math.round(gps.acc) : null, err: gpsErr || 0 });
      if (!alive()) return;
      if (!gps) { toast(gpsErr === 1 ? 'Photo not saved: location is off. Turn on location for G-eSAA, then take it again.' : 'Photo not saved: GPS has not updated in the last 5 seconds. Wait for the green shutter, then take it again.', 6500); return; }
      const tq = Date.now(), takenAt = new Date(shotAt).toISOString();
      const qp = withTimeout(checkQuality(blob), 15000, 'slow').catch(() => ({ flags: ['error'] })).then((q) => {
        perf.check = Date.now() - tq; perf.px = q.w ? `${q.w}×${q.h}` : '';
        LOG.info('photo.check', { ms: perf.check, px: perf.px, kb: Math.round(blob.size / 1024), flags: q.flags, sharp: q.sharp, level: q.level, during: camTarget === 'newid' ? 'id' : '' });
        return q;
      });
      const multi = camTarget === 'new' && phN() >= 2; // beta 3.5: photo 2 next (the ID close-up in a survey), then up to photos per pin
      if (camTarget === 'new' && (multi || readIdOn())) { // aim at the ID straight away; the photo is checked meanwhile
        const pend = { blob, gps, takenAt, source: 'camera', qp };
        if (multi && !isAcc() && phIdp()) { pend.ph = true; enterIdStep(pend); } else if (multi) enterMore(pend, 2); else enterIdStep(pend);
        qp.then((q) => {
          pend.q = q;
          if (!q.flags.length || camPending !== pend || !alive()) return; // fine, or the ID step already ended (checked when the photo is used)
          camPending = null; finderStop(); camTarget = 'new'; showGuide(); refusePhoto(blob, q); draftClear();
        });
        return;
      }
      camCheck('Checking photo…');
      const q = await qp;
      camCheck(false);
      if (!alive()) return;
      if (q.flags.length) { await refusePhoto(blob, q); return; }
      await closeSheet();
      gotPhoto(blob, gps, 'camera', { q, takenAt });
    } finally { camBusy = false; shutterBusy(false); camCheck(false); LOG.done('photo.take'); shutterState(); }
  });
  /** beta 5.9: photo 2… failed its check after the camera went on: it is dropped (and asked for again while the camera is still at it). */
  function moreRefused(p, m, q) {
    const i = p.more.indexOf(m); if (i < 0) return;
    p.more.splice(i, 1); p.k = 2 + p.more.length;
    const why = QUAL_TEXT[q.flags[0]] || 'It could not be checked.';
    LOG.info('photo.more.refused', { flags: q.flags, left: p.more.length });
    if (camPending === p && camTarget === 'newmore' && !$('camera').hidden) { showGuide(); toast(`Photo ${i + 2} not kept. ${why} Take it again.`, 6000); }
    else toast(`Photo ${i + 2} not kept. ${why} Add it again with + Add photo.`, 6500);
  }
  /** beta 5.9: the check of a photo added with + Add photo (a survey pin), done in the background: a failed photo is taken out. */
  function addChecked(e0, pid, q) {
    if (ed !== e0) return;
    const X = ed.photos || [], x = X.find((y) => y.pid === pid); if (!x) return;
    if (!q.flags.length) { x.q = qSummary(q); return; }
    const n = X.indexOf(x) + 2, why = QUAL_TEXT[q.flags[0]] || 'It could not be checked.';
    X.splice(n - 2, 1); delete ed.pending[pid];
    LOG.info('photo.add.refused', { flags: q.flags });
    if (camTarget === 'add' && !$('camera').hidden) { showGuide(); toast(`Photo ${n} not kept. ${why} Take it again.`, 6000); }
    else { renderSvPhotos(); toast(`Photo ${n} not kept. ${why} Add it again with + Add photo.`, 6500); }
  }
  function useNativeCamera() { $('nativeInput').value = ''; $('nativeInput').click(); }
  $('camNative').addEventListener('click', useNativeCamera);
  /* Phone camera app (fallback when the in-app camera is blocked). Only a photo taken just now is used, with a GPS fix
     taken right after returning to PoleCam; gallery pictures and older files are refused, as photos cannot be imported. */
  $('nativeInput').addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    if (camTarget === 'scan') { if (stack[stack.length - 1] === 'camera') await closeSheet(); scanResult(await centerCrop(f)); return; }
    const back = Date.now(), inCam = () => stack[stack.length - 1] === 'camera', seq = camSeq;
    if (back - (f.lastModified || 0) > MAX_PHOTO_AGE_MS) { toast('Photo not used: it was not taken just now. Photos must be taken live, so their location can be checked.', 6000); return; }
    const gps = await gpsNear(back); // the phone camera app pauses this app, so the fix is taken right after returning (beta 6.7: within 5 s, as every photo)
    if (seq !== camSeq) return; // camera closed while waiting
    if (!gps) { toast('Photo not used: no GPS update within 5 seconds. Stay in the open and take it again.', 5500); return; }
    const q = await checkQuality(f).catch(() => ({ flags: ['error'] }));
    if (seq !== camSeq) return;
    if (q.flags.length) {
      if (inCam()) await refusePhoto(f, q);
      else toast(`${QUAL_TITLE[q.flags[0]]}. ${QUAL_TEXT[q.flags[0]]}`, 6000);
      return;
    }
    prepImages(f);
    const takenAt = new Date(Math.min(back, f.lastModified || back)).toISOString();
    if (camTarget === 'new' && readIdOn() && stream && inCam()) { enterIdStep({ blob: f, gps, q, takenAt, source: 'camera' }); return; }
    if (inCam()) await closeSheet();
    gotPhoto(f, gps, 'camera', { q, takenAt });
  });
  /** For a scan taken with the phone camera app: the band where the guide box would be. */
  async function centerCrop(blob) {
    try {
      const im = await loadImage(blob), { w, h } = dims(im);
      const band = (v) => {
        const cv = document.createElement('canvas'); cv.width = Math.round(w * (v ? 0.26 : 0.8)); cv.height = Math.round(h * (v ? 0.58 : 0.22));
        cv.getContext('2d').drawImage(im, v ? w * 0.37 : w * 0.1, v ? h * 0.15 : h * 0.4, cv.width, cv.height, 0, 0, cv.width, cv.height);
        cv._orient = v ? 'v' : 'h'; return cv;
      };
      const v = S.idOrient === 'v', cv = band(v);
      cv._alt = band(!v); // v2.16: read the other way round too when the first way finds no clear ID (a vertical tag in horizontal mode)
      if (im.close) im.close();
      return cv;
    } catch (e) { return null; }
  }
  /** Acceptance photos added to an element must be taken within PIN_LIMIT_M of that element. */
  function checkNearElement(gps) {
    if (!ed || !ed.acc) return true;
    if (!gps) { toast('No GPS fix — photo not used. Wait for GPS, then take it again.', 4500); return false; }
    const c = pinMap.getCenter(), d = haversine(gps, { lat: c.lat, lon: c.lng });
    if (d > PIN_LIMIT_M) {
      toast(`Photo not used: you are ${fmtDist(d)} from ${$('poleId').value || 'this element'}. Photos must be taken within ${fmtDist(PIN_LIMIT_M)} of it.`, 6000);
      return false;
    }
    return true;
  }
  const qSummary = (q) => (q && q.flags ? { sharp: q.sharp, mean: q.mean, flags: q.flags, level: q.level } : null);
  function gotPhoto(blob, gps, source, extra) {
    const x = extra || {};
    if (camTarget === 'cef') { if (cefHooks.photo) cefHooks.photo(blob, gps, x); return; } // v2.44: a site photo of a CEF plan
    if (camTarget === 'vfix' || camTarget === 'vverify') { visitPhoto(blob, gps); return; }
    if (ed && ['add', 'defect', 'after', 'verify'].includes(camTarget)) {
      if (!checkNearElement(gps)) return;
      const meta = { ...photoMeta(gps), q: qSummary(x.q) };
      if (camTarget === 'add') addEdPhoto(blob, meta);
      else if (camTarget === 'defect') setDefPhoto(blob, meta);
      else if (camTarget === 'verify') setVerifyPhoto(blob, meta);
      else setAfterPhoto(blob, meta);
      return;
    }
    if (camTarget === 'replace' && ed) {
      ed.photoAt = x.takenAt || new Date().toISOString(); if (gps && !ed.gps) ed.gps = { ...gps }; if (ed.mode === 'new') ed.takenAt = ed.photoAt; // v2.42.4: the new photo's time (and a map pin's first GPS fix); the pole's own fix stays
      ed.newBlob = blob; ed.srcBlob = blob; ed.keepQ = false; prepImages(blob); ed.q = qSummary(x.q); showEdPhoto(blob); showQualWarn(ed.q);
      if (ed.origPid) ed.dropOrig = true; ed.marks = []; ed.base = null; ed.baseNew = false; ed.legacyBoxes = 0; ed.legacyPole = false; renderBoxInfo(); // a new photo has no marks yet
      toast(ed.mapPin || ed.mode === 'edit' && !ed.hadPhoto ? 'Photo added — tap Save to keep it' : 'Photo replaced — tap Save to keep it');
      return;
    }
    openEditor({ mode: 'new', blob, gps, source, takenAt: x.takenAt || new Date().toISOString(), q: qSummary(x.q), crop: x.crop, live: x.live, idShot: x.idShot, ph2: !!x.ph2, idAt: x.idAt || '', more: x.more || [], noDef: camTarget === 'nodef' });
  }

  /* ================= reading the painted Pole ID (offline OCR) ================= */
  let ocrW = null, ocrSeq = 0; const ocrWait = {};
  function ocrWorker() {
    if (ocrW) return ocrW;
    ocrW = new Worker('ocr-worker.js');
    ocrW.onmessage = (e) => { const cb = ocrWait[e.data.id]; if (cb) { delete ocrWait[e.data.id]; cb(e.data); } };
    ocrW.onerror = (e) => { Object.keys(ocrWait).forEach((k) => { ocrWait[k]({ ok: false, error: e.message || 'Text reader failed to load' }); delete ocrWait[k]; }); ocrW = null; ocrWarmed = false; };
    return ocrW;
  }
  let ocrWarmed = false;
  /** Loads the text reader in the background (2–4 s on a phone the first time), so the first ID is read without waiting. */
  function ocrWarm() { if (ocrWarmed && ocrW) return; ocrWarmed = true; try { ocrWorker().postMessage({ id: 0, warm: true }); } catch (e) { ocrWarmed = false; } }
  const ocrRun = (png, psm, vars) => new Promise((res) => {
    const id = ++ocrSeq;
    const tm = setTimeout(() => { if (ocrWait[id]) { delete ocrWait[id]; res({ ok: false, error: 'Text reader timed out' }); } }, 30000);
    ocrWait[id] = (r) => { clearTimeout(tm); res(r); };
    // No character whitelist: in testing it lowered accuracy; idCandidates() cleans the text instead.
    ocrWorker().postMessage({ id, image: png, psm, vars });
  });
  /** Colour PNG of the crop scaled to ~160 px tall. Colour matters: Tesseract picks the colour channel that best
      separates paint from pole, which a plain grayscale image loses when sky is in the box. */
  async function prepForOcr(src, h) {
    const H = h || 160, sc = H / src.height, W = Math.min(1400, Math.max(40, Math.round(src.width * sc)));
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, W, H);
    const blob = await new Promise((r) => cv.toBlob(r, 'image/png'));
    return new Uint8Array(await blob.arrayBuffer());
  }
  /** Number-only pole IDs are saved with the type prefix (v2.15): the editor's type, else the last type used. */
  function numPrefixNow() {
    if (ed && ed.element && ed.element !== 'Pole') return '';
    return typePrefix((ed && ed.type) || S.lastType || 'Concrete');
  }
  /** The Android app reads text with ML Kit (v2.15): fast, on the phone, no internet. Same shape as a Tesseract reading. */
  async function nativeRead(cv) {
    const r = await nativeCall('TextReader', 'read', { image: cv.toDataURL('image/jpeg', 0.92).split(',')[1] });
    const words = [];
    ((r && r.lines) || []).forEach((l, i) => {
      const c = typeof l.conf === 'number' && l.conf >= 0 ? Math.round(l.conf * 100) : 80;
      ((l.words && l.words.length) ? l.words : [l.text]).forEach((t) => { if (t) words.push({ text: String(t), conf: c, line: `n-${i}` }); });
    });
    return { ok: true, words, text: (r && r.text) || '', native: true };
  }
  /** What the reader needs to know: the prefix for a number-only tag, and the owners' names that stand for a prefix (v2.18). */
  const idOpts = () => ({ numPrefix: numPrefixNow(), names: Object.fromEntries(poleTypes().map((t) => [String(t.n).toUpperCase().replace(/[^A-Z]/g, ''), t.p]).filter(([n]) => n.length >= 3)) });
  function lastIdForShape() {
    const pts = points.filter((p) => p.project === S.project && (!ed || !ed.acc || elemOf(p) === ed.element) && (!ed || p.id !== ed.id));
    if (!pts.length) return '';
    return pts.reduce((m, p) => (p.created > m.created ? p : m)).poleId || '';
  }
  /** Tall narrow PNG for an ID painted as a column of upright characters (one character per line). */
  async function prepStacked(src, W) {
    const sc = W / src.width, H = Math.min(2000, Math.max(40, Math.round(src.height * sc)));
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, W, H);
    const blob = await new Promise((r) => cv.toBlob(r, 'image/png'));
    return new Uint8Array(await blob.arrayBuffer());
  }
  function rotated(src, deg) {
    const cv = document.createElement('canvas'); cv.width = src.height; cv.height = src.width;
    const g = cv.getContext('2d'); g.translate(cv.width / 2, cv.height / 2); g.rotate(deg * Math.PI / 180); g.drawImage(src, -src.width / 2, -src.height / 2);
    return cv;
  }
  /** v2.16: an ID painted as a column of upright characters (0-4-3-0-6-2-1 down a pole tag) set out as one line, black on
      white: each character is cut out of the crop and put beside the one before. Both readers read a line far better than a
      column, and the pole's edge, cables and leaves beside the tag are left out. null when no column of characters is found. */
  function stackToLine(src) {
    const sc = Math.min(3, 300 / src.width, 900 / src.height), W = Math.max(8, Math.round(src.width * sc)), H = Math.max(8, Math.round(src.height * sc));
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(src, 0, 0, W, H);
    const px = g.getImageData(0, 0, W, H).data;
    // dark paint on a light tag, or light paint on a dark pole: the reading that makes the cleaner column of characters
    const rd = C.stackRows(px, W, H, false), rl = C.stackRows(px, W, H, true);
    const r = !rd ? rl : !rl ? rd : (rl.even > rd.even || (rl.even === rd.even && rl.rows.length > rd.rows.length)) ? rl : rd;
    if (!r) return null;
    const k = 44 / r.medH, gap = Math.round(r.medH * 0.16 * k), pad = 22, one = document.createElement('canvas'), og = one.getContext('2d');
    const line = (rows) => { // the characters side by side, black on white, centred on one line (a dash stays in the middle)
      const ws = rows.map((q) => Math.max(1, Math.round((q.x1 - q.x0 + 1) * k))), hs = rows.map((q) => Math.max(1, Math.round((q.y1 - q.y0 + 1) * k)));
      const out = document.createElement('canvas');
      out.width = ws.reduce((a, b) => a + b, 0) + gap * (ws.length - 1) + 2 * pad; out.height = Math.max(...hs) + 2 * pad;
      const o = out.getContext('2d'); o.fillStyle = '#fff'; o.fillRect(0, 0, out.width, out.height); o.imageSmoothingQuality = 'high';
      let x = pad;
      rows.forEach((q, i) => {
        const w = q.x1 - q.x0 + 1, h = q.y1 - q.y0 + 1; one.width = w; one.height = h;
        const id = og.createImageData(w, h);
        for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) { const v = r.ink[(q.y0 + yy) * W + q.x0 + xx] ? 0 : 255, j = (yy * w + xx) * 4; id.data[j] = id.data[j + 1] = id.data[j + 2] = v; id.data[j + 3] = 255; }
        og.putImageData(id, 0, 0);
        o.drawImage(one, x, pad + Math.round((out.height - 2 * pad - hs[i]) / 2), ws[i], hs[i]);
        x += ws[i] + gap;
      });
      return out;
    };
    const out = line(r.rows);
    out._n = r.rows.length; out._chars = r.rows.length + (r.hidden || 0); out._cut = r.rows[0].y0 <= 1 || r.rows[r.rows.length - 1].y1 >= H - 2; // a character may be outside the crop
    if (r.hidden) { // v2.18: characters hidden by a cable or dirt: the parts around them are read one by one and joined with X
      const parts = [[]], gaps = [];
      r.rows.forEach((q) => { if (q.hidden) { parts.push([]); gaps.push(q.hidden); } parts[parts.length - 1].push(q); });
      out._parts = parts.map(line); out._gaps = gaps; out._partN = parts.map((x) => x.length);
    }
    return out;
  }
  /** Reads a strip from stackToLine with ML Kit (native) or Tesseract. With hidden characters, each part is read on its own and
      the readings are joined with an X for each hidden character (v2.18): one word, the least sure part's confidence. */
  async function readStrip(strip, native) {
    const scaled = (cv, f) => { const c = document.createElement('canvas'); c.width = Math.round(cv.width * f); c.height = Math.round(cv.height * f); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0, c.width, c.height); return c; };
    // try 0: as drawn; 1: at 80 % (the reader can add a character at one size and not at another); 2: as one word (Tesseract)
    const one = async (cv, t) => (native ? nativeRead(t ? scaled(cv, 0.8) : cv) : ocrRun(await prepForOcr(cv, Math.round(cv.height * (t === 1 ? 0.8 : 1))), t === 2 ? 8 : 7, { thresholding_method: 0 }));
    const said = (o) => (o.words || []).filter((w) => w.conf >= 20).map((w) => w.text).join('').replace(/[^A-Za-z0-9-]/g, '');
    const minConf = (o) => { const cs = (o.words || []).filter((w) => w.conf >= 20).map((w) => w.conf); return cs.length ? Math.min(...cs) : 0; };
    // the column says how many characters there are: a reading with extra marks (a stencil's loose piece read as a letter,
    // "a4" for 4) keeps its digits when that gives the right count (v2.18)
    const fit = (t, n) => { if (!n || t.length === n) return t; const d = t.replace(/[^0-9]/g, ''); return d.length === n ? d : t; };
    // a reading with more characters than the column has, or two fewer, is not this ID (a mark read twice, a part missed)
    const counts = (t, n) => !n || (t.length <= n && t.length >= n - 1);
    /** Reads one strip until a reading has the right count (at most three tries). -> {o, text} or {o, text: null} */
    const readCounted = async (cv, n) => {
      let o = null;
      for (let t = 0; t < (native ? 2 : 3); t++) {
        o = await one(cv, t); if (!o.ok) return { o, text: null };
        const f = fit(said(o), n);
        if (f && counts(f, n) && (n !== 1 || f.length === 1)) return { o, text: f, conf: minConf(o) * (t ? 0.95 : 1) };
      }
      return { o, text: null, miscount: said(o) };
    };
    if (!strip._parts) {
      const r = await readCounted(strip, strip._n);
      if (!r.o.ok) return r.o;
      if (r.text == null) return { ok: true, words: [], text: '', miscount: r.miscount };
      return { ok: true, words: [{ text: r.text, conf: Math.round(r.conf), line: 'strip' }], text: r.text };
    }
    const reads = [];
    for (let i = 0; i < strip._parts.length; i++) { const r = await readCounted(strip._parts[i], strip._partN[i]); if (!r.o.ok) return r.o; if (r.text == null) return { ok: true, words: [], text: '' }; reads.push(r); }
    const text = reads.map((r, i) => r.text + (i < strip._gaps.length ? 'X'.repeat(strip._gaps[i]) : '')).join('');
    return { ok: true, words: [{ text, conf: Math.round(Math.min(...reads.map((r) => r.conf))), line: 'x-0' }], text, hidden: strip._gaps.reduce((a, b) => a + b, 0) };
  }
  /** Readings of two crops in one list (best first, each ID once). */
  const mergeIds = (a, b) => { const m = new Map(); [...a, ...b].forEach((c) => { const p = m.get(c.id); if (!p || p.score < c.score) m.set(c.id, c); }); return [...m.values()].sort((x, y) => y.score - x.score).slice(0, 5); };
  const sureId = (list) => !!(list.length && list[0].fits && list[0].conf >= 70);
  /* ---- v2.20: the app's own character network (core.js; weights in glyphs.js) ---- */
  if (window.PoleGlyphModel && C.setGlyphModel) C.setGlyphModel(window.PoleGlyphModel);
  const glyphOn = () => !!(C.glyphReady && C.glyphReady());
  /** Reads the ID in a canvas with the character network: orient 'v' a column of upright characters, else a line (or two lines:
      an owner's name over the number). -> results for idCandidates ([] when nothing is read). */
  function glyphReadCanvas(cv, orient, quick) {
    if (!glyphOn() || !cv || !cv.width || !cv.height) return [];
    const run = (sc) => {
      const w = Math.max(8, Math.round(cv.width * sc)), h = Math.max(8, Math.round(cv.height * sc));
      const c2 = document.createElement('canvas'); c2.width = w; c2.height = h;
      const g = c2.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; g.drawImage(cv, 0, 0, w, h);
      try { return C.glyphRead(g.getImageData(0, 0, w, h).data, w, h, orient, quick) || []; } catch (e) { LOG.warn('glyph.fail', errInfo(e)); return []; }
    };
    let res = run(Math.min(1, 900 / Math.max(cv.width, cv.height)));
    // a column read with a hidden or missing character, or not at all: once more at the size the column reader likes best
    // (a narrow crop is enlarged, as for the text reader); the reading with fewer X, then the surer one, is kept
    const xs = (rs) => (rs.length ? (rs[0].words[0].text.match(/X/g) || []).length + (rs[0].partial ? 2 : 0) : 9);
    if (orient === 'v' && xs(res) > 0) {
      const s2 = Math.min(3, 300 / cv.width, 900 / cv.height);
      if (s2 > 1.2) { const r2 = run(s2); if (xs(r2) < xs(res) || (xs(r2) === xs(res) && r2.length && (!res.length || r2[0].words[0].conf > res[0].words[0].conf))) res = r2; }
    }
    return res;
  }
  /** Two readers' lists as one: an ID both read is worth more. */
  const agreeIds = (a, b) => { const m = new Map(); a.forEach((c) => m.set(c.id, { ...c })); b.forEach((c) => { const p = m.get(c.id); if (p) { p.score += 15; p.conf = Math.max(p.conf, c.conf); p.both = true; } else m.set(c.id, { ...c }); }); return [...m.values()].sort((x, y) => y.score - x.score).slice(0, 5); };
  async function readIdFrom(canvas) {
    const v = canvas._orient === 'v', t0 = performance.now();
    let gres = glyphReadCanvas(canvas, v ? 'v' : 'h');
    if (v && !gres.length) gres = glyphReadCanvas(rotated(canvas, -90), 'h'); // a line turned sideways
    const glist = gres.length ? C.idCandidates(gres, lastIdForShape(), idOpts()) : [];
    if (glyphOn()) LOG.info('glyph.read', { ms: Math.round(performance.now() - t0), v, top: glist[0] ? `${glist[0].id} ${glist[0].conf}` : '', how: gres[0] ? gres[0].how || (gres[0].stacked ? 'column' : '') : '' });
    // an ID in a known format read exactly as painted, every character at 80 % or more: the text reader is not needed
    if (glist.length && glist[0].exact && glist[0].conf >= 80 && !(gres[0] && (gres[0].cut || gres[0].partial))) return glist;
    const list = await readIdText(canvas);
    // the network's other readings are offered, but count for less than the text reader's (only an exact, sure one is filled by itself)
    return glist.length ? agreeIds(list, glist.map((c) => (c.conf >= 80 && c.exact ? c : { ...c, conf: Math.round(c.conf * 0.6), score: c.score - 25 }))) : list;
  }
  async function readIdText(canvas) {
    const v = canvas._orient === 'v', strip = v ? stackToLine(canvas) : null, opts = idOpts();
    const alt = async (list) => (!sureId(list) && canvas._alt ? mergeIds(list, await readIdFrom(canvas._alt)) : list); // the other way round (v2.16)
    if (nativeReader()) { // ML Kit: the column set out as a line, the crop as it is, and turned both ways for a vertical ID
      try {
        const nres = [];
        if (strip) nres.push(await readStrip(strip, true));
        if (v) { nres.push({ ...(await nativeRead(canvas)), stacked: true }); for (const deg of [-90, 90]) nres.push(await nativeRead(rotated(canvas, deg))); }
        else nres.push(await nativeRead(canvas));
        const list = await alt(C.idCandidates(nres, lastIdForShape(), opts));
        if (list.length) return list;
      } catch (e) { LOG.warn('mlkit.read.fail', errInfo(e)); } // Tesseract below
    }
    const res = [];
    const run = async (png, psm, thr, extra) => {
      const r = await ocrRun(png, psm, { thresholding_method: thr });
      if (!r.ok) throw new Error(r.error);
      res.push({ ...r, ...(extra || {}) });
    };
    if (v) {
      // vertical IDs: characters stacked upright (set out as a line first; read top to bottom), or the whole ID turned sideways
      if (strip) {
        const sr = await readStrip(strip, false); if (!sr.ok) throw new Error(sr.error); res.push(sr);
        const first = C.idCandidates(res, lastIdForShape(), opts);
        if (sureId(first) || strip._parts) return first; // with hidden characters (X) the column is what there is to read
      }
      // (the adaptive threshold turns a column of characters into noise, so stacked IDs use two sizes instead)
      for (const w of [200, 140]) await run(await prepStacked(canvas, w), 6, 0, { stacked: true });
      for (const deg of [-90, 90]) await run(await prepForOcr(rotated(canvas, deg)), 6, 0);
    } else {
      // pass 1: Tesseract's global threshold; pass 2: adaptive (Sauvola) threshold for shadows on round poles
      const png = await prepForOcr(canvas);
      for (const thr of [0, 2]) await run(png, 6, thr);
    }
    return alt(C.idCandidates(res, lastIdForShape(), opts));
  }
  /** The ID reading: the other possible IDs as chips; what the reader says sits behind an ⓘ (v2.15, less text on screen). */
  function renderIdCands(state, list, note) {
    if (ed && ed.acc) foldOpen('idGroup', true); // v2.22: a reading to check is shown
    const box = $('idCands'); box.hidden = false; box.innerHTML = ''; $('idNote').hidden = true;
    if (state === 'reading') { box.innerHTML = '<span class="spin" style="border-color:var(--line);border-top-color:var(--accent)"></span><span>Reading…</span>'; return; }
    const msg = state === 'error' ? note || 'Could not read the ID. Type it instead.' : note || (list.length ? 'Possible IDs from the scan: tap one to use it.' : 'No ID found in the box. Type it, or tap Scan ID and get closer.');
    const info = document.createElement('button'); info.type = 'button'; info.className = 'infoi'; info.textContent = 'i';
    info.setAttribute('aria-label', 'About the ID reading'); info.setAttribute('aria-expanded', 'false'); info.title = msg;
    info.addEventListener('click', () => { const on = $('idNote').hidden; $('idNote').hidden = !on; $('idNote').textContent = msg; info.setAttribute('aria-expanded', String(on)); });
    box.appendChild(info);
    if (state === 'error' || (!list.length && !note)) { const t = document.createElement('span'); t.textContent = state === 'error' ? 'Not read' : 'No ID read'; box.appendChild(t); }
    list.forEach((c) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'chip small' + (c.fits ? ' fit' : '');
      b.textContent = c.id; b.title = `${c.conf}% sure${c.fits ? ', matches your numbering' : ''}`;
      b.addEventListener('click', () => { $('poleId').value = c.id; ed.idTouched = true; ed.idRead = { id: c.id, conf: c.conf }; syncFromId(); checkDup(); renderIdCands('done', list, `Using ${c.id} from the scan — check it.`); });
      box.appendChild(b);
    });
  }
  async function runOcrFor(canvas, explicit) {
    if (!ed || !canvas) return;
    const token = ed.ocrToken = uid(), before = $('poleId').value;
    renderIdCands('reading');
    try {
      const list = await readIdFrom(canvas);
      if (!ed || ed.ocrToken !== token) return;
      const best = list[0];
      // Fill the field when sure enough: a reading in a known format (CC-0001, FDU_100) or the project's own numbering needs 55%, anything else 80%.
      if (best && $('poleId').value === before && (explicit ? best.conf >= (best.fits ? 55 : 80) : (!ed.idTouched && best.conf >= 80))) { // v2.42.4: not over an ID typed meanwhile
        $('poleId').value = best.id; ed.idTouched = true; ed.idRead = { id: best.id, conf: best.conf }; syncFromId(); checkDup();
        // other readings worth a tap: leave out weak or garbled ones, and the same ID written differently
        const same = (c) => { const k = C.knownId(c.id); return c.id === best.id || (k && k.id === best.id); };
        const rest = list.slice(1).filter((c) => !same(c) && (best.fits && best.conf >= 80 ? c.fits : c.fits || c.conf >= 60));
        if (before && before !== best.id && !explicit) rest.push({ id: before, conf: 0, fits: false });
        renderIdCands('done', rest, `Filled ${best.id} from the scan (${best.conf}% sure) — check it.${rest.length ? ' Other readings:' : ''}`);
        return { filled: best.id, list };
      }
      renderIdCands('done', list);
      return { filled: null, list };
    } catch (e) {
      if (ed && ed.ocrToken === token) renderIdCands('error', [], `Could not read the ID (${e.message}). Type it instead.`);
      return null;
    }
  }
  function scanResult(crop) {
    if (!ed) return;
    if (!crop) { toast('Nothing to read — keep the ID inside the box and try again'); return; }
    runOcrFor(crop, true);
  }
  function showQualWarn(q) {
    const el = $('qualWarn');
    el.hidden = !(q && q.flags && q.flags.length);
    if (!el.hidden) el.textContent = `Photo kept with a warning in an older version: ${q.flags.join(', ')}. Retake it if the details matter.`;
  }

