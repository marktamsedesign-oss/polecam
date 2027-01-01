  /* ================= route and spans (survey projects) ================= */
  let routeMode = false, routeSel = null, routeUndo = [], routeProj = null, spanSel = null; // v2.42.18: spanSel: the span whose runs are shown // v2.42.4: routeProj: the project being linked
  let fibSel = null, fibAdd = null, lastR = null; // v2.42.20: the fiber selected (its whole way lit), the fiber points are being added to, the route last drawn
  /* v2.42.21: drawing the route (see 'draw the cable route on the map' below) */
  let fibAt = 'end', fibTouched = false, fibStartAt = null, fibNew = false, rtTools = false, rtPairs = false, rtPend = [], rtPop = null, rtDraft = null, rtPress = null, rtGestAt = 0, rtAsked = new Set(), rtHintT = 0, rtPq = 0, rtEdge = null, rtEdgeRaf = 0;
  /* v2.42.22: a closure or dummy NAP waiting for the second tap; the fingers down; the mouse moving the map; Space held. ✎ Draw or ✋ Move: S.routePen (kept on this phone) */
  let rtConf = null, rtPtrs = new Set(), rtMulti = false, rtMpan = null, rtSpace = false;
  let rtSnap0 = null, rtSheet = null, rtDelArm = null, rtDelT = 0; // v2.42.24: the route before the cable in the bar was started or continued (✕ Cancel); the New cable sheet ({ from, seq }); a Delete tapped once
  let rtPick = null, rtSplit = null; // (stage 36, item 128) the cable picked (tapped on the map or the Drawing, or in the list): { n } a RUN, { loose: cab } the spans of that cable on no RUN; the RUN waiting for the pole to split it at
  const rtPenOn = () => S.routePen !== false;
  const rtDraftLayer = L.layerGroup().addTo(map), rtMarkLayer = L.layerGroup().addTo(map);
  const routeLayer = L.layerGroup().addTo(map), fibLayer = L.layerGroup().addTo(map);
  map.createPane('routePane'); map.getPane('routePane').style.zIndex = 395; // v2.42.19: the route under the pins (overlay 400), whatever is drawn last: a pin is tapped, not the span under it
  /* Grab the cable: the handles on the spans of the RUN in the bar (or the one lit) sit over the span labels (600) and under the pins'
     own labels (650); a handle is never put where it would cover a pin's tap (drawGrabs). rtGrab: the span or pole being dragged;
     rtLp: a long press waiting (on a cable, or a pole a cable goes through). */
  map.createPane('rtGrabPane'); map.getPane('rtGrabPane').style.zIndex = 610;
  const rtGrabLayer = L.layerGroup().addTo(map), rtGrabFx = L.layerGroup().addTo(map);
  let rtGrab = null, rtLp = null, rtGq = 0, rtGrabDead = null, rtGrabTipT = 0;
  const links = () => (pmeta().links || []);
  function setLinks(l) { routeWrite(S.project, l, null); } // (beta 3.3: who made each span) (v2.42.24: the closures' sizes follow) // v2.42.5: + the approval; v2.42.18: + its time (Share)
  /* ================= v2.42.20: fibers (named runs) =================
     A fiber is one FOC cable from its start to its end, point by point: { n, cab, side ('auto', 'right', 'left', 'none'), ex (an
     existing cable: drawn on the plan only, not counted), path: [ids], fromSt, toSt (Existing / New; '' = as its record) }.
     Fiber 1, Fiber 2… in the order made. A span carries the fibers whose path steps over it (each its own cable, loops and span
     clamps); a span on no fiber works as before. Kept in the project (fibers) with the route's time (linksAt) for Share. */
  const FIB_COLORS = ['#7048e8', '#0c8599', '#d6336c', '#1971c2', '#2f9e44', '#ae3ec9', '#5c940d', '#495057', '#0b7285', '#a61e4d'];
  const fibColor = (f) => FIB_COLORS[(Math.max(1, f.n) - 1) % FIB_COLORS.length];
  const fibTag = (f) => `R${f.n}${f.ex ? '·EX' : ''}`; // (v2.42.24: RUN n)
  const spanKey = (a, b) => (String(a) < String(b) ? `${a}|${b}` : `${b}|${a}`);
  function fibers(name) { const F = pmeta(name).fibers; return Array.isArray(F) ? F.filter((f) => f && Array.isArray(f.path) && f.n > 0).map((f) => { if (typeof f.n !== 'number') f.n = +f.n; /* (beta 7.85: a number) */ if (!f.fid) f.fid = legacyFid(f); return { ...f, path: f.path.slice() }; }) : []; } // (beta 3.3: each its permanent id)
  function setRoute(l, F) { routeWrite(S.project, l, F); } // (beta 3.3: who made each span and cable) (v2.42.24: the closures' sizes follow)
  /* beta 3.3 (QA-06): who made each span and cable, and when. (beta 7.57, no merge) These are still recorded and travel with the
     project, but nothing reads them to put two copies together: a shared project is taken whole (Replace, Keep both or Cancel), so an
     update never changes only part of the route. lsrc { span: { o: who made it, t: its time } }, lgone { span: { o, by: who removed it,
     t } }; each cable (fiber) its own permanent id (fid) with o and t, fgone { fid: { o, by, t } }. A span or cable from before beta 3.3
     has no maker (o ''). */
  function routeWho() { const u = S.user || {}; return String(u.email || u.mobile || u.name || '').trim().toLowerCase() || `this ${DEV}`; }
  function legacyFid(f) { return `L${f.n}-${(Array.isArray(f.path) && f.path[0]) || ''}`; }
  function fidOf(f) { return f.fid || legacyFid(f); }
  function linkSig(q) { const a = alNorm(q[4]); return JSON.stringify(a ? [q[2] || '', Array.isArray(q[3]) ? q[3] : [], a] : [q[2] || '', Array.isArray(q[3]) ? q[3] : []]); } // ((beta 7.16, Span allowance) + its own allowance: a change of it is the span's change (an update's newer one is taken))
  function fibSig(f) { const { n, fid, o, t, _x, ft, ...r } = f || {}; return JSON.stringify(r, Object.keys(r).sort()); }
  /* beta 4.6: a RUN's fields the splicing details also write (its cable type or size, fibers per buffer, cable ID) each keep their own time
     (f.ft). (beta 7.57, no merge) The times still travel, but a Share takes the whole project, its RUNs as sent: two people's fields of
     one cable are never put together. */
  const RUN_FT = { size: ['cab', 'cores'], fpt: ['fpt'], cid: ['cableId'] };
  const runFtSig = (f, g) => JSON.stringify(RUN_FT[g].map((k) => (f && f[k] != null ? f[k] : null)));
  function routeTrack(m0, l, F, now) {
    const me = routeWho(), x = {};
    if (l) {
      const src = { ...(m0.lsrc || {}) }, lg = { ...(m0.lgone || {}) };
      const was = new Map((m0.links || []).map((q) => [spanKey(q[0], q[1]), q])), is = new Map(l.map((q) => [spanKey(q[0], q[1]), q]));
      is.forEach((q, k) => { const w = was.get(k), sk = src[k] || {};
        if (!w) { src[k] = { o: sk.o || me, t: now }; delete lg[k]; } else if (linkSig(w) !== linkSig(q)) src[k] = { o: sk.o || '', t: now }; });
      was.forEach((q, k) => { if (!is.has(k)) lg[k] = { o: (src[k] || {}).o || '', by: me, t: now }; });
      x.lsrc = src; x.lgone = lg;
    }
    if (F) {
      const fg = { ...(m0.fgone || {}) }, was = new Map((Array.isArray(m0.fibers) ? m0.fibers : []).filter((f) => f && Array.isArray(f.path)).map((f) => [fidOf(f), f])), is = new Set();
      F.forEach((f) => {
        if (!f.fid) { const w = was.get(legacyFid(f)); f.fid = w && !w.fid ? legacyFid(f) : `f${uid()}`; }
        const w = was.get(f.fid); is.add(f.fid);
        if (!w) { f.o = f.o || me; f.t = now; delete fg[f.fid]; } // new (or back by Undo: its maker kept)
        else { if (!f.o && w.o) f.o = w.o; if (fibSig(w) !== fibSig(f)) { f.t = now; const ft = { ...(f.ft || w.ft || {}) }; let st = false; Object.keys(RUN_FT).forEach((g) => { if (runFtSig(w, g) !== runFtSig(f, g)) { ft[g] = now; st = true; } }); if (st || f.ft || w.ft) f.ft = ft; } else if (!f.t && w.t) f.t = w.t; } // (a new RUN number is not a change) (beta 4.6: + each splicing field's time)
      });
      was.forEach((w, id) => { if (!is.has(id)) fg[id] = { o: w.o || '', by: me, t: now }; });
      x.fgone = fg;
    }
    return x;
  }
  function routeWrite(proj, l, F) { S.meta = S.meta || {}; const m0 = pmeta(proj), now = new Date().toISOString(); S.meta[proj] = { ...m0, ...(l ? { links: l } : {}), ...(F ? { fibers: F } : {}), ...routeTrack(m0, l, F, now), linksAt: now }; persist(); changedAfterApproval(proj, 'route'); cloSyncSoon(); if (proj === S.project && (routeMode || drwEd)) cloKick('route'); } // ((beta 7.59) a change made in Route: Automatic closures asks
  /** beta 3.3 (QA-06): what an update did to the route, for the merge line ("the route: 2 spans added, 0 removed"). */
  function routeSaid(R) {
    if (!R) return ''; if (typeof R !== 'object') return 'the route';
    const pl = (k, w) => `${k} ${w}${k === 1 ? '' : 's'}`, c = R.cAdded || R.cRemoved || R.cChanged ? `; ${pl(R.cAdded, 'cable')} added, ${R.cRemoved} removed${R.cChanged ? `, ${R.cChanged} changed` : ''}` : '';
    return `the route: ${pl(R.added, 'span')} added, ${R.removed} removed${R.changed ? `, ${R.changed} changed` : ''}${c}${R.ren && R.ren.length ? `; ${R.ren.join('; ')}` : ''}`;
  }

  const routeSnap = () => ({ l: links(), f: fibers() });
  /** The links as the route analysis reads them: a span on new fibers carries their cables (the lowest-numbered fiber's first).
      beta 6.8: and a step of a RUN with no span (a pole deleted on it before beta 6.8, an update's cable through a point deleted here)
      is a span all the same, so the map, the Drawing, the plan and every table show the same joined cable with its length. (A step is
      read between the RUN's points that are in the project: not only those exported, a drawing's or a sheet's.) */
  function effLinks() {
    const L0 = links(), ok = new Set(points.filter((p) => p.project === S.project).map((p) => p.id)), F = fibers().filter((f) => !f.ex).map((f) => ({ ...f, path: f.path.filter((id) => ok.has(id)) })).filter((f) => f.path.length > 1).sort((a, b) => a.n - b.n); if (!F.length) return L0;
    const L = L0.concat(runGaps(L0, F)), on = new Map(); F.forEach((f) => f.path.forEach((id, i) => { if (i) { const k = spanKey(f.path[i - 1], id); (on.get(k) || on.set(k, []).get(k)).push(f.cab || ''); } }));
    return L.map((l) => { const c = on.get(spanKey(l[0], l[1])); return c ? linkWith(l[0], l[1], c[0], c.slice(1), l[4]) : l; }); // ((beta 7.16, Span allowance) its own allowance kept)
  }
  /** beta 6.8: the spans the proposed RUNs in F step over that the links L do not have, one each, of the first such RUN's cable (an existing
      cable has no spans of its own). ok: the points here (else every point is); a point of a RUN that is not here is stepped over when
      over(id) says so (deleted), else the RUN is not joined across it (a record still to come with a later update). The owner: "the
      cable should not be deleted or broken unless the user deletes or edits it". */
  function runGaps(L, F, ok, over) {
    const have = new Set(L.map((l) => spanKey(l[0], l[1]))), add = [];
    F.forEach((f) => { if (f.ex || !Array.isArray(f.path)) return; let a = null;
      f.path.forEach((b) => { if (ok && !ok.has(b)) { if (over && !over(b)) a = null; return; }
        if (a != null && a !== b) { const k = spanKey(a, b); if (!have.has(k)) { have.add(k); add.push(linkWith(a, b, f.cab || '')); } } a = b; }); });
    return add;
  }
  /** beta 6.8: points taken off the route (deleted): their spans go, and each RUN that passed one goes on from the point before it to the
      point after it on a span (a new one of its cable, or the one already there, which then carries this RUN too: effLinks); where one
      was a RUN's end, the RUN is only shorter. Before beta 6.8 the RUN was cut there (its two sides "flagged until linked"): the map
      still drew it joined, with no span, and the Drawing and the plan left the piece out. Returns { l: the links, f: the fibers }. */
  function routeDrop(gone, L0, F0) {
    const l = (L0 || []).filter((q) => !gone.has(q[0]) && !gone.has(q[1])), have = new Set(l.map((q) => spanKey(q[0], q[1])));
    const f = (F0 || []).map((x) => { const P = []; let cut = false;
      (Array.isArray(x.path) ? x.path : []).forEach((id) => { if (gone.has(id)) { cut = P.length > 0; return; } const a = P[P.length - 1]; if (a === id) return;
        if (cut && !x.ex && !have.has(spanKey(a, id))) { have.add(spanKey(a, id)); l.push(linkWith(a, id, x.cab || '')); } cut = false; P.push(id); }); // (joined only where a point was taken off)
      return { ...x, path: P }; });
    return { l, f };
  }
  /* v2.29: each span carries its FOC cable type (the third value of the link): AE Figure 8 72C, Light cable 12C or UG 144C air-blown */
  const CAB = C.CABLES;
  var riserAutoIds = null; function riserAuto(p) { return !!(p && riserAutoIds && riserAutoIds.has(p.id)); } // 2.44.7: riser poles found from the cables (routeModel keeps them; var and function: the Drawing may ask before this line has run)
  /* v2.42.24: the cable's family: the light cable (retractors and span clamps, a dummy NAP), figure 8 (pole clamps), UG */
  const isLight = (k) => !!CAB[k] && CAB[k].fam === 'light', isFig8 = (k) => !!CAB[k] && (CAB[k].fam === 'fig8' || CAB[k].fam === 'conv'); // (2.44.6: a conventional AE cable is clamped, looped and closed as a figure 8)
  const isUG = (k) => !!CAB[k] && CAB[k].method === 'UG'; // (2.44.6: the UG air-blown and the conventional UG cables)
  /** 2.44.7: the poles where a proposed UG cable meets a proposed aerial one: riser poles, as if Riser were ticked on them (drawn with the riser
      model on the plan and the Drawing, with a riser's own loop). Kept from the last route model. */
  const risersOf = (R) => { const m = new Map(); (R ? R.spans : []).forEach((s) => { const ks = s.fibers && s.fibers.length ? s.fibers.filter((f) => !f.ex).map((f) => f.cab) : (s.runs || [s.cable]);
    ks.forEach((k) => { if (!CAB[k]) return; [s.a, s.b].forEach((q) => { if (q && elemOf(q) === 'Pole') (m.get(q.id) || m.set(q.id, new Set()).get(q.id)).add(CAB[k].method); }); }); });
    return new Set([...m].filter(([, v]) => v.has('UG') && v.has('AE')).map(([id]) => id)); };
  /* (beta 7.75) the cables a list offers: never the 6C drop (not made any more), but where it is the one kept */
  const cabOk = (k, keep) => !CAB[k].odn || k === keep, cabEnt = (keep) => Object.entries(CAB).filter(([k]) => cabOk(k, keep));
  const CAB_GROUPS = [['light', 'Light cable'], ['fig8', 'Figure 8'], ['conv', 'Conventional · AE'], ['ug', 'UG air-blown'], ['convug', 'Conventional · UG']]; // (2.44.6: conventional AE / UG)
  const cableSel = () => { const k = pmeta().cable; return k === '' || CAB[k] ? k : 'L12'; }; // the cable new links get: the project's last choice
  const cableName = (k) => (CAB[k] ? CAB[k].label : 'Cable not set');
  const linkWith = (a, b, k, more, al) => { const A = alNorm(al); return A ? [a, b, k || '', more && more.length ? more.slice() : [], A] : more && more.length ? [a, b, k || '', more.slice()] : k ? [a, b, k] : [a, b]; }; // v2.42.18: + the span's other runs ((beta 7.16, Span allowance) + its own allowance, al: { p } or { m }; none: as before)
  const hEsc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function renderCableSel() {
    const sel = $('rbCable'), had = String(cabOk('L6')); if (sel.dataset.six !== had) { sel.textContent = ''; sel.dataset.six = had; } if (!sel.options.length) { CAB_GROUPS.forEach(([fam, name]) => { const g = document.createElement('optgroup'); g.label = name; cabEnt().filter(([, c]) => c.fam === fam).forEach(([k, c]) => g.appendChild(new Option(`${c.label} · ${c.method}`, k))); sel.appendChild(g); }); sel.add(new Option('Cable not set', '')); } // (v2.42.24: grouped)
    sel.value = cableSel();
  }
  /** Points the cable route runs through: poles, handholes, the site, ODC and ODF (NAP and closure pins sit on a pole). */
  const routePts = () => projPoints().filter((p) => ROUTE_ELS.includes(elemOf(p)));
  const routeModel = () => { const rp = routePts(), R = fibAnnotate(C.analyzeRoute(rp, effLinks(), { maxSpan: pol().maxSpan || 200, angleDeg: pol().angleDeg || 15 }), rp); riserAutoIds = risersOf(R);
    rp.forEach((j) => { if (isJn(j)) jnAtt(j).forEach((p) => { const q = R.poles[p.id]; if (q && q.role === 'Not on route') { q.role = 'Messenger pole'; R.off--; } }); }); // (beta 6.9: a pole holding a pull-off's or cross-over's messenger is on the route)
    return R; }; // (2.44.7: and its riser poles)
  /** v2.42.20: the fibers on the route R: R.fib = { list (all, by number; each with len, spans, gaps), planned (new, 2+ points),
      hops: Map spanKey -> { a, b, s, fs: fibers in lane order }, by }; each span: lanes (its fibers in lane order) and fibers (the
      new ones). Lanes: on a shared span, from the right of a → b to its left (lane 0 on the right), so they do not cross where they
      part. beta 6.8 (the owner: two cables criss-crossing at a corner): two fibers keep the same side of each other all along the
      stretch of spans they run on together, however each span was drawn (a → b or b → a): the side each turns off to where they part
      (at either end of the stretch, from the way they came), else the lower RUN on the right of its own way. So through a turn one
      stays inside and the other outside, and the lanes nest instead of swapping sides at the corner. */
  function fibAnnotate(R, pts, F0) { // (F0: the fibers to lay out, for fibBeside; none: the open project's)
    R.fib = null; R.spans.forEach((s) => { s.lanes = []; s.fibers = []; });
    const F = F0 || fibers(); if (!F.length) return R;
    const by = new Map(pts.map((p) => [p.id, p])), sk = new Map(R.spans.map((s) => [spanKey(s.ia, s.ib), s])), hops = new Map();
    const list = F.map((f) => ({ ...f, path: f.path.filter((id) => by.has(id)) })).filter((f) => f.path.length).sort((a, b) => a.n - b.n);
    list.forEach((f) => {
      f.gaps = []; f.len = 0; f.spans = 0;
      for (let i = 1; i < f.path.length; i++) {
        const a = f.path[i - 1], b = f.path[i], k = spanKey(a, b), s = sk.get(k);
        (hops.get(k) || hops.set(k, { a: s ? s.ia : a, b: s ? s.ib : b, s: s || null, fs: [] }).get(k)).fs.push(f);
        f.len += s ? s.len : haversine(by.get(a), by.get(b)); f.spans++; if (!s && !f.ex) f.gaps.push([a, b]);
      }
    });
    const cs = Math.cos(((pts[0] && pts[0].lat) || 0) * Math.PI / 180), xy = (id) => { const p = by.get(id); return [p.lon * cs, p.lat]; };
    /* beta 6.8: each two fibers' side of each other on a span came from that span alone before (the side each left to, seen from the
       span's own line, else the lower RUN first by a → b), so it could swap from one span to the next, at a turn most of all. Now, for
       the stretch the two run on together: where they part at its end, the one that turns off more to the left is on the left; where
       they came together at its start, likewise looking back; neither (they start and end together): the lower RUN on the right of its
       own way. Both ends, disagreeing (they must cross): the end where they part the more wins, so they cross where they part the less. */
    const ix = new Map(list.map((f, i) => [f, i])), pk = (f, g) => `${ix.get(f)}|${ix.get(g)}`, same = (a, b) => a !== undefined && b !== undefined && String(a) === String(b);
    const hopAt = new Map(list.map((f) => { const m = new Map(); for (let i = 1; i < f.path.length; i++) { const k = spanKey(f.path[i - 1], f.path[i]); if (!m.has(k)) m.set(k, i - 1); } return [f, m]; }));
    const turn = (a, p, b) => { const A = xy(a), P = xy(p), B = xy(b), u = [P[0] - A[0], P[1] - A[1]], v = [B[0] - P[0], B[1] - P[1]]; return Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1]); }; // (+ to the left)
    const rel = new Map(); // spanKey -> Map pair -> +1: the first fiber left of the second, looking a → b
    const pairRel = (f, g, k) => {
      const F = f.path, i = hopAt.get(f).get(k), j = hopAt.get(g).get(k), fw = same(g.path[j], F[i]);
      const Gt = (t) => { const x = fw ? j + (t - i) : j + 1 - (t - i); return x >= 0 && x < g.path.length ? g.path[x] : undefined; }; // g's point abreast of F[t]
      let s = i, e = i + 1; while (e + 1 < F.length && same(F[e + 1], Gt(e + 1))) e++; while (s > 0 && same(F[s - 1], Gt(s - 1))) s--; // the stretch F[s..e]
      const dv = F[e + 1] !== undefined && Gt(e + 1) !== undefined ? turn(F[e - 1], F[e], F[e + 1]) - turn(F[e - 1], F[e], Gt(e + 1)) : 0; // > 0: f turns off left of g
      const du = s > 0 && Gt(s - 1) !== undefined ? turn(F[s + 1], F[s], Gt(s - 1)) - turn(F[s + 1], F[s], F[s - 1]) : 0; // > 0: f came in from left of g (looking back)
      let r = Math.abs(dv) > 1e-9 ? Math.sign(dv) : 0; const ru = Math.abs(du) > 1e-9 ? Math.sign(du) : 0;
      if (r && ru && r !== ru && Math.abs(du) > Math.abs(dv)) r = ru; if (!r) r = ru;
      if (!r) r = f.n < g.n || !fw ? -1 : 1; // (the lower RUN on the right of its own way)
      for (let t = s; t < e; t++) { const kk = spanKey(F[t], F[t + 1]), h = hops.get(kk), sg = String(h.a) === String(F[t]) ? r : -r;
        (rel.get(kk) || rel.set(kk, new Map()).get(kk)).set(pk(f, g), sg).set(pk(g, f), -sg); }
    };
    for (const [k, h] of hops) {
      if (h.fs.length < 2) continue;
      h.fs.forEach((f, a) => h.fs.forEach((g, b) => { if (a < b && f !== g && !(rel.get(k) && rel.get(k).has(pk(f, g)))) pairRel(f, g, k); }));
      const R1 = rel.get(k) || new Map(), lo = h.fs.reduce((x, y) => (y.n < x.n ? y : x)), dir = same(lo.path[hopAt.get(lo).get(k)], h.a) ? 1 : -1; // (the lowest RUN's way on this span)
      const sc = new Map(h.fs.map((f) => [f, h.fs.reduce((t, g) => t + (g !== f && R1.get(pk(f, g)) > 0 ? 1 : 0), 0)])); // how many it is left of
      h.fs = h.fs.slice().sort((x, y) => sc.get(x) - sc.get(y) || dir * (x.n - y.n));
    }
    R.spans.forEach((s) => { const h = hops.get(spanKey(s.ia, s.ib)); s.lanes = h ? h.fs : []; s.fibers = s.lanes.filter((f) => !f.ex); });
    R.fib = { list, planned: list.filter((f) => !f.ex && f.path.length > 1), hops, by }; if (!F0 && isOdn()) R.fib.side = fibBeside(R, pts);
    return R;
  }
  /** (beta 7.74, ODN) The owner, on two sub-feeders drawn on each other: "allow some offset on the cable running on the same road and poles to make them
      viewable correctly and separately so that the implementation team will not see it as a single file due to overlapping but will see it as 2 separate
      cables". Cables that share a span have a lane each; a cable that runs straight past a pole another one stops at shares no span with it, so the two
      lay on one line. As drawn (the map, the Drawing, the plan) its way goes past those poles too, in a lane of its own: { list: the fibers with those
      poles in their path, each with beside: [the poles it only runs past], pass: [the spans drawn that way, a and b]; hops }, or null: no such place,
      everything drawn as before. Nothing recorded changes: its path, its spans, their lengths, the BOQ, the splicing. */
  const BESIDE_M = 8;
  function fibBeside(R, pts) {
    const L = R.fib.list.filter((f) => f.path.length > 1), by = R.fib.by; if (L.length < 2) return null;
    const xy = xyOf(by.get(L[0].path[0]).lat), at = new Map(), nx = new Map(), xyId = (id) => at.get(id) || at.set(id, xy(by.get(id))).get(id);
    L.forEach((f) => f.path.forEach((id, i) => { const m = nx.get(id) || nx.set(id, new Map()).get(id), put = (q) => (m.get(q) || m.set(q, new Set()).get(q)).add(f); if (i) put(f.path[i - 1]); if (i < f.path.length - 1) put(f.path[i + 1]); })); // (each point's next ones, and on which fibers)
    let any = false; const list = L.map((f) => { const on = new Set(f.path), path = [f.path[0]], beside = [], pass = [];
      for (let i = 1; i < f.path.length; i++) { const a = f.path[i - 1], b = f.path[i], A = xyId(a), B = xyId(b), dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy); let C = new Map();
        if (len > 2 * BESIDE_M) for (const id of nx.keys()) { if (on.has(id)) continue; const q = xyId(id), t = ((q.x - A.x) * dx + (q.y - A.y) * dy) / len; if (t > BESIDE_M / 2 && t < len - BESIDE_M / 2 && Math.abs((q.x - A.x) * dy - (q.y - A.y) * dx) / len <= BESIDE_M) C.set(id, t); }
        for (let n = -1; C.size && n !== C.size;) { n = C.size; C = new Map([...C].filter(([id]) => [...nx.get(id)].some(([q, G]) => (q === a || q === b || C.has(q)) && [...G].some((g) => g !== f)))); } // (one that another cable runs along to: not a cable that only crosses there)
        if (C.size) { any = true; pass.push([a, b]); [...C].sort((u, v) => u[1] - v[1]).forEach(([id]) => { path.push(id); beside.push(id); on.add(id); }); }
        path.push(b); }
      return { ...f, path, beside, pass }; });
    if (!any) return null;
    const sp = R.spans.map((s) => ({ ia: s.ia, ib: s.ib, len: s.len })), has = new Set(sp.map((s) => spanKey(s.ia, s.ib)));
    list.forEach((f) => { if (f.beside.length && !f.ex) for (let i = 1; i < f.path.length; i++) { const a = f.path[i - 1], b = f.path[i], k = spanKey(a, b); if (!has.has(k) && (f.beside.includes(a) || f.beside.includes(b))) { has.add(k); sp.push({ ia: a, ib: b, len: haversine(by.get(a), by.get(b)) }); } } });
    const F = fibAnnotate({ spans: sp }, pts, list).fib; return { list: F.list, hops: F.hops, by };
  }
  /** (beta 7.74, ODN) the points whose LCP or NAP a cable only runs past: another cable feeds it (the network's own tree). The plan draws it beside the box,
      not into it: { a RUN's fid: [ids] }. */
  function odnPastBox(F) {
    const T = odnTree(), out = {}; if (!T) return out; const all = new Map(T.cables.map((c) => [c.fid, c.fids])), at = new Map();
    [...T.lcps, ...T.naps].forEach((x) => (all.get(x.fid) || [x.fid]).forEach((id) => (at.get(String(x.pole)) || at.set(String(x.pole), new Set()).get(String(x.pole))).add(String(id))));
    F.forEach((f) => { const id = String(fidOf(f)), L = f.path.slice(1, -1).map(String).filter((p) => at.has(p) && !at.get(p).has(id)); if (L.length) out[id] = L; }); return out;
  }
  /** v2.42.20: a fiber's start or end: { id, kind (Closure, NAP, LCP, Dummy NAP, ODF, ODC, Site, Handhole…, Pole), ref, at, state }. */
  function fibEnd(f, which, by) {
    const id = which === 'to' ? f.path[f.path.length - 1] : f.path[0], p = by && by.get(id), st = (which === 'to' ? f.toSt : f.fromSt) || '';
    if (!p) return { id, kind: 'Pole', ref: '', at: '', state: st };
    const el = elemOf(p), b = p.boq || {}, stOf = (x) => st || (/exist/i.test(x || '') ? 'Existing' : 'New');
    if (el !== 'Pole') return { id, kind: boxClo(p) ? 'Closure' : el, ref: (boxClo(p) && p.closureId) || p.poleId || el, at: p.poleId || '', state: stOf(boxClo(p) ? b.cloSt : p.status) };
    if (p.closure || p.closureId) return { id, kind: 'Closure', ref: p.closureId || p.poleId || '', at: p.poleId || '', state: stOf(b.cloSt) };
    const pin = projPoints().find((q) => elemOf(q) === 'Closure' && haversine(p, q) < 30);
    if (pin) return { id, kind: 'Closure', ref: pin.poleId || p.poleId || '', at: p.poleId || '', state: stOf(pin.status) };
    if (p.nap || p.napId) { const t = b.napType || ''; return { id, kind: /lcp/i.test(t) ? 'LCP' : /dummy/i.test(t) ? 'Dummy NAP' : 'NAP', ref: p.napId || p.poleId || '', at: p.poleId || '', state: stOf(b.napSt) }; }
    return { id, kind: 'Pole', ref: p.poleId || '', at: p.poleId || '', state: st };
  }
  /** v2.42.20: right or left, as on the plan (north up): set by the user, else for fibers that start at the same point (the legs out of
      a closure) the one ending furthest east is right, furthest west left. */
  function fibSide(f, list, by) {
    if (f.side === 'right' || f.side === 'left') return f.side; if (f.side === 'none' || f.path.length < 2) return '';
    const sib = list.filter((g) => g.path.length > 1 && g.path[0] === f.path[0]); if (sib.length < 2) return '';
    const E = (g) => { const p = by.get(g.path[g.path.length - 1]); return p ? p.lon : 0; }, xs = sib.map(E), e = E(f);
    return e === Math.max(...xs) ? 'right' : e === Math.min(...xs) ? 'left' : '';
  }
  const fmtLen = (m) => (m >= 1000 ? `${(m / 1000).toFixed(2)} km` : `${Math.round(m)} m`);
  function drawRoute() {
    routeLayer.clearLayers(); fibLayer.clearLayers(); lastR = null; spanLbls = [];
    xcDraw(); // (stage 11, existing cable) the existing cables drawn along the road: on the map with the route (hidden with it)
    if (xOmit) xOmitDraw = true; // (drawn during an export: drawn again after it, with the hidden poles)
    xHid = isAcc() ? null : xHiddenIds(); if (xf) xfSoon(); // (Hide: those pins faded; Fix: a pole put on a cable moves the bar on)
    if (isAcc()) return null;
    const R = routeModel();
    if (viewHide().route && !routeMode) { if (typeof declutterSoon === 'function') declutterSoon(); return R; } // v2.30: route hidden from the map button
    lastR = R; const selK = spanSel ? [...spanSel].sort().join('|') : '', hasF = !!(R.fib && R.fib.planned.length);
    const gN = rtGrabN(), gF = gN != null && R.fib ? R.fib.list.find((f) => f.n === gN) : null, gK = gF ? new Set(gF.path.slice(1).map((x, i) => spanKey(gF.path[i], x))) : null; // (grab the cable: its spans' labels beside the line, the handles on it)
    for (const s of R.spans) { // v2.29: coloured by cable type (grey: cable not set); long spans red
      const cab = CAB[s.cable], ll = [[s.a.lat, s.a.lon], [s.b.lat, s.b.lon]], nr = (s.runs || []).length, nf = s.lanes ? s.lanes.length : 0;
      if (routeMode && rtPick && rtPick.loose != null && fibSel == null && !(s.fibers && s.fibers.length) && (s.cable || '') === rtPick.loose) L.polyline(ll, { pane: 'routePane', color: '#fab005', weight: 14, opacity: 0.5, lineCap: 'round', interactive: false }).addTo(routeLayer); // (stage 36, item 128) the spans on no RUN picked, lit
      if (routeMode && fibSel == null && selK === [s.ia, s.ib].sort().join('|')) L.polyline(ll, { pane: 'routePane', color: '#fab005', weight: 16 + 5 * Math.max(0, (nf || nr) - 1), opacity: 0.55, lineCap: 'round', interactive: false }).addTo(routeLayer); // v2.42.18: the span tapped
      if (!nf) { // v2.42.20: a span on a fiber is drawn as its fibers' lanes (drawFibLanes); with fibers in the project, one on none grey and dashed
        for (let i = nr - 1; i >= 1; i--) { const c2 = CAB[s.runs[i]]; L.polyline(ll, { pane: 'routePane', color: c2 ? c2.css : '#868e96', weight: 4 + 5 * i, opacity: 0.55, lineCap: 'butt', interactive: false }).addTo(routeLayer); } // v2.42.18: run 2, run 3… as bands round run 1
        L.polyline(ll, { pane: 'routePane', color: s.long ? '#c92a2a' : hasF ? '#868e96' : cab ? cab.css : '#868e96', weight: 4, opacity: 0.9, dashArray: s.long ? '8 6' : hasF ? '6 6' : cab && cab.method === 'UG' ? '2 7' : null, lineCap: 'round', interactive: false }).addTo(routeLayer);
      }
      if (routeMode) L.polyline(ll, { pane: 'routePane', color: '#000', weight: 22, opacity: 0.01, interactive: true, bubblingMouseEvents: false }).on('click', (e) => { L.DomEvent.stop(e); if (Date.now() - rtGestAt < 700) return; spanSel = [s.ia, s.ib]; routeSel = null; rtTools = true; if (fibAdd == null) fibSel = laneAtTap(R, s, e.containerPoint); routeRefresh(); spanInView(s); }).addTo(routeLayer); // v2.42.18: tap a span: its runs (v2.42.21: in Route tools; v2.42.26: the cable nearest the tap lit all along its way)
      const tags = nf ? ` ${s.lanes.slice().sort((x, y) => x.n - y.n).map((f) => `<b style="color:${fibColor(f)}">${fibTag(f)}</b>`).join(' ')}` : nr > 1 ? ` ×${nr}` : ''; // v2.42.20: its fibers
      const sll = L.latLng((s.a.lat + s.b.lat) / 2, (s.a.lon + s.b.lon) / 2); // v2.42.26: on the map only near the screen (labelCull)
      const alO = alNorm(s.al), alT = alO ? ` +${alSay(alO)}` : ''; // ((beta 7.16, Span allowance) a span's own allowance beside its measured length)
      const gSh = gK && gK.has(spanKey(s.ia, s.ib)) ? ` style="${grabLblShift(s.a, s.b, `${s.len.toFixed(0)} m${alT}${nf ? ` ${s.lanes.map(fibTag).join(' ')}` : nr > 1 ? ` x${nr}` : ''}`)}"` : '';
      spanLbls.push({ ll: sll, mk: L.marker(sll, { interactive: false, keyboard: false, icon: L.divIcon({ className: 'span-icon', html: `<span class="span-label${s.long ? ' long' : ''}"${gSh}>${s.len.toFixed(0)} m${alT}${tags}</span>`, iconSize: null }) }) });
    }
    { const F0 = fibers(); projPoints().filter(isJn).forEach((j) => jnAtt(j, F0).forEach((p) => L.polyline([[j.lat, j.lon], [p.lat, p.lon]], { pane: 'routePane', color: '#e03131', weight: 1.6, opacity: 0.9, interactive: false }).addTo(routeLayer))); } // beta 6.9: each pull-off's and cross-over's extended messengers, thin
    drawFibLanes(R); drawRtMarks(R); labelCull();
    for (const p of projPoints()) {
      const info = R.poles[p.id];
      if (info && (info.role === 'Angle' || info.role === 'Junction')) L.circleMarker([p.lat, p.lon], { pane: 'routePane', radius: 14, color: info.role === 'Angle' ? '#e8590c' : '#9c36b5', weight: 2, fill: false, interactive: false }).addTo(routeLayer);
    }
    if (routeMode) { updateRouteBar(R); const by = new Map(projPoints().map((p) => [p.id, p])); if (rtTools) routeAdvice(R).forEach((a) => { const p = by.get(a.id); if (p) L.circleMarker([p.lat, p.lon], { pane: 'routePane', radius: 17, color: a.kind === 'flag' ? '#c92a2a' : '#e8590c', weight: 2.5, dashArray: '5 4', fill: false, interactive: false }).addTo(routeLayer); }); }
    if (typeof declutterSoon === 'function') declutterSoon(); // v2.28
    if (drwEd) drwEdSoon(); // beta 6.7: Edit route on the Drawing: the Drawing drawn anew (the route or a record changed), or again
    return R;
  }
  /** v2.42.26: the cable on a span nearest a tap (its lane, 6 px apart as drawn); null on a span with no cable. */
  function laneAtTap(R, s, cp) {
    const h = R && R.fib && s.lanes && s.lanes.length ? R.fib.hops.get(spanKey(s.ia, s.ib)) : null; if (!h || !h.fs.length) return null;
    const by = R.fib.by, pa = by.get(h.a), pb = by.get(h.b); if (!pa || !pb || !cp) return h.fs[0].n;
    const A = map.latLngToContainerPoint([pa.lat, pa.lon]), B = map.latLngToContainerPoint([pb.lat, pb.lon]), dx = B.x - A.x, dy = B.y - A.y, Ln = Math.hypot(dx, dy) || 1;
    const c = (cp.x - A.x) * dy / Ln - (cp.y - A.y) * dx / Ln; let best = null; // (the tap's offset from the span's line, as the lanes are drawn)
    h.fs.forEach((f, i) => { const o = (i - (h.fs.length - 1) / 2) * 6, d = Math.abs(c - o); if (!best || d < best.d) best = { d, n: f.n }; });
    return best.n;
  }
  /** v2.42.20: each fiber as one line in its colour, side by side with the others on a shared span (6 px apart, in the lane order
      of fibAnnotate, so they do not cross where they part); an existing cable dashed; the fiber selected thicker with arrows (its
      way from its start), the others faded. Drawn again at each zoom (the lanes are a few pixels apart). */
  /** A fiber's points in its lane (6 px from the others on a shared span), projected at zoom z. (Grab the cable: its handles and the
      cable under a long press are found on the line as drawn.) */
  function fibPx(R, f, z) {
    const D = R.fib.side, g = D && !f.pass ? D.list.find((x) => x.n === f.n && x.pass.length) : null; if (D && !f.pass) return g ? (() => { const own = new Set(g.beside), P = fibPx({ fib: D }, g, z); return P.filter((_, i) => !own.has(g.path[i])); })() : fibPx({ fib: D }, D.list.find((x) => x.n === f.n) || { ...f, pass: [] }, z); // ((beta 7.74) as drawn beside the others: its own points)
    const by = R.fib.by, GAP = 6, pj = (id) => { const p = by.get(id); return map.project([p.lat, p.lon], z); };
    const off = (a, b) => { const h = R.fib.hops.get(spanKey(a, b)); if (!h || h.fs.length < 2) return [0, 0];
      const A = pj(h.a), B = pj(h.b), dx = B.x - A.x, dy = B.y - A.y, Ln = Math.hypot(dx, dy) || 1, o = (h.fs.indexOf(f) - (h.fs.length - 1) / 2) * GAP; return [dy / Ln * o, -dx / Ln * o]; }; // (y down: the plan's left normal)
    return f.path.map((id, i) => { const p = pj(id), v = []; if (i > 0) v.push(off(f.path[i - 1], id)); if (i < f.path.length - 1) v.push(off(id, f.path[i + 1]));
      const s = v.reduce((t, q) => [t[0] + q[0] / v.length, t[1] + q[1] / v.length], [0, 0]); return L.point(p.x + s[0], p.y + s[1]); });
  }
  function drawFibLanes(R) {
    fibLayer.clearLayers(); if (!R || !R.fib || !R.fib.list.length) return;
    const z = map.getZoom();
    const D = R.fib.side; if (D) R = { fib: D }; // ((beta 7.74, ODN) cables on the same poles beside each other, fibBeside)
    const order = R.fib.list.slice().sort((a, b) => (a.n === fibSel) - (b.n === fibSel));
    for (const f of order) {
      if (f.path.length < 2) continue;
      const px = fibPx(R, f, z);
      const sel = fibSel === f.n, on = fibSel == null || sel, col = fibColor(f);
      L.polyline(px.map((q) => map.unproject(q, z)), { pane: 'routePane', color: col, weight: sel ? 6 : 4, opacity: on ? 0.95 : 0.22, dashArray: f.ex ? '7 6' : null, lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(fibLayer);
      if (sel) for (let i = 1; i < px.length; i++) { const a = px[i - 1], b = px[i], ang = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI;
        L.marker(map.unproject(L.point((a.x + b.x) / 2, (a.y + b.y) / 2), z), { pane: 'routePane', interactive: false, keyboard: false, icon: L.divIcon({ className: 'span-icon', html: `<span class="fib-arrow" style="color:${col};transform:translate(-50%,-50%) rotate(${ang.toFixed(1)}deg)">➤</span>`, iconSize: null }) }).addTo(fibLayer); }
    }
  }
  /** beta 6.8: where one lane's two lines meet at a turn (the plan's dxftpl.js has the same). P: the turn's point on the cable; p1, A, L1:
      the lane's line in (its start, direction, length: it ends abreast of P); q1, B, L2: the line out (it starts abreast of P); u0: how far
      along the line in the lane already is; K: the cut's distance. Mitred; on the outside of a sharp turn cut off square, K beyond the
      lane's own offset from P along the turn's bisector (so the lanes' cuts stay a lane apart, as their mitres do); on the inside, where
      the lines would meet beyond the spans, straight across. Nearly straight on (under 8°): the same lane mitred too (before, a lane
      off the cable's line cut the slight bend short and came closer to the next lane); another lane: null (it moves over gently, as
      before). Returns { pts, u }: the points, and how far along the line out it then is. */
  function laneJoin(P, p1, A, L1, q1, B, L2, u0, K) {
    const dot = (u, v) => u[0] * v[0] + u[1] * v[1], c = A[0] * B[1] - A[1] * B[0], dt = dot(A, B), rel = (q) => [q[0] - P[0], q[1] - P[1]], nL = (D) => [-D[1], D[0]], on = (p, D, t) => [p[0] + D[0] * t, p[1] + D[1] * t];
    const mitre = () => on(p1, A, ((q1[0] - p1[0]) * B[1] - (q1[1] - p1[1]) * B[0]) / c);
    if (dt > 0.99) { // nearly straight on: another lane moves over gently (null, as before); the same lane bends with the cable (mitred)
      if (Math.abs(dot(rel(on(p1, A, L1)), nL(A)) - dot(rel(q1), nL(B))) > 0.05 * K) return null;
      if (Math.abs(c) < 1e-9) return { pts: [q1], u: 0 }; const X = mitre(); return { pts: [X], u: Math.max(0, dot([X[0] - q1[0], X[1] - q1[1]], B)) };
    }
    const bl = Math.hypot(A[0] - B[0], A[1] - B[1]), bo = [(A[0] - B[0]) / bl, (A[1] - B[1]) / bl], nOut = (D) => { const n = nL(D); return dot(n, bo) < 0 ? [-n[0], -n[1]] : n; }; // (bo: out of the turn)
    const cap = K + Math.max(0, dot(rel(on(p1, A, L1)), nOut(A)), dot(rel(q1), nOut(B))); // (the lane's offset out of the turn)
    let X = null, dX = Infinity; if (Math.abs(c) > 1e-9) { X = mitre(); dX = dot(rel(X), bo); }
    if (dX > cap) { const s2 = (cap - dot(rel(q1), bo)) / dot(B, bo); return { pts: [on(p1, A, (cap - dot(rel(p1), bo)) / dot(A, bo)), on(q1, B, s2)], u: Math.max(0, s2) }; } // the outside of a sharp turn: cut off
    const t = dot([X[0] - p1[0], X[1] - p1[1]], A), u = dot([X[0] - q1[0], X[1] - q1[1]], B);
    if (t >= u0 - 1e-6 && u <= L2) return { pts: [X], u: Math.max(0, u) };
    const u1 = Math.max(0, Math.min(L2, u)); return { pts: [on(p1, A, Math.min(L1, Math.max(u0, t))), on(q1, B, u1)], u: u1 }; // (the inside, spans too short for the lanes)
  }
  /** v2.42.23: the fibers for the plan: each fiber's way and, on each step, its lane (k of n, in the order of the span's lanes, by the
      span's own direction a → b), so the plan draws each fiber as one line in its lane. */
  /** v2.42.23: the Drawing's fibers: each a line through its points, broken where a new fiber is on no span (a gap); on a route span
      with only existing fibers, lane 0 is the span's own cable (z: the lanes counted from the cable's line). */
  function drwFibs(R, U) {
    if (!R || !R.fib) return []; const out = []; if (R.fib.side) R = { fib: R.fib.side };
    R.fib.list.filter((f) => f.path.length > 1 && f.path.every((id) => R.fib.by.get(id))).forEach((f) => {
      let pts = [U(R.fib.by.get(f.path[0]))], ids = [String(f.path[0])], st = [];
      const flush = () => { if (pts.length > 1) out.push({ ex: !!f.ex, cab: f.cab || '', n: f.n, cores: f.ex ? exCores(f) : (CAB[f.cab] || {}).cores || 0, pts, ids, st }); }; // (v2.42.24: its poles, run and size)
      f.path.slice(1).forEach((b, i) => {
        const h = R.fib.hops.get(spanKey(f.path[i], b));
        if (!h || (!h.s && !f.ex)) { flush(); pts = [U(R.fib.by.get(b))]; ids = [String(b)]; st = []; return; }
        const z = !!h.s && !h.fs.some((x) => !x.ex), k = Math.max(0, h.fs.indexOf(f));
        // beta 6.8: beside the span's own cable, the existing ones on the left of the lowest RUN's way (before: of a → b, so they swapped
        // sides of it wherever a span was drawn the other way)
        const lo = z ? h.fs.reduce((x, y) => (y.n < x.n ? y : x)) : null, fw = !lo || lo.path.some((x, j) => String(x) === String(h.a) && String(lo.path[j + 1]) === String(h.b));
        pts.push(U(R.fib.by.get(b))); ids.push(String(b)); st.push({ a: U(R.fib.by.get(h.a)), b: U(R.fib.by.get(h.b)), k: z ? (fw ? k + 1 : k - h.fs.length) : k, n: z ? h.fs.length + 1 : h.fs.length, z });
      });
      flush();
    });
    return out;
  }
  /** v2.42.23: a cable's label with its run (PROPOSED 12C (RUN 1)): the same number all along the cable, to follow it on the DXF/DWG and PDF. */
  const runLbl = (t, n) => [t, n && plStyle().cab.w.run ? `(RUN ${n})` : ''].filter(Boolean).join(' '); // (v2.42.26: the run as chosen in Drawing style)
  /** (beta 7.61, F) a RUN's cable ID (set on the splicing page: cableId) after its label: 48C ADSS · C-12. None: the label as it was. */
  const fibIdLbl = (t, f) => { const id = cabNameOf(f); return id && t ? `${t}${isOdn() && !String(f.cableId || '').trim() ? ' ' : ' \u00b7 '}${id}` : t; }; // ((beta 7.72, ODN) PROPOSED 72C AE FEEDER 1; with an ID of its own: PROPOSED 72C AE · C-1234 FEEDER 1)
  /** The run's number in its label: none on an ODN cable with its feeder's number. */
  const runNo = (f, n) => (n && f && isOdn() && cabNameOf(f) ? 0 : n);
  /* ((beta 7.65, F-b) the owner: "As plan shows "PROPOSED 24C FIG-8 FOC AE · C-1234" and splicing shows "24C FOC AE C-1234-L1". Can we add L1
     on asplan/asbuilt same as the splicing, so that the cable lables on the plan will be "PROPOSED 24C FIG-8 FOC AE · C-1234-L1". includes the CEF
     also.") each RUN's cable as the splicing details name it, its ID and its leg (modules/splice/pipe.js names(): an existing RUN its ID and leg as
     recorded; a new RUN its ID and L1 end to end, a RUN that branches off another at a closure that RUN's ID, unless it has its own, and the next leg,
     L2, L3 …; a CEF plan's UG cable, a branch off the RUN it takes over from at the riser closure), taken from the pipeline's own model (splPipeRun,
     kept until the work, route or records change; worked out with no saved work too): the plan's cable labels, the KMZ, the BOQ's Cable ID column and
     the CEF plans' cables say the same. The pipeline not loaded (splBoqLoad loads it before the Drawing and the exports): the RUN's own ID, as 7.61 */
  let cabNmMemo = { k: '', v: null };
  function cabNames(name) {
    if (isOdn(name)) return odnNames(name); // ((beta 7.72, ODN session 4) FEEDER 1, SUB-FEEDER 2 … where CORE and ACCESS have a leg number)
    const PP = splPipe(); if (!PP || !window.Ask || !name) return null;
    const k = `${splKey(name)}|${PP.version || ''}`; if (cabNmMemo.k === k) return cabNmMemo.v;
    let r = splSaved2(name) ? splPipeRun(name) : null;
    if (!r) { try { r = PP.recompute(window.Ask.fromApp(spliceData(name)), null, { stage: svPurpose(name) === 'As-built' ? 'built' : 'plan', app: true }); } catch (e) { LOG.warn('cable.names', errInfo(e)); r = null; } }
    const v = { fid: {}, cef: {} };
    ((r && r.model && r.model.cables) || []).forEach((c) => { const f = c && c.fid != null ? String(c.fid) : ''; if (f && c.name && !v.fid[f]) v.fid[f] = String(c.name); });
    ((r && r.P && r.P.runs) || []).forEach((R) => { if (!R || !R.cef) return; const m = /-(\d+)$/.exec(String(R.fid).replace(/^cefug-/, '')), i = m && String(R.fid) !== `cefug-${R.cef}` ? +m[1] - 1 : 0;
      (v.cef[R.cef] = v.cef[R.cef] || [])[i] = { ae: (R.cut && v.fid[String(R.cut.run)]) || '', ug: v.fid[String(R.fid)] || '' }; });
    cabNmMemo = { k, v }; return v;
  }
  /** A RUN's cable name as the splicing names it (its ID and leg), else its own ID ('' none). */
  function cabNameOf(f, name) { if (!f) return ''; const own = String(f.cableId || '').trim(); let N = null; try { N = cabNames(name || S.project); } catch (e) { N = null; } const nm = N && N.fid[String(fidOf(f))]; return nm || own; }
  /** v2.42.26: a cable's label words, as chosen in Drawing style: PROPOSED (EXISTING), its size, its type, FOC, AE or UG (once for a UG
      cable: PROPOSED 144C UG). noPre: without PROPOSED / EXISTING (several cables in one label). */
  function cabWords(cab, ex, cores, noPre) {
    const W = plStyle().cab.w, c = CAB[cab], p = [], n = ex ? cores : c && c.cores;
    if (W.prop && !noPre) p.push(ex ? 'EXISTING' : 'PROPOSED');
    if (W.size && n) p.push(`${n}C`);
    if (W.type && !ex && c) p.push(c.tt);
    if (W.foc) p.push('FOC');
    if (W.place && (c || !ex)) { const pl = c && c.method === 'UG' ? 'UG' : 'AE'; if (!(W.type && !ex && c && c.tt === pl)) p.push(pl); } // (an existing cable of no known type: no AE / UG)
    return p.join(' ');
  }
  function planFibs(R) {
    if (!R || !R.fib || !R.fib.list.length) return [];
    if (R.fib.side) R = { fib: R.fib.side }; const many = R.fib.list.filter((f) => f.path.length > 1).length > 1, past = isOdn() && many ? odnPastBox(R.fib.list) : {}, FD = isOdn() ? new Set(((odnTree() || {}).cables || []).filter((c) => c.role === 'feeder').flatMap((c) => c.fids.map(String))) : null; // (FD, beta 7.77: its feeders, wider on the Project area map) ((beta 7.74, ODN) as they are drawn beside each other; by: the points whose box it only runs past; pass: its spans drawn past other poles)
    return R.fib.list.filter((f) => f.path.length > 1).map((f) => ({ n: f.n, ...((L) => (L.length ? { by: L } : {}))([...new Set([...(f.beside || []).map(String), ...(past[String(fidOf(f))] || [])])]), ...(f.pass && f.pass.length ? { pass: f.pass.map((q) => q.map(String)) } : {}), cab: f.cab || '', ex: !!f.ex, ...(FD ? { fd: FD.has(String(fidOf(f))) } : {}), ...(f.ex ? { cores: exCores(f) } : {}), path: f.path.map(String), lbl: fibIdLbl(runLbl((cabLabelOf({ lanes: [f] }, 'a')[0] || {}).t || '', runNo(f, many ? f.n : 0)), f), // ((beta 7.61, F) its cable ID after it
      steps: f.path.slice(1).map((b, i) => { const a = f.path[i], h = R.fib.hops.get(spanKey(a, b)); if (!h || (!h.s && !f.ex)) return { a: String(h ? h.a : a), b: String(h ? h.b : b), k: 0, n: 1, gap: true }; // (a new fiber's gap: not drawn)
        const k = Math.max(0, h.fs.indexOf(f)), z = !!h.s && !h.fs.some((x) => !x.ex); return { a: String(h.a), b: String(h.b), k: z ? k + 1 : k, n: z ? h.fs.length + 1 : h.fs.length, ...(z ? { z: true } : {}) }; }) })); // (a route span with only existing fibers: its own cable on lane 0; beta 6.8: z, the plan counts these lanes from it toward the road)
  }
  /** v2.42.21: in Route, the end of the fiber you are on (a ring that pulses: drag from it), the ends of the fibers (rings), and the
      points the fiber passes without being on them (dashed, 'passes': tap one to put it on). */
  function drawRtMarks(R) {
    rtMarkLayer.clearLayers(); rtGrabLayer.clearLayers(); if (!routeMode || isAcc()) return;
    if (rtConf) { const p = routePts().find((x) => x.id === rtConf.id) || points.find((x) => x.id === rtConf.id); if (p) ['<span class="rt-tgt"></span>', '<span class="rt-tgtlab">Tap again</span>'].forEach((html) => L.marker([p.lat, p.lon], { pane: 'routePane', interactive: false, keyboard: false, icon: L.divIcon({ className: 'span-icon', html, iconSize: null }) }).addTo(rtMarkLayer)); } // v2.42.22
    if (!R || !R.fib) return;
    const by = R.fib.by, A = fibAdd != null ? R.fib.list.find((f) => f.n === fibAdd) : null, mk = (p, html) => L.marker([p.lat, p.lon], { pane: 'routePane', interactive: false, keyboard: false, icon: L.divIcon({ className: 'span-icon', html, iconSize: null }) }).addTo(rtMarkLayer);
    R.fib.list.forEach((f) => { if (A && f !== A) return; (f.path.length > 1 ? [f.path[0], f.path[f.path.length - 1]] : f.path).forEach((id) => {
      const p = by.get(id); if (!p) return; const open = f === A && id === (fibAt === 'start' ? f.path[0] : f.path[f.path.length - 1]);
      if (open) mk(p, `<span class="rt-handle" style="color:${fibColor(f)}"></span>`);
      else if (A || !['ODF', 'ODC', 'Site'].includes(elemOf(p))) L.circleMarker([p.lat, p.lon], { pane: 'routePane', radius: 12, color: fibColor(f), weight: 2.5, fill: false, interactive: false }).addTo(rtMarkLayer); }); });
    if (A) fibPasses(A, by).forEach((id) => { const p = by.get(id); if (!p) return; L.circleMarker([p.lat, p.lon], { pane: 'routePane', radius: 13, color: '#e8590c', weight: 2, dashArray: '3 3', fill: false, interactive: false }).addTo(rtMarkLayer); mk(p, '<span class="rt-pass">passes</span>'); });
    if (fibStartAt != null) { const p = by.get(fibStartAt) || routePts().find((x) => x.id === fibStartAt); if (p) L.circleMarker([p.lat, p.lon], { pane: 'routePane', radius: 16, color: '#1b3a6b', weight: 3, dashArray: '5 4', fill: false, interactive: false }).addTo(rtMarkLayer); }
    drawGrabs(R);
  }
  map.on('zoomend', () => { if (lastR && lastR.fib && !isAcc()) drawFibLanes(lastR); if (routeMode && lastR) { drawRtMarks(lastR); if (fibAdd != null) renderRtBar(lastR); } if (rtGrab) grabMove(rtGrab.c); }); // (a cable picked up: its bend follows the wheel's zoom)
  /** v2.37: the route check. A 72C run needs a closure before every 4 km and a 12C run a dummy NAP (or a closure) before every 2 km,
      counted from the homing (a site or ODF; else the run's first end): the last pole before the limit is recommended. A dummy NAP
      cannot be on a 72C cable or at a point of insertion (a pole with a closure). NAP and closure pins count on their nearest pole
      (30 m). Returns [{ id, poleId, kind: 'closure' | 'dnap' | 'flag', text }]. */
  /** v2.39: the clamps of a pole (figure 8, messenger and guys) when its record leaves CLAMP TYPE blank, from the OSP standard and
      technical guidelines (arm and pole clamp types). The cable's, by the pole's place on the aerial route: an end (the last pole
      before a site, ODF, ODC, handhole or the underground) 2A; a straight run GCA with a guy, CA without; a bend of up to 90° CA
      (a curved suspension clamp), a sharper corner DEG; a branch starting there adds a 2A. An arm (26", 44 1/2" or 10-pin) CA + RL,
      another arm CA; on a straight run the arm's clamps replace the cable's CA / GCA. Each guy: a side guy GCA; a sidewalk guy
      GCA + CA + RL (its fixture is a 44 1/2" arm); a head, down or pole-to-pole guy 2A (a pole-to-pole guy's other pole too); a
      sidewalk head guy 2A + CA + RL. Returns the clamp types once each, in that order, e.g. ['DEG', 'GCA']. */
  const GUY_CLAMP = [[/sidewalk head/i, ['2A', 'CA', 'RL']], [/sidewalk guy/i, ['GCA', 'CA', 'RL']], [/head guy/i, ['2A']], [/down guy/i, ['2A']], [/pole.?to.?pole/i, ['2A']], [/side guy/i, ['GCA']]];
  /** v2.42.18: the cable's hardware on a pole other than pole clamps. A Light cable 12C (aerial) on the pole: 2 retractors and 2 span
      clamps (1 + 1 at its end: one 12C span), and no pole clamps for the 12C, its guys or its arm (a 72C there keeps its clamps). A telco
      arm (the pole owner's): 2 J-hooks and 2 span clamps for the 12C, 1 suspension clamp for the 72C, also at an end or a corner, and no
      pole clamps at all (the guys' clamps are the pole owner's, installed beforehand). A span's first run counts (its other runs share
      the attachments). Returns { items: [[item, qty, size]], noClamp }. */
  /** v2.42.20: a pole's hardware with fibers: the retractors (a telco arm's J-hooks) hold the cables, 2 on the pole (1 at an end),
      shared by the 12C fibers; each 12C fiber has its own span clamps, 2 where it passes and 1 where it ends (a telco arm: 2 each);
      each 72C fiber on a telco arm its suspension clamp. A span on no fiber counts as before (its cable). */
  function hwFib(p, R, at, aer) {
    const fs = R.fib ? R.fib.planned.filter((f) => f.path.includes(p.id)) : [], items = [], onF = (s) => !!(s.fibers && s.fibers.length);
    const cabsOf = (s) => (onF(s) ? s.fibers.map((f) => f.cab) : [s.cable]);
    const n12 = at.filter((s) => cabsOf(s).some(isLight)).length, nOther = at.filter((s) => aer(s) && cabsOf(s).some((k) => !isLight(k))).length; // (v2.42.24: by family)
    const ends = (f) => { const i = f.path.indexOf(p.id); return (i > 0 ? 1 : 0) + (i < f.path.length - 1 ? 1 : 0); };
    const f12 = fs.filter((f) => isLight(f.cab)), f72 = fs.filter((f) => isFig8(f.cab));
    const old12 = at.filter((s) => !onF(s) && isLight(s.cable)).length, o72 = at.find((s) => !onF(s) && isFig8(s.cable)), old72 = o72 ? 1 : 0;
    const sz8 = [...new Set(f72.map((f) => f.cab).concat(o72 ? [o72.cable] : []))].map((k) => `${CAB[k].cores}C`).join('/') || '72C';
    if (hasTelcoArm(p)) {
      const jh = 2 * armsOnPole(p); // (beta 7.23, fixes) 2 J-hooks on each arm, with the 12C or (none there) with the 72C's suspension clamps: "telco arm j-Hook is not reflecting correctly"
      if (n12) items.push(['J-hook', jh, `12C · ${armName(p)}`], ['Span clamp', 2 * f12.length + (old12 ? 2 : 0), `12C · ${armName(p)}`]);
      if (f72.length + old72) { if (!n12) items.push(['J-hook', jh, `${sz8} · ${armName(p)}`]); items.push(['Suspension clamp', f72.length + old72, `${sz8} · ${armName(p)}`]); }
      return { items, noClamp: true };
    }
    if (n12) items.push(['Retractor', n12 >= 2 ? 2 : 1, '12C'], ['Span clamp', f12.reduce((t, f) => t + ends(f), 0) + Math.min(old12, 2), '12C']);
    return { items, noClamp: n12 > 0 && !nOther };
  }
  function hwOf(p, R) {
    if (!R || elemOf(p) !== 'Pole') return { items: [], noClamp: false };
    const at = R.spans.filter((s) => s.ia === p.id || s.ib === p.id), aer = (s) => !(CAB[s.cable] && CAB[s.cable].method === 'UG');
    if (at.some((s) => s.fibers && s.fibers.length)) return hwFib(p, R, at, aer); // v2.42.20: per fiber
    const n12 = at.filter((s) => isLight(s.cable)).length, s72 = at.filter((s) => isFig8(s.cable)), n72 = s72.length, nOther = at.filter((s) => !isLight(s.cable) && aer(s)).length, items = [];
    if (hasTelcoArm(p)) {
      const jh = 2 * armsOnPole(p), sz8 = [...new Set(s72.map((s) => `${CAB[s.cable].cores}C`))].join('/'); // (beta 7.23, fixes) 2 J-hooks on each arm (as hwFib)
      if (n12) items.push(['J-hook', jh, `12C · ${armName(p)}`], ['Span clamp', 2, `12C · ${armName(p)}`]);
      if (n72) { if (!n12) items.push(['J-hook', jh, `${sz8} · ${armName(p)}`]); items.push(['Suspension clamp', 1, `${sz8} · ${armName(p)}`]); }
      return { items, noClamp: true };
    }
    if (n12) { const k = n12 >= 2 ? 2 : 1; items.push(['Retractor', k, '12C'], ['Span clamp', k, '12C']); }
    return { items, noClamp: n12 > 0 && !nOther };
  }
  const hwText = (items) => (items || []).map(([i, n, sz]) => `${i} ${sz.split(' · ')[0]} ×${n}`).join(' + ');
  /** v2.42.21: on the plan, a pole with no pole clamps (only 12C, or a telco arm): its hardware, short (RET×2 SC×4; a telco arm JH×2 SC×4; (beta 7.23, fixes) a
      telco arm with the 72C JH×2 SUSP×1). */
  const HW_AB = { Retractor: 'RET', 'Span clamp': 'SC', 'J-hook': 'JH', 'Suspension clamp': 'SUSP' };
  function hwShort(p, R) { if (!p || elemOf(p) !== 'Pole' || !R) return ''; const h = hwOf(p, R); return h.noClamp && h.items.length ? h.items.map(([i, n]) => `${HW_AB[i] || i}×${n}`).join(' ') : ''; }
  /** v2.42.21: a span's cable label: the new cables on it (PROPOSED 12C, PROPOSED 2×12C, PROPOSED 72C + 12C) and the existing ones by
      size (EXISTING 48C), each a line: [{ t, ex }]. word 'b': PROPOSED 12C ×2. */
  function cabLabelOf(s, word) {
    const W = plStyle().cab.w, grp = (arr) => { const m = new Map(); arr.forEach((t) => m.set(t, (m.get(t) || 0) + 1)); return [...m].map(([t, n]) => (t && n > 1 ? (word === 'b' ? `${t} ×${n}` : `${n}×${t}`) : t)).filter(Boolean).join(' + '); }; /* v2.42.24: size + type (12C LIGHT, 24C FIG-8, 288C UG); v2.42.26: the words chosen in Drawing style */
    const lanes = s.lanes && s.lanes.length ? s.lanes : null, nwK = lanes ? lanes.filter((f) => !f.ex).map((f) => f.cab) : (s.runs || [s.cable]), nw = nwK.filter((k) => CAB[k]).map((k) => cabWords(k, false, 0, true)), ex = lanes ? lanes.filter((f) => f.ex).map((f) => cabWords(f.cab, true, exCores(f), true)) : [];
    const one = (pre, arr) => [W.prop ? pre : '', grp(arr)].filter(Boolean).join(' ');
    return [nw.length ? { t: one('PROPOSED', nw), ex: false } : null, ex.length ? { t: one('EXISTING', ex), ex: true } : null].filter((x) => x && x.t);
  }
  function clampAuto(p, R, all) {
    const b = p.boq || {}, guys = String(b.guy || '').split(' + ').filter(Boolean), arm = String(b.arm || '');
    if (hwOf(p, R).noClamp) return []; // v2.42.18: a 12C-only pole or a telco arm: no pole clamps
    // the aerial spans to other poles hold the cable on this pole; a span under the ground or to a site, ODF, ODC or handhole ends the
    // aerial run here (v2.42.18: a 12C span holds no pole clamp: its retractors and span clamps)
    const at = R.spans.filter((s) => (s.ia === p.id || s.ib === p.id) && (s.fibers && s.fibers.length ? s.fibers.some((f) => !isLight(f.cab)) : !isLight(s.cable))), other = (s) => (s.ia === p.id ? s.b : s.a); // (v2.42.20: a 72C fiber on it; v2.42.24: any but the light cable)
    const aer = at.filter((s) => !(CAB[s.cable] && CAB[s.cable].method === 'UG') && elemOf(other(s)) === 'Pole').map(other);
    let cab = [];
    if (at.length && aer.length <= 1) cab = ['2A'];
    else if (aer.length >= 2) {
      let straightest = 180; // the run through the pole: its two straightest spans
      for (let i = 0; i < aer.length; i++) for (let j = i + 1; j < aer.length; j++) straightest = Math.min(straightest, C.deflection(p, aer[i], aer[j]));
      cab = [straightest > 90 ? 'DEG' : straightest >= (pol().angleDeg || 15) ? 'CA' : guys.length ? 'GCA' : 'CA'];
      if (at.length > 2) cab.push('2A'); // a branch (or a riser) starts here
    }
    const armT = /extension|26|44|10.?pin|alley/i.test(arm) ? ['CA', 'RL'] : arm ? ['CA'] : [];
    if (armT.length) cab = cab.filter((t) => t !== 'CA' && t !== 'GCA');
    const out = [...cab, ...armT], add = (t) => { if (!out.includes(t)) out.push(t); };
    for (const g of guys) { const m = GUY_CLAMP.find(([re]) => re.test(g)); if (m) m[1].forEach(add); }
    if ((all || []).some((q) => q !== p && q.boq && q.boq.p2p === p.id && /pole.?to.?pole/i.test(q.boq.guy || ''))) add('2A'); // the other end of a pole-to-pole guy
    return out;
  }
  const clampOf = (p, R, all) => (R && elemOf(p) === 'Pole' && hwOf(p, R).noClamp ? [] : p.boq && p.boq.clampType ? String(p.boq.clampType).split(' + ').filter(Boolean) : clampAuto(p, R, all || projPoints())); // (2.44.9: on a pole of the 12C light cable only, or a telco arm, no pole clamp, whatever the record says: the cable in place decides)
  /** v2.40: the sizes of each point for the KMZ, the CSV and the BOQ, a pole's CLAMP TYPE filled with the clamps the plan picks when its
      record leaves it blank (as on the plan); in a survey project only. Returns p => its sizes. */
  function boqFilled(pts) {
    if (isAcc()) return (p) => p.boq;
    const R = routeModel(), all = projPoints(), m = new Map();
    pts.forEach((p) => { if (elemOf(p) === 'Pole' && !(p.boq && p.boq.clampType)) { const t = clampAuto(p, R, all); if (t.length) m.set(p.id, { ...(p.boq || {}), clampType: t.join(' + ') }); } });
    const LA = autoLoops(all, R); // v2.42.16: and the maintenance loops the app adds (As-Plan)
    pts.forEach((p) => { if (LA.has(p.id)) m.set(p.id, { ...(m.get(p.id) || p.boq || {}), mloop: 'Yes', mloopAuto: true }); });
    const GA = gndAuto(all, R, LA); // ((stage 36, item 135) and the poles the app grounds (As-Plan, Plan style › Automatic grounding): in the BOQ, the KMZ and the CSV
    pts.forEach((p) => { if (GA.has(p.id)) m.set(p.id, { ...(m.get(p.id) || p.boq || {}), ground: 'Yes', groundAuto: true }); });
    const OWN = loopOwnMap(all, R); // v2.42.18: + every NAP and LCP, a pin on the pole, a site's, ODF's or ODC's at the entrance
    pts.forEach((p) => { if (OWN.has(p.id) && !loopYes(p.boq)) m.set(p.id, { ...(m.get(p.id) || p.boq || {}), mloop: 'Yes', mloopOwn: OWN.get(p.id) }); }); // v2.42.17: a pole's own loop
    const onR = new Set(R.spans.flatMap((sp) => [sp.ia, sp.ib])); // and the loop each handhole, manhole and service box on the route has (BOQ)
    pts.forEach((p) => { if (UG_BOXES.has(elemOf(p)) && onR.has(p.id)) m.set(p.id, { ...(m.get(p.id) || p.boq || {}), mloopBox: true }); });
    pts.forEach((p) => { if (elemOf(p) !== 'Pole') return; const nm = ownerNameOf(p), f = m.get(p.id) || p.boq || {}; if (nm && f.ownerName !== nm) m.set(p.id, { ...f, ownerName: nm }); }); // v2.42.18: the owner's name
    // v2.42.18: each loop's length, and the cable's hardware other than pole clamps (12C, telco arm)
    pts.forEach((p) => { const f = m.get(p.id) || p.boq || {}; if (loopYes(f) || f.mloopBox) m.set(p.id, { ...f, mloopM: String(loopLenAt(p, R, LA, OWN.get(p.id))) }); });
    if (LA.fib) pts.forEach((p) => { const E = LA.fib.list.get(p.id); if (!E) return; const f = m.get(p.id) || p.boq || {}, L2 = E.map((e) => e.len); // v2.42.20: a loop for each fiber there
      m.set(p.id, { ...f, mloop: 'Yes', ...(E.some((e) => e.why === 'auto') && !(p.mloop || loopYes(p.boq)) ? { mloopAuto: true } : {}), mloopN: E.length, mloopL: L2, mloopM: L2.length > 1 ? L2.join('+') : String(L2[0]) }); });
    pts.forEach((p) => { if (elemOf(p) !== 'Pole') return; const h = hwOf(p, R); if (!h.items.length && !h.noClamp) return; const f = m.get(p.id) || p.boq || {};
      m.set(p.id, { ...f, hw: hwText(h.items), hwItems: h.items, noClamp: h.noClamp, ...(h.noClamp ? { clamp: '', clampType: '' } : {}) }); }); // (2.44.9: the cable in place decides, over a clamp in the record)
    return (p) => m.get(p.id) || p.boq;
  }
  /** (beta 7.59, Automatic closures) The one rule for the closures along the new cables (stage 36, item 136): C.along.clo, called from here only, for
      the Route check (routeAdvice), the map's dashed circles, the plan's README and Plan style › Automatic closures (cloNeed). Along each new cable
      (R.fib.planned: never an existing cable; with no RUNs, the spans' own cables) from the homing: at most its drum (CAB.drum: 2 km a light cable,
      4 km any other, aerial or underground) of cable between two closures, or a closure and an end, measured as the PMI counts it (splRunLen: each
      span in whole metres with its span length allowance, and its loops, a new box's own too): the last pole before (on an underground cable a
      handhole, manhole or service box too) where the stretch stays within it. A light cable: a dummy NAP (or a closure there) ends a stretch, and a
      dummy NAP goes there; any other: only a hybrid closure, and a hybrid closure goes there. The user's closures and dummy NAPs stay and count.
      Where a box can't go, the pole before is taken (passed to C.along.clo as not ok): a pole marked No closure (B2), a concrete entrance post, and
      for a dummy NAP a pole whose two NAP slots are taken. pts: the project's points (projPoints()). Returns { rows (in the order the Route check
      says them: { t: 'at' | 'over' | 'wrong' | 'noType', … }), at: [{ id, kind ('dnap' | 'closure'), m, cab, cores, lim, n }], over: [{ from, to, m,
      cab, cores, lim, n, lite }], clo, dn, by, name, adj }. */
  function cloPlaces(R, pts, o) {
    const out = { rows: [], at: [], over: [], clo: new Set(), dn: new Map(), by: new Map(), name: () => '(no ID)', adj: new Map() }; if (!R || !R.spans.length) return out;
    pts = pts || projPoints(); const poles = pts.filter((p) => elemOf(p) === 'Pole'), onPole = (q) => { let best = null, bd = 30; for (const p of poles) { const d = haversine(p, q); if (d < bd) { bd = d; best = p; } } return best; };
    const clo = out.clo, dn = out.dn, clo2 = new Set(), dn2 = new Set(); if (o && o.chains) out.chains = [];
    for (const q of pts) {
      const el = elemOf(q);
      if (el === 'Closure') { const p = onPole(q); if (p) clo.add(p.id); }
      if (boxClo(q)) clo.add(q.id); // v2.42.17: a handhole, manhole or service box with its closure
      if (el === 'NAP' && (q.boq || {}).napType === 'Dummy NAP') { const p = onPole(q); if (p) dn.set(p.id, q); }
      if (el === 'Pole' && (q.closure || q.closureId)) clo.add(q.id); // v2.41: on the pole
      if (el === 'Pole' && (q.nap || q.napId) && (q.boq || {}).napType === 'Dummy NAP') dn.set(q.id, q);
      if (el === 'Pole' && (q.nap2 || q.nap2Id) && (q.boq || {}).nap2Type === 'Dummy NAP' && !dn.has(q.id)) dn.set(q.id, q); // v2.42
    }
    // distance from the homing along the route
    const adj = out.adj; R.spans.forEach((s) => { [[s.ia, s.ib], [s.ib, s.ia]].forEach(([a, b]) => (adj.get(a) || adj.set(a, []).get(a)).push([b, s.len])); });
    const hd = new Map(), q0 = pts.filter((p) => ['Site', 'ODF'].includes(elemOf(p)) && adj.has(p.id)).map((p) => p.id);
    if (!q0.length) q0.push(R.spans[0].ia);
    q0.forEach((id) => hd.set(id, 0));
    for (let it = 0, ch = true; ch && it < pts.length + 2; it++) { ch = false; for (const [a, L] of adj) { const da = hd.get(a); if (da == null) continue; for (const [b, l] of L) if (!(hd.get(b) <= da + l)) { hd.set(b, da + l); ch = true; } } }
    const by = out.by = new Map(pts.map((p) => [p.id, p])), name = out.name = (id) => (by.get(id) || {}).poleId || '(no ID)';
    const SB = new Map(R.spans.map((s) => [spanKey(s.ia, s.ib), s])), LA = autoLoops(pts, R), LM = loopManSet(pts, R), OWN = loopOwnMap(pts, R);
    const chains = R.fib && R.fib.planned.length ? R.fib.planned.map((f) => { const W = splRunLen(f, SB, LA); return { ids: f.path.slice(), cable: f.cab, n: f.n, seg: W.segW || null, loop: W.loopW || null }; }) // v2.42.20: along each fiber
      : C.routeChains(R.spans).map((ch) => ({ ids: ch.pts.map((p) => p.id), cable: ch.cable, seg: ch.spans.map((s) => planWs(s)), loop: ch.pts.map((p) => (UG_BOXES.has(elemOf(p)) ? BOX_LOOP_M : (LA.has(p.id) ? LA.get(p.id) === ch.cable : LM.has(p.id)) ? loopLenAt(p, R, LA, OWN.get(p.id)) : 0)) }));
    for (const chn of chains) {
      const cb = CAB[chn.cable], lim = cb ? cb.drum || 0 : 0, lite = isLight(chn.cable);
      if (!cb) { if (chn.n) out.rows.push({ t: 'noType', id: chn.ids[0], n: chn.n }); continue; } // ((beta 7.59, B3) a RUN whose cable type is not set: said, never skipped without a word)
      if (!lim) continue; // v2.42.24: by type (UG too)
      let ids = chn.ids.slice(); const seg = ids.slice(1).map((id, i) => { const w = chn.seg && chn.seg[i]; if (w != null) return +w; const a = by.get(ids[i]), b = by.get(id); return a && b ? Math.round(haversine(a, b)) : 0; }), loop = ids.map((id, i) => +((chn.loop || [])[i]) || 0);
      if ((hd.get(ids[0]) ?? 1e12) > (hd.get(ids[ids.length - 1]) ?? 1e12)) { ids = ids.reverse(); seg.reverse(); loop.reverse(); }
      const joint = (id) => clo.has(id) || clo2.has(id) || (lite && (dn.has(id) || dn2.has(id))); // ((beta 7.59) and the boxes placed along the cables before this one: one place for each, whatever the order)
      const ok = (id) => { const p = by.get(id); if (!p || (p.boq || {}).cloNo === 'Yes') return false; // ((beta 7.59, B2) never on a pole marked No closure: the pole before)
        if (elemOf(p) === 'Pole') return !postOf(p) && !(lite && (p.nap || p.napId) && (p.nap2 || p.nap2Id)); // ((beta 7.59, A3) not on a concrete entrance post; a dummy NAP: a NAP slot free)
        return cb.method === 'UG' && UG_BOXES.has(elemOf(p)); };
      const A = C.along ? C.along.clo([{ ids, seg, loop, lim, joint, ok, add: cabLoopLen(chn.cable) }]) : { at: [], over: [] };
      A.at.forEach((x) => { const o = { id: x.id, kind: lite ? 'dnap' : 'closure', m: x.m, cab: chn.cable, cores: cb.cores, lim, n: chn.n || 0 }; out.at.push(o); out.rows.push({ t: 'at', ...o }); (lite ? dn2 : clo2).add(x.id); });
      if (out.chains) out.chains.push({ ids, seg, loop, lim, lite, n: chn.n || 0, cab: chn.cable, joint });
      A.over.forEach((x) => { const o = { from: x.from, to: x.to, m: x.m, cab: chn.cable, cores: cb.cores, lim, n: chn.n || 0, lite }; out.over.push(o); out.rows.push({ t: 'over', ...o }); });
      if (!lite) for (const id of ids) if (dn.has(id)) out.rows.push({ t: 'wrong', id, q: dn.get(id), cores: cb.cores });
    }
    return out;
  }
  const kmOf = (m) => (Math.round(m / 10) / 100).toFixed(2);
  /** (beta 7.59) What can't be met, in words: "RUN 1: 4.40 km of the 12C cable from A to B with no closure: more than 4 km (…)". */
  const cloOverText = (x, name) => `${x.n ? `RUN ${x.n}: ` : ''}${kmOf(x.m)} km of the ${x.lite ? 'light cable' : `${x.cores}C cable`} from ${name(x.from)} to ${name(x.to)} with no ${x.lite ? 'dummy NAP' : 'closure'}: more than ${x.lim / 1000} km (a span longer, or no pole to put one on)`;
  const cloNoTypeText = (x) => `RUN ${x.n}: cable type not set: closure spacing not checked (set its cable in Route)`;
  function routeAdvice(R) {
    const out = []; if (!R || !R.spans.length) return out;
    const pts = projPoints(), P = cloPlaces(R, pts), { clo, dn, by, name, adj } = P;
    /* (stage 36, item 136, the owner: "double check also on the automatic closure creation is set to not exceed 2km for light cables and 4km for the
       non light cables. closure type for light cables is a NAP box (dummy NAP) and then for non light cables is the hybrid closures") The places come
       from cloPlaces (the one rule, C.along.clo). (beta 7.59, the owner, 16 Dec: "the app should detect 2km and 4km limit and ask user to add the dummy
       nap and closures as this is needed") With Plan style › Automatic closures On (an As-Plan), the app asks for them (cloNeed: one line with the count,
       the rule and the poles, Add them / Not now) and writes them as real records only when the user says Add them; with it Off, they are recommended
       here, as before (the Route check, the map's dashed circle, the plan's README). Either way the Route check says what can't be met (a span longer
       than the limit, no pole to put one on) and a cable whose type is not set. */
    const km = kmOf;
    for (const x of P.rows) {
      const lite = x.kind === 'dnap', lim = x.lim;
      if (x.t === 'at') out.push({ id: x.id, poleId: (by.get(x.id) || {}).poleId, kind: x.kind, m: Math.round(x.m), text: lite ? `dummy NAP recommended at ${name(x.id)} (the light cable passes ${lim / 1000} km after it: ${km(x.m)} km of cable to here, with its allowance and loops)` : `closure recommended at ${name(x.id)} (the ${x.cores}C cable passes ${lim / 1000} km after it: ${km(x.m)} km of cable to here, with its allowance and loops)` });
      else if (x.t === 'over') out.push({ id: x.from, poleId: name(x.from), kind: 'flag', m: Math.round(x.m), text: cloOverText(x, name) });
      else if (x.t === 'wrong') out.push({ id: x.id, poleId: name(x.id), kind: 'flag', text: `dummy NAP ${x.q.poleId || ''} at ${name(x.id)} is on a ${x.cores}C cable: use a closure` });
      else if (x.t === 'noType') out.push({ id: x.id, poleId: name(x.id), kind: 'flag', text: cloNoTypeText(x) });
    }
    for (const [id, q] of dn) if (clo.has(id)) out.push({ id, poleId: name(id), kind: 'flag', text: `dummy NAP ${q.poleId || ''} at ${name(id)} is at a point of insertion: use a closure` });
    // v2.42.18: a loop the surveyor set close (100 m) to a loop that is there anyway (a NAP's, LCP's, closure's, dummy NAP's, riser's, a
    // box's, an entrance's): kept as set, and said, e.g. "loop at CC-0282311 is 46 m from the NAP loop at NAP-0013"
    { const OWN = loopOwnMap(pts, R), at = new Map(OWN); pts.forEach((p) => { if (UG_BOXES.has(elemOf(p)) && adj.has(p.id)) at.set(p.id, elemOf(p).toLowerCase()); });
      const tag = (id) => { const p = by.get(id) || {}, k = at.get(id) || ''; return /NAP|LCP/.test(k) ? p.napId || p.nap2Id || name(id) : k === 'closure' ? p.closureId || name(id) : name(id); };
      for (const p of pts) {
        if (elemOf(p) !== 'Pole' || !adj.has(p.id) || !loopYes(p.boq) || OWN.has(p.id)) continue;
        let best = null, bd = LOOP_TOL; for (const [id] of at) { const q = by.get(id); if (!q || id === p.id) continue; const d = haversine(p, q); if (d <= bd) { bd = d; best = id; } }
        if (best) out.push({ id: p.id, poleId: name(p.id), kind: 'flag', text: `loop at ${name(p.id)} is ${Math.round(bd)} m from the ${at.get(best) === 'entrance' ? `${elemOf(by.get(best))} entrance` : at.get(best)} loop at ${tag(best)}: kept as set` });
      } }
    if (R.fib && R.fib.planned.length) { // v2.42.20: spans on no fiber, a fiber's missing span, a fiber ending at a plain pole, runs set before the fibers
      const nf = R.spans.filter((s) => !(s.fibers && s.fibers.length));
      if (nf.length) out.push({ id: nf[0].ia, poleId: name(nf[0].ia), kind: 'flag', text: `${nf.length} span${nf.length === 1 ? '' : 's'} on no cable (grey, dashed: ${nf.slice(0, 3).map((s) => `${s.from} → ${s.to}`).join(', ')}${nf.length > 3 ? '…' : ''}): put a cable on ${nf.length === 1 ? 'it' : 'them'}, or unlink` });
      for (const f of R.fib.planned) {
        f.gaps.forEach(([a, b]) => out.push({ id: a, poleId: name(a), kind: 'flag', text: `RUN ${f.n}: no span ${name(a)} → ${name(b)} (link them)` })); // (beta 6.8: a step with no span is one now, effLinks: none is flagged once joined)
        ['from', 'to'].forEach((w) => { const e = fibEnd(f, w, by); if (e.kind === 'Pole' && !(cnAt(f, e.id) && meetHow(e.id).cn) /* ((stage 39, item 152) not where it goes on as the other part, AE to UG) */) out.push({ id: e.id, poleId: name(e.id), kind: 'flag', text: `RUN ${f.n} ${w === 'to' ? 'ends' : 'starts'} at ${name(e.id)}: no closure, NAP, ODF, ODC or site there` }); });
      }
      links().forEach((l) => { const more = Array.isArray(l[3]) ? l[3].length : 0; if (!more) return; const s = R.spans.find((x) => spanKey(x.ia, x.ib) === spanKey(l[0], l[1]));
        if (s && s.fibers.length && s.fibers.length < 1 + more) out.push({ id: s.ia, poleId: s.from, kind: 'flag', text: `span ${s.from} → ${s.to} had ${1 + more} runs before the cables and has ${s.fibers.length} cable${s.fibers.length === 1 ? '' : 's'}: put each cable on it` }); });
    }
    pts.filter(isJn).forEach((j) => { const w = JN[elemOf(j)], k = jnAtt(j).length; // beta 6.9: a pull-off or cross-over short of its poles (one deleted, or not all chosen)
      if (k !== w.n) out.push({ id: j.id, poleId: j.poleId || '', kind: 'flag', text: `${j.poleId || w.Name}: ${w.name} held by ${k} of its ${w.n} poles${k < w.n ? `: needs ${w.n - k} more` : ''} (open it, Choose the poles)` }); });
    return out;
  }
  /** v2.42.16: the maintenance loops the app adds to an As-Plan where the survey has none. Along each aerial run, from the homing (or
      from the last loop, the surveyor's or the app's): a 72C cable gets a loop 250 to 300 m on, a 12C cable 450 to 500 m on, on a pole
      in that stretch (a Globe pole, GT or proposed, before the others; then the farthest); with no pole in the stretch, the last pole
      before its end (a span longer than that: the next pole). A loop the surveyor set counts and is kept. Only in an As-Plan survey
      (an As-Built records what was built). A handhole, manhole or service box has its own loop (BOX_LOOP_M): not here.
      Returns Map id -> cable of the loops added (not the surveyor's). */
  const loopEvery = (k) => (isFig8(k) ? [250, 300] : isLight(k) ? [450, 500] : null); // (v2.42.24: by family: every figure 8 size as the 72C, the light cable as the 12C; none along a UG cable)
  const UG_BOXES = new Set(['Handhole', 'Manhole', 'Service box']);
  /** v2.42.17: a pole's own loop: a hybrid closure, a dummy NAP or a riser on it has a loop (aerial: the pole loop length, 15 m), counted
      like the surveyor's (the app's loops are measured from it; an As-Built does not ask). A closure in a handhole, manhole or service
      box is in that box's own loop (BOX_LOOP_M, underground). Returns what the loop is for ('closure', 'dummy NAP', 'riser') or ''. */
  /* v2.42.18: and every NAP (any kind) and LCP on the pole ('NAP', 'LCP'); one loop a pole, whatever is on it */
  const loopOwnOf = (p) => {
    if (!p || elemOf(p) !== 'Pole') return ''; const b = p.boq || {};
    if (p.closure || p.closureId) return 'closure';
    const nt = [p.nap || p.napId ? b.napType || 'NAP' : '', p.nap2 || p.nap2Id ? b.nap2Type || 'NAP' : ''].filter(Boolean);
    if (nt.some((t) => /dummy/i.test(t))) return 'dummy NAP';
    if (nt.some((t) => /lcp/i.test(t))) return 'LCP';
    return nt.length ? 'NAP' : b.riser || riserAuto(p) ? 'riser' : ''; // (2.44.7: or UG meets aerial here)
  };
  const loopMan = (p) => elemOf(p) === 'Pole' && (!!(p.mloop || loopYes(p.boq)) || !!loopOwnOf(p)); // the surveyor's (on a pole), and a pole's own (v2.42.17)
  const ENTRANCE_ELS = ['Site', 'ODF', 'ODC'];
  /** v2.42.18: the own loop of each point: a pole's (its NAP, LCP, closure, dummy NAP or riser, or a NAP or closure pin whose pole it
      is, 30 m), and the loop at the entrance of a site, ODF or ODC on the route R. Returns Map id -> what the loop is for. */
  function loopOwnMap(pts, R) {
    const out = new Map(), poles = pts.filter((p) => elemOf(p) === 'Pole');
    pts.forEach((p) => { const k = loopOwnOf(p); if (k) out.set(p.id, k); });
    pts.forEach((q) => {
      const el = elemOf(q); if (el !== 'NAP' && el !== 'Closure') return;
      let best = null, bd = 30; for (const p of poles) { const d = haversine(p, q); if (d < bd) { bd = d; best = p; } }
      if (best && !out.has(best.id)) { const nt = (q.boq || {}).napType || ''; out.set(best.id, el === 'Closure' ? 'closure' : /dummy/i.test(nt) ? 'dummy NAP' : /lcp/i.test(nt) ? 'LCP' : 'NAP'); }
    });
    if (R) { const on = new Set(R.spans.flatMap((s) => [s.ia, s.ib])); pts.forEach((p) => { if (ENTRANCE_ELS.includes(elemOf(p)) && on.has(p.id)) out.set(p.id, 'entrance'); }); }
    return out;
  }
  /** v2.42.18: the loops that are there without the app: the surveyor's (on a pole) and the own loops. Returns Set of ids. */
  const loopManSet = (pts, R, own) => { const O = own || loopOwnMap(pts, R), s = new Set(O.keys()); pts.forEach((p) => { if (elemOf(p) === 'Pole' && (p.mloop || loopYes(p.boq))) s.add(p.id); }); return s; };
  /** v2.42.18: the cable a loop is on (the app's: its run's; a NAP's or LCP's: the 12C first; else the 72C first). */
  function loopCab(p, R, LA, kind) {
    if (LA && LA.has(p.id)) return LA.get(p.id);
    if (Array.isArray(p.loopF) && LA && LA.fib && LA.fib.list.has(p.id)) return LA.fib.list.get(p.id)[0].cab; // ((beta 7.70) an As-Built's, on the cable the As-Plan's plan put it on
    const cabs = new Set((R ? R.spans : []).filter((s) => s.ia === p.id || s.ib === p.id).map((s) => s.cable).filter(Boolean));
    const keys = Object.keys(CAB), f8 = keys.filter(isFig8), ug = keys.filter(isUG), li = keys.filter(isLight);
    const pref = /NAP|LCP/.test(kind || loopOwnOf(p)) ? [...li, ...f8, ...ug] : [...f8.slice().reverse(), ...li, ...ug.slice().reverse()]; // (v2.42.24: by family)
    return pref.find((k) => cabs.has(k)) || [...cabs][0] || '';
  }
  /** v2.42.18: a loop's length: the record's choice, else a box's 20 m, else the cable's. */
  const loopLenAt = (p, R, LA, kind) => { const b = p.boq || {}; if (+b.mloopM > 0) return +b.mloopM; if (UG_BOXES.has(elemOf(p))) return BOX_LOOP_M; return cabLoopLen(loopCab(p, R, LA, kind)); };
  /** v2.42.20: the loops of each fiber (As-Plan and As-Built): at a closure on its way, one for every fiber there (one closure, a
      loop each); at a handhole, manhole or service box, one each; at a site, ODF or ODC where it starts or ends; the surveyor's loop on
      a pole, one loop on one cable (v2.42.25: its largest figure 8, else its light cable; before, one for every fiber there); a NAP's, LCP's, dummy NAP's or riser's one loop on one fiber (the 12C first for a NAP or LCP,
      the 72C for a riser); and in an As-Plan the loops the app adds along each fiber from its start (by family: a figure 8 every 250–300 m, the light
      cable every 450–500 m, from its last loop). An existing fiber has none. Returns null with no new fiber, else { list: Map id -> [{ n, cab, len, why }],
      autoCab: Map id -> cable, n, nAuto }. */
  function fiberLoops(pts, R) {
    if (isAcc() || !R || !R.fib || !R.fib.planned.length) return null;
    const by = new Map(pts.map((p) => [p.id, p])), OWN = loopOwnMap(pts, R), list = new Map(), autoCab = new Map(); let n = 0, nAuto = 0;
    const put = (id, e) => { (list.get(id) || list.set(id, []).get(id)).push(e); n++; if (e.why === 'auto') { nAuto++; const p0 = by.get(id); if (!autoCab.has(id) && !(p0 && (p0.mloop || loopYes(p0.boq)))) autoCab.set(id, e.cab); } }; // (v2.42.25: a pole the surveyor marked is not one the app added, even where another cable's spacing adds its loop there)
    const lenAt = (p, cab) => { const b = p.boq || {}; if (+b.mloopM > 0) return +b.mloopM; if (UG_BOXES.has(elemOf(p))) return BOX_LOOP_M; return cabLoopLen(cab); };
    const F = R.fib.planned, one = new Map(); // the fiber with the one loop of a NAP, LCP, dummy NAP or riser
    const PREF = ((K) => [...K.filter(isFig8).reverse(), ...K.filter(isLight), ...K.filter(isUG).reverse()])(Object.keys(CAB)), rk = (k) => { const i = PREF.indexOf(k); return i < 0 ? 99 : i; };
    const kept = new Map(); pts.forEach((p) => { if (!Array.isArray(p.loopF)) return; const L = F.filter((f) => p.loopF.includes(String(f.fid)) && f.path.includes(p.id)); if (L.length) kept.set(p.id, new Set(L)); }); // ((beta 7.70) an As-Built started from an As-Plan: the cables with a loop there on its plan (asbAuto); none of them there any more: as any surveyor's loop
    const onIt = (id, f) => (kept.has(id) ? kept.get(id).has(f) : surv.get(id) === f);
    const surv = new Map(); F.forEach((f) => f.path.forEach((id) => { const cur = surv.get(id); if (!cur || rk(f.cab) < rk(cur.cab) || (rk(f.cab) === rk(cur.cab) && f.n < cur.n)) surv.set(id, f); })); // v2.42.25: the surveyor's loop on a pole is one loop: on its largest figure 8, else its light cable (the lowest RUN); the others keep their own spacing
    F.forEach((f) => f.path.forEach((id) => { const k = OWN.get(id); if (!k || k === 'closure' || k === 'entrance') return; const ok = k === 'riser' ? isFig8 : isLight, cur = one.get(id); if (!cur || (ok(f.cab) && !ok(cur.cab))) one.set(id, f); })); // (v2.42.24: a riser's on a figure 8, the others' on the light cable)
    const isPole = (id) => { const p = by.get(id); return !!p && elemOf(p) === 'Pole'; }, isGT = (id) => markKey(by.get(id)) === 'GT';
    for (const f of F) {
      const P = f.path.filter((id) => by.has(id)); if (P.length < 2) continue;
      const d = [0]; for (let i = 1; i < P.length; i++) d.push(d[i - 1] + haversine(by.get(P[i - 1]), by.get(P[i])));
      const has = new Set();
      P.forEach((id, i) => {
        const p = by.get(id), el = elemOf(p), k = OWN.get(id); let why = '';
        if (UG_BOXES.has(el)) why = 'box';
        else if (k === 'closure') why = 'closure';
        else if (ENTRANCE_ELS.includes(el)) why = i === 0 || i === P.length - 1 ? 'entrance' : '';
        else if (el === 'Pole' && (p.mloop || loopYes(p.boq)) && onIt(id, f)) why = 'surveyor'; // (v2.42.25: on one cable)
        else if (k && one.get(id) === f) why = k;
        if (why) { has.add(i); put(id, { n: f.n, cab: f.cab, len: lenAt(p, f.cab), why }); }
      });
      const span = loopEvery(f.cab); if (!span || svPurpose() !== 'As-plan') continue;
      const [lo, hi] = span; let li = 0;
      for (let last = 1; last < P.length; last++) {
        for (let guard = 0; guard < 1000; guard++) {
          const over = d[last] - d[li]; if (over <= hi) break;
          if (over <= hi + LOOP_TOL + 0.5 && (has.has(last) || last < P.length - 1)) break; // a loop at most LOOP_TOL past the limit counts
          const upto = has.has(last) ? last - 1 : last; let pick = -1, best = null;
          for (let j = li + 1; j <= upto; j++) { const x = d[j] - d[li]; if (x < lo || x > hi || !isPole(P[j])) continue; const kk = [isGT(P[j]) ? 1 : 0, x]; if (!best || kk[0] > best[0] || (kk[0] === best[0] && kk[1] > best[1])) { best = kk; pick = j; } }
          if (pick < 0) for (let j = upto; j > li; j--) if (isPole(P[j]) && d[j] - d[li] <= hi) { pick = j; break; }
          if (pick < 0) for (let j = li + 1; j <= upto; j++) if (isPole(P[j])) { pick = j; break; }
          if (pick < 0) break;
          has.add(pick); put(P[pick], { n: f.n, cab: f.cab, len: lenAt(by.get(P[pick]), f.cab), why: 'auto' }); li = pick;
        }
        if (has.has(last)) li = last;
      }
    }
    return { list, autoCab, n, nAuto };
  }
  /** The loops the app adds (Map id -> cable). v2.42.20: with fibers, each fiber's (a span on no fiber as before); out.fib: every
      loop of each fiber (fiberLoops). */
  function autoLoops(pts, R) {
    const FL = fiberLoops(pts, R); if (!FL) return autoLoopsLegacy(pts, R);
    const rest = R.spans.filter((s) => !(s.fibers && s.fibers.length)), out = rest.length ? autoLoopsLegacy(pts, { ...R, spans: rest }) : new Map();
    for (const id of FL.list.keys()) out.delete(id);
    for (const [id, c] of FL.autoCab) out.set(id, c);
    out.fib = FL; return out;
  }
  const nAutoOf = (LA) => (LA.fib ? LA.fib.nAuto + [...LA.keys()].filter((id) => !LA.fib.list.has(id)).length : LA.size);
  /* (stage 36, item 135) Automatic grounding (Plan style › Pole details and span lengths › Automatic grounding, On by default; the owner: "can you add
     automatic grounding be set on or off? and user may change it under plan style? default should be "ON". Light cables grounding is Off by default
     and the rest is every 250-300 meters for AE fibers"). In an As-Plan (as the loops the app adds: an As-Built records what was built), along each
     new aerial cable (figure 8 and conventional AE; the light cable only with Light cables: grounding On; none along an underground cable or an
     existing one), from its start: C.along.gnd (core.js), 250 to 300 m apart, measured pole to pole as the loops' spacing is (the spans as measured).
     A pole grounded by hand (Grounding in its record) counts and stays; one marked No grounding gets none (the spacing takes another pole); in its
     stretch a pole with a maintenance loop first (v2.37 grounded every pole with a loop), then the farthest; a concrete entrance post is not a pole.
     Before, every pole with a loop was grounded besides the ones marked: the owner's rule replaces it. Off: the poles marked Grounding only.
     (stage 37, decision 3; the owner: "it can if the distance requires") A cable that starts on another one (a branch at a pole, the cable on from a
     closure) is measured from the last grounding before that pole on the other one, not from its pole as if grounded (C.along.gnd); the spans on no
     RUN each stretch from its end nearer the site or ODF along the route (before: only a stretch that ends at one), so a branch starts at its pole.
     Returns Map id -> cable of the poles the app grounds (not the ones marked), .over: the stretches still longer than 300 m (a span longer, no pole). */
  const GND_M = (C.along && C.along.GND_M) || [250, 300];
  const gndOwn = () => !isAcc() && (svPurpose() === 'As-plan' || (svPurpose() === 'As-built' && !!(pmeta().fromPlan || {}).gnd)); // (an As-Built, a PAT or a cleanup: grounding as before stage 36, at every pole with a loop or marked for it; ((beta 7.70) an As-Built that took its As-Plan's groundings (asbAuto): those marked, as on the As-Plan's plan)
  const gndRule = (G) => { G = G || plStyle().gnd; return G.auto ? `aerial cables every ${GND_M[0]}–${GND_M[1]} m${G.light ? ', light cables too' : ' (not the light cable)'}` : 'off'; };
  function gndAuto(pts, R, LA) {
    const out = new Map(); out.over = [];
    const G = plStyle().gnd; if (!G.auto || isAcc() || svPurpose() !== 'As-plan' || !R || !R.spans || !R.spans.length || !C.along) return out;
    const on = (k) => !!CAB[k] && CAB[k].method === 'AE' && (!isLight(k) || G.light), by = new Map(pts.map((p) => [p.id, p])), runs = [];
    if (R.fib && R.fib.planned) R.fib.planned.forEach((f) => { if (!f.ex && on(f.cab)) runs.push({ ids: f.path.filter((id) => by.has(id)), cab: f.cab, n: f.n }); });
    const rest = R.spans.filter((s) => !(s.fibers && s.fibers.length) && on(s.cable)); // (a span on no RUN: its cable's stretch, as the loops)
    const home = (id) => ['Site', 'ODF'].includes(elemOf(by.get(id) || {})); // (a stretch that ends at a site or an ODF: from there)
    let hd = null; if (rest.length) { hd = new Map(); const adj = new Map(); R.spans.forEach((s) => [[s.ia, s.ib], [s.ib, s.ia]].forEach(([a, b]) => (adj.get(a) || adj.set(a, []).get(a)).push([b, +s.len || 0]))); // ((stage 37, decision 3) how far each point is from a site or ODF along the route)
      const Q = [...adj.keys()].filter(home); Q.forEach((id) => hd.set(id, 0)); for (let it = 0, ch = true; ch && it < by.size + 2; it++) { ch = false; for (const [a, L0] of adj) { const da = hd.get(a); if (da == null) continue; for (const [b, l] of L0) if (!(hd.get(b) <= da + l)) { hd.set(b, da + l); ch = true; } } } }
    const far = (id) => (hd && hd.has(id) ? hd.get(id) : Infinity);
    if (rest.length) C.routeChains(rest).forEach((ch) => { const ids = ch.pts.map((p) => p.id).filter((id) => by.has(id)); if (ids.length > 1 && ((home(ids[ids.length - 1]) && !home(ids[0])) || (!home(ids[0]) && far(ids[ids.length - 1]) < far(ids[0])))) ids.reverse(); runs.push({ ids, cab: ch.cable }); }); // (from its end nearer the site: a branch from its pole)
    const rk = (k) => (isLight(k) ? 1000 : 0) - ((CAB[k] || {}).cores || 0); runs.sort((a, b) => rk(a.cab) - rk(b.cab) || (a.n || 0) - (b.n || 0)); // (the figure 8s first, the largest first; then the light cable)
    runs.forEach((r) => { r.d = [0]; for (let i = 1; i < r.ids.length; i++) r.d.push(r.d[i - 1] + haversine(by.get(r.ids[i - 1]), by.get(r.ids[i]))); });
    const L = LA || autoLoops(pts, R), LM = loopManSet(pts, R), b0 = (id) => (by.get(id) || {}).boq || {};
    const A = C.along.gnd(runs, { lo: GND_M[0], hi: GND_M[1], ok: (id) => { const p = by.get(id); return !!p && elemOf(p) === 'Pole' && !postOf(p) && b0(id).ground !== 'No'; },
      has: (id) => groundYes(b0(id)), pref: (id) => LM.has(id) || L.has(id) || !!(L.fib && L.fib.list.has(id)) });
    A.at.forEach((ri, id) => out.set(id, runs[ri].cab)); out.over = A.over.map((x) => ({ ...x, cab: runs[x.run].cab, n: runs[x.run].n }));
    return out;
  }
  function autoLoopsLegacy(pts, R) {
    const out = new Map();
    if (isAcc() || svPurpose() !== 'As-plan' || !R || !R.spans.length) return out;
    const by = new Map(pts.map((p) => [p.id, p])), man = loopManSet(pts, R), has = (id) => man.has(id) || out.has(id); // v2.42.18: + every NAP, LCP, pin and entrance
    const isPole = (id) => { const p = by.get(id); return !!p && elemOf(p) === 'Pole'; }, isGT = (id) => markKey(by.get(id)) === 'GT';
    // how far each point is from the homing along the route (a site or an ODF; else the first span's first end), as the route check
    const all = new Map(); R.spans.forEach((s) => { [[s.ia, s.ib], [s.ib, s.ia]].forEach(([a, b]) => (all.get(a) || all.set(a, []).get(a)).push([b, s.len])); });
    const hd = new Map(), q0 = pts.filter((p) => ['Site', 'ODF'].includes(elemOf(p)) && all.has(p.id)).map((p) => p.id);
    if (!q0.length) q0.push(R.spans[0].ia);
    q0.forEach((id) => hd.set(id, 0));
    for (let it = 0, ch = true; ch && it < pts.length + 2; it++) { ch = false; for (const [a, L] of all) { const da = hd.get(a); if (da == null) continue; for (const [b, l] of L) if (!(hd.get(b) <= da + l)) { hd.set(b, da + l); ch = true; } } }
    for (const cab of [...new Set(R.spans.map((s) => s.cable))].filter((k) => loopEvery(k))) { const [lo, hi] = loopEvery(cab);
      const adj = new Map(); R.spans.forEach((s) => { if (s.cable !== cab) return; [[s.ia, s.ib], [s.ib, s.ia]].forEach(([a, b]) => (adj.get(a) || adj.set(a, []).get(a)).push([b, s.len])); });
      const seen = new Set(), path = [];
      const visit = (id, d) => { // down the cable from its start; a branch keeps the loops of the way it shares
        seen.add(id); path.push({ id, d });
        for (let guard = 0; guard < 1000; guard++) {
          const last = path.length - 1; let li = 0; for (let i = last - 1; i > 0; i--) if (has(path[i].id)) { li = i; break; } // the loop before this point
          const base = path[li].d, over = path[last].d - base; if (over <= hi) break;
          // v2.42.18: a loop at most LOOP_TOL past the limit counts (none added before it); short of one, wait for it unless the cable ends here
          if (over <= hi + LOOP_TOL + 0.5 && (has(path[last].id) || (adj.get(id) || []).some(([nb]) => !seen.has(nb)))) break;
          const upto = has(path[last].id) ? last - 1 : last; // this point is a loop (the surveyor's): one is needed before it
          let pick = -1, best = null;
          for (let j = li + 1; j <= upto; j++) { const x = path[j].d - base; if (x < lo || x > hi || !isPole(path[j].id)) continue; const k = [isGT(path[j].id) ? 1 : 0, x]; if (!best || k[0] > best[0] || (k[0] === best[0] && k[1] > best[1])) { best = k; pick = j; } }
          if (pick < 0) for (let j = upto; j > li; j--) if (isPole(path[j].id) && path[j].d - base <= hi) { pick = j; break; } // the last pole before the limit
          if (pick < 0) for (let j = li + 1; j <= upto; j++) if (isPole(path[j].id)) { pick = j; break; } // a span longer than the limit: the next pole
          if (pick < 0) break;
          out.set(path[pick].id, cab);
        }
        for (const [nb, l] of adj.get(id) || []) if (!seen.has(nb)) visit(nb, d + l);
        path.pop();
      };
      for (;;) { const rest = [...adj.keys()].filter((id) => !seen.has(id)); if (!rest.length) break; rest.sort((a, b) => (hd.get(a) ?? 1e12) - (hd.get(b) ?? 1e12)); visit(rest[0], 0); }
    }
    return out;
  }
  /** v2.42.16: every loop of the plan: the surveyor's and the app's. Returns { auto: Map id -> cable, has: id -> bool, n, nAuto }. */
  function loopPlan(pts, R) {
    const auto = autoLoops(pts, R), OWN = loopOwnMap(pts, R), man = loopManSet(pts, R, OWN);
    const on = new Set((R ? R.spans : []).flatMap((sp) => [sp.ia, sp.ib])), open = svPurpose() === 'As-built' && !isAcc() ? pts.filter((p) => on.has(p.id) && elemOf(p) === 'Pole' && !(p.boq && p.boq.mloop) && !OWN.has(p.id)).length : 0; // (v2.42.17: a pole with its own loop is not asked)
    const nBox = pts.filter((p) => on.has(p.id) && UG_BOXES.has(elemOf(p))).length; // (each has its own loop)
    if (auto.fib) { const F = auto.fib, oM = [...man].filter((id) => !F.list.has(id)).length, oA = [...auto.keys()].filter((id) => !F.list.has(id)).length; return { auto, has: (id) => man.has(id) || auto.has(id) || F.list.has(id), n: F.n + oM + oA, nAuto: F.nAuto + oA, nMan: F.n - F.nAuto + oM, open, nBox }; } // v2.42.20: each fiber's loops
    return { auto, has: (id) => man.has(id) || auto.has(id), n: man.size + auto.size, nAuto: auto.size, nMan: man.size, open, nBox }; // open: As-Built poles not answered
  }
  const loopRule = '72C aerial every 250–300 m (a Globe pole first), 12C aerial every 450–500 m, none where the next loop is at most 100 m past the limit';
  function updateRouteBar(R) {
    $('rbTitle').textContent = `Route · ${R.spans.length} span${R.spans.length === 1 ? '' : 's'} · ${fmtLen(R.total)}${R.cableTotal > R.total + 0.05 ? ` · cable ${fmtLen(R.cableTotal)}` : ''}`;
    const byCab = {}; R.spans.forEach((s) => (s.runs || [s.cable]).forEach((k) => { byCab[k] = (byCab[k] || 0) + s.len; })); // v2.42.18: each run
    const LP = loopPlan(projPoints(), R); // v2.42.16: the loops, the surveyor's and the app's
    $('rbStats').textContent = `${R.long} longer than ${pol().maxSpan || 200} m · ${R.angle} angle · ${R.junction} junction · ${R.off} not linked · ${Object.entries(byCab).map(([k, m]) => `${CAB[k] ? CAB[k].short : 'not set'} ${fmtLen(m)}`).join(' · ')}${LP.n ? ` · MLoop ${LP.nMan}${LP.nAuto ? ` + ${LP.nAuto} added by the app` : ''}` : ''}${LP.open ? ` · MLoop not answered: ${LP.open}` : ''}${LP.nBox ? ` · HH/MH/SB loops ${LP.nBox} × ${BOX_LOOP_M} m` : ''}`;
    let A = routeAdvice(R); const CN = fibAdd == null ? cloNeed() : (cloMemo && cloMemo.N) || { on: false, add: [], gone: [] }; // ((beta 7.59) Automatic closures: its line first (what the plan needs, its button); the recommendations only with it Off)
    if (CN.on) A = A.filter((a) => a.kind !== 'closure' && a.kind !== 'dnap');
    const lead = CN.on && (CN.add.length || CN.gone.length) ? `<div class="rb-clo"><span>⚠ ${hEsc(cloText(CN))}</span>${CN.add.length ? `<button class="btn sm primary" type="button" data-clo="need" id="rbCloNeed">${hEsc(cloBtnLabel(CN))}</button>` : ''}${CN.gone.length ? `<button class="btn sm" type="button" data-clo="gone">Remove ${CN.gone.length === 1 ? 'it' : 'them'}</button>` : ''}</div>` : '';
    $('rbAdviceBox').hidden = !A.length && !lead; $('rbAdviceSum').textContent = `Route check (${A.length + (lead ? 1 : 0)})`; $('rbAdvice').innerHTML = lead + A.map((a) => `<div>⚠ ${hEsc(a.text)}</div>`).join(''); // v2.37 (v2.42.22: closed until tapped)
    const sel = routeSel && points.find((p) => p.id === routeSel);
    $('rbHint').textContent = fibAdd != null ? fibHint() : !rtPairs ? `Each cable: Continue goes on with it, its type, Details (its ends, side, Reverse), Delete (with its spans no other cable uses). ${sel ? `Here: ${sel.poleId}'s spans. ` : ''}More: the route check, linking two poles without a cable, clearing all.` : sel ? `${sel.poleId} selected. Tap the next pole to link it (tap a linked pole to unlink), or tap ${sel.poleId} again to stop.`
      : 'Tap a pole, then the next pole to link them (no cable). Tap a linked pair again to unlink. Tap a pole to see its spans and their cables.'; // (v2.42.21: linking by pairs is a choice in Route tools)
    { // v2.42.19: the selected pole's spans: tap one for its runs (Run 2, Run 3…), at any zoom (v2.42.20: its fibers)
      const box = $('rbSpans'), at = sel && !spanSel && fibAdd == null ? R.spans.filter((s) => s.ia === sel.id || s.ib === sel.id) : [];
      box.hidden = !at.length; box.innerHTML = '';
      if (at.length) {
        const h = document.createElement('span'); h.className = 'lbl'; h.textContent = `SPANS AT ${String(sel.poleId || '').toUpperCase()} · TAP ONE FOR ITS ${R.fib && R.fib.list.length ? 'CABLES' : 'RUNS'}`; box.appendChild(h);
        at.forEach((s) => { const o = s.ia === sel.id ? s.b : s.a, n = (s.runs || []).length, b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm'; b.dataset.a = s.ia; b.dataset.b = s.ib;
          const u = ugSpanOf(s.ia, s.ib), um = u ? (u.m === 'hdd' ? 'HDD' : UG_METHODS.find(([k]) => k === u.m)[1]) : ''; if (u) b.classList.add('ug'); // (beta 6.7: a UG span's way: its own, or as its RUN)
          b.textContent = `→ ${o.poleId || '(no ID)'} · ${fmtLen(s.len)} · ${s.lanes && s.lanes.length ? s.lanes.slice().sort((x, y) => x.n - y.n).map(fibTag).join(' ') : `${CAB[s.cable] ? CAB[s.cable].short : 'cable not set'}${n > 1 ? ` · ${n} runs` : ''}`}${u ? ` · ${u.own ? `${um} (this span)` : `as the RUN (${um})`}` : ''}${alNorm(s.al) ? ` · allowance ${alSay(alNorm(s.al))} (this span)` : ''}`; box.appendChild(b); }); // ((beta 7.16, Span allowance) its own)
      }
    }
    $('rbUndo').disabled = !routeUndo.length;
    renderFibers(R); // v2.42.20
    renderSpanPanel(R); // v2.42.18
    renderRtBar(R); // v2.42.21
  }
  /* v2.42.20: the fibers in Route. A row of chips (All, F1, F2…, + Fiber), the selected fiber's card (its ends, cable, side, new or
     existing, + Add points, Reverse, Delete), and over a selected closure pole the fibers there. + Add points: each tap adds the next
     point; a point further along the spans brings in the points between (the shortest way), so a fiber can follow another one's poles
     while that one keeps its own way; a point with no span to it gets a new span (an existing cable: none, it is drawn only). */
  const fibName = (id) => (points.find((p) => p.id === id) || {}).poleId || '(no ID)';
  function fibHint() {
    const f = fibers().find((x) => x.n === fibAdd);
    return !f || !f.path.length ? `RUN ${fibAdd}: tap its first point (the ODF, site, or the pole of the closure it starts from), or drag along the poles.`
      : `RUN ${f.n} (now ending at ${fibName(f.path[f.path.length - 1])}): tap the next point along its way, or drag along the poles. A point further along the spans brings in the points between. ✓ Finish when it ends; ✕ Cancel takes back what you changed.`;
  }
  function renderFibers(R) {
    const box = $('rbFibers'), card = $('rbFib'), all = fibers().sort((a, b) => a.n - b.n), info = new Map((R.fib ? R.fib.list : []).map((f) => [f.n, f])), by = R.fib ? R.fib.by : new Map(routePts().map((p) => [p.id, p]));
    if (fibSel != null && !all.some((f) => f.n === fibSel)) fibSel = null;
    if (fibAdd != null && !all.some((f) => f.n === fibAdd)) fibAdd = null;
    const sel = routeSel && fibAdd == null ? by.get(routeSel) : null, cabS = (k) => (CAB[k] ? CAB[k].short.replace(/^(AE |Fig-8 |Light )/, '') : 'not set');
    let head = '';
    if (sel) { const e = fibEnd({ path: [sel.id] }, 'from', by), here = all.filter((f) => f.path.includes(sel.id));
      if (e.kind === 'Closure') head = `<div class="clo">Closure ${hEsc(e.ref)} at ${hEsc(sel.poleId || '')}${here.length ? `: ${here.map((f) => { const i = f.path.indexOf(sel.id), sd = fibSide(f, all, by); return `RUN ${f.n} ${i === 0 ? `starts${sd ? ` (${sd})` : ''}` : i === f.path.length - 1 ? 'ends' : 'passes'}`; }).join(' · ')}` : ': no cable yet'}</div>`; }
    const busy = fibAdd != null, LG = looseGroups(R), cabSel = (f) => `<select data-cc="type" data-n="${f.n}" aria-label="Cable type of RUN ${f.n}">${!f.ex && !CAB[f.cab] ? '<option value="" selected disabled>Cable not set</option>' : ''}${CAB_GROUPS.map(([g, t]) => `<optgroup label="${hEsc(t)}">${cabEnt(f.cab).filter(([, c]) => c.fam === g).map(([k, c]) => `<option value="${k}"${!f.ex && k === f.cab ? ' selected' : ''}>${hEsc(c.label)}</option>`).join('')}</optgroup>`).join('')}<optgroup label="Existing cable (drawn only)">${[...new Set([...EX_SIZES, ...(f.ex ? [exCores(f)] : [])])].sort((x, y) => x - y).map((c) => `<option value="ex:${c}"${f.ex && exCores(f) === c ? ' selected' : ''}>Existing ${c}C</option>`).join('')}</optgroup></select>`;
    box.innerHTML = head + `<div class="cl-head"><span class="lbl">CABLES · ${all.length}</span>${busy ? '' : `<button class="btn sm primary" type="button" data-cc="new">＋ New cable${sel ? ` from ${hEsc(sel.poleId || '')}` : ''}</button>`}</div>` // v2.42.24: one list of cables
      + (all.length || LG.length ? '' : '<p class="rb-hint">No cable yet.</p>') // ((stage 36, item 128) the words the buttons say, not again)
      + all.map((f) => { const fi = info.get(f.n) || { len: 0 }, a0 = f.path.length ? fibName(f.path[0]) : '', z0 = f.path.length > 1 ? fibName(f.path[f.path.length - 1]) : '';
        return `<div class="ccard${fibAdd === f.n ? ' on' : ''}${fibSel === f.n ? ' sel' : ''}" data-n="${f.n}"><div class="cc-t" data-ccp="${f.n}" title="Pick it"><i class="${f.ex ? 'ex' : ''}" style="background:${fibColor(f)};color:${fibColor(f)}"></i><b>RUN ${f.n}</b><span>${hEsc(fibCabName(f))}${!f.ex && isUG(f.cab) ? ` · ${hEsc(UG_METHODS.find(([k]) => k === ugOf(f).m)[1])}` : ''}</span></div>`
          + `<div class="cc-m">${fmtLen(fi.len || 0)} · ${a0 ? `${hEsc(a0)} → ${hEsc(z0 || '…')}` : 'no points yet'}${fibAdd === f.n ? ' · <b>in the bar</b>' : ''}</div>`
          + `<div class="cc-a">${busy ? '' : `<button class="btn sm primary" type="button" data-cc="cont" data-n="${f.n}">Continue</button>${cabSel(f)}`}<button class="btn sm" type="button" data-cc="det" data-n="${f.n}" aria-pressed="${fibSel === f.n}">Details</button>${busy ? '' : `<button class="btn sm danger" type="button" data-cc="del" data-n="${f.n}">${rtDelArm === f.n ? 'Tap again to delete' : 'Delete'}</button>`}</div></div>`; }).join('')
      + (busy ? '' : LG.map((g) => `<div class="lcard" data-lk="${hEsc(g.cab)}"><div class="cc-t" data-lpk="${hEsc(g.cab)}" title="Pick it"><i class="loose" style="color:${(CAB[g.cab] || {}).css || '#868e96'}"></i><b>${hEsc(cabSay(g.cab))}</b><span>not a cable yet</span></div><div class="cc-m">${g.spans.length} span${g.spans.length === 1 ? '' : 's'} · ${fmtLen(g.len)}</div><div class="cc-a"><button class="btn sm primary" type="button" data-lmk="${hEsc(g.cab)}">Make cable</button><button class="btn sm danger" type="button" data-ldel="${hEsc(g.cab)}">${rtDelArm === `L:${g.cab}` ? 'Tap again to delete' : 'Delete'}</button></div></div>`).join('') + gapRows(rtGaps(R))); // (stage 36, item 128) the spans on no RUN, by their cable; the gaps
    if (!busy && !drwEd) box.insertAdjacentHTML('beforeend', xcListHtml()); // (stage 11, existing cable) the existing cables drawn along the road, ＋ Existing
    box.hidden = false;
    const f = fibSel != null ? all.find((x) => x.n === fibSel) : null;
    if (!f) { card.hidden = true; card.innerHTML = ''; return; }
    const fi = info.get(f.n) || { ...f, len: 0, spans: 0 }, sd = fibSide(f, all, by), adding = fibAdd === f.n;
    const endTxt = (w) => { if (!f.path.length) return '—'; const e = fibEnd(f, w, by); return e.kind === 'Pole' ? `${hEsc(e.ref)} (a plain pole)` : `${hEsc(e.kind)} ${hEsc(e.ref)}${e.at && e.at !== e.ref ? ` at ${hEsc(e.at)}` : ''}`; };
    const stSel = (w) => { const v = (w === 'to' ? f.toSt : f.fromSt) || '', e = f.path.length ? fibEnd({ ...f, fromSt: '', toSt: '' }, w, by) : { state: 'New' };
      return `<select data-fa="${w}St" aria-label="${w === 'to' ? 'End' : 'Start'}: new or existing"><option value=""${v ? '' : ' selected'}>${hEsc(e.state || 'New')} (record)</option><option value="New"${v === 'New' ? ' selected' : ''}>New</option><option value="Existing"${v === 'Existing' ? ' selected' : ''}>Existing</option></select>`; };
    const shares = [...info.values()].filter((g) => g.n !== f.n && !g.ex).map((g) => { let m = 0, k = 0; for (let i = 1; i < f.path.length; i++) { const h = R.fib && R.fib.hops.get(spanKey(f.path[i - 1], f.path[i])); if (h && h.fs.some((x) => x.n === g.n)) { k++; m += h.s ? h.s.len : 0; } } return k ? `${k} span${k === 1 ? '' : 's'} (${fmtLen(m)}) with RUN ${g.n}` : ''; }).filter(Boolean);
    const cabOpts = cabEnt(f.cab).map(([k, c]) => `<option value="${k}"${k === f.cab ? ' selected' : ''}>${hEsc(c.short)}</option>`).join(''); // (short: three selects fit a phone)
    card.innerHTML = `<div class="rf-head"><b><i class="${f.ex ? 'ex' : ''}" style="background:${fibColor(f)};color:${fibColor(f)}"></i>RUN ${f.n}${sd ? ` · ${sd}` : ''}${f.ex ? ` · existing ${exCores(f)}C` : ''}</b><span>${fi.spans || 0} span${fi.spans === 1 ? '' : 's'} · ${fmtLen(fi.len || 0)}</span><button class="btn sm" type="button" data-fa="close" aria-label="Close the details">✕</button></div>`
      + `<div class="rf-ends"><span>From <b>${endTxt('from')}</b></span>${stSel('from')}<span>To <b>${endTxt('to')}</b></span>${stSel('to')}</div>`
      + (shares.length ? `<p class="rb-hint">Shares ${shares.join('; ')}</p>` : '') + (f.ex ? '<p class="rb-hint">An existing cable: drawn on the plan (dashed), not in the BOQ, the cable lengths, the loops or the hardware.</p>' : '')
      + `<div class="rf-row"><select data-fa="cab" aria-label="Cable of RUN ${f.n}">${cabOpts}</select><select data-fa="side" aria-label="Side of RUN ${f.n} (auto: as on the plan)" title="Auto: as on the plan (the leg ending furthest east is right)"><option value="auto"${!f.side || f.side === 'auto' ? ' selected' : ''}>Side: auto</option><option value="right"${f.side === 'right' ? ' selected' : ''}>Right</option><option value="left"${f.side === 'left' ? ' selected' : ''}>Left</option><option value="none"${f.side === 'none' ? ' selected' : ''}>No side</option></select>`
      + `<select data-fa="ex" aria-label="New or existing cable"><option value="0"${f.ex ? '' : ' selected'}>New</option><option value="1"${f.ex ? ' selected' : ''}>Existing (drawn only)</option></select>${f.ex ? `<select data-fa="cores" aria-label="Size of the existing cable">${[...new Set([...EX_SIZES, exCores(f)])].sort((a, b) => a - b).map((c) => `<option value="${c}"${c === exCores(f) ? ' selected' : ''}>${c}C</option>`).join('')}</select>` : ''}</div>`
      + (!f.ex && isUG(f.cab) ? (() => { const own = f.path.slice(1).map((b, i) => [f.path[i], b]).filter(([a, b]) => { const x = ugSpanOf(a, b, all); return x && x.own && x.n === f.n; }); return own.length ? `<p class="rb-hint">${own.length} span${own.length > 1 ? 's' : ''} laid otherwise (set on the span): ${own.map(([a, b]) => `${hEsc(fibName(a))} → ${hEsc(fibName(b))}`).join(', ')}.</p>` : ''; })() : '') // beta 6.7
      + (!f.ex && isUG(f.cab) ? (() => { const u = ugOf(f), d = ugDefM(f.cab); return `<div class="rf-row"><select data-fa="ugm" aria-label="How RUN ${f.n} is laid">${UG_METHODS.map(([k, , l]) => `<option value="${k}"${u.m === k ? ' selected' : ''}>${hEsc(l)}${k === d ? ' (default)' : ''}</option>`).join('')}</select><select data-fa="cd" aria-label="Conduit of RUN ${f.n}">${[1, 2].flatMap((r) => UG_CDS.map((c) => `<option value="${r}x${c}"${u.cr === r && u.cd === c ? ' selected' : ''}>${r} run${r > 1 ? 's' : ''} · ${c} mm</option>`)).join('')}</select></div>`; })() : '') // beta 6.7
      + `<div class="rf-btns"><button class="btn sm${adding ? '' : ' primary'}" type="button" data-fa="add">${adding ? '✓ Finish' : 'Continue'}</button><button class="btn sm" type="button" data-fa="rev"${f.path.length > 1 ? '' : ' disabled'}>Reverse</button></div>`; // (v2.42.24: Delete in the list, with its spans)
    card.hidden = false;
  }
  /** v2.42.20: the shortest way along the spans (an existing cable: also along the existing cables) from a to b, not through the
      fiber's own points; null when there is none or it goes a long way round (then the tap makes a new span). */
  function fibWay(a, b, avoid, ex) {
    const by = new Map(routePts().map((p) => [p.id, p])), adj = new Map(), addE = (x, y) => { if (!by.has(x) || !by.has(y)) return; (adj.get(x) || adj.set(x, []).get(x)).push(y); (adj.get(y) || adj.set(y, []).get(y)).push(x); };
    links().forEach(([x, y]) => addE(x, y));
    if (ex) fibers().filter((g) => g.ex).forEach((g) => g.path.forEach((id, i) => { if (i) addE(g.path[i - 1], id); }));
    if (!by.has(a) || !by.has(b)) return null;
    const D = new Map([[a, 0]]), prev = new Map(), done = new Set();
    for (;;) {
      let u = null; for (const [k, v] of D) if (!done.has(k) && (u === null || v < D.get(u))) u = k;
      if (u === null) return null; if (u === b) break; done.add(u);
      for (const v of adj.get(u) || []) { if (v !== b && avoid.has(v)) continue; const d = D.get(u) + haversine(by.get(u), by.get(v)); if (!D.has(v) || d < D.get(v)) { D.set(v, d); prev.set(v, u); } }
    }
    const w = [b]; while (w[0] !== a) w.unshift(prev.get(w[0]));
    return D.get(b) <= haversine(by.get(a), by.get(b)) * 1.6 + 40 ? w : null;
  }
  function fiberTap(id) {
    const F = fibers(), f = F.find((x) => x.n === fibAdd); if (!f) { fibAdd = null; routeRefresh(); return; }
    if (!f.path.length) { routeUndo.push(routeSnap()); f.path = [id]; setRoute(null, F); const was = routeSel; routeSel = id; routeRefresh([was, id]); toast(`RUN ${f.n} starts at ${fibName(id)}: tap the next point along its way`, 3000); return; }
    const atS = fibAt === 'start' && f.path.length > 1, last = atS ? f.path[0] : f.path[f.path.length - 1]; // v2.42.21: going on from its start too
    if (id === last) { toast(`RUN ${f.n} ${atS ? 'starts' : 'ends'} at ${fibName(id)} now: tap the next point, or ✓ Finish`, 3000); return; }
    if (f.path.includes(id)) { toast(`${fibName(id)} is already on RUN ${f.n}: a cable passes a point once`, 3000); return; }
    const w = fibWay(last, id, new Set(f.path), f.ex), q = points.find((x) => x.id === id), line = !w && q ? snapSeq(last, [{ lat: q.lat, lon: q.lon }], 4).slice(1).filter((x) => !f.path.includes(x)) : null; // v2.42.21: no way along the spans: the points on the straight line between come in
    const add = w ? w.slice(1) : line && line[line.length - 1] === id ? line : [id]; let L2 = null;
    routeUndo.push(routeSnap());
    if (!w && !f.ex) L2 = linksFor([last, ...add], f.cab); // (v2.42.21: a span for each step)
    const hop = new Set(add.map((x, i) => spanKey(i ? add[i - 1] : last, x)));
    const sh = [...new Set(F.filter((g) => g !== f && g.path.some((x, i) => i && hop.has(spanKey(g.path[i - 1], x)))).map((g) => `RUN ${g.n}`))].join(', ');
    f.path = atS ? add.slice().reverse().concat(f.path) : f.path.concat(add); setRoute(L2, F); fibTouched = true;
    const was = routeSel; routeSel = id; routeRefresh([was, last, ...add]);
    toast(add.length > 1 ? `RUN ${f.n} ${w ? 'follows the spans' : 'takes the points on the way'}: + ${add.map(fibName).join(', ')}${sh ? ` (shared with ${sh})` : ''}` : w ? `+ ${fibName(id)}${sh ? ` (shared with ${sh})` : ''}` : f.ex ? `+ ${fibName(id)} (existing cable)` : `+ ${fibName(id)}: a new span`, 3200);
  }
  function newFiber() {
    const F = fibers(), n = F.reduce((m, f) => Math.max(m, f.n), 0) + 1, start = routeSel ? [routeSel] : [];
    const sp = nextSpec(); routeUndo.push(routeSnap()); F.push({ n, cab: sp.cab, side: 'auto', ex: sp.ex, ...(sp.ex ? { cores: sp.cores } : {}), path: start, fromSt: '', toSt: '' }); setRoute(null, F); // (v2.42.21: the next fiber's cable)
    rtActivate(n, 'end'); fibTouched = true; spanSel = null; routeRefresh(start);
    toast(start.length ? `Fiber ${n} starts at ${fibName(start[0])}: tap the next point along its way` : `Fiber ${n}: tap its first point`, 3500);
  }
  function setFiber(n, fn) { const F = fibers(), f = F.find((x) => x.n === n); if (!f) return; routeUndo.push(routeSnap()); const L2 = fn(f, F); setRoute(L2 || null, F); routeRefresh(); }
  $('rbFibers').addEventListener('click', (e) => { // v2.42.24: the list of cables
    { const t = e.target.closest('[data-ccp],[data-lpk],[data-lmk],[data-ldel],button[data-rt="join"]'); // (stage 36, item 128) a cable's name: picked (back to the bar); the spans on no RUN; a gap
      if (t && fibAdd == null) { const d = t.dataset;
        if (d.ccp) { const f = fibers().find((x) => x.n === +d.ccp); if (f) { rtPickSet({ n: f.n }); rtShowCable(f); } return; }
        if (d.lpk != null) { rtPickSet({ loose: d.lpk }); return; }
        if (d.lmk != null) { rtMakeCable(d.lmk); return; }
        if (d.rt === 'join') { rtJoinGap(d.a, d.p, d.b); return; }
        if (d.ldel != null) { const k = `L:${d.ldel}`; if (rtDelArm !== k) { rtDelArm = k; clearTimeout(rtDelT); rtDelT = setTimeout(() => { if (rtDelArm === k) { rtDelArm = null; if (routeMode) renderFibers(lastR || routeModel()); } }, 3500); renderFibers(lastR || routeModel()); return; }
          rtDelArm = null; rtLooseDel(d.ldel); return; } } }
    const b = e.target.closest('button[data-cc]'); if (!b) return; const v = b.dataset.cc, n = +b.dataset.n;
    if (v === 'new') { const from = routeSel && fibAdd == null ? routeSel : null; rtPenSet(); rtOpenSheet({ from }); return; }
    if (v === 'cont') { const f = fibers().find((x) => x.n === n); if (!f || fibAdd != null) return; rtTools = false; rtStart(n, 'end'); rtPenSet(); routeSel = null; routeRefresh(f.path.slice(-1));
      toast(`RUN ${n}: go on from ${f.path.length ? fibName(f.path[f.path.length - 1]) : 'its first point'} (drag from its end, or tap the next pole). ✓ Finish when done`, 3200); return; }
    if (v === 'det') { fibSel = fibSel === n ? null : n; spanSel = null; routeRefresh(); requestAnimationFrame(() => { const c = $('rbFib'); if (c && !c.hidden) c.scrollIntoView({ block: 'nearest' }); }); return; }
    if (v === 'del') { if (fibAdd != null) return;
      if (rtDelArm !== n) { rtDelArm = n; clearTimeout(rtDelT); rtDelT = setTimeout(() => { if (rtDelArm === n) { rtDelArm = null; if (routeMode) renderFibers(lastR || routeModel()); } }, 3500); renderFibers(lastR || routeModel()); return; }
      rtDelArm = null; deleteCable(n); }
  });
  $('rbFibers').addEventListener('change', (e) => { const t = e.target; if (t.dataset.cc !== 'type' || fibAdd != null) return; const n = +t.dataset.n, v = t.value; if (!v) return; if (/^ex:/.test(v)) rtSetCable({ ex: true, cores: +v.slice(3) || 12 }, n); else rtSetCable({ ex: false, cab: v }, n); });
  $('rbFib').addEventListener('change', (e) => {
    const t = e.target, k = t.dataset.fa; if (!k || fibSel == null) return;
    setFiber(fibSel, (f, F) => {
      if (k === 'cab') { if (ugDefM(t.value) !== ugDefM(f.cab)) delete f.ugm; f.cab = t.value; } else if (k === 'ugm') f.ugm = t.value; else if (k === 'cd') { const [r, c] = t.value.split('x'); f.cdr = +r === 1 ? 1 : 2; f.cd = c; } /* (beta 6.7) */ else if (k === 'cores') f.cores = +t.value || 12; else if (k === 'side') f.side = t.value; /* (v2.42.21: an existing cable's size) */ else if (k === 'fromSt') f.fromSt = t.value; else if (k === 'toSt') f.toSt = t.value;
      else if (k === 'ex') { // an existing cable has no spans of its own; a new fiber needs one on each step
        f.ex = t.value === '1'; if (f.ex) f.cores = exCores(f); else delete f.cores; const hop = (g) => new Set(g.path.slice(1).map((x, i) => spanKey(g.path[i], x)));
        if (f.ex) { const mine = hop(f), others = new Set(F.filter((g) => g !== f && !g.ex).flatMap((g) => [...hop(g)])); return links().filter((l) => !(mine.has(spanKey(l[0], l[1])) && !others.has(spanKey(l[0], l[1])) && !(Array.isArray(l[3]) && l[3].length))); }
        const have = new Set(links().map((l) => spanKey(l[0], l[1]))), add = f.path.slice(1).map((x, i) => [f.path[i], x]).filter(([a, b]) => !have.has(spanKey(a, b)));
        return add.length ? links().concat(add.map(([a, b]) => linkWith(a, b, f.cab))) : null;
      }
      return null;
    });
  });
  $('rbFib').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-fa]'); if (!b || fibSel == null) return; const k = b.dataset.fa, n = fibSel;
    if (k === 'close') { if (fibAdd != null) rtFinish(true); fibSel = null; routeRefresh(); return; } // (v2.42.24: finished, as ✓)
    if (k === 'add') { if (fibAdd === n) { rtFinish(); fibSel = n; routeRefresh(); return; } /* (its card stays open) */ if (fibAdd != null) return; const f = fibers().find((x) => x.n === n), was = routeSel; rtTools = false; rtStart(n, 'end'); rtPenSet(); routeSel = null; routeRefresh([was, ...(f ? f.path.slice(-1) : [])]); return; } // (v2.42.24: Continue, back on the map) // (v2.42.21: Done adding finishes it, with its closure question)
    if (k === 'rev') { setFiber(n, (f) => { f.path.reverse(); [f.fromSt, f.toSt] = [f.toSt || '', f.fromSt || '']; }); toast(`RUN ${n} reversed: it now starts at its other end`, 2500); return; }
    if (k === 'del') {
      if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Tap again to delete'; setTimeout(() => { if (b.isConnected) { delete b.dataset.armed; b.textContent = 'Delete'; } }, 3500); return; }
      routeUndo.push(routeSnap()); const F = fibers().filter((f) => f.n !== n).map((f) => (f.n > n ? { ...f, n: f.n - 1 } : f)); // the later fibers move down a number
      setRoute(null, F); fibSel = null; fibAdd = null; routeRefresh(); toast(`Fiber ${n} deleted${F.some((f) => f.n >= n) ? ': the fibers after it moved down a number' : ''}. Its spans stay (Undo to bring it back)`, 3500);
    }
  });
  /* v2.42.18: several FOC runs on a span. Tap a linked span in Route: its runs, each with its own cable (run 1 is the link's
     cable; the others the link's fourth value). Hardware and loops follow run 1; each run's length counts in the spans Excel,
     the BOQ and the PMI, and each is drawn on the Drawing and the DXF. */
  function linkIdx(a, b) { return links().findIndex(([x, y]) => (x === a && y === b) || (x === b && y === a)); }
  function runsOf(l) { return [l[2] || '', ...(Array.isArray(l[3]) ? l[3] : [])]; }
  /** (beta 7.16, Span allowance) a span's own length allowance in its details (l: its link): as the project's, or its own in % or in metres; the
      length the plan writes with it, the one the PMI, the BOQ and the Excel count for it. */
  function spanAlBlock(sp, l) {
    const own = alNorm(l[4]), k = own ? (own.m != null ? 'm' : 'p') : '', w = Math.round(+sp.len || 0), al = allowSp({ len: sp.len, al: l[4] }), nR = (sp.runs || []).length;
    return `<div class="rs-ug rs-al"><span class="lbl">THIS SPAN · LENGTH ALLOWANCE</span><select data-rs="alk" aria-label="This span's length allowance"><option value=""${k ? '' : ' selected'}>As the project (${hEsc(alSay(alProj()))})</option><option value="p"${k === 'p' ? ' selected' : ''}>Its own, in %</option><option value="m"${k === 'm' ? ' selected' : ''}>Its own, in metres</option></select>`
      + (k ? `<span class="stunit"><input type="number" data-rs="alv" min="0" max="50" step="1" inputmode="numeric" enterkeyhint="done" value="${k === 'm' ? own.m : own.p}" aria-label="This span's allowance, in ${k === 'm' ? 'metres' : '%'}"><span aria-hidden="true">${k === 'm' ? 'm' : '%'}</span></span>` : '')
      + `<p class="rb-hint">On the plan: ${w + al} m (${w} m + ${al} m${own ? ', its own' : ''}), the length the PMI, the BOQ and the Excel count for it${nR > 1 ? `, each of its ${nR} runs` : ''}.</p></div>`;
  }
  /** (beta 7.16, Span allowance) a span's own allowance set (ch: { k: '' | 'p' | 'm' }: the project's, or its own in % or metres; { v }: its value), with Undo. */
  function spanAlSet(a, b, ch) {
    const k = linkIdx(a, b); if (k < 0) return; const L0 = links(), l = L0.map((x) => x.slice()), was = alNorm(l[k][4]), sp = (lastR || routeModel()).spans.find((s) => spanKey(s.ia, s.ib) === spanKey(a, b));
    let al = was;
    if ('k' in ch) al = !ch.k ? null : ch.k === 'm' ? { m: was && was.m != null ? was.m : sp ? allowSp({ len: sp.len, al: was }) : allowMet() } : { p: was && was.p != null ? was.p : allowPct() }; // (its own: what it has now, to change)
    if ('v' in ch) { const n = alNum(ch.v); if (n == null || !was) { renderSpanPanel(); return; } al = was.m != null ? { m: n } : { p: n }; }
    if (JSON.stringify(al) === JSON.stringify(was)) { renderSpanPanel(); return; }
    routeUndo.push(L0); l[k] = linkWith(l[k][0], l[k][1], l[k][2], l[k][3], al); setLinks(l); routeRefresh();
    const L = sp ? Math.round(+sp.len || 0) : 0, A = allowSp({ len: L, al }); toast(`Span ${fibName(a)} → ${fibName(b)}: allowance ${al ? alSay(al) : `as the project (${alSay(alProj())})`}${sp ? `, ${L + A} m on the plan` : ''}`, 3500);
  }
  function renderSpanPanel(R) {
    const box = $('rbSpan'), k = spanSel ? linkIdx(spanSel[0], spanSel[1]) : -1;
    if (!routeMode || k < 0) { spanSel = null; box.hidden = true; box.innerHTML = ''; $('rbHint').hidden = false; return; }
    const l = links()[k], sp = (R || routeModel()).spans.find((s) => (s.ia === l[0] && s.ib === l[1]) || (s.ia === l[1] && s.ib === l[0])), runs = runsOf(l);
    if (sp && sp.lanes && sp.lanes.length) { // v2.42.20: a span on fibers: the fibers on it, where each comes from and goes
      const all = fibers(), by = (R || routeModel()).fib.by;
      box.innerHTML = `<div class="rs-head"><b>Span ${hEsc(sp.from)} → ${hEsc(sp.to)} · ${fmtLen(sp.len)}</b><button class="btn sm" type="button" data-rs="close">Close</button></div>`
        + `<p class="rb-hint">${sp.lanes.length} cable${sp.lanes.length === 1 ? '' : 's'} on this span.${fibSel != null && sp.lanes.some((f) => f.n === fibSel) ? ` RUN ${fibSel} is lit all along its way${sp.lanes.length > 1 ? '; tap another to light it' : ''}.` : ' Tap one to light its whole way.'}</p>`
        + sp.lanes.map((f) => { const i = f.path.indexOf(sp.ia), j = f.path.indexOf(sp.ib), fw = j === i + 1, nx = f.path[fw ? j + 1 : i + 1], sd = fibSide(f, all, by), a = fibEnd(f, 'from', by), z = fibEnd(f, 'to', by);
          return `<button class="btn sm rs-fib" type="button" data-rs="fib" data-n="${f.n}" aria-pressed="${fibSel === f.n}"><i style="background:${fibColor(f)}"></i><span><b>RUN ${f.n}</b>${sd ? ` · ${sd}` : ''} · ${f.ex ? 'existing' : hEsc(CAB[f.cab] ? CAB[f.cab].short : 'cable not set')} · ${hEsc(a.ref || a.kind)} → ${hEsc(z.ref || z.kind)}${nx ? ` · then ${hEsc(fibName(nx))}` : ''}</span></button>`; }).join('')
        + '<p class="rb-hint">Another cable on this span: Continue it in the list, and draw it along these poles.</p>'
        + (() => { const u = ugSpanOf(sp.ia, sp.ib, all); if (!u) return ''; const o = ugSpanOwn(sp.ia, sp.ib, all) || {}, b = u.base, nm = (k) => UG_METHODS.find(([x]) => x === k)[2], nR = ugRunsOn(sp.ia, sp.ib, all).length; // beta 6.7: this span's own way, else as its RUN
          return `<div class="rs-ug"><span class="lbl">THIS SPAN · LAID BY</span><select data-rs="ugm" aria-label="How this span is laid"><option value=""${o.m ? '' : ' selected'}>As the RUN (${hEsc(nm(b.m))})</option>${UG_METHODS.map(([k, , l]) => `<option value="${k}"${o.m === k ? ' selected' : ''}>${hEsc(l)}</option>`).join('')}</select>`
            + `<span class="lbl">THIS SPAN · CONDUIT</span><select data-rs="ugcd" aria-label="This span's conduit"><option value=""${o.cd ? '' : ' selected'}>As the RUN (${b.cr} run${b.cr > 1 ? 's' : ''} · ${b.cd} mm)</option>${[1, 2].flatMap((r) => UG_CDS.map((c) => `<option value="${r}x${c}"${o.cd === c && (+o.cr === 1 ? 1 : 2) === r ? ' selected' : ''}>${r} run${r > 1 ? 's' : ''} · ${c} mm</option>`)).join('')}</select>`
            + `<p class="rb-hint">${u.own ? 'Laid as set here' : `As RUN ${u.n}`}: ${hEsc(ugTxt(u))}. The span counts once in the PMI and the sheets' BOQ${nR > 1 ? `, for the ${nR} UG cables on it (RUN ${u.n} counts it)` : ''}${u.m !== 'hdd' ? '; where it crosses a road, that part is HDD' : ''}.</p></div>`; })()
        + spanAlBlock(sp, l); // ((beta 7.16, Span allowance))
      box.hidden = false; $('rbHint').hidden = true; return;
    }
    const opts = (v) => [...cabEnt(v).map(([kk, c]) => `<option value="${kk}"${kk === v ? ' selected' : ''}>${hEsc(c.label)}</option>`), `<option value=""${v ? '' : ' selected'}>Cable not set</option>`].join('');
    box.innerHTML = `<div class="rs-head"><b>Span ${hEsc(sp ? sp.from : '')} → ${hEsc(sp ? sp.to : '')}${sp ? ` · ${fmtLen(sp.len)}` : ''}</b><button class="btn sm" type="button" data-rs="close">Close</button></div>`
      + '<p class="rb-hint">Its runs: each run is a cable of its own on the Drawing, the DXF, the BOQ and the PMI.</p>'
      + runs.map((c, i) => `<div class="rs-run"><b>Run ${i + 1}</b><select data-rs="cab" data-i="${i}" aria-label="Run ${i + 1}: cable">${opts(c)}</select>${i ? `<button class="btn sm" type="button" data-rs="del" data-i="${i}" aria-label="Remove run ${i + 1}">✕</button>` : ''}</div>`).join('')
      + '<button class="btn sm" type="button" data-rs="add">+ Add a run</button><p class="rb-hint">Hardware and loops follow run 1: the other runs use the same attachments.</p>'
      + (sp ? spanAlBlock(sp, l) : ''); // ((beta 7.16, Span allowance))
    box.hidden = false; $('rbHint').hidden = true;
  }
  /** The span tapped stays in sight above the route bar (which grows with its runs). */
  function spanInView(s) {
    requestAnimationFrame(() => { try {
      const r = $('map').getBoundingClientRect(), bar = $('routeBar').getBoundingClientRect(), mp = map.latLngToContainerPoint([(s.a.lat + s.b.lat) / 2, (s.a.lon + s.b.lon) / 2]), room = bar.top - r.top;
      if (deskOn()) { const rx = bar.left - r.left; if (rx > 200 && mp.x > rx - 40) map.panBy([mp.x - rx / 2, 0]); return; } // beta 4.1: the bar is a panel on the right
      if (room > 80 && mp.y > room - 40) map.panBy([0, mp.y - room / 2]);
    } catch (x) { /* the map is not ready */ } });
  }
  function setRuns(runs) {
    const k = spanSel ? linkIdx(spanSel[0], spanSel[1]) : -1; if (k < 0) return;
    const l = links().map((x) => x.slice()); routeUndo.push(links());
    l[k] = linkWith(l[k][0], l[k][1], runs[0], runs.slice(1), l[k][4]); setLinks(l); routeRefresh(); // ((beta 7.16, Span allowance) its own allowance kept)
  }
  $('rbSpans').addEventListener('click', (e) => { // v2.42.19: a span of the selected pole: its runs
    const b = e.target.closest('button[data-a]'); if (!b) return;
    const s = routeModel().spans.find((x) => x.ia === b.dataset.a && x.ib === b.dataset.b); if (!s) return;
    spanSel = [s.ia, s.ib]; routeSel = null; routeRefresh(); spanInView(s);
  });
  $('rbSpan').addEventListener('change', (e) => {
    const t = e.target; if ((t.dataset.rs === 'ugm' || t.dataset.rs === 'ugcd') && spanSel) { ugSpanSet(spanSel[0], spanSel[1], t.dataset.rs === 'ugm' ? { m: t.value } : { cd: t.value }); return; } // beta 6.7
    if ((t.dataset.rs === 'alk' || t.dataset.rs === 'alv') && spanSel) { spanAlSet(spanSel[0], spanSel[1], t.dataset.rs === 'alk' ? { k: t.value } : { v: t.value }); return; } // (beta 7.16, Span allowance)
    if (t.dataset.rs !== 'cab' || !spanSel) return;
    const k = linkIdx(spanSel[0], spanSel[1]); if (k < 0) return;
    const runs = runsOf(links()[k]); runs[+t.dataset.i] = t.value; setRuns(runs);
  });
  $('rbSpan').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-rs]'); if (!b || !spanSel) return;
    if (b.dataset.rs === 'fib') { if (fibAdd != null) rtFinish(true); fibSel = +b.dataset.n; spanSel = null; routeRefresh(); return; } // v2.42.20 (v2.42.24: the cable in the bar finished, as ✓)
    const k = linkIdx(spanSel[0], spanSel[1]); if (b.dataset.rs === 'close' || k < 0) { spanSel = null; routeRefresh(); return; }
    const runs = runsOf(links()[k]);
    if (b.dataset.rs === 'add') { runs.push(runs[runs.length - 1] || runs[0]); setRuns(runs); toast(`Run ${runs.length} added: pick its cable`, 2200); }
    else if (b.dataset.rs === 'del') { runs.splice(+b.dataset.i, 1); setRuns(runs); }
  });
  function setRouteMode(on) {
    if (!on && xf) { if (xf.proj === S.project) setTimeout(xfFinish, 0); else xfStop(); } // (poles on no cable: Route closed ends the Fix walk; Back to Export?)
    if (!on && fibAdd != null) { // v2.42.24: the cable in the bar finished (one with fewer than 2 points is not kept)
      if (routeProj === S.project) rtFinish(true);
      else { const m = (S.meta || {})[routeProj]; if (m && Array.isArray(m.fibers) && m.fibers.some((f) => f && f.n === fibAdd && !(Array.isArray(f.path) && f.path.length > 1))) { S.meta[routeProj] = { ...m, fibers: m.fibers.filter((f) => !(f && f.n === fibAdd && !(Array.isArray(f.path) && f.path.length > 1))) }; persist(); } }
    }
    routeMode = on; routeSel = null; spanSel = null; routeUndo = []; routeProj = on ? S.project : null; fibSel = null; fibAdd = null; // (v2.42.20)
    if (deskOn() && ppState().open) ppRows(); // v2.42.28: Open waits while a cable is drawn
    fibAt = 'end'; fibTouched = false; fibStartAt = null; fibNew = false; rtTools = false; rtPairs = false; rtPend = []; rtPop = null; rtAsked = new Set(); rtDraft = null; rtDraftLayer.clearLayers(); rtMarkLayer.clearLayers(); $('rbPairs').checked = false; // v2.42.21
    rtConf = null; rtPress = null; rtMpan = null; rtPtrs.clear(); rtMulti = false; rtSnap0 = null; rtSheet = null; rtDelArm = null; rtPick = null; rtSplit = null; map.getContainer().classList.remove('rt-panning'); $('drawCanvas').classList.remove('rt-panning'); // v2.42.22
    rtGrab = null; rtGrabDead = null; lpClear(); rtGrabFx.clearLayers(); rtGrabLayer.clearLayers(); document.body.classList.remove('rt-grabbing'); // (grab the cable)
    $('routeBar').hidden = true; $('rtBar').hidden = !on; $('rtPop').hidden = true; rtHint(''); $('routeBtn').setAttribute('aria-pressed', String(on)); $('routeFitBtn').hidden = !on; if (on) renderCableSel();
    document.body.classList.toggle('routing', on);
    renderPoles(); rtApplyMode(); if (on) rtTip(); // (v2.42.22: the map stays where it is; ⛶ shows the whole route)
    if (!on && drwEd) drwEdEnd(); // beta 6.7: Route ended on the Drawing (Done): its Edit route too
  }
  function routeTap(id) {
    const tapped = points.find((p) => p.id === id);
    if (tapped && !ROUTE_ELS.includes(elemOf(tapped))) { toast(`${tapped.poleId}: ${elemOf(tapped)} pins sit on a pole and are not linked. Tap the pole.`, 3500); return; }
    spanSel = null; // v2.42.18: a pole tapped: the span's runs close
    if (!rtPairs) { rtTap(id); return; } // v2.42.21: the fiber you are on, a fiber's end, else the pole's options in the bar
    if (fibAdd != null) { fiberTap(id); return; } // v2.42.20: adding points to a fiber
    if (!routeSel || routeSel === id) { routeSel = routeSel === id ? null : id; routeRefresh(); return; } // v2.42.19: only what changed
    const l = links().map((x) => x.slice()), k = l.findIndex(([x, y]) => (x === routeSel && y === id) || (x === id && y === routeSel)), cab = cableSel();
    const onF = k >= 0 ? fibers().filter((f) => !f.ex && f.path.some((x, i) => i && spanKey(f.path[i - 1], x) === spanKey(routeSel, id))) : [];
    if (onF.length) { const was = routeSel; routeSel = id; routeRefresh([was, id]); toast(`This span carries ${onF.map((f) => `RUN ${f.n}`).join(', ')}: its cable is the cable's. To take it off, edit the cable (Undo, Reverse or Delete)`, 4000); return; } // v2.42.20
    routeUndo.push(links());
    if (k >= 0 && (l[k][2] || '') !== cab) { l[k] = linkWith(l[k][0], l[k][1], cab, l[k][3], l[k][4]); toast(`Span changed to ${cableName(cab)}`, 2200); } // v2.29: a linked pair with another cable chosen: the span takes it
    else if (k >= 0) l.splice(k, 1); else l.push(linkWith(routeSel, id, cab));
    const was = routeSel; setLinks(l); routeSel = id; routeRefresh([was, id]); // (the two ends: their angle / junction labels)
  }
  $('routeBtn').addEventListener('click', () => {
    if (!routeMode) { const lk = tmHooks.locked ? tmHooks.locked() : ''; if (lk) { toast(lk, 6500); return; } } // beta 3.3 (QA-09): an accepted task
    if (!routeMode && routePts().length < 2) { toast('Capture at least two poles first'); return; }
    setRouteMode(!routeMode);
  });
  $('rbCable').addEventListener('change', () => { S.meta[S.project] = { ...pmeta(), cable: $('rbCable').value }; persist(); updateRouteBar(routeModel()); toast(`New links: ${cableName($('rbCable').value)}. Tap a linked pair to give it this cable.`, 3500); });
  $('rbCableAll').addEventListener('click', () => {
    const cab = cableSel(), l = links(); if (!l.length) { toast('No span yet'); return; }
    routeUndo.push(l); setLinks(l.map(([a, b, , more, al]) => linkWith(a, b, cab, more, al))); routeRefresh(); // (run 1; the other runs stay) ((beta 7.16, Span allowance) and its own allowance)
    toast(`Every span: ${cableName(cab)} (Undo to go back)`, 3000);
  });
  $('rbClear').addEventListener('click', () => {
    const b = $('rbClear');
    if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = 'Tap again to clear all'; setTimeout(() => { delete b.dataset.armed; b.textContent = 'Clear all cables'; }, 3500); return; }
    delete b.dataset.armed; b.textContent = 'Clear all cables';
    routeUndo.push(routeSnap()); setRoute([], []); routeSel = null; fibSel = null; fibAdd = null; rtSnap0 = null; renderPoles(); toast('All cables and spans cleared (Undo brings them back)', 3000); // (v2.42.20: the fibers too)
  });
