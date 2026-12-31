  /* v2.42.24: the Drawing screen's line widths follow the cable's size, as the plan (Balanced: 12C 0.30 … 288C 0.70 mm): 1.2 to 3 px */
  const LW_CORES = [[12, 0.30], [24, 0.35], [48, 0.40], [72, 0.50], [144, 0.60], [288, 0.70]];
  const lwOfCores = (n) => (LW_CORES.find(([c]) => c >= (+n || 12)) || LW_CORES[LW_CORES.length - 1])[1];
  const lwOfCab = (k) => (CAB[k] && CAB[k].lw) || lwOfCores((CAB[k] || {}).cores || 12);
  const drwLw = (w, d) => Math.max(1.2, Math.min(3.0, 2.0 * w / 0.5)) * d;
  /* v2.42.24: collision boxes on the Drawing screen (oriented rectangles in canvas pixels), kept in a grid so the near ones are found fast */
  const obb = (cx, cy, w, h, a) => { const ux = Math.cos(a || 0), uy = Math.sin(a || 0), hw = w / 2, hh = h / 2; return { cx, cy, hw, hh, ux, uy, ex: Math.abs(ux) * hw + Math.abs(uy) * hh, ey: Math.abs(uy) * hw + Math.abs(ux) * hh }; };
  const segObb = (p, q, th) => obb((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, Math.hypot(q[0] - p[0], q[1] - p[1]), th, Math.atan2(q[1] - p[1], q[0] - p[0]));
  function obbHit(A, B) {
    const dx = B.cx - A.cx, dy = B.cy - A.cy; if (Math.abs(dx) > A.ex + B.ex || Math.abs(dy) > A.ey + B.ey) return false;
    for (const [x, y] of [[A.ux, A.uy], [-A.uy, A.ux], [B.ux, B.uy], [-B.uy, B.ux]]) {
      const ra = A.hw * Math.abs(A.ux * x + A.uy * y) + A.hh * Math.abs(-A.uy * x + A.ux * y), rb = B.hw * Math.abs(B.ux * x + B.uy * y) + B.hh * Math.abs(-B.uy * x + B.ux * y);
      if (Math.abs(dx * x + dy * y) > ra + rb) return false; }
    return true;
  }
  function occGrid(W, H, cell) { // the boxes on the screen (and a margin round it); a query looks only in the cells it covers
    const m = new Map(), M = 2; let stamp = 0; const cx0 = -M, cy0 = -M, cx1 = Math.ceil(W / cell) + M, cy1 = Math.ceil(H / cell) + M;
    const cells = (b, f) => { const x0 = Math.max(cx0, Math.floor((b.cx - b.ex) / cell)), x1 = Math.min(cx1, Math.floor((b.cx + b.ex) / cell)), y0 = Math.max(cy0, Math.floor((b.cy - b.ey) / cell)), y1 = Math.min(cy1, Math.floor((b.cy + b.ey) / cell));
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) f(x * 4096 + y); };
    return {
      add(b, tag, run) { b.tag = tag; b.run = run; b.st = 0; cells(b, (k) => { let L = m.get(k); if (!L) m.set(k, (L = [])); L.push(b); }); return b; },
      cost(b, o) { stamp++; let n = 0; const skip = o && o.skipRun != null ? o.skipRun : null, cw = o && o.cableW != null ? o.cableW : 10;
        cells(b, (k) => { const L = m.get(k); if (!L) return; for (const x of L) { if (x.st === stamp) continue; x.st = stamp; if (skip != null && x.run === skip && (x.tag === 'cable' || x.tag === 'leader')) continue; if (obbHit(b, x)) n += x.tag === 'cable' ? cw : 10; } }); return n; },
    };
  }
  /* Drawing: a preview of the DXF of the project (UTM metres): the route with its span lengths, poles and other points with
     their IDs, the KMZ reference faint behind; pan with a finger, pinch or the wheel to zoom, tap a point for its details.
     v2.41: the plan's options are set here (they were on the DXF card): photos, numbers or both beside the points, clamp types on
     the plan or not, which points get a photo or number (electric poles, Globe, Bayantel, PLDT… and the other points by element);
     the preview shows them as the DXF will (the same numbers), with each pole's arm, NAP, loop, closure and guys as small tags (a
     double check), and the NAP and closure pins tied to the pole they stand on. Fit, Labels, Map and the information line are on
     the drawing, at its lower right, as on the map; the legend at its upper left. */
  let drw = null, drwEd = false, drwEdWas = false, drwSiteArm = null, drwSiteWait = null; // beta 6.7: Edit route on the Drawing (on; Route was on before; a tower, OLT or ODC to place; one placed, its record open)
  const ACI_HEX = { 1: '#ff0000', 2: '#ffff00', 3: '#00ff00', 4: '#00ffff', 5: '#0000ff', 6: '#ff00ff', 7: '#ffffff' };
  const ACI_NAME = { 0: 'by layer', 1: 'red', 2: 'yellow', 3: 'green', 4: 'cyan', 5: 'blue', 6: 'magenta', 7: 'white' };
  /* beta 6.0: a colour of the user's own (Drawing style's colour picker) is kept as #rrggbb; the plan gets it as the colour itself (and its
     nearest AutoCAD colour for older CAD), see dxftpl's colGroups. AutoCAD colour numbers stay numbers. */
  const isHexCol = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
  const colHex = (c) => (isHexCol(c) ? c : ACI_HEX[c]), colName = (c) => (isHexCol(c) ? `your colour ${c.toLowerCase()}` : ACI_NAME[c]);
  const jobCols = (o) => (o == null ? o : JSON.parse(JSON.stringify(o), (k, v) => (isHexCol(v) ? 0x1000000 + parseInt(v.slice(1), 16) : v))); // (for the plan: TC0 + 0xRRGGBB)
  const ACI_INK = new Proxy({ 1: '#e03131', 2: '#d9a400', 3: '#2b8a3e', 4: '#0c8599', 5: '#1c3f94', 6: '#ae3ec9', 7: '#495057' }, { get: (t, k) => (isHexCol(k) ? k : t[k]) }); // the same colours, readable on the light preview (beta 6.0: a colour of the user's own: itself)
  const drwMapKind = () => (['off', 'offline', 'sat', 'street'].includes(S.drawMapKind) ? S.drawMapKind : 'offline'); // v2.41: the offline map by default
  const drwBase = () => { const k = drw ? drw.mapKind : drwMapKind(); return k === 'offline' ? (shownPacks().length ? 'offline' : 'off') : k === 'sat' ? 'satellite' : k === 'street' ? 'street' : 'off'; };
  /* beta 6.2: the Drawing is the plan as exported: the poles hidden from the exports (Hide, at Export) are not on it (their pins, labels,
     numbers, spans on no RUN, counts, legend, What to export); a chip on it says how many, and opens them. */
  /** The Drawing is open and in front (side by side: the view touched last): what a menu, a key or a bar is for. */
  const drwFront = () => !!drw && !$('drawing').hidden && (!SP.on || SP.front === 'drawing');
  const drwWide = () => (SP.on ? $('drawing').clientWidth || window.innerWidth : window.innerWidth); // (beta 7.82)
  function openDrawing(again, view) { const k = rhShowK(); if (k !== 'a') rhViewIn(k); else rhViewOut(); return xNow(() => (k !== 'a' ? inPlanB(() => openDrawing0(again, view), k) : openDrawing0(again, view))); } // ((beta 7.26, RTA plans editable) the plan shown's own Drawing edits in place while it is shown) // ((beta 7.24, RTA strategy) the proposed poles plan shown: drawn with plan (b) in place)
  function openDrawing0(again, view) { // again: drawn anew in the open sheet (v2.42.12: another project was chosen); view: where it looks (beta 4.6: kept after the splicing details changed a record)
    const pts = projPoints(); if (!pts.length) { toast(xOmit && xOmit.size ? 'Every point of this project is hidden from the exports: Show in exports, in its record' : 'Nothing recorded in this project yet'); return; }
    const z = S.zone, U = (p) => { const u = C.utmForward(p.lat, p.lon, z, p.lat < 0); return [u.E, u.N]; };
    const R = routeModel(), items = pts.map((p) => ({ p, xy: U(p), el: elemOf(p) }));
    // the project's reference KMZ faint behind, as the map shows it (v2.42.12: hidden there, or its lines hidden: not drawn either)
    const ref = [], proj = S.project, refOn = !!refInfo(proj) && !(S.refHidden || {})[proj] && refParts(proj).lines;
    if (refOn) refGeoFor(proj).then((g) => { if (!g || !drw || drw.ref !== ref || S.project !== proj) return; (g.lines || []).concat(g.polys || []).forEach((l) => ref.push(l.c.map(([la, lo]) => U({ lat: la, lon: lo })))); drawDrawing(); renderDrawLegend(); }).catch(() => {});
    // a NAP or closure pin stands on its pole: the nearest pole of the route within 30 m (as the plan draws it)
    const onRoute = new Set(R.spans.flatMap((sp) => [sp.ia, sp.ib])), poles = items.filter((it) => it.el === 'Pole' && onRoute.has(it.p.id));
    items.forEach((it) => { if (it.el !== 'NAP' && it.el !== 'Closure') return; let best = null, bd = 30; poles.forEach((q) => { const dd = Math.hypot(q.xy[0] - it.xy[0], q.xy[1] - it.xy[1]); if (dd < bd) { bd = dd; best = q; } }); it.on = best; });
    const was = again && drw && drw.project === S.project ? drw : null; // ((beta 7.14, View / Edit) drawn anew in the same visit (its records changed, Edit route): as it was; else View)
    drw = { project: S.project, items, spans: R.spans.map((sp) => ({ sp, a: U(sp.a), b: U(sp.b) })), /* v2.42.23 */ fibs: drwFibs(R, U), exHops: R.fib ? [...R.fib.hops.values()].filter((h) => !h.s && h.fs.some((f) => f.ex)).map((h) => ({ a: U(R.fib.by.get(h.a)), b: U(R.fib.by.get(h.b)), ia: String(h.a), ib: String(h.b), lbl: h.fs.filter((f) => f.ex).map((f) => runLbl((cabLabelOf({ lanes: [f] }, 'a')[0] || {}).t || '', R.fib.list.filter((x) => x.path.length > 1).length > 1 ? f.n : 0)).join(' / ') })) : [], /* (v2.42.23: with its run) */ R, LA: autoLoops(pts, R), /* v2.42.20: + exHops, existing cables off the new route */ ref, labels: true, view: null, ptrs: new Map(), sel: null, mapKind: drwMapKind(), under: null, zone: z, south: pts[0].lat < 0, seq: new Map() };
    drw.GA = gndAuto(pts, R, drw.LA); // ((stage 36, item 135) the poles the app grounds (GR*)
    drw.plan = rhShowK(); // ((beta 7.24, RTA strategy) the plan shown: 'a' (the RTA plan, as before) or 'b' (the proposed poles plan))
    if (was && was.mapKind === drw.mapKind && was.zone === z) { drw.under = was.under; drw.underKey = was.underKey; drw.underWarned = was.underWarned; } // ((beta 7.21, fast edits) made again (a record moved on it): the map under it kept, not got again (the owner's video: "once the map underneath disappears"))
    drw.blocks = drwBlocks(items, R, U); // v2.42.24: the dummy NAPs and closures on the cable
    drw.mode = was && was.mode === 'edit' ? 'edit' : 'view'; drw.modeSaid = !!(was && was.modeSaid); drw.guideSaid = !!(was && was.guideSaid); if (!was) { drwModeSay(null); drwChgOpen(false); } // ((beta 7.14, View / Edit) the Drawing opens in View, every time (another project, another visit))
    $('drawTb').hidden = true; $('drawTbPal').hidden = true; $('drawTbHl').hidden = true; $('drawWrap').classList.remove('tbtop'); // ((beta 7.11, Drawing tools) nothing selected on it yet: no toolbar)
    { const M = drwPhMem.get(S.project); drw.ph = M && M.row === rowIdx() && (M.rh || 'a') === drw.plan && dxfMode() === 'tpl' ? M : null;
      if (!(drw.ph && drw.ph.plan) && dxfMode() === 'tpl') { // ((stage 35, item 123) none in memory: the plan kept on the phone, at once (read now if the app has not yet: shown when it comes, unless the plan made came first)
        const K = psTake(S.project, drw.plan); if (K) drw.ph = K;
        else if (psRec === undefined) { const me = drw; psLoad().then(() => { if (drw !== me || $('drawing').hidden || (drw.ph && drw.ph.plan)) return; const K2 = psTake(me.project, me.plan); if (!K2) return; drw.ph = K2; drw.plWant = true; if (drw.phBusy) drw.phLoud = false; drwPlanShow(); }); } }
      drw.selPh = null; drw.phHit = []; drw.plWant = !!drw.ph; drwPlanUi(); } // (beta 7.8, Drawing photos) where the plan put the photos last time, until the preview comes (drwPhRun) ((beta 7.10, Plan kept) its roads: those kept with the project, planRoadsOf)
    { const byI = new Map(items.map((it) => [String(it.p.id), it])); // beta 6.9: each pull-off and cross-over, its poles on the Drawing
      drw.jns = items.filter((it) => JN[it.el]).map((it) => ({ it, att: jnAtt(it.p).map((q) => byI.get(String(q.id))).filter(Boolean) })); }
    drw.pts = pts; drwXHid(); // beta 6.2: the points as exported (clamps); the hidden ones' chip
    $('drawTitle').textContent = `Drawing · ${S.project}${drw.plan === 'b' ? ' · proposed poles' : drw.plan === 'm' ? ' · merged' : ''}`; rhSwRender(); // ((beta 7.24, RTA strategy) the plan shown, and its switch)
    $('drawHint').textContent = `Preview of the DXF (UTM ${z}N metres): ${pts.filter((p) => elemOf(p) === 'Pole').length} poles, ${R.spans.length} spans, ${fmtLen(R.total)}. Drag to pan, pinch or scroll to zoom, tap a point. Zoom in for the numbers or photos and, under each pole, what the plan draws on it: ARM, NAP, LOOP, CL (closure), G (guys), GR (grounding), R (riser).`;
    if (drw.plan === 'm') $('drawHint').textContent = `Merged plan: their poles with the cable and, beside ${pts.filter((p) => p.rtaOf != null).length} of them, a proposed pole (looked at only: edit the RTA plan, these follow it; tap a proposed pole for its distance and side). ${$('drawHint').textContent}`; // ((beta 7.24, RTA strategy) the merged plan)
    else if (drw.plan === 'b') $('drawHint').textContent = `Proposed poles plan: a proposed pole beside ${pts.filter((p) => p.rtaOf != null).length} of the other owners' poles, carrying the cable (looked at only: edit the RTA plan, these follow it; tap a proposed pole for its distance and side). ${$('drawHint').textContent}`; // ((beta 7.24, RTA strategy))
    drw.hint0 = $('drawHint').textContent; drwPhHint(); // (beta 7.8, Drawing photos) + a line about dragging them, once the plan's places are there
    $('drawHint').hidden = !!S.drawHintOff; $('drawInfoBtn').setAttribute('aria-pressed', String(!S.drawHintOff));
    $('drawInfo').hidden = true; $('drawLabels').setAttribute('aria-pressed', 'true'); $('drawMapMenu').hidden = true;
    $('drawLegend').open = S.drawLegendOpen != null ? S.drawLegendOpen !== false : drwWide() > 700; // folded on a phone until opened
    renderDrawMap(); setWhat(deskOn() && S.drwWhatDesk !== false, false); renderDrawBar(); renderDrawLegend(); // v2.42.28: What to export
    if (!again) $('drawFontNote').hidden = true; // ((beta 7.57, the template's fonts) said once: not again as the Drawing opens)
    if (!again) plNoticeShow(); // beta 6.7 (UX step 4): once, on a phone that had Plan settings and Drawing style: "now one screen: Plan style"
    if (!again) setTimeout(() => { drwNotesSweep(); }, 4000); // ((beta 7.12, Drawing edit) the photos of notes no longer kept: let go)
    if (cefHooks.drawSync) cefHooks.drawSync(); // beta 4.3: the CEF plans of the tower sites
    if (splHooks.drawSync) splHooks.drawSync(); // beta 4.6: the splicing details
    try { renderCredit(); } catch (e) { /* not ready */ } // v2.42.7: the balance at the upper right
    try { tplTestBanners(); } catch (e) { /* not ready */ } // ((stage 11, templates) Testing template: not published, over the plan)
    if (!again) openSheet('drawing');
    setTimeout(cefMovedNote, 0); // ((beta 7.61, E) a site pin moved since its CEF plan took it
    if (!again) { const nm = S.project; setTimeout(() => { asbAskDrw(nm).catch((e) => LOG.warn('asb.ask', errInfo(e))); }, 400); } // ((beta 7.70) an As-Built made before its As-Plan's drawing came with it: asked once
    setTimeout(cloDrawNote, 0); // ((beta 7.59) Automatic closures: what the plan needs (its button), what can't be met)
    requestAnimationFrame(() => { sizeDrawing(); if (view && drw && view.sc > 0) drw.view = { ...drw.view, cx: view.cx, cy: view.cy, sc: view.sc }; else fitDrawing(); drawDrawing(); drawSeqSoon(); });
  }
  /** v2.41: the numbers of the plan in the preview: the same order as the DXF (along the route from the homing). */
  function drawSeqSoon() {
    if (!drw) return;
    drwPhSoon(drwPhNow ? 0 : null); // (beta 7.8, Drawing photos) where the plan puts the photos, anew (the drawing, its points or the plan style changed) ((beta 7.21, fast edits) a record moved on the Drawing: at once)
    const go = () => { if (!drw) return; const pts = drw.items.map((it) => it.p), MS = dxfMarkSel(pts);
      const NUM = xNow(() => rhDrw(() => poleNums(projPoints(), routeModel()))), on = new Set(MS.ids.map(String)); // ((beta 7.24, RTA strategy) the plan shown's) // v2.42.18: the pole numbers (the same in the DXF and the CSV; beta 6.2: as the export numbers them, without the hidden poles)
      drw.seq = new Map([...NUM.entries()].filter(([id]) => on.has(String(id))).map(([id, n]) => [String(id), n])); drwCardSync(); drawDrawing(); };
    if (window.GeDxfTpl && window.GeDxfTpl.markOrder) go(); else loadScript('dxftpl.js').then(go).catch((e) => LOG.warn('draw.seq', errInfo(e)));
  }
  /* (beta 7.8, Drawing photos) The photos where the plan puts them: with the company template on the phone, the Drawing makes the plan of the
     drawing it shows (planJob, as Export › Plan drawing makes it, quietly: (beta 7.10, Plan kept) the roads kept with the project, no photo files) in a worker of
     its own, and draws each photo's frame where report.photoAt says, at its size, with its line to its pole when the plan has one: from
     the pole as the Drawing shows it (the plan draws the pole beside its road, dp; the photo keeps its place from it). Made again when the
     Drawing opens, when its drawing, points or plan style change, and after a photo is moved; a newer one, an export or Back stops the one
     being made. Outside Edit route a frame dragged moves its photo: kept as pmeta().phPin[id] (its centre from dp, metres), which the
     export's job carries (GeDxfTpl.build puts it there first: the labels and the other photos keep off it). A photo tapped: the information
     line says whether it was placed by hand, with Back to automatic. Without a template, the Drawing as before. (Kept on this phone: the
     team does not get them yet.) */
  let drwPhT = 0, drwPhGen = 0, phWorker = null, phWorkerEnd = null, phBuild = null, seedSigC = null, drwPhWait = false, drwPhNow = false, phAgain = false; // (phBuild: the plan being made, its signature) ((beta 7.31, instant edits) phAgain: a newer one asked for while it is made)
  const drwPhMem = new Map(), phDimC = new Map(); // (each project's last preview; each photo's size)
  /* (stage 35, item 123) The owner: "double check drawing on the roads why it is not shown for a couple of seconds. this is important." The plan, and so its
     roads, was kept only while the app was open (drwPhMem): at each start of the app, and for a project that came again, the Drawing showed its own drawing,
     without roads, until the plan's worker had made the plan (about 2 s on a phone). Now:
     - the newest plan made is kept on the phone too (packs store, ~planshown: one project's, with what it was made for), read when the app starts: the
       Drawing opens with it at once and the plan is made behind it quietly, as after an edit ("Updating…"); not made at all when nothing changed since,
       the same day (its signature, its date): the plan kept is the plan made, the export's;
     - while there is no plan to show yet (the first one, another template or Plan style, the proposed poles plan), in Edit route and while a pull-off's
       poles are tapped: the roads kept with the project (rkGet) drawn under the Drawing's own drawing, as soon as it opens (drwRoadsPaint). */
  const PS_KEY = '~planshown';
  let psRec, psRead = null, psT = 0, psWant = null; // (psRec: the plan kept, as read (null: none; undefined: not read yet); psWant: the one to keep next)
  const psDay = () => new Date().toDateString();
  const psTpl = (proj) => { const ct = tplTestFor('geo'), P = ct ? null : projTpl(proj); return ct ? `test:${ct.at}` : P ? `share:${P.hash}` : `${(S.dxfSeed || {}).at || ''}|${(S.dxfSeed || {}).name || ''}`; }; // ((beta 7.57, matching shares) or the one that came with the project) // (the template it was made on)
  /** The plan kept on the phone, read once (null: none, or kept by another version of the app). */
  function psLoad() {
    if (!psRead) psRead = dbGet('packs', PS_KEY).catch(() => null).then((r) => { if (psRec === undefined) psRec = r && r.ph && r.ph.list && r.v === VER_LABEL ? r : null; return psRec; });
    return psRead;
  }
  /** The plan kept, for the Drawing as it opens (proj; pk: the plan shown), made ready to draw (the project's plan in memory from now on); null: none for it. */
  function psTake(proj, pk) {
    const r = psRec; if (!r || r.proj !== proj || (r.rh || 'a') !== (pk || 'a') || r.row !== rowIdx() || r.zone !== S.zone || r.tpl !== psTpl(proj) || dxfMode() !== 'tpl') return null;
    let plan = null; try { plan = drwPlanMake(r.ph.list); } catch (e) { LOG.warn('draw.plan.kept', errInfo(e)); } if (!plan) return null;
    const ph = { ...r.ph, plan, mvIdx: new Map((r.ph.mv || []).map((m, i) => [m.id, i])), n: ++drwPlanN, sig: r.day === psDay() ? r.ph.sig : '', kept: true }; // (another day: its date is not today's, made again)
    for (const [k, v] of drwPhMem) if (k !== proj && v.plan) drwPhMem.set(k, { ...v, plan: null, sig: '' }); drwPhMem.set(proj, ph); // (one project's plan kept at a time, as drwPhRun)
    for (const [id, t] of r.rd || []) RISER_TXT.set(id, t);
    LOG.info('draw.plan.kept', { made: r.made, same: !!ph.sig, items: plan.count.items });
    return ph;
  }
  /** A plan the worker made (rep: its report): kept on the phone a moment later (the newest only; at once when the app goes to the background). */
  function psKeep(proj, ph, rep) {
    if (!ph || !ph.list || !ph.sig) return;
    psWant = { proj, ph, rh: ph.rh || 'a', row: ph.row, zone: S.zone, tpl: psTpl(proj), day: psDay(), rd: Array.isArray(rep && rep.riserDetails) ? rep.riserDetails.filter((x) => x && x.texts).map((x) => [String(x.id), x.texts]) : [] };
    clearTimeout(psT); psT = setTimeout(() => (window.requestIdleCallback ? requestIdleCallback(psFlush, { timeout: 3000 }) : psFlush()), 1500); // (when the phone is idle: never during a drag)
  }
  function psFlush() {
    clearTimeout(psT); const W = psWant; psWant = null; if (!W) return;
    const r = { k: PS_KEY, proj: W.proj, rh: W.rh, row: W.row, zone: W.zone, tpl: W.tpl, day: W.day, v: VER_LABEL, made: W.ph.made, rd: W.rd, ph: { ...W.ph, plan: null, mvIdx: null } };
    psRec = r; if (!psRead) psRead = Promise.resolve(r);
    dbPut('packs', r).catch((e) => LOG.warn('draw.plan.keep', errInfo(e)));
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && psWant) psFlush(); });
  /** The plan kept for a project let go (the project deleted, or replaced whole by a file's copy: its records, roads or places changed). */
  function psDrop(proj) {
    if (psWant && psWant.proj === proj) { clearTimeout(psT); psWant = null; }
    const gone = () => { psRec = null; dbDel('packs', PS_KEY).catch(() => {}); };
    if (psRec && psRec.proj === proj) gone(); else if (psRec === undefined) psLoad().then((r) => { if (r && r.proj === proj) gone(); });
  }
  /** The roads kept with the open project's plan (rkGet), ready to draw under the Drawing's own drawing: each kind one path, in metres from their middle; null
   *  without them, and while they are read (the Drawing drawn again when they come). Only with the company's plan (Plan drawing) and its roads on (Plan style). */
  let drwRkC = null, drwRkWait = '';
  function drwRoadsNow() {
    if (!drw || dxfMode() !== 'tpl' || !$('dxfRoads').checked || drwBase() !== 'off') return null; // (a map under the Drawing: its own roads)
    const id = (pmeta(drw.project).planRoads || {}).id; if (!id) return null;
    const K = rkMem.get(id);
    if (!K) { if (drwRkWait !== id) { drwRkWait = id; const proj = drw.project; rkGet(proj).catch(() => null).then(() => { drwRkWait = ''; if (drw && drw.project === proj && !$('drawing').hidden && !drwPlanOn()) drawDrawing(); }); } return null; }
    if (drwRkC && drwRkC.K === K && drwRkC.zone === S.zone) return drwRkC.P ? drwRkC : null;
    const seen = new Set(), at = (q) => `${Math.round(q[0])},${Math.round(q[1])}`, L = [];
    for (const x of K.parts) if (x && x.zone === S.zone) for (const r of x.roads || []) { if (!r || !Array.isArray(r.pts) || r.pts.length < 2) continue; const k = `${r.name}|${r.pts.length}|${at(r.pts[0])}|${at(r.pts[r.pts.length - 1])}`; if (!seen.has(k)) { seen.add(k); L.push(r); } } // (a road in two places' parts once, as planJob joins them)
    drwRkC = { K, zone: S.zone, P: null }; if (!L.length || typeof Path2D === 'undefined') return null;
    const O = L[0].pts[0].slice(), P = { major: new Path2D(), minor: new Path2D(), path: new Path2D() }; // (from a point of theirs: the canvas's numbers stay small)
    for (const r of L) { const p = P[r.cls] || P.minor; r.pts.forEach((q, i) => (i ? p.lineTo(q[0] - O[0], q[1] - O[1]) : p.moveTo(q[0] - O[0], q[1] - O[1]))); }
    Object.assign(drwRkC, { P, O, n: L.length }); return drwRkC;
  }
  const RK_UNDER = '#d5dae0'; // (the roads under the Drawing's own drawing: light grey bands, about as wide as the road)
  function drwRoadsPaint(g, d, cv, v) {
    const R = drwRoadsNow(); if (!R) return;
    g.save(); g.translate(cv.width / 2 + (R.O[0] - v.cx) * v.sc, cv.height / 2 + (v.cy - R.O[1]) * v.sc); g.scale(v.sc, -v.sc);
    g.lineJoin = 'round'; g.lineCap = 'round'; g.setLineDash([]); g.strokeStyle = RK_UNDER;
    for (const [k, m, px] of [['path', 2, 1], ['minor', 5, 1.5], ['major', 8, 2.5]]) { g.lineWidth = Math.max(m, px * d / v.sc); g.stroke(R.P[k]); } // (metres, never thinner than px on the screen)
    g.restore(); drw.rkDrawn = R.n;
  }
  const strHash = (s) => { let h = 2166136261, k = 5381; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h = Math.imul(h ^ c, 16777619); k = (Math.imul(k, 33) + c) | 0; } return `${s.length}:${(h >>> 0).toString(36)}:${(k >>> 0).toString(36)}`; };
  function drwPhSoon(ms, how, make) { if (how === 'tools' && drwOffTry()) return; if (how === 'tools' && !make) drwOnTry(); /* ((beta 7.31, instant edits) Automatic On: drawn at once (drwOnTry), the plan made behind it all the same, quietly: the plan shown is then the export's to the last digit */ if (how !== 'tools' && drw && drw.ph && drw.ph.base && !drwAutoOn()) { drw.valWait = true; setTimeout(drwAutoUi, 0); } if (how !== 'tools') drwPhFull = true; clearTimeout(drwPhT); /* ((beta 7.22, automatic) Off: an edit drawn at once, no plan made (drwOffTry); the survey changed: its values wait for the plan made with the places kept) */ drwPhWait = true; drwPhT = setTimeout(() => { drwPhWait = false; drwPhGo(false); }, ms == null ? 120 : ms); } /* ((beta 7.31, instant edits) 120 ms, not 300: the plans queue (drwPhRun) */ // ((beta 7.20, Drawing) how 'tools': only the Drawing's edits changed (drwJobQuick)) ((beta 7.21) drwPhWait: one asked for, not started yet)
  /* (beta 7.20, Drawing) The owner: "under drawing, every edit reloads the drawing and it takes time for a large surveys.. is there a more faster way to do it? lets say,
     process only on what was moved or includes what surrounds it and leave anything as is". An edit shows at once on the plan shown (drwMvShowPins: moved, turned,
     sized, coloured, its text, hidden or shown again), and the plan is made again behind it, replacing it when it comes (the selection kept). That plan's job: when
     only the Drawing's edits changed since the last one (drwPhSoon 'tools', and the records, the project's other settings and the export's options as they were:
     drwJobKey), the last job with the edits as they are now (drwJobQuick: the same job planJob makes, without making it again on the screen's thread); else made
     anew. drwPhFull: a preview asked for since the last one that needs the job made anew. */
  let drwPhFull = true, drwJobC = null;
  const JOB_TOOLS = ['pins', 'poleAt', 'style', 'styleKind', 'leaders', 'leadOff', 'cloStyle', 'text', 'notes', 'order', 'hide', 'llForm', 'gridOff']; // (toolJob's fields) ((beta 7.23, fixes) llForm)
  const drwBubOn = (t) => t.cloStyle === 'bubble' || Object.values(t.style || {}).some((x) => x && x.callout === 'bubble') || ((t.styleKind || {}).closurelabel || {}).callout === 'bubble'; // (as planJob: a closure's bubble says its size)
  /** What planJob reads that the Drawing's edits do not change: the project's records, its other settings, the export's options and the plan style (a hash). */
  function drwJobKey(proj) {
    const m = pmeta(proj), o = {}; for (const k of Object.keys(m).sort()) if (!MV_KEYS.includes(k) && !['mvTurn', 'mvRec', 'planGrid', 'shares', 'recv', 'updates', 'team', 'chg', 'plLock', 'parts', 'autoOff', 'drwAt', 'drwGone', 'rtaEd', 'look', 'lookSaid', 'lookOut'].includes(k)) o[k] = m[k]; /* ((beta 7.24, Drawing edits shared) drwAt, drwGone: when each edit was made, not what) */ /* ((beta 7.22, parts) parts: looked at once, drwPartsOnce) ((beta 7.22, automatic) autoOff: how the Drawing makes it, not what) */ // ((beta 7.21, fast edits) plLock: the places kept, carried by the job itself (drwJobQuick))
    return strHash(JSON.stringify([proj, S.zone, rowIdx(), dxfMode(), S.exp, plStyle(), o, points.filter((q) => q.project === proj)]));
  }
  /** The last preview's job with the Drawing's edits as they are now (C: drwJobC), as planJob would make it; null: made anew (a closure's bubble on or off changes its records' rows). */
  function drwJobQuick(C) {
    const m = pmeta(C.proj), tools = toolJob(m, C.J.PS); if (drwBubOn(tools) !== C.bub) return null;
    const job = C.J.jobOf(C.st); for (const k of [...JOB_TOOLS, 'gridKeep', 'date', 'lock']) delete job[k];
    const LK = planLockNow(C.proj); // ((beta 7.21, fast edits) the places kept, as they are now) ((stage 26) put after the tools, where jobOf puts it: the same job, key for key)
    Object.assign(job, { phPin: mvOk(m.phPin, isEN), numPin: mvOk(m.numPin, isEN), lblPin: mvOk(m.lblPin, isEN), cabPin: mvOk(m.cabPin, (v) => isObj(v) && isEN(v.at)) }); // (where jobOf puts them: as planJob reads them)
    const gk = pinsAny(m) ? planGridOf(m) : null; if (gk) job.gridKeep = gk;
    return Object.assign(job, tools, LK ? { lock: LK } : {}, { date: new Date() });
  }
  /* (beta 7.21, fast edits) The owner (1 Dec, on beta 7.20): "edit on drawings: is there a much better way that the editing simply works fast enough without
     recalculation or redrawing the plan so much and eating time? make it more dynamic and intuitive editing like a professional way.."; asked, "Yes, keep
     everything in place". The layout lock: from the first edit made on the Drawing (a project edited before 7.21: from its next one), every place the plan
     worked out for its items (dxftpl.js job.lock: each pole's details, number and photo, each span's length and cable label, closures, loops, names… as the
     plan shown has them, report.lock) is kept with the project and taken by every plan made after (the preview and every export): an edit moves only
     what was edited, a point moved takes its own labels with it, and nothing else is looked for again (the plan is made sooner). Kept in the phone's
     IndexedDB (packs store, ~planlock:<id>; pmeta().plLock { id, at, n } names it, wait: true until a plan shown gives it), not the user's own changes: the
     changes count and Back to automatic leave it (an item put back goes where the lock has it); Re-arrange automatically lets it go (asked first; Undo). A
     plan made with it gives back its places (new points' labels placed round the rest): kept, so they stay too. Not in backups or team shares (as the
     other Drawing edits): a project without it is laid out as before and kept again at its next edit. */
  const LK_PRE = '~planlock:', lkMem = new Map(); // (each lock read or kept: id → its places)
  let lkChain = Promise.resolve();
  /** The places kept for a project's plan (job.lock), read once from the phone; null: none (not edited, or let go). */
  async function planLockOf(proj, M) { // ((beta 7.26, RTA plans editable) M: the meta of the plan asked for (its own places); none: the project's as it is)
    const P = (M || pmeta(proj)).plLock, id = P && P.id; if (!id) return null; if (lkMem.has(id)) return lkMem.get(id);
    const r = await dbGet('packs', LK_PRE + id).catch(() => null), L = r && r.lock && r.lock.at && typeof r.lock.at === 'object' ? r.lock : null;
    if (lkMem.size > 4) lkMem.clear(); lkMem.set(id, L); return L;
  }
  /** The same, as read already (a quick job made on the screen's thread); undefined: not read yet. */
  const planLockNow = (proj) => { const P = pmeta(proj).plLock, id = P && P.id; return id ? (lkMem.has(id) ? lkMem.get(id) : undefined) : null; };
  /** Keep a plan's places (lock: report.lock of the plan shown) for a project, at once in memory, written to the phone after (one at a time); why: logged. */
  function planLockPut(proj, lock, why) {
    if (!lock || !lock.at) return; const m0 = pmeta(proj), id = (m0.plLock && m0.plLock.id) || uid(), n = Object.keys(lock.at).length;
    lkMem.set(id, lock); S.meta = S.meta || {}; S.meta[proj] = { ...pmeta(proj), plLock: { id, at: new Date().toISOString(), n } }; persist();
    lkChain = lkChain.then(() => dbPut('packs', { k: LK_PRE + id, project: proj, lock })).catch((e) => LOG.warn('plan.lock.keep', errInfo(e)));
    LOG.info('plan.lock', { why, n, kb: Math.round(JSON.stringify(lock).length / 1024) });
  }
  /** Let a project's kept places go (wait: kept again from the next plan shown); returns the places let go (for Undo). */
  function planLockDrop(proj, wait) {
    const P = pmeta(proj).plLock, id = P && P.id, was = id && lkMem.has(id) ? lkMem.get(id) : null, m = { ...pmeta(proj) };
    if (wait) m.plLock = { wait: true, at: new Date().toISOString() }; else delete m.plLock; S.meta = S.meta || {}; S.meta[proj] = m; persist();
    if (id) { lkMem.delete(id); lkChain = lkChain.then(() => dbDel('packs', LK_PRE + id)).catch(() => {}); }
    return was;
  }
  /* ((beta 7.57, no merge) the share merge's pure part (stage 40, item 159: shFlat to shJoin, the splicing details and each CEF plan put together part
     by part with this phone's) is gone: the owner (14 Dec), "two users' edits are never merged"; a project is taken whole, Replace or Keep both) */
  /* (beta 7.24, Drawing edits shared) The owner (2 Dec, on the demo): "Shared project does not include the edits made on the drawing side. can you allow this
     drawing edits be included on shared file? allow a persistent file to be saved both drawings and other details." A project's Drawing edits now travel with
     it: the team share (the whole project; only the changes: those made since), the team mailbox, a backup and the KMZ's G-eSAA data, in their points.json
     as drawing { kind: 'drawing', v: 1, stores, at, gone, lock, roads } (an app before 7.24 reads meta and points only: it ignores it). The edits (DRW_SH):
     the places (phPin, numPin, lblPin, cabPin, mvPin, poleAt), the styles and sizes (mvStyle, mvKind), the texts (mvText), what is hidden (mvHide), the
     user's own texts and photos (drwNotes, their pictures in the file), the draw order (mvOrder), the grid kept with them (planGrid), the changes list's
     notes (mvTurn, mvRec), Automatic On / Off (autoOff), the parts carried once (parts), the riser insets (their places and sizes are mvPin / mvStyle);
     with them the places kept (7.21's lock, its own file on the phone) and the roads kept for the plan, so the plan made on the other phone is this one.
     Each item is dated when it is kept (pmeta drwAt { store: { item: time } }; taken back: drwGone, the same): a deletion (Back to automatic, Put all back, a note removed)
     is dated as one. ((beta 7.57, no merge) the dates still travel, but a Drawing that comes is taken whole, as it came (drwTake): nothing is put
     together item by item with this phone's) */
  const DRW_MAP = ['phPin', 'numPin', 'lblPin', 'cabPin', 'mvPin', 'mvStyle', 'mvKind', 'poleAt', 'mvText', 'mvHide', 'mvTurn', 'mvRec'], DRW_ONE = ['planGrid', 'autoOff', 'parts', 'rtaEd'], DRW_SH = [...DRW_MAP, 'drwNotes', 'mvOrder', ...DRW_ONE]; // ((stage 40, item 159) mvOrder: one item per item it orders (drwItems), no longer one for all
  /* (beta 7.29, the Drawing shared whole) The owner (3 Dec, on 2.45.30 / beta 7.28): "the edits, the grids and the settings of other users edit on the drawing
     is not being pass through even if the whole project is shared." What a project carries now, besides its Drawing's edits (DRW_SH):
     - DRW_PRJ, the project's own settings that shape its plans, each one item dated as the edits are: its details in the title blocks (site, siteExtra,
       siteName, serial, plaId, contractor, purpose, globeRep, date), Hard to acquire RTA (rtaHard), the pole numbers (nums), the KMZ reference's items
       picked for the plan (refPick, and the reference itself in a whole share or a backup), the grid moved by hand (gridOff, the grid's own agent's key),
       and its Plan style (look: lookSync below). A whole share used to leave all of them as the older copy had them (only a new project took them).
     - the three plans' own edits (rtaEd) item by item (each plan, each store, each item: rta in the pack; the whole object too, for the apps of 7.26 to
       7.28), not as one: a plan shown on the other phone kept its places again at each look (the lock's time), which made its whole rtaEd the newer one.
     - the layout (the places kept, 7.21's lock, the RTA plan's and each plan's own, and the grid kept with them, planGrid): from whoever edited the Drawing
       last (drwLastEd: the newest dated edit), not by the lock's own time (it is renewed at every plan made with it, so the phone that only looked at its
       older copy always had the newer one). A whole project (a whole share, a backup) gives its layout as it is, none included.
     A whole project's item of the same date as this phone's is the sender's (an edit made before its date was kept: the sender's copy is the one handed
     over); only the changes: this phone's stays, as before. */
  const DRW_PRJ = ['site', 'siteExtra', 'siteName', 'serial', 'plaId', 'contractor', 'purpose', 'globeRep', 'date', 'rtaHard', 'nums', 'refPick', 'siteOff' /* ((beta 7.79, gap 34) which of the site's details were emptied by hand */, 'gridOff', 'look', 'plook' /* ((beta 7.84) how a CORE or ACCESS plan is drawn: cables side by side, their space, their names between closures, boxes inside the road */, 'region', 'startDate' /* ((beta 7.50, shares shown) the region (on the BOQ) and the start date changed later in Projects: a phone that already had the project kept its own */,
    'siteFields' /* ((beta 7.57, the Dec 14 scan, C1) the site details as Project details keeps them: the plan, the dummy NAP id and the CEF plan read them first, and a teammate who had the project kept the older ones */,
    'poleTypes' /* ((beta 7.57, the Dec 14 scan, C5) the custom pole types its poles use, with their prefixes (typesKeep) */, 'net', 'odn' /* ((beta 7.72, D21) its network type and an ODN project's own settings */,
    'exSheets', 'exSheetsKept', 'xcPlan' /* ((beta 7.57, the Dec 14 scan, C2) “Sheets for the existing cable” (and that it was kept On for the project) and “Existing cables on the plan”: each phone worked out its own, so one project printed with other sheets and cables on another phone */], DRW_ALL = [...new Set([...DRW_SH, ...DRW_PRJ])];
  const rtaKey = (k, part, st, it) => JSON.stringify(it == null ? [k, part, st] : [k, part, st, it]); // (an item of a plan's own edits: plan, set / del / one, store, item)
  /** The plans' own edits (rtaEd) as items: each plan's each store's each item (set: its value; del: taken back), each of its own stores kept whole (one), but its places kept (plLock: the layout). */
  const rtaFlat = (v) => { const out = new Map(); if (!v || typeof v !== 'object') return out;
    for (const [k, E] of Object.entries(v)) { if (!E || typeof E !== 'object') continue;
      for (const [st, o] of Object.entries(E.set || {})) for (const [it, x] of Object.entries(o || {})) out.set(rtaKey(k, 's', st, it), x);
      for (const [st, o] of Object.entries(E.del || {})) for (const it of Object.keys(o || {})) out.set(rtaKey(k, 'd', st, it), 1);
      for (const [st, x] of Object.entries(E.one || {})) if (st !== 'plLock') out.set(rtaKey(k, 'o', st), x === undefined ? null : x); }
    return out; };
  /** The items back as rtaEd, with each plan's places kept (locks: plan → its plLock or none). */
  const rtaUnflat = (M, locks) => { const out = {}, E = (k) => (out[k] = out[k] || {});
    for (const [fk, x] of M) { let a = null; try { a = JSON.parse(fk); } catch (e) { a = null; } if (!Array.isArray(a)) continue; const [k, part, st, it] = a;
      if (part === 's') { const e = E(k); e.set = e.set || {}; (e.set[st] = e.set[st] || {})[it] = x; } else if (part === 'd') { const e = E(k); e.del = e.del || {}; (e.del[st] = e.del[st] || {})[it] = 1; } else if (part === 'o') { const e = E(k); (e.one = e.one || {})[st] = x; } }
    for (const [k, L] of Object.entries(locks || {})) if (L) { const e = E(k); e.one = { ...(e.one || {}), plLock: L }; }
    return Object.keys(out).length ? out : undefined; };
  /** A store's items: item → value (a note by its id; a store kept whole, or a setting: '*'; the plans' own edits: rtaFlat). */
  const drwItems = (k, v) => { const out = new Map(); if (v == null || v === false) return out; if (k === 'rtaEd') return rtaFlat(v); if (k === 'drwNotes') { if (Array.isArray(v)) v.forEach((n) => { if (n && typeof n === 'object' && n.id != null) out.set(String(n.id), n); }); return out; }
    if (k === 'mvOrder') { if (Array.isArray(v)) v.forEach((x) => { if (x && typeof x === 'object' && x.id != null && String(x.id) !== '') { const id = String(x.id); (out.get(id) || out.set(id, []).get(id)).push(x); } }); return out; } // ((stage 40, item 159) the draw order: each item its own ops, so two people's orders both stay)
    if (DRW_ONE.includes(k) || DRW_PRJ.includes(k)) { out.set('*', v); return out; } if (typeof v === 'object' && !Array.isArray(v)) for (const [it, x] of Object.entries(v)) out.set(it, x); return out; };
  /** (stage 40, item 159) The draw order back as one list (M: item → its ops; at: item → when it was ordered; '*': an app before this one dated the order as
   *  one): the items ordered last applied last (over the others), else in the order they were. */
  const drwOrderList = (M, at) => { const A = at || {}, t = (id) => String(A[id] || A['*'] || ''), ids = [...M.keys()].map((id, i) => [id, i]); ids.sort((x, y) => (t(x[0]) < t(y[0]) ? -1 : t(x[0]) > t(y[0]) ? 1 : x[1] - y[1])); return ids.flatMap(([id]) => M.get(id) || []); };
  /** (beta 7.29) Whether an item is the layout's (the grid kept with the places: the project's planGrid, a plan's own one). */
  const drwLay = (k, it) => k === 'planGrid' || (k === 'rtaEd' && (() => { try { const a = JSON.parse(it); return a[1] === 'o' && a[2] === 'planGrid'; } catch (e) { return false; } })());
  /** (beta 7.29) The newest Drawing edit of a project (A, G: its drwAt, drwGone), the layout and the once-only flags left out: who edited it last. */
  const drwLastEd = (A, G) => { let t = ''; for (const X of [A, G]) for (const [k, o] of Object.entries(X || {})) { if (!(DRW_SH.includes(k) || k === 'gridOff') || k === 'parts') continue; /* ((beta 7.29) the map sheets' grid moved: a Drawing edit too) */ for (const [it, v] of Object.entries(o || {})) if (!drwLay(k, it) && String(v) > t) t = String(v); } return t; };
  const drwRef = new Map(); // (project → each store as last seen: a store changed is a new object, so only those are looked into)
  /** Each project's Drawing items changed since they were last seen dated now (taken back: in drwGone); at persist, so every way an edit is kept is dated. */
  function drwStamp() {
    if (!S.meta || typeof S.meta !== 'object') return; let now = null;
    for (const proj of Object.keys(S.meta)) {
      const m0 = S.meta[proj], m = rhV && rhV.proj === proj && m0 === rhV.view ? rhV.real : m0; if (!m || typeof m !== 'object' || (planB && planB.proj === proj)) continue; // (plan (b) in place: looked at when it is back) ((beta 7.26, RTA plans editable) the Drawing on another plan: the project's own)
      const R = drwRef.get(proj); if (!R) { drwRef.set(proj, Object.fromEntries(DRW_ALL.map((k) => [k, m[k]]))); continue; } // (first seen: as it was kept)
      let A = null, G = null;
      for (const k of DRW_ALL) {
        const v = m[k]; if (R[k] === v) continue; const a = drwItems(k, R[k]), b = drwItems(k, v); R[k] = v; const js = (x) => JSON.stringify(x);
        for (const [it, x] of b) { if (a.has(it) && js(a.get(it)) === js(x)) continue; now = now || new Date().toISOString(); A = A || { ...(m.drwAt || {}) }; A[k] = { ...(A[k] || {}), [it]: now };
          if (m.drwGone && m.drwGone[k] && it in m.drwGone[k]) { G = G || { ...m.drwGone }; G[k] = { ...(G[k] || {}) }; delete G[k][it]; if (!Object.keys(G[k]).length) delete G[k]; } }
        for (const it of a.keys()) { if (b.has(it)) continue; now = now || new Date().toISOString(); G = G || { ...(m.drwGone || {}) }; G[k] = { ...(G[k] || {}), [it]: now };
          if (m.drwAt && m.drwAt[k] && it in m.drwAt[k]) { A = A || { ...m.drwAt }; A[k] = { ...(A[k] || {}) }; delete A[k][it]; if (!Object.keys(A[k]).length) delete A[k]; } }
      }
      if (A) m.drwAt = A; if (G) m.drwGone = G; // (in place: the stores themselves are not changed)
    }
  }
  /** The stores as they are now taken as seen (what a file brought keeps the dates it came with). */
  const drwRefSync = (proj) => { const m = rhRealOf(proj) || pmeta(proj); drwRef.set(proj, Object.fromEntries(DRW_ALL.map((k) => [k, m[k]]))); };
  /* (beta 7.57, cable label edits) The plan renames an id it gave before (a cable label's, dxftpl.js keysNow; report.idsMoved { oldId: newId }): the
     project's Drawing edits kept under the old one are renamed once (drwIdsMove, as the plan shown comes), so they are the item's own again (its place,
     turn, style, words, hiding, draw order, in each RTA plan's own edits too) and a later edit of it (shown again, put back) is not undone by the old
     one, which the plan would still read. The dates go with them (drwAt, drwGone): renaming is no edit and is sent to no one; a teammate's phone renames
     its own. idsMovedMeta: the meta renamed; null: nothing to rename. */
  const ID_STORES = DRW_MAP.filter((k) => !['phPin', 'numPin', 'lblPin', 'poleAt', 'mvKind'].includes(k)); // (the stores kept by item id; cabPin's ids without cab:)
  function idsMovedMeta(m, moved) {
    const to = (id) => (Object.prototype.hasOwnProperty.call(moved, id) && typeof moved[id] === 'string' ? moved[id] : null);
    const ren = (st, it) => { const t = to(st === 'cabPin' ? `cab:${it}` : String(it)); return t == null ? null : st === 'cabPin' ? (t.startsWith('cab:') ? t.slice(4) : null) : t; };
    const reObj = (st, o) => { if (!o || typeof o !== 'object' || Array.isArray(o)) return null; let out = null; for (const k of Object.keys(o)) { const nk = ren(st, k); if (nk == null || nk === k) continue; out = out || { ...o }; if (!(nk in o)) out[nk] = o[k]; delete out[k]; } return out; }; // (one under both: the new one's)
    const reOrd = (L) => (Array.isArray(L) && L.some((x) => x && x.id != null && to(String(x.id))) ? L.map((x) => (x && x.id != null && to(String(x.id)) ? { ...x, id: to(String(x.id)) } : x)) : null);
    let nm = null; const put = (k, v) => { if (v) { nm = nm || { ...m }; nm[k] = v; } };
    ID_STORES.forEach((st) => put(st, reObj(st, m[st]))); put('mvOrder', reOrd(m.mvOrder));
    if (m.rtaEd && typeof m.rtaEd === 'object') { let R = null; // (each RTA plan's own edits: set / del by item, its own draw order)
      for (const [k, E] of Object.entries(m.rtaEd)) { if (!E || typeof E !== 'object') continue; let E2 = null;
        for (const part of ['set', 'del']) for (const [st, o] of Object.entries(E[part] || {})) { const o2 = ID_STORES.includes(st) ? reObj(st, o) : null; if (o2) { E2 = E2 || { ...E }; E2[part] = { ...E2[part], [st]: o2 }; } }
        const ord = E.one && reOrd(E.one.mvOrder); if (ord) { E2 = E2 || { ...E }; E2.one = { ...E.one, mvOrder: ord }; }
        if (E2) { R = R || { ...m.rtaEd }; R[k] = E2; } }
      put('rtaEd', R); }
    for (const dk of ['drwAt', 'drwGone']) { const D = m[dk]; if (!D || typeof D !== 'object') continue; let D2 = null; // (when each was made: with it)
      for (const [st, o] of Object.entries(D)) { let o2 = null;
        if (st === 'rtaEd' && o && typeof o === 'object') for (const fk of Object.keys(o)) { let a = null; try { a = JSON.parse(fk); } catch (e) { a = null; } const nk = Array.isArray(a) && a.length === 4 && ID_STORES.includes(a[2]) ? ren(a[2], a[3]) : null; if (nk == null || nk === a[3]) continue; const k2 = rtaKey(a[0], a[1], a[2], nk); o2 = o2 || { ...o }; if (!(k2 in o)) o2[k2] = o[fk]; delete o2[fk]; }
        else if (st === 'mvOrder' || ID_STORES.includes(st)) o2 = reObj(st, o);
        if (o2) { D2 = D2 || { ...D }; D2[st] = o2; } }
      put(dk, D2); }
    return nm;
  }
  /** (beta 7.57, cable label edits) A project's Drawing edits renamed once (moved: a plan's report.idsMoved), an RTA plan's view let go meanwhile and
   *  taken again; true: renamed. Nothing kept under an old id (the plan's places kept only: the next plan kept has the new ones): nothing done. */
  function drwIdsMove(proj, moved) {
    if (!proj || !moved || typeof moved !== 'object' || planB || !S.meta || !S.meta[proj] || !idsMovedMeta(rhRealOf(proj) || pmeta(proj), moved)) return false;
    const rhK = rhV && rhV.proj === proj ? rhV.k : null; if (rhK) rhViewOut();
    drwStamp(); const nm = idsMovedMeta(pmeta(proj), moved); // (what was edited before dated first: the renaming itself is not)
    if (nm) { S.meta[proj] = nm; drwRefSync(proj); persist(); LOG.info('draw.ids.moved', { n: Object.keys(moved).length }); }
    if (rhK && drw && drw.project === proj && drw.plan === rhK) rhViewIn(rhK);
    return !!nm;
  }
  /** A project's Drawing edits to send (U: a share's update; only the changes: the items dated after U.since, the places kept when newer, no roads), or
   *  null when it has none. */
  /** ((beta 7.57, C5) A project's custom pole types (DRW_PRJ 'poleTypes'): those its poles use now, with the prefix each pole kept, else this phone's, else the list's. */
  function typesKeep(name) {
    const m = rhRealOf(name) || pmeta(name), was = Array.isArray(m.poleTypes) ? m.poleTypes : [], M = new Map();
    for (const p of points) if (p.project === name && (p.element || 'Pole') === 'Pole' && p.poleType && !M.has(p.poleType) && !BUILTIN_TYPES.some((b) => b.n === p.poleType)) {
      const w = was.find((y) => y && y.n === p.poleType), pre = p.typeP || typePrefix(p.poleType) || (w && w.p) || ''; if (pre) M.set(p.poleType, { n: p.poleType, p: pre }); }
    const L = [...M.values()].sort((a, b) => (a.n < b.n ? -1 : a.n > b.n ? 1 : 0));
    if (JSON.stringify(L) !== JSON.stringify(was)) { if (L.length) m.poleTypes = L; else delete m.poleTypes; }
  }
  async function drwPack(name, U) {
    typesKeep(name); if (!planB) { rhViewSync(); lookSync(); } drwStamp(); const m = rhRealOf(name) || pmeta(name), since = U && !U.full ? String(U.since || '') : '', A = m.drwAt || {}, G = m.drwGone || {}, stores = {}, at = {}, gone = {}, rta = { items: {}, at: {}, gone: {} }; let n = 0; // ((beta 7.26, RTA plans editable) the project's own, the Drawing on another plan or not)
    for (const k of DRW_ALL) {
      if (k === 'look') continue; // (below: the phone's when the project has none of its own)
      if (k === 'mvOrder') { // ((stage 40, item 159) the draw order: each item's ops with its date; the whole list when any changed (an app before this one takes it as one, dated '*': its latest))
        const O = drwItems(k, m[k]), A0 = A[k] || {}, G0 = G[k] || {}, tOf = (it) => String(A0[it] || A0['*'] || '');
        if (since && ![...O.keys()].some((it) => tOf(it) > since) && !Object.values(G0).some((t) => String(t) > since)) continue;
        if (O.size) { stores[k] = drwOrderList(O, A0); const ta = {}; for (const it of O.keys()) if (tOf(it)) ta[it] = tOf(it); const mx = Object.values(ta).sort().pop(); if (mx) ta['*'] = mx; if (Object.keys(ta).length) at[k] = ta; n += O.size; }
        for (const [it, t] of Object.entries(G0)) { if (since && !(String(t) > since)) continue; (gone[k] = gone[k] || {})[it] = String(t); n++; }
        continue;
      }
      for (const [it, x] of drwItems(k, m[k])) { const t = String((A[k] || {})[it] || ''); if (since && !(t > since)) continue; n++;
        if (k === 'rtaEd') { rta.items[it] = x; if (t) rta.at[it] = t; continue; } // ((beta 7.29) the plans' own, item by item)
        if (k === 'drwNotes') (stores[k] = stores[k] || []).push(x); else if (DRW_ONE.includes(k) || DRW_PRJ.includes(k)) stores[k] = x; else (stores[k] = stores[k] || {})[it] = x; if (t) (at[k] = at[k] || {})[it] = t; }
      for (const [it, t] of Object.entries(G[k] || {})) { if (since && !(String(t) > since)) continue; if (k === 'rtaEd') rta.gone[it] = String(t); else (gone[k] = gone[k] || {})[it] = String(t); n++; }
    }
    const hasRta = Object.keys(rta.items).length || Object.keys(rta.gone).length;
    if (hasRta && m.rtaEd) { stores.rtaEd = m.rtaEd; at.rtaEd = { '*': Object.values(rta.at).sort().pop() || '' }; } // (as one, for the apps of 7.26 to 7.28)
    const LK = lookOf(name), lookT = String(LK.t || ''); if (!since || lookT > since) { stores.look = LK.v; if (lookT) at.look = { '*': lookT }; n++; } // ((beta 7.29) the Plan style the project's plans are made with)
    if (!LK.own && m.lookOut !== lookT && !(U && U.copy)) { m.lookOut = lookT; persist(); } // ((stage 40, item 159) this phone's own Plan style went with it: when it comes back, the later of the two is used (drwMerge))
    let lock = null; const P = m.plLock; if (P && P.id && (!since || String(P.at || '') > since)) { const L = await planLockOf(name, m).catch(() => null); if (L) lock = { at: String(P.at || ''), n: Object.keys(L.at || {}).length, lock: L }; }
    const plocks = {}; for (const k of ['b', 'm']) { const Q = ((((m.rtaEd || {})[k] || {}).one) || {}).plLock; if (!Q || !Q.id || (since && !(String(Q.at || '') > since))) continue; const L = await planLockOf(name, { plLock: Q }).catch(() => null); if (L) plocks[k] = { at: String(Q.at || ''), n: Object.keys(L.at || {}).length, lock: L }; } // ((beta 7.26, RTA plans editable) the proposed poles plan's and the merged plan's own places)
    let roads = null; if (m.planRoads && m.planRoads.id) { const K = await rkGet(name).catch(() => null), P = K ? K.parts.filter((x) => x && (!since || String(x.at || '') > since)) : []; if (P.length) roads = { parts: P }; } // ((beta 7.50, shares shown) only the changes: the roads kept or got again since the last share too (before: none, so the other phone got its own, or had none offline))
    let ref = null; { /* ((beta 7.57, the Dec 14 scan, C4) the project's KMZ reference goes whenever it has one (before: only when items of it were picked for the plan, so the
      other phone had none, or its own older one, and the As-Plan BOQ and the reference lines differed; the mailbox sent it apart, shares and backups did not) */
      const info = refInfo(name); if (info && (!since || String(info.at || '') > since || String((A.refPick || {})['*'] || '') > since)) { const rec = await dbGet('packs', refKey(info.id)).catch(() => null); if (rec && rec.geo) ref = { name: info.name, at: info.at, n: info.n || {}, geo: rec.geo }; } } // ((beta 7.29) the KMZ reference its plans draw items of)
    return n || lock || roads || ref || Object.keys(plocks).length ? { kind: 'drawing', v: 1, full: !since, stores, at, gone, ...(hasRta ? { rta } : {}), last: drwLastEd(A, G), ...(lock ? { lock } : {}), ...(roads ? { roads } : {}), ...(Object.keys(plocks).length ? { plocks } : {}), ...(ref ? { ref } : {}) } : null;
  }
  /** How many of a project's Drawing items were changed or taken back after since (Share's only the changes says so). */
  const drwSince = (name, since) => { drwStamp(); const m = rhRealOf(name) || pmeta(name); return [m.drwAt, m.drwGone].reduce((t, X) => t + Object.values(X || {}).reduce((u, o) => u + Object.values(o || {}).filter((v) => String(v) > since).length, 0), 0); };
  /** The items a Drawing pack carries (its stores' items, the plans' own, the deletions). */
  const drwCount = (D) => (D && D.kind === 'drawing' ? Object.entries(D.stores || {}).reduce((t, [k, v]) => t + (k === 'rtaEd' && D.rta ? 0 : DRW_ONE.includes(k) || DRW_PRJ.includes(k) ? 1 : Array.isArray(v) ? v.length : v && typeof v === 'object' ? Object.keys(v).length : 0), 0) + Object.values(D.gone || {}).reduce((t, v) => t + Object.keys(v || {}).length, 0) + (D.rta ? Object.keys(D.rta.items || {}).length + Object.keys(D.rta.gone || {}).length : 0) : 0);
  /** The pictures of the notes in a Drawing pack (their photo ids). */
  const drwPackPids = (D) => (D && D.stores && Array.isArray(D.stores.drwNotes) ? D.stores.drwNotes.map((n) => n && n.photo && n.photo.pid).filter(Boolean) : []);
  /** (beta 7.57, no merge) A Drawing pack (D, from a share, the mailbox or a backup) taken as it came, into a project just opened here (Replace, Keep both
   *  or a new one): each kind of Drawing edit the pack has is the sender's, with its dates and deletions; its notes' pictures from the file (z, pre); the
   *  places kept (the plan's and the RTA plans'), its Plan style, its KMZ reference and its roads. Returns what it took. (Until 7.56 drwMerge put two
   *  copies together item by item, the newer winning: the owner, 14 Dec 2026, "two users' edits are never merged".) */
  async function drwTake(z, pre, proj, D) {
    if (!D || D.kind !== 'drawing' || !S.meta || !S.meta[proj]) return null;
    const rhK = rhV && rhV.proj === proj ? rhV.k : null; if (rhK) rhViewOut(); // ((beta 7.26, RTA plans editable) into the project's own; the Drawing's plan again after)
    if (!planB) lookSync();
    const m = { ...S.meta[proj] }, A = { ...(m.drwAt || {}) }, G = { ...(m.drwGone || {}) }, TA = D.at || {}, TG = D.gone || {}, ST = D.stores || {}, pids = [], out = { took: 0, gone: 0 };
    if (m.plLock && m.plLock.id) { const L = await planLockOf(proj).catch(() => null); if (!L) delete m.plLock; } // (a backup's pointer to places kept on the phone it came from)
    const myLocks = Object.fromEntries(['b', 'm'].map((k) => [k, ((((m.rtaEd || {})[k] || {}).one) || {}).plLock || null]));
    for (const k of DRW_ALL) {
      if (k === 'look') continue; // (below)
      if (!(k in ST) && !(k in TA) && !(k in TG) && !(k === 'rtaEd' && D.rta)) continue; // (the pack has no word of it: as it came with the project's details)
      let theirs = drwItems(k, ST[k]), TAk = TA[k] || {}, TGk = TG[k] || {};
      if (k === 'rtaEd') { if (D.rta) { theirs = new Map(Object.entries(D.rta.items || {})); TAk = D.rta.at || {}; TGk = D.rta.gone || {}; } else { const t0 = String((TA.rtaEd || {})['*'] || ''); TAk = Object.fromEntries([...theirs.keys()].map((it) => [it, t0])); TGk = {}; } } // (an app of 7.26 to 7.28: as one, its date for each)
      if (k === 'mvOrder') { const t0 = String(TAk['*'] || ''); TAk = { ...TAk }; delete TAk['*']; if (t0) for (const it of theirs.keys()) if (!TAk[it]) TAk[it] = t0; TGk = { ...TGk }; delete TGk['*']; } // (from an app before stage 40: the order as one, its date for each)
      const val = new Map(theirs); out.took += val.size; out.gone += Object.keys(TGk).length;
      if (k === 'drwNotes') { for (const n of val.values()) { const pid = n && n.photo && n.photo.pid; if (pid) pids.push(pid); } const L = [...val.values()]; if (L.length) m[k] = L; else delete m[k]; }
      else if (k === 'rtaEd') { const R = rtaUnflat(val, myLocks); if (R) m.rtaEd = R; else delete m.rtaEd; }
      else if (k === 'mvOrder') { const L = drwOrderList(val, TAk); if (L.length) m[k] = L; else delete m[k]; }
      else if (DRW_ONE.includes(k) || DRW_PRJ.includes(k)) { if (val.has('*')) m[k] = val.get('*'); else delete m[k]; }
      else { const o = Object.fromEntries(val); if (Object.keys(o).length) m[k] = o; else delete m[k]; }
      if (Object.keys(TAk).length) A[k] = { ...TAk }; else delete A[k]; if (Object.keys(TGk).length) G[k] = { ...TGk }; else delete G[k];
    }
    if (ST.look && typeof ST.look === 'object') { if (JSON.stringify(m.look) !== JSON.stringify(ST.look)) { m.look = ST.look; if (D.mine) m.lookSaid = 1; else delete m.lookSaid; out.look = true; } const tT = String((TA.look || {})['*'] || ''); if (tT) A.look = { '*': tT }; else delete A.look; } // ((beta 7.29) its Plan style; ((beta 7.70) mine: from this device's own As-Plan (asbDrw), not said as one that came))
    if (Object.keys(A).length) m.drwAt = A; else delete m.drwAt; if (Object.keys(G).length) m.drwGone = G; else delete m.drwGone;
    for (const pid of pids) { const clean = await z.get(`${pre}photos/${pid}.jpg`), thumb = await z.get(`${pre}thumbs/${pid}.jpg`); if (clean || thumb) await dbPut('photos', { id: pid, clean: clean && new Blob([clean], { type: 'image/jpeg' }), thumb: thumb && new Blob([thumb], { type: 'image/jpeg' }) }); }
    const TL = D.lock && D.lock.lock && D.lock.lock.at && typeof D.lock.lock.at === 'object' ? D.lock : null;
    { const P = m.plLock, mine = P && P.id ? await planLockOf(proj).catch(() => null) : null; // ((beta 7.29) the RTA plan's places: the sender's, or none when it had none)
      if (TL) { const id = uid(), old = P && P.id; lkMem.set(id, TL.lock); await dbPut('packs', { k: LK_PRE + id, project: proj, lock: TL.lock });
        if (old) { lkMem.delete(old); await dbDel('packs', LK_PRE + old).catch(() => {}); } m.plLock = { id, at: String(TL.at || new Date().toISOString()), n: Object.keys(TL.lock.at).length }; out.lock = true; }
      else if (!TL && P && P.id) { lkMem.delete(P.id); await dbDel('packs', LK_PRE + P.id).catch(() => {}); delete m.plLock; out.lock = true; } } // (the sender's whole project had none: none, kept again at the next edit)
    { const locks = {}; for (const k of ['b', 'm']) { // ((beta 7.26, RTA plans editable) the proposed poles plan's and the merged plan's own places, as the plan's ((beta 7.29) the sender's)
        const TQ = D.plocks && D.plocks[k] && D.plocks[k].lock && D.plocks[k].lock.at && typeof D.plocks[k].lock.at === 'object' ? D.plocks[k] : null, Q = myLocks[k], mine = Q && Q.id ? (lkMem.has(Q.id) ? lkMem.get(Q.id) : await planLockOf(proj, { plLock: Q }).catch(() => null)) : null;
        if (TQ) { const id = uid(); lkMem.set(id, TQ.lock); await dbPut('packs', { k: LK_PRE + id, project: proj, lock: TQ.lock }); if (Q && Q.id) { lkMem.delete(Q.id); await dbDel('packs', LK_PRE + Q.id).catch(() => {}); } locks[k] = { id, at: String(TQ.at || new Date().toISOString()), n: Object.keys(TQ.lock.at).length }; out.lock = true; }
        else if (!TQ && Q && Q.id) { lkMem.delete(Q.id); await dbDel('packs', LK_PRE + Q.id).catch(() => {}); locks[k] = null; out.lock = true; }
        else locks[k] = mine ? Q : null; }
      const R = rtaUnflat(rtaFlat(m.rtaEd), locks); if (R) m.rtaEd = R; else delete m.rtaEd; }
    if (D.ref && D.ref.geo && Array.isArray(D.ref.geo.points)) { const info = refInfo(proj); if (!info || refPickRef(info) !== refPickRef(D.ref)) { await refTake(proj, D.ref); out.ref = true; } } // ((beta 7.29) the KMZ reference its plan draws items of) ((beta 7.57, C4) whenever it came, picked from or not)
    if (out.look && S.lookOn === proj) lookPut(m.look); // (its Plan style in use now: the one that came)
    S.meta[proj] = { ...m }; drwRefSync(proj); persist(); // (dated as they came)
    if (rhK && drw && drw.project === proj && drw.plan === rhK) rhViewIn(rhK); // ((beta 7.26) the Drawing's plan as it was)
    if (D.roads && Array.isArray(D.roads.parts)) for (const part of D.roads.parts) if (part && Array.isArray(part.bb) && Array.isArray(part.roads)) { const put = { ...part, nb: part.nb || part.bb, pois: part.pois || [] }, kept = await rkPut(proj, put, true).catch(() => null); if (kept === put) out.roads = true; } // ((beta 7.50, shares shown) the sender's roads in place of this phone's own for the same place when the sender edited the Drawing last, or neither did since (before: this phone's own stayed, got at another time or from another source: another plan))
    drwPhMem.delete(proj); psDrop(proj); // (the preview kept for it: made again with them) ((stage 35, item 123) and the one kept on the phone)
    LOG.info('drw.share.take', { ...out, pics: pids.length });
    return out;
  }
  /** (beta 7.29) A KMZ reference that came with a project (R: { name, at, n, geo }) kept as its reference on this phone (as Projects › KMZ keeps one). */
  async function refTake(proj, R) {
    const old = refInfo(proj), id = uid(); await dbPut('packs', { k: refKey(id), geo: R.geo }); if (old) await dbDel('packs', refKey(old.id)).catch(() => {});
    S.refs = { ...(S.refs || {}), [proj]: { id, name: String(R.name || 'reference').slice(0, 120), at: R.at || new Date().toISOString(), n: R.n || {} } }; S.refHidden = { ...(S.refHidden || {}), [proj]: refAsp(proj) };
    if (refFor === proj) { refGeo = null; refFor = null; } persist();
  }
  /* (beta 7.29, the Drawing shared whole) Plan style with the project. The owner's plans on the other phone were made with that phone's Plan style (S.plStyle)
     and its plan settings (S.exp: Pole labels, the drawings and their marks, the RTA plans asked for, the span allowance, clamp types, BOQ table, the
     photos' stamp…), its title block names (S.sig) and its UTM zone: all kept per phone. Decided: a project that came with a Plan style (a share, the
     mailbox, a backup: pmeta().look, LOOK_EXP of them) is made with it while it is open: opened, the phone's own (S.lookMine) is put aside and the
     project's put in its place (S.lookOn: that project); Plan style changed while it is open is that project's; another project opened, the phone's own
     back. A project with none is made with the phone's, as before (byte for byte), and sends the phone's with it (dated when it was set: S.lookAt). Told
     once on the phone: "… came with its own Plan style". */
  const LOOK_EXP = ['dxfMode', 'dxfLabels', 'dxfClampType', 'dxfBoqGrid', 'pmiLoops', 'focPct', 'focMode', 'focM', 'dxfRows', 'dxfRowSel', 'dxfCombos', 'dxfSets', 'dxfMarks', 'dxfNoMarkBy', 'rtaPlans', 'rtaMerge', 'stampOnPlan', 'stampFields', 'dxfPhotos', 'dxfPhotoW', 'dxfRoads', 'dxfHouses',
    'stamp' /* ((beta 7.57, the Dec 14 scan, C8) the plan's photos get the geotag band only with Stamp on AND Same stamp on the plan (geoOnPlan): the second travelled, the first was each phone's own, so one project printed its photos with the band on one phone and without on another */];
  const lookNow = () => JSON.parse(JSON.stringify({ plStyle: S.plStyle || {}, exp: Object.fromEntries(LOOK_EXP.filter((k) => S.exp && S.exp[k] !== undefined).map((k) => [k, S.exp[k]])), sig: S.sig || {}, zone: S.zone }));
  const lookPut = (L) => { if (!L || typeof L !== 'object') return; S.plStyle = JSON.parse(JSON.stringify(L.plStyle || {})); const e = { ...(S.exp || {}) }, X = L.exp || {};
    LOOK_EXP.forEach((k) => { if (k in X) e[k] = JSON.parse(JSON.stringify(X[k])); else if (k === 'stamp') { /* (a Plan style from before beta 7.57 has none: this phone's own stays, as it did) */ } else if (k === 'stampOnPlan') e[k] = false; /* (one from before that switch: as it was) */ else if (k in DEF.exp) e[k] = JSON.parse(JSON.stringify(DEF.exp[k])); else delete e[k]; }); S.exp = e;
    S.sig = { ...DEF.sig, ...(L.sig && typeof L.sig === 'object' ? L.sig : {}) }; if (Number.isFinite(+L.zone) && +L.zone >= 1 && +L.zone <= 60) S.zone = +L.zone; };
  /** A project's Plan style and its time: its own, else this phone's (put aside while another project's is in use). */
  const lookOf = (proj) => { const m = rhRealOf(proj) || pmeta(proj); return m.look && typeof m.look === 'object' ? { v: m.look, t: String(((m.drwAt || {}).look || {})['*'] || ''), own: true } : { v: S.lookOn && S.lookMine ? S.lookMine : lookNow(), t: String(S.lookAt || ''), own: false }; };
  /** At each save: the open project's Plan style in use (its own when it has one), what changed in it kept as its own; this phone's own dated when it changes. */
  function lookSync() {
    if (planB || !S.meta || typeof S.meta !== 'object') return; const cur = S.project || '', real = (p) => (rhV && rhV.proj === p ? rhV.real : S.meta[p]), js = (x) => JSON.stringify(x);
    if (S.lookOn && S.lookOn !== cur) { const m = real(S.lookOn); if (m && js(m.look) !== js(lookNow())) m.look = lookNow(); lookPut(S.lookMine); delete S.lookMine; delete S.lookOn; } // (another project: the phone's own back)
    else if (S.lookOn) { const m = real(cur); if (m && js(m.look) !== js(lookNow())) m.look = lookNow(); } // (Plan style changed while it is open: the project's)
    if (S.lookOn) return; const h = strHash(js(lookNow())); if (S.lookH !== h) { if (S.lookH) S.lookAt = new Date().toISOString(); S.lookH = h; } // (this phone's own: when it was set)
    const m = cur && real(cur); if (!m || !m.look || typeof m.look !== 'object') return;
    const differs = js(m.look) !== js(lookNow()); S.lookMine = lookNow(); lookPut(m.look); S.lookOn = cur;
    if (differs && !m.lookSaid) { m.lookSaid = 1; LOG.info('plan.look.project'); setTimeout(() => { try { toast(`“${cur}” came with its own Plan style: it is used while this project is open. Your Plan style stays for your other projects.`, 7000); } catch (e) { /* not ready */ } }, 0); }
  }
  persistHook = () => { try { lookSync(); } catch (e) { LOG.warn('plan.look', errInfo(e)); } drwStamp(); }; drwStamp(); // ((beta 7.29) the open project's Plan style first, dated with the rest) (every project as it is at start: seen)
  /** (beta 7.31, instant edits) An edit's records (nm, read before its Undo step) with the places kept as they are now: the first edit's Undo step keeps them
   *  (drwLockTake), and the edit kept after it must not drop them (7.21 to 7.30 lost them at a first edit of a style, the map sheets, a text: the plan made then
   *  without them, its labels placed anew, so the plan jumped after a first edit). */
  const lkKeep = (proj, nm) => { const L = pmeta(proj).plLock; if (L) nm.plLock = L; else delete nm.plLock; return nm; };
  /** At an edit on the Drawing: the places of the plan shown kept, when the project has none yet (none shown: from the next one, wait). */
  function drwLockTake() {
    if (!drw) return; const proj = drw.project, P = pmeta(proj).plLock; if (P && (P.wait || (P.id && planLockNow(proj) !== null))) return; // ((beta 7.24, Drawing edits shared) a pointer with no places on this phone (a backup of 7.21 to 7.23 restored): kept again)
    const L = drw.ph && drw.ph.lock && drw.ph.row === rowIdx() ? drw.ph.lock : null;
    if (L) planLockPut(proj, L, 'first edit'); else { S.meta = S.meta || {}; S.meta[proj] = { ...pmeta(proj), plLock: { wait: true, at: new Date().toISOString() } }; persist(); }
  }
  /* (beta 7.21, fast edits) Items just moved on the plan (L: their report entries), drawn there at once on the plan shown exactly as the plan made with the move
     will draw them (dxfpdf.js planMove on the shown plan's display list, with the places kept: nothing else moves), so no plan is made for the move: the plan
     shown is the one the export makes. Only on a plan shown that is up to date (none being made or asked for, the records and settings as it was made with,
     its places kept or taken from it). False: not drawn so (a cable's label, a Tidy block, a tower, a riser detail, a point; see planMove's why): the plan is
     made behind it as before (drawn moved until it comes). */
  function drwMoveNow(L) {
    const P = drw && drw.ph, PD = window.GeDxfPdf, proj = drw && drw.project; if (!P || !P.list || !P.mv || !PD || !PD.planMove || P.row !== rowIdx()) return false;
    if (isOdn(proj) && L.some((m) => m.kind === 'nap')) return false; // ((beta 7.76) an ODN box moved: the plan made with it, its cable at its two ends where it stands now)
    if (!drwAutoOn(proj) && P.base) return false; // ((beta 7.22, automatic) Off: drawn with every other edit since the plan was made (drwOffNow))
    if (drw.phBusy || phBuild || drwPhWait || drwPhFull || !drwJobC || drwJobC.proj !== proj || drwJobC.key !== drwJobKey(proj)) return false; // (the plan shown: the latest, of the records as they are)
    const lk = planLockNow(proj); if (!lk || !(P.locked || lk === P.lock)) return false;
    const M = pmeta(proj), moves = [];
    for (const m of L) { const i = mvIx(m.id), pin = drwPinOf(m, M); if (i == null || !pin) return false; moves.push({ i, at: [+pin[0], +pin[1]], rot: m.kind === 'details' ? drwRotOf(m, M) : null }); }
    const t0 = performance.now(), R = PD.planMove(P.list, P.mv, moves, { sheets: ((P.grid && P.grid.sheets) || []).map((x) => x.box) });
    if (!R || R.why) { LOG.info('draw.move.plan', { why: R ? R.why : 'none', n: L.length }); return false; }
    let plan = null; try { plan = drwPlanMake(R.L); } catch (e) { LOG.warn('draw.move', errInfo(e)); return false; }
    const mv = P.mv.map((m, i) => (R.mv[i] ? { ...m, ...R.mv[i] } : m)); let at = P.at;
    for (const [i, x] of Object.entries(R.mv)) { const m = mv[+i]; if (m.kind !== 'photo' || !at || !at[m.point]) continue; { const A = { ...at[m.point], x: x.box[0], y: x.box[1], how: 'by hand', line: x.line ? x.line.map((q) => [q[0], q[1]]) : null }; delete A.cut; at = { ...at, [m.point]: A }; } } // (its frame where the plan has it)
    drw.ph = { ...P, list: R.L, plan, mv, at, planAt: at, sig: '', made: Date.now(), n: ++drwPlanN, local: (P.local || 0) + 1 }; drwPhMem.set(proj, drw.ph); // (n: a plan shown, as one made would be)
    LOG.info('draw.move.now', { n: L.length, ms: Math.round(performance.now() - t0) }); return true;
  }
  /* (beta 7.21, fast edits) Points moved on the Drawing (their records' places; SH: id → how far, E / N metres, from where the plan shown has them): the plan shown
     moved with them at once (dxfpdf.js planNudge: what is measured from the point with it, a span's length and cable label with the middle of its span, the ends
     of its cable's lines at it), until the plan made with the move comes (drwRecsShow makes it behind, with the places kept) and takes its place: the pole no
     longer jumps back while it is made. Not exact (a span's length says what it said): not a plan made (n), never the export's. */
  function drwRecNow(SH) {
    const P = drw && drw.ph, PD = window.GeDxfPdf; if (!P || !P.list || !P.mv || !PD || !PD.planNudge || P.row !== rowIdx() || !SH || !SH.size) return false;
    const shift = new Map(), ends = [], runs = [], mv = P.mv.slice(), ptsAt = { ...(P.ptsAt || {}) }, drawnAt = { ...(P.drawnAt || {}) }; let at = P.at || null;
    const near = (a, q) => !!(a && q) && Math.hypot(a[0] - q[0], a[1] - q[1]) < 0.05, ends2 = (id) => id.slice(id.indexOf(':') + 1).split('|'), M0 = pmeta(drw.project);
    for (const [pid, d] of SH) {
      const s0 = ptsAt[pid], w0 = drawnAt[pid]; if (!s0 && !w0) continue; const hf = [d[0] / 2, d[1] / 2];
      mv.forEach((m, i) => { if (shift.has(i) || drwStays(m, M0)) return; const a = m.anchor; // ((beta 7.22, parts) a text placed by hand stays where it was put)
        if (near(a, s0) || near(a, w0)) { shift.set(i, d); mv[i] = { ...m, box: [m.box[0] + d[0], m.box[1] + d[1], ...m.box.slice(2)], anchor: [a[0] + d[0], a[1] + d[1]] }; return; }
        if (!ends2(m.id).includes(pid)) return;
        const o2 = ends2(m.id).find((x) => x !== pid), b0 = o2 != null ? (P.drawnAt || {})[o2] || (P.ptsAt || {})[o2] : null; // (where the plan shown has its other end)
        if (m.kind === 'cableline') { if (b0) ends.push({ i, a: w0 || s0, b: b0, d }); } else if (m.kind === 'span' || m.kind === 'cable') { shift.set(i, hf); mv[i] = { ...m, box: [m.box[0] + hf[0], m.box[1] + hf[1], ...m.box.slice(2)], anchor: [a[0] + hf[0], a[1] + hf[1]] }; } });
      const nb = [...new Set(mv.filter((m) => m.kind === 'cableline' && ends2(m.id).includes(pid)).flatMap((m) => ends2(m.id)).filter((x) => x !== pid))].map((x) => (P.drawnAt || {})[x] || (P.ptsAt || {})[x]).filter(Boolean);
      if (nb.length) runs.push({ a: w0 || s0, nb, r: 6, d }); // (the cable's run through it: its corner there)
      if (s0) ptsAt[pid] = [s0[0] + d[0], s0[1] + d[1]]; if (w0) drawnAt[pid] = [w0[0] + d[0], w0[1] + d[1]];
      if (at && at[pid]) { const A = at[pid]; at = { ...at, [pid]: { ...A, x: A.x + d[0], y: A.y + d[1], ...(Array.isArray(A.dp) ? { dp: [A.dp[0] + d[0], A.dp[1] + d[1]] } : {}), line: null } }; }
    }
    if (!shift.size) return false; const t0 = performance.now();
    let plan = null, L2 = null; try { L2 = PD.planNudge(P.list, { shift: [...shift], ends, runs }); plan = drwPlanMake(L2); } catch (e) { LOG.warn('draw.rec.now', errInfo(e)); return false; }
    drw.ph = { ...P, list: L2, plan, mv, at, planAt: at, ptsAt, drawnAt, sig: '' }; drwPhMem.set(drw.project, drw.ph); // (n as it was: a stand-in until the plan comes)
    LOG.info('draw.rec.now', { n: SH.size, items: shift.size, ends: ends.length, runs: runs.length, ms: Math.round(performance.now() - t0) }); return true;
  }
  /** Whether the open project's plan has its places kept (Re-arrange automatically can let them go). */
  const drwLockOn = () => !!(drw && (pmeta(drw.project).plLock || {}).id);
  /* (beta 7.21, fast edits) Re-arrange automatically (the changes list's foot, data-c="rearrange"): asked first, saying what stays (what the user placed,
     turned, sized, styled, edited or added); the places kept let go, the plan made anew finding every other place again (round the user's own), which it then
     keeps as before; one Undo step brings the places back. */
  async function drwRearrange() {
    if (!drw || !drwLockOn() || !permGate('edit', 'rearrange')) return; const proj = drw.project;
    if (!(await ask('Re-arrange automatically?', 'The plan places again every label, number, photo and name you have not placed yourself, as a new plan would (it can move many of them). What you moved, turned, sized, styled, edited, hid or added stays as you made it. Undo (↶) puts the plan back as it is now.', [{ label: 'Cancel', value: false }, { label: 'Re-arrange', value: true, primary: true }]))) return;
    if (!drw || drw.project !== proj) return;
    const was = planLockNow(proj) || (await planLockOf(proj).catch(() => null)); drwUndoPush('re-arranged automatically', null, { lk: was }); planLockDrop(proj, true);
    LOG.info('plan.lock.rearrange', { n: was ? Object.keys(was.at || {}).length : 0 }); drwPlanUi(); drwPhSoon(0);
  }
  /* (beta 7.22, automatic) The owner (1 Dec, on beta 7.21): "allow also to put automatic/recalculation On or Off. allowing user to edit with great detail and
     freedom as they want it to be"; asked: "No rebuild at all while the user edit. Lengths, tables and BOQ update only if the PIN or MAP or any newly added
     elements is present … off is pointing to editing of elements and its placement". Automatic, per project (pmeta().autoOff: true = Off; On, the default, is
     7.21): Off, no plan is made for an edit of the plan's items on the Drawing (moved, sized, turned, coloured, a line's weight, hidden or shown, the draw
     order, a note moved or deleted): each is drawn at once on the plan shown (drwOffNow: dxfpdf.js planEdit, the builder's own rules, from the plan last made
     and every edit since it), so the export (the plan made with the edits and the places kept) is what is shown. The values (span lengths, the tables, BOQ,
     PMI) follow the survey as they are needed: a record moved (its pin on the map or on the Drawing), the route or the map changed, an element added: the
     plan made in the background with the places kept (nothing placed moves: drwPhSoon as before, said "Values update at export · Update now" until it
     comes), and at export; Update now (drwUpdateNow, the command REGEN) makes it now. What cannot be drawn exactly at once (drwOffDiff / planEdit say why: a
     Tidy block or a cable label moved, a closure's bubble, a riser detail, a note added, a text edited or its format, Back to automatic …) is made as with
     Automatic On (logged draw.off.made, with why). */
  /** Whether Automatic is On for a project (the open one; true by default). */
  const drwAutoOn = (proj) => { const p = proj || (drw && drw.project) || S.project; return !(p && pmeta(p).autoOff); };
  let drwOffMade = 0, drwOffLocal = 0, drwBuildN = 0, drwOffMs = null; // ((beta 7.22, automatic) plans made for an edit with Automatic Off (what could not be drawn at once), edits drawn at once: for the tests and the log)
  /** Automatic On or Off for the open project (why: logged; 'button', 'command' …): Off, nothing is made now; On again, the plan made with every edit since. */
  function drwAutoSet(on, why) {
    if (!drw) return false; const proj = drw.project, was = drwAutoOn(proj); if (!!on === was) { drwAutoUi(); return true; }
    if (!permGate('edit', 'automatic')) return false; // ((beta 7.16, Permissions) a change to how the plan is made: Drawing editing
    const m = { ...pmeta(proj) }; if (on) delete m.autoOff; else m.autoOff = true; S.meta = S.meta || {}; S.meta[proj] = m; persist();
    LOG.info('draw.auto', { on: !!on, why: why || '', local: drw.ph ? drw.ph.local || 0 : 0, wait: !!drw.valWait });
    if (on && drw.ph && (drw.ph.offEd || drw.valWait)) drwPhSoon(0, drw.valWait ? null : 'tools', true); // (On again: the plan made with every edit drawn at once since, as 7.21 makes it)
    toast(on ? 'Automatic: On. Every edit makes the plan again behind it, with the places kept.' : 'Automatic: Off. Edits are drawn at once, no plan is made; values (lengths, tables, BOQ) update when a record, the route or the map changes, at export, or with Update now.', 4200);
    drwAutoUi(); drwPlanUi(); return true;
  }
  /** Update now (the command REGEN): Off, the values brought up to date now (the plan made in the background with the places kept: nothing placed moves);
   *  On, the plan preview made again now (Regenerate plan preview). */
  function drwUpdateNow(why) {
    if (!drw || $('drawing').hidden) return false; LOG.info('draw.update.now', { auto: drwAutoOn(), why: why || '' });
    if (drwAutoOn()) { drwPhForce = true; drwPhGo(true); return true; }
    drw.valWait = true; drwPhSoon(0); drwAutoUi(); return true;
  }
  /** The Drawing's records (pmeta's Drawing keys) as they are now, a copy: what a plan's job is made from (drwPinsSnap's). */
  const drwRecSnap = (proj) => drwPinsSnap(pmeta(proj));
  /** An item's pin as the builder reads it from records R (job.pins: its 7.10 pin with its mvPin over it; a note: its own place and turn): { at, rot, tip, along }. */
  const drwPinEff = (m, R) => { if (isNote(m)) { const n = noteNow(m, R); return n ? { at: [+n.at[0], +n.at[1]], rot: +n.rot || null } : null; } const a = pin710(R, m.id) || {}, b = isObj((R.mvPin || {})[m.id]) ? R.mvPin[m.id] : {}; const o = { ...a, ...b }; return Object.keys(o).length ? o : null; };
  /** (beta 7.22, automatic) What changed on the Drawing since the plan B was made (its records B.recs; R: now), as dxfpdf.js planEdit takes it: { items, order,
   *  hide: ids hidden now, gone: note ids deleted } or { why, id } (an edit that cannot be drawn exactly at once). */
  function drwOffDiff(B, R) {
    const R0 = B.recs || {}, PD = window.GeDxfPdf, K = (B.list && B.list.K) || 1, items = [], gone = [], eq = (a, b) => JSON.stringify(a == null ? null : a) === JSON.stringify(b == null ? null : b);
    const f = (v, lo, hi) => (v != null && v !== '' && Number.isFinite(+v) && +v > 0 ? Math.max(lo, Math.min(hi, +v)) : null), col = (v) => (Number.isInteger(+v) && +v >= 1 && +v <= 255 ? +v : null);
    const CLW = [5, 9, 13, 15, 18, 20, 25, 30, 35, 40, 50, 53, 60, 70, 80, 90, 100, 106, 120, 140, 158, 200, 211], lwSnap = (v) => CLW.reduce((b, w) => (Math.abs(w - v) < Math.abs(b - v) ? w : b), CLW[0]); // (as dxftpl.js snaps a line's weight)
    if (!eq(mvOk(R0.poleAt, isEN), mvOk(R.poleAt, isEN))) return { why: 'a point placed on the plan only' };
    if (!eq(R0.gridOff || null, R.gridOff || null)) return { why: 'the map sheets moved', id: 'sheetgrid' }; // ((beta 7.29, grid moved) its sheets change: the plan made on it
    const ids0 = new Set(notesOf(R0).map((n) => String(n.id))); for (const n of notesOf(R)) if (!ids0.has(String(n.id))) return { why: 'a note added', id: `note:${n.id}` };
    // the items whose records differ (a key of the Drawing's stores, a kind's style: all of that kind), looked at one by one below
    const dk = (a0, b0) => { const a = isObj(a0) ? a0 : {}, b = isObj(b0) ? b0 : {}, out = []; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) if (!eq(a[k], b[k])) out.push(k); return out; };
    const cand = new Set([...dk(R0.mvPin, R.mvPin), ...dk(R0.mvStyle, R.mvStyle), ...dk(R0.mvText, R.mvText), ...dk(R0.phPin, R.phPin).map((x) => `ph:${x}`), ...dk(R0.numPin, R.numPin).map((x) => `num:${x}`), ...dk(R0.lblPin, R.lblPin).map((x) => `lbl:${x}`)]);
    const cabK = new Set(dk(R0.cabPin, R.cabPin)), kinds = new Set(dk(R0.mvKind, R.mvKind)), n0 = new Map(notesOf(R0).map((n) => [`note:${n.id}`, n])), n1 = new Map(notesOf(R).map((n) => [`note:${n.id}`, n])); for (const [id, n] of n0) if (!eq(n, n1.get(id))) cand.add(id);
    for (let i = 0; i < B.mv.length; i++) {
      const m = B.mv[i], e = { i }; let any = false; if (!cand.has(m.id) && !kinds.has(m.kind) && !(m.kind === 'cable' && cabK.has(m.key))) continue;
      if (m.kind !== 'towerarrow' && [R0, R].some((q) => { const t = (q.mvPin || {})[m.id]; return isObj(t) && isEN(t.to); })) return { why: 'an arrow pointed by hand', id: m.id }; // ((beta 7.86) drawn by the plan's own builder)
      if (isNote(m)) {
        const n0 = noteNow(m, R0), n1 = noteNow(m, R); if (!n0) continue; if (!n1) { gone.push(m.id); continue; }
        if (eq(noteJob(n0), noteJob(n1))) continue; const J0 = noteJob(n0), J1 = noteJob(n1);
        for (const k of new Set([...Object.keys(J0), ...Object.keys(J1)])) if (!['id', 'kind', 'at', 'rot', 'h', 'size', 'color', 'hl'].includes(k) && !eq(J0[k], J1[k])) return { why: k === 'lines' ? 'a text edited' : k === 'photo' ? 'a photo note\'s picture' : 'a text\'s format', id: m.id }; // ((beta 7.31) any other field of it: made (its lines, format, picture)
        if (!eq(J0.at, J1.at)) { e.at = [J1.at[0] - J0.at[0], J1.at[1] - J0.at[1]]; any = true; }
        if ((+J1.rot || 0) !== (+J0.rot || 0)) { e.rot = +J1.rot || 0; any = true; }
        if (m.kind === 'note' && (+J1.h || 1) !== (+J0.h || 1)) { e.h = (f(J1.h, 0.2, 5) || 1) / (f(J0.h, 0.2, 5) || 1); any = true; }
        if (m.kind === 'notephoto' && (+J1.size || 0) !== (+J0.size || 0)) { if (!(+J1.size > 0 && +J0.size > 0)) return { why: 'a photo note back to its own size', id: m.id }; e.sc = +J1.size / +J0.size; any = true; }
        if (!eq(J0.color, J1.color)) { if (col(J1.color) == null) return { why: 'a colour back to automatic', id: m.id }; e.col = PD.peColor(J1.color); any = true; }
        if (canOf(m).hl && hlHex(J0.hl) !== hlHex(J1.hl)) { e.hl = hlHex(J1.hl) || null; any = true; } // ((beta 7.30, text highlight) its fill: on, its colour, off
        if (any) items.push(e); continue;
      }
      // its pin: moved, turned (an arrow's tip, a slide along its cable: made)
      const p0 = drwPinEff(m, R0) || {}, p1 = drwPinEff(m, R) || {}, isAt = (v) => Array.isArray(v) && v.length >= 2;
      if (m.kind === 'nap' && drw && isOdn(drw.project) && (!eq(p0.at, p1.at) || !eq(p0.rot, p1.rot) || !eq(styOf(m, R0.mvStyle, R0.mvKind).scale, styOf(m, R.mvStyle, R.mvKind).scale))) return { why: 'an ODN box moved: its cable goes with it', id: m.id }; // ((beta 7.76) the owner: "Adjusting the nap or rotating it … should be followed by the cable")
      if (!eq(p0.tip, p1.tip)) return { why: 'an arrow\'s tip moved', id: m.id };
      if (!eq(p0.along, p1.along)) return { why: 'slid along its cable', id: m.id };
      if (isSnap(m) && (!eq(p0.at, p1.at) || !eq(p0.end, p1.end))) return { why: 'snapped on its cable', id: m.id }; // ((stage 37, item 143) a closure on its cable placed again: made, turned as its cable runs there)
      if (!eq(isAt(p0.at) ? [+p0.at[0], +p0.at[1]] : null, isAt(p1.at) ? [+p1.at[0], +p1.at[1]] : null)) { if (!isAt(p1.at)) return { why: 'back to automatic', id: m.id }; e.at = [+p1.at[0], +p1.at[1]]; any = true; }
      if ((p0.rot == null ? null : +p0.rot) !== (p1.rot == null ? null : +p1.rot)) { if (p1.rot == null) return { why: 'turned back to automatic', id: m.id }; e.rot = +p1.rot; if (!e.at && m.kind === 'details') e.at = isAt(p1.at) ? [+p1.at[0], +p1.at[1]] : [m.box[0] - m.anchor[0], m.box[1] - m.anchor[1]]; any = true; }
      if (any && !e.at && isAt(p1.at)) e.at = [+p1.at[0], +p1.at[1]]; // (placed by hand before: its thin line or arrow drawn again from where it is)
      if (m.kind === 'towerarrow') { const ap = (Rx) => { const t = isObj((Rx.mvPin || {})[m.id]) ? Rx.mvPin[m.id] : {}; return { from: isEN(t.from) ? [+t.from[0], +t.from[1]] : null, to: isEN(t.to) ? [+t.to[0], +t.to[1]] : null, bend: t.bend != null && t.bend !== '' && Number.isFinite(+t.bend) ? +t.bend : null }; };
        const a0 = ap(R0), a1 = ap(R); if (!eq(a0, a1)) { e.arw = a1; any = true; } } // ((beta 7.25, tower arrow) its tail, tip and bend as they are now (null: the plan's), drawn again by planEdit
      // its styles (This one, All like it)
      const s0 = styOf(m, R0.mvStyle, R0.mvKind), s1 = styOf(m, R.mvStyle, R.mvKind);
      if (!eq(s0, s1)) {
        for (const k of new Set([...Object.keys(s0), ...Object.keys(s1)])) if (!['h', 'scale', 'color', 'lw', 'hl'].includes(k) && !eq(s0[k], s1[k])) return { why: k === 'lead' ? 'its line on or off' : k === 'callout' ? 'a closure bubble' : k === 'ta' ? 'a NAP box label turned' : 'a text\'s format', id: m.id }; // ((beta 7.31) any style it does not draw (bold, italic, format, its line, a bubble, a lat / long's form): made
        const h = (f(s1.h, 0.2, 5) || 1) / (f(s0.h, 0.2, 5) || 1), sc = (f(s1.scale, 0.2, 5) || 1) / (f(s0.scale, 0.2, 5) || 1);
        if (Math.abs(h - 1) > 1e-9) { e.h = h; any = true; } if (Math.abs(sc - 1) > 1e-9) { e.sc = sc; any = true; }
        if (col(s0.color) !== col(s1.color)) { if (col(s1.color) == null) return { why: 'a colour back to automatic', id: m.id }; e.col = PD.peColor(s1.color); any = true; }
        if (canOf(m).hl && hlHex(s0.hl) !== hlHex(s1.hl)) { e.hl = hlHex(s1.hl) || null; any = true; } // ((beta 7.30, text highlight) its fill: on, its colour, off
        const w0 = f(s0.lw, 1, 211), w1 = f(s1.lw, 1, 211); if (w0 !== w1) { if (w1 == null) return { why: 'a line weight back to automatic', id: m.id }; e.lw = PD.peLw(lwSnap(w1), K); any = true; }
      }
      if (!eq(((R0.mvText || {})[m.id]) || null, ((R.mvText || {})[m.id]) || null)) return { why: 'a text edited', id: m.id };
      if (any) items.push(e);
    }
    const o0 = orderOk(R0), o1 = orderOk(R), ix = new Map(B.mv.map((m, i) => [m.id, i]));
    if (o1.length < o0.length || o0.some((x, k) => !eq(x, o1[k]))) return { why: 'the draw order taken back' };
    const order = o1.slice(o0.length).filter((x) => ix.has(String(x.id))).map((x) => ({ i: ix.get(String(x.id)), op: x.op }));
    return { items, order, gone, hide: new Set(Object.keys(mvOk(R.mvHide, (v) => !!v))) };
  }
  /** (beta 7.22, automatic) With Automatic Off: every edit made on the Drawing since the plan shown was made, drawn on it at once (dxfpdf.js planEdit, from that
   *  plan's own display list each time, so an edit taken back is as it was), the points moved since drawn moved (drwRecNow); true when drawn so (no plan made). */
  function drwOffNow() {
    const P = drw && drw.ph, B = P && P.base, PD = window.GeDxfPdf, proj = drw && drw.project; if (!B || !B.list || !PD || !PD.planEdit || P.row !== rowIdx() || P.row !== B.row) return false;
    const t0 = performance.now(), R = pmeta(proj), D = drwOffDiff(B, R), t1 = performance.now(), tg = drwAutoOn(proj) ? 'on' : 'off'; if (D.why) { LOG.info(`draw.${tg}.made`, { why: D.why, id: D.id || '' }); return false; } // ((beta 7.31) Automatic On's too: draw.on.*
    let res = null; try { res = PD.planEdit(B.list, B.mv, { items: D.items, order: D.order }, { sheets: ((P.grid && P.grid.sheets) || []).map((x) => x.box) }); } catch (e) { LOG.warn('draw.off', errInfo(e)); return false; }
    if (!res || res.why) { LOG.info(`draw.${tg}.made`, { why: res ? res.why : 'none', id: res && res.i != null && B.mv[res.i] ? B.mv[res.i].id : '' }); return false; }
    let L = res.L; const gone = new Set(D.gone); if (gone.size) { const own = new Set(B.mv.map((m, i) => (gone.has(m.id) ? i : -1)).filter((i) => i >= 0)); L = PD.planDrop ? PD.planDrop(L, own) : L; } // (a note deleted: off the plan)
    const t2 = performance.now(); let plan = null; try { plan = drwPlanMake(L); } catch (e) { LOG.warn('draw.off', errInfo(e)); return false; } const t3 = performance.now();
    const mv = B.mv.map((m, i) => { let x = res.mv[i] ? { ...m, ...res.mv[i] } : m; const hid = drwHidOf(m, D.hide) || gone.has(m.id); if (!!x.hidden !== hid) { x = { ...x }; if (hid) x.hidden = true; else delete x.hidden; } return x; });
    let at = B.at; for (let i = 0; i < mv.length; i++) { const m = mv[i]; if (m.kind !== 'photo' || !at || !at[m.point]) continue; const A0 = at[m.point], x = res.mv[i], hid = !!m.hidden;
      if (x || hid !== !!A0.hidden) { const A = { ...A0, ...(x && x.box ? { x: x.box[0], y: x.box[1], how: 'by hand', ...('line' in x ? { line: x.line ? x.line.map((q) => [q[0], q[1]]) : null } : {}) } : {}) }; if (x && x.box) { if (x.box[4]) A.rot = x.box[4]; else delete A.rot; delete A.cut; } if (hid) A.hidden = true; else delete A.hidden; at = { ...at, [m.point]: A }; } } // ((beta 7.31) as the plan's report has it: no turn, no cut, not hidden: none said
    const tools = JSON.parse(JSON.stringify((() => { const j = toolJob(R, plStyle()); return { pins: j.pins || null, style: j.style || null, styleKind: j.styleKind || null, poleAt: j.poleAt || null, text: j.text || null, notes: j.notes || null, order: j.order || null, hide: j.hide || null }; })()));
    drw.ph = { ...P, list: L, plan, mv, at, planAt: at, ptsAt: B.ptsAt, drawnAt: B.drawnAt, tools, keepHid: true, sig: '', n: ++drwPlanN, local: (P.local || 0) + 1, offEd: (D.items.length + D.order.length + gone.size) > 0 || !!D.hide.size }; drwPhMem.set(proj, drw.ph);
    const SH = new Map(); for (const pid of Object.keys(B.ptsAt || {})) { const it = drwEdById(pid), s0 = B.ptsAt[pid]; if (it && s0 && Math.hypot(it.xy[0] - s0[0], it.xy[1] - s0[1]) > 0.02) SH.set(String(pid), [it.xy[0] - s0[0], it.xy[1] - s0[1]]); }
    if (SH.size) drwRecNow(SH); // (a point moved since the plan was made: drawn moved until the plan made with it comes)
    if (tg === 'on') drwOnLocal++; else drwOffLocal++; drwOffMs = { diff: Math.round(t1 - t0), edit: Math.round(t2 - t1), make: Math.round(t3 - t2), all: Math.round(performance.now() - t0) }; LOG.info(`draw.${tg}.now`, { items: D.items.length, order: D.order.length, gone: gone.size, ...drwOffMs }); return true;
  }
  /* (beta 7.31, instant edits) The owner (3 Dec, on beta 7.30): "why if i edit on the drawing there are some delay due to "making plan preview" reloads? can this be
     fix by making it instant without reloading? or the reloads done in background but the changes must be seen as instant by the user". With Automatic On too, an
     edit of the Drawing's items is drawn at once on the plan shown exactly as the plan made with it draws it (dxfpdf.js planEdit from the plan made last, with every
     edit since: what Automatic Off draws), and the plan is made behind it quietly all the same (the plan shown is then the export's to the last digit; planEdit's is
     within 1 cm), nothing on the plan moving when it comes. Only with the places kept, those the plan shown was made with (drwMoveNow's rule). What it cannot draw exactly (a note added, its text or format, the map sheets moved, a record, the route, Plan style)
     is drawn as best it can be at once (drwMvShowPins, drwRecNow, the sheets shifted) and the plan is made behind it quietly ("Updating…" beside Regenerate, the
     plan shown kept, nothing greyed): only the newest plan asked for lands, the edits made meanwhile drawn on it at once (drwOffAfter). */
  let drwOnLocal = 0, drwOnMade = 0; // (edits drawn at once with Automatic On, edits it could not draw so: a plan made for them; for the tests and the log)
  /** (beta 7.31, instant edits) With Automatic On, an edit of the items made: drawn at once exactly (true; false: drawn as best it can be); the plan made behind it either way. */
  function drwOnTry() {
    if (!drw || !drwAutoOn() || !drw.ph || !drw.ph.base) return false; const P = drw.ph, lk = planLockNow(drw.project); if (!lk || !(P.locked || lk === P.lock)) return false;
    if (!drwOffNow()) { drwOnMade++; return false; }
    if (drw.ph.plan) { drwMvShowPins(); drwPlanUi(); drawDrawing(); } return true;
  }
  /** (beta 7.22, automatic) With Automatic Off, an edit made: drawn at once (true), else (false) made as Automatic On makes it. */
  function drwOffTry() {
    if (!drw || drwAutoOn() || !drw.ph || !drw.ph.base) return false; if (!drwOffNow()) { drwOffMade++; return false; }
    if (drw.ph.plan) { drwMvShowPins(); drwPlanUi(); drawDrawing(); } return true;
  }
  /** (beta 7.22, automatic) The Drawing's Automatic: its button in the row of tools ("Auto On" / "Auto Off"), and with Off, the line on the plan saying so, and
   *  whether the values wait ("Values update at export · Update now"). */
  function drwAutoUi() {
    const b = $('drawIcons') && $('drawIcons').querySelector('[data-a="auto"]'), ln = $('drawAuto'); if (!b || !ln || !drw) return;
    const on = drwAutoOn(), pl = drwPlanOn(), wait = !on && (!!drw.valWait || drwPhWait || !!phBuild), busy = wait && (!!drw.phBusy || !!phBuild);
    b.hidden = !drw.plWant; b.setAttribute('aria-pressed', String(!on)); b.classList.toggle('off', !on); { const u = b.querySelector('use'), hr = on ? '#ce-auto' : '#ce-autooff'; if (u.getAttribute('href') !== hr) u.setAttribute('href', hr); } const cap = on ? 'Auto On' : 'Auto Off', t = on ? 'Automatic: On. Every edit makes the plan again behind it (tap: Off, edits drawn at once, no plan made)' : 'Automatic: Off. Edits are drawn at once, no plan is made; values update when a record, the route or the map changes, at export, or with Update now (tap: On)';
    if (b.querySelector('span').textContent !== cap) b.querySelector('span').textContent = cap; b.title = t; b.setAttribute('aria-label', t);
    ln.hidden = on || !pl || !drw.plWant; if (ln.hidden) return;
    const st = wait ? (busy ? 'Updating values…' : 'Values update at export') : 'Automatic: Off'; if (ln.querySelector('span').textContent !== st) ln.querySelector('span').textContent = st;
    const u = ln.querySelector('button'); u.hidden = !wait || busy; ln.classList.toggle('wait', wait);
  }
  /** (beta 7.9, Drawing preview) The preview made now (force: again, even when nothing changed: Regenerate plan preview). */
  function drwPhGo(force) { return drwPhRun(force).catch((e) => { LOG.warn('draw.photos', errInfo(e)); if (drw) { drw.phBusy = false; drwPlanUi(); drwPlanFail(e); } }); } // ((beta 7.16, Fixes) the app's own preview code stopped: said, never silent)
  /** The preview being made stops (an export, Back). */
  function drwPhStop() { clearTimeout(drwPhT); drwPhWait = false; drwPhGen++; drwPhForce = false; phAgain = false; if (drw) drw.phBusy = false; phStopBuild(); }
  /** (beta 7.31, instant edits) The plan's worker started ahead (its scripts loaded while the first job is made); one that fails to start is let go (planPreview says why). */
  function phWarm() { if (phWorker || typeof Worker === 'undefined') return; try { const w = new Worker('dxf-worker.js'); w.addEventListener('error', () => { if (phWorker === w && !phWorkerEnd) { phWorker = null; try { w.terminate(); } catch (e) { /* gone */ } } }); phWorker = w; } catch (e) { /* made when a plan is asked for */ } }
  function phStopBuild() { phBuild = null; if (phWorkerEnd) { const f = phWorkerEnd; phWorkerEnd = null; try { phWorker.terminate(); } catch (e) { /* gone */ } phWorker = null; f(); } }
  async function drwPhRun(force0) {
    if (!drw || $('drawing').hidden) return;
    const force = !!force0 || drwPhForce; // ((beta 7.9, Drawing preview) Regenerate plan preview: made again even when a newer call comes first)
    if (!force && phBuild && phBuild.proj === drw.project && phBuild.row === rowIdx()) { phAgain = true; return; } // ((beta 7.31, instant edits) one being made: this one made when it comes, from the newest (its worker kept, not stopped and started again); only the newest shown
    if (typeof Worker === 'undefined' || dxfMode() !== 'tpl') { drw.noPlan = dxfMode() !== 'tpl' ? 'simple' : null; drwPlanNone(); return; } // (the Simple drawing: the Drawing as before) ((beta 7.50, shares shown) said when the project has Drawing edits: drwNoPlanUi)
    phWarm(); // ((beta 7.31, instant edits) its worker started now, its scripts loaded while the job is made here
    const gen = ++drwPhGen, proj = drw.project, row = rowIdx(), tA = Date.now(), pk = drw.plan || 'a', live = () => gen === drwPhGen && !!drw && drw.project === proj && (drw.plan || 'a') === pk && !$('drawing').hidden; // ((beta 7.24, RTA strategy) pk: the plan shown)
    if (!window.GeDxfTpl) await loadScript('dxftpl.js');
    if (!window.GeDxfPdf) await loadScript('dxfpdf.js').catch((e) => LOG.warn('draw.pdfjs', errInfo(e))); // ((beta 7.21, fast edits) a move drawn on the plan shown: dxfpdf.js planMove)
    const seed = await seedText(proj); if (!live()) return; // ((beta 7.15, Client templates) the project's template)
    if (!seed || !seedOk(seed)) { drw.noPlan = 'tpl'; drwPlanNone(); if (!drw.seedAsked) { drw.seedAsked = true; try { seedInBackground(); } catch (e) { /* not ready */ } } return; } // (no template on the phone: the Drawing as before) ((beta 7.50, shares shown) said on the Drawing, and the admin's template fetched now when the phone knows of one)
    if (drw.noPlan) { drw.noPlan = null; drwNoPlanUi(); }
    if (!drw.plWant) { drw.plWant = true; drwPlanUi(); } // ((beta 7.9, Drawing preview) a plan to preview: Regenerate plan preview on the Drawing)
    if (pmeta(proj).xcPlan == null && xcList(proj).length) { await xcAskPlan(proj); if (!live()) return; } // (stage 11, existing cable) asked once, at the first preview too
    await planLockOf(proj).catch(() => null); if (!live()) return; // ((beta 7.21, fast edits) the places kept with its plan, read (once) before its job is made)
    const tJ = performance.now(), full = drwPhFull || force, recs0 = drwRecSnap(proj); drwPhFull = false; let job = null; // ((beta 7.22, automatic) recs0: the Drawing's records it is made with) // ((beta 7.20, Drawing) only the Drawing's edits changed: the last job with them, not made anew)
    const key = drwJobKey(proj), C0 = drwJobC; if (!full && C0 && C0.proj === proj && C0.row === row && C0.key === key && (C0.plan || 'a') === pk) job = drwJobQuick(C0);
    const quick = !!job;
    if (!job) {
      const J = await xNow(() => planJob(projPoints(), { preview: true, ...(pk !== 'a' ? { plan: pk } : {}) })), st = J.SETS[0]; if (!live()) return; // (the records as an export sees them) ((beta 7.24, RTA strategy) the proposed poles plan's)
      if (!st) { drwPlanFail('the export has no plan drawing to make'); return; } // ((beta 7.16, Fixes) said, never a silent stop)
      job = J.jobOf(st); drwJobC = { proj, row, key: drwJobKey(proj), J, st, bub: drwBubOn(job), ...(pk !== 'a' ? { plan: pk } : {}) }; // (its key as planJob leaves the project: it keeps the roads it got, the numbers; a change meanwhile asks for a full one itself)
    }
    if (job.hide) job.hideKeep = true; // ((beta 7.20, Drawing) the items hidden kept in the preview's drawing, left off by the Drawing itself: shown faded (Show hidden) or again at once; the exports leave them out)
    job.prevEd = true; // ((beta 7.21, fast edits) the preview only: what a move needs to be drawn at once exactly as the plan will (report.movable ed, leads, looks; never an export's))
    const prepMs = Math.round(performance.now() - tJ);
    // ((beta 7.9, Drawing preview) the plan is made with numbers only or no photo too: the Drawing shows it; no photo to place then)
    const ct = tplTestFor('geo'), sk = `${seed.length}|${ct ? `test:${ct.at}` : (projTpl(proj) || {}).hash || (S.dxfSeed || {}).at || ''}`; if (!seedSigC || seedSigC.k !== sk) seedSigC = { k: sk, h: strHash(seed) }; // (the template's own, worked out once; (stage 11, templates) the testing template's, or the company's)
    const lkP = pmeta(proj).plLock, lkSig = job.lock && lkP ? `${lkP.id}|${lkP.at}|${lkP.n}` : ''; // ((beta 7.21, fast edits) the places kept: by when they were kept, not read through)
    const sig = strHash(`${seedSigC.h}|${lkSig}|${JSON.stringify({ ...job, date: 0, lock: undefined })}`), M = drwPhMem.get(proj);
    if (!force && M && M.sig === sig && M.row === row && M.plan) { if (phBuild) phStopBuild(); drw.ph = M; drw.phBusy = false; drwOffAfter(); drwPlanShow(); return; } // (nothing changed: as made last time) ((beta 7.31) the edits made since drawn on it)
    if (!force && phBuild && phBuild.sig === sig) return; // (this very plan is being made: it is shown when it comes)
    phStopBuild(); phAgain = false; const me = { sig, proj, row }; phBuild = me; drw.phBusy = true; drw.phLoud = force || !(drw.ph && drw.ph.plan && drw.ph.row === row); drwPhForce = false; drwPlanUi(); // (another one being made stops: the newest is the one shown) ((beta 7.31, instant edits) loud: Regenerate asked for, or no plan shown yet: "Making the plan preview…"; else quietly, "Updating…")
    drwBuildN++; const t0 = Date.now(), res = await planPreview(seed, job).then(drwFontsFor); if (phBuild !== me) return; /* ((beta 7.57, the template's fonts) the fonts its texts are in, loaded first (a second at most) */ /* ((beta 7.22, automatic) drwBuildN: plans made in the worker) */ phBuild = null; const waitMs = Date.now() - t0, tM = performance.now();
    if (phAgain) { phAgain = false; LOG.info('draw.plan.again', { ms: waitMs }); if (live()) drwPhGo(false); return; } // ((beta 7.31, instant edits) asked for again while it was made: not shown, the newest made now (the worker warm))
    const rep = res && res.report; if (rep) drwGridItem(rep); // ((beta 7.29, grid moved) the map sheets' grid: an item of the Drawing
    if (rep && Array.isArray(rep.riserDetails)) for (const x of rep.riserDetails) if (x && x.texts) RISER_TXT.set(String(x.id), x.texts); // ((beta 7.20, riser detail) its labels' own words: the form's hints
    if (!rep || !rep.photoAt) { if (drw && drw.project === proj) { drw.phBusy = false; drwPlanUi(); if (res) drwPlanFail(res.fail || 'the plan builder did not say where its photos go'); } return; } // (the plan could not be made: the photos stay as they are; (beta 7.16, Fixes) and it is said, why)
    let plan = null; try { plan = drwPlanMake(res.plan); } catch (e) { LOG.warn('draw.plan', errInfo(e)); drwPlanFail(e, 'drawn'); } // ((beta 7.9, Drawing preview) the plan's model space, ready to draw; none: the Drawing as before ((beta 7.16, Fixes) and said))
    const makeMs = Math.round(performance.now() - tM);
    if (res.perr) { LOG.warn('draw.plan.worker', { msg: String(res.perr).slice(0, 160) }); if (!plan) drwPlanFail(res.perr, 'drawn'); } // ((beta 7.16, Fixes) the plan made but not its drawing (dxfpdf.js): said, the photos placed as before)
    const ph = { at: rep.photoAt, sig, row, ms: Date.now() - t0, took: Date.now() - tA, notes: (rep.notes || []).filter((t) => /^Photos placed by hand/.test(t)), plan, grid: drwGridOf(rep), drawnAt: rep.drawnAt || null, jx: rep.junctions || null, /* ((stage 37, item 143) where the cables meet at each point) */ n: ++drwPlanN, made: Date.now(),
      planAt: rep.photoAt, fileId: Object.fromEntries([...Object.entries(job.photos || {}).map(([id, x]) => [x.file, id]), ...(job.notes || []).filter((n) => n.photo && n.photo.file).map((n) => [n.photo.file, `note:${n.id}`])]), /* ((beta 7.12, Drawing edit) and each photo note's) */ lab: job.labels === 'tidy' ? 'tidy' : 'std', split: +((job.gridStyle || {}).split) || 0, // (the places the plan's pictures are drawn at; each picture's point; (beta 7.10, Plan kept) the labels and split it was made with)
      odnLines: rep.odnLines || null, /* (beta 7.77) an ODN plan's cables as drawn: the link highlighter follows them */ mv: Array.isArray(rep.movable) ? rep.movable : null, mvIdx: new Map((rep.movable || []).map((m, i) => [m.id, i])), // ((beta 7.10, Drawing labels) the items the Drawing may move, and each one's place in that list)
      fonts: Array.isArray(rep.fonts) && rep.fonts.length ? rep.fonts : null, // ((beta 7.14, Text editor) the fonts a text may take: the template's, then the app's)
      ptsAt: Object.fromEntries((job.pts || []).filter((q) => Number.isFinite(+q.E) && Number.isFinite(+q.N)).map((q) => [String(q.id), [+q.E, +q.N]])), // ((beta 7.12, Drawing edit) each point's record place it was made with: a point moved since is drawn moved as much)
      keepHid: !!job.hideKeep, // ((beta 7.20, Drawing) the items hidden are in its drawing (the Drawing leaves them off itself))
      perf: { quick, prep: prepMs, wait: waitMs, make: makeMs, build: res.bms != null ? res.bms : null, list: res.plan && res.plan.ms != null ? res.plan.ms : null }, // ((beta 7.20, Drawing) where its time went: its job (quick: the last one with the edits), its worker (made and sent), its display list; show: drawn)
      tools: JSON.parse(JSON.stringify({ pins: job.pins || null, style: job.style || null, styleKind: job.styleKind || null, poleAt: job.poleAt || null, text: job.text || null, notes: job.notes || null, order: job.order || null, hide: job.hide || null })), // ((beta 7.11, Drawing tools) what it was made with: what changed since is drawn so until the next one comes; (beta 7.12, Drawing edit) its texts, notes, draw order)
      lock: rep.lock && rep.lock.at ? rep.lock : null, locked: !!job.lock, list: plan ? res.plan : null,
      base: plan && res.plan && Array.isArray(rep.movable) ? { list: res.plan, mv: rep.movable, at: rep.photoAt, ptsAt: null, drawnAt: rep.drawnAt || null, recs: recs0, row, full: !!full && !quick } : null }; // ((beta 7.22, automatic) the plan as made, and the records it was made with: what the edits since are drawn on (drwOffNow))
    if (rep.idsMoved && (pk === 'a' || (rhV && rhV.k === pk)) && drwIdsMove(proj, rep.idsMoved)) ph.tools = window.GeDxfTpl.idsRename(ph.tools, rep.idsMoved); // ((beta 7.57, cable label edits) ids of before renamed by the plan: the project's edits renamed once, and what this plan was made with, so nothing reads as changed since
    if (ph.base) ph.base.ptsAt = ph.ptsAt; // ((beta 7.21, fast edits) its places (kept at the next edit), whether it was made with the places kept, its display list (moves drawn on it, drwMoveNow))
    for (const [k, v] of drwPhMem) if (k !== proj && v.plan) drwPhMem.set(k, { ...v, plan: null, sig: '' }); // (one project's plan kept at a time: another one opened makes its own again)
    if (pk !== 'a') ph.rh = pk; drwPhMem.set(proj, ph); psKeep(proj, ph, rep); planGridKeep(proj, ph.grid, ph.lab, ph.split); // ((stage 35, item 123) psKeep: kept on the phone too, for the next start) // ((beta 7.26, RTA plans editable) each plan its own, through the Drawing's view of it) // ((beta 7.24, RTA strategy) the proposed poles plan keeps nothing with the project: its grid, its places are the RTA plan's)
    { const P = pmeta(proj).plLock; // ((beta 7.21, fast edits) its places kept: the first, where an edit waits for them; else those of a plan made with the places kept (a new point's labels placed: kept too)
      if ((pk === 'a' || (rhV && rhV.k === pk)) && ph.lock && row === rowIdx() && P && (P.wait || (P.id && job.lock && job.lock === planLockNow(proj) && !quick))) planLockPut(proj, ph.lock, P.wait ? 'first edit' : 'plan made'); } /* ((beta 7.10, Plan kept) photos placed by hand and no grid kept yet, e.g. placed before: this one's) */ LOG.info('draw.photos', { n: Object.keys(ph.at).length, byHand: Object.values(ph.at).filter((a) => a.how === 'by hand').length, prep: t0 - tA, ms: ph.ms, pts: job.pts.length, force: !!force, ...(plan ? { plan: { ...plan.count, ms: res.plan.ms } } : {}) }); // (prep: the job made on the screen's thread, most of it waiting for the phone; ms: the plan, in its worker; plan: its display list, made in ms after the plan)
    if (!drw || drw.project !== proj || $('drawing').hidden) return;
    if (drw.mvDrag || drw.hDrag || drw.phDrag) { drw.phNext = { ph, force }; drw.phBusy = false; drwPlanUi(); return; } // ((beta 7.11, Drawing tools) something held: shown once it is let go (the item held is in the plan shown))
    const tS = performance.now(); drw.ph = ph; drw.phBusy = false; if (ph.base && ph.base.full) drw.valWait = false; drwOffAfter(); drwPlanShow(force); ph.perf.show = Math.round(performance.now() - tS); LOG.info('draw.fast', ph.perf); drwAutoUi(); // ((beta 7.22, automatic) Off: the edits made since its job drawn on it at once // ((beta 7.20, Drawing) the plan shown: how long its parts took)
  }
  /** (beta 7.11, Drawing tools) A preview that came while something was held: shown now (let go). */
  function drwPhNextShow() { const N = drw && drw.phNext; if (!N || drw.mvDrag || drw.hDrag || drw.phDrag) return; drw.phNext = null; if (drw.ph && drw.ph.n > N.ph.n) return; drw.ph = N.ph; if (N.ph.base && N.ph.base.full) drw.valWait = false; drwOffAfter(); drwPlanShow(N.force); drwAutoUi(); }
  /** (beta 7.22, automatic) A plan made comes with Automatic Off: the edits made on the Drawing since its job was made drawn on it at once (else made again). */
  function drwOffAfter() { const P = drw && drw.ph; if (!P || !P.base) return; if (JSON.stringify(P.base.recs) === JSON.stringify(drwRecSnap(drw.project))) return; const on = drwAutoOn(); if (!drwOffNow()) { if (on) drwOnMade++; else drwOffMade++; drwPhSoon(0, 'tools', true); } } // ((beta 7.31, instant edits) Automatic On too: the edits made while it was made drawn on it at once
  /** The plan made for the preview in a worker of its own (an export never waits for it): its report and ((beta 7.9, Drawing preview) dxf-worker.js
   *  only: 'plan') its model space as the PDF prints it, { report, plan }, sent back; null when it fails. */
  /* (beta 7.16, Fixes) The owner's video: Regenerate plan preview, "Making the plan preview…", then nothing. The plan's worker answers, crashes, or does not answer:
     every way it fails now comes back with its reason ({ fail }), said on the Drawing (drwPlanFail); null only when it was stopped on purpose (a newer preview,
     an export, Back). No answer in PH_WAIT ms (2 minutes: a 300-pole Tidy plan takes seconds): the worker let go, "no answer". */
  let PH_WAIT = 120000;
  function planPreview(seed, job) {
    return new Promise((res) => {
      let w = null, why = ''; try { w = phWorker || (phWorker = new Worker('dxf-worker.js')); } catch (e) { w = null; why = e && e.message; }
      if (!w) { res({ fail: `the plan's worker could not start${why ? ` (${why})` : ''}` }); return; }
      let tm = 0; const id = `ph-${Date.now()}-${Math.random()}`, off = () => { clearTimeout(tm); w.removeEventListener('message', on); w.removeEventListener('error', bad); phWorkerEnd = null; };
      const lose = () => { try { w.terminate(); } catch (x) { /* gone */ } if (phWorker === w) phWorker = null; };
      const on = (ev) => { const r = ev.data || {}; if (r.id !== id) return; off(); if (!r.ok) LOG.warn('draw.photos.plan', { msg: String(r.err || '').slice(0, 160) }); res(r.ok && r.out && r.out.report ? r.out : { fail: r.ok ? 'the plan came back without its report' : String(r.err || 'the plan builder stopped') }); };
      const bad = (ev) => { if (ev && ev.preventDefault) ev.preventDefault(); off(); lose(); const msg = String((ev && ev.message) || ev || 'the worker stopped'); /* (handled: said here, not the page's error too) */ LOG.warn('draw.photos.worker', { msg: msg.slice(0, 160) }); res({ fail: msg }); };
      tm = setTimeout(() => { off(); lose(); LOG.warn('draw.photos.worker', { msg: 'no answer', ms: PH_WAIT }); res({ fail: `no answer in ${PH_WAIT >= 60000 ? `${Math.round(PH_WAIT / 60000)} minute${PH_WAIT >= 120000 ? 's' : ''}` : `${Math.round(PH_WAIT / 1000)} s`}` }); }, PH_WAIT);
      w.addEventListener('message', on); w.addEventListener('error', bad); phWorkerEnd = () => { off(); res(null); };
      try { w.postMessage({ id, seed, job, only: 'plan' }); } catch (e) { off(); res({ fail: `the plan could not be passed to its worker (${(e && e.message) || e})` }); }
    });
  }
  /** A photo's size as the plan export makes it (pdfJpeg: 800 px on its long side), from its stored file's header (nothing decoded); null without one. */
  async function phDims(pid) {
    const ph = await dbGet('photos', pid).catch(() => null), b0 = ph && ph.clean; if (!(b0 instanceof Blob) || !b0.size) return null;
    const k = `${pid}|${b0.size}`; if (phDimC.has(k)) return phDimC.get(k);
    let wh = null;
    for (const n of [131072, b0.size]) { try { const b = new Uint8Array(await b0.slice(0, n).arrayBuffer()); if (b[0] === 0xff && b[1] === 0xd8) { wh = window.PoleReports.jpegInfo(b); if (wh && jpegTurned(b)) wh = { w: wh.h, h: wh.w }; } } catch (e) { wh = null; } if (wh || n >= b0.size) break; } // ((beta 7.10, Plan kept) turned a quarter by its EXIF orientation: as the export's decode shows it)
    if (!wh) { try { const im = await loadImage(b0); wh = dims(im); if (im.close) im.close(); } catch (e) { wh = null; } } // (not a JPEG the header reader knows: decoded)
    const sc = wh && wh.w > 0 && wh.h > 0 ? Math.min(1, 800 / Math.max(wh.w, wh.h)) : 0, out = sc ? { w: Math.round(wh.w * sc), h: Math.round(wh.h * sc) } : null;
    if (phDimC.size > 5000) phDimC.clear(); phDimC.set(k, out); return out;
  }
  /** (beta 7.10, Plan kept) A JPEG whose EXIF orientation turns it a quarter (5 to 8): the phone's decoder (imageOrientation from-image, as the export's
   *  pdfJpeg reads it) shows it with its width and height swapped, so the preview's photo size swaps them too. b: its first bytes. */
  function jpegTurned(b) {
    let i = 2;
    while (i + 9 < b.length && b[i] === 0xff) {
      const mk = b[i + 1], len = (b[i + 2] << 8) | b[i + 3]; if (mk === 0xda || mk === 0xd9 || len < 2) break;
      if (mk === 0xe1 && b[i + 4] === 0x45 && b[i + 5] === 0x78 && b[i + 6] === 0x69 && b[i + 7] === 0x66) { // APP1 Exif: its TIFF header, IFD0, the orientation (0x0112)
        const t = i + 10, le = b[t] === 0x49, u16 = (o) => (le ? b[o] | (b[o + 1] << 8) : (b[o] << 8) | b[o + 1]), u32 = (o) => (le ? (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16)) + b[o + 3] * 16777216 : b[o] * 16777216 + ((b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]));
        const ifd = t + u32(t + 4); if (ifd + 2 > b.length) return false;
        for (let k = 0, n = u16(ifd); k < n; k++) { const e = ifd + 2 + k * 12; if (e + 10 > b.length) break; if (u16(e) === 0x0112) { const v = u16(e + 8); return v >= 5 && v <= 8; } }
        return false;
      }
      i += 2 + len;
    }
    return false;
  }
  /** The Drawing's hint, with a line about the photos once the plan's places are there. */
  function drwPhHint() {
    if (!drw || drw.hint0 == null) return;
    const pl = drwPlanOn(), G = pl && drw.ph.grid ? drw.ph.grid.sheets : [], n = drw.ph ? Object.keys(drw.ph.at || {}).length : 0; // ((beta 7.9, Drawing preview) the plan shown: what it is; its photos: drag them)
    $('drawHint').textContent = (pl ? `The plan as its PDF prints it (UTM ${drw.zone}N metres): ${drw.items.filter((it) => it.el === 'Pole').length} poles, ${drw.spans.length} spans, ${G.length} sheet${G.length === 1 ? '' : 's'}${G.length ? ` (${G.slice(0, 6).map((x) => x.name).join(', ')}${G.length > 6 ? '…' : ''})` : ''}. Drag to pan, pinch or scroll to zoom, tap a point. Regenerate plan preview makes it again now.${!drwEditing() && drwModeOn() ? ' View: nothing on the plan moves; tap Edit to select, move or change what is on it.' : drwMvs().some((m) => m.kind !== 'photo') ? ` Drag a cable label, a pole number or a pole's details to place it by hand; ↶ undoes. Select anything for its tools (double-tap a text to edit it); Text and Photo add your own.` : ''}` : drw.hint0)
      + (n && (drwEditing() || !drwModeOn()) ? ' Photos sit where the plan puts them: drag one to place it by hand.' : ''); // ((beta 7.14, View / Edit) in View: Edit to change it)
  }
  /** The plan's place of this point's photo (report.photoAt), for the drawing shown; null: none (no preview yet, or the plan has none). */
  const drwPhOf = (it) => (drw && drw.ph && drw.ph.row === rowIdx() ? drw.ph.at[String(it.p.id)] || null : null);
  /** Its frame where the plan puts it, at its size, its line to the pole when the plan has one (dragged: where the finger is, a dashed line to its pole).
   *  pl: (beta 7.9, Drawing preview) over the plan: where the plan draws it (not from the pole as the Drawing draws it), its picture in it. */
  function drwPhFrame(g, d, it, A, placed, pl) {
    const id = String(it.p.id), dr = drw.phDrag && drw.phDrag.id === id ? drw.phDrag : null, sh = pl ? [0, 0] : [it.xy[0] - A.dp[0], it.xy[1] - A.dp[1]], at = (q) => drwPx([q[0] + sh[0], q[1] + sh[1]]);
    let [cx, cy] = at([A.x, A.y]); if (dr) { cx += dr.dx; cy += dr.dy; }
    if (pl) { const mo = drwMvPhOff(id); cx += mo[0] * drw.view.sc; cy -= mo[1] * drw.view.sc; } // ((beta 7.10, Drawing labels) its block moved: with it)
    const sc = drw.view.sc, w = Math.max(8 * d, A.w * sc), h = Math.max(8 * d, A.h * sc), rot = -(+A.rot || 0) * Math.PI / 180, hand = A.how === 'by hand', sel = String(drw.selPh) === id;
    if (dr) { const [px, py] = drwPx(pl ? A.dp : it.xy); g.strokeStyle = 'rgba(28,126,214,.8)'; g.lineWidth = 1.4 * d; g.setLineDash([5 * d, 4 * d]); g.beginPath(); g.moveTo(px, py); g.lineTo(cx, cy); g.stroke(); g.setLineDash([]); }
    else if (A.line && A.line.length > 1) { g.strokeStyle = '#868e96'; g.lineWidth = 1.2 * d; g.beginPath(); A.line.forEach((q, k) => { const P = at(q); if (k) g.lineTo(P[0], P[1]); else g.moveTo(P[0], P[1]); }); g.stroke(); }
    g.save(); g.translate(cx, cy); g.rotate(rot);
    if (sel || dr) { g.strokeStyle = 'rgba(255,212,59,.95)'; g.lineWidth = 5 * d; g.strokeRect(-w / 2, -h / 2, w, h); }
    if (!pl || dr || drwPhMoved(id)) { // ((beta 7.9, Drawing preview) over the plan: the plan draws its picture where it prints it; here only its frame, unless it moved)
      g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(-w / 2, -h / 2, w, h);
      const th = pl && w >= 20 * d && h >= 20 * d ? drwStampPic(it) || drwThumb(it) : null; // (its picture, from the phone, once it is read) ((beta 7.16, Fixes) stamped as the export stamps it)
      if (th) g.drawImage(th, -w / 2, -h / 2, w, h);
      else { const k = Math.min(w / 18, h / 14) * 0.8, s = (u) => u * k, X = -s(9), Y = -s(7); // (the picture sign, as the frames before)
        g.fillStyle = hand ? '#74c0fc' : '#868e96'; g.beginPath(); g.moveTo(X + s(3), Y + s(12)); g.lineTo(X + s(8), Y + s(6)); g.lineTo(X + s(11), Y + s(9)); g.lineTo(X + s(13), Y + s(7)); g.lineTo(X + s(16), Y + s(12)); g.closePath(); g.fill(); } }
    g.strokeStyle = hand ? '#1c7ed6' : '#495057'; g.lineWidth = (hand ? 1.8 : 1.2) * d; g.strokeRect(-w / 2, -h / 2, w, h);
    const warn = !dr && drwPhCut(A); // ((beta 7.10, Plan kept) across a sheet's edge: it prints cut on both sheets: outlined orange, dashed)
    if (warn) { g.strokeStyle = '#f08c00'; g.lineWidth = 2.4 * d; g.setLineDash([5 * d, 3 * d]); g.strokeRect(-w / 2 - 3 * d, -h / 2 - 3 * d, w + 6 * d, h + 6 * d); g.setLineDash([]); }
    g.restore();
    const ex = Math.abs(Math.cos(rot)) * w / 2 + Math.abs(Math.sin(rot)) * h / 2, ey = Math.abs(Math.sin(rot)) * w / 2 + Math.abs(Math.cos(rot)) * h / 2;
    placed.push([cx - ex - d, cy - ey - d, 2 * ex + 2 * d, 2 * ey + 2 * d]); drw.phHit.push({ id, cx, cy, w, h, rot, ...(warn ? { warn: true } : {}) });
  }
  /** (Plan kept, tests) A display list's hash (dxfpdf.js planList, or the Drawing's plan made from one, drwPlanMake): its lines' points and items,
   *  its texts and pictures as drawn, its styles, origin and scale. */
  const planListHash = (pl) => { if (!pl) return null; const raw = pl.raw || pl; let h = 2166136261 >>> 0; const fnv = (u8) => { for (let i = 0; i < u8.length; i++) h = Math.imul(h ^ u8[i], 16777619) >>> 0; };
    for (const k of ['pts', 'subs', 'items']) { const a = raw[k]; if (a && a.buffer) fnv(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)); }
    fnv(new TextEncoder().encode(JSON.stringify([(pl.texts || []).map((t) => [t.s, t.m, t.f, t.c, t.w, t.sc, t.lw]), (pl.images || []).map((im) => [im.name, im.m]), pl.styles, pl.origin, pl.K]))); return `${h.toString(16)}:${(pl.texts || []).length}`; };
  /** (beta 7.10, Plan kept) A photo across a sheet's edge (report.photoAt[id].cut: the sheets it prints cut on), or null. */
  const drwPhCut = (A) => (A && Array.isArray(A.cut) && A.cut.length > 1 ? A.cut : null);
  /** A photo tapped: the information line says where it is, placed by hand with Back to automatic. */
  function drwPhTap(id, how) {
    const it = drwEdById(id); if (!it || !drw) return;
    const mid = `ph:${id}`, has = !!mvById(mid); if (how === 'add' && has) { drwMvTap(mid, 'add'); return; } // ((beta 7.11, Drawing tools) Shift, Ctrl or Select more: added to the selection, or taken off it)
    drw.sel = null; drw.selRun = null; drw.selPh = String(id); drw.mvSel = null;
    if (!(drwSels().length === 1 && drwSels()[0] === mid)) drw.tbAll = false; drw.mvSels = has ? [mid] : []; // ((beta 7.11, Drawing tools) selected: the toolbar)
    drwPhSay(id); drwTbRender();
    if (cefHooks.drawSync) cefHooks.drawSync(); if (splHooks.drawSync) splHooks.drawSync(); drawDrawing();
  }
  /** A photo said on the information line: placed by hand (Back to automatic) or where the plan puts it, across a sheet's edge. */
  function drwPhSay(id) {
    const it = drwEdById(id); if (!it || !drw) return;
    const p = it.p, n = drw.seq && drw.seq.get(String(id)), M = pmeta(drw.project), pin = (M.phPin || {})[String(id)], m = mvById(`ph:${id}`), hand = !!pin || (!!m && drwHandOf(m, M)), info = $('drawInfo');
    const cut = drwPhCut(drw.ph && drw.ph.at[String(id)]); // ((beta 7.10, Plan kept) across a sheet's edge: said)
    info.textContent = `Photo of ${p.poleId || elemOf(p)}${n ? ` (No. ${n})` : ''} · ${pin ? 'placed by hand on the plan' : hand ? 'changed by hand on the plan' : 'where the plan puts it: drag it to place it by hand'}${cut ? ` · across the edge of sheets ${andList(cut)}: it prints cut on both, drag it inside one` : ''}`;
    if (hand) { const b = document.createElement('button'); b.type = 'button'; b.id = 'drawPhAuto'; b.className = 'btn small'; b.textContent = 'Back to automatic'; b.addEventListener('click', () => (pin && !(m && ((M.mvPin || {})[m.id] || (M.mvStyle || {})[m.id])) ? drwPhAuto(String(id)) : drwMvAuto(`ph:${id}`))); info.appendChild(b); }
    info.hidden = false; $('drawHint').hidden = true;
  }
  /** A photo let go after a drag (dx, dy: canvas pixels): kept where it was let go, its centre from its pole as the plan draws it. */
  function drwPhDrop(id, dx, dy) {
    const A = drw && drw.ph && drw.ph.at[id]; if (!A) { if (drw) drawDrawing(); return; }
    const sc = drw.view.sc, off = [+(A.x - A.dp[0] + dx / sc).toFixed(2), +(A.y - A.dp[1] - dy / sc).toFixed(2)], proj = drw.project; drwUndoPush('photo moved'); const m0 = pmeta(proj); // ((beta 7.10, Drawing labels) Undo takes it back)
    S.meta = S.meta || {}; S.meta[proj] = { ...m0, phPin: { ...(m0.phPin || {}), [id]: off } }; persist();
    planGridKeep(proj, drw.ph.grid, drw.ph.lab, drw.ph.split); // ((beta 7.10, Plan kept) the first photo placed by hand: the plan keeps the grid it shows)
    drw.ph = { ...drw.ph, sig: '', at: { ...drw.ph.at, [id]: { ...A, x: A.dp[0] + off[0], y: A.dp[1] + off[1], how: 'by hand', line: null, cut: null } } }; // (where it was let go, until the plan's own comes: its line, the others moved aside, whether it is across a sheet's edge; the one kept stays as it was made)
    LOG.info('draw.photo.pin', { n: Object.keys(S.meta[proj].phPin).length });
    drwPlanUi(); drwPhTap(id); drwPhSoon(250, 'tools'); // ((beta 7.9, Drawing preview) the chip of the photos placed by hand at once)
  }
  /** Back to automatic: the photo placed by hand goes back where the plan puts it. */
  function drwPhAuto(id) {
    if (!drw) return; const proj = drw.project, m0 = pmeta(proj); if (!m0.phPin || !(id in m0.phPin)) return;
    drwUndoPush('photo back to automatic'); // ((beta 7.10, Drawing labels) Undo takes it back)
    const P = { ...m0.phPin }; delete P[id]; const m = { ...m0, phPin: P }; if (!Object.keys(P).length) delete m.phPin; if (!pinsAny(m)) delete m.planGrid; // ((Plan kept; (beta 7.10, Drawing labels)) nothing placed by hand left: the grid is worked out again)
    S.meta = S.meta || {}; S.meta[proj] = m; persist(); LOG.info('draw.photo.auto', { n: Object.keys(P).length });
    if (drw.ph && drw.ph.at[id]) drw.ph = { ...drw.ph, sig: '', at: { ...drw.ph.at, [id]: { ...drw.ph.at[id], how: 'auto' } } }; // (where it is until the plan's place comes)
    drwPlanUi(); drwPhTap(id); drwPhSoon(0, 'tools');
  }
  /* (beta 7.9, Drawing preview) The plan on the Drawing as its PDF prints it (the owner, beta 7.8: "I want the drawing to be the preview of pdf export
     plan that is editable and can be rearranged… a button to regenerate the plan preview"). With the company template on the phone (the
     template plan chosen), the preview (drwPhRun, in its worker) is the plan the export makes, and its model space drawn by the PDF's own
     drawing code (dxfpdf.js, modelList: the same lines, colours, line weights, line types, texts, symbols, cable labels with their arrows,
     span lengths, numbers, pole details, landmarks and street names, at the GEO sheets' scale), sent back as a display list in metres, made
     ready to draw once (drwPlanMake: Path2D objects, a run of items of one look in tiles of 120 m) and drawn each frame with the view
     (drwPlanPaint: only the tiles on the screen; texts too small to read left out, all of them with Labels off). Over it: the GEO sheets
     that print, as boxes with their names as the plan writes them (Sheet grid, shown or hidden), the photos where the plan puts them
     (dragged, tapped, Back to automatic as before; the picture of each, from the phone), what is tapped. The points are where the plan
     draws them (report.drawnAt: beside their road) for a tap. Without a template, while the first preview is made, in Edit route and while
     a pull-off's poles are tapped: the Drawing as before. Regenerate plan preview makes it again now (busy: said, not pressed again); Back
     to automatic (N) puts every photo placed by hand back where the plan puts it, asked first. */
  let drwPlanN = 0, drwThumbQ = 0, drwFrameN = 0, drwThumbIn = 0, drwZoomT = 0, drwPlanHold = false, drwPhForce = false; const drwThumbs = new Map(); // (the previews made; the photos' pictures read for the frames; the frames drawn; pictures being read; the settle after a zoom; tests: the Drawing as before)
  const drwPlanOn = () => !!(drw && drw.ph && drw.ph.plan && drw.ph.row === rowIdx() && !drwEd && !jnPick && !drwPlanHold);
  /** A photo moved since the plan shown was made (let go, back to automatic): the plan's picture is not where it is now. */
  const drwPhMoved = (id) => !!(drw && drw.ph && drw.ph.planAt && drw.ph.at[id] !== drw.ph.planAt[id]);
  /** Where the Drawing shows a point: where the plan draws it while the plan is shown, else where it was surveyed (metres). */
  /** (stage 30, item 80) where the Drawing draws a record's own symbol beside its pole (the plan's closure pentagon or NAP box, the Drawing's own
   *  block on the cable): { at: [E, N], box (the plan's, else null) }; null: none of its own (its pole stands for it) */
  const drwSymOf = (it) => {
    const id = String(it.p.id);
    if (drwPlanOn()) { const P = drw.ph; for (const k of [`clo:${id}`, `nap:${id}`]) { const i = P.mvIdx ? P.mvIdx.get(k) : null, m = i != null && P.mv ? P.mv[i] : null; if (m && m.box && !m.empty && !m.hidden) { const B = drwMvBox(m, i); return { at: [B[0], B[1]], box: B, key: k }; } } return null; }
    const bk = drw.blocks && drw.blocks.get(id); return bk && bk.xy ? { at: [bk.xy[0], bk.xy[1]], box: null, key: null } : null;
  };
  const drwAt = (it) => { if (!drwPlanOn()) return it.xy; const id = String(it.p.id), a = drw.ph.drawnAt && drw.ph.drawnAt[id]; if (!a) return it.xy; const d = drwPtShift(id, pmeta(drw.project)); return [a[0] + d[0], a[1] + d[1]]; }; // ((beta 7.11, Drawing tools) a pole moved on the plan: where the plan draws it now; (beta 7.12) its record moved: there too)
  /** The plan's GEO sheets from its report: [{ sheet, name, box: [x0, y0, x1, y1] }] (null: a builder that does not say). */
  const drwGridOf = (rep) => (rep && rep.grid && Array.isArray(rep.grid.sheets) ? { cell: rep.grid.cell, sheets: rep.grid.sheets, geo: Array.isArray(rep.grid.base) ? rep.grid.base.slice() : Array.isArray(rep.grid.geo) ? rep.grid.geo.slice() : null, off: Array.isArray(rep.grid.off) ? rep.grid.off.slice() : [0, 0], /* ((beta 7.29, grid moved) geo: the grid as the plan puts it (kept with the plan), off: how far it is moved */ n: +rep.grid.n || ((rep.tidy || {}).grid || {}).n || 1, kept: !!rep.grid.kept } : null); // ((beta 7.10, Plan kept) + the GEO cells' origin, the split, whether it was the grid kept)
