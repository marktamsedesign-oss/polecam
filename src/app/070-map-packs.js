  /* ================= offline map packs (vector maps stored on the phone) ================= */
  /* A pack is a PMTiles file of OpenStreetMap data for a whole area, drawn by protomaps-leaflet. It is kept as one file in the
     app's private file storage (OPFS) where the phone supports it, otherwise in IndexedDB in 1 MB pieces. Every storage step
     has a time limit, so a phone that stops responding gives a message instead of freezing. */
  const PACK_CH = 1024 * 1024, STORE_MS = 30000;
  S.packs = S.packs || {};
  Object.values(S.packs).forEach((p) => { if (!p.store) { p.store = 'idb'; p.ch = p.ch || 4 * 1024 * 1024; p.bytes = p.done ? p.size : (p.chunks || 0) * p.ch; } });
  const OPFS_OK = !!(navigator.storage && navigator.storage.getDirectory && window.FileSystemFileHandle && 'createWritable' in window.FileSystemFileHandle.prototype);
  const isRoadPack = (p) => !!p && p.kind === 'roads'; // v2.35: a road pack is data for the drawings, not a map to show
  const installedPacks = () => Object.values(S.packs).filter((p) => p.done && !isRoadPack(p));
  /* Every pack at once (the owner: "load every downloaded map and road pack"): the map shows every map pack on this phone
     together, each over its own area (where two overlap, either may draw), so panning from one area to the next needs no
     switching. The eye in Maps hides a pack on the map (S.packOff); the plan files (vicinity map, roads) read them all.
     Before, one pack was "in use" (S.activePack, the Use button): that setting is no longer read. */
  delete S.activePack;
  const packHidden = (p) => !!(p && S.packOff && S.packOff[p.id]);
  const shownPacks = () => installedPacks().filter((p) => !packHidden(p));
  const packNames = (list) => (list.length > 3 ? `${list.length} map packs` : list.map((p) => p.name || 'pack').join(' + '));
  const bbHits = (b, s, w, n, e) => !b || !(b[2] < w || b[0] > e || b[3] < s || b[1] > n); // a pack's bbox [w, s, e, n] touches the box
  /** The map packs of list read as one pack: a tile comes from the first pack that has it, the pack whose area holds the tile's
      centre first, then the smaller area (a town's pack before its region's). A pack is opened (header and directories read)
      only when a tile of its area is asked for, and the packs share one directory cache: one pack or ten, about the memory
      of one. Packs of less detail (max zoom 14 beside 15) are drawn close up from their own closest level (coarser). */
  class PackSet {
    constructor(list) {
      this.list = list.filter((p) => p && p.done && !isRoadPack(p)); this.pm = new Map(); this.dirs = undefined;
      this.maxzoom = this.list.length ? Math.max(...this.list.map((p) => p.maxzoom || 15)) : 15;
      this.mixed = this.list.some((p) => (p.maxzoom || 15) !== this.maxzoom);
    }
    open(p) {
      let m = this.pm.get(p.id);
      if (!m) { m = new window.protomapsL.PMTiles(new PackSource(p.id, Math.max(2, Math.ceil(8 / this.list.length))), this.dirs); this.dirs = m.cache; this.pm.set(p.id, m); }
      return m;
    }
    at(z, x, y) {
      const n = 2 ** z, lat = (t) => Math.atan(Math.sinh(Math.PI * (1 - 2 * t / n))) * 180 / Math.PI;
      const w = x / n * 360 - 180, e = (x + 1) / n * 360 - 180, no = lat(y), so = lat(y + 1), cx = (w + e) / 2, cy = (no + so) / 2;
      return this.list.filter((p) => bbHits(p.bbox, so, w, no, e))
        .map((p) => { const b = p.bbox; return { p, k: b && !(b[0] <= cx && cx <= b[2] && b[1] <= cy && cy <= b[3]) ? 1 : 0, a: b ? (b[2] - b[0]) * (b[3] - b[1]) : 1e9 }; })
        .sort((u, v) => u.k - v.k || u.a - v.a).map((u) => u.p);
    }
    async getZxy(z, x, y, signal) {
      let err = null;
      for (const p of this.at(z, x, y)) {
        if (z > (p.maxzoom || 15)) continue; // (its closest level: coarser)
        try { const t = await this.open(p).getZxy(z, x, y, signal); if (t && t.data && t.data.byteLength) return t; }
        catch (e) { if (e && e.name === 'AbortError') throw e; if (!err) { err = e; try { e.packId = p.id; } catch (x2) { /* not an object */ } } }
      }
      if (err) throw err; // no pack had it and one could not be read: said on screen (offlineProblem)
      return undefined;
    }
    /** Tile c ({z, x, y}, drawn tileSize px) from a pack whose own levels stop above c.z: its tile at its closest level, cut to c. */
    async coarser(c, ts) {
      for (const p of this.at(c.z, c.x, c.y)) {
        const d = c.z - (p.maxzoom || 15); if (d <= 0) continue;
        const k = 2 ** d, up = { z: c.z - d, x: Math.floor(c.x / k), y: Math.floor(c.y / k) };
        let m = null; try { m = await new window.protomapsL.PmtilesSource(this.open(p), false).get(up, ts * k); } catch (e) { m = null; }
        if (!m || !m.size) continue;
        const dx = (c.x - up.x * k) * ts, dy = (c.y - up.y * k) * ts;
        for (const [name, fs] of m) {
          m.set(name, fs.filter((f) => { const b = f.bbox; return f.geomType === 1 ? b.minX >= dx && b.minX < dx + ts && b.minY >= dy && b.minY < dy + ts : !(b.maxX < dx || b.minX > dx + ts || b.maxY < dy || b.minY > dy + ts); }));
          for (const f of m.get(name)) { for (const ring of f.geom) for (const q of ring) { q.x -= dx; q.y -= dy; } const b = f.bbox; f.bbox = { minX: b.minX - dx, minY: b.minY - dy, maxX: b.maxX - dx, maxY: b.maxY - dy }; }
        }
        return m;
      }
      return new Map();
    }
  }
  /** The views of a protomaps layer or picture o reading set: packs of less detail beside packs of more are drawn from their own
      closest level. (One pack, or packs of the same detail: nothing changes.) */
  function packSetViews(o, set) {
    if (!set.mixed || !(o.views instanceof Map)) return;
    for (const v of o.views.values()) {
      const src = v && v.tileCache && v.tileCache.source; if (!src || typeof src.get !== 'function') continue;
      const get = src.get.bind(src); src.get = async (c, ts) => { const m = await get(c, ts); return m && m.size ? m : set.coarser(c, ts); };
    }
  }
  function withTimeout(p, ms, msg) {
    let t = 0;
    return Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(new Error(msg)), ms); })]).finally(() => clearTimeout(t));
  }
  const STORE_ERR = `${DEVC} storage did not respond. Free some space or restart the app, then tap Resume.`;
  async function packDir() { const root = await navigator.storage.getDirectory(); return root.getDirectoryHandle('mappacks', { create: true }); }
  const OPFS_PART = 8 * 1024 * 1024; // OPFS packs are stored as part files <id>.0, <id>.1, … of 8 MB
  class PackSource {
    constructor(id, keep) { this.id = id; this.cache = new Map(); this.files = new Map(); this.keep = keep || 8; } // keep: pieces kept in memory (every pack at once: shared out)
    getKey() { const p = S.packs[this.id] || {}; return `pack:${this.id}:${p.date || ''}:${p.size || ''}`; }
    async chunk(i) {
      if (this.cache.has(i)) { const v = this.cache.get(i); this.cache.delete(i); this.cache.set(i, v); return v; }
      const rec = await dbGet('packs', `${this.id}:${i}`);
      if (!rec) throw new Error('Map pack is incomplete — download it again');
      const u = new Uint8Array(rec.data);
      this.cache.set(i, u);
      if (this.cache.size > this.keep) this.cache.delete(this.cache.keys().next().value);
      return u;
    }
    async part(i) {
      if (!this.files.has(i)) this.files.set(i, (async () => (await (await packDir()).getFileHandle(`${this.id}.${i}`)).getFile())());
      return this.files.get(i);
    }
    async getBytes(offset, length) {
      const p = S.packs[this.id], out = new Uint8Array(length);
      const opfs = p.store === 'opfs', ch = opfs ? OPFS_PART : p.ch || 4 * 1024 * 1024; // IndexedDB packs from v1.6/v1.7 used 4 MB pieces
      let pos = 0;
      while (pos < length) {
        const abs = offset + pos, i = Math.floor(abs / ch), off = abs - i * ch;
        if (abs >= (p.done ? p.size : p.bytes)) break;
        let piece;
        if (opfs) { const f = await this.part(i); piece = new Uint8Array(await f.slice(off, Math.min(f.size, off + length - pos)).arrayBuffer()); }
        else { if (i >= p.chunks) break; const c = await this.chunk(i); piece = c.subarray(off, Math.min(c.length, off + length - pos)); }
        if (!piece.length) break;
        out.set(piece, pos); pos += piece.length;
      }
      return { data: pos === length ? out.buffer : out.slice(0, pos).buffer };
    }
  }
  /** Writes a pack from st.bytes onward and keeps st.bytes = what is safely stored. */
  async function packWriter(st) {
    if (st.store === 'opfs') {
      const dir = await withTimeout(packDir(), STORE_MS, STORE_ERR);
      let w = null, part = -1, partFill = 0;
      const open = async (i, keep) => {
        const fh = await withTimeout(dir.getFileHandle(`${st.id}.${i}`, { create: true }), STORE_MS, STORE_ERR);
        w = await withTimeout(fh.createWritable({ keepExistingData: keep }), STORE_MS, STORE_ERR);
        part = i;
        if (keep && partFill) await withTimeout(w.seek(partFill), STORE_MS, STORE_ERR);
      };
      const close = async () => { if (!w) return; const x = w; w = null; await withTimeout(x.close(), STORE_MS, STORE_ERR); st.bytes = part * OPFS_PART + partFill; persist(); };
      partFill = st.bytes % OPFS_PART;
      return {
        get pos() { return (part < 0 ? st.bytes : part * OPFS_PART + partFill); },
        async write(u8) {
          let v = u8;
          while (v.length) {
            if (!w) await open(Math.floor(this.pos / OPFS_PART), partFill > 0);
            const n = Math.min(v.length, OPFS_PART - partFill);
            await withTimeout(w.write(ownBytes(v.subarray(0, n))), STORE_MS, STORE_ERR); // v2.35.7: its own exact buffer (iPhones wrote the whole buffer)
            partFill += n; v = v.subarray(n);
            if (partFill === OPFS_PART) { await close(); part += 1; partFill = 0; }
          }
        },
        async finish() { await close(); },
        async stop() { try { await close(); } catch (e) { /* keep the last saved part */ } },
      };
    }
    st.ch = st.ch || PACK_CH;
    let buf = new Uint8Array(st.ch), fill = 0;
    const flush = async (last) => {
      if (!fill) return;
      await withTimeout(dbPut('packs', { k: `${st.id}:${st.chunks}`, data: (last ? buf.slice(0, fill) : buf).buffer }), STORE_MS, STORE_ERR);
      st.chunks++; st.bytes += fill; fill = 0; buf = new Uint8Array(st.ch); persist();
    };
    return {
      get pos() { return st.bytes + fill; },
      async write(u8) {
        let v = u8;
        while (v.length) {
          const n = Math.min(v.length, st.ch - fill);
          buf.set(v.subarray(0, n), fill); fill += n; v = v.subarray(n);
          if (fill === st.ch) await flush(false);
        }
      },
      async finish() { await flush(true); },
      async stop() { /* a partly filled piece is fetched again on resume */ },
    };
  }
  async function removePackData(p) {
    if (p.store === 'opfs') {
      const dir = await packDir(), names = [];
      for await (const name of dir.keys()) if (name.startsWith(`${p.id}.`)) names.push(name);
      for (const n of names) await dir.removeEntry(n).catch(() => {});
    }
    else if (p.chunks) await dbDelMany('packs', Array.from({ length: p.chunks }, (_, i) => `${p.id}:${i}`));
  }
  /** Reads bounds and zoom range from a PMTiles v3 header (first 127 bytes). */
  function pmtilesHeader(u8) {
    if (u8.length < 127 || String.fromCharCode(...u8.subarray(0, 7)) !== 'PMTiles' || u8[7] !== 3) return null;
    const dv = new DataView(u8.buffer, u8.byteOffset, 127), e7 = (o) => dv.getInt32(o, true) / 1e7, u64 = (o) => dv.getUint32(o, true) + dv.getUint32(o + 4, true) * 4294967296;
    let need = 0; for (let o = 8; o < 72; o += 16) need = Math.max(need, u64(o) + u64(o + 8)); // v2.35.4: the end of its last part (directories, metadata, tiles)
    return { tileType: u8[99], minzoom: u8[100], maxzoom: u8[101], bbox: [e7(102), e7(106), e7(110), e7(114)], need };
  }
  /** v2.35.4: the size a road pack must have: the end of its last chunk. */
  const roadPackNeed = (h) => { let e = 0; const add = (t) => { if (Array.isArray(t) && t.length === 2) e = Math.max(e, (h.base || 0) + t[0] + t[1]); }; Object.values(h.tiles || {}).forEach(add); add(h.abig); Object.values(h.atiles || {}).forEach(add); return e; };
  /** v2.35.4: is a pack on this phone whole? A download that stopped part way (or a file that arrived cut short, then imported)
      still shows the map up to zoom 15, because the most detailed level (zoom 15, used for every closer zoom) fills the last
      ~85% of the file: close up the map was blank. Checks the size the file's header asks for and that the stored data is
      all there. Returns { need, have } in bytes (have < need: incomplete). */
  async function packWhole(st) {
    const src = new PackSource(st.id);
    let need = 0;
    const head = new Uint8Array((await src.getBytes(0, 127)).data), hdr = pmtilesHeader(head);
    if (hdr) need = hdr.need;
    else if (roadPackMagic(head)) { const h = await roadPackHead(st.id).catch(() => null); need = h ? roadPackNeed(h) : 0; }
    let have = st.size || 0, over = false, parts = null;
    if (have && st.store === 'opfs') { // every part file holds what it should
      const n = Math.ceil(have / OPFS_PART), exp = (i) => (i < n - 1 ? OPFS_PART : have - (n - 1) * OPFS_PART);
      parts = []; for (let i = 0; i < n; i++) { const f = await src.part(i).catch(() => null); parts.push(f ? f.size : -1); }
      over = parts.some((s, i) => s > exp(i)); // v2.35.7: a part larger than it should be: written wrongly (the iPhone write bug, see ownBytes)
      const i = parts.findIndex((s, k) => s < exp(k)); if (i >= 0) have = i * OPFS_PART + Math.max(0, parts[i]);
    } else if (have && st.chunks) { // v2.35.5: every piece is there (Safari keeps packs in its database)
      const ch = st.ch || 4 * 1024 * 1024;
      for (const i of [0, st.chunks - 1]) if (!(await dbGet('packs', `${st.id}:${i}`).catch(() => null))) { have = i * ch; break; }
      const n = await dbCount('packs', IDBKeyRange.bound(`${st.id}:`, `${st.id}:\uffff`)).catch(() => null);
      if (have && n != null && n < st.chunks) have = Math.min(have, n * ch);
    }
    return { need, have, over, parts };
  }
  /* v2.35.7: iPhones saved map packs wrongly. On Safari 26 and 27 (every browser on an iPhone uses it) writing part of a
     buffer to a file writes the whole buffer: FileSystemWritableFileStream.write(view) ignores the view's start and length
     (a WebKit bug, also reported in unoplatform/uno#25684). A pack is kept as 8 MB part files; the piece of the download that
     crossed from one part into the next was written whole on both sides, so every part after the first began with bytes of
     the part before it. The first 8 MB (the overview levels) drew; everything past it (every close-up level, zoom 13 and up
     on the Mindanao pack) was read from the wrong place: "Failed to Decode Data.", a blank map close up, unreadable road pack
     chunks. Each write now gets its own exact buffer. A pack saved before is found (a part file larger than 8 MB) and
     repaired on the phone without a download: a part's true start is where its first bytes stop repeating the end of the
     part before it. The result is checked (the tiles where the pack's directory says, readable) before any file is changed. */
  const PACK_CHECK = 2; // v2.35.7: packs on the phone are checked again for this
  const ownBytes = (u) => (u.byteOffset === 0 && u.byteLength === u.buffer.byteLength ? u : u.slice());
  async function gunzipBytes(u8) { return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); }
  /** A PMTiles v3 directory: [{ id, run, len, off }] (run 0: a leaf directory). */
  function pmDirRead(u8) {
    let i = 0; const rd = () => { let r = 0, s = 1, b; do { if (i >= u8.length) throw new Error('directory cut short'); b = u8[i++]; r += (b & 0x7f) * s; s *= 128; } while (b & 0x80); return r; };
    const n = rd(), e = []; if (n > 1e7) throw new Error('bad directory');
    let id = 0; for (let k = 0; k < n; k++) { id += rd(); e.push({ id }); }
    for (const x of e) x.run = rd();
    for (const x of e) x.len = rd();
    e.forEach((x, k) => { const v = rd(); x.off = v === 0 && k > 0 ? e[k - 1].off + e[k - 1].len : v - 1; });
    return e;
  }
  /** Where a pack's gzip pieces are (map tiles, road pack chunks): [[offset, length], …] from its header and directories;
      null for a pack this check does not know. read(offset, length) → Uint8Array. */
  async function packSpans(read) {
    const head = await read(0, 127), hdr = pmtilesHeader(head);
    if (hdr) {
      const dv = new DataView(head.buffer, head.byteOffset, 127), u64 = (o) => dv.getUint32(o, true) + dv.getUint32(o + 4, true) * 4294967296;
      const ic = head[97], tc = head[98], lo = u64(40), dataOff = u64(56), spans = [];
      if (tc !== 2 || (ic !== 1 && ic !== 2)) return null; // not gzip tiles: nothing to check against
      const walk = async (o, l, depth) => {
        if (depth > 4) throw new Error('directories too deep');
        const raw = await read(o, l);
        for (const e of pmDirRead(ic === 2 ? await gunzipBytes(raw) : raw)) { if (e.run === 0) await walk(lo + e.off, e.len, depth + 1); else spans.push([dataOff + e.off, e.len]); }
      };
      await walk(u64(8), u64(16), 0);
      return spans;
    }
    if (roadPackMagic(head)) {
      const n = new DataView(head.buffer, head.byteOffset, 12).getUint32(8, true), h = JSON.parse(new TextDecoder().decode(await read(12, n))), base = 12 + n, spans = [];
      const add = (t) => { if (Array.isArray(t) && t.length === 2) spans.push([base + t[0], t[1]]); };
      Object.values(h.tiles || {}).forEach(add); add(h.abig); Object.values(h.atiles || {}).forEach(add);
      return spans;
    }
    return null;
  }
  /** Reads, in every 8 MB of the pack, its first, middle and last gzip piece and unpacks them: { checked, bad: [...] }. */
  async function packDataCheck(read, spans) {
    const by = new Map(), bad = []; let checked = 0;
    for (const s of spans) { const k = Math.floor(s[0] / OPFS_PART); if (!by.has(k)) by.set(k, []); by.get(k).push(s); }
    for (const [k, list] of [...by].sort((a, b) => a[0] - b[0])) {
      list.sort((a, b) => a[0] - b[0]);
      for (const [o, l] of new Set([list[0], list[list.length >> 1], list[list.length - 1]])) {
        checked++;
        const u = await read(o, l).catch(() => new Uint8Array(0));
        if (u.length !== l || u[0] !== 0x1f || u[1] !== 0x8b) { bad.push({ part: k, off: o, len: l, why: 'no gzip start', head: [...u.subarray(0, 4)] }); continue; }
        if (typeof DecompressionStream === 'undefined') continue;
        try { await gunzipBytes(u); } catch (e) { bad.push({ part: k, off: o, len: l, why: String(e.message || e).slice(0, 80) }); }
      }
    }
    return { checked, bad };
  }
  /** Checks the data of a pack on this phone: null when it cannot be checked (not a known kind). */
  async function packVerify(st) {
    if (typeof DecompressionStream === 'undefined') return null; // the map library unpacks without it; this check needs it
    const src = new PackSource(st.id), read = async (o, l) => new Uint8Array((await src.getBytes(o, l)).data);
    const spans = await packSpans(read);
    return spans ? packDataCheck(read, spans) : null;
  }
  /** Each part's true start (pre[k]) in a pack written by the iPhone bug: the piece written on both sides of a part boundary
      ends the part before (its tail) and starts this part whole, so this part's first bytes repeat the end of the part before
      (that piece's head, then its tail); its own data starts after them. null: the parts are as they should be. */
  async function repairPlan(st) {
    const dir = await packDir(), N = Math.ceil(st.size / OPFS_PART), exp = (k) => (k < N - 1 ? OPFS_PART : st.size - (N - 1) * OPFS_PART);
    const files = []; for (let k = 0; k < N; k++) files.push(await (await dir.getFileHandle(`${st.id}.${k}`)).getFile());
    const sizes = files.map((f) => f.size);
    if (sizes.every((s, k) => s === exp(k))) return null;
    const short = sizes.findIndex((s, k) => s < exp(k)); if (short >= 0) throw new Error(`part ${short + 1} of ${N} is missing data`);
    const pre = [0];
    for (let k = 1; k < N; k++) {
      const e = sizes[k - 1] - pre[k - 1] - exp(k - 1), maxN = sizes[k] - exp(k); // e: this part's bytes at the end of the part before
      if (e < 0) throw new Error(`part ${k} of ${N} does not line up`);
      if (e === 0) { pre.push(0); continue; } // that piece ended at the boundary: nothing was written twice
      const a = new Uint8Array(await files[k - 1].slice(Math.max(0, sizes[k - 1] - e - maxN), sizes[k - 1]).arrayBuffer());
      const b = new Uint8Array(await files[k].slice(0, maxN + e).arrayBuffer()), T = a.subarray(a.length - e);
      let found = -1;
      for (let n = maxN; n >= 0 && found < 0; n--) { // the largest: the whole piece
        if (b[n] !== T[0] || b[n + e - 1] !== T[e - 1]) continue;
        let ok = true;
        for (let i = 0; ok && i < e; i++) if (b[n + i] !== T[i]) ok = false;
        for (let i = 0, o = a.length - e - n; ok && i < n; i++) if (o + i < 0 || b[i] !== a[o + i]) ok = false;
        if (ok) found = n;
      }
      if (found < 0) throw new Error(`part ${k + 1} of ${N} does not line up`);
      pre.push(found);
    }
    return { pre, sizes };
  }
  let packRepairing = false;
  /** Repairs a pack written by the iPhone bug, on the phone. Checks the repaired data before changing any file; remembers
      the plan first (st.fix), so a repair stopped half way (the app closed) goes on from where it was. */
  async function repairPack(st) {
    const N = Math.ceil(st.size / OPFS_PART), exp = (k) => (k < N - 1 ? OPFS_PART : st.size - (N - 1) * OPFS_PART);
    LOG.step('pack.repair', { id: st.id, size: st.size });
    packRepairing = true;
    try {
      busy(`Checking ${st.name}…`, null);
      const plan = (st.fix && st.fix.pre && st.fix.pre.length === N) ? st.fix : await repairPlan(st);
      const dir = await packDir(), handles = [], files = [];
      for (let k = 0; k < N; k++) { handles.push(await dir.getFileHandle(`${st.id}.${k}`)); files.push(await handles[k].getFile()); }
      // where each part's data starts now (a part already rewritten by a repair that was stopped starts at 0)
      const pre = files.map((f, k) => (f.size === exp(k) ? 0 : plan && f.size === plan.sizes[k] ? plan.pre[k] : NaN));
      if (!plan) { if (pre.some((x) => x !== 0)) throw new Error('the parts do not have the sizes they should'); }
      if (pre.some((x) => !(x >= 0))) throw new Error('a part changed since the repair started');
      const read = async (off, len) => {
        const out = new Uint8Array(Math.max(0, Math.min(len, st.size - off))); let pos = 0;
        while (pos < out.length) {
          const a = off + pos, k = Math.floor(a / OPFS_PART), o = a - k * OPFS_PART, n = Math.min(out.length - pos, OPFS_PART - o);
          out.set(new Uint8Array(await files[k].slice(pre[k] + o, pre[k] + o + n).arrayBuffer()), pos); pos += n;
        }
        return out;
      };
      const spans = await packSpans(read);
      if (!spans) throw new Error('this kind of pack cannot be checked');
      const chk = await packDataCheck(read, spans);
      LOG.info('pack.repair.check', { id: st.id, pre, checked: chk.checked, bad: chk.bad.slice(0, 3) });
      if (chk.bad.length) throw new Error(`the repaired data did not check out (${chk.bad.length} of ${chk.checked} pieces unreadable)`);
      if (plan) { st.fix = { pre: plan.pre, sizes: plan.sizes }; persist(); }
      for (let k = 0; k < N; k++) {
        if (files[k].size === exp(k)) continue;
        busy(`Repairing ${st.name}: part ${k + 1} of ${N}…`, k / N);
        const data = new Uint8Array(await files[k].slice(pre[k], pre[k] + exp(k)).arrayBuffer());
        if (data.length !== exp(k)) throw new Error(`part ${k + 1} is too short`);
        const w = await withTimeout(handles[k].createWritable({ keepExistingData: false }), STORE_MS, STORE_ERR);
        await withTimeout(w.write(data), STORE_MS, STORE_ERR); await withTimeout(w.close(), STORE_MS, STORE_ERR);
      }
      delete st.fix;
      const w = await packWhole(st), v = await packVerify(st);
      if (w.over || (w.need && w.have < w.need) || (v && v.bad.length)) throw new Error('the pack still does not check out');
      delete st.damaged; st.checked = st.size; st.chkv = PACK_CHECK; persist();
      LOG.info('pack.repaired', { id: st.id, parts: N, fixed: pre.filter((x, k) => files[k].size !== exp(k)).length });
      return true;
    } finally {
      LOG.done('pack.repair'); packRepairing = false; persist();
      if (S.base === 'offline' && !isRoadPack(st) && !packHidden(st)) setBase('offline', true); // the map reads the repaired files
    }
  }
  /* v2.35: road packs (tools/osm-pack): OpenStreetMap roads, landmarks and boundaries of a region for the plan drawings */
  function roadPackMagic(u8) { return u8.length >= 12 && String.fromCharCode(...u8.subarray(0, 8)) === C.RP_MAGIC; }
  const rpHeads = new Map();
  async function roadPackHead(id) {
    const p = S.packs[id], key = `${id}:${p && p.size}`;
    if (rpHeads.has(key)) return rpHeads.get(key);
    const src = new PackSource(id), a = new Uint8Array((await src.getBytes(0, 12)).data);
    if (!roadPackMagic(a)) return null;
    const n = new DataView(a.buffer, a.byteOffset, 12).getUint32(8, true);
    const h = JSON.parse(new TextDecoder().decode(new Uint8Array((await src.getBytes(12, n)).data)));
    h.base = 12 + n; rpHeads.set(key, h);
    return h;
  }
  async function gunzipJson(u8) {
    if (typeof DecompressionStream === 'undefined') throw new Error(`This ${DEV}\'s browser cannot read road packs (no gzip support): update Android System WebView or Chrome`);
    return JSON.parse(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
  }
  async function roadPackChunk(id, h, [off, len]) { return gunzipJson(new Uint8Array((await new PackSource(id).getBytes(h.base + off, len)).data)); }
  /** The road packs on this phone that overlap bb = [south, west, north, east], the one holding bb's centre first. */
  function roadPacksFor(bb) {
    const cy = (bb[0] + bb[2]) / 2, cx = (bb[1] + bb[3]) / 2, b = (p) => p.bbox;
    const all = Object.values(S.packs || {}).filter((p) => p.done && isRoadPack(p) && b(p) && !(b(p)[2] < bb[1] || b(p)[0] > bb[3] || b(p)[3] < bb[0] || b(p)[1] > bb[2]));
    return all.filter((p) => !all.some((q) => q !== p && q.region && q.region === p.region && String(q.date || '') > String(p.date || ''))) // an older copy of a region: the newest only
      .sort((p, q) => (b(q)[0] <= cx && b(q)[2] >= cx && b(q)[1] <= cy && b(q)[3] >= cy) - (b(p)[0] <= cx && b(p)[2] >= cx && b(p)[1] <= cy && b(p)[3] >= cy));
  }
  const rpDate = (h) => (h && h.date) || '';
  /** Roads and named places for the plan from the road packs covering the area, or null when no road pack covers it. */
  async function roadsFromRoadPacks(bb, nb, quiet, wantH) { // ((beta 7.8, Drawing photos) quiet: no busy screen, for the Drawing's preview; (beta 7.24, houses and reference) wantH: the houses too)
    const packs = roadPacksFor(bb); if (!packs.length) return null;
    if (!quiet) busy(`Reading the roads from ${packs.map((p) => p.name).join(', ')}…`);
    const chunks = [], used = [];
    for (const p of packs) {
      const h = await roadPackHead(p.id); if (!h) continue;
      const T = C.roadPackTiles(h, bb); if (!T.length) continue;
      for (const t of T) { const c = await roadPackChunk(p.id, h, t); c._run = rpDate(h); chunks.push(c); } // (the data's date: a road's id is its number in that data)
      used.push(`${h.region || p.name} (OpenStreetMap ${rpDate(h)})`);
    }
    if (!used.length) return null;
    const F = C.roadPackFeatures(chunks, bb, nb);
    if (!F.roads.length) return null;
    const H = wantH ? await housesFromRoadPacks(bb, packs) : null; // ((beta 7.24, houses and reference) null: no pack here has houses (one made before beta 7.24))
    return { roads: F.roads, pois: F.pois, note: `${F.roads.length} roads and ${F.pois.length} named places from the road pack ${used.join(' + ')}`, ...(H ? { houses: H } : {}) };
  }
  /** (beta 7.24, houses and reference) The houses touching bb from the road packs on this phone that hold houses (made since beta 7.24: core.js
      housePackTiles): their outlines [[lat, lon], …]; null when none of them has houses. */
  async function housesFromRoadPacks(bb, packs) {
    const hc = []; let n = 0;
    for (const p of packs || roadPacksFor(bb)) { const h = await roadPackHead(p.id); if (!h || !h.htiles) continue; n++; for (const t of C.housePackTiles(h, bb)) hc.push(await roadPackChunk(p.id, h, t)); }
    return n ? C.housesFromPack(hc, bb) : null;
  }
  /** The province, city / municipality and barangay of each point {lat, lon} from the road packs' boundaries, with what was used. */
  async function adminFromRoadPacks(points) {
    if (!points.length) return null;
    const la = points.map((q) => q.lat), lo = points.map((q) => q.lon), bb = [Math.min(...la), Math.min(...lo), Math.max(...la), Math.max(...lo)];
    const packs = roadPacksFor(bb); if (!packs.length) return null;
    const areas = [], seen = new Set(), src = [];
    for (const p of packs) {
      const h = await roadPackHead(p.id); if (!h || !h.abig) continue;
      for (const t of [h.abig, ...C.roadPackTiles(h, bb, true)]) for (const a of (await roadPackChunk(p.id, h, t)).a || []) { const k = `${a[0]}|${a[1]}|${a[4]}`; if (!seen.has(k)) { seen.add(k); areas.push(a); } }
      src.push(`${h.region} (cities / municipalities: OpenStreetMap ${rpDate(h)}; barangays: ${h.barangays || 'OpenStreetMap'})`);
    }
    if (!src.length) return null;
    return { hits: C.packAdminAt(areas, points), src: src.join(' + ') };
  }
  /** The offline map: every map pack on this phone that is not hidden, as one layer over their areas (every pack at once). */
  function offlineLayer() {
    const list = shownPacks();
    if (!list.length || !window.protomapsL) return null;
    const set = new PackSet(list), b = list.every((p) => p.bbox) ? list.reduce((u, p) => [Math.min(u[0], p.bbox[0]), Math.min(u[1], p.bbox[1]), Math.max(u[2], p.bbox[2]), Math.max(u[3], p.bbox[3])], [180, 90, -180, -90]) : null;
    const lyr = window.protomapsL.leafletLayer({
      url: set, flavor: 'light', lang: 'en',
      maxDataZoom: set.maxzoom, maxZoom: 21, bounds: b ? [[b[1], b[0]], [b[3], b[2]]] : undefined,
      devicePixelRatio: Math.min(2, window.devicePixelRatio || 1), // v2.35.3: 3x phones (iPhones) draw at 2x: half the memory, quicker
      attribution: 'Offline map © OpenStreetMap contributors · Protomaps',
    });
    packSetViews(lyr, set);
    tuneOverzoom(lyr, set.maxzoom);
    addLandmarks(lyr); watchOfflineDraw(lyr); // v2.35.5
    return lyr;
  }
  /* v2.35.5: landmarks. A pack holds them (layer "pois": schools, churches, markets, banks, shops…, each with the zoom it
     belongs to), but the map style drew none. v2.35.6: each kind has the icon of the OpenStreetMap street map (OpenStreetMap
     Carto) or, where it has none, of Mapbox Maki (both CC0; modules/icons, made by tools/landmark-icons), in the street map's
     colours, the name in dark text beside it. The most useful for a plan come first (they win the space on the map and in
     the drawing): public services, schools and banks, churches, health, transport and lodging, sport, food, shops. */
  const LM = window.GESAA_LANDMARKS || null;
  const LM_ORDER = ['public', 'religion', 'health', 'transport', 'leisure', 'food', 'shop', 'other'];
  const LM_AREAS = new Set((LM && LM.areas) || ['residential']), LM_SKIP = new Set((LM && LM.skip) || []);
  /** The icon of a place: its index in modules/icons (-1: none). kind: OpenStreetMap / Protomaps kind or Geofabrik class; detail: the religion. */
  function lmIcon(kind, detail) {
    if (!LM) return -1;
    const k = String(kind || ''), d = String(detail || '').toLowerCase();
    if (/^(place_of_worship|religious|monastery|shrine)$/.test(k) || /^(christian|muslim|buddhist|taoist|hindu|jewish|sikh|shinto)/.test(k)) {
      const r = Object.keys(LM.religion).find((x) => d.startsWith(x) || k.startsWith(x)); if (r) return LM.religion[r];
    }
    const e = LM.kinds[k]; return e ? e[0] : -1;
  }
  const lmGroup = (kind, detail) => { const i = lmIcon(kind, detail); return i >= 0 ? LM.icons[i].g : ''; };
  const poiRank = (kind, detail) => { const k = String(kind || ''); if (LM_AREAS.has(k)) return LM_ORDER.length + 1; const g = lmGroup(k, detail), i = LM_ORDER.indexOf(g); return i < 0 ? LM_ORDER.length : i; };
  const POI_SKIP = { test: (k) => LM_SKIP.has(k) || LM_AREAS.has(k) || /^(crossing|turning_circle|traffic_signals|tree)$/.test(k) };
  /** The icons in their colours (modules/icons/landmarks.png), loaded once; the map is drawn again when they are there. */
  let lmAtlas = null;
  function landmarkAtlas(onReady) {
    if (!LM) return null;
    if (!lmAtlas) {
      const img = new Image(); lmAtlas = { img, ready: false, wait: [] };
      img.onload = () => { lmAtlas.ready = true; const w = lmAtlas.wait; lmAtlas.wait = []; w.forEach((f) => { try { f(); } catch (e) { /* layer gone */ } }); };
      img.onerror = () => LOG.warn('landmarks.icons', { src: img.src });
      img.src = 'modules/icons/landmarks.png';
    }
    if (!lmAtlas.ready && onReady) lmAtlas.wait.push(onReady);
    return lmAtlas;
  }
  const LM_PX = 16; // the icon on the map, CSS px
  /** The icons as solid fills for the AutoCAD blocks (modules/icons/landmark-blocks.js, 170 KB), loaded at the first plan export. */
  let lmBlocksP = null;
  function loadLandmarkBlocks() {
    if (window.GESAA_LANDMARK_BLOCKS) return Promise.resolve(window.GESAA_LANDMARK_BLOCKS);
    if (!lmBlocksP) lmBlocksP = new Promise((res) => {
      const sc = document.createElement('script'); sc.src = 'modules/icons/landmark-blocks.js';
      sc.onload = () => res(window.GESAA_LANDMARK_BLOCKS || null);
      sc.onerror = () => { LOG.warn('landmarks.blocks', {}); lmBlocksP = null; res(null); }; // the names are written without icons
      document.head.appendChild(sc);
    });
    return lmBlocksP;
  }
  /** A label symbolizer (protomaps-leaflet's place() contract): the icon of the place, or a small grey dot for a kind without one. */
  const lmSymbolizer = {
    place(layout, geom, f) {
      const a = geom && geom[0] && geom[0][0]; if (!a) return undefined;
      const i = lmIcon(f.props.kind, f.props.kind_detail), at = lmAtlas;
      if (i >= 0 && at && at.ready) {
        const c = LM.cell, sx = (i % LM.cols) * c, sy = Math.floor(i / LM.cols) * c, h = LM_PX / 2;
        return [{ anchor: a, bboxes: [{ minX: a.x - h, minY: a.y - h, maxX: a.x + h, maxY: a.y + h }], draw: (ctx) => { ctx.globalAlpha = 1; ctx.drawImage(at.img, sx, sy, c, c, -h, -h, LM_PX, LM_PX); } }];
      }
      const r = 3.5, col = i >= 0 ? LM.groups[LM.icons[i].g] : '#757575';
      return [{ anchor: a, bboxes: [{ minX: a.x - r, minY: a.y - r, maxX: a.x + r, maxY: a.y + r }], draw: (ctx) => { ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(0, 0, r + 0.8, 0, 2 * Math.PI); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, r, 0, 2 * Math.PI); ctx.fillStyle = col; ctx.fill(); } }];
    },
  };
  function addLandmarks(lyr) {
    const P = window.protomapsL; if (!P || !P.GroupSymbolizer || !P.OffsetTextSymbolizer || !Array.isArray(lyr.labelRules)) return;
    const due = (z, f, dflt) => z + 0.01 >= (+f.props.min_zoom || dflt);
    const hasIcon = (f) => lmIcon(f.props.kind, f.props.kind_detail) >= 0 && lmAtlas && lmAtlas.ready;
    lyr.labelRules.push({ dataLayer: 'pois', minzoom: 15, filter: (z, f) => !!f.props.name && !POI_SKIP.test(String(f.props.kind || '')) && due(z, f, 15),
      sort: (a, b) => poiRank(a.kind, a.kind_detail) - poiRank(b.kind, b.kind_detail),
      symbolizer: new P.GroupSymbolizer([
        lmSymbolizer,
        new P.OffsetTextSymbolizer({ labelProps: ['name'], fill: '#37352f', stroke: '#ffffff', width: 2.5, font: '600 11px sans-serif',
          offsetX: (z, f) => (hasIcon(f) ? LM_PX / 2 + 3 : 6), offsetY: 0, placements: [P.TextPlacements.E], maxLineChars: 18 }),
      ]) });
    lyr.labelRules.push({ dataLayer: 'pois', minzoom: 14, filter: (z, f) => !!f.props.name && LM_AREAS.has(String(f.props.kind || '')) && due(z, f, 14), // subdivisions, compounds: the area's name
      symbolizer: new P.CenteredTextSymbolizer({ labelProps: ['name'], fill: '#8d8277', stroke: '#ffffff', width: 2, font: 'italic 500 12px sans-serif', maxLineChars: 14 }) });
    landmarkAtlas(() => { if (lyr._map) { lyr.clearLayout(); lyr.rerenderTiles(); } });
  }
  /** v2.35.5: when a part of the offline map cannot be drawn (it failed on iPhones close up, not on Android), say why on
      screen and in the App log, so the cause can be found. */
  let offlineProblemAt = 0; window.__offlineProblem = (m) => offlineProblem(m);
  function offlineProblem(what, z) {
    const msg = String((what && what.message) || what || 'unknown').slice(0, 160);
    if (packRepairing) return;
    LOG.warn('offline.draw', { z, msg, pack: (what && what.packId) || '', ua: navigator.userAgent.slice(0, 120) });
    if (Date.now() - offlineProblemAt < 60000 || S.base !== 'offline') return;
    offlineProblemAt = Date.now();
    const ap = (what && what.packId && S.packs[what.packId]) || shownPacks().find((p) => p.damaged); // (the pack that failed, else a damaged one)
    if (ap && ap.damaged) { toast(ap.damaged === 'parts' ? `${ap.name} was saved wrongly by this ${DEV}'s browser (an iPhone bug): close up it cannot be drawn. Maps → Repair (on the ${DEV}, no download).` : `${ap.name} cannot be read in places (damaged). Maps → Download again.`, 9000); return; }
    toast(`The offline map could not draw this part${z ? ` (zoom ${z})` : ''}: ${msg}. Please send Settings → App log.`, 9000);
  }
  function watchOfflineDraw(lyr) {
    if (!(lyr.views instanceof Map)) return;
    for (const v of lyr.views.values()) {
      if (!v || typeof v.getDisplayTile !== 'function') continue;
      const g = v.getDisplayTile.bind(v);
      v.getDisplayTile = (c) => g(c).catch((e) => { if (!e || e.name !== 'AbortError') offlineProblem(e, c && c.z); throw e; });
    }
  }
  /** v2.35.3: a pack holds every road, building and name at zoom 15 (the Protomaps build stops there); closer zooms enlarge
      that data. The style stopped widening roads at zoom 18, so close up they were hairlines, and past zoom 19 the library
      spread street names so far apart that none were on screen. Here roads keep widening with the zoom like real roads
      (x2 per zoom level), and street names come a little closer together past zoom 18 instead of spreading out. */
  function tuneOverzoom(lyr, dz) {
    const wrap = (attr, get) => Object.assign(Object.create(Object.getPrototypeOf(attr)), attr, { get });
    for (const r of lyr.paintRules || []) {
      const s = r.symbolizer, w = s && s.width;
      if (r.dataLayer !== 'roads' || !w || typeof w.get !== 'function') continue;
      s.width = wrap(w, (z, f) => { const v = w.get(Math.min(z, 18), f); return z > 18 ? v * 2 ** (z - 18) : v; });
    }
    for (const r of lyr.labelRules || []) {
      const s = r.symbolizer, rd = s && s.repeatDistance;
      if (!rd || typeof rd.get !== 'function') continue;
      s.repeatDistance = wrap(rd, (z, f) => { const v = rd.get(z, f) * (z > 18 ? 0.6 : 1), oz = z - dz; return oz > 4 ? v / 2 ** (oz - 4) : v; }); // the library multiplies by 2^(oz-4); close up a name every ~150 px
    }
  }

  /* ---- (beta 7.80, the owner: "Map and drawing … zoom in and zoom out problem is not smooth and most of the time does not zoom on the point i am zooming in") every map of the app: the wheel glides about the pointer
     (modules/cmd/smoothzoom.js), a trackpad goes with the fingers, and two fingers leave the map where they let it go: the library put it on a whole zoom step afterwards, away from the point under them. A button, a
     double tap or a place shown goes to whole steps, as before. ---- */
  { const lim = L.Map.prototype._limitZoom, around = L.Map.prototype.setZoomAround, tEnd = L.Map.TouchZoom.prototype._onTouchEnd;
    L.Map.mergeOptions({ bounceAtZoomLimits: false });
    L.Map.include({
      _limitZoom(z) { return this._loaded && z === this._zoom ? Math.max(this.getMinZoom(), Math.min(this.getMaxZoom(), z)) : lim.call(this, z); }, // (where it is now: stays, between two steps too)
      setZoomAround(at, z, o) { return around.call(this, at, this._limitZoom(z), o); }, // (about the point at the step it goes to, not at the one asked for)
    });
    L.Map.TouchZoom.include({ _onTouchEnd() { const o = this._map.options, s = o.zoomSnap; o.zoomSnap = 0; try { tEnd.call(this); } finally { o.zoomSnap = s; } } });
    L.Map.ScrollWheelZoom.include({
      addHooks() { const m = this._map, el = m._container; if (!this._gl) this._gl = GeZoom.glide({ step: (dz, x, y) => this._zmBy(dz, x, y), end: () => this._zmEnd() }); L.DomEvent.on(el, 'wheel', this._zmWheel, this); },
      removeHooks() { L.DomEvent.off(this._map._container, 'wheel', this._zmWheel, this); if (this._gl) this._gl.stop(); },
      _zmWheel(e) { L.DomEvent.preventDefault(e); L.DomEvent.stopPropagation(e); this._gl.by(GeZoom.stepOf(e, 0.8), e.clientX, e.clientY, Math.abs(e.deltaY) < 50); },
      _zmBy(dz, x, y) {
        const m = this._map; if (!m || !m._loaded) return; const z0 = m._zoom, z = Math.max(m.getMinZoom(), Math.min(m.getMaxZoom(), z0 + dz)); if (z === z0) return; const r = m._container.getBoundingClientRect(), p = L.point(x - r.left, y - r.top);
        if (!this._zm) { m._stop(); if (m._animatingZoom) return; m._moveStart(true, false); this._zm = { x: NaN }; } const A = this._zm, off = p.subtract(m.getSize()._divideBy(2)); if (!(Math.hypot(A.x - x, A.y - y) < 2)) { A.x = x; A.y = y; A.ll = m.containerPointToLatLng(p); } // (the place under the pointer, kept while the pointer rests)
        m._move(m.unproject(m.project(A.ll, z).subtract(off), z), z, { pinch: true, round: false });
      },
      _zmEnd() { if (!this._zm) return; this._zm = null; if (this._map) this._map._moveEnd(true); },
    });
  }
