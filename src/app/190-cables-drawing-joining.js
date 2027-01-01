  /* ================= v2.42.21: draw the cable route on the map =================
     A drag that starts on a pole draws: the poles near the line snap to it (Snap: Auto by the zoom, or 5–25 m; the side the line
     runs along, not across the street), shown as you drag; a drag anywhere else moves the map. The fiber you are on (fibAdd) shows a
     ring at its end: drag from it, or tap the next pole (the way along the spans, else a new span), to go on; tap a pole on it: the
     cable only passes it (off the fiber, its neighbours linked); tap a pole it passes: attached again. From a pole in the middle of a
     fiber a drag starts a new fiber (a branch). ✓ (or Esc) finishes it: where an end meets another cable and the pole has no closure,
     the bar asks whether to add one (never added without asking). One small bar holds the rest; Route tools (⋯) the spans, runs,
     fiber details, Link in capture order and Clear. Proposed cables are the app's three; an existing cable any size (cores). */
  const SNAP_CH = ['auto', 5, 10, 15, 20, 25], EX_SIZES = [12, 24, 48, 72, 96, 144, 288];
  const snapPref = () => (SNAP_CH.includes(S.routeSnap) ? S.routeSnap : 'auto');
  function mPerPx() { if (drwEd && drw && drw.view) return (window.devicePixelRatio || 1) / drw.view.sc; /* beta 6.7: the Drawing's metres a pixel (Edit route: Auto snap by its zoom) */ try { const c = map.getSize().divideBy(2), a = map.containerPointToLatLng(c), b = map.containerPointToLatLng(c.add([100, 0])); return map.distance(a, b) / 100 || 1; } catch (e) { return 1; } }
  const snapM = () => { const v = snapPref(); return v === 'auto' ? Math.max(5, Math.min(25, Math.round(24 * mPerPx()))) : v; };
  const snapLbl = () => (snapPref() === 'auto' ? `Auto ${snapM()} m` : `${snapPref()} m`);
  const exCores = (f) => (+f.cores >= 2 ? Math.round(+f.cores) : 12);
  const fibCabShort = (f) => (f.ex ? `Existing ${exCores(f)}C` : CAB[f.cab] ? CAB[f.cab].short : 'cable not set');
  const fibCabName = (f) => (f.ex ? `Existing ${exCores(f)}C (drawn only)` : CAB[f.cab] ? CAB[f.cab].label : 'Cable not set');
  /* beta 6.7 (the owner: "allow a selection by the user … what is the conduit using same as the CEF (32mm, 50mm, 114.3mm, 1run or 2run)?
     also hdd is machine drill by default and airblown fiber is used by default but for non airblown, it should be Trench (open, shallow
     w/ concrete or w/out)"): how a new UG cable (a RUN) is laid, and its conduit. f.ugm: 'hdd' (machine drilled), 'open', 'shc' / 'sh'
     (shallow trench with / without concrete) or 'micro' (micro trench); unset: HDD for air-blown fiber, open trench for a conventional
     UG cable. f.cd: '32', '50' or '114.3' mm, f.cdr: 1 or 2 runs; unset: the CEF plan's, 2 runs of 114.3 mm. The PMI and the GEO sheets'
     BOQ count each UG span by the first new UG cable on it (dxftpl). */
  const UG_METHODS = [['hdd', 'HDD (drilled)', 'HDD, machine drilled'], ['open', 'Open trench', 'Open trench'], ['shc', 'Shallow, concrete', 'Shallow trench with concrete'], ['sh', 'Shallow, no concrete', 'Shallow trench without concrete'], ['micro', 'Micro trench', 'Micro trench']];
  const UG_CDS = ['32', '50', '114.3'];
  const ugDefM = (cab) => (CAB[cab] && CAB[cab].fam === 'convug' ? 'open' : 'hdd');
  const ugOf = (f) => ({ m: UG_METHODS.some(([k]) => k === f.ugm) ? f.ugm : ugDefM(f.cab), cd: UG_CDS.includes(String(f.cd)) ? String(f.cd) : '114.3', cr: +f.cdr === 1 ? 1 : 2 });
  const ugTxt = (u) => `${UG_METHODS.find(([k]) => k === u.m)[2]}, ${u.cr} run${u.cr > 1 ? 's' : ''} of ${u.cd} mm conduit`;
  /** The next new fiber's cable: the project's cable (proposed), or an existing cable of its size (beta 6.7: a UG cable's method and conduit as set for it, else the defaults). */
  const nextSpec = () => { const m = pmeta(); return { cab: cableSel() || 'L12', ex: !!m.fibEx, cores: +m.fibCores >= 2 ? Math.round(+m.fibCores) : 12, ugm: m.fibUgm || '', cd: m.fibCd || '', cdr: +m.fibCdr || 0 }; };
  /* beta 6.7 (the owner: "a RUN that is partly drilled and partly trenched must be settable per span"): a span's own way, over its RUN's:
     f.ugs[spanKey] = { m?, cd?, cr? } on the RUN that counts the span (its first new UG RUN). The override is the span's (the stretch
     between the two points): the span is counted once, however many UG cables share it, so it applies to all of them. Undo, the save and
     Share carry it with the RUN. */
  function ugRunsOn(a, b, F) { const k = spanKey(a, b); return (F || fibers()).filter((f) => !f.ex && isUG(f.cab) && f.path.some((x, i) => i && spanKey(f.path[i - 1], x) === k)).sort((x, y) => x.n - y.n); }
  function ugSpanOwn(a, b, F) { const k = spanKey(a, b); for (const f of ugRunsOn(a, b, F)) if (f.ugs && f.ugs[k]) return f.ugs[k]; return null; }
  /** How the span a–b is laid: its own setting over its first new UG RUN's ({ m, cd, cr, n: that RUN, own: set on the span }), or null. */
  function ugSpanOf(a, b, F) {
    const R = ugRunsOn(a, b, F); if (!R.length) return null; const u = ugOf(R[0]), o = ugSpanOwn(a, b, F) || {};
    return { ...u, ...(UG_METHODS.some(([k]) => k === o.m) ? { m: o.m } : {}), ...(UG_CDS.includes(String(o.cd)) ? { cd: String(o.cd), cr: +o.cr === 1 ? 1 : 2 } : {}), n: R[0].n, own: !!(o.m || o.cd), base: u };
  }
  /** Set (or clear: '') the span's own method ({ m }) or conduit ({ cd: '2x114.3' }), with Undo. */
  function ugSpanSet(a, b, ch) {
    const F = fibers(), R = ugRunsOn(a, b, F); if (!R.length) return; const k = spanKey(a, b), snap = routeSnap(), was = ugSpanOf(a, b, F), cur = { ...(ugSpanOwn(a, b, F) || {}) };
    if ('m' in ch) { if (ch.m) cur.m = ch.m; else delete cur.m; }
    if ('cd' in ch) { if (ch.cd) { const [r, c] = String(ch.cd).split('x'); cur.cd = c; cur.cr = +r === 1 ? 1 : 2; } else { delete cur.cd; delete cur.cr; } }
    R.forEach((f) => { if (f.ugs && f.ugs[k]) { f.ugs = { ...f.ugs }; delete f.ugs[k]; if (!Object.keys(f.ugs).length) delete f.ugs; } }); // (one place: the RUN that counts it)
    if (cur.m || cur.cd) R[0].ugs = { ...(R[0].ugs || {}), [k]: cur };
    const now = ugSpanOf(a, b, F); if (JSON.stringify([was.m, was.cd, was.cr, was.own]) === JSON.stringify([now.m, now.cd, now.cr, now.own])) { routeRefresh(); return; }
    routeUndo.push(snap); setRoute(null, F); routeRefresh(); toast(`Span ${fibName(a)} → ${fibName(b)}: ${now.own ? ugTxt(now) : `as RUN ${now.n} (${ugTxt(now)})`}`, 3500);
  }
  const ugNew = (sp) => (!sp.ex && isUG(sp.cab) ? { ...(sp.ugm ? { ugm: sp.ugm } : {}), ...(sp.cd ? { cd: sp.cd } : {}), ...(sp.cdr ? { cdr: sp.cdr } : {}) } : {}); // (only what was set: unset follows the cable type)
  const setNext = (o) => { S.meta[S.project] = { ...pmeta(), ...o }; persist(); };
  const nextFibN = (F) => (F || fibers()).reduce((m, f) => Math.max(m, f.n), 0) + 1;
  const xyOf = (lat0) => { const k = Math.cos(lat0 * Math.PI / 180) * 111320; return (p) => ({ x: p.lon * k, y: p.lat * 110574 }); };
  function projOn(q, poly) { // the nearest point of a polyline: distance, length along it, side (+ left, - right)
    let best = { d: 1e12, t: 0, side: 0 }, acc = 0;
    for (let i = 1; i < poly.length; i++) {
      const a = poly[i - 1], b = poly[i], dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy, Ln = Math.sqrt(L2);
      const u = L2 ? Math.max(0, Math.min(1, ((q.x - a.x) * dx + (q.y - a.y) * dy) / L2)) : 0, cx = a.x + u * dx, cy = a.y + u * dy, d = Math.hypot(q.x - cx, q.y - cy);
      if (d < best.d) best = { d, t: acc + u * Ln, side: Math.sign(dx * (q.y - a.y) - dy * (q.x - a.x)) };
      acc += Ln;
    }
    return { ...best, len: acc };
  }
  /** The points a line drawn from the point id snaps to, in order: id first, the points within su metres of the line (a point well
      off to one side where most points near it are on the other: across the street, left out), and the point nearest its end
      (within twice su). */
  function snapSeq(id, ll, su) {
    const pts = routePts(), by = new Map(pts.map((p) => [p.id, p])), s0 = id != null ? by.get(id) : null; if (id != null && !s0) return [];
    if (!ll.length) return s0 ? [id] : [];
    const f = xyOf(s0 ? s0.lat : ll[0].lat), line = s0 ? [f(s0), ...ll.map(f)] : ll.map(f); if (line.length < 2) return s0 ? [id] : [];
    const C = [];
    pts.forEach((p) => { if (p.id === id) return; const r = projOn(f(p), line); if (r.d <= su) C.push({ id: p.id, ...r, on: true }); });
    C.forEach((c) => { const w = C.filter((o) => Math.abs(o.t - c.t) <= 60), plus = w.filter((o) => o.side > 0).length, minus = w.filter((o) => o.side < 0).length;
      if (c.d > 6 && ((c.side > 0 && plus < minus) || (c.side < 0 && minus < plus))) c.on = false; });
    const end = line[line.length - 1], T = projOn(end, line).len; let e = null;
    pts.forEach((p) => { if (p.id === id) return; const q = f(p), d = Math.hypot(q.x - end.x, q.y - end.y); if (d <= 2 * su && (!e || d < e.d)) e = { id: p.id, d }; });
    if (e) { const c = C.find((x) => x.id === e.id); if (c) { c.on = true; c.t = Math.max(c.t, T); } else C.push({ id: e.id, d: e.d, t: T + 1, side: 0, on: true }); }
    if (!s0) { // v2.42.22: a line drawn from anywhere starts at the point nearest its start (within twice su)
      const a = line[0]; let b = null; pts.forEach((p) => { const q = f(p), d = Math.hypot(q.x - a.x, q.y - a.y); if (d <= 2 * su && (!b || d < b.d)) b = { id: p.id, d }; });
      if (b && (!e || b.id !== e.id)) { const c = C.find((x) => x.id === b.id); if (c) { c.on = true; c.t = -1; } else C.push({ id: b.id, d: b.d, t: -1, side: 0, on: true }); }
    }
    const seq = C.filter((c) => c.on).sort((x, y) => x.t - y.t).map((c) => c.id);
    return (s0 ? [id, ...seq] : seq).filter((x, i, a) => a.indexOf(x) === i);
  }
  /** The links with a span added for each step of the way that has none (a new fiber's cable). */
  function linksFor(way, cab) {
    const L = links(), have = new Set(L.map((l) => spanKey(l[0], l[1]))), add = [];
    for (let i = 1; i < way.length; i++) { const k = spanKey(way[i - 1], way[i]); if (!have.has(k)) { have.add(k); add.push(linkWith(way[i - 1], way[i], cab)); } }
    return add.length ? L.concat(add) : null;
  }
  const onAnyFiber = (F) => new Set(F.filter((g) => !g.ex).flatMap((g) => g.path.slice(1).map((x, j) => spanKey(g.path[j], x))));
  /** The points the fiber passes without being on them: route points within the snap distance of its line. */
  function fibPasses(f, by) {
    if (!f || f.path.length < 2) return [];
    const P = f.path.map((id) => by.get(id)).filter(Boolean); if (P.length < 2) return [];
    const xy = xyOf(P[0].lat), line = P.map(xy), su = snapM(), on = new Set(f.path);
    return routePts().filter((p) => !on.has(p.id) && projOn(xy(p), line).d <= su).map((p) => p.id);
  }
  /* ================= v2.42.24: one list of cables (RUN 1, RUN 2…), one way to start a cable =================
     ＋ New cable (or, with no cable in the bar, a tap on a pole or a line drawn) opens the New cable sheet: its type first (proposed: the
     light cable, figure 8, UG; or an existing cable and its size), then Draw it on the map, or Follow the capture order (a RUN for each
     stretch the capture order links). ✓ Finish ends the cable: the next tap or line never goes on with it; only Continue does (in the
     list of cables, or a pole's options). ✕ Cancel takes back everything since the cable was started or continued. */
  function rtStart(n, at, snap) { rtSnap0 = snap || routeSnap(); rtActivate(n, at); }
  function rtPenSet() { if (!rtPenOn()) { S.routePen = true; persist(); } rtApplyMode(); }
  function rtOpenSheet(o) {
    rtSheet = { from: null, seq: null, ...(o || {}) }; rtPop = 'newcab'; routeSel = null; spanSel = null; rtTools = false; rtDraftLayer.clearLayers();
    if (rtSheet.seq && rtSheet.seq.length > 1) { const by = new Map(routePts().map((p) => [p.id, p])); L.polyline(rtSheet.seq.map((x) => by.get(x)).filter(Boolean).map((p) => [p.lat, p.lon]), { pane: 'routePane', color: fibColor({ n: nextFibN() }), weight: 6, opacity: 0.85, dashArray: '10 7', interactive: false }).addTo(rtDraftLayer); }
    routeRefresh(rtSheet.from ? [rtSheet.from] : []);
  }
  function rtSheetClose() { rtSheet = null; if (rtPop === 'newcab') rtPop = null; rtDraftLayer.clearLayers(); }
  function rtCancel() {
    const q = rtSnap0, n = fibAdd; if (n == null) return; rtSnap0 = null; fibAdd = null; fibSel = null; fibAt = 'end'; fibTouched = false; rtPop = null; routeSel = null;
    const same = !q || JSON.stringify(routeSnap()) === JSON.stringify(q); // (nothing changed: nothing saved, the approval and the Share time untouched)
    if (!same) { routeUndo.push(routeSnap()); setRoute(q.l, q.f); }
    routeRefresh(); toast(q && !q.f.some((f) => f.n === n) ? `RUN ${n} cancelled: nothing saved` : same ? `RUN ${n}: nothing changed` : `RUN ${n}: what you changed since you started it is taken back`, 2800);
  }
  /** (beta 7.84, the owner's finalized list) The third way to make a cable, on every network type: its two ends tapped, the app finds the way. */
  const rtWayLbl = (q) => (svPurpose(S.project) === 'As-plan' ? `<label><input type="radio" name="rtHow" value="way"${q.how === 'way' ? ' checked' : ''}> Link along the roads: tap where it ${q.from ? 'ends' : 'starts and where it ends'} (a proposal you accept: new poles, pull-offs and cross-overs where they are needed)</label>` : '');
  /** The New cable sheet's Start: drawn (from the pole tapped, along the line drawn, or from its first tap), or along the capture order. */
  function rtSheetStart(how) {
    const q = rtSheet || {}, F = fibers(), sp = nextSpec(), snap = routeSnap(); rtSheetClose();
    if (how === 'cap' && !q.from && !q.seq) { captureCables(sp); return; }
    if (['link', 'auto', 'way'].includes(how) && !q.seq) renderRtPop(); // ((beta 7.84) the sheet goes: on a phone it stayed over the map)
    if ((how === 'link' || how === 'auto') && !q.from && !q.seq) { guard(() => odlStart(how), 'Not worked out'); return; } // ((beta 7.72, ODN session 10))
    if (how === 'way' && !q.seq) { if (sp.ex || !CAB[sp.cab] || isUG(sp.cab)) { toast('Link along the roads is for a new aerial cable: pick its type first, or draw this one', 5000); return; } guard(() => odlWayStart(sp.cab, q.from || ''), 'Not worked out'); return; } // (beta 7.84)
    const n = nextFibN(F), path = q.seq && q.seq.length > 1 ? q.seq.slice() : q.from ? [q.from] : [];
    routeUndo.push(snap); F.push({ n, cab: sp.cab, side: 'auto', ex: sp.ex, ...(sp.ex ? { cores: sp.cores } : {}), ...ugNew(sp), path, fromSt: '', toSt: '' }); // (beta 6.7: + a UG cable's method and conduit)
    setRoute(!sp.ex && path.length > 1 ? linksFor(path, sp.cab) : null, F); rtStart(n, 'end', snap); fibTouched = path.length > 1; rtPenSet(); routeRefresh(path);
    toast(path.length > 1 ? `RUN ${n} · ${fibCabShort(sp)}: ${path.length} points. Go on drawing, or ✓ Finish` : path.length ? `RUN ${n} · ${fibCabShort(sp)} from ${fibName(path[0])}: tap the next pole, or drag along them` : `RUN ${n} · ${fibCabShort(sp)}: tap the pole or site it starts at, or drag along the poles`, 3500);
  }
  /** Follow the capture order: the poles (and boxes) in the order they were surveyed, linked where the next is within the gap, as cables:
      a RUN for each stretch (it ends at a gap, or where the order comes back to a pole it took), on the spans not yet on a proposed cable. */
  function captureCables(sp) {
    const F = fibers(), used = onAnyFiber(F), pairs = C.autoLinks(projPoints().filter((p) => ['Pole', 'Handhole', 'Manhole', 'Service box'].includes(elemOf(p))), pol().autoGap || 120).filter(([x, y]) => !used.has(spanKey(x, y)));
    const chains = []; let cur = null;
    pairs.forEach(([a, b]) => { if (cur && cur[cur.length - 1] === a && !cur.includes(b)) cur.push(b); else { cur = [a, b]; chains.push(cur); } });
    if (!chains.length) { toast('Nothing to add: the poles are already on cables, or consecutive poles are farther apart than the gap setting', 4000); routeRefresh(); return; }
    routeUndo.push(routeSnap()); let L2 = links(), n = nextFibN(F); const have = new Set(L2.map((l) => spanKey(l[0], l[1]))), made = [];
    chains.forEach((path) => {
      if (!sp.ex) path.slice(1).forEach((b, i) => { const k = spanKey(path[i], b); if (!have.has(k)) { have.add(k); L2 = L2.concat([linkWith(path[i], b, sp.cab)]); } });
      F.push({ n, cab: sp.cab, side: 'auto', ex: sp.ex, ...(sp.ex ? { cores: sp.cores } : {}), ...ugNew(sp), path, fromSt: '', toSt: '' }); made.push(n); n++; });
    setRoute(L2, F); routeRefresh();
    toast(`${made.length === 1 ? `RUN ${made[0]}` : `RUN ${made[0]}–${made[made.length - 1]}`} made along the capture order (${chains.reduce((t, c) => t + c.length - 1, 0)} spans): each stops where the next pole is farther than ${pol().autoGap || 120} m. Check branches and street corners.`, 5000);
  }
  /** Link in capture order as before v2.42.24 (spans only, no cables): no button now (Follow the capture order makes cables); kept for
      the tests' set-ups (__polecam.capLinks). */
  function capLinks() {
    const have = new Set(links().map(([x, y]) => spanKey(x, y))), add = C.autoLinks(projPoints().filter((p) => ['Pole', 'Handhole', 'Manhole', 'Service box'].includes(elemOf(p))), pol().autoGap || 120).filter(([x, y]) => !have.has(spanKey(x, y)));
    if (add.length) { routeUndo.push(links()); setLinks(links().concat(add.map(([x, y]) => linkWith(x, y, cableSel())))); renderPoles(); }
    return add.length;
  }
  /** A cable deleted with its spans that no other cable uses (Undo brings both back); the cables after it move down a number. */
  function deleteCable(n) {
    const F0 = fibers(), f = F0.find((x) => x.n === n); if (!f) return;
    routeUndo.push(routeSnap());
    const others = onAnyFiber(F0.filter((g) => g.n !== n)), mine = f.ex ? new Set() : new Set(f.path.slice(1).map((x, i) => spanKey(f.path[i], x)));
    const L0 = links(), L2 = L0.filter((l) => !(mine.has(spanKey(l[0], l[1])) && !others.has(spanKey(l[0], l[1])) && !(Array.isArray(l[3]) && l[3].length))), gone = L0.length - L2.length;
    const F = F0.filter((g) => g.n !== n).map((g) => (g.n > n ? { ...g, n: g.n - 1 } : g));
    fibSel = null; setRoute(L2, F); rtPendLive(); routeRefresh(); // ((stage 36, item 132) a question about it taken back)
    toast(`RUN ${n} deleted${gone ? ` with ${gone} span${gone === 1 ? '' : 's'} no other cable uses` : ''}${F.some((g) => g.n >= n) ? '; the cables after it moved down a number' : ''} (Undo brings it back)`, 4000);
  }
  /** The spans L (on no cable) as cables, joined end to end: a RUN for each stretch of one cable type (a stretch ends at a junction, a dead end or
      where the type changes; a span's other runs each a RUN of their own the same way), each from its end at a site, ODC or ODF, else the end
      surveyed first. [{ path, cab }]. (routeMigrate's walk; (stage 36, item 128) Make cable uses it too.) */
  function looseStretches(L) {
    const ord = new Map(projPoints().map((p, i) => [p.id, i])), o = (id) => (ord.has(id) ? ord.get(id) : 1e9), out = [], layers = [];
    L.forEach((l) => runsOf(l).forEach((k, i) => { (layers[i] || (layers[i] = [])).push([l[0], l[1], k || '']); }));
    layers.forEach((E) => { if (!E) return;
      const adj = new Map(); E.forEach((e, i) => [e[0], e[1]].forEach((v) => { if (!adj.has(v)) adj.set(v, []); adj.get(v).push(i); }));
      const brk = (v) => { const a = adj.get(v) || []; return a.length !== 2 || E[a[0]][2] !== E[a[1]][2]; }, seen = new Set();
      const walk = (v, i) => { const path = [v]; let cur = v, ei = i; for (;;) { seen.add(ei); const e = E[ei], nx = e[0] === cur ? e[1] : e[0]; path.push(nx); cur = nx; if (brk(cur)) break; const nxt = adj.get(cur).find((j) => !seen.has(j)); if (nxt == null) break; ei = nxt; } return path; };
      const put = (p, cab) => { if (p.length > 2 && p[0] === p[p.length - 1]) { p.pop(); out.push({ path: p, cab }, { path: [p[p.length - 1], p[0]], cab }); } else out.push({ path: p, cab }); }; // (a stretch back to its first pole: a cable passes a pole once, so the closing span is a RUN of its own)
      [...adj.keys()].filter(brk).forEach((v) => adj.get(v).forEach((i) => { if (!seen.has(i)) put(walk(v, i), E[i][2]); }));
      E.forEach((e, i) => { if (!seen.has(i)) put(walk(e[0], i), e[2]); }); // (a ring: from any of its points)
    });
    const head = (id) => { const p = points.find((x) => x.id === id), el = p ? elemOf(p) : ''; return el === 'Site' || el === 'ODC' || el === 'ODF'; };
    out.forEach((r) => { const a = r.path[0], z = r.path[r.path.length - 1]; if ((head(z) && !head(a)) || (head(a) === head(z) && o(z) < o(a))) r.path.reverse(); });
    out.sort((x, y) => o(x.path[0]) - o(y.path[0]) || o(x.path[1]) - o(y.path[1]));
    return out;
  }
  /** v2.42.24: once for each project made before v2.42.24, when it is opened: the spans on no cable (Link in capture order, linked by
      pairs) become cables: a RUN for each stretch of one cable type (a stretch ends at a junction, a dead end or where the type changes;
      a span's other runs each a RUN of their own the same way), each RUN from its end at a site, ODC or ODF, else the end surveyed first.
      True when it made any. */
  function routeMigrate() {
    const proj = S.project, m = (S.meta || {})[proj]; if (!proj || !m || m.cables24 || m.approval) return false; // (an approved project is not changed on opening: later, once its approval is gone)
    const done = (o) => { S.meta[proj] = { ...S.meta[proj], ...(o || {}), cables24: true }; persist(); };
    const L0 = Array.isArray(m.links) ? m.links : [], F = fibers(), used = onAnyFiber(F), free = L0.filter((l) => Array.isArray(l) && l[0] && l[1] && !used.has(spanKey(l[0], l[1])));
    if (!free.length) { done(); return false; }
    const out = looseStretches(free);
    let n = nextFibN(F); out.forEach((r) => F.push({ n: n++, cab: r.cab, side: 'auto', ex: false, path: r.path, fromSt: '', toSt: '' }));
    done({ fibers: F }); LOG.info('route.migrate', { runs: out.length, spans: free.length });
    return out.length ? { n: out.length, a: n - out.length, z: n - 1 } : 0;
  }
  /** beta 6.8: once each time a project is opened: a RUN's step with no span (a pole deleted on the cable before beta 6.8: the map drew
      it joined, the Drawing and the plan cut it) is saved as a span of its cable, so every export and every phone the route is shared
      with has it. (effLinks reads it as a span all the same; an approved project is not changed on opening.) Returns how many. */
  function routeHeal() {
    const proj = S.project, m = (S.meta || {})[proj]; if (!proj || !m || m.approval || isAcc() || pointsLost) return 0;
    const gone = m.gone || {}, add = runGaps(links(), fibers(), new Set(points.filter((p) => p.project === proj).map((p) => p.id)), (id) => !!gone[id]); if (!add.length) return 0; // (over a deleted point; not over one still to come)
    setLinks(links().concat(add)); LOG.info('route.heal', { spans: add.length }); return add.length;
  }
  /* ================= (stage 36, item 128) what is drawn as a cable is what Route lists =================
     The owner: "why it shows cable on the drawing without a cable on the pane on the right side?" Route's list counted only the RUNs (the
     project's fibers), while the map, the Drawing, the plan and the BOQ draw and count every span (the project's links) with its cable type,
     on a RUN or not. Spans with a cable on no proposed RUN (linked two poles at a time, left when a RUN was taken off them, an update's) are
     listed now too, by their cable ("12C light FOC AE · 17 spans · not a cable yet"), with Make cable: a RUN for each stretch (looseStretches),
     joined end to end with a RUN of that cable where they meet at a plain pole. A pole on no span between the ends of two pieces of one cable
     is a gap: Join links it (and joins them). A cable is picked by a tap on it (the map, the Drawing) or in the list: its card says its ends,
     length, size and AE / UG, with Extend, Split, Details and Delete; the loose spans' card: Make cable, Delete. Each with ↶. */
  const CAB_FAM_W = { light: 'light', fig8: 'figure 8', conv: 'conventional', ug: 'air-blown', convug: 'conventional' };
  const cabSay = (k) => { const c = CAB[k]; return c ? `${c.cores}C ${CAB_FAM_W[c.fam] || ''} FOC ${c.method}`.replace(/\s+/g, ' ') : 'Cable not set'; }; // 12C light FOC AE, 72C conventional FOC UG
  const fibSay = (f) => (f.ex ? `Existing ${exCores(f)}C` : cabSay(f.cab));
  const END_W = { Closure: 'closure', Site: 'site', Handhole: 'handhole', Manhole: 'manhole', 'Service box': 'service box', 'Dummy NAP': 'dummy NAP' };
  function endSay(f, w, by) { if (!f.path.length) return '…'; const e = fibEnd(f, w, by); return e.kind === 'Pole' || !e.kind ? e.ref || '(no ID)' : `${e.ref || '(no ID)'} (${END_W[e.kind] || e.kind})`; }
  /** The spans of the route model R on no proposed RUN, by their cable (run 1's): [{ cab, spans, len, keys (their spanKeys) }], the most first. */
  function looseGroups(R) {
    const m = new Map(); (R ? R.spans : []).forEach((s) => { if (s.fibers && s.fibers.length) return; const k = s.cable || '', g = m.get(k) || m.set(k, { cab: k, spans: [], len: 0, keys: new Set() }).get(k); g.spans.push(s); g.len += s.len || 0; g.keys.add(spanKey(s.ia, s.ib)); });
    return [...m.values()].sort((a, b) => b.spans.length - a.spans.length || String(a.cab).localeCompare(String(b.cab)));
  }
  const looseLinks = (g) => links().filter((l) => g.keys.has(spanKey(l[0], l[1])));
  /** The gaps: a pole on no span and no cable between an end of one piece of a cable (a proposed RUN, or a stretch of spans on none) and an end
      of another of the same cable, within the capture gap of both and about on the way between them. [{ cab, a, p, b, A, B }] (A, B: { n (null:
      spans on no RUN), path }), each pole and end once, the shortest first. (stage 37, decision 6) Then a closure's point on no span and no cable
      (a pole with a closure or a dummy NAP, or with a closure or dummy NAP pin on it; a handhole, manhole or service box with a closure) within the
      capture gap of a cable's free end (a pole's or a box's: not a site's, and no other piece of cable there), further on from it than the point before
      it: a gap with that end alone (b '', B null). */
  function rtGaps(R) {
    if (!R) return [];
    const by = new Map(routePts().map((p) => [p.id, p])), F = fibers(), pieces = F.filter((f) => !f.ex && f.path.length > 1).map((f) => ({ cab: f.cab || '', n: f.n, path: f.path }));
    looseGroups(R).forEach((g) => looseStretches(looseLinks(g)).forEach((r) => pieces.push({ cab: r.cab || '', n: null, path: r.path })));
    if (!pieces.length) return [];
    const on = new Set(); links().forEach((l) => { on.add(l[0]); on.add(l[1]); }); F.forEach((f) => f.path.forEach((id) => on.add(id)));
    const free = [...by.values()].filter((p) => elemOf(p) === 'Pole' && !on.has(p.id));
    const G = pol().autoGap || 120, E = [], cand = [];
    pieces.forEach((q, i) => [q.path[0], q.path[q.path.length - 1]].forEach((id) => { const p = by.get(id); if (p) E.push({ id, i, p }); }));
    if (pieces.length > 1) free.forEach((p) => { const nb = E.filter((e) => haversine(e.p, p) <= G);
      nb.forEach((x) => nb.forEach((y) => { if (y.i <= x.i || x.id === y.id || pieces[x.i].cab !== pieces[y.i].cab) return;
        const d1 = haversine(x.p, p), d2 = haversine(p, y.p); if (d1 + d2 <= haversine(x.p, y.p) * 1.3 + 5) cand.push({ cab: pieces[x.i].cab, a: x.id, p: p.id, b: y.id, A: pieces[x.i], B: pieces[y.i], d: d1 + d2 }); })); });
    const took = new Set(), out = [];
    cand.sort((x, y) => x.d - y.d).forEach((c) => { if (took.has(c.p) || took.has(c.a) || took.has(c.b)) return; [c.p, c.a, c.b].forEach((x) => took.add(x)); out.push(c); });
    // (stage 37, decision 6) the owner: a closure's pole left off the cable at its end, as the stage 36 gaps are (Join: the span to it, the cable carried on)
    const BOX = ['Handhole', 'Manhole', 'Service box'], line = (p) => !!p && (elemOf(p) === 'Pole' || BOX.includes(elemOf(p)));
    const ends = E.filter((e) => !took.has(e.id) && line(e.p) && pieces.filter((q) => q.path.includes(e.id)).length === 1); // (a cable's free end: no other piece there)
    if (ends.length) {
      const pins = projPoints().filter((q) => elemOf(q) === 'Closure' || (elemOf(q) === 'NAP' && /dummy/i.test((q.boq || {}).napType || ''))), dn = (t) => /dummy/i.test(t || '');
      const clo = (p) => { if (elemOf(p) !== 'Pole') return !!boxClo(p); const b = p.boq || {}; return !!(p.closure || p.closureId || ((p.nap || p.napId) && dn(b.napType)) || ((p.nap2 || p.nap2Id) && dn(b.nap2Type)) || pins.some((q) => haversine(p, q) < 30)); };
      const one = [];
      by.forEach((p) => { if (on.has(p.id) || took.has(p.id) || !line(p)) return; const nb = ends.filter((e) => haversine(e.p, p) <= G); if (!nb.length || !clo(p)) return;
        nb.forEach((e) => { const P = pieces[e.i].path, pv = by.get(P[0] === e.id ? P[1] : P[P.length - 2]), d = haversine(e.p, p); if (pv && haversine(pv, p) <= d) return; one.push({ cab: pieces[e.i].cab, a: e.id, p: p.id, b: '', A: pieces[e.i], B: null, d }); }); });
      one.sort((x, y) => x.d - y.d).forEach((c) => { if (took.has(c.p) || took.has(c.a)) return; took.add(c.p); took.add(c.a); out.push(c); });
    }
    return out;
  }
  /** Two pieces of a cable as one way: A (its ids) at its end a, then via (a pole, or none), then B from its end b (b === a: they meet there).
      A keeps its direction. null if the way would pass a point twice. */
  function joinPath(A, a, B, b, via) {
    let Bf = B[0] === b ? B.slice() : B.slice().reverse(); if (a === b) Bf = Bf.slice(1);
    const mid = via != null ? [via] : [], P = A[A.length - 1] === a ? A.concat(mid, Bf) : Bf.slice().reverse().concat(mid, A);
    return new Set(P).size === P.length ? P : null;
  }
  /** RUN o's per-span UG settings onto RUN s (joined). */
  const ugsOnto = (s, o) => { if (o.ugs && Object.keys(o.ugs).length) s.ugs = { ...(o.ugs || {}), ...(s.ugs || {}) }; };
  /** The RUNs made (in F) joined end to end with a RUN of the same cable where they meet at a plain pole (no closure, NAP or box; no other cable
      there): the older RUN keeps its number and way; two RUNs made before are never joined here. Returns the RUN numbers taken off. */
  function rtJoinEnds(F, made) {
    const by = new Map(routePts().map((p) => [p.id, p])), off = [];
    const plain = (id) => { const p = by.get(id); return !!p && elemOf(p) === 'Pole' && fibEnd({ path: [id] }, 'from', by).kind === 'Pole'; };
    for (let go = true; go;) { go = false;
      for (const m of made) { if (!F.includes(m)) continue;
        for (const e of [m.path[0], m.path[m.path.length - 1]]) {
          if (!plain(e)) continue; const at = F.filter((g) => g.path.includes(e)); if (at.length !== 2) continue;
          const g = at.find((x) => x !== m); if (!g || g.ex || (g.cab || '') !== (m.cab || '') || (g.path[0] !== e && g.path[g.path.length - 1] !== e)) continue;
          const keepG = !made.includes(g) || g.n < m.n, s = keepG ? g : m, o = keepG ? m : g, P = joinPath(s.path, e, o.path, e, null); if (!P) continue;
          if (P[0] !== s.path[0]) s.fromSt = ''; if (P[P.length - 1] !== s.path[s.path.length - 1]) s.toSt = '';
          s.path = P; ugsOnto(s, o); F.splice(F.indexOf(o), 1); off.push(o.n); go = true; break;
        }
      }
    }
    off.sort((x, y) => y - x).forEach((n) => F.forEach((g) => { if (g.n > n) g.n--; })); // (the RUNs after one taken off move down a number)
    return off;
  }
  /** (stage 38, item 147) The owner: "offer that this cables are connected without a closure or dummy NAP if the FOC type and Size match for both
      AE and UG part to treat this as connected or if the user wants to put a closure or dummy NAP else offer closure only". A cable's type and
      size as one key (focKey): a new cable's type (its family with AE or UG, and its size), an existing cable's size; two cables are the same
      cable only when their keys are the same (an AE and a UG cable of one size, a 12C and a 24C, a new and an existing cable are not).
      meetHow(id, F): what can be done where cables meet at a point with no closure (one rule for Route's question and the splicing details'
      "cables meet here"): join (exactly two cables end there, nothing else there, the same cable: one cable, no closure), dn (a dummy NAP: on a
      pole, every cable there the same cable and none a figure 8), else a closure only. */
  /* (stage 39, item 152, the owner: "AE to UG same cable must be allow to be connected only without a closure") the key is the cable's kind and
     size, AE and UG alike (focKind): an aerial cable and an underground cable of one kind and size are one cable (it goes down the riser into the
     duct). The kinds as the labels say them: conventional (CONV: the AE conventional cable goes on as the UG conventional cable of its size), the
     figure 8 with the air-blown UG cable (the app's standard new AE and UG cables: 144C FOC AE goes on as 144C FOC UG; the riser takes the cable
     down, its messenger cut off); the light cable only with the light cable (it has no UG kind); an existing cable only with an existing cable of
     its size. A figure 8 and a conventional cable, or a figure 8 and a conventional UG cable, are not one cable (each its own make): a closure.
     Two cables of one method are the same cable only with the same type, as before (no two types of one method share a kind and size). */
  const FOC_KIND = { light: 'light', fig8: 'f8', ug: 'f8', conv: 'conv', convug: 'conv' };
  const focKind = (k) => (CAB[k] ? `${FOC_KIND[CAB[k].fam] || CAB[k].fam}:${CAB[k].cores}` : '');
  const focKey = (f) => (!f ? '' : f.ex ? `ex:${exCores(f)}` : focKind(f.cab));
  const sameFoc = (a, b) => { const k = focKey(a); return !!k && k === focKey(b); };
  /* (stage 39, item 152) meetHow(...).riser: the same cable, AE on one side and UG on the other: link (two RUNs ending there, nothing else): Connected
     keeps them as two RUNs, each its own type, length, UG ducts and BOQ, joined there with no closure (f.cn: the points where a RUN goes on as the
     other; cn: both RUNs say so), and no dummy NAP (an aerial box); join (one RUN made of the two) is for the same type only, as before */
  const cnAt = (g, id) => Array.isArray(g.cn) && g.cn.map(String).includes(String(id));
  function meetHow(id, F, by) {
    F = F || fibers(); const p = (by && by.get(id)) || points.find((x) => x.id === id), el = p ? elemOf(p) : '', at = F.filter((g) => g.path.includes(id));
    const used = onAnyFiber(F), loose = links().filter((l) => (l[0] === id || l[1] === id) && !used.has(spanKey(l[0], l[1]))), pc = pmeta().cable;
    const keys = at.map(focKey).concat(loose.map((l) => focKind(l[2] || pc))), same = keys.length > 1 && keys.every((k) => !!k && k === keys[0]);
    const M = new Set(at.filter((g) => !g.ex && CAB[g.cab]).map((g) => CAB[g.cab].method).concat(loose.map((l) => (CAB[l[2] || pc] || {}).method).filter(Boolean))), riser = same && M.size > 1;
    const ends = at.filter((g) => g.path[0] === id || g.path[g.path.length - 1] === id), two = !loose.length && at.length === 2 && ends.length === 2;
    const join = same && !riser && two && !!joinPath(at[0].path, id, at[1].path, id, null), link = riser && two;
    return { at, loose, same, riser, join, link, cn: link && at.every((g) => cnAt(g, id)), dn: same && !riser && el === 'Pole' && at.every((g) => g.ex || !isFig8(g.cab)), el };
  }
  /** (stage 39, item 152) Connected where an AE cable goes on as its UG cable (meetHow's link): both RUNs marked (f.cn), F changed in place. { n, a, b } or null. */
  function rtLink(id, F) {
    const m = meetHow(id, F); if (!m.link) return null;
    m.at.forEach((g) => { g.cn = [...new Set((Array.isArray(g.cn) ? g.cn.map(String) : []).concat(String(id)))]; });
    const [a, b] = m.at.slice().sort((x, y) => x.n - y.n); return { n: a.n, a: a.n, b: b.n, link: true };
  }
  /** (stage 38, item 147) Connected: the two RUNs that end at id (meetHow's join) made one RUN through it, as Make cable joins them: the lower
      number keeps its number and way, the other's far end (and its New / Existing there) becomes its end; the RUNs after the one taken off move
      down a number. F changed in place. { n, gone } or null. */
  function rtConnect(id, F) {
    const m = meetHow(id, F); if (!m.join) return null;
    const [a, b] = m.at, s = a.n < b.n ? a : b, o = s === a ? b : a, P = joinPath(s.path, id, o.path, id, null); if (!P) return null;
    const far = o.path[0] === id ? o.toSt : o.fromSt; if (P[0] !== s.path[0]) s.fromSt = far || ''; else s.toSt = far || '';
    s.path = P; ugsOnto(s, o); if (!s.cableId && o.cableId) s.cableId = o.cableId;
    F.splice(F.indexOf(o), 1); F.forEach((g) => { if (g.n > o.n) g.n--; });
    return { n: s.n, gone: o.n, moved: F.some((g) => g.n >= o.n) };
  }
  /** Route's question: Connected (one cable, no closure), with Undo. */
  function rtJoinAt(id) {
    const F = fibers(), m = meetHow(id, F); if (!m.join && !m.link) { toast('Not one cable here: the cables differ (type or size), or more than two meet. A closure joins them', 4000); return false; }
    const snap = routeSnap(), r = m.link ? rtLink(id, F) : rtConnect(id, F); if (!r) return false;
    routeUndo.push(snap); setRoute(null, F); rtPend = rtPend.filter((q) => q.id !== id); rtAskedAt(id); fibSel = r.n; rtPick = null;
    const p = points.find((x) => x.id === id); routeRefresh([id]); LOG.info('route.connect', { el: elemOf(p || {}) });
    toast(r.link ? `${p ? p.poleId || '(no ID)' : ''}: RUN ${r.a} goes on as RUN ${r.b}, one cable from AE to UG with no closure (each part keeps its own type, length and BOQ). ↶ Undo takes it back` // ((stage 39, item 152))
      : `${p ? p.poleId || '(no ID)' : ''}: RUN ${r.gone} joined to RUN ${r.n}, one cable with no closure${r.moved ? ' (the RUNs after it move down a number)' : ''}. ↶ Undo splits them again`, 4500); return true;
  }
  /** Make cable: the spans of cable cab on no RUN become RUNs (one for each stretch), joined to a RUN of theirs where they meet at a plain pole. */
  function rtMakeCable(cab) {
    const g = looseGroups(routeModel()).find((x) => x.cab === cab); if (!g) return; const sub = looseLinks(g); if (!sub.length) return;
    const F = fibers(), n0 = nextFibN(F), out = looseStretches(sub); if (!out.length) return;
    routeUndo.push(routeSnap()); let n = n0; const made = out.map((r) => ({ n: n++, cab: r.cab, side: 'auto', ex: false, path: r.path, fromSt: '', toSt: '' })); F.push(...made);
    const wasF = new Set(F.filter((f) => !made.includes(f))), before = new Map([...wasF].map((f) => [f, f.path.length]));
    rtJoinEnds(F, made); setRoute(null, F);
    const now = F.filter((f) => made.includes(f)), grown = [...wasF].filter((f) => F.includes(f) && f.path.length !== before.get(f)), runs = [...grown, ...now].map((f) => f.n).sort((x, y) => x - y);
    rtPick = runs.length === 1 ? { n: runs[0] } : null; fibSel = rtPick ? rtPick.n : null; rtSplit = null; routeSel = null; spanSel = null; routeRefresh();
    toast(`${cabSay(cab)}: ${runs.length === 1 ? `RUN ${runs[0]}` : runs.length === 2 ? `RUN ${runs[0]} and RUN ${runs[1]}` : `RUN ${runs[0]}–${runs[runs.length - 1]}`} (${g.spans.length} span${g.spans.length === 1 ? '' : 's'})`, 3500);
    LOG.info('route.makecable', { cab, spans: g.spans.length, runs: runs.length });
  }
  /** Delete: the spans of cable cab on no RUN taken off (↶ brings them back). */
  function rtLooseDel(cab) {
    const g = looseGroups(routeModel()).find((x) => x.cab === cab); if (!g) return;
    routeUndo.push(routeSnap()); setRoute(links().filter((l) => !g.keys.has(spanKey(l[0], l[1]))), null); rtPick = null; spanSel = null; routeRefresh();
    toast(`${g.spans.length} span${g.spans.length === 1 ? '' : 's'} taken off (↶ brings ${g.spans.length === 1 ? 'it' : 'them'} back)`, 3000);
  }
  /** Join a gap (a, p, b as rtGaps found it): the two spans through the pole, of its cable; two RUNs one (the lower number keeps it), a RUN and
      spans on none: the RUN goes on along them. */
  function rtJoinGap(a, p, b) {
    const gp = rtGaps(routeModel()).find((x) => x.a === a && x.p === p && x.b === (b || '')); if (!gp) return;
    const F = fibers(); routeUndo.push(routeSnap()); let L2 = links(); const have = new Set(L2.map((l) => spanKey(l[0], l[1])));
    (gp.B ? [[gp.a, gp.p], [gp.p, gp.b]] : [[gp.a, gp.p]]).forEach(([x, y]) => { if (!have.has(spanKey(x, y))) L2 = L2.concat([linkWith(x, y, gp.cab)]); });
    const fa = gp.A.n != null ? F.find((f) => f.n === gp.A.n) : null, fb = gp.B && gp.B.n != null ? F.find((f) => f.n === gp.B.n) : null; let s = null;
    if (!gp.B) { if (fa) { s = fa; if (fa.path[fa.path.length - 1] === gp.a) { fa.path = fa.path.concat([gp.p]); fa.toSt = ''; } else { fa.path = [gp.p].concat(fa.path); fa.fromSt = ''; } } } // ((stage 37, decision 6) a closure's point at a cable's end: the span to it; its RUN carried on to it)
    else if (fa && fb) { const kA = fa.n < fb.n, o = kA ? fb : fa; s = kA ? fa : fb; const P = joinPath(s.path, kA ? gp.a : gp.b, o.path, kA ? gp.b : gp.a, gp.p);
      if (P) { if (P[0] !== s.path[0]) s.fromSt = ''; if (P[P.length - 1] !== s.path[s.path.length - 1]) s.toSt = ''; s.path = P; ugsOnto(s, o); F.splice(F.indexOf(o), 1); F.forEach((g) => { if (g.n > o.n) g.n--; }); } else s = null; }
    else if (fa || fb) { s = fa || fb; const P = joinPath(s.path, fa ? gp.a : gp.b, (fa ? gp.B : gp.A).path, fa ? gp.b : gp.a, gp.p); if (P) { if (P[0] !== s.path[0]) s.fromSt = ''; if (P[P.length - 1] !== s.path[s.path.length - 1]) s.toSt = ''; s.path = P; } else s = null; }
    setRoute(L2, F); rtPick = s ? { n: s.n } : rtPick && rtPick.loose != null ? rtPick : null; fibSel = rtPick && rtPick.n != null ? rtPick.n : null; rtSplit = null; routeRefresh([gp.p]);
    toast(`Joined at ${fibName(gp.p)}${s ? `: RUN ${s.n}` : ''}`, 2800);
  }
  /** Split RUN n at the pole id (in its middle): two RUNs, the second (the next number) from that pole on; the spans stay. */
  function rtSplitAt(n, id) {
    const F = fibers(), f = F.find((x) => x.n === n); if (!f) return false; const i = f.path.indexOf(id);
    if (i <= 0 || i >= f.path.length - 1) { rtHint(`Tap a pole in the middle of RUN ${n}`, 2200); return false; }
    routeUndo.push(routeSnap()); const m = nextFibN(F), tail = f.path.slice(i), { fid, o, t, ft, cableId, ugs, ...rest } = f, g = { ...rest, n: m, path: tail, fromSt: '', toSt: f.toSt || '' }; // (a cable of its own: its own ID, its own cable ID)
    if (ugs) { const kt = new Set(tail.slice(1).map((x, j) => spanKey(tail[j], x))), A = {}, B = {}; Object.entries(ugs).forEach(([k, v]) => { (kt.has(k) ? B : A)[k] = v; }); if (Object.keys(B).length) g.ugs = B; if (Object.keys(A).length) f.ugs = A; else delete f.ugs; }
    f.path = f.path.slice(0, i + 1); f.toSt = ''; F.push(g); rtSplit = null; setRoute(null, F); rtPick = { n }; fibSel = n; routeSel = null; spanSel = null; routeRefresh([id]);
    toast(`RUN ${n} split at ${fibName(id)}: RUN ${m} goes on from there`, 3000); LOG.info('route.split', { n, m }); return true;
  }
  /** Pick a cable (p: { n } a RUN, { loose: cab } the spans of a cable on no RUN, null: none); span: the span tapped ([a, b]: its details). */
  function rtPickSet(p, span) {
    rtPick = p || null; rtSplit = null; routeSel = null; rtPop = null; rtDelArm = null; spanSel = span || null; fibSel = p && p.n != null ? p.n : null; rtTools = false; routeRefresh();
  }
  /** The cable under a tap on the map (c: the map's pixels): { n } the RUN whose line (in its lane) is nearest, else { loose: cab } a span on
      no RUN; with s, the span tapped. null: none within reach. */
  function rtCableAt(c, touch) {
    const R = lastR; if (!R) return null; const tol = touch ? 18 : 12, z = map.getZoom(), po = map.getPixelOrigin(), cp = (q) => map.layerPointToContainerPoint(q.subtract(po));
    const seg = (p, a, b) => { const vx = b.x - a.x, vy = b.y - a.y, u = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / (vx * vx + vy * vy || 1))); return Math.hypot(a.x + vx * u - p.x, a.y + vy * u - p.y); };
    let best = null, sp = null;
    if (R.fib) R.fib.list.forEach((f) => { if (f.path.length < 2) return; const P = fibPx(R, f, z).map(cp); for (let k = 1; k < P.length; k++) { const d = seg(c, P[k - 1], P[k]); if (d <= tol && (!best || d < best.d)) best = { d, n: f.n }; } });
    R.spans.forEach((s) => { const d = seg(c, map.latLngToContainerPoint([s.a.lat, s.a.lon]), map.latLngToContainerPoint([s.b.lat, s.b.lon])); if (d <= tol && (!sp || d < sp.d)) sp = { d, s }; });
    if (best) return { n: best.n, s: sp ? sp.s : null };
    if (sp && !(sp.s.fibers && sp.s.fibers.length)) return { loose: sp.s.cable || '', s: sp.s };
    return null;
  }
  /** A RUN picked in the list: the map shows it when none of it is in sight. */
  function rtShowCable(f) {
    if (drwEd || !f) return; const P = f.path.map((id) => points.find((p) => p.id === id)).filter(Boolean); if (!P.length) return; const b = map.getBounds(); if (P.some((p) => b.contains([p.lat, p.lon]))) return;
    const bar = $('rtBar'), bh = bar && !bar.hidden && !deskOn() ? bar.getBoundingClientRect().height : 0, rpx = bar && !bar.hidden && deskOn() ? bar.getBoundingClientRect().width : 0;
    map.fitBounds(L.latLngBounds(P.map((p) => [p.lat, p.lon])), { paddingTopLeft: [40, 80], paddingBottomRight: [70 + rpx, 100 + bh], maxZoom: 19 });
  }
  const gapRows = (G) => G.map((q) => `<div class="rt-gap"><span>Gap at <b>${hEsc(fibName(q.p))}</b>: not linked</span><button class="ib" type="button" data-rt="join" data-a="${hEsc(q.a)}" data-p="${hEsc(q.p)}" data-b="${hEsc(q.b)}" aria-label="Join the gap at ${hEsc(fibName(q.p))}">Join</button></div>`).join('');
  const looseRow = (g, on) => `<div class="rt-li loose"><button type="button" data-rt="lpick" data-k="${hEsc(g.cab)}" aria-pressed="${!!on}"><i class="loose" style="color:${(CAB[g.cab] || {}).css || '#868e96'}"></i><span><b>${hEsc(cabSay(g.cab))}</b><small>${g.spans.length} span${g.spans.length === 1 ? '' : 's'} · not a cable yet</small></span></button><button class="ib primary" type="button" data-rt="mk" data-k="${hEsc(g.cab)}">Make cable</button></div>`;
  /** The list in the bar (no cable picked or in the bar): on a computer every cable drawn (each RUN, the spans on no RUN by their cable, the
      gaps, the existing cables drawn along the road on the map); on a phone the spans on no RUN and the gaps (the RUNs: Cables · n). */
  function rtListHtml(R, all, LG, GP, by) {
    const desk = deskOn(), info = new Map((R && R.fib ? R.fib.list : []).map((f) => [f.n, f])); let h = '';
    if (desk) h += all.map((g) => `<button class="rt-li" type="button" data-rt="pick" data-n="${g.n}" aria-pressed="false"><i class="${g.ex ? 'ex' : ''}" style="background:${fibColor(g)};color:${fibColor(g)}"></i><span><b>RUN ${g.n}</b> ${hEsc(fibSay(g))}<small>${g.path.length ? `${hEsc(endSay(g, 'from', by))} → ${hEsc(endSay(g, 'to', by))} · ` : ''}${fmtLen((info.get(g.n) || {}).len || 0)}</small></span></button>`).join('');
    h += LG.map((g) => looseRow(g, false)).join('') + gapRows(GP);
    if (desk && !drwEd) h += xcList(S.project).map((c) => `<button class="rt-li" type="button" data-rt="xcedit" data-id="${hEsc(c.id)}"><i class="ex" style="background:${XC_COL};color:${XC_COL}"></i><span><b>${hEsc(xcName(c))}</b> ${xcKind(c).toLowerCase()} · for reference<small>${fmtLen(xcLen(c))}</small></span></button>`).join('');
    return h ? `<div class="rt-list" role="group" aria-label="The cables drawn">${h}</div>` : '';
  }
  /* v2.42.24: a new closure's size follows the largest proposed cable that starts, ends or passes at it (the smallest closure that
     takes it: 12C, 24C, 48C, 72C, 144C, 288C), as the route changes, until its size is chosen by hand (then it stays). A size set before
     v2.42.24 was chosen by hand: it stays. An existing closure keeps its size. boq.cloAuto: the size is the app's. */
  const CLO_CORES = [12, 24, 48, 72, 144, 288];
  function cloAutoSize(id, F, L) {
    if (!id) return ''; F = F || fibers(); L = L || links(); const used = onAnyFiber(F); let mx = 0;
    F.forEach((f) => { if (!f.ex && f.path.length > 1 && f.path.includes(id)) mx = Math.max(mx, (CAB[f.cab] || {}).cores || 0); });
    L.forEach((l) => { if ((l[0] !== id && l[1] !== id) || used.has(spanKey(l[0], l[1]))) return; runsOf(l).forEach((k) => { mx = Math.max(mx, (CAB[k] || {}).cores || 0); }); }); // (a span on no cable: its own)
    return mx ? `${CLO_CORES.find((c) => c >= mx) || 288}C` : '';
  }
  const hasClo = (p) => { const el = elemOf(p); return (el === 'Pole' && !!(p.closure || p.closureId)) || boxClo(p) || el === 'Closure'; };
  function cloAnchor(p, rp) { // the route point a closure stands at (a closure pin: the pole within 30 m)
    if (elemOf(p) !== 'Closure') return p.id; let best = null, bd = 30;
    (rp || routePts()).forEach((q) => { if (elemOf(q) !== 'Pole') return; const dd = Math.hypot((q.lon - p.lon) * Math.cos(p.lat * Math.PI / 180) * 111320, (q.lat - p.lat) * 110574); if (dd < bd) { bd = dd; best = q; } });
    return best ? best.id : null;
  }
  const cloOld = (p) => (elemOf(p) === 'Closure' ? p.status === 'Existing' : (p.boq || {}).cloSt === 'Existing');
  /** The closures of the open project whose size is the app's (or not set): set to their largest cable's. Returns how many changed. */
  async function cloSync(why) { const n = await cloSync0(why); try { return n + await odnSync(why); } catch (e) { LOG.warn('odn.sync', errInfo(e)); return n; } } // ((beta 7.72, ODN session 4) then the network's IDs)
  async function cloSync0(why) {
    const proj = S.project; if (!proj || pointsLost) return 0; const m = (S.meta || {})[proj] || {};
    await cloCefMigrate(proj); // ((beta 7.63, G3-1) before the approval check: only the mark changes
    if (why === 'open' && m.approval) return 0; // (an approved project is not changed on opening)
    const P = points.filter((p) => p.project === proj && hasClo(p)); if (!P.length) return 0;
    const F = fibers(), L = links(), rp = routePts(); let n = 0;
    for (const p of P) {
      const b = p.boq || {}; if (cloOld(p) || (b.clo && !b.cloAuto) || b.cloCef) continue; // ((beta 7.63, G3-1) cloCef: the CEF plan's size, not the route's
      const want = cloAutoSize(cloAnchor(p, rp), F, L); if (!want || (b.clo === want && b.cloAuto)) continue;
      const rec = { ...p, boq: { ...b, clo: want, cloAuto: true }, updated: new Date().toISOString() };
      try { await dbPut('points', rec); } catch (e) { LOG.warn('clo.sync', errInfo(e)); continue; }
      const i = points.indexOf(p); if (i >= 0) points[i] = rec; n++;
    }
    if (n) { LOG.info('clo.sync', { n, why }); if (why !== 'open') changedAfterApproval(proj, 'record'); }
    return n;
  }
  /** (beta 7.63, G3-1; the owner's gap list of 18 Dec) A riser closure the CEF plan put on a pole record (p.cefClo) has the CEF plan's size and
      New / Existing (boq.cloCef), not the route's: the route's auto-size (cloSync, cloPre) leaves it, cefRiserSync keeps it as the plan says,
      until a size or New / Existing is chosen by hand (that takes cloCef off). Beta 7.61 and 7.62 marked it boq.cloAuto, so the route resized
      it to its cable's (24C for a 72C): such a record is marked cloCef here, with no approval cancelled, and the CEF plan's size put back. */
  async function cloCefMigrate(proj) {
    const P = points.filter((p) => p.project === proj && p.cefClo && p.closure && (p.boq || {}).cloAuto); if (!P.length) return 0;
    for (const p of P) {
      const b = { ...(p.boq || {}), cloCef: true }; delete b.cloAuto; const rec = { ...p, boq: b };
      try { await dbPut('points', rec); } catch (e) { LOG.warn('clo.cef.mark', errInfo(e)); continue; }
      const i = points.indexOf(p); if (i >= 0) points[i] = rec;
    }
    LOG.info('clo.cef.mark', { n: P.length });
    if (cefPlans(proj).some((x) => x.pin)) splCefNeed(proj).then(() => cefRiserSync(proj)).then(() => { if (S.project === proj) renderPoles(); }).catch((e) => LOG.warn('clo.cef.mark', errInfo(e))); // (the CEF plan's size back on it)
    return P.length;
  }
  let cloTimer = 0;
  const cloSyncSoon = () => { clearTimeout(cloTimer); const proj = S.project; cloTimer = setTimeout(() => { if (S.project !== proj) return; cloSync('route').then((n) => { if (n && S.project === proj) renderPoles(); }).catch((e) => LOG.warn('clo.sync', errInfo(e))); }, 400); };
  /** The record form: a new closure with no size (or the app's) takes its largest cable's; the size shown says when it is the app's. */
  const cloPre = (b) => { if (!ed || !b || b.cloSt === 'Existing' || (b.clo && !b.cloAuto) || b.cloCef) return; if (b.cloAuto) { const p = points.find((x) => x.id === ed.id); if (p && p.cefClo) return; } const a = cloAutoSize(ed.id); if (a) { b.clo = a; b.cloAuto = true; } }; // ((beta 7.63, G3-1) a CEF riser closure: the CEF plan's size (one of 7.61 / 7.62 too, cloAuto with cefClo, until cloSync marks it)
  const cloMark = (id, b) => { const sel = $(id); if (!sel || !b || !(b.cloAuto || b.cloCef) || !b.clo) return; const o = [...sel.options].find((x) => x.value === b.clo); if (o) o.textContent = b.cloCef ? `${b.clo} · from the CEF plan` : `${b.clo} · auto (its largest cable)`; }; // ((beta 7.63, G3-1) where the size comes from
  /* ---- (beta 7.59) Automatic closures. The owner, 16 Dec: "the app should detect 2km and 4km limit and ask user to add the dummy nap and closures as
     this is needed"; and "can you add a button that will only appear if there are no dummy box or closures in between fibers limit of 2km and 4km
     respectively". Plan style › Automatic closures (S.plStyle.aclo.auto: On by default; a style saved before reads On), in an As-Plan only (not
     an As-Built, not PAT / FAT), along the new cables only (an existing cable never), every cable type with a drum (CAB.drum: 2 km a light cable,
     4 km any other). One rule: cloPlaces (C.along.clo), as the Route check says it. The app never writes a box by itself: it works out what the
     plan needs (cloNeed: the places from the route with the app's own untouched boxes left out, so the same route always gives the same places)
     and asks, one way everywhere (cloText: one line with the count, the rule and the poles; Add them / Not now); only Add them writes them, as
     real records (a hybrid closure on the pole or in the handhole, its ID blank, its size its largest cable's; a dummy NAP box with its suggested
     ID, 12C), all in one Undo step. Where it asks: after a route change is saved in Route, a pole's closure, dummy NAP or No closure changed, the
     switch turned On (cloKick: a bar, never over a record form, never while a cable is drawn); before the Drawing, the Splicing details, the
     plan, the One PDF, the KMZ, the CSV and the BOQ (cloGate: a question; Not now goes on); and a button that is there only while a stretch
     needs a box (cloBtnLabel: "Add 2 closures · 4 dummy NAPs") on the Route bar, in the Route check, on the Drawing and on the Splicing details
     page. Not now quiets the same need (the same places) until the route changes or the app is opened again; the button stays. An approved
     project: the same ask, "Add them (this ends the approval)": nothing is written, and the approval kept, until then. Each box the app wrote
     carries its mark (boq.cloApp, napApp, nap2App: the box as written, cloPrint): it travels with the record (backups, shares); the pole's
     form, the Drawing and the Splicing details say "Added by the app (Plan style › Automatic closures)". A box changed (its ID, size, status,
     type, the pole moved, splicing work at it) is the user's: the app never changes or takes it off. One the user takes off (its switch, the
     Drawing's Delete, the Splicing details' Remove from the plan too), or the Undo of Add them, ticks No closure on that pole: the next ask
     takes the pole before and names it. The app log: counts only (no pole IDs, no places). */
  const CLO_MARK = { clo: 'cloApp', n1: 'napApp', n2: 'nap2App' };
  /** The switch, for the open project: On, an As-Plan, not PAT / FAT. */
  const loopsDrawn = () => (isOdn() ? odnSet().loops : plStyle().cab.boxLoops); // ((beta 7.72) 20 m loops at boxes written on the plan: an ODN project's own switch, Off to start with (counted either way)
  const cloOn = () => !!S.project && (isOdn() ? odnSet().aclo : plStyle().aclo.auto) && svPurpose() === 'As-plan' && !isAcc(); // ((beta 7.72, D12) an ODN project: its own switch, Off to start with
  /** A box as the app wrote it (its mark), '' when it is not one the app could have written: k 'clo' | 'n1' | 'n2'. */
  function cloPrint(p, k) {
    if (!p) return ''; const b = p.boq || {}, ll = `${Math.round((+p.lat || 0) * 1e6)},${Math.round((+p.lon || 0) * 1e6)}`;
    if (k === 'clo') return p.closure && !p.closureId && b.cloSt === 'New' ? `C|${ll}|${b.cloAuto ? 'auto' : b.clo || ''}` : '';
    if (k === 'n1') return p.nap && p.napId && b.napType === 'Dummy NAP' && b.napSt === 'New' ? `D|${ll}|${p.napId}|${b.napSz || ''}` : '';
    if (k === 'n2') return p.nap && p.nap2 && p.nap2Id && b.nap2Type === 'Dummy NAP' && b.nap2St === 'New' ? `D|${ll}|${p.nap2Id}|${b.nap2Sz || ''}` : '';
    return '';
  }
  /** The app's boxes on a record still as it wrote them: { clo, n1, n2 } (a changed one is the user's). */
  function cloAppOf(p) { const b = (p && p.boq) || {}, o = {}; Object.entries(CLO_MARK).forEach(([k, m]) => { if (b[m] && b[m] === cloPrint(p, k)) o[k] = true; }); return o; }
  const cloAppAny = (p) => { const o = cloAppOf(p); return !!(o.clo || o.n1 || o.n2); };
  const CLO_SAY = 'Added by the app (Plan style › Automatic closures)';
  /** The record without the app's boxes w ({ clo, n1, n2 }): a second box takes the first place when the first goes. */
  function cloStrip(p, w) {
    const b = { ...(p.boq || {}) }, r = { ...p, boq: b };
    if (w.clo) { ['clo', 'cloSt', 'cloAuto', 'cloCef', 'cloApp', 'cloDn'].forEach((k) => delete b[k]); r.closure = false; r.closureId = ''; }
    if (w.n2) { ['nap2Type', 'nap2Sz', 'nap2St', 'nap2App'].forEach((k) => delete b[k]); r.nap2 = false; r.nap2Id = ''; }
    if (w.n1) {
      ['napType', 'napSz', 'napSt', 'napApp'].forEach((k) => delete b[k]);
      if (r.nap2 || r.nap2Id) { r.napId = r.nap2Id || ''; [['nap2Type', 'napType'], ['nap2Sz', 'napSz'], ['nap2St', 'napSt'], ['nap2App', 'napApp']].forEach(([a, z]) => { if (b[a] != null) b[z] = b[a]; delete b[a]; }); r.nap = true; r.nap2 = false; r.nap2Id = ''; }
      else { r.nap = false; r.napId = ''; }
    }
    return r;
  }
  /** The record with the app's box (kind 'closure' | 'dnap'; nid: the dummy NAP's ID), marked; virt: only for working out the places. */
  function cloPut(p, kind, nid, virt) {
    const b = { ...(p.boq || {}) }, r = { ...p, boq: b }; delete b.cloNo;
    if (kind === 'closure') { r.closure = true; r.closureId = ''; b.cloSt = 'New'; delete b.clo; delete b.cloAuto; delete b.cloCef; if (!virt) { const sz = cloAutoSize(p.id); if (sz) { b.clo = sz; b.cloAuto = true; } b.cloApp = cloPrint(r, 'clo'); } return r; }
    const two = !!(p.nap || p.napId), K = two ? ['nap2', 'nap2Id', 'nap2Type', 'nap2Sz', 'nap2St', 'nap2App', 'n2'] : ['nap', 'napId', 'napType', 'napSz', 'napSt', 'napApp', 'n1'];
    r[K[0]] = true; r[K[1]] = nid || 'APP'; b[K[2]] = 'Dummy NAP'; b[K[3]] = '12C'; b[K[4]] = 'New'; if (two) r.nap = true; // (12C: the size the pole's form gives a dummy NAP)
    if (!virt) b[K[5]] = cloPrint(r, K[6]); return r;
  }
  const cloNm = (id) => (points.find((p) => p.id === id) || {}).poleId || '(no ID)';
  const cloPl = (n, one, many) => `${n} ${n === 1 ? one : many}`;
  const cloNames = (L, max) => { const nm = L.map((x) => cloNm(x.id)), m = max || 12; return nm.length > m ? `${nm.slice(0, m).join(', ')} and ${nm.length - m} more` : nm.length > 1 ? `${nm.slice(0, -1).join(', ')} and ${nm[nm.length - 1]}` : nm[0] || ''; };
  let cloMemo = null; const cloQuiet = new Set();
  function cloSig(proj) {
    const m = pmeta(proj);
    return JSON.stringify([proj, plStyle().aclo.auto, svPurpose(proj), m.links || [], m.fibers || [], m.approval ? 1 : 0, S.plStyle || {}, S.exp || {}, pol(), alProj()]) + projPoints().map((p) => `${p.id}:${p.updated || ''}:${p.lat}:${p.lon}`).join('|');
  }
  /** What the open project needs: { proj, on, add: [{ id, kind, m, cab, cores, lim, n }], gone: [{ id, kind, slot }] (the app's untouched boxes no
      longer needed; with the switch Off, all of them), app (how many the app's boxes are), over (what can't be met: { from, to, m, lim, lite, n, text }),
      noType ([{ n }]: a RUN whose cable is not set), approved, key (the same need, the same places) }. Worked out once for the route as it is. */
  function cloNeed() {
    const proj = S.project, N = { proj, on: false, add: [], gone: [], app: 0, over: [], noType: [], approved: false, key: '' };
    if (!proj || planB || pointsLost || isAcc()) return N;
    let sig; try { sig = cloSig(proj); } catch (e) { return N; }
    if (cloMemo && cloMemo.sig === sig) return cloMemo.N;
    const on = cloOn(), P0 = points, rA = riserAutoIds, app = new Map(); let want = [], fin = null;
    projPoints().forEach((p) => { const w = cloAppOf(p); if (w.clo || w.n1 || w.n2) app.set(p.id, w); });
    try {
      if (on) { // (the route as the user made it: the app's own boxes left out; each pass's boxes put on, until a pass adds none)
        let cur = app.size ? P0.map((p) => (p.project === proj && app.has(p.id) ? cloStrip(p, app.get(p.id)) : p)) : P0;
        for (let it = 0; it < 5; it++) {
          points = cur; fin = cloPlaces(routeModel(), projPoints()); if (!fin.at.length) break;
          want = want.concat(fin.at); const put = new Map(fin.at.map((x) => [x.id, x.kind]));
          cur = cur.map((p) => (p.project === proj && put.has(p.id) ? cloPut(p, put.get(p.id), '', true) : p));
        }
      } else fin = cloPlaces(routeModel(), projPoints());
    } catch (e) { LOG.warn('clo.need', errInfo(e)); } finally { points = P0; riserAutoIds = rA; }
    const have = new Map(); app.forEach((w, id) => { if (w.clo) have.set(`${id}|closure`, { id, kind: 'closure', slot: 'clo' }); [['n1'], ['n2']].forEach(([k]) => { if (w[k]) have.set(have.has(`${id}|dnap`) ? `${id}|dnap2` : `${id}|dnap`, { id, kind: 'dnap', slot: k }); }); });
    const wk = new Set(want.map((x) => `${x.id}|${x.kind}`));
    N.on = on; N.app = have.size; N.approved = !!pmeta(proj).approval;
    N.add = on ? want.filter((x) => !have.has(`${x.id}|${x.kind}`)).map((x) => ({ id: x.id, kind: x.kind, m: Math.round(x.m), cab: x.cab, cores: x.cores, lim: x.lim, n: x.n })) : [];
    N.gone = [...have.entries()].filter(([k]) => !on || !wk.has(k)).map(([, v]) => v);
    if (fin) { N.over = fin.over.map((x) => ({ ...x, m: Math.round(x.m), text: cloOverText(x, cloNm) })); N.noType = fin.rows.filter((x) => x.t === 'noType').map((x) => ({ n: x.n, text: cloNoTypeText(x) })); }
    N.key = `${proj}|${N.add.map((x) => `${x.id}:${x.kind}`).sort().join(',')}|${N.gone.map((x) => `${x.id}:${x.slot}`).sort().join(',')}`;
    cloMemo = { sig, N }; return N;
  }
  /** The ask, in one line: "This plan needs 2 hybrid closures (no more than 4 km of 12C cable between closures) at A and B and 4 dummy NAP boxes (no
      more than 2 km of light cable between them) at C, D, E and F." (+ the app's boxes no longer needed). */
  function cloText(N, o) {
    const c = N.add.filter((x) => x.kind === 'closure'), d = N.add.filter((x) => x.kind === 'dnap'), parts = [];
    if (c.length) parts.push(`${cloPl(c.length, 'hybrid closure', 'hybrid closures')} (no more than ${c[0].lim / 1000} km of ${[...new Set(c.map((x) => `${x.cores}C`))].join(' / ')} cable between closures) at ${cloNames(c)}`);
    if (d.length) parts.push(`${cloPl(d.length, 'dummy NAP box', 'dummy NAP boxes')} (no more than ${d[0].lim / 1000} km of light cable between them) at ${cloNames(d)}`);
    let t = parts.length ? `This ${N.approved ? 'approved ' : ''}plan needs ${parts.join(' and ')}.` : '';
    if (N.on && N.gone.length && !(o && o.addOnly)) t += `${t ? ' ' : ''}${N.gone.length === 1 ? `1 ${N.gone[0].kind === 'dnap' ? 'dummy NAP box' : 'hybrid closure'} the app added is no longer needed (at ${cloNm(N.gone[0].id)})` : `${N.gone.length} boxes the app added are no longer needed (at ${cloNames(N.gone)})`}.`;
    return t;
  }
  /** The button's words: "Add 2 closures", "Add 4 dummy NAPs", "Add 2 closures · 4 dummy NAPs" ('' when nothing is needed). */
  const cloBtnLabel = (N) => { if (!N || !N.on || !N.add.length) return ''; const c = N.add.filter((x) => x.kind === 'closure').length, d = N.add.length - c; return `Add ${[c ? cloPl(c, 'closure', 'closures') : '', d ? cloPl(d, 'dummy NAP', 'dummy NAPs') : ''].filter(Boolean).join(' · ')}`; };
  const cloCounts = (L) => ({ clo: L.filter((x) => x.kind === 'closure').length, dn: L.filter((x) => x.kind !== 'closure').length });
  /** Every untouched box of the app's in the open project: [{ id, kind, slot }]. */
  const cloAppAll = () => { const o = []; projPoints().forEach((p) => { const w = cloAppOf(p); if (w.clo) o.push({ id: p.id, kind: 'closure', slot: 'clo' }); if (w.n1) o.push({ id: p.id, kind: 'dnap', slot: 'n1' }); if (w.n2) o.push({ id: p.id, kind: 'dnap', slot: 'n2' }); }); return o; };
  let cloStep = null; const cloSteps = new Map(); // (the last Add them / Remove: { id, proj, how, n, before, after })
  /** Add them (how 'add': N.add), Remove (how 'gone': N.gone; 'off': every box of the app's): written as one step, with Undo. Returns how many. */
  async function cloApply(N, how, o) {
    o = o || {}; const proj = S.project; if (!proj || !N || N.proj !== proj) return 0;
    const L = how === 'add' ? N.add : how === 'off' ? cloAppAll() : N.gone; if (!L.length) return 0;
    const now = new Date().toISOString(), by = new Map(points.map((p) => [p.id, p])), next = new Map(), given = [], R = how === 'add' ? routeModel() : null;
    for (const x of L) {
      const p0 = next.get(x.id) || by.get(x.id); if (!p0 || p0.project !== proj) continue;
      let nid = ''; if (how === 'add' && x.kind === 'dnap') { nid = dummyNapIdFor(x.id, given.concat([p0.napId, p0.nap2Id].filter(Boolean)), R); given.push(nid); }
      const r = how === 'add' ? cloPut(p0, x.kind, nid) : cloStrip(p0, { [x.slot]: true });
      next.set(x.id, { ...r, updated: now, updatedBy: byLine() });
    }
    if (!next.size) return 0;
    const before = [...next.keys()].map((id) => JSON.parse(JSON.stringify(by.get(id)))), done = [];
    try { for (const [id, r] of next) { await dbPut('points', r); done.push(id); const i = points.findIndex((q) => q.id === id); if (i >= 0) points[i] = r; } }
    catch (e) {
      LOG.warn('clo.write', errInfo(e)); for (const id of done) { const r0 = before.find((r) => r.id === id); try { await dbPut('points', r0); const i = points.findIndex((q) => q.id === id); if (i >= 0) points[i] = r0; } catch (e2) { /* (as far as it went) */ } }
      toast('Not saved: the boxes could not be written. Try again', 4000); return 0;
    }
    changedAfterApproval(proj, 'record'); cloMemo = null;
    const ct = cloCounts(L), step = { id: uid(), proj, how, n: next.size, ct, before: how === 'add' ? before.map((r) => ({ ...r, boq: { ...(r.boq || {}), cloNo: 'Yes' } })) : before, after: [...next.values()].map((r) => JSON.parse(JSON.stringify(r))), names: L.map((x) => x.id) };
    cloStep = step; cloSteps.set(step.id, step); routeUndo.push({ clo: step.id }); if (drw && drw.project === proj) drwUndoPush('Automatic closures', step.before);
    if (splNow && splNow.name === proj) splNow.wrote = true;
    LOG.info('clo.write', { how, closures: ct.clo, dummyNaps: ct.dn, approved: !!N.approved });
    const what = [ct.clo ? cloPl(ct.clo, 'hybrid closure', 'hybrid closures') : '', ct.dn ? cloPl(ct.dn, 'dummy NAP box', 'dummy NAP boxes') : ''].filter(Boolean).join(' and ');
    const msg = how === 'add' ? `Added ${what} at ${cloNames(L)} (Plan style › Automatic closures). One Undo step.` : `Taken off: ${what} the app added${how === 'off' ? '' : ', no longer needed'} (at ${cloNames(L)}).`;
    cloQuiet.delete(N.key); cloAfter(); if (!o.quiet) cloBarDone(msg, step);
    return next.size;
  }
  /** Undo of Add them (it ticks No closure on those poles: the next ask takes the poles before and names them) or of a Remove. */
  async function cloUndo(sid, quiet) {
    const step = cloSteps.get(sid); if (!step || step.proj !== S.project) return false; cloSteps.delete(sid); if (cloStep === step) cloStep = null;
    try { for (const r of step.before) { await dbPut('points', r); const i = points.findIndex((q) => q.id === r.id); if (i >= 0) points[i] = r; } } catch (e) { toast('Could not undo: try again', 3000); return false; }
    for (let k = routeUndo.length - 1; k >= 0; k--) if (routeUndo[k] && routeUndo[k].clo === sid) routeUndo.splice(k, 1);
    for (let k = drwUndoStack.length - 1; k >= 0; k--) if (drwUndoStack[k] && drwUndoStack[k].recs === step.before) drwUndoStack.splice(k, 1);
    if (splNow && splNow.name === step.proj) splNow.wrote = true;
    changedAfterApproval(step.proj, 'record'); cloMemo = null; LOG.info('clo.undo', { how: step.how, n: step.n });
    cloAfter(); const N = cloNeed();
    if (!quiet) cloBarDone(step.how === 'add' ? `Undone: taken off, and No closure ticked at ${step.names.map(cloNm).join(', ')}${N.add.length ? `. Needed now at ${cloNames(N.add)}` : ''}` : 'Undone: the boxes are back', null);
    return true;
  }
  /** Redo (the Splicing details' own Redo): the step's records as Add them wrote them. */
  async function cloRedo(step) {
    if (!step || step.proj !== S.project) return false;
    for (const r of step.after) { await dbPut('points', r); const i = points.findIndex((q) => q.id === r.id); if (i >= 0) points[i] = r; }
    cloSteps.set(step.id, step); changedAfterApproval(step.proj, 'record'); cloMemo = null; cloAfter(); return true;
  }
  /** After a write: the map, the Route bar, the Drawing (its plan made again, where it was) and the bar. */
  function cloAfter() {
    try { renderPoles(); } catch (e) { LOG.warn('clo.after', errInfo(e)); }
    if (drw && drw.project === S.project && !$('drawing').hidden && !splNow) { try { drwRecsShow(); } catch (e) { LOG.warn('clo.after', errInfo(e)); } }
    cloDrawNote();
  }
  /* ---- the bar: the ask (Add them / Not now), what was done (Undo) ---- */
  let cloBarMode = '', cloBarT = 0, cloBarProj = null;
  function cloBarShow(text, acts, mode, ms) {
    $('cloBarText').textContent = text; $('cloBarActs').innerHTML = acts.map((a) => `<button type="button" data-clo="${a[0]}"${a[2] ? ' class="primary"' : ''}${a[3] ? ` data-step="${hEsc(a[3])}"` : ''}>${hEsc(a[1])}</button>`).join('');
    $('cloBar').hidden = false; cloBarMode = mode; cloBarProj = S.project; clearTimeout(cloBarT); if (ms) cloBarT = setTimeout(() => cloBarHide(mode), ms);
  }
  function cloBarHide(mode) { if (mode && cloBarMode !== mode) return; $('cloBar').hidden = true; cloBarMode = ''; clearTimeout(cloBarT); }
  function cloBarAsk(N, mode) {
    if (mode === 'off') { cloBarShow(`Automatic closures off: the ${cloPl(N.gone.length, 'box', 'boxes')} the app added stay${N.gone.length === 1 ? 's' : ''} on the plan until you take ${N.gone.length === 1 ? 'it' : 'them'} off.`, [['keep', 'Keep'], ['off', `Remove ${N.gone.length === 1 ? 'it' : 'them'}`, true]], 'off', 15000); return; }
    const acts = [['no', 'Not now']]; if (N.gone.length) acts.push(['gone', `Remove ${N.gone.length === 1 ? 'it' : 'them'}`, !N.add.length]); if (N.add.length) acts.push(['add', `Add them${N.approved ? ' (this ends the approval)' : ''}`, true]);
    cloBarShow(cloText(N), acts, 'ask', 0); LOG.info('clo.ask', { ...cloCounts(N.add), gone: N.gone.length, approved: !!N.approved });
  }
  function cloBarDone(msg, step) { cloBarShow(msg, step ? [['undo', 'Undo', false, step.id], ['ok', 'OK']] : [['ok', 'OK']], 'done', 9000); } // (the toast with Undo; the app log has the counts: clo.write)
  /* ---- when it asks by itself: after a change (why: 'route', 'record', 'on', 'off'); never over a form, a question, a cable being drawn or the Splicing details ---- */
  let cloKickT = 0, cloWhy = '';
  function cloKick(why) {
    if (!S.project || pointsLost) return; if (why === 'route' || why === 'on') cloQuiet.clear();
    cloWhy = why || cloWhy; clearTimeout(cloKickT); cloKickT = setTimeout(cloAskNow, 700);
  }
  function cloAskNow() {
    cloKickT = 0; if (!S.project) return;
    if (ed || !$('askBox').hidden || fibAdd != null || rtConf || rtDraft || rtGrab || splNow || stack.includes('spliceSheet')) { cloKickT = setTimeout(cloAskNow, 1000); return; } // (the form closed, the cable finished: then)
    const why = cloWhy; cloWhy = ''; let N; try { N = cloNeed(); } catch (e) { LOG.warn('clo.need', errInfo(e)); return; }
    if (why === 'off') { if (!N.on && N.gone.length) cloBarAsk(N, 'off'); else cloBarHide('ask'); return; }
    cloBarHide('off');
    if (!N.on || (!N.add.length && !N.gone.length) || cloQuiet.has(N.key)) { cloBarHide('ask'); return; }
    cloBarAsk(N, 'ask');
  }
  /** Before the Drawing, the Splicing details and the exports: the same ask as a question (Not now goes on). Never stops what was asked for. */
  function cloGate(what) { // (true at once when nothing is asked: what follows goes on in the same tap)
    let N; try { N = cloNeed(); } catch (e) { return true; }
    if (!N.on || !N.add.length || cloQuiet.has(N.key)) return true;
    return cloDialog(N, what);
  }
  /** The ask as a question (the button, or before an export): Add them / Not now. */
  async function cloDialog(N, what) {
    N = N || cloNeed(); if (!N.on || !N.add.length) return true; cloBarHide('ask');
    LOG.info('clo.ask', { what: what || 'button', ...cloCounts(N.add), approved: !!N.approved });
    const v = await ask('Automatic closures', `${cloText(N, { addOnly: true })} (Plan style › Automatic closures: as the PMI counts the cable, with its allowance and loops.)`, [{ label: 'Not now', value: 'no' }, { label: `Add them${N.approved ? ' (this ends the approval)' : ''}`, value: 'add', primary: true }]);
    if (v === 'add') await cloApply(N, 'add'); else cloQuiet.add(N.key);
    return true;
  }
  async function cloAct(v, el) {
    const N = cloNeed();
    if (v === 'need') { await cloDialog(N, 'button'); return; }
    if (v === 'add') { cloBarHide('ask'); await cloApply(N, 'add'); return; }
    if (v === 'gone') { cloBarHide('ask'); await cloApply(N, 'gone'); return; }
    if (v === 'off') { cloBarHide('off'); await cloApply(N, 'off'); return; }
    if (v === 'no') { cloQuiet.add(N.key); cloBarHide('ask'); LOG.info('clo.notnow', cloCounts(N.add)); return; }
    if (v === 'keep') { cloBarHide('off'); return; }
    if (v === 'sixundo') { cloBarHide('done'); odnSixUndo(); return; }
    if (v === 'odnleftundo') { cloBarHide('done'); const u = odnLeftWas; odnLeftWas = null; if (u) { await arUndo(u); odnRender(); } return; } // ((beta 7.76, data links 34 and 36))
    if (v === 'odncloundo') { cloBarHide('done'); await odnCloUndo(); return; } // ((beta 7.76, data links 24 and 29))
    if (v === 'odnundo') { cloBarHide('done'); await odnNumUndo((el && el.dataset.step) || ''); return; } // ((beta 7.80) numbers, order and names)
    if (v === 'arundo') { cloBarHide('done'); await arUndo(); return; } // (beta 7.81)
    if (v === 'odlhide' || v === 'odlshow') { cloBarHide('done'); await odlHide((el && el.dataset.step) || '', v === 'odlhide'); return; } // (beta 7.82)
    if (v === 'odlundo') { cloBarHide('done'); await odlUndo((el && el.dataset.step) || ''); return; } // ((beta 7.72, ODN session 10))
    if (v === 'undo') { cloBarHide('done'); await cloUndo((el && el.dataset.step) || (cloStep && cloStep.id)); return; }
    cloBarHide();
  }
  document.addEventListener('click', (e) => { const b = e.target && e.target.closest ? e.target.closest('[data-clo]') : null; if (!b || b.disabled) return; e.preventDefault(); e.stopPropagation(); cloAct(b.dataset.clo, b).catch((x) => LOG.warn('clo.act', errInfo(x))); }, true);
  /** The Drawing's line: what the plan needs (its button), what can't be met; with the switch Off, what can't be met only. */
  function cloDrawNote() {
    const el = $('drawCloNote'); if (!el) return; if (!drw || drw.project !== S.project || isAcc() || svPurpose() !== 'As-plan') { el.hidden = true; return; }
    let N; try { N = cloNeed(); } catch (e) { el.hidden = true; return; }
    const lbl = cloBtnLabel(N), t = [];
    if (lbl) t.push(`Automatic closures: ${cloText(N, { addOnly: true })}`);
    if (N.over.length) t.push(`Can't be met: ${N.over.map((x) => x.text).join(' · ')}.`);
    if (N.noType.length) t.push(N.noType.map((x) => x.text).join(' · ') + '.');
    $('drawCloNoteT').textContent = t.join(' '); $('drawCloNeed').textContent = lbl; $('drawCloNeed').hidden = !lbl; el.hidden = !t.length;
  }
  /** The notes of the BOQ and the plan: the boxes the app added, what is still needed and not added, what can't be met. */
  function cloNotes() {
    const out = []; if (isAcc() || svPurpose() !== 'As-plan') return out; let N; try { N = cloNeed(); } catch (e) { return out; }
    const A = cloAppAll(), ct = cloCounts(A), rule = 'no more than 2 km of light cable between dummy NAP boxes, 4 km of any other new cable between hybrid closures, as the PMI counts it';
    if (A.length) out.push({ t: `Closures: ${[ct.clo ? cloPl(ct.clo, 'hybrid closure', 'hybrid closures') : '', ct.dn ? cloPl(ct.dn, 'dummy NAP box', 'dummy NAP boxes') : ''].filter(Boolean).join(' and ')} added by the app at ${cloNames(A, 60)} (Plan style › Automatic closures: ${rule}). To keep one off a pole, open the pole and tap No closure: the spacing then takes another pole.`, tone: 'info', pdf: `Closures: ${A.length} added by the app.` });
    if (N.on && N.add.length) out.push({ t: `Still needed, not added: ${cloText(N, { addOnly: true }).replace(/^This (approved )?plan needs /, '')}`, tone: 'bad', pdf: `Closures still needed, not added: ${N.add.length}.` });
    if (N.over.length) out.push({ t: `Closure spacing that can't be met: ${N.over.map((x) => x.text).join(' · ')}.`, tone: 'bad', pdf: `Closure spacing that can't be met: ${N.over.length}.` });
    return out;
  }
  /** The stretches along each new cable as the PMI counts them, between its closures and dummy NAP boxes (the hook for the tests and the report). */
  function cloStretches() {
    const P = cloPlaces(routeModel(), projPoints(), { chains: true });
    return (P.chains || []).map((c) => { const L = (s, k) => { let t = 0; for (let i = s; i < k; i++) t += +c.seg[i] || 0; for (let i = s === 0 ? 0 : s + 1; i <= k; i++) t += +c.loop[i] || 0; return t; };
      const cuts = [0]; for (let k = 1; k < c.ids.length - 1; k++) if (c.joint(c.ids[k])) cuts.push(k); cuts.push(c.ids.length - 1);
      return { n: c.n, cab: c.cab, lim: c.lim, total: Math.round(L(0, c.ids.length - 1)), boxes: cuts.slice(1, -1).map((k) => cloNm(c.ids[k])), stretches: cuts.slice(1).map((k, i) => ({ from: cloNm(c.ids[cuts[i]]), to: cloNm(c.ids[k]), m: Math.round(L(cuts[i], k)) })) }; });
  }
  /** What of a record bears on the closures along the cables (the form's Save asks again when it changed). */
  const cloRel = (r) => (r ? JSON.stringify([Math.round((+r.lat || 0) * 1e6), Math.round((+r.lon || 0) * 1e6), !!r.closure, r.closureId || '', !!r.nap, r.napId || '', !!r.nap2, r.nap2Id || '', ...['napType', 'nap2Type', 'napSt', 'nap2St', 'cloSt', 'cloNo'].map((k) => (r.boq || {})[k] || ''), elemOf(r)]) : '');
  /** (A5) The record form saved: the app's boxes still as it wrote them keep their mark (the form keeps no mark, nor the size the app's); one taken off
      ticks No closure on the pole (when the pole has no closure left); one changed is the user's. */
  function cloFormMarks(p, rec) {
    if (!p || !rec) return; const was = cloAppOf(p); if (!(was.clo || was.n1 || was.n2)) return;
    const b0 = p.boq || {}, b = rec.boq = { ...(rec.boq || {}) }; let off = false;
    if (was.clo && rec.closure && b0.cloAuto && ed && ed.boq && ed.boq.cloAuto && b.clo === ed.boq.clo) b.cloAuto = true;
    for (const k of ['clo', 'n1', 'n2']) { if (!was[k]) continue; const mk = CLO_MARK[k]; if (cloPrint(rec, k) === b0[mk]) b[mk] = b0[mk]; else { delete b[mk]; if (k === 'clo' ? !rec.closure : k === 'n1' ? !rec.nap : !rec.nap2) off = true; } }
    if (off && !rec.closure) b.cloNo = 'Yes';
  }
  /** (A5) Splicing work saved at one of the app's boxes: the box is the user's from then on (its mark taken off). */
  function cloSplTouched(name, old, nw) {
    if (name !== S.project) return; const ids = new Set(); projPoints().forEach((p) => { if (cloAppAny(p)) ids.add(String(p.id)); }); if (!ids.size) return;
    const refs = (x) => { const m = new Map(); const walk = (o, path, d) => { if (!o || typeof o !== 'object' || Array.isArray(o) || d > 3) return; for (const [k, v] of Object.entries(o)) { const hit = String(k).split(/[:|,>]/).filter((t) => ids.has(t)); if (hit.length) hit.forEach((t) => m.set(t, `${m.get(t) || ''}${path}.${k}=${JSON.stringify(v)};`)); else walk(v, `${path}.${k}`, d + 1); } }; walk(x && { A: x.A, D: x.D, E: x.E }, '', 0); return m; };
    const a = refs(old), b = refs(nw), mine = [...ids].filter((id) => (a.get(id) || '') !== (b.get(id) || '')); if (!mine.length) return;
    (async () => { for (const id of mine) { const p = points.find((q) => String(q.id) === id); if (!p) continue; const bq = { ...(p.boq || {}) }; Object.values(CLO_MARK).forEach((k) => delete bq[k]); const r = { ...p, boq: bq }; await dbPut('points', r); const i = points.indexOf(p); if (i >= 0) points[i] = r; } cloMemo = null; LOG.info('clo.mine', { n: mine.length, why: 'splice' }); })().catch((e) => LOG.warn('clo.mine', errInfo(e)));
  }
  /** The Splicing details' bridge: what the plan needs ({ on, label, text, over: [fids where no box can go] }) and Add them (act: 'add' asks first; 'undo'; 'redo'). */
  function cloForPage() {
    let N; try { N = cloNeed(); } catch (e) { return null; } const F = fibers();
    const fidsOf = (L) => [...new Set(L.map((x) => { const f = F.find((g) => g.n === x.n); return f ? fidOf(f) : ''; }).filter(Boolean))];
    return { on: N.on, label: cloBtnLabel(N), text: N.on && N.add.length ? cloText(N, { addOnly: true }) : '', over: fidsOf(N.over), approved: N.approved };
  }
  async function cloFromPage(v) {
    const act = v && v.act, name = splNow && splNow.name; if (!name || name !== S.project) return { ok: false, msg: 'The splicing details are not open' };
    const lk = cefLockText(name); if (lk) return { ok: false, msg: String(lk) };
    if (act === 'cefput' || act === 'cefoff') return cefRiserPage(name, v); // ((beta 7.61, E) a CEF plan's riser closure on its pole record: Undo, Redo
    if (act === 'undo') { const st = cloSteps.get(String(v.step || '')); const ok = st ? await cloUndo(st.id, true) : false; return ok ? { ok: true, project: spliceData(name), back: { act: 'redo', step: st } } : { ok: false, msg: 'Nothing to undo' }; }
    if (act === 'redo') { const st = v.step && typeof v.step === 'object' ? v.step : null; const ok = st ? await cloRedo(st) : false; return ok ? { ok: true, project: spliceData(name), back: { act: 'undo', step: st.id } } : { ok: false, msg: 'Nothing to redo' }; }
    const N = cloNeed(); if (!N.on || !N.add.length) return { ok: false, msg: 'Nothing is needed now' };
    LOG.info('clo.ask', { what: 'splice', ...cloCounts(N.add), approved: !!N.approved });
    const yes = await ask('Automatic closures', `${cloText(N, { addOnly: true })} (Plan style › Automatic closures: as the PMI counts the cable, with its allowance and loops.)`, [{ label: 'Not now', value: false }, { label: `Add them${N.approved ? ' (this ends the approval)' : ''}`, value: true, primary: true }]);
    if (!yes) { cloQuiet.add(N.key); return { ok: false, cancelled: true }; }
    const n = await cloApply(N, 'add', { quiet: true }); if (!n || !cloStep) return { ok: false, msg: 'Not saved: try again' };
    return { ok: true, project: spliceData(name), back: { act: 'undo', step: cloStep.id }, n };
  }
  let projSeen = null;
  /** v2.42.24: once each time a project is opened (at the start, switched to, made or imported): an older project's spans on no cable
      become cables (once), and its new closures with no size take the size of their largest cable. */
  function projOpened() {
    if (!S.project || S.project === projSeen || pointsLost) return; projSeen = S.project; const proj = S.project;
    setTimeout(() => { if (S.project !== proj) return; let k = 0;
      try { k = routeMigrate(); } catch (e) { LOG.warn('route.migrate', errInfo(e)); }
      if (k) { renderPoles(); toast(`This project's spans are now cables: ${k.n === 1 ? `RUN ${k.a}` : `${k.n} cables, RUN ${k.a}–${k.z}`}, one for each stretch. See them in Route → Cables.`, 6000); }
      { let h = 0; try { h = routeHeal(); } catch (e) { LOG.warn('route.heal', errInfo(e)); } if (h) { renderPoles(); if (!k) toast(`Cable joined again where a pole had been deleted: ${h} span${h === 1 ? '' : 's'} added`, 4500); } } // beta 6.8
      if (typeof cloSync === 'function') cloSync('open').then((x) => { if (x && S.project === proj) renderPoles(); }).catch((e) => LOG.warn('clo.sync', errInfo(e)));
    }, 0);
  }
  function rtHint(t, ms) { const e = $('rtHint'); clearTimeout(rtHintT); e.classList.remove('tip'); if (!t) { e.hidden = true; return; } e.textContent = t; e.hidden = false; if (ms) rtHintT = setTimeout(() => { e.hidden = true; }, ms); }
  function rtActivate(n, at) { fibAdd = n; fibSel = n; fibAt = at || 'end'; fibTouched = false; fibStartAt = null; fibNew = false; rtPop = null; spanSel = null; routeSel = null; }
  /** (stage 36, item 132) The owner: "right now the drawing offers the closure on first try but if i delete the fiber and redraw once again, the closure
      offering is not there". A question is about one meeting: the point and what meets there, the cables (their permanent ids, fid) and the spans on no
      cable (rtMeet: its key). Not now, or a closure or dummy NAP added there, is kept for that meeting only (rtAsked: the keys), so a cable deleted and
      drawn again (a new cable), or another cable brought to the point, asks again; a question still open is not asked twice; a question whose cable is
      gone (deleted, or taken off the point) is taken back (rtPendLive). Before, Not now was kept for the pole itself while Route stayed open. */
  function rtMeet(id, F) { const used = onAnyFiber(F); return [String(id), ...F.filter((g) => g.path.includes(id)).map(fidOf).sort(), ...links().filter((l) => (l[0] === id || l[1] === id) && !used.has(spanKey(l[0], l[1]))).map((l) => spanKey(l[0], l[1])).sort()].join('|'); }
  const rtAskedAt = (id) => { if (id != null) rtAsked.add(rtMeet(id, fibers())); };
  const rtAskedOff = (id) => { for (const k of [...rtAsked]) if (k.split('|')[0] === String(id)) rtAsked.delete(k); };
  function rtPendLive(F) { if (!rtPend.length) return; F = F || fibers(); rtPend = rtPend.filter((q) => !q.fids || q.fids.every((x) => F.some((g) => fidOf(g) === x && g.path.includes(q.id)))); }
  /** Finish the fiber you are on: for each of its ends on another cable (another fiber passing or ending there, or a span on no
      fiber) at a pole with no closure, a question in the bar (once for each meeting while Route is open: rtMeet). (stage 36, item 132) At a hand hole,
      manhole or service box with no closure too (the owner: "if it detects two ends of a fiber meet on a pole or HH"): a closure there, no dummy NAP. */
  function rtFinish(quiet) {
    const n = fibAdd; if (n == null) return; const F = fibers(), f = F.find((x) => x.n === n);
    fibAdd = null; fibSel = rtPick && rtPick.n === n ? n : null; fibAt = 'end'; rtPop = null; routeSel = null; rtSnap0 = null; // ((stage 36, item 128) Extend on a cable picked: picked again)
    if (f && f.path.length < 2) { setRoute(null, F.filter((x) => x !== f)); fibTouched = false; routeRefresh(); if (!quiet) toast(`RUN ${n}: a cable needs at least two points. Nothing saved`, 3000); return; } // v2.42.24
    if (f && fibTouched && !quiet && f.path.length > 1) {
      const by = new Map(routePts().map((p) => [p.id, p])), used = onAnyFiber(F); rtPendLive(F);
      [f.path[0], f.path[f.path.length - 1]].forEach((id, i) => {
        const p = by.get(id), el = p ? elemOf(p) : '', k0 = p ? fibEnd({ path: [id] }, 'from', by).kind : ''; if (!p || !(el === 'Pole' || UG_BOXES.has(el)) || rtPend.some((q) => q.id === id) || k0 === 'Closure' || k0 === 'Dummy NAP') return;
        const others = F.filter((g) => g !== f && g.path.includes(id)), loose = links().filter((l) => (l[0] === id || l[1] === id) && !used.has(spanKey(l[0], l[1])));
        if ((!others.length && !loose.length) || rtAsked.has(rtMeet(id, F))) return;
        const how = others.map((g) => `RUN ${g.n}${g.ex ? ` (existing ${exCores(g)}C)` : ''}`).concat(loose.length ? [`${loose.length} span${loose.length === 1 ? '' : 's'} on no cable`] : []);
        const mh = meetHow(id, F, by); // ((stage 38, item 147) the same cable: Connected too; cables that differ: a closure only)
        if (mh.cn) return; // ((stage 39, item 152) connected there already: AE going on as UG)
        rtPend.push({ id, fids: [f, ...others].map(fidOf), dn: mh.dn, join: mh.join || mh.link, riser: mh.link, text: mh.link ? `RUN ${f.n} ${i ? 'ends' : 'starts'} on ${how.join(', ')}: the same cable, AE to UG. Connect them?` : `RUN ${f.n} ${i ? 'ends' : 'starts'} on ${how.join(', ')}. Add here?` }); // v2.42.22: short; a dummy NAP too where no 72C runs ((stage 36, item 132) fids: its cables)
      });
    }
    fibTouched = false; routeRefresh(f ? [f.path[0], f.path[f.path.length - 1]] : []);
    if (!quiet && f && !rtPend.length) { const fi = (lastR && lastR.fib ? lastR.fib.list.find((x) => x.n === f.n) : null) || {}; toast(`RUN ${f.n} saved: ${fibCabShort(f)}, ${f.path.length} points${fi.len ? `, ${fmtLen(fi.len)}` : ''}. The next line starts a new cable`, 2800); }
  }
  /** A closure on the pole's record (new; its ID and size are set in the record), with Undo. */
  async function rtAddClosure(id) { // (v2.42.22: true when saved)
    const i = points.findIndex((x) => x.id === id); if (i < 0) return false; const p = points[i];
    const prev = JSON.parse(JSON.stringify(p)), b0 = p.boq || {}, sz = !b0.clo && b0.cloSt !== 'Existing' ? cloAutoSize(id) : '', rec = { ...p, closure: true, boq: { ...b0, cloSt: b0.cloSt || 'New', ...(sz ? { clo: sz, cloAuto: true } : {}) }, updated: new Date().toISOString() }; // (v2.42.24: the size of its largest cable)
    try { await dbPut('points', rec); } catch (e) { toast('The closure could not be saved: try again', 3500); return false; }
    points[points.indexOf(p)] = rec; changedAfterApproval(rec.project, 'record'); routeUndo.push({ rec: prev }); rtAskedAt(id); cloKick('record');
    renderPoles(); toast(`Closure added at ${rec.poleId || '(no ID)'} (new${rec.boq.clo ? `, ${rec.boq.clo}: its largest cable's` : ''}): set its ID in ${elemOf(rec) === 'Pole' ? 'the pole\'s' : 'its'} record${rec.boq.cloAuto ? '; its size follows the cables until you choose one' : ''}`, 5000); return true;
  }
  /** Take the point off the fiber (the cable passes it): its neighbours on the fiber linked directly; the spans to it that no
      fiber uses any more go (an existing cable has no spans of its own). Returns the new links, or null. */
  function rtPassOff(f, id, F, L0) { // (L0: the links to start from, else the project's: a swap takes one off, then puts one on)
    const i = f.path.indexOf(id); if (i <= 0 || i >= f.path.length - 1) return null;
    const a = f.path[i - 1], b = f.path[i + 1]; f.path.splice(i, 1); if (f.ex) return null;
    const used = onAnyFiber(F), gone = new Set([spanKey(a, id), spanKey(id, b)]);
    const L2 = (L0 || links()).filter((l) => { const k = spanKey(l[0], l[1]); return !(gone.has(k) && !used.has(k) && !(Array.isArray(l[3]) && l[3].length)); });
    if (!L2.some((l) => spanKey(l[0], l[1]) === spanKey(a, b))) L2.push(linkWith(a, b, f.cab));
    return L2;
  }
  /** Put a point the fiber passes on it, between the two points of the fiber nearest to it; or, with j (grab the cable), on its span
      j (from path[j - 1] to path[j]): the span the cable was grabbed by, not the nearest. Returns the new links, or null. */
  function rtAttach(f, id, F, j0, L0) {
    const by = new Map(routePts().map((p) => [p.id, p])), q = by.get(id); if (!q || f.path.length < 2) return null;
    const xy = xyOf(q.lat), Q = xy(q); let j = j0 >= 1 && j0 < f.path.length ? j0 : 0, bd = 1e12;
    if (!j) for (let k = 1; k < f.path.length; k++) { const A = by.get(f.path[k - 1]), B = by.get(f.path[k]); if (!A || !B) continue; const d = projOn(Q, [xy(A), xy(B)]).d; if (d < bd) { bd = d; j = k; } }
    if (!j) return null; const a = f.path[j - 1], b = f.path[j]; f.path.splice(j, 0, id); if (f.ex) return null;
    const base = L0 || links(), used = onAnyFiber(F), have = new Set(base.map((l) => spanKey(l[0], l[1])));
    let L2 = base.filter((l) => { const k = spanKey(l[0], l[1]); return !(k === spanKey(a, b) && !used.has(k) && !(Array.isArray(l[3]) && l[3].length)); });
    [[a, id], [id, b]].forEach(([x, y]) => { if (!have.has(spanKey(x, y))) L2 = L2.concat([linkWith(x, y, f.cab)]); });
    return L2;
  }
  /** ✎ Draw: a tap on a point (v2.42.21; v2.42.22: no tips). The fiber in the bar: its end, its other end (go on from there), a point
      on it (the cable only passes), a point it passes (put on), else the next point (along the spans, else the points on the line).
      No fiber in the bar: a fiber's end goes on with it; any other point starts a new fiber there (on a fiber: a branch). */
  function rtTap(id) {
    const F = fibers(), f = fibAdd != null ? F.find((x) => x.n === fibAdd) : null; rtPop = null; routeSel = null;
    if (f) {
      if (!f.path.length) { fiberTap(id); fibTouched = true; return; }
      const end = fibAt === 'start' ? f.path[0] : f.path[f.path.length - 1];
      if (id === end) return;
      if (f.path.length > 1 && (id === f.path[0] || id === f.path[f.path.length - 1])) { fibAt = id === f.path[0] ? 'start' : 'end'; routeRefresh([id]); return; }
      if (f.path.includes(id)) { // the cable only passes it
        if (f.path.length <= 2) { toast('A cable needs two points', 2500); return; }
        routeUndo.push(routeSnap()); const L2 = rtPassOff(f, id, F); setRoute(L2, F); fibTouched = true; routeRefresh([id]); return;
      }
      if (fibPasses(f, new Map(routePts().map((p) => [p.id, p]))).includes(id)) {
        routeUndo.push(routeSnap()); const L2 = rtAttach(f, id, F); setRoute(L2, F); fibTouched = true; routeRefresh([id]); return;
      }
      fiberTap(id); fibTouched = true; return; // the next point: along the spans, else a new span
    }
    rtOpenSheet({ from: id }); // v2.42.24: no cable in the bar: a tap asks which new cable starts there (it never goes on with another)
  }
