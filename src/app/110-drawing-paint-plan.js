  /* (beta 7.29, grid moved) The owner (3 Dec, on beta 7.28): "allow also the grid to be moved by the user, the grids will adjust if one box is moved". The map
     sheets' grid is an item of the Drawing (report.movable 'sheetgrid', the app's own, no entity of the plan's): selected by a tap on a sheet's frame (the purple
     boxes), dragged (or nudged with the arrow keys) by any of them, the whole grid moves as far (one offset for the project: pmeta().gridOff { e, n } metres,
     within one cell; dxftpl.js job.gridOff) and the plan is made again on it (its sheets, which poles fall on which sheet, their names); Back to automatic,
     Undo, the list of changes. With Automatic Off the plan is made for it all the same (its sheets change). */
  function drwGridItem(rep) {
    const G = rep.grid; if (!G || !Array.isArray(G.sheets) || !G.sheets.length || !Array.isArray(rep.movable) || rep.movable.some((m) => m && m.id === 'sheetgrid')) return;
    const B = G.sheets.map((x) => x.box), x0 = Math.min(...B.map((b) => b[0])), y0 = Math.min(...B.map((b) => b[1])), x1 = Math.max(...B.map((b) => b[2])), y1 = Math.max(...B.map((b) => b[3])), c = [(x0 + x1) / 2, (y0 + y1) / 2];
    rep.movable.push({ id: 'sheetgrid', kind: 'sheetgrid', name: 'Map sheets', box: [c[0], c[1], x1 - x0, y1 - y0, 0], anchor: c, how: Array.isArray(G.off) && (G.off[0] || G.off[1]) ? 'by hand' : 'auto', handles: [], closed: true,
      paths: B.map((b) => [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]]), can: { move: true, rotate: false, scale: false, text: false, color: false } });
  }
  /** (beta 7.29, grid moved) how far the map sheets are drawn from where the plan shown has them: dragged now, else moved since it was made (metres) */
  const drwGridShift = () => { const P = drw && drw.ph, D = drw && drw.mvDrag, sc = drw && drw.view ? drw.view.sc : 1; if (D && D.id === 'sheetgrid') return [D.dx / sc, -D.dy / sc];
    const G = P && P.grid, go = P ? pmeta(drw.project).gridOff : null; if (!G || !(G.cell > 0)) return [0, 0]; const w = (v) => { let r = ((v % G.cell) + G.cell) % G.cell; if (r >= G.cell / 2) r -= G.cell; return Math.abs(r) < 1e-6 ? 0 : r; };
    const now = isObj(go) ? [w(+go.e || 0), w(+go.n || 0)] : [0, 0], made = G.off || [0, 0]; return [w(now[0] - made[0]), w(now[1] - made[1])]; };
  /** (beta 7.29, grid moved) the grid let go dragged (dE, dN metres): kept within one cell (pmeta().gridOff), one Undo step, the plan made again on it */
  function drwGridMove(dE, dN) {
    const P = drw && drw.ph, cell = P && P.grid ? +P.grid.cell : 0; if (!(cell > 0) || (Math.abs(dE) < 0.01 && Math.abs(dN) < 0.01)) { drawDrawing(); return; }
    const proj = drw.project, m0 = pmeta(proj), g0 = isObj(m0.gridOff) ? m0.gridOff : { e: 0, n: 0 }, w = (v) => { let r = ((v % cell) + cell) % cell; if (r >= cell / 2) r -= cell; return +(Math.abs(r) < 0.005 ? 0 : r).toFixed(2); };
    const e = w((+g0.e || 0) + dE), n = w((+g0.n || 0) + dN); drwUndoPush('map sheets moved'); const nm = lkKeep(proj, { ...m0 }); if (e || n) nm.gridOff = { e, n }; else delete nm.gridOff;
    S.meta = S.meta || {}; S.meta[proj] = nm; persist(); LOG.info('draw.grid.move', { e, n, cell }); planGridKeep(proj, P.grid, P.lab, P.split); // (the grid as the plan put it kept: the move added to it)
    if (!drwAutoOn(proj)) toast('Map sheets moved: the plan is made again on them (their sheets change)', 3500);
    drwMvShowPins(); drwPlanUi(); drwMvTap('sheetgrid'); drwPhSoon(250, 'tools');
  }
  /* (beta 7.10, Plan kept) Once a photo ((beta 7.10, Drawing labels) or a label, a number, a pole's details) is placed by hand on the Drawing, the plan keeps its grid: the GEO cells' origin and (Tidy) its split, as the plan shown
     had them (pmeta().planGrid { geo, n, cell, lab, split, at }), passed to every later plan (job.gridKeep: the preview and every export), so its
     sheets and their names no longer change by themselves (another grid found best after a photo moved, a pole moved a little); the route's new
     parts get new cells of the same grid. For the Pole labels (Standard / Tidy) and the Sheet split it was kept with (another: worked out as
     before, then kept anew). Back to automatic for all of them (asked first), for the last one placed by hand, or Undo back to none lets it go. On this phone only. */
  const planLab = () => (S.exp.dxfLabels === 'tidy' ? 'tidy' : 'std');
  /** (beta 7.77, the owner's choice) The order of the plan's map sheets: Plan style's own, else an ODN's by grid name (A-1, A-2, B-1, from the top) and CORE's and ACCESS's along the route. */
  const shOrd = (P) => { const o = P && P.grid && P.grid.ord; return o === 'name' || o === 'route' ? o : isOdn() ? 'name' : 'route'; };
  /** The grid kept with a project, { origin, n } for the plan's job, or null (none, or kept for other labels or another split). */
  function planGridOf(m) {
    const G = m && m.planGrid; if (!G || !Array.isArray(G.geo) || G.geo.length !== 2 || !G.geo.every((v) => Number.isFinite(+v))) return null;
    return G.lab === planLab() && (+G.split || 0) === (+plStyle().grid.split || 0) ? { origin: [+G.geo[0], +G.geo[1]], n: Math.max(1, +G.n || 1) } : null;
  }
  /** The grid of the plan shown (G, drwGridOf; lab, split: what it was made with) kept with the project, when a photo is placed by hand and none is kept. */
  function planGridKeep(proj, G, lab, split) {
    const m0 = pmeta(proj); if (!G || !Array.isArray(G.geo) || !pinsAny(m0) || planGridOf(m0)) return false; // ((beta 7.10, Drawing labels) a photo, label, number or pole's details placed by hand)
    if (lab !== planLab() || (+split || 0) !== (+plStyle().grid.split || 0)) return false; // (made with other labels or split than now: the next one)
    S.meta = S.meta || {}; S.meta[proj] = { ...m0, planGrid: { geo: G.geo.slice(), n: G.n || 1, cell: G.cell, lab, split: +split || 0, at: new Date().toISOString() } }; persist();
    LOG.info('plan.grid.keep', { n: G.n || 1, sheets: (G.sheets || []).length }); return true;
  }
  const PL_TILE = 120, PL_FONT = ['Helvetica, Arial, sans-serif', '"Times New Roman", Times, serif', '"Courier New", Courier, monospace'].flatMap((fam) => ['', 'bold ', 'italic ', 'italic bold '].map((w) => `${w}64px ${fam}`)); // (texts drawn at 64 px, scaled: Helvetica as the PDF's, else the nearest; (beta 7.14, Text format) a text in Times (ff 1) or Courier (ff 2) in the nearest: PL_FONT[ff * 4 + f])
  /* (beta 7.57, the template's fonts) The owner: "the on-screen Drawing and the exported plan PDF must show text the way the template DXF's text styles define
     it". The Drawing draws each text of the plan with the font the PDF prints it in, from the same font map (modules/fonts/gefonts.js, GeFonts): the open fonts
     bundled with the app, loaded for the canvas with the FontFace API (GeFonts.load), at their own widths (no stretching: the PDF's widths are the same fonts'),
     and an SHX font's text as the strokes of its Hershey font at its line weight, as the PDF draws it. A face not loaded yet (the first moment, or a file that
     did not come): the device's nearest, stretched to the width the plan gives the text, as before; drawn again when it comes. PL_FONT: without GeFonts. */
  const drwFontAsked = new Set(); let drwFontWant = null; // (the faces asked for once; those to ask for at the next moment)
  /** A face (GeFonts' number: 4 x family + 0 regular, 1 bold, 2 italic, 3 bold italic) wanted on the canvas: loaded (once), the Drawing drawn again when it comes */
  function drwFontNeed(ix) {
    const G = window.GeFonts; if (!G || drwFontAsked.has(ix)) return; drwFontAsked.add(ix);
    if (drwFontWant) { drwFontWant.add(ix); return; } drwFontWant = new Set([ix]);
    setTimeout(() => { const F = [...drwFontWant]; drwFontWant = null; G.load(F).then((r) => { if (r.miss.length) LOG.warn('draw.fonts', { faces: F.length, miss: r.miss.length }); if (drw && !$('drawing').hidden) drawDrawing(); }); }, 0);
  }
  /** The faces a plan's texts are in, loaded before it is first shown (at most about a second: then shown with the nearest, drawn again when they come). res: planPreview's. */
  function drwFontsFor(res) {
    const G = window.GeFonts, T = res && res.plan && res.plan.texts; if (!G || !Array.isArray(T)) return res;
    const want = new Set(); for (const t of T) if (!t.hx) { const ix = 4 * (t.ff || 0) + (t.f || 0); if (!G.has(ix) && !drwFontAsked.has(ix)) want.add(ix); }
    if (!want.size) return res; for (const ix of want) drwFontAsked.add(ix);
    return Promise.race([G.load([...want]), sleep(1000)]).then(() => { if (drw && !$('drawing').hidden) setTimeout(() => { if (drw && !$('drawing').hidden) drawDrawing(); }, 0); return res; }, () => res);
  }
  const drwShxPath = new WeakMap(); // (an SHX text's strokes as a Path2D, by its text: made once, again when its words or place change; never kept with the plan: a Path2D is not stored)
  /** (beta 7.10, Drawing labels) an item's subpaths (s0, ns of the display list's points P and subpaths SB) added to the Path2D p. */
  function drwPlanSub(p, P, SB, s0, ns) { for (let q = s0; q < s0 + ns; q++) { const f = SB[3 * q], c = SB[3 * q + 1]; if (c < 1) continue; p.moveTo(P[2 * f], P[2 * f + 1]); for (let m = 1; m < c; m++) p.lineTo(P[2 * (f + m)], P[2 * (f + m) + 1]); if (SB[3 * q + 2]) p.closePath(); } }
  /** (beta 7.10, Drawing labels) Item i of report.movable (a label, a number, pole details, a photo) drawn apart from the plan's tiles, moved by off ([E, N] metres;
   *  null: back in its tiles, where the plan has it): the tiles it is in made again without it, its own paths made once (drawn over the rest). */
  function drwPlanLift(PL, i, off, xf) { // ((beta 7.11, Drawing tools) xf: turned, sized, its colour or font as changed since: { rot, piv, sc, col, font })
    if (!PL || !PL.byOwn || !PL.byOwn.has(i)) return;
    const had = PL.lifted.get(i);
    if (!off && !xf) { if (had) { PL.lifted.delete(i); drwPlanRetile(PL, i); } return; }
    if (had) { had.off = off || [0, 0]; had.xf = xf || null; return; }
    const { items: IT, subs: SB, pts: P } = PL.raw, own = [];
    for (const k of PL.byOwn.get(i)) { const kind = IT[4 * k]; if (kind <= 2) { const p = new Path2D(); drwPlanSub(p, P, SB, IT[4 * k + 2], IT[4 * k + 3]); const ld = PL.raw.lead ? PL.raw.lead[k] : 0; own.push({ kind, style: IT[4 * k + 1], p, ...(ld ? { ld, V: ((f, c) => Array.from({ length: c }, (_, m) => [P[2 * (f + m)], P[2 * (f + m) + 1]]))(SB[3 * IT[4 * k + 2]], SB[3 * IT[4 * k + 2] + 1]) } : {}) }); } else own.push({ kind, ix: IT[4 * k + 1] }); }
    PL.lifted.set(i, { off: off || [0, 0], xf: xf || null, own }); drwPlanRetile(PL, i);
  }
  /** (beta 7.20, Drawing) An item's text edited since its plan was made, drawn at once where its lines are (T: its texts in the plan, in order; L: its lines now): each
   *  line in the place of the one it replaces, more lines under the last as far apart as its lines are (one line: 1.4 of its height), its font and colour; the plan
   *  made with it then puts it exactly (wrapped, aligned) as it prints. A text { s, f, c, m, w: 0 (as the canvas measures it) }; null: nothing to draw it from. */
  function drwLinesNow(T, L) {
    if (!T.length || !Array.isArray(L)) return null; const n = T.length, a = T[n - 1].m, b = n > 1 ? T[n - 2].m : null, st = b ? [a[4] - b[4], a[5] - b[5]] : [-a[2] * 1.4, -a[3] * 1.4];
    return L.map((s0, k) => { const t = T[Math.min(k, n - 1)], m = t.m.slice(), j = Math.max(0, k - n + 1); m[4] += st[0] * j; m[5] += st[1] * j; return { s: String(s0 == null ? '' : s0), f: t.f, c: t.c, m, w: 0, ...(t.ff ? { ff: t.ff } : {}), ...(t.hx ? { hx: t.hx, ...(t.mo ? { mo: 1 } : {}) } : {}), sc: t.sc || null, lw: t.lw || 0 }; }); // ((beta 7.57, the template's fonts) an SHX text's Hershey font: its new lines in its strokes too
  }
  /** (beta 7.11, Drawing tools) Two matrices [a b c d e f] ((x, y) -> (a x + c y + e, b x + d y + f)) multiplied: A after B. */
  const affMul = (A, B) => [A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1], A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3], A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5]];
  /** (beta 7.10, Drawing labels) The plan's tiles that hold item i's lines and fills made again, without the items lifted off them. */
  function drwPlanRetile(PL, i) {
    const { items: IT, subs: SB, pts: P } = PL.raw;
    for (const t of PL.tilesAll) { if (!t.mv || !t.mv.has(i)) continue; const p = new Path2D(); for (const k of t.items) if (!PL.lifted.has(PL.own[k])) drwPlanSub(p, P, SB, IT[4 * k + 2], IT[4 * k + 3]); t.p = p; }
  }
  /** The display list (dxfpdf.js modelList) made ready to draw: the items in the order printed, each run of lines or fills of one look one
   *  Path2D for each tile its items are in (an even-odd fill over another of its run starts a run of its own), each run of texts their list. */
  function drwPlanMake(pl) {
    if (!pl || !pl.items || typeof Path2D === 'undefined') return null;
    const t0 = performance.now(), P = pl.pts, SB = pl.subs, IT = pl.items, BX = pl.boxes, n = IT.length / 4, runs = [], kinds = [0, 0, 0, 0, 0];
    const OWN = pl.own && pl.own.length === n ? pl.own : null, byOwn = new Map(), tilesAll = []; // ((beta 7.10, Drawing labels) each item's report.movable index; each one's items; every tile (its items, to make it again without a moved one))
    const grow = (a, b) => { if (b[0] < a[0]) a[0] = b[0]; if (b[1] < a[1]) a[1] = b[1]; if (b[2] > a[2]) a[2] = b[2]; if (b[3] > a[3]) a[3] = b[3]; };
    const hits = (a, b) => a[0] <= b[2] && b[0] <= a[2] && a[1] <= b[3] && b[1] <= a[3];
    let run = null, tiles = 0;
    for (let k = 0; k < n; k++) {
      const kind = IT[4 * k], ix = IT[4 * k + 1], s0 = IT[4 * k + 2], ns = IT[4 * k + 3], b = [BX[4 * k], BX[4 * k + 1], BX[4 * k + 2], BX[4 * k + 3]]; kinds[kind]++;
      const ow = OWN ? OWN[k] : -1; if (ow >= 0) { const L = byOwn.get(ow); if (L) L.push(k); else byOwn.set(ow, [k]); }
      if (kind >= 3) { if (!run || run.kind !== 3) runs.push(run = { kind: 3, idx: [], box: b.slice() }); else grow(run.box, b); if (kind === 3) { pl.texts[ix].b = b; pl.texts[ix].o = ow; run.idx.push(ix); } else { pl.images[ix].b = b; pl.images[ix].o = ow; run.idx.push(-1 - ix); } continue; } // (texts and pictures as they come)
      if (!run || run.kind !== kind || run.style !== ix || (kind === 2 && hits(run.box, b))) runs.push(run = { kind, style: ix, tiles: new Map(), box: b.slice() }); else grow(run.box, b);
      const tk = `${Math.floor((b[0] + b[2]) / 2 / PL_TILE)},${Math.floor((b[1] + b[3]) / 2 / PL_TILE)}`;
      let t = run.tiles.get(tk); if (!t) { run.tiles.set(tk, t = { p: new Path2D(), box: b.slice(), items: [] }); tilesAll.push(t); tiles++; } else grow(t.box, b);
      t.items.push(k); if (ow >= 0) (t.mv || (t.mv = new Set())).add(ow);
      drwPlanSub(t.p, P, SB, s0, ns);
    }
    runs.forEach((r) => { if (r.tiles) r.tiles = [...r.tiles.values()]; });
    const kb = (P.byteLength + SB.byteLength + IT.byteLength + BX.byteLength + pl.texts.reduce((t, x) => t + 2 * x.s.length + 96, 0)) / 1024;
    return { runs, styles: pl.styles, texts: pl.texts, images: pl.images, origin: pl.origin, K: pl.K, sheet: pl.sheet, raw: { items: IT, subs: SB, pts: P, lead: pl.lead || null }, // (raw: its lines' points, for a check)
      own: OWN, byOwn, tilesAll, lifted: new Map(), // ((beta 7.10, Drawing labels) lifted: the items moved since this plan was made (dragged, or let go and not made again yet): index → its own paths, where it is now)
      count: { items: n, lines: kinds[0], fills: kinds[1] + kinds[2], texts: kinds[3], pictures: kinds[4], points: P.length / 2, runs: runs.length, tiles, kb: Math.round(kb), make: Math.round(performance.now() - t0) } };
  }
  /** The plan drawn with the view: model metres from its origin to the canvas, only what is on it. */
  function drwPlanPaint(g, d, cv, v) {
    const PL = drw.ph.plan, sc = v.sc, e = cv.width / 2 + (PL.origin[0] - v.cx) * sc, f = cv.height / 2 + (v.cy - PL.origin[1]) * sc;
    const V = [-e / sc, (f - cv.height) / sc, (cv.width - e) / sc, f / sc], on = (b) => b[2] >= V[0] && b[0] <= V[2] && b[3] >= V[1] && b[1] <= V[3];
    const minW = 0.6 * d / sc, minT = 3 * d / sc, labels = drw.labels !== false; let nP = 0, nT = 0, nF = 0, nX = 0, nN = 0; // (a line thinner than 0.6 px drawn 0.6 px; a text under 3 px left out) ((beta 7.57, the template's fonts) the texts drawn in a bundled font (nF), as an SHX font's strokes (nX), in the device's nearest (nN))
    const now = performance.now(), zooming = drw.plSc != null && Math.abs(drw.plSc - sc) > 1e-9 * sc ? (drw.plZoom = now, true) : now - (drw.plZoom || 0) < 200; drw.plSc = sc; drwFrameN++;
    if (zooming) { clearTimeout(drwZoomT); drwZoomT = setTimeout(() => { if (drw && !$('drawing').hidden && drwPlanOn()) drawDrawing(); }, 230); } // (pinched or scrolled: the texts drawn as they print once it stops)
    const LF = PL.lifted, lifted = (o) => o >= 0 && LF && LF.has(o); // ((beta 7.10, Drawing labels) the items moved since this plan was made: drawn last, where they are now)
    /** a picture (a pole's photo): its picture from the phone where the plan prints it (ox, oy: moved by, metres); moved since, where it is now (drwPhFrame) */
    const S0 = [sc, 0, 0, -sc, e, f], setM = (Q) => g.setTransform(Q[0], Q[1], Q[2], Q[3], Q[4], Q[5]); // ((beta 7.11, Drawing tools) A: a lifted item's matrix in the plan's metres, else none)
    const STP = drwStampNow(); // ((beta 7.16, Fixes) the stamp the export burns into the plan's photos now)
    const pic = (im, A) => {
      const m = im.m, id = drw.ph.fileId ? drw.ph.fileId[im.name] : null, nt = id != null && /^note:/.test(id) ? noteNow(id) : null, it = id != null && !nt ? drwEdById(id) : null; // ((beta 7.12, Drawing edit) a photo note's picture: its note's)
      if (it && drwPhMoved(id)) return;
      const ri = id == null && /^REF_ICON_\d+\.png$/.test(im.name) ? refIconBm(im.name) : null; // ((beta 7.24, houses and reference) a reference pin's icon: its picture at any size)
      const big = Math.min(Math.hypot(m[0], m[1]), Math.hypot(m[2], m[3])) * sc >= 20 * d, bigPx = Math.max(Math.hypot(m[0], m[1]), Math.hypot(m[2], m[3])) * sc, bm = ri || (!big ? null : nt ? (nt.photo && nt.photo.pid ? drwSharp(null, STP, bigPx, nt.photo.pid) || drwThumbPid(nt.photo.pid) : null) : it ? drwSharp(it, STP, bigPx) || drwStampPic(it, STP) || drwThumb(it) : null), Mi = [m[0], m[1], -m[2], -m[3], m[2] + m[4], m[3] + m[5]]; // ((beta 7.16, Fixes) stamped as the export stamps it)
      setM(affMul(S0, A ? affMul(A, Mi) : Mi));
      if (bm) g.drawImage(bm, 0, 0, 1, 1); else { g.fillStyle = '#e9ecef'; g.fillRect(0, 0, 1, 1); } // (until it is read, or none: a grey square)
      nT++;
    };
    /** a text as it prints (A: moved, turned, sized by; X: its colour and font as changed since, (beta 7.11, Drawing tools)) */
    const GF = window.GeFonts || null; // ((beta 7.57, the template's fonts) the one font map; none yet (a plan kept on the phone drawn before it loads): as before)
    /** (beta 7.57, the template's fonts) an SHX font's text: its Hershey font's strokes, each point through its matrix (plan metres), at its line weight with round
     *  ends and corners, as the PDF draws it (A, X: as txt's) */
    const shx = (t, A, X) => {
      const m = t.m, key = `${t.s}|${t.hx}|${t.mo || 0}|${m.join(',')}`; let c = drwShxPath.get(t);
      if (!c || c.key !== key) { const H = GF.hText(t.s, t.hx - 1, !!t.mo), p = new Path2D(); for (const q of H.P) for (let i = 0; i < q.length; i += 2) { const x = m[0] * q[i] + m[2] * q[i + 1] + m[4], y = m[1] * q[i] + m[3] * q[i + 1] + m[5]; if (i) p.lineTo(x, y); else p.moveTo(x, y); } c = { key, p, w: H.w }; drwShxPath.set(t, c); }
      const k = A ? Math.hypot(A[0], A[1]) || 1 : 1; setM(A ? affMul(S0, A) : S0); nT++;
      if (zooming && Math.hypot(m[2], m[3]) * sc < 40 * d) { setM(affMul(S0, A ? affMul(A, [m[0], m[1], m[2], m[3], m[4], m[5]]) : [m[0], m[1], m[2], m[3], m[4], m[5]])); const ga = g.globalAlpha; g.globalAlpha = 0.5 * ga; g.fillStyle = (X && X.col) || t.sc || t.c; g.fillRect(0, 0.1, c.w, 0.55); g.globalAlpha = ga; return; } // (while zooming: a bar where it is, as a text's)
      g.strokeStyle = (X && X.col) || t.sc || t.c; g.lineWidth = Math.max(t.lw || 0, minW / k); g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash([]); g.stroke(c.p); nX++;
    };
    const txt = (t, A, X) => {
      if (t.hx && GF) { shx(t, A, X); return; }
      /* ((beta 7.57, the template's fonts) its face: the bundled font the PDF prints it in (GeFonts.css), at its own width; not loaded yet: the device's nearest,
         stretched to the plan's width (k) as before, and asked for) */
      const m = t.m, ff = t.ff || 0, ix = 4 * ff + (X && X.font != null ? X.font : t.f), own = !!GF && GF.has(ix); if (GF && !own) drwFontNeed(ix);
      const css = GF ? GF.css(ix) : PL_FONT[ix] || PL_FONT[0]; let k = 1;
      if (!own) { if (t.k == null) { g.font = GF ? GF.css(4 * ff + t.f) : PL_FONT[4 * ff + t.f] || PL_FONT[0]; const w = g.measureText(t.s).width / 64; t.k = w > 0 && t.w > 0 ? t.w / w : 1; } k = t.k; } // (as wide as the PDF prints it)
      g.font = css; const Mt = [m[0] * k / 64, m[1] * k / 64, -m[2] / 64, -m[3] / 64, m[4], m[5]];
      if (GF && X && X.font != null) { const ds = (GF.FACES[ix] && GF.FACES[ix].sh || 0) - (GF.FACES[4 * ff + t.f] && GF.FACES[4 * ff + t.f].sh || 0); if (ds) { const u = Math.hypot(m[0], m[1]) || 1, v = Math.hypot(m[2], m[3]); Mt[2] -= ds * v * m[0] / u / 64; Mt[3] -= ds * v * m[1] / u / 64; } } // (italic since, in a family the app slants itself (DejaVu Sans): slanted as the PDF will)
      setM(affMul(S0, A ? affMul(A, Mt) : Mt));
      g.fillStyle = (X && X.col) || t.c;
      if (zooming && Math.hypot(m[2], m[3]) * sc < 40 * d) { const ga = g.globalAlpha; g.globalAlpha = 0.5 * ga; g.fillRect(0, -42, (t.w > 0 ? t.w : g.measureText(t.s).width / 64) * 64 / k, 34); g.globalAlpha = ga; nT++; return; } // (while zooming: a bar where it is; (beta 7.20, Drawing) as faded as it is)
      g.fillText(t.s, 0, 0); if (own) nF++; else nN++;
      if (!GF && t.sc && t.lw > 0) { g.strokeStyle = (X && X.col) || t.sc; g.lineWidth = t.lw * 64 / (Math.hypot(m[2], m[3]) || 1); g.lineJoin = 'round'; g.setLineDash([]); g.strokeText(t.s, 0, 0); } // (an SHX font's text with no font map: thickened to its line weight (plan metres), as before)
      nT++;
    };
    g.save(); g.setTransform(sc, 0, 0, -sc, e, f); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    const LFo = LF && LF.size > 1 ? [...LF].sort((a, b) => ((PL.byOwn.get(a[0]) || [0])[0]) - ((PL.byOwn.get(b[0]) || [0])[0])) : LF; // ((beta 7.21, fast edits) the items lifted in the plan's own order: a riser detail's white frame under its labels, not over them (the owner's video: the inset went blank))
    const LDG = new Map(); /* (this frame's arrows, by item) */ const liftDraw = (under) => { if (LF && LF.size) for (const [i, L] of LFo) { // ((beta 7.10, Drawing labels) a label, number or pole details moved: its own lines, texts and pictures where it is now, over the rest)
      const X = L.xf; if ((X && X.hide) || (!!(X && X.z < 0)) !== under) continue; // ((beta 7.12, Drawing edit) a note deleted: not drawn; sent back: under the rest, until the plan made with it comes)
      const A = drwMvAff(i, L, PL), SA = affMul(S0, A), k = Math.hypot(A[0], A[1]) || 1; setM(SA); // ((beta 7.11, Drawing tools) turned, sized, in its colour and font as changed since the plan was made)
      if (X && X.ghost) g.globalAlpha = 0.3; // ((beta 7.20, Drawing) hidden, Show hidden on: faded)
      const TL = X && X.lines ? drwLinesNow(L.own.filter((x) => x.kind === 3).map((x) => PL.texts[x.ix]), X.lines) : null; let tl = false; // ((beta 7.20, Drawing) its text edited since: its new lines where its lines are)
      for (const x of L.own) {
        if (x.kind === 3) { if (TL) { if (!tl) { tl = true; for (const t of TL) if (t.s && labels && Math.hypot(t.m[2], t.m[3]) * k >= minT) { txt(t, A, X); setM(SA); } } continue; } const t = PL.texts[x.ix]; if (labels && Math.hypot(t.m[2], t.m[3]) * k >= minT) txt(t, A, X); setM(SA); continue; }
        if (x.kind === 4) { pic(PL.images[x.ix], A); setM(SA); continue; }
        const st = PL.styles[x.style], col = (X && X.col) || st.c;
        /* (beta 7.84, the owner's photo 5) its line or arrow to what it names, while it is dragged: to the same point as before, from where the label is now (as the plan draws it once it is let go) */
        const m0 = x.ld && drw.ph && drw.ph.mv ? drw.ph.mv[i] : null; if (x.ld && !X && (A[4] || A[5]) && (isOdn(drw.project) || (m0 && m0.ed && m0.ed.clo && m0.ed.clo.nw))) { const m = m0, Q = m && m.ed && m.ed.clo && window.GeDxfPdf ? (LDG.get(i) || LDG.set(i, ((B) => window.GeDxfPdf.ptrGeo({ cx: B[0], cy: B[1], w: B[2], h: B[3], a: B[4] || 0 }, m.ed.clo))(drwMvBox(m, i))).get(i)) : null, O = PL.origin, u = (q) => [q[0] - O[0], q[1] - O[1]]; if (Q && drw.mvDrag && drw.mvDrag.i === i) drw.mvDrag.arw = { a0: Q.a0, a1: Q.a1, box: drwMvBox(m, i) }; setM(S0); const p = new Path2D(), V = x.V || []; let on = true;
          if (Q) { if (Q.none || (x.kind === 0 && !Q.far)) on = false; else { const w = 0.38 * m.ed.clo.th, n = [-Q.v[1] * w, Q.v[0] * w], W = (x.kind === 0 ? [Q.b0, Q.a0] : [Q.a1, [Q.b0[0] + n[0], Q.b0[1] + n[1]], [Q.b0[0] - n[0], Q.b0[1] - n[1]]]).map(u); W.forEach((q, k) => (k ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]))); if (x.kind) p.closePath(); } }
          else if (x.kind === 0 && V.length > 1 && m) { const c = [m.box[0] - O[0], m.box[1] - O[1]], d2 = (q) => Math.hypot(q[0] - c[0], q[1] - c[1]), k0 = d2(V[0]) >= d2(V[V.length - 1]) ? 0 : V.length - 1; V.forEach((q, k) => { const z = k === k0 ? q : [q[0] + A[4], q[1] + A[5]]; if (k) p.lineTo(z[0], z[1]); else p.moveTo(z[0], z[1]); }); }
          else V.forEach((q, k) => { if (k) p.lineTo(q[0], q[1]); else p.moveTo(q[0], q[1]); });
          if (on) { if (x.kind === 0) { g.strokeStyle = col; g.lineWidth = Math.max(st.w, minW); g.lineCap = st.cap; g.lineJoin = st.join; g.setLineDash(st.dash || []); g.stroke(p); } else { p.closePath(); g.fillStyle = col; g.fill(p); } } setM(SA); nP++; continue; }
        if (x.kind === 0) { g.strokeStyle = col; g.lineWidth = Math.max(st.w, minW / k); g.lineCap = st.cap; g.lineJoin = st.join; g.setLineDash(st.dash || []); g.stroke(x.p); } else { g.fillStyle = col; g.fill(x.p, x.kind === 2 ? 'evenodd' : 'nonzero'); }
        nP++;
      }
      g.globalAlpha = 1;
    } g.setTransform(sc, 0, 0, -sc, e, f); };
    liftDraw(true);
    for (const r of PL.runs) {
      if (!on(r.box)) continue;
      if (r.kind === 3) {
        for (const ix of r.idx) {
          if (ix < 0) { const im = PL.images[-1 - ix]; if (on(im.b) && !lifted(im.o)) pic(im, null); continue; }
          const t = PL.texts[ix]; if (!labels || Math.hypot(t.m[2], t.m[3]) < minT || !on(t.b) || lifted(t.o)) continue;
          txt(t, null, null);
        }
        g.setTransform(sc, 0, 0, -sc, e, f); continue;
      }
      const st = PL.styles[r.style];
      if (r.kind === 0) { g.strokeStyle = st.c; g.lineWidth = Math.max(st.w, minW); g.lineCap = st.cap; g.lineJoin = st.join; g.setLineDash(st.dash || []); for (const t of r.tiles) if (on(t.box)) { g.stroke(t.p); nP++; } }
      else { g.fillStyle = st.c; for (const t of r.tiles) if (on(t.box)) { g.fill(t.p, r.kind === 2 ? 'evenodd' : 'nonzero'); nP++; } }
    }
    liftDraw(false);
    g.restore(); drw.planDrawn = { paths: nP, texts: nT, fonts: { own: nF, shx: nX, near: nN } }; // ((beta 7.57, the template's fonts) how many texts in a bundled font, as strokes, in the device's nearest
  }
  /** The GEO sheets that print, as boxes, each with its name as the plan writes it in its top right corner (kept on the screen while the box is). */
  function drwGridPaint(g, d, cv) {
    const G = drw.ph.grid; drw.gridDrawn = []; if (!G || S.drawGrid === false) return;
    const fs = 12 * d, m = 4 * d, h = fs + 8 * d; g.save(); g.setLineDash([]); g.lineWidth = 1.6 * d; g.font = `800 ${fs}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const cr = cv.getBoundingClientRect(), chips = ['drawXHid', 'drawChg'].map((id) => $(id)).filter((el) => el && !el.hidden).map((el) => { const r = el.getBoundingClientRect(); return [(r.left - cr.left) * d, (r.top - cr.top) * d, (r.right - cr.left) * d, (r.bottom - cr.top) * d]; }); // (the chips at the upper right: the names below them)
    const gs = drwGridShift(); // ((beta 7.29, grid moved) the grid as it is dragged or moved, until the plan made on it comes
    for (const s0 of G.sheets) { const s = gs[0] || gs[1] ? { ...s0, box: [s0.box[0] + gs[0], s0.box[1] + gs[1], s0.box[2] + gs[0], s0.box[3] + gs[1]] } : s0;
      const [x0, y1] = drwPx([s.box[0], s.box[1]]), [x1, y0] = drwPx([s.box[2], s.box[3]]); if (x1 < 0 || x0 > cv.width || y1 < 0 || y0 > cv.height) continue;
      g.strokeStyle = 'rgba(174,62,201,.85)'; g.strokeRect(x0, y0, x1 - x0, y1 - y0);
      const gi = drw.ph.mvIdx ? drw.ph.mvIdx.get(`grid:${s.name}`) : null, gm = gi != null && drw.ph.mv ? drw.ph.mv[gi] : null, onR = !!gm && !gm.hidden && gm.box[0] > (s.box[0] + s.box[2]) / 2 && gm.box[1] > (s.box[1] + s.box[3]) / 2; // ((beta 7.26, grid and reference items) the plan's own name, an item, in its top right corner: this one at the left, not over it
      const w = g.measureText(s.name).width + 12 * d; let lx = onR ? Math.max(x0, 0) + m : Math.min(x1, cv.width - 64 * d) - m - w, ly = Math.max(y0, 0) + m; // (left of the round tools)
      if (lx + w > cv.width - 120 * d && ly < 78 * d) ly = Math.max(ly, 78 * d); // (under the north arrow and the scale bar)
      for (const c of chips) if (lx < c[2] && lx + w > c[0] && ly < c[3] && ly + h > c[1]) ly = c[3] + m;
      if (lx < x0 + m - 0.5 || lx + w > x1 - m + 0.5 || ly + h > y1 - m) continue; // (the box too small on the screen for its name)
      g.fillStyle = 'rgba(174,62,201,.9)'; g.fillRect(lx, ly, w, h); g.fillStyle = '#ffffff'; g.fillText(s.name, lx + w / 2, ly + h / 2 + 0.5 * d);
      drw.gridDrawn.push({ name: s.name, sheet: s.sheet, x: lx + w / 2, y: ly + h / 2 });
    }
    g.restore();
  }
  /** The Drawing with the plan shown: the reference KMZ faint behind, the plan, its sheets, the cable and point tapped, the photos, the north arrow and scale bar. */
  function drwPlanDraw(g, d, cv, v) {
    g.lineJoin = 'round'; g.lineCap = 'round';
    drw.ref.forEach((l) => { g.strokeStyle = 'rgba(112,72,232,0.45)'; g.lineWidth = 2 * d; g.setLineDash([6 * d, 5 * d]); g.beginPath(); l.forEach((xy, i) => { const [px, py] = drwPx(xy); if (i) g.lineTo(px, py); else g.moveTo(px, py); }); g.stroke(); });
    g.setLineDash([]);
    drwPlanPaint(g, d, cv, v);
    drwGridPaint(g, d, cv);
    drw.hitL = (drw.fibs || []).map((f) => ({ n: f.n, lines: [f.ids.map((id, k) => { const it = drwEdById(id); return drwPx(it ? drwAt(it) : f.pts[k]); })] })); // (a cable tapped: its run, along the poles as the plan draws them)
    g.save();
    if (drw.selRun != null) { g.strokeStyle = 'rgba(250,176,5,.45)'; g.lineWidth = 12 * d; g.lineJoin = 'round'; g.lineCap = 'round'; drw.hitL.filter((x) => x.n === drw.selRun).forEach((x) => x.lines.forEach((L) => { g.beginPath(); L.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); })); }
    const sel = drw.sel != null ? drwEdById(drw.sel) : null; if (drw.found && (!sel || String(sel.p.id) !== drw.found)) drw.found = null;
    if (sel) { const sy = drw.found ? drwSymOf(sel) : null, [px, py] = drwPx(sy ? sy.at : drwAt(sel)); g.strokeStyle = 'rgba(255,212,59,.95)'; g.lineWidth = 4 * d; g.beginPath();
      if (sy && sy.box) { const B = sy.box, sc = drw.view.sc, w = Math.max(B[2] * sc, 14 * d) + 8 * d, h = Math.max(B[3] * sc, 14 * d) + 8 * d; g.save(); g.translate(px, py); g.rotate(-B[4] * Math.PI / 180); g.strokeRect(-w / 2, -h / 2, w, h); g.restore(); } else g.arc(px, py, 13 * d, 0, 2 * Math.PI);
      g.stroke();
      if (drw.found) { g.strokeStyle = 'rgba(250,120,5,.9)'; g.lineWidth = 3 * d; g.setLineDash([7 * d, 5 * d]); g.beginPath(); g.arc(px, py, 30 * d, 0, 2 * Math.PI); g.stroke(); g.setLineDash([]); } } // (stage 30, item 80, the owner: "the closure symbol and not the pole") what Show on the Drawing found: picked and ringed large on its own symbol (a closure's pentagon, a dummy NAP's box), its pole when it has none
    g.restore();
    const A0 = drw.ph.at || {}, dg = drw.phDrag; // the photos: each frame over the plan's own, big enough to take (zoomed out: the plan's)
    const HP = pmeta(drw.project).mvHide || {}; // ((beta 7.20, Drawing) a photo hidden: its frame not drawn, or faded with Show hidden)
    drw.items.forEach((it) => { const id = String(it.p.id), A = A0[id], hd = !!HP[`ph:${id}`]; if (hd && !drw.showHid) return; if (A && !(dg && dg.id === id) && (Math.max(A.w, A.h) * v.sc >= 6 * d || drwPhMoved(id) || drwPhCut(A))) { if (hd) g.globalAlpha = 0.3; drwPhFrame(g, d, it, A, [], true); g.globalAlpha = 1; } }); // ((beta 7.10, Plan kept) one across a sheet's edge always, outlined)
    if (dg) { const it = drwEdById(dg.id), A = it && drwPhOf(it); if (A) drwPhFrame(g, d, it, A, [], true); } // (the one dragged: over everything)
    drwNotesPend(g, d); // ((beta 7.12, Drawing edit) a note added since the plan shown was made: drawn here until the plan has it)
    drwMvDraw(g, d); // ((beta 7.10, Drawing labels) the item tapped, the ones placed by hand across a sheet's edge, the one dragged)
    drwNorthScale(g, d, cv, v);
  }
  /** (beta 7.12, Drawing edit) The notes the plan shown does not have yet (just added, or the plan made before): each drawn where it goes, as it will print as best
   *  the Drawing knows (a text in black, about the size of the pole details; a photo as wide as the plan's photos), dashed round until the plan has it. */
  function drwNotesPend(g, d) {
    const P = drw.ph; if (!P || drw.labels === false) return; const N = notesOf(pmeta(drw.project)).filter((n) => !(P.mvIdx && P.mvIdx.has(`note:${n.id}`))); drw.notePend = N.map((n) => String(n.id)); if (!N.length) return;
    const sc = drw.view.sc;
    for (const n of N) {
      const [x, y] = drwPx(n.at); g.save(); g.translate(x, y); g.rotate(-(+n.rot || 0) * Math.PI / 180); let w, h;
      if (n.kind === 'photo') { const ph = n.photo || {}; w = (+n.size || NOTE_W()) * sc; h = w * (+ph.py || 3) / (+ph.px || 4); const bm = ph.pid ? drwThumbPid(ph.pid) : null; if (bm) g.drawImage(bm, -w / 2, -h / 2, w, h); else { g.fillStyle = '#e9ecef'; g.fillRect(-w / 2, -h / 2, w, h); } g.strokeStyle = '#495057'; g.lineWidth = 1.2 * d; g.strokeRect(-w / 2, -h / 2, w, h); }
      else { const L = (n.lines || []).map(String), th = 1.2 * (+n.h || 1) * sc; g.font = `${n.italic ? 'italic ' : ''}${n.bold ? 'bold ' : ''}${Math.max(1, th)}px Helvetica, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = n.color ? drwAciCss(n.color) : '#000000';
        w = Math.max(th, ...L.map((t) => g.measureText(t).width)); h = th * 1.5 * Math.max(1, L.length); L.forEach((t, k) => g.fillText(t, 0, -h / 2 + th * 1.5 * (k + 0.5))); }
      g.setLineDash([4 * d, 3 * d]); g.strokeStyle = 'rgba(28,126,214,.7)'; g.lineWidth = 1.2 * d; g.strokeRect(-w / 2 - 3 * d, -h / 2 - 3 * d, w + 6 * d, h + 6 * d); g.restore();
    }
  }
  /** A photo's picture for its frame (the photo on the phone, made 96 px wide: the whole of it, as the plan prints it; the list's small copy is
   *  a square cut from it), read once and kept (120 at most, the least used lately go: never one this frame drew, so a screen of more photos
   *  than that shows the others as grey squares rather than reading them again and again); null until it is read. 3 read at a time. */
  function drwThumb(it) { return drwThumbPid(coverPid(it.p) || it.p.id); }
  /** (beta 7.12, Drawing edit) A picture of the photo store by its id (a point's photo, a photo note's), as drwThumb. */
  function drwThumbPid(pid) {
    const T = drwThumbs.get(pid);
    if (T) { T.f = drwFrameN; drwThumbs.delete(pid); drwThumbs.set(pid, T); return T.bm; } // (the latest used last: the oldest first out)
    if (drwThumbIn >= 3) return null;
    if (drwThumbs.size >= 120) { let k0 = null; for (const [k, x] of drwThumbs) if (x.f < drwFrameN && x.done) { k0 = k; break; } if (k0 == null) return null; const x = drwThumbs.get(k0); drwThumbs.delete(k0); if (x.bm) x.bm.close(); }
    const T1 = { bm: null, f: drwFrameN }; drwThumbs.set(pid, T1); drwThumbIn++;
    (async () => {
      try {
        const ph = await dbGet('photos', pid).catch(() => null), b = ph && (ph.clean || ph.thumb); if (!(b instanceof Blob) || !b.size || typeof createImageBitmap !== 'function') return;
        const bm = await createImageBitmap(b, { resizeWidth: 96, resizeQuality: 'medium' }).catch(() => null); if (!bm) return;
        if (drwThumbs.get(pid) !== T1) { bm.close(); return; } T1.bm = bm;
        if (!drwThumbQ) drwThumbQ = requestAnimationFrame(() => { drwThumbQ = 0; if (drw && !$('drawing').hidden) drawDrawing(); });
      } finally { drwThumbIn--; T1.done = true; }
    })();
    return null;
  }
  /** The photos' pictures let go (the Drawing closed). */
  function drwThumbsFree() { for (const x of drwThumbs.values()) if (x.bm) x.bm.close(); drwThumbs.clear(); for (const x of drwStamps.values()) if (x.bm) x.bm.close(); drwStamps.clear(); for (const x of drwBigs.values()) if (x.bm) x.bm.close(); drwBigs.clear(); drwBigQ = []; drwStampQ = []; drwStampLoc = null; } // ((beta 7.16, Fixes) and the stamped ones, their addresses (worked out again next time: a road pack added since))
  /* (beta 7.16, Fixes) The owner: "Stamp on the plan's photos: enabled but not shown on preview." The Drawing's plan preview shows each pole's photo as the export
     makes it for the plan: with the band the export burns into it (Export › Photos with their locations › Same stamp on the plan's photos: the geotag band with the
     fields chosen; else Plan style › Photos › Stamp on the photos: lat, long and the address), plain when neither is on. Drawn as the export draws it (photoCanvas,
     pdfJpeg's own drawing: 800 px on its long side, the band sized as it prints), then kept small (a bitmap 320 px across) per photo and per stamp (its settings,
     the point's place and record, the address), so a pan or a zoom draws it at once; made one at a time, only for the photos on the screen, the plain picture
     until it is made. The tick, the stamp's fields or Plan style's stamp changed: the photos stamped anew (another key); let go when the Drawing closes. */
  const drwStamps = new Map(); let DRW_STAMPS = 60, drwStampQ = [], drwStampBusy = false, drwStampLoc = null, drwStampN = 0; // (60 kept at most: 320 px on their long side, about 18 MB; how many made)
  /** The stamp the export burns into the plan's photos now: { geo: true, fields } (Same stamp on the plan's photos), { geo: false, pst, mm } (Plan style's), or null. */
  function drwStampNow() {
    if (geoOnPlan()) return { geo: true, fields: Array.isArray(S.exp.stampFields) ? S.exp.stampFields.slice() : null };
    const PLS = plStyle(), pst = PLS.photo && PLS.photo.stamp ? PLS.photo.stamp : 'off'; return pst === 'off' ? null : { geo: false, pst, mm: phTidyMm(PLS.photo.size) };
  }
  /** The addresses of the project's points with photos for Plan style's stamp, from the road packs on the phone (as planJob gets them; quietly), worked out once for
   *  where the points are; null while they are being worked out. */
  function drwStampAddr() {
    if (!drw) return null; const L = (drw.items || []).map((x) => x.p).filter((p) => p && coverPid(p) && Number.isFinite(+p.lat) && Number.isFinite(+p.lon)), sig = strHash(`${drw.project}|${L.map((p) => `${p.id}:${(+p.lat).toFixed(6)},${(+p.lon).toFixed(6)}`).join(';')}`);
    if (drwStampLoc && drwStampLoc.sig === sig && drwStampLoc.map) return drwStampLoc.map; if (drwStampLoc && drwStampLoc.busy === sig) return null;
    drwStampLoc = { sig: '', busy: sig, map: null };
    poleLocations(L, true, true).catch((e) => { LOG.warn('draw.stamp.addr', errInfo(e)); return new Map(); }).then((M) => { if (drwStampLoc && drwStampLoc.busy === sig) drwStampLoc = { sig, busy: '', map: M || new Map() }; if (drw && !$('drawing').hidden) drawDrawing(); });
    return null;
  }
  /* (beta 8.0, the owner, 31 Dec 2026, photo 6: "the stamp on the photo is blurred even though i zoom it to view the letters correctly. allow the user to view it right") The photos zoomed in on, made again as large as they stand on the screen, with their stamp written at that
     size: a few at a time (each some MB), the oldest let go; the small picture until it is there. */
  const drwBigs = new Map(), DRW_BIGS = () => (matchMedia('(pointer:coarse)').matches ? 3 : 6); let drwBigQ = [], drwBigBusy = false;
  function drwSharp(it, St, px, pid0) {
    if (!(px > 380)) return null; const q = it && it.p, pid = pid0 || (q && (coverPid(q) || q.id)), J = pid0 || !St ? null : drwStampJob(q, St); if (!pid || (!pid0 && St && Number.isFinite(+q.lat) && Number.isFinite(+q.lon) && !J)) return null; // (its address is still being worked out)
    const want = px > 900 ? 2048 : 1024, key = J ? J.key : `${pid}|N`, T = drwBigs.get(key); if (T) { T.f = drwFrameN; if (T.px >= want || !T.bm) return T.bm; }
    const Q = drwBigQ.find((x) => x.key === key); if (Q) { Q.f = drwFrameN; Q.px = Math.max(Q.px, want); } else drwBigQ.push({ key, pid, px: want, f: drwFrameN, band: J ? J.band : null, geo: J ? J.geo : null }); if (!drwBigBusy) setTimeout(drwBigPump, 160); return T ? T.bm : null;
  }
  async function drwBigPump() {
    drwBigQ = drwBigQ.filter((J) => J.f >= drwFrameN - 1); if (drwBigBusy || !drwBigQ.length || !drw || $('drawing').hidden) return; drwBigBusy = true; const J = drwBigQ.shift();
    try {
      const cv = await photoCanvas(J.pid, J.px, null, null, J.band, J.geo, !!(J.band || J.geo)); let bm = null; if (cv) { bm = await createImageBitmap(cv); cv.width = 0; cv.height = 0; } const was = drwBigs.get(J.key); if (was && was.bm) was.bm.close(); drwBigs.delete(J.key);
      while (drwBigs.size >= DRW_BIGS()) { const k0 = [...drwBigs].sort((a, b) => a[1].f - b[1].f)[0][0], x = drwBigs.get(k0); drwBigs.delete(k0); if (x.bm) x.bm.close(); }
      if (!drw || $('drawing').hidden) { if (bm) bm.close(); } else { drwBigs.set(J.key, { bm, px: J.px, f: J.f }); if (!drwThumbQ) drwThumbQ = requestAnimationFrame(() => { drwThumbQ = 0; if (drw && !$('drawing').hidden) drawDrawing(); }); }
    } catch (e) { LOG.warn('draw.sharp', errInfo(e)); drwBigs.set(J.key, { bm: null, px: J.px, f: J.f }); } finally { drwBigBusy = false; if (drwBigQ.length) setTimeout(drwBigPump, 60); }
  }
  /** What a point's stamped photo is made of now: { key, pid, band, geo }; null: no stamp, or its address is still being worked out. */
  function drwStampJob(q, St) {
    if (!q || !St || !Number.isFinite(+q.lat) || !Number.isFinite(+q.lon)) return null; const pid = coverPid(q) || q.id; let addr = ''; if (St.geo ? !St.fields || St.fields.includes('addr') : St.pst === 'addr') { const A = drwStampAddr(); if (!A) return null; addr = A.get(q.id) || ''; } // (the address, worked out quietly here: the geotag band's own lookup shows the busy screen)
    return { pid, key: St.geo ? `${pid}|G|${JSON.stringify(St.fields)}|${q.updated || ''}|${q.lat},${q.lon}|${S.zone}|${addr}` : `${pid}|P|${St.pst}|${St.mm}|${(+q.lat).toFixed(6)},${(+q.lon).toFixed(6)}|${addr}`, band: St.geo ? null : { lat: q.lat, lon: q.lon, addr, mm: St.mm }, geo: St.geo ? { p: q, fields: St.fields, addr } : null };
  }
  /** A point's photo stamped as the plan prints it (an ImageBitmap), or null: no stamp now, or not made yet (asked for: the plain picture until then). St: drwStampNow(). */
  function drwStampPic(it, St) {
    const q = it && it.p; if (St === undefined) St = drwStampNow(); const J1 = drwStampJob(q, St); if (!J1) return null; const { key, pid } = J1;
    const T = drwStamps.get(key); if (T) { T.f = drwFrameN; if (T.bm) { drwStamps.delete(key); drwStamps.set(key, T); } return T.bm; } // (the latest used last: the oldest first out)
    if (drwStamps.size >= DRW_STAMPS && ![...drwStamps.values()].some((x) => x.f < drwFrameN)) return null; // (as many on the screen as are kept: the others plain, none made and let go in turn)
    const J0 = drwStampQ.find((J) => J.key === key); if (J0) J0.f = drwFrameN;
    else { drwStampQ.push({ key, pid, f: drwFrameN, band: J1.band, geo: J1.geo }); if (drwStampQ.length > 200) drwStampQ.shift(); }
    if (!drwStampBusy) setTimeout(drwStampPump, 0); return null;
  }
  /** The stamped pictures asked for, made one at a time (the export's drawing, then small); the Drawing drawn again as each comes. */
  async function drwStampPump() {
    drwStampQ = drwStampQ.filter((J) => J.f >= drwFrameN - 1); // (asked for in the last frames only: one off the screen since is not made)
    if (drwStampBusy || !drwStampQ.length || !drw || $('drawing').hidden) return;
    if (drwStamps.size >= DRW_STAMPS && ![...drwStamps.values()].some((x) => x.f < drwFrameN)) { drwStampQ = []; return; } // (all those kept on the screen, as the last frame drew it whole: none made, the others plain; asked for mid-frame, before the kept ones drawn after them were seen, they were made, let go and asked for again, over and over)
    drwStampBusy = true; const J = drwStampQ.shift();
    try {
      let bm = null; const cv = await photoCanvas(J.pid, 800, null, null, J.band, J.geo); drwStampN++;
      if (cv) { const k = Math.min(1, 320 / Math.max(cv.width, cv.height)); bm = await createImageBitmap(cv, { resizeWidth: Math.max(1, Math.round(cv.width * k)), resizeHeight: Math.max(1, Math.round(cv.height * k)), resizeQuality: 'high' }); cv.width = 0; cv.height = 0; }
      while (bm && drwStamps.size >= DRW_STAMPS) { let k0 = null; for (const [k, x] of drwStamps) if (x.f < drwFrameN) { k0 = k; break; } if (k0 == null) { bm.close(); bm = null; break; } const x = drwStamps.get(k0); drwStamps.delete(k0); if (x.bm) x.bm.close(); } // (the oldest not on the screen now let go; all on it: this one not kept)
      if (bm) { drwStamps.set(J.key, { bm, f: J.f }); if (!drwThumbQ) drwThumbQ = requestAnimationFrame(() => { drwThumbQ = 0; if (drw && !$('drawing').hidden) drawDrawing(); }); } // (drawn again only for one kept: none kept, nothing new to show)
    } catch (e) { LOG.warn('draw.stamp', errInfo(e)); drwStamps.set(J.key, { bm: null, f: J.f }); } // (not made: the plain picture)
    finally { drwStampBusy = false; if (drwStampQ.length) setTimeout(drwStampPump, 30); }
  }
  /** No plan to preview (the Simple drawing, no template on the phone): the Drawing as before. */
  function drwPlanNone() { if (!drw) return; const had = !!drw.ph || drw.plWant; drw.ph = null; drw.phBusy = false; drw.plWant = false; drwPhForce = false; drwPlanUi(); if (had) { drwPhHint(); renderDrawLegend(); drawDrawing(); } }
  /** The preview made (or as made last time): shown. said: made again by Regenerate plan preview: said beside it, a moment. */
  /* (beta 7.22, parts) A project edited on the Drawing before 7.22: what it hid or styled on an element that is now apart from its texts (a handhole with its ID and
     lat / long, a site's details with its lat / long, a closure's bubble, a guy with its code…: report.movable par / was, the item each part was in) is carried over
     to those parts once, each part that has none of its own (its colour, bold, italic, text size, font; hidden), so the plan looks as it did. pmeta().parts = 1 once
     looked at (a project opened by 7.22 first: nothing to carry over), so an element styled since stays alone. */
  function drwPartsOnce() {
    const P = drw && drw.ph; if (!P || !Array.isArray(P.mv) || P.row !== rowIdx()) return; const proj = drw.project, m0 = pmeta(proj); if (m0.parts || !P.mv.some((x) => x.par)) return;
    const H = { ...(m0.mvHide || {}) }, St = { ...(m0.mvStyle || {}) }; let n = 0;
    for (const x of P.mv) { const src = x.was || x.par; if (!src) continue;
      if (m0.mvHide && m0.mvHide[src] && !H[x.id]) { H[x.id] = true; n++; }
      const s0 = m0.mvStyle && m0.mvStyle[src]; if (s0 && typeof s0 === 'object' && !St[x.id]) { const t = {}; for (const k of ['color', 'bold', 'italic', 'h', 'font', 'underline']) if (s0[k] != null) t[k] = s0[k]; if (Object.keys(t).length) { St[x.id] = t; n++; } } }
    const nm = { ...m0, parts: 1 }; if (n) { if (Object.keys(H).length) nm.mvHide = H; if (Object.keys(St).length) nm.mvStyle = St; }
    S.meta = S.meta || {}; S.meta[proj] = nm; persist(); if (n) { LOG.info('draw.parts.once', { n }); drwMvShowPins(); drwPhSoon(0, 'tools'); } // (only the Drawing's edits changed: the plan made again with them)
  }
  function drwPlanShow(said) {
    if (!drw) return; drwPartsOnce(); drwMvShowPins(); if (drw.mvSel && !(drw.ph && drw.ph.mvIdx && drw.ph.mvIdx.has(drw.mvSel))) drw.mvSel = null; drw.mvSels = drwSels(); drwPhHint(); drwPlanUi(); renderDrawLegend(); drwTbRender(); drawDrawing(); // ((beta 7.10, Drawing labels) each item where its pin puts it, until the plan made with it comes) ((beta 7.11, Drawing tools) the selection still on the plan, its toolbar)
    if (drw.selWant && drw.ph && drw.ph.mvIdx && drw.ph.mvIdx.has(drw.selWant) && !drw.add && !drwSels().length) { const w = drw.selWant; drw.selWant = null; drwMvTap(w); } // ((beta 7.12, Drawing edit) a note just added: selected once the plan has it)
    if (drw.plFail && drw.ph && drw.ph.plan && (drw.ph.made || 0) >= drw.plFail.at) { drw.plFail = null; const b = $('drawRegenT'); if (b.classList.contains('fail')) { b.classList.remove('fail'); b.textContent = ''; } } // ((beta 7.16, Fixes) a plan made after it: its failure said no more (the photos shown without the plan, or the one made before: still said))
    drwFontSay(); // ((beta 7.57, the template's fonts) fonts it does not carry: said once for the template)
    if (said && drw.ph && !drw.plFail) { const b = $('drawRegenT'); b.textContent = `Plan preview made (${Math.max(0.1, (drw.ph.took || drw.ph.ms) / 1000).toFixed(1)} s)`; clearTimeout(drw.plSayT); drw.plSayT = setTimeout(() => { if (b.textContent.startsWith('Plan preview made')) b.textContent = ''; }, 2600); }
  }
  let rkAgainOn = ''; // ((beta 7.14, Roads again) the project whose roads are being got again ('': none), roadsAgain)
  const housesOn = () => !!S.exp.dxfHouses && $('dxfRoads').checked; // ((beta 7.24, houses and reference) Plan style › Houses on the plan (with the roads: they are kept with them))
  /** (beta 7.16, Fixes) The plan preview could not be made (e: an Error or a reason; how: 'made' or 'drawn'): said plainly where Regenerate says what it does (a toast
   *  when Regenerate is not there), kept 20 s or until the next preview, and logged (draw.plan.fail). Never a silent stop. */
  function drwPlanFail(e, how) {
    const err = e instanceof Error ? e : new Error(String((e && e.message) || e || 'unknown')), why = String(err.message || 'unknown').replace(/\s+/g, ' ').trim().replace(/[.\s]+$/, '').slice(0, 220);
    LOG.warn('draw.plan.fail', { ...errInfo(err), how: how || 'made' }); if (!drw) return; drw.phBusy = false; drwPhForce = false; drw.plFail = { why, at: Date.now() }; drwPlanUi();
    const t = `The plan preview could not be ${how === 'drawn' ? 'drawn' : 'made'}: ${why}. Try Regenerate; if it fails again, export to see the reason.`, b = $('drawRegenT'), rg = $('drawRegen');
    if (!rg || rg.hidden || $('drawing').hidden) { toast(t, 9000); return; }
    b.textContent = t; b.classList.add('fail'); clearTimeout(drw.plSayT); drw.plSayT = setTimeout(() => { if (b.classList.contains('fail')) { b.textContent = ''; b.classList.remove('fail'); } }, 20000);
  }
  /** The Drawing's plan tools: Regenerate plan preview (busy while it is made), Sheet grid, the photos placed by hand. */
  function drwPlanUi() {
    if (!drw) return;
    const busy = !!drw.phBusy, pl = drwPlanOn(), rg = $('drawRegen'), loud = busy && (!!drw.phLoud || !(drw.ph && drw.ph.plan)); // ((beta 7.31, instant edits) loud: Regenerate asked for, or no plan shown yet; else made quietly behind the plan shown
    rg.hidden = !drw.plWant; rg.disabled = loud; rg.setAttribute('aria-busy', String(busy)); rg.classList.toggle('busy', busy);
    { const rd = $('drawRoads'), on = !!rkAgainOn; rd.hidden = rg.hidden || !$('dxfRoads').checked; rd.disabled = on; rd.setAttribute('aria-busy', String(on)); rg.classList.toggle('withrd', !rd.hidden); } // ((beta 7.14, Roads again) Get the roads again beside it, while the plan has roads (Plan style); not while they are being got)
    { const t = $('drawRegenT'); t.classList.toggle('quiet', busy && !loud); // ((beta 7.31, instant edits) behind the plan shown: a quiet "Updating…" beside Regenerate, nothing greyed, the plan shown kept and edited on
      if (loud) { t.textContent = drw.ph && drw.ph.plan ? 'Making the plan preview again…' : 'Making the plan preview…'; t.classList.remove('fail'); } else if (busy) { if (!t.classList.contains('fail')) t.textContent = 'Updating…'; } else if (/^(Making|Updating)/.test(t.textContent)) t.textContent = ''; } // ((beta 7.16, Fixes) a failure said: Making… in its place)
    $('drawGridRow').hidden = !pl; $('drawGrid').checked = S.drawGrid !== false;
    drwChgRender(pl); // ((beta 7.14, Changed by hand) in Edit: how many moved and changed by hand, its list (7.9–7.13's chip "placed by hand · Back to automatic": its Put all back))
    drwIcoRender(); // ((beta 7.10, Drawing labels) Undo, while there is a change to take back; (beta 7.12, Drawing edit) in the row of the Drawing's tools)
    drwAutoUi(); // ((beta 7.22, automatic) Automatic On / Off, and whether the values wait)
    drwNoPlanUi(); // ((beta 7.50, shares shown) no plan to show on this phone: why, and the way to get it)
  }
  /* (beta 7.50, shares shown) The owner (11 Dec, beta 7.49, with a project shared whole): "project edits on the drawing regarding elements position, orientation, color
     and etc is not shown if the user shared the project to its co worker ... it generally generates a new drawing forgetting all of the changes made by the
     other users." Found with that file on a second phone: every edit arrives and is kept (the places, turns, colours, what is hidden, the grid, the Plan
     style), and the plan made there is the sender's when that phone has the plan template. A phone with no plan template (or set to the Simple drawing)
     showed the simple drawing in its place without a word: none of the edits on it, as if they were lost. The Drawing now says so (how many edits are kept,
     that they show on the plan), fetches the admin's template by itself when the phone knows of one, and offers Get the template and Load file. */
  /** The project's Drawing edits kept on this phone (the items placed, turned, styled, hidden, the texts and photos added). */
  const DRW_ED = ['phPin', 'numPin', 'lblPin', 'cabPin', 'mvPin', 'mvStyle', 'mvKind', 'poleAt', 'mvText', 'mvHide', 'drwNotes', 'mvOrder']; // (what a person changed on the plan by hand: counted the same on the Drawing's notice and before a file is opened)
  const drwEditsIn = (m) => DRW_ED.reduce((t, k) => { const v = m && m[k]; return t + (Array.isArray(v) ? v.length : v && typeof v === 'object' ? Object.keys(v).length : 0); }, 0);
  const drwEditsN = (proj) => drwEditsIn(rhRealOf(proj) || pmeta(proj));
  /** Whether this phone can make the plan now (a plan template on it, or the admin's testing one). */
  const planTplHere = () => !!S.dxfSeed || !!tplTestFor('geo') || !!projTpl(S.project);
  function drwNoPlanUi() {
    const ln = $('drawNoPlan'); if (!ln) return; lkSoon(); const why = drw && !drw.plWant && !drw.phBusy ? drw.noPlan : null, n = why ? drwEditsN(drw.project) : 0;
    if (!why || (why === 'simple' && !n)) { ln.hidden = true; return; } // (the Simple drawing by choice and nothing edited on the plan: nothing to say)
    const ed = n ? ` This project’s ${n} Drawing edit${n === 1 ? '' : 's'} (places, turns, colours) ${n === 1 ? 'is' : 'are'} kept` : '', get = why === 'tpl' && !seedBusy && (!!seedId() || viaSheet());
    const t = why === 'simple' ? `The Simple drawing is on (Export › Plan drawing).${ed}: ${n === 1 ? 'it shows' : 'they show'} on the plan made on the template.`
      : seedBusy ? `Getting the plan template from your admin…${ed ? `${ed} and will show on the plan.` : ''}` : `No plan template on this ${DEV} yet: this is the simple drawing.${ed ? `${ed} and will show on the plan.` : ''}`;
    if (ln.querySelector('span').textContent !== t) ln.querySelector('span').textContent = t;
    ln.querySelector('[data-a="get"]').hidden = !get; ln.querySelector('[data-a="load"]').hidden = why !== 'tpl' || !!seedBusy; ln.hidden = false;
  }
  if ($('drawNoPlan')) $('drawNoPlan').addEventListener('click', (e) => { const b = e.target.closest('button[data-a]'); if (!b) return; // (a page of a version before this one has no such line: nothing to listen to)
    if (b.dataset.a === 'get') guard(async () => { await downloadSeed(false); }, 'Template not downloaded'); else { $('dxfTplFile').value = ''; $('dxfTplFile').click(); } });
  /** Everything changed by hand on a project's plan back where and as the plan puts it, one Undo step (what); the notes stay (the user's own), and what the Drawing
   *  changed in records ((beta 7.14, Changed by hand) All back to automatic, in the list of changes). */
  function drwAllBack(proj, what, log) {
    drwUndoPush(what);
    const m = { ...pmeta(proj) }; MV_KEYS.forEach((k) => { if (k !== 'drwNotes') delete m[k]; }); delete m.planGrid; delete m.mvTurn; /* ((beta 7.12, Drawing edit) the texts edited and the draw order too; the notes stay: the user's own) */ S.meta = S.meta || {}; S.meta[proj] = m; persist(); LOG.info('draw.photo.autoAll', log); // ((beta 7.10, Plan kept) and the grid kept: worked out again) ((beta 7.11, Drawing tools) and every item turned or styled, every pole moved)
    if (drw.ph) drw.ph = { ...drw.ph, sig: '', at: Object.fromEntries(Object.entries(drw.ph.at).map(([k, a]) => [k, a.how === 'by hand' ? { ...a, how: 'auto' } : a])) }; // (where they are until the plan's places come)
    drwMvShowPins(); if (drw.selPh) drwPhTap(drw.selPh); else if (drw.mvSel && drwSels().length <= 1) drwMvTap(drw.mvSel); else if (drwSels().length) { drwSelSay(); drwTbRender(); } drwPlanUi(); drawDrawing(); drwPhSoon(0);
  }
  $('drawRegen').addEventListener('click', () => { if (!drw || (drw.phBusy && drw.phLoud)) return; LOG.info('draw.plan.regen', { quiet: !!drw.phBusy }); clearTimeout(drwPhT); drwPhForce = true; drw.phBusy = true; drw.phLoud = true; drwPlanUi(); drwPhGo(true); }); // ((beta 7.31) during a quiet one too: made again now, said
  $('drawRoads').addEventListener('click', () => { if (drw && !rkAgainOn) guardRun(() => roadsAgain('drawing'), 'Roads not got again'); }); // ((beta 7.14, Roads again) asked first; the preview being made is made again after)
  $('drawGrid').addEventListener('change', () => { S.drawGrid = !!$('drawGrid').checked; persist(); LOG.info('draw.plan.grid', { on: S.drawGrid }); drwPlanUi(); drawDrawing(); });
  /* (beta 7.10, Drawing labels) Labels, numbers and pole details placed by hand on the Drawing (the owner: "I want the drawing to be the preview of pdf export plan
     that is editable and can be rearranged per user desires… for editing and polishing"). Over the plan shown (the template plan on the phone; not in
     Edit route nor while a pull-off's poles are tapped; Labels on), each item the plan's report.movable lists (a cable's label, a pole's number, a
     pole's details: Standard its label stack, Tidy its block with its number in it, the photo beside the block carried along) can be pressed and
     dragged (8 px; a second finger cancels it, as the photos'): its own lines, texts and pictures follow the finger (drwPlanLift: the rest of the plan
     stays as it is drawn), a dashed line to what it names. Let go: kept as a pin, pmeta().numPin / lblPin / cabPin (its middle from its point as the
     plan draws it, or from its span's middle; the details' and a cable label's angle), which the export's job carries (GeDxfTpl.build puts it there
     first: the rest keeps off it; an arrow or a thin line where it no longer touches what it names); the preview is made again, the item drawn where
     it was let go until it comes. A tap says what it is (Pole number 12, Pole details of CC-1012, Cable label RUN 1), placed by hand with Back to
     automatic. Placed by hand across a sheet's edge: outlined in orange, as a photo ((beta 7.10, Plan kept): on no sheet, its sheet is added). Undo (↶) takes back the last changes of where things are
     (a drag, Back to automatic, all back to automatic; the photos' too), one at a time, while the app is open. The chip puts everything placed by
     hand back (asked first). Kept on this phone, as the photos' pins (shareMeta leaves them out). */
  const PIN_KEYS = ['phPin', 'numPin', 'lblPin', 'cabPin'], PIN_OF = { number: 'numPin', details: 'lblPin', cable: 'cabPin', photo: 'phPin' }, drwUndoStack = []; // (the placements changed this session: the pins before each change, the last last)
