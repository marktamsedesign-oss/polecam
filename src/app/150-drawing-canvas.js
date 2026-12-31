  /** A tap on the plan (not in Edit route): what is under the finger, tapped again on the same spot the next one under it (a point, a photo, an item), selected
   *  (add: Shift, Ctrl or Select more: added or taken off); on nothing, as 7.10 (a cable, or nothing: the selection cleared). */
  function drwTapAt(e, add0) {
    if (e.pointerType !== 'mouse' && !add0) { const A = drw.phTap, id = drwPhUnder(e), t = Date.now(); drw.phTap = id ? { id, t, x: e.clientX, y: e.clientY } : null; if (id && A && A.id === id && t - A.t < DBL_MS && Math.hypot(A.x - e.clientX, A.y - e.clientY) < 16) { drw.phTap = null; if (drwDblPhoto(e)) return; } } // ((beta 7.70) a photo double-tapped, in View or Edit: opened)
    if (!drwEditing()) { drwTapView(e); return; } // ((beta 7.14, View / Edit) View: nothing of the plan selected)
    if (drwAimOn()) { const m = mvById(drw.aim), f = drwEN(e); drw.aim = null; drw.tapLast = null; drwTipSet(m, null, f); drwSelSay(); drwTbRender(); return; } // ((beta 7.86) Point arrow)
    // ((beta 7.12, Drawing edit) a finger's second tap on the same spot within DBL_MS, on the one item the first selected, an item with texts: its text editor (a double-tap);
    // the taps kept, for a mouse's double-click (dblclick: the item the first click selected))
    const now = Date.now(), PT = drw.tapLast, many = !!add0 || !!drw.tbMore;
    if (!many && PT && e.pointerType !== 'mouse' && now - PT.t < DBL_MS && Math.hypot(PT.x - e.clientX, PT.y - e.clientY) < 16 && (drwDblText(PT) || drwDblSel(PT))) { drw.tapLast = null; return; } // ((stage 40, item 155) without texts: kept selected)
    const S0 = drwSels(); drwTapAt0(e, add0); if (!drw) return; const S2 = drwSels();
    drw.tapPrev = PT; drw.tapLast = { t: now, x: e.clientX, y: e.clientY, id: S2.length === 1 ? S2[0] : null, before: S0.length === 1 ? S0[0] : null, cyc: !!drw.tapCyc }; // (cyc: this tap went on to the next item under it)
  }
  /** (beta 7.12, Drawing edit) A double-tap or a double-click whose first tap was A: the item it is on (the one A selected; A went on from the one selected to the next
   *  under it: that one), selected again if the second went on, and its text editor opened when it has texts. True when opened. */
  function drwDblText(A) {
    const id = A && (A.cyc && A.before ? A.before : A.id), m = id ? mvById(id) : null; if (!m || !canText(m)) return false;
    if (!(drwSels().length === 1 && drwSels()[0] === id)) drwMvTap(id); drwTxtEdit(m); return true;
  }
  /** (stage 40, item 155) The owner: "selecting by double click": a double-click or double-tap whose first tap was A, on an item without texts: that item selected
   *  (the second tap, which went on to the next one under it, taken back), as one tap selects it; true when it did. */
  function drwDblSel(A) {
    const id = A && (A.cyc && A.before ? A.before : A.id), m = id ? mvById(id) : null; if (!m) return false;
    if (!(drwSels().length === 1 && drwSels()[0] === id)) drwMvTap(id); if (drw) drw.tapC = null; return true;
  }
  function drwTapAt0(e, add0) {
    const add = !!add0 || !!drw.tbMore, C = drwCands(e), key = C.map((c) => c.id || c.photo || c.pt).join(','), T = drw.tapC;
    let k = 0; drw.tapCyc = false; if (!add && T && C.length > 1 && T.key === key && Math.hypot(T.x - e.clientX, T.y - e.clientY) < 8) { k = (T.k + 1) % C.length; drw.tapCyc = true; } // ((beta 7.12, Drawing edit) tapCyc: went on to the next, for a double-tap)
    drw.tapC = C.length ? { x: e.clientX, y: e.clientY, key, k } : null; const c = C[k];
    if (c && c.pt) { drwPtTap(c.pt, c.id, add); return; }
    if (c && c.photo) { drwPhTap(c.photo, add ? 'add' : ''); return; }
    if (c && c.id) { drwMvTap(c.id, add ? 'add' : ''); return; }
    drwTapNone(e, add);
  }
  function sizeDrawing() { const cv = $('drawCanvas'), r = $('drawWrap').getBoundingClientRect(), d = window.devicePixelRatio || 1; cv.width = Math.max(1, Math.round(r.width * d)); cv.height = Math.max(1, Math.round(r.height * d)); }
  if ('ResizeObserver' in window) { let rq = 0; new ResizeObserver(() => { cancelAnimationFrame(rq); rq = requestAnimationFrame(() => { if (drw && drw.view && !$('drawing').hidden) { sizeDrawing(); drawDrawing(); } }); }).observe($('drawWrap')); } // v2.42.28
  function fitDrawing() {
    if (!drw) return;
    const xs = drw.items.map((i) => i.xy[0]), ys = drw.items.map((i) => i.xy[1]), cv = $('drawCanvas');
    const minx = Math.min(...xs), maxx = Math.max(...xs), miny = Math.min(...ys), maxy = Math.max(...ys);
    const w = Math.max(20, maxx - minx), h = Math.max(20, maxy - miny), sc = Math.min(cv.width / (w * 1.25), cv.height / (h * 1.25));
    drw.view = { cx: (minx + maxx) / 2, cy: (miny + maxy) / 2, sc };
  }
  const drwPx = (xy) => { const v = drw.view, cv = $('drawCanvas'); return [cv.width / 2 + (xy[0] - v.cx) * v.sc, cv.height / 2 - (xy[1] - v.cy) * v.sc]; };
  /** The small tags under a pole: what the plan draws on it (a double check). */
  function poleTags(it) {
    const p = it.p, b = p.boq || {}, out = [], nGuy = String(b.guy || '').split(' + ').filter(Boolean).length;
    const naps = drw.items.filter((x) => x.on === it), napPin = naps.find((x) => x.el === 'NAP'), clPin = naps.find((x) => x.el === 'Closure');
    if (b.arm) out.push(['ARM', '#7048e8']);
    if (p.nap || p.napId || napPin) { const nt = (p.nap || p.napId ? b.napType : ((napPin && napPin.p.boq) || {}).napType) || ''; out.push([/lcp/i.test(nt) ? 'LCP' : /dummy/i.test(nt) ? 'DN' : 'NAP', '#f08c00']); }
    if (p.nap2 || p.nap2Id) { const nt = b.nap2Type || ''; out.push([/lcp/i.test(nt) ? 'LCP' : /dummy/i.test(nt) ? 'DN' : 'NAP', '#f08c00']); } // v2.42: its second box
    const fL = drw && drw.LA && drw.LA.fib && drw.LA.fib.list.get(p.id); // v2.42.20: a loop for each fiber there (×2…)
    if (fL) out.push([`LOOP${fL.every((e) => e.why === 'auto') ? '*' : ''}${fL.length > 1 ? `×${fL.length}` : ''}`, '#e03131']);
    else if (p.mloop || loopYes(b) || loopOwnOf(p) || napPin || clPin) out.push(['LOOP', '#e03131']); else if (drw && drw.LA && drw.LA.has(p.id)) out.push(['LOOP*', '#e03131']); // v2.42.16: * added by the app
    if (p.closure || p.closureId || clPin) out.push(['CL', '#c2255c']);
    if (nGuy) out.push([nGuy > 1 ? `G${nGuy}` : 'G', '#1971c2']);
    if (groundYes(b)) out.push(['GR', '#2b8a3e']); else if (drw && drw.GA && drw.GA.has(p.id)) out.push(['GR*', '#2b8a3e']); // ((stage 36, item 135) * added by the app)
    if (b.riser || riserAuto(p)) out.push(['R', '#495057']); // (2.44.7: or UG meets aerial here)
    if (hasTelcoArm(p)) out.push([armOnPole(p)[1], '#0c8599']); // v2.42.1 (beta 6.3: EA an extension arm, AA a 10-pin alley arm)
    return out;
  }
  /** (stage 37, item 142) The tags under a point: a pole's (poleTags); a handhole's, manhole's or service box's closure (boxClo): CL, as the plan draws it beside the box. */
  const itemTags = (it) => (it.el === 'Pole' ? poleTags(it) : boxClo(it.p) ? [['CL', '#c2255c']] : []);
  /* ---- (beta 7.80) the Drawing zoomed and moved: about the point under the pointer or between the fingers, in every mode; one drawing a frame, and where the plan takes long to draw (a phone, a large plan), the picture
     as it was, scaled, until the fingers rest ---- */
  const drwWorldAt = (x, y) => { const cv = $('drawCanvas'), r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1, v = drw.view; return [v.cx + ((x - r.left) * d - cv.width / 2) / v.sc, v.cy - ((y - r.top) * d - cv.height / 2) / v.sc]; };
  /** The Drawing at scale sc, what is at (x, y) of the page staying there (w: the place that shall be there). */
  function drwZoomAt(sc, x, y, w) { const cv = $('drawCanvas'), r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1, W = w || drwWorldAt(x, y), s = Math.max(0.01, Math.min(500 * d, sc)); drwQuickKeep(); drw.view.sc = s; drw.view.cx = W[0] - ((x - r.left) * d - cv.width / 2) / s; drw.view.cy = W[1] + ((y - r.top) * d - cv.height / 2) / s; }
  let drwMs = 0, drwQ = null, drwQOn = false, drwQT = 0; // (drwMs: how long the last whole drawing took; drwQ: the picture kept, and its view)
  function drwQuickKeep() {
    if (drwMs < 14 || !drw || !drw.view) return; const cv = $('drawCanvas'), v = drw.view, k = drwQ ? v.sc / drwQ.v.sc : 1; if (drwQ && k < 3 && k > 0.4) return; if (drwQ) drawDrawing(); /* (far from it by now: drawn once, and kept anew) */
    const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; c.getContext('2d').drawImage(cv, 0, 0); drwQ = { c, v: { ...drw.view } };
  }
  function drwQuickPaint() {
    drwQOn = false; if (!drw || !drw.view) return; if (!drwQ) { drawDrawing(); return; } const cv = $('drawCanvas'), g = cv.getContext('2d'), v = drw.view, q = drwQ, k = v.sc / q.v.sc; $('drawTb').style.visibility = $('drawTbHl').style.visibility = 'hidden';
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.setLineDash([]); g.fillStyle = drwDark() ? '#1b1f27' : '#fbfbf8'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(q.c, cv.width / 2 + (q.v.cx - v.cx) * v.sc - cv.width / 2 * k, cv.height / 2 - (q.v.cy - v.cy) * v.sc - cv.height / 2 * k, cv.width * k, cv.height * k);
  }
  function drwQuick() { clearTimeout(drwQT); drwQT = setTimeout(drwQuickEnd, 260); if (drwQOn) return; drwQOn = true; requestAnimationFrame(drwQuickPaint); }
  function drwQuickEnd() { clearTimeout(drwQT); if (!drwQ) return; drwQ = null; $('drawTb').style.visibility = $('drawTbHl').style.visibility = ''; if (drw && drw.view) drawDrawing(); }
  function drawDrawing() { const t = performance.now(); drawDrawing0(); const ms = performance.now() - t; drwMs = ms > drwMs ? ms : drwMs * 0.7 + ms * 0.3; }
  function drawDrawing0() {
    if (!drw || !drw.view) return;
    { const sg = `${!!drw.plWant}|${drwEd}|${drwPlanOn()}|${drw.labels}|${drw.add ? drw.add.kind : ''}|${drw.icoPop || ''}|${drwUndoStack.length}|${drwRedoStack.length}|${!!drw.tbMore}|${(drw.mvSels || []).length}|${drw.mode}`; if (sg !== drw.icoSig) { drw.icoSig = sg; drwIcoRender(); } } // ((beta 7.12, Drawing edit) the row of tools as the Drawing is now: Edit route, Labels, adding, Undo)
    drw.phHit = []; drw.rkDrawn = 0; // (beta 7.8, Drawing photos) the photo frames drawn, for a finger ((beta 7.11, Drawing tools) drwCands) ((stage 35, item 123) the roads drawn under it, drwRoadsPaint)
    if (drwEd) drw.selRun = fibAdd != null ? fibAdd : fibSel; // beta 6.7: Edit route: the cable in the bar (or lit) lit as on the map
    const cv = $('drawCanvas'), g = cv.getContext('2d'), d = window.devicePixelRatio || 1, v = drw.view;
    g.fillStyle = '#fbfbf8'; g.fillRect(0, 0, cv.width, cv.height);
    if (drwDark() && drwBase() === 'off' && drwPlanOn()) drwPaper(g, d); // ((beta 7.16, Theme) Dark: the plan a white sheet on a dark surround)
    if (drwBase() !== 'off') { drawUnderlay(g); underlaySoon(); } // v2.36: the map under the drawing
    if (drwPlanOn()) { drwPlanDraw(g, d, cv, v); lkPaintDrw(g, d); arPaintDrw(g, d); /* (beta 7.77) the link highlighted; an area being drawn */ drwPulsePaint(g, d); return; } // (beta 7.9, Drawing preview) the plan as its PDF prints it ((stage 40, item 156) what Show found, pulsing over it)
    if (!$('drawTb').hidden) { $('drawTb').hidden = true; $('drawTbPal').hidden = true; $('drawTbHl').hidden = true; $('drawWrap').classList.remove('tbtop'); } // ((beta 7.11, Drawing tools) the Drawing as before (Edit route, a pull-off's poles, no plan): no toolbar)
    // grid every 10 / 50 / 100 m, by zoom
    const step = [5, 10, 20, 50, 100, 200, 500, 1000].find((m) => m * v.sc > 60 * d) || 1000;
    g.strokeStyle = 'rgba(28,63,148,0.08)'; g.lineWidth = 1;
    const x0 = v.cx - cv.width / 2 / v.sc, y0 = v.cy - cv.height / 2 / v.sc;
    for (let x = Math.floor(x0 / step) * step; x < x0 + cv.width / v.sc; x += step) { const px = drwPx([x, 0])[0]; g.beginPath(); g.moveTo(px, 0); g.lineTo(px, cv.height); g.stroke(); }
    for (let y = Math.floor(y0 / step) * step; y < y0 + cv.height / v.sc; y += step) { const py = drwPx([0, y])[1]; g.beginPath(); g.moveTo(0, py); g.lineTo(cv.width, py); g.stroke(); }
    drwRoadsPaint(g, d, cv, v); // ((stage 35, item 123) the roads kept with its plan, under everything: the plan not there yet, Edit route)
    g.lineJoin = 'round'; g.lineCap = 'round';
    drw.ref.forEach((l) => { g.strokeStyle = 'rgba(112,72,232,0.45)'; g.lineWidth = 2 * d; g.setLineDash([6 * d, 5 * d]); g.beginPath(); l.forEach((xy, i) => { const [px, py] = drwPx(xy); if (i) g.lineTo(px, py); else g.moveTo(px, py); }); g.stroke(); });
    g.setLineDash([]);
    const fs = 11 * d; g.font = `600 ${fs}px ui-monospace, monospace`;
    // v2.42.24: the blocks on the cable (a dummy NAP, a closure) in pixels: at least their plan size, never smaller than a finger's tap
    const BK = new Map(), occ = occGrid(cv.width, cv.height, 64 * d), u2 = (p, q) => { const x = q[0] - p[0], y = q[1] - p[1], l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
    (drw.blocks || new Map()).forEach((bk, id) => { const c = drwPx(bk.xy);
      if (bk.kind === 'dn') { const hl = Math.max(5.2 * v.sc, 15 * d), hw = Math.max(2.3 * v.sc, 7 * d), ax = [bk.ax[0], -bk.ax[1]]; BK.set(id, { ...bk, c, hl, hw, ax, r: hw, e1: [c[0] - ax[0] * hl, c[1] - ax[1] * hl], e2: [c[0] + ax[0] * hl, c[1] + ax[1] * hl] }); }
      else { const R = Math.max(4.35 * v.sc, 10 * d); BK.set(id, { ...bk, c, R, r: R }); } });
    const endAt = (id, P, toward) => { const bk = BK.get(String(id)); if (!bk) return P; // where a cable meets a block at its pole (the DN: its nearer end; the closure: its side, from the cable's own direction)
      if (bk.kind === 'dn') return Math.hypot(bk.e1[0] - toward[0], bk.e1[1] - toward[1]) <= Math.hypot(bk.e2[0] - toward[0], bk.e2[1] - toward[1]) ? bk.e1 : bk.e2;
      const u = u2(bk.c, toward); return [bk.c[0] + u[0] * bk.R * 0.45, bk.c[1] + u[1] * bk.R * 0.45]; };
    const fitIn = (id, N) => { const bk = BK.get(String(id)), lim = bk.kind === 'dn' ? 0.75 * bk.hw : 0.5 * bk.R, l = Math.hypot(N[0], N[1]); return l > lim ? [N[0] * lim / l, N[1] * lim / l] : N; }; // (the lanes side by side within it)
    drw.jnMsg = []; (drw.jns || []).forEach(({ it, att }) => { const c = drwPx(it.xy); att.forEach((q) => { const e = drwPx(q.xy); g.strokeStyle = '#e03131'; g.lineWidth = 1.3 * d; g.setLineDash([]); g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(e[0], e[1]); g.stroke(); occ.add(segObb(c, e, 3 * d), 'cable', `m${it.p.id}`); drw.jnMsg.push({ id: String(it.p.id), pole: String(q.p.id), a: c, b: e }); }); }); // (beta 7.1: each arm straight to its pole's centre as drawn here; drw.jnMsg, for a check) // beta 6.9: each extended messenger, a thin continuous line from the pull-off or cross-over to its pole (under the cables)
    const GAP = 5 * d, laneAt = new Map(); drw.hitL = []; // (each span's lanes: the offset of each fiber's line from the span's line, for the labels)
    (drw.fibs || []).forEach((f) => { // v2.42.23: each fiber one line in its lane, mitred at the corners (v2.42.24: as wide as its size; meeting the blocks' sides)
      const ids = f.ids || [], Q = f.pts.map(drwPx), m = Q.length - 1;
      const N = f.st.map((st) => { if (!st || st.n < 2) return [0, 0]; const [ax, ay] = drwPx(st.a), [bx, by] = drwPx(st.b), Ln = Math.hypot(bx - ax, by - ay) || 1, o = st.z ? st.k * GAP : (st.k - (st.n - 1) / 2) * GAP; return [(by - ay) / Ln * o, -(bx - ax) / Ln * o]; });
      const S0 = [], S1 = []; for (let j = 0; j < m; j++) { S0.push(endAt(ids[j], Q[j], Q[j + 1])); S1.push(endAt(ids[j + 1], Q[j + 1], Q[j])); }
      const D = S0.map((p, j) => u2(p, S1[j])), Ls = S0.map((p, j) => Math.hypot(S1[j][0] - p[0], S1[j][1] - p[1])), Lt = Ls.map((L) => Math.min(3.2 * GAP, L / 3));
      const at = (j, t) => [S0[j][0] + D[j][0] * t + N[j][0], S0[j][1] + D[j][1] * t + N[j][1]];
      const lines = []; let cur = [], u0 = 0; // (u0: how far along its current span's lane the line is)
      for (let i = 0; i <= m; i++) {
        if (BK.has(String(ids[i]))) { // a block on the cable: the lane meets its side, drawn in to fit it, and moves out to its lane
          if (i > 0) { const w = fitIn(ids[i], N[i - 1]); if (Math.hypot(w[0] - N[i - 1][0], w[1] - N[i - 1][1]) > 0.5) cur.push(at(i - 1, Math.max(0, Ls[i - 1] - Lt[i - 1]))); cur.push([S1[i - 1][0] + w[0], S1[i - 1][1] + w[1]]); lines.push(cur); cur = []; }
          if (i < m) { const w = fitIn(ids[i], N[i]); cur = [[S0[i][0] + w[0], S0[i][1] + w[1]]]; u0 = 0; if (Math.hypot(w[0] - N[i][0], w[1] - N[i][1]) > 0.5) { cur.push(at(i, Lt[i])); u0 = Lt[i]; } }
          continue; }
        if (i === 0) { cur.push(at(0, 0)); continue; }
        if (i === m) { cur.push(at(m - 1, Ls[m - 1])); continue; }
        const J = laneJoin(Q[i], at(i - 1, 0), D[i - 1], Ls[i - 1], at(i, 0), D[i], Ls[i], u0, GAP); // beta 6.8: a turn: mitred, a sharp one cut off (no more a lane swinging across the others)
        if (J) { cur.push(...J.pts); u0 = J.u; continue; }
        if (Math.hypot(N[i - 1][0] - N[i][0], N[i - 1][1] - N[i][1]) < 0.5) { cur.push(at(i, 0)); u0 = 0; } else { cur.push(at(i - 1, Math.max(0, Ls[i - 1] - Lt[i - 1])), at(i, Lt[i])); u0 = Lt[i]; }
      }
      if (cur.length > 1) lines.push(cur);
      const lw = drwLw(f.ex ? lwOfCores(f.cores) : lwOfCab(f.cab), d); drw.hitL.push({ n: f.n, lines });
      if (drw.selRun === f.n) { g.strokeStyle = 'rgba(250,176,5,.55)'; g.lineWidth = lw + 12 * d; g.lineJoin = 'round'; g.lineCap = 'round'; g.setLineDash([]); lines.forEach((L) => { if (L.length < 2) return; g.beginPath(); L.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); }); g.lineCap = 'butt'; } // v2.42.26: the run tapped, lit all along
      g.strokeStyle = f.ex ? '#4dabf7' : '#1c3f94'; g.lineWidth = lw; g.lineJoin = 'miter'; g.miterLimit = 6; g.setLineDash(f.cab && !((C.CABLES[f.cab] || {}).method === 'UG') ? [7 * d, 4 * d] : []); /* 2.44.7: UG by its placement (the conventional UG too) */
      lines.forEach((L) => { if (L.length < 2) return; g.beginPath(); L.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); for (let k = 1; k < L.length; k++) occ.add(segObb(L[k - 1], L[k], lw + 2 * d), 'cable', f.n); });
      g.setLineDash([]); g.lineJoin = 'round';
      for (let j = 0; j < m; j++) { const key = spanKey(ids[j], ids[j + 1]); if (!laneAt.has(key)) laneAt.set(key, []); laneAt.get(key).push({ N: N[j], f }); }
    });
    drw.spans.forEach(({ sp, a, b }) => { // the CABLE_ROUTE layer; aerial broken, underground solid (v2.42.24: as wide as its size; its labels and length below)
      const P0 = drwPx(a), P1 = drwPx(b), ug = (C.CABLES[sp.cable] || {}).method === 'UG', [ax, ay] = endAt(sp.ia, P0, P1), [bx, by] = endAt(sp.ib, P1, P0);
      const ln = sp.lanes && sp.lanes.length ? sp.lanes : null, fD = !!ln && (drw.fibs || []).length > 0, onF = fD && ln.some((f) => !f.ex); // (v2.42.23: its fibers drawn above; with only existing ones, its own cable too)
      if (!onF) { const lw = sp.long ? 2.2 * d : drwLw(lwOfCab(sp.cable), d); g.strokeStyle = sp.long ? '#c92a2a' : '#1c3f94'; g.lineWidth = lw; g.setLineDash(sp.cable && !ug ? [7 * d, 4 * d] : []); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); g.setLineDash([]); occ.add(segObb([ax, ay], [bx, by], lw + 2 * d), 'cable', `s${sp.ia}|${sp.ib}`); }
      else if (sp.long) { g.strokeStyle = 'rgba(201,42,42,.35)'; g.lineWidth = (6 + 5 * (ln.length - 1)) * d; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); } // a span over the maximum: red under its fibers
      if (!fD && !ln) (sp.runs || []).slice(1).forEach((k, i) => { // v2.42.18: the span's other runs, parallel to run 1
        const Ln = Math.hypot(bx - ax, by - ay) || 1, nx = (by - ay) / Ln, ny = -(bx - ax) / Ln, o = GAP * (i + 1), lw = drwLw(lwOfCab(k), d);
        g.strokeStyle = '#1c3f94'; g.lineWidth = lw; g.setLineDash(k && !((C.CABLES[k] || {}).method === 'UG') ? [7 * d, 4 * d] : []); g.beginPath(); g.moveTo(ax + nx * o, ay + ny * o); g.lineTo(bx + nx * o, by + ny * o); g.stroke(); g.setLineDash([]); occ.add(segObb([ax + nx * o, ay + ny * o], [bx + nx * o, by + ny * o], lw + 2 * d), 'cable', `s${sp.ia}|${sp.ib}`);
      });
    });
    (drw.exHops || []).forEach(({ a, b }) => { if ((drw.fibs || []).length) return; const [ax, ay] = drwPx(a), [bx, by] = drwPx(b); g.strokeStyle = '#4dabf7'; g.lineWidth = 1.8 * d; g.setLineDash([7 * d, 4 * d]); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); g.setLineDash([]); }); // v2.42.20: an existing cable (v2.42.23: its fiber's line above)
    // v2.42.24: the dummy NAP (the template's green rounded box, DN) and the closure (the P-Joint pentagon) on the cable at their pole
    const rrect = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.arcTo(x + w, y, x + w, y + r, r); g.lineTo(x + w, y + h - r); g.arcTo(x + w, y + h, x + w - r, y + h, r); g.lineTo(x + r, y + h); g.arcTo(x, y + h, x, y + h - r, r); g.lineTo(x, y + r); g.arcTo(x, y, x + r, y, r); g.closePath(); };
    const pent = (c, R) => { g.beginPath(); for (let i = 0; i < 5; i++) { const t = (-90 + i * 72) * Math.PI / 180; g[i ? 'lineTo' : 'moveTo'](c[0] + R * Math.cos(t), c[1] + R * Math.sin(t)); } g.closePath(); };
    BK.forEach((bk, id) => {
      const sel = String(drw.sel) === id;
      if (bk.kind === 'dn') { const ang = Math.atan2(bk.ax[1], bk.ax[0]); g.save(); g.translate(bk.c[0], bk.c[1]); g.rotate(ang);
        if (sel) { g.strokeStyle = 'rgba(255,212,59,.95)'; g.lineWidth = 5 * d; rrect(-bk.hl, -bk.hw, bk.hl * 2, bk.hw * 2, bk.hw * 0.5); g.stroke(); }
        if (sel && drw.found === id) { g.strokeStyle = 'rgba(250,120,5,.9)'; g.lineWidth = 3 * d; g.setLineDash([7 * d, 5 * d]); g.beginPath(); g.arc(0, 0, bk.hl + 20 * d, 0, 2 * Math.PI); g.stroke(); g.setLineDash([]); } // (stage 30, item 80)
        g.fillStyle = '#ffffff'; g.strokeStyle = '#14b81e'; g.lineWidth = 1.6 * d; rrect(-bk.hl, -bk.hw, bk.hl * 2, bk.hw * 2, bk.hw * 0.5); g.fill(); g.stroke();
        g.lineWidth = 1.1 * d; rrect(-bk.hl + bk.hw * 0.2, -bk.hw * 0.8, bk.hl * 2 - bk.hw * 0.4, bk.hw * 1.6, bk.hw * 0.4); g.stroke();
        let ra = ang; if (ra > Math.PI / 2) ra -= Math.PI; if (ra < -Math.PI / 2) ra += Math.PI; g.rotate(ra - ang); // (its text upright)
        g.fillStyle = '#14b81e'; g.font = `700 ${bk.hw * 1.3}px Arial, Helvetica, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('DN', 0, 0.5 * d); g.restore();
        occ.add(obb(bk.c[0], bk.c[1], bk.hl * 2, bk.hw * 2, ang), 'sym');
      } else {
        if (sel) { g.strokeStyle = 'rgba(255,212,59,.95)'; g.lineWidth = 5 * d; pent(bk.c, bk.R); g.stroke(); }
        if (sel && drw.found === id) { g.strokeStyle = 'rgba(250,120,5,.9)'; g.lineWidth = 3 * d; g.setLineDash([7 * d, 5 * d]); g.beginPath(); g.arc(bk.c[0], bk.c[1], bk.R + 22 * d, 0, 2 * Math.PI); g.stroke(); g.setLineDash([]); } // (stage 30, item 80) found by Show: ringed large
        pent(bk.c, bk.R); if (bk.old) { g.fillStyle = '#ffffff'; g.fill(); g.strokeStyle = '#1c7ed6'; g.lineWidth = 1.6 * d; g.stroke(); } else { g.fillStyle = '#ff0000'; g.fill(); g.strokeStyle = '#ff0000'; g.lineWidth = 1 * d; g.stroke(); }
        occ.add(obb(bk.c[0], bk.c[1], bk.R * 2, bk.R * 2, 0), 'sym');
      }
    });
    g.font = `600 ${fs}px ui-monospace, monospace`;
    // a NAP or closure pin: a dotted line to the pole it stands on
    drw.items.forEach((it) => { if (!it.on) return; const [ax, ay] = drwPx(it.xy), [bx, by] = drwPx(it.on.xy); g.strokeStyle = 'rgba(240,140,0,0.9)'; g.lineWidth = 1.6 * d; g.setLineDash([2 * d, 3 * d]); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); g.setLineDash([]); });
    const PHR = drw.ph && drw.ph.row === rowIdx() ? drw.ph.at : null; // (beta 7.8, Drawing photos) where the plan puts the photos of the drawing shown (the preview), else null: as before
    const placed = [], near = v.sc >= 1.4 * d, ct = S.exp.dxfClampType !== false, mode = curRow().mode, NS = plStyle().num, rtaC = rtaCats(NS.rta, drw.items.map((it) => it.p)); /* (beta 6.6) */ // (v2.42.14: the drawing shown)
    const roomy = v.sc * 30 >= 26 * d; // the numbers / photos once the poles are far enough apart on screen (zoom in to see them)
    const phK = phTidyMm(plStyle().photo.size) * 1.1 / 18; // (Drawing style › Photos: the photos' size, 1 at 18 m; beta 6.7: as the plan prints it, 1:1100)
    const nCol = ACI_INK[NS.color] || '#d9a400', bCol = ACI_INK[NS.bcolor] || nCol;
    const free = (bx) => !placed.some((q) => bx[0] < q[0] + q[2] && bx[0] + bx[2] > q[0] && bx[1] < q[1] + q[3] && bx[1] + bx[3] > q[1]);
    drw.items.forEach((it) => {
      const { p, xy, el } = it, [px, py] = drwPx(xy), bk = el === 'Pole' ? BK.get(String(p.id)) : null, r = bk ? bk.r + 2 * d : (el === 'Pole' ? 5 : 6) * d, prop = p.status === 'Proposed' || p.status === 'New'; // (v2.42.24: a DN or closure stands for its pole)
      if (!bk) { g.lineWidth = 1.8 * d; g.strokeStyle = pinCol(p) || (prop ? '#e03131' : '#1b1b1b'); g.fillStyle = drw.sel === p.id ? '#ffd43b' : '#ffffff';
      g.beginPath();
      if (JN[el]) { g.strokeStyle = pinCol(p) || '#e03131'; g.lineWidth = 2.4 * d; if (el === 'Pull-off') g.rect(px - r * 0.85, py - r * 0.85, r * 1.7, r * 1.7); else g.arc(px, py, r * 0.95, 0, Math.PI * 2); } // beta 6.9: a pull-off a small square, a cross-over a small circle (proposed: red)
      else if (el === 'Pole') g.arc(px, py, r, 0, Math.PI * 2); else if (el === 'Handhole' || el === 'Manhole' || el === 'Service box' || el === 'ODC' || el === 'ODF') g.rect(px - r, py - r, r * 2, r * 2); else { g.moveTo(px, py - r * 1.2); g.lineTo(px + r, py + r * 0.8); g.lineTo(px - r, py + r * 0.8); g.closePath(); }
      g.fill(); g.stroke();
      if (el !== 'Pole' && !JN[el]) { g.fillStyle = pinCol(p) || SV_COLORS[el] || '#495057'; g.beginPath(); g.arc(px, py, r * 0.35, 0, Math.PI * 2); g.fill(); } }
      placed.push(bk && bk.kind === 'dn' ? [px - Math.abs(bk.ax[0]) * bk.hl - Math.abs(bk.ax[1]) * bk.hw, py - Math.abs(bk.ax[1]) * bk.hl - Math.abs(bk.ax[0]) * bk.hw, 2 * (Math.abs(bk.ax[0]) * bk.hl + Math.abs(bk.ax[1]) * bk.hw), 2 * (Math.abs(bk.ax[1]) * bk.hl + Math.abs(bk.ax[0]) * bk.hw)] : [px - r, py - r, r * 2, r * 2]);
      // its photo or number on the plan (as the DXF will have it)
      const n = roomy ? drw.seq.get(String(p.id)) : 0, PA = roomy && PHR ? PHR[String(p.id)] || null : null, onPl = !!PHR; // (beta 7.8, Drawing photos) PA: its photo where the plan puts it
      if (PA && !(drw.phDrag && drw.phDrag.id === String(p.id))) drwPhFrame(g, d, it, PA, placed); // (the one dragged: on top, below)
      if (n) { const rc = rtaCatOf(p, NS.rta, rtaC), nC = rc ? ACI_INK[rc.color] : nCol, bC = rc ? nC : bCol; // (beta 6.5: its RTA/JPA category's colour)
        const pp = bk && bk.kind === 'dn' ? (-bk.ax[1] >= 0 ? [-bk.ax[1], bk.ax[0]] : [bk.ax[1], -bk.ax[0]]) : null; // (v2.42.24: outside a block; beside a DN's long side)
        const hasPh = mode !== 'num' && photosOf(p).length > 0, dx = pp ? pp[0] * (bk.hw + 18 * d) : r + 8 * d, dy = pp ? pp[1] * (bk.hw + 18 * d) - 8 * d : -(r + 10 * d), cx = px + dx, cy = py + dy;
        const phOld = hasPh && !onPl, numHere = !hasPh || mode === 'both' || (onPl && !PA); // (beta 7.8, Drawing photos) the plan's places known: its photo there (above); a photo the plan has no room for: its number, as on the plan
        if (phOld || numHere) { g.strokeStyle = bC; g.lineWidth = 1.2 * d; g.beginPath(); if (pp) g.moveTo(px + pp[0] * bk.hw, py + pp[1] * bk.hw); else g.moveTo(px + r * 0.7, py - r * 0.7); g.lineTo(cx - 6 * d, cy + 6 * d); g.stroke(); }
        if (phOld) { // a photo frame (beta 4.1: with photo + number it stands a little further out, and the number has its circle by the pole)
          const fx = mode === 'both' ? cx + 21 * d : cx, fy = mode === 'both' ? cy - 9 * d : cy;
          const k = phK, X = fx - 9 * d, Y = fy + 7 * d - 14 * d * k, s = (u) => u * d * k; // (Drawing style › Photos: the size set, Normal as before; grown from its corner by the pole)
          g.fillStyle = 'rgba(255,255,255,0.9)'; g.strokeStyle = '#495057'; g.lineWidth = 1.2 * d; g.fillRect(X, Y, s(18), s(14)); g.strokeRect(X, Y, s(18), s(14));
          g.fillStyle = '#868e96'; g.beginPath(); g.moveTo(X + s(3), Y + s(12)); g.lineTo(X + s(8), Y + s(6)); g.lineTo(X + s(11), Y + s(9)); g.lineTo(X + s(13), Y + s(7)); g.lineTo(X + s(16), Y + s(12)); g.closePath(); g.fill();
          placed.push([X - 1 * d, Y - 1 * d, s(18) + 2 * d, s(14) + 2 * d]);
        }
        if (numHere) {
          const rr = Math.max(7, 3 + String(n).length * 3.2) * d;
          const sh = [2, 3, 4].includes(+(rc ? rc.color : NS.color)), so = 1.1 * d; // v2.42.13: a light number over a dark shadow, as on the plan
          g.fillStyle = '#ffffff'; g.beginPath(); g.arc(cx, cy, rr, 0, Math.PI * 2); g.fill();
          if (NS.d > 0) { if ([2, 3, 4].includes(+(rc ? rc.color : NS.bcolor || NS.color))) { g.strokeStyle = 'rgba(52,58,64,0.9)'; g.lineWidth = 1.6 * d; g.beginPath(); g.arc(cx + so, cy + so, rr, 0, Math.PI * 2); g.stroke(); } g.strokeStyle = bC; g.lineWidth = 1.6 * d; g.beginPath(); g.arc(cx, cy, rr, 0, Math.PI * 2); g.stroke(); }
          g.font = `700 ${9.5 * d}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
          if (sh) { g.fillStyle = 'rgba(52,58,64,0.9)'; g.fillText(String(n), cx + so, cy + 0.5 * d + so); }
          g.fillStyle = nC; g.fillText(String(n), cx, cy + 0.5 * d);
          placed.push([cx - rr, cy - rr, rr * 2, rr * 2]);
        }
        g.font = `600 ${fs}px ui-monospace, monospace`;
      }
    });
    const clTags = []; // v2.42.21: clamp types as tags or callouts, placed after the labels
    drw.items.forEach((it) => { // the IDs (and the clamps and tags of a pole, close up), moved where they would cover another
      const { p, xy, el } = it; if (!drw.labels || JN[el]) return; // (beta 6.9: a pull-off's or cross-over's name is in its label along its messenger, drwLabels)
      const [px, py] = drwPx(xy), bk = el === 'Pole' ? BK.get(String(p.id)) : null, r = bk ? bk.r + 2 * d : (el === 'Pole' ? 5 : 6) * d, prop = p.status === 'Proposed' || p.status === 'New';
      g.font = `600 ${fs}px ui-monospace, monospace`;
      const t = p.poleId || el, w = g.measureText(t).width;
      const CLs = plStyle().clamp, inL = !ct || CLs.place === 'label', sub0 = near && el === 'Pole' ? [ct ? clampOf(p, drw.R, drw.pts || projPoints()).join('+') : '', (drw.R && hwOf(p, drw.R).noClamp ? '' : (p.boq || {}).clamp || '')].filter(Boolean).join(' ') || (ct && CLs.hw ? hwShort(p, drw.R) : '') : ''; // v2.42.21: or its 12C hardware
      const sub = inL ? sub0 : ''; if (!inL && sub0) clTags.push([px, py, r, sub0]);
      const tags = near ? itemTags(it) : [];
      const fs2 = 9.5 * d; g.font = `600 ${fs2}px ui-monospace, monospace`; const w2 = sub ? g.measureText(sub).width : 0; g.font = `600 ${fs}px ui-monospace, monospace`;
      const tw = tags.reduce((t2, [x]) => t2 + x.length * 6.2 * d + 6 * d, 0);
      const W = Math.max(w, w2, tw), H = fs + (sub ? fs2 + 2 * d : 0) + (tags.length ? 13 * d : 0);
      const tries = [[r + 4 * d, -fs / 2], [r + 4 * d, fs * 0.6], [-r - 4 * d - W, -fs / 2], [-W / 2, -r - H - 4 * d], [-W / 2, r + 4 * d], [r + 4 * d, -H - 2 * d]];
      let pos = null;
      for (const tr of tries) { const bx = [px + tr[0], py + tr[1], W, H]; if (free(bx)) { pos = tr; break; } }
      if (!pos) { if (!roomy && el === 'Pole') return; pos = tries[0]; } // zoomed out: a pole label with no room is left out (the others stay)
      placed.push([px + pos[0], py + pos[1], W, H]);
      g.fillStyle = 'rgba(251,251,248,0.85)'; g.fillRect(px + pos[0] - 2, py + pos[1] - 1, W + 4, H + 2);
      g.fillStyle = pinCol(p) || (prop ? '#c92a2a' : '#1b1b1b'); g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(t, px + pos[0], py + pos[1]);
      let yy = py + pos[1] + fs;
      if (sub) { g.font = `600 ${fs2}px ui-monospace, monospace`; g.fillStyle = ACI_INK[plStyle().clamp.color] || '#0c8599'; g.fillText(sub, px + pos[0], yy + 1 * d); yy += fs2 + 2 * d; }
      if (tags.length) { let xx = px + pos[0]; g.font = `700 ${8.5 * d}px system-ui, sans-serif`; g.textBaseline = 'middle';
        tags.forEach(([tg, col]) => { const tw1 = tg.length * 6.2 * d + 4 * d; g.fillStyle = col; g.fillRect(xx, yy + 1 * d, tw1, 11 * d); g.fillStyle = '#ffffff'; g.fillText(tg, xx + 2 * d, yy + 7 * d); xx += tw1 + 2 * d; }); }
    });
    { const CLs = plStyle().clamp, col = ACI_INK[CLs.color] || '#0c8599', fs3 = Math.max(8, 4.6 * CLs.h) * d, far = (CLs.place === 'callout' ? 26 : 7) * d; // v2.42.21: a tag or a callout beside the pole
      const DIRS = { up: [[0, -1]], down: [[0, 1]], left: [[-1, 0]], right: [[1, 0]] }[CLs.pos] || [[-0.7, -0.7], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [0, -1], [0, 1]];
      clTags.forEach(([px, py, r, t]) => { g.font = `700 ${fs3}px ui-monospace, monospace`; const w = g.measureText(t).width + 6 * d, h = fs3 + 5 * d;
        let best = null; for (const [ux, uy] of DIRS) { const cx = px + ux * (r + far + w / 2 * Math.abs(ux)), cy = py + uy * (r + far + h / 2 * Math.abs(uy)), bx = [cx - w / 2, cy - h / 2, w, h]; if (free(bx)) { best = [ux, uy, cx, cy, bx]; break; } if (!best) best = [ux, uy, cx, cy, bx]; }
        const [ux, uy, cx, cy, bx] = best; placed.push(bx);
        if (CLs.place === 'callout') { g.strokeStyle = col; g.lineWidth = 1.1 * d; g.beginPath(); g.moveTo(px + ux * r, py + uy * r); g.lineTo(cx - ux * w / 2, cy - uy * h / 2); g.stroke(); }
        g.fillStyle = 'rgba(251,251,248,0.92)'; g.fillRect(bx[0], bx[1], w, h); if (CLs.box) { g.strokeStyle = col; g.lineWidth = 1 * d; g.strokeRect(bx[0], bx[1], w, h); }
        g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, cx, cy + 0.5 * d); }); }
    placed.forEach(([x, y, w, h]) => occ.add(obb(x + w / 2, y + h / 2, w, h, 0), 'text'));
    if (drw.labels) drwLabels(g, d, cv, occ, BK, endAt, laneAt, GAP);
    if (drw.phDrag) { const it = drwEdById(drw.phDrag.id), A = it && drwPhOf(it); if (A) drwPhFrame(g, d, it, A, []); } // (beta 7.8, Drawing photos) a photo being dragged: over everything
    drwNorthScale(g, d, cv, v);
    if (drwEd) drwEdPaint(g, d); // beta 6.7: Edit route: the line being drawn, the handles, what is dragged
    lkPaintDrw(g, d); arPaintDrw(g, d); // ((beta 7.72, ODN) the areas, where the plan is not shown, and the one being drawn)
    if (jnPick) jnPaintDrw(g, d); // beta 6.9: a pull-off's or cross-over's poles being tapped
    drwPulsePaint(g, d); // ((stage 40, item 156) what Show found, pulsing over it)
  }
  /* (stage 40, item 156, the owner: "show on drawing. add animation so that the user will surely see it") what Show on the Drawing found from the splicing
     details (drw.pulse): three red rings grow out of it one after the other and a yellow glow blinks on it, for about 2.6 s, then the found ring stays as before.
     Drawn over everything (the plan, or the Drawing's own drawing); the Drawing is drawn again about 25 times a second meanwhile. Reduced motion: one ring, still. */
  const PULSE_MS = 2600;
  function drwPulsePaint(g, d) {
    const P = drw && drw.pulse; if (!P) return; const t = performance.now() - P.t0, it = t < PULSE_MS ? drwEdById(P.id) : null;
    if (!it) { drw.pulse = null; return; }
    const sy = drwSymOf(it), [px, py] = drwPx(sy ? sy.at : drwAt(it)), still = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    g.save(); g.setLineDash([]);
    if (still) { g.strokeStyle = 'rgba(240,62,62,.9)'; g.lineWidth = 4 * d; g.beginPath(); g.arc(px, py, 44 * d, 0, 2 * Math.PI); g.stroke(); g.restore(); return; }
    for (let k = 0; k < 3; k++) { const u = (t - k * 520) / 1100; if (u < 0 || u > 1) continue; g.strokeStyle = `rgba(240,62,62,${(0.95 * (1 - u)).toFixed(3)})`; g.lineWidth = (6 - 4 * u) * d; g.beginPath(); g.arc(px, py, (16 + 74 * u) * d, 0, 2 * Math.PI); g.stroke(); }
    if (Math.floor(t / 220) % 2 === 0) { g.fillStyle = 'rgba(255,212,59,.5)'; g.beginPath(); g.arc(px, py, 15 * d, 0, 2 * Math.PI); g.fill(); } // (it blinks)
    g.restore();
    if (!P.tm) P.tm = setTimeout(() => { P.tm = 0; if (drw && drw.pulse === P && !$('drawing').hidden) drawDrawing(); else if (drw && drw.pulse === P) drw.pulse = null; }, 40);
  }
  /** The north arrow and the scale bar, at the upper right. */
  /* (beta 7.16, Theme) Dark (Settings › Theme): the Drawing's plan stays a white sheet of paper, as a PDF viewer shows a page, on the app's dark
     surround (#drawWrap's --drw-bg): the sheet covers what the plan draws (its GEO sheets and what is round them) with a margin. The map under the
     drawing, the Edit route drawing and Light: the whole canvas paper, as before. */
  function drwDark() { return document.documentElement.getAttribute('data-theme') === 'dark'; }
  function drwPaper(g, d) {
    const P = drw.ph, PL = P && P.plan; if (!PL) return;
    if (!PL.ext) { // (once a plan: what it draws, in metres from its origin)
      const b = [Infinity, Infinity, -Infinity, -Infinity]; for (const r of PL.runs) { b[0] = Math.min(b[0], r.box[0]); b[1] = Math.min(b[1], r.box[1]); b[2] = Math.max(b[2], r.box[2]); b[3] = Math.max(b[3], r.box[3]); }
      PL.ext = b[0] <= b[2] ? b : null;
    }
    const b = PL.ext ? [PL.ext[0] + PL.origin[0], PL.ext[1] + PL.origin[1], PL.ext[2] + PL.origin[0], PL.ext[3] + PL.origin[1]] : [Infinity, Infinity, -Infinity, -Infinity];
    for (const sh of (P.grid && P.grid.sheets) || []) { b[0] = Math.min(b[0], sh.box[0]); b[1] = Math.min(b[1], sh.box[1]); b[2] = Math.max(b[2], sh.box[2]); b[3] = Math.max(b[3], sh.box[3]); }
    if (!(b[0] <= b[2] && b[1] <= b[3])) return;
    const m = Math.max(4, 0.03 * Math.max(b[2] - b[0], b[3] - b[1])), [x0, y0] = drwPx([b[0] - m, b[3] + m]), [x1, y1] = drwPx([b[2] + m, b[1] - m]), cv = g.canvas;
    g.save(); g.fillStyle = '#0a1220'; g.fillRect(0, 0, cv.width, cv.height); // (the surround: #drawWrap's Dark --drw-bg)
    g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 14 * d; g.fillStyle = '#fbfbf8'; g.fillRect(x0, y0, x1 - x0, y1 - y0); g.restore();
  }
  window.addEventListener('gesaa-theme', () => { if (drw && !$('drawing').hidden) drawDrawing(); }); // ((beta 7.16, Theme) changed while the Drawing is open: drawn again)
  function drwNorthScale(g, d, cv, v) {
    if (drwDark()) { const sb0 = [10, 20, 50, 100, 200, 500, 1000, 2000].find((m) => m * v.sc > 70 * d) || 2000, x0 = Math.min(cv.width - 26 * d - sb0 * v.sc, cv.width - 40 * d) - 10 * d; // ((beta 7.16, Theme) Dark: on a piece of paper, the dark surround round the plan's sheet under them or not)
      g.save(); g.fillStyle = 'rgba(251,251,248,.92)'; g.beginPath(); if (g.roundRect) g.roundRect(x0, 10 * d, cv.width - 10 * d - x0, 66 * d, 8 * d); else g.rect(x0, 10 * d, cv.width - 10 * d - x0, 66 * d); g.fill(); g.restore(); }
    g.fillStyle = '#1b1b1b'; g.strokeStyle = '#1b1b1b'; g.lineWidth = 1.5 * d;
    const nx = cv.width - 26 * d, ny = 30 * d; g.beginPath(); g.moveTo(nx, ny - 14 * d); g.lineTo(nx + 7 * d, ny + 8 * d); g.lineTo(nx, ny + 3 * d); g.lineTo(nx - 7 * d, ny + 8 * d); g.closePath(); g.fill();
    g.font = `700 ${11 * d}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText('N', nx, ny + 10 * d);
    const sb = [10, 20, 50, 100, 200, 500, 1000, 2000].find((m) => m * v.sc > 70 * d) || 2000, sx = cv.width - 26 * d - sb * v.sc, sy = 62 * d;
    g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + sb * v.sc, sy); g.moveTo(sx, sy - 5 * d); g.lineTo(sx, sy + 5 * d); g.moveTo(sx + sb * v.sc, sy - 5 * d); g.lineTo(sx + sb * v.sc, sy + 5 * d); g.stroke();
    g.textBaseline = 'bottom'; g.fillText(sb >= 1000 ? `${sb / 1000} km` : `${sb} m`, sx + sb * v.sc / 2, sy - 4 * d);
  }
  /* v2.42.24: the closure's texts and the cable labels and span lengths on the Drawing screen, where they cover nothing (the other
     labels, the IDs, numbers and tags, the blocks, the cables): as on the plan. Each cable its own label beside its own line, as large
     as fits (8.5 px), smaller down to 6 px; where none fits, the label level in free space with a short shoulder and an arrow to its own
     line (a leader, as the template's legend); then smaller still beside it (5.5 px); else left for a closer zoom. The most crowded spans
     first; the span length beyond its labels, smaller as needed. Only what is on the screen. */
  const drwTW = new Map();
  function drwLabels(g, d, cv, occ, BK, endAt, laneAt, GAP) {
    const KB = [], kb = (b, t) => KB.push([Math.round(b.cx), Math.round(b.cy), +b.hw.toFixed(1), +b.hh.toFixed(1), +b.ux.toFixed(4), +b.uy.toFixed(4), t]); // (what was placed: drw.lastLbl, for a check)
    const FL = { H: 8.5 * d, HMIN: 6 * d, HLAST: 5.5 * d, LEN: 11 * d, LENMIN: 7.5 * d, CLR: 4.5 * d, D: [28 * d, 42 * d, 58 * d, 78 * d], SH: 10 * d };
    const tw = (t, h, w8) => { const k = `${w8}|${t}`; let w = drwTW.get(k); if (w == null) { g.font = `${w8} 10px ui-monospace, monospace`; w = g.measureText(t).width; if (drwTW.size > 4000) drwTW.clear(); drwTW.set(k, w); } return w * h / 10; };
    const PAD = (h) => h * 0.2, Wv = cv.width, Hv = cv.height, inView = (b) => b.cx - b.ex >= 0 && b.cx + b.ex <= Wv && b.cy - b.ey >= 0 && b.cy + b.ey <= Hv;
    const sizes = (h0, hmin) => { const out = []; for (let h = h0; h > hmin + 1e-9; h *= 0.9) out.push(h); out.push(hmin); return out; };
    const txt = (t, q, h, ang, col, w8) => { g.save(); g.translate(q[0], q[1]); g.rotate(ang); g.font = `${w8} ${h}px ui-monospace, monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(251,251,248,0.7)'; const w = tw(t, h, w8); g.fillRect(-w / 2 - 1, -h * 0.55, w + 2, h * 1.1); g.fillStyle = col; g.fillText(t, 0, 0.5 * d); g.restore(); };
    // the closure: PROPOSED / its ID and size (existing: its ID and size, blue), beside the pentagon where they cover nothing, smaller as needed
    BK.forEach((bk) => { if (bk.kind !== 'clo') return;
      const l1 = bk.old ? '' : 'PROPOSED', l2 = [bk.cid, bk.size].filter(Boolean).join(' · '), col = bk.old ? '#1c7ed6' : '#e03131', c = bk.c, R = bk.R; let best = null;
      for (const t of [10.5 * d, 9 * d, 7.5 * d]) { const w = Math.max(tw(l1, t, 700), tw(l2, t, 700)), hh = l1 ? t * 2.5 : t * 1.3;
        for (const off of [0.6, 1.6]) for (const [dx, dy] of [[1, -1], [-1, -1], [1, 1], [-1, 1], [1, 0], [-1, 0]]) {
          const x0 = dx > 0 ? c[0] + R + t * off : dx < 0 ? c[0] - R - t * off - w : c[0] - w / 2, y0 = dy ? c[1] + dy * (R + hh / 2) : c[1], b = obb(x0 + w / 2, y0, w + t * 0.4, hh, 0), n = occ.cost(b) + (inView(b) ? 0 : 40);
          if (!best || n < best.n) best = { x0, y0, b, n, t }; if (!n) break; }
        if (best.n === 0) break; }
      if (!best || best.n >= 10) return; // (left for a closer zoom)
      const { x0, y0, t } = best; g.font = `700 ${t}px ui-monospace, monospace`; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = col;
      if (l1) { g.fillText(l1, x0, y0 - t * 0.62); g.fillText(l2, x0, y0 + t * 0.62); } else g.fillText(l2, x0, y0); occ.add(best.b, 'text'); kb(best.b, l2); });
    // the spans with something to label: the route spans (their fibers' lanes, else their own cable and runs) and the existing cables off the route
    const CBL = plStyle().cab, nFb = (drw.fibs || []).length, items = [];
    const lblOfF = (f) => (isOdn() ? fibIdLbl(runLbl((cabLabelOf({ lanes: [f] }, 'a')[0] || {}).t || '', runNo(f, nFb > 1 ? f.n : 0)), f) : runLbl((cabLabelOf({ lanes: [f] }, 'a')[0] || {}).t || '', nFb > 1 ? f.n : 0));
    const add = (ia, ib, a, b, lines, len, long) => { const P0 = drwPx(a), P1 = drwPx(b), A = endAt(ia, P0, P1), B = endAt(ib, P1, P0);
      if (Math.max(A[0], B[0]) < 0 || Math.min(A[0], B[0]) > Wv || Math.max(A[1], B[1]) < 0 || Math.min(A[1], B[1]) > Hv) return; // (off the screen)
      const Ls = Math.hypot(B[0] - A[0], B[1] - A[1]); if (Ls < 1) return; /* (shorter than 24 px: no label of its own, but part of a straight run's) */
      const ds = [(B[0] - A[0]) / Ls, (B[1] - A[1]) / Ls]; let ang = Math.atan2(ds[1], ds[0]); if (ang > Math.PI / 2) ang -= Math.PI; if (ang < -Math.PI / 2) ang += Math.PI;
      const up = [Math.sin(ang), -Math.cos(ang)], dl = [Math.cos(ang), Math.sin(ang)];
      items.push({ sh: Ls < 24 * d, A, B, Ls, mid: [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], dl, up, ang, lines: lines.map((x) => ({ ...x, u: x.N[0] * up[0] + x.N[1] * up[1] })), len, long, ia: String(ia), ib: String(ib), mU: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }); };
    drw.spans.forEach(({ sp, a, b }) => {
      const key = spanKey(sp.ia, sp.ib), L = laneAt.get(key), ln = sp.lanes && sp.lanes.length ? sp.lanes : null, exOnly = !!ln && !ln.some((f) => !f.ex), nRn = (sp.runs || []).length;
      let lines;
      if (L && L.length) { lines = L.map((x) => ({ N: x.N, t: lblOfF(x.f), ex: !!x.f.ex, run: x.f.n })); if (exOnly) lines.push({ N: [0, 0], t: runLbl((cabLabelOf({ runs: [(sp.runs || [sp.cable])[0]] }, 'a')[0] || {}).t || '', nRn > 1 ? 1 : 0), ex: false, run: `s${sp.ia}|${sp.ib}` }); }
      else { const P0 = drwPx(a), P1 = drwPx(b), Ln = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]) || 1, nx = (P1[1] - P0[1]) / Ln, ny = -(P1[0] - P0[0]) / Ln;
        lines = (sp.runs && sp.runs.length ? sp.runs : [sp.cable]).map((k, i) => ({ N: [nx * GAP * i, ny * GAP * i], t: runLbl((cabLabelOf({ runs: [k] }, 'a')[0] || {}).t || '', nRn > 1 ? i + 1 : 0), ex: false, run: `s${sp.ia}|${sp.ib}` })); }
      add(sp.ia, sp.ib, a, b, lines, `${planWs(sp)} m`, !!sp.long); }); // beta 7.5 / 2.45.7: as the plan writes it (whole metres, with the span length allowance); was the measured length to 0.1 m ((beta 7.16, Span allowance) its own)
    (drw.exHops || []).forEach(({ a, b, ia, ib, lbl }) => { const L = laneAt.get(spanKey(ia, ib)); add(ia, ib, a, b, L && L.length ? L.map((x) => ({ N: x.N, t: lblOfF(x.f), ex: true, run: x.f.n })) : [{ N: [0, 0], t: lbl || '', ex: true, run: `x${ia}|${ib}` }], '', false); });
    const tight = (it) => (CBL.on ? it.lines.reduce((t, x) => t + (x.t ? tw(x.t, FL.H, 700) : 0), 0) : 0) / Math.max(1, it.Ls);
    const leaders = [];
    items.forEach((it) => { const us = it.lines.map((x) => x.u); it.ext = { dn: Math.min(0, ...us), up: Math.max(0, ...us) }; it.ls = CBL.on ? it.lines.filter((x) => x.t).sort((x, y) => x.u - y.u) : []; it.nD = it.ls.length === 1 ? 1 : Math.floor(it.ls.length / 2); it.cnt = { '-1': 0, '1': 0 }; });
    { const pa = new Map(), fd = (k) => { let r = k; while (pa.has(r)) r = pa.get(r); return r; }, un = (a, b) => { const x = fd(a), y = fd(b); if (x !== y) pa.set(x, y); }; // (v2.42.25: a cable's group: its RUN; a line on no cable, each stretch of spans with that label)
      items.forEach((it) => it.ls.forEach((x) => { if (typeof x.run !== 'number') un(`${x.t}@${it.ia}`, `${x.t}@${it.ib}`); }));
      items.forEach((it) => it.ls.forEach((x) => { x.grp = typeof x.run === 'number' ? `R${x.run}` : `${x.t}#${fd(`${x.t}@${it.ia}`)}`; })); }
    /* v2.42.25: a straight run of spans with the same cables in the same lanes is one place for a label: zoomed out, one span is too short for it */
    const chains = []; {
      const byP = new Map(); items.forEach((it) => { if (!it.ls.length) return; [it.ia, it.ib].forEach((p) => { const a = byP.get(p) || []; a.push(it); byP.set(p, a); }); });
      const sig = (it, rev) => { const r = it.ls.map((x) => String(x.grp)); return (rev ? r.reverse() : r).join(','); };
      const same = (u, v) => Math.abs(Math.sin(u.ang - v.ang)) < 0.1 && sig(u) === sig(v, Math.cos(u.ang - v.ang) < 0);
      const ends = (it, p) => (p === it.ia ? [it.A, it.ib, it.B] : [it.B, it.ia, it.A]); /* [the point at p, the far pole, the far point] */
      const straight = (pts) => { const a = pts[0], b = pts[pts.length - 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return pts.every((q) => Math.abs((q[0] - a[0]) * (b[1] - a[1]) - (q[1] - a[1]) * (b[0] - a[0])) / L <= 4 * d); };
      const seen = new Set();
      items.forEach((it0) => { if (!it0.ls.length || seen.has(it0)) return;
        let mem = [it0], pts = [it0.A, it0.B], pA = it0.ia, pB = it0.ib;
        for (const fwd of [true, false]) for (;;) { const p = fwd ? pB : pA, tail = fwd ? mem[mem.length - 1] : mem[0], nb = byP.get(p) || [];
          if (nb.length !== 2) break; const o = nb[0] === tail ? nb[1] : nb[0]; if (seen.has(o) || mem.includes(o) || !same(tail, o)) break;
          const [, far, fp] = ends(o, p), P2 = fwd ? [...pts, fp] : [fp, ...pts]; if (!straight(P2)) break;
          pts = P2; if (fwd) { mem.push(o); pB = far; } else { mem.unshift(o); pA = far; } }
        mem.forEach((m) => seen.add(m)); if (mem.length < 2) return;
        const P0 = pts[0], P1 = pts[pts.length - 1], Ls = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]); if (Ls < 24 * d) return;
        let ang = Math.atan2(P1[1] - P0[1], P1[0] - P0[0]); if (ang > Math.PI / 2) ang -= Math.PI; if (ang < -Math.PI / 2) ang += Math.PI;
        const up = [Math.sin(ang), -Math.cos(ang)], dl = [Math.cos(ang), Math.sin(ang)], mm = mem[Math.floor(mem.length / 2)], uOf = (x) => x.N[0] * up[0] + x.N[1] * up[1];
        const lines = mm.lines.map((x) => ({ ...x, u: uOf(x) })), us = [0]; mem.forEach((m) => m.lines.forEach((x) => us.push(uOf(x))));
        const ch = { A: P0, B: P1, Ls, mid: [(P0[0] + P1[0]) / 2, (P0[1] + P1[1]) / 2], dl, up, ang, lines, ia: pA, ib: pB, ext: { dn: Math.min(...us), up: Math.max(...us) }, cnt: { '-1': 0, '1': 0 },
          mU: [mem.reduce((t, m) => t + m.mU[0], 0) / mem.length, mem.reduce((t, m) => t + m.mU[1], 0) / mem.length], mem: mem.map((m) => ({ m, s: Math.cos(m.ang - ang) < 0 ? -1 : 1 })) };
        ch.ls = lines.filter((x) => x.t).sort((x, y) => x.u - y.u); ch.nD = ch.ls.length === 1 ? 1 : Math.floor(ch.ls.length / 2); chains.push(ch); }); }
    const lblOne = (it, x) => { // one cable's label on this span: beside its line, smaller, a leader, smaller still beside it; true when placed
      const { Ls, mid, dl, up, ang, ext } = it, side = it.ls.indexOf(x) < it.nD ? -1 : 1, j = it.cnt[side];
        const col = x.ex ? '#1c7ed6' : '#c92a2a';
        const beside = (hs) => { for (const h of hs) { const w = tw(x.t, h, 700); if (w > Ls * 0.96) continue; const fm = (Ls - w) / 2 / Ls;
          for (const e of [0, 0.6]) for (const f0 of [0, 0.12, -0.12, 0.25, -0.25, 0.38, -0.38]) { const f = Math.max(-fm, Math.min(fm, f0)), rc = (side < 0 ? ext.dn : ext.up) + side * ((j ? 0.35 * h : FL.CLR) + h / 2 + e * h);
            const q = [mid[0] + dl[0] * f * Ls + up[0] * rc, mid[1] + dl[1] * f * Ls + up[1] * rc], b = obb(q[0], q[1], w + 2 * PAD(h), h * 1.3, ang); if (!occ.cost(b) && inView(b)) return { q, h, b, rc }; } }
          return null; };
        const keep = (c) => { it.cnt[side]++; txt(x.t, c.q, c.h, ang, col, 700); occ.add(c.b, 'label', x.run); kb(c.b, x.t); if (side < 0) ext.dn = Math.min(ext.dn, c.rc - c.h / 2); else ext.up = Math.max(ext.up, c.rc + c.h / 2);
          (it.mem || []).forEach(({ m, s: sg }) => { const lo = Math.min(sg * (c.rc - c.h / 2), sg * (c.rc + c.h / 2)), hi = Math.max(sg * (c.rc - c.h / 2), sg * (c.rc + c.h / 2)); if (hi > 0) m.ext.up = Math.max(m.ext.up, hi); else m.ext.dn = Math.min(m.ext.dn, lo); }); }; /* (a run's label: its spans' lengths go past it) */
        let c = beside(sizes(FL.H, FL.HMIN)); if (c) { keep(c); return true; }
        let best = null;
        if (Ls >= 60 * d) for (const h of [FL.H, (FL.H + FL.HMIN) / 2, FL.HMIN]) { const w = tw(x.t, h, 700); // a leader: the label level in free space, a shoulder and an arrow to a point on its own line
          for (const f of [0, -0.2, 0.2, -0.33, 0.33]) { const tip = [mid[0] + dl[0] * f * Ls + x.N[0], mid[1] + dl[1] * f * Ls + x.N[1]];
            for (const dist of FL.D) for (const tilt of [0, 30, -30, 60, -60]) for (const sd of [side, -side]) {
              const t = tilt * Math.PI / 180, u0 = [up[0] * sd, up[1] * sd], u = [u0[0] * Math.cos(t) - u0[1] * Math.sin(t), u0[0] * Math.sin(t) + u0[1] * Math.cos(t)], kn = [tip[0] + u[0] * dist, tip[1] + u[1] * dist];
              const dir = kn[0] >= tip[0] ? 1 : -1, L0 = [kn[0] + dir * FL.SH, kn[1]], tx = L0[0] + dir * (w / 2 + PAD(h) + 2 * d), b = obb(tx, L0[1], w + 2 * PAD(h), h * 1.35, 0), segs = [segObb(tip, kn, 2.5 * d), segObb(kn, L0, 2.5 * d)];
              const n = occ.cost(b) + segs.reduce((t2, sb) => t2 + occ.cost(sb, { skipRun: x.run, cableW: 1 }), 0) + (inView(b) ? 0 : 40) + (sd === side ? 0 : 0.5) + (h < FL.H - 1e-9 ? 0.2 : 0);
              if (!best || n < best.n) best = { n, tip, kn, L0, q: [tx, L0[1]], b, segs, h }; if (n < 0.01) break; } }
          if (best && best.n < 1) break; }
        if (!best || best.n >= 1) { c = beside(sizes(FL.HMIN * 0.9, FL.HLAST)); if (c) { keep(c); return true; } } // smaller still beside it, before covering anything
        if (!best || best.n >= 10) return false; // (nowhere free: left for a closer zoom)
        it.cnt[side]++; txt(x.t, best.q, best.h, 0, col, 700); occ.add(best.b, 'label', x.run); kb(best.b, x.t); best.segs.forEach((sb) => occ.add(sb, 'leader', x.run)); leaders.push({ c: best, col }); return true;
    };
    /* v2.42.25: each cable labelled once on the screen (on its longest span there where the label fits beside its line), a second time
       only 500 m or more along it from the first: as the plan labels each grid */
    if (!drw.alg) { const xyBy = new Map(drw.items.map((q) => [String(q.p.id), q.xy])); drw.alg = new Map();
      ((drw.R && drw.R.fib && drw.R.fib.list) || []).forEach((f) => { const M = new Map(); let dd = 0; f.path.forEach((id, i) => { if (!i) return; const p = xyBy.get(String(id)), q = xyBy.get(String(f.path[i - 1])), l = p && q ? Math.hypot(p[0] - q[0], p[1] - q[1]) : 0; M.set(spanKey(f.path[i - 1], id), dd + l / 2); dd += l; }); drw.alg.set(f.n, M); }); } // (each span's middle, along its cable)
    const alOf = (it, x) => { const A = typeof x.run === 'number' ? drw.alg.get(x.run) : null; if (!A) return null; const v = (it.mem ? it.mem.map(({ m }) => m) : [it]).map((m) => A.get(spanKey(m.ia, m.ib))).filter((a) => a != null); return v.length ? v.reduce((t, a) => t + a, 0) / v.length : null; };
    const ordOf = (it, x) => { const i = it.ls.indexOf(x); return i < it.nD ? i : it.ls.length - 1 - i; }; // (on one span, the order of before: the outermost line's label nearest the lines)
    const cands = []; [...chains, ...items.filter((it) => !it.sh)].forEach((it) => it.ls.forEach((x) => cands.push({ it, x, ord: ordOf(it, x), fit: tw(x.t, FL.H, 700) <= it.Ls * 0.96 ? 1 : 0 })));
    cands.sort((u, v) => (v.fit - u.fit) || (v.it.Ls - u.it.Ls) || (u.ord - v.ord));
    const got = new Map();
    for (const c of cands) {
      const gk = c.x.grp || c.x.t, G = got.get(gk) || [], al = alOf(c.it, c.x); if (G.length >= 2) continue;
      if (G.length === 1) { const f0 = G[0], dd = f0.al != null && al != null ? Math.abs(al - f0.al) : Math.hypot(f0.m[0] - c.it.mU[0], f0.m[1] - c.it.mU[1]); if (dd < 500) continue; }
      if (lblOne(c.it, c.x)) { G.push({ al, m: c.it.mU }); got.set(gk, G); }
    }
    items.sort((x, y) => tight(y) - tight(x)).forEach((it) => { // the span lengths, the most crowded spans first, beyond the labels
      const { Ls, mid, dl, up, ang, ext } = it;
      if (!it.len || Ls < 30 * d) return; // the span length: beyond the labels (above first), smaller as needed
      let lp = null;
      for (const h of sizes(FL.LEN, FL.LENMIN)) { const w = tw(it.len, h, 600);
        for (const e of [0, 0.7 * h, 1.4 * h]) for (const [f, side] of [[0, 1], [0, -1], [0.2, 1], [-0.2, 1], [0.2, -1], [-0.2, -1], [0.35, 1], [-0.35, 1], [0.35, -1], [-0.35, -1]]) {
          const rc = side > 0 ? ext.up + FL.CLR + h / 2 + e : ext.dn - FL.CLR - h / 2 - e, q = [mid[0] + dl[0] * f * Ls + up[0] * rc, mid[1] + dl[1] * f * Ls + up[1] * rc], b = obb(q[0], q[1], w + 2 * PAD(h), h * 1.25, ang);
          if (!occ.cost(b) && inView(b)) { lp = { q, b, h }; break; } }
        if (lp) break; }
      if (!lp) return; txt(it.len, lp.q, lp.h, ang, it.long ? '#c92a2a' : '#1c3f94', 600); occ.add(lp.b, 'text'); kb(lp.b, it.len);
    });
    /* beta 6.9 (the owner: "pull-off and cross-over labels must be small enough to read.. just a name above the drawing block is ok"):
       its name (PULL-OFF / CROSS-OVER, no number) in red, level, inside a dashed red bubble above its block, a short dashed tail to the
       block's edge; as high as the red PROPOSED CLOSURE text, or the pole label's second line (its clamps) where that is smaller; nudged
       left, right or up where something is there (the cables, their labels, the lengths, its messengers). */
    drw.jnLbl = [];
    (drw.jns || []).forEach(({ it }) => {
      const p = it.p, j = drwPx(it.xy); if (j[0] < -60 || j[0] > Wv + 60 || j[1] < -60 || j[1] > Hv + 60) return;
      const hClo = 10.5 * d, hPole = 9.5 * d, h = Math.min(hClo, hPole), t = JN[it.el].word, w = tw(t, h, 700), ea = w * 0.62 + h * 0.6, eb = h * 1.08, r0 = 6 * d;
      const tailOf = (c) => { const u = [c[0] - j[0], c[1] - j[1]], l = Math.hypot(u[0], u[1]) || 1, e = [j[0] + u[0] / l * r0, j[1] + u[1] / l * r0], t0 = Math.atan2((e[1] - c[1]) / eb, (e[0] - c[0]) / ea); return { e, s: [-0.3, 0.3].map((dt) => [c[0] + ea * Math.cos(t0 + dt), c[1] + eb * Math.sin(t0 + dt)]) }; };
      let best = null;
      found: for (const up of [0.9, 1.8, 3, 4.5]) for (const f of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) {
        const c = [j[0] + f * ea, j[1] - r0 - up * h - eb], T = tailOf(c), m = [(T.s[0][0] + T.s[1][0]) / 2, (T.s[0][1] + T.s[1][1]) / 2], b = obb(c[0], c[1], 2 * ea, 2 * eb, 0);
        const tl = Math.hypot(T.e[0] - m[0], T.e[1] - m[1]), tq = tl > 10 * d ? [m[0] + (T.e[0] - m[0]) * (tl - 8 * d) / tl, m[1] + (T.e[1] - m[1]) * (tl - 8 * d) / tl] : null; // (its tail up to near the block: the cable and the messengers meet there anyway)
        const n = occ.cost(b) + (tq ? occ.cost(segObb(m, tq, 2 * d)) * 0.3 : 0) + (inView(b) ? 0 : 40) + up * 0.002 + Math.abs(f) * 0.001;
        if (!best || n < best.n) best = { c, T, b, n }; if (n < 0.02) break found; }
      const { c, T } = best; g.save(); g.setLineDash([4 * d, 3 * d]); g.strokeStyle = '#e03131'; g.lineWidth = 1.3 * d;
      g.fillStyle = 'rgba(251,251,248,0.85)'; g.beginPath(); g.ellipse(c[0], c[1], ea, eb, 0, 0, 2 * Math.PI); g.fill(); g.stroke(); // the bubble
      g.beginPath(); g.moveTo(T.s[0][0], T.s[0][1]); g.lineTo(T.e[0], T.e[1]); g.lineTo(T.s[1][0], T.s[1][1]); g.stroke(); g.restore(); // its tail, to the block
      g.save(); g.font = `700 ${h}px ui-monospace, monospace`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#e03131'; g.fillText(t, c[0], c[1] + 0.5 * d); g.restore();
      occ.add(best.b, 'text'); kb(best.b, t); drw.jnLbl.push({ id: String(p.id), t, h, hClo, hPole, w, c, ea, eb, e: T.e, s: T.s, j, r0, over: best.n >= 1 });
    });
    leaders.forEach(({ c, col }) => { g.strokeStyle = col; g.lineWidth = 1.1 * d; g.beginPath(); g.moveTo(c.tip[0], c.tip[1]); g.lineTo(c.kn[0], c.kn[1]); g.lineTo(c.L0[0], c.L0[1]); g.stroke();
      const l = Math.hypot(c.kn[0] - c.tip[0], c.kn[1] - c.tip[1]) || 1, u = [(c.kn[0] - c.tip[0]) / l, (c.kn[1] - c.tip[1]) / l], aL = 7 * d, aW = 3 * d, base = [c.tip[0] + u[0] * aL, c.tip[1] + u[1] * aL];
      g.fillStyle = col; g.beginPath(); g.moveTo(c.tip[0], c.tip[1]); g.lineTo(base[0] - u[1] * aW, base[1] + u[0] * aW); g.lineTo(base[0] + u[1] * aW, base[1] - u[0] * aW); g.closePath(); g.fill(); });
    g.textAlign = 'left'; g.textBaseline = 'alphabetic'; drw.lastLbl = { boxes: KB, leaders: leaders.length };
  }
  (() => { // pan, pinch, wheel and tap on the drawing
    const cv = $('drawCanvas'), d = () => window.devicePixelRatio || 1;
    let ctxHere = false; // ((beta 7.13, Drawing fixes) this press opened the right-click menu (a Mac's Ctrl + click too): its release is not a tap)
    let arD = -1; const arAt = (e) => { const r = $('drawCanvas').getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }; // ((beta 7.72, ODN) an area's corner held: its number)
    let last = null, moved = 0, pinch = null, phD = null, mvD = null, hD = null, add = false, bx = null, lpT = 0, sp = false; // ((stage 32, item 91) bx: a selection box being drawn; lpT: a finger held still (a long press: then a box); sp: Space held: this press pans) (beta 7.8, Drawing photos) phD: a photo frame pressed (outside Edit route), dragged rather than the drawing ((beta 7.10, Drawing labels) mvD: a label, number or pole's details, the same) ((beta 7.11, Drawing tools) hD: a handle of the item selected (its turn, its arrow's tip); add: Shift or Ctrl held, a tap adds to the selection)
    cv.addEventListener('pointerdown', (e) => { if (!drw) return; drwNudgeEnd(); if (drw.tbX) { drw.tbX = false; drwTbRender(); } ctxHere = false; // ((beta 7.21, editing aids) a burst of nudges kept; More put away
      $('drawMapMenu').hidden = true; $('drawMap').setAttribute('aria-expanded', 'false'); drwTbPal(false); if (drw.icoPop) { drwIcoPop(null); drwIcoRender(); } drwChgOpen(false); drw.lastPtr = e.pointerType; cv.setPointerCapture(e.pointerId); drw.ptrs.set(e.pointerId, [e.clientX, e.clientY]); last = [e.clientX, e.clientY]; moved = 0; // ((beta 7.12, Drawing edit) the row's tray put away; a mouse or a finger: for a double-click)
      clearTimeout(lpT); lpT = 0; sp = drw.ptrs.size === 1 && !!drwSpace && e.pointerType === 'mouse' && e.button === 0; if (sp) { drwSpace.used = true; cv.style.cursor = 'grabbing'; } // ((stage 32) Space + the left button: the plan pans
      if (drw.ptrs.size === 1) { const ok = !sp && !drwEd && !jnPick && !arPick && !drw.add && !drwCmdWants() && drwEditing() && (e.pointerType !== 'mouse' || e.button === 0); add = !!(e.shiftKey || e.ctrlKey || e.metaKey); phD = null; mvD = null; hD = null; // ((beta 7.12) adding a text or a photo: nothing is taken, a tap places it, a drag pans) ((beta 7.14, View / Edit) View: nothing is taken, a drag pans) ((beta 7.22, command line) a command waiting (drwCmdWants): nothing taken, a tap is its answer, a drag pans)
        const Hd = ok && drwPlanOn() ? drwHandleAt(e) : null; if (Hd) hD = drwHandleGrab(Hd, e); // ((beta 7.11, Drawing tools) a handle first)
        else if (ok) { const g = drwGrabAt(e); if (g && g.photo) phD = { id: g.photo, x0: e.clientX, y0: e.clientY }; else if (g && g.id) mvD = { id: g.id, x0: e.clientX, y0: e.clientY }; } // ((beta 7.11) a selected item under the finger first; a pole or a site only when selected)
        arD = arPick && arPick.surf === 'drawing' && !sp && (e.pointerType !== 'mouse' || e.button === 0) ? arHit(arAt(e)) : -1; // ((beta 7.72, ODN) an area's corner under the finger: dragged)
        bx = null; if (!hD && !sp && drwBoxCan(e)) { const SL = drwSels(), onSel = (mvD && SL.includes(mvD.id)) || (phD && SL.includes(`ph:${phD.id}`)), cmd = drwCmdSelWaits(); // ((stage 32, item 91) a box: a mouse on the empty plan; Box on: anywhere but on what is selected (that moves it all)
          if (cmd ? (drw.boxOn || drwEmptyAt(e)) : drw.boxOn ? !onSel : !mvD && !phD && drwEmptyAt(e)) { mvD = null; phD = null; bx = { x0: e.clientX, y0: e.clientY, x1: e.clientX, y1: e.clientY, add: add || !!drw.tbMore, shift: !!e.shiftKey, cmd }; } }
        if (!bx && !hD && !sp && e.pointerType !== 'mouse' && drwBoxCan(e, true)) { const SL = drwSels(), onSel = (mvD && SL.includes(mvD.id)) || (phD && SL.includes(`ph:${phD.id}`)), x0 = e.clientX, y0 = e.clientY, cmd = drwCmdSelWaits(); // ((stage 32) a finger held still, then a drag: a box (not on what is selected: that drag moves it all)
          if (!onSel) lpT = setTimeout(() => { lpT = 0; if (!drw || drw.ptrs.size !== 1 || moved >= 8 || bx) return; mvD = null; phD = null; drw.mvDrag = null; drw.phDrag = null; bx = { x0, y0, x1: x0, y1: y0, add: !!drw.tbMore, shift: false, cmd, lp: true }; try { if (navigator.vibrate) navigator.vibrate(12); } catch (x) { /* */ } LOG.info('draw.box.hold', {}); }, DRW_LP); } }
      if (drw.ptrs.size === 2) { if (arD >= 0) { if (arPick && arPick.g >= 0) { arPick.g = -1; arBack(); } arD = -1; } clearTimeout(lpT); lpT = 0; if (bx) { bx = null; drwBoxDrop(); } if (phD) { phD = null; drw.phDrag = null; } if (mvD) { mvD = null; if (drw.mvDrag) { drw.mvDrag = null; drawDrawing(); } } if (hD) { hD = null; if (drw.hDrag) { drw.hDrag = null; drawDrawing(); } } const [a, b] = [...drw.ptrs.values()]; pinch = { dist: Math.hypot(a[0] - b[0], a[1] - b[1]), sc: drw.view.sc };
        pinch.w = drwWorldAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } }); // (beta 6.7, Edit route: two fingers move and zoom it, about their middle)
    cv.addEventListener('pointermove', (e) => {
      if (drw && !drw.ptrs.size && e.pointerType === 'mouse') drwHover(e); // ((beta 7.21, editing aids) the pointer says what a press there does)
      if (!drw || !drw.ptrs.has(e.pointerId)) return; drw.ptrs.set(e.pointerId, [e.clientX, e.clientY]);
      if (drw.ptrs.size === 2 && pinch) { const [a, b] = [...drw.ptrs.values()]; moved = 99; drwZoomAt(pinch.sc * Math.hypot(a[0] - b[0], a[1] - b[1]) / (pinch.dist || 1), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, pinch.w); drwQuick(); return; } // ((beta 7.80) in View too: what was between the fingers stays between them)
      const dx = e.clientX - last[0], dy = e.clientY - last[1]; last = [e.clientX, e.clientY]; moved += Math.abs(dx) + Math.abs(dy);
      if (ctxHere && moved >= 8) drwCtxClose(); // ((beta 7.13, Drawing fixes) the right button dragged on: the plan panned, its menu put away)
      if (lpT && moved >= 8) { clearTimeout(lpT); lpT = 0; } // ((stage 32) moved before the long press: a pan or a drag, as before
      if (arD >= 0 && arPick) { if (moved >= 8) arMove(arD, RT_DRW.ll(arAt(e))); return; }
      if (bx) { if (bx.dead) return; bx.x1 = e.clientX; bx.y1 = e.clientY; if (moved >= 8 || drw.box === bx) { drw.box = bx; window.GeBox.show(document, bx.x0, bx.y0, bx.x1, bx.y1); } return; } // ((stage 32, item 91) the box follows the pointer; the plan stays
      if (hD) { if (moved >= 8) { drwHandleMove(hD, e); drawDrawing(); } return; } // ((beta 7.11, Drawing tools) turned by the finger, or its arrow's tip slid along its span; the drawing stays)
      if (phD) { if (moved >= 8) { let dx = (e.clientX - phD.x0) * d(), dy = (e.clientY - phD.y0) * d(), lines = null; // (beta 7.8, Drawing photos) the photo follows the finger; the drawing stays
          if (phD.gd === undefined) phD.gd = drwGuidePh(phD.id); const show = (r) => { if (!drw || !phD || !drw.phDrag) return; drw.phDrag = { id: phD.id, dx: r.dx, dy: r.dy, lines: r.lines }; drawDrawing(); }; // ((beta 7.21, editing aids) lined up with what is near; Alt: free)
          const r = drwGuideStep(phD, dx, dy, e.altKey, (e.pointerType === 'mouse' ? 6 : 8) * d(), show); dx = r.dx; dy = r.dy; lines = r.lines;
          drw.phDrag = { id: phD.id, dx, dy, lines }; drawDrawing(); } return; }
      if (mvD && moved >= 8 && !drw.mvDrag && !(drw.mvDrag = drwMvGrab(mvD.id))) mvD = null; // ((beta 7.10, Drawing labels) lifted off the plan at the first move)
      if (mvD) { if (drw.mvDrag) { const D = drw.mvDrag; let dx = (e.clientX - mvD.x0) * d(), dy = (e.clientY - mvD.y0) * d(); D.lines = null; // ((beta 7.10, Drawing labels) the item follows the finger; the drawing stays
          const ns = !D.snap && D.nend ? drwNapSnap(D, dx, dy, e.altKey, (e.pointerType === 'mouse' ? 12 : 20) * d()) : null; // ((stage 37, item 143) a dummy NAP box (stage 38, item 144: any NAP box) by where the cables meet at its pole: onto it)
          if (ns) { clearTimeout(D.gt); D.raw = null; dx = ns.dx; dy = ns.dy; D.lines = null; }
          else if (!D.snap) { if (D.gd === undefined) D.gd = drwGuideFor(D); const r = drwGuideStep(D, dx, dy, e.altKey, (e.pointerType === 'mouse' ? 6 : 8) * d(), (q) => { if (drw && drw.mvDrag === D) { D.dx = q.dx; D.dy = q.dy; D.lines = q.lines; drawDrawing(); } }); dx = r.dx; dy = r.dy; D.lines = r.lines; } else { D.snap.tol = (e.pointerType === 'mouse' ? 12 : 20) * d(); D.snap.free = !!e.altKey; } // ((stage 37, item 143) a closure: snapped to a cable's end within 12 px (a finger: 20); Alt: free along its cable // ((beta 7.21, editing aids) lined up with what is near, the guides shown; Alt: free; a closure or a loop: along its cable)
          D.dx = dx; D.dy = dy; drawDrawing(); } return; }
      if (drwEd && (rtDrawing() || rtGrab || rtDraft || rtMpan || (e.pointerType === 'mouse' && e.buttons !== 1))) return; // beta 6.7, Edit route: ✎ one finger draws (Route's gestures, rtGest); ✋ one finger moves it
      drwQuickKeep(); drw.view.cx -= dx * d() / drw.view.sc; drw.view.cy += dy * d() / drw.view.sc; drwQuick();
    });
    const up = (e) => {
      if (!drw) return; drw.ptrs.delete(e.pointerId); if (drw.ptrs.size < 2) pinch = null; if (!drw.ptrs.size) drwQuickEnd(); clearTimeout(lpT); lpT = 0; if (sp && !drw.ptrs.size) { sp = false; $('drawCanvas').style.cursor = drwSpace ? 'grab' : ''; if (moved < 8) { drawDrawing(); return; } } // ((stage 32) Space + a click: nothing taken
      if (arD >= 0 && arPick && moved >= 8) { const i = arD; arD = -1; arMove(i, RT_DRW.ll(arAt(e)), true); return; }
      if (bx) { const B = bx; bx = null; const shown = drw.box === B; if (shown) { drw.box = null; window.GeBox.hide(document); } // ((stage 32, item 91) the box let go: what it takes; only a tap: a tap, as before
        if (B.dead) { drawDrawing(); return; } if (shown && e.type === 'pointerup') { B.x1 = e.clientX; B.y1 = e.clientY; B.shift = B.shift || !!e.shiftKey; drwBoxEnd(B); return; } if (shown) { drawDrawing(); return; } }
      if ((ctxHere || (e.pointerType === 'mouse' && e.button === 2)) && moved < 8) { ctxHere = false; hD = null; phD = null; mvD = null; drw.hDrag = null; drw.phDrag = null; drw.mvDrag = null; drawDrawing(); return; } // ((beta 7.13, Drawing fixes) a right-click: its menu (contextmenu below), not a tap
      if (hD) { const D = hD; hD = null; if (e.type === 'pointerup' && moved >= 8 && drw.hDrag) drwHandleDrop(D); else { drw.hDrag = null; if (e.type === 'pointerup' && moved < 8) drwTapAt(e, add); else drawDrawing(); } return; } // ((beta 7.11, Drawing tools) a handle let go: the turn or the tip kept; only tapped: what is under it, as any tap)
      if (phD) { const D = phD, G = drw.phDrag; phD = null; drw.phDrag = null; // (beta 7.8, Drawing photos) a photo let go where it was dragged, or tapped
        if (e.type === 'pointerup' && moved >= 8 && G) drwPhDrop(D.id, G.dx, G.dy); else if (e.type === 'pointerup' && moved < 8) drwTapAt(e, add); else drawDrawing(); return; } // ((beta 7.11) a tap: what is under it, tapped again the next)
      if (mvD) { const D = mvD, G = drw.mvDrag; mvD = null; drw.mvDrag = null; // ((beta 7.10, Drawing labels) a label, number or pole's details let go where it was dragged, or tapped
        if (e.type === 'pointerup' && moved >= 8 && G) drwMvDrop(D.id, G.dx, G.dy, G); else if (e.type === 'pointerup' && moved < 8) drwTapAt(e, add); else drawDrawing(); return; }
      if (moved < 8 && e.type === 'pointerup' && !drwEd) { // a tap: the nearest point (beta 6.7: in Edit route, Route's tap)
        if (drwCmdWants()) { drwCmd.tap(drwEN(e), e); return; } // ((beta 7.22, command line) a point, or what is under it, for the command waiting
        if (arPick && arPick.surf === 'drawing') { arD = -1; arTap(RT_DRW.ll(arAt(e))); return; } // ((beta 7.72, ODN) an area's corner)
        if (drw.add) { drwAddAt(e); return; } // ((beta 7.12, Drawing edit) a text or a photo added where the plan is tapped)
        if (jnPick && jnPick.surf === 'drawing') { const r = cv.getBoundingClientRect(), tx = (e.clientX - r.left) * d(), ty = (e.clientY - r.top) * d(); let best = null; drw.items.forEach((it) => { const [px, py] = drwPx(drwAt(it)), dd = Math.hypot(px - tx, py - ty); if (dd < 24 * d() && (!best || dd < best.dd)) best = { it, dd }; }); if (best) jnPickTap(best.it.p.id); return; } // beta 6.9: a pull-off's or cross-over's pole
        drwTapAt(e, add); // ((beta 7.11, Drawing tools) a point, a photo, an item (tapped again on the same spot: the next under it), a cable, or nothing: the selection cleared)
      }
    };
    cv.addEventListener('pointerup', (e) => { up(e); drwPhNextShow(); }); cv.addEventListener('pointercancel', (e) => { up(e); drwPhNextShow(); }); // ((beta 7.11, Drawing tools) a preview kept while something was held: shown)
    cv.addEventListener('dblclick', (e) => { // ((beta 7.12, Drawing edit) a double-click on an item with texts: its text editor (the first click selected it; the second, which went on to the next one under it, is taken back). A finger: drwTapAt's double-tap)
      if (drw && !drwEd && !drw.add && !drwCmdWants() && drw.lastPtr === 'mouse' && !e.shiftKey && !e.ctrlKey && $('drawTxtBox').hidden && drwDblPhoto(e)) { e.preventDefault(); return; } // ((beta 7.70) on a photo, in View or Edit: opened full size)
      if (!drw || drwEd || drw.add || drwCmdWants() || !drwEditing() || drw.lastPtr !== 'mouse' || !drwPlanOn() || !$('drawTxtBox').hidden) return; const A = drw.tapPrev; if (!A || Date.now() - A.t > 900 || Math.hypot(A.x - e.clientX, A.y - e.clientY) > 12) return; // ((beta 7.14, View / Edit) View: no editor)
      if (drwDblText(A) || drwDblSel(A)) e.preventDefault(); // ((stage 40, item 155) one without texts: selected, as the splicing page's double-click
    });
    cv.addEventListener('contextmenu', (e) => { // ((beta 7.13, Drawing fixes) a right-click on the plan (a computer): the menu of what is under the pointer, never the browser's
      if (!drw || drwEd) return; const pt = e.pointerType || drw.lastPtr; if (pt && pt !== 'mouse') return; // (✎ Edit route: its own (a right-click undoes); a phone's long press: as before)
      e.preventDefault(); drwCtxClose(); ctxHere = true;
      if (moved >= 8 || drw.add || jnPick || arPick || !drwPlanOn() || drw.labels === false || !drw.view) return; // (the right button dragged: the plan panned; adding a text or a photo; a pull-off's poles; no plan shown)
      const C = drwCands(e), S0 = new Set(drwSels());
      if (!drwEditing()) { drwCtxView(e.clientX, e.clientY, C.length ? { clientX: e.clientX, clientY: e.clientY } : null); return; } // ((beta 7.14, View / Edit) View: Edit this (Edit on, it selected), or Edit)
      if (!C.length) { drwCtxOpen(e.clientX, e.clientY, { clientX: e.clientX, clientY: e.clientY }); return; } // (the empty plan: Add text here)
      if (!C.some((c) => c.id && S0.has(c.id))) { drw.tapC = null; drwTapAt0(e, false); drw.tapLast = null; } // (what a tap there selects; on one selected: the selection as it is)
      drwCtxOpen(e.clientX, e.clientY);
    });
    const zmGl = GeZoom.glide({ step: (dz, x, y) => { if (!drw || !drw.view) return; drwZoomAt(drw.view.sc * 2 ** dz, x, y); drwQuick(); }, end: () => drwQuickEnd() }); // ((beta 7.80) about the pointer, smoothly; a trackpad as far as the fingers moved)
    cv.addEventListener('wheel', (e) => { if (!drw) return; e.preventDefault(); drwCtxClose(); zmGl.by(GeZoom.stepOf(e, 0.22), e.clientX, e.clientY, Math.abs(e.deltaY) < 50); }, { passive: false });
    window.addEventListener('resize', () => { if (drw && !$('drawing').hidden) { sizeDrawing(); drawDrawing(); } });
  })();
  $('drawFit').addEventListener('click', () => { fitDrawing(); drawDrawing(); });
  $('drawLabels').addEventListener('click', () => { if (!drw) return; drw.labels = !drw.labels; $('drawLabels').setAttribute('aria-pressed', String(drw.labels)); drawDrawing(); });
  $('drawInfoBtn').addEventListener('click', () => { S.drawHintOff = !S.drawHintOff; persist(); $('drawInfoBtn').setAttribute('aria-pressed', String(!S.drawHintOff)); $('drawHint').hidden = !!S.drawHintOff || !$('drawInfo').hidden; });
  $('drawLegend').addEventListener('toggle', () => { S.drawLegendOpen = $('drawLegend').open; persist(); });
  /* v2.41: the map under the drawing: none, the offline map pack (by default), satellite or the street map (online). The picture
     is drawn again when the drawing stops moving; satellite pictures are never kept on the phone (Esri terms). */
  function renderDrawMap() {
    const k = drw ? drw.mapKind : drwMapKind(), on = k !== 'off';
    $('drawMap').setAttribute('aria-pressed', String(on)); $('drawMap').querySelector('.drwmapdot').textContent = { off: '', offline: 'O', sat: 'S', street: 'M' }[k];
    $('drawMap').title = `Map: ${{ off: 'none', offline: 'offline map', sat: 'satellite', street: 'street map' }[k]}`;
    document.querySelectorAll('input[name="drawMapKind"]').forEach((r) => { r.checked = r.value === k; });
  }
  $('drawMap').addEventListener('click', (e) => { e.stopPropagation(); const m = $('drawMapMenu'); m.hidden = !m.hidden; $('drawMap').setAttribute('aria-expanded', String(!m.hidden)); });
  $('drawMapMenu').addEventListener('change', (e) => {
    if (!drw || e.target.name !== 'drawMapKind') return;
    const k = e.target.value; drw.mapKind = k; S.drawMapKind = k; persist(); drw.under = null; drw.underKey = ''; drw.underWarned = false; renderDrawMap();
    $('drawMapMenu').hidden = true; $('drawMap').setAttribute('aria-expanded', 'false'); drawDrawing();
    if (k === 'offline' && !shownPacks().length) toast(installedPacks().length ? 'Every offline map pack is hidden: show one in Maps → Offline map packs (the eye), or choose Satellite or Street map (online)' : `No offline map pack on this ${DEV}: add one in Maps → Offline map packs, or choose Satellite or Street map (online)`, 6000);
  });
  let underTimer = 0;
  const underlaySoon = () => { clearTimeout(underTimer); underTimer = setTimeout(() => refreshUnderlay().catch((e) => LOG.warn('draw.map', errInfo(e))), 350); };
  /** The drawing's canvas pixel of a Web Mercator world pixel (zoom z). */
  function mercToPx(mx, my, z) {
    const n = 256 * 2 ** z, lon = mx / n * 360 - 180, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * my / n))) * 180 / Math.PI, u = C.utmForward(lat, lon, drw.zone, lat < 0);
    return drwPx([u.E, u.N]);
  }
  function drawUnderlay(g) {
    const U0 = drw.under; if (!U0) return;
    // the affine map from the picture's pixels to the canvas, from three of its corners (the area on screen is flat enough)
    const p0 = mercToPx(U0.x0, U0.y0, U0.z), p1 = mercToPx(U0.x0 + U0.canvas.width, U0.y0, U0.z), p2 = mercToPx(U0.x0, U0.y0 + U0.canvas.height, U0.z);
    const W = U0.canvas.width, H = U0.canvas.height;
    g.save(); g.setTransform((p1[0] - p0[0]) / W, (p1[1] - p0[1]) / W, (p2[0] - p0[0]) / H, (p2[1] - p0[1]) / H, p0[0], p0[1]);
    g.imageSmoothingQuality = 'high'; g.drawImage(U0.canvas, 0, 0); g.restore();
    g.fillStyle = 'rgba(251,251,248,0.28)'; g.fillRect(0, 0, g.canvas.width, g.canvas.height);
  }
  async function refreshUnderlay() {
    if (!drw || drwBase() === 'off' || $('drawing').hidden) return;
    const cv = $('drawCanvas'), v = drw.view, hw = cv.width / 2 / v.sc, hh = cv.height / 2 / v.sc, south = !!drw.south;
    const corners = [[v.cx - hw, v.cy + hh], [v.cx + hw, v.cy + hh], [v.cx - hw, v.cy - hh], [v.cx + hw, v.cy - hh]].map(([E, N]) => C.utmInverse(E, N, drw.zone, south));
    const base = drwBase(); if (base === 'off') return;
    const key = `${base}|${v.cx.toFixed(0)}|${v.cy.toFixed(0)}|${v.sc.toFixed(4)}|${cv.width}x${cv.height}`;
    if (drw.underKey === key) return;
    const want = key, cur = drw.under; // the picture on screen still covers the view at about this scale: kept
    if (cur && cur.base === base && cur.sc > v.sc / 1.6 && cur.sc < v.sc * 1.6 && corners.every(([la, lo]) => la <= cur.ll[0] && la >= cur.ll[2] && lo >= cur.ll[1] && lo <= cur.ll[3])) { drw.underKey = key; return; }
    // a margin round the screen, so a short pan needs no new picture
    const m = 0.35, ext = [[v.cx - hw * (1 + m), v.cy + hh * (1 + m)], [v.cx + hw * (1 + m), v.cy + hh * (1 + m)], [v.cx - hw * (1 + m), v.cy - hh * (1 + m)], [v.cx + hw * (1 + m), v.cy - hh * (1 + m)]].map(([E, N]) => C.utmInverse(E, N, drw.zone, south));
    let pic = null; const seq = drw.underSeq = (drw.underSeq || 0) + 1;
    if (base === 'offline') pic = await packPicture(ext, Math.max(cv.width, cv.height) * 1.4, shownPacks()).catch(() => null); // (every pack at once)
    else pic = await tilePicture(base === 'satellite' ? SAT_SOURCE : streetSource(), ext, v.sc).catch(() => null);
    if (!drw || drw.underSeq !== seq || drw.underKey === want) return; // a newer view asked meanwhile
    if (!pic) { drw.underKey = key; if (!drw.underWarned) { drw.underWarned = true; toast(base === 'offline' ? 'The offline map pack does not cover this area: choose Satellite or Street map (online), or add a map pack (Maps)' : navigator.onLine === false ? `No map under the drawing: no internet. Choose Offline map (a map pack on this ${DEV})` : 'The map did not load under the drawing', 4500); } return; }
    const lats = ext.map((q) => q[0]), lons = ext.map((q) => q[1]);
    drw.under = { ...pic, base, sc: v.sc, ll: [Math.max(...lats), Math.min(...lons), Math.min(...lats), Math.max(...lons)] }; drw.underKey = key;
    drawDrawing();
  }
  /** Map tiles stitched for the box round the corners ll [[lat, lon], …], at the zoom that matches sc (canvas pixels per metre):
      { canvas, z, x0, y0 } like packPicture. Street tiles go through the phone's tile cache; satellite tiles are not kept. */
  async function tilePicture(src, ll, sc) {
    const lat = ll.reduce((t, q) => t + q[0], 0) / ll.length;
    let z = Math.max(3, Math.min(src.max || 19, Math.round(Math.log2(156543.03 * Math.cos(lat * Math.PI / 180) * sc))));
    const merc = (la, lo, zz) => { const n = 256 * 2 ** zz, s = Math.sin(la * Math.PI / 180); return [(lo + 180) / 360 * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n]; };
    let tx0, ty0, tx1, ty1;
    for (; z >= 3; z--) { const m = ll.map(([la, lo]) => merc(la, lo, z)); tx0 = Math.floor(Math.min(...m.map((q) => q[0])) / 256); tx1 = Math.floor(Math.max(...m.map((q) => q[0])) / 256); ty0 = Math.floor(Math.min(...m.map((q) => q[1])) / 256); ty1 = Math.floor(Math.max(...m.map((q) => q[1])) / 256); if ((tx1 - tx0 + 1) * (ty1 - ty0 + 1) <= 64) break; }
    const cv = document.createElement('canvas'); cv.width = (tx1 - tx0 + 1) * 256; cv.height = (ty1 - ty0 + 1) * 256; const g = cv.getContext('2d');
    const jobs = []; for (let x = tx0; x <= tx1; x++) for (let y = ty0; y <= ty1; y++) jobs.push({ x, y });
    let next = 0, ok = 0;
    const one = async (j) => {
      let blob = null;
      const url = src.url.replace('{z}', z).replace('{x}', j.x).replace('{y}', j.y);
      if (src.id === 'sat') blob = await getTileBlob(url, NATIVE).catch(() => null);
      else blob = await fetchTile('street', z, j.x, j.y, () => !!drw).catch(() => null);
      if (!blob && src.id === 'sat') { try { const im = await new Promise((res, rej) => { const x = new Image(); x.onload = () => res(x); x.onerror = rej; x.src = url; }); g.drawImage(im, (j.x - tx0) * 256, (j.y - ty0) * 256, 256.5, 256.5); ok++; } catch (e) { /* not this tile */ } return; } // the browser's own loading (as the map does)
      if (!blob) return;
      try { const im = await loadImage(blob); g.drawImage(im, (j.x - tx0) * 256, (j.y - ty0) * 256, 256.5, 256.5); if (im.close) im.close(); ok++; } catch (e) { /* a broken tile stays empty */ }
    };
    const worker = async () => { while (next < jobs.length) await one(jobs[next++]); };
    await Promise.all(Array.from({ length: Math.min(6, jobs.length) }, worker));
    return ok ? { canvas: cv, z, x0: tx0 * 256, y0: ty0 * 256 } : null;
  }
  /* v2.42.28: under the plan, What to export (the drawings of the plan export, in one line) and Export; on the plan, the drawing
     shown (‹ › go through them). The table: mxRender. Clamp types, pole numbers, the template… are in Plan settings (the sliders at the
     top). Before: Photos ▾, CA, All points ▾ and the drawing picker on the bar, the drawings on the DXF card. */
  function renderDrawBar() { xNow(() => rhDrw(renderDrawBar0)); } // (beta 6.2: its counts as exported) ((beta 7.24, RTA strategy) of the plan shown)
  function renderDrawBar0() {
    const R0 = dxfRows(), i = rowIdx(), many = R0.length > 1;
    $('drawWhatV').textContent = `${R0.length} · ${R0.slice(0, 2).map(rowShort).join(', ')}${R0.length > 2 ? ` +${R0.length - 2}` : ''}`; // (beta 6.7, UX step 3: Drawings: 1 · Every point · Photo)
    $('drawPv').hidden = false; $('drawPv').title = rowText(R0[i]);
    $('drawPvT').innerHTML = `${many ? `<b>${i + 1}/${R0.length}</b>` : ''}${C.xmlEsc(rowShort(R0[i]))}`;
    $('drawPvPrev').hidden = !many; $('drawPvNext').hidden = !many;
    if (!$('drawWhatBox').hidden) mxRender();
  }
  function drawRowGo(i) { S.exp.dxfRowSel = i; persist(); renderDrawBar(); if (drw) { drawSeqSoon(); drawDrawing(); renderDrawLegend(); } }
  $('drawPvPrev').addEventListener('click', () => { const n = dxfRows().length; drawRowGo((rowIdx() - 1 + n) % n); });
  $('drawPvNext').addEventListener('click', () => { const n = dxfRows().length; drawRowGo((rowIdx() + 1) % n); });
  /** What to export: from the bar on a phone (over the lower part of the plan); beside the plan on a computer (open unless closed
      there: kept). keep: remember it (a computer). */
  function setWhat(on, keep) {
    $('drawWhatBox').hidden = !on; $('drawWhat').setAttribute('aria-expanded', String(!!on));
    $('drawing').classList.toggle('whaton', !!on && deskOn());
    if (keep && deskOn()) { S.drwWhatDesk = !!on; persist(); }
    if (on) { mxHome(false); mxRender(); }
  }
  $('drawWhat').addEventListener('click', () => setWhat($('drawWhatBox').hidden, true));
  $('mxClose').addEventListener('click', () => setWhat(false, true));
  $('mxGo').addEventListener('click', () => setWhat(false, true)); // beta 6.7 (UX step 3): Done (the Drawing bar has one Export: Export plan)
  /** v2.41: the legend of the preview (only what this project has). */
  function renderDrawLegend() {
    const pts = drw ? drw.items : [], has = (f) => pts.some(f), rows = [];
    const sv = (inner) => `<svg viewBox="0 0 22 16" aria-hidden="true">${inner}</svg>`, tag = (t, c) => sv(`<rect x="1" y="3" width="20" height="10" rx="1.5" fill="${c}"/><text x="11" y="10.6" text-anchor="middle" font-size="6.5" font-weight="800" fill="#fff" font-family="system-ui,sans-serif">${t}</text>`);
    if (drwPlanOn()) { // (beta 7.9, Drawing preview) the plan as its PDF prints it: its own symbols (its LEGENDS sheet), its sheets, the photos
      rows.push([sv('<path d="M2 12 8 5l4 4 3-3 5 6" fill="none" stroke="#1b1b1b" stroke-width="1.4"/><circle cx="8" cy="5" r="1.8" fill="#fff" stroke="#e03131" stroke-width="1.2"/>'), 'The plan as its PDF prints it: its lines, symbols and texts (its LEGENDS sheet says what each one is)']);
      rows.push([sv('<rect x="1.5" y="2" width="19" height="12" fill="none" stroke="#ae3ec9" stroke-width="1.5"/><rect x="11" y="3" width="8.5" height="5" fill="#ae3ec9"/>'), 'A sheet of the plan (GEO) and its name, as the plan writes it']);
      if (drw.ph && Object.keys(drw.ph.at || {}).length) rows.push([sv('<rect x="3" y="2.5" width="16" height="11" fill="#fff" stroke="#1c7ed6" stroke-width="1.5"/><path d="M5 12l4-5 3 3 2-2 3 4Z" fill="#74c0fc"/>'), 'A photo where the plan puts it: drag it to place it by hand (blue: placed by hand)']);
      if (drw.ph && (Object.values(drw.ph.at || {}).some(drwPhCut) || drwMvs().some((m, i) => m.kind !== 'photo' && drwMvCut(m, i)))) rows.push([sv('<rect x="4" y="3.5" width="14" height="9" fill="#fff" stroke="#495057" stroke-width="1.2"/><rect x="2" y="1.5" width="18" height="13" fill="none" stroke="#f08c00" stroke-width="1.6" stroke-dasharray="3 2"/>'), 'A photo across a sheet\u2019s edge (orange): it prints cut on both sheets (a label, number or pole\u2019s details too); drag it inside one']); // ((beta 7.10, Plan kept); (beta 7.10, Drawing labels) labels, numbers, pole details too)
      if (drw.ph && drw.ph.grid && drw.ph.grid.kept) rows.push([sv('<rect x="1.5" y="2" width="19" height="12" fill="none" stroke="#ae3ec9" stroke-width="1.5"/><path d="M8 9.5l2.2 2.2L15 6.5" fill="none" stroke="#ae3ec9" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'), 'The sheets are kept as they were when something was first placed by hand: they no longer change by themselves (Back to automatic for all of them works them out again)']); // ((beta 7.10, Plan kept))
      if (drwMvs().some((m) => m.kind !== 'photo')) rows.push([sv('<rect x="2" y="4" width="18" height="8" fill="none" stroke="#fab005" stroke-width="2"/><path d="M5 8h12" stroke="#1b1b1b" stroke-width="1.6"/>'), 'A cable label, a pole number or a pole\'s details: drag it to place it by hand (tap it: what it is; ↶ undoes)']); // ((beta 7.10, Drawing labels))
      rows.push([sv('<path d="M17 7.5a6 6 0 0 0-11-2.3M5 3v3h3M5 8.5a6 6 0 0 0 11 2.3M17 13v-3h-3" fill="none" stroke="#1b3a6b" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>'), 'Made again by itself when the drawing, its points or Plan style change; Regenerate plan preview (the round arrows): again now']);
      if (drw.ref.length) { const ri = refInfo(drw.project); rows.push([sv('<path d="M1 8h20" stroke="rgba(112,72,232,0.6)" stroke-width="2" stroke-dasharray="4 3"/>'), `Reference KMZ of this project${ri ? ` (${ri.name})` : ''}: not in the DXF; hide or remove it with the map's KMZ button`]); }
      $('drawLegendBody').innerHTML = rows.map(([i, t]) => `${i}<span>${C.xmlEsc(t)}</span>`).join(''); return;
    }
    rows.push([sv('<circle cx="11" cy="8" r="4.5" fill="#fff" stroke="#1b1b1b" stroke-width="1.6"/>'), 'Pole (red: proposed)']);
    if (has((x) => ['Handhole', 'Manhole', 'Service box', 'ODC', 'ODF'].includes(x.el))) rows.push([sv('<rect x="6" y="3" width="10" height="10" fill="#fff" stroke="#1b1b1b" stroke-width="1.6"/>'), 'Handhole, ODC, ODF…']);
    if (has((x) => ['Site', 'NAP', 'Closure'].includes(x.el))) rows.push([sv('<path d="M11 2.5 16 13H6Z" fill="#fff" stroke="#1b1b1b" stroke-width="1.6"/>'), 'Site, NAP or closure pin']);
    if (has((x) => x.on)) rows.push([sv('<path d="M2 8h18" stroke="#f08c00" stroke-width="1.8" stroke-dasharray="2 2.5"/>'), 'Pin on its pole']);
    if (has((x) => x.el === 'Pull-off')) rows.push([sv('<path d="M1 8h20M11 8v7" stroke="#e03131" stroke-width="1.2"/><rect x="7.5" y="4.5" width="7" height="7" fill="#fff" stroke="#e03131" stroke-width="1.8"/>'), 'Pull-off, its extended messengers (3 poles)']); // beta 6.9
    if (has((x) => x.el === 'Cross-over')) rows.push([sv('<path d="M1 8h20M11 1v14" stroke="#e03131" stroke-width="1.2"/><circle cx="11" cy="8" r="3.8" fill="#fff" stroke="#e03131" stroke-width="1.8"/>'), 'Cross-over, its extended messengers (4 poles)']); // beta 6.9
    rows.push([sv('<path d="M1 8h20" stroke="#1c3f94" stroke-width="2.2" stroke-dasharray="4 2.5"/>'), 'Cable, aerial (solid: underground)']);
    if (drw && drw.spans.some((x) => x.sp.long)) rows.push([sv('<path d="M1 8h20" stroke="#c92a2a" stroke-width="2.2"/>'), `Span over ${pol().maxSpan || 200} m`]);
    if (drw && drw.ref.length) { const ri = refInfo(drw.project); rows.push([sv('<path d="M1 8h20" stroke="rgba(112,72,232,0.6)" stroke-width="2" stroke-dasharray="4 3"/>'), `Reference KMZ of this project${ri ? ` (${ri.name})` : ''}: not in the DXF; hide or remove it with the map's KMZ button`]); } // v2.42.12
    const mode = curRow().mode;
    rows.push([sv(`<circle cx="11" cy="8" r="6" fill="#fff" stroke="${ACI_INK[plStyle().num.bcolor] || ACI_INK[plStyle().num.color] || '#d9a400'}" stroke-width="1.5"/><text x="11" y="11" text-anchor="middle" font-size="8" font-weight="800" fill="${ACI_INK[plStyle().num.color] || '#d9a400'}" font-family="system-ui,sans-serif">1</text>`), 'Number on the plan']);
    { const RT = plStyle().num.rta; if (RT.on) { const cnt = new Map(), RC = rtaCats(RT, pts.map((it) => it.p)); pts.forEach((it) => { const c = rtaCatOf(it.p, RT, RC); if (c) cnt.set(c, (cnt.get(c) || 0) + 1); }); [...RC.slice(0, 1), RTA_PROP, RTA_GT, ...RC.slice(1)].filter((c, i, A) => cnt.has(c) && A.indexOf(c) === i).forEach((c) => rows.push([sv(`<circle cx="11" cy="8" r="6" fill="#fff" stroke="${ACI_INK[c.color]}" stroke-width="1.5"/><text x="11" y="11" text-anchor="middle" font-size="8" font-weight="800" fill="${ACI_INK[c.color]}">1</text>`), `${c.text} (${cnt.get(c)})`])); } } // beta 6.5: the RTA/JPA categories on the drawing
    if (mode !== 'num') { const Z = plStyle().photo.size; rows.push([sv('<rect x="3" y="2.5" width="16" height="11" fill="#fff" stroke="#495057" stroke-width="1.2"/><path d="M5 12l4-5 3 3 2-2 3 4Z" fill="#868e96"/>'), (mode === 'both' ? 'Photo of the point (its number is by the point)' : 'Photo on the plan') + (Z === 18 ? '' : ` (${phName(Z).toLowerCase()}: ${phTidyMm(Z)} mm)`)]); } // (Drawing style › Photos: a size other than Normal)
    const T = [['ARM', '#7048e8', 'Arm on the pole'], ['NAP', '#f08c00', 'NAP, dummy NAP (DN) or LCP (1:4, 1:8, 1:16)'], ['LOOP', '#e03131', 'Maintenance loop (LOOP×2: one for each of 2 fibers there)'], ['LOOP*', '#e03131', 'Maintenance loop added by the app (As-Plan)'], ['CL', '#c2255c', 'Hybrid closure (on a pole, or in a handhole, manhole or service box)'], ['G', '#1971c2', 'Guys (G2: two)'], ['GR', '#2b8a3e', 'Grounding'], ['GR*', '#2b8a3e', 'Grounding added by the app (Plan style › Automatic grounding)'], ['R', '#495057', 'Riser'], ['TA', '#0c8599', 'Telco arm (electric pole)'], ['EA', '#0c8599', 'Extension arm 26" or 44.5" on the pole'], ['AA', '#0c8599', '10-pin alley arm on the pole']];
    if (drw && drw.R && drw.R.fib && drw.R.fib.list.length > 1) rows.push([sv('<path d="M1 5h20" stroke="#1c3f94" stroke-width="1.2" stroke-dasharray="4 2.5"/><path d="M1 11h20" stroke="#1c3f94" stroke-width="2.6" stroke-dasharray="4 2.5"/>'), 'Cables: each its own line in its lane, thicker for a larger size (12C thinnest, 288C thickest); its label says its size, type and run (PROPOSED 24C FIG-8 (RUN 5))']); // v2.42.20 (v2.42.23; v2.42.24: the width by size)
    if (drw && drw.blocks && [...drw.blocks.values()].some((b) => b.kind === 'dn')) rows.push([sv('<rect x="1.5" y="4" width="19" height="8" rx="3" fill="#fff" stroke="#14b81e" stroke-width="1.2"/><text x="11" y="10.4" text-anchor="middle" font-size="5.5" font-weight="800" fill="#14b81e" font-family="Arial,sans-serif">DN</text>'), 'Dummy NAP (DN) on the cable: its cables meet its sides']); // v2.42.24
    if (drw && drw.blocks && [...drw.blocks.values()].some((b) => b.kind === 'clo')) rows.push([sv('<polygon points="11,2 17.2,6.5 14.8,13.8 7.2,13.8 4.8,6.5" fill="#ff0000"/>'), 'Hybrid closure on the cable (red: proposed; blue outline: existing), with its ID and size; its cables meet its sides']); // v2.42.24
    rows.push([sv('<path d="M3 13 9 6h10" fill="none" stroke="#c92a2a" stroke-width="1.1"/><path d="M3 13l1-4 2.4 2.2Z" fill="#c92a2a"/>'), 'A cable label with an arrow: no room beside its cable (zoom in for the rest)']); // v2.42.24
    if (drw && drw.R && drw.R.fib && drw.R.fib.list.some((f) => f.ex)) rows.push([sv('<path d="M1 8h20" stroke="#4dabf7" stroke-width="1.8" stroke-dasharray="4 2.5"/>'), 'Existing cable (drawn only, not counted)']);
    const present = new Set(); if (drw) drw.items.forEach((it) => { itemTags(it).forEach(([t0]) => { const t = t0.replace(/×\d+$/, ''); present.add(/^G\d*$/.test(t) ? 'G' : t === 'LCP' || t === 'DN' ? 'NAP' : t); }); }); // (v2.42.20: LOOP×2 is a LOOP)
    T.forEach(([t, c, n]) => { if (present.has(t)) rows.push([tag(t, c), n]); });
    $('drawLegendBody').innerHTML = rows.map(([i, t]) => `${i}<span>${C.xmlEsc(t)}</span>`).join('');
  }
  $('drawDxf').addEventListener('click', () => openPlanExport()); // v2.42.28: Export the plan, over the Drawing (beside it on a computer)
  $('drawSetBtn').addEventListener('click', () => openStyle()); // v2.42.28 (beta 6.7, UX step 4: Plan style, on the tab used last)
  /* v2.41: the drawing style, the user's preference (on this phone): the numbers beside the points (colour, circle colour, height,
     circle, distance, leader line, where), the IDs of the points on the cable (bold, colour, height) and the vicinity map (circle and
     route colour and width). Defaults: the numbers yellow, 3 m high in a 7 m circle, 2 m from the point with a leader line, at the
     first free spot; the IDs as before (2.5 m, by layer); the circle yellow. Sizes are metres of the drawing (1:1100: 1 m = 0.9 mm). */
  /* beta 6.5 (the owner: "can you add this kind of pole number per our standard? if there are other attachment, allow user to edit pole
     numbering design as needed"): the pole numbers coloured by RTA/JPA category, number and circle in one colour, as the owner's "RTA/JPA
     LEGEND": proposed poles red; existing poles by their owner (the pole form's Pole owner): Electric green (RTA-ELECTRIC), CONVERGE
     magenta, PLDT cyan; the user may add an owner's category or change these. The same rule as the PMI's rows: a proposed (or new)
     pole first, a Globe pole none, then the first category whose owner the pole owner contains. Other poles and points as set above. */
  const RTA_STD = [{ k: 'proposed', text: 'PROPOSED POLES', color: 1 }, { k: 'owner', owner: 'Electric', text: 'RTA-ELECTRIC', color: 3 }, { k: 'owner', owner: 'CONVERGE', text: 'RTA-CONVERGE', color: 6 }, { k: 'owner', owner: 'PLDT', text: 'RTA-PLDT', color: 4 }];
  const NAP_LWS = [35, 50, 70]; // ((stage 40, item 157) Plan style › NAP boxes › Lines: Medium, Thick (the default), Extra thick; or 'thin', the template's own)
  const PL_DEF = { num: { color: 2, bcolor: 0, h: 3, d: 7, g: 2, leader: false, place: 'auto', rta: { on: true, cats: RTA_STD, off: [], legend: 'off' } }, id: { bold: false, color: 0, h: 2.5 }, vic: { circle: 2, circleW: 7, route: 0, routeW: 16.5, area: true, zoom: true, label: 'PROJECT AREA', lh: 18 }, /* (beta 3.9: the project area shown, its label and its height) */
    clamp: { place: 'label', pos: 'auto', color: 0, h: 2, box: true, hw: true }, cab: { on: true, word: 'a', per: 3, h: 0, w: { prop: true, size: true, type: true, place: true, foc: false, run: true }, route: 'road', boxLoops: false }, /* v2.42.26: labels for each cable in a grid, their height (0: by the poles' spacing), their words; beta 6.1: a cable's line between two points follows the road (or straight) */
    site: { name: 'bottom', onKeep: false, move: 'auto', arrow: true, acol: 7 }, odf: { place: 'auto', lbl: 'size' }, /* v2.42.26: the tower's name; the ODF beside the tower, its label (beta 3.8: the name on the tower; moved aside in its sheet; the arrow) (beta 7.4 / 2.45.6: Bottom, its lat / long under it, as the owner's drafter wrote it) */
    jn: { name: 'text' }, /* beta 7.4 / 2.45.6: Cables › Pull-off / cross-over name: small text beside it (as the owner's drafter wrote it) or in a dashed bubble (beta 6.9) */
    crowd: { auto: true, min: 75, move: 15, leader: true, streets: 'slide', marks: 'room', icons: true }, /* beta 6.7: icons: Drawing style › Landmarks › Icons */
    pole: { idH: 0, idColor: 0, ownH: 0, ownColor: 0, llH: 0, llColor: 0, idForm: 'auto', llForm: 'over' }, span: { h: 0, color: 0 }, photo: { size: 18, near: 16, stamp: 'addr' }, grid: { split: 0, pos: 'tr', h: 0, color: 0, leaders: 'auto', ord: 'auto' }, lead: { photo: false, details: false, labels: false }, clo: { style: 'arrow' }, gnd: { auto: true, light: false }, aclo: { auto: true }, nap: { lw: 50, ta: 'along' } }; /* ((stage 40, item 157) NAP boxes: their lines (thin: the template's own; or a weight in 1/100 mm, 50 by default, about twice the plan's usual 0.25 mm) and their label (along the box, or level) */ /* (beta 7.11, Drawing tools) Lines to the pole (the photos', the pole details'; the numbers': num.leader) and the closure labels (arrow or bubble) */ /* beta 6.0: Photos: near its pole within 8-40 mm on the A3 sheet; Grid: leader lines only when there is no other way (auto) or allowed */ /* beta 6.0: Grid: the split (0: Auto, 1/1 to 1/4; or the user's 1 to 6, Tidy), the sheets' names (corner, height in mm on the A3 PDF, 0: Auto; colour, 0: by layer) */ /* Photos: the long side of the photos on the plan (m; 18: Normal, as before) */ /* beta 4.3: a pole's details (its ID, its owner's name, its lat/long) and the span lengths: 0 is Auto, as before */ /* beta 3.8: labels in crowded places */ // v2.42.21: the clamp types (in the pole label, as before; or a tag or a callout) and the cable label on the spans
  /* (PL_STD, the company standard, is defined beside DEF: beta 6.7, UX step 4) */
  /** What differs from the company standard: [[setting, now]] (the look only: pole numbers are the project's). */
  function plStdDiff() {
    const P = plStyle(), E = S.exp, out = [], tidy = E.dxfLabels === 'tidy' ? 'tidy' : 'std', st = P.photo.stamp || 'off';
    // (beta 6.8, UX step 6; reviewer: each difference by its Basic row's label, as the user sees it there)
    if (tidy !== PL_STD.dxfLabels) out.push(['Pole labels', tidy === 'tidy' ? 'Tidy' : 'Standard']);
    if (!!(P.num.rta && P.num.rta.on) !== PL_STD.rtaOn) out.push(['Pole number colours', P.num.rta && P.num.rta.on ? 'By pole owner' : 'One colour']);
    if (P.photo.size !== PL_STD.photoSize) out.push(['Photos on the plan', phName(P.photo.size)]);
    if (st !== PL_STD.photoStamp) out.push(['Stamp on the plan\'s photos', { off: 'Off', ll: 'Lat-long', addr: 'Lat-long + address' }[st] || 'Off']);
    if ((E.dxfClampType !== false) !== PL_STD.dxfClampType) out.push(['Clamp types beside each pole', E.dxfClampType !== false ? 'On' : 'Off']);
    if (!!P.cab.boxLoops !== PL_STD.boxLoops) out.push(['20 m loops at boxes', P.cab.boxLoops ? 'Written' : 'Not written']);
    if ((E.dxfBoqGrid !== false) !== PL_STD.dxfBoqGrid) out.push(['BOQ table on each map sheet', E.dxfBoqGrid !== false ? 'On' : 'Off']);
    return out;
  }
  /* Drawing style › Photos: the long side of every pole and point photo on the plan, in metres of the drawing where the poles stand
     25 m apart or more (closer, the plan draws them smaller, to two thirds, as before). Normal (18 m) is the size before; 6 to 40 m. */
  const PH_SIZES = [[12, 'Small'], [18, 'Normal'], [24, 'Large'], [30, 'Extra large']];
  const phSize = (v) => (Number.isFinite(+v) && +v > 0 ? Math.min(53, Math.max(6, Math.round(+v * 2) / 2)) : 18); // (beta 6.7: to 53 m, 48 mm printed)
  const phName = (m) => { const k = PH_SIZES.find(([v]) => v === m); return k ? k[1] : 'Your own size'; };
  const phMm = (m) => `${Math.round(m * 0.75 / 1.1)} × ${Math.round(m / 1.1)} mm`; // (an upright 3:4 photo at 1:1100, the GEO sheets' scale)
  const PH_STAMP = { off: 'no stamp on them', ll: 'stamped with their lat, long', addr: 'stamped with their lat, long and address' }; // beta 6.4
  /* beta 6.4 (the owner: "settings is photo is large but the plan still is small"): Tidy prints the photos at clear steps whatever the grid.
     beta 6.7 (the owner: "the photo small, medium and large is not spaced enough ... i tried 300 i think that should be your large"): every
     plan, Standard and Tidy, prints every photo at the step set, the steps well apart: Small 9 mm, Normal 18 mm, Large 36 mm (what an own
     size of 300 gave: 40 m, the most then), Extra large 48 mm on the long side; your own size in metres at 1:1100 (6 to 53 m). */
  const phTidyMm = (m) => ({ 12: 9, 18: 18, 24: 36, 30: 48 }[m] || Math.min(48, Math.max(4, Math.round(m / 1.1 * 10) / 10)));
  function plStyle() {
    // ((beta 7.66) the owner: "disable by default all line pointing": a style saved before 7.66 (no ld66) starts with every line to the pole off, once)
    const u0 = S.plStyle || {}, u = u0.ld66 ? u0 : { ...u0, lead: { ...(u0.lead || {}), photo: false, details: false, labels: false }, num: { ...(u0.num || {}), leader: false } }, n = (v, lo, hi, d) => (Number.isFinite(+v) && +v >= lo && +v <= hi ? +v : d), c = (v, d, z) => (isHexCol(v) ? v.toLowerCase() : Number.isInteger(+v) && +v >= (z ? 0 : 1) && +v <= 7 ? +v : d); // (beta 6.0: or a colour of the user's own)
    const N = { ...PL_DEF.num, ...(u.num || {}) }, I = { ...PL_DEF.id, ...(u.id || {}) }, V = { ...PL_DEF.vic, ...(u.vic || {}) }, Cl = { ...PL_DEF.clamp, ...(u.clamp || {}) }, Cb = { ...PL_DEF.cab, ...(u.cab || {}) }, Cw = { ...PL_DEF.cab.w, ...((u.cab || {}).w || {}) }, St = { ...PL_DEF.site, ...(u.site || {}) }, Jn = { ...PL_DEF.jn, ...(u.jn || {}) }, Of = { ...PL_DEF.odf, ...(u.odf || {}) }, Cr = { ...PL_DEF.crowd, ...(u.crowd || {}) }, Po = { ...PL_DEF.pole, ...(u.pole || {}) }, Sp = { ...PL_DEF.span, ...(u.span || {}) }, Ph = { ...PL_DEF.photo, ...(u.photo || {}) }, Gr = { ...PL_DEF.grid, ...(u.grid || {}) }, Ld = { ...PL_DEF.lead, ...(u.lead || {}) }, Co = { ...PL_DEF.clo, ...(u.clo || {}) }, Ac = { ...PL_DEF.aclo, ...(u.aclo || {}) }, Gd = { ...PL_DEF.gnd, ...(u.gnd || {}) }, Nb = { ...PL_DEF.nap, ...(u.nap || {}) }, hz = (v, lo, hi) => (+v ? n(v, lo, hi, 0) : 0);
    const Rt = { ...PL_DEF.num.rta, ...(N.rta || {}) }, rtaCats = (Array.isArray(Rt.cats) ? Rt.cats : RTA_STD).filter((x) => x && (x.k === 'proposed' || (x.k === 'owner' && String(x.owner || '').trim()))).slice(0, 16).map((x) => ({ k: x.k, ...(x.k === 'owner' ? { owner: String(x.owner).trim().slice(0, 40) } : {}), text: String(x.text || '').replace(/\s+/g, ' ').trim().slice(0, 32) || (x.k === 'proposed' ? 'PROPOSED POLES' : `RTA-${String(x.owner).trim().toUpperCase()}`), color: x.k === 'proposed' ? 1 : c(x.color, 2) })); // (beta 6.5: the proposed red stays the legend's)
    return { ld66: true, num: { color: c(N.color, 2), bcolor: c(N.bcolor, 0, true), h: n(N.h, 1, 12, 3), d: n(N.d, 0, 25, 7), g: n(N.g, 0, 25, 2), leader: N.leader === true, place: N.place === 'out' ? 'out' : 'auto', rta: { on: Rt.on !== false, cats: rtaCats, off: (Array.isArray(Rt.off) ? Rt.off : []).map((x) => String(x || '').trim()).filter(Boolean).slice(0, 30), legend: ['boq', 'sheet'].includes(Rt.legend) ? Rt.legend : 'off' } }, // (beta 6.6: off: the automatic categories removed; legend: where it goes, off by default)
      id: { bold: !!I.bold, color: c(I.color, 0, true), h: n(I.h, 1, 6, 2.5) }, vic: { circle: c(V.circle, 2), circleW: n(V.circleW, 1, 30, 7), route: c(V.route, 0, true), routeW: n(V.routeW, 3, 60, 16.5), area: V.area !== false, zoom: V.zoom !== false, label: typeof V.label === 'string' ? V.label.replace(/\s+/g, ' ').slice(0, 40) : 'PROJECT AREA', lh: n(V.lh, 8, 40, 18) },
      clamp: { place: ['label', 'tag', 'callout'].includes(Cl.place) ? Cl.place : 'label', pos: ['auto', 'up', 'down', 'left', 'right'].includes(Cl.pos) ? Cl.pos : 'auto', color: c(Cl.color, 0, true), h: n(Cl.h, 1, 5, 2), box: Cl.box !== false, hw: Cl.hw !== false },
      cab: { on: Cb.on !== false, word: Cb.word === 'b' ? 'b' : 'a', per: [1, 2, 3].includes(+Cb.per) ? +Cb.per : 3, h: +Cb.h ? n(Cb.h, 0.8, 3, 0) : 0, w: Object.fromEntries(Object.keys(PL_DEF.cab.w).map((k) => [k, k === 'type' && ODN && isOdn() ? odnSet().type : !!Cw[k]])), /* ((beta 7.72, ODN) PROPOSED 72C AE FEEDER 1: the type word is an ODN project's own, off to start with) */ route: Cb.route === 'straight' ? 'straight' : 'road', boxLoops: Cb.boxLoops === true },
      site: { name: St.name === 'on' && !St.onKeep ? 'bottom' : ['on', 'top', 'side', 'bottom'].includes(St.name) ? St.name : 'bottom', onKeep: St.name === 'on' && !!St.onKeep, move: St.move === 'point' ? 'point' : 'auto', arrow: St.arrow !== false, acol: c(St.acol, 7, true) }, /* (beta 3.8: Auto is now On the tower) (beta 7.4 / 2.45.6: On the tower, the old default, is now Bottom, the name and lat / long under the tower, unless picked again since: onKeep) */
      jn: { name: Jn.name === 'bubble' ? 'bubble' : 'text' }, /* beta 7.4 / 2.45.6 */
      crowd: { auto: Cr.auto !== false, min: n(Cr.min, 50, 100, 75), move: n(Cr.move, 4, 30, 15), leader: Cr.leader !== false, streets: Cr.streets === 'fixed' ? 'fixed' : 'slide', marks: ['room', 'always', 'hide'].includes(Cr.marks) ? Cr.marks : 'room', icons: Cr.icons !== false }, odf: { place: ['auto', 'left', 'right', 'below'].includes(Of.place) ? Of.place : 'auto', lbl: ['id', 'size', 'conn'].includes(Of.lbl) ? Of.lbl : 'size' },
      pole: { idH: hz(Po.idH, 1, 5), idColor: c(Po.idColor, 0, true), ownH: hz(Po.ownH, 1, 5), ownColor: c(Po.ownColor, 0, true), llH: hz(Po.llH, 0.6, 3), llColor: c(Po.llColor, 0, true), idForm: ['stack', 'line'].includes(Po.idForm) ? Po.idForm : 'auto', llForm: Po.llForm === 'one' ? 'one' : 'over' }, span: { h: hz(Sp.h, 1, 4), color: c(Sp.color, 0, true) }, photo: { size: phSize(Ph.size), near: n(Ph.near, 8, 40, 16), stamp: ['off', 'll', 'addr'].includes(Ph.stamp) ? Ph.stamp : 'addr' }, /* (beta 6.4: the stamp on the plan's photos) */
      grid: { split: Number.isInteger(+Gr.split) && +Gr.split >= 1 && +Gr.split <= 6 ? +Gr.split : 0, pos: ['tr', 'tl', 'br', 'bl'].includes(Gr.pos) ? Gr.pos : 'tr', h: hz(Gr.h, 4, 30), color: c(Gr.color, 0, true), leaders: Gr.leaders === 'allow' ? 'allow' : 'auto', ord: ['name', 'route'].includes(Gr.ord) ? Gr.ord : 'auto' }, lead: { photo: Ld.photo === true, details: Ld.details === true, labels: Ld.labels === true }, clo: { style: Co.style === 'bubble' ? 'bubble' : 'arrow' }, gnd: { auto: Gd.auto !== false, light: Gd.light === true }, aclo: { auto: Ac.auto !== false } /* (beta 7.59) Automatic closures: On by default, an older style reads On */, nap: { lw: Nb.lw === 'thin' ? 'thin' : NAP_LWS.includes(+Nb.lw) ? +Nb.lw : 50, ta: Nb.ta === 'level' ? 'level' : 'along' } }; // beta 6.0 (beta 6.0: leaders) ((beta 7.11, Drawing tools) lead, clo)
  }
