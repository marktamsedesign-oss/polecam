  /* ================= image processing ================= */
  const IMAGE_DECODE_MS = 8000, IMAGE_LOAD_MS = 10000, IMAGE_ENCODE_MS = 5000, PHOTO_PREP_MS = 30000;
  let preferImageDecoder = false, preferCanvasDataURL = false; // remember working fallbacks for this session
  /** Decode a smaller bitmap when a JPEG's dimensions are known. One resize axis preserves EXIF orientation
      and aspect ratio; the storage canvas applies the final longest-edge limit. */
  async function photoDecodeOptions(blob, maxPx) {
    const opts = { imageOrientation: 'from-image' };
    if (!maxPx || !window.PoleReports || !window.PoleReports.jpegInfo) return opts;
    try {
      const bytes = new Uint8Array(await withTimeout(blob.slice(0, 131072).arrayBuffer(), 2000, 'Photo header timed out'));
      if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return opts;
      const { w, h } = window.PoleReports.jpegInfo(bytes);
      // Phone photos have a modest aspect ratio. Leave unusual panoramas to the normal decode path,
      // where an EXIF rotation could otherwise enlarge the short side unnecessarily.
      if (Math.min(w, h) > maxPx && Math.max(w, h) / Math.min(w, h) <= 4) {
        opts.resizeWidth = maxPx; opts.resizeQuality = 'high';
      }
    } catch (e) { /* A non-JPEG or an unusual header still decodes through the browser. */ }
    return opts;
  }
  async function loadImage(blob, maxPx) {
    if (!(blob instanceof Blob) || !blob.size) throw new Error('The photo is empty. Take it again.');
    let bitmapTimedOut = false;
    if (!preferImageDecoder && typeof createImageBitmap === 'function') {
      const opts = await photoDecodeOptions(blob, maxPx);
      try {
        return await new Promise((res, rej) => {
          let done = false;
          const timer = setTimeout(() => { done = true; bitmapTimedOut = true; rej(new Error('Photo decoder timed out')); }, IMAGE_DECODE_MS);
          Promise.resolve().then(() => createImageBitmap(blob, opts)).then((im) => {
            if (done) { if (im && im.close) im.close(); return; }
            done = true; clearTimeout(timer);
            if (!im || !(im.width > 0) || !(im.height > 0)) { if (im && im.close) im.close(); rej(new Error('Could not read this image')); }
            else res(im);
          }, (err) => { if (!done) { done = true; clearTimeout(timer); rej(err); } });
        });
      } catch (e) { LOG.warn('image.decode.fallback', { kb: Math.round(blob.size / 1024), timedOut: bitmapTimedOut, ...errInfo(e) }); } // some phone WebViews stall in the bitmap decoder; use their image decoder
    }
    return new Promise((res, rej) => {
      const im = new Image(), u = URL.createObjectURL(blob);
      let done = false;
      const finish = (err) => {
        if (done) return; done = true; clearTimeout(timer);
        im.onload = im.onerror = null; URL.revokeObjectURL(u);
        if (err) { im.src = ''; rej(err); } else { if (bitmapTimedOut) preferImageDecoder = true; res(im); }
      };
      const timer = setTimeout(() => finish(new Error(`The ${DEV} could not open the photo in time. Tap Save to try again.`)), IMAGE_LOAD_MS);
      im.onload = () => finish(im.naturalWidth > 0 && im.naturalHeight > 0 ? null : new Error('Could not read this image'));
      im.onerror = () => finish(new Error('Could not read this image'));
      im.src = u;
    });
  }
  const dims = (im) => ({ w: im.naturalWidth || im.width, h: im.naturalHeight || im.height });
  /** A few Android WebViews never call toBlob's callback. Use the synchronous encoder after a short wait. */
  /** v2.42.9: a PNG (the company logo) as a JPEG on white, for the plan PDF (which holds JPEG pictures only); null when it fails. */
  async function pngToJpeg(bytes) {
    try {
      const bm = await createImageBitmap(new Blob([bytes], { type: 'image/png' })), cv = document.createElement('canvas'); cv.width = bm.width; cv.height = bm.height;
      const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(bm, 0, 0);
      return new Uint8Array(await (await toBlob(cv, 0.92)).arrayBuffer());
    } catch (e) { return null; }
  }
  function toBlob(cv, q) {
    return new Promise((res, rej) => {
      if (!(cv.width > 0) || !(cv.height > 0)) { rej(new Error('The photo has no image pixels. Take it again.')); return; }
      let done = false, timer = 0;
      const finish = (blob, err) => {
        if (done) return; done = true; clearTimeout(timer);
        if (err) rej(err); else res(blob);
      };
      const fallback = () => {
        if (done) return;
        try {
          const url = cv.toDataURL('image/jpeg', q), comma = url.indexOf(',');
          if (!/^data:image\/jpeg;base64,/i.test(url) || comma < 0) throw new Error('Could not encode this photo');
          const raw = atob(url.slice(comma + 1));
          if (!raw.length) throw new Error('Could not encode this photo');
          const bytes = new Uint8Array(raw.length);
          for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
          finish(new Blob([bytes], { type: 'image/jpeg' }));
        } catch (e) { finish(null, new Error(`The ${DEV} could not prepare the photo. Tap Save to try again.`)); }
      };
      if (preferCanvasDataURL) { fallback(); return; }
      timer = setTimeout(() => { preferCanvasDataURL = true; LOG.warn('image.encode.stalled', { w: cv.width, h: cv.height }); fallback(); }, IMAGE_ENCODE_MS);
      try { cv.toBlob((blob) => { if (blob instanceof Blob && blob.size) finish(blob); else { LOG.warn('image.encode.empty', { w: cv.width, h: cv.height }); fallback(); } }, 'image/jpeg', q); }
      catch (e) { LOG.warn('image.encode.throw', errInfo(e)); fallback(); }
    });
  }
  const prepCache = new WeakMap();
  /** Cache the bounded operation itself, so a stalled background preparation cannot poison every Save retry. */
  function prepImages(blob) {
    if (!(blob instanceof Blob) || !blob.size) {
      const rejected = Promise.reject(new Error('The photo is empty. Take it again.')); rejected.catch(() => {}); return rejected;
    }
    let p = prepCache.get(blob);
    if (!p) {
      const t0 = Date.now(); LOG.step('photo.prepare', { kb: Math.round(blob.size / 1024), mem: memMB() });
      p = withTimeout(makeStoredImages(blob), PHOTO_PREP_MS, `The ${DEV} took too long to prepare the photo. Tap Save to try again.`)
        .then((r) => { perf.prepare = Date.now() - t0; LOG.done('photo.prepare'); return r; });
      prepCache.set(blob, p);
      p.catch((e) => { LOG.done('photo.prepare'); LOG.error('photo.prepare.fail', { ms: Date.now() - t0, ...errInfo(e) }); if (prepCache.get(blob) === p) prepCache.delete(blob); }); // background calls also have a rejection handler
    }
    return p;
  }
  const storedImages = (blob) => prepImages(blob);
  const perf = {}; // timings of the last photo, shown under Settings → Storage
  function notePerf(save) {
    perf.save = save; S.perf = { at: new Date().toISOString(), ...perf }; persist();
  }
  async function makeStoredImages(blob) {
    let im = null, cv = null, tc = null;
    const t0 = Date.now(), lg = { kb: Math.round(blob.size / 1024), mem: memMB() };
    try {
      im = await loadImage(blob, STORE_MAX_PX);
      const { w, h } = dims(im); lg.decoded = `${w}×${h}`; lg.decode = Date.now() - t0;
      if (!(w > 0) || !(h > 0)) throw new Error('The photo has no image pixels. Take it again.');
      const sc = Math.min(1, STORE_MAX_PX / Math.max(w, h));
      cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(w * sc)); cv.height = Math.max(1, Math.round(h * sc));
      const g = cv.getContext('2d');
      if (!g) throw new Error(`The ${DEV} could not prepare the photo. Close other apps and tap Save again.`);
      g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, cv.width, cv.height);
      const te = Date.now();
      let clean;
      try { clean = await toBlob(cv, 0.88); }
      catch (e) { // last resort: keep the camera's own JPEG, so the photo is never lost to a compression problem
        if (!/jpe?g/i.test(blob.type || '') || blob.size > 12 * 1048576) throw e;
        LOG.warn('image.keptOriginal', { kb: lg.kb, ...errInfo(e) }); clean = blob;
      }
      lg.encode = Date.now() - te;
      const T = 160, side = Math.min(w, h); tc = document.createElement('canvas');
      tc.width = tc.height = T;
      const tg = tc.getContext('2d');
      if (!tg) throw new Error(`The ${DEV} could not prepare the thumbnail. Close other apps and tap Save again.`);
      tg.imageSmoothingQuality = 'high';
      tg.drawImage(im, (w - side) / 2, (h - side) / 2, side, side, 0, 0, T, T);
      tg.strokeStyle = '#0f2547'; tg.lineWidth = 8; tg.strokeRect(4, 4, T - 8, T - 8);
      let thumb;
      try { thumb = await toBlob(tc, 0.8); } catch (e) { LOG.warn('image.thumb.fallback', errInfo(e)); thumb = clean; } // the list shows the photo scaled down instead
      LOG.info('image.prepared', { ...lg, cleanKB: Math.round(clean.size / 1024), thumbKB: Math.round(thumb.size / 1024), ms: Date.now() - t0, decoder: preferImageDecoder ? 'img' : 'bitmap', encoder: preferCanvasDataURL ? 'dataURL' : 'toBlob' });
      return { clean, thumb };
    } finally {
      if (im) { if (im.close) im.close(); else im.src = ''; }
      if (cv) cv.width = cv.height = 0;
      if (tc) tc.width = tc.height = 0;
    }
  }
  /** Export copy of a photo: optional burned-in stamp + EXIF GPS. Returns Uint8Array. */
  /** Export copy of a photo: resized to the export size, optional caption band (fields chosen in Export settings), EXIF GPS.
      opts: {maxPx, quality, stamp, fields:[...]} default from S.exp. Returns Uint8Array. */
  async function exportPhoto(p, cleanBlob, titleText, meta, opts) {
    const o = { maxPx: S.exp.maxPx, quality: S.exp.quality, stamp: S.exp.stamp, fields: S.exp.stampFields, ...(opts || {}) };
    const title = titleText || photoTitle(p);
    const own = meta && meta.lat != null;
    const P = own ? { lat: meta.lat, lon: meta.lon, accuracy: meta.acc, adjusted: false, alt: null } : p;
    const when = (meta && meta.at) || p.takenAt;
    const im = await loadImage(cleanBlob), { w: w0, h: h0 } = dims(im);
    const sc = Math.min(1, (o.maxPx || 4096) / Math.max(w0, h0)), w = Math.round(w0 * sc), h = Math.round(h0 * sc);
    let bytes;
    if (o.stamp || sc < 1) {
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, w, h);
      if (o.stamp) await geoStamp(g, w, h, p, title, meta, o);
      bytes = new Uint8Array(await (await toBlob(cv, o.quality || 0.9)).arrayBuffer());
    } else bytes = new Uint8Array(await cleanBlob.arrayBuffer());
    if (im.close) im.close();
    return C.insertExif(bytes, { lat: P.lat, lon: P.lon, alt: P.alt, accuracy: P.accuracy,
      description: title.replace(/\s+·\s+/g, ' | '), title: recName(p), date: new Date(when), artist: exporterLine(' | ') });
  }
  /** A photo's first stamp line: its ID and type (a pole: its name · type; another point: its ID · what it is). */
  function photoTitle(p) { return p.kind !== 'acceptance' && elemOf(p) !== 'Pole' ? `${p.poleId}  ·  ${svDesc(p, svPurpose(p.project))}` : `${recName(p)}  ·  ${p.poleType}`; }
  /** The geotag caption band (Export › Photos with their locations: the fields picked under More options), drawn at the foot of g (w × h):
      the photo ZIP's photos, and (beta 7.6 / 2.45.8, the owner: "geotag settings on the photo stamp is being used on the plan") the plan's
      photos with Same stamp on the plan's photos. o: { fields, addr }. Returns the lines it wrote. */
  async function geoStamp(g, w, h, p, title, meta, o) {
    const has = (f) => !o.fields || o.fields.includes(f), own = meta && meta.lat != null;
    const P = own ? { lat: meta.lat, lon: meta.lon, accuracy: meta.acc, adjusted: false, alt: null } : p;
    const when = (meta && meta.at) || p.takenAt;
    const u = C.utmForward(P.lat, P.lon, S.zone, P.lat < 0);
    const fs = Math.max(16, Math.round(w * 0.026)), lh = fs * 1.32, pad = fs * 0.7;
    const lines = [];
    if (has('id')) lines.push([title || photoTitle(p), `700 ${Math.round(fs * 1.25)}px sans-serif`]);
    if (has('coords')) lines.push([`${own ? 'Taken at ' : ''}${P.lat.toFixed(7)}, ${P.lon.toFixed(7)}${Number.isFinite(P.accuracy) ? `   ±${P.accuracy.toFixed(1)} m` : ''}`, `${fs}px monospace`]); // (beta 7.86, the owner: no "pin adjusted" on a photo; Records says it)
    if (has('addr')) { const a = o.addr != null ? o.addr : await stampAddr(p); const t = a || (has('coords') ? '' : `${P.lat.toFixed(6)}, ${P.lon.toFixed(6)}`); if (t) lines.push([t, `${fs}px sans-serif`]); } // beta 6.4: the address (road, barangay, city), else the coordinates
    if (has('utm')) lines.push([`UTM ${S.zone}N   E ${u.E.toFixed(2)}   N ${u.N.toFixed(2)}`, `${fs}px monospace`]);
    const who = (meta && meta.by) || p.by || '';
    const last = [has('time') ? fmtTime(when) : '', has('by') && who ? who : '', has('project') ? p.project : ''].filter(Boolean).join('   ·   ');
    if (last) lines.push([last, `${fs}px sans-serif`]);
    if (lines.length) {
      const bandH = pad * 2 + lh * lines.length + fs * 0.25;
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(0, h - bandH, w, bandH);
      g.fillStyle = '#4dabf7'; g.fillRect(0, h - bandH, Math.max(6, fs * 0.3), bandH);
      g.fillStyle = '#fff'; g.textBaseline = 'top';
      let y = h - bandH + pad;
      lines.forEach(([t, f], i) => { g.font = f; g.fillText(t, pad * 1.6, y, w - pad * 3); y += i === 0 && has('id') ? lh * 1.25 : lh; });
    }
    return lines.map((l) => l[0]);
  }
  /** beta 7.6 / 2.45.8: the plan's photos get the geotag band (Export › Photos with their locations › Same stamp on the plan's photos, with
      Stamp on the photo files on) instead of Plan style's lat, long and address. */
  function geoOnPlan() { return !!(S.exp.stamp && S.exp.stampOnPlan); }
  const STAMP_FIELD = { id: 'ID and type', coords: 'lat / long', addr: 'address', utm: 'UTM', time: 'date and time', by: 'taken by', project: 'project' }; // (the chips of #stampFields, for the plan's README)
  /* beta 6.4: the address of a record for the photo stamps: its road (within 60 m), barangay and city / municipality from the road packs on
     this phone (as the photo report's LOCATION), '' where no pack covers it. Worked out once for the whole project, kept a minute
     (an export's photos one after the other), and anew at each export. */
  var addrCache = null;
  async function stampAddr(p) {
    if (!p || !Number.isFinite(+p.lat) || !Number.isFinite(+p.lon)) return '';
    const fresh = addrCache && addrCache.proj === p.project && Date.now() - addrCache.at < 60000 && (addrCache.map.has(p.id) || addrCache.ids.has(p.id));
    if (!fresh) {
      const list = points.filter((q) => q.project === p.project && Number.isFinite(+q.lat) && Number.isFinite(+q.lon));
      let map = new Map(); try { map = await poleLocations(list, true); } catch (e) { LOG.warn('stamp.addr', errInfo(e)); }
      addrCache = { proj: p.project, at: Date.now(), map, ids: new Set(list.map((q) => q.id)) };
    }
    return addrCache.map.get(p.id) || '';
  }
  /** File name for an exported photo per the naming setting. */
  function photoFileName(p, label) {
    const id = C.safeName(isRef(p) ? recName(p).replace(/\s+/g, '') : p.poleId), t = (p.takenAt || '').replace(/[-:]/g, '').replace('T', '_').slice(0, 15);
    const base = S.exp.naming === 'project_id' ? `${C.safeName(p.project)}_${id}` : S.exp.naming === 'id_time' ? `${id}_${t}` : id;
    return label ? `${base}_${C.safeName(label)}` : base;
  }

