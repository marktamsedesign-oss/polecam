  /* ================= IndexedDB ================= */
  /* The browser can close the database connection on its own (the app goes to the background while the camera
     is open, storage pressure, another tab). Every call therefore reopens a closed connection and retries once.
     Photos and tiles are stored as ArrayBuffers, which every browser (including Safari on iPhone) stores reliably. */
  let dbp = null, dbConnection = null;
  function openDb() {
    return new Promise((res, rej) => {
      let settled = false;
      const fail = (e) => { if (settled) return; settled = true; clearTimeout(timer); dbp = null; rej(e); };
      const timer = setTimeout(() => { LOG.error('db.open.timeout'); fail(new Error('Storage did not open. Keep this screen open and tap Save again.')); }, 10000);
      let r;
      try { r = indexedDB.open(STORE, 2); } catch (e) { fail(e); return; }
      r.onupgradeneeded = () => {
        const d = r.result;
        for (const [name, key] of [['points', 'id'], ['photos', 'id'], ['tiles', 'k'], ['packs', 'k']]) {
          if (!d.objectStoreNames.contains(name)) d.createObjectStore(name, { keyPath: key });
        }
      };
      r.onsuccess = () => {
        const d = r.result;
        if (settled) { d.close(); return; }
        settled = true; clearTimeout(timer); dbConnection = d;
        const forget = () => { if (dbConnection === d) { dbp = null; dbConnection = null; } };
        d.onclose = forget;
        d.onversionchange = () => { d.close(); forget(); };
        res(d);
      };
      r.onerror = () => fail(r.error);
      r.onblocked = () => fail(new Error('Storage is busy in another G-eSAA tab. Close other tabs and try again.'));
    });
  }
  function idb() {
    if (!dbp) {
      const pending = dbp = openDb();
      pending.catch(() => { if (dbp === pending) dbp = null; });
    }
    return dbp;
  }
  const isClosedErr = (e) => !!e && (e.name === 'InvalidStateError' || e.name === 'UnknownError' || /clos|lost/i.test(String(e.message || '')));
  async function tx(store, mode, fn, retried) {
    if (mode !== 'readonly') { if (WIN.state() === 'ask') await WIN.ask(); if (!WIN.can()) throw winShut(); WIN.busy(1); try { return await txRun(store, mode, fn, retried); } finally { WIN.busy(-1); } } // ((beta 7.83, gap N3) only the window at work writes)
    return txRun(store, mode, fn, retried);
  }
  async function txRun(store, mode, fn, retried) {
    let d;
    try { d = await idb(); } catch (e) { dbp = null; if (!retried) return txRun(store, mode, fn, true); throw e; }
    try {
      return await new Promise((res, rej) => {
        const t = d.transaction(store, mode), req = fn(t.objectStore(store));
        let out;
        if (req) req.onsuccess = () => { out = req.result; };
        t.oncomplete = () => res(out);
        t.onerror = () => rej(t.error);
        t.onabort = () => rej(t.error || new Error(`Storage aborted (${DEV} storage may be full)`));
      });
    } catch (e) {
      if (!retried && isClosedErr(e)) { dbp = null; return txRun(store, mode, fn, true); }
      throw e;
    }
  }
  async function pack(v) {
    const o = { ...v };
    for (const k of Object.keys(o)) if (o[k] instanceof Blob) o[k] = { __ab: await o[k].arrayBuffer(), type: o[k].type || 'image/jpeg' };
    return o;
  }
  function unpack(v) {
    if (!v || typeof v !== 'object') return v;
    for (const k of Object.keys(v)) { const x = v[k]; if (x && x.__ab) v[k] = new Blob([x.__ab], { type: x.type }); }
    return v;
  }
  /* (beta 7.66, B8: one photo store) A photo one task shows that another task keeps already (an As-Built started from its As-Plan: each record's own
     photo is stored under its record's id) is kept as a link to it, { id, link: the photo's id }, in place of a second copy: read through (dbGet), and any
     write to either id (a photo retaken, marked, restored) or delete of the photo linked to gives the link its own copy first (copy on write).
     S.phLinks: each link's id → the photo's id. */
  const phRaw = (k) => tx('photos', 'readonly', (s) => s.get(k));
  async function phFree(ids) {
    const L = S.phLinks; if (!L || !ids || !ids.length) return; const set = new Set([...ids].map(String)); let ch = false;
    for (const [a, t] of Object.entries(L)) {
      if (set.has(a)) { delete L[a]; ch = true; continue; } // (the link itself written over or deleted)
      if (!set.has(t)) continue;
      try { const raw = await phRaw(a); if (raw && raw.link === t && !raw.clean && !raw.thumb) { const T = await phRaw(t); if (T && (T.clean || T.thumb)) { const { link, ...own } = T; await tx('photos', 'readwrite', (s) => s.put({ ...own, id: a })); } } } catch (e) { /* (kept as a link: tried again at the next write) */ continue; }
      delete L[a]; ch = true;
    }
    if (ch) persist();
  }
  /** id shows the photo target keeps (target: a link's own photo, not another link); nothing when target is not stored. */
  async function phLinkPut(id, target) {
    const T = await phRaw(target).catch(() => null); if (!T) return false;
    const to = T.link && !T.clean && !T.thumb ? T.link : target; if (to === id) return false;
    await tx('photos', 'readwrite', (s) => s.put({ id, link: to })); S.phLinks = { ...(S.phLinks || {}), [id]: to }; return true;
  }
  const dbGet = async (st, k) => { const v = unpack(await tx(st, 'readonly', (s) => s.get(k))); if (st !== 'photos' || !v || !v.link || v.clean || v.thumb) return v; const t = unpack(await phRaw(v.link)); return t ? { ...t, id: v.id, link: v.link } : null; }; // ((beta 7.66, B8) a link read through
  const dbPut = async (st, v) => { if (st === 'points' && SP.on) splitSoon(); if (st === 'photos' && v && v.id != null && !(v.link && !v.clean && !v.thumb)) await phFree([v.id]); try { if (st === 'points' && v && S.pane && S.pane.hideWork && v.project === S.project) workBack(); } catch (e) { /* (before the settings are read: nothing to put back) */ } const p = await pack(v); return tx(st, 'readwrite', (s) => s.put(p)); }; // ((beta 7.53) a record saved in a project unticked in the Globe view: it is on the map again)
  const dbDel = async (st, k) => { if (st === 'points' && SP.on) splitSoon(); if (st === 'photos') await phFree([k]); return tx(st, 'readwrite', (s) => s.delete(k)); };
  const dbAll = async (st) => (await tx(st, 'readonly', (s) => s.getAll())).map(unpack);
  const dbKeys = (st) => tx(st, 'readonly', (s) => s.getAllKeys()); // v2.42.4
  const dbCount = (st, range) => tx(st, 'readonly', (s) => s.count(range));
  const dbClear = (st) => tx(st, 'readwrite', (s) => s.clear());
  const dbDelMany = async (st, keys) => { if (st === 'photos') await phFree(keys); return tx(st, 'readwrite', (s) => { keys.forEach((k) => s.delete(k)); }); };

  /** (beta 7.83, gap N2) A photo as it is stored, a link read through, with no id: { clean, thumb } in the form IndexedDB keeps; null: none. */
  async function phWhole(id) { let v = await phRaw(id).catch(() => null); if (v && v.link && !v.clean && !v.thumb) v = await phRaw(v.link).catch(() => null); if (!v || !(v.clean || v.thumb)) return null; const { id: i, link, ...o } = v; return o; }
  /** Records and photos in one transaction: all of it, or nothing. fn(points store, photos store). */
  async function dbBoth(fn) {
    if (!(await WIN.ask()) || !WIN.can()) throw winShut(); WIN.busy(1);
    try { const d = await idb(); await new Promise((res, rej) => { const t = d.transaction(['points', 'photos'], 'readwrite'); let err = null; t.oncomplete = () => res(); t.onerror = () => { err = err || t.error; }; t.onabort = () => rej(err || t.error || new Error(`Storage aborted (${DEV} storage may be full)`)); try { fn(t.objectStore('points'), t.objectStore('photos')); } catch (e) { err = e; try { t.abort(); } catch (x) { rej(e); } } }); } finally { WIN.busy(-1); }
  }
  /** Commit an element and its photos together. Prepare bytes before opening the transaction:
      awaiting image work inside IndexedDB would let the transaction close prematurely. */
  async function saveRecord(rec, photos, freed) { if (!(await WIN.ask()) || !WIN.can()) throw winShut(); WIN.busy(1); try { return await saveRecordRun(rec, photos, freed); } finally { WIN.busy(-1); } }
  async function saveRecordRun(rec, photos, freed) {
    const t0 = Date.now(), packed = [];
    for (const photo of photos) {
      if (!(photo.clean instanceof Blob) || !photo.clean.size || !(photo.thumb instanceof Blob) || !photo.thumb.size) {
        throw new Error('The photo could not be prepared. Tap Save to try again.');
      }
      packed.push(await withTimeout(pack(photo), 10000, 'The photo could not be read. Keep this screen open and tap Save again.'));
    }
    await phFree(packed.map((x) => x.id)); // ((beta 7.66, B8.2) another task's link to a photo written over here keeps the photo as it was
    for (let attempt = 0; attempt < 2; attempt++) {
      const d = await idb();
      try {
        await new Promise((resolve, reject) => {
          const t = d.transaction(['points', 'photos'], 'readwrite');
          let error = null, settled = false;
          const finish = (e) => {
            if (settled) return; settled = true; clearTimeout(timer);
            if (e) reject(e); else resolve();
          };
          const timer = setTimeout(() => {
            error = new Error('Storage took too long. The save was cancelled; keep this screen open and tap Save again.');
            // Unlike Promise.race, abort prevents a timed-out write from committing later.
            try { t.abort(); finish(error); }
            catch (e) { /* already finished: its complete/abort event determines the outcome */ }
          }, 15000);
          t.oncomplete = () => finish();
          t.onerror = (e) => { error = t.error || (e.target && e.target.error) || error; };
          t.onabort = () => finish(error || t.error || new Error('Storage cancelled the save. Tap Save to try again.'));
          try {
            const store = t.objectStore('photos');
            packed.forEach((p) => store.put(p));
            t.objectStore('points').put(rec);
          } catch (e) {
            error = e;
            try { t.abort(); } catch (_) { /* transaction already stopped */ }
            finish(e);
          }
        });
        LOG.info('save.commit', { ms: Date.now() - t0, photos: photos.length, kb: Math.round(packed.reduce((n, x) => n + ((x.clean && x.clean.__ab && x.clean.__ab.byteLength) || 0), 0) / 1024) });
        return;
      } catch (e) {
        LOG.error('save.commit.fail', { attempt, ms: Date.now() - t0, ...errInfo(e) });
        if (attempt === 0 && isClosedErr(e)) {
          d.close(); if (dbConnection === d) dbConnection = null; dbp = null;
          continue;
        }
        if (!freed && e && e.name === 'QuotaExceededError') { // the viewed-tiles cache is only a cache: empty it and try once more
          busy('Freeing space and trying again…');
          try { await withTimeout(tx('tiles', 'readwrite', (st) => st.clear()), 15000, 'clear timeout'); LOG.warn('save.tilesCleared'); } catch (e2) { LOG.error('save.tilesClear.fail', errInfo(e2)); throw e; }
          return saveRecord(rec, photos, true);
        }
        throw e;
      }
    }
  }

