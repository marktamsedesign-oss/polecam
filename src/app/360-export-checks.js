  /* ================= Poles on no cable, at Export =================
     Export (any way in: the bar, Export the plan, Projects → Export DXF…, the next-step button, the tutorial) first looks at the survey
     open: a pole on no RUN's path (existing cables too) is on no cable. A pole whose only spans are on no RUN counts too: Route check
     flags those spans ("on no cable: put a cable on them, or unlink"). Sites and towers, OLT, ODC, ODF, handholes, manholes, service
     boxes and the pins on a pole are not asked about. Nothing is asked in a project with no cable at all, in a PAT, cleanup or FAT, in a
     CEF-Plan project (it exports from its plan), in a task the coordinator accepted (view only), or for a Backup. Three answers:
       Fix    the map goes to each pole in turn, in Route: the pole ringed and picked, the RUN nearest it lit with its handles (drag one
              onto the pole; Put on RUN n in the bar when the cable passes close). A bar at the top: "1 of 3 · CC-0012", ◀ ▶, Hide, Done.
              A pole put on a cable moves it to the next by itself; at the end, or Done, Back to Export.
       Hide   the record is left out of every export that draws, lists or counts points (xHide on the record, xScope) while it is on no
              cable. Its pin is faded, its record and the Records list say so, and Show in exports in its record takes it back.
       Leave  exported as it is. The poles left are kept with the project (xLeft): the same poles never ask again, a new one does. */
  var xHid = null, xf = null, xGo = false, xfLayer = null; // the hidden poles (on no cable) as drawn; the Fix walk; Export answered (on to it once)
  function onCableIds(name) { const on = new Set(fibers(name).filter((f) => f.path.length > 1).flatMap((f) => f.path.map(String))); if (isOdn(name)) points.forEach((p) => { if (p.project === name && isJn(p) && on.has(String(p.id))) (Array.isArray(p.att) ? p.att : []).forEach((id) => on.add(String(id))); }); return on; } // ((beta 7.83) an ODN's pull-off or cross-over: the poles that hold it are used too)
  /** The records left out of the exports: hidden (xHide) and on no cable (a hidden pole put on a cable is exported). */
  function xHiddenIds(name) { const nm = name || S.project, on = onCableIds(nm); return new Set(points.filter((p) => p.project === nm && p.xHide && !on.has(String(p.id))).map((p) => p.id)); }
  /** The poles on no cable in a survey with cables (not the hidden ones), in capture order. [] where nothing is asked. */
  function loosePoles(name) {
    const nm = name || S.project; if (!nm || isAcc(nm) || (cefHooks.isCef && cefHooks.isCef(nm))) return [];
    const on = onCableIds(nm); if (!on.size) return [];
    points.filter((q) => q.project === nm && isJn(q)).forEach((q) => jnAtt(q).forEach((x) => on.add(String(x.id)))); // (beta 6.9: a pole holding a pull-off's or cross-over's messenger is on the route)
    xcOnIds(nm).forEach((id) => on.add(id)); // ((stage 11, existing cable) a pole on an existing cable (put on it, or its line drawn through it) is on a cable)
    return points.filter((p) => p.project === nm && elemOf(p) === 'Pole' && !p.xHide && !on.has(String(p.id)) && Number.isFinite(+p.lat) && Number.isFinite(+p.lon)).sort((a, b) => (a.created < b.created ? -1 : 1));
  }
  /** At Export: the poles on no cable not left as they are before (null: nothing to ask). */
  function looseNew() {
    if (tmHooks.locked && tmHooks.locked()) return null; // (an accepted task: view only, exported as it is)
    const L = loosePoles(), ids = new Set(L.map((p) => String(p.id))), x0 = (pmeta().xLeft || []).map(String), left = new Set(x0.filter((id) => ids.has(id))), N = L.filter((p) => !left.has(String(p.id)));
    if (left.size < x0.length && S.meta && S.meta[S.project]) { S.meta[S.project] = { ...pmeta(), xLeft: [...left] }; persist(); } // (one left as it was is on a cable now, or gone: taken off it, it asks again)
    return N.length ? N : null;
  }
  /** Run an export (an export button's work) with the hidden records left out of projPoints(); the map is drawn again after it when
      something drew it meanwhile (without them). */
  function xScope(fn) {
    return async (...a) => {
      if (xOmit) return fn(...a); // (inside one already)
      xOmit = isAcc() ? new Set() : xHiddenIds(); xOmitDraw = false; addrCache = null; // (beta 6.4: the photo stamps' addresses anew)
      try { return await fn(...a); } finally { const d = xOmitDraw && xOmit.size; xOmit = null; xOmitDraw = false; if (d) renderPoles(); }
    };
  }
  function xguard(fn, label) { return guard(xScope(fn), label); }
  /** fn() as an export sees it (a count on the Export screen): at once, the hidden records left out. */
  function xNow(fn) { if (xOmit) return fn(); xOmit = isAcc() ? new Set() : xHiddenIds(); try { return fn(); } finally { xOmit = null; } }
  /* ---- (beta 7.24, RTA strategy) "Hard to acquire RTA" ----
     The owner (1 Dec, on beta 7.22): "Planning Scenario: Hard to acquire RTA Strategy: Apply RTA (electical or other Telco) + Propose pole on each side
     of their poles (ELectrical + other Telco if user specified); this is done so that the Contractor will process the Request to attach (RTA) and
     Proposed Pole permits separately all using the same plan pdf or a separate plan pdf. Separate BOQ per planned attachments and BOQ accounting all
     items." A planning choice of an As-Plan project (Plan style › Hard to acquire RTA; pmeta().rtaHard, off unless set: every plan, BOQ and drawing
     as before, byte for byte): the route's poles of other owners (the electric poles always; another owner's (PLDT, Converge, DITO…) where its owner
     is ticked, or the pole on the Drawing) are planned twice from the same survey: (a) the RTA plan, the cable on their poles, as before; (b) the
     proposed poles' plan: a proposed pole beside each (1 m unless set, along the cable, so on the same side of the road; each pole its own distance
     and side, on the Drawing) carrying the cable instead, their pole left off it. Plan (b) is the project with those records, links and RUNs made
     over (C.rta.planB): while it is worked out (planBIn … planBOut, never across a wait) they are plan (b)'s, so that the route, the plan's job, the
     builder, the PMI, the BOQ and the Drawing run the same code for both plans. */
  const RH_D = 1, RH_DMAX = 10, RH_WORD = { a: 'RTA PLAN', b: 'PROPOSED POLES PLAN', m: 'MERGED PLAN' }, RH_NAME = { a: 'RTA plan', b: 'Proposed poles plan', m: 'Merged plan' }; // (m: the merged plan, below)
  /* (beta 7.24, RTA strategy) The merged plan, the third: the owner (2 Dec, on the demo): "is there also a 3rd plan that merge electrical/other telco attachment and
     this propose poles on the same pdf?", with a sample sheet: each electric pole as the RTA plan draws it (its hardware, its lat / long, its number) and right
     beside it the proposed Globe pole (its symbol, GT- and its size, its own number), the cable drawn once along them. Plan (m): the records, links and RUNs
     as they are (the RTA plan) and each target's proposed pole beside it (C.rta.planM), not on the cable and carrying nothing of it (rhPropRec bare: its
     size and clamp only; no photo): so its PMI and each sheet's BOQ table count the RTA attachments and the proposed poles, all items; the cable once. */
  /** The project's choice, or null (off; an Audit, PAT, FAT or cleanup project, an As-Built): { d: metres, tel: the other owners ticked (their
      markKey), size: { height, cls, clamp } chosen, pole: { id: { d, back, on, off } } (on, off: another owner's pole put in or left out) }. */
  function rhCfg(name) {
    const r = pmeta(name).rtaHard; if (!r || typeof r !== 'object' || !r.on || isAcc(name) || svPurpose(name) !== 'As-plan') return null;
    return { d: Number.isFinite(+r.d) && +r.d > 0 ? Math.min(RH_DMAX, +r.d) : RH_D, tel: Array.isArray(r.tel) ? r.tel.map(String).filter(Boolean) : [],
      size: r.size && typeof r.size === 'object' ? r.size : {}, pole: r.pole && typeof r.pole === 'object' ? r.pole : {}, ll: r.ll !== false }; // ((beta 7.26, RTA plans editable) ll: the proposed poles' lat / long shown (Plan style))
  }
  /** The choice kept for this project (patch merged; pole: one pole's merged, null: its own taken away), then the screens that show it again. */
  function rhSave(patch, pole) {
    const proj = S.project; if (!proj) return; const r0 = pmeta().rtaHard && typeof pmeta().rtaHard === 'object' ? pmeta().rtaHard : {}, r = { ...r0, ...(patch || {}) };
    if (pole) { const P = { ...(r0.pole || {}) }; Object.entries(pole).forEach(([id, v]) => { const x = v ? { ...(P[id] || {}), ...v } : null; Object.keys(x || {}).forEach((k) => { if (x[k] == null || x[k] === false) delete x[k]; }); if (x && Object.keys(x).length) P[id] = x; else delete P[id]; }); r.pole = P; }
    S.meta = S.meta || {}; S.meta[proj] = { ...pmeta(), rtaHard: r }; persist(); LOG.info('rta.hard', { on: !!r.on, d: r.d || RH_D, tel: (r.tel || []).length, poles: Object.keys(r.pole || {}).length });
    try { rhRender(); } catch (e) { /* not ready */ }
    if (drw && drw.project === proj && !$('drawing').hidden) { drwPlanAB(drw.plan !== 'a' && rhCfg() ? drw.plan : 'a', true); }
    try { if (!$('export').hidden) renderDxfTpl(); } catch (e) { /* not ready */ }
  }
  /** A pole's kind for the strategy: 'elec' (an electric pole: the power company's, or concrete, wood or steel with no owner), another owner's
      key (PLDT, CONVERGE…: markKey), or '' (Globe's or Bayantel's, proposed or new, an entrance post, no owner and no type, no place). */
  function rhKind(p) {
    if (!p || elemOf(p) !== 'Pole' || ['Proposed', 'New'].includes(p.status) || postOf(p) || !Number.isFinite(+p.lat) || !Number.isFinite(+p.lon)) return '';
    const k = markKey(p); return !k || k === 'GT' || k === '_none' ? '' : k === 'ELEC' || k.startsWith('ELEC:') ? 'elec' : k;
  }
  /** The poles plan (b) puts a proposed pole beside (recs: the project's records; L, F: its links and RUNs): those on the cable (a span, a new
      RUN, a pull-off's or cross-over's messenger) of the kinds chosen. → Map id → { d, back }. */
  function rhTargets(recs, L, F, c) {
    const out = new Map(); if (!c) return out; const on = new Set();
    (L || []).forEach((l) => { if (Array.isArray(l)) { on.add(String(l[0])); on.add(String(l[1])); } });
    (F || []).forEach((f) => { if (f && !f.ex && Array.isArray(f.path) && f.path.length > 1) f.path.forEach((id) => on.add(String(id))); });
    recs.forEach((j) => { if (isJn(j) && Array.isArray(j.att)) j.att.forEach((id) => on.add(String(id))); });
    recs.forEach((p) => { const k = rhKind(p); if (!k || !on.has(String(p.id))) return; const P = rhPole(c, p); // ((beta 7.26, RTA plans editable) its record's own over the choice's)
      if (k !== 'elec' && !(P.on || (c.tel.includes(k) && !P.off))) return;
      out.set(p.id, { d: Number.isFinite(+P.d) && +P.d > 0 ? Math.min(RH_DMAX, +P.d) : c.d, back: !!P.back, ...(Array.isArray(P.at) ? { at: P.at } : {}) }); });
    return out;
  }
  /** The proposed poles' size: the one chosen, else the project's other proposed poles' most used (none: not set). */
  function rhSize(c, recs) {
    const S0 = (c && c.size) || {}, mine = (recs || projPoints()).filter((p) => elemOf(p) === 'Pole' && ['Proposed', 'New'].includes(p.status) && !postOf(p) && p.rtaOf == null);
    const most = (k) => { const m = new Map(); mine.forEach((p) => { const v = p.boq && p.boq[k]; if (v) m.set(v, (m.get(v) || 0) + 1); }); return [...m].sort((a, b) => b[1] - a[1])[0]; };
    return Object.fromEntries(['height', 'cls', 'clamp'].map((k) => [k, S0[k] || (most(k) || [])[0] || '']));
  }
  /** Plan (b)'s proposed pole beside p (at: { id, lat, lon, d }): a Globe pole, proposed, with p's attachments of the cable (its clamp type, loop,
      NAP, closure, riser, grounding, guys) and its photo (the place it goes); not what is its owner's (the owner, its details: a transformer, a
      telco arm) nor a new arm (put on another owner's pole for clearance); the size chosen, else the project's (its clamp: p's when none). */
  function rhPropRec(p, at, sz, bare, noLL) { // ((beta 7.26, RTA plans editable) noLL: its lat / long left off (rtaNoLL; the plan's row noLL))
    if (bare) { const b = {}; if (sz.height) b.height = sz.height; if (sz.cls) b.cls = sz.cls; if (sz.clamp || (p.boq && p.boq.clamp)) b.clamp = sz.clamp || p.boq.clamp; // ((the merged plan) beside their pole, the cable on it: only itself)
      return { id: at.id, project: p.project, element: 'Pole', status: 'Proposed', poleType: globeType(), poleId: '', lat: at.lat, lon: at.lon, accuracy: p.accuracy, created: p.created, updated: p.updated, takenAt: p.takenAt, by: p.by, details: [], boq: b, photos: [], rtaOf: p.id, rtaName: `PP_${p.poleId || 'POLE'}`, rtaD: Math.round(at.d * 100) / 100, ...(noLL ? { rtaNoLL: true } : {}), ...(at.at ? { rtaAt: true } : {}) }; }
    const b = { ...(p.boq || {}) }; delete b.owner; delete b.ownerName; delete b.arm;
    if (sz.height) b.height = sz.height; else delete b.height; if (sz.cls) b.cls = sz.cls; else delete b.cls; if (sz.clamp) b.clamp = sz.clamp;
    return { ...p, id: at.id, lat: at.lat, lon: at.lon, status: 'Proposed', poleType: globeType(), poleId: '', details: [], boq: b, photos: photosOf(p).map((x) => ({ ...x })), rtaOf: p.id, rtaName: `PP_${p.poleId || 'POLE'}`, rtaD: Math.round(at.d * 100) / 100, ...(noLL ? { rtaNoLL: true } : {}), ...(at.at ? { rtaAt: true } : {}) }; // ((beta 7.27, proposed pole drag) rtaAt: placed by hand
  }
  const PB_MADE = new WeakSet(); var planB = null; // (the records plan (b) made or copied; plan (b) while it is in place; var: poleNums may ask before this line has run)
  /** Plan (b) in the project's place (its records in points, its links and RUNs in the project's meta), until planBOut, with no wait between:
      null when the project has no strategy or plan (b) is in place already. A save of the settings meanwhile writes the project's own links
      and RUNs (toJSON); a meta written meanwhile gets them back at planBOut. */
  function planBIn(kind) { // ((the merged plan) kind 'm': plan (m) in place the same way; else plan (b))
    const proj = S.project, c = rhCfg(proj), k = kind === 'm' ? 'm' : 'b'; if (!c || planB) return null;
    const M0 = S.meta && S.meta[proj], P0 = points, mine = P0.filter((p) => p.project === proj), L0 = (M0 && M0.links) || [], F0 = (M0 && M0.fibers) || [];
    const sz = rhSize(c, mine), B = C.rta[k === 'm' ? 'planM' : 'planB'](mine, L0, F0, rhTargets(mine, L0, F0, c), { make: (p, at) => { const P = rhPole(c, p); return rhPropRec(p, at, { ...sz, ...Object.fromEntries(['height', 'cls', 'clamp'].filter((x) => P[x]).map((x) => [x, P[x]])) }, k === 'm', rhNoLL(c, P)); } }); // ((beta 7.26) each pole's own size and lat / long B.made.forEach((r) => PB_MADE.add(r));
    const alt = { ...(M0 || { mode: 'survey' }), links: B.links, fibers: B.fibers };
    Object.defineProperty(alt, 'toJSON', { enumerable: false, value() { if (M0 && typeof M0.toJSON === 'function') return M0.toJSON(); const o = { ...this }; ['links', 'fibers'].forEach((k) => { if (M0 && k in M0) o[k] = M0[k]; else delete o[k]; }); return o; } }); // ((beta 7.26) the Drawing's view of a plan under it: the project's own)
    points = P0.filter((p) => p.project !== proj).concat(B.recs); S.meta = S.meta || {}; S.meta[proj] = alt;
    planB = { proj, P0, M0, alt, B, arr: points, arr0: points.slice(), rA: riserAutoIds, c, kind: k }; return planB;
  }
  /** The project's own records, links and RUNs back (t: what planBIn gave); a record saved meanwhile kept as saved. */
  function planBOut(t) {
    if (!t || planB !== t) return; planB = null; riserAutoIds = t.rA;
    if (points === t.arr && points.length === t.arr0.length && points.every((p, i) => p === t.arr0[i])) points = t.P0;
    else { const cur = new Map(), seen = new Set(), out = [], rep = new Set([...(t.kind === 'm' ? [] : t.B.pairs.map((x) => String(x.of))), ...t.B.made.map((r) => String(r.id))]);
      points.forEach((p) => { if (!PB_MADE.has(p)) cur.set(String(p.id), p); });
      t.P0.forEach((p) => { const k = String(p.id); if (cur.has(k)) { out.push(cur.get(k)); seen.add(k); } else if (rep.has(k)) { out.push(p); seen.add(k); } });
      cur.forEach((p, k) => { if (!seen.has(k)) out.push(p); }); points = out; }
    const cur = S.meta && S.meta[t.proj];
    if (cur === t.alt) { if (t.M0) S.meta[t.proj] = t.M0; else delete S.meta[t.proj]; }
    else if (cur) { const fix = { ...cur }; let ch = false; ['links', 'fibers'].forEach((k) => { if (cur[k] === t.alt[k]) { ch = true; if (t.M0 && k in t.M0) fix[k] = t.M0[k]; else delete fix[k]; } }); if (ch) { S.meta[t.proj] = fix; persist(); } }
  }
  /** fn() with plan (b) in place (kind 'm': the merged plan) (fn must not wait), or as it is when the project has no strategy. */
  function inPlanB(fn, kind) { const t = planBIn(kind); try { return fn(); } finally { planBOut(t); } }
  /* ---- (beta 7.26, RTA plans editable) ----
     The owner (2 Dec, on beta 7.25, the merged plan): "user cannot edit these propose pole details or the drawings. if clicking the edit, it will go
     back to orignal RTA plan. all of these plans in drawing must be editable as necessary." Each plan keeps its own Drawing edits, starting from the RTA
     plan's: pmeta().rtaEd { b | m: { set: { store: { item: value } }, del: { store: { item: 1 } }, one: { store: value | null } } } over the project's own
     (the RTA plan's): an item edited on the RTA plan shows on the other plans unless that plan has its own edit of it (or took it back: del). The stores
     (RH_MAP, drwNotes, RH_ONE) are the Drawing's (DRW_SH) but the records it changed (mvRec) and Automatic On / Off (autoOff), the project's; plLock (the
     places kept, 7.21) is each plan's own, never inherited. While the Drawing shows the proposed poles plan or the merged plan, the project's meta is a
     view of that plan (rhV: its stores as the plan has them): every Drawing tool edits it as it edits the RTA plan; at each save (persistHook, before
     the settings are written) what changed in it is kept as that plan's own (rhViewSync) and the project's own stores stay as they were; the view's
     toJSON is the project's own meta, so nothing of it is ever written as the project's. The plans' exports take each its own (rhEdMeta, planJob); the
     edits travel with the Drawing's (rtaEd: a store of DRW_ONE, newer wins; the plans' places: drawing.plocks). */
  const RH_MAP = DRW_MAP.filter((k) => k !== 'mvRec'), RH_ONE = ['mvOrder', ...DRW_ONE.filter((k) => !['autoOff', 'rtaEd'].includes(k))], /* ((stage 40, item 159) mvOrder: still one for all in a plan's own edits) */ RH_KEYS = [...RH_MAP, 'drwNotes', ...RH_ONE, 'plLock'];
  var rhV = null; // { proj, k, real (the project's own meta), view, E0 (the view's stores as made) } while the Drawing shows plan k (var: drwStamp asks at start)
  const rhRealOf = (proj) => (rhV && rhV.proj === proj ? rhV.real : null);
  /** Plan k's Drawing stores from the project's meta m: the RTA plan's with the plan's own edits over them; none of its own: the very same objects. */
  function rhEff(m, k) {
    const O = (m && m.rtaEd && m.rtaEd[k]) || {}, set = O.set || {}, del = O.del || {}, one = O.one || {}, out = {};
    for (const key of RH_MAP) { const S0 = set[key] || {}, D0 = del[key] || {}; if (!Object.keys(S0).length && !Object.keys(D0).length) { out[key] = m[key]; continue; }
      const v = { ...(m[key] && typeof m[key] === 'object' ? m[key] : {}) }; Object.keys(D0).forEach((i) => { delete v[i]; }); Object.assign(v, S0); out[key] = Object.keys(v).length ? v : undefined; }
    { const S0 = set.drwNotes || {}, D0 = del.drwNotes || {}; if (!Object.keys(S0).length && !Object.keys(D0).length) out.drwNotes = m.drwNotes;
      else { const base = Array.isArray(m.drwNotes) ? m.drwNotes : [], L = base.filter((n) => n && !D0[String(n.id)]).map((n) => S0[String(n.id)] || n); Object.keys(S0).forEach((id) => { if (!base.some((n) => n && String(n.id) === id)) L.push(S0[id]); }); out.drwNotes = L.length ? L : undefined; } }
    for (const key of RH_ONE) out[key] = key in one ? (one[key] == null ? undefined : one[key]) : m[key];
    out.plLock = one.plLock || undefined; // (its own places only: never the RTA plan's)
    return out;
  }
  /** The project's meta as plan k (a, b, m; none: the RTA plan) has it: its own Drawing edits over the RTA plan's. */
  function rhEdMeta(proj, k) {
    if (!planB) rhViewSync(); const real = rhRealOf(proj) || pmeta(proj); if (!(k === 'b' || k === 'm') || !rhCfg(proj)) return real;
    const e = rhEff(real, k), o = { ...real }; RH_KEYS.forEach((key) => { if (e[key] === undefined) delete o[key]; else o[key] = e[key]; }); return o;
  }
  /** The Drawing on plan k: the project's meta made that plan's view (see above); the same plan already: as it is. */
  function rhViewIn(k) {
    const proj = S.project; if (rhV && rhV.proj === proj && rhV.k === k && S.meta && S.meta[proj] === rhV.view) return; rhViewOut();
    if (!proj || !(k === 'b' || k === 'm') || !rhCfg(proj) || !S.meta || !S.meta[proj] || planB) return;
    const real = S.meta[proj], view = rhEdMeta(proj, k), E0 = Object.fromEntries(RH_KEYS.map((key) => [key, view[key]]));
    Object.defineProperty(view, 'toJSON', { enumerable: false, configurable: true, value() { if (!planB) rhViewSync(); return rhV && rhV.proj === proj ? rhV.real : real; } });
    S.meta[proj] = view; rhV = { proj, k, real, view, E0, R0: { ...real } };
  }
  /** The Drawing's view of a plan let go: what was edited in it kept as that plan's own, the project's own meta back. */
  function rhViewOut() { if (!rhV) return; rhViewSync(); const V = rhV; rhV = null; if (S.meta && S.meta[V.proj] === V.view) S.meta[V.proj] = V.real; }
  /** What was edited in the view (or in a meta written from it) kept as its plan's own; the project's own meta then the view's again. True when something was kept. */
  function rhViewSync() {
    const V = rhV; if (!V || planB) return false; const cur = S.meta && S.meta[V.proj]; if (!cur || cur === V.real) { rhV = null; if (cur) rhViewIn(V.k); return false; }
    const js = (x) => JSON.stringify(x === undefined ? null : x), E = ((V.real.rtaEd || {})[V.k]) || {}, set = { ...(E.set || {}) }, del = { ...(E.del || {}) }, one = { ...(E.one || {}) }; let ch = false;
    const diff = (key, a, b) => { const S1 = { ...(set[key] || {}) }, D1 = { ...(del[key] || {}) }; let c1 = false;
      for (const [it, v] of b) if (!a.has(it) || js(a.get(it)) !== js(v)) { S1[it] = v; delete D1[it]; c1 = true; }
      for (const it of a.keys()) if (!b.has(it)) { delete S1[it]; D1[it] = 1; c1 = true; }
      if (!c1) return; ch = true; if (Object.keys(S1).length) set[key] = S1; else delete set[key]; if (Object.keys(D1).length) del[key] = D1; else delete del[key]; };
    const asMap = (v) => new Map(v && typeof v === 'object' && !Array.isArray(v) ? Object.entries(v) : []), notes = (v) => new Map((Array.isArray(v) ? v : []).filter((n) => n && n.id != null).map((n) => [String(n.id), n]));
    for (const key of RH_MAP) if (cur[key] !== V.E0[key]) diff(key, asMap(V.E0[key]), asMap(cur[key]));
    if (cur.drwNotes !== V.E0.drwNotes) diff('drwNotes', notes(V.E0.drwNotes), notes(cur.drwNotes));
    for (const key of [...RH_ONE, 'plLock']) if (cur[key] !== V.E0[key] && js(cur[key]) !== js(V.E0[key])) { one[key] = cur[key] === undefined ? null : cur[key]; ch = true; }
    if (!ch && cur === V.view) return false;
    const real = {}; for (const key of new Set([...Object.keys(cur), ...Object.keys(V.real)])) { if (RH_KEYS.includes(key)) continue; const inC = key in cur, in0 = key in V.R0; // (what else was changed in the view meanwhile: as it is now; else the project's own, dated since (drwStamp))
      if (inC && (!in0 || cur[key] !== V.R0[key])) real[key] = cur[key]; else if (!inC && in0) continue; else if (key in V.real) real[key] = V.real[key]; }
    for (const key of RH_KEYS) if (key in V.real) real[key] = V.real[key]; // (the project's own Drawing edits: as they were)
    if (ch) { const own = { ...(Object.keys(set).length ? { set } : {}), ...(Object.keys(del).length ? { del } : {}), ...(Object.keys(one).length ? { one } : {}) }, R = { ...(real.rtaEd || {}) }; if (Object.keys(own).length) R[V.k] = own; else delete R[V.k]; if (Object.keys(R).length) real.rtaEd = R; else delete real.rtaEd; }
    S.meta[V.proj] = real; rhV = null; rhViewIn(V.k); return ch;
  }
  { const ph0 = persistHook; persistHook = () => { try { if (!planB) rhViewSync(); } catch (e) { /* never in the way of keeping the settings */ } if (ph0) ph0(); }; } // (before the settings are written)
  /** Each plan its own Undo and Redo on the Drawing: the steps of the plan left kept for when it is shown again. */
  const rhStk = new Map();
  function rhStackSwap(proj, from, to) {
    const take = (A) => { const out = []; for (let i = A.length - 1; i >= 0; i--) if (A[i].project === proj) out.unshift(A.splice(i, 1)[0]); return out; };
    rhStk.set(`${proj}|${from}`, [take(drwUndoStack), take(drwRedoStack)]); const got = rhStk.get(`${proj}|${to}`); if (got) { drwUndoStack.push(...got[0]); drwRedoStack.push(...got[1]); rhStk.delete(`${proj}|${to}`); }
  }
  /** One pole's proposed pole as set on the Drawing (R2), kept on that pole's record, rtaPP { on, off, d, back, at, height, cls, clamp, ll }: the patch
      merged (a value null: taken away), one Undo step, both plans, their numbers and the BOQs made with it. */
  async function rhPoleSet(id, patch, why) {
    const p = points.find((x) => String(x.id) === String(id)); if (!p) return false;
    const lk = tmHooks.locked ? tmHooks.locked(p.id, 'edit') : ''; if (lk) { toast(lk, 6000); return false; }
    const x = { ...(p.rtaPP && typeof p.rtaPP === 'object' ? p.rtaPP : {}), ...patch }; Object.keys(x).forEach((k) => { if (x[k] == null || x[k] === '') delete x[k]; });
    const r = { ...p, updated: new Date().toISOString(), updatedBy: byLine() }; if (Object.keys(x).length) r.rtaPP = x; else delete r.rtaPP;
    const sel = drw && drw.sel; drwUndoPush(why || 'proposed pole', [JSON.parse(JSON.stringify(p))]); LOG.info('rta.pole', { keys: Object.keys(patch || {}).join(',') });
    const ok = await drwRecsPut([r]); if (ok && drw && sel != null && drwEdById(sel)) drwPtTap(sel, null); try { rhRender(); } catch (e) { /* not ready */ }
    return ok;
  }
  /** A pole's proposed pole as set: the project's (7.24, kept by pole in the choice) with its record's own (rtaPP) over it. */
  const rhPole = (c, p) => ({ ...((c && c.pole && c.pole[String(p.id)]) || {}), ...(p && p.rtaPP && typeof p.rtaPP === 'object' ? p.rtaPP : {}) });
  /** Its lat / long left off the proposed poles plan and the merged plan (R3: Plan style, Hide; a pole's own Shown / Hidden over it). */
  const rhNoLL = (c, P) => (P && P.ll === false) || (!(P && P.ll === true) && !!c && c.ll === false);
  /** The points of an export (pts, the project's records as it sees them) in plan (b), with plan (b) in place: theirs, a target's proposed pole for it. */
  const planBPts = (pts) => { const keep = new Set(pts.map((p) => String(p.id))); return points.filter((p) => p.project === S.project && (keep.has(String(p.id)) || (p.rtaOf != null && keep.has(String(p.rtaOf))))).sort((a, b) => (a.created < b.created ? -1 : 1)); };
  /** The proposed poles plan's files (B) beside the RTA plan's (A) in one folder: one already there (the same name and bytes) once; one of the same
      name and other bytes renamed PP_…. → { add: the files to add, ren: Map of a name → its new one (rhJobRen tells the jobs) }. */
  function rhFiles(A, B) {
    const by = new Map(A.map((f) => [f.name, f])), taken = new Set(by.keys()), ren = new Map(), add = [];
    const same = (x, y) => { if (x === y) return true; if (!x || !y || x.length !== y.length) return false; for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return false; return true; };
    B.forEach((f) => { const a = by.get(f.name); if (a && same(a.data, f.data)) return; if (!a && !taken.has(f.name)) { taken.add(f.name); add.push(f); return; }
      let n = `PP_${f.name}`, k = 2; while (taken.has(n)) n = `PP${k++}_${f.name}`; taken.add(n); ren.set(f.name, n); add.push({ ...f, name: n }); });
    return { add, ren };
  }
  /** A job of the proposed poles plan with its pictures renamed (ren: rhFiles'): its photos, its notes' photos, its vicinity maps, the logo. */
  function rhJobRen(job, ren) {
    const r = (x) => (x && x.file && ren.has(x.file) ? { ...x, file: ren.get(x.file) } : x);
    if (job.photos) job.photos = Object.fromEntries(Object.entries(job.photos).map(([id, x]) => [id, r(x)]));
    if (Array.isArray(job.notes)) job.notes = job.notes.map((n) => (n && n.photo ? { ...n, photo: r(n.photo) } : n));
    if (Array.isArray(job.vicinities)) job.vicinities = job.vicinities.map((v) => (v && v.image ? { ...v, image: r(v.image) } : v));
    if (job.logo) job.logo = r(job.logo);
  }
  /** The README's lines on the two plans (JB: the proposed poles plan's planJob; byA: the RTA plan's points by id). */
  function rhReadme(ks, P0, byA, RH, name) {
    const P = P0 || [], own = (p) => ownerNameOf(p) || (rhKind(p) === 'elec' ? 'electric' : markShort(markKey(p) || '_none')), has = (k) => ks.includes(k), n = P.length === 1 ? 'one' : `each of ${P.length}`;
    const what = { a: `the RTA plan (${name}_RTA_PLAN: the cable on the other owners' poles, for the request to attach)`, b: `the proposed poles plan (${name}_PROPOSED_POLES_PLAN: a proposed pole beside ${n} of their poles, carrying the cable instead, for the pole permits; their poles are left off it)`,
      m: `the merged plan (${name}_MERGED_PLAN: the RTA plan and the proposed poles on the same sheets: each of their poles with its RTA attachment, its proposed pole beside it, the cable drawn once; its PMI and the material list's BOQ of all items count both)` };
    return [ks.join() === 'a,b' ? `Two plans from the same survey (Plan style \u203a Hard to acquire RTA), for the two permits: the RTA plan (${name}_RTA_PLAN: the cable on the other owners' poles, for the request to attach) and the proposed poles plan (${name}_PROPOSED_POLES_PLAN: a proposed pole beside ${P.length === 1 ? 'one' : `each of ${P.length}`} of their poles, carrying the cable instead, for the pole permits; their poles are left off it). Every title block says which plan it is (RTA PLAN, PROPOSED POLES PLAN). ${RH === 'two' ? 'Each plan is in its own folder (RTA_PLAN, PROPOSED_POLES_PLAN) with its pictures and its PDF: unzip each folder as it is.' : 'Both plans side by side in this folder; one PDF of the sheets, the RTA plan first, a bookmark for each.'} The material list (Export \u203a Material list) has the RTA plan's BOQ, the proposed poles plan's and one of all items.` : `${ks.length > 1 ? `${ks.length === 2 ? 'Two' : 'Three'} plans` : 'One plan'} from the same survey (Plan style \u203a Hard to acquire RTA): ${ks.map((k) => what[k]).join('; ')}. Every title block says which plan it is (${ks.map((k) => RH_WORD[k]).join(', ')}). ${RH === 'two' ? `Each plan is in its own folder (${ks.map((k) => ({ a: 'RTA_PLAN', b: 'PROPOSED_POLES_PLAN', m: 'MERGED_PLAN' })[k]).join(', ')}) with its pictures and its PDF: unzip each folder as it is.` : ks.length > 1 ? `The plans side by side in this folder; one PDF of the sheets, ${ks.map((k) => RH_NAME[k]).join(', then ')}, a bookmark for each.` : ''} The material list (Export \u203a Material list) has the RTA plan's BOQ, the proposed poles plan's and one of all items${has('m') ? ' (the merged plan\'s)' : ''}.`, // (the two plans: as before)
      ...(P.length ? ['Proposed poles (beside: their pole, its owner; along the cable from it; the proposed pole\'s latitude, longitude):', ...P.map((x) => { const p = byA.get(String(x.of)) || {}; return `  beside ${p.poleId || '(no ID)'} (${own(p)}): ${x.d.toFixed(2)} m ${x.back ? 'behind' : 'ahead'}${x.short ? ' (less than set: its span is short)' : ''} \u00b7 ${x.lat.toFixed(6)}, ${x.lon.toFixed(6)}`; }), ''] : [])];
  }
  /** One PDF to print, each plan its own: the RTA plan's (with the CEF plans and the splicing details), the proposed poles plan's and ((the merged
      plan) when made) the merged plan's, in one ZIP (in the ZIP of Several at once as they are). */
  async function rhOnePdfTwo(pdfFiles, cefFiles) {
    const own = !xCollect; if (own) xCollect = [];
    const SUF = { a: '_RTA', b: '_PROPOSED_POLES', m: '_MERGED' }, SAY = { a: 'The RTA plan: its sheets on A3 (and the CEF plans, the splicing details), to print', b: 'The proposed poles plan: its sheets on A3, to print', m: 'The merged plan: its sheets on A3, to print' };
    try { let first = true; for (const k of ['a', 'b', 'm']) { const F = pdfFiles.filter((f) => f.plan === k); if (!F.length) continue; await onePdfFinish(F, first ? cefFiles : [], { suffix: SUF[k], ...(first ? {} : { noSpl: true }) }); first = false; } }
    finally {
      if (own) { const got = xCollect; xCollect = null;
        if (got.length) { const parts = []; for (const g of got) parts.push({ name: g.name, data: new Uint8Array(await g.blob.arrayBuffer()) });
          resultInside = got.map((g) => ['PDF', g.name, SAY[/_MERGED_/.test(g.name) ? 'm' : /_PROPOSED_POLES_/.test(g.name) ? 'b' : 'a']]);
          offerResult(new Blob(C.makeZipParts(parts), { type: 'application/zip' }), `${fileBase()}_PLANS.zip`); } }
    }
  }
  /** The RTA rows of a plan's BOQ (the PMI's rule: an existing pole, not Globe's, with an owner): [[item, size, for, qty, ids]]. */
  function rhRtaRows(pts) {
    const m = new Map(); pts.forEach((p) => { if (elemOf(p) !== 'Pole' || ['Proposed', 'New'].includes(p.status) || postOf(p) || isGlobePole(p)) return; const ow = String((p.boq && p.boq.owner) || '').trim().toUpperCase(); if (!ow) return;
      const k = /CONVERGE/.test(ow) ? 'CONVERGE' : /ELECTRIC|COOP|POWER/.test(ow) ? 'LOCAL COOP' : /PLDT/.test(ow) ? 'PLDT' : ow.slice(0, 24); (m.get(k) || m.set(k, []).get(k)).push(p.poleId || '(no ID)'); });
    return [...m].sort((a, b) => a[0].localeCompare(b[0])).map(([k, ids]) => ['Attachment (RTA)', k, 'Existing pole', ids.length, ids.join(', ')]);
  }
  /** The material list with the strategy: three BOQs (the RTA plan's, the proposed poles plan's, all items: each item at the larger of its two
      quantities) and each plan's survey quantities and theirs, in one Excel. */
  function rhBoq(ptsA, PR, st) {
    const one = (pts) => { const T = boqTable(pts, null); return { pts, T, rows: [...rhRtaRows(pts), ...T.rows.map((r) => r.cells)], qs: qtySheet(pts, st), Q: surveyQty(pts) }; };
    const A = one(ptsA), B = inPlanB(() => one(planBPts(ptsA))), when = fmtTime(new Date().toISOString());
    const head = (t, n) => [[{ v: `${t.toUpperCase()} \u2014 ${S.project}`, s: st.title }], [{ v: 'Generated', s: st.label }, when], [{ v: 'Records', s: st.label }, n], []];
    const sheet = (X, nm, w) => { const rows = head(`${X.T.title} \u00b7 ${w}`, X.pts.length).concat([['Item', 'Size / type', 'For / status', 'Quantity', 'IDs'].map((v) => ({ v, s: st.header }))]);
      X.rows.forEach((c) => rows.push(c.map((v, ci) => (ci === 3 ? { v, s: st.center } : v)))); X.T.notes.forEach((n, k) => { if (!k || n.tone === 'bad') rows.push([]); rows.push([{ v: n.t, s: n.tone === 'bad' ? st.bad : st.info }]); });
      return { name: nm, cols: [18, 16, 22, 10, 70], rows, freezeRow: 5 }; };
    const key = (c) => `${c[0]}\u0001${c[1]}\u0001${c[2]}`, cellOf = new Map([...A.rows, ...B.rows].map((c) => [key(c), c]));
    const ALL = C.rta.all(A.rows.map((c) => [key(c), c[3]]), B.rows.map((c) => [key(c), c[3]]));
    const allRows = head(`${A.T.title} \u00b7 all items`, A.pts.length).concat([['Item', 'Size / type', 'For / status', 'RTA plan', 'Proposed poles plan', 'All items'].map((v) => ({ v, s: st.header }))],
      ALL.map(([k, a, b, x]) => { const c = cellOf.get(k); return [c[0], c[1], c[2], { v: a, s: st.center }, { v: b, s: st.center }, { v: x, s: st.center }]; }), [[]],
      [[{ v: 'All items: each item at the larger of its quantities in the two plans: what either plan needs (the cable and the items on both plans once, the RTA attachments from the RTA plan, the proposed poles from the proposed poles plan). Plan style \u203a Hard to acquire RTA.', s: st.info }]]);
    const QA = C.rta.all(A.Q.rows.map((r) => [r[0], r[1]]), B.Q.rows.map((r) => [r[0], r[1]])), qOf = new Map([...B.Q.rows, ...A.Q.rows].map((r) => [r[0], r]));
    const qAll = [[{ v: `SURVEY QUANTITIES \u00b7 ALL ITEMS \u2014 ${S.project}`, s: st.title }], [{ v: 'Each code at the larger of its two plans\u2019 quantities (a text: the RTA plan\u2019s).', s: st.info }], [], ['Code', 'RTA plan', 'Proposed poles plan', 'All items', 'Unit', 'What it counts'].map((v) => ({ v, s: st.header })),
      ...QA.map(([c, a, b, x]) => { const r = qOf.get(c) || []; const n = (v) => (typeof v === 'number' ? { v, s: st.center } : v); return [{ v: c, s: st.label }, n(a), n(b), n(x), r[2] || '', r[3] || '']; })];
    const parts = PR.buildXlsxParts([sheet(A, 'BOQ RTA plan', 'RTA plan'), sheet(B, 'BOQ proposed poles', 'proposed poles plan'), { name: 'BOQ all items', cols: [18, 16, 22, 12, 14, 12], rows: allRows, freezeRow: 5 },
      { ...A.qs, name: 'Quantities RTA plan' }, { ...B.qs, name: 'Quantities proposed poles' }, { name: 'Quantities all items', cols: [24, 12, 14, 12, 10, 70], rows: qAll, freezeRow: 4 }, exporterSheet(st)]);
    LOG.info('export.boq', { records: ptsA.length, plan: -1, rta: 3 });
    offerResult(new Blob(parts, { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), fileBase() + '_BOQ.xlsx');
  }
  /** A plan's title blocks say which plan it is (k: 'a' the RTA plan, 'b' the proposed poles' plan): its project type (every title block and the
      title sheet), and on a client's template its sheet title and plan kind too. */
  function rhTitles(v, k, client) {
    const w = RH_WORD[k]; if (!w) return; const j = (x) => [typeof x === 'string' ? x : '', w].filter(Boolean).join(' - ');
    v.PROJECT_TYPE = j(v.PROJECT_TYPE); if (!client) return; v.LINK = j(v.LINK); v.PLAN_KIND = j(v.PLAN_KIND || 'AFI PLAN');
    if (v.SHEET_TITLE && typeof v.SHEET_TITLE === 'object') v.SHEET_TITLE = { ...v.SHEET_TITLE, '*': j(v.SHEET_TITLE['*'] || 'ROUTE PLAN') };
  }  /** The poles on the cable (recs: the project's records; L, F: its links and RUNs): a span, a new RUN, a pull-off's or cross-over's messenger. */
  function rhOnCable(recs, L, F) {
    const on = new Set(); (L || []).forEach((l) => { if (Array.isArray(l)) { on.add(String(l[0])); on.add(String(l[1])); } });
    (F || []).forEach((f) => { if (f && !f.ex && Array.isArray(f.path) && f.path.length > 1) f.path.forEach((id) => on.add(String(id))); });
    recs.forEach((j) => { if (isJn(j) && Array.isArray(j.att)) j.att.forEach((id) => on.add(String(id))); }); return on;
  }
  /** Plan style › Hard to acquire RTA (an As-Plan project's; hidden otherwise): on or off; whose poles (the electric poles always; a chip for each
      other owner with poles on the cable, its count); the distance; the proposed poles' size; the card's line. */
  function rhRender() {
    const box = $('stHard'); if (!box) return; const ok = !!S.project && !isAcc() && svPurpose() === 'As-plan'; box.hidden = !ok; if (!ok) return;
    const c = rhCfg(), recs = projPoints(), on = rhOnCable(recs, links(), fibers()), cnt = new Map(), set = (t) => { const x = box.querySelector(':scope > summary .secsum'); if (x) x.textContent = t; };
    recs.forEach((p) => { const k = rhKind(p); if (k && on.has(String(p.id))) cnt.set(k, (cnt.get(k) || 0) + 1); });
    $('rhOn').checked = !!c; ['rhOwnRow', 'rhDRow', 'rhSzRow', 'rhLLRow'].forEach((id) => { $(id).hidden = !c; });
    if (!c) { set('Off: the RTA plan only'); $('rhSay').textContent = 'On: the Drawing shows each plan (its switch), Export makes both (one PDF or each its own), or the merged plan (both on the same sheets), and the material list three BOQs: the RTA plan\u2019s, the proposed poles plan\u2019s and all items.'; return; }
    const ow = $('rhOwners'); ow.textContent = '';
    const chip = (k, t, pressed, fixed) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip small'; b.dataset.k = k; b.setAttribute('aria-pressed', String(pressed)); if (fixed) { b.disabled = true; b.title = 'Electric poles: always'; } b.textContent = t; ow.appendChild(b); };
    chip('elec', `Electric (${cnt.get('elec') || 0})`, true, true);
    [...cnt.keys()].filter((k) => k !== 'elec').sort().forEach((k) => chip(k, `${chipName(k).replace(/ poles$/, '')} (${cnt.get(k)})`, c.tel.includes(k), false));
    $('rhD').querySelectorAll('.chip').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.v === c.d))); $('rhDO').textContent = `${c.d} m`;
    const auto = rhSize({ size: {} }, recs), fill = (id, k, nm) => { const el = $(id), L = boqList(k) || []; el.textContent = ''; el.add(new Option(auto[k] ? `${nm}: ${auto[k]} (as your proposed poles)` : `${nm}: not set`, '')); L.forEach((x) => el.add(new Option(`${nm}: ${x}`, x))); if (c.size[k] && !L.includes(c.size[k])) el.add(new Option(`${nm}: ${c.size[k]}`, c.size[k])); el.value = c.size[k] || ''; };
    fill('rhH', 'height', 'Height'); fill('rhCls', 'cls', 'Class'); fill('rhClamp', 'clamp', 'Clamp');
    const T = rhTargets(recs, links(), fibers(), c), by = new Map(); recs.forEach((p) => { if (T.has(p.id)) { const k = rhKind(p); by.set(k, (by.get(k) || 0) + 1); } });
    const parts = [...by].map(([k, n]) => `${k === 'elec' ? 'electric' : markShort(k)} ${n}`).join(', ');
    $('rhLL').querySelectorAll('.chip').forEach((b) => b.setAttribute('aria-pressed', String((b.dataset.v === '1') === c.ll))); // ((beta 7.26, RTA plans editable) R3
    set(T.size ? `On \u00b7 ${T.size} pole${T.size === 1 ? '' : 's'} (${parts}) \u00b7 ${c.d} m beside${c.ll ? '' : ' \u00b7 their lat / long hidden'}` : 'On \u00b7 no other owner\u2019s pole on the cable yet');
    $('rhSay').textContent = `The Drawing shows each plan (its switch at the top: RTA plan, Proposed poles, Merged). Export \u203a Plan drawing makes both (one PDF, the RTA plan first, or each its own), and the merged plan if you like (their poles and the proposed poles on the same sheets), or the merged plan only; the material list has three BOQs: the RTA plan\u2019s, the proposed poles plan\u2019s and all items (the merged plan\u2019s).`;
  }
  $('rhOn').addEventListener('change', () => rhSave({ on: $('rhOn').checked }));
  $('rhOwners').addEventListener('click', (e) => { const b = e.target.closest('.chip'); const c = rhCfg(); if (!b || b.disabled || !c) return; const t = new Set(c.tel); if (t.has(b.dataset.k)) t.delete(b.dataset.k); else t.add(b.dataset.k); rhSave({ tel: [...t] }); });
  $('rhD').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) rhSave({ d: +b.dataset.v }); });
  $('rhLL').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) rhSave({ ll: b.dataset.v === '1' ? undefined : false }); }); // ((beta 7.26, RTA plans editable) R3: Show (as before) or Hide
  [['rhH', 'height'], ['rhCls', 'cls'], ['rhClamp', 'clamp']].forEach(([id, k]) => $(id).addEventListener('change', () => { const r = pmeta().rtaHard || {}, sz = { ...(r.size || {}) }; if ($(id).value) sz[k] = $(id).value; else delete sz[k]; rhSave({ size: sz }); }));
  /** Export › Plan drawing › Both plans (the strategy on): one PDF (the RTA plan first) or each plan its own; kept on this phone (S.exp.rtaPlans). */
  function rhXRender() {
    const row = $('dxfPlansRow'); if (!row) return; const on = !!rhCfg() && dxfMode() === 'tpl' && drawOn() && !isAcc(); row.hidden = !on; if (!on) return;
    const v = ['two', 'merged'].includes(S.exp.rtaPlans) ? S.exp.rtaPlans : 'one', mg = S.exp.rtaMerge === true; // ((the merged plan) alone, or with the two plans: Also the merged plan)
    $('dxfPlans').querySelectorAll('.chip').forEach((b) => { const k = b.dataset.v === v; b.setAttribute('aria-checked', String(k)); b.tabIndex = k ? 0 : -1; });
    $('dxfPlansMRow').hidden = v === 'merged'; $('dxfPlansM').checked = mg;
    const M = 'the merged plan: their poles with their RTA attachment and a proposed pole beside each, the cable drawn once (its BOQ: all items)';
    $('dxfPlansHint').textContent = v === 'merged' ? `One plan, ${M}. Each title block says MERGED PLAN.` : v === 'one' ? `The RTA plan\u2019s sheets, then the proposed poles plan\u2019s${mg ? ', then the merged plan\u2019s' : ''}, in one PDF; the AutoCAD files side by side. Each title block says which plan.` : `Each plan its own PDF, and its AutoCAD file and pictures in its own folder: one for the request to attach, one for the pole permits${mg ? `, and ${M}` : ''}.`;
  }
  $('dxfPlans').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; S.exp.rtaPlans = ['two', 'merged'].includes(b.dataset.v) ? b.dataset.v : 'one'; persist(); rhXRender(); LOG.info('export.rta.choice', { v: S.exp.rtaPlans }); });
  $('dxfPlansM').addEventListener('change', () => { S.exp.rtaMerge = $('dxfPlansM').checked; persist(); rhXRender(); LOG.info('export.rta.merge', { on: S.exp.rtaMerge }); }); // ((the merged plan) with the two plans)
  /* The Drawing: the plan shown (its switch at the top: RTA plan, Proposed poles), drawn with plan (b) in place when it is the proposed poles' (openDrawing,
     its numbers, the plan preview); the proposed poles plan is looked at only: Edit and Edit route go back to the RTA plan (the proposed poles follow
     it). A pole's proposed pole (its distance, its side, put in or left out) on the information line, when the pole is tapped (either plan). */
  const rhShow = new Map(); // project → 'b' while the Drawing shows the proposed poles plan
  const rhShowK = () => { const k = rhShow.get(S.project); return rhCfg() && (k === 'b' || k === 'm') ? k : 'a'; }; // ((the merged plan) 'm')
  const rhDrw = (fn) => (drw && (drw.plan === 'b' || drw.plan === 'm') ? inPlanB(fn, drw.plan) : fn());
  function rhSwRender() {
    const sw = $('drawPlanSw'); if (!sw) return; sw.hidden = !drw || !rhCfg(); if (sw.hidden) return;
    sw.querySelectorAll('button').forEach((b) => b.setAttribute('aria-checked', String(b.dataset.v === (drw.plan || 'a'))));
  }
  function drwPlanAB(k, again) {
    if (!drw) return; const k2 = (k === 'b' || k === 'm') && rhCfg() ? k : 'a'; if (!again && (drw.plan || 'a') === k2) return;
    const sel = drw.sel, k1 = drw.plan || 'a'; rhShow.set(S.project, k2); if (k1 !== k2) rhStackSwap(S.project, k1, k2); // ((beta 7.26, RTA plans editable) each plan its own Undo; Edit stays on (the plan shown is edited))
    if (k2 !== 'a' && drwEd) drwEditSet(false); // (Edit route: the survey's route, on the RTA plan)
    drwPhStop(); openDrawing(true, drw && drw.view); if (sel != null && drw && drwEdById(sel)) drwPtTap(sel, null);
    LOG.info('draw.rta', { plan: k2, again: !!again });
  }
  $('drawPlanSw').addEventListener('click', (e) => { const b = e.target.closest('button[data-v]'); if (b) drwPlanAB(b.dataset.v); });
  /** A pole tapped on the Drawing, with the strategy: its proposed pole on the information line (either plan): its distance and side, closer,
      further, the other side; another owner's pole: put in or left out. ((beta 7.26, RTA plans editable) R2: its details too: its height, class and
      clamp (the lists of a pole's size), its lat / long shown or hidden on the proposed poles plan and the merged plan; kept on its pole's record:
      rhPoleSet; a place by hand (dragged on the Drawing) back to its distance and side.) */
  function rhInfo(p, info) {
    const c = rhCfg(); if (!c || !drw || !p) return;
    const own = p.rtaOf != null ? points.find((x) => String(x.id) === String(p.rtaOf)) : p, k = rhKind(own); if (!own || !k) return;
    const id0 = String(own.id), P = rhPole(c, own), on = k === 'elec' || P.on || (c.tel.includes(k) && !P.off) ? rhOnCable(projPoints(), links(), fibers()).has(id0) : false;
    const box = document.createElement('span'); box.className = 'rhinfo';
    const btn = (t, f, lbl, pressed) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn small'; b.textContent = t; if (lbl) { b.setAttribute('aria-label', lbl); b.title = lbl; } if (pressed != null) b.setAttribute('aria-pressed', String(pressed)); b.addEventListener('click', (e) => { e.stopPropagation(); f(); }); box.appendChild(b); return b; };
    if (on) {
      const d = Number.isFinite(+P.d) && +P.d > 0 ? Math.min(RH_DMAX, +P.d) : c.d, hand = Array.isArray(P.at);
      info.append(` \u00b7 ${p.rtaOf != null ? `proposed pole beside ${own.poleId || '(no ID)'}` : 'its proposed pole (Proposed poles, Merged)'}: ${hand ? `placed by hand, ${(+p.rtaD || 0).toFixed(1)} m from it` : `${d} m ${P.back ? 'behind' : 'ahead'} along the cable`}`);
      btn('\u2212', () => rhPoleSet(id0, { d: Math.max(0.5, d - 0.5), at: null }), 'Closer to its pole (0.5 m)'); btn('+', () => rhPoleSet(id0, { d: Math.min(RH_DMAX, d + 0.5), at: null }), 'Further from its pole (0.5 m)');
      btn('Other side', () => rhPoleSet(id0, { back: P.back ? null : true, at: null }), 'The other way along the cable');
      // its size, as a pole's size is chosen (the BOQ lists), each its own or as the plan's
      const sz = rhSize(c), pick = (key, nm) => { const el = document.createElement('select'), L = boqList(key) || []; el.className = 'rhsel'; el.setAttribute('aria-label', `${nm} of the proposed pole`);
        el.add(new Option(`${nm}: ${sz[key] || 'not set'} (as set)`, '')); L.forEach((x) => el.add(new Option(`${nm}: ${x}`, x))); if (P[key] && !L.includes(P[key])) el.add(new Option(`${nm}: ${P[key]}`, P[key])); el.value = P[key] || '';
        el.addEventListener('click', (e) => e.stopPropagation()); el.addEventListener('change', () => rhPoleSet(id0, { [key]: el.value || null }, `proposed pole ${nm.toLowerCase()}`)); box.appendChild(el); };
      pick('height', 'Height'); pick('cls', 'Class'); pick('clamp', 'Clamp');
      const hid = rhNoLL(c, P); btn(hid ? 'Lat / long: hidden' : 'Lat / long: shown', () => rhPoleSet(id0, { ll: hid ? (c.ll ? null : true) : (c.ll ? false : null) }, 'proposed pole lat / long'), hid ? 'Show its lat / long on the proposed poles plan and the merged plan' : 'Hide its lat / long on the proposed poles plan and the merged plan', !hid);
      if (hand) btn('Back to its distance', () => rhPoleSet(id0, { at: null }), 'Placed again at its distance along the cable');
      if (k !== 'elec') btn('No proposed pole', () => rhPoleSet(id0, { on: null, off: c.tel.includes(k) || null }), 'Its RTA only');
    } else if (rhOnCable(projPoints(), links(), fibers()).has(id0)) btn('Proposed pole beside it', () => rhPoleSet(id0, { on: true, off: null }), 'Plan a proposed pole beside this pole too');
    if (box.childNodes.length) info.appendChild(box);
  }


  /** Hide (on) or show again (off) records: saved at once (Show in exports, in the record, takes a Hide back). Returns how many changed. */
  async function xHideSet(ids, on) {
    let n = 0; const now = new Date().toISOString();
    for (const id of ids) {
      const p = points.find((x) => x.id === id); if (!p || !!p.xHide === on) continue;
      const lk = tmHooks.locked ? tmHooks.locked(id, 'edit') : ''; if (lk) { toast(lk, 6500); break; }
      const rec = { ...p, updated: now, updatedBy: byLine() }; if (on) rec.xHide = true; else delete rec.xHide;
      try { await dbPut('points', rec); } catch (e) { toast('Could not save: try again', 3500); break; }
      const i = points.findIndex((x) => x.id === id); if (i >= 0) points[i] = rec; n++;
    }
    if (n) { changedAfterApproval(S.project, 'record'); renderPoles(); renderEdXHide();
      if (stack.includes('drawing') && drw && drw.project === S.project) openDrawing(true, drw.view ? { ...drw.view } : null); } // (beta 6.2: the Drawing under the record, drawn anew where it was)
    return n;
  }
  /** beta 6.2: recs without the records hidden from the exports (of any project: Photos for AI training, All projects). */
  function xNotHidden(recs) { const on = new Map(), hid = (p) => { if (!p.xHide) return false; if (!on.has(p.project)) on.set(p.project, onCableIds(p.project)); return !on.get(p.project).has(String(p.id)); }; return recs.filter((p) => !hid(p)); }
  /** beta 6.2: the Drawing's chip: how many poles are hidden from the exports (so not on the plan); a tap opens the one, or the Records
      list of them (its search "not exported"), where each opens with Show in exports. */
  function drwXHid() {
    const b = $('drawXHid'); if (!b) return; const ids = isAcc() ? [] : [...xHiddenIds()], n = ids.length; b.hidden = !n; if (!n) return;
    const one = n === 1 ? points.find((p) => p.id === ids[0]) : null, t = one ? `${looseName(one)} is hidden from the exports, so not on the plan: open its record` : `${n} poles are hidden from the exports, so not on the plan: list them`;
    b.querySelector('span').textContent = `${n} hidden (not exported)`; b.setAttribute('aria-label', t); b.title = t;
  }
  $('drawXHid').addEventListener('click', () => { const ids = [...xHiddenIds()]; if (!ids.length) return; if (ids.length === 1) { openEditorFor(ids[0]); return; } $('listSearch').value = 'not exported'; renderList(); openSheet('list'); });
  function xLeave(ids) { // Leave: these poles are not asked about again (those of before that are still on no cable stay)
    const L = new Set(loosePoles().map((p) => String(p.id))), keep = (pmeta().xLeft || []).map(String).filter((id) => L.has(id));
    S.meta = S.meta || {}; S.meta[S.project] = { ...pmeta(), xLeft: [...new Set(keep.concat(ids.map(String)))] }; persist();
  }
  function looseName(p) { return (p && (recName(p) || p.poleId)) || '(no ID)'; }
  /** The question: Fix, Hide or Leave (✕, Esc, Back: no export). pick / pl: what Export was opened for (a card; Export the plan). */
  async function looseAsk(N, pick, pl) {
    const n = N.length, ids = N.map((p) => p.id), it = n === 1 ? 'it' : 'them';
    const go = () => { exportPick = pick; planExport = pl; xGo = true; $('exportBtn').click(); };
    LOG.info('export.loose', { n });
    // beta 6.7 (UX step 3): Fix now · Leave them out of the files · Export as they are (were Fix, Hide, Leave); the same three answers
    const v = ask(`${n} pole${n === 1 ? '' : 's'} on no cable`, N.slice(0, 6).map(looseName).join(' · ') + (n > 6 ? ` +${n - 6} more` : ''), [
      { label: `Fix now: put ${it} on a cable, one at a time on the map`, caption: 'Fix now', sub: 'on the map', value: 'fix', primary: true, tile: true, icon: 'i-wrench' },
      { label: `Leave ${it} out of the files: not exported`, caption: `Leave ${it} out of the files`, sub: 'not exported', value: 'hide', tile: true, icon: 'i-eyeoff' },
      { label: `Export ${it} as ${n === 1 ? 'it is' : 'they are'}, on no cable`, caption: n === 1 ? 'Export as it is' : 'Export as they are', sub: 'on no cable', value: 'leave', tile: true, icon: 'i-check' },
      { label: 'Cancel', value: null, x: true }]);
    requestAnimationFrame(() => { const b = $('askBox').querySelector('.btn.tile.primary'); if (b && !$('askBox').hidden) b.focus({ preventScroll: true }); });
    const a = await v;
    if (a === 'leave') { xLeave(ids); go(); }
    else if (a === 'hide') { const k = await xHideSet(ids, true); if (k) toast(`${k === 1 ? looseName(N[0]) : `${k} poles`} left out of the files (Show in exports, in ${k === 1 ? 'its' : 'each'} record, takes ${k === 1 ? 'it' : 'one'} back)`, 5000); go(); }
    else if (a === 'fix') xfStart(ids, pick, pl);
  }
  /* ---- Fix: the walk ---- */
  function xfOn(id) { return onCableIds().has(String(id)); }
  function xfStart(ids, pick, pl) {
    xfStop(); closeAll().then(() => {
      if (!routeMode) $('routeBtn').click(); // (its own checks: an accepted task, fewer than two poles)
      if (!routeMode) return;
      xf = { ids: ids.slice(), i: 0, pick, pl, proj: S.project, on0: false, t: 0, adv: 0 };
      document.body.classList.add('xfix'); $('xfBar').hidden = false;
      xfGo(0);
      rtHint('Drag the cable’s ○ onto the ringed pole, or hold the cable, then drag', 6000);
      requestAnimationFrame(() => $('xfBar').focus({ preventScroll: true }));
    });
  }
  function xfStop() {
    if (xf) { clearTimeout(xf.t); clearTimeout(xf.adv); } xf = null;
    $('xfBar').hidden = true; document.body.classList.remove('xfix'); if (xfLayer) xfLayer.clearLayers();
  }
  /** The RUN nearest the pole (existing cables too) and its span there: the one lit, whose handles show. */
  function xfNear(p) {
    const by = new Map(routePts().map((q) => [q.id, q])), xy = xyOf(p.lat), Q = xy(p); let best = null;
    fibers().forEach((f) => { for (let k = 1; k < f.path.length; k++) { const A = by.get(f.path[k - 1]), B = by.get(f.path[k]); if (!A || !B) continue; const d = projOn(Q, [xy(A), xy(B)]).d; if (!best || d < best.d) best = { d, n: f.n, a: A, b: B }; } });
    return best;
  }
  /** The part of the map no bar or panel covers (screen pixels). */
  function xfOpen() {
    const mr = $('map').getBoundingClientRect(), o = { l: mr.left, t: mr.top, r: mr.right, b: mr.bottom }, fb = $('xfBar').getBoundingClientRect();
    if (!$('xfBar').hidden && fb.height) o.t = Math.max(o.t, fb.bottom + 8);
    ['rtBar', 'routeBar'].forEach((id) => { const e = $(id); if (!e || e.hidden || !e.offsetWidth) return; const pr = e.offsetParent ? e.offsetParent.getBoundingClientRect() : { left: 0, top: 0 }; // (where it stands, not where its slide-in is)
      if (deskOn()) o.r = Math.min(o.r, pr.left + e.offsetLeft); else o.b = Math.min(o.b, pr.top + e.offsetTop); });
    return o;
  }
  /** The pole in the middle of the open map, zoomed in so the cable near it is in view (its handle is on the span's middle). */
  function xfView(p, nr) {
    const o = xfOpen(), mr = $('map').getBoundingClientRect(), w = Math.max(120, o.r - o.l - 48), h = Math.max(120, o.b - o.t - 48);
    let z = 18;
    if (nr) z = map.getBoundsZoom(L.latLngBounds([nr.a, nr.b].flatMap((q) => [[q.lat, q.lon], [2 * p.lat - q.lat, 2 * p.lon - q.lon]])), false, L.point(Math.max(0, mr.width - w), Math.max(0, mr.height - h)));
    z = Math.max(17, Math.min(19, map.getMaxZoom() || 19, z));
    const sz = map.getSize(), c = map.project([p.lat, p.lon], z).subtract(L.point((o.l + o.r) / 2 - mr.left - sz.x / 2, (o.t + o.b) / 2 - mr.top - sz.y / 2)); // (the view's middle is the map's own: its size as Leaflet has it)
    map.setView(map.unproject(c, z), z, { animate: false });
  }
  function xfRing(p) {
    if (!xfLayer) xfLayer = L.layerGroup().addTo(map); xfLayer.clearLayers(); if (!p) return;
    L.circleMarker([p.lat, p.lon], { radius: 22, color: '#f08c00', weight: 3, fill: false, interactive: false, className: 'target-ring' }).addTo(xfLayer);
    L.circleMarker([p.lat, p.lon], { radius: 15, color: '#f08c00', weight: 3, fill: false, interactive: false }).addTo(xfLayer);
  }
  /** Go to pole i of the walk: ringed and picked (its options in the bar), the RUN nearest it lit with its handles. */
  function xfGo(i) {
    if (!xf) return; clearTimeout(xf.adv); xf.adv = 0;
    xf.ids = xf.ids.filter((id) => points.some((p) => p.id === id && p.project === xf.proj)); if (!xf.ids.length) { xfFinish(); return; } // (one deleted meanwhile)
    xf.i = Math.max(0, Math.min(xf.ids.length - 1, i)); const id = xf.ids[xf.i], p = points.find((x) => x.id === id), nr = xfNear(p);
    xf.on0 = xfOn(id);
    if (fibAdd == null && !rtTools) { const was = routeSel; routeSel = id; spanSel = null; rtPop = null; fibSel = nr ? nr.n : fibSel; routeRefresh([was, id]); }
    xfView(p, nr); xfRing(p); xfRender();
  }
  function xfRender() {
    if (!xf) return; const id = xf.ids[xf.i], p = points.find((x) => x.id === id), nm = looseName(p), on = xfOn(id), hid = !on && !!(p && p.xHide);
    $('xfNow').innerHTML = `${xf.i + 1} of ${xf.ids.length} · <b>${hEsc(nm)}</b>${on ? ' <span class="ok">✓ on a cable</span>' : hid ? ' <span class="off">left out</span>' : ''}`;
    $('xfPrev').disabled = xf.i === 0; $('xfNext').disabled = xf.i >= xf.ids.length - 1;
    const hb = $('xfHide'); hb.hidden = on; hb.querySelector('use').setAttribute('href', hid ? '#i-eye' : '#i-eyeoff'); hb.querySelector('span').textContent = hid ? 'Put back' : 'Leave out'; // (beta 6.7, UX step 3: were Hide, Show)
    hb.setAttribute('aria-label', hid ? `Put ${nm} back in the files` : `Leave ${nm} out of the files`); hb.title = hb.getAttribute('aria-label');
  }
  function xfSoon() { if (xf && !xf.t) xf.t = setTimeout(xfCheck, 0); }
  /** After each change to the route: the pole now on a cable moves the walk to the next pole on no cable (a moment later). */
  function xfCheck() {
    if (!xf) return; xf.t = 0; if (xf.proj !== S.project) { xfStop(); return; }
    const id = xf.ids[xf.i], now = xfOn(id);
    if (now && !xf.on0) { xf.on0 = true; const p = points.find((x) => x.id === id); if (p && p.xHide) xHideSet([id], false); clearTimeout(xf.adv); xf.adv = setTimeout(xfNextOpen, 1300); }
    else if (!now) { xf.on0 = false; if (xf.adv) { clearTimeout(xf.adv); xf.adv = 0; } } // (Undo: it stays)
    xfRender();
  }
  /** The next pole of the walk still on no cable and not hidden (after this one, round to the first), else the end. */
  function xfNextOpen() {
    if (!xf) return; xf.adv = 0; const n = xf.ids.length;
    for (let k = 1; k <= n; k++) { const j = (xf.i + k) % n, id = xf.ids[j], p = points.find((x) => x.id === id); if (p && !p.xHide && !xfOn(id)) { xfGo(j); return; } }
    xfFinish();
  }
  /** The end (every pole on a cable or hidden), Done, or Route closed: Back to Export? */
  async function xfFinish() {
    if (!xf) return; const X = xf; xfStop();
    const on = X.ids.filter(xfOn).length, hid = X.ids.filter((id) => !xfOn(id) && (points.find((p) => p.id === id) || {}).xHide).length, rest = X.ids.length - on - hid;
    const v = await ask(rest ? 'Back to Export?' : 'Done. Back to Export?', [on ? `${on} put on a cable` : '', hid ? `${hid} left out` : '', rest ? `${rest} still on no cable` : ''].filter(Boolean).join(' · '),
      [{ label: 'Not now', value: false }, { label: 'Export', value: true, primary: true, icon: 'i-export' }]);
    if (!v || S.project !== X.proj) return;
    if (routeMode) setRouteMode(false);
    exportPick = X.pick; planExport = X.pl; $('exportBtn').click();
  }
  $('xfPrev').addEventListener('click', () => { if (xf) xfGo(xf.i - 1); });
  $('xfNext').addEventListener('click', () => { if (xf) xfGo(xf.i + 1); });
  $('xfDone').addEventListener('click', () => xfFinish());
  $('xfHide').addEventListener('click', async () => {
    if (!xf) return; const id = xf.ids[xf.i], p = points.find((x) => x.id === id); if (!p) return; const on = !p.xHide;
    if (!(await xHideSet([id], on)) || !xf) return;
    if (!on) { xfRender(); toast(`${looseName(p)} is back in the files`, 2500); return; }
    toast(`${looseName(p)} left out of the files`, 2500); xfNextOpen();
  });
  /** The record: "Hidden from the exports" with Show in exports (a survey record hidden and on no cable). */
  function renderEdXHide() {
    const box = $('edXHide'); if (!box) return;
    const p = ed && ed.mode === 'edit' ? points.find((x) => x.id === ed.id) : null;
    box.hidden = !(p && !isAcc(p.project) && p.xHide && !onCableIds(p.project).has(String(p.id)));
    const way = ppWay(p); $('edPP').hidden = !(way || (p && ed.status === 'Proposed' && ppCan(p))); $('edPP').querySelector('span').textContent = way ? `Used in place of the new pole ${way}.` : 'A proposed pole. Is there a pole here on site?'; $('edPPUse').textContent = way ? `Put ${way} back` : 'Use an existing pole'; // (beta 7.82; the way back: beta 7.83, gap N12)
  }
  $('edPPUse').addEventListener('click', () => { const id = ed && ed.id; if (id) guard(async () => { const p = points.find((x) => x.id === id), had = !!p && ppNear(p).length; if (ppWay(p)) { await closeAll(); if (stack.length) return; await ppPut(id); return; } if (had) await closeAll(); await ppAsk(id); }, 'Not changed'); });
  $('edXShow').addEventListener('click', async () => { const id = ed && ed.id, p = points.find((x) => x.id === id); if (!p) return; if (await xHideSet([id], false)) toast(`${looseName(p)} is in the exports again`, 2500); });
  $('exportBtn').addEventListener('click', () => {
    // beta 6.7 (UX step 3; the owner, UX spec §7.4): a CEF-Plan project opens Export too: its CEF plan row (open, starred) and its backup
    if (xGo) xGo = false; // (poles on no cable: answered)
    else if (exportPick !== 'doBackup' && !isAcc()) { const N = looseNew(); if (N) { const pick = exportPick, pl = planExport; exportPick = null; planExport = false; looseAsk(N, pick, pl); return; } } // a pole on no cable: Fix now, Leave them out or Export as they are first
    if (xf) xfStop(); // (Export opened during the Fix walk)
    const pl0 = planExport; planExport = false; // v2.42.28: Export plan (from the Drawing)
    const acc = isAcc(), cef = !acc && isCefProj(), hidN = acc ? 0 : xHiddenIds().size, n = projPoints().length - hidN;
    $('exportScope').textContent = acc ? `Acceptance ${pmeta().stage || 'PAT'} “${S.project}” · ${n} element${n === 1 ? '' : 's'}` : cef ? `CEF plan “${S.project}”` : `Project “${S.project}” · ${n} pole${n === 1 ? '' : 's'}${hidN ? ` · ${hidN} hidden (not exported)` : ''}`;
    $('accExports').hidden = !acc; $('surveyExports').hidden = acc; $('namingRow').hidden = acc; $('setStampPlanRow').hidden = acc; // acceptance photos are named after the form items (beta 7.6 / 2.45.8: and have no plan)
    const stg = pmeta().stage || 'PAT';
    $('xShareBox').hidden = !acc || stg === 'FAT';
    if (acc && stg !== 'FAT') { // beta 6.7 (UX step 3): Hand on to the next stage
      const cl = stg === 'Cleanup'; $('xShareName').textContent = cl ? 'Hand on to the FAT inspector' : 'Hand on to the cleanup team and the FAT'; $('xShareLbl').textContent = cl ? 'Share the cleanup KMZ' : 'Share the PAT KMZ';
      $('xShareFor').textContent = cl ? 'One KMZ with the fixed items, for the FAT inspector' : 'One locked KMZ with every defect, for the cleanup team and the FAT';
      $('xShareGet').textContent = cl ? 'one KMZ with every item, fixed and open, and its photos, sent through the share sheet; the FAT phone opens it in G-eSAA.' : 'one locked KMZ with every defect and its photos, sent through the share sheet. An unfinished PAT is completed and locked first (you are asked).';
      $('xShareBox').dataset.find = cl ? 'Hand on to the FAT inspector' : 'Hand on to the cleanup team and the FAT'; $('xShareBox').dataset.tut = cl ? 'cleanup' : 'patdone'; renderShareWarn('xShareWarn'); // (beta 6.7, UX step 5 fixes: its ? opens the cleanup's step)
    }
    $('bkName').textContent = `${fileBase()}_BACKUP.zip`; $('bkMbx').hidden = !(mbxOn() && !acc && !pmeta().sample); // beta 6.7 (UX step 3): the backup's name; the team mailbox
    $('dxfZoneLbl').textContent = $('dxfZoneLbl2').textContent = `UTM ${S.zone}N`; syncExpUi(); syncPhDocUi(); // (beta 3.5: All / Main)
    { const o = S.prOpt || {}; if (o.per) $('prPer').value = o.per; if (o.num) $('prNum').value = o.num; if (o.by) $('prBy').value = o.by; if (o.loc) $('prLoc').value = o.loc; } // beta 3.5
    const pl = pl0 && !acc && !cef && permOk('plan'); // v2.42.28: Export plan (from the Drawing): the Plan drawing row, the others under Other exports › ((beta 7.16, Permissions) not when it is locked)
    $('export').classList.toggle('plan', pl); $('export').classList.remove('planall'); $('export').classList.toggle('side', pl && deskOn() && stack.includes('drawing')); if ($('export').classList.contains('side')) document.body.classList.add('drwside');
    showExport(exportPick); exportPick = null; renderCredit(); creditNote = ''; // v2.42.6 (v2.42.7: a new export, no old note)
    $('xOther').hidden = !pl || exportCards().length < 2;
    $('exportTitle').textContent = 'Export';
    $('sigEdit').hidden = true; $('sigChange').textContent = 'Change'; $('sigChange').setAttribute('aria-expanded', 'false');
    $('resultBox').hidden = true; $('resultInsideBox').hidden = true; $('resSteps').hidden = true; xBtnKey = ''; xResKey = ''; openSheet('export');
  });
  /* beta 6.7 (UX step 3): under the Backup button: Restore a backup… (#doRestore, the same restoreZip), Send the project to your team
     leader (Projects › Share: its own file, bundleZip, not this backup), Send through the team mailbox, Several projects in one file. */
  $('bkShare').addEventListener('click', () => guard(() => shareProject(S.project)));
  $('bkMbx').addEventListener('click', () => { if (mbxOn()) openMbxSend(S.project, mbxModeOf(S.project)); });
  $('bkMany').addEventListener('click', () => $('bulkShareBtn').click());
  $('doCef').addEventListener('click', () => closeAll().then(() => cefHooks.open && cefHooks.open(null, { tab: 'export' }))); // a CEF-Plan project: the CEF editor on Check and export
  /** beta 6.7 (UX step 3): Plan drawing › What to make: AutoCAD files (ZIP) or One PDF to print (S.exp.planOut). The One PDF needs the
      Drawing (not an Audit) and the company template; Several at once puts the AutoCAD files in its ZIP. */
  const planOut = () => (S.exp.planOut === 'onepdf' ? 'onepdf' : 'files');
  function dxfOutRender() {
    const card = $('dxfCard'), seg = $('dxfOut'); if (!card || !seg) return;
    const tpl = dxfMode() === 'tpl', can = drawOn() && !isAcc(), both = can && xSel.includes('xOnePdf') && xSel.includes('doDxf'), one = !both && can && tpl && planOut() === 'onepdf' && (!xMany || xSel.includes('xOnePdf')); // ((beta 7.8, Export picks): the tiles say it)
    card.dataset.out = both ? 'both' : one ? 'onepdf' : 'files'; seg.hidden = !can;
    { const tg = card.querySelector(':scope > .head .xtag'); if (tg) tg.textContent = !can ? 'AutoCAD' : both ? 'AutoCAD + one PDF' : one ? 'One PDF to print' : 'AutoCAD files'; } // ((beta 7.8, Export picks): what it makes, as its tile says)
    $('dxfDescTpl').hidden = !tpl || one; $('dxfDescSimple').hidden = tpl; $('dxfDescOne').hidden = !(one || both); // beta 6.7 (UX step 3 fixes; review): You get: the One PDF when it is chosen
    seg.querySelectorAll('.chip').forEach((b) => { const on = b.dataset.v === (one ? 'onepdf' : 'files'); b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; if (b.dataset.v === 'onepdf') { b.setAttribute('aria-disabled', String(!tpl)); b.title = tpl ? '' : 'Needs the company template'; } });
    const t = can && !tpl && (one || xSel.includes('xOnePdf')) ? 'Plan to print needs the company template (Plan style › More settings › Plan file).' : ''; // ((beta 7.8, Export picks))
    $('dxfOutNote').textContent = t; $('dxfOutNote').hidden = !t;
  }
  $('dxfOut').addEventListener('click', (e) => {
    const b = e.target.closest('.chip'); if (!b || xMany) return;
    if (b.dataset.v === 'onepdf' && dxfMode() !== 'tpl') { $('xOnePdf').click(); return; } // (it says what it needs and opens Plan settings)
    S.exp.planOut = b.dataset.v === 'onepdf' ? 'onepdf' : 'files'; persist(); dxfOutRender(); renderOneBox();
  });
  $('dxfOut').addEventListener('keydown', (e) => { if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return; e.preventDefault(); const b = $('dxfOut').querySelector(`[data-v="${planOut() === 'onepdf' ? 'files' : 'onepdf'}"]`); if (b) { b.click(); const n = $('dxfOut').querySelector('[aria-checked="true"]'); if (n) n.focus(); } }); // (a radio group: the arrows move the choice)
  function needPoints() { const pts = projPoints(); if (!pts.length) { toast('Nothing captured in this project yet'); return null; } return pts; }
  /** v2.42.4: each record's photo file name as the Photos export names it (by the naming setting, numbered when the same), '' without a photo. */
  function photoNames(pts, have) {
    const used = {}, out = {};
    for (const p of pts) {
      if (!have.has(p.id)) { out[p.id] = ''; continue; }
      let name = photoFileName(p), k = 2; const base = name;
      while (used[name.toLowerCase()]) name = `${base}_${k++}`;
      used[name.toLowerCase()] = 1; out[p.id] = name;
    }
    return out;
  }
  function uniqueNames(pts) {
    const used = {}, out = {};
    for (const p of pts) {
      let base = C.safeName(p.rtaName || p.poleId), n = base, k = 2; // ((beta 7.24, RTA strategy) a proposed pole of plan (b): PP_ and its pole's ID)
      while (used[n.toLowerCase()]) n = `${base}_${k++}`;
      used[n.toLowerCase()] = 1; out[p.id] = n;
    }
    return out;
  }
  /** Survey files carry ASPLAN / ASBUILT unless the project name already says it. */
  const fileBase = () => {
    const pn = C.safeName(S.project), m = pmeta(), tag = !isAcc() && m.purpose ? m.purpose.replace('-', '').toUpperCase() : '';
    return tag && !new RegExp(tag.replace('AS', 'AS[-_ ]?'), 'i').test(S.project) ? `${pn}_${tag}_${stamp8()}` : `${pn}_${stamp8()}`;
  };
  /* Who made an export (v2.10): every exported file carries it, so a file can be traced back to the person who sent it. */
  function exporterInfo() { const u = S.user || {}; return { name: u.name || '', mobile: u.mobile || '', email: u.email || '', company: u.company || '', at: new Date().toISOString(), app: `G-eSAA ${APP_VER}` }; }
  function exporterLine(sep) { const e = exporterInfo(), j = sep || ' · '; return `Exported by ${[e.name, e.mobile, e.email, e.company].filter(Boolean).join(j)}${j}${shortTime(e.at)}${j}${e.app}`; }
  function exporterText() { const e = exporterInfo(); return `G-eSAA export\nProject: ${S.project}\nExported by: ${e.name}\nMobile: ${e.mobile}\nEmail: ${e.email}\nCompany: ${e.company}\nDate: ${e.at}\nApp: ${e.app}\n`; }
  function exporterSheet(st) { const e = exporterInfo(); return { name: 'Exported by', cols: [16, 46], rows: [['Exported by', ''].map((v) => ({ v, s: st.header })), ['Name', e.name], ['Mobile', e.mobile], ['Email', e.email], ['Company', e.company], ['Date', shortTime(e.at)], ['App', e.app], ['Project', S.project]] }; }
  /** v2.28: the last run of guard (an export button's work), awaited by Several formats at once. */
  let lastGuard = null;
  function guard(fn, label) { const p = guardRun(fn, label); lastGuard = p; return p; }
  async function guardRun(fn, label) {
    try { await fn(); } catch (e) {
      LOG.error('task.fail', { label: label || 'export', ...errInfo(e) });
      if (e && e.tampered) { busy(false); LOG.warn('seal.tampered'); await ask('⚠ KMZ edited by unauthorized personnel', e.message, [{ label: 'OK', value: true, primary: true }]); return; } // v2.23
      toast(`${label === undefined ? 'Export failed: ' : label ? label + ': ' : ''}${e.message || e}`, 7000);
    } finally { busy(false); }
  }

  /* ---- v2.42.6: credits. With the online sheet's Credits on (script v2.42.6), a vendor user's Export → KMZ and DXF of a survey (and
     the KMZ inside its completion report) use 1 credit per metre of the project's route: the linked spans, but at least the shortest line
     joining all its route elements. A project's metres are counted once: exporting again is free, a longer route pays only the
     new metres (the sheet keeps them per project key, so a project shared to a coworker is not counted twice). The admin company's
     phones, phones without an online sheet, an older sheet script and credits off in the sheet count nothing. Without internet, the
     export goes ahead while the last known balance lasts and is counted at the next sync (the balance may go below zero). ---- */
  function fmtM(n) { return `${Math.round(Number(n) || 0).toLocaleString()} m`; }
  /** The metres a survey is counted for: its linked spans, but at least the shortest line joining all its route elements (so poles
      left unlinked count too; a full linked route is never shorter than that line). */
  function creditRouteM() {
    const R = routeModel(), linked = R.spans.reduce((a, x) => a + x.len, 0), P = routePts().filter((p) => Number.isFinite(p.lat) && Number.isFinite(p.lon));
    let mst = 0; // Prim's minimum spanning tree over the route elements
    if (P.length > 1 && P.length <= 4000) {
      const best = new Array(P.length).fill(Infinity), used = new Array(P.length).fill(false); best[0] = 0;
      for (let n = 0; n < P.length; n++) {
        let u = -1; for (let i = 0; i < P.length; i++) if (!used[i] && (u < 0 || best[i] < best[u])) u = i;
        used[u] = true; mst += best[u];
        for (let i = 0; i < P.length; i++) if (!used[i]) { const d = haversine(P[u], P[i]); if (d < best[i]) best[i] = d; }
      }
    }
    return Math.round(Math.max(linked, mst));
  }
  /** The project's key for the credits: made with the project (or, for an older one, at its first export or share), kept with it. */
  function projKey(name) {
    const nm = name || S.project, m = pmeta(nm); if (/^[A-Za-z0-9_-]{6,40}$/.test(String(m.cid || ''))) return m.cid;
    const cid = `${uid()}${Math.random().toString(36).slice(2, 6)}`.replace(/[^A-Za-z0-9]/g, '').slice(0, 24);
    if (nm && (S.projects || []).includes(nm)) { S.meta = S.meta || {}; S.meta[nm] = { ...m, cid }; persist(); }
    return cid;
  }
  function creditOf() { return S.credit && S.credit.src === sheetUrl() ? S.credit : null; }
  function creditFree() { return !sheetUrl() || !S.team || !S.team.src || staffPhone(); } // the admin company's phones never pay
  function creditPost(o) {
    const src = S.team.src;
    return cloudRequest({ url: sheetUrl() }, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'credit', email: o.email || (S.user && S.user.email) || '', company: o.company || (S.user && S.user.company) || '',
      ckey: o.ckey != null ? o.ckey : S.companyKey || '', key: (src && src.key) || '', project: String(o.project || '').slice(0, 120), pkey: o.pkey, route: o.route, kind: o.kind, ...(o.allowNeg ? { allowNeg: true } : {}) }) });
  }
  function noteCredit(j) { // the sheet's answer (a read or a charge): on, unlimited, the balance; old: a script older than v2.42.6
    if (!j || typeof j !== 'object') return;
    S.credit = { src: sheetUrl(), at: new Date().toISOString(), on: j.on !== false && !j.off, unl: !!j.unl, bal: Number.isFinite(+j.bal) ? Math.round(+j.bal) : null, err: String(j.err || '').slice(0, 40), ...(j.old ? { old: true } : {}), ...(/^\d{4}-\d{2}-\d{2}$/.test(String(j.until || '')) ? { until: j.until } : {}) }; // v2.42.7: until: unlimited until that day
    persist();
  }
  const creditOwed = () => (S.creditQ || []).reduce((a, q) => a + (Number(q.need) || 0), 0);
  /** Before a survey's KMZ / DXF export: true = go ahead (counted, free, or counted at the next sync). quiet: no dialog (a report). */
  async function creditGate(kind, quiet) {
    if (isAcc() || pmeta().sample || creditFree() || !S.user || !S.user.email) return true; // the sample project is free
    const route = creditRouteM(), have = Math.max(0, Number(pmeta().creditM) || 0);
    if (route <= have) return true; // these metres were counted already
    const c = creditOf(), pkey = projKey(), say = (t, x) => (quiet ? (LOG.info('credit.refused', { kind }), false) : ask(t, x, [{ label: 'OK', value: true, primary: true }]).then(() => false));
    const covered = () => { S.meta[S.project] = { ...pmeta(), creditM: route }; persist(); };
    if (c && c.on === false && Date.now() - Date.parse(c.at || '') < 10 * 60000) return true; // off (or an older script) at a read of the last 10 minutes
    if (navigator.onLine) {
      const say1 = !quiet && !!(c && c.on); // v2.42.7: no credit message at all while credits are off (the request is silent)
      if (say1) busy('Checking your credits…');
      let j = null;
      try { j = await creditPost({ project: S.project, pkey, route, kind }); } catch (e) { j = null; } finally { if (say1) busy(false); }
      if (j && j.ok && j.off) { noteCredit(j); renderCredit(); return true; } // credits are off: nothing counted (nor kept as counted)
      if (j && j.ok) {
        covered(); noteCredit(j); renderCredit();
        LOG.info('credit.ok', { kind, route, charged: j.charged || 0, unl: !!j.unl });
        if (j.charged > 0) { creditNote = `Credits: ${fmtM(j.charged)} used for the route of “${S.project}” · ${fmtM(j.bal)} left.`; if (!quiet) toast(creditNote, 5000); } // v2.42.7: also in the Ready box (a later message of the export replaced the toast)
        return true;
      }
      if (j && j.error === 'credits') {
        noteCredit({ on: true, bal: j.bal }); renderCredit(); LOG.info('credit.short', { kind, need: j.need, bal: j.bal });
        return say('Not enough credits', `This export needs ${fmtM(j.need)} of credits: the route of “${S.project}” is ${fmtM(j.route)}${j.covered ? `, of which ${fmtM(j.covered)} were counted before` : ''} (1 credit = 1 m of route, counted once per project). Your balance: ${fmtM(j.bal)}. Ask your admin to add credits (online sheet, Credits tab).`);
      }
      if (j && j.error === 'credit company') return say('Credits not available', `Your email (${S.user.email}) is under another company in the online sheet’s Credits tab. Ask your admin to correct it.`);
      if (j && (j.error === 'action' || (j.error === 'key' && c && c.old))) { noteCredit({ off: true, old: true }); return true; } // the sheet's script is older than v2.42.6: no credits
      LOG.warn('credit.noanswer', { kind, err: j && j.error ? String(j.error).slice(0, 40) : 'none' }); // as without internet below
    }
    // without internet (or no answer): while the last known balance lasts; counted at the next sync (the balance may go below zero)
    if (c && c.on && !c.unl && (Number(c.bal) || 0) - creditOwed() <= 0) return say('No credits left', `Your credit balance is ${fmtM(c.bal)}${creditOwed() ? `, and ${fmtM(creditOwed())} more is counted at the next sync` : ''}. Connect to the internet to see a top-up, or ask your admin to add credits (online sheet, Credits tab).`);
    const prev = (S.creditQ || []).find((q) => q.pkey === pkey), base = prev && Number.isFinite(+prev.base) ? Math.min(+prev.base, have) : have, need = Math.max(0, route - base); // the metres above what was counted before the first export queued
    S.creditQ = [...(S.creditQ || []).filter((q) => q.pkey !== pkey), { pkey, project: S.project, route: Math.max(route, prev ? Number(prev.route) || 0 : 0), kind, base, need, email: S.user.email, company: S.user.company || '', ckey: S.companyKey || '', at: new Date().toISOString() }].slice(-200); persist();
    LOG.info('credit.queued', { kind, need });
    if (c && c.on) { covered(); if (!c.unl) { creditNote = `Credits: no internet, ${fmtM(route - have)} are counted at the next sync.`; if (!quiet) toast(creditNote, 5000); } } // (unlimited: the sheet still logs the metres)
    renderCredit(); return true;
  }
  let creditNote = ''; // v2.42.7: what the last export used, shown with its file (Ready)
  let creditBusy = null;
  /** The exports made without internet: counted now, as the user who made them (the balance may go below zero). */
  function flushCredits() {
    if (creditBusy || !(S.creditQ || []).length || !sheetUrl() || !S.team || !S.team.src || !navigator.onLine) return creditBusy;
    creditBusy = (async () => {
      const done = [];
      for (const q of S.creditQ.slice()) {
        let j = null; try { j = await creditPost({ ...q, allowNeg: true }); } catch (e) { j = null; }
        const e = String((j && j.error) || '');
        if (j && (j.ok || /^(action|project|email|credit company|company key|credits)$/.test(e) || (e === 'key' && creditOf() && creditOf().old))) { done.push(q); if (j.ok && !j.off && S.user && q.email === S.user.email) noteCredit(j); LOG.info('credit.flush', { charged: (j && j.charged) || 0, err: e }); }
        else break; // no answer (or a key the sheet refuses for now): the next sync
      }
      S.creditQ = (S.creditQ || []).filter((q) => !done.includes(q)); persist(); renderCredit();
    })().finally(() => { creditBusy = null; });
    return creditBusy;
  }
  /** Export (a survey) and Settings: the balance, where credits are on for this user. */
  function renderCredit() {
    const c = creditOf(), on = !!(c && c.on && !creditFree() && !pmeta().sample), owed = creditOwed();
    const me = $('creditMe'), mine = !!(c && c.on && !creditFree()); // v2.42.7: Settings → Account, under Your details
    if (me) {
      me.hidden = !mine;
      if (mine) me.textContent = c.unl ? `Credits: unlimited${c.until ? ` until ${c.until}` : ''}.` : c.err ? (c.err === 'company' ? 'Credits: your email is under another company in the online sheet\u2019s Credits tab: ask your admin.' : 'Credits: not available yet (Sync).')
        : `Credits: ${fmtM((c.bal || 0) - owed)} left${owed ? ` (${fmtM(owed)} counted at the next sync)` : ''}. 1 credit = 1 m of survey route, used by KMZ and DXF exports, once per project. As of ${fmtTime(c.at)}: Sync to update.`;
    }
    const pill = on && !isAcc(), left = c && !c.unl && !c.err ? (c.bal || 0) - owed : null; // v2.42.7: at the upper right of Export and Drawing
    ['exportCredit', 'drawCredit'].forEach((id) => {
      const b = $(id); if (!b) return; b.hidden = !pill; if (!pill) return;
      b.textContent = c.unl ? (c.until ? `Unlimited to ${c.until}` : 'Credits: unlimited') : c.err ? 'Credits: ?' : `Credits: ${fmtM(left)}`;
      b.classList.toggle('low', left != null && left <= 0);
      b.title = c.unl ? `Unlimited credits${c.until ? ` until ${c.until}` : ''}` : `Your credits: 1 credit = 1 m of survey route, used by KMZ and DXF exports, once per project. As of ${fmtTime(c.at)}.`;
    });
    try { if (!$('xOneBox').hidden) xOneHint(); } catch (e) { /* (beta 6.8, UX step 6: the One PDF hint as the badge) */ }
    const el = $('creditInfo'); if (!el) return;
    el.hidden = !on || isAcc();
    if (el.hidden) return;
    const route = creditRouteM(), have = Math.max(0, Number(pmeta().creditM) || 0);
    el.textContent = c.unl ? `Credits: unlimited for you${c.until ? ` until ${c.until}` : ''}.` : c.err ? `Credits: ${c.err === 'company' ? 'your email is under another company in the online sheet’s Credits tab: ask your admin' : 'not available yet (Sync)'}.`
      : `Credits: ${fmtM((c.bal || 0) - owed)} left${owed ? ` (${fmtM(owed)} counted at the next sync)` : ''}. KMZ and DXF use 1 credit per metre of route, once per project: this route ${fmtM(route)}${have ? `, ${fmtM(Math.min(have, route))} counted` : ''}${route > have ? ` → ${fmtM(route - have)} at the next export` : ' → free'}.`;
  }

  /** Square photo icon for a KMZ pin at the chosen size. */
  async function iconJpeg(blob, px, border) {
    const im = await loadImage(blob), { w, h } = dims(im), side = Math.min(w, h);
    const cv = document.createElement('canvas'); cv.width = cv.height = px;
    const g = cv.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, (w - side) / 2, (h - side) / 2, side, side, 0, 0, px, px);
    g.strokeStyle = border || '#ffffff'; g.lineWidth = Math.max(3, px / 12); g.strokeRect(g.lineWidth / 2, g.lineWidth / 2, px - g.lineWidth, px - g.lineWidth);
    if (im.close) im.close();
    return new Uint8Array(await (await toBlob(cv, 0.85)).arrayBuffer());
  }
  $('doKmz').addEventListener('click', () => xguard(async () => {
    await cloGate('kmz'); // ((beta 7.59) Automatic closures: the boxes the plan needs, asked first (Not now goes on)
    await splBoqLoad(S.project); // ((beta 7.65, F-b) the cables' names with their legs, as the splicing names them
    if (!(await cefOdfGate('kmz'))) return; // ((beta 7.61, D) an ODF record that still differs from its CEF plan: said first
    const pts = needPoints(); if (!pts) return;
    if (!(await creditGate('kmz'))) return; // v2.42.6
    offerResult(await surveyKmzBlob(pts), fileBase() + '.kmz');
  }));
  /** (beta 7.77, data link 20) What a pin's KMZ data says of an ODN's NAP of 16 ports that is on the other splitters than its version's (Version 1: two 1:8s, Version 2: one 1:16): { napSp, nap2Sp }; {} on CORE and ACCESS. */
  const napSpOf = (p) => { if (!isOdn()) return {}; const m = pmeta(), d = 1, b = p.boq || {}, of = (has, t, slot) => { if (!has || /LCP|dummy/i.test(t || '')) return 0; const s = ODN.splitsOf(m, `${p.id}:${slot}`, ODN.ports(t || ODN.napType(m))); return ODN.ports(t || ODN.napType(m)) > 8 && s !== d ? s : 0; }, a = elemOf(p) === 'NAP' ? of(true, b.napType, 0) : of(p.nap || p.napId, b.napType, 1), c = of(p.nap2 || p.nap2Id, b.nap2Type, 2); return { ...(a ? { napSp: a } : {}), ...(c ? { nap2Sp: c } : {}) }; };
  /** The survey KMZ for Google Earth (pins, route, balloon photos), as Export → KMZ makes it. */
  async function surveyKmzBlob(pts) {
    const E = S.exp, icons = E.kmzIconPx > 0, names = uniqueNames(pts), files = [], rows = [], fb = boqFilled(pts); // v2.40: with the clamp types
    for (let i = 0; i < pts.length; i++) {
      const p0 = pts[i], p = fb(p0) === p0.boq ? p0 : { ...p0, boq: fb(p0) }; busy(`Preparing photos ${i + 1} / ${pts.length}`, i / pts.length);
      const ph = await dbGet('photos', p.id);
      const r = { ...p, element: elemOf(p), statusLabel: svStatusLabel(p.status), detailsText: detailsText(p.details), boqText: boqText(p), ...napSpOf(p) };
      if (isJn(p)) { const A = jnAtt(p).filter((q) => pts.includes(q)); r.attIds = A.map((q) => q.poleId || '(no ID)').join('; '); r.attPts = A.map((q) => ({ lat: q.lat, lon: q.lon, poleId: q.poleId || '' })); } // beta 6.9: its poles and messengers
      if (ph && ph.clean && E.kmzBalloonPx > 0) { r.photoName = `photos/${names[p.id]}.jpg`; files.push({ name: 'files/' + r.photoName, data: await exportPhoto(p, ph.clean, null, null, { maxPx: E.kmzBalloonPx, stamp: E.kmzStamp, quality: 0.85 }) }); }
      if (r.photoName && phDoc('kmz') === 'all' && p.photos && p.photos.length > 1) { // beta 3.5: the other photos of the pin too
        r.photoNames = [r.photoName];
        for (let k = 1; k < p.photos.length; k++) { const x = await dbGet('photos', p.photos[k].pid).catch(() => null); if (!x || !x.clean) continue; const nm = `photos/${names[p.id]}_${k + 1}.jpg`; r.photoNames.push(nm); files.push({ name: 'files/' + nm, data: await exportPhoto(p, x.clean, null, null, { maxPx: E.kmzBalloonPx, stamp: E.kmzStamp, quality: 0.85 }) }); }
      }
      if (icons && ph && (ph.clean || ph.thumb)) { r.iconName = `icons/${p.id}.jpg`; files.push({ name: 'files/' + r.iconName, data: await iconJpeg(ph.clean || ph.thumb, E.kmzIconPx, elemOf(p) === 'Pole' ? null : SV_COLORS[elemOf(p)]) }); }
      rows.push(r);
    }
    busy('Building KMZ…', 1);
    const net = odnKmzNet(rows); // ((beta 7.72, ODN session 11) an ODN project: a folder for each feeder and sub-feeder, the clusters and the NAP boundaries)
    const kml = C.buildKml(rows, { project: `${S.project}${pmeta().purpose ? ` · ${pmeta().purpose}` : ''}`, photoIcons: icons, spans: E.kmzRoute ? routeModel().spans : [], fibers: E.kmzRoute ? (net ? kmzFibers().filter((f) => f.ex) : kmzFibers()) : [], ...(net ? { extra: net } : {}), ...(E.kmzRoute && xcList(S.project).length ? { excab: xcKml() } : {}), /* (stage 11, existing cable) its own folder */ stamped: !!E.kmzStamp, stampFields: E.stampFields, exportedBy: exporterLine() });
    const parts = C.makeZipParts([{ name: 'doc.kml', data: kml }, ...files]);
    return new Blob(parts, { type: 'application/vnd.google-earth.kmz' });
  }
  /** v2.23: the KMZ embedded in every PDF report, made from the same records: the survey KMZ, or the PAT / cleanup / FAT KMZ
      (the defects as found; plus the fixes in the cleanup; plus the verification in the FAT). Map, balloons and photos only:
      the G-eSAA records travel in the shared KMZ. */
  async function reportKmz() {
    try { return await reportKmzMake(); } catch (e) { LOG.warn('pdf.kmz.fail', errInfo(e)); toast(`The KMZ could not be attached to the PDF (${e.message || e}); the PDF is made without it.`, 6000); return null; }
  }
  async function reportKmzMake() {
    const pts = projPoints(); if (!pts.length) return null;
    let blob, name, title, short; // v2.24: short = the one line of the stamp on the PDF's first page
    const pl = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
    if (!isAcc() && !(await creditGate('pdf', true))) { toast('The completion report is made without its KMZ: not enough credits for this project\u2019s route (Export shows your balance).', 7000); return null; } // v2.42.6
    if (!isAcc()) {
      blob = await surveyKmzBlob(pts); name = `${fileBase()}.kmz`;
      const np = pts.filter((p) => elemOf(p) === 'Pole').length, R0 = routeModel();
      title = 'Survey: the poles and points of this report, for Google Earth';
      short = `Survey · ${pl(pts.length, 'pin')} (${pl(np, 'pole')})${R0.spans.length ? ` · ${pl(R0.spans.length, 'span')}` : ''}`;
    } else {
      const M = accModel(); blob = await buildAccKmz(M, false); name = `${accFileBase(M)}.kmz`;
      const st = M.stage;
      title = st === 'PAT' ? 'PAT: the defects as found, for Google Earth' : st === 'Cleanup' ? 'Defect cleanup: the defects and their fixes, for Google Earth' : 'FAT: the defects, their fixes and the verification, for Google Earth';
      short = `${st === 'Cleanup' ? 'Defect cleanup' : st} · ${pl(M.recs.length, 'pin')} · ${M.counted.length ? `${pl(M.counted.length, 'item')}: ${M.open.length} open · ${M.rectified} rectified · ${M.verified} verified` : 'no deficiencies found'}`;
    }
    if (blob.size > 60 * 1048576) { LOG.warn('pdf.kmz.big', { mb: +(blob.size / 1048576).toFixed(1) }); toast(`The KMZ (${(blob.size / 1048576).toFixed(0)} MB) is too large to put in the PDF: export it on its own (Export → KMZ). Lower the KMZ balloon photo size to attach it.`, 7000); return null; }
    const bytes = new Uint8Array(await blob.arrayBuffer());
    const sha = [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].map((x) => x.toString(16).padStart(2, '0')).join('');
    LOG.info('pdf.kmz', { kb: Math.round(bytes.length / 1024) });
    return { bytes, name, title, short, sha256: sha, mb: (bytes.length / 1048576).toFixed(2), desc: `${title} (${name})` };
  }

  $('doDxf').addEventListener('click', () => xguard(async () => {
    await cloGate('plan'); // ((beta 7.59) Automatic closures
    await splBoqLoad(S.project); // ((beta 7.65, F-b) the cables' names with their legs, as the splicing names them (the plan's labels, its CEF plans)
    if (!(await cefOdfGate('plan'))) return; // ((beta 7.61, D) an ODF record that still differs from its CEF plan
    const pts = needPoints(); if (!pts) return;
    if (!(await creditGate('dxf'))) return; // v2.42.6
    if (dxfMode() === 'tpl') { await exportPlanDxf(pts); return; } // v2.30
    let roads = [], note = '';
    if ($('dxfRoads').checked) {
      if (!navigator.onLine) note = 'Offline — exported without roads';
      else {
        busy('Downloading roads from OpenStreetMap…');
        try {
          const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 60000);
          const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', signal: ctl.signal,
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(C.overpassQuery(pts, 250)) });
          clearTimeout(tm);
          if (!r.ok) throw new Error('HTTP ' + r.status);
          roads = C.roadsFromOverpass(await r.json());
          note = `${roads.length} road segments added`;
        } catch (e) { note = 'Road download failed — exported poles only'; roads = []; }
      }
    }
    const E = S.exp, focPct = allowPct() /* 2.45.1 / beta 6.9: Plan style › Cables › Span length allowance */, photoW = Math.max(1, Math.min(50, +E.dxfPhotoW || 6));
    const rows = pts.map((p) => ({ ...p, element: elemOf(p), detailsText: [boqText(p), detailsText(p.details)].filter(Boolean).join('; ') })), name = `${fileBase()}_UTM${S.zone}N`;
    const opts = { zone: S.zone, symbolSize: S.sym, textHeight: S.txt, spans: routeModel().spans, exportedBy: exporterLine(' | '), focPct };
    if (E.dxfPhotos === false) { // plain DXF R12, no photos
      busy('Building DXF…');
      offerResult(new Blob([C.buildDxf(rows, { ...opts, version: 'R12' }, roads)], { type: 'application/dxf' }), `${name}.dxf`);
      if (note) toast(note, 4000); return;
    }
    // DXF R2000 with an IMAGE beside each point; the JPEGs sit next to the DXF in the ZIP (AutoCAD finds them in the drawing's folder)
    const names = uniqueNames(pts), photos = {}, files = [];
    for (let i = 0; i < pts.length; i++) {
      busy(`Preparing photos ${i + 1} / ${pts.length}`, i / pts.length);
      const jpg = await pdfJpeg(coverPid(pts[i]) || pts[i].id, 1024, null, null, 0.82).catch(() => null); if (!jpg) continue;
      let dim; try { dim = window.PoleReports.jpegInfo(jpg); } catch (e) { continue; }
      const file = `${names[pts[i].id]}.jpg`; photos[pts[i].id] = { file, px: dim.w, py: dim.h }; files.push({ name: file, data: jpg });
    }
    busy('Building DXF…');
    const dxf = C.buildDxf(rows, { ...opts, version: 'R2000', photos, photoW }, roads);
    files.unshift({ name: `${name}.dxf`, data: dxf });
    files.push({ name: 'README.txt', data: `${name}.dxf — DXF R2000 (AutoCAD 2000 or newer), UTM ${S.zone}N, metres.\r\nUnzip everything into ONE folder and open the DXF: each photo is linked by its file name and must stay next to the DXF.\r\nLayers: POLE_<type> circles (…_PROPOSED / …_NEW), POLE_LABEL (IDs), POLE_DETAILS, POINT_PHOTO (photos), CABLE_ROUTE / SPAN_LONG (linked route), FOC_LENGTH (span + ${focPct}%), <ELEMENT>_<STATUS> for site, ODC, ODF, NAP, closures and handholes.\r\n${exporterText()}` });
    offerResult(new Blob(C.makeZipParts(files), { type: 'application/zip' }), `${name}_DXF_photos.zip`);
    if (note) toast(note, 4000);
  }));

