  /** v2.37: the vicinity picture in grey and darker outside the PROJECT AREA circle (the circle's inside as it is, a soft edge), so the
      route stands out among the houses; the same in AutoCAD and in any PDF converter. vc: [E, N, radius] in UTM metres. */
  async function vicFocus(v, cE, cN, size, vc) {
    try {
      const im = await loadImage(new Blob([v.jpg], { type: 'image/jpeg' })), W = v.px, H = v.py, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      const g = cv.getContext('2d'); g.drawImage(im, 0, 0, W, H); if (im.close) im.close();
      const kx = W / size, ky = H / size, cx = (vc[0] - (cE - size / 2)) * kx, cy = (cN + size / 2 - vc[1]) * ky, r = vc[2] * kx, edge = Math.max(2, r * 0.03);
      const D = g.getImageData(0, 0, W, H), a = D.data;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const d = Math.hypot(x - cx, y - cy) - r; if (d <= -edge) continue;
        const t = Math.min(1, (d + edge) / (2 * edge)), i = (y * W + x) * 4, grey = 0.3 * a[i] + 0.59 * a[i + 1] + 0.11 * a[i + 2];
        for (let c = 0; c < 3; c++) a[i + c] = Math.round(a[i + c] * (1 - t) + grey * 0.55 * t);
      }
      g.putImageData(D, 0, 0);
      const jpg = new Uint8Array(await (await toBlob(cv, 0.86)).arrayBuffer());
      return { ...v, jpg };
    } catch (e) { LOG.warn('plan.vicFocus', errInfo(e)); return v; }
  }

  /* ---- beta 3.5: the Photo report (RTA-like) ---- */
  /** Where each pole is, in words: the nearest named road (within 60 m) of the road pack, its barangay and city / municipality. */
  async function poleLocations(list, keepBusy, quiet) { // (beta 6.4: keepBusy: the busy screen of the export stays) ((beta 7.16, Fixes) quiet: no busy screen at all, for the Drawing's preview)
    const out = new Map(); if (!list.length) return out;
    const la = list.map((p) => p.lat), lo = list.map((p) => p.lon), pad = 0.002, bb = [Math.min(...la) - pad, Math.min(...lo) - pad, Math.max(...la) + pad, Math.max(...lo) + pad];
    let A = null, R = null;
    try { A = await adminFromRoadPacks(list.map((p) => ({ lat: p.lat, lon: p.lon }))); } catch (e) { LOG.warn('report.admin', errInfo(e)); }
    try { R = await roadsFromRoadPacks(bb, undefined, !!quiet); } catch (e) { LOG.warn('report.roads', errInfo(e)); }
    if (!keepBusy && !quiet) busy(false);
    const roads = ((R && R.roads) || []).filter((r) => r.name);
    const dSeg = (p, a, b) => { const k = Math.cos(p.lat * Math.PI / 180) * 111320, ax = (a[1] - p.lon) * k, ay = (a[0] - p.lat) * 110540, bx = (b[1] - p.lon) * k, by = (b[0] - p.lat) * 110540, dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
      const t = L2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L2)) : 0; return Math.hypot(ax + t * dx, ay + t * dy); };
    list.forEach((p, i) => {
      const h = A && A.hits ? A.hits[i] : null; let best = '', bd = 60;
      for (const r of roads) for (let j = 1; j < r.coords.length; j++) { const d = dSeg(p, r.coords[j - 1], r.coords[j]); if (d < bd) { bd = d; best = r.name; } }
      const parts = [best, h && h.brgy ? `Brgy. ${h.brgy}` : '', h && h.muni].filter(Boolean);
      if (parts.length) out.set(p.id, parts.join(', '));
    });
    return out;
  }
  // v2.43.1 (beta 3.6): each choice of the Photo report's card is kept as it is made, so the card shows it again when the export screen
  // comes back (after a result) instead of the options of the last report
  ['prPer', 'prNum', 'prBy', 'prLoc'].forEach((id) => $(id).addEventListener('change', () => { S.prOpt = { per: $('prPer').value, num: $('prNum').value, by: $('prBy').value, loc: $('prLoc').value }; persist(); }));
  $('doPhotoReport').addEventListener('click', () => xguard(async () => {
    const pts = needPoints(); if (!pts) return;
    const poles = pts.filter((p) => elemOf(p) === 'Pole');
    if (!poles.length) { toast('No poles in this project yet'); return; }
    S.prOpt = { per: $('prPer').value, num: $('prNum').value, by: $('prBy').value, loc: $('prLoc').value }; persist();
    const o = S.prOpt, NUM = o.num === 'plan' ? poleNums(projPoints(), routeModel()) : new Map();
    const ord = poles.slice().sort((a, b) => { const na = +NUM.get(a.id) || 1e9, nb = +NUM.get(b.id) || 1e9; return na - nb || String(a.created).localeCompare(String(b.created)); });
    const locs = o.loc === 'pack' ? await poleLocations(ord) : new Map();
    const ownerOf = (r) => { const b = r.boq || {}; return b.owner ? `${b.owner}${b.ownerName ? ` (${b.ownerName})` : ''}` : ''; };
    const items = [];
    for (let i = 0; i < ord.length; i++) {
      const r = ord[i]; busy(`Preparing photos ${i + 1} / ${ord.length}`, i / ord.length);
      const photos = [];
      for (const p of phOf(r, 'report').slice(0, 12)) { /* beta 5.0: all of them, up to 12 (a tower, OLT or ODC has up to 10) */ const jpeg = await pdfJpeg(p.pid, 1100, null, null, 0.82).catch(() => null); if (jpeg) photos.push({ jpeg, label: p.label === 'Photo' ? 'Overview' : p.label || '' }); }
      const ll = `${r.lat.toFixed(6)}, ${r.lon.toFixed(6)}`;
      items.push({ owner: ownerOf(r), no: o.num === 'plan' ? String(NUM.get(r.id) || '') : String(i + 1), id: r.poleId || '(no ID)', location: locs.get(r.id) || ll, type: [r.poleType, ownerOf(r)].filter(Boolean).join(' · '), coords: ll, date: shortTime(r.takenAt || r.created),
        note: [svStatusLabel(r.status), boqText(r), r.remarks].filter(Boolean).join(' · ').slice(0, 200), photos });
    }
    busy('Building PDF…');
    const groups = o.by === 'owner' ? [...new Set(items.map((x) => x.owner || 'No owner set'))].map((g) => ({ g, items: items.filter((x) => (x.owner || 'No owner set') === g) })) : [{ g: '', items }];
    const R = window.PoleReports, logos = await formLogos(), files = [], site = pmeta().site || '', SD = siteDetailsOf(); // beta 6.0: the project's details on top
    const detLine = SD.known ? [['Project Name', SD.proj], ['PLA ID', SD.pla], ['Serial No.', SD.serial], ['Site name', SD.site]].filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join(' · ') : '';
    for (const G of groups) {
      const cnt = `${G.g ? `Owner: ${G.g} · ` : ''}${G.items.length} pole${G.items.length === 1 ? '' : 's'}`;
      const pdf = R.photoReportPdf({ title: 'PHOTO REPORT', sub: detLine || `${S.project}${site ? ` · ${site}` : ''}${G.g ? ` · Owner: ${G.g}` : ''} · ${G.items.length} pole${G.items.length === 1 ? '' : 's'}`, sub2: detLine ? cnt : '', perPage: +o.per === 1 ? 1 : 2,
        items: G.items, footer: `${S.project} · photo report${G.g ? ` · ${G.g}` : ''}`, footer2: exporterLine(), logos });
      files.push({ name: `${fileBase()}_photo_report${G.g ? `_${C.safeName(G.g)}` : ''}.pdf`, blob: new Blob(pdf.output({ title: `${S.project} photo report${G.g ? ` ${G.g}` : ''}` }), { type: 'application/pdf' }) });
    }
    busy(false);
    LOG.info('photoreport.pdf', { poles: items.length, files: files.length, photos: items.reduce((n, x) => n + x.photos.length, 0), loc: o.loc, by: o.by });
    if (files.length === 1) { offerResult(files[0].blob, files[0].name); return; }
    const parts = []; for (const f of files) parts.push({ name: f.name, data: new Uint8Array(await f.blob.arrayBuffer()) });
    offerResult(new Blob(C.makeZipParts(parts), { type: 'application/zip' }), `${fileBase()}_photo_reports.zip`);
  }, 'Photo report not made'));
  $('doCsv').addEventListener('click', () => xguard(async () => {
    await cloGate('csv'); // ((beta 7.59) Automatic closures
    if (!(await cefOdfGate('csv'))) return; // ((beta 7.61, D) an ODF record that still differs from its CEF plan
    const pts = needPoints(); if (!pts) return;
    const names = photoNames(pts, new Set(await dbKeys('photos'))); // v2.42.4: as the Photos export names them (and none for a record without a photo)
    const NUM = poleNums(projPoints(), routeModel()); // v2.42.18: the pole numbers of the DXF (RTA)
    const fb = boqFilled(pts), rows = pts.map((p) => ({ ...p, no: NUM.get(p.id) || '', photoName: names[p.id] ? names[p.id] + '.jpg' : '', detailsText: detailsText(p.details), boq: fb(p) || {}, ...(isJn(p) ? { attIds: jnAtt(p).map((q) => q.poleId || '(no ID)').join('; ') } : {}) })); // v2.40: with the clamp types (beta 6.9: a pull-off's or cross-over's poles)
    offerResult(new Blob([C.buildCsv(rows, S.zone, exporterLine())], { type: 'text/csv' }), fileBase() + '.csv');
  }));

  /* ---- v2.29: the region of a project for the BOQ (e.g. "Region 12"), suggested from the GPS and confirmed by the user ----
     APPROXIMATE: the nearest of the places below (provincial capitals and some large towns, about 1 km precise). Near a
     regional border it can be wrong, so the user checks it in Project details. */
  const PH_REGIONS = [['NCR', 'NCR', 'National Capital Region'], ['CAR', 'CAR', 'Cordillera Administrative Region'], ['R1', 'Region 1', 'Ilocos Region'], ['R2', 'Region 2', 'Cagayan Valley'],
    ['R3', 'Region 3', 'Central Luzon'], ['R4A', 'Region 4-A', 'CALABARZON'], ['R4B', 'Region 4-B', 'MIMAROPA'], ['R5', 'Region 5', 'Bicol Region'], ['R6', 'Region 6', 'Western Visayas'],
    ['NIR', 'NIR', 'Negros Island Region'], ['R7', 'Region 7', 'Central Visayas'], ['R8', 'Region 8', 'Eastern Visayas'], ['R9', 'Region 9', 'Zamboanga Peninsula'],
    ['R10', 'Region 10', 'Northern Mindanao'], ['R11', 'Region 11', 'Davao Region'], ['R12', 'Region 12', 'SOCCSKSARGEN'], ['R13', 'Region 13', 'Caraga'], ['BARMM', 'BARMM', 'Bangsamoro (BARMM)']];
  const REGION_BY = Object.fromEntries(PH_REGIONS.map((r) => [r[0], r]));
  const regionLabel = (k) => (REGION_BY[k] ? `${REGION_BY[k][1]} · ${REGION_BY[k][2]}` : '');
  const PH_PLACES = [ // [lat, lon, region]
    [14.5995, 120.9842, 'NCR'], [14.676, 121.0437, 'NCR'], [14.5547, 121.0244, 'NCR'], [14.6507, 120.9667, 'NCR'], [14.5764, 121.0851, 'NCR'], [14.5176, 121.0509, 'NCR'], [14.4793, 121.0198, 'NCR'], [14.4081, 121.0415, 'NCR'], [14.7011, 120.983, 'NCR'], [14.6507, 121.1029, 'NCR'],
    [17.5966, 120.6179, 'CAR'], [18.0236, 121.1836, 'CAR'], [16.4555, 120.587, 'CAR'], [16.4023, 120.596, 'CAR'], [16.7957, 121.125, 'CAR'], [17.4189, 121.4443, 'CAR'], [17.0896, 120.9779, 'CAR'],
    [18.1977, 120.5936, 'R1'], [17.5747, 120.3869, 'R1'], [16.6159, 120.3166, 'R1'], [16.0218, 120.2319, 'R1'], [16.0433, 120.3333, 'R1'], [15.9761, 120.5711, 'R1'],
    [20.4487, 121.9702, 'R2'], [17.6132, 121.727, 'R2'], [18.3567, 121.6402, 'R2'], [17.1489, 121.8893, 'R2'], [16.688, 121.5487, 'R2'], [16.484, 121.1456, 'R2'], [16.51, 121.522, 'R2'],
    [15.7593, 121.5621, 'R3'], [14.676, 120.5363, 'R3'], [14.8443, 120.8114, 'R3'], [15.5422, 121.0828, 'R3'], [15.4865, 120.9667, 'R3'], [15.0286, 120.6898, 'R3'], [15.145, 120.5887, 'R3'], [15.4802, 120.5979, 'R3'], [15.3276, 119.9783, 'R3'], [14.8292, 120.2828, 'R3'],
    [13.7565, 121.0583, 'R4A'], [14.4297, 120.9367, 'R4A'], [14.2833, 120.8667, 'R4A'], [14.2814, 121.4161, 'R4A'], [14.2117, 121.1653, 'R4A'], [13.9373, 121.617, 'R4A'], [14.5864, 121.176, 'R4A'], [14.74, 121.65, 'R4A'], [13.92, 122.1, 'R4A'], [13.59, 122.33, 'R4A'],
    [13.4467, 121.8406, 'R4B'], [13.2233, 120.596, 'R4B'], [12.3527, 121.0676, 'R4B'], [13.4115, 121.18, 'R4B'], [9.7392, 118.7353, 'R4B'], [12.001, 120.2043, 'R4B'], [11.1784, 119.39, 'R4B'], [8.78, 117.83, 'R4B'], [12.577, 122.2691, 'R4B'],
    [13.1391, 123.7438, 'R5'], [14.1122, 122.9553, 'R5'], [13.5833, 123.3, 'R5'], [13.6218, 123.1948, 'R5'], [13.581, 124.2304, 'R5'], [12.37, 123.62, 'R5'], [12.9742, 124.005, 'R5'],
    [11.7061, 122.364, 'R6'], [10.7445, 121.9408, 'R6'], [11.5853, 122.7511, 'R6'], [10.6599, 122.5964, 'R6'], [10.7202, 122.5621, 'R6'],
    [10.6765, 122.9509, 'NIR'], [9.9833, 122.8167, 'NIR'], [10.48, 123.42, 'NIR'], [9.3068, 123.3054, 'NIR'], [9.36, 122.8, 'NIR'], [10.12, 123.27, 'NIR'], [9.214, 123.515, 'NIR'],
    [9.65, 123.85, 'R7'], [10.06, 124.47, 'R7'], [10.3157, 123.8854, 'R7'], [11.0517, 124.0055, 'R7'], [10.11, 123.64, 'R7'],
    [11.561, 124.396, 'R8'], [11.6081, 125.4319, 'R8'], [11.2433, 125.004, 'R8'], [11.0064, 124.6075, 'R8'], [12.499, 124.638, 'R8'], [11.7753, 124.8862, 'R8'], [10.1335, 124.8447, 'R8'],
    [8.5872, 123.3409, 'R9'], [8.24, 122.99, 'R9'], [7.87, 122.67, 'R9'], [7.8257, 123.437, 'R9'], [7.7844, 122.5864, 'R9'], [6.9214, 122.079, 'R9'], [6.7013, 121.9707, 'R9'],
    [8.1575, 125.1278, 'R10'], [7.9062, 125.0942, 'R10'], [9.2504, 124.7156, 'R10'], [8.05, 123.7833, 'R10'], [8.228, 124.2452, 'R10'], [8.4858, 123.8044, 'R10'], [8.1481, 123.8405, 'R10'], [8.4542, 124.6319, 'R10'], [8.8237, 125.1013, 'R10'],
    [7.6078, 125.9664, 'R11'], [7.4478, 125.8078, 'R11'], [6.7497, 125.3572, 'R11'], [6.4038, 125.6132, 'R11'], [6.9551, 126.2166, 'R11'], [7.57, 126.56, 'R11'], [7.1907, 125.4553, 'R11'],
    [7.0083, 125.0894, 'R12'], [7.1063, 124.8291, 'R12'], [7.1906, 124.5306, 'R12'], [6.1023, 125.2903, 'R12'], [5.82, 125.2, 'R12'], [5.99, 124.62, 'R12'], [6.5031, 124.8469, 'R12'], [6.1164, 125.1716, 'R12'], [6.37, 124.75, 'R12'], [6.6295, 124.605, 'R12'], [6.6925, 124.6763, 'R12'], [6.55, 124.05, 'R12'],
    [9.1236, 125.5345, 'R13'], [8.9475, 125.5406, 'R13'], [8.6057, 125.9153, 'R13'], [8.71, 125.75, 'R13'], [10.0089, 125.57, 'R13'], [9.784, 125.4888, 'R13'], [9.0783, 126.1986, 'R13'], [8.2153, 126.3218, 'R13'],
    [6.65, 122.1333, 'BARMM'], [8.0034, 124.2839, 'BARMM'], [7.59, 124.07, 'BARMM'], [7.1667, 124.2667, 'BARMM'], [6.7144, 124.7867, 'BARMM'], [7.2236, 124.2464, 'BARMM'], [6.0522, 121.0022, 'BARMM'], [5.0291, 119.7731, 'BARMM'],
  ];
  /** The region of a position: the nearest place of the list (approximate near a border). */
  function regionAt(lat, lon) {
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < 4 || lat > 21.5 || lon < 116 || lon > 127.5) return '';
    let best = '', bd = Infinity; const k = Math.cos(lat * Math.PI / 180);
    for (const [a, b, r] of PH_PLACES) { const d = (a - lat) ** 2 + ((b - lon) * k) ** 2; if (d < bd) { bd = d; best = r; } }
    return best;
  }
  /** The region suggested for a project: from its first record, else the GPS now. */
  function regionSuggest(name) { const p = points.find((x) => x.project === (name || S.project)); return p ? regionAt(p.lat, p.lon) : fix ? regionAt(fix.lat, fix.lon) : ''; }
  /* v2.26: the BOQ / BOM sizes of a project, counted by item and size (a sheet of its own; also in the route table) */
  /* v2.26.1: the BOQ of an As-Plan (what the plan needs) or of an As-Built (what was built, against the As-Plan when its KMZ is the
     project's reference). One table for the BOQ Excel, the Route and spans Excel and the Completion report. */
  const boqStNorm = (st) => (st === 'Proposed' || st === 'New' ? 'New' : st || '');
  function boqGroups(pts, fill) {
    const groups = new Map(), missing = { pole: 0, ODF: 0, closure: 0 }, fb = fill || ((p) => p.boq), L0 = pts.some(isJn) ? effLinks() : null;
    const GOWN = gndOwn(); // ((stage 36, item 135) the Grounding row: an As-Plan's (an As-Built's BOQ as before)
    const TK = fill && pts.length ? cefTakes(pts[0].project) : null, cefEnt = (p) => !!(TK && TK.ent && TK.ent.has(String(p.id))); // ((beta 7.61, E) what the sites' CEF plans take over; (beta 7.63, G3-2) their entrances: the CEF plan's riser loop in place of the route's
    const add = (item, size, forWhat, id, n) => { const k = [item, size, forWhat].join('|'), g = groups.get(k) || { item, size, forWhat, qty: 0, ids: [] }; g.qty += n || 1; if (id) g.ids.push(id); groups.set(k, g); }; // (v2.42.18: n each)
    /* (beta 7.72, ODN session 5) an ODN project's rows: each LCP 1x4, each NAP by its size, and its lines (a line for each port of a NAP's splitter: 16 or 8) */
    const sps = (k, n) => { const [p, slot] = k || []; if (p && !p.id) return n > 8 ? (slot === 2 ? p.nap2Sp : p.napSp) || 1 : 1; /* ((beta 7.77, data link 20) planned, from the reference KMZ: as the As-Plan had it (napSpOf), not as this As-Built has it now) */ return ODN.splitsOf(pmeta((p && p.project) || S.project), p ? `${p.id}:${slot}` : '', n); }; // ((beta 7.76.1) the splitters it is on: two 1:8s or one 1:16)
    const odn = isOdn(), inBox = (w, st) => (st === 'Existing' ? `${w}, existing` : w) /* (beta 7.78, the owner's gap 29) the splitter inside a box that stands there already: on its own row, nobody buys it; the plan's table (odn.js qty) counts the new ones */, napRow = (t, st, id, k) => { if (!odn) { add('NAP', t || 'NAP', st, id); return; } if (/LCP/.test(t)) { const z = t.replace(/^LCP /, ''); add('LCP', z, st, id); if (/^1x\d+$/.test(z)) add('Splitter', z.replace('x', ':'), inBox('LCP', st), id); return; } const n = ODN.ports(t || ODN.napType(pmeta())); /* (beta 7.77, the owner: a NAP box has 16 ports, with 1 × 1:16, 2 × 1:8, or 1 × 1:8 and 8 ports for a future upgrade; "how many 1:4 and how many 1:8 or 1:16") each NAP box by its splitters, and each splitter */ const ns = sps(k, n); add('NAP', /Double/.test(t) ? t : `16 ports (${ns} × 1:${n / ns}${n > 8 ? '' : ', 8 active'})`, st, id); add('Splitter', `1:${n / ns}`, inBox('NAP', st), id, ns); add('Lines', `NAP ${ns > 1 ? `${ns} × 1:${n / ns}` : odnNapSay(n)}, ${n} each`, st, '', n); };
    pts.forEach((p) => {
      const el = elemOf(p), b = p.boq || {}, id = p.poleId && !DREF_RE.test(p.poleId) ? p.poleId : p.rtaName || '', stn = boqStNorm(p.status); // ((beta 7.24, RTA strategy) a proposed pole of plan (b): PP_ and its pole's ID)
      if (el === 'Pole') {
        /* (beta 7.22, entrance post) a riser on a concrete service entrance post: not a new Globe pole; the post itself when proposed, the G.I. pipes on it when proposed
           (each pipe its length: as the riser's G.I. pipe and U-guard are counted in the CEF table; a post with built-in conduits has none of its own to count) */
        const pk = postOf(p), rdp = pk ? riserOk(p.riserDet) || {} : null;
        if (pk) { if (stn === 'New') add('Concrete service entrance post', pk === 'pipe' ? 'With G.I. pipe on its face' : 'With built-in entrance conduits', 'New', id);
          if (pk === 'pipe' && riserKindOf(rdp, p.status) === 'proposed') add('G.I. pipe on post', `\u00d8${rdp.pipeD || 50} mm, ${rdp.pipeL || 3} m each`, 'New', id, rdp.pipes || 1); }
        else if (b.height || b.cls) add('New Globe pole', [b.height, b.cls].filter(Boolean).join(' '), 'New', id);
        else if (ppDesigned(p) && p.status === 'Proposed') add('New Globe pole', 'Size not set', 'New', id); // ((beta 7.83, gap N9) a new pole of Auto design is ordered too; (beta 8.0) one of Link along the roads on every network type)
        const ownr = pk ? '' : b.owner || (stn !== 'New' && recPre(p) === 'GT' ? 'Globe' : ''); // v2.42.17: an existing GT pole is Globe's
        const fbp = fb(p) || {}, clampOn = b.clamp && !fbp.noClamp; // v2.42.18: no pole clamp on a 12C-only pole or a telco arm
        if (clampOn) add('Pole clamp', b.clamp, pk ? 'Entrance post' : ownr ? `${ownr} pole` : stn === 'New' || b.height ? 'New Globe pole' : 'Pole', id);
        // v2.40: each clamp type the pole needs, with its size (the record's types, else the ones the plan picks)
        if (clampOn) String(fbp.clampType || '').split(/\s*\+\s*/).filter(Boolean).forEach((t) => add('Pole clamp type', `${t} ${b.clamp}`, 'Pole', id));
        (fbp.hwItems || []).forEach(([it, n, sz]) => add(it, sz, 'Pole', id, n)); // v2.42.18: retractors, span clamps, J-hooks, suspension clamps
        if (!b.clamp && !b.height && !b.cls && !fbp.noClamp) missing.pole++;
        if (b.arm) add('New arm', b.arm, b.height || b.cls || stn === 'New' ? 'New Globe pole' : 'Pole', id); // v2.29
        if (b.guy) String(b.guy).split(' + ').filter(Boolean).forEach((x) => add('Guying', x, 'Pole', id));
        if (GOWN && groundYes(fbp)) add('Grounding', 'Rod and wire', 'Pole', id); // ((stage 36, item 135) marked Grounding, or the app's (Plan style › Automatic grounding))
        if (Array.isArray(fbp.mloopL)) fbp.mloopL.forEach((v) => add('Maintenance loop', `${v} m`, 'Pole', id)); // v2.42.20: one for each fiber there
        else if (loopYes(fbp) || loopOwnOf(p)) add('Maintenance loop', `${+fbp.mloopM || +b.mloopM || mloopLen()} m`, 'Pole', id); // v2.42.16: and the app's (As-Plan); v2.42.17: a pole's own (closure, dummy NAP, riser)
        // v2.41: the NAP and the hybrid closure on the pole (New unless set Existing)
        if (p.nap || p.napId) { if (b.napType === 'Dummy NAP') add('Dummy NAP', b.napSz || 'size not set', b.napSt || 'New', p.napId || id); else napRow(b.napType || '', b.napSt || 'New', p.napId || id, [p, 1]); }
        if (p.nap2 || p.nap2Id) { if (b.nap2Type === 'Dummy NAP') add('Dummy NAP', b.nap2Sz || 'size not set', b.nap2St || 'New', p.nap2Id || id); else napRow(b.nap2Type || '', b.nap2St || 'New', p.nap2Id || id, [p, 2]); } // v2.42: its second box
        if ((p.closure || p.closureId) && ODN.isDn(p)) add('Dummy NAP', b.clo || '12C', b.cloSt || 'New', p.closureId || id); /* (beta 7.83) */ else if (p.closure || p.closureId) { if (b.clo) add('Closure', b.clo, b.cloSt || 'New', p.closureId || id); else missing.closure++; }
      } else if (JN[el]) { // beta 6.9: one pull-off or cross-over assembly each, and its extended messenger with no cable on it (whole metres, as the plan writes lengths)
        add(`${JN[el].Name} assembly`, `${JN[el].n} poles`, stn || 'New', id); const mm = jnMsgM(p, L0); if (mm.m) add('Extended messenger', 'metres (no cable on it)', JN[el].Name, id, mm.m);
      } else if (el === 'ODF') { if (b.odf || b.conn) add('ODF', [b.odf, b.conn].filter(Boolean).join(' '), stn, id); else missing.ODF++; }
      else if (odn && el === 'NAP') { if (!/dummy/i.test(b.napType || '')) napRow(b.napType || '', stn || 'New', id, [p, 0]); }
      else if (el === 'Closure' || boxClo(p)) { if (b.clo) add('Closure', b.clo, el === 'Closure' ? stn : boqStNorm(b.cloSt) || stn, el === 'Closure' ? id : p.closureId || id); else missing.closure++; } // v2.42.17: a box's closure is new or existing of its own
      const fL = (fb(p) || {}).mloopL; // v2.42.20: a loop for each fiber there
      if (ENTRANCE_ELS.includes(el) && cefEnt(p)) { /* (beta 7.63, G3-2) the CEF plan's riser loop, below */ }
      else if (ENTRANCE_ELS.includes(el) && Array.isArray(fL)) fL.forEach((v) => add('Maintenance loop', `${v} m`, `${el} entrance`, id));
      else if (ENTRANCE_ELS.includes(el) && loopYes(fb(p) || {})) add('Maintenance loop', `${(fb(p) || {}).mloopM || mloopLen()} m`, `${el} entrance`, id); // v2.42.18
      if (UG_BOXES.has(el) && Array.isArray(fL)) fL.forEach((v) => add('Maintenance loop', `${v} m`, el, id));
      else if (UG_BOXES.has(el) && (fill ? (fb(p) || {}).mloopBox : true)) add('Maintenance loop', `${BOX_LOOP_M} m`, el, id); // v2.42.16: the loop each handhole, manhole and service box (on the route) has
    });
    if (odn && fill && pts.length) { // ((beta 7.72, ODN session 5) its new cables: the feeders', then the sub-feeders', metres by size with their loops (as the survey quantities count each), whole metres
      const nm = odnNames(pts[0].project).fid, by = new Map(fibers(pts[0].project).map((f) => [`FIBER_${f.n}`, f]));
      { const A = arList(pts[0].project), cq = ODN.clusterLines(A); A.forEach((a) => { const n = a.k === 'cluster' ? ODN.lineCount(a.name) : null; if (n) add('Lines', 'In clusters', `${cq.n} with a line count in the name`, a.name, n); }); } // (D15: the clusters' lines)
      surveyQty(pts).rows.forEach(([c, q]) => { const f = by.get(c); if (!f || !(q > 0)) return; const n = nm[fidOf(f)] || ''; add(/SUB-FEEDER/.test(n) ? 'Sub-feeder cable' : /FEEDER/.test(n) ? 'Feeder cable' : 'Other cable', `${(CAB[f.cab] || {}).cores || '?'}C`, 'metres, with its loops', n, Math.ceil(q)); });
    }
    if (fill) splBoqOf(pts).forEach((x) => add(x.item, x.size, x.forWhat, x.id, x.n)); // (stage 26) the splicing details' count: splices, terminations, patch cords (v2 work only)
    if (TK) TK.clos.forEach((c) => (c.size ? add('Closure', c.size, c.st, c.id) : missing.closure++));
    if (TK && TK.loops) TK.loops.forEach((l) => { if (l.len > 0) add('Maintenance loop', `${l.len} m`, `CEF riser, ${l.cable || 'cable'}`, l.site); }); // ((beta 7.63, G3-2) each site's CEF plan's loop at the riser, on its aerial cable, once // ((beta 7.61, E) a CEF plan's riser closure on a pole of its own (one on a survey pole: its record's, above)
    return { groups, missing };
  }
  const BOQ_ELEMS = (p) => ['Pole', 'ODF', 'Closure'].includes(elemOf(p)) || boxClo(p);
  /** Elements of one list with no element of the other list (same kind) by ID or within PLAN_NEAR_M. */
  function boqUnmatched(from, to) {
    return from.filter(BOQ_ELEMS).filter((a) => {
      const id = String(a.poleId || '').toUpperCase();
      return !to.some((b) => elemOf(b) === elemOf(a) && ((id && !PP_RE.test(id) && String(b.poleId || '').toUpperCase() === id) || haversine(a, b) <= PLAN_NEAR_M));
    });
  }
  /** (beta 7.76, data link 20) The rows a reference KMZ cannot have planned: the lines in clusters and the splicing's. */
  const BOQ_OWN = (g) => (g.item === 'Lines' && g.size === 'In clusters') || BOQ_SPL.includes(g.item), BOQ_SPL = ['Fiber splice', 'Fiber termination', 'Patch cord'];
  /* (beta 7.76.1, data links 20 and 40; the owner, 25 Dec 2026: "Kept from the start") An As-Built keeps those rows as its As-Plan had them the day it started, as its reference is of that
     day: meta.fromPlan.boq { at, spl: 1 with its splicing details kept, rows: [[item, size, for, quantity]] }. The As-Plan is only read. Where it says otherwise now, the note under the BOQ and the
     check before an export say it (asbNow); only the check's button renews them, together with the reference made at the start (asbRenew), and one Undo puts both back. */
  /** (beta 7.78, the owner's gap 28) The As-Plan an As-Built was started from, by its records first (each one's fromPlan is the As-Plan record's id, which a rename keeps): the project named in
      meta.fromPlan.name when it holds one of them; else the one As-Plan on this device that does; else that name as it is, to say which one is meant. It only reads ('' : none).
      (beta 7.79, the owner's gap 33) The name never finds one: asbHere: from is a project on this device that holds one of those records; without it nothing is compared or taken. asbHas: the same, and true with
      no record left to go by (doRename: the new name is written there too). */
  const asbIds = (name) => new Set(points.filter((p) => p.project === name && p.fromPlan).map((p) => String(p.fromPlan)));
  const asbHas = (name, from) => { const I = asbIds(name); return !I.size || points.some((p) => p.project === from && I.has(String(p.id))); };
  const asbHere = (name, from) => !!from && from !== name && allProjects().includes(from) && asbIds(name).size > 0 && asbHas(name, from);
  function asbFrom(name) {
    const kept = String((pmeta(name).fromPlan || {}).name || ''); if (!kept) return ''; const I = asbIds(name), H = new Set(); if (!I.size) return kept;
    points.forEach((p) => { if (p.project !== name && I.has(String(p.id))) H.add(p.project); }); if (H.has(kept)) return kept; const L = [...H].filter((n) => svPurpose(n) === 'As-plan' && allProjects().includes(n)); return L.length === 1 ? L[0] : kept;
  }
  const asbKept = (name) => { const b = (pmeta(name).fromPlan || {}).boq; return b && Array.isArray(b.rows) ? b : null; }, ASB_TAKE = 'Take the As-Plan as it is now';
  /** The As-Plan from's rows of BOQ_OWN as they are now, as kept (an error: its splicing could not be read). */
  async function asbFig(from, at) {
    await splBoqRead(from); await splCefNeed(from); const rows = asPlanIn(from, () => { const pts = projPoints(); return [...boqGroups(pts, boqFilled(pts)).groups.values()].filter(BOQ_OWN).map((g) => [g.item, g.size, g.forWhat, g.qty]); });
    if (splBoqMiss.has(from)) throw new Error(`the splicing of “${from}” could not be read`); return { at: at || new Date().toISOString(), spl: spliceOf2(from) ? 1 : 0, rows };
  }
  const asbOwnSay = (x) => (x.item === 'Lines' ? 'lines in clusters' : `${x.item.toLowerCase()}s`);
  /** The rows of a planned column: { key: { t: its words, n } }; ref: of a reference's records, else the kept ones. */
  function asbRows(name, L, ref) {
    const o = new Map(), put = (k, t, n) => { const x = o.get(k); if (x) x.n += n; else o.set(k, { t, n }); }; if (!ref) { L.forEach(([item, size, , n]) => put(`${item}|${size}`, asbOwnSay({ item }), n)); return o; }
    asPlanIn(name, () => [...boqGroups(L).groups.values()]).forEach((g) => { if (!BOQ_OWN(g) && !/^(Feeder|Sub-feeder|Other) cable$/.test(g.item)) put([g.item, g.size, g.forWhat].join('|'), `${g.item} ${g.size}${g.forWhat ? ` (${g.forWhat})` : ''}`, g.qty); }); return o;
  }
  /** What the As-Plan the As-Built name started from says otherwise now: { from, kept, hand: its reference was loaded by hand, own: the kinds of its own rows, D: [{ t, was, now }] (null: not known) }; null: no
      planned column, or that As-Plan is not on the device or cannot be read. Read once until one of the two changes. */
  const asbNowC = { k: '', v: null, p: null };
  function asbNow(name) {
    const F = pmeta(name).fromPlan || {}, from = asbFrom(name), info = refInfo(name); if (!asbHere(name, from) || svPurpose(name) !== 'As-built' || !boqOn(name) || !info) return null;
    const t = JSON.stringify([F.boq || 0, info, lookOf(from).v, pmeta(from), points.filter((p) => p.project === from)]); let h = 5381; for (let i = 0; i < t.length; i++) h = (h * 33 + t.charCodeAt(i)) | 0; const k = `${name}|${from}|${t.length}|${h}`; if (asbNowC.k === k) return asbNowC;
    const C = Object.assign(asbNowC, { k, v: undefined }); C.p = (async () => {
      let v = null; try { const was = planRecsOf(await refGeoFor(name)); if (was.length) {
        const K = asbKept(name), N = await asbFig(from), hand = !refAsp(name), D = [], cmp = (a, b) => new Set([...a.keys(), ...b.keys()]).forEach((q) => { const x = a.get(q), y = b.get(q), n0 = x ? x.n : 0, n1 = y ? y.n : 0; if (n0 !== n1) D.push({ t: (x || y).t, was: n0, now: n1 }); });
        if (!hand) { const a = asbRows(name, was, true), b = asbRows(name, planRecsOf(asbRefGeo(from)), true); if (![...a.keys()].some((q) => q.startsWith('Pole clamp type'))) [...b.keys()].forEach((q) => { if (q.startsWith('Pole clamp type')) b.delete(q); }); cmp(a, b); }
        const of = (X) => X.rows.filter((r) => X.spl || !BOQ_SPL.includes(r[0])), O = []; if (K) { const n = D.length; cmp(asbRows(name, of(K)), asbRows(name, of(N))); if (!K.spl !== !N.spl) D.slice(n).forEach((d) => { if (/^(fiber|patch)/.test(d.t)) d[K.spl ? 'now' : 'was'] = null; }); D.unshift(...D.splice(n)); }
        of(N).forEach((r) => { const s = asbOwnSay({ item: r[0] }); if (!O.includes(s)) O.push(s); }); v = { from, kept: K, hand, own: O, D }; } } catch (e) { LOG.warn('asb.now', errInfo(e)); }
      if (C.k === k) C.v = v; return v; })(); return C;
  }
  const asbDiffSay = (D) => { const n = (x) => (x == null ? 'not known' : x); return D.slice(0, 8).map((d) => `${d.t} ${n(d.was)}, now ${n(d.now)}`).join('; ') + (D.length > 8 ? `; and ${D.length - 8} more` : ''); };
  /** The checks before an export that say it: rows of xChecksRender ([] while it is read: drawn again then). */
  function asbChecks(name) {
    const U = asbUn.get(name), C = asbNow(name), L = [], K = asbKept(name); if (U && K && K.at === U.at && (!U.ref || (refInfo(name) || {}).id === U.ref.id)) L.push(['ok', `Planned figures renewed: the As-Plan “${U.from}” as of ${dateOnly(K.at)}`, 'Undo', 'asbUndo']);
    if (C && C.v === undefined) C.p.then(() => { if (S.project === name && !$('export').hidden) xChecksRender(); }); const v = C && C.v; if (!v) return L;
    if (v.kept ? v.D.length : v.own.length) L.push(['no wide', v.kept ? `The As-Plan “${v.from}” has changed since ${dateOnly(v.kept.at)}, the day this As-Built is planned with: ${asbDiffSay(v.D)}` : `The planned ${odkList(v.own)} were not kept when this As-Built started: they are the As-Plan “${v.from}”’s as it is today`, ASB_TAKE, 'asbTake']); return L;
  }
  /** What an As-Built's BOQ is compared with: its reference KMZ (planFor), and for the rows that has not, the BOQ of the As-Plan it was started from (meta.fromPlan.name): as kept the day it started
      ((beta 7.76.1) asbKept), else as that As-Plan is now when it is on the device. own (its groups), spl (its splicing details are kept), from (its name), asof (the note on their day); own null: why, in words. */
  async function boqPlan() {
    const plan = await planFor(), nm = S.project; if (!plan || !plan.recs.length) return plan; const from = asbFrom(nm), o = { ...plan, from, own: null, spl: false, why: '' }, K = asbKept(nm);
    if (K) { const C = asbNow(nm), v = C ? await C.p : null, day = dateOnly(K.at), hand = !refAsp(nm), none = !asbIds(nm).size, first = K.at === (pmeta(nm).fromPlan || {}).at; Object.assign(o, { own: K.rows.map(([item, size, forWhat, qty]) => ({ item, size, forWhat, qty, ids: [] })), spl: !!K.spl, why: K.spl ? '' : `The As-Plan “${from}” had no splicing details kept on ${day}` });
      if (!v || v.D.length) o.asof = (X) => (hand && !X.length ? '' : `The planned ${hand ? odkList(X) : 'figures'} are the As-Plan “${from}”’s as of ${day}${first ? ', when this As-Built started' : ''}. ${none ? 'None of its records is left in this As-Built, so it is not compared with the As-Plan now.' : !v ? `That As-Plan is ${asbHere(nm, from) ? 'not read here' : `not on this ${DEV}`}.` : `It has changed since: ${asbDiffSay(v.D)}. To plan with it as it is now: Export, in the checks, ${ASB_TAKE}.`}`); return o; }
    if (!from || from === nm) { o.why = 'The reference KMZ does not have them'; return o; } if (!asbIds(nm).size) { o.why = `None of the As-Plan \u201c${from}\u201d\u2019s records is left in this As-Built`; return o; } if (!asbHere(nm, from)) { o.why = `The As-Plan \u201c${from}\u201d, which has them, is not on this ${DEV}`; return o; }
    try { await splBoqLoad(from); o.own = asPlanIn(from, () => { const pts = projPoints(); return [...boqGroups(pts, boqFilled(pts)).groups.values()].filter(BOQ_OWN); }); o.spl = !!spliceOf2(from) && !splBoqMiss.has(from); } catch (e) { LOG.warn('boq.plan.own', errInfo(e)); o.own = null; }
    if (!o.own) o.why = `The BOQ of the As-Plan \u201c${from}\u201d could not be made`; else if (!o.spl) o.why = `The As-Plan \u201c${from}\u201d has no splicing details kept`; o.asof = (X) => (X.length ? `The planned ${odkList(X)} are the As-Plan “${from}”’s as it is today, ${dateOnly(new Date().toISOString())}: none were kept when this As-Built started.` : ''); return o; // ((beta 7.76.1) one started before 7.76.1: as it was, said
  }
  function boqTable(pts, plan) {
    const B = boqGroups(pts, boqFilled(pts)), P = plan && plan.recs.length ? boqGroups(plan.recs) : null, compare = !!P;
    const noPlan = (x) => compare && BOQ_OWN(x) && (!plan.own || (BOQ_SPL.includes(x.item) && !plan.spl)); // ((beta 7.76, data link 20) not known here: empty, never 0
    if (compare && plan.own) plan.own.filter((x) => !noPlan(x)).forEach((x) => { const k0 = [x.item, x.size, x.forWhat].join('|'), k = x.item === 'Lines' ? [...B.groups.keys()].find((q) => { const g = B.groups.get(q); return g.item === 'Lines' && g.size === x.size; }) || k0 : k0; P.groups.set(k, { ...x, ids: [] }); });
    const splMiss = !!(pts.length && splBoqMiss.has(pts[0].project)); if (splMiss) toast(SPL_BOQ_MISS, 9000); // ((beta 7.61, C) said at the export, and a row of its own below
    // v2.40: an As-Plan KMZ made before v2.40 has no clamp types: they are not compared (the clamp sizes are)
    const noPlanTypes = compare && ![...P.groups.values()].some((x) => x.item === 'Pole clamp type');
    if (noPlanTypes) [...B.groups.keys()].forEach((k) => { if (B.groups.get(k).item === 'Pole clamp type') B.groups.delete(k); });
    const order = ['New Globe pole', 'Concrete service entrance post', 'G.I. pipe on post', 'Pole clamp', 'Pole clamp type', 'Retractor', 'Span clamp', 'J-hook', 'Suspension clamp', 'New arm', 'Guying', 'Grounding', 'Pull-off assembly', 'Cross-over assembly', 'Extended messenger', 'Maintenance loop', 'ODF', 'Closure', 'Dummy NAP', 'LCP', 'NAP', 'Splitter', 'Lines', 'Feeder cable', 'Sub-feeder cable', 'Other cable', 'Fiber splice', 'Fiber termination', 'Patch cord']; // (beta 7.72: LCP, Lines, the cables: ODN) (beta 6.9: + pull-off, cross-over, their messenger; stage 26: + the splicing)
    if (compare) ['Feeder cable', 'Sub-feeder cable', 'Other cable'].forEach((it) => [...B.groups.keys()].forEach((k) => { if (B.groups.get(k).item === it) B.groups.delete(k); })); // ((beta 7.72, ODN) an As-Plan KMZ has no cable lengths by feeder: not compared)
    const keys = [...new Set([...B.groups.keys(), ...(P ? P.groups.keys() : [])])];
    const g = (k) => B.groups.get(k) || P.groups.get(k);
    keys.sort((a, c) => { const x = g(a), y = g(c); return order.indexOf(x.item) - order.indexOf(y.item) || String(x.size).localeCompare(String(y.size), undefined, { numeric: true }) || String(x.forWhat).localeCompare(String(y.forWhat)); });
    const head = compare ? ['Item', 'Size / type', 'For / status', 'Planned', 'Built', 'Difference', 'IDs (built)'] : ['Item', 'Size / type', 'For / status', 'Quantity', 'IDs'];
    const rows = keys.map((k) => {
      const x = g(k), b = B.groups.get(k), pq = P && P.groups.get(k) ? P.groups.get(k).qty : 0, bq = b ? b.qty : 0;
      if (noPlan(x)) return { cells: [x.item, x.size, x.forWhat, '', bq, '', b.ids.join(', ')], diff: null };
      return compare ? { cells: [x.item, x.size, x.forWhat, pq, bq, bq - pq, b ? b.ids.join(', ') : ''], diff: bq - pq } : { cells: [x.item, x.size, x.forWhat, bq, b.ids.join(', ')] };
    });
    const notes = [], plural = (n, w) => `${n} ${w}${n === 1 ? '' : w === 'ODF' ? 's' : 's'}`;
    if (splMiss) notes.push({ t: SPL_BOQ_MISS, tone: 'bad' });
    if (!rows.length) notes.push({ t: 'No size recorded yet: set them in each record (Size · for the BOQ / BOM).', tone: 'info' });
    const miss = Object.entries(B.missing).filter(([, n]) => n);
    if (miss.length) notes.push({ t: `${compare ? 'Built without a size yet' : 'Without a size yet'}: ${miss.map(([k, n]) => plural(n, k)).join(', ')}`, tone: 'bad' });
    if (compare) {
      const notBuilt = boqUnmatched(plan.recs, pts), notPlanned = boqUnmatched(pts, plan.recs);
      const ids = (l) => l.slice(0, 60).map((r) => r.poleId || `${elemOf(r)} at ${r.lat.toFixed(5)}, ${r.lon.toFixed(5)}`).join(', ') + (l.length > 60 ? ` … and ${l.length - 60} more` : '');
      // v2.41: pdf: the short line for the completion report (its BOQ page keeps to the table); false: not in the report
      notes.push({ t: `Planned: the As-Plan KMZ \u201c${plan.name}\u201d (this project's reference), ${plural(plan.recs.length, 'element')}. Difference = built minus planned.`, tone: 'info', pdf: `Planned: \u201c${plan.name}\u201d. Difference = built minus planned.` });
      { const X = [...new Set([...B.groups.values()].filter(noPlan).map((x) => (x.item === 'Lines' ? 'lines in clusters' : `${x.item.toLowerCase()}s`)))]; if (X.length) { const t = `Planned not known here for the ${X.join(', ')}: ${plan.why || 'the reference KMZ does not have them'}. Their planned and difference are left empty.`; notes.push({ t, tone: 'info', pdf: t }); } }
      if (plan.asof) { const t = plan.asof([...new Set((plan.own || []).filter((x) => !noPlan(x)).map(asbOwnSay))]); if (t) notes.push({ t, tone: 'info', pdf: t }); } // ((beta 7.76.1, data links 20 and 40) of which day
      if (notBuilt.length) notes.push({ t: `In the As-Plan, not found in the As-Built (same ID or within ${PLAN_NEAR_M} m): ${notBuilt.length} \u2014 ${ids(notBuilt)}`, tone: 'bad', pdf: `In the As-Plan, not found in the As-Built: ${notBuilt.length}.` });
      if (notPlanned.length) notes.push({ t: `Built, not in the As-Plan: ${notPlanned.length} \u2014 ${ids(notPlanned)}`, tone: 'bad', pdf: `Built, not in the As-Plan: ${notPlanned.length}.` });
    } else if (plan) notes.push({ t: `The reference \u201c${plan.name}\u201d has no G-eSAA sizes: load the As-Plan KMZ exported by G-eSAA as the reference to compare planned and built.`, tone: 'info', pdf: false });
    else if (svPurpose() === 'As-built' && !isAcc()) notes.push({ t: 'No As-Plan to compare with: load the As-Plan KMZ as this project\u2019s reference (Projects, KMZ on the project\u2019s card).', tone: 'info', pdf: false });
    if (noPlanTypes) notes.push({ t: 'Clamp types are not compared: the As-Plan KMZ has none (made before v2.40). The clamp sizes are.', tone: 'info', pdf: false });
    if (!isAcc() && svPurpose() === 'As-plan') { const LA = autoLoops(projPoints(), routeModel()), nA = pts.filter((p) => LA.has(p.id)).length; // v2.42.16
      if (nA) notes.push({ t: `Maintenance loops: ${nA} added by the app where the survey had none (${loopRule}). To set one yourself, open the pole and tap MLoop: the spacing then counts from it.`, tone: 'info', pdf: `Maintenance loops: ${nA} added by the app.` }); }
    if (!isAcc() && svPurpose() === 'As-plan') { const GA = gndAuto(projPoints(), routeModel()), nG = pts.filter((p) => GA.has(p.id)).length; // ((stage 36, item 135))
      if (nG) notes.push({ t: `Grounding: ${nG} added by the app (Plan style › Automatic grounding: ${gndRule()}). To keep one off a pole, open the pole and tap No grounding: the spacing then takes another pole.`, tone: 'info', pdf: `Grounding: ${nG} added by the app.` }); }
    if (!isAcc() && svPurpose() === 'As-plan') cloNotes().forEach((x) => notes.push(x)); // ((beta 7.59) Automatic closures: added by the app, still needed, can't be met
    if (!isAcc() && [...B.groups.values()].some((g) => g.item === 'Maintenance loop' && g.forWhat !== 'Pole')) notes.push({ t: `Maintenance loop at each handhole, manhole and service box on the route: ${BOX_LOOP_M} m (each has one; it is not drawn on the plan).`, tone: 'info', pdf: false }); // v2.42.16
    if (!isAcc() && svPurpose() === 'As-built') { const R0 = routeModel(), O0 = loopOwnMap(pts, R0), on = new Set(R0.spans.flatMap((sp) => [sp.ia, sp.ib])), open = pts.filter((p) => on.has(p.id) && elemOf(p) === 'Pole' && !(p.boq && p.boq.mloop) && !O0.has(p.id)); // v2.42.16
      if (open.length) notes.push({ t: `Maintenance loop not answered (MLoop or No loop): ${open.length} \u2014 ${open.slice(0, 60).map((r) => r.poleId || elemOf(r)).join(', ')}${open.length > 60 ? ' \u2026' : ''}`, tone: 'bad', pdf: `Maintenance loop not answered: ${open.length}.` }); }
    notes.push({ t: 'Quantities are what was recorded in the field: one per element (a clamp size counts the poles that need it; a pole clamp type counts each type a pole needs, the record\'s or, left blank, the ones the plan picks). Add spares and allowances per your design standard.', tone: 'info', pdf: false });
    return { compare, head, rows, notes, splMiss, title: svPurpose() === 'As-built' ? (compare ? 'BOQ / BOM \u2014 As-Built against the As-Plan' : 'BOQ / BOM \u2014 As-Built') : 'BOQ / BOM \u2014 As-Plan' };
  }
  /** v2.29: the survey quantities the BOQ rules will use, each with a code (the BOQ template's formulas will point at these):
      span lengths by cable type and method, maintenance loops, FOC length with loops, detailed engineering (spans without
      loops), new poles by size and class, arms, guying, ODF, closures, NAPs, poles on each cable, the region. */
  /* beta 6.6 (the owner: "yes always same with the CEF"): every export counts a span as the plan writes its length, whole metres
     (Math.round, as the span length text), each run: the Survey quantities (Excel BOQ), the Route and spans Excel, the plan's PMI */
  const spanW = (sp) => Math.round(+(sp && sp.len) || 0); // (beta 7.5 / 2.45.7: the measured length in whole metres; the plan writes it + its allowance, planW = spanW + allowM)
  /* 2.45.1 / beta 6.9: allow: the span length allowance of the spans, each run (allowM: each span's in whole metres; pct: Plan style ›
     Cables unless given); fibWA: a fiber's spans as written and their allowance, [spans, allowance] */
  const routeW = (R) => { let total = 0, cable = 0, allow = 0; const by = {}; (R.spans || []).forEach((sp) => { const L = spanW(sp), rs = sp.runs || [sp.cable]; total += L; cable += L * rs.length; allow += allowSp(sp) * rs.length; rs.forEach((k) => { by[k] = (by[k] || 0) + L; }); }); return { total, cable, by, allow }; }; // ((beta 7.16, Span allowance) each span's own: allowSp)
  const fibWA = (f, R, withA) => { const m = new Map((R.spans || []).map((sp) => [[sp.ia, sp.ib].map(String).sort().join('|'), sp])); let t = 0, a = 0, miss = false; (f.path || []).forEach((id, i) => { if (!i) return; const k = [f.path[i - 1], id].map(String).sort().join('|'); if (m.has(k)) { const sp = m.get(k); t += spanW(sp); if (withA) a += allowSp(sp); } else miss = true; }); if (miss && !t) { t = Math.round(+f.len || 0); a = withA ? allowSp({ len: t }) : 0; } return [t, a]; }; // ((beta 7.16, Span allowance) withA: its spans' own allowances)
  const fibW = (f, R) => fibWA(f, R, false)[0];
  const RW0 = (R) => routeW(R).total; // ((beta 7.61, E) all the route's spans, before a CEF plan's UG cable takes the riser's stretch)
  function surveyQty(pts, col) { // (beta 6.0: col.loops: each counted loop [point id, cable, length], for the BOQ table of each GEO sheet)
    const rp = pts.filter((p) => ROUTE_ELS.includes(elemOf(p))), R = fibAnnotate(C.analyzeRoute(rp, effLinks(), { maxSpan: pol().maxSpan || 200, angleDeg: pol().angleDeg || 15 }), rp); // v2.42.20: + the fibers
    const rows = [], add = (code, qty, unit, desc) => rows.push([code, qty, unit, desc]), r1 = (v) => Math.round(v * 10) / 10, isNew = (p) => ['Proposed', 'New'].includes(p.status);
    const keys = [...Object.keys(CAB).filter((k) => !CAB[k].odn || R.spans.some((sp) => (sp.runs || [sp.cable]).includes(k))), ''], lenBy = {}, polesBy = {}, loopsBy = {}, ml = mloopLen(), pct = allowPct(), allowBy = {}; // (2.45.1 / beta 6.9: pct, allowBy: the span length allowance)
    const PO = alPO(R), AL = PO ? pct : alAny(R.spans), PW = PO ? `${pct} %` : alTxt(R.spans), nOwn = R.spans.filter((sp) => alNorm(sp.al)).length; // ((beta 7.16, Span allowance) in % with no span of its own: as before; else in metres a span, and the spans with their own)
    keys.forEach((k) => { lenBy[k] = 0; polesBy[k] = new Set(); loopsBy[k] = 0; allowBy[k] = 0; });
    const TK = pts.length ? cefTakes(pts[0].project) : null, RL = TK && TK.spans.size ? { ...R, spans: R.spans.flatMap((sp) => { const k = [sp.ia, sp.ib].map(String).sort().join('|'); if (!TK.spans.has(k)) return [sp]; const v = TK.spans.get(k); return v > 0 ? [{ ...sp, len: v }] : []; }) } : R; // ((beta 7.61, E) the lengths without the spans a CEF plan's UG cable replaces (the riser to the site); the loops as they are
    const jnIds = new Set(pts.filter(isJn).map((p) => p.id)); // (beta 6.9: a pull-off or cross-over is not a pole on the cable)
    RL.spans.forEach((sp) => (sp.runs || [sp.cable]).forEach((k) => { lenBy[k] += spanW(sp); allowBy[k] = (allowBy[k] || 0) + allowSp(sp); if (!jnIds.has(sp.ia)) polesBy[k].add(sp.ia); if (!jnIds.has(sp.ib)) polesBy[k].add(sp.ib); })); // v2.42.18: each run (beta 6.6: as the plan writes it)
    const RW = routeW(RL); // beta 6.6
    const cabAt = (id) => { const sp = R.spans.find((x) => x.ia === id || x.ib === id); return sp ? sp.cable : null; };
    let loops = 0, loopsOff = 0, loopM = 0, nBox = 0; const loopMBy = {}; keys.forEach((k) => { loopMBy[k] = 0; });
    // v2.42.16: the loops on poles (the surveyor's, as the plan draws them, and the ones the app adds in an As-Plan) and the one each
    // handhole, manhole and service box on the route has (BOX_LOOP_M), each on its cable
    const LA = autoLoops(pts, R), OWN = loopOwnMap(pts, R), LM = loopManSet(pts, R, OWN), onR = new Set(R.spans.flatMap((sp) => [sp.ia, sp.ib])); // v2.42.18: + NAPs, LCPs, pins, entrances
    const entOff = (id) => !!(TK && TK.ent && TK.ent.has(String(id))), cefEnt = new Set(); // ((beta 7.63, G3-2) a site whose CEF plan takes over its cable: the CEF plan's riser loop, not the route's at the entrance
    const fibOf = (id) => { const E = LA.fib && LA.fib.list.get(id); if (!E || !entOff(id)) return E; const E2 = E.filter((e) => e.why !== 'entrance'); if (E2.length < E.length) cefEnt.add(id); return E2; };
    pts.forEach((p) => {
      const E = fibOf(p.id); // v2.42.20: a point on a fiber: a loop for each fiber there
      if (E) { E.forEach((e) => { loops++; if (e.why === 'box') nBox++; loopsBy[e.cab] = (loopsBy[e.cab] || 0) + 1; loopMBy[e.cab] = (loopMBy[e.cab] || 0) + e.len; loopM += e.len; if (col) col.loops.push([p.id, e.cab, e.len]); }); return; }
      const box = UG_BOXES.has(elemOf(p)) && onR.has(p.id); if (!box && !LM.has(p.id) && !LA.has(p.id)) return;
      if (!box && !LA.has(p.id) && OWN.get(p.id) === 'entrance' && entOff(p.id)) { cefEnt.add(p.id); return; } // ((beta 7.63, G3-2))
      loops++; if (box) nBox++; const c = LA.has(p.id) ? LA.get(p.id) : cabAt(p.id), m = box ? BOX_LOOP_M : loopLenAt(p, R, LA, OWN.get(p.id)); // v2.42.18: its own length
      if (c == null) loopsOff++; else { loopsBy[c]++; loopMBy[c] += m; loopM += m; if (col) col.loops.push([p.id, c, m]); }
    });
    const tag = (k) => (k ? k : 'NOTSET'), nm = (k) => (k ? CAB[k].label : 'cable not set');
    add('SPAN_TOTAL', r1(RW.total), 'm', `All spans (${RL.spans.length}), straight pole-to-pole lengths, ${AL ? `each measured, in whole metres (the plan writes each with its ${PW} span length allowance: SPAN_… + ALLOW_…)` : 'each as the plan writes it (whole metres)'}`); // (beta 7.5 / 2.45.7: the plan's span lengths have the allowance)
    const xr = RL.spans.filter((sp) => (sp.runs || []).length > 1); // v2.42.18: spans with more than one run
    if (xr.length) { add('RUNS_EXTRA', xr.reduce((t, sp) => t + sp.runs.length - 1, 0), 'each', `Other runs (run 2, run 3…) on ${xr.length} span${xr.length === 1 ? '' : 's'}`); add('RUNS_EXTRA_M', r1(RW.cable - RW.total), 'm', 'Length of the other runs (in SPAN_<cable>, FOC_<cable>, FOC_TOTAL and DE)'); }
    keys.forEach((k) => { if (lenBy[k] || k) add(`SPAN_${tag(k)}`, r1(lenBy[k]), 'm', `Spans with ${nm(k)}`); });
    add('SPAN_AE', r1(keys.filter((k) => k && CAB[k].method === 'AE').reduce((t, k) => t + lenBy[k], 0)), 'm', 'Aerial (AE) spans');
    add('SPAN_UG', r1(keys.filter((k) => k && CAB[k].method === 'UG').reduce((t, k) => t + lenBy[k], 0)), 'm', 'Underground (UG) spans');
    if (TK && TK.ug.length) { // ((beta 7.61, E) the sites' CEF plans: their UG cable from the riser to the ODF, once, with the CEF's length
      add('CEF_UG', r1(TK.ug.reduce((t, u) => t + u.len, 0)), 'm', `UG cable from the riser pole to the ODF, from the sites' CEF plans (their length): ${TK.ug.map((u) => `${u.site} ${u.cable || 'cable'} ${u.len} m`).join('; ')}`);
      const off = r1(RW0(R) - RW.total); if (off > 0) add('CEF_AE_OFF', off, 'm', 'Route spans from the riser pole to the site left out of SPAN_…, FOC_…, DE and FIBER_… above: the CEF plan\'s UG cable (CEF_UG) takes that stretch');
    }
    if (TK && TK.loops && TK.loops.length) { // ((beta 7.63, G3-2) the owner: "B. Count the CEF plan's loop": each site's CEF plan's loop at the riser, on its aerial cable, once; the route's loop at that site's entrance left out of MLOOP_…, FOC_… and FIBER_…
      add('CEF_AE_LOOP', r1(TK.loops.reduce((t, l) => t + l.len, 0)), 'm', `Maintenance loop at the riser on the CEF plan's aerial cable, from the sites' CEF plans (each once; in place of the route's loop at the site's entrance, left out of MLOOP_…, FOC_… and FIBER_… above): ${TK.loops.map((l) => (l.len > 0 ? `${l.site} ${l.cable || 'cable'} ${l.len} m` : `${l.site} none`)).join('; ')}`);
    }
    if (AL) { // 2.45.1 / beta 6.9: the span length allowance (Plan style › Cables), in the FOC lengths below (0 %: no rows, as before)
      if (allowMode() === 'm') add('ALLOW_M', allowMet(), 'm', `Span length allowance (Plan style › Cables): extra cable on each span for sag and wastage, ${allowMet()} m on each span, each run. In FOC_<cable>, FOC_TOTAL, DE and FIBER_<n> and in the span lengths written on the plan; not in SPAN_…`); // ((beta 7.16, Span allowance) in metres a span)
      else add('ALLOW_PCT', pct, '%', `Span length allowance (Plan style › Cables): extra cable on each span for sag and wastage, each span's in whole metres (its measured length in whole metres × ${pct} %, rounded), each run. In FOC_<cable>, FOC_TOTAL, DE and FIBER_<n> and in the span lengths written on the plan (beta 7.5 / 2.45.7); not in SPAN_…`);
      if (nOwn) add('ALLOW_OWN', nOwn, 'each', `Spans with their own span length allowance (set in the span's details on the route map: in % of its length or in metres), counted with it in ALLOW_… and FOC_…`); // ((beta 7.16, Span allowance))
      keys.forEach((k) => { if (lenBy[k]) add(`ALLOW_${tag(k)}`, r1(allowBy[k]), 'm', `Span length allowance (${PW}) on ${nm(k)}`); });
      add('ALLOW_TOTAL', r1(RW.allow), 'm', `Span length allowance (${PW}), all spans (each run)`);
    }
    add('MLOOP_LEN', ml, 'm', 'Maintenance loop length on a 72C pole, unless set on the record (Admin settings › Field rules → Field standards)');
    add('MLOOP_LEN_L12', 10, 'm', 'Maintenance loop length on a 12C pole, unless set on the record'); // v2.42.18
    add('MLOOP_M', r1(loopM), 'm', 'All maintenance loops: their lengths added (each loop its own)'); // v2.42.18
    add('MLOOP_BOX_LEN', BOX_LOOP_M, 'm', 'Maintenance loop length at a handhole, manhole or service box (each has one)'); // v2.42.16
    add('MLOOP_COUNT', loops, 'each', `Maintenance loops${loopsOff ? ` (${loopsOff} not on the route)` : ''}${nAutoOf(LA) ? `, ${nAutoOf(LA)} added by the app` : ''}${LA.fib ? ', one for each fiber at a point' : ''}${nBox ? `, ${nBox} at handholes, manholes and service boxes` : ''}`);
    add('MLOOP_BOX', nBox, 'each', `Handholes, manholes and service boxes on the route: a ${BOX_LOOP_M} m loop each`); // v2.42.16
    add('MLOOP_OWN', pts.filter((p) => onR.has(p.id) && OWN.has(p.id) && !(OWN.get(p.id) === 'entrance' && cefEnt.has(p.id))).length, 'each', 'Points on the route with their own loop (a NAP, an LCP, a hybrid closure, a dummy NAP or a riser on the pole; a site, ODF or ODC entrance): in MLOOP_COUNT'); // v2.42.17
    if (svPurpose() === 'As-plan') add('MLOOP_AUTO', nAutoOf(LA), 'each', `Maintenance loops added by the app where the survey had none: ${loopRule}`); // v2.42.16
    if (svPurpose() === 'As-built') { const need = new Set(R.spans.flatMap((sp) => [sp.ia, sp.ib])), open = pts.filter((p) => need.has(p.id) && elemOf(p) === 'Pole' && !(p.boq && p.boq.mloop) && !OWN.has(p.id)).length; add('MLOOP_UNANSWERED', open, 'each', 'Poles on the route whose maintenance loop was not answered (MLoop or No loop): check them'); }
    keys.forEach((k) => { if (k || loopsBy[k]) add(`MLOOP_${tag(k)}`, loopsBy[k], 'each', `Maintenance loops on ${nm(k)}`); });
    keys.forEach((k) => { if (k || lenBy[k]) add(`FOC_${tag(k)}`, r1(lenBy[k] + allowBy[k] + loopMBy[k]), 'm', `${k ? CAB[k].label : 'Cable not set'}: spans + ${AL ? `span length allowance (${PW}) + ` : ''}loops (each its own length; by default ${isLight(k) ? 10 : ml} m on a pole, ${BOX_LOOP_M} m at a handhole, manhole or service box)`); });
    add('FOC_TOTAL', r1(RW.cable + RW.allow + loopM), 'm', `All FOC: spans (each run) + ${AL ? `span length allowance (${PW}) + ` : ''}loops`); // (2.45.1 / beta 6.9: + the allowance)
    add('DE', r1(RW.cable + RW.allow), 'cable-m', `Detailed engineering: FOC length without the maintenance loops (each run)${AL ? `: spans + span length allowance (${PW})` : ''}`);
    if (R.fib && R.fib.planned.length) { // v2.42.20: each fiber, its spans and its loops
      add('FIBERS', R.fib.planned.length, 'each', 'Fibers (new cable), each from its start to its end; existing cables drawn on the plan are not counted');
      R.fib.planned.forEach((f) => { const lm = LA.fib ? [...LA.fib.list.keys()].flatMap((id) => fibOf(id) || []).filter((e) => e.n === f.n).reduce((t, e) => t + e.len, 0) : 0, a = fibEnd(f, 'from', R.fib.by), b = fibEnd(f, 'to', R.fib.by), [fw, fa] = fibWA(f, RL, true); // (2.45.1 / beta 6.9: + its spans' allowance) ((beta 7.16, Span allowance) each its own)
        add(`FIBER_${f.n}`, r1(fw + fa + lm), 'm', `Fiber ${f.n} · ${CAB[f.cab] ? CAB[f.cab].label : 'cable not set'} · ${a.ref || a.kind} → ${b.ref || b.kind}: spans ${r1(fw)} m + ${AL ? `allowance ${r1(fa)} m + ` : ''}loops ${r1(lm)} m`);
        if (cabNameOf(f)) rows[rows.length - 1].push(cabNameOf(f)); }); // ((beta 7.61, F) its cable ID: the sheet's Cable ID column; (beta 7.65, F-b) with its leg)
    }
    keys.forEach((k) => { if (k || polesBy[k].size) add(`POLES_${tag(k)}`, polesBy[k].size, 'each', `Route points (poles, handholes, ODF…) on ${nm(k)} spans`); });
    add('SPANS_LONG', R.long, 'each', `Spans longer than ${pol().maxSpan || 200} m`);
    { const J = pts.filter(isJn), L0 = J.length ? effLinks() : null, M = J.map((p) => jnMsgM(p, L0)); // beta 6.9
      add('PULLOFF', J.filter((p) => elemOf(p) === 'Pull-off').length, 'each', 'Pull-off assemblies (a corner with no pole, 3 poles)'); add('CROSSOVER', J.filter((p) => elemOf(p) === 'Cross-over').length, 'each', 'Cross-over assemblies (a corner with no pole, 4 poles)');
      add('MESSENGER_EXT_M', M.reduce((t, x) => t + x.m, 0), 'm', `Extended messenger of the pull-offs and cross-overs with no cable on it (${M.reduce((t, x) => t + x.n, 0)} arm${M.reduce((t, x) => t + x.n, 0) === 1 ? '' : 's'}, each in whole metres as the plan writes lengths)`); }
    const poles = pts.filter((p) => elemOf(p) === 'Pole'), cnt = (list, f) => { const m = new Map(); list.forEach((p) => { const v = f(p); if (v) String(v).split(' + ').forEach((x) => m.set(x, (m.get(x) || 0) + 1)); }); return [...m.entries()].sort((a, b) => String(a[0]).localeCompare(String(b[0]), undefined, { numeric: true })); };
    const slug = (v) => String(v).toUpperCase().replace(/[^A-Z0-9.]+/g, '_').replace(/^_|_$/g, '');
    const posts = poles.filter((p) => postOf(p)), poleOnly = poles.filter((p) => !postOf(p)); // ((beta 7.22, entrance post) a riser's concrete service entrance post is not a pole: counted as itself
    add('POLES_TOTAL', poleOnly.length, 'each', 'Poles recorded'); add('POLES_NEW', poleOnly.filter(isNew).length, 'each', 'Proposed / new poles');
    if (posts.length) { const gi = posts.filter((p) => postOf(p) === 'pipe' && riserKindOf(p.riserDet, p.status) === 'proposed').map((p) => riserOk(p.riserDet) || {});
      add('ENTRANCE_POST', posts.length, 'each', 'Concrete service entrance posts (a riser on each, in place of a riser pole; provided by the building owner)'); add('ENTRANCE_POST_NEW', posts.filter(isNew).length, 'each', 'Proposed concrete service entrance posts');
      add('GI_PIPE_POST', gi.reduce((t, o) => t + (o.pipes || 1), 0), 'each', 'Proposed G.I. pipes on the entrance posts (side by side, each with its weatherhead)'); add('GI_PIPE_POST_M', r1(gi.reduce((t, o) => t + (o.pipes || 1) * (o.pipeL || 3), 0)), 'm', 'Their length: each pipe its own (3 m unless set)'); }
    cnt(poleOnly.filter(isNew), (p) => [p.boq && p.boq.height, p.boq && p.boq.cls].filter(Boolean).join(' ') || 'size not set').forEach(([v, n]) => add(`NEWPOLE_${slug(v)}`, n, 'each', `New ${globeType()} pole ${v}`));
    cnt(poles, (p) => p.boq && p.boq.arm).forEach(([v, n]) => add(`ARM_${slug(v)}`, n, 'each', `New arm: ${v}`));
    cnt(poles, (p) => p.boq && p.boq.guy).forEach(([v, n]) => add(`GUY_${slug(v)}`, n, 'each', `Guying: ${v}`));
    { const GA = gndAuto(pts, R, LA), nA = poles.filter((p) => GA.has(p.id)).length; // ((stage 36, item 135) the poles grounded: marked, and the app's
      const nG = poles.filter((p) => groundYes(p.boq) || GA.has(p.id)).length; if (nG && gndOwn()) add('GROUNDING', nG, 'each', `Poles with a grounding (its rod and wire): the ones marked Grounding${nA ? `, and ${nA} added by the app` : ''}${svPurpose() === 'As-plan' ? ` (Plan style › Automatic grounding: ${gndRule()})` : ''}`);
      if (nA) add('GROUNDING_AUTO', nA, 'each', `Groundings added by the app where the survey has none: ${gndRule()}, from each cable's start; a pole marked No grounding gets none`); }
    const fbq = boqFilled(pts), clampOk = (p) => p.boq && p.boq.clamp && !(fbq(p) || {}).noClamp; // v2.42.18: none on a 12C-only pole or a telco arm
    cnt(poles.filter(clampOk), (p) => `${p.boq.clamp}`).forEach(([v, n]) => add(`CLAMP_${slug(v)}`, n, 'each', `Pole clamp ${v}`));
    { const hw = new Map(); poles.forEach((p) => ((fbq(p) || {}).hwItems || []).forEach(([it, q, sz]) => { const k2 = `${it} ${sz}`; hw.set(k2, (hw.get(k2) || 0) + q); })); // v2.42.18
      [...hw.entries()].forEach(([v, n]) => add(`HW_${slug(v)}`, n, 'each', v)); }
    { const fb = fbq; cnt(poles.filter(clampOk), (p) => p.boq && p.boq.clamp && String((fb(p) || {}).clampType || '').split(/\s*\+\s*/).filter(Boolean).map((t) => `${t} ${p.boq.clamp}`).join(' + ')).forEach(([v, n]) => add(`CLAMP_${slug(v)}`, n, 'each', `Pole clamp ${v} (type and size)`)); } // v2.40
    const odfs = pts.filter((p) => elemOf(p) === 'ODF'), clos = pts.filter((p) => elemOf(p) === 'Closure' || boxClo(p)), naps = pts.filter((p) => elemOf(p) === 'NAP');
    // v2.41: the NAPs and hybrid closures on the poles (New unless set Existing)
    const poleClo = poles.filter((p) => p.closure || p.closureId), poleNap = poles.filter((p) => p.nap || p.napId), stOf = (p, k) => ((p.boq || {})[k] === 'Existing' ? 'Existing' : 'New');
    // v2.42: each box on a pole (a pole may carry two, e.g. an LCP 1:4 and a NAP 1:16)
    const boxes = poles.flatMap((p) => { const b = p.boq || {}; return [(p.nap || p.napId) && { type: b.napType, sz: b.napSz, st: stOf(p, 'napSt') }, (p.nap2 || p.nap2Id) && { type: b.nap2Type, sz: b.nap2Sz, st: stOf(p, 'nap2St') }].filter(Boolean); });
    const dnaps = boxes.filter((x) => x.type === 'Dummy NAP');
    cnt(odfs.filter(isNew), (p) => [p.boq && p.boq.odf, p.boq && p.boq.conn].filter(Boolean).join(' ') || 'size not set').forEach(([v, n]) => add(`ODF_NEW_${slug(v)}`, n, 'each', `New ODF ${v}`));
    add('ODF_NEW_FIBERS', odfs.filter(isNew).reduce((t, p) => t + (parseInt(String((p.boq && p.boq.odf) || ''), 10) || 0), 0), 'fiber(s)', 'Fibers of the new ODFs (e.g. 12 for a 12F)');
    cnt(clos.filter((p) => (boxClo(p) && p.boq && p.boq.cloSt ? p.boq.cloSt === 'New' : isNew(p) || (p.boq && p.boq.cloSt === 'New'))).concat(poleClo.filter((p) => stOf(p, 'cloSt') === 'New' && !ODN.isDn(p))), (p) => (p.boq && p.boq.clo) || 'size not set').forEach(([v, n]) => add(`CLOSURE_NEW_${slug(v)}`, n, 'each', `New closure ${v}`));
    cnt(dnaps.filter((x) => x.st === 'New').concat(poleClo.filter((p) => ODN.isDn(p) && stOf(p, 'cloSt') === 'New').map((p) => ({ sz: (p.boq || {}).clo || '12C' }))), (x) => x.sz || 'size not set').forEach(([v, n]) => add(`DUMMY_NAP_NEW_${slug(v)}`, n, 'each', `New dummy NAP ${v}`));
    add('NAP_NEW', naps.filter(isNew).length + boxes.filter((x) => x.st === 'New').length, 'each', 'Proposed / new NAPs (dummy NAPs and LCPs included)'); add('NAP_EXISTING', naps.filter((p) => !isNew(p)).length + boxes.filter((x) => x.st === 'Existing').length, 'each', 'Existing NAPs');
    const reg = pmeta().region, sug = regionSuggest();
    add('REGION', reg ? REGION_BY[reg][1] : '', '', reg ? regionLabel(reg) : `Not set${sug ? ` (GPS suggests ${regionLabel(sug)})` : ''}: Project details → Region`);
    return { rows, route: R, lenBy, loops, ml, cefEnt }; // (cefEnt: the entrances whose route loop a CEF plan's riser loop replaced, beta 7.63, G3-2)
  }
  function qtySheet(pts, st) {
    const Q = surveyQty(pts), rows = [[{ v: `SURVEY QUANTITIES — ${S.project}`, s: st.title }], [{ v: 'The figures the BOQ / BOM rules use (rules to come). Each has a code for the formulas.', s: st.info }], [],
      ['Code', 'Quantity', 'Unit', 'What it counts', 'Cable ID'].map((v) => ({ v, s: st.header }))]; // ((beta 7.61, F) a cable's ID on its FIBER_<n> row, blank for the others)
    Q.rows.forEach(([c, q, u, d, cid]) => rows.push([{ v: c, s: st.label }, typeof q === 'number' ? { v: q, s: st.center } : q, u, d, cid || '']));
    const pct = allowPct(), PO = alPO(Q.route), AL = PO ? pct : alAny(Q.route.spans), PW = PO ? `${pct} %` : alTxt(Q.route.spans); // (2.45.1 / beta 6.9: the note says the allowance; the same rows at 0 %) ((beta 7.16, Span allowance) as set: in % or metres, a span's own)
    rows.push([], [{ v: `Span lengths are straight lines between the pins (no sag). Cable type and method come from each span (route builder); loops from each pole record (MLoop).${AL ? ` FOC lengths (FOC_…, FOC_TOTAL, DE, FIBER_…) add the span length allowance (ALLOW_…: ${PW}, Plan style › Cables) for sag and wastage. The plan writes each span's length with it (SPAN_… + ALLOW_…), so DE is the plan's span lengths added, each run.` : ''}`, s: st.info }]);
    return { name: 'Survey quantities', cols: [24, 12, 10, 70, 14], rows, freezeRow: 4 };
  }
  function boqSheet(pts, st, plan) {
    const T = boqTable(pts, plan), rows = [T.head.map((v) => ({ v, s: st.header }))];
    T.rows.forEach((r) => rows.push(r.cells.map((v, ci) => (T.compare && ci === 5 && v !== '' ? { v, s: v ? st.bad : st.good } : (T.compare ? ci >= 3 && ci <= 4 : ci === 3) ? { v, s: st.center } : v))));
    T.notes.forEach((n, k) => { if (!k || n.tone === 'bad') rows.push([]); rows.push([{ v: n.t, s: n.tone === 'bad' ? st.bad : st.info }]); });
    return { name: 'BOQ', cols: T.compare ? [18, 16, 18, 10, 10, 11, 60] : [18, 16, 22, 10, 70], rows, freezeRow: 1 };
  }
  async function exportBoq() {
    if (projPoints().length) await cloGate('boq'); // ((beta 7.59) Automatic closures
    if (projPoints().length && !(await cefOdfGate('boq'))) return; // ((beta 7.61, D) an ODF record that still differs from its CEF plan
    const pts = projPoints(); if (!pts.length) { toast('Nothing recorded in this project yet'); return; }
    const R = window.PoleReports, st = R.STYLES, plan = await boqPlan(); await splBoqLoad(S.project); // (stage 26: the splicing group)
    if (rhCfg()) { rhBoq(pts, R, st); return; } // ((beta 7.24, RTA strategy) three BOQs: the RTA plan's, the proposed poles plan's, all items)
    const T = boqTable(pts, plan);
    const head = [[{ v: `${T.title.toUpperCase()} \u2014 ${S.project}`, s: st.title }], [{ v: 'Generated', s: st.label }, fmtTime(new Date().toISOString())], [{ v: 'Records', s: st.label }, pts.length], []];
    const sh = boqSheet(pts, st, plan);
    const parts = R.buildXlsxParts([{ ...sh, rows: head.concat(sh.rows), freezeRow: head.length + 1 }, qtySheet(pts, st), exporterSheet(st)]); // v2.29: + the survey quantities
    LOG.info('export.boq', { records: pts.length, plan: plan ? plan.recs.length : -1 });
    offerResult(new Blob(parts, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), fileBase() + '_BOQ.xlsx');
  }
  $('doBoq').addEventListener('click', () => xguard(exportBoq));
  $('doRouteXlsx').addEventListener('click', () => xguard(async () => {
    const pts = needPoints(); if (!pts) return; await splBoqLoad(S.project); // (stage 26: the BOQ sheet's splicing group)
    const Rt = routeModel();
    if (!Rt.spans.length) { toast('No route yet. Use the route button on the map to link poles.', 4000); return; }
    const R = window.PoleReports, st = R.STYLES, lbl = (v) => ({ v, s: st.label });
    const longest = Rt.spans.reduce((m, s) => (s.len > m.len ? s : m), Rt.spans[0]);
    const pct = allowPct(), RWt = routeW(Rt); // 2.45.1 / beta 6.9: the span length allowance (Plan style › Cables): its rows and columns only when set (0 %: as before)
    const PO = alPO(Rt), AL = PO ? pct : alAny(Rt.spans), PW = PO ? `${pct} %` : alTxt(Rt.spans); // ((beta 7.16, Span allowance) in % with no span of its own: as before; else as set, each span its own)
    const summary = [
      [{ v: `ROUTE AND SPANS — ${S.project}`, s: st.title }],
      [lbl('Generated'), fmtTime(new Date().toISOString())],
      [lbl('Maximum span setting (m)'), pol().maxSpan || 200],
      [lbl('Angle pole from (°)'), pol().angleDeg || 15],
      [],
      [lbl('Total route length (m)'), routeW(Rt).total], // (beta 6.6: each span as the plan writes it)
      ...(routeW(Rt).cable > routeW(Rt).total ? [[lbl('Cable on the spans, each run (m)'), routeW(Rt).cable]] : []), // v2.42.18
      ...(AL ? [[lbl(`Span length allowance, ${PW} (m)`), RWt.allow], [lbl('Cable with the allowance = the span lengths on the plan, each run (m)'), RWt.cable + RWt.allow], [lbl('Route length on the plan (m)'), Rt.spans.reduce((t, sp) => t + planWs(sp), 0)]] : []), // 2.45.1 / beta 6.9 (beta 7.5 / 2.45.7: the span lengths as the plan writes them, with the allowance: each run = the cable with the allowance; each span once = the route on the plan)
      ...(Rt.fib && Rt.fib.list.length ? [[lbl('Fibers (sheet Fibers)'), `${Rt.fib.planned.length} new${Rt.fib.list.some((f) => f.ex) ? `, ${Rt.fib.list.filter((f) => f.ex).length} existing (drawn only)` : ''}`]] : []), // v2.42.20
      [lbl('Spans'), Rt.spans.length],
      [lbl('Spans longer than maximum'), { v: Rt.long, s: Rt.long ? st.bad : st.good }],
      [lbl('Average span (m)'), Math.round((routeW(Rt).total / Rt.spans.length) * 10) / 10],
      [lbl('Longest span'), `${longest.from} → ${longest.to}: ${spanW(longest)} m`],
      ...(() => { const by = routeW(Rt).by; return Object.entries(by).map(([k, m]) => [lbl(`${CAB[k] ? `${CAB[k].label} (${CAB[k].method})` : 'Cable not set'} (m)`), { v: m, s: CAB[k] ? st.cell : st.bad }]); })(), // v2.29
      [],
      [lbl('Poles in project'), pts.filter((p) => elemOf(p) === 'Pole').length],
      [lbl('Other points (site, ODC, ODF, NAP, closures, handholes)'), pts.filter((p) => elemOf(p) !== 'Pole').length],
      [lbl('Terminal poles (1 span)'), Rt.terminal],
      [lbl('Inline poles'), Rt.inline],
      [lbl('Angle poles'), Rt.angle],
      [lbl('Junction poles (3+ spans)'), Rt.junction],
      [lbl('Route points not linked'), { v: Rt.off, s: Rt.off ? st.bad : st.cell }],
      [],
      [{ v: AL ? `Span lengths are straight lines between pole pins, measured, in whole metres (Spans › Measured length (m)). The span length allowance (${PW}, Plan style › Cables) is each span's extra cable for sag and wastage, in whole metres: Spans › Allowance and Cable (m); the plan writes each span's length with it (Spans › Length on the plan (m), the last column: the same figure the PMI and the BOQ count); add the maintenance loops per your design standard (Fibers › Cable (m) has them).` : 'Span lengths are straight lines between pole pins, not cable lengths, in whole metres as the plan writes them: add sag, slack and MLoop allowance per your design standard.', s: st.info }],
    ];
    const spanRows = [['No.', 'From', 'To', 'Run', AL ? 'Measured length (m)' : 'Length (m)', 'Longer than maximum', 'Cable', 'Method', 'From lat', 'From lon', 'To lat', 'To lon', ...(AL ? [`Allowance ${PO ? `${pct} %` : 'each span'} (m)`, 'Cable (m)', 'Length on the plan (m)', ...(PO ? [] : ['Allowance set'])] : [])].map((v) => ({ v, s: st.header }))]; // ((beta 7.16, Span allowance) + each span's allowance as set: the project's, or its own) // (2.45.1 / beta 6.9: the allowance and the cable last, so every column before keeps its place) (beta 7.5 / 2.45.7: + the length the plan writes, with the allowance; the measured one named so)
    Rt.spans.forEach((s, i) => (s.fibers && s.fibers.length ? s.fibers.slice().sort((x, y) => x.n - y.n).map((f) => [f.cab, `F${f.n}`]) : (s.runs || [s.cable]).map((k, r) => [k, r + 1])).forEach(([k, run]) => spanRows.push([{ v: i + 1, s: st.center }, s.from, s.to, { v: run, s: st.center }, /* v2.42.20: the fiber (F1, F2…) */ { v: spanW(s), s: s.long ? st.bad : st.cell }, /* (beta 6.6: as the plan writes it) */
      { v: s.long ? 'Yes' : 'No', s: s.long ? st.bad : st.cell }, CAB[k] ? CAB[k].label : { v: 'not set', s: st.bad }, CAB[k] ? CAB[k].method : '', { v: s.a.lat, s: st.coord }, { v: s.a.lon, s: st.coord }, { v: s.b.lat, s: st.coord }, { v: s.b.lon, s: st.coord }, ...(AL ? [allowSp(s), spanW(s) + allowSp(s), planWs(s), ...(PO ? [] : [alNorm(s.al) ? `${alSay(alNorm(s.al))} (this span)` : alSay(alProj())])] : [])]))); // v2.29: cable, method; v2.42.18: a row per run (2.45.1 / beta 6.9: + its allowance, its cable) (beta 7.5 / 2.45.7: + its length on the plan)
    const poleRows = [['No.', 'ID', 'Element', 'Type / status', 'Role on route', 'Spans at point', 'Deflection (°)', 'Latitude', 'Longitude', `UTM ${S.zone}N E`, `UTM ${S.zone}N N`, 'Pole details', 'Remarks', 'Size (BOQ)'].map((v) => ({ v, s: st.header }))];
    pts.forEach((p, i) => {
      const info = Rt.poles[p.id] || { role: 'On a pole (not a route point)', degree: '', deflection: null }, u = C.utmForward(p.lat, p.lon, S.zone, p.lat < 0), el = elemOf(p);
      poleRows.push([{ v: i + 1, s: st.center }, p.poleId, el, [el === 'Pole' ? p.poleType || '' : '', svStatusLabel(p.status), p.closureId ? `closure ${p.closureId}` : boxClo(p) ? 'closure' : ''].filter(Boolean).join(' · '),
        { v: info.role, s: info.role === 'Not on route' ? st.bad : st.cell }, info.degree,
        info.deflection == null ? '' : Math.round(info.deflection * 10) / 10, { v: p.lat, s: st.coord }, { v: p.lon, s: st.coord }, Math.round(u.E * 1000) / 1000, Math.round(u.N * 1000) / 1000, detailsText(p.details), p.remarks || '', boqText(p)]);
    });
    const fibSheet = (() => { // v2.42.20: each fiber: its ends, its spans, its loops, its cable length and its way
      if (!Rt.fib || !Rt.fib.list.length) return null; const LA = autoLoops(projPoints(), Rt), all = fibers(), by = Rt.fib.by, r1 = (v) => Math.round(v * 10) / 10;
      const rows = [['Fiber', 'Side', 'Cable', 'New / existing', 'From', 'Start', 'To', 'End', 'Points', 'Spans', 'Route (m)', 'Loops', 'Loops (m)', 'Cable (m)', 'Way', ...(AL ? [`Allowance ${PO ? `${pct} %` : 'its spans'} (m)`] : [])].map((v) => ({ v, s: st.header }))]; // (2.45.1 / beta 6.9: + its spans' allowance, last; Cable (m) with it)
      Rt.fib.list.forEach((f) => { const E = LA.fib ? [...LA.fib.list.values()].flat().filter((e) => e.n === f.n) : [], lm = E.reduce((t, e) => t + e.len, 0), a = fibEnd(f, 'from', by), b = fibEnd(f, 'to', by), fa = fibWA(f, Rt, true)[1]; /* ((beta 7.16, Span allowance) each span its own) */
        rows.push([`Fiber ${f.n}`, fibSide(f, all, by), f.ex ? `Existing ${exCores(f)}C` : CAB[f.cab] ? CAB[f.cab].label : 'not set', f.ex ? 'Existing (drawn only)' : 'New', /* v2.42.21: an existing cable's size */ `${a.kind === 'Pole' ? '' : `${a.kind} `}${a.ref}`, a.state, `${b.kind === 'Pole' ? '' : `${b.kind} `}${b.ref}`, b.state,
          f.path.length, f.spans, fibW(f, Rt), f.ex ? '' : E.length, f.ex ? '' : r1(lm), f.ex ? '' : r1(fibW(f, Rt) + fa + lm), f.path.map(fibName).join(' → '), ...(AL ? [f.ex ? '' : fa] : [])]); });
      return { name: 'Fibers', cols: [9, 7, 22, 18, 22, 9, 22, 9, 7, 7, 10, 7, 10, 10, 70, ...(AL ? [13] : [])], rows, freezeRow: 1 };
    })();
    const parts = R.buildXlsxParts([
      { name: 'Summary', cols: [30, 44], rows: summary, merges: ['A1:B1', `A${summary.length}:B${summary.length}`] },
      { name: 'Spans', cols: [6, 15, 15, 6, 11, 12, 24, 8, 12, 13, 12, 13, ...(pct ? [13, 10] : [])], rows: spanRows, freezeRow: 1, autoFilter: `A1:${pct ? 'N' : 'L'}${spanRows.length}` },
      ...(fibSheet ? [fibSheet] : []),
      { name: 'Points', cols: [6, 15, 10, 18, 16, 9, 11, 12, 13, 13, 13, 30, 30, 30], rows: poleRows, freezeRow: 1, autoFilter: `A1:N${poleRows.length}` },
      ...(boqOn() ? [boqSheet(pts, st, await boqPlan()), qtySheet(pts, st)] : []), // v2.26 (v2.26.1: As-Plan / As-Built, planned against built; v2.29: quantities)
      exporterSheet(st),
    ]);
    offerResult(new Blob(parts, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), fileBase() + '_route.xlsx');
  }));

  /** ((beta 7.72, ODN session 11; D20) an ODN project's network for its KMZ, as folders (modules/odn/kmz.js; (beta 7.73) each version's own): null on CORE and ACCESS. */
  function odnKmzNet(rows) {
    if (!isOdn() || !odkLib()) return null; const v1 = odnSet().ver === 1, T = odnTree(), on = new Set(rows.map((r) => String(r.id))), cables = {}, F = S.exp.kmzRoute ? kmzFibers() : [];
    fibers().forEach((f) => { const q = F.find((x) => x.n === f.n && !x.ex); if (q) cables[String(fidOf(f))] = { n: q.n, name: fibIdLbl((cabLabelOf({ lanes: [f] }, 'a')[0] || {}).t || '', f) || q.cid || '', /* (as the plan writes it: PROPOSED 72C AE FEEDER 1) */ cid: String(f.cableId || '').trim(), /* ((beta 7.76, data link 22) and by itself, so that taking the file back finds it) */ len: q.len, color: q.color, pts: q.pts, data: kmzCab(f).filter(([k]) => k !== 'cores') }; });
    const net = odkLib().folders({ records: rows.map(odnShut).map((r) => ({ id: String(r.id), lat: r.lat, lon: r.lon, poleId: r.poleId, ...(hasClo(r) && (v1 || String(r.closureId || '').trim()) ? { clo: String((elemOf(r) === 'Closure' ? r.poleId : r.closureId) || (ODN.isDn(r) ? 'DUMMY NAP' : 'CLOSURE')), ...(ODN.isDn(r) ? { dn: true } : {}) } : {}) })) }, T, { cables, splitsOf: (z) => { const n = ODN.splitsOf(pmeta(), z.key, z.size); return z.size > 8 && n > 1 ? n : 0; }, draw: ODN.drawOf(pmeta(S.project)), ...(v1 ? { ver: 1 } : {}), areas: arList().map((a) => ({ k: a.k, ...(a.d ? { d: a.d } : {}), ...(v1 ? { nap: a.nap } : {}), name: a.name, label: a.k === 'nap' ? arName(a) : a.name, pts: a.pts })) }); return on.size && net.kml ? net : null;
  }
  /** (beta 7.78, the owner's gap 27) A RUN of an ODN project as its KMZ says it, for taking the file back (modules/odn/kmz.js take, odkWrite): new or existing, its type, its size, the ID typed (alone; cable_id
      of an existing one has the cable's name behind it) and, for an underground one, how it is laid where that was set. [[name, value]] */
  const kmzCab = (f) => [['status', f.ex ? 'Existing' : 'New'], ['cores', f.ex ? exCores(f) : (CAB[f.cab] || {}).cores || ''], ['cable_type', f.cab || ''], ['own_id', String(f.cableId || '').trim()], ...(!f.ex && isUG(f.cab) ? [['ugm', f.ugm || ''], ['cdr', f.cdr || ''], ['cd', f.cd || '']] : []), ...kmzTk(f)].filter(([, v]) => v !== '');
  /** (beta 7.82) A cable of a design with one trunk: its number there, the cable it leaves, the LCPs on it: so that the app's own KMZ brings the design back. */
  const kmzTk = (f) => { if (!f.tk) return []; const T = odnTree(), o = f.of && fibers().find((x) => String(fidOf(x)) === String(f.of)); return [['dsg', `R${f.n}`], ['dsg_of', o ? `R${o.n}` : ''], ['dsg_lcp', T ? T.lcps.filter((l) => l.fid === String(fidOf(f))).map((l) => { const n = odnBare(l.id); return /^L\d{3,}$/.test(n) || !n ? n : `=${encodeURIComponent(n)}`; }).filter(Boolean).join(' ') : '']]; }; // ((beta 7.83, gap 41) the numbers without the OLT ID in front; a name typed: = and no space in it)
  /** (beta 7.83, the owner's gap 41) An ID without the OLT ID in front (meta.odn.pre): two IDs are compared so. */
  const odnBare = (id, name) => { const p = ODN.preOf(pmeta(name)), t = String(id || ''); return p && t.startsWith(`${p}_`) ? t.slice(p.length + 1) : t; };
  /** v2.42.20: the fibers for the KMZ: each one line from its start to its end. */
  function kmzFibers() {
    const R = routeModel(); if (!R.fib) return []; const all = fibers(), by = R.fib.by, odn = isOdn();
    return R.fib.list.filter((f) => f.path.length > 1).map((f) => { const a = fibEnd(f, 'from', by), b = fibEnd(f, 'to', by);
      return { n: f.n, side: fibSide(f, all, by), cable: f.cab || '', ex: !!f.ex, cores: f.ex ? exCores(f) : null, len: f.len, ...(cabNameOf(f) ? { cid: cabNameOf(f) } : {}), /* (beta 7.61, F) its cable ID; ((beta 7.65, F-b) with its leg, as the splicing names it) */ /* v2.42.21 */ ...(odn && f.ex ? { data: kmzCab(f).filter(([k]) => k !== 'status') } : {}), color: fibColor(f), from: `${a.kind === 'Pole' ? '' : `${a.kind} `}${a.ref}`, to: `${b.kind === 'Pole' ? '' : `${b.kind} `}${b.ref}`, pts: f.path.map((id) => by.get(id)).map((p) => ({ lat: p.lat, lon: p.lon, poleId: p.poleId || '' })) }; });
  }
  /* ---- labeled photos for training a recognition model ---- */
  let dsScope = 'project';
  $('dsScope').addEventListener('click', (e) => {
    const c = e.target.closest('.chip'); if (!c) return; dsScope = c.dataset.v;
    $('dsScope').querySelectorAll('.chip').forEach((x) => x.setAttribute('aria-pressed', String(x === c)));
  });
  const CAT_LABEL = { 'Pole': 'Pole', 'Cable / strand': 'Cable', 'MLoop': 'MLoop', 'NAP': 'NAP', 'Closure': 'Closure', 'ODF': 'ODF', 'ODC': 'ODC', 'Rack': 'Rack' };
  function datasetItems(recs) {
    const out = [], seen = new Set();
    const add = (pid, label, r, kind) => { if (!pid || !label || seen.has(pid)) return; seen.add(pid); out.push({ pid, label, r, kind }); };
    for (const r of recs) {
      if (r.kind !== 'acceptance') { // a photo with a red box is not a clean training photo
        const L = (x) => (!x || x === 'Overview' || x === 'Photo' ? elemOf(r) : x === 'Detail' ? null : x);
        if (!r.boxes) add(r.id, L(r.photos && r.photos[0] ? r.photos[0].label : ''), r, 'survey photo');
        if (r.photos && phDoc('ai', r.project) === 'all') r.photos.slice(1).filter((p) => !((p.marks || []).length || p.old)).forEach((p) => add(p.pid, L(p.label), r, `${p.label || 'other'} photo`)); // beta 3.5 ((beta 7.16, Photo marks) a marked one is not a clean photo either)
        continue;
      }
      photosOf(r).forEach((p) => add(p.pid, p.label === 'Overview' ? elemOf(r) : p.label === 'Detail' ? null : p.label, r, `${p.label} photo`));
      (r.defs || []).forEach((d) => { add(d.pid, CAT_LABEL[d.cat], r, 'defect photo'); add(d.afterPid, CAT_LABEL[d.cat], r, 'after photo'); });
    }
    return out;
  }
  $('doDataset').addEventListener('click', () => guard(async () => {
    const recs = xNotHidden(dsScope === 'all' ? points.slice() : projPoints()); // (beta 6.2: not the poles hidden from the exports, in any project)
    const items = datasetItems(recs);
    if (!items.length) { toast('No labeled photos yet'); return; }
    const files = [], rows = [['file', 'label', 'project', 'element', 'element_id', 'source', 'taken']], counts = {}, n = {};
    for (let i = 0; i < items.length; i++) {
      busy(`Preparing photos ${i + 1} / ${items.length}`, i / items.length);
      const it = items[i], jpg = await pdfJpeg(it.pid, 640);
      if (!jpg) continue;
      const folder = C.safeName(it.label), key = `${folder}/${C.safeName(it.r.project)}_${C.safeName(it.r.poleId)}`;
      n[key] = (n[key] || 0) + 1;
      const name = `${key}_${n[key]}.jpg`;
      files.push({ name: `dataset/${name}`, data: jpg });
      rows.push([name, it.label, it.r.project, elemOf(it.r), it.r.poleId, it.kind, it.r.takenAt || '']);
      counts[it.label] = (counts[it.label] || 0) + 1;
    }
    const summary = Object.entries(counts).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${k}: ${v}`).join('\n');
    files.push({ name: 'dataset/labels.csv', data: window.PoleReports.csv(rows) }, { name: 'dataset/exported_by.txt', data: exporterText() });
    files.push({ name: 'dataset/README.txt', data: `G-eSAA training photos\nExported ${new Date().toISOString()}\nOne folder per label; photos resized to 640 px. labels.csv lists every file.\n\nPhotos per label:\n${summary}\n\nAim for 200+ photos per label before training a model. Check a sample of each folder: a label is only as good as the photo slot it was taken in.\n` });
    offerResult(new Blob(C.makeZipParts(files), { type: 'application/zip' }), `${dsScope === 'all' ? 'G-eSAA_all_projects' : C.safeName(S.project)}_training_photos_${stamp8()}.zip`);
    toast(`${files.length - 3} photos in ${Object.keys(counts).length} folders`, 3500);
  }));

