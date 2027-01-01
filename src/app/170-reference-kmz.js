  /* ================= reference KMZ: HLD route, homing and POI pins (read-only overlay) ================= */
  /* Any KMZ / KML can be loaded per project and is drawn under the pins as thin dashed lines and small dots. It is only a
     guide: the survey can take another route, and the reference is never exported or changed. Kept in IndexedDB. */
  const REF_COL = '#7048e8', REF_MAX_PTS = 20000, REF_MAX_LINES = 5000;
  const refKey = (id) => `~ref:${id}`;
  let refGeo = null, refFor = null;
  const refInfo = (name) => (S.refs || {})[name || S.project] || null;
  /* (beta 7.68, the owner: "the plan as 2 cables passing thru a pole during as plan, when i moved the poles pins") The second line was no cable: it was the
     As-Plan the As-Built started from, kept as its KMZ reference since 7.62 (its BOQ compares with it) and drawn over the map in nearly the colour
     of a cable: under the cable until a pole was moved. That reference is kept, and not drawn: the Reference button shows it, thin and grey, with no
     pole numbers. The ones made before 7.68 too (refAspOnce). A KMZ loaded by hand, and a PAT's As-Built, are drawn as before. */
  const refAsp = (name) => { const i = refInfo(name); return !!i && !i.of && /\(As-Plan\)$/.test(i.name || '') && svPurpose(name || S.project) === 'As-built'; };
  function refAspOnce() { if (S.refAspHid) return; S.refAspHid = 1; for (const n of Object.keys(S.refs || {})) if (refAsp(n)) S.refHidden = { ...(S.refHidden || {}), [n]: true }; persist(); }
  /* v2.30: what shows on the map: the reference's pins and its lines (route, areas), and this project's pins and route */
  const refParts = (name) => ({ pins: true, lines: true, ...((S.refParts || {})[name || S.project] || {}) });
  const viewHide = (name) => ({ pins: false, route: false, naps: false, ...((S.viewHide || {})[name || S.project] || {}) });
  const refShown = (geo, name) => { const pt = refParts(name); return { points: pt.pins ? geo.points : [], lines: pt.lines ? geo.lines : [], polys: pt.lines ? geo.polys : [] }; };
  function kmlColor(t) { const v = String(t || '').trim(); return /^[0-9a-f]{8}$/i.test(v) ? `#${v.slice(6, 8)}${v.slice(4, 6)}${v.slice(2, 4)}` : null; }
  /** Pins, lines and areas of a KML document, with their colours and folder names. */
  /** KML that Google Earth opens but a strict XML reader refuses: prefixes used without being declared (e.g. mwm: from
      Organic Maps / MAPS.ME bookmarks) and bare & in names. Those are repaired; nothing else in the file is changed. */
  function repairKml(text) {
    let t = String(text).replace(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/g, '&amp;');
    const used = new Set([...t.matchAll(/<\/?([A-Za-z_][\w.-]*):[A-Za-z_]/g)].map((m) => m[1]).concat([...t.matchAll(/\s([A-Za-z_][\w.-]*):[A-Za-z_][\w.-]*\s*=/g)].map((m) => m[1])));
    const missing = [...used].filter((p) => p !== 'xml' && p !== 'xmlns' && !new RegExp(`xmlns:${p}\\s*=`).test(t));
    if (missing.length) t = t.replace(/<kml\b/, `<kml ${missing.map((p) => `xmlns:${p}="urn:polecam:undeclared:${p}"`).join(' ')}`);
    return { text: t, fixed: missing };
  }
  function parseKml(text) {
    const parse = (t) => new DOMParser().parseFromString(t, 'application/xml'), bad = (d) => d.getElementsByTagName('parsererror').length > 0;
    let doc = parse(text);
    if (bad(doc)) {
      const r = repairKml(text); doc = parse(r.text);
      if (bad(doc)) throw new Error('This KML file could not be read (it is not valid XML)');
      LOG.info('kml.repaired', { prefixes: r.fixed });
    }
    const kids = (el, tag) => [...el.children].filter((c) => c.localName === tag);
    const one = (el, tag) => kids(el, tag)[0] || null;
    const txt = (el, tag) => { const c = el && one(el, tag); return c ? c.textContent.trim() : ''; };
    const all = (el, tag) => [...el.getElementsByTagName('*')].filter((c) => c.localName === tag);
    /* (beta 7.24, houses and reference) The owner (2 Dec): "on the kmz, allow to selection of polygon, pins and others as the user requires. mostly it only
       capture polygon. allow icon pin, polygon or lines." Every kind a KMZ of Google Earth, Google My Maps or a GIS tool carries is read: a placemark's
       geometry (its own, or each one inside a MultiGeometry, nested too): Point (a pin: its IconStyle's colour and icon image, href), LineString,
       LinearRing and gx:Track / gx:MultiTrack (lines), Polygon (an area: its outer ring, its inner rings kept as h). Styles: shared (Style id, styleUrl
       #id or file.kml#id), a StyleMap's normal pair (its styleUrl or its own Style, maps of maps), gx:CascadingStyle (Google Earth's and My Maps'
       newer files), inline over shared. Coordinates written "lon, lat" with spaces after the commas are read too. */
    const styles = {}, maps = {};
    const readStyle = (st) => { const ls = all(st, 'LineStyle')[0], is = all(st, 'IconStyle')[0], ps = all(st, 'PolyStyle')[0], ic = is && all(is, 'Icon')[0];
      return { line: ls && kmlColor(txt(ls, 'color')), w: ls ? +txt(ls, 'width') || null : null, icon: is && kmlColor(txt(is, 'color')), poly: ps && kmlColor(txt(ps, 'color')), href: ic ? txt(ic, 'href') : '' }; };
    all(doc, 'Style').forEach((st) => { const id = st.getAttribute('id'); if (id) styles[id] = readStyle(st); });
    all(doc, 'CascadingStyle').forEach((cs) => { const id = cs.getAttribute('kml:id') || cs.getAttribute('id'), st = all(cs, 'Style')[0]; if (id && st) styles[id] = readStyle(st); }); // (beta 7.24, houses and reference)
    all(doc, 'StyleMap').forEach((sm) => { const id = sm.getAttribute('id') || sm.getAttribute('kml:id'), P = all(sm, 'Pair'), pr = P.find((x) => txt(x, 'key') === 'normal') || P[0]; if (!id || !pr) return;
      const u = txt(pr, 'styleUrl').replace(/^.*#/, ''); if (u) maps[id] = u; else { const inl = one(pr, 'Style'); if (inl) { styles[`~map:${id}`] = readStyle(inl); maps[id] = `~map:${id}`; } } }); // ((beta 7.24) its pair's own Style too)
    const styleOf = (pm) => { let u = txt(pm, 'styleUrl').replace(/^.*#/, ''); for (let k = 0; k < 4 && maps[u]; k++) u = maps[u]; const sh = styles[u] || {}, inl = one(pm, 'Style'); if (!inl) return sh;
      const own = readStyle(inl); return Object.fromEntries(['line', 'w', 'icon', 'poly', 'href'].map((k) => [k, own[k] || sh[k] || (k === 'href' ? '' : null)])); }; // (its own style over the shared one)
    const pairs = (s) => s.replace(/\s*,\s*/g, ',').trim().split(/\s+/).map((c) => c.split(',').map(Number)).filter((c) => c.length >= 2 && Number.isFinite(c[0]) && Number.isFinite(c[1]) && Math.abs(c[1]) <= 90 && Math.abs(c[0]) <= 180).map((c) => [+c[1].toFixed(7), +c[0].toFixed(7)]);
    const coords = (el) => (el ? pairs(txt(el, 'coordinates')) : []);
    const track = (el) => all(el, 'coord').map((c) => c.textContent.trim().split(/\s+/).map(Number)).filter((c) => c.length >= 2 && Number.isFinite(c[0]) && Number.isFinite(c[1]) && Math.abs(c[1]) <= 90).map((c) => [+c[1].toFixed(7), +c[0].toFixed(7)]); // (gx:coord: "lon lat alt")
    const ringOf = (b) => { const r = b && (one(b, 'LinearRing') || all(b, 'LinearRing')[0]); return r ? coords(r) : []; };
    const geoms = (el, acc) => { for (const c of el.children) { const t = c.localName; if (t === 'MultiGeometry' || t === 'MultiTrack') geoms(c, acc); else if (t === 'Point' || t === 'LineString' || t === 'LinearRing' || t === 'Polygon' || t === 'Track') acc.push(c); } return acc; };
    const folderOf = (pm) => { for (let el = pm.parentElement; el; el = el.parentElement) if (el.localName === 'Folder') return txt(el, 'name'); return ''; };
    const out = { points: [], lines: [], polys: [] }, cut = { pins: 0, lines: 0, areas: 0, names: 0 };
    Object.defineProperty(out, 'cut', { value: cut, enumerable: false }); // ((beta 7.57, the Dec 14 scan, C6) what was left out or cut, said when it is loaded (not kept with it))
    /* v2.26.1: a G-eSAA survey KMZ (the As-Plan) carries each element's ID, status and sizes as data: kept for the As-Built */
    const dataOf = (pm) => { const o = {}; all(pm, 'Data').forEach((d) => { const k = d.getAttribute('name'); if (k && KML_DATA.has(k)) { const v = txt(d, 'value').slice(0, 120); if (v) o[k] = v; } }); return o.element ? o : null; };
    /** (beta 7.76.1, data link 22) What an ODN project's own KMZ says of a NAP's or an LCP's pin (modules/odn/kmz.js folders): kept beside x, never in it (x.element marks an element of an As-Plan). */
    const odnOf = (pm) => { const o = {}; all(pm, 'Data').forEach((d) => { const k = d.getAttribute('name'); if (k && KML_ODN.has(k)) { const v = txt(d, 'value').slice(0, 120); if (v) o[k] = v; } }); return o.box === 'NAP' || o.box === 'LCP' || (o.nap && (o.splitter || o.ports)) || (o.lcp && o.splitter) ? o : null; };
    /** (beta 7.78, the owner's gap 27) What the app's own KMZ says of a cable's line (its length and its RUN mark it as one): new or existing, its size, type and own ID, how it is laid, its name (cable). */
    const cabOfLine = (pm) => { const o = {}; all(pm, 'Data').forEach((d) => { const k = d.getAttribute('name'); if (k && KML_CAB.has(k)) { const v = txt(d, 'value').slice(0, k === 'dsg_lcp' ? 400 : 60); if (v) o[k] = v; } }); const own = o.length_m && (o.run || o.fiber) && (o.cable_type || o.cores || o.status === 'Existing'); delete o.length_m; if (!o.run) delete o.cable; /* (an existing cable's line says its type's words there) */ delete o.run; delete o.fiber; return own ? o : null; };
    /** (beta 7.81) A polygon's details: the app's own (area_brgy \u2026), or a reference's barangay and town by their names. */
    const areaOf = (pm) => { const o = {}; [...all(pm, 'Data').map((d) => [d.getAttribute('name') || '', txt(d, 'value')]), ...all(pm, 'SimpleData').map((d) => [d.getAttribute('name') || '', d.textContent || ''])].forEach(([k, v]) => { const m = /^area_(brgy|town|homes|note)$/.exec(k), q = m ? m[1] : /^(brgy|barangay|subdivision)$/i.test(k.trim()) ? 'brgy' : /^(town|city|municipality|city[ _/]*municipality)$/i.test(k.trim()) ? 'town' : ''; if (q && v && !o[q]) o[q] = String(v).slice(0, 280); }); return window.GeOdn ? GeOdn.areaD(o) : null; };
    for (const pm of all(doc, 'Placemark')) {
      const n0 = txt(pm, 'name'), f0 = folderOf(pm), n = n0.slice(0, 80), f = f0.slice(0, 60), st = styleOf(pm); if (n0.length > 80) cut.names++; if (f0.length > 60) cut.names++;
      for (const g of geoms(pm, [])) {
        const t = g.localName;
        if (t === 'Point') { const c = coords(g)[0], x = dataOf(pm), od = x ? null : odnOf(pm); if (c && out.points.length < REF_MAX_PTS) out.points.push({ n, f, c, col: st.icon || null, ...(st.href ? { ic: st.href.slice(0, 300) } : {}), ...(x ? { x } : {}), ...(od ? { odn: od } : {}) }); else if (c) cut.pins++; } // ((beta 7.24) ic: its icon's image, as the file names it)
        else if (t === 'Polygon') { const c = ringOf(one(g, 'outerBoundaryIs') || all(g, 'outerBoundaryIs')[0]), h = kids(g, 'innerBoundaryIs').map(ringOf).filter((r) => r.length > 2); if (c.length > 2 && out.polys.length < REF_MAX_LINES) { const d = areaOf(pm); out.polys.push({ n, f, c, col: st.line || st.poly || null, ...(h.length ? { h } : {}), ...(d ? { d } : {}) }); } else if (c.length > 2) cut.areas++; } // ((beta 7.24) its own count, its holes)
        else { const c = t === 'Track' ? track(g) : coords(g), dc = all(pm, 'Data').find((d) => d.getAttribute('name') === 'cable_id'), cid = dc ? txt(dc, 'value').slice(0, 24) : '' /* ((beta 7.76, data link 22) an ODN project's own KMZ: the cable's ID) */, cb = cabOfLine(pm), all1 = cb && dc && !cb.cable_type && cb.status === 'Existing' ? txt(dc, 'value').slice(0, 80) : ''; if (all1) cb.cid0 = all1; /* (a file of before 7.78: its ID with its name behind it, whole) */ if (c.length > 1 && out.lines.length < REF_MAX_LINES) out.lines.push({ n, f, c, col: st.line || null, w: st.w, ...(cid ? { cid } : {}), ...(cb ? { odn: cb } : {}) }); else if (c.length > 1) cut.lines++; }
      }
    }
    return out;
  }
  /** v2.26.1: the data names of a G-eSAA survey KMZ (core.js) read back from a reference; BOQ_KML maps them to the record's sizes. */
  const BOQ_KML = { pole_owner: 'owner', clamp_size: 'clamp', new_pole_size: 'height', pole_class: 'cls', odf_size: 'odf', odf_connector: 'conn', closure_size: 'clo', closure_status: 'cloSt', new_arm: 'arm', guying: 'guy', mloop: 'mloop', nap_type: 'napType', nap_size: 'napSz', nap_status: 'napSt', nap2_type: 'nap2Type', nap2_size: 'nap2Sz', nap2_status: 'nap2St', lcp: 'lcp', grounding: 'ground', riser: 'riser', clamp_type: 'clampType', pole_owner_name: 'ownerName', mloop_length_m: 'mloopM' }; // v2.42.18: + owner name, loop length; v2.29: + arm, guying, loop; v2.37: NAP type, LCP, grounding, riser; v2.39: clamp type
  const KML_ODN = new Set(['box', 'id', 'nap', 'lcp', 'splitter', 'ports', 'fed_by', 'on_pole', 'lcp_id', 'lcp_pole', 'lcp_at', 'splitters']);
  const KML_CAB = new Set(['length_m', 'run', 'fiber', 'cable', 'status', 'cores', 'cable_type', 'own_id', 'ugm', 'cdr', 'cd', 'dsg', 'dsg_of', 'dsg_lcp']);
  const KML_DATA = new Set(['pole_id', 'element', 'status', 'closure_id', 'nap_id', 'nap2_id', 'nap_splitters', 'nap2_splitters', ...Object.keys(BOQ_KML)]);
  /** The elements of the As-Plan (this As-Built project's reference KMZ) as records: ID, element, status, position, sizes. */
  function planRecsOf(geo) {
    return ((geo && geo.points) || []).filter((p) => p.x && p.x.element).map((p) => {
      const boq = {}; Object.entries(BOQ_KML).forEach(([k, f]) => { if (p.x[k]) boq[f] = p.x[k]; });
      return { poleId: p.x.pole_id || p.n || '', element: p.x.element, status: p.x.status || '', closureId: p.x.closure_id || '', napId: p.x.nap_id || '', nap2Id: p.x.nap2_id || '', nap: !!(p.x.nap_id || boq.napType), nap2: !!(p.x.nap2_id || boq.nap2Type), ...(+p.x.nap_splitters ? { napSp: +p.x.nap_splitters } : {}), ...(+p.x.nap2_splitters ? { nap2Sp: +p.x.nap2_splitters } : {}), lat: p.c[0], lon: p.c[1], boq };
    });
  }
  /** The plan of an As-Built project: { name, recs } (recs empty when the reference is not a G-eSAA KMZ), or null. */
  async function planFor(name) {
    const nm = name || S.project;
    if (isAcc(nm) || svPurpose(nm) !== 'As-built') return null;
    const info = refInfo(nm); if (!info) return null;
    const geo = await refGeoFor(nm).catch(() => null);
    return { name: info.name, recs: planRecsOf(geo) };
  }
  const PLAN_NEAR_M = 15; // an As-Built element without the planned ID is matched to the nearest planned one of its kind within this distance
  const lineLen = (c) => c.reduce((t, p, i) => (i ? t + haversine({ lat: c[i - 1][0], lon: c[i - 1][1] }, { lat: p[0], lon: p[1] }) : 0), 0);
  /** KML text: UTF-8, or UTF-16 when the file starts with its byte-order mark. */
  const kmlText = (u8) => new TextDecoder(u8[0] === 0xFF && u8[1] === 0xFE ? 'utf-16le' : u8[0] === 0xFE && u8[1] === 0xFF ? 'utf-16be' : 'utf-8').decode(u8);
  /** ((beta 7.57, the Dec 14 scan, C6) what a reference KMZ had that was left out (over 20,000 pins, 5,000 lines or areas, 60 icons; an icon not read) or cut (a name
      over 80 characters, a folder's over 60), in words; '' when nothing. */
  const refCutSay = (c) => { const L = [c.pins ? `${c.pins.toLocaleString('en-US')} pin${c.pins === 1 ? '' : 's'} over ${REF_MAX_PTS.toLocaleString('en-US')}` : '', c.lines ? `${c.lines.toLocaleString('en-US')} line${c.lines === 1 ? '' : 's'} over ${REF_MAX_LINES.toLocaleString('en-US')}` : '',
    c.areas ? `${c.areas.toLocaleString('en-US')} area${c.areas === 1 ? '' : 's'} over ${REF_MAX_LINES.toLocaleString('en-US')}` : '', c.icons ? `${c.icons} icon${c.icons === 1 ? '' : 's'} (drawn as plain pins)` : ''].filter(Boolean);
    return [L.length ? `left out: ${L.join(', ')}` : '', c.names ? `${c.names} name${c.names === 1 ? '' : 's'} cut short` : ''].filter(Boolean).join(' · '); };
  async function loadRefFile(f) {
    busy('Reading the reference KMZ…');
    const head = new Uint8Array(await f.slice(0, 2).arrayBuffer());
    let geo;
    if (head[0] === 0x50 && head[1] === 0x4b) geo = await kmzGeo(await zipReader(f)); // a KMZ is a ZIP ((beta 7.24, houses and reference) every KML in it, and its icons)
    else geo = parseKml(kmlText(new Uint8Array(await f.arrayBuffer())));
    const pr = planRecsOf(geo); // v2.26.1: a G-eSAA As-Plan KMZ: its elements and their sizes
    const n = { pins: geo.points.length, lines: geo.lines.length, areas: geo.polys.length, km: +(geo.lines.reduce((t, l) => t + lineLen(l.c), 0) / 1000).toFixed(2), plan: pr.length, sized: pr.filter((r) => Object.keys(r.boq).length).length };
    if (!n.pins && !n.lines && !n.areas) throw new Error('No pins, lines or areas found in this file');
    const cut = geo.cut || {}, cutSay = refCutSay(cut); // ((beta 7.57, the Dec 14 scan, C6) before: left out with no word)
    const old = refInfo(), id = uid();
    await dbPut('packs', { k: refKey(id), geo });
    if (old) await dbDel('packs', refKey(old.id)).catch(() => {});
    S.refs = { ...(S.refs || {}), [S.project]: { id, name: String(f.name || 'reference').slice(0, 120), at: new Date().toISOString(), n } }; S.refHidden = { ...(S.refHidden || {}), [S.project]: false }; persist(); // ((beta 7.57, C12) the name cut as it is where it travels) ((beta 7.62) kept at once and shown again: 7.57 had put this comment before them, so they were not run
    refGeo = geo; refFor = S.project; busy(false);
    LOG.info('ref.loaded', { ...n, cut: { pins: cut.pins || 0, lines: cut.lines || 0, areas: cut.areas || 0, icons: cut.icons || 0, names: cut.names || 0 } });
    drawRef(true); renderRefInfo();
    const planTxt = boqOn() && svPurpose() === 'As-built' ? (n.plan ? ` · As-Plan: ${n.plan} element${n.plan === 1 ? '' : 's'}, ${n.sized} with sizes for the BOQ` : ' · no G-eSAA sizes in it (not an As-Plan KMZ from G-eSAA)') : '';
    if (tmHooks.refAdded) tmHooks.refAdded(S.project).catch((e) => { busy(false); toast(`The KMZ is loaded, but not sent: ${e.message || e}`, 6000); }); // v2.43 beta 2
    toast(`Reference loaded: ${n.lines ? `${n.lines} line${n.lines === 1 ? '' : 's'} (${n.km} km)` : ''}${n.lines && n.pins ? ' · ' : ''}${n.pins ? `${n.pins} pin${n.pins === 1 ? '' : 's'}` : ''}${n.areas ? ` · ${n.areas} area${n.areas === 1 ? '' : 's'}` : ''}${planTxt}${cutSay ? ` · ${cutSay}` : ''}`, cutSay ? 9000 : 5000);
  }
  /** (beta 7.24, houses and reference) A KMZ's pins, lines and areas: its doc.kml first, then every other KML in it (a GIS tool may put each layer in a KML
      of its own, linked from doc.kml), each read once; and the icons its pins use that are inside it (files/…png), each made a small PNG (96 px at most,
      its transparency kept) for the plan: geo.icons { the pin's ic: { type, b64, w, h } }, each pin's ic its path in the KMZ. An icon on the internet
      (Google's pushpins) is not fetched: the plan draws a pin in its colour. */
  async function kmzGeo(z) {
    const kmls = z.names.filter((n) => /\.kml$/i.test(n)).sort((a, b) => (/(^|\/)doc\.kml$/i.test(b) - /(^|\/)doc\.kml$/i.test(a)) || a.localeCompare(b));
    if (!kmls.length) throw new Error('There is no KML inside this KMZ');
    const geo = { points: [], lines: [], polys: [] }, low = new Map(z.names.map((n) => [n.toLowerCase(), n])), cut = { pins: 0, lines: 0, areas: 0, names: 0, icons: 0 };
    Object.defineProperty(geo, 'cut', { value: cut, enumerable: false }); // ((beta 7.57, C6) every KML's, and the icons left out)
    const resolve = (dir, href) => { const h = String(href || '').trim().replace(/\\/g, '/'); if (!h || /^(https?:|data:|\/\/)/i.test(h)) return null; const parts = (dir + h).split('/'), outP = []; for (const x of parts) { if (x === '..') outP.pop(); else if (x && x !== '.') outP.push(x); }
      const p = outP.join('/'); if (low.has(p.toLowerCase())) return low.get(p.toLowerCase()); const b = p.split('/').pop().toLowerCase(), hit = z.names.filter((n) => n.split('/').pop().toLowerCase() === b); return hit.length === 1 ? hit[0] : null; };
    for (const name of kmls) {
      const g = parseKml(kmlText(await z.get(name))), dir = name.includes('/') ? name.slice(0, name.lastIndexOf('/') + 1) : '';
      for (const p of g.points) { if (p.ic) { const r = resolve(dir, p.ic); if (r) p.ic = r; else delete p.ic; } if (geo.points.length < REF_MAX_PTS) geo.points.push(p); else cut.pins++; }
      for (const l of g.lines) if (geo.lines.length < REF_MAX_LINES) geo.lines.push(l); else cut.lines++;
      for (const a of g.polys) if (geo.polys.length < REF_MAX_LINES) geo.polys.push(a); else cut.areas++;
      for (const k of ['pins', 'lines', 'areas', 'names']) cut[k] += (g.cut || {})[k] || 0;
    }
    const icons = {};
    const ics = [...new Set(geo.points.map((p) => p.ic).filter(Boolean))]; cut.icons = Math.max(0, ics.length - 60); // ((beta 7.57, C6) over 60: said; read but not shown: said too)
    for (const ic of ics.slice(0, 60)) { try { const x = await refIconOf(await z.get(ic), ic); if (x) icons[ic] = x; else cut.icons++; } catch (e) { cut.icons++; LOG.warn('ref.icon', errInfo(e)); } }
    for (const p of geo.points) if (p.ic && !icons[p.ic]) delete p.ic;
    if (Object.keys(icons).length) geo.icons = icons;
    return geo;
  }
  /** (beta 7.24, houses and reference) an icon's image (PNG, JPEG, GIF…) as a small PNG: { type, b64, w, h }; null when it cannot be read */
  async function refIconOf(bytes, name) {
    if (!bytes || !bytes.length || bytes.length > 4194304) return null;
    const type = /\.png$/i.test(name) ? 'image/png' : /\.jpe?g$/i.test(name) ? 'image/jpeg' : /\.gif$/i.test(name) ? 'image/gif' : /\.bmp$/i.test(name) ? 'image/bmp' : /\.svg$/i.test(name) ? 'image/svg+xml' : '';
    const url = URL.createObjectURL(new Blob([bytes], type ? { type } : {}));
    try {
      const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('not a picture')); i.src = url; });
      const w0 = im.naturalWidth || 32, h0 = im.naturalHeight || 32, k = Math.min(1, 96 / Math.max(w0, h0)), w = Math.max(1, Math.round(w0 * k)), h = Math.max(1, Math.round(h0 * k));
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d').drawImage(im, 0, 0, w, h);
      const d = cv.toDataURL('image/png'); return { type: 'image/png', b64: d.slice(d.indexOf(',') + 1), w, h };
    } finally { URL.revokeObjectURL(url); }
  }
  async function refGeoFor(name) {
    const info = refInfo(name); if (!info) return null;
    if (refFor === name && refGeo) return refGeo;
    const rec = await dbGet('packs', refKey(info.id)).catch(() => null);
    refGeo = rec ? rec.geo : null; refFor = name; return refGeo;
  }
  const refRenderer = L.canvas({ pane: 'refPane', padding: 0.3 });
  function addRefShapes(group, geo, renderer, pane, asp) {
    const o = { renderer, pane, interactive: false };
    if (asp) { // ((beta 7.68) the As-Plan behind its As-Built: thin and grey, never taken for a cable)
      geo.lines.forEach((g) => L.polyline(g.c, { ...o, color: '#6c757d', weight: 2, opacity: 0.8, dashArray: '2 6' }).addTo(group));
      geo.points.forEach((g) => L.circleMarker(g.c, { ...o, radius: 3, color: '#fff', weight: 1, fillColor: '#6c757d', fillOpacity: 0.85 }).addTo(group)); return;
    }
    geo.polys.forEach((g) => L.polygon(g.h ? [g.c, ...g.h] : g.c, { ...o, color: g.col || REF_COL, weight: 2, opacity: 0.8, dashArray: '4 6', fill: false }).addTo(group)); // ((beta 7.24) with its holes)
    geo.lines.forEach((g) => L.polyline(g.c, { ...o, color: g.col || REF_COL, weight: Math.min(5, Math.max(2, g.w || 3)), opacity: 0.85, dashArray: '8 6' }).addTo(group));
    geo.points.forEach((g) => L.circleMarker(g.c, { ...o, radius: 4, color: '#fff', weight: 1, fillColor: g.col || REF_COL, fillOpacity: 0.95 }).addTo(group));
  }
  /** Draws the current project's reference on the main map (fit: zoom to it once after loading). */
  async function drawRef(fit) {
    refLayer.clearLayers(); refLabels.clearLayers();
    const info = refInfo(); if (!info || (S.refHidden || {})[S.project]) return;
    const geo = await refGeoFor(S.project); if (!geo || refFor !== S.project) return;
    addRefShapes(refLayer, refShown(geo), refRenderer, 'refPane', refAsp(S.project));
    if (refPickOf(S.project)) refPickDraw(refLayer, geo, refRenderer, 'refPane'); // ((beta 7.24, houses and reference) what is picked for the plan, over it)
    if (fit) { const b = L.latLngBounds([...geo.points.map((g) => g.c), ...geo.lines.flatMap((g) => g.c), ...geo.polys.flatMap((g) => g.c)]); if (b.isValid()) map.fitBounds(b, { padding: [30, 30], maxZoom: 18 }); }
    refLabelUpdate();
  }
  /** Names of the reference pins and lines, only when zoomed in (there can be thousands of homing pins). */
  function refLabelUpdate() {
    refLabels.clearLayers();
    if (!refGeo || refFor !== S.project || (S.refHidden || {})[S.project] || !refInfo() || refAsp(S.project) || !refParts().pins || map.getZoom() < 18) return;
    const b = map.getBounds().pad(0.1); let k = 0;
    for (const g of refGeo.points) { if (!g.n || !b.contains(g.c)) continue; if (++k > 120) break;
      L.marker(g.c, { pane: 'refPane', interactive: false, icon: L.divIcon({ className: 'ref-label', html: C.xmlEsc(g.n), iconSize: null, iconAnchor: [-6, 8] }) }).addTo(refLabels); }
  }
  map.on('moveend zoomend', refLabelUpdate);
  /** The same overlay on the editor's pin map, to put the pin where the design expects it. */
  let pinRefLayer = null, pinRefRenderer = null;
  async function drawPinRef() {
    if (!pinMap) return;
    if (!pinRefLayer) { pinMap.createPane('refPane'); pinMap.getPane('refPane').style.zIndex = 350; pinMap.getPane('refPane').style.pointerEvents = 'none'; pinRefLayer = L.layerGroup().addTo(pinMap); pinRefRenderer = L.canvas({ pane: 'refPane', padding: 0.3 }); }
    pinRefLayer.clearLayers();
    if (!refInfo() || (S.refHidden || {})[S.project]) return;
    const geo = await refGeoFor(S.project); if (!geo) return;
    addRefShapes(pinRefLayer, refShown(geo), pinRefRenderer, 'refPane', refAsp(S.project));
  }
  function renderRefInfo() {
    const info = refInfo(), hidden = (S.refHidden || {})[S.project];
    $('refInfo').textContent = info ? `${info.name}: ${[info.n.lines && `${info.n.lines} line${info.n.lines === 1 ? '' : 's'} (${info.n.km} km)`, info.n.pins && `${info.n.pins} pin${info.n.pins === 1 ? '' : 's'}`, info.n.areas && `${info.n.areas} area${info.n.areas === 1 ? '' : 's'}`, info.n.plan && `As-Plan: ${info.n.plan} element${info.n.plan === 1 ? '' : 's'}, ${info.n.sized || 0} with sizes`].filter(Boolean).join(' · ')}${hidden ? ' · hidden' : ''}` : boqOn() && svPurpose() === 'As-built' ? 'No reference loaded. Load the As-Plan KMZ (exported by G-eSAA): the As-Built then starts each element with its planned sizes and the BOQ shows planned against built.' : 'No reference loaded.';
    $('refToggle').hidden = $('refRemove').hidden = !info; $('refToggle').textContent = hidden ? 'Show' : 'Hide';
    $('refLoad').textContent = info ? 'Replace…' : 'Load KMZ / KML…';
    const rb = document.querySelector('#curTools .tmtool.ref'); if (rb && rb.lastChild) rb.lastChild.textContent = info ? 'KMZ ✓' : 'KMZ'; // v2.28: the card's tool
    renderRefBtn();
  }
  /* v2.30: the map button for the reference KMZ: with none loaded it loads one; else it opens a small panel to show or hide
     the reference, its pins or its lines, and this project's pins or route. */
  function renderRefBtn() {
    const b = $('refBtn'), info = refInfo(), pt = refParts(), vh = viewHide(), hid = !!(S.refHidden || {})[S.project];
    b.hidden = !S.project;
    b.dataset.state = info ? (hid ? 'hidden' : 'shown') : 'none';
    b.classList.toggle('partial', !!((info && !(hid && refAsp(S.project)) && (hid || !pt.pins || !pt.lines)) || vh.pins || vh.route)); // ((beta 7.68) an As-Plan hidden is as it should be: no dot
    b.setAttribute('aria-label', info ? `Reference KMZ ${info.name}: show or hide it, its pins or its lines` : 'Load a reference KMZ (design route, homing, POI)');
    $('rmName').textContent = info ? info.name : 'No reference KMZ loaded.';
    $('rmRefRow').hidden = !info; $('rmRef').textContent = refAsp(S.project) ? 'The As-Plan' : 'Reference';
    const set = (id, on) => $(id).setAttribute('aria-pressed', String(on));
    set('rmRef', !hid); set('rmRefPins', pt.pins); set('rmRefLines', pt.lines); set('rmPins', !vh.pins); set('rmRoute', !vh.route);
    $('rmRefPins').disabled = $('rmRefLines').disabled = hid;
    $('rmLoad').textContent = info ? 'Replace…' : 'Load KMZ / KML…';
    { const pk = info ? refPickOf(S.project) : null; $('rmPlanRow').hidden = !info; $('rmPickSum').textContent = !pk ? 'none picked' : pk.all ? 'all picked' : 'some picked'; } // ((beta 7.24, houses and reference) what of it is on the plan)
  }
  const refMenuOpen = (on) => { $('refMenu').hidden = !on; if (on) renderRefBtn(); };
  /* (beta 7.64, map tools fold) The owner: "Allow a button to collaps or expand that map tools." On a phone or a tablet (no body.deskpane)
     #mapToolsBtn, the last button of the column, folds every map button but itself (.mapbtns.shut: the buttons stay where they are, each with
     its own hidden rules) and brings them back with a short rise. They start open; the phone remembers (S.mapTools). Folding closes the
     Reference KMZ menu. Route editing shows them whatever the setting (index.html: the fold applies only outside body.routing). A computer
     has every map button and no fold. */
  function mapToolsSync() {
    const on = S.mapTools !== 'shut', b = $('mapToolsBtn'), l = on ? 'Hide the map tools' : 'Show the map tools';
    $('mapbtns').classList.toggle('shut', !on); b.setAttribute('aria-expanded', String(on)); b.setAttribute('aria-label', l); b.title = on ? l : 'Map tools';
    b.querySelector('use').setAttribute('href', on ? '#i-chev' : '#i-tools');
    if (!on && !document.body.classList.contains('routing')) refMenuOpen(false);
  }
  function mapToolsSet(on) {
    if ((S.mapTools !== 'shut') === on) return; S.mapTools = on ? 'open' : 'shut'; persist(); mapToolsSync();
    if (on) { const mb = $('mapbtns'); mb.classList.remove('rise'); void mb.offsetWidth; mb.classList.add('rise'); setTimeout(() => mb.classList.remove('rise'), 400); }
  }
  $('mapToolsBtn').addEventListener('click', () => mapToolsSet(S.mapTools === 'shut'));
  mapToolsSync();
  /* (beta 7.80, the owner's interface fix 5) on a short phone, or with the browser's address bar showing, one column of map buttons went under the top bar, Add Pin first: what does not fit under it goes to a second
     column beside the first, from the bottom up. My location and the fold button keep their place; with room enough: one column, as before. */
  let mtFitT = 0; const mtFit = () => {
    mtFitT = 0; const box = $('mapbtns'), B = [...box.children].filter((b) => b.tagName === 'BUTTON' && b.offsetParent), off = () => { if (!box.classList.contains('cols')) return; box.classList.remove('cols'); [...box.children].forEach((b) => { b.style.gridArea = ''; }); };
    if (!B.length || document.body.classList.contains('deskpane')) { off(); return; } const T = $('topbar').getBoundingClientRect(), room = box.getBoundingClientRect().bottom - T.bottom - 6, rows = Math.max(1, Math.floor((room + 10) / 58)); if (B.length <= rows) { off(); return; }
    if (!box.classList.contains('cols')) box.classList.add('cols'); const cols = Math.ceil(B.length / rows); B.forEach((b, i) => { const k = B.length - 1 - i, a = `${rows - (k % rows)} / ${cols - Math.floor(k / rows)}`; if (b.dataset.at !== a || !b.style.gridArea) { b.dataset.at = a; b.style.gridArea = a; } });
  }, mtFitSoon = () => { if (!mtFitT) mtFitT = requestAnimationFrame(mtFit); };
  window.addEventListener('resize', mtFitSoon); { const ob = new MutationObserver(mtFitSoon); ob.observe($('mapbtns'), { attributes: true, attributeFilter: ['hidden', 'class'], subtree: true }); ob.observe(document.body, { attributes: true, attributeFilter: ['class'] }); ob.observe(document.documentElement, { attributes: true, attributeFilter: ['style'] }); } mtFitSoon();
  /* (beta 7.69, navigation 4) The Drawing's round tools on a phone or a tablet: Edit route, Fit and Map always show; #drawToolsBtn, the last of the
     column, folds Labels, Street View, Information, Regenerate and Get the roads (.tfold; index.html), as #mapToolsBtn does on the map. They start
     closed; the device remembers (S.drawTools). Edit route and a computer show their own column whatever the setting. */
  function drawToolsSync() {
    const on = S.drawTools === 'open', b = $('drawToolsBtn'), l = on ? 'Hide more drawing tools' : 'Show more drawing tools';
    $('drwtools').classList.toggle('shut', !on); b.setAttribute('aria-expanded', String(on)); b.setAttribute('aria-label', l); b.title = on ? l : 'More drawing tools';
    b.querySelector('use').setAttribute('href', on ? '#i-chev' : '#i-tools');
  }
  function drawToolsSet(on) {
    if ((S.drawTools === 'open') === on) return; S.drawTools = on ? 'open' : 'shut'; persist(); drawToolsSync();
    if (on) { const T = $('drwtools'); T.classList.remove('rise'); void T.offsetWidth; T.classList.add('rise'); setTimeout(() => T.classList.remove('rise'), 400); }
  }
  $('drawToolsBtn').addEventListener('click', () => drawToolsSet(S.drawTools !== 'open'));
  drawToolsSync();
  $('refBtn').addEventListener('click', () => {
    if (!refInfo() && !$('refMenu').hidden) { refMenuOpen(false); return; }
    if (!refInfo() && !viewHide().pins && !viewHide().route) { $('refInput').value = ''; $('refInput').click(); return; } // nothing loaded: load one
    refMenuOpen($('refMenu').hidden);
  });
  const setPart = (key, k, v) => { S[key] = { ...(S[key] || {}), [S.project]: { ...((S[key] || {})[S.project] || {}), [k]: v } }; persist(); };
  $('rmRef').addEventListener('click', () => { S.refHidden = { ...(S.refHidden || {}), [S.project]: !(S.refHidden || {})[S.project] }; persist(); drawRef(false); drawPinRef(); renderRefInfo(); });
  $('rmRefPins').addEventListener('click', () => { setPart('refParts', 'pins', !refParts().pins); drawRef(false); drawPinRef(); renderRefBtn(); });
  $('rmRefLines').addEventListener('click', () => { setPart('refParts', 'lines', !refParts().lines); drawRef(false); drawPinRef(); renderRefBtn(); });
  $('rmPins').addEventListener('click', () => { setPart('viewHide', 'pins', !viewHide().pins); renderPoles(); renderRefBtn(); if (viewHide().pins) toast('This project’s pins are hidden: the map button shows a red dot until you show them again', 3500); });
  $('rmRoute').addEventListener('click', () => { setPart('viewHide', 'route', !viewHide().route); renderPoles(); renderRefBtn(); });
  $('rmLoad').addEventListener('click', () => { refMenuOpen(false); $('refInput').value = ''; $('refInput').click(); });
  $('rmClose').addEventListener('click', () => refMenuOpen(false));
  map.on('click movestart', () => { if (!$('refMenu').hidden) refMenuOpen(false); });
  $('refLoad').addEventListener('click', () => { $('refInput').value = ''; $('refInput').click(); });
  $('refInput').addEventListener('change', (e) => guard(async () => { const f = e.target.files[0]; if (f) await loadRefFile(f); }, 'Reference not loaded'));
  $('refToggle').addEventListener('click', () => { S.refHidden = { ...(S.refHidden || {}), [S.project]: !(S.refHidden || {})[S.project] }; persist(); drawRef(false); renderRefInfo(); });
  $('refRemove').addEventListener('click', () => guard(async () => {
    const info = refInfo(); if (!info) return;
    await dbDel('packs', refKey(info.id)).catch(() => {});
    const r = { ...(S.refs || {}) }; delete r[S.project]; S.refs = r; persist(); refGeo = null; refFor = null;
    drawRef(false); renderRefInfo(); toast('Reference removed');
  }, 'Reference not removed'));
  /* (beta 7.24, houses and reference) The owner (beta 7.22): "also add a way wherein portions of kmz reference (pin, polygon, lines be selectable as needed
     to be part if the plan)." The reference KMZ (above) stays a guide on the map; what the user picks of it (the map's KMZ button › On the plan…: each pin,
     line or area one by one, a folder at once, or all; Find by name) is drawn on the plan with its name (dxftpl.js: layer PLAN REFERENCE). The picks are
     kept with the project (pmeta().refPick: { ref: the reference's name and time, all: true | k: ['f:<folder>', 'p<i>', 'l<i>', 'a<i>'] }, a folder whose
     every item is picked as its folder, every folder as all), so they go with the project to the team; a reference replaced: none picked (its items are
     others). None picked: the plan as before. */
  const refPickRef = (info) => (info ? `${String(info.name || '').slice(0, 120)}|${info.at}` : ''); // ((beta 7.57, C12) the name as far as 120 characters, as it is kept where it travels)
  const refPickNorm = (r) => { const t = String(r || ''), i = t.lastIndexOf('|'); return i < 0 ? t : `${t.slice(0, i).slice(0, 120)}${t.slice(i)}`; }; // (a pick from an app before beta 7.57: the whole name)
  const refPickOf = (proj) => { const m = pmeta(proj).refPick, info = refInfo(proj); return m && info && refPickNorm(m.ref) === refPickRef(info) && (m.all || (Array.isArray(m.k) && m.k.length)) ? m : null; };
  /** the reference's items: { k: its key, kind: 'pin' | 'line' | 'area', g: the parsed item { n, f, c, … } } */
  const refItems = (geo) => (geo ? [...geo.points.map((g, i) => ({ k: `p${i}`, kind: 'pin', g })), ...geo.lines.map((g, i) => ({ k: `l${i}`, kind: 'line', g })), ...geo.polys.map((g, i) => ({ k: `a${i}`, kind: 'area', g }))] : []);
  /** is an item picked (pick: refPickOf's)? */
  const refPickTest = (pick) => { if (!pick) return () => false; if (pick.all) return () => true; const K = new Set(pick.k || []); return (it) => K.has(it.k) || K.has(`f:${it.g.f || ''}`); };
  /** the picks kept for a set of picked keys: a folder whose every item is picked as its folder; every one: all; none: null */
  function refPickPack(items, keys) {
    if (!keys.size) return null;
    const byF = new Map(); for (const it of items) { const f = it.g.f || ''; (byF.get(f) || byF.set(f, []).get(f)).push(it); }
    const k = []; let every = true;
    for (const [f, L] of byF) { if (L.every((it) => keys.has(it.k))) k.push(`f:${f}`); else { every = false; for (const it of L) if (keys.has(it.k)) k.push(it.k); } }
    return every ? { all: true } : { k };
  }
  function refPickSet(proj, items, keys) {
    const info = refInfo(proj), P = refPickPack(items, keys), m = { ...pmeta(proj) };
    if (P && info) m.refPick = { ref: refPickRef(info), ...P }; else delete m.refPick;
    S.meta = S.meta || {}; S.meta[proj] = m; persist(); LOG.info('ref.pick', { n: keys.size, all: !!(P && P.all) });
  }
  /** The plan's reference items (planJob: job.refs): [{ kind, name, pts: [[E, N], …] }] in the plan's zone (U: a point { lat, lon } → [E, N]); none picked: null.
      (beta 7.24, houses and reference) a pin with its colour (col '#rrggbb') and, when the KMZ carried its icon's image, the icon (icon: { file, px, py }:
      REF_ICON_<n>.png beside the DXF, as a photo's picture; out.files: those files for the export, out.icons: file → its picture); an area with its holes (h). */
  const refIconFile = new Map(), refIconIm = new Map(); // (beta 7.24, houses and reference) REF_ICON_<n>.png → its picture { type, b64 } (the Drawing draws it where the plan puts it), and as an image read
  /** a reference pin's icon for the Drawing: its image once read (the Drawing drawn again then); null until then */
  function refIconBm(file) {
    const x = refIconFile.get(file); if (!x) return null;
    let im = refIconIm.get(file); if (!im || im.b64 !== x.b64) { im = new Image(); im.b64 = x.b64; im.onload = () => { try { if (drw && !$('drawing').hidden) drawDrawing(); } catch (e) { /* not shown */ } }; im.src = `data:${x.type || 'image/png'};base64,${x.b64}`; refIconIm.set(file, im); }
    return im.complete && im.naturalWidth ? im : null;
  }
  async function refPlanItems(proj, U) {
    const pick = refPickOf(proj); if (!pick) return null;
    const geo = await refGeoFor(proj); if (!geo) return null;
    const IC = geo.icons || {}, fileOf = new Map(), files = [], conv = (c) => c.map(([la, lo]) => U({ lat: la, lon: lo }));
    const t = refPickTest(pick), out = refItems(geo).filter(t).map((it) => {
      const o = { kind: it.kind, name: it.g.n || '', pts: conv(it.kind === 'pin' ? [it.g.c] : it.g.c), k: it.k }; // ((beta 7.26, grid and reference items) k: its key, the Drawing's id of it (refpin:p3, refline:l0, refarea:a2; its name reftx:<k>))
      if (it.kind === 'pin') { if (it.g.col) o.col = it.g.col; const im = it.g.ic && IC[it.g.ic]; if (im) { if (!fileOf.has(it.g.ic)) { const file = `REF_ICON_${fileOf.size + 1}.png`; fileOf.set(it.g.ic, file); files.push({ name: file, data: b64ToBytes(im.b64) }); refIconFile.set(file, im); } o.icon = { file: fileOf.get(it.g.ic), px: im.w, py: im.h }; } }
      if (it.kind === 'area' && Array.isArray(it.g.h) && it.g.h.length) o.h = it.g.h.map(conv);
      return o;
    });
    if (!out.length) return null;
    Object.defineProperty(out, 'files', { value: files }); return out; // (not a part of the job: the export writes them)
  }
  /** The picked items on the map: drawn over the reference, solid and thicker (the reference itself dashed). */
  function refPickDraw(group, geo, renderer, pane) {
    const t = refPickTest(refPickOf(S.project)); if (!geo) return;
    const o = { renderer, pane, interactive: false, color: '#e8590c', opacity: 0.9 };
    for (const it of refItems(geo)) { if (!t(it)) continue; if (it.kind === 'pin') L.circleMarker(it.g.c, { ...o, radius: 8, weight: 3, fill: false }).addTo(group); else (it.kind === 'area' ? L.polygon : L.polyline)(it.g.c, { ...o, weight: 5, fill: false }).addTo(group); }
  }
  /* the sheet: the reference's folders, each with its items (shown when opened, 300 at most; Find shows the matches of every folder). (beta 7.24, houses and
     reference) Show: All, Pins, Lines, Areas (each with its count): the folders, Find, All and None then for that kind only (e.g. every pin of a folder) */
  const RP = { items: [], open: new Set(), find: '', kind: '' };
  const REF_KIND = { pin: ['pin', 'pins', 'Pins'], line: ['line', 'lines', 'Lines'], area: ['area', 'areas', 'Areas'] };
  const rpShown = (it) => !RP.kind || it.kind === RP.kind;
  const refKindIcon = { pin: '●', line: '―', area: '▢' };
  function refPickCounts(items, t) { const n = { pin: 0, line: 0, area: 0 }; let all = 0; for (const it of items) if (t(it)) { n[it.kind]++; all++; } return { ...n, all }; }
  function renderRefPick() {
    const info = refInfo(), items = RP.items, t = refPickTest(refPickOf(S.project)), N = refPickCounts(items, t), list = $('rpList');
    $('rpSub').textContent = info ? `${info.name}: ${N.all ? `${N.all} of ${items.length} picked for the plan (${[N.pin && `${N.pin} pin${N.pin === 1 ? '' : 's'}`, N.line && `${N.line} line${N.line === 1 ? '' : 's'}`, N.area && `${N.area} area${N.area === 1 ? '' : 's'}`].filter(Boolean).join(', ')})` : `none of its ${items.length} pins, lines and areas picked: the plan as before`}.` : 'No reference KMZ loaded.';
    const VI = items.filter(rpShown), nV = VI.filter(t).length, K0 = RP.kind ? REF_KIND[RP.kind][1] : ''; // ((beta 7.24) the kind shown)
    $('rpAll').setAttribute('aria-pressed', String(!!VI.length && nV === VI.length)); $('rpNone').setAttribute('aria-pressed', String(!nV));
    $('rpAll').textContent = K0 ? `All ${K0}` : 'All'; $('rpNone').textContent = K0 ? `No ${K0}` : 'None';
    { const box = $('rpKinds'), tot = { pin: 0, line: 0, area: 0 }; items.forEach((it) => { tot[it.kind]++; }); box.textContent = '';
      for (const [k, lb] of [['', 'All'], ['pin', 'Pins'], ['line', 'Lines'], ['area', 'Areas']]) { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip small'; b.dataset.k = k; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(RP.kind === k));
        const n0 = k ? tot[k] : items.length, np = k ? N[k] : N.all; b.textContent = `${lb} ${np ? `${np}/` : ''}${n0}`; b.title = `${lb}: ${n0}${np ? `, ${np} picked` : ''}`; b.disabled = !!k && !n0; box.appendChild(b); } }
    list.textContent = '';
    const row = (it) => { const l = document.createElement('label'); l.className = 'rpi'; const c = document.createElement('input'); c.type = 'checkbox'; c.dataset.k = it.k; c.checked = t(it); const i = document.createElement('span'); i.className = `rpk ${it.kind}`; i.textContent = refKindIcon[it.kind]; i.title = it.kind; const n = document.createElement('span'); n.className = 'rpn'; n.textContent = it.g.n || `(${it.kind} without a name)`; l.append(c, i, n); return l; };
    const q = RP.find.trim().toLowerCase();
    if (q) {
      const hits = VI.filter((it) => String(it.g.n || '').toLowerCase().includes(q) || String(it.g.f || '').toLowerCase().includes(q)), box = document.createElement('div'); box.className = 'rpitems';
      hits.slice(0, 300).forEach((it) => box.appendChild(row(it))); list.appendChild(box);
      const p = document.createElement('p'); p.className = 'hint'; p.textContent = hits.length ? (hits.length > 300 ? `${hits.length} found: the first 300 shown.` : `${hits.length} found.`) : 'None found.'; list.appendChild(p); return;
    }
    const byF = new Map(); for (const it of VI) { const f = it.g.f || ''; (byF.get(f) || byF.set(f, []).get(f)).push(it); }
    if (!byF.size) { const p = document.createElement('p'); p.className = 'hint'; p.textContent = K0 ? `No ${K0} in this KMZ.` : 'Nothing in this KMZ.'; list.appendChild(p); }
    for (const [f, L] of [...byF].sort(([a], [b]) => (a === '') - (b === '') || a.localeCompare(b))) { // (the folders by name; the items in no folder last)
      const d = document.createElement('details'); d.className = 'rpf'; d.dataset.f = f; d.open = RP.open.has(f) || byF.size === 1;
      const sm = document.createElement('summary'), c = document.createElement('input'), n = L.filter(t).length; c.type = 'checkbox'; c.dataset.f = f; c.checked = n === L.length; c.indeterminate = n > 0 && n < L.length; c.setAttribute('aria-label', `All of ${f || 'the items outside folders'}`);
      const b = document.createElement('b'); b.textContent = f || '(not in a folder)'; const s2 = document.createElement('small'); s2.textContent = `${n} of ${L.length}`; sm.append(c, b, s2); d.appendChild(sm);
      const fill = () => { if (d.querySelector('.rpitems')) return; const box = document.createElement('div'); box.className = 'rpitems'; L.slice(0, 300).forEach((it) => box.appendChild(row(it))); if (L.length > 300) { const p = document.createElement('p'); p.className = 'hint'; p.textContent = `${L.length - 300} more: use Find, or pick the folder.`; box.appendChild(p); } d.appendChild(box); };
      if (d.open) fill();
      d.addEventListener('toggle', () => { if (d.open) { RP.open.add(f); fill(); } else RP.open.delete(f); });
      list.appendChild(d);
    }
  }
  async function openRefPick() {
    const info = refInfo(); if (!info) { toast('Load a reference KMZ first'); return; }
    const geo = await refGeoFor(S.project); if (!geo) { toast(`The reference KMZ is not on this ${DEV}: load it again`, 5000); return; }
    RP.items = refItems(geo); RP.open = new Set(); RP.find = ''; RP.kind = ''; $('rpFind').value = '';
    refMenuOpen(false); renderRefPick(); $('rpTake').hidden = !isOdn() || !geo.polys.length; openSheet('refPick');
  }
  /** a change of the picks: every picked key now, one changed (on: picked) */
  function refPickChange(fn) {
    const items = RP.items, t = refPickTest(refPickOf(S.project)), keys = new Set(items.filter(t).map((it) => it.k)); fn(keys);
    refPickSet(S.project, items, keys); renderRefPick(); drawRef(false); renderRefBtn();
  }
  $('rmPick').addEventListener('click', () => guard(openRefPick, 'Reference not opened'));
  $('rpTake').addEventListener('click', () => guard(async () => { await closeSheet(); odnOpen(); await arTake(); }, 'Not taken')); // ((beta 7.72, ODN) its clusters and NAP boundaries)
  $('rpFind').addEventListener('input', () => { RP.find = $('rpFind').value; renderRefPick(); });
  $('rpAll').addEventListener('click', () => refPickChange((K) => RP.items.filter(rpShown).forEach((it) => K.add(it.k)))); // ((beta 7.24) of the kind shown)
  $('rpNone').addEventListener('click', () => refPickChange((K) => RP.items.filter(rpShown).forEach((it) => K.delete(it.k))));
  $('rpKinds').addEventListener('click', (e) => { const b = e.target.closest('button[data-k]'); if (!b || b.disabled) return; RP.kind = b.dataset.k; renderRefPick(); }); // (beta 7.24, houses and reference)
  $('rpDone').addEventListener('click', () => closeSheet());
  $('rpList').addEventListener('click', (e) => { if (e.target.matches('summary input[type=checkbox]')) e.stopPropagation(); }, true); // (a folder's box picks its folder; it does not open or close it)
  $('rpList').addEventListener('change', (e) => {
    const c = e.target; if (!c.matches('input[type=checkbox]')) return;
    if (c.dataset.k) refPickChange((K) => { if (c.checked) K.add(c.dataset.k); else K.delete(c.dataset.k); });
    else if (c.dataset.f != null) refPickChange((K) => RP.items.filter((it) => rpShown(it) && (it.g.f || '') === c.dataset.f).forEach((it) => { if (c.checked) K.add(it.k); else K.delete(it.k); })); // ((beta 7.24) its items of the kind shown)
  });
