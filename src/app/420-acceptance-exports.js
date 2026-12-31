  /* ================= acceptance exports ================= */
  const STAGE_LONG = { PAT: 'Provisional Acceptance Test (PAT)', Cleanup: 'Defect cleanup (contractor rectification of the PAT punchlist)', FAT: 'Final Acceptance Test (FAT)' };
  const dateOnly = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString([], { year: 'numeric', month: 'short', day: 'numeric' }); };
  /** Numbered punchlist + stable photo file names for the current acceptance project. */
  function accModel() {
    const recs = projPoints(), m = pmeta(), stage = m.stage || 'PAT', base = {}, used = {}, nos = itemNos(recs), label = {};
    // v2.22: an element saved without its ID is named by its item numbers (Item 3), never by its internal reference (D-0001)
    recs.forEach((r) => {
      label[r.id] = recName(r, nos);
      const b = isRef(r) ? (nos[r.id] && nos[r.id].length ? `item${nos[r.id][0]}` : 'no_id') : C.safeName(`${r.poleId}`); let n = b, k = 2;
      while (used[n.toLowerCase()]) n = `${b}_${k++}`;
      used[n.toLowerCase()] = 1; base[r.id] = n;
    });
    const items = []; let no = 0;
    recs.forEach((r) => (r.defs || []).forEach((d) => {
      no++;
      const fb = isRef(r) ? `item${no}` : `${base[r.id]}_item${no}`;
      items.push({ no, r, d, defectName: d.pid ? `${fb}_asfound.jpg` : '', afterName: d.afterPid ? `${fb}_rectified.jpg` : '', verifyName: d.verifyPid ? `${fb}_verified.jpg` : '' });
    }));
    const photoName = (r, i, p) => `${base[r.id]}_${i + 1}_${C.safeName(p.label)}.jpg`;
    // after the PAT, the dates of a stage are the dates of its own work (fixes, verifications, items found then)
    const fatTimes = stage !== 'PAT' ? items.flatMap((x) => [x.d.fixedStage === stage ? x.d.fixedAt : null, stage === 'FAT' ? x.d.verifiedAt : null, x.d.stage === stage ? x.d.foundAt : null]).filter(Boolean).sort() : [];
    const times = stage !== 'PAT' ? fatTimes : recs.map((r) => r.takenAt).filter(Boolean).sort();
    const first = times.length ? dateOnly(times[0]) : '', lastD = times.length ? dateOnly(times[times.length - 1]) : '';
    const counted = items.filter((x) => x.d.sev !== 'Note'), open = counted.filter((x) => !defDone(x.d));
    return { recs, items, base, label, lab: (r) => label[r.id] || r.poleId, photoName, m, stage, dates: first === lastD ? first : `${first} – ${lastD}`, fatFirst: fatTimes[0] || null, open, counted,
      withDef: recs.filter((r) => openCount(r) > 0).length, rectified: counted.filter((x) => defStatusOf(x.d) === 'Rectified').length,
      verified: counted.filter((x) => defStatusOf(x.d) === 'Verified').length, notes: items.length - counted.length, // v2.42.4: defStatusOf (items of old versions have no status)
      major: open.filter((x) => x.d.sev === 'Major').length, minor: open.filter((x) => x.d.sev !== 'Major').length };
  }
  function accPhotoList(M, key) {
    const list = [], all = !key || phDoc(key) === 'all'; // beta 3.5: key: the document (zip, kmz) for All / Main
    M.recs.forEach((r) => (all ? photosOf(r) : photosOf(r).slice(0, 1)).forEach((p, i) => list.push({ rec: r, pid: p.pid, name: M.photoName(r, i, p), title: `${M.lab(r)}  ·  ${elemOf(r)}  ·  ${p.label}`, desc: p.label, meta: p.at ? p : null })));
    const who = (r, no) => (isRef(r) ? `Item ${no}` : `${r.poleId}  ·  Item ${no}`); // v2.22: no D-0001
    M.items.forEach((x) => {
      if (x.d.pid) list.push({ rec: x.r, pid: x.d.pid, name: x.defectName, title: `${who(x.r, x.no)}  ·  AS FOUND  ·  ${x.d.cat}: ${x.d.item}`, desc: `AS FOUND · ${x.d.cat}: ${x.d.item}`, no: x.no, meta: x.d.pidMeta || null });
      if (x.d.afterPid) list.push({ rec: x.r, pid: x.d.afterPid, name: x.afterName, title: `${who(x.r, x.no)}  ·  RECTIFIED  ·  ${x.d.cat}: ${x.d.item}`, desc: `RECTIFIED · ${x.d.cat}: ${x.d.item}`, no: x.no, meta: x.d.afterMeta || null });
      if (x.d.verifyPid) list.push({ rec: x.r, pid: x.d.verifyPid, name: x.verifyName, title: `${who(x.r, x.no)}  ·  VERIFIED  ·  ${x.d.cat}: ${x.d.item}`, desc: `VERIFIED · ${x.d.cat}: ${x.d.item}`, no: x.no, meta: x.d.verifyMeta || null });
      if (all) [['xpids', x.defectName, 'AS FOUND'], ['xafter', x.afterName, 'RECTIFIED'], ['xverify', x.verifyName, 'VERIFIED']].forEach(([k, nm, lab]) => (x.d[k] || []).forEach((y, j) => { // beta 3.5: the other photos of each stage: …_asfound_2.jpg
        if (y && y.pid && nm) list.push({ rec: x.r, pid: y.pid, name: nm.replace(/\.jpg$/, `_${j + 2}.jpg`), title: `${who(x.r, x.no)}  ·  ${lab} ${j + 2}  ·  ${x.d.cat}: ${x.d.item}`, desc: `${lab} ${j + 2} · ${x.d.cat}: ${x.d.item}`, no: x.no, meta: y.at ? y : null }); }));
    });
    return list;
  }
  const PUNCH_HEAD = ['Item No.', 'Location ID', 'Element', 'Category', 'Deficiency', 'Code', 'Notes', 'Status', 'Found at', 'Date found', 'Date rectified',
    'Days to rectify', 'Rectified by', 'Date verified', 'Verified by', 'Rejections', 'Remarks', 'Latitude', 'Longitude', 'As-found photo', 'As-found photo taken', 'Rectified photo', 'Rectified photo taken', 'Rectified photo distance from pin (m)', 'Verified photo', 'Verified photo taken'];
  const PI = { status: 7, lat: 17, lon: 18 };
  const daysBetween = (a, b) => (a && b ? (Date.parse(b) - Date.parse(a)) / 86400000 : null);
  const distFromPin = (meta, r) => (meta && meta.lat != null ? haversine(meta, r) : null);
  function punchRows(M) {
    return M.items.map((x) => {
      const d = x.d, days = defDone(d) ? daysBetween(d.foundAt, d.fixedAt) : null, dist = distFromPin(d.afterMeta, x.r), rej = d.reopened || [];
      return [x.no, isRef(x.r) ? '' : x.r.poleId, elemOf(x.r), d.cat, d.item, `${SEV_CODE[sevOf(d)]} (${sevOf(d)})`, d.notes || '', defStatusOf(d), d.stage || 'PAT',
        fmtTime(d.foundAt), defDone(d) && d.fixedAt ? fmtTime(d.fixedAt) : '', days != null ? Math.round(days * 10) / 10 : '', defDone(d) ? d.fixedBy || '' : '',
        d.status === 'Verified' && d.verifiedAt ? fmtTime(d.verifiedAt) : '', d.status === 'Verified' ? d.verifiedBy || '' : '',
        rej.length ? rej.map((q) => `${shortTime(q.at)}${q.by ? ' ' + q.by : ''}: ${q.reason || 'no reason given'}`).join(' | ') : '',
        d.remarks || '', x.r.lat, x.r.lon, x.defectName, d.pidMeta ? fmtTime(d.pidMeta.at) : '', x.afterName || (defDone(d) && noPhotoWhy(d) ? `No photo: ${noPhotoWhy(d)}` : ''), d.afterMeta ? fmtTime(d.afterMeta.at) : '',
        dist != null ? Math.round(dist) : '', x.verifyName, d.verifyMeta ? fmtTime(d.verifyMeta.at) : ''];
    });
  }
  const ELEM_HEAD = ['No.', 'Element', 'Location ID', 'With MLoop', 'With NAP', 'NAP ID', 'With closure', 'Closure ID', 'ODF', 'Status', 'Open items', 'Total items', 'Latitude', 'Longitude', 'GPS accuracy (m)', 'Pin adjusted', 'Captured', 'Photos'];
  function elemRows(M) {
    return M.recs.map((r, i) => {
      const pole = elemOf(r) === 'Pole', yn = (v) => (pole ? (v ? 'Yes' : 'No') : '');
      return [i + 1, elemOf(r), M.lab(r), yn(r.mloop), yn(r.nap), r.nap ? [r.napId, r.nap2 ? r.nap2Id || '2nd box' : ''].filter(Boolean).join(' + ') : '', yn(r.closure), r.closure ? r.closureId || '' : '',
        elemOf(r) === 'ODF' ? `${r.odf || 'New'}` : '', STATUS_TEXT[recStatus(r)], openCount(r), (r.defs || []).length, r.lat, r.lon,
        Number.isFinite(r.accuracy) ? Math.round(r.accuracy * 10) / 10 : '', r.adjusted ? 'Yes' : 'No', fmtTime(r.takenAt),
        photosOf(r).map((p, k) => M.photoName(r, k, p)).join(', ')];
    });
  }
  const peopleOf = () => Object.values(pmeta().people || {});
  const peopleText = () => peopleOf().map((x) => `${x.name}${x.company ? ` (${x.company})` : ''}`).join('; ');
  const summaryText = (M) => `${M.recs.length} elements inspected · ${M.withDef} with open deficiency · ${M.counted.length} deficiencies (${M.open.length} open, ${M.rectified} rectified awaiting verification, ${M.verified} verified)${M.notes ? ` · ${M.notes} notes` : ''} · open major ${M.major} / minor ${M.minor}`;
  const accFileBase = (M) => {
    const pn = C.safeName(S.project);
    return new RegExp(`(^|[_-])${M.stage}([_-]|$)`, 'i').test(pn) ? `${pn}_${stamp8()}` : `${pn}_${M.stage}_${stamp8()}`;
  };

  /* ---- the office form: model shared by the PDF and the Excel output ---- */
  const longDate = (v) => { if (!v) return ''; const d = /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(v + 'T12:00:00') : new Date(v); return isNaN(d) ? String(v) : d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }); };
  const todayIso = () => { const d = new Date(), p = (x) => String(x).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };
  const PHOTO_SIZE = { S: { h: 150, px: 520 }, M: { h: 200, px: 720 }, L: { h: 250, px: 960 } };
  let logoCache = null;
  const b64std = (s) => { try { return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); } catch (e) { return null; } };
  /** The two logos of the form and the PDF reports: uploaded by the admin (v2.23, they come with the company list), else the
      ones bundled with the app (so the form looks the same offline). */
  async function formLogos() {
    const L = pol().logos || {}, key = `${L.left ? L.left.length + L.left.slice(-16) : ''}|${L.right ? L.right.length + L.right.slice(-16) : ''}`;
    if (logoCache && logoCache.key === key) return logoCache;
    const get = async (u) => { try { const r = await fetch(u); if (!r.ok) return null; return new Uint8Array(await r.arrayBuffer()); } catch (e) { return null; } };
    logoCache = { key, left: (L.left && b64std(L.left)) || await get('brand/logo-left.jpg'), right: (L.right && b64std(L.right)) || await get('brand/logo-right.jpg') };
    return logoCache;
  }
  const itemText = (x) => (isRef(x.r) ? `${elemOf(x.r) !== x.d.cat ? `${elemOf(x.r)} — ` : ''}${x.d.cat}: ${x.d.item}${x.d.notes ? ` (${x.d.notes})` : ''}` // v2.22: the item number is the reference
    : `${x.r.poleId}${elemOf(x.r) !== 'Pole' ? ` (${elemOf(x.r)})` : ''} — ${x.d.cat}: ${x.d.item}${x.d.notes ? ` (${x.d.notes})` : ''}`);
  const rectifiedDate = (d) => (defDone(d) ? longDate(d.fixedAt || d.verifiedAt) : '');
  /** Header + rows of the LIST OF DEFICIENCIES form, as the office template has them. */
  function formModel(M, o) {
    const m = M.m, insp = m.date ? longDate(m.date) : M.stage !== 'PAT' ? (M.fatFirst ? longDate(M.fatFirst) : '') : (M.recs.length ? longDate(M.recs[0].takenAt) : '');
    const signDate = o.dates === 'today' ? longDate(todayIso()) : o.dates === 'insp' ? insp : '';
    return {
      form: { ...pol().form, types: inspFor(m) }, logos: o.logos, stage: M.stage === 'FAT' ? 'FAT' : 'PAT', typesChecked: m.inspTypes || allInspTypes(), // ((beta 7.59, lists) the types of the Lists tab)
      location: m.site || '', project: (M.stage !== 'PAT' && m.fromPat) || S.project, vendor: m.contractor || '', date: insp,
      items: M.items.length ? M.items.map((x) => ({ no: x.no, code: SEV_CODE[sevOf(x.d)], text: itemText(x), rectified: rectifiedDate(x.d) }))
        : [{ no: '—', code: '', text: `NO DEFICIENCIES FOUND${m.noDefects ? ` — PAT completed ${longDate(m.completedAt)}; FAT done the same day` : ''}`, rectified: '' }], // v2.23
      signers: { left: { name: m.vendorRep || '', date: signDate }, right: { name: m.globeRep || '', date: signDate } },
      footer: `${S.project} · ${M.stage} · ${exporterLine()}`,
    };
  }
  $('doXlsx').addEventListener('click', () => guard(async () => {
    if (!needPoints()) return;
    const M = accModel(), R = window.PoleReports, st = R.STYLES, E = S.exp;
    busy('Building workbook…');
    const sheets = [window.PoleForms.deficiencyFormSheet(formModel(M, { logos: await formLogos(), dates: E.pdfDates }))];
    if (E.xlsTable) {
      const lbl = (v) => ({ v, s: st.label });
      const rows = [
        [{ v: `PUNCHLIST TRACKER — ${STAGE_LONG[M.stage]}`, s: st.title }],
        [lbl('Project'), null, { v: S.project }, null, null, lbl('Location / site'), null, { v: M.m.site || '' }],
        [lbl('Vendor (contractor)'), null, { v: M.m.contractor || '' }, null, null, lbl('Globe representative'), null, { v: M.m.globeRep || '' }],
        [lbl('Contractor representative'), null, { v: M.m.vendorRep || M.m.inspector || '' }, null, null, lbl('Inspection date'), null, { v: M.dates }],
        [lbl('Generated'), null, { v: fmtTime(new Date().toISOString()) }, null, null, lbl(M.m.fromPat ? 'PAT reference' : ''), null, { v: M.m.fromPat || '' }],
        [{ v: summaryText(M), s: st.info }],
        [],
        PUNCH_HEAD.map((v) => ({ v, s: st.header })),
      ];
      const statusStyle = (v) => (v === 'Verified' || v === 'OK' || v === STATUS_TEXT.OK || v === STATUS_TEXT.Verified ? st.good : v === 'Open' || v === STATUS_TEXT.Open ? st.bad : st.cell);
      punchRows(M).forEach((r) => rows.push(r.map((v, ci) => ({ v, s: ci === 0 ? st.center : ci === PI.status ? statusStyle(v) : ci === PI.lat || ci === PI.lon ? st.coord : st.cell }))));
      const LC = R.colName(PUNCH_HEAD.length - 1), merges = [`A1:${LC}1`, `A6:${LC}6`];
      for (let rr = 2; rr <= 5; rr++) merges.push(`A${rr}:B${rr}`, `C${rr}:E${rr}`, `F${rr}:G${rr}`, `H${rr}:K${rr}`);
      sheets.push({ name: 'Punchlist', cols: [7, 15, 9, 13, 34, 11, 30, 11, 8, 17, 17, 9, 16, 17, 16, 34, 24, 12, 13, 28, 17, 28, 17, 12, 28, 17], rows, merges, freezeRow: 8,
        autoFilter: `A8:${LC}${8 + Math.max(1, M.items.length)}` });
      const erows = [ELEM_HEAD.map((v) => ({ v, s: st.header }))];
      elemRows(M).forEach((r) => erows.push(r.map((v, ci) => ({ v, s: ci === 0 ? st.center : ci === 9 ? statusStyle(v) : ci === 12 || ci === 13 ? st.coord : st.cell }))));
      sheets.push({ name: 'Elements', cols: [6, 9, 15, 10, 9, 14, 11, 14, 10, 15, 9, 9, 12, 13, 10, 10, 17, 40], rows: erows, freezeRow: 1,
        autoFilter: `A1:${R.colName(ELEM_HEAD.length - 1)}${Math.max(2, erows.length)}` });
    }
    if (E.xlsPhotos) {
      const head = ['File name (in the photo ZIP / KMZ)', 'Location ID', 'Element', 'Photo', 'Item No.', 'Taken', 'Taken by', 'GPS latitude', 'GPS longitude', 'GPS accuracy (m)', 'Distance from pin (m)'];
      const prows = [head.map((v) => ({ v, s: st.header }))];
      accPhotoList(M).forEach((p) => {
        const mt = p.meta || {}, dist = distFromPin(p.meta, p.rec);
        prows.push([p.name, isRef(p.rec) ? '' : p.rec.poleId, elemOf(p.rec), p.desc || '', p.no || '', mt.at ? fmtTime(mt.at) : '', mt.by || '',
          mt.lat != null ? mt.lat : '', mt.lon != null ? mt.lon : '', Number.isFinite(mt.acc) ? Math.round(mt.acc * 10) / 10 : '', dist != null ? Math.round(dist) : '']
          .map((v, ci) => ({ v, s: ci === 7 || ci === 8 ? st.coord : st.cell })));
      });
      sheets.push({ name: 'Photos', cols: [38, 14, 9, 36, 8, 18, 20, 13, 13, 10, 10], rows: prows, freezeRow: 1, autoFilter: `A1:K${Math.max(2, prows.length)}` });
    }
    const people = [['Name', 'Company', 'Mobile', 'Email'].map((v) => ({ v, s: st.header }))];
    peopleOf().forEach((x) => people.push([x.name, x.company, x.mobile, x.email]));
    sheets.push({ name: 'People', cols: [28, 28, 18, 32], rows: people, freezeRow: 1 }, exporterSheet(st));
    const parts = R.buildXlsxParts(sheets);
    offerResult(new Blob(parts, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), accFileBase(M) + '_deficiency_list.xlsx');
  }));

  $('doAccCsv').addEventListener('click', () => guard(async () => {
    if (!needPoints()) return;
    const M = accModel();
    const by = exporterLine();
    const out = window.PoleReports.csv([[...PUNCH_HEAD, 'Exported by'], ...punchRows(M).map((r) => [...r.map((v, i) => ((i === PI.lat || i === PI.lon) && typeof v === 'number' ? v.toFixed(8) : v)), by])]);
    offerResult(new Blob([out], { type: 'text/csv' }), accFileBase(M) + '_punchlist.csv');
  }));

  /** Smaller JPEG for the PDF so a report with hundreds of photos stays shareable. */
  async function pdfJpeg(pid, maxPx, stampLines, stampColor, quality, band, geo) { // (beta 6.4: band: the plan photo's stamp, planStamp; beta 7.6 / 2.45.8: geo { p, fields }: the geotag band instead, geoStamp)
    const cv = await photoCanvas(pid, maxPx, stampLines, stampColor, band, geo); if (!cv) return null; // ((beta 7.16, Fixes) drawn by photoCanvas: the Drawing's preview draws the plan's photos the same way)
    return new Uint8Array(await (await toBlob(cv, quality || 0.72)).arrayBuffer());
  }
  /** (beta 7.16, Fixes) A photo drawn as pdfJpeg makes it (maxPx on its long side, its stamps burned in), as a canvas; null without its picture. */
  async function photoCanvas(pid, maxPx, stampLines, stampColor, band, geo, up) { // (beta 8.0: up: a photo smaller than maxPx drawn larger, so that its stamp is written sharp)
    const ph = await dbGet('photos', pid).catch(() => null);
    if (!ph || !ph.clean) return null;
    const im = await loadImage(ph.clean), { w, h } = dims(im), sc = Math.min(up ? 4 : 1, maxPx / Math.max(w, h));
    const cv = document.createElement('canvas'); cv.width = Math.round(w * sc); cv.height = Math.round(h * sc);
    const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, cv.width, cv.height); if (im.close) im.close();
    if (stampLines && stampLines.length) { // time + place burned into the picture itself
      const fs = Math.max(12, Math.round(cv.width * 0.032)), lh = fs * 1.3, pad = fs * 0.6, bandH = pad * 2 + lh * stampLines.length;
      g.fillStyle = 'rgba(0,0,0,0.62)'; g.fillRect(0, cv.height - bandH, cv.width, bandH);
      g.fillStyle = stampColor || '#4dabf7'; g.fillRect(0, cv.height - bandH, Math.max(4, fs * 0.3), bandH);
      g.fillStyle = '#fff'; g.textBaseline = 'top';
      stampLines.forEach((t, i) => { g.font = `${i ? '' : '700 '}${fs}px sans-serif`; g.fillText(t, pad * 1.5, cv.height - bandH + pad + i * lh, cv.width - pad * 3); });
    }
    if (band) planStamp(g, cv.width, cv.height, band);
    if (geo) await geoStamp(g, cv.width, cv.height, geo.p, null, null, { fields: geo.fields, ...(geo.addr != null ? { addr: geo.addr } : {}) }); // ((beta 7.16, Fixes) the Drawing's preview: its address given (found quietly); the export: looked up here as before)
    return cv;
  }
  /** beta 6.4: the caption band of a photo on the plan (Drawing style › Photos on the plan › Stamp on the photos): lat, long (6 decimals)
      on one line, the address under it (two lines at most, shortened with … past that), white on a dark band at the foot of the
      photo. Sized to the photo as printed, not to its pixels: the coordinates fill the width (the letters a little narrow), at most
      2.2 mm high on the A3 sheet and a tenth of the photo's height, so the band keeps to the foot of the photo.
      b: { lat, lon, addr, mm: the photo's long side on the sheet }. Returns the lines it wrote. */
  function planStamp(g, W, H, b) {
    const ll = `${(+b.lat).toFixed(6)}, ${(+b.lon).toFixed(6)}`, sq = 0.86, F = 'Arial, Helvetica, sans-serif';
    g.font = `700 100px ${F}`; const w100 = g.measureText(ll).width * sq, avail = W * 0.93, pxMm = Math.max(W, H) / Math.max(5, +b.mm || 16);
    const fs = Math.max(8, Math.min(avail * 100 / w100, 2.2 * pxMm, H * 0.1)), fa = fs * 0.86, lines = [[ll, `700 ${fs}px ${F}`, fs]];
    const addr = String(b.addr || '').replace(/\s+/g, ' ').trim().replace(/\bStreet\b/g, 'St.').replace(/\bAvenue\b/g, 'Ave.').replace(/\bRoad\b/g, 'Rd.').replace(/\bHighway\b/g, 'Hwy.');
    if (addr) { // wrapped at the words, two lines at most; the second shortened with … when there is more
      g.font = `600 ${fa}px ${F}`; const fits = (t) => g.measureText(t).width * sq <= avail, out = []; let cur = '';
      for (const wd of addr.split(' ')) { const t = cur ? `${cur} ${wd}` : wd; if (fits(t) || !cur) cur = t; else { out.push(cur); cur = wd; } }
      if (cur) out.push(cur);
      let L = out.slice(0, 2); if (out.length > 2) L[1] = `${L[1]} ${out.slice(2).join(' ')}`;
      L = L.map((t) => { if (fits(t)) return t; let x = t; while (x.length > 1 && !fits(`${x}…`)) x = x.slice(0, -1); return `${x.replace(/[ ,]+$/, '')}…`; });
      L.forEach((t) => lines.push([t, `600 ${fa}px ${F}`, fa]));
    }
    const pad = fs * 0.32, bandH = pad * 2 + lines.reduce((t, l) => t + l[2] * 1.16, 0), y0 = H - bandH;
    g.fillStyle = 'rgba(0,0,0,0.66)'; g.fillRect(0, y0, W, bandH);
    g.fillStyle = '#fff'; g.textBaseline = 'top'; let y = y0 + pad;
    lines.forEach(([t, f, h]) => { g.save(); g.font = f; g.translate((W - avail) / 2, y + h * 0.06); g.scale(sq, 1); g.fillText(t, 0, 0); g.restore(); y += h * 1.16; });
    return lines.map((l) => l[0]);
  }
  const shortTime = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleString([], { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' }); };
  const fmtDays = (d) => (d == null ? '' : d < 1 / 24 ? `${Math.max(1, Math.round(d * 1440))} min` : d < 1 ? `${(d * 24).toFixed(1)} h` : `${d.toFixed(1)} days`);
  function metaLines(meta, r, verb) {
    if (!meta) return ['Photo time and place not recorded (taken before v1.3)'];
    const dist = distFromPin(meta, r);
    return [`${verb} ${shortTime(meta.at)}`,
      meta.lat != null ? `GPS ${meta.lat.toFixed(6)}, ${meta.lon.toFixed(6)}${Number.isFinite(meta.acc) ? ` ±${Math.round(meta.acc)} m` : ''} · ${fmtDist(dist)} from pin` : 'No GPS recorded',
      ...(meta.by ? [`By ${meta.by}`] : []),
      ...(meta.q && meta.q.flags && meta.q.flags.length ? [`Kept despite camera warning: ${meta.q.flags.join(', ')}`] : [])];
  }
  /** Annex A block for one punchlist item: as found → rectified → verified, with what is still pending. */
  async function evidenceBlock(x, px, quality) {
    const d = { ...x.d, foundAt: x.d.foundAt || x.r.takenAt }, r = x.r, stt = defStatusOf(d), rej = d.reopened || []; // older records: found when the element was photographed
    const stages = [];
    const foundL = `AS FOUND (${d.stage || 'PAT'})`, rectL = 'RECTIFIED (CONTRACTOR)', verL = `VERIFIED (${d.verifyStage || (stt === 'Verified' ? d.stage || 'PAT' : 'FAT')})`;
    const last = rej[rej.length - 1];
    stages.push(d.pid
      ? { label: foundL, tone: 'bad', jpeg: await pdfJpeg(d.pid, px, [`AS FOUND · ${isRef(r) ? '' : `${r.poleId} · `}item ${x.no}`, d.pidMeta ? shortTime(d.pidMeta.at) : shortTime(d.foundAt)], '#c92a2a', quality),
        lines: [`Found ${shortTime(d.foundAt)} (${d.stage || 'PAT'})${d.foundBy ? ` by ${d.foundBy}` : ''}`, ...metaLines(d.pidMeta, r, 'Photo').slice(1)] }
      : { label: foundL, tone: stt === 'Note' ? 'muted' : 'bad', plain: stt === 'Note', jpeg: null, note: stt === 'Note' ? 'No photo' : 'No photo taken when the deficiency was recorded', lines: [`Found ${shortTime(d.foundAt)}${d.foundBy ? ` by ${d.foundBy}` : ''}`] });
    if (stt === 'Note') stages.push({ label: rectL, tone: 'muted', pending: true, note: 'Not required — observation only', lines: [] }, { label: verL, tone: 'muted', pending: true, note: 'Not required', lines: [] });
    else {
      if (defDone(d)) stages.push(d.afterPid
        ? { label: rectL, tone: 'blue', jpeg: await pdfJpeg(d.afterPid, px, [`RECTIFIED · ${isRef(r) ? '' : `${r.poleId} · `}item ${x.no}`, d.afterMeta ? shortTime(d.afterMeta.at) : ''].filter(Boolean), '#1971c2', quality),
          lines: [`Rectified ${shortTime(d.fixedAt)}${d.fixedBy ? ` by ${d.fixedBy}` : ''}`, ...metaLines(d.afterMeta, r, 'Photo').slice(1)] }
        : { label: rectL, tone: 'blue', jpeg: null, note: d.fixedNow && d.verifyPid ? 'Fixed on the spot during the FAT: see the verification photo' : `Marked rectified without a photo${noPhotoWhy(d) ? `: ${noPhotoWhy(d)}` : ''}`, lines: [`Rectified ${shortTime(d.fixedAt)}${d.fixedBy ? ` by ${d.fixedBy}` : ''}`] });
      else if (last && last.pid) stages.push({ label: `${rectL} · REJECTED`, tone: 'bad', jpeg: await pdfJpeg(last.pid, px, [`REJECTED · ${isRef(r) ? '' : `${r.poleId} · `}item ${x.no}`, last.meta ? shortTime(last.meta.at) : ''].filter(Boolean), '#c92a2a', quality),
        lines: [`Rectification of ${shortTime(last.fixedAt || last.at)}${last.fixedBy ? ` by ${last.fixedBy}` : ''} rejected ${shortTime(last.at)}${last.by ? ` by ${last.by}` : ''}: ${last.reason || 'no reason given'}`, ...(rej.length > 1 ? [`Rejected ${rej.length} times in all`] : [])] });
      else stages.push({ label: rectL, tone: 'blue', pending: true, note: rej.length ? 'Rectification rejected — pending again' : 'Pending rectification', lines: rej.length ? [`Rejected ${rej.length}×, last ${shortTime(last.at)}${last.by ? ` by ${last.by}` : ''}: ${last.reason || 'no reason given'}`] : [] });
      if (stt === 'Verified') stages.push(d.verifyPid
        ? { label: verL, tone: 'good', jpeg: await pdfJpeg(d.verifyPid, px, [`VERIFIED · ${isRef(r) ? '' : `${r.poleId} · `}item ${x.no}`, d.verifyMeta ? shortTime(d.verifyMeta.at) : ''].filter(Boolean), '#2b8a3e', quality),
          lines: [`Verified ${shortTime(d.verifiedAt)}${d.verifiedBy ? ` by ${d.verifiedBy}` : ''}`, ...metaLines(d.verifyMeta, r, 'Photo').slice(1)] }
        : { label: verL, tone: 'good', jpeg: null, plain: true, note: 'Verified on site without a photo', lines: [`Verified ${shortTime(d.verifiedAt)}${d.verifiedBy ? ` by ${d.verifiedBy}` : ''}`] });
      else stages.push({ label: verL, tone: 'good', pending: true, note: stt === 'Rectified' ? 'Awaiting verification' : 'Pending', lines: [] });
    }
    const more = []; // beta 3.5: the other photos of each stage, for a second row of the item
    if (phDoc('defpdf') === 'all') for (const [k, lab, tone, col] of [['xpids', 'AS FOUND', 'bad', '#c92a2a'], ['xafter', 'RECTIFIED', 'blue', '#1971c2'], ['xverify', 'VERIFIED', 'good', '#2b8a3e']]) {
      if ((k === 'xafter' && !defDone(d)) || (k === 'xverify' && stt !== 'Verified')) continue;
      for (let j = 0; j < (d[k] || []).length; j++) { const y = d[k][j]; if (!y || !y.pid) continue; const jpeg = await pdfJpeg(y.pid, px, [`${lab} ${j + 2} · ${isRef(r) ? '' : `${r.poleId} · `}item ${x.no}`, y.at ? shortTime(y.at) : ''].filter(Boolean), col, quality); if (jpeg) more.push({ label: `${lab} · PHOTO ${j + 2}`, tone, jpeg, lines: y.at ? [`Photo ${shortTime(y.at)}${y.by ? ` by ${y.by}` : ''}`] : [] }); }
    }
    const statusText = { Open: rej.length ? 'OPEN — REJECTED' : 'OPEN', Rectified: 'RECTIFIED — TO VERIFY', Verified: 'VERIFIED', Note: 'NOTE' }[stt] || stt;
    const tone = { Open: 'bad', Rectified: 'blue', Verified: 'good', Note: 'muted' }[stt];
    return { no: x.no, loc: isRef(r) ? '' : r.poleId, element: elemOf(r), code: SEV_CODE[sevOf(d)], text: `${d.cat}: ${d.item}${d.notes ? ' — ' + d.notes : ''}`, status: statusText, statusTone: tone, remarks: d.remarks, stages, more };
  }
  $('doPdf').addEventListener('click', () => guard(async () => {
    if (!needPoints()) return;
    const M = accModel(), E = S.exp, size = PHOTO_SIZE[E.pdfPhotoSize] || PHOTO_SIZE.M;
    const model = formModel(M, { logos: await formLogos(), dates: E.pdfDates });
    model.photoH = size.h;
    if (E.pdfAnnexA) {
      model.annexA = [];
      for (let i = 0; i < M.items.length; i++) {
        busy(`Annex A · item ${i + 1} / ${M.items.length}`, i / Math.max(1, M.items.length + M.recs.length));
        const b = await evidenceBlock(M.items[i], size.px); model.annexA.push(b);
        for (let k = 0; k < (b.more || []).length; k += 3) model.annexA.push({ ...b, text: `${b.text} (more photos)`, remarks: '', stages: b.more.slice(k, k + 3) }); // beta 3.5: the other photos, three a row
      }
    }
    if (E.pdfAnnexB) {
      model.annexB = [];
      for (let i = 0; i < M.recs.length; i++) {
        const r = M.recs[i]; busy(`Annex B · element ${i + 1} / ${M.recs.length}`, (M.items.length + i) / Math.max(1, M.items.length + M.recs.length));
        for (const p of phOf(r, 'defpdf')) {
          const jpeg = await pdfJpeg(p.pid, size.px); if (!jpeg) continue;
          model.annexB.push({ jpeg, caption: `${M.lab(r)} · ${elemOf(r)} · ${p.label}`, sub: `${p.at ? shortTime(p.at) : shortTime(r.takenAt)}${p.by ? ' · ' + p.by : ''} · ${STATUS_TEXT[recStatus(r)]}` });
        }
      }
    }
    model.attach = await reportKmz(); // v2.23
    busy('Building PDF…');
    const pdf = window.PoleForms.deficiencyFormPdf(model);
    offerResult(new Blob(pdf.output({ title: `${S.project} ${M.stage} list of deficiencies` }), { type: 'application/pdf' }), accFileBase(M) + '_deficiency_list.pdf');
  }));

  $('doRectPdf').addEventListener('click', () => guard(async () => {
    if (!needPoints()) return;
    const M = accModel(), total = M.counted.length;
    if (!total) { toast('No deficiencies in this project — nothing to rectify'); return; }
    const withOpen = $('rectOpen').checked;
    const rect = M.counted.filter((x) => defDone(x.d)).sort((a, b) => (Date.parse(a.d.fixedAt) || 0) - (Date.parse(b.d.fixedAt) || 0));
    const open = M.counted.filter((x) => !defDone(x.d));
    const noEvidence = rect.filter((x) => !x.d.afterPid && !(x.d.fixedNow && x.d.verifyPid)); // v2.42.4: fixed on the spot: the verification photo
    const days = rect.map((x) => daysBetween(x.d.foundAt, x.d.fixedAt)).filter((v) => v != null && v >= 0);
    const avg = days.length ? days.reduce((s, v) => s + v, 0) / days.length : null;
    // progress by rectification date
    const byDate = []; let cum = 0;
    rect.forEach((x) => {
      const dt = x.d.fixedAt ? new Date(x.d.fixedAt).toLocaleDateString([], { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' }) : 'Date not recorded';
      cum++;
      const last = byDate[byDate.length - 1];
      if (last && last.date === dt) { last.count++; last.cum = cum; last.pct = cum / total; } else byDate.push({ date: dt, count: 1, cum, pct: cum / total });
    });
    const head = (x) => `#${x.no}  ${isRef(x.r) ? '' : `${x.r.poleId} · `}${elemOf(x.r)}`;
    // beta 3.5: the other photos of an item, before and after (Photos of each item: All)
    const rectMore = async (d) => { const out = []; if (phDoc('defpdf') !== 'all') return out;
      for (const [k, lab, tone] of [['xpids', 'BEFORE', 'bad'], ['xafter', 'AFTER', 'blue']]) { const L = d[k] || []; for (let j = 0; j < L.length; j++) { const jp = await pdfJpeg(L[j].pid, 640).catch(() => null); if (jp) out.push({ jpeg: jp, label: `${lab} · PHOTO ${j + 2}`, tone }); } }
      return out; };
    const defect = (x) => `${x.d.cat}: ${x.d.item}${x.d.notes ? ' — ' + x.d.notes : ''}  ·  ${sevOf(x.d)}  ·  found at ${x.d.stage || 'PAT'}`;
    const items = [];
    const n = rect.length + (withOpen ? open.length : 0); let k = 0;
    for (const x of rect) {
      busy(`Preparing photos ${++k} / ${n}`, k / n);
      const d = x.d, dd = daysBetween(d.foundAt, d.fixedAt);
      items.push({ head: head(x), defect: defect(x), right: `${d.status === 'Verified' ? 'Verified · r' : 'R'}ectified in ${fmtDays(dd)}`, remarks: d.remarks,
        before: { jpeg: d.pid ? await pdfJpeg(d.pid, 800, [`BEFORE · ${isRef(x.r) ? '' : `${x.r.poleId} · `}item ${x.no}`, d.pidMeta ? shortTime(d.pidMeta.at) : `Found ${shortTime(d.foundAt)}`], '#c92a2a') : null,
          lines: [`Found ${shortTime(d.foundAt)} (${d.stage || 'PAT'})${d.foundBy ? ` by ${d.foundBy}` : ''}`, ...(d.pid ? metaLines(d.pidMeta, x.r, 'Photo taken').slice(1, 2) : ['No defect photo'])] },
        after: d.afterPid ? { jpeg: await pdfJpeg(d.afterPid, 800, [`AFTER · ${isRef(x.r) ? '' : `${x.r.poleId} · `}item ${x.no}`, d.afterMeta ? shortTime(d.afterMeta.at) : ''].filter(Boolean), '#1971c2'),
          lines: metaLines(d.afterMeta, x.r, 'Rectified · photo taken') } : null,
        missingAfter: d.afterPid ? null : ['No after photo', `Marked rectified ${shortTime(d.fixedAt)}`, d.fixedBy ? `by ${d.fixedBy}` : '', 'without photo evidence', noPhotoWhy(d) ? `Reason: ${noPhotoWhy(d).length > 200 ? noPhotoWhy(d).slice(0, 199) + '…' : noPhotoWhy(d)}` : ''].filter(Boolean), more: await rectMore(d) });
    }
    const openItems = [];
    if (withOpen) for (const x of open) {
      busy(`Preparing photos ${++k} / ${n}`, k / n);
      const d = x.d, age = daysBetween(d.foundAt, new Date().toISOString()), rej = d.reopened || [];
      openItems.push({ head: head(x), defect: defect(x), right: `Open for ${fmtDays(age)}${rej.length ? ` · rejected ${rej.length}×` : ''}`, remarks: [rej.length ? `Rejected ${shortTime(rej[rej.length - 1].at)}${rej[rej.length - 1].by ? ' by ' + rej[rej.length - 1].by : ''}: ${rej[rej.length - 1].reason || 'no reason given'}` : '', d.remarks].filter(Boolean).join(' · '),
        before: { jpeg: d.pid ? await pdfJpeg(d.pid, 500) : null, lines: [`Found ${shortTime(d.foundAt)}${d.foundBy ? ` by ${d.foundBy}` : ''}`] } });
    }
    const times = M.items.flatMap((x) => [x.d.foundAt, x.d.fixedAt]).filter(Boolean).sort();
    const note = [{ text: `${rect.length - noEvidence.length} of ${rect.length} rectified items have an after photo taken in the app (live camera, GPS within ${fmtDist(PIN_LIMIT_M)} of the element).`, bold: true }];
    if (noEvidence.length) note.push({ text: `${noEvidence.length} item${noEvidence.length === 1 ? ' was' : 's were'} marked rectified without an after photo: #${noEvidence.map((x) => x.no).join(', #')}.`, tone: 'bad', bold: true });
    busy('Building PDF…');
    const pdf = window.PoleReports.rectificationPdf({
      title: 'PUNCHLIST RECTIFICATION REPORT', stageLong: `${STAGE_LONG[M.stage]} · status of contractor rectification`,
      footer: `${S.project} · rectification report`, footer2: exporterLine(),
      info: [['Project', S.project], ['Site / cluster', M.m.site], ['Contractor', M.m.contractor], ['Globe representative', M.m.globeRep],
        ['PAT reference', M.m.fromPat || (M.stage === 'PAT' ? S.project : '')], ['Report period', times.length ? `${fmtTime(times[0])} – ${fmtTime(times[times.length - 1])}` : ''],
        ['Generated', shortTime(new Date().toISOString())], ['Generated by', byLine() || M.m.inspector || ''], ['Recorded by', peopleText()]],
      summary: [['Deficiencies', total], ['Rectified', rect.length, rect.length ? 'blue' : ''], ['Of which verified', M.verified, M.verified ? 'good' : ''], ['Still open', open.length, open.length ? 'bad' : 'good'],
        ['Cleared', `${Math.round((rect.length / total) * 100)}%`, rect.length === total ? 'good' : ''], ['Average time to rectify', avg == null ? '—' : fmtDays(avg)]],
      note, progress: byDate, rectified: items, open: openItems,
      signers: ['Submitted by (contractor representative)', 'Verified by (Globe representative)', 'Noted by'],
      attach: await reportKmz(), logos: await formLogos(), // v2.23
    });
    offerResult(new Blob(pdf.output({ title: `${S.project} rectification report` }), { type: 'application/pdf' }), `${accFileBase(M)}_rectification_report.pdf`);
  }));

  async function statusIcon(color) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 48;
    const g = cv.getContext('2d');
    g.beginPath(); g.arc(24, 24, 18, 0, Math.PI * 2); g.fillStyle = color; g.fill(); g.lineWidth = 5; g.strokeStyle = '#ffffff'; g.stroke();
    return new Uint8Array(await (await new Promise((r) => cv.toBlob(r, 'image/png'))).arrayBuffer());
  }
  $('doAccKmz').addEventListener('click', () => guard(async () => {
    if (!needPoints()) return;
    const M = accModel();
    offerResult(await buildAccKmz(M, S.exp.kmzData !== false), accFileBase(M) + '.kmz');
  }));
  /** Acceptance KMZ: doc.kml for Google Earth first, then (withData) the PoleCam records and original photos for the next stage. */
  async function buildAccKmz(M, withData) {
    const E = S.exp, list = E.kmzBalloonPx > 0 ? accPhotoList(M, 'kmz') : [], files = [], byRec = {};
    for (let i = 0; i < list.length; i++) {
      busy(`Preparing photos ${i + 1} / ${list.length}`, i / list.length);
      const ph = await dbGet('photos', list[i].pid);
      if (!ph || !ph.clean) continue;
      files.push({ name: `files/photos/${list[i].name}`, data: await exportPhoto(list[i].rec, ph.clean, list[i].title, list[i].meta, { maxPx: E.kmzBalloonPx, stamp: E.kmzStamp, quality: 0.85 }) });
      (byRec[list[i].rec.id] = byRec[list[i].rec.id] || []).push(`photos/${list[i].name}`);
    }
    const icons = { Open: 'icons/open.png', Rectified: 'icons/rectified.png', Verified: 'icons/verified.png', OK: 'icons/ok.png' };
    for (const [k, path] of Object.entries(icons)) files.push({ name: `files/${path}`, data: await statusIcon(STATUS_COLORS[k]) });
    const recs = [], onPhoto = (r, f) => !!E.kmzStamp && (byRec[r.id] || []).length > 0 && (!E.stampFields || E.stampFields.includes(f));
    for (const r of M.recs) {
      let icon = null;
      if (E.kmzIconPx > 0) { const cp = coverPid(r), ph = cp && await dbGet('photos', cp).catch(() => null); if (ph && (ph.clean || ph.thumb)) { icon = `icons/${r.id}.jpg`; files.push({ name: `files/${icon}`, data: await iconJpeg(ph.clean || ph.thumb, E.kmzIconPx, STATUS_COLORS[recStatus(r)]) }); } }
      recs.push({ id: r.id, name: M.lab(r), title: `${M.lab(r)} · ${elemOf(r)} · ${STATUS_TEXT[recStatus(r)]}`, status: recStatus(r), lat: r.lat, lon: r.lon, icon,
        // coordinates and time are left out when the balloon photos already carry them in their stamp
        detailsHtml: [...attachText(r), ...(onPhoto(r, 'coords') ? [] : [`Coordinates: ${r.lat.toFixed(7)}, ${r.lon.toFixed(7)}`]), ...(onPhoto(r, 'time') ? [] : [`Captured: ${fmtTime(r.takenAt)}`])].map(C.xmlEsc).join('<br/>'),
        photos: byRec[r.id] || [],
        defs: M.items.filter((x) => x.r === r).map((x) => ({ no: x.no, text: `${x.d.cat}: ${x.d.item}${x.d.notes ? ' — ' + x.d.notes : ''}${defDone(x.d) && noPhotoWhy(x.d) ? ` — fixed, no photo: ${noPhotoWhy(x.d)}` : ''}`, sev: sevOf(x.d), status: defStatusOf(x.d) })) });
    }
    const kml = window.PoleReports.acceptanceKml(recs, { name: `${S.project} · ${M.stage}`, icons, exportedBy: exporterLine() });
    let data = withData ? await projectFiles(S.project, 'polecam/') : [];
    // v2.22: the KMZ lock; v2.23: the map part (doc.kml, its photos and icons) is sealed too, so an edit of the pins is seen
    if (withData) { const sealed = await sealFiles(data, 'polecam/', [{ name: 'doc.kml', data: kml }, ...files]); if (sealed) data = sealed; LOG.info('kmz.share', { sealed: !!sealed, files: data.length }); }
    busy('Building KMZ…', 1);
    return new Blob(C.makeZipParts([{ name: 'doc.kml', data: kml }, ...files, ...data]), { type: 'application/vnd.google-earth.kmz' });
  }

