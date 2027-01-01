/* G-eSAA · Splicing details · the Ask core (beta 7.33): no page here (the page is page/*.js, the joins and the sheets pipe.js).
   - A bridge that turns a project and the user's answers into the engine's model (splice.js): RUNs cut at closures, an ODF record
     within 45 m gives its site's FDU size, homings are sites, dummy NAPs are poles with a Dummy NAP, an existing cable that stops at a
     plain pole "leaves the map" and its homing is named once. Ask.fromApp(data) reads the app's project (window.__spliceHost.data()).
   - The questions (one plain question at a time), compute (the plan, the model, the questions, the issues) and locks (the fibers an
     export issues), for the page, the app's one PDF and SplicePipe alike.
   - [A1] a dummy NAP the main passes through splices like a closure; [A2] a bypass site (two ODFs joined by patch cords); [A3] an
     enclosure's mount (POLE: / HANDHOLE: …) from its record's own element and poleId, and a dummy NAP's pigtails (A.pig); [A4] the OTDR /
     OPM readings (A.read) for the FTP and the As-Built; "ODF" in the words ("FDU" only in naming IDs); [A5] (stage 31, F22) a way drawn
     on the page from an ODF through a bypass to another ODF (or a dummy NAP) is a connection of its own (a link 'x-<bypass>', its fibers
     patched P↔P at the bypass), unless it is a leg of the work.
   - Ask.PROJECTS: made-up sample projects shaped like the app's data (sites, codes, closure and cable IDs, coordinates and names all made up).
   Answers are kept by record id and cable fid, never by RUN number. Plain ES2015 for old Android WebViews and iOS Safari (no ?. or ??, no
   regex lookbehind). */
