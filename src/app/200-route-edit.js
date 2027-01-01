  /* ================= Grab the cable: a pole missed by chance put on, one put on by mistake taken off =================
     In Route, each span of the RUN in the bar (or of the RUN lit: a cable tapped, or picked in the list) has a handle, a white dot on the
     cable: drag it onto a pole and the pole goes on the RUN between the two ends of that span (as a route is dragged in Google Maps). A
     long press (0.4 s) on any cable picks it up the same way, with no RUN in the bar. A long press (0.5 s) on a pole a cable goes through (not
     its end) picks up the pole: let go on nothing and it comes off the cable (the cable goes straight from the pole before it to the one
     after); on another pole, that pole takes its place. While dragging, the span bends to the finger, the pole it would go to is ringed
     and the hint at the top says what letting go does; Esc, a second finger, or letting go where it started changes nothing. Undo, the
     save and Share as any other change to the route. An existing cable the same (only its way changes: it has no spans of its own).
     A tap, ✎ Draw's one-finger line and the two-finger map stay as they were: only a press on a handle, or a finger held still on a
     cable, picks one up (a line is drawn at once; a line can no longer start on a handle's dot itself). */
  const RT_LP_MS = { span: 400, pole: 500 }; // (a pole a little longer: a line drawn from a pole in a cable's middle, a branch, may start with a pause)
  function rtGrabOk() { return routeMode && !isAcc() && !rtPairs && !rtConf && !rtSheet && !rtDraft && !rtMpan && rtPop !== 'newcab'; }
  function rtGrabN() { return rtGrabOk() ? (fibAdd != null ? fibAdd : fibSel) : null; } // the RUN whose spans show a handle
  function rtCoarse() { return !(window.matchMedia && matchMedia('(pointer: fine)').matches); }
  function grabR() { return rtCoarse() ? 16 : 13; } // half a handle (32 px across on a phone, 26 with a mouse: index.html)
  function grabSegD(c, a, b) { const dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy, u = L2 ? Math.max(0, Math.min(1, ((c.x - a.x) * dx + (c.y - a.y) * dy) / L2)) : 0; return Math.hypot(c.x - a.x - u * dx, c.y - a.y - u * dy); }
  /** A span label beside its line (above it; right of an upright span), clear of the handle in the middle of the span. */
  function grabLblShift(a, b, txt) {
    const z = map.getZoom(), A = map.project([a.lat, a.lon], z), B = map.project([b.lat, b.lon], z), dx = B.x - A.x, dy = B.y - A.y, Ln = Math.hypot(dx, dy) || 1;
    let nx = dy / Ln, ny = -dx / Ln; if (ny > 0.01 || (Math.abs(ny) <= 0.01 && nx < 0)) { nx = -nx; ny = -ny; }
    const fs = +getComputedStyle(document.documentElement).getPropertyValue('--fs') || 1, w = txt.length * 6.3 * fs + 12, h = 16 * fs, d = grabR() + 3 + Math.abs(nx) * w / 2 + Math.abs(ny) * h / 2;
    return `transform:translate(calc(-50% + ${(nx * d).toFixed(1)}px),calc(-50% + ${(ny * d).toFixed(1)}px))`;
  }
  /** The handles: one on each span of the RUN in the bar (or lit), in its middle, else slid along it, never within reach of a pin's own
      tap (a span too short on the screen for one has none: zoom in, or long-press the cable). Drawn again at each zoom. */
  function drawGrabs(R) {
    rtGrabLayer.clearLayers(); const n = rtGrabN(); if (n == null || !R || !R.fib) return;
    const f = R.fib.list.find((x) => x.n === n); if (!f || f.path.length < 2) return;
    const z = map.getZoom(), px = fibPx(R, f, z), col = fibColor(f), hr = grabR(), tapR = rtCoarse() ? 24 : 14;
    const pins = projPoints().map((p) => ({ q: map.project([p.lat, p.lon], z), r: tapR + (elemOf(p) === 'Pole' ? 0 : 8) + hr + 2 })); let shown = 0;
    for (let j = 1; j < px.length; j++) {
      const a = px[j - 1], b = px[j], ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI, x0 = Math.min(a.x, b.x) - 60, x1 = Math.max(a.x, b.x) + 60, y0 = Math.min(a.y, b.y) - 60, y1 = Math.max(a.y, b.y) + 60;
      const near = pins.filter((p) => p.q.x >= x0 && p.q.x <= x1 && p.q.y >= y0 && p.q.y <= y1); let at = null;
      for (const t of [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74]) { const q = L.point(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t); if (near.every((p) => p.q.distanceTo(q) >= p.r)) { at = q; break; } }
      if (!at) continue; shown++;
      L.marker(map.unproject(at, z), { pane: 'rtGrabPane', interactive: false, keyboard: false, icon: L.divIcon({ className: 'span-icon', iconSize: null,
        html: `<span class="rt-grab" style="color:${col}" data-n="${f.n}" data-a="${hEsc(String(f.path[j - 1]))}" data-b="${hEsc(String(f.path[j]))}" title="Drag onto a pole to put it on RUN ${f.n}"><i style="transform:rotate(${ang.toFixed(1)}deg)">➤</i></span>` }) }).addTo(rtGrabLayer);
    }
    if (shown) grabTip();
  }
  /** Once on this phone, when handles first show: how to use them (after the message of the moment, and the first-time tip). */
  function grabTip() {
    if (S.rtGrabTip || rtGrabTipT) return;
    const go = (k) => { rtGrabTipT = 0; if (S.rtGrabTip || !routeMode || !rtGrabLayer.getLayers().length || k > 40) return;
      if (!$('toast').hidden || !$('rtHint').hidden || rtDraft || rtGrab) { rtGrabTipT = setTimeout(() => go(k + 1), 500); return; }
      S.rtGrabTip = true; persist(); rtHint('Missed a pole? Drag a ○ on the cable onto it. Hold a pole on the cable to drag it off', 6000); };
    rtGrabTipT = setTimeout(() => go(0), 400);
  }
  /** What a long press at c (a point on the map's screen) picks up: a pole a cable goes through (not its end), else the cable under the
      finger (the RUN in the bar, or lit, before another 6 px off on a shared span). null: nothing (the press goes on as before). */
  function grabAt(c, touch) {
    const R = lastR; if (jnPick || !rtGrabOk() || !R || !R.fib || !R.fib.list.length) return null; // (beta 6.9: not while a pull-off's or cross-over's poles are tapped)
    const bonus = (f) => (f.n === fibAdd ? 7 : f.n === fibSel ? 5 : 0), id = rtHit(c, touch ? 24 : 14), sf = rtSurf();
    if (id != null && sf === RT_DRW) { const p = points.find((x) => x.id === id); if (p && DRW_MOVE(p)) return { kind: 'site', id }; } // beta 6.7: on the Drawing, a tower, OLT or ODC held is moved
    if (id != null) {
      const g = R.fib.list.filter((f) => { const i = f.path.indexOf(id); return i > 0 && i < f.path.length - 1; }).sort((x, y) => bonus(y) - bonus(x) || x.n - y.n)[0];
      return g ? { kind: 'pole', n: g.n, id } : null; // (an end, or a pole on no cable: its own tap and line, as before)
    }
    const z = map.getZoom(), o = map.getPixelOrigin(), reach = touch ? 16 : 9; let best = null;
    const cpOf = sf === RT_MAP ? (f) => fibPx(R, f, z).map((q) => map.layerPointToContainerPoint(q.subtract(o))) : (f) => f.path.map((x) => { const p = R.fib.by.get(x); return p && (!sf.vis() || sf.vis().has(x)) ? sf.pt([p.lat, p.lon]) : null; }); // (beta 6.7: the Drawing's points)
    R.fib.list.forEach((f) => { if (f.path.length < 2) return; const cp = cpOf(f);
      for (let j = 1; j < cp.length; j++) { if (!cp[j - 1] || !cp[j]) continue; const d = grabSegD(c, cp[j - 1], cp[j]); if (d <= reach && (!best || d - bonus(f) < best.s)) best = { s: d - bonus(f), n: f.n, a: f.path[j - 1], b: f.path[j] }; } });
    return best && { kind: 'span', n: best.n, a: best.a, b: best.b };
  }
  /** Pick up a span (g.a → g.b) or a pole (g.id) of RUN g.n. False when the cable is not as it was drawn (nothing picked up). */
  function grabStart(g, pid, type, c) {
    if (!rtGrabOk()) return false; let A = null, B = null, n = null, path = [], nb = null;
    if (g.kind === 'site') { if (!points.some((x) => x.id === g.id)) return false; nb = siteNb(g.id); } // beta 6.7: a tower, OLT or ODC on the Drawing: its cables follow it
    else { const f = fibers().find((x) => x.n === g.n); if (!f) return false; n = f.n; path = f.path.slice();
      if (g.kind === 'span') { const j = f.path.findIndex((x, k) => k > 0 && String(f.path[k - 1]) === String(g.a) && String(x) === String(g.b)); if (j < 1) return false; A = f.path[j - 1]; B = f.path[j]; }
      else { const i = f.path.indexOf(g.id); if (i <= 0 || i >= f.path.length - 1) return false; A = f.path[i - 1]; B = f.path[i + 1]; } }
    rtGrab = { kind: g.kind, n, id: g.kind === 'span' ? null : g.id, A, B, path, nb, pid, type, c, c0: c, tid: null, v: '', sf: rtSurf() };
    lpClear(); rtPress = null; rtEdge = null; map.dragging.disable(); document.body.classList.add('rt-grabbing'); rtTipSeen();
    if (rtPop) { rtPop = null; renderRtPop(); } $('toast').hidden = true; // (the last message is old now: the hint says what letting go does)
    try { if (type !== 'mouse' && navigator.vibrate) navigator.vibrate(15); } catch (e) { /* optional */ }
    grabShow(); return true;
  }
  function grabMove(c) { if (!rtGrab) return; rtGrab.c = c; if (!rtGq) rtGq = requestAnimationFrame(grabShow); }
  const grabTarget = (g) => rtHit(g.c, g.type === 'mouse' ? 22 : 36); // the pole under (or nearest) the finger
  /** What letting go here does: { k: on | already | none (a span); off | stay | swap | already (a pole); move | stay (a site), t: the hint }. */
  function grabVerdict(g, tid) {
    const nm = fibName, on = tid != null && g.path.includes(tid);
    if (g.kind === 'site') return g.c0 && g.c.distanceTo(g.c0) > 6 ? { k: 'move', t: `Move ${nm(g.id)} here` } : { k: 'stay', t: `${nm(g.id)}: drag it where it stands` };
    if (g.kind === 'span') return tid == null ? { k: 'none', t: `RUN ${g.n}: drop it on a pole` } : on ? { k: 'already', t: `${nm(tid)} is already on RUN ${g.n}` } : { k: 'on', t: `Put ${nm(tid)} on RUN ${g.n}` };
    if (tid === g.id) return { k: 'stay', t: `${nm(g.id)} stays on RUN ${g.n}` };
    if (tid == null) return { k: 'off', t: `Take ${nm(g.id)} off RUN ${g.n}` };
    return on ? { k: 'already', t: `${nm(tid)} is already on RUN ${g.n}` } : { k: 'swap', t: `Swap: ${nm(tid)} on RUN ${g.n} in place of ${nm(g.id)}` };
  }
  /** While dragging: the span (or the two either side of the pole) bent to the finger, or to the pole it would go to (ringed). */
  function grabShow() {
    rtGq = 0; const g = rtGrab; rtGrabFx.clearLayers(); if (!g) return;
    if (g.sf === RT_DRW) { g.tid = g.kind === 'site' ? null : grabTarget(g); const v = grabVerdict(g, g.tid); g.v = v.k; rtHint(v.t); drawDrawing(); return; } // beta 6.7: on the Drawing, drawn there (drwEdPaint)
    const tid = grabTarget(g), v = grabVerdict(g, tid), by = new Map(routePts().map((p) => [p.id, p])), ll = (id) => { const p = by.get(id); return p ? [p.lat, p.lon] : null; };
    g.tid = tid; g.v = v.k; const fin = map.containerPointToLatLng(g.c), col = fibColor({ n: g.n }), A = ll(g.A), B = ll(g.B), mid = v.k === 'on' || v.k === 'swap' ? ll(tid) : v.k === 'stay' ? ll(g.id) : [fin.lat, fin.lng];
    if (A && B && mid) L.polyline(v.k === 'off' ? [A, B] : [A, mid, B], { pane: 'routePane', color: col, weight: 5, opacity: 0.95, dashArray: '9 7', lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(rtGrabFx);
    if (g.kind === 'pole' && ll(g.id)) L.circleMarker(ll(g.id), { pane: 'routePane', radius: 14, color: '#868e96', weight: 2.5, dashArray: '3 3', fill: false, interactive: false }).addTo(rtGrabFx);
    if (tid != null && ll(tid)) L.circleMarker(ll(tid), { pane: 'routePane', radius: 19, color: v.k === 'already' ? '#c92a2a' : v.k === 'stay' ? col : '#2f9e44', weight: 4, fill: false, interactive: false }).addTo(rtGrabFx);
    L.marker(fin, { pane: 'rtGrabPane', interactive: false, keyboard: false, icon: L.divIcon({ className: 'span-icon', iconSize: null, html: `<span class="rt-lift${g.kind === 'pole' ? ' pole' : ''}" style="color:${col}"></span>` }) }).addTo(rtGrabFx);
    rtHint(v.t);
  }
  /** Let go (cancel: Esc, a second finger, the touch taken away: nothing changes). */
  function grabEnd(cancel) {
    const g = rtGrab; rtGrab = null; cancelAnimationFrame(rtGq); rtGq = 0; rtEdge = null; rtGrabFx.clearLayers(); document.body.classList.remove('rt-grabbing'); rtHint(''); rtGestAt = Date.now(); rtApplyMode();
    if (g && g.sf === RT_DRW) drawDrawing();
    if (!g) return; if (cancel) { rtHint('Nothing changed', 1500); return; }
    if (g.kind === 'site') { drwSiteMove(g); return; } // beta 6.7
    grabDrop(g, grabTarget(g));
  }
  function grabDrop(g, tid) {
    const v = grabVerdict(g, tid), F = fibers(), f = F.find((x) => x.n === g.n), nm = fibName;
    if (!f || JSON.stringify(f.path) !== JSON.stringify(g.path)) { routeRefresh(); return; } // (the cable changed meanwhile: a Share came in)
    if (v.k === 'none' || v.k === 'stay') { rtHint('Nothing changed', 1500); return; }
    if (v.k === 'already') { toast(`${nm(tid)} is already on RUN ${f.n}: a cable goes through a pole once. Nothing changed`, 3500); return; }
    routeUndo.push(routeSnap()); let L2 = null, msg = '';
    if (v.k === 'on') { L2 = rtAttach(f, tid, F, f.path.indexOf(g.B)); msg = `${nm(tid)} put on RUN ${f.n}, between ${nm(g.A)} and ${nm(g.B)}`; }
    else if (v.k === 'off') { L2 = rtPassOff(f, g.id, F); msg = `${nm(g.id)} taken off RUN ${f.n}: straight from ${nm(g.A)} to ${nm(g.B)} now`; }
    else { const L1 = rtPassOff(f, g.id, F); L2 = rtAttach(f, tid, F, f.path.indexOf(g.B), L1 || undefined); msg = `RUN ${f.n} goes through ${nm(tid)} in place of ${nm(g.id)}`; }
    const still = g.kind === 'pole' ? F.filter((x) => x !== f && x.path.length > 1 && (x.path[0] === g.id || x.path[x.path.length - 1] === g.id)).map((x) => `RUN ${x.n} still ${x.path[0] === g.id ? 'starts' : 'ends'} at ${nm(g.id)}`) : []; // (a branch there)
    setRoute(L2, F); if (f.n === fibAdd) fibTouched = true; routeRefresh([tid, g.id, g.A, g.B].filter((x) => x != null));
    toast(`${msg}${still.length ? `; ${still.join('; ')}` : ''} (Undo takes it back)`, 4500);
  }
  function lpClear() { if (rtLp) { clearTimeout(rtLp.t); rtLp = null; } }
  /** beta 6.7: the points a point is linked to (its spans, and the cables through it), to draw them following it while it is moved. */
  function siteNb(id) { const out = new Set(); { const j = points.find((p) => p.id === id); if (isJn(j)) jnAtt(j).forEach((p) => out.add(p.id)); } /* (beta 6.9: a pull-off's or cross-over's messengers follow it too) */ links().forEach((l) => { if (l[0] === id) out.add(l[1]); else if (l[1] === id) out.add(l[0]); }); fibers().forEach((f) => f.path.forEach((x, i) => { if (x !== id) return; if (i > 0) out.add(f.path[i - 1]); if (i < f.path.length - 1) out.add(f.path[i + 1]); })); return [...out]; }
  /* ================= v2.42.22: ✎ Draw or ✋ Move =================
     ✎ Draw (Route opens in it; kept on this phone): one finger (the left button) draws, from anywhere. The line goes to the fiber in the
     bar, from its end (from the end to where the line starts: straight); from the fiber's other end it goes on from there; from a point
     in its middle the fiber is finished and a new one branches there. With no fiber in the bar: a new fiber (from a fiber's end: that
     fiber goes on). A tap adds a point the same way (rtTap). A second finger drops the line just begun: two fingers move and zoom the map
     (a pinch never draws). Mouse: the right or middle button, or Space + drag, moves the map; a right-click (no drag) undoes; the wheel
     zooms. ✋ Move: the map as usual; a tap on a pole shows its options in the bar. Route tools (⋯) and linking by pairs: as before (the
     map moves; the pins' own taps). ＋ Closure / ＋ Dummy NAP: the map zooms in on the pole; a second tap on it adds it. */
  const rtDrawing = () => routeMode && rtPenOn() && !rtTools && !rtPairs && !rtConf && !isAcc() && !jnPick && !odl; // ((beta 7.84) while a proposal is on the map a finger taps its poles and moves the map) (beta 6.9: while a pull-off's or cross-over's poles are tapped, one finger moves the map)
  function rtApplyMode() { const d = rtDrawing(); if (d) map.dragging.disable(); else map.dragging.enable(); map.getContainer().classList.toggle('rt-pen', d); $('drawCanvas').classList.toggle('rt-pen', d && drwEd); }
  function rtSetPen(on, ids) { if (rtPenOn() !== on) { S.routePen = on; persist(); } routeSel = null; if (!on) fibStartAt = null; rtPop = null; rtApplyMode(); routeRefresh(ids); if (on) rtTip(); }
  function rtTip() { // once on a phone: how to draw and move the map
    if (!routeMode || !rtPenOn() || S.routeTip) return; const e = $('rtHint'), fine = !!(window.matchMedia && matchMedia('(pointer: fine)').matches); clearTimeout(rtHintT);
    e.innerHTML = `<span>${fine ? 'Drag to draw · right-click undoes · right-drag or Space + drag moves the map' : 'One finger draws · two fingers move the map'}</span><button type="button" id="rtTipOk">OK</button>`; e.classList.add('tip'); e.hidden = false;
    $('rtTipOk').addEventListener('click', rtTipSeen);
  }
  function rtTipSeen() { const e = $('rtHint'); if (!e.classList.contains('tip')) return; S.routeTip = true; persist(); rtHint(''); }
  const rtHit = (c, r) => { const sf = rtSurf(), vis = sf.vis(); let best = null; routePts().forEach((p) => { if (vis && !vis.has(p.id)) return; const d = sf.pt([p.lat, p.lon]).distanceTo(c), rr = elemOf(p) === 'Pole' ? r : r + 8; if (d <= rr && (!best || d < best.d)) best = { id: p.id, d }; }); return best && best.id; }; // (a site, ODC, ODF or box: its icon is bigger)
  const rtNear = (ll, m) => { let best = null; routePts().forEach((p) => { const d = map.distance(ll, [p.lat, p.lon]); if (d <= m && (!best || d < best.d)) best = { id: p.id, d }; }); return best && best.id; }; // the point nearest a line's start, within the snap's reach
  /** ✋ Move: a tap on a pole: its options in the bar (again: closed). */
  function rtHandTap(id) { const t = points.find((p) => p.id === id); if (t && !ROUTE_ELS.includes(elemOf(t))) return; rtPop = null; spanSel = null; const was = routeSel; routeSel = routeSel === id ? null : id; routeRefresh([was, id]); }
  /** A tap on a point in Route, however it came (the gestures, a pin's own tap). */
  function rtTapAny(id) { if (jnPick) { jnPickTap(id); return; } /* beta 6.9: a pull-off's or cross-over's pole */ if (rtConf) { rtConfTap(id); return; } if (rtSplit != null && !rtTools) { rtSplitAt(rtSplit, id); return; } /* (stage 36, item 128) Split: the pole to split at */ if (rtTools && !rtPairs && fibAdd == null) { rtHandTap(id); return; } if (rtTools || rtPairs || rtPenOn()) routeTap(id); else rtHandTap(id); } // (Route tools: the pole's spans, as before)
  function rtLive(t) { const e = $('rtLive'); if (e) e.textContent = t; }
  function rtBegin(s) { // s: where the line starts. What it does to the fiber in the bar (another end, a branch) is done when it ends: a pinch changes nothing
    const F = fibers(), su = snapM(), kH = rtHit(rtSurf().pt(s), 26); let A = fibAdd != null ? F.find((x) => x.n === fibAdd) : null, f = null, at = fibAt, id = null, fin = null;
    const kS = A ? kH : kH || rtNear(s, 2 * su); // (with a fiber in the bar, only a start on a pole counts: its other end, its middle)
    if (A && A.path.length && kS && A.path.includes(kS)) { const e0 = A.path[0], e1 = A.path[A.path.length - 1], end = fibAt === 'start' ? e0 : e1;
      if (kS !== end) { if (A.path.length > 1 && (kS === e0 || kS === e1)) at = kS === e0 ? 'start' : 'end'; else { fin = A.n; A = null; } } } // its other end: from there; its middle: a branch (the fiber is finished)
    if (A) { f = A; id = A.path.length ? (at === 'start' ? A.path[0] : A.path[A.path.length - 1]) : kS; }
    else if (fin == null && fibStartAt != null) id = fibStartAt;
    else if (kS) { id = kS; at = 'end'; } // v2.42.24: never goes on with a cable (Continue does)
    routeSel = null; spanSel = null; rtPop = null; renderRtPop(); rtTipSeen();
    const col = f ? fibColor(f) : fibColor({ n: nextFibN(F) });
    rtDraft = { id, f: f ? f.n : null, at, fin, ll: [{ lat: s.lat, lon: s.lng }], su, col };
    rtDraftLayer.clearLayers(); rtDraft.trail = L.polyline([[s.lat, s.lng]], { pane: 'routePane', color: col, weight: 3, opacity: 0.45, interactive: false }).addTo(rtDraftLayer);
    rtDraft.prev = L.polyline([], { pane: 'routePane', color: col, weight: 6, opacity: 0.9, dashArray: '10 7', interactive: false }).addTo(rtDraftLayer); rtDraft.rings = L.layerGroup().addTo(rtDraftLayer);
  }
  function rtAddPt(latlng) {
    const d = rtDraft; if (!d) return; const q = { lat: latlng.lat, lon: latlng.lng }, last = d.ll[d.ll.length - 1];
    if (last && rtSurf().pt([last.lat, last.lon]).distanceTo(rtSurf().pt(latlng)) < 3) return;
    d.ll.push(q); d.trail.setLatLngs(d.ll.map((x) => [x.lat, x.lon]));
    if (!rtPq) rtPq = requestAnimationFrame(() => { rtPq = 0; if (!rtDraft) return; const seq = snapSeq(rtDraft.id, rtDraft.ll, rtDraft.su), by = new Map(routePts().map((p) => [p.id, p]));
      rtDraft.prev.setLatLngs(seq.map((x) => by.get(x)).filter(Boolean).map((p) => [p.lat, p.lon])); rtDraft.rings.clearLayers();
      seq.forEach((x) => { const p = by.get(x); if (p) L.circleMarker([p.lat, p.lon], { pane: 'routePane', radius: 13, color: rtDraft.col, weight: 3, fill: false, interactive: false }).addTo(rtDraft.rings); });
      rtLive(`✎ ${rtDraft.f != null ? `RUN ${rtDraft.f}` : 'New cable'} · ${seq.length} point${seq.length === 1 ? '' : 's'}`); rtDraft.seq = seq; if (drwEd) drawDrawing(); }); // (beta 6.7: on the Drawing, drawn there)
    if (drwEd) drawDrawing();
  }
  function rtDrop() { rtDraft = null; cancelAnimationFrame(rtPq); rtPq = 0; rtDraftLayer.clearLayers(); if (routeMode) renderRtBar(lastR || routeModel()); if (drwEd) drawDrawing(); }
  function rtStrokeEnd() {
    const d = rtDraft; rtDraft = null; cancelAnimationFrame(rtPq); rtPq = 0; rtDraftLayer.clearLayers(); if (drwEd) drawDrawing();
    if (!d) return; if (d.fin != null && fibAdd === d.fin) rtFinish(); // a line from the middle of the fiber in the bar: it is finished, a branch starts
    const seq = snapSeq(d.id, d.ll, d.su), F = fibers(), f = d.f != null ? F.find((x) => x.n === d.f) : null;
    if (f) {
      const have = new Set(f.path), add = seq.slice(f.path.length && d.id != null ? 1 : 0).filter((x) => !have.has(x));
      if (!add.length) { rtActivate(f.n, d.at); toast(`No pole within ${d.su} m of the line`, 2200); routeRefresh(); return; }
      routeUndo.push(routeSnap()); const way = !f.path.length ? add : d.at === 'start' ? add.slice().reverse().concat(f.path) : f.path.concat(add);
      f.path = way; setRoute(f.ex ? null : linksFor(way, f.cab), F); rtActivate(f.n, d.at); fibTouched = true; routeRefresh(add);
      return;
    }
    if (seq.length < 2) { toast(`No pole within ${d.su} m of the line`, 2200); routeRefresh(); return; }
    rtOpenSheet({ seq, from: seq[0] }); // v2.42.24: which new cable this line is (its type first)
  }
  /* beta 6.7: Route's gestures on a surface: the map, or the Drawing's canvas while its Edit route is on (one surface in use at a time,
     one state). A surface: el; on(): Route is edited there now; ll(c) / pt(ll): the spot of a point of it (CSS px) / the point of a
     spot; panBy([dx, dy]); room(): the px its bar takes { r: at the right, b: at the foot }; vis(): the ids drawn on it (null: all);
     handle(e, c): the cable handle pressed ({ n, a, b }) or null; pins: its points have taps of their own (the map's Leaflet pins). */
  const RT_MAP = { name: 'map', el: map.getContainer(), pins: true, on: () => routeMode && !isAcc() && !drwEd && !odl, // (odl, beta 7.84: a proposal's poles are tapped)
    ll: (c) => map.containerPointToLatLng(c), pt: (ll) => map.latLngToContainerPoint(ll), panBy: (o) => map.panBy(o, { animate: false }), vis: () => null,
    room: () => { const bar = $('rtBar'), on = !!bar && !bar.hidden, side = on && deskOn(), mc = map.getContainer(); // (2.44.4: on a computer the bar is a panel down the right side, over the map, not along its foot)
      return { r: side ? Math.max(0, mc.getBoundingClientRect().right - bar.getBoundingClientRect().left) : 0, b: on && !side ? bar.getBoundingClientRect().height + 92 : 0 }; },
    handle: (e) => { const gh = e.target && e.target.closest ? e.target.closest('.rt-grab') : null; return gh ? { n: +gh.dataset.n, a: gh.dataset.a, b: gh.dataset.b } : null; } };
  const RT_DRW = { name: 'drawing', el: $('drawCanvas'), pins: false, on: () => routeMode && !isAcc() && drwEd && !!drw && !!drw.view,
    ll: (c) => { const d = window.devicePixelRatio || 1, v = drw.view, cv = $('drawCanvas'), q = C.utmInverse(v.cx + (c.x * d - cv.width / 2) / v.sc, v.cy - (c.y * d - cv.height / 2) / v.sc, drw.zone, !!drw.south); return L.latLng(q[0], q[1]); },
    pt: (ll) => { const d = window.devicePixelRatio || 1, la = ll.lat != null ? ll.lat : ll[0], lo = ll.lng != null ? ll.lng : ll.lon != null ? ll.lon : ll[1], u = C.utmForward(la, lo, drw.zone, la < 0), p = drwPx([u.E, u.N]); return L.point(p[0] / d, p[1] / d); },
    panBy: (o) => { const d = window.devicePixelRatio || 1; drw.view.cx += o[0] * d / drw.view.sc; drw.view.cy -= o[1] * d / drw.view.sc; drawDrawing(); },
    vis: () => { if (!drw) return null; if (!drw.visIds) drw.visIds = new Set(drw.items.map((it) => it.p.id)); return drw.visIds; }, // (the points on the Drawing: not those hidden from the exports)
    room: () => { const w = $('drawWrap'), bar = [$('rtBar'), $('routeBar')].find((b) => b && !b.hidden && w.contains(b)); if (!bar) return { r: 0, b: 0 }; const W = w.getBoundingClientRect(), r = bar.getBoundingClientRect();
      return deskOn() ? { r: Math.max(0, W.right - r.left), b: 0 } : { r: 0, b: Math.max(0, W.bottom - r.top) + 8 }; },
    handle: (e, c) => (drw && drw.edH ? drw.edH.find((h) => Math.hypot(h.x - c.x, h.y - c.y) <= h.r) || null : null) };
  function rtSurf() { return drwEd ? RT_DRW : RT_MAP; } // the surface Route is on
  function rtGest(sf) { // the gestures on a surface in Route
    const mc = sf.el, cpt = (e) => { const r = mc.getBoundingClientRect(); return L.point(e.clientX - r.left, e.clientY - r.top); }, mine = (o) => !!o && o.sf === sf;
    mc.addEventListener('pointerdown', (e) => {
      if (!sf.on()) return;
      if (e.pointerType !== 'mouse' && e.isPrimary) { rtPtrs.clear(); rtMulti = false; } // a new touch: a finger whose lift was lost is forgotten
      rtPtrs.add(e.pointerId);
      if (e.pointerType !== 'mouse' && rtPtrs.size > 1) { rtMulti = true; lpClear(); if (rtGrab) grabEnd(true); if (rtPress) { rtPress = null; rtEdge = null; if (rtDraft) rtDrop(); } return; } // two fingers: the map's (Leaflet's pinch); the line just begun is dropped (a cable picked up: put back)
      if (rtMulti || rtGrab) return;
      if (e.pointerType === 'mouse' && (e.button === 1 || e.button === 2 || (e.button === 0 && rtSpace && rtDrawing()))) { rtMpan = { sf, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, btn: e.button, moved: false }; mc.classList.add('rt-panning'); e.preventDefault(); return; }
      if (e.button > 0) return;
      const c = cpt(e), gh = sf.handle(e, c); // grab the cable: a handle picks up its span at once
      if (gh && grabStart({ kind: 'span', n: gh.n, a: gh.a, b: gh.b }, e.pointerId, e.pointerType, c)) { e.preventDefault(); e.stopPropagation(); return; }
      rtPress = { sf, pid: e.pointerId, s: c, c, moved: false, draw: rtDrawing(), type: e.pointerType };
      if (rtPress.draw) e.preventDefault();
      lpClear(); const g = grabAt(c, e.pointerType !== 'mouse'); // a long press on a cable, or on a pole one goes through, picks it up
      if (g) { const pid = e.pointerId; rtLp = { pid, t: setTimeout(() => { const p = rtPress; rtLp = null; if (!p || p.pid !== pid || p.moved || rtMulti || rtDraft) return; grabStart(g, pid, p.type, p.c); }, RT_LP_MS[g.kind === 'site' ? 'pole' : g.kind]) }; }
    }, true);
    window.addEventListener('pointermove', (e) => {
      if (mine(rtMpan) && e.pointerType === 'mouse') { if (!e.buttons) { up(e, true); return; } // (let go outside the window)
        sf.panBy([rtMpan.x - e.clientX, rtMpan.y - e.clientY]); rtMpan.x = e.clientX; rtMpan.y = e.clientY; if (Math.hypot(e.clientX - rtMpan.x0, e.clientY - rtMpan.y0) > 4) rtMpan.moved = true; return; }
      if (mine(rtGrab) && e.pointerId === rtGrab.pid) { if (rtGrab.type === 'mouse' && !e.buttons) { up(e, true); return; } const c = cpt(e); grabMove(c); edgeAt(c); return; } // grab the cable: the span bends to the finger
      if (!mine(rtPress) || e.pointerId !== rtPress.pid) return;
      if (rtPress.type === 'mouse' && !e.buttons) { up(e); return; }
      const c = cpt(e); rtPress.c = c;
      if (!rtPress.moved) { if (c.distanceTo(rtPress.s) < (rtPress.type === 'mouse' ? 5 : 10)) return; rtPress.moved = true; lpClear(); if (rtPress.draw) rtBegin(sf.ll(rtPress.s)); }
      if (!rtPress.draw || !rtDraft) return;
      rtAddPt(sf.ll(c)); edgeAt(c);
    }, true);
    function edgeAt(c) {
      const W = mc.clientWidth, H = mc.clientHeight, M = 34, room = sf.room();
      const dx = c.x < M ? -1 : c.x > W - room.r - M ? 1 : 0, dy = c.y < M ? -1 : c.y > H - room.b - M ? 1 : 0; // near an edge the map moves that way (the part of the map the bar leaves)
      rtEdge = dx || dy ? [dx, dy] : null; if (rtEdge && !rtEdgeRaf) rtEdgeRaf = requestAnimationFrame(edgeTick);
    }
    function edgeTick() { rtEdgeRaf = 0; if (!rtEdge) return; // (a line drawn, or a cable picked up)
      if (mine(rtGrab)) { sf.panBy([rtEdge[0] * 7, rtEdge[1] * 7]); grabMove(rtGrab.c); }
      else if (mine(rtPress) && rtDraft) { sf.panBy([rtEdge[0] * 7, rtEdge[1] * 7]); rtAddPt(sf.ll(rtPress.c)); }
      else return;
      rtEdgeRaf = requestAnimationFrame(edgeTick); }
    const up = (e, cancel) => {
      rtPtrs.delete(e.pointerId);
      if (mine(rtGrab) && e.pointerId === rtGrab.pid) { if (!rtPtrs.size) rtMulti = false; rtPress = null; grabEnd(!!cancel); return; } // grab the cable: let go
      if (e.pointerId === rtGrabDead) { rtGrabDead = null; rtGestAt = Date.now(); } // (the button let go after Esc: not a click on a pole)
      if (rtLp && rtLp.pid === e.pointerId) lpClear();
      if (mine(rtMpan) && e.pointerType === 'mouse') { const m = rtMpan; rtMpan = null; mc.classList.remove('rt-panning'); rtGestAt = Date.now(); if (m.btn === 2 && !m.moved && !cancel && rtDrawing()) rtUndo(); return; } // ✎ a right-click: undo
      if (!rtPtrs.size) rtMulti = false;
      if (!mine(rtPress) || e.pointerId !== rtPress.pid) return;
      const p0 = rtPress; rtPress = null; rtEdge = null;
      if (cancel) { if (rtDraft) rtDrop(); return; }
      if (p0.moved) { if (p0.draw) { rtGestAt = Date.now(); rtStrokeEnd(); } return; }
      if (sf.pins) { // the map: in Route tools and linking by pairs, the pins' own taps, as before
        if (rtTools || rtPairs) return;
        const id = rtHit(p0.s, p0.type === 'mouse' ? 14 : 24);
        if (id || p0.draw || rtConf) rtGestAt = Date.now(); // (✋ a tap off the poles: a span's own tap)
        if (id) { rtTapAny(id); return; }
        if (!rtConf && fibAdd == null && !jnPick) { const hit = rtCableAt(p0.s, p0.type !== 'mouse'); if (hit || rtPick || rtSplit != null) rtGestAt = Date.now(); // (stage 36, item 128) a tap on a cable picks it (✎ and ✋); off the cables: none picked
          if (hit) rtPickSet(hit.n != null ? { n: hit.n } : { loose: hit.loose }, hit.s ? [hit.s.ia, hit.s.ib] : null); else if (rtPick || rtSplit != null) rtPickSet(null); }
        return; }
      rtGestAt = Date.now(); // beta 6.7, the Drawing: its points have no taps of their own; a tower to place; a cable tapped (✋, Route tools) shows its spans
      if (jnPick) { const jid = rtHit(p0.s, p0.type === 'mouse' ? 14 : 24); if (jid) jnPickTap(jid); return; } // beta 6.9: a pull-off's or cross-over's pole
      if (drwSiteArm) { drwSitePlace(sf.ll(p0.s)); return; }
      const id = rtHit(p0.s, p0.type === 'mouse' ? 14 : 24);
      if (id) rtTapAny(id); else if ((!p0.draw || rtTools || fibAdd == null) && !rtConf && !rtPairs) drwTapCable(p0.s); // ((stage 36, item 128) ✎ too, with no cable in the bar: it picks the cable)
    };
    window.addEventListener('pointerup', (e) => up(e), true); window.addEventListener('pointercancel', (e) => up(e, true), true);
    mc.addEventListener('contextmenu', (e) => { if (sf.on() || (sf === RT_MAP && routeMode)) e.preventDefault(); }); // (✎: a right-click undoes, on its release above)
    mc.addEventListener('touchmove', (e) => { if (sf.on() && (rtDrawing() || rtGrab) && e.cancelable) e.preventDefault(); }, { passive: false }); // ✎: a finger's moves are the line's from the start (no scroll begins), so a second finger's pinch is still the map's
  }
  rtGest(RT_MAP); rtGest(RT_DRW);
  (() => { // the keys in Route (on the map, or on the Drawing in its Edit route)
    const spaceOk = (t) => !(t && t.closest && t.closest('#rtBar, #rtPop, #routeBar, [role=dialog], dialog')) && (drwEd ? stack[stack.length - 1] === 'drawing' : !(t && t.closest && t.closest('section.sheet')) && !document.querySelector('section.sheet:not([hidden])'));
    const spaceCls = (on) => [RT_MAP.el, RT_DRW.el].forEach((el) => el.classList.toggle('rt-spacepan', on && el === rtSurf().el));
    document.addEventListener('keydown', (e) => {
      if (!routeMode || /^(INPUT|SELECT|TEXTAREA)$/.test((e.target && e.target.tagName) || '')) return;
      if (e.key === ' ' && spaceOk(e.target)) { if (!rtSpace) { rtSpace = true; spaceCls(true); } e.preventDefault(); return; } // Space + drag moves the map (a focused map button is not pressed)
      if (e.key === 'Escape') { if (rtGrab) { rtGrabDead = rtGrab.pid; grabEnd(true); return; } if (drwSiteArm) { drwSiteArm = null; rtHint(''); return; } if (rtDraft) return; if (rtConf) rtConfCancel(); else if (rtPop) { rtPop = null; rtSheetClose(); renderRtPop(); } else if (fibStartAt != null || fibNew) { fibStartAt = null; fibNew = false; routeRefresh(); } else if (fibAdd != null) rtFinish(); else if (routeSel) { const w = routeSel; routeSel = null; routeRefresh([w]); } else if (rtSplit != null) { rtSplit = null; renderRtBar(lastR || routeModel()); } else if (rtPick) rtPickSet(null); } // ((stage 36, item 128) Split, then the cable picked)
      if (e.key === 'Enter' && rtConf && !(e.target && e.target.closest && e.target.closest('button'))) { e.preventDefault(); rtConfirm(); }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); rtUndo(); }
    });
    document.addEventListener('keyup', (e) => { if (e.key === ' ' && rtSpace) { rtSpace = false; spaceCls(false); e.preventDefault(); } });
    window.addEventListener('blur', () => { rtSpace = false; spaceCls(false); });
    map.on('movestart', () => { if (rtPop && rtPop !== 'newcab' && !drwEd) { rtPop = null; renderRtPop(); } }); // (v2.42.24: the New cable sheet stays; beta 6.7: the hidden map moving under the Drawing closes nothing)
  })();
  /* ================= beta 6.7: Edit the route on the Drawing =================
     The owner: "add on the Drawing what is only on the map's editors: the fiber route, and the tower / OLT / ODC location; the user is
     tired of going back to the map and then the Drawing to check the cable". ✎ on the Drawing (its tools, lower right) turns Route on
     right there: the Route bar (✋ / ✎, ＋ New cable, the cable in the bar, ↶, Done; on a computer a panel at the Drawing's right) sits
     on the Drawing, and Route's own code does the work there (rtGest on RT_DRW): one finger draws a cable along the poles, two fingers
     move and zoom the Drawing, a tap puts a pole on the cable in the bar or takes it off, the white dots and a long press grab a cable,
     the New cable sheet asks its type. Each change is saved as on the map, and the Drawing is drawn anew at once (the plan as it will
     export). ＋ Tower · OLT · ODC: a tap where it stands, then its record for its name (as the map's ＋ pin); a long press on a tower,
     OLT or ODC drags it to its place. ↶ takes back each. Done, ✎ again or Back ends it. */
  const DRW_MOVE = (p) => { const el = elemOf(p); return el === 'Site' || el === 'ODC' || !!JN[el] || (el === 'Pole' && p.source === 'map' && (p.status === 'Proposed' || p.status === 'New')); }; // what a long press moves on the Drawing (beta 6.9: + a pull-off or cross-over, and a proposed pole placed by hand)
  const drwEdHome = new Map(); let drwEdQ = 0;
  function drwEdById(id) { if (!drw) return null; if (!drw.byId) drw.byId = new Map(drw.items.map((it) => [String(it.p.id), it])); return drw.byId.get(String(id)) || null; }
  function drwEditSet(on) {
    if (!!on === drwEd) return;
    if (on && drw && (drw.plan === 'b' || drw.plan === 'm')) { toast('Edit the RTA plan: the proposed poles follow it', 3500); drwPlanAB('a'); } // ((beta 7.24, RTA strategy) the route is edited on the RTA plan)
    if (on && !permGate('edit', 'route')) return; // (beta 7.16, Permissions) ✎ Edit route on the Drawing is Drawing editing (the map's Route is the survey's)
    if (!on) { if (drwEdWas) { drwEdEnd(); routeRefresh(); } else setRouteMode(false); return; } // (Route on the map before: it stays on, back on the map)
    if (!drw || !drawOn()) return;
    { const lk = tmHooks.locked ? tmHooks.locked() : ''; if (lk) { toast(lk, 6500); return; } } // (an accepted task, as the map's route button)
    if (routePts().length < 2) { toast('Capture at least two poles first'); return; }
    drwEdWas = routeMode; drwEd = true; drwSiteArm = null; drwSiteWait = null; drw.sel = null; drw.edSig = drwEdSig();
    const w = $('drawWrap'); ['routeBar', 'rtPop', 'rtBar', 'rtHint'].forEach((id) => { const el = $(id); drwEdHome.set(id, { p: el.parentNode, nx: el.nextSibling }); w.appendChild(el); }); // (in the Drawing: a record opened over it covers them)
    $('drawing').classList.add('drwedit'); $('drawEdit').setAttribute('aria-pressed', 'true'); drwEdUi(); LOG.info('draw.edit', { on: true });
    if (!routeMode) setRouteMode(true); else { rtTools = false; routeRefresh(); }
    rtApplyMode(); drawDrawing(); drwEdTip();
  }
  function drwEdEnd() {
    if (!drwEd) return; drwEd = false; drwSiteArm = null; drwSiteWait = null; cancelAnimationFrame(drwEdQ); drwEdQ = 0;
    if (jnPick && jnPick.surf === 'drawing') { jnPick = null; $('jnBar').hidden = true; } // beta 6.9: a pull-off's or cross-over's poles were being tapped
    if (rtGrab) grabEnd(true); if (rtDraft) rtDrop(); rtPress = null; rtMpan = null; lpClear();
    drwEdHome.forEach((h, id) => { const el = $(id); if (h.nx && h.nx.parentNode === h.p) h.p.insertBefore(el, h.nx); else h.p.appendChild(el); }); drwEdHome.clear();
    $('drawing').classList.remove('drwedit'); $('drawEdit').setAttribute('aria-pressed', 'false'); RT_DRW.el.classList.remove('rt-panning', 'rt-pen'); rtHint(''); LOG.info('draw.edit', { on: false });
    if (drw) { drw.selRun = null; drw.edH = []; if (!$('drawing').hidden) { setWhat(deskOn() && S.drwWhatDesk !== false, false); $('drawHint').hidden = !!S.drawHintOff; drawDrawing(); } }
    rtApplyMode();
  }
  function drwEdUi() { if (!drwEd) return; setWhat(false, false); $('drawHint').hidden = true; $('drawInfo').hidden = true; }
  /** What the Drawing is drawn from: the route (its time), the records (how many, the latest change, where they are), the Undo steps. */
  function drwEdSig() { const P = projPoints(); let mx = '', s = 0; P.forEach((p) => { const u = String(p.updated || ''); if (u > mx) mx = u; s += (+p.lat || 0) + (+p.lon || 0); }); return `${pmeta().linksAt || ''}|${P.length}|${mx}|${s.toFixed(7)}|${routeUndo.length}`; }
  /** After Route redrew (a change, or only a tap): the Drawing drawn anew where it looks when what it shows changed, else again. */
  function drwEdSoon() {
    if (drwEdQ) return; drwEdQ = requestAnimationFrame(() => { drwEdQ = 0; if (!drwEd || !drw) return;
      if (drwSiteWait && !stack.includes('editor')) { const w = drwSiteWait; drwSiteWait = null; const nw = projPoints().filter((p) => !w.ids.has(p.id) && (DRW_MOVE(p) || elemOf(p) === 'Pole')); if (nw.length === 1) { routeUndo.push({ add: nw[0].id }); renderRtBar(lastR || routeModel());
        if (elemOf(nw[0]) === 'Pole') { const id = nw[0].id; setTimeout(() => guard(() => ppOnCable(id, w.tol || 8), 'Not put on the cable'), 0); }
        else if (isJn(nw[0])) { const id = nw[0].id; setTimeout(() => guard(() => jnPlaced(id, 'drawing', w.tol || 8), 'Not put on the cable'), 0); } } } // (its record saved: ↶ takes it off again; beta 6.8: a proposed pole on a span: on its cable?; beta 6.9: a pull-off or cross-over: on its cable, then its poles)
      const sig = drwEdSig(); if (sig === drw.edSig) { drawDrawing(); return; }
      const old = drw, view = old.view ? { ...old.view } : null; openDrawing(true, view); if (!drw || drw === old) return;
      if (view) drw.view = view; drw.labels = old.labels; drw.mapKind = old.mapKind; drw.under = old.under; drw.underKey = old.underKey; drw.edSig = sig;
      $('drawLabels').setAttribute('aria-pressed', String(drw.labels)); drwEdUi(); drawDrawing(); });
  }
  /** ✋ (or Route tools) on the Drawing: a cable tapped, as a span tapped on the map: its spans and runs in Route tools, its cable lit. (stage 36,
      item 128) Else (✎ with no cable in the bar too): the cable picked, its card in the bar. */
  function drwTapCable(c) {
    if (!drw) return; const d = window.devicePixelRatio || 1, t = [c.x * d, c.y * d], seg = (a, b) => { const vx = b[0] - a[0], vy = b[1] - a[1], u = Math.max(0, Math.min(1, ((t[0] - a[0]) * vx + (t[1] - a[1]) * vy) / (vx * vx + vy * vy || 1))); return Math.hypot(a[0] + vx * u - t[0], a[1] + vy * u - t[1]); };
    let sp = null; drw.spans.forEach((x) => { const dd = seg(drwPx(x.a), drwPx(x.b)); if (dd < 16 * d && (!sp || dd < sp.dd)) sp = { dd, x }; });
    let bc = null; (drw.hitL || []).forEach(({ n, lines }) => lines.forEach((L0) => { for (let k = 1; k < L0.length; k++) { const dd = seg(L0[k - 1], L0[k]); if (dd < 16 * d && (!bc || dd < bc.dd)) bc = { dd, n }; } }));
    if (rtTools || fibAdd != null) { if (!sp) return; spanSel = [sp.x.sp.ia, sp.x.sp.ib]; routeSel = null; rtTools = true; if (fibAdd == null && bc) fibSel = bc.n; routeRefresh(); return; } // (Route tools, or a cable in the bar: its span's details, as before)
    const s1 = sp ? [sp.x.sp.ia, sp.x.sp.ib] : null; // (stage 36, item 128) the cable tapped picked, as on the map (its card in the bar; lit on the Drawing)
    if (bc) rtPickSet({ n: bc.n }, s1); else if (sp && !(sp.x.sp.fibers && sp.x.sp.fibers.length)) rtPickSet({ loose: sp.x.sp.cable || '' }, s1); else if (rtPick || rtSplit != null) rtPickSet(null);
  }
  /** Paints on the Drawing what Route shows on the map: the end the cable in the bar goes on from, the poles it passes, a line being
      drawn and the poles it snaps to, the cable handles (white dots, clear of every point's own tap), what is being dragged. */
  function drwEdPaint(g, d) {
    drw.edH = []; if (!routeMode) return;
    const P = (id) => { const it = drwEdById(id); return it ? drwPx(it.xy) : null; }, LP = (la, lo) => { const u = C.utmForward(la, lo, drw.zone, la < 0); return drwPx([u.E, u.N]); };
    const ring = (p, r, col, w, dash) => { if (!p) return; g.save(); g.strokeStyle = col; g.lineWidth = w * d; g.setLineDash(dash ? dash.map((x) => x * d) : []); g.beginPath(); g.arc(p[0], p[1], r * d, 0, 2 * Math.PI); g.stroke(); g.restore(); };
    const line = (pts, col, w, dash, al) => { const q = pts.filter(Boolean); if (q.length < 2) return; g.save(); g.globalAlpha = al == null ? 1 : al; g.strokeStyle = col; g.lineWidth = w * d; g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash(dash ? dash.map((x) => x * d) : []); g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); g.restore(); };
    const dot = (p, col, r) => { if (!p) return; g.save(); g.fillStyle = '#fff'; g.strokeStyle = col; g.lineWidth = 3 * d; g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 4 * d; g.beginPath(); g.arc(p[0], p[1], r * d, 0, 2 * Math.PI); g.fill(); g.shadowBlur = 0; g.stroke(); g.restore(); };
    const R = lastR, F = R && R.fib ? R.fib : null, A = fibAdd != null && F ? F.list.find((f) => f.n === fibAdd) : null, G = rtGrab && rtGrab.sf === RT_DRW ? rtGrab : null;
    if (rtPick && rtPick.loose != null && fibSel == null) drw.spans.forEach(({ sp }) => { if (!(sp.fibers && sp.fibers.length) && (sp.cable || '') === rtPick.loose) line([P(sp.ia), P(sp.ib)], '#fab005', 14, null, 0.5); }); // (stage 36, item 128) the spans on no RUN picked, lit as on the map
    if (A && A.path.length && !G) ring(P(fibAt === 'start' ? A.path[0] : A.path[A.path.length - 1]), 17, fibColor(A), 3.5); // the end it goes on from (draw from it)
    if (A && !rtDraft && !G) fibPasses(A, F.by).forEach((id) => ring(P(id), 13, '#e8590c', 2, [3, 3])); // the poles it passes: a tap puts one on
    if (routeSel) ring(P(routeSel), 15, '#17202a', 3);
    if (fibStartAt != null) ring(P(fibStartAt), 16, '#1b3a6b', 3, [5, 4]);
    if (rtConf) { ring(P(rtConf.id), 24, '#1c7ed6', 3); }
    if (rtSheet && rtSheet.seq && rtSheet.seq.length > 1) line(rtSheet.seq.map(P), fibColor({ n: nextFibN() }), 6, [10, 7], 0.85); // the New cable sheet: the poles drawn
    const n = rtGrabN(), gf = n != null && F && !rtDraft && !G ? F.list.find((f) => f.n === n) : null;
    if (gf) { const hr = grabR(), tapR = rtCoarse() ? 24 : 14, pts = drw.items.map((it) => ({ q: drwPx(it.xy), r: (tapR + (it.el === 'Pole' ? 0 : 8) + hr + 2) * d }));
      for (let j = 1; j < gf.path.length; j++) { const a = P(gf.path[j - 1]), b = P(gf.path[j]); if (!a || !b) continue; let at = null;
        for (const t of [0.5, 0.42, 0.58, 0.34, 0.66, 0.26, 0.74]) { const q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; if (pts.every((p) => Math.hypot(p.q[0] - q[0], p.q[1] - q[1]) >= p.r)) { at = q; break; } }
        if (!at) continue; dot(at, fibColor(gf), 7); drw.edH.push({ x: at[0] / d, y: at[1] / d, r: hr, n: gf.n, a: gf.path[j - 1], b: gf.path[j] }); } }
    if (rtDraft) { line(rtDraft.ll.map((q) => LP(q.lat, q.lon)), rtDraft.col, 3, null, 0.45); const sq = (rtDraft.seq || []).map(P); line(sq, rtDraft.col, 6, [10, 7], 0.9); sq.forEach((p) => ring(p, 13, rtDraft.col, 3)); }
    if (G) { const fin = [G.c.x * d, G.c.y * d], col = G.kind === 'site' ? '#1c7ed6' : fibColor({ n: G.n });
      if (G.kind === 'site') { (G.nb || []).forEach((id) => line([P(id), fin], '#495057', 3, [8, 6], 0.9)); ring(P(G.id), 15, '#868e96', 2.5, [3, 3]); dot(fin, col, 11); }
      else { const v = G.v, mid = v === 'on' || v === 'swap' ? P(G.tid) : v === 'stay' ? P(G.id) : fin;
        line(v === 'off' ? [P(G.A), P(G.B)] : [P(G.A), mid, P(G.B)], col, 5, [9, 7], 0.95);
        if (G.kind === 'pole') ring(P(G.id), 14, '#868e96', 2.5, [3, 3]);
        if (G.tid != null) ring(P(G.tid), 19, v === 'already' ? '#c92a2a' : v === 'stay' ? col : '#2f9e44', 4);
        dot(fin, col, G.kind === 'pole' ? 11 : 9); } }
  }
  /** ＋ Tower · OLT · ODC on the Drawing: which, then a tap where it stands; its record opens for its name (as the map's ＋ pin).
      beta 6.8: and a proposed pole (no photo: "it will only be plotted during plan drawing"); tapped on a cable's span, it is offered
      onto that cable once its record is saved (ppOnCable). (beta 7.9, Add Pin): ＋ Add Pin, the map's list (pinAsk). */
  async function drwSiteAsk() {
    const x = await pinAsk('draw'); if (!x || !drwEd) return; drwSiteArm = { el: x.el, kind: x.k, pin: x }; // (beta 6.9: + a pull-off or cross-over; (beta 7.9, Add Pin): every kind)
    const w = x.n.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase()); // (tower, closure, dummy NAP box, LCP, ODC…)
    rtHint(x.el === 'Pole' ? 'Tap the Drawing where the pole goes (on a cable: on its line). Esc: cancel' : JN[x.el] ? `Tap the cable at the corner where the ${JN[x.el].name} goes. Esc: cancel` : x.el === 'NAP' || x.el === 'Closure' ? `Tap the pole the ${w} goes on (Esc: cancel)` : `Tap the Drawing where the ${w} ${x.el === 'Site' || x.el === 'ODC' ? 'stands' : 'goes'} (Esc: cancel)`);
  }
  function drwSitePlace(ll) {
    const a = drwSiteArm; drwSiteArm = null; rtHint(''); if (!a || !ll) return;
    const d = window.devicePixelRatio || 1, tol = drw && drw.view ? Math.min(25, Math.max(3, 20 * d / drw.view.sc)) : 8; // (beta 6.8: a pole tapped within 20 px of a cable's span: on it)
    drwSiteWait = { ids: new Set(points.map((p) => p.id)), tol }; LOG.info('draw.site.add', { el: a.el, k: a.kind });
    openEditor({ ...pinOpts(a.pin), lat: ll.lat, lon: ll.lng, source: 'map', takenAt: new Date().toISOString(), note: a.el === 'Pole' || JN[a.el] ? 'Placed on the Drawing · no photo needed' : 'Placed on the Drawing · photo optional' }).catch((e) => { LOG.warn('draw.site.add', errInfo(e)); drwSiteWait = null; });
  }
  /** A tower, OLT or ODC let go where it was dragged on the Drawing: its record's place (pin adjusted), with ↶. */
  async function drwSiteMove(g) {
    const p = points.find((x) => x.id === g.id); if (!p) return; const to = RT_DRW.ll(g.c), dm = haversine(p, { lat: to.lat, lon: to.lng });
    if (g.v !== 'move' || dm < 0.5) { rtHint('Nothing changed', 1500); return; }
    { const lk = tmHooks.locked ? tmHooks.locked(p.id, 'edit') : ''; if (lk) { toast(lk, 6500); return; } }
    const prev = JSON.parse(JSON.stringify(p)), rec = { ...p, lat: +to.lat.toFixed(7), lon: +to.lng.toFixed(7), adjusted: true, updated: new Date().toISOString(), updatedBy: byLine() };
    try { await dbPut('points', rec); } catch (e) { toast('Could not save: try again', 3500); return; }
    const i = points.findIndex((x) => x.id === p.id); if (i >= 0) points[i] = rec; changedAfterApproval(rec.project, 'record'); routeUndo.push({ rec: prev });
    renderPoles(); toast(`${recName(rec) || elemOf(rec)} moved ${fmtLen(dm)} (Undo puts it back)`, 3500);
  }
  /** ↶ of a tower, OLT or ODC placed on the Drawing: off again (its record, its spans and cables, as Delete in its record). */
  async function drwSiteUnadd(id) {
    const rec = points.find((p) => p.id === id); if (!rec) return;
    await dbDel('points', id); await deletePhotosIfUnused(allPids(rec), new Set([id])); points = points.filter((p) => p.id !== id);
    if (links().some(([x, y]) => x === id || y === id) || fibers().some((f) => f.path.includes(id))) { const q = routeDrop(new Set([id]), links(), fibers()); setRoute(q.l, q.f); } // (beta 6.8: a cable through it stays joined)
    S.meta = S.meta || {}; const m = { ...(S.meta[rec.project] || {}) }; m.gone = { ...(m.gone || {}), [id]: new Date().toISOString() }; S.meta[rec.project] = m; persist(); // (its deletion goes with the next share)
    changedAfterApproval(rec.project, 'delete'); toast(`${recName(rec) || elemOf(rec)} taken off again`, 2500);
  }
  /** beta 6.8: ↶ of a record deleted in Route: the record and its photos back, its spans and cables as they were before (the span made
      to keep a cable joined goes again); its deletion is no longer passed on at the next share. */
  async function rtUndel(k) {
    for (const ph of k.ph || []) await dbPut('photos', ph);
    await dbPut('points', k.rec); points = points.filter((p) => p.id !== k.rec.id).concat([k.rec]);
    S.meta = S.meta || {}; const m = { ...(S.meta[k.rec.project] || {}) }, g = { ...(m.gone || {}) }; delete g[k.rec.id]; m.gone = g; S.meta[k.rec.project] = m; persist();
    if (k.route) setRoute(k.route.l, k.route.f);
    changedAfterApproval(k.rec.project, 'record'); toast(`${recName(k.rec) || elemOf(k.rec)} is back, with its spans and cables`, 3000);
  }
  function drwEdTip() { // once on this phone: what Edit route does on the Drawing (after the first-time tip of Route)
    if (S.drwEdTip) return; const go = (k) => { if (!drwEd || S.drwEdTip || k > 40) return; if (!$('rtHint').hidden || !$('toast').hidden) { setTimeout(() => go(k + 1), 500); return; }
      S.drwEdTip = true; persist(); rtHint('Editing on the Drawing: one finger draws a cable along the poles, two fingers move it. Hold a cable, a pole or a tower to drag it. Done when finished', 7000); };
    setTimeout(() => go(0), 400);
  }
  $('drawEdit').addEventListener('click', () => { if (!drwEd && drwModeOn() && !drwEditing()) drwModeSet('edit', 'route'); drwEditSet(!drwEd); }); // ((beta 7.14, View / Edit) an editing tool: Edit on first)
