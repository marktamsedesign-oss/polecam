  /* ================= (stage 11, existing cable) an existing cable drawn along the road =================
     The owner (27 Nov): "on the AsPlan or asbuilt, can you allow a drawing of cable route without a requirement of poles snapping, just a fiber
     drawn in parallel only to its road that is being taken. allow right or left side route as the user require to route it on the left side of
     the road or on the right side or do a traverse. If the user has the pole it will attach, then allow user to snap it on that pole as needed.
     And also, it does[n't] need to have a end of cable fiber to be on ODF, it can left hanging with a info text where it will go. It can also be
     terminated to the ODF on the site it will home to if the user requires or want. this will be use for reference only during implementation."
     Decided: it is always EXISTING and for reference only: kept apart from the route (pmeta().excab, which the route analysis, the BOQ, the PMI,
     the cable lengths and the route's KMZ never read). New items can be dropped on it (Add Pin: xcPinSnap) and count as usual.
     On the route map, ＋ Existing (the Route bar, or the list of cables) starts "Draw an existing cable": each tap along the road adds a place;
     between two places the line follows the project's roads (the plan's kept roads, else a road pack, else OpenStreetMap: planRoads, as Get the
     roads again gets them; kept here for the drawing only) at a few metres from the road's centre line on the side chosen (Left / Right of the
     way it runs), C.xc.segment; ⇄ Cross here: the road crossed at the last tap (a traverse), the other side from there on. No road under a tap:
     straight. A tap near a pole (Snap to poles: on by default) is on the pole. Each tap can be dragged; ↶ undoes; ✓ Finish asks its ends (its
     end hanging with a note, "TO <where>", the default; or at an ODF or site of the project, drawn on to it; its start the same, hanging by
     default); ✕ Cancel. Aerial (default) or underground. A cable tapped on the map: Edit, Its ends, Delete.
     A cable: { id, n, kind 'ae' | 'ug', off (m from the road's centre line), side 'L' | 'R' (its first stretch's), taps: [{ lat, lon, pole (the
     point it is on), x (the road crossed here: the other side from here on), g (the line from here to the next tap, [[lat, lon], …], as worked out
     when drawn: kept, so the roads are needed only while drawing), gs (what g was worked out from) }], start / end: { at: 'hang' | 'odf', text,
     odf (the ODF or site id) }, o (who drew it), t (its time) }. pmeta().xcgone: the cables deleted ({ id: { o, by, t } }); xcAt: the last change
     (Share: the route is sent with it); xcPlan: on the plan or not (Plan style › Cables; asked once, xcAskPlan; unset: not on it). */
  const XC_COL = '#1864ab', XC_OFFS = [2, 3, 4, 5, 6, 8], XC_ON_ELS = new Set(['Pole', 'Closure', 'NAP', 'Handhole', 'Manhole', 'Service box', 'Pull-off', 'Cross-over']);
  var XC = null, xcView = null, xcGen = 0, xcLayer = null, xcHLayer = null; // the cable being drawn or edited ({ proj, c: the draft, was: the cable before (Edit), undo, redo, step: 'draw' | 'more' | 'end', sel: a tap, busy, back: 'route' }); the cable tapped on the map (its card)
  /* (beta 7.19, existing cable) While drawing, the draft has two marks that are never kept with the cable (xcClean): c.hand (Left / Right pressed:
     the side chosen by hand, so the taps no longer give the cable its side) and a tap's chk (its side of the road still to be checked, xcSettle:
     1 a tap just added; { lat, lon } a tap just dragged, from there). They are in Undo's copies, so ↶ and Redo bring them back with the rest. */
  const xcClean = (c) => { const d = JSON.parse(JSON.stringify(c)); delete d.hand; delete d.sel; (d.taps || []).forEach((t) => { delete t.chk; }); return d; };
  map.createPane('xcHPane'); map.getPane('xcHPane').style.zIndex = 615; // (the taps' handles over the pins: dragged with a finger)
  xcLayer = L.layerGroup().addTo(map); xcHLayer = L.layerGroup().addTo(map);
  const xcPref = () => ({ side: 'L', kind: 'ae', snap: true, off: 4, ...(S.xcPref || {}) });
  const xcSetPref = (o) => { S.xcPref = { ...(S.xcPref || {}), ...o }; persist(); };
  /** The project's existing cables (whole ones). */
  function xcList(proj) { const L0 = pmeta(proj).excab; return Array.isArray(L0) ? L0.filter((c) => c && c.id && Array.isArray(c.taps) && c.taps.length > 1 && c.taps.every((t) => t && Number.isFinite(+t.lat) && Number.isFinite(+t.lon))) : []; }
  const xcU = (q) => { const u = C.utmForward(+q.lat, +q.lon, S.zone, +q.lat < 0); return [u.E, u.N]; };
  const xcCopy = (c) => JSON.parse(JSON.stringify(c));
  const xcPt = (id) => (id == null ? null : points.find((p) => p.id === id && p.project === (XC ? XC.proj : S.project)) || null);
  const xcSideAt = (c) => { const out = []; let s = c.side === 'R' ? 'R' : 'L'; for (let k = 0; k < c.taps.length - 1; k++) { if (k > 0 && c.taps[k].x) s = s === 'L' ? 'R' : 'L'; out.push(s); } return out; };
  /** ((beta 7.19, existing cable) The side the cable leaves tap k on: its stretch's; the last tap's, the one it comes in on, turned when the road is crossed there
      (7.18 said "the right side" for a crossing at the last tap whatever the side.) */
  const xcSideFrom = (c, k) => { const s = xcSideAt(c); if (k < s.length) return s[k]; const a = s.length ? s[s.length - 1] : (c.side === 'R' ? 'R' : 'L'); return k > 0 && c.taps[k] && c.taps[k].x ? (a === 'L' ? 'R' : 'L') : a; };
  const xcSig = (a, b, side, off) => `${(+a.lat).toFixed(7)},${(+a.lon).toFixed(7)},${a.pole || ''}|${(+b.lat).toFixed(7)},${(+b.lon).toFixed(7)},${b.pole || ''}|${side}|${off}|${S.zone}`;
  /** A cable's line [[lat, lon], …]: its stretches as drawn (one not worked out yet: straight), on to its ODF at an end there. */
  function xcLL(c, ends) {
    const out = [], push = (q) => { const l = out[out.length - 1]; if (!l || Math.abs(l[0] - q[0]) > 1e-8 || Math.abs(l[1] - q[1]) > 1e-8) out.push([+q[0], +q[1]]); };
    const at = (e) => { const p = e && e.at === 'odf' ? xcPt(e.odf) : null; return p ? [p.lat, p.lon] : null; };
    if (ends !== false && at(c.start)) push(at(c.start));
    c.taps.forEach((t, k) => { const g = Array.isArray(t.g) && t.g.length > 1 ? t.g : null, pg = k ? c.taps[k - 1].g : null; if (k === c.taps.length - 1) { if (!(Array.isArray(pg) && pg.length > 1)) push([t.lat, t.lon]); return; } if (g) g.forEach(push); else push([t.lat, t.lon]); }); // (a stretch not worked out yet: straight from its tap)
    if (ends !== false && at(c.end)) push(at(c.end));
    return out;
  }
  const xcLen = (c) => { const P = xcLL(c); let m = 0; for (let k = 1; k < P.length; k++) m += haversine({ lat: P[k - 1][0], lon: P[k - 1][1] }, { lat: P[k][0], lon: P[k][1] }); return m; };
  const xcName = (c) => `Existing cable ${c.n || 1}`;
  const xcKind = (c) => (c.kind === 'ug' ? 'Underground' : 'Aerial');
  /** An end in words: its note (hanging), or the ODF or site it is on. */
  const xcEndSay = (c, w) => { const e = c[w] || {}; if (e.at === 'odf') { const p = xcPt(e.odf); return p ? `at ${recName(p) || p.poleId || elemOf(p)}` : 'at an ODF (not found)'; } const t = String(e.text || '').trim(); return /^(to|from)$/i.test(t) ? 'hanging' : t || 'hanging'; };
  const xcHomes = () => projPoints().filter((p) => ['ODF', 'Site'].includes(elemOf(p)));
  /** Keep a cable (new or changed) in its project: its maker, its time; the project's last change (Share). */
  function xcPut(proj, c) {
    const now = new Date().toISOString(), L0 = xcList(proj).filter((x) => x.id !== c.id), n = c.n || Math.max(0, ...xcList(proj).map((x) => +x.n || 0)) + 1;
    const keep = { ...xcClean(c), n, o: c.o || routeWho(), t: now }; // ((beta 7.19, existing cable) the drawing's own marks left out)
    const G = { ...(pmeta(proj).xcgone || {}) }; delete G[c.id];
    S.meta = S.meta || {}; S.meta[proj] = { ...pmeta(proj), excab: [...L0, keep].sort((a, b) => a.n - b.n), xcgone: G, xcAt: now }; persist(); xcStyleRender();
    LOG.info('xc.save', { taps: keep.taps.length, kind: keep.kind, end: (keep.end || {}).at || 'hang', start: (keep.start || {}).at || 'hang' });
    return keep;
  }
  function xcDel(proj, id) {
    const c = xcList(proj).find((x) => x.id === id); if (!c) return false; const now = new Date().toISOString();
    S.meta[proj] = { ...pmeta(proj), excab: xcList(proj).filter((x) => x.id !== id), xcgone: { ...(pmeta(proj).xcgone || {}), [id]: { o: c.o || '', by: routeWho(), t: now } }, xcAt: now }; persist(); xcStyleRender();
    LOG.info('xc.delete', {}); return true;
  }

  /* -- the roads the line follows: the plan's roads kept with the project (rkGet), else got for about 1.2 km round the tap (planRoads: a road pack on
     this phone, else OpenStreetMap, else an offline map pack), kept while the app is open (not with the plan: its own roads never change by
     themselves, beta 7.10). Not got: the line drawn straight there (said). */
  const xcRC = [], xcRBusy = new Map();
  const xcIn = (b, q) => q.lat >= b[0] && q.lat <= b[2] && q.lon >= b[1] && q.lon <= b[3];
  async function xcRoadsAt(proj, P) {
    const zone = S.zone, K = await rkGet(proj).catch(() => null), kept = K ? K.parts.filter((x) => x.zone === zone && Array.isArray(x.bb)) : [], out = new Set(); let none = false;
    for (const q of P) {
      const fresh = (x) => x.zone === zone && xcIn(x.bb, q) && !(x.none && Date.now() - x.at > 180000);
      let H = kept.filter((x) => xcIn(x.bb, q)).concat(xcRC.filter(fresh));
      if (!H.length) {
        const cell = `${zone}|${Math.round(q.lat * 200)},${Math.round(q.lon * 200)}`; // (one get at a time for a place)
        if (!xcRBusy.has(cell)) xcRBusy.set(cell, (async () => {
          const dLa = 600 / 111320, dLo = 600 / (111320 * Math.cos(q.lat * Math.PI / 180)), bb = [q.lat - dLa, q.lon - dLo, q.lat + dLa, q.lon + dLo];
          let r = null; try { r = await planRoads(bb, bb, true); } catch (e) { LOG.warn('xc.roads', errInfo(e)); }
          const got = { bb, zone, roads: r && Array.isArray(r.roads) ? r.roads : [], at: Date.now(), src: r ? r.src : 'none', none: !r || !r.roads || !r.roads.length };
          xcRC.push(got); if (xcRC.length > 24) xcRC.shift(); LOG.info('xc.roads', { src: got.src, roads: got.roads.length }); return got;
        })().finally(() => xcRBusy.delete(cell)));
        H = [await xcRBusy.get(cell)];
      }
      H.forEach((x) => { (x.roads || []).forEach((r) => out.add(r)); if (x.none) none = true; });
    }
    return { roads: [...out], none };
  }
  /** The draft's stretches worked out where they changed (a tap moved, added or removed, the side, the distance), then drawn. */
  async function xcWork() {
    const X = XC; if (!X) return; const c = X.c, T = c.taps;
    if (T.length) { delete T[T.length - 1].g; delete T[T.length - 1].gs; delete T[T.length - 1].gr; }
    let settled = false;
    // ((beta 7.19, existing cable) a tap added or dragged: its side of the road first (the cable's side, or the road crossed there), every such tap in
    // order, with the roads round all of them (a tap added while they came: round again); another work may have done it meanwhile)
    const nearOf = () => { const n = new Set(); T.forEach((t, k) => { if (!t.chk) return; for (let j = Math.max(0, k - 2); j <= Math.min(T.length - 1, k + 1); j++) n.add(T[j]); if (typeof t.chk === 'object') n.add(t.chk); }); return n; };
    for (let round = 0; round < 6 && T.some((t) => t.chk); round++) {
      const near = nearOf(); X.busy = (X.busy || 0) + 1; xcBarRender(); let R = null;
      try { R = await xcRoadsAt(X.proj, [...near]); } finally { X.busy--; }
      if (XC !== X || X.c !== c) { if (XC === X) xcBarRender(); return; } // (undone meanwhile: the newer work does it)
      if ([...nearOf()].every((q) => near.has(q))) { if (T.some((t) => t.chk)) { xcSettle(X, R.roads); settled = true; } break; }
    }
    const sides = xcSideAt(c), off = +c.off || 4, todo = [];
    for (let k = 0; k < T.length - 1; k++) { const sg = xcSig(T[k], T[k + 1], sides[k], off); if (T[k].gs !== sg || !Array.isArray(T[k].g)) todo.push({ k, a: T[k], b: T[k + 1], sg, side: sides[k] }); }
    if (!todo.length) { if (settled && XC === X) { xcDraw(); xcBarRender(); } return; }
    const gen = ++xcGen; X.busy = (X.busy || 0) + 1; xcBarRender();
    try {
      const R = await xcRoadsAt(X.proj, todo.flatMap((x) => [x.a, x.b])); if (XC !== X) return;
      const south = T.some((t) => +t.lat < 0), back = ([E, N]) => { const q = C.utmInverse(E, N, S.zone, south); return [+q[0].toFixed(8), +q[1].toFixed(8)]; };
      for (const x of todo) {
        const k = T.indexOf(x.a); if (k < 0 || T[k + 1] !== x.b || xcSig(x.a, x.b, xcSideAt(c)[k], +c.off || 4) !== x.sg) continue; // (changed again meanwhile: the newer work does it)
        const [Ea, Na] = xcU(x.a), [Eb, Nb] = xcU(x.b), s = C.xc.segment(R.roads, { E: Ea, N: Na, pole: !!x.a.pole }, { E: Eb, N: Nb, pole: !!x.b.pole }, { off, side: x.side });
        x.a.g = s.pts.map(back); x.a.gs = x.sg; x.a.gr = s.road ? 1 : 0;
      }
      X.noRoads = R.none && todo.some((x) => !x.a.gr);
    } finally { X.busy--; }
    if (XC === X && gen === xcGen) { xcDraw(); xcBarRender(); } else if (XC === X) xcDraw();
  }
  /** (beta 7.19, existing cable) The owner (27 Nov): "make it more user friendly by allow user to cross the road by a traversing its route clicked and
      allow the app to detect which side it click first". The taps marked chk (just added or dragged) settled with the roads R (C.xc.sides: left or
      right of the road's centre line as the cable runs; within about a metre of it, or no road: neither, the cable keeps the side it had):
      - the second tap of a new cable: the first tap's side is the cable's (the way it runs known from the second); the first on the centre line: the
        second's; Left / Right pressed (c.hand): the side chosen stays;
      - a later tap: where the cable should be as it leaves the tap is the side of the latest tap before it (not one where the road is crossed) that
        has one, carried over the changes of side since (a crossing, by hand or found, turns it too; Left / Right turns both, so a side chosen by hand
        against the taps stays); a tap on the other side crosses the road there (x, as ⇄ Cross here), on the same side it goes on along it. None
        before it with a side: the side the cable comes in on (a new cable with no side found yet: this tap's is the cable's);
      - a tap dragged across the road's centre line (Edit, or a tap of the cable being drawn): the same, from where it is now (the first tap: the
        cable's side turns); dragged along its side: nothing changes (a crossing made by hand stays). */
  function xcSettle(X, roads) {
    const c = X.c, T = c.taps, side0 = () => (c.side === 'R' ? 'R' : 'L'), flip = (s) => (s === 'L' ? 'R' : 'L');
    const U = (t) => { const [E, N] = xcU(t); return { E, N }; }, dirOf = (a, b) => { const [Ea, Na] = xcU(a), [Eb, Nb] = xcU(b); return [Eb - Ea, Nb - Na]; };
    /** tap k's side of its road as the cable runs there (q: at another place, where it was dragged from) */
    const sideOf = (k, q) => { const at = q || T[k];
      if (k === 0) return T.length > 1 ? C.xc.sides(roads, U(at), U(T[1]), { dir: T[2] ? dirOf(T[1], T[2]) : null }).a : null;
      return C.xc.sides(roads, U(T[k - 1]), U(at), { dir: k > 1 ? dirOf(T[k - 2], T[k - 1]) : T[k + 1] ? dirOf(at, T[k + 1]) : null }).b; };
    let found = null; const crossed = [];
    for (let k = 0; k < T.length; k++) {
      const t = T[k], was = t.chk && typeof t.chk === 'object' ? t.chk : null; if (!t.chk) continue; delete t.chk;
      if (k === 1 && !was && !X.was && !c.hand) { // (the second tap: the cable's side from the first)
        const p0 = sideOf(0), p1 = sideOf(1), s = p0 || p1;
        if (s && s !== side0()) { c.side = s; found = s; } else if (s) found = s;
        if (p0 && p1 && p1 !== p0) { t.x = 1; crossed.push(k); }
        continue;
      }
      const p = sideOf(k); if (!p) continue; // (on the centre line, or no road: the side it had)
      if (was) { const p0 = sideOf(k, was); if (p0 === p) continue; } // (moved along its side)
      if (k === 0) { if (!was) continue; const p0 = sideOf(0, was), s = p0 ? flip(side0()) : p; if (s !== side0()) { c.side = s; found = s; } continue; }
      const S0 = xcSideAt(c); let ref = null;
      for (let j = k - 1; j >= 0 && !ref; j--) { if (j > 0 && T[j].x) continue; const q = sideOf(j); if (q) ref = S0[j] === S0[k - 1] ? q : flip(q); }
      if (!ref && !was && !X.was && !c.hand) { if (S0[k - 1] !== p) c.side = flip(side0()); found = p; continue; } // (no side found before: this tap's is the cable's)
      if (!ref) ref = S0[k - 1];
      if (p !== ref) { if (!t.x) { t.x = 1; crossed.push(k); } } else delete t.x;
    }
    if (found) LOG.info('xc.side', { side: found });
    if (crossed.length) { LOG.info('xc.cross', { n: crossed.length }); const k = crossed[crossed.length - 1]; toast(`The road is crossed at tap ${k + 1}: the ${xcSideFrom(c, k) === 'L' ? 'left' : 'right'} side from there on (↶ takes it back)`, 2600); }
    else if (found) toast(`The ${found === 'L' ? 'left' : 'right'} side of the road, from your taps (Left / Right changes it)`, 2600);
  }

  /* -- the map: every cable of the project (dashed blue when aerial, dotted when underground: the existing style), its hanging end's note; the one
     being drawn thicker, with its taps' handles; a cable tapped (outside Route): its card */
  function xcDraw() {
    if (!xcLayer) return; xcLayer.clearLayers(); xcHLayer.clearLayers();
    if (XC && XC.proj !== S.project) { XC = null; xcView = null; document.body.classList.remove('xcdraw'); setTimeout(xcBarRender, 0); } // (another project opened: the drawing left)
    if (xcView != null && (routeMode || !xcList(S.project).some((c) => c.id === xcView))) { xcView = null; setTimeout(xcBarRender, 0); } // (Route opened, another project: the card closes)
    if (!S.project || isAcc() || (viewHide().route && !routeMode && !XC)) return;
    const draw = (c, on) => {
      const P = xcLL(c); if (P.length < 2) return; const sel = xcView === c.id;
      if (sel || on) L.polyline(P, { pane: 'routePane', color: '#fab005', weight: 13, opacity: 0.45, lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(xcLayer);
      L.polyline(P, { pane: 'routePane', color: XC_COL, weight: on ? 5 : 4, opacity: 0.95, dashArray: c.kind === 'ug' ? '2 7' : '9 7', lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(xcLayer);
      if (!on && !routeMode && !XC) L.polyline(P, { pane: 'routePane', color: '#000', weight: 22, opacity: 0.01, interactive: true, bubblingMouseEvents: false }).on('click', (e) => { L.DomEvent.stop(e); xcView = c.id; xcDraw(); xcBarRender(); }).addTo(xcLayer);
      for (const [w, q] of [['end', P[P.length - 1]], ['start', P[0]]]) {
        const e = c[w] || {}, t0 = String(e.text || '').trim(), t = /^(to|from)$/i.test(t0) ? '' : t0; if (e.at === 'odf' || (!t && !(on && w === 'end'))) continue; // (only "TO" typed so far: no note yet)
        L.circleMarker(q, { pane: 'routePane', radius: 4.5, color: XC_COL, weight: 2.5, fillColor: '#fff', fillOpacity: 1, interactive: false }).addTo(xcLayer);
        if (t) L.marker(q, { pane: 'routePane', interactive: false, keyboard: false, icon: L.divIcon({ className: 'span-icon', html: `<span class="xc-tag">${hEsc(t)}</span>`, iconSize: null }) }).addTo(xcLayer);
      }
    };
    for (const c of xcList(S.project)) if (!(XC && XC.c.id === c.id)) draw(c, false);
    if (!XC || XC.proj !== S.project) return;
    draw(XC.c, true);
    XC.c.taps.forEach((t, i) => {
      const tip = !XC.was && i === XC.c.taps.length - 1; // (a new cable's last tap: its circle not tappable, so the next tap near it is a tap on the map (a phone moves a tap onto a button near it); ↶ takes it back)
      const m = L.marker([t.lat, t.lon], { pane: 'xcHPane', draggable: !tip && (XC.step === 'draw' || XC.step === 'more'), interactive: !tip, keyboard: false, icon: L.divIcon({ className: `xc-h${XC.sel === i ? ' sel' : ''}${t.pole ? ' pole' : ''}${t.x ? ' x' : ''}`, html: `<i>${t.x ? '⇄' : i + 1}</i>`, iconSize: [30, 30], iconAnchor: [15, 15] }) });
      m.on('click', (e) => { L.DomEvent.stop(e); if (!XC) return; XC.sel = XC.sel === i ? null : i; xcDraw(); xcBarRender(); });
      let from = null; // ((beta 7.19, existing cable) where it was: dragged across the road, the road is crossed there)
      m.on('dragstart', () => { if (!XC) return; xcKeep(); XC.sel = i; from = { lat: t.lat, lon: t.lon }; });
      m.on('drag', (e) => { if (!XC) return; const q = e.target.getLatLng(); t.lat = q.lat; t.lon = q.lng; delete t.pole; });
      m.on('dragend', (e) => { if (!XC) return; const q = e.target.getLatLng(), s = xcSnap(q); t.lat = s.lat; t.lon = s.lon; if (s.pole) t.pole = s.pole; else delete t.pole; if (from && haversine(from, t) > 0.3) t.chk = from; from = null; xcDraw(); xcBarRender(); xcWork(); });
      m.addTo(xcHLayer);
    });
  }
  /** Where a tap goes: on a pole (or another point of the route) near it while Snap to poles is on, else where it was tapped. */
  function xcSnap(q) {
    const at = { lat: q.lat, lon: q.lng != null ? q.lng : q.lon }; if (!xcPref().snap) return at;
    const lim = Math.max(4, Math.min(20, 26 * mPerPx())); let best = null;
    for (const p of routePts()) { const d = haversine(at, p); if (d <= lim && (!best || d < best.d)) best = { d, p }; }
    return best ? { lat: best.p.lat, lon: best.p.lon, pole: best.p.id } : at;
  }
  function xcTap(q) {
    if (!XC || XC.step !== 'draw') return;
    const s = xcSnap(q), T = XC.c.taps, last = T[T.length - 1];
    if (XC.sel != null) { XC.sel = null; } // (a tap selected: the map tapped puts it down)
    if (last && haversine(last, s) < 1) { xcDraw(); xcBarRender(); return; } // (the same place again)
    xcKeep(); T.push({ lat: +s.lat.toFixed(8), lon: +s.lon.toFixed(8), ...(s.pole ? { pole: s.pole } : {}), ...(T.length ? { chk: 1 } : {}) }); // ((beta 7.19, existing cable) chk: its side of the road (xcSettle); the first tap's is settled by the second)
    xcDraw(); xcBarRender(); xcWork();
  }
  map.on('click', (e) => { if (arPick) { if (arPick.surf === 'map') arTap(e.latlng); return; } if (XC && XC.step === 'draw') { xcTap(e.latlng); return; } if (XC && XC.step === 'more') { XC.step = 'draw'; xcBarRender(); return; } if (xcView != null && !XC) { xcView = null; xcDraw(); xcBarRender(); } });
  /* (beta 7.19, existing cable) Undo and Redo. The owner (27 Nov): "allow also right click or ctrl+z to undo the clicked or action." While drawing or
     editing one (not its ends): ↶, a right-click on the map (a mouse or a pen; a finger's long press does nothing) and Ctrl+Z (⌘Z) take back the last
     tap or change (a tap, a crossing, a side, a tap dragged or removed, aerial / underground, the distance); Ctrl+Y or Ctrl+Shift+Z (⌘⇧Z) put it back,
     until the next change. Outside it the map's right-click and the keys do what they did; typing in a text field keeps its own Ctrl+Z. */
  function xcKeep() { if (!XC) return; XC.undo.push(xcCopy(XC.c)); XC.redo = []; } // (a change about to be made: Undo's copy; Redo's list starts again)
  const xcUndoOn = () => !!XC && XC.proj === S.project && (XC.step === 'draw' || XC.step === 'more');
  function xcUndo() { if (!xcUndoOn() || !XC.undo.length) return false; XC.redo.push(xcCopy(XC.c)); XC.c = XC.undo.pop(); XC.sel = null; xcDraw(); xcBarRender(); xcWork(); return true; }
  function xcRedo() { if (!xcUndoOn() || !XC.redo.length) return false; XC.undo.push(xcCopy(XC.c)); XC.c = XC.redo.pop(); XC.sel = null; xcDraw(); xcBarRender(); xcWork(); return true; }
  { const mc = map.getContainer(); let ptr = '';
    mc.addEventListener('pointerdown', (e) => { ptr = e.pointerType || ''; }, true);
    mc.addEventListener('contextmenu', (e) => { if (!xcUndoOn() || (e.target.closest && e.target.closest('.leaflet-control-container'))) return; e.preventDefault(); if (ptr !== 'touch') xcUndo(); }); }
  document.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.defaultPrevented || !xcUndoOn() || typingIn(e.target) || !$('askBox').hidden || boxOpen() || stack.length) return;
    const k = String(e.key || '').toLowerCase();
    if (k === 'z' && !e.shiftKey) { e.preventDefault(); xcUndo(); } else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); xcRedo(); }
  });

  /** Start drawing (c: a cable to edit; step: 'end' for its ends only). From Route, back to Route after. */
  function xcStart(c, step) {
    if (!S.project || isAcc()) return;
    { const lk = tmHooks.locked ? tmHooks.locked() : ''; if (lk) { toast(lk, 6500); return; } }
    const back = routeMode ? 'route' : ''; if (routeMode) setRouteMode(false);
    const P = xcPref(), d = c ? xcCopy(c) : { id: `xc${uid()}`, kind: P.kind, off: P.off, side: P.side, taps: [], start: { at: 'hang', text: '' }, end: { at: 'hang', text: 'TO ' } };
    XC = { proj: S.project, c: d, was: c ? xcCopy(c) : null, undo: [], redo: [], step: step || 'draw', sel: null, busy: 0, back }; xcView = null;
    document.body.classList.add('xcdraw'); $('visitCard').hidden = true;
    xcDraw(); xcBarRender();
    if (!c) { const m = map.getCenter(); xcRoadsAt(S.project, [{ lat: m.lat, lon: m.lng }]).catch(() => {}); } // (the roads where the map looks, got ahead)
    LOG.info('xc.start', { edit: !!c, step: step || 'draw' });
  }
  function xcEnd() {
    const back = XC && XC.back === 'route' && XC.proj === S.project; XC = null; xcView = null;
    document.body.classList.remove('xcdraw'); xcDraw(); xcBarRender();
    if (back) setRouteMode(true);
  }
  function xcFinish() {
    if (!XC) return; const T = XC.c.taps;
    if (T.length < 2) { toast('Tap at least two places along the road', 2500); return; }
    if (XC.busy) { toast('Getting the roads: a moment…', 2000); return; }
    XC.step = 'end'; XC.sel = null; xcDraw(); xcBarRender();
    try { const q = T[T.length - 1], p = map.latLngToContainerPoint([q.lat, q.lon]), top = $('xcBar').getBoundingClientRect().top - map.getContainer().getBoundingClientRect().top; if (p.y > top - 40) map.panBy([0, p.y - (top - 70)], { animate: false }); } catch (e) { /* the map as it is */ } // (its end in sight above its ends' questions)
  }
  function xcSave() {
    if (!XC) return; const c = XC.c;
    for (const w of ['start', 'end']) { const e = c[w] || (c[w] = { at: 'hang', text: '' }); if (e.at === 'odf' && !xcPt(e.odf)) { toast(`Pick the ODF or site its ${w} is at`, 2500); return; } e.text = String(e.text || '').replace(/\s+/g, ' ').trim().slice(0, 60); if (/^(to|from)$/i.test(e.text)) e.text = ''; if (e.at !== 'odf') delete e.odf; }
    const kept = xcPut(XC.proj, c), isNew = !XC.was;
    toast(`${xcName(kept)} saved: ${fmtLen(xcLen(kept))}, for reference only (not in the BOQ, the PMI or the cable lengths)`, 4000);
    if (isNew && pmeta(XC.proj).xcPlan == null && xcList(XC.proj).length === 1) setTimeout(() => toast('Plan style › Cables: put the existing cables on the plan or not (you are asked at the first plan)', 4500), 4200);
    xcEnd();
  }
  function xcCancel() {
    if (!XC) return; const ch = XC.was ? JSON.stringify(xcClean(XC.was)) !== JSON.stringify(xcClean(XC.c)) : XC.c.taps.length > 0; // ((beta 7.19, existing cable) its own marks are no change)
    if (!ch) { xcEnd(); return; }
    ask(XC.was ? `Stop editing ${xcName(XC.was)}?` : 'Leave this existing cable?', XC.was ? 'The changes made since Edit are not kept.' : 'What you drew is not kept.', [{ label: 'Keep drawing', value: false }, { label: XC.was ? 'Leave the changes' : 'Leave it', value: true, primary: true }]).then((v) => { if (v) xcEnd(); });
  }

  /* -- the bar (#xcBar): drawing (Left / Right, ⇄ Cross here, ⋯ more, ↶; what it is now, ✕, ✓ Finish), its ends (Save), a cable's card */
  function xcBarRender() {
    const bar = $('xcBar'); if (!bar) return; document.body.classList.toggle('xcend', !!(XC && XC.step === 'end')); // (its ends: the map's buttons out of the way)
    if (!XC && xcView == null) { bar.hidden = true; bar.innerHTML = ''; document.body.classList.remove('xcbar'); document.body.style.removeProperty('--xcbh'); return; }
    const opt = (k, v, t, on, extra) => `<button class="ib" type="button" data-xc="${k}" data-v="${v}" aria-pressed="${!!on}"${extra || ''}>${hEsc(t)}</button>`;
    let h = '';
    if (!XC) {
      const c = xcList(S.project).find((x) => x.id === xcView); if (!c) { xcView = null; bar.hidden = true; document.body.classList.remove('xcbar'); return; }
      h = `<div class="rt-row"><div class="rt-meta grow"><b>${hEsc(xcName(c))}</b> · ${xcKind(c)} · ${fmtLen(xcLen(c))}</div><button class="ib" type="button" data-xc="vclose" aria-label="Close">✕</button></div>`
        + `<div class="rt-meta xc-ends">From ${hEsc(xcEndSay(c, 'start'))} → ${hEsc(xcEndSay(c, 'end'))}</div>`
        + `<div class="rt-acts"><button class="ib primary" type="button" data-xc="vedit">Edit</button><button class="ib" type="button" data-xc="vends">Its ends</button><button class="ib" type="button" data-xc="vdel">Delete</button></div>`
        + '<p class="rt-note">Existing, for reference only: not in the BOQ, the PMI or the cable lengths.</p>';
    } else if (XC.step === 'end') {
      const c = XC.c, H = xcHomes(), endB = (w) => { const e = c[w] || {}, odf = e.at === 'odf';
        return `<div class="lbl">ITS ${w === 'end' ? 'END' : 'START'}</div><div class="rt-opts" role="radiogroup" aria-label="Its ${w}">${opt('eat', 'hang', w === 'end' ? 'Hanging, with a note' : 'Hanging', !odf, ` data-w="${w}"`)}${opt('eat', 'odf', 'At an ODF or site', odf, ` data-w="${w}"${H.length ? '' : ' disabled'}`)}</div>`
          + (odf ? `<div class="rt-opts" role="radiogroup" aria-label="The ODF or site its ${w} is at">${H.map((p) => opt('eodf', p.id, `${recName(p) || p.poleId || elemOf(p)} · ${elemOf(p) === 'ODF' ? 'ODF' : 'site'}`, e.odf === p.id, ` data-w="${w}"`)).join('')}</div>`
            : `<input class="xc-in" type="text" data-w="${w}" maxlength="60" autocomplete="off" enterkeyhint="done" value="${hEsc(e.text || '')}" placeholder="${w === 'end' ? 'TO DEMO SITE' : 'Its note (optional)'}" aria-label="${w === 'end' ? 'Its end’s note: where it goes (TO …)' : 'Its start’s note (optional)'}">`); };
      h = `<div class="rt-row"><div class="rt-meta grow"><b>${hEsc(xcName({ n: c.n || Math.max(0, ...xcList(XC.proj).map((x) => +x.n || 0)) + 1 }))}</b> · ${xcKind(c)} · ${fmtLen(xcLen(c))}</div></div><div class="xc-endbox">${endB('end')}${endB('start')}`
        + `<p class="rt-note">${H.length ? 'At an ODF or site: the line goes on to it.' : 'No ODF or site in this project: its ends hang.'} Existing, for reference only: not in the BOQ, the PMI or the cable lengths.</p></div>`
        + `<div class="rt-row"><button class="ib" type="button" data-xc="back">‹ Back</button><span class="rt-sp"></span><button class="ib" type="button" data-xc="cancel" aria-label="Cancel">✕</button><button class="ib primary" type="button" data-xc="save" id="xcSaveBtn">Save</button></div>`;
    } else {
      const c = XC.c, T = c.taps, tgt = XC.sel != null ? XC.sel : T.length - 1, tx = tgt > 0 && tgt < T.length && !!T[tgt].x, len = T.length > 1 ? xcLen(c) : 0;
      const live = XC.busy ? 'Getting the roads here…' : !T.length ? 'Tap along the road where the cable runs, on its side' : T.length === 1 ? 'Tap the next place along the road' : `${T.length} taps · ${fmtLen(len)}${XC.noRoads ? ' · <span class="rt-warn">no road here: straight</span>' : ''}`; // ((beta 7.19, existing cable) Left / Right shows the side it is on: the side found)
      if (XC.step === 'more') h += `<div class="xc-more"><div class="lbl">IT IS</div><div class="rt-opts" role="radiogroup" aria-label="Aerial or underground">${opt('kind', 'ae', 'Aerial', c.kind !== 'ug')}${opt('kind', 'ug', 'Underground', c.kind === 'ug')}</div>`
        + `<div class="lbl">SNAP TO POLES</div><div class="rt-opts" role="radiogroup" aria-label="Snap to poles">${opt('snap', '1', 'On', xcPref().snap)}${opt('snap', '0', 'Off', !xcPref().snap)}</div>`
        + `<div class="lbl">FROM THE ROAD’S CENTRE LINE</div><div class="rt-opts" role="radiogroup" aria-label="Distance from the road's centre line">${XC_OFFS.map((m) => opt('off', m, `${m} m`, +c.off === m)).join('')}</div>`
        + '<p class="rt-note">Existing, for reference only: drawn dashed, never in the BOQ, the PMI or the cable lengths.</p></div>';
      if (XC.sel != null && T[XC.sel]) { const t = T[XC.sel], p = xcPt(t.pole);
        h += `<div class="rt-ask xc-tapsel"><div><b>Tap ${XC.sel + 1}</b>${p ? ` · on ${hEsc(recName(p) || p.poleId || '')}` : ''}${t.x ? ' · the road is crossed here' : ''}. Drag it to move it.</div><div class="rt-acts"><button class="ib" type="button" data-xc="tdel">Remove this tap</button><button class="ib" type="button" data-xc="tunsel">Done</button></div></div>`; }
      h += `<div class="rt-row"><div class="rt-penseg xc-side" role="radiogroup" aria-label="Side of the road (as it runs): found from your taps, or chosen here">${['L', 'R'].map((v) => `<button type="button" data-xc="side" data-v="${v}" aria-pressed="${xcSideFrom(c, Math.max(0, tgt)) === v}">${v === 'L' ? 'Left' : 'Right'}</button>`).join('')}</div>`
        + `<button class="ib" type="button" data-xc="cross" aria-pressed="${tx}"${tgt > 0 && tgt < T.length ? '' : ' disabled'} aria-label="Cross the road here: the other side from tap ${tgt + 1} on">⇄ Cross here</button><span class="rt-sp"></span>`
        + `<button class="ib" type="button" data-xc="more" aria-pressed="${XC.step === 'more'}" aria-label="More: aerial or underground, snap to poles, distance from the road">⋯</button><button class="ib" type="button" data-xc="undo" aria-label="Undo" title="Undo the last tap or change (Ctrl+Z, or a right-click on the map)"${XC.undo.length ? '' : ' disabled'}>↶</button></div>`
        + `<div class="rt-row"><div class="rt-meta grow" id="xcLive" aria-live="polite"><b>${XC.was ? hEsc(xcName(XC.was)) : 'Existing cable'}</b> · ${live}</div><button class="ib" type="button" data-xc="cancel" aria-label="Cancel">✕</button><button class="ib primary" type="button" data-xc="finish" id="xcFinishBtn"${T.length > 1 ? '' : ' disabled'}>✓ Finish</button></div>`;
    }
    bar.innerHTML = h; bar.hidden = false; document.body.classList.add('xcbar');
    document.body.style.setProperty('--xcbh', `${Math.round(bar.getBoundingClientRect().height)}px`);
  }
  $('xcBar').addEventListener('input', (e) => { const t = e.target; if (XC && t.matches('.xc-in')) { const w = t.dataset.w; XC.c[w] = { ...(XC.c[w] || {}), at: 'hang', text: t.value }; xcDraw(); } }); // (its note on the map as it is typed)
  $('xcBar').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('.xc-in')) { e.preventDefault(); e.target.blur(); } });
  $('xcBar').addEventListener('click', (e) => guard(async () => {
    const b = e.target.closest('button[data-xc]'); if (!b || b.disabled) return; if (e.detail) b.blur(); const a = b.dataset.xc, v = b.dataset.v;
    if (!XC) { // a cable's card
      const c = xcList(S.project).find((x) => x.id === xcView);
      if (a === 'vclose' || !c) { xcView = null; xcDraw(); xcBarRender(); return; }
      if (a === 'vedit') { xcStart(c); return; }
      if (a === 'vends') { xcStart(c, 'end'); return; }
      if (a === 'vdel') { if (await ask(`Delete ${xcName(c)}?`, `${xcKind(c)}, ${fmtLen(xcLen(c))}, from ${xcEndSay(c, 'start')} to ${xcEndSay(c, 'end')}. It is for reference only: nothing else changes.`, [{ label: 'Keep', value: false }, { label: 'Delete', value: true, primary: true }])) { xcDel(S.project, c.id); xcView = null; xcDraw(); xcBarRender(); if (routeMode) routeRefresh(); toast(`${xcName(c)} deleted`, 2500); } return; }
      return;
    }
    const c = XC.c, T = c.taps, snap = xcKeep;
    if (a === 'cancel') { xcCancel(); return; }
    if (a === 'finish') { xcFinish(); return; }
    if (a === 'save') { xcSave(); return; }
    if (a === 'back') { XC.step = 'draw'; xcDraw(); xcBarRender(); return; }
    if (a === 'undo') { xcUndo(); return; }
    if (a === 'more') { XC.step = XC.step === 'more' ? 'draw' : 'more'; xcBarRender(); return; }
    if (a === 'side') { const k = XC.sel != null ? XC.sel : T.length - 1; if (xcSideFrom(c, Math.max(0, k)) === v) return; snap(); c.side = c.side === 'R' ? 'L' : 'R'; c.hand = 1; xcSetPref({ side: c.side }); /* ((beta 7.19, existing cable) Left / Right shows the side it is on at the tap (the last, or the one selected) and turns the whole cable, crossings and all; by hand: the taps no longer give the cable its side) */ xcBarRender(); xcWork(); toast(`${v === 'L' ? 'Left' : 'Right'} side of the road (as it runs)`, 1800); return; }
    if (a === 'cross') { const k = XC.sel != null ? XC.sel : T.length - 1; if (k < 1 || k >= T.length) return; snap(); if (T[k].x) delete T[k].x; else T[k].x = 1; xcDraw(); xcBarRender(); xcWork(); if (T[k].x) toast(`The road is crossed at tap ${k + 1}: the ${xcSideFrom(c, k) === 'L' ? 'left' : 'right'} side from there on`, 2500); return; } // ((beta 7.19, existing cable) xcSideFrom: the last tap's too)
    if (a === 'kind') { if ((c.kind === 'ug' ? 'ug' : 'ae') === v) return; snap(); c.kind = v; xcSetPref({ kind: v }); xcDraw(); xcBarRender(); return; }
    if (a === 'snap') { xcSetPref({ snap: v === '1' }); xcBarRender(); return; }
    if (a === 'off') { if (+c.off === +v) return; snap(); c.off = +v; xcSetPref({ off: +v }); xcBarRender(); xcWork(); return; }
    if (a === 'tdel' && XC.sel != null) { snap(); T.splice(XC.sel, 1); if (T[0]) delete T[0].x; XC.sel = null; xcDraw(); xcBarRender(); xcWork(); return; }
    if (a === 'tunsel') { XC.sel = null; xcDraw(); xcBarRender(); return; }
    if (a === 'eat') { const w = b.dataset.w, e0 = c[w] || {}; if (v === 'odf') { const H = xcHomes(); if (!H.length) return; const q = w === 'end' ? T[T.length - 1] : T[0], near = H.slice().sort((x, y) => haversine(q, x) - haversine(q, y))[0]; c[w] = { ...e0, at: 'odf', odf: e0.odf && xcPt(e0.odf) ? e0.odf : near.id }; } else c[w] = { ...e0, at: 'hang' }; xcDraw(); xcBarRender(); return; }
    if (a === 'eodf') { const w = b.dataset.w; c[w] = { ...(c[w] || {}), at: 'odf', odf: v }; xcDraw(); xcBarRender(); }
  }, 'Existing cable'));

  /* -- the list of cables (Route › Cables): the existing cables too, ＋ Existing */
  function xcListHtml() {
    const L0 = xcList(S.project);
    return `<div class="cl-head xc-lh"><span class="lbl">EXISTING CABLES (REFERENCE) · ${L0.length}</span><button class="btn sm" type="button" data-xcl="new">＋ Existing</button></div>`
      + (L0.length ? '' : '<p class="rb-hint">An existing cable along the road, no poles needed: tap where it runs. For reference only (not in the BOQ, the PMI or the cable lengths).</p>')
      + L0.map((c) => `<div class="ccard" data-xcid="${hEsc(c.id)}"><div class="cc-t"><i class="ex" style="color:${XC_COL};background:${XC_COL}"></i><b>${hEsc(xcName(c))}</b><span>${xcKind(c)} · existing</span></div>`
        + `<div class="cc-m">${fmtLen(xcLen(c))} · from ${hEsc(xcEndSay(c, 'start'))} → ${hEsc(xcEndSay(c, 'end'))}</div>`
        + `<div class="cc-a"><button class="btn sm" type="button" data-xcl="edit" data-id="${hEsc(c.id)}">Edit</button><button class="btn sm" type="button" data-xcl="ends" data-id="${hEsc(c.id)}">Its ends</button><button class="btn sm danger" type="button" data-xcl="del" data-id="${hEsc(c.id)}">Delete</button></div></div>`).join('');
  }
  $('rbFibers').addEventListener('click', (e) => guard(async () => {
    const b = e.target.closest('button[data-xcl]'); if (!b) return; const a = b.dataset.xcl, c = xcList(S.project).find((x) => x.id === b.dataset.id);
    if (a === 'new') { rtTools = false; xcStart(null); return; }
    if (!c) return;
    if (a === 'edit' || a === 'ends') { rtTools = false; xcStart(c, a === 'ends' ? 'end' : null); return; }
    if (a === 'del' && await ask(`Delete ${xcName(c)}?`, `${xcKind(c)}, ${fmtLen(xcLen(c))}. It is for reference only: nothing else changes.`, [{ label: 'Keep', value: false }, { label: 'Delete', value: true, primary: true }])) { xcDel(S.project, c.id); routeRefresh(); xcDraw(); toast(`${xcName(c)} deleted`, 2500); }
  }, 'Existing cable'));

  /* -- E4: new items dropped on it. A pin placed by hand (Add Pin: a pole, closure, NAP, LCP, handhole, manhole, service box, pull-off or
     cross-over) within reach of an existing cable is put on its line at Save, and the record remembers it (xcOn: the cable's id). It is a normal
     record: counted as usual, and a new cable (RUN) can start from it (or from the pole it stands on) as from any point. */
  function xcNearest(q, lim, proj) {
    let best = null; const P0 = xcU(q);
    for (const c of xcList(proj || S.project)) { const L1 = xcLL(c).map((x) => xcU({ lat: x[0], lon: x[1] })); if (L1.length < 2) continue; const h = C.xc.onLine(L1, P0); if (h && h.d <= lim && (!best || h.d < best.d)) best = { d: h.d, c, P: h.P }; }
    if (!best) return null; const ll = C.utmInverse(best.P[0], best.P[1], S.zone, q.lat < 0); return { id: best.c.id, c: best.c, d: best.d, lat: +(+ll[0]).toFixed(8), lon: +(+ll[1]).toFixed(8) };
  }
  const xcPinLim = () => { try { const c = pinMap.getSize().divideBy(2), a = pinMap.containerPointToLatLng(c), b = pinMap.containerPointToLatLng(c.add([100, 0])); return Math.max(1.5, Math.min(8, 24 * (pinMap.distance(a, b) / 100))); } catch (e) { return 5; } };
  const xcPinMay = () => !!ed && !ed.acc && XC_ON_ELS.has(ed.element || 'Pole') && (ed.mapPin || (ed.mode === 'edit' && ed.dragged && (points.find((x) => x.id === ed.id) || {}).source === 'map'));
  /** At Save: the pin's place on the cable (and the cable), or null (not by hand, not near one). */
  function xcPinSnap(pos) { if (!xcPinMay() || !pinMap) return null; return xcNearest(pos, xcPinLim()); }
  /** The record's map: the existing cables faint (a guide), and while the pin is near one, said under the coordinates. */
  function xcPinDraw(layer) {
    if (!pinMap || !layer) return;
    for (const c of xcList(S.project)) { const P = xcLL(c); if (P.length > 1) L.polyline(P, { pane: 'othPane', color: XC_COL, weight: 3, opacity: 0.7, dashArray: c.kind === 'ug' ? '2 6' : '8 6', interactive: false }).addTo(layer); }
    xcPinSay();
  }
  function xcPinSay() {
    let el = $('pinXc'); if (!el) { if (!$('coordBox')) return; el = document.createElement('div'); el.id = 'pinXc'; el.className = 'xc-pinsay'; el.setAttribute('role', 'status'); $('coordBox').appendChild(el); }
    const c = pinMap && xcPinMay() ? pinMap.getCenter() : null, h = c ? xcNearest({ lat: c.lat, lon: c.lng }, xcPinLim()) : null;
    el.hidden = !h; el.textContent = h ? `On ${xcName(h.c)} (existing): put on its line at Save` : '';
  }

  /* -- E5: on the plan. Plan style › Cables › "Existing cables you drew": On the plan / Not on the plan (this project's, pmeta().xcPlan); unset: not
     on it, and the first plan export or preview of a project that has them asks once (the owner: "ask the user if it wants to include these existing
     fiber drawing on the plan. default it will not be part but let the user choose"). */
  let xcAsking = null;
  async function xcAskPlan(proj) {
    if (!proj || pmeta(proj).xcPlan != null || !xcList(proj).length) return;
    if (xcAsking) return xcAsking;
    xcAsking = (async () => {
      const n = xcList(proj).length;
      const v = await ask('Existing cables on the plan?', `Include the existing cable${n === 1 ? '' : 's'} you drew (${n}) on the plan? They are drawn as existing cables along their side of the road, with their notes, on the key map and in the DXF; with Plan style › Map sheets › Sheets for the existing cable On, the printed sheets cover them. For reference only: never in the BOQ, the PMI or the cable lengths.\nPlan style › Cables changes it later.`, [{ label: 'No', value: false }, { label: 'Yes', value: true, primary: true }]);
      S.meta[proj] = { ...pmeta(proj), xcPlan: !!v }; persist(); LOG.info('xc.plan.ask', { on: !!v });
      xcStyleRender(); // (Plan style's row shows the answer)
    })().finally(() => { xcAsking = null; });
    return xcAsking;
  }
  /** The plan's job.xcab: the cables in metres (UTM) with their ends, when the project puts them on its plan; else null (the plan as before). */
  function xcJob(proj, zone) {
    if (pmeta(proj).xcPlan !== true) return null; const L0 = xcList(proj); if (!L0.length) return null;
    const U = (q) => { const u = C.utmForward(+q[0], +q[1], zone, +q[0] < 0); return [+u.E.toFixed(3), +u.N.toFixed(3)]; };
    return L0.map((c) => ({ id: c.id, n: c.n, ug: c.kind === 'ug', pts: xcLL(c, false).map(U), start: { text: (c.start || {}).at === 'odf' ? '' : String((c.start || {}).text || ''), ...((c.start || {}).at === 'odf' && xcPt(c.start.odf) ? { odf: c.start.odf } : {}) }, end: { text: (c.end || {}).at === 'odf' ? '' : String((c.end || {}).text || ''), ...((c.end || {}).at === 'odf' && xcPt(c.end.odf) ? { odf: c.end.odf } : {}) } }));
  }
  /** Where the cables put on the plan run further than 400 m out of place k (the place nearest them): the box round those parts [E0, N0, E1, N1]
      (the roads got for it too, apart from the place's own); null: none (the place's roads cover them). */
  function xcFarBox(locs, k, XJ) {
    const dTo = (B, q) => Math.hypot(Math.max(B[0] - q[0], 0, q[0] - B[2]), Math.max(B[1] - q[1], 0, q[1] - B[3])); let b = null;
    for (const c of XJ) for (const q of c.pts) { let k0 = 0, d0 = Infinity; locs.forEach((L1, i) => { const d = dTo(L1.box, q); if (d < d0) { d0 = d; k0 = i; } }); if (k0 !== k || d0 <= 400) continue; b = b ? [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[0]), Math.max(b[3], q[1])] : [q[0], q[1], q[0], q[1]]; }
    return b;
  }
  /** The points on the project's existing cables: put on one (xcOn) or a tap of one on them (Export's poles on no cable: these are on a cable). */
  function xcOnIds(proj) { const L0 = xcList(proj), ids = new Set(L0.map((c) => c.id)), out = new Set(); L0.forEach((c) => c.taps.forEach((t) => { if (t.pole) out.add(String(t.pole)); })); points.forEach((p) => { if (p.project === proj && p.xcOn && ids.has(p.xcOn)) out.add(String(p.id)); }); return out; }
  /** The KMZ's folder "Existing cables (reference)": each cable's line and its ends (core.js buildKml, opts.excab). */
  const xcKml = () => xcList(S.project).map((c) => ({ name: xcName(c), kind: xcKind(c), len: xcLen(c), from: xcEndSay(c, 'start'), to: xcEndSay(c, 'end'), side: c.side === 'R' ? 'right' : 'left', pts: xcLL(c).map(([lat, lon]) => ({ lat, lon })) }));
  /** Plan style › Cables › Existing cables you drew: this project's choice shown (none drawn: said). */
  function xcStyleRender() {
    const b = $('stXc'); if (!b || !S.project) return; const on = pmeta().xcPlan === true, n = xcList(S.project).length;
    b.querySelectorAll('.chip').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.v === (on ? '1' : '0'))));
    $('stXcHint').textContent = `${n ? `This project has ${n} existing cable${n === 1 ? '' : 's'} drawn along the road (Route › ＋ Existing).` : 'This project has none yet (Route › ＋ Existing draws one).'} On the plan: on its existing cable layers with their notes, on the key map and in the DXF; the printed sheets cover them when Map sheets › Sheets for the existing cable is On (${exSheetsOf(S.project) === 'on' ? 'it is' : 'it is Off'}). For reference only: never in the BOQ, the PMI or the cable lengths.${pmeta().xcPlan == null && n ? ' Not asked yet: the first plan asks.' : ''}`;
  }
  $('stXc').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b || !S.project) return; S.meta = S.meta || {}; S.meta[S.project] = { ...pmeta(), xcPlan: b.dataset.v === '1' }; persist(); renderStyle(); });
  /* (stage 29, sheets for the existing cable) The owner (on beta 7.35): "On the printed pdf export plan, allow user to select if it wants to include grid of the
     existing cable. Default is the new fiber scope only and leave existing on keymap or dxf only exports". This project's choice, Sheets for the existing cable
     (pmeta().exSheets 'off' | 'on'), in Plan style › Map sheets and on Export › Plan drawing. Off: the GEO sheets of the printed plan (the PDF of the sheets, the
     One PDF) and of the Drawing cover the new fiber scope only (planJob: job.newScope, dxftpl.js); the existing cable (an existing fiber off the new route, the
     points on an existing cable you drew, and those cables when they are on the plan) stays drawn and on the key map, and the DXF has every sheet, its too, on the
     same grid (newScope.all). On: sheets for it too, as before. The BOQ and the PMI are the same either way. Unset: Off; but a plan edited on the Drawing before
     this choice came (an item placed, moved or styled by hand, the grid moved or kept, its places kept, an RTA plan's own edits) keeps its sheets: On, until the
     user changes it. Kept at the project's first plan (exSheetsKept: kept On for that reason), so an edit made later does not change it. */
  function exSheetsOf(proj, save) {
    if (!proj) return 'off'; const m = rhRealOf(proj) || pmeta(proj), v = m.exSheets; if (v === 'on' || v === 'off') return v;
    const r = pinsAny(m) || !!m.plLock || !!m.planGrid || !!(m.rtaEd && typeof m.rtaEd === 'object' && Object.keys(m.rtaEd).length) ? 'on' : 'off';
    if (save) { exSheetsPut(proj, r, r === 'on'); LOG.info('plan.exsheets.first', { v: r }); }
    return r;
  }
  /** (stage 29) This project's Sheets for the existing cable set (kept: kept On for a plan edited before the choice came); the project's own meta (the
      Drawing's view of another plan too, rhV). */
  function exSheetsPut(proj, v, kept) {
    S.meta = S.meta || {}; const R = rhRealOf(proj), put = (o) => { o.exSheets = v; if (kept) o.exSheetsKept = true; else delete o.exSheetsKept; };
    if (R) { put(R); if (S.meta[proj] && S.meta[proj] !== R) put(S.meta[proj]); } else { const o = { ...pmeta(proj) }; put(o); S.meta[proj] = o; }
    persist();
  }
  /** (stage 29) The existing cable of the open project: its existing fibers (two points or more) and the existing cables drawn (Route › ＋ Existing). */
  function exCabOf() { return { fib: S.project ? fibers().filter((f) => f.ex && f.path.length > 1).length : 0, xc: S.project ? xcList(S.project).length : 0 }; }
  /** (stage 29) Plan style › Map sheets › Sheets for the existing cable and Export › Plan drawing's row (shown when the project has an existing cable): the choice, its hint. */
  function exShRender() {
    const v = exSheetsOf(S.project), E = exCabOf(), m = S.project ? rhRealOf(S.project) || pmeta() : {}, any = !!(E.fib || E.xc);
    [['stExSh', 'aria-pressed'], ['dxfExSh', 'aria-checked']].forEach(([id, at]) => { const b = $(id); if (b) b.querySelectorAll('.chip').forEach((x) => { const k = x.dataset.v === v; x.setAttribute(at, String(k)); if (at === 'aria-checked') x.tabIndex = k ? 0 : -1; }); });
    const has = any ? `This project: ${[E.fib ? `${E.fib} existing fiber${E.fib === 1 ? '' : 's'}` : '', E.xc ? `${E.xc} existing cable${E.xc === 1 ? '' : 's'} drawn along the road${pmeta().xcPlan === true ? ' (on the plan)' : ' (not on the plan: Cables)'}` : ''].filter(Boolean).join(' and ')}.` : 'This project has no existing cable: its sheets are the same either way.';
    const say = v === 'off' ? 'Off: the printed plan (the PDF of the sheets, the One PDF) and the Drawing have map sheets for the new fiber scope only. The existing cable is still drawn and shown on the key map, and the AutoCAD file (DXF) has its sheets too.'
      : `On: map sheets for the existing cable too, in the PDF, the One PDF, the Drawing and the DXF.${m.exSheetsKept ? ' Kept On for this project: its plan was edited on the Drawing before this choice came, so its sheets stay as they were.' : ''}`;
    if ($('stExShHint')) $('stExShHint').textContent = `${say} The BOQ and the PMI are the same either way. ${has}`;
    const row = $('dxfExShRow'); if (row) { row.hidden = !(S.project && any && dxfMode() === 'tpl' && !isAcc()); if ($('dxfExShHint')) $('dxfExShHint').textContent = v === 'off' ? 'The PDF prints the new fiber’s sheets only; the existing cable stays on the key map and in the DXF (Plan style › Map sheets).' : 'The PDF prints the existing cable’s sheets too (Plan style › Map sheets).'; }
  }
  const exShClick = (e) => { const b = e.target.closest('.chip'); if (!b || !S.project || !['on', 'off'].includes(b.dataset.v)) return; exSheetsPut(S.project, b.dataset.v, false); LOG.info('plan.exsheets', { v: b.dataset.v }); renderStyle(); exShRender(); try { if (drw && !$('drawing').hidden) drwPhSoon(50); } catch (x) { /* no Drawing */ } };
  $('stExSh').addEventListener('click', exShClick); $('dxfExSh').addEventListener('click', exShClick);

  function fitProject() {
    const pts = projPoints();
    if (pts.length === 1) map.setView([pts[0].lat, pts[0].lon], 18);
    else if (pts.length) map.fitBounds(L.latLngBounds(pts.map((p) => [p.lat, p.lon])).pad(0.15), { maxZoom: 19 });
  }
  const baseName = (b) => (b === 'offline' ? `Offline map: ${packNames(shownPacks()) || 'pack'}` : b === 'satellite' ? 'Satellite imagery (online)' : 'Street map (online)');
  function setBase(b, quiet) {
    if (b === 'offline' && !shownPacks().length) b = 'street';
    S.base = b; persist();
    map.removeLayer(mainBase); mainBase = baseLayer(b, 'main').addTo(map); mainBase.bringToBack();
    if (pinMap) { pinMap.removeLayer(pinBase); pinBase = baseLayer(b, 'pin').addTo(pinMap); pinBase.bringToBack(); if (b !== 'satellite') pinAttr('esri'); }
    $('pinLayerName').textContent = { street: 'Street', satellite: 'Satellite', offline: 'Offline map' }[b]; satPill(); // (beta 7.60: Satellite · TomTom)
    drawAreas();
    if (!quiet) toast(baseName(b), 1800);
  }
  let basePicked = 0; // ((2.45.45, offline) when a map was picked with the layers button: not switched again by itself for 2 minutes)
  function cycleBase() {
    const bases = ['street', 'satellite'].concat(shownPacks().length ? ['offline'] : []);
    autoOffline = false; basePicked = Date.now();
    setBase(bases[(bases.indexOf(S.base) + 1) % bases.length]);
  }
  $('layerBtn').addEventListener('click', cycleBase);
  $('pinLayerBtn').addEventListener('click', cycleBase);
  // No signal: switch to the offline pack automatically (and back when the connection returns).
  let autoOffline = false;
  function goOfflineIfPossible() {
    if (navigator.onLine || S.base === 'offline' || !shownPacks().length) return;
    S.baseBefore = S.base; autoOffline = true; setBase('offline', true);
    toast(`No internet — showing the offline map (${packNames(shownPacks())})`, 3500);
  }
  /* (2.45.45, offline) The phone shows a signal (or Wi-Fi), yet the online map does not come (no data, too weak, nothing answers): the offline
     map too, where a map pack covers the place (before, only when the phone said it was offline: the map stayed empty, a hint after ~45 s).
     No tile for 8 s, or the servers not reached at all, with none come in the last 8 s. Back with the layers button (then not again for 2
     minutes), or by itself when the phone goes offline and online again. */
  streetStuck = (why) => {
    if (S.base !== 'street' || autoOffline || Date.now() - basePicked < 120000) return;
    const c = map.getCenter(), P = shownPacks().filter((p) => bbHits(p.bbox, c.lat, c.lng, c.lat, c.lng)); if (!P.length) return;
    S.baseBefore = S.base; autoOffline = true; setBase('offline', true); LOG.info('map.autoOffline', { why: String(why || '').slice(0, 80), packs: P.map((p) => p.id) });
    toast(`The online map is not coming — showing the offline map (${packNames(P)})`, 4000);
  };
  window.addEventListener('offline', goOfflineIfPossible);
  window.addEventListener('online', () => { if (autoOffline) { autoOffline = false; setBase(S.baseBefore || 'street', true); toast('Back online', 1500); } });
  $('locateBtn').addEventListener('click', () => {
    if (!watchId) startGps();
    if (fix) map.setView([fix.lat, fix.lon], Math.max(map.getZoom(), 18));
    else toast('Waiting for GPS…');
  });