(function (root) {
  'use strict';
  var SP = root.Splice;

  /* =====================================================================================================
     MADE-UP PROJECTS
     ===================================================================================================== */
  var LAT0 = 12.4, LON0 = 122.3; /* a made-up spot; positions are given in metres east and north of it */
  function at(r, e, n) { r.lat = +(LAT0 + n / 111320).toFixed(6); r.lon = +(LON0 + e / 108730).toFixed(6); return r; }
  function siteR(id, name, code, st, e, n) { return at({ id: id, element: 'Site', poleId: name + ' / ' + code, status: st, siteKind: 'Tower', boq: {} }, e, n); }
  function odfR(id, size, st, e, n) { return at({ id: id, element: 'ODF', poleId: 'FDU_001', status: st, boq: { odf: size + 'F' } }, e, n); }
  function poleR(id, pid, e, n) { return at({ id: id, element: 'Pole', poleId: pid, status: 'Existing', boq: {} }, e, n); }
  function cloR(id, pid, cid, st, size, e, n) { var r = poleR(id, pid, e, n); r.closure = true; r.closureId = cid; r.boq = { clo: size + 'C', cloSt: st }; return r; }
  function hhR(id, pid, cid, st, size, e, n) { return at({ id: id, element: 'Handhole', poleId: pid, status: st, closure: true, closureId: cid, boq: { clo: size + 'C', cloSt: st } }, e, n); }
  function napR(id, pid, napId, st, e, n) { var r = poleR(id, pid, e, n); r.nap = true; r.napId = napId; r.boq = { napType: 'Dummy NAP', napSt: st }; return r; }
  function runR(fid, n, size, ex, path, len) { return { fid: fid, n: n, size: size, ex: !!ex, path: path, len: len }; }
  var SIGN = [{ name: 'DEMO SURVEYOR', role: 'PREPARED BY' }, { name: 'DEMO CHECKER', role: 'CHECKED BY' }, { name: 'DEMO APPROVER', role: 'APPROVED BY' }];
  function titleOf(n, site) { return { company: '', project: 'DEMO FIBER LINK', planId: 'PLAN-010' + n, site: site, exchange: 'DEMO EXCH', dwgNo: 'SPL-D0' + n, date: '', note: '', sign: SIGN }; }

  var PROJECTS = [
    { id: 'p1', name: 'One homing', about: 'A new site joined to one existing homing, through two new closures and an existing one.', site: 'ACACIA PARK', title: titleOf(1, 'ACACIA PARK'),
      records: [siteR('s1', 'ACACIA PARK', 'DMO101', 'New', 0, 0), odfR('o1', 48, 'New', 14, 18), cloR('c1', 'P-0101', '', 'New', 72, 30, 0), poleR('p2', 'P-0102', 700, 0),
        poleR('p3', 'P-0103', 1400, 0), cloR('c4', 'P-0104', '', 'New', 24, 2030, 0), poleR('p5', 'P-0105', 2600, 0), cloR('c6', 'P-0106', 'CL-0903', 'Existing', 72, 3230, 0),
        poleR('p7', 'P-0107', 3900, 0), siteR('s2', 'BAMBOO RIDGE', 'DMO201', 'Existing', 4630, 0), odfR('o2', 72, 'Existing', 4640, -22),
        siteR('s3', 'DURIAN HEIGHTS', 'DMO401', 'Existing', 2400, 1300), odfR('o3', 72, 'Existing', 2412, 1316)],
      runs: [runR('f101', 1, 72, false, ['s1', 'c1'], 30), runR('f102', 2, 12, false, ['c1', 'p2', 'p3', 'c4', 'p5', 'c6'], 3200), runR('f103', 3, 72, true, ['c6', 'p7', 's2'], 1400)] },
    { id: 'p2', name: 'Two legs, one new build', about: 'A new site on a branch: one leg to a homing that is being built now, one to an existing homing.', site: 'ACACIA PARK', title: titleOf(2, 'ACACIA PARK BRANCH'),
      records: [siteR('s4', 'CEDAR VALE', 'DMO301', 'New', 0, 0), cloR('c1', 'P-0201', '', 'New', 72, 30, 0), poleR('p2', 'P-0202', 700, 0), poleR('p3', 'P-0203', 1400, 0),
        hhR('h4', 'HH-0204', '', 'New', 24, 2030, 0), poleR('p5', 'P-0205', 2600, 0), cloR('c6', 'P-0206', 'CL-0903', 'Existing', 72, 3230, 0), poleR('p7', 'P-0207', 3900, 0),
        siteR('s2', 'BAMBOO RIDGE', 'DMO201', 'Existing', 4630, 0), odfR('o2', 72, 'Existing', 4640, -22), poleR('p8', 'P-0208', 2030, -250),
        siteR('s1', 'ACACIA PARK', 'DMO101', 'New', 2030, -500), odfR('o1', 48, 'New', 2044, -518)],
      runs: [runR('f201', 1, 72, false, ['s4', 'c1'], 30), runR('f202', 2, 12, false, ['c1', 'p2', 'p3', 'h4', 'p5', 'c6'], 3200), runR('f203', 3, 72, true, ['c6', 'p7', 's2'], 1400),
        runR('f204', 4, 72, false, ['h4', 'p8', 's1'], 500)] },
    { id: 'p3', name: 'Branch from an existing cable', about: 'An existing cable between two homings, a new branch from its closure. One homing is tested now, the other later.', site: 'ACACIA PARK', title: titleOf(3, 'ACACIA PARK TAP'),
      records: [siteR('s2', 'BAMBOO RIDGE', 'DMO201', 'Existing', 0, 0), odfR('o2', 72, 'Existing', 10, -20), poleR('p1', 'P-0301', 1200, 0), cloR('c2', 'P-0302', 'CL-0907', 'Existing', 72, 2400, 0),
        poleR('p3', 'P-0303', 3700, 0), siteR('s4', 'CEDAR VALE', 'DMO301', 'Existing', 5000, 0), odfR('o4', 72, 'Existing', 5012, -20), poleR('p4', 'P-0304', 2400, -150),
        siteR('s1', 'ACACIA PARK', 'DMO101', 'New', 2400, -300), odfR('o1', 48, 'New', 2414, -318)],
      runs: [runR('f301', 1, 72, true, ['s2', 'p1', 'c2', 'p3', 's4'], 5000), runR('f302', 2, 72, false, ['c2', 'p4', 's1'], 300)] },
    { id: 'p4', name: 'Two new routes, two homings', about: 'Two new cables from a new site to two closures on one existing cable, a leg to each homing.', site: 'ACACIA PARK', title: titleOf(4, 'ACACIA PARK TWO LEGS'),
      records: [siteR('s2', 'BAMBOO RIDGE', 'DMO201', 'Existing', 0, 0), odfR('o2', 72, 'Existing', 10, -20), poleR('p1', 'P-0401', 1000, 0), cloR('c2', 'P-0402', 'CL-0907', 'Existing', 72, 2000, 0),
        poleR('p3', 'P-0403', 3000, 0), cloR('c4', 'P-0404', 'CL-0908', 'Existing', 72, 4000, 0), poleR('p5', 'P-0405', 5000, 0), siteR('s4', 'CEDAR VALE', 'DMO301', 'Existing', 6000, 0),
        odfR('o4', 72, 'Existing', 6012, -20), siteR('s1', 'ACACIA PARK', 'DMO101', 'New', 3000, -450), odfR('o1', 48, 'New', 3014, -468), poleR('p6', 'P-0406', 2450, -260), poleR('p7', 'P-0407', 3550, -260)],
      runs: [runR('f401', 1, 72, true, ['s2', 'p1', 'c2', 'p3', 'c4', 'p5', 's4'], 6000), runR('f402', 2, 72, false, ['s1', 'p6', 'c2'], 500), runR('f403', 3, 72, false, ['s1', 'p7', 'c4'], 650)] },
    { id: 'p5', name: 'Small cell on a dummy NAP', about: 'A small cell fed from a new closure on an existing cable that leaves the map toward its homing.', site: 'SC-DMO-01', title: titleOf(5, 'SMALL CELL SC-DMO-01'),
      refNames: ['HILLTOP EXCHANGE', 'LAKESIDE EXCHANGE'],
      records: [poleR('p1', 'P-0501', 0, 0), poleR('p2', 'P-0502', 800, 0), poleR('p3', 'P-0503', 1700, 0), cloR('c4', 'P-0504', '', 'New', 24, 2600, 0), poleR('p5', 'P-0505', 2650, -90),
        napR('n6', 'P-0506', 'SC-DMO-01', 'New', 2700, -170)],
      runs: [runR('f501', 1, 72, true, ['p1', 'p2', 'p3', 'c4'], 2600), runR('f502', 2, 12, false, ['c4', 'p5', 'n6'], 180)] }
  ];

  /* =====================================================================================================
     THE BRIDGE: a project (records and RUNs) to the engine's points and cables
     ===================================================================================================== */
  function kindOf(r) {
    var el = r.element || 'Pole', b = r.boq || {};
    /* ([A2] demo 6: a bypass site: a site not in the build whose two ODFs are joined by patch cords; it passes a connection as a closure
       passes it, its "splices" the cords from ODF1's ports to ODF2's) */
    if (el === 'Site' && r.bypass) return 'closure';
    if (el === 'Site' || (el === 'ODF' && r._home)) return 'site'; /* (the app: an ODF with no tower site near is a homing itself, an exchange's FDU) */
    if (el === 'ODF') return 'odf';
    if ((el === 'Pole' || el === 'Handhole' || el === 'Manhole' || el === 'Service box') && (r.closure || r.closureId)) return 'closure';
    if (el === 'Pole' && (r.nap || r.napId) && /dummy/i.test(b.napType || '')) return 'dnap';
    return 'pole';
  }
  /* (stage 39, item 149) a NAP box's kind from its type: its splitters' ratio (1x8, 1:16, 2x1:8; else an LCP 1:4, a NAP 1:8) and how many (a Double: two) */
  /* (stage 40, item 153) the NAP box the plan draws for a NAP kind (the app's GeDxfTpl.napShape) (P.napSyms '<type>|new' or '|ex'); null: the splicing draws its own */
  function napSym(P, type, st) { var S = (P && P.napSyms) || {}, k = String(type || 'NAP 1x8') + '|' + (st === 'existing' ? 'ex' : 'new'), o = S[k]; return o && Array.isArray(o.prims) && o.prims.length && o.w > 0 && o.h > 0 ? o : null; }
  function napKind(t) { t = String(t || ''); var m = t.match(/1\s*[x:]\s*(\d+)/i), lcp = /lcp/i.test(t), r = m ? +m[1] : lcp ? 4 : 8;
    return { ratio: r >= 2 && r <= 64 ? r : lcp ? 4 : 8, n: /double|2\s*x\s*1\b|2\s*x\s*1\s*:/i.test(t) ? 2 : 1, lcp: lcp }; }
  function hav(a, b) {
    var t = Math.PI / 180, dLa = (b.lat - a.lat) * t, dLo = (b.lon - a.lon) * t;
    var s = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a.lat * t) * Math.cos(b.lat * t) * Math.sin(dLo / 2) * Math.sin(dLo / 2);
    return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(s)));
  }
  var stOf = function (v) { return /exist/i.test(String(v || '')) ? 'existing' : 'new'; };
  var isEndType = function (t) { return t === 'site' || t === 'dnap'; };
  /* (beta 7.74, the owner's drawing: DEMO9701_FDU_001, not the site's whole name before it) the site ID a name ends in (DEMO HILLSIDE DEMO9701), typed with no slash before it */
  function idIn(name) { var m = /\S\s+([A-Z]{2,5}\d{2,6}[A-Z]?)$/.exec(String(name || '')); return m ? m[1] : ''; }
  function splitName(s) { s = String(s || ''); var i = s.indexOf('/'); return i < 0 ? { name: s.trim().toUpperCase(), code: '' } : { name: s.slice(0, i).trim().toUpperCase(), code: s.slice(i + 1).trim().toUpperCase() }; }
  /* a position as the drawings print it: "lat, lon", 6 decimals (the owner); none: '' (the drawing prints TBF) */
  var llTxt = function (r) { return r && r.lat != null && r.lon != null && isFinite(r.lat) && isFinite(r.lon) && !(+r.lat === 0 && +r.lon === 0) ? (+r.lat).toFixed(6) + ', ' + (+r.lon).toFixed(6) : ''; };

  /* ([A3]) where an enclosure is attached, from its record: its element (Pole, Handhole …) and its poleId; none without an ID */
  function mountOf(r) { var id = String(r.poleId || '').trim(); return id ? { kind: String(r.element || 'Pole').toUpperCase(), id: id.toUpperCase() } : null; }
  function bridge(P) {
    if (P._B) return P._B;
    var by = {}, recs = P.records || [], runs = P.runs || [], points = [], ptBy = {};
    recs.forEach(function (r) { by[r.id] = r; });
    var add = function (p) { points.push(p); ptBy[p.id] = p; };
    var odfs = recs.filter(function (r) { return kindOf(r) === 'odf'; });
    /* proposed closures with no ID yet are C1, C2… in the order the cables meet them */
    var order = [], cName = {}, cNo = 0;
    runs.forEach(function (R) { R.path.forEach(function (id) { if (by[id] && kindOf(by[id]) === 'closure' && order.indexOf(id) < 0) order.push(id); }); });
    recs.forEach(function (r) { if (kindOf(r) === 'closure' && order.indexOf(r.id) < 0) order.push(r.id); });
    order.forEach(function (id) { var r = by[id]; cName[id] = r.bypass ? splitName(r.poleId).name || 'BYPASS SITE' : String(r.closureId || '').trim().toUpperCase() || (stOf((r.boq || {}).cloSt) === 'existing' ? String(r.poleId || 'CLOSURE').toUpperCase() : 'C' + (++cNo)); });
    recs.forEach(function (r) {
      var k = kindOf(r), b = r.boq || {};
      if (k === 'site') {
        var nm = splitName(r.poleId), best = null, bd = 45;
        if (r._home) { best = r; bd = 0; } /* an ODF that is its own homing: its own size, no search */
        else if (r._odf && by[r._odf]) { best = by[r._odf]; bd = hav(r, best); } /* the app: the ODF a cable leaves the site from (not a nearer one beside it) */
        else odfs.forEach(function (o) { var d = hav(r, o); if (d <= bd) { bd = d; best = o; } });
        var ports = best ? parseInt(String((best.boq || {}).odf || ''), 10) || 0 : 0;
        /* (stage 36, item 130) the ODF of the site's CEF plan (the app's record of it: cef): new or existing as the CEF has it, and where it stands (odfAt) */
        var cefO = best && best.cef && typeof best.cef === 'object' ? best.cef : null;
        add({ id: r.id, type: 'site', name: nm.name, code: nm.code, status: stOf(cefO ? best.status : r.status), ports: ports, odf: best ? best.id : '', odfDist: best ? Math.round(bd) : null, odfAt: cefO && cefO.label ? String(cefO.label) : '',
          fdu: r._home ? String(r.poleId || 'FDU_001').trim().toUpperCase() : r.fduId ? String(r.fduId).trim().toUpperCase() /* (Beta 7.34, item 61: an ODF placed on the page, its FDU ID as typed) */ : (nm.code || idIn(nm.name) || nm.name.replace(/[^A-Z0-9]+/g, '')) + '_' + (best && best.poleId ? String(best.poleId).toUpperCase() : 'FDU_001') });
      } else if (k === 'closure' && r.bypass) {
        /* the bypass site's two ODFs: its own (r._odfs) or the two nearest; ODF1 takes the first cable that reaches it, ODF2 the other */
        var bn = splitName(r.poleId), os = (r._odfs || []).map(function (i) { return by[i]; }).filter(Boolean);
        if (os.length < 2) os = odfs.filter(function (o) { return hav(r, o) <= 60; }).sort(function (u, v) { return hav(r, u) - hav(r, v); }).slice(0, 2);
        add({ id: r.id, type: 'closure', bypass: true, name: cName[r.id], code: bn.code, status: stOf(r.status), coords: llTxt(r), size: '', at: bn.code || '', where: 'Site',
          odfs: os.map(function (o, i) { return { id: o.id, name: 'ODF' + (i + 1), ports: parseInt(String((o.boq || {}).odf || ''), 10) || 0, status: stOf(o.status), fdu: o.fduId ? String(o.fduId).trim().toUpperCase() : (bn.code || bn.name.replace(/[^A-Z0-9]+/g, '')) + '_' + String(o.poleId || 'FDU_00' + (i + 1)).trim().toUpperCase(), label: o.fduLabel ? String(o.fduLabel).trim().toUpperCase() : '' }; }), later: !!r.later }); /* ([A2] demo 7: each ODF's FDU ID, as a site's: <site code>_<its record's ID>; Beta 7.34, item 60: as typed (fduId), its label (fduLabel)) */
      } else if (k === 'closure') add({ id: r.id, type: 'closure', name: cName[r.id], status: stOf(b.cloSt || r.status), coords: llTxt(r.cloPos && llTxt(r.cloPos) ? r.cloPos : r), size: b.clo || '', at: r.poleId || '', where: r.element || 'Pole', mount: mountOf(r) });
      else if (k === 'dnap') { var nid = String(r.napId || r.poleId || 'DUMMY NAP').trim().toUpperCase(); add({ id: r.id, type: 'dnap', name: nid, code: '', status: stOf(b.napSt || r.status), sym: napSym(P, 'Dummy NAP', stOf(b.napSt || r.status)), fdu: nid.replace(/[^A-Z0-9]+/g, '') + '_DNAP', ports: 0, at: r.poleId || '', where: r.element || 'Pole', mount: mountOf(r) }); }
    });
    /* (stage 39, item 149) each NAP box on a cable (r._naps: a pole's own boxes and the NAP pins standing on it): a point of its own beside its
       pole (<pole>~nap, <pole>~nap2), so a pole with a closure (or a dummy NAP) and a NAP shows both. It sits on one RUN passing the pole (one
       that goes on through it, else one that ends there), the cable cut there as at a closure: the main passes, a fiber drops to each splitter */
    var napAt = {}, napRun = {};
    recs.forEach(function (r) { if (!Array.isArray(r._naps) || !r._naps.some(Boolean)) return; var ids = [];
      r._naps.forEach(function (q, i) { if (!q) return; /* (one left out here: A.hide) */ var sid = r.id + '~nap' + (i ? i + 1 : ''), k = napKind(q.type), nm = String(q.id || '').trim().toUpperCase() || (k.lcp ? 'LCP' : 'NAP') + ' AT ' + String(r.poleId || r.id).trim().toUpperCase();
        by[sid] = Object.assign({}, r, { id: sid, _naps: null });
        add({ id: sid, type: 'nap', name: nm, status: stOf(q.st), kind: q.type, sym: napSym(P, q.type, stOf(q.st)), ratio: k.ratio, n: k.n, lcp: k.lcp, pole: r.id, src: q.src, pin: !!q.pin, at: r.poleId || '', where: r.element || 'Pole', mount: mountOf(r), coords: llTxt(r) }); ids.push(sid); });
      napAt[r.id] = ids;
      var best = null; runs.forEach(function (R) { var i = R.path.indexOf(r.id); if (i < 0) return; var mid = i > 0 && i < R.path.length - 1; if (!best || (mid && !best.mid)) best = { fid: R.fid, mid: mid }; });
      if (best) napRun[r.id] = best.fid; });
    /* its RUN's way with the NAP put in after its pole (before it at the RUN's last pole): no span between them, the spans, loops and AE/UG
       kept in step */
    var napIn = function (W, fid) {
      var P0 = W.path; if (!P0.some(function (id) { return napRun[id] === fid; })) return W;
      var N = [], sw = function (i) { return W.segW && i > 0 ? W.segW[i - 1] : null; }, sm = function (i) { return W.segM && i > 0 ? W.segM[i - 1] : ''; };
      P0.forEach(function (id, i) { var ins = napRun[id] === fid ? napAt[id] : null, lp = W.loopW ? W.loopW[i] : 0;
        if (ins && i === P0.length - 1 && i > 0) { ins.forEach(function (sid, j) { N.push({ id: sid, w: j ? 0 : sw(i), m: sm(i), l: 0 }); }); N.push({ id: id, w: 0, m: sm(i), l: lp }); return; }
        N.push({ id: id, w: sw(i), m: sm(i), l: lp }); if (ins) ins.forEach(function (sid) { N.push({ id: sid, w: 0, m: W.segM ? W.segM[i] || sm(i) : '', l: 0 }); }); });
      var o = { path: N.map(function (x) { return x.id; }), segW: W.segW ? N.slice(1).map(function (x) { return x.w; }) : null, loopW: W.loopW ? N.map(function (x) { return x.l; }) : null };
      if (W.segM) o.segM = N.slice(1).map(function (x) { return x.m; }); return o;
    };
    /* (stage 37, item 141, the owner: "deleting a closure on a plan generates a FDU on the splicing details. also worst i cannot delete it..")
       a plain pole where a cable ends and another cable ends or passes (a riser's pole too): the cables meet there with no closure (a
       closure deleted on the plan, or cables drawn to meet there). Not the far end of a cable (an existing FDU, NOT NAMED YET):
       a point of its own (type 'meet', its id the pole's, so the pieces keep the keys they had with the closure and its answers come back
       with it), a plain note on the drawing; no splicing there, no way through it. A cable passing that pole is not cut there. */
    var endN = {}, touch = {};
    runs.forEach(function (R) {
      var p = R.path.filter(function (id) { return !!by[id]; }); if (p.length < 2) return;
      p.forEach(function (id, i) { (touch[id] = touch[id] || {})[R.fid] = 1; if (i === 0 || i === p.length - 1) (endN[id] = endN[id] || {})[R.fid] = 1; });
    });
    var meet = {};
    Object.keys(endN).forEach(function (id) {
      var r = by[id]; if (!r || ptBy[id] || kindOf(r) !== 'pole' || Object.keys(touch[id]).length < 2) return;
      meet[id] = 1;
    });
    /* each RUN cut at the closures, sites and dummy NAPs on its way; a plain pole at either end means the cable leaves the map there */
    var pieces = [], pieceBy = {}, offEnds = [], offBy = {};
    runs.forEach(function (R) {
      var W = napIn(planW(R.path, function (id) { return !!by[id]; }, R.segW, R.loopW, R.segM), R.fid), path = W.path; if (path.length < 2) return;
      var cut = [], seg = [], total = 0;
      path.forEach(function (id, i) { if (i === 0 || i === path.length - 1 || ptBy[id]) cut.push(i); if (i) { var d = R.hand ? 0 : hav(by[path[i - 1]], by[id]); seg.push(d); total += d; } });
      /* (stage 29, item 77) the PMI's figure: each stretch as the plan writes its spans, with its loops (a loop at a closure: the stretch
         that ends there); a span the route has not: as measured. A cable placed by hand has no length from coordinates: as typed, or none (TBF). */
      var pl = W.segW ? function (i0, i1) { var t = 0; for (var s = i0; s < i1; s++) t += W.segW[s] != null ? +W.segW[s] : Math.round(seg[s]); for (var k = i0 === 0 ? 0 : i0 + 1; k <= i1; k++) t += +W.loopW[k] || 0; return t; } : null;
      for (var j = 0; j + 1 < cut.length; j++) {
        var i0 = cut[j], i1 = cut[j + 1], g = 0; for (var s = i0; s < i1; s++) g += seg[s];
        var rl = +R.len > 0 ? +R.len : total, len = pl ? pl(i0, i1) : R.hand ? (cut.length === 2 ? +R.len || 0 : 0) : total > 0 ? rl * g / total : rl / (cut.length - 1);
        var ends = [path[i0], path[i1]].map(function (id) {
          if (ptBy[id] || meet[id]) return id;
          var oid = 'off:' + id;
          if (!offBy[oid]) { offBy[oid] = { id: oid, pole: id, at: by[id].poleId || id, fid: R.fid, size: R.size, ex: !!R.ex }; offEnds.push(offBy[oid]); }
          return oid;
        });
        /* the app keys a piece by its cable and its two ends (it survives a RUN reversed or continued); the demo by its place on the RUN */
        var key = P.keys === 'ends' ? R.fid + '~' + ends.slice().sort().join('~') : R.fid + '.' + (j + 1);
        if (pieceBy[key]) key += '~' + (j + 1);
        var pc = { key: key, fid: R.fid, n: R.n, j: j + 1, of: cut.length - 1, from: ends[0], to: ends[1], size: R.size, fpt: +R.fpt > 0 ? +R.fpt : 12, status: R.ex ? 'existing' : 'new', len: R.dec ? Math.round(len * 10) / 10 : Math.round(len), path: path.slice(i0, i1 + 1) }; /* (stage 36, item 131: a CEF plan's UG cable, to 0.1 m as the CEF writes it) */ if (R.ex && R.main) pc.main = true; /* (Beta 7.34, items 64/65: set as the existing main) */
        if (P.app) { pc.cid = R.cid || ''; pc.sizes = R.sizes || null; pc.notSet = !!R.notSet; }
        if (methOf(R.meth)) pc.meth = methOf(R.meth); /* (stage 35, item 125) AE, UG or AE/UG (the app's, or set on its page: A.cmeth) */
        /* (stage 39, item 152) a piece that is partly AE and partly UG (a RUN going on as its UG cable): each part and its length, in order along it */
        if (W.segM) { var parts = [], ln = function (s) { return W.segW ? (W.segW[s] != null ? +W.segW[s] : Math.round(seg[s])) + (+W.loopW[s + 1] || 0) + (s === i0 && i0 === 0 ? +W.loopW[0] || 0 : 0) : seg[s]; };
          for (var s2 = i0; s2 < i1; s2++) { var m2 = W.segM[s2] || '', q2 = parts[parts.length - 1]; if (q2 && q2.m === m2) q2.len += ln(s2); else parts.push({ m: m2, len: ln(s2) }); }
          if (parts.length > 1 && parts.every(function (q) { return !!q.m; })) { var tot2 = parts.reduce(function (x, q) { return x + q.len; }, 0); pc.parts = parts.map(function (q) { var v = pl || !(tot2 > 0) ? q.len : len * q.len / tot2; return { m: q.m, len: R.dec ? Math.round(v * 10) / 10 : Math.round(v) }; }); pc.meth = 'AE/UG'; } }
        pieces.push(pc); pieceBy[pc.key] = pc;
      }
    });
    /* a dummy NAP is the end of the job (the owner): fed through a closure, a cable at it that goes elsewhere (not to a closure) goes on
       beyond it, not spliced in this job; what it reaches is shown plainly. onward: { <piece key>: <the dummy NAP's id> } */
    var onward = {};
    points.forEach(function (d) {
      if (d.type !== 'dnap') return;
      var at = pieces.filter(function (pc) { return pc.from === d.id || pc.to === d.id; });
      var feed = at.filter(function (pc) { var o = pc.from === d.id ? pc.to : pc.from; return ptBy[o] && ptBy[o].type === 'closure'; });
      /* ([A1] demo 5: since demo 4 a dummy NAP splices like a closure: the main through its pair port, one RUN in and out, goes on through it, in the job;
         P.dnapEnd: as before) */
      var main = function (pc) { return !P.dnapEnd && feed.some(function (f) { return f !== pc && String(f.fid) === String(pc.fid); }); };
      if (feed.length && feed.length < at.length) at.forEach(function (pc) { if (feed.indexOf(pc) < 0 && !main(pc)) onward[pc.key] = d.id; });
    });
    /* an ODF record beside the pole where a cable leaves the map (45 m) names that end */
    offEnds.forEach(function (e) {
      var pr = by[e.pole], best = null, bd = 45; if (!pr) return;
      recs.forEach(function (r) { if (kindOf(r) !== 'odf' || !isFinite(r.lat) || !isFinite(r.lon)) return; var d = hav(pr, r); if (d <= bd) { bd = d; best = r; } });
      if (best) { e.odf = best.id; e.odfName = String(best.poleId || 'ODF').trim().toUpperCase(); e.odfSt = stOf(best.status); }
    });
    /* a site beside the pole where a cable going on beyond a dummy NAP leaves the map (45 m; added there after Show on map): that cable ends
       at the site, which names the far end (its ODF is its FDU). It is past the job's end: never a start, a homing or a later leg here */
    Object.keys(onward).forEach(function (k) {
      var pc = pieceBy[k], side = pc.from === onward[k] ? 'to' : 'from', oid = pc[side], e = offBy[oid], pr = e && by[e.pole], best = null, bd = 45;
      if (!pr || !isFinite(pr.lat) || !isFinite(pr.lon)) return;
      points.forEach(function (p) {
        var r = by[p.id]; if (p.type !== 'site' || !r || r._home || !isFinite(r.lat) || !isFinite(r.lon)) return;
        if (pieces.some(function (x) { return x.from === p.id || x.to === p.id; })) return;
        var d = hav(pr, r); if (d <= bd) { bd = d; best = p; }
      });
      if (!best) return;
      pc[side] = best.id;
      if (!pieces.some(function (x) { return x.from === oid || x.to === oid; })) { offEnds.splice(offEnds.indexOf(e), 1); delete offBy[oid]; }
    });
    Object.keys(meet).forEach(function (id) { var r = by[id]; if (!pieces.some(function (pc) { return pc.from === id || pc.to === id; })) return;
      add({ id: id, type: 'meet', name: String(r.poleId || 'POLE').trim().toUpperCase(), status: 'new', coords: llTxt(r), at: r.poleId || '', where: r.element || 'Pole', mount: mountOf(r) }); });
    P._B = { P: P, by: by, points: points, ptBy: ptBy, pieces: pieces, pieceBy: pieceBy, offEnds: offEnds, offBy: offBy, runs: runs, onward: onward, beyond: {} };
    return P._B;
  }

  /* =====================================================================================================
     THE APP'S PROJECT (modules/splice/splice.html, in a frame over G-eSAA): what app.js sends (records and RUNs) to the bridge's project.
     It fixes where the app's data differ from the demo's: a Closure pin or a dummy-NAP pin stands on its pole; a closure or dummy NAP
     with no state is new (as the app draws it); a pole's second box can be the dummy NAP; an ODF on a cable's path stands for its tower
     site, or is a homing itself when no site is near (an exchange's FDU); an OLT site is Broadband (later): a plain point for now.
     ===================================================================================================== */
  var dummyT = function (t) { return /dummy/i.test(t || ''); };
  /* (stage 29, item 77) a run's lengths as the PMI counts them (the app's segW: each span as the plan writes it, loopW: its loops at each
     point), kept in step with its path when points are left out (a left-out point's spans and loops go to the next stretch) */
  /* (stage 35, item 125) a cable's placement: AE (aerial), UG (underground), AE/UG (both on its way); anything else: not known ('') */
  function methOf(v) { v = String(v || '').toUpperCase().replace(/\s+/g, ''); return v === 'AE' || v === 'UG' || v === 'AE/UG' ? v : v === 'UG/AE' ? 'AE/UG' : ''; }
  function planW(p0, keep, segW, loopW, segM) {
    var ok = Array.isArray(segW) && segW.length === p0.length - 1, P = [], S = [], L = [], acc = 0, accOK = true;
    /* (stage 39, item 152) segM: each span's AE or UG (a RUN connected to another, AE to UG): kept with its stretch (a left-out point's span: the first) */
    var okM = Array.isArray(segM) && segM.length === p0.length - 1, M = [], m0 = null;
    p0.forEach(function (id, i) {
      if (i && ok) { var w = segW[i - 1]; if (w == null) accOK = false; else acc += +w || 0; }
      if (i && okM && m0 == null) m0 = segM[i - 1];
      if (!keep(id)) { if (ok && Array.isArray(loopW)) acc += +loopW[i] || 0; return; }
      if (P.length) { S.push(accOK ? acc : null); if (okM) M.push(m0 || ''); } acc = 0; accOK = true; m0 = null; P.push(id); L.push(ok && Array.isArray(loopW) ? +loopW[i] || 0 : 0);
    });
    var o = ok ? { path: P, segW: S, loopW: L } : { path: P, segW: null, loopW: null }; if (okM) o.segM = M; return o;
  }
  /* (stage 39, item 152, the owner: "AE to UG same cable must be allow to be connected only without a closure") two RUNs the app says go on as one
     there (d.conn: { id, a, b }: an AE cable going on underground as its UG cable, Connected on the plan, no closure): one cable on this page, its
     way through that point (the lower RUN's id, number, cable ID first), each span keeping its own AE or UG (segM) so each piece says its parts and
     their lengths ([E71]) */
  function connRuns(list, conn) {
    (Array.isArray(conn) ? conn : []).forEach(function (c) {
      if (!c || typeof c !== 'object') return; var id = String(c.id), F = function (f) { return list.filter(function (R) { return String(R.fid) === String(f); })[0]; }, a = F(c.a), b = F(c.b);
      if (!a || !b || a === b || a.ex || b.ex) return; if ((+b.n || 0) < (+a.n || 0)) { var t0 = a; a = b; b = t0; }
      var pa = (a.path || []).map(String), pb = (b.path || []).map(String);
      var side = function (P) { return P[P.length - 1] === id ? 'end' : P[0] === id ? 'start' : ''; }, sa = side(pa), sb = side(pb); if (!sa || !sb || pa.length < 2 || pb.length < 2) return;
      var segs = function (R, P) { return Array.isArray(R.segW) && R.segW.length === P.length - 1 ? R.segW.slice() : null; }, lps = function (R, P) { return Array.isArray(R.loopW) && R.loopW.length === P.length ? R.loopW.slice() : null; };
      var mOf = function (R) { var v = String(R.meth || '').toUpperCase(); return v === 'AE' || v === 'UG' ? v : ''; };
      var A = { P: pa, S: segs(a, pa), L: lps(a, pa), M: Array.isArray(a.segM) && a.segM.length === pa.length - 1 ? a.segM.slice() : pa.slice(1).map(function () { return mOf(a); }) };
      var B = { P: pb, S: segs(b, pb), L: lps(b, pb), M: Array.isArray(b.segM) && b.segM.length === pb.length - 1 ? b.segM.slice() : pb.slice(1).map(function () { return mOf(b); }) };
      var rev = function (X) { return { P: X.P.slice().reverse(), S: X.S ? X.S.slice().reverse() : null, L: X.L ? X.L.slice().reverse() : null, M: X.M.slice().reverse() }; };
      if (sa === 'start') A = rev(A); if (sb === 'end') B = rev(B);
      var o = Object.assign({}, a, { path: A.P.concat(B.P.slice(1)), segW: A.S && B.S ? A.S.concat(B.S) : null, segM: A.M.concat(B.M), len: (+a.len || 0) + (+b.len || 0), cid: a.cid || b.cid || '', notSet: !!(a.notSet || b.notSet), conn: (a.conn || []).concat([id]) });
      o.loopW = A.L && B.L ? A.L.slice(0, -1).concat([(+A.L[A.L.length - 1] || 0) + (+B.L[0] || 0)], B.L.slice(1)) : null;
      if (a.lenM != null || b.lenM != null) o.lenM = (+a.lenM || 0) + (+b.lenM || 0);
      var ms = o.segM.filter(function (m, i, s) { return m && s.indexOf(m) === i; }); o.meth = ms.length > 1 ? 'AE/UG' : ms[0] || a.meth || '';
      list.splice(list.indexOf(a), 1, o); list.splice(list.indexOf(b), 1);
    });
    return list;
  }
  function fromApp(d) {
    d = d || {};
    /* the sites first (a new tower site is where the splicing starts, before a small cell), then as the app lists them */
    var rank = function (r) { return r.element === 'Site' ? 0 : r.element === 'ODF' ? 1 : 2; };
    var recs = (d.records || []).map(function (r, i) { var o = JSON.parse(JSON.stringify(r)); o.boq = o.boq || {}; o._i = i; return o; })
      .sort(function (a, b) { return rank(a) - rank(b) || a._i - b._i; }), by = {};
    recs.forEach(function (r) { delete r._i; });
    recs.forEach(function (r) { by[r.id] = r; });
    var runs = connRuns((d.runs || []).slice(), d.conn).map(function (R) {
      var W = planW((R.path || []).map(String), function (id) { return !!by[id]; }, R.segW, R.loopW, R.segM);
      return { fid: String(R.fid), n: +R.n || 0, size: +R.size || 0, ex: !!R.ex, cab: String(R.cab || ''), fpt: +R.fpt === 6 ? 6 : 12, cid: String(R.cid || ''), len: +R.len || 0, notSet: !!R.notSet, meth: methOf(R.meth),
        sizes: Array.isArray(R.sizes) && R.sizes.length ? R.sizes.slice() : null, path: W.path, segW: W.segW, loopW: W.loopW, segM: W.segM || null, dec: !!R.dec, cef: R.cef ? String(R.cef) : '', cable: R.cef ? String(R.cable || '') : '' }; /* (stage 36, item 131: a CEF plan's UG cable) */
    }).map(function (R) { var c = ((d.runs || []).filter(function (X) { return String(X.fid) === R.fid; })[0] || {}).cut; if (R.cef && c && typeof c === 'object' && c.run && c.site && c.clo) R.cut = { run: String(c.run), site: String(c.site), clo: String(c.clo) }; return R; }); /* (the RUN it cuts at the site) */
    var onPath = {}, notes = [], folded = {}, pins = {}; /* folded: a pin (closure, dummy NAP, ODF) shown as the pole or site it stands for; pins: the pins on a pole */
    runs.forEach(function (R) { R.path.forEach(function (id) { onPath[id] = 1; }); });
    /* Broadband comes later: an OLT site is a plain point (a cable that ends there leaves the map) */
    recs.forEach(function (r) { if (r.element === 'Site' && r.siteKind === 'OLT') { r.element = 'OLT'; if (notes.indexOf('olt') < 0) notes.push('olt'); } });
    /* (stage 39, item 149, the owner: "added a LCP 1:4 ... it does insert on the cable but does not appear on the splicing details") every NAP box
       on a pole (not a dummy NAP: NAP 1x8, 1x16, Double NAP, LCP 1x4, Double LCP 2x1:8 ...), its first and second box: r._naps (a NAP pin standing on
       its pole joins them below) */
    recs.forEach(function (r) { var b = r.boq, L = [];
      if (r.element === 'NAP' || r.element === 'Site' || r.element === 'ODF' || r.element === 'Closure') return;
      if ((r.nap || r.napId) && !dummyT(b.napType)) L.push({ src: r.id + ':nap', id: String(r.napId || ''), type: String(b.napType || 'NAP'), st: b.napSt || '' });
      if ((r.nap2 || r.nap2Id) && !dummyT(b.nap2Type)) L.push({ src: r.id + ':nap2', id: String(r.nap2Id || ''), type: String(b.nap2Type || 'NAP'), st: b.nap2St || '' });
      if (L.length) r._naps = L; });
    /* a closure or dummy NAP with no state set is new, as the app treats it; a pole's second box that is the dummy NAP */
    recs.forEach(function (r) {
      var b = r.boq;
      if ((r.closure || r.closureId) && !b.cloSt) b.cloSt = 'New';
      if ((r.nap || r.napId) && dummyT(b.napType)) { if (!b.napSt) b.napSt = 'New'; }
      else if ((r.nap2 || r.nap2Id) && dummyT(b.nap2Type)) { r.nap = true; r.napId = r.nap2Id || ''; b.napType = 'Dummy NAP'; b.napSt = b.nap2St || 'New'; }
    });
    /* a Closure pin or a dummy-NAP pin stands on the nearest pole of a cable within 30 m (as the Drawing draws it) */
    var poles = recs.filter(function (r) { return r.element === 'Pole' && onPath[r.id]; });
    recs = recs.filter(function (r) {
      var dn = r.element === 'NAP' && dummyT(r.boq.napType), nb = r.element === 'NAP' && !dn; /* ((item 149) nb: a NAP box's pin) */
      if (r.element !== 'Closure' && r.element !== 'NAP') return true;
      var best = null, bd = 30; poles.forEach(function (q) { var x = hav(r, q); if (x < bd) { bd = x; best = q; } }); if (!best) return false;
      var st = r.status === 'Existing' ? 'Existing' : 'New'; folded[r.id] = best.id;
      var pin = pins[best.id] = pins[best.id] || {};
      if (nb) { (best._naps = best._naps || []).push({ src: r.id, id: String(r.napId || r.poleId || ''), type: String(r.boq.napType || 'NAP'), st: r.status || r.boq.napSt || '', pin: true }); (pin.nap = pin.nap || []).push(r.id); return false; }
      if (r.element === 'Closure') { if (!(best.closure || best.closureId)) { best.closure = true; best.closureId = r.closureId || r.poleId || ''; best.boq.clo = r.boq.clo || best.boq.clo || ''; best.boq.cloSt = st; best.cloPos = { lat: r.lat, lon: r.lon }; pin.closure = r.id; } }
      else if (!((best.nap || best.napId) && dummyT(best.boq.napType))) { best.nap = true; best.napId = r.napId || r.poleId || ''; best.boq.napType = 'Dummy NAP'; best.boq.napSt = st; pin.dnap = r.id; }
      return false;
    });
    /* an ODF on a cable's path stands for its tower site (45 m); with no site near (an exchange's FDU) it is a homing itself */
    var sites = recs.filter(function (r) { return r.element === 'Site'; });
    recs.forEach(function (r) {
      if (r.element !== 'ODF' || !onPath[r.id]) return; var best = null, bd = 45;
      sites.forEach(function (s) { var x = hav(r, s); if (x <= bd) { bd = x; best = s; } });
      if (!best) { r._home = true; return; }
      folded[r.id] = best.id;
      if (!best._odf || bd < best._odfD) { best._odf = r.id; best._odfD = bd; } /* the site's FDU is the ODF its cable leaves from (the nearest such), not any ODF beside it */
      runs.forEach(function (R) { R.path = R.path.map(function (id) { return id === r.id ? best.id : id; }).filter(function (id, i, a) { return !i || id !== a[i - 1]; }); });
    });
    /* a pole with a closure and a dummy NAP: the page draws the closure (the cables are joined there); the dummy NAP is said, not drawn */
    var both = [];
    recs.forEach(function (r) { if (kindOf(r) === 'closure' && (r.nap || r.napId) && dummyT(r.boq.napType)) both.push(String(r.poleId || r.closureId || r.id).toUpperCase()); });
    if (both.length) notes.push('both:' + both.join(', '));
    var out = { id: String(d.id || d.name || 'project'), name: String(d.name || ''), site: d.site || '', title: d.title || {}, refNames: d.refNames || [],
      records: recs, runs: runs.filter(function (R) { return R.path.length > 1; }), app: true, keys: 'ends', notes: notes, folded: folded, pins: pins,
      meet: d.meet && typeof d.meet === 'object' ? JSON.parse(JSON.stringify(d.meet)) : {},
      napSyms: d.napSyms && typeof d.napSyms === 'object' ? JSON.parse(JSON.stringify(d.napSyms)) : {} }; /* ((stage 40, item 153) each NAP kind as the plan draws it: GeDxfTpl.napShape) */ /* (stage 38, item 147) where cables end with no closure, the app's rule: { id: { join, dn, same } } */
    /* (stage 36, item 131) the project as it was without the CEF plans' closures and UG cables (d.cefWas: those records and RUNs before; a
       record the CEF added: null), for the site's answers carried over (SplicePipe.open) */
    var W = d.cefWas; if (W && typeof W === 'object' && W.recs && W.runs) {
      var has = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
      out.cefOld = fromApp(Object.assign({}, d, { cefWas: null, cef: null,
        records: (d.records || []).filter(function (r) { return !has(W.recs, r.id) || W.recs[r.id]; }).map(function (r) { return has(W.recs, r.id) ? W.recs[r.id] : r; }),
        runs: (d.runs || []).filter(function (R) { return !R.cef; }).map(function (R) { return has(W.runs, R.fid) && W.runs[R.fid] ? Object.assign({}, R, W.runs[R.fid]) : R; }) }));
    }
    return out;
  }

  /* the project's own records, edited from the drawing (one source of truth). D = { odf: { <ODF record id>: ports }, run: { <fid>: { size, fpt } } }:
     in the app these are the ODF record's size (boq.odf) and the cable RUN's size and fibers per buffer; here they are written into the made-up
     project's records and RUNs, so the bridge, the engine, the drawing and the counts all read them from there, like any other record. */
  var ODF_SIZES = [12, 24, 48, 72, 144, 288], CABLE_SIZES = [12, 24, 48, 72, 96, 144, 288], FPTS = [12, 6];
  function freshData() { return { odf: {}, run: {} }; }
  /* saved data from this browser, checked; anything odd is left out, an old save without it gives none */
  function cleanData(d) {
    var D = freshData(); if (!d || typeof d !== 'object') return D;
    Object.keys(d.odf || {}).forEach(function (k) { var v = Math.round(+d.odf[k]); if (v >= 1 && v <= 2000) D.odf[k] = v; });
    Object.keys(d.run || {}).forEach(function (k) {
      var r = d.run[k] || {}, o = {}, sz = Math.round(+r.size), f = Math.round(+r.fpt);
      if (sz >= 2 && sz <= 576) o.size = sz; if (FPTS.indexOf(f) >= 0) o.fpt = f; if (o.size || o.fpt) D.run[k] = o;
    });
    return D;
  }
  function applyData(P, D) {
    D = D || freshData(); var key = JSON.stringify(D); if (P._dataKey === key && P._base) return;
    if (!P._base) P._base = { records: JSON.parse(JSON.stringify(P.records)), runs: JSON.parse(JSON.stringify(P.runs)) };
    var recs = JSON.parse(JSON.stringify(P._base.records)), runs = JSON.parse(JSON.stringify(P._base.runs));
    recs.forEach(function (r) { var v = (D.odf || {})[r.id]; if (v && kindOf(r) === 'odf') r.boq = Object.assign({}, r.boq, { odf: v + 'F' }); });
    runs.forEach(function (R) { var v = (D.run || {})[R.fid]; if (!v) return; if (v.size) R.size = v.size; if (v.fpt) R.fpt = v.fpt; });
    P.records = recs; P.runs = runs; P._dataKey = key; delete P._B;
  }
  /* the made-up project as it came (before any edit): to tell an edit back to the original from a real change */
  function baseOf(P) { if (!P._base) applyData(P, freshData()); return P._base; }

  /* what the cables going on beyond a dummy NAP reach (and on from there, up to the next dummy NAP): past the job's end, whatever the start */
  function pastOf(B) {
    if (B._past) return B._past;
    var adj = {}, past = {};
    B.pieces.forEach(function (c) { (adj[c.from] = adj[c.from] || []).push(c.to); (adj[c.to] = adj[c.to] || []).push(c.from); });
    Object.keys(B.onward).forEach(function (k) {
      var pc = B.pieceBy[k], d = B.onward[k], q = [pc.from === d ? pc.to : pc.from];
      while (q.length) { var v = q.shift(); if (past[v] || v === d) continue; past[v] = 1; if (typeOf(B, v) === 'dnap') continue; (adj[v] || []).forEach(function (o) { if (!past[o]) q.push(o); }); }
    });
    B._past = past; return past;
  }
  /* the new sites and dummy NAPs a job can start from: not past a dummy NAP (the job ends there); those with a cable first */
  function startsOf(B) {
    var past = pastOf(B), cab = {};
    B.pieces.forEach(function (c) { cab[c.from] = 1; cab[c.to] = 1; });
    var news = B.points.filter(function (p) { return isEndType(p.type) && p.status === 'new' && !past[p.id]; });
    /* (stage 31, F6: ODF → closure → ODF, two existing exchanges joined by a new cable: no new site to start from; the ends a cable reaches) */
    if (!news.length) return B.points.filter(function (p) { return isEndType(p.type) && cab[p.id] && !past[p.id]; });
    return news.filter(function (p) { return cab[p.id]; }).concat(news.filter(function (p) { return !cab[p.id]; }));
  }

  /* the answers of a fresh project: the start is picked for the user (the only new site, or the project's site) */
  function freshAnswers(P) {
    /* (not a site that only a cable going on beyond a dummy NAP reaches: the job ends at the dummy NAP; a site with a cable before one with none) */
    var B = bridge(P), news = startsOf(B);
    var pick = news.filter(function (p) { return p.name === String(P.site || '').toUpperCase(); })[0] || news[0] || B.points.filter(function (p) { return isEndType(p.type); })[0];
    var A = { v: 1, start: pick ? pick.id : '', started: false, off: {}, to: [], later: [], toDone: false, count: 0, counts: {}, countDone: false, size: {}, split: {}, testedDone: false,
      live: {}, tubes: {}, draft: { live: {}, tubes: {} }, legs: {}, ids: {}, coords: {}, locked: false };
    if (P.app) A.tfpt = {}; /* the app: the fibers per buffer each cable's ticked buffers were counted in (the RUN's size travels on its own) */
    return A;
  }
  /* the name of any end, an off-map one included */
  function nameOf(B, A, id) {
    if (!id) return '';
    if (id.indexOf('off:') === 0) { var e = B.offBy[id]; return String((e && A.off[e.pole]) || '').trim().toUpperCase() || (e && e.odfName) || (e && B.beyond[id] ? 'POLE ' + String(e.at).toUpperCase() : 'NOT NAMED YET'); }
    var p = B.ptBy[id]; return p ? p.name : id;
  }
  function typeOf(B, id) { return id && id.indexOf('off:') === 0 ? 'site' : (B.ptBy[id] || {}).type; }
  function isExistingEnd(B, id) { if (!id) return false; if (id.indexOf('off:') === 0) return true; var p = B.ptBy[id]; return !!p && isEndType(p.type) && p.status === 'existing'; }

  /* the homings and dummy NAPs the cables reach from the start, through closures only (never through another site), nearest by cable first */
  function reachOf(B, A) {
    var adj = {}, s = A.start, dist = {}, done = {};
    var passDn = function (id) { if (B.P && B.P.dnapEnd) return false; var by = {}, n = false; B.pieces.forEach(function (c) { if (c.from === id || c.to === id) { by[c.fid] = (by[c.fid] || 0) + 1; if (by[c.fid] >= 2) n = true; } }); return n; };
    B.pieces.forEach(function (c) { (adj[c.from] = adj[c.from] || []).push({ o: c.to, len: c.len, key: c.key }); (adj[c.to] = adj[c.to] || []).push({ o: c.from, len: c.len, key: c.key }); });
    var ends = B.points.filter(function (p) { return isEndType(p.type); }).map(function (p) { return p.id; }).concat(B.offEnds.map(function (e) { return e.id; }));
    var named = function (id) { return id.indexOf('off:') !== 0 || !!String(A.off[B.offBy[id].pole] || '').trim(); };
    if (!s) { B.beyond = {}; return { dist: {}, list: [], none: [], unnamed: [], beyond: {} }; }
    dist[s] = 0;
    for (;;) {
      var u = null; Object.keys(dist).forEach(function (k) { if (!done[k] && (u === null || dist[k] < dist[u])) u = k; });
      if (u === null) break; done[u] = true;
      if (u !== s && typeOf(B, u) !== 'closure' && typeOf(B, u) !== 'nap' && !(typeOf(B, u) === 'dnap' && passDn(u))) continue; /* ([A1] demo 5: on through a dummy NAP the main passes; (stage 39, item 149) and a NAP box) */
      /* (stage 31, S2b: a dummy NAP the work starts at is not the end of a job fed through a closure: a closure added on one of its cables
         leaves its other cables in the work) */
      (adj[u] || []).forEach(function (e) { if (B.onward[e.key] === u && u !== s) return; var d = dist[u] + e.len; if (dist[e.o] == null || d < dist[e.o]) dist[e.o] = d; });
    }
    /* beyond a dummy NAP: what its onward cables reach (and on from there) that the start does not reach otherwise */
    var bey = {};
    Object.keys(B.onward).forEach(function (k) {
      var pc = B.pieceBy[k], d = B.onward[k], q = d === s ? [] : [pc.from === d ? pc.to : pc.from];
      while (q.length) {
        var v = q.shift(); if (bey[v] || v === d || v === s || dist[v] != null) continue; bey[v] = 1;
        if (typeOf(B, v) === 'dnap') continue;
        (adj[v] || []).forEach(function (e) { if (!bey[e.o]) q.push(e.o); });
      }
    });
    B.beyond = bey;
    ends = ends.filter(function (id) { return !bey[id]; });
    var list = ends.filter(function (id) { return id !== s && dist[id] != null && named(id); }).sort(function (x, y) { return dist[x] - dist[y]; });
    var none = ends.filter(function (id) { return id !== s && dist[id] == null && named(id); }), D = {};
    list.forEach(function (id) { D[id] = dist[id]; });
    var un = ends.filter(function (id) { return id !== s && dist[id] != null && !named(id); }), UD = {};
    un.forEach(function (id) { UD[id] = dist[id]; });
    return { dist: D, list: list, none: none, unnamed: un, unnamedDist: UD, beyond: bey };
  }
  var tubesOf = function (A, fid) { return A.tubes[fid] != null ? A.tubes[fid] : (A.draft.tubes[fid] || []); };
  var liveOf = function (A, id) { return A.live[id] != null ? A.live[id] : A.draft.live[id] != null ? A.draft.live[id] : '?'; };
  function defaultCount(B, A) { return typeOf(B, A.start) === 'dnap' || (A.to || []).some(function (t) { return typeOf(B, t) === 'dnap'; }) ? 2 : 6; }
  function countOf(B, A, legId) { return +A.counts[legId] || +A.count || defaultCount(B, A); }
  /* [A5] (stage 31, F22, the tester: "ODF → bypass → ODF made by hand must carry its fibers end to end") each bypass's two cable ends (ODF1's, ODF2's: in
     the order of the pieces, as its page) followed outward along their own cable through closures, and on through another bypass, to an
     ODF or a dummy NAP at each side. A way with a cable placed on this page is the user's: one connection from end to end, its fibers patched
     P↔P at each bypass on it (the app's choice, changed on the bypass's page). A way already a leg of the work is that leg. */
  function handWays(B, A) {
    var cvr = {}; (((A.canvas || {}).runs) || []).forEach(function (R) { cvr[R.fid] = 1; }); if (!Object.keys(cvr).length) return [];
    var at = {}, ord = {}; B.pieces.forEach(function (c, i) { ord[c.key] = i; [c.from, c.to].forEach(function (id) { (at[id] = at[id] || []).push(c); }); });
    var byp = function (id) { var p = B.ptBy[id]; return !!(p && p.bypass); };
    var sides = function (id) { return (at[id] || []).slice().sort(function (x, y) { return ord[x.key] - ord[y.key]; }).slice(0, 2); };
    var walk = function (from, c) {
      var via = [], hand = !!cvr[c.fid], seen = {};
      for (var n = 0; n < 64; n++) {
        var q = c.from === from ? c.to : c.from, p = B.ptBy[q]; if (!p || seen[q]) return null; seen[q] = 1;
        if (isEndType(p.type)) return { end: q, via: via, hand: hand };
        var nx = null;
        if (byp(q)) { var S = sides(q); if (S.length === 2 && S.indexOf(c) >= 0) nx = S[0] === c ? S[1] : S[0]; }
        else if (p.type === 'closure' || p.type === 'nap') nx = (at[q] || []).filter(function (o) { return o !== c && o.fid === c.fid; })[0] || null;
        if (!nx) return null; via.push(q); from = q; c = nx; hand = hand || !!cvr[c.fid];
      }
      return null;
    };
    var out = [], seen = {};
    B.points.forEach(function (p) {
      if (!p.bypass) return; var S = sides(p.id); if (S.length !== 2) return;
      var w1 = walk(p.id, S[0]), w2 = walk(p.id, S[1]); if (!w1 || !w2 || w1.end === w2.end || !(w1.hand || w2.hand)) return;
      var via = w1.via.slice().reverse().concat([p.id], w2.via), a = w1.end, b = w2.end, pa = B.ptBy[a], pb = B.ptBy[b];
      /* (it starts at the work's start, else at a new end, else at ODF1's side) */
      if (b === A.start || (a !== A.start && pb.status === 'new' && pa.status !== 'new')) { var t = a; a = b; b = t; via.reverse(); }
      var k = [a, b].sort().join('|') + '|' + via.slice().sort().join(','); if (seen[k]) return; seen[k] = 1;
      out.push({ id: 'x-' + via.filter(byp)[0], a: a, b: b, via: via });
    });
    return out;
  }
  function legIdsOf(A) { var seen = {}; return (A.to || []).concat(A.later || []).filter(function (t) { if (seen[t]) return false; seen[t] = true; return true; }); }

  /* (stage 39, item 149) where a NAP box's fibers come from: the work's ends (its homings, its start) its cable reaches through closures and other
     NAP boxes, an existing homing first, the nearest by cable; '' none */
  function napFeed(B, A, id) { return napWay(B, A, id).h; }
  /* (stage 40, item 153) the same, with how far it is (d) and the LCPs on the way from the box to it (lcps, the nearest the box first) */
  function napWay(B, A, id) {
    var adj = {}, dist = {}, done = {}, prev = {}; dist[id] = 0;
    B.pieces.forEach(function (c) { (adj[c.from] = adj[c.from] || []).push({ o: c.to, len: +c.len || 0 }); (adj[c.to] = adj[c.to] || []).push({ o: c.from, len: +c.len || 0 }); });
    for (;;) { var u = null; Object.keys(dist).forEach(function (k) { if (!done[k] && (u === null || dist[k] < dist[u])) u = k; }); if (u === null) break; done[u] = 1;
      var t = typeOf(B, u); if (u !== id && t !== 'closure' && t !== 'nap') continue; if (u !== id && B.ptBy[u] && B.ptBy[u].bypass) continue;
      (adj[u] || []).forEach(function (e) { var d = dist[u] + e.len + 0.001; if (dist[e.o] == null || d < dist[e.o]) { dist[e.o] = d; prev[e.o] = u; } }); }
    var cand = legIdsOf(A).concat([A.start]).filter(function (t, i, a) { return t && a.indexOf(t) === i && dist[t] != null; });
    var ex = cand.filter(function (t) { return isExistingEnd(B, t); }), h = (ex.length ? ex : cand).sort(function (x, y) { return dist[x] - dist[y]; })[0] || '', L = [];
    for (var x = h ? prev[h] : null, k = 0; x && x !== id && k < 9999; x = prev[x], k++) { var q = B.ptBy[x]; if (q && q.type === 'nap' && q.lcp) L.push(x); }
    return { h: h, d: h ? dist[h] : 0, lcps: L.reverse() };
  }
  /* (stage 40, item 153, the owner's reference: an LCP 1:4 whose outputs feed the NAPs further on, each a 1:16) the NAP boxes an LCP's outputs feed:
     each NAP box (not an LCP) on the work's cables from the nearest LCP before it (between it and its homing) with an output free, the boxes taken
     in order from the homing, as many outputs as its splitters; A.napFrom[id]: 'home' (its own fiber from the homing) or an LCP before it (changed
     on its page). Returns { src: { <box>: <lcp> }, ord: the fed boxes in order from the homing } */
  function napSrcs(B, A, R, pts) {
    var src = {}, used = {}, info = [], nf = A.napFrom && typeof A.napFrom === 'object' ? A.napFrom : {};
    pts.forEach(function (o) { if (!o.nap || o.nap.lcp || R.beyond[o.id]) return; var w = napWay(B, A, o.id); if (!w.h) return;
      info.push({ id: o.id, n: o.nap.n || 1, d: w.d, up: w.lcps.filter(function (l) { return !R.beyond[l]; }) }); });
    var cap = function (l) { var p = B.ptBy[l]; return p ? (p.n || 1) * (p.ratio || 4) : 0; };
    var take = function (x, l) { if ((used[l] || 0) + x.n > cap(l)) return false; used[l] = (used[l] || 0) + x.n; src[x.id] = l; return true; };
    info.sort(function (a, b) { return a.d - b.d; });
    info.forEach(function (x) { var v = nf[x.id]; if (v && v !== 'home' && x.up.indexOf(v) >= 0) take(x, v); });
    info.forEach(function (x) { if (nf[x.id] || src[x.id]) return; x.up.some(function (l) { return take(x, l); }); });
    return { src: src, ord: info.filter(function (x) { return src[x.id]; }).map(function (x) { return x.id; }), up: info.reduce(function (o, x) { o[x.id] = x.up; return o; }, {}) };
  }
  /* the app: a RUN's cable ID is typed once and kept on the RUN; each piece prints it with -L1, -L2… (as the reference drawings do) */
  function cidOf(c) { return c && c.cid ? String(c.cid).replace(/-L\d+$/i, '') + '-L' + c.j : ''; }
  /* the engine's model from the project and the answers. Unanswered facts print as TO BE CONFIRMED.
     An existing cable's in-use fibers are kept for the whole physical cable (its RUN fid): the tubes ticked as in use, and the fibers live
     at the FDUs on its ends (the engine works these out from the live ports; a first pass reads them, a second applies them to every piece). */
  function modelOf(P, A, set) {
    var B = bridge(P), R = reachOf(B, A), wired = {};
    B.pieces.forEach(function (c) { wired[c.from] = wired[c.to] = 1; });
    if (A.started) legIdsOf(A).concat([A.start]).forEach(function (id) { wired[id] = 1; });
    /* a pin no cable reaches stays off the drawing until it is a leg's end (a later leg) */
    var pts = B.points.filter(function (p) { return wired[p.id] || p.id === A.start; }).map(function (p) {
      var o = { id: p.id, type: p.type, name: p.name, code: p.code || '', status: p.status };
      /* ([A3] demo 7) where an enclosure is attached: its record's pole or handhole (the engine prints POLE: / HANDHOLE:); a dummy NAP's ODF ports
         (pigtails), when the user gave them (A.pig) */
      if (((p.type === 'closure' && !p.bypass) || p.type === 'dnap' || p.type === 'meet' || p.type === 'nap') && p.mount) o.mount = { kind: p.mount.kind, id: p.mount.id };
      /* (stage 39, item 149) a NAP box: on the drawings as a dummy NAP is (an end of its own on the cable, the main passing), its splitters' inputs
         its ports (a fiber of the main dropped to each), its kind, ratio and outputs said ([E72]) */
      if (p.type === 'nap') { o.type = 'dnap'; o.nap = { kind: p.kind, ratio: p.ratio, n: p.n, lcp: !!p.lcp }; if (p.sym) o.sym = p.sym; o.fdu = p.name; o.ports = p.n; o.pig = p.n; o.coords = p.coords || ''; return o; }
      if (p.type === 'meet') { o.type = 'closure'; o.meet = true; if (((P.meet || {})[p.id] || {}).riser) o.meetRiser = true; } /* ((stage 39, item 152) the same cable, AE to UG: said on its note) */ /* (stage 37, item 141) cables meeting with no closure: drawn where a closure would be, as a note */
      if (p.type === 'dnap' && p.sym) o.sym = p.sym;
      if (p.type === 'dnap' && A.pig && A.pig[p.id] != null && A.pig[p.id] !== '') o.pig = +A.pig[p.id];
      if (isEndType(p.type)) {
        o.fdu = p.fdu; var sz = p.ports || +A.size[p.id] || 0; if (sz) o.ports = sz; if (p.odfAt) o.odfAt = p.odfAt; /* (stage 36, item 130) */
        if (p.status === 'existing') o.active = liveOf(A, p.id); else if (A.split[p.id]) o.split = A.split[p.id];
        /* (stage 29, item 74) its terminations as set on its page (A.term: { map [{ k, f, p }], pst { port: 'reserve' | 'broken' } }); (stage 37,
           item 139) every fiber taken off on the page (an empty map, set by the page: mode): none terminated, not the app's again */
        var tm = A.term && A.term[p.id]; if (tm && typeof tm === 'object') { if (Array.isArray(tm.map) && (tm.map.length || tm.mode)) o.termMap = tm.map.map(function (x) { return { key: x.k, f: +x.f, port: +x.p }; });
          var ps = tm.pst || {}; o.hold = Object.keys(ps).filter(function (q) { return ps[q] === 'reserve'; }).map(Number); o.broken = Object.keys(ps).filter(function (q) { return ps[q] === 'broken'; }).map(Number);
          /* (stage 33, item 105) a reserve port's site and project, a broken port's break (meters) and remarks (A.term[id].pn): the PORT NOTES */
          /* (stage 34, item 109) a reserve port's site, its site ID (PLA ID), its project and its reserve date (an older note's proj: its project) */
          var pn = tm.pn || {}, PF = { reserve: ['site', 'siteId', 'project', 'date'], broken: ['m', 'rem'] }, nt = {};
          Object.keys(pn).forEach(function (q) { var F = PF[ps[q]], d = pn[q]; if (!F || !d || typeof d !== 'object') return; if (ps[q] === 'reserve' && (d.project == null || String(d.project).trim() === '') && d.proj != null) d = Object.assign({}, d, { project: d.proj });
            var x = {}; F.forEach(function (k) { if (d[k] != null && String(d[k]).trim() !== '') x[k] = String(d[k]).trim(); }); if (Object.keys(x).length) nt[q] = x; });
          if (Object.keys(nt).length) o.pnote = nt; }
      } else o.coords = p.coords || '';
      if (p.bypass) { o.bypass = true; o.odfs = p.odfs.map(function (d) { var x = Object.assign({}, d), bl = A.blive || {}; if (typeof bl[d.id] === 'string') x.active = bl[d.id]; return x; }); if (p.later) o.later = true; } /* ([A2]; Beta 7.34, item 60: each FDU's active ports, A.blive by its ODF record) */
      return o;
    });
    B.offEnds.forEach(function (e) {
      var bey = !!R.beyond[e.id], o = { id: e.id, type: 'site', name: nameOf(B, A, e.id), code: '', status: bey && e.odf ? e.odfSt : 'existing', fdu: bey ? '' : 'FDU ID TBF' };
      if (!bey) o.active = liveOf(A, e.id); if (+A.size[e.id]) o.ports = +A.size[e.id]; pts.push(o);
    });
    /* the tubes ticked as in use, in the cable's own buffers (12 or 6 fibers each) */
    var tubeFibers = function (fid, size, fpt) { var out = []; tubesOf(A, fid).forEach(function (t) { for (var f = (t - 1) * fpt + 1; f <= t * fpt && f <= size; f++) out.push(f); }); return out; };
    var cables = B.pieces.map(function (c) {
      var o = { id: c.key, fid: c.fid, name: String(A.ids[c.key] || cidOf(c) || '').trim(), from: c.from, to: c.to, size: c.size, fpt: c.fpt, status: c.status, length: c.len,
        used: c.status === 'existing' ? SP.fmtRanges(tubeFibers(c.fid, c.size, c.fpt)) : '' };
      if (c.main) o.main = true; /* (Beta 7.34, item 65: the existing main: its pieces at a closure are one cable, its fibers pass through) */
      /* (stage 35, item 125) AE or UG on its words: the app's (its cable type, or its spans'), else as set on its page (A.cmeth, by its RUN) */
      var mt = c.meth || methOf((A.cmeth || {})[c.fid]); if (mt) o.meth = mt;
      if (c.parts) o.parts = c.parts.map(function (q) { return { m: q.m, len: q.len }; }); /* (stage 39, item 152) its AE and UG parts ([E71]) */
      if (B.onward[c.key] && !(A.started && B.onward[c.key] === A.start)) o.onward = true; /* (it goes on beyond a dummy NAP: not spliced in this job, even before the first answer) */
      /* (stage 38, item 145) its fibers marked broken or spare at a closure or dummy NAP on it (A.fmark { closure: { cable end: { fiber: 'broken' | 'spare' } } }): kept out of the work ([E70]) */
      var mk = []; [c.from, c.to].forEach(function (e) { var m = A.fmark && A.fmark[e] && A.fmark[e][c.key]; if (m && typeof m === 'object') Object.keys(m).forEach(function (f) { f = +f; if (f >= 1 && f <= c.size && mk.indexOf(f) < 0 && (m[f] === 'broken' || m[f] === 'spare')) mk.push(f); }); });
      if (mk.length) o.out = SP.fmtRanges(mk.sort(function (a, b) { return a - b; }));
      return o;
    });
    var ask3 = set.stage === 'built' && !A.testedDone && legIdsOf(A).filter(function (t) { return R.dist[t] != null && (A.legs['g-' + t] || {}).state !== 'future'; }).length >= 2;
    var linkOf = function (id, a, b, can) {
      var L = A.legs[id] || {}, tested = L.test && (L.test.date || (L.test.loss != null && L.test.loss !== ''));
      var st = can ? (L.state === 'spliced' || L.state === 'future' || L.state === 'tested' ? L.state : ask3 && !tested ? 'tbc' : 'tested') : 'future';
      var o = { id: id, a: a, b: b, fibers: countOf(B, A, id), state: st };
      if (L.test) o.test = L.test; if (L.fix && Object.keys(L.fix).length) o.fix = L.fix; if (L.cable) o.cable = L.cable;
      return o;
    };
    var links = A.started && A.start ? legIdsOf(A).map(function (t) { return linkOf('g-' + t, A.start, t, R.dist[t] != null); }) : [];
    /* (stage 31, F22) a way drawn here from an ODF through a bypass to another ODF (or a dummy NAP): its own connection, patched P↔P at the bypass */
    var pair = {}; links.forEach(function (l) { pair[[l.a, l.b].sort().join('|')] = 1; });
    handWays(B, A).forEach(function (w) { var k = [w.a, w.b].sort().join('|'); if (pair[k]) return; pair[k] = 1; var o = linkOf(w.id, w.a, w.b, true); o.via = w.via; links.push(o); });
    /* (stage 39, item 149) each NAP box on the work's cables: a fiber of the main from the work's homing nearest by cable (an existing one first)
       to each of its splitters, after the work's own legs (so the next free fibers; changed on its page: A.legs['n-<id>'].fix) */
    /* (stage 40, item 153) a box an LCP feeds: its leg from that LCP's output (after the boxes fed from the homing, in order along the cable) */
    var NS = A.started && A.start ? napSrcs(B, A, R, pts) : { src: {}, ord: [], up: {} };
    if (A.started && A.start) pts.forEach(function (o) { if (!o.nap || R.beyond[o.id] || NS.src[o.id]) return; var h = napFeed(B, A, o.id); if (!h) return;
      var L = linkOf('n-' + o.id, h, o.id, true); L.fibers = o.nap.n; L.nap = true; links.push(L); });
    NS.ord.forEach(function (id) { var o = pts.filter(function (q) { return q.id === id; })[0]; if (!o) return; var L = linkOf('n-' + id, NS.src[id], id, true); L.fibers = o.nap.n; L.nap = true; L.lcp = true; links.push(L); });
    var model = { kind: 'access', fpt: 12, stage: set.stage === 'built' ? 'built' : 'plan', rules: { tube: set.tube === 'fresh' ? 'fresh' : 'lowest', future: 'cable', split: 'half' },
      title: Object.assign({}, P.title), points: pts, cables: cables, links: links,
      /* [A4] (demo 7, item 47) the readings per port ('site|port': { otdr, opm, date }), as tested: the FTP and As-Built print them */
      readings: Object.assign({}, A.read || {}) };
    if (set.outs1) model.outs1 = true; /* (splice.js portOf) */
    var dots = {};
    if (cables.some(function (c) { return c.status === 'existing'; })) {
      SP.assign(model).cableInfo.forEach(function (ci) { if (ci.status !== 'existing') return; var fid = B.pieceBy[ci.key].fid; dots[fid] = (dots[fid] || []).concat(ci.liveAtFdu); });
      Object.keys(dots).forEach(function (fid) { dots[fid] = SP.parseRanges(dots[fid].join(',')); });
      cables.forEach(function (c) { if (c.status === 'existing' && dots[c.fid] && dots[c.fid].length) c.used = SP.fmtRanges(SP.parseRanges(c.used).concat(dots[c.fid])); });
    }
    return { model: model, B: B, reach: R, dots: dots, napSrc: NS }; /* ((stage 40, item 153) napSrc: the boxes the LCPs feed) */
  }

  /* the questions, in the order they are asked; each is done or still to answer */
  function questions(P, A, set, ctx) {
    var B = ctx.B, plan = ctx.plan, Q = [], legs = plan.legs || [];
    Q.push({ key: 'start', done: !!A.started });
    var bey = (ctx.reach && ctx.reach.beyond) || B.beyond || {};
    B.offEnds.forEach(function (e) { if (!bey[e.id]) Q.push({ key: 'off:' + e.pole, off: e, done: !!String(A.off[e.pole] || '').trim() }); });
    Q.push({ key: 'to', done: !!A.toDone && legs.length > 0 });
    if (A.toDone && legs.length) Q.push({ key: 'count', done: !!A.countDone });
    var live = legs.filter(function (l) { return !l.bad && l.state !== 'future' && l.routed; }), ends = [];
    live.forEach(function (l) { [l.a, l.b].forEach(function (id) { if (ends.indexOf(id) < 0) ends.push(id); }); });
    ends.forEach(function (id) { var p = B.ptBy[id]; if (p && p.type === 'site' && p.status === 'new' && !p.ports) Q.push({ key: 'size:' + id, id: id, done: !!A.size[id] }); });
    (plan.fdus || []).forEach(function (f) { if (!f.existing && f.split && ends.indexOf(f.id) >= 0) Q.push({ key: 'split:' + f.id, id: f.id, done: !!A.split[f.id] }); });
    if (set.stage === 'built' && live.length >= 2) Q.push({ key: 'tested', done: !!A.testedDone || live.every(function (l) { return !!(A.legs[l.id] || {}).state; }) });
    var liveIds = ends.filter(function (id) { return isExistingEnd(B, id); });
    (plan.fdus || []).forEach(function (f) { if (f.existing && f.asks && liveIds.indexOf(f.id) < 0) liveIds.push(f.id); });
    liveIds.forEach(function (id) { Q.push({ key: 'live:' + id, id: id, done: A.live[id] != null }); });
    var fids = [];
    live.forEach(function (l) { l.fibers.forEach(function (f) { var pc = B.pieceBy[f.key]; if (f.existing && pc && fids.indexOf(pc.fid) < 0) fids.push(pc.fid); }); });
    fids.forEach(function (fid) { Q.push({ key: 'tubes:' + fid, fid: fid, done: A.tubes[fid] != null }); });
    Q.push({ key: 'ready', done: false });
    return Q;
  }
  /* everything the page needs for one state: the model, the drawing, the plan and the questions */
  function compute(P, A, set) {
    var mm = modelOf(P, A, set), r = SP.build(mm.model, ['sld']), ctx = { P: P, A: A, set: set, model: mm.model, B: mm.B, reach: mm.reach, dots: mm.dots, napSrc: mm.napSrc, sheets: r.sheets, plan: r.plan };
    mm.B.beyond = mm.reach.beyond;
    ctx.qs = questions(P, A, set, ctx);
    ctx.left = ctx.qs.filter(function (q) { return q.key !== 'ready' && !q.done; }).length;
    /* before "Where does it go?" is answered, count the questions as if every homing the cables reach were picked, so the number only goes down */
    if (!A.toDone && A.start) {
      var early = function (k) { return k === 'start' || k === 'to' || k.indexOf('off:') === 0; }, A2 = JSON.parse(JSON.stringify(A));
      A2.started = true; mm.B.offEnds.forEach(function (e) { if (!String(A2.off[e.pole] || '').trim() && !mm.reach.beyond[e.id]) A2.off[e.pole] = '?'; });
      A2.to = reachOf(mm.B, A2).list; A2.toDone = A2.to.length > 0;
      var m2 = modelOf(P, A2, set), q2 = questions(P, A2, set, { B: m2.B, plan: SP.assign(m2.model), reach: m2.reach });
      ctx.left = ctx.qs.filter(function (q) { return early(q.key) && !q.done; }).length + q2.filter(function (q) { return q.key !== 'ready' && !q.done && !early(q.key); }).length;
    }
    ctx.legBy = {}; (r.plan.legs || []).forEach(function (l) { ctx.legBy[l.id] = l; });
    ctx.cab = {}; mm.model.cables.forEach(function (c) { ctx.cab[c.id] = c; });
    ctx.fduBy = {}; (r.plan.fdus || []).forEach(function (f) { ctx.fduBy[f.id] = f; });
    ctx.infoBy = {}; (r.plan.cableInfo || []).forEach(function (c) { ctx.infoBy[c.key] = c; });
    ctx.unnamed = mm.model.cables.filter(function (c) { return !c.name; }).map(function (c) { return c.id; });
    /* answered is not the same as ready: a leg without enough free fibers is still to fix, a homing whose live ports are not sure is still to confirm */
    ctx.short = (r.plan.legs || []).filter(function (l) { return l.short; });
    ctx.confirm = []; (r.plan.legs || []).forEach(function (l) { if (!l.short) (l.confirm || []).forEach(function (x) { if (ctx.confirm.indexOf(x) < 0) ctx.confirm.push(x); }); });
    ctx.sizes = sizesOf(A, ctx); ctx.sizeIssues = ctx.sizes.issues;
    /* a leg short of fibers only because an FDU or a cable is too small: one thing to fix (the size), said once */
    var fduIss = {}, runIss = {};
    ctx.sizeIssues.forEach(function (x) { if (x.kind === 'fdu') fduIss[x.id] = 1; else runIss[x.fid] = 1; });
    ctx.shortBySize = ctx.short.filter(function (l) {
      return l.fibers.filter(function (f) { return !f.ok; }).every(function (f) { var pc = mm.B.pieceBy[f.key]; return (f.limit && fduIss[f.limit.id]) || (pc && runIss[pc.fid]); });
    });
    ctx.shortOwn = ctx.short.filter(function (l) { return ctx.shortBySize.indexOf(l) < 0; });
    ctx.status = ctx.left ? 'ask' : ctx.short.length || ctx.sizeIssues.length ? 'fix' : ctx.confirm.length ? 'confirm' : 'ready';
    mm.B.beyond = mm.reach.beyond; /* (the count above looked as if every homing were picked) */
    return ctx;
  }
  /* the sizes anyone can change: every FDU on the drawing and every cable (one row per RUN, not per piece), and those too small for this work.
     What was marked past a size (live ports past an FDU's last port, buffers ticked past a cable's last fiber) is kept with the answers but left
     out of the plan, and said here in red, so a bigger size brings it back and a wrong tap on a smaller size never loses it. */
  var bufName = function (t) { var n = SP.FIBER[(t - 1) % 12].name.toLowerCase(); return n + (t > 12 ? ' ' + t : ''); };
  var bufNames = function (ts) { var n = ts.map(bufName); return n.length < 2 ? n[0] : n.slice(0, -1).join(', ') + ' and ' + n[n.length - 1]; };
  function sizesOf(A, ctx) {
    var B = ctx.B, plan = ctx.plan, out = { fdus: [], runs: [], issues: [] };
    var legs = (plan.legs || []).filter(function (l) { return l.routed && !l.bad && l.state !== 'future'; });
    var pick = function (list, need) { for (var i = 0; i < list.length; i++) if (list[i] >= need) return list[i]; return 0; };
    (plan.fdus || []).forEach(function (f) {
      if (f.type !== 'site' || f.beyond) return;
      var p = B.ptBy[f.id], odf = p && p.odf && (p.ports || B.P.app) ? B.by[p.odf] : null, lv = f.existing ? liveOf(A, f.id) : '';
      var typed = lv && lv !== '?' ? SP.parseRanges(lv) : [], past = typed.filter(function (q) { return q > f.cap; });
      var mine = legs.filter(function (l) { return l.a === f.id || l.b === f.id; }).reduce(function (a, l) { return a + l.n; }, 0), live = f.existing ? Math.max(f.active.length, typed.length) : 0;
      var row = { id: f.id, name: nameOf(B, A, f.id), cap: f.cap, existing: f.existing, src: odf ? 'odf' : +A.size[f.id] ? 'answer' : 'cable', odf: odf ? odf.id : '',
        odfName: odf ? String(odf.poleId || 'ODF').toUpperCase() : '', legs: mine, live: live, need: mine + live, past: past };
      out.fdus.push(row);
      var over = mine && mine + live > f.cap;
      if (over || past.length) {
        var pk = pick(ODF_SIZES, Math.max(over ? mine + live : 0, past.length ? past[past.length - 1] : 0)), pw = past.length ? 'live ports ' + SP.fmtRanges(past) + ' are marked past port ' + f.cap + ', so they are left out' : '';
        row.issue = { key: 'pt:' + f.id, kind: 'fdu', id: f.id, need: mine + live, pick: pk, past: past,
          text: row.name + ' ODF has ' + f.cap + ' ports, but ' + (over ? (mine + live) + ' fibers end there' + (live ? ' (' + live + ' live now, ' + mine + ' for this work)' : '') + (pw ? '; ' + pw : '') + ': ' +
            (pk ? 'pick ' + pk + ' or more.' : 'that is more than the biggest ODF; use fewer fibers.')
            : pw + '. If they are live, ' + (pk ? 'pick ' + pk + ' or more' : 'the ODF is bigger than any listed') + '; if not, remove them.') };
        row.sub = over ? 'Too small: ' + (mine + live) + ' fibers end there' : 'Live ports ' + SP.fmtRanges(past) + ' are past its ' + f.cap + ' ports';
        out.issues.push(row.issue);
      }
    });
    (B.runs || []).forEach(function (R) {
      var pcs = B.pieces.filter(function (pc) { return pc.fid === R.fid; }); if (!pcs.length) return;
      var need = 0, used = 0, len = 0;
      pcs.forEach(function (pc) {
        var on = legs.reduce(function (a, l) { return a + (l.fibers.some(function (f) { return f.key === pc.key; }) ? l.n : 0); }, 0), ci = ctx.infoBy[pc.key], u = ci && pc.status === 'existing' ? ci.live.length : 0;
        if (on + u > need + used) { need = on; used = u; }
        len += pc.len;
      });
      var c0 = pcs[0], ex = c0.status === 'existing', nT = Math.ceil(c0.size / c0.fpt), ticks = ex ? tubesOf(A, R.fid) : [];
      var CS = R.sizes && R.sizes.length ? R.sizes : CABLE_SIZES; /* the app: the sizes this RUN can take (a new cable comes only in the app's sizes) */
      var pastT = ticks.filter(function (t) { return t > nT; }), inT = ticks.filter(function (t) { return t <= nT; });
      var row = { fid: R.fid, n: R.n, size: c0.size, fpt: c0.fpt, existing: ex, from: c0.from, to: pcs[pcs.length - 1].to, keys: pcs.map(function (pc) { return pc.key; }),
        fromName: nameOf(B, A, c0.from), toName: nameOf(B, A, pcs[pcs.length - 1].to), len: len, need: need, used: used, rest: c0.size ? c0.size % c0.fpt : 0, pastT: pastT };
      if (B.P.app) { row.sizes = CS; row.cid = R.cid || ''; row.notSet = !!R.notSet; }
      out.runs.push(row);
      var over = need && need + used > c0.size;
      if (B.P.app && !c0.size) { /* the app: a RUN whose cable type is not set yet has no size to check */
        row.issue = { key: 'run:' + R.fid, kind: 'cable', fid: R.fid, need: need + used, pick: CS[0], pastT: [], notSet: true, text: 'RUN ' + R.n + ' has no cable type yet (' + row.fromName + ' → ' + row.toName + '). Pick its size here, or set the cable in Route → Cables.' };
        row.sub = 'Cable type not set'; out.issues.push(row.issue);
      } else if (over || pastT.length) {
        var span = row.fromName + ' → ' + row.toName, tf = function (ts) { var fs = []; ts.forEach(function (t) { for (var f = (t - 1) * c0.fpt + 1; f <= t * c0.fpt; f++) fs.push(f); }); return SP.fmtRanges(fs, 'F'); };
        var pk = pick(CS, Math.max(over ? need + used : 0, pastT.length ? pastT[pastT.length - 1] * c0.fpt : 0)) || CS[CS.length - 1];
        var one = pastT.length === 1, pw = pastT.length ? 'the ' + bufNames(pastT) + ' buffer' + (one ? '' : 's') + ' (' + tf(pastT) + '), ticked in use, ' + (one ? 'is' : 'are') + ' past its ' + c0.size + ' fibers, so ' + (one ? 'it is' : 'they are') + ' left out' : '';
        /* what is in use: the fibers live at its FDUs, and the buffers ticked in use (only these can be unticked) */
        var dots = (ctx.dots || {})[R.fid] || [], exEnds = [row.from, row.to].filter(function (id) { return isExistingEnd(B, id); }).map(function (id) { return nameOf(B, A, id); });
        var inUse = [dots.length ? SP.fmtRanges(dots, 'F') + (dots.length === 1 ? ' is' : ' are') + ' live at ' + (exEnds.length ? exEnds.join(' and ') : 'its ODF') : '', inT.length ? 'the ' + bufNames(inT) + ' buffer' + (inT.length === 1 ? ' (' + tf(inT) + ') is' : 's (' + tf(inT) + ') are') + ' ticked in use' : ''].filter(Boolean);
        var text;
        if (over && ex) text = 'The existing ' + c0.size + 'C cable ' + span + ' has no room: ' + (inUse.length ? inUse.join(', ') + ', and ' : used + ' fibers are in use, and ') + 'the legs need ' + need + ' more' + (pw ? '; ' + pw : '') + '. ' +
          (inT.length ? 'Untick a buffer you are not sure of, or if the size is wrong, pick ' + pk + ' or more.' : 'If the size is wrong, pick ' + pk + ' or more.');
        else if (over) text = 'The ' + c0.size + 'C cable ' + span + ' is too small: the legs need ' + need + ' fibers: ' + (pick(CS, need) ? 'pick ' + pick(CS, need) + ' or more.' : 'use fewer fibers.');
        else text = 'The existing ' + c0.size + 'C cable ' + span + ': ' + pw + '. If ' + (one ? 'it is' : 'they are') + ' in use, pick ' + pk + ' or more; if not, untick ' + (one ? 'it' : 'them') + '.';
        row.issue = { key: 'run:' + R.fid, kind: 'cable', fid: R.fid, need: need + used, pick: pk, pastT: pastT, text: text };
        row.sub = over ? 'Too small: ' + (used ? used + ' in use + ' : '') + need + ' for the legs' : 'The ' + bufNames(pastT) + ' buffer' + (one ? ' is' : 's are') + ' ticked past its ' + c0.size + ' fibers';
        out.issues.push(row.issue);
      }
    });
    return out;
  }

  /* saved answers on top of a fresh set, so an answer missing from an older save (or a newer demo) never breaks the page */
  function mergeAnswers(P, saved) {
    var A = freshAnswers(P); if (!saved || typeof saved !== 'object' || saved.v !== 1) return A;
    /* (beta 7.62, L3) a copy: the answers kept are never changed here. pruneAnswers below takes keys out of nested objects (a leg's fix);
       read on the project as it was without its CEF plans (SplicePipe.open's cefCarry), it took the CEF UG pieces' locked fibers out of the
       saved work itself, so they were lost when the splicing page was opened again */
    try { saved = JSON.parse(JSON.stringify(saved)); } catch (e) { return A; }
    Object.keys(A).forEach(function (k) {
      var v = saved[k], d = A[k]; if (v == null) return;
      if (Array.isArray(d)) { if (Array.isArray(v)) A[k] = v.slice(); }
      else if (d && typeof d === 'object') { if (v && typeof v === 'object' && !Array.isArray(v)) { if (k === 'draft') { A.draft.live = Object.assign({}, v.live); A.draft.tubes = Object.assign({}, v.tubes); } else A[k] = Object.assign({}, v); } }
      else if (typeof v === typeof d) A[k] = v;
    });
    if (!A.start || !bridge(P).ptBy[A.start]) A.start = freshAnswers(P).start;
    cleanNested(A);
    if (P.app) { pruneAnswers(bridge(P), A); tubeBasis(bridge(P), A); }
    return A;
  }
  /* answers of another version or a damaged file: the buffers ticked are a list of buffer numbers, a live port answer is text */
  function cleanNested(A) {
    var tubeList = function (v) {
      if (typeof v === 'number') v = [v]; else if (typeof v === 'string') { v = v.match(/\d+/g); if (!v) return null; }
      if (!Array.isArray(v)) return null; var out = [];
      v.forEach(function (t) { t = Math.round(+t); if (t >= 1 && t <= 200 && out.indexOf(t) < 0) out.push(t); });
      return out.sort(function (x, y) { return x - y; });
    };
    [A.tubes, A.draft.tubes].forEach(function (o) { Object.keys(o).forEach(function (k) { var L = tubeList(o[k]); if (L) o[k] = L; else delete o[k]; }); });
    [A.live, A.draft.live].forEach(function (o) { Object.keys(o).forEach(function (k) { var v = o[k]; if (typeof v === 'number' && isFinite(v)) o[k] = String(v); else if (typeof v !== 'string') delete o[k]; }); });
    Object.keys(A.legs).forEach(function (k) { var L = A.legs[k]; if (!L || typeof L !== 'object' || Array.isArray(L)) { delete A.legs[k]; return; } if (L.fix != null && (typeof L.fix !== 'object' || Array.isArray(L.fix))) delete L.fix; });
    return A;
  }
  /* the app: the buffers ticked in use are buffer numbers of the RUN's buffers as they were when ticked (A.tfpt). The RUN's fibers per
     buffer can change in Route after the buffers were ticked (or came that way in a project taken whole from a file): when they no longer
     match, the ticked buffers are put in the RUN's buffers now (each buffer with one of those fibers is in use), so live fibers stay live. */
  function tubeBasis(B, A) {
    var fpt = {}, T = A.tfpt && typeof A.tfpt === 'object' && !Array.isArray(A.tfpt) ? A.tfpt : {};
    B.runs.forEach(function (R) { fpt[R.fid] = +R.fpt === 6 ? 6 : 12; });
    var conv = function (L, from, to) {
      var out = []; L.forEach(function (t) { for (var f = (t - 1) * from + 1; f <= t * from; f++) { var u = Math.ceil(f / to); if (out.indexOf(u) < 0) out.push(u); } });
      return out.sort(function (x, y) { return x - y; });
    };
    [A.tubes, A.draft.tubes].forEach(function (o) { Object.keys(o).forEach(function (fid) { var want = fpt[fid], had = +T[fid]; if (want && (had === 6 || had === 12) && had !== want && Array.isArray(o[fid])) o[fid] = conv(o[fid], had, want); }); });
    var T2 = {}; Object.keys(fpt).forEach(function (fid) { if (A.tubes[fid] != null || A.draft.tubes[fid] != null) T2[fid] = fpt[fid]; });
    A.tfpt = T2;
    return A;
  }
  /* the app: answers about records or cables that are not in the project any more (deleted, here or on the phone that sent the project) go */
  function pruneAnswers(B, A) {
    var ok = function (id) { return !!(B.ptBy[id] || B.offBy[id]); }, fids = {};
    var keepIf = function (o, f) { Object.keys(o || {}).forEach(function (k) { if (!f(k)) delete o[k]; }); };
    B.runs.forEach(function (R) { fids[R.fid] = 1; });
    A.to = (A.to || []).filter(ok); A.later = (A.later || []).filter(ok);
    if (A.toDone && !A.to.length && !A.later.length) A.toDone = false;
    keepIf(A.legs, function (k) { return ok(k.slice(2)); }); keepIf(A.counts, function (k) { return ok(k.slice(2)); });
    ['live', 'size', 'split', 'coords'].forEach(function (n) { keepIf(A[n], ok); }); keepIf(A.draft.live, ok);
    keepIf(A.off, function (pole) { return !!B.offBy['off:' + pole] || !!(B.ptBy[pole] && B.ptBy[pole].type === 'meet'); }); /* (stage 37: kept where cables meet now) */
    keepIf(A.tubes, function (f) { return !!fids[f]; }); keepIf(A.draft.tubes, function (f) { return !!fids[f]; });
    /* a locked piece cut by a closure added on it since: the same fibers stay locked on the new pieces of that cable between its old ends */
    var bare = function (id) { return String(id).indexOf('off:') === 0 ? String(id).slice(4) : String(id); };
    var carry = function (fix, key) {
      var parts = String(key).split('~'); if (parts.length < 3) return;
      var R = B.runs.filter(function (x) { return x.fid === parts[0]; })[0]; if (!R) return;
      var at = function (id) { return R.path.indexOf(bare(id)); }, i0 = at(parts[1]), i1 = at(parts[2]);
      /* (beta 7.62, L3) a CEF plan's UG cable (cefug-<plan>) is one piece, the riser to the site: its riser end renamed (the CEF's own pole
         cefclo-<plan> and the survey pole that took its closure, either way, Undo too): the fibers go to the piece it is now */
      if ((i0 < 0 || i1 < 0) && /^cefug-/.test(R.fid)) { var one = B.pieces.filter(function (pc) { return pc.fid === R.fid; }); if (one.length === 1 && fix[one[0].key] == null) fix[one[0].key] = fix[key]; return; }
      if (i0 < 0 || i1 < 0) return;
      var lo = Math.min(i0, i1), hi = Math.max(i0, i1);
      B.pieces.forEach(function (pc) { if (pc.fid !== R.fid || fix[pc.key] != null) return; var a = at(pc.from), b = at(pc.to); if (a >= lo && a <= hi && b >= lo && b <= hi) fix[pc.key] = fix[key]; });
    };
    Object.keys(A.legs).forEach(function (k) {
      var L = A.legs[k]; if (!L || !L.fix) return;
      Object.keys(L.fix).forEach(function (key) { if (!B.pieceBy[key]) carry(L.fix, key); });
      /* (stage 37, item 141) a piece joined back (its closure deleted on the plan): the fibers its old pieces had, where they all agree; the old
         pieces' fibers kept (not used) while their cable is there, so they come back with the closure */
      B.pieces.forEach(function (pc) { if (L.fix[pc.key] != null) return; var R = B.runs.filter(function (x) { return x.fid === pc.fid; })[0]; if (!R) return;
        var at = function (id) { return R.path.indexOf(bare(id)); }, a = at(pc.from), b = at(pc.to); if (a < 0 || b < 0) return; var lo = Math.min(a, b), hi = Math.max(a, b), v = null, same = true;
        Object.keys(L.fix).forEach(function (key) { var q = String(key).split('~'); if (q.length < 3 || q[0] !== pc.fid || B.pieceBy[key]) return; var i0 = at(q[1]), i1 = at(q[2]);
          if (i0 < lo || i0 > hi || i1 < lo || i1 > hi) return; if (v == null) v = L.fix[key]; else if (String(v) !== String(L.fix[key])) same = false; });
        if (v != null && same) L.fix[pc.key] = v; });
      keepIf(L.fix, function (key) { return !!B.pieceBy[key] || !!fids[String(key).split('~')[0]]; }); if (!Object.keys(L.fix).length) delete L.fix;
    });
    if (A.tfpt) keepIf(A.tfpt, function (f) { return !!fids[f]; });
    return A;
  }

  /* the fibers an export locks (it issues the drawing): each leg's fibers where they are now, as a range ('F7-12'), so a leg that grows
     later never takes another leg's issued fibers. Fibers on an existing cable wait until its live ports and tubes are answered.
     ctx: compute(P, A, set); the page and the app's one PDF (plan + CEF + splicing details) lock the same way. */
  function locks(ctx, A) {
    var factsOk = function (key) {
      var pc = ctx.B.pieceBy[key]; if (!pc || pc.status !== 'existing') return true;
      if (A.tubes[pc.fid] == null) return false;
      return ctx.qs.filter(function (q) { return q.key.indexOf('live:') === 0; }).every(function (q) { return A.live[q.id] != null && A.live[q.id] !== '?'; });
    };
    var legs = ctx.plan.legs || [], todo = [], wait = 0;
    legs.forEach(function (l) {
      if (!l.routed || l.state === 'future') return; var L = A.legs[l.id] || {}, fx = L.fix || {};
      l.fibers.forEach(function (f) {
        if (!f.ok || !f.list.length || (fx[f.key] != null && f.fixed)) return;
        if (!factsOk(f.key)) { wait++; return; }
        todo.push([l.id, f.key, f.text]);
      });
    });
    return { add: todo.length, wait: wait, apply: function (A2) { todo.forEach(function (t) { var L = A2.legs[t[0]] = A2.legs[t[0]] || {}; L.fix = Object.assign({}, L.fix); L.fix[t[1]] = t[2]; }); } };
  }

  var Ask = { PROJECTS: PROJECTS, bridge: bridge, freshAnswers: freshAnswers, startsOf: startsOf, pastOf: pastOf, modelOf: modelOf, reachOf: reachOf, questions: questions, compute: compute, kindOf: kindOf, nameOf: nameOf,
    applyData: applyData, freshData: freshData, cleanData: cleanData, baseOf: baseOf, ODF_SIZES: ODF_SIZES, CABLE_SIZES: CABLE_SIZES,
    fromApp: fromApp, mergeAnswers: mergeAnswers, pruneAnswers: pruneAnswers, tubeBasis: tubeBasis, locks: locks, mountOf: mountOf, version: 'ask-4' };
  root.Ask = Ask;
})(typeof window !== 'undefined' ? window : globalThis);
