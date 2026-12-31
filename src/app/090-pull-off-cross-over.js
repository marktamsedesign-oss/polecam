  /* ================= beta 6.9: Pull-off and Cross-over pins (a corner with no pole) =================
     The owner: "Pull-off: shows pull-off with 3 pole attachments, this was used if the corner has no pole thereby allowing our fiber not
     to traverse on houses or buildings ... Cross-over: shows cross-over with 4 attachments". Placed with the map's ＋ pin or the
     Drawing's ＋ (as a proposed pole, no photo needed): on a proposed cable's span it is put on that cable (rtAttach, as a cable grabbed
     onto a pole), the span's two poles its first two; then its other poles are tapped (jnPick); then it moves to where its messengers
     meet (jnFit): a pull-off to the foot of the perpendicular from its third pole on the straight messenger between the other two, a
     cross-over to where its two messengers cross; only within JN_MOVE_M of where it was placed and between the poles. Its poles (jnAtt):
     the poles before and after it on its cables (they carry the cable to it) and the ones chosen (rec.att); a pole deleted drops out. */
  const JN_REACH_M = 120, JN_MOVE_M = 30;
  /** The next PO- / CO- number of the project (recs: its records). */
  function jnNextId(el, recs) { const pre = JN[el].pre, re = new RegExp(`^${pre}-(\\d+)$`); const n = (recs || []).reduce((m, p) => { const x = re.exec(String(p.poleId || '').toUpperCase()); return x ? Math.max(m, +x[1]) : m; }, 0); return `${pre}-${String(n + 1).padStart(4, '0')}`; }
  const jnName = (j) => (j && (recName(j) || j.poleId)) || (j && JN[elemOf(j)] ? JN[elemOf(j)].word : '');
  /** The poles its proposed cables come from and go on to (the poles before and after it on each RUN): they carry the cable to it. */
  function jnCablePoles(j, F) {
    const out = []; (F || fibers(j.project)).forEach((f) => { if (f.ex || !Array.isArray(f.path)) return; const i = f.path.indexOf(j.id); if (i < 0) return; [f.path[i - 1], f.path[i + 1]].forEach((id) => { if (id != null && !out.includes(id)) out.push(id); }); });
    return out.filter((id) => { const p = points.find((x) => x.id === id); return !!p && p.project === j.project && elemOf(p) === 'Pole'; });
  }
  /** Its poles: its cable's poles, then the ones chosen; only poles still in the project (a deleted pole drops out). */
  function jnAtt(j, F) {
    if (!isJn(j)) return []; const by = new Map(points.filter((p) => p.project === j.project && elemOf(p) === 'Pole').map((p) => [p.id, p]));
    return [...new Set([...jnCablePoles(j, F), ...(Array.isArray(j.att) ? j.att : [])])].map((id) => by.get(id)).filter(Boolean);
  }
  /** Where it goes on its poles P: { at: { lat, lon } or null (it stays: why), d: metres it moves, main: [id, id] (its straight messenger) }.
      Each way its poles can pair into messengers is tried (a pull-off: which pole pulls, the other two its straight messenger; a
      cross-over: which two pairs), and the one taken is: first, where the cable turns at it (its two cable poles on two messengers, as
      the owner's sketches: the fiber comes along one messenger and turns onto the other; placed on the cable's span, those two are
      always opposite there, so "most opposite" alone would keep the cable across the houses); then where it meets most inside its
      messengers (not at the end of one); then the most opposite. It moves only when that place is between its poles and within
      JN_MOVE_M of where it was placed. */
  function jnFit(j, P, F) {
    const el = elemOf(j), need = JN[el].n, k = Math.cos(j.lat * Math.PI / 180) * 111320, xy = (p) => [p.lon * k, p.lat * 110574], J = xy(j), Q = P.map(xy), nm = (p) => recName(p) || p.poleId || 'a pole';
    const back = (q) => ({ lat: q[1] / 110574, lon: q[0] / k });
    if (P.length !== need) return { at: null, why: `it has ${P.length} of its ${need} poles`, main: null };
    const cab = new Set(jnCablePoles(j, F)), two = P.filter((p) => cab.has(p.id)).length >= 2, both = (i, q) => cab.has(P[i].id) && cab.has(P[q].id);
    const ang = (i, q) => { const a = [Q[i][0] - J[0], Q[i][1] - J[1]], b = [Q[q][0] - J[0], Q[q][1] - J[1]], n = Math.hypot(a[0], a[1]) * Math.hypot(b[0], b[1]) || 1; return Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / n))); };
    const len = (i, q) => Math.hypot(Q[i][0] - Q[q][0], Q[i][1] - Q[q][1]), C = [];
    if (el === 'Pull-off') for (let c = 0; c < 3; c++) { // the foot of the perpendicular from the pulling pole on the straight messenger
      const [i, q] = [0, 1, 2].filter((x) => x !== c), A = Q[i], B = Q[q], r = [B[0] - A[0], B[1] - A[1]], t = ((Q[c][0] - A[0]) * r[0] + (Q[c][1] - A[1]) * r[1]) / ((r[0] * r[0] + r[1] * r[1]) || 1);
      C.push({ main: [i, q], turns: !two || !both(i, q), cen: Math.min(t, 1 - t), a: ang(i, q), X: [A[0] + r[0] * t, A[1] + r[1] * t], why: `the corner (the foot of ${nm(P[c])} on ${nm(P[i])} – ${nm(P[q])}) is not between those two poles` }); }
    else [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]].forEach(([p, q]) => { // where its two messengers cross
      const A = Q[p[0]], B = Q[p[1]], C0 = Q[q[0]], D0 = Q[q[1]], r = [B[0] - A[0], B[1] - A[1]], s = [D0[0] - C0[0], D0[1] - C0[1]], den = r[0] * s[1] - r[1] * s[0], ok = Math.abs(den) > 1e-9;
      const t = ok ? ((C0[0] - A[0]) * s[1] - (C0[1] - A[1]) * s[0]) / den : -9, u = ok ? ((C0[0] - A[0]) * r[1] - (C0[1] - A[1]) * r[0]) / den : -9;
      C.push({ main: len(...p) >= len(...q) ? p : q, turns: !two || !(both(...p) || both(...q)), cen: Math.min(t, 1 - t, u, 1 - u), a: Math.min(ang(...p), ang(...q)), X: ok ? [A[0] + r[0] * t, A[1] + r[1] * t] : null,
        why: `its messengers ${nm(P[p[0]])} – ${nm(P[p[1]])} and ${nm(P[q[0]])} – ${nm(P[q[1]])} do not cross between the poles` }); });
    C.sort((x, y) => (y.turns - x.turns) || (y.cen - x.cen) || (y.a - x.a)); const b = C[0], main = b.main.map((i) => P[i].id);
    if (!b.X || b.cen <= 0.02) return { at: null, why: b.why, main };
    const d = Math.hypot(b.X[0] - J[0], b.X[1] - J[1]);
    if (d > JN_MOVE_M) return { at: null, d, main, why: `there it would move ${Math.round(d)} m, more than ${JN_MOVE_M} m from where it was placed` };
    return { at: back(b.X), d, main };
  }
  /** The metres of extended messenger with no cable on it (its poles it has no span to, each as the plan writes a length: whole metres). */
  function jnMsgM(j, L) {
    const have = new Set((L || effLinks()).map((l) => spanKey(l[0], l[1]))); let m = 0, n = 0;
    jnAtt(j).forEach((p) => { if (have.has(spanKey(j.id, p.id))) return; m += Math.round(haversine(j, p)); n++; }); return { m, n };
  }
  /** Placed by hand (the map's ＋ pin, the Drawing's ＋): on a proposed cable's span (within tol metres of its line), put on that cable
      (all its RUNs there; with several, which, as a proposed pole is), the span split at it; then its poles are tapped (jnPick). */
  async function jnPlaced(id, surf, tol) {
    await jnOnCable(id, tol);
    const j = points.find((x) => x.id === id); if (!j || !isJn(j)) return;
    jnPickStart(id, surf === 'drawing' && drwEd && drw ? 'drawing' : 'map');
  }
  async function jnOnCable(id, tol) {
    const p = points.find((x) => x.id === id); if (!p || !isJn(p) || isAcc()) return false;
    const R = routeModel(); if (!R.fib) return false; const xy = xyOf(p.lat), Q = xy(p); let best = null;
    for (const h of R.fib.hops.values()) {
      const fs = h.fs.filter((f) => !f.ex && f.path.indexOf(id) < 0); if (!fs.length) continue; const A = R.fib.by.get(h.a), B = R.fib.by.get(h.b); if (!A || !B) continue;
      const r = projOn(Q, [xy(A), xy(B)]); if (r.d > tol || r.t < 1 || r.t > r.len - 1) continue;
      if (!best || r.d < best.d) best = { d: r.d, h, fs };
    }
    if (!best) return false;
    const nm = (x) => fibName(x), who = jnName(p), runs = best.fs.map((f) => f.n), rl = (L) => L.map((n) => `RUN ${n}`).join(' and ');
    let on = runs;
    if (runs.length > 1) { // (the span carries several cables: which goes through it)
      const v = await ask(`Put ${who} on the cable?`, `It is on the span ${nm(best.h.a)} → ${nm(best.h.b)} (${rl(runs)}). On the cable, the span goes through it: ${nm(best.h.a)} → ${who} → ${nm(best.h.b)}, the cable turning there.`,
        [{ label: `Put on ${rl(runs)}`, value: 'all', primary: true }, ...runs.map((n) => ({ label: `RUN ${n} only`, value: `n${n}` })), { label: 'Not on a cable', value: '' }]);
      if (!v || !points.some((x) => x.id === id)) return false; on = v === 'all' ? runs : [+v.slice(1)];
    }
    const F = fibers(); let L = null;
    if (routeMode) routeUndo.push(routeSnap());
    on.forEach((n) => { const f = F.find((x) => x.n === n); if (!f) return; const k = f.path.findIndex((x, i) => i > 0 && spanKey(f.path[i - 1], x) === spanKey(best.h.a, best.h.b)); if (k < 1) return; L = rtAttach(f, id, F, k, L || undefined) || L; });
    setRoute(L, F); LOG.info('jn.attach', { el: elemOf(p), runs: on.length });
    if (routeMode) routeRefresh([id]); else renderPoles();
    toast(`${who} put on ${rl(on)}: ${nm(best.h.a)} → ${who} → ${nm(best.h.b)}${routeMode ? ' (↶ takes it off)' : ''}`, 3500); return true;
  }
  /* The poles tapped: jnPick { id, need, ch: the poles chosen, fix: its cable's poles (they stay), surf: 'map' | 'drawing' }. A tap on a
     pole within JN_REACH_M chooses it, again un-chooses it (not a cable's pole); Done when it has its 3 or 4; Cancel keeps it as it was. */
  let jnPick = null, jnLayer = null, jnBarT = 0;
  function jnPickStart(id, surf) {
    const j = points.find((p) => p.id === id); if (!j || !isJn(j) || isAcc()) return;
    if (rtPop) { rtPop = null; renderRtPop(); }
    const need = JN[elemOf(j)].n, fix = jnCablePoles(j), ch = jnAtt(j).map((p) => p.id);
    jnPick = { id, need, ch, fix: new Set(fix), surf: surf === 'drawing' && drw ? 'drawing' : 'map' };
    LOG.info('jn.pick', { el: elemOf(j), have: ch.length, need }); jnBarShow(); rtApplyMode(); jnPaintSoon();
  }
  function jnBarText() {
    const P = jnPick, j = P && points.find((x) => x.id === P.id); if (!j) return '';
    const w = JN[elemOf(j)], k = P.ch.length, two = P.fix.size >= 2;
    const what = elemOf(j) === 'Pull-off' ? (two ? 'tap the pole that pulls the corner' : 'tap the 3 poles it is held by') : (two ? 'tap the 2 poles of the other messenger' : 'tap the 4 poles of its two messengers');
    return `${w.Name} ${jnName(j)}: ${k >= P.need ? 'Done to place it' : what} (${k} of ${P.need})`;
  }
  function jnBarShow(info, onD) { // (info: a message with OK, on the Drawing when onD)
    const bar = $('jnBar'), host = (info ? onD : jnPick && jnPick.surf === 'drawing') ? $('drawWrap') : $('app'); clearTimeout(jnBarT);
    if (bar.parentNode !== host) host.appendChild(bar); // (on the Drawing: over it; on the map: over the map)
    if (info) { $('jnBarT').textContent = info; $('jnBarDone').hidden = true; $('jnBarCancel').textContent = 'OK'; bar.hidden = false; jnBarT = setTimeout(() => { if (!jnPick) bar.hidden = true; }, 9000); return; }
    if (!jnPick) { bar.hidden = true; return; }
    $('jnBarT').textContent = jnBarText(); $('jnBarDone').hidden = false; $('jnBarDone').disabled = jnPick.ch.length !== jnPick.need; $('jnBarCancel').textContent = 'Cancel'; bar.hidden = false;
  }
  function jnPickEnd() { jnPick = null; $('jnBar').hidden = true; clearTimeout(jnBarT); if (jnLayer) jnLayer.clearLayers(); rtApplyMode(); if (drw && !$('drawing').hidden) drawDrawing(); }
  function jnPickTap(id) {
    const P = jnPick; if (!P) return; const j = points.find((x) => x.id === P.id); if (!j) { jnPickEnd(); return; }
    const p = points.find((x) => x.id === id); if (!p || id === j.id) return; const nm = recName(p) || p.poleId || elemOf(p);
    if (elemOf(p) !== 'Pole') { toast(`${nm}: a messenger is held by poles only (not a ${elemOf(p).toLowerCase()})`, 3000); return; }
    if (P.ch.includes(id)) { if (P.fix.has(id)) { toast(`${nm} carries the cable to ${jnName(j)}: it stays`, 3000); return; } P.ch = P.ch.filter((x) => x !== id); jnBarShow(); jnPaintSoon(); return; }
    const d = haversine(j, p); if (d > JN_REACH_M) { toast(`${nm} is ${Math.round(d)} m away: tap a pole within ${JN_REACH_M} m`, 3000); return; }
    if (P.ch.length >= P.need) { toast(`It has its ${P.need} poles: tap one to take it off, or Done`, 3000); return; }
    P.ch.push(id); jnBarShow(); jnPaintSoon();
  }
  async function jnSave(rec) {
    await dbPut('points', rec); const i = points.findIndex((x) => x.id === rec.id); if (i >= 0) points[i] = rec; else points.push(rec);
    changedAfterApproval(rec.project, 'record');
  }
  async function jnPickDone() {
    const P = jnPick; if (!P || P.ch.length !== P.need) return; const j0 = points.find((x) => x.id === P.id); if (!j0) { jnPickEnd(); return; }
    { const lk = tmHooks.locked ? tmHooks.locked(j0.id, 'edit') : ''; if (lk) { toast(lk, 6500); return; } }
    const surf = P.surf; jnPickEnd();
    const now = new Date().toISOString(), prev = JSON.parse(JSON.stringify(j0)), rec = { ...j0, att: P.ch.slice(), updated: now, updatedBy: byLine() };
    try { await jnSave(rec); } catch (e) { toast('Could not save: try again', 3500); return; }
    if (routeMode) routeUndo.push({ rec: prev }); // (↶: its poles as before)
    const fit = jnFit(rec, jnAtt(rec)); if (fit.main) { rec.jm = fit.main; try { await jnSave(rec); } catch (e) { /* (kept for its record only) */ } } // (its straight messenger, kept with it)
    const who = jnName(rec), names = jnAtt(rec).map((p) => recName(p) || p.poleId).join(', '); let msg = '';
    if (fit.at && fit.d >= 0.3) {
      const moved = { ...rec, lat: +fit.at.lat.toFixed(7), lon: +fit.at.lon.toFixed(7), adjusted: true, updated: new Date().toISOString() };
      try { await jnSave(moved); if (routeMode) routeUndo.push({ rec: JSON.parse(JSON.stringify(rec)) }); msg = `${who} placed where its messengers ${elemOf(rec) === 'Pull-off' ? 'meet' : 'cross'}: moved ${fmtLen(fit.d)}. Held by ${names}${routeMode ? ' (↶ takes it back)' : ''}`; } // (↶: where it was placed)
      catch (e) { msg = `${who}: held by ${names}; not moved (could not save)`; }
    } else msg = fit.at ? `${who}: held by ${names}, already where its messengers ${elemOf(rec) === 'Pull-off' ? 'meet' : 'cross'}` : `${who}: held by ${names}. It stays where it was placed: ${fit.why}. Hold it to move it`;
    LOG.info('jn.done', { el: elemOf(rec), moved: !!(fit.at && fit.d >= 0.3), d: fit.d != null ? Math.round(fit.d) : null });
    renderPoles(); if (drw && !$('drawing').hidden && !drwEd) { const v = drw.view ? { ...drw.view } : null; openDrawing(true, v); }
    jnBarShow(msg, surf === 'drawing' && !!drw && !$('drawing').hidden); // (it says where it went, or why it stays)
  }
  $('jnBarDone').addEventListener('click', () => guard(jnPickDone, 'Not saved'));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && jnPick && !/^(INPUT|SELECT|TEXTAREA)$/.test((e.target && e.target.tagName) || '') && $('askBox').hidden) $('jnBarCancel').click(); }); // (Esc: as Cancel)
  $('jnBarCancel').addEventListener('click', () => { const P = jnPick; if (!P) { $('jnBar').hidden = true; return; } const j = points.find((x) => x.id === P.id), k = j ? jnAtt(j).length : 0; jnPickEnd(); if (j) toast(`${jnName(j)}: its poles as they were (${k} of ${P.need})${k < P.need ? ': open it and tap Choose the poles to add the others' : ''}`, 4500); });
  /** The poles chosen, and its messengers to them, on the map or the Drawing; the reach (JN_REACH_M) as a dashed ring. */
  function jnPaintSoon() { if (!jnPick) return; if (jnPick.surf === 'drawing') { if (drw) drawDrawing(); return; } jnPaintMap(); }
  function jnPaintMap() {
    if (!jnLayer) jnLayer = L.layerGroup().addTo(map); jnLayer.clearLayers(); const P = jnPick; if (!P || P.surf !== 'map') return;
    const j = points.find((x) => x.id === P.id); if (!j) return;
    L.circle([j.lat, j.lon], { radius: JN_REACH_M, color: '#e03131', weight: 1.5, dashArray: '5 7', fill: false, interactive: false }).addTo(jnLayer);
    P.ch.forEach((id) => { const p = points.find((x) => x.id === id); if (!p) return; L.polyline([[j.lat, j.lon], [p.lat, p.lon]], { color: '#e03131', weight: 2.5, dashArray: '6 5', interactive: false }).addTo(jnLayer);
      L.circleMarker([p.lat, p.lon], { radius: 16, color: P.fix.has(id) ? '#1c3f94' : '#2f9e44', weight: 4, fill: false, interactive: false }).addTo(jnLayer); });
    L.circleMarker([j.lat, j.lon], { radius: 13, color: '#e03131', weight: 3, fill: false, interactive: false }).addTo(jnLayer);
  }
  function jnPaintDrw(g, d) {
    const P = jnPick; if (!P || P.surf !== 'drawing' || !drw) return; const j = drwEdById(P.id); if (!j) return; const c = drwPx(j.xy);
    g.save(); g.strokeStyle = 'rgba(224,49,49,.55)'; g.lineWidth = 1.5 * d; g.setLineDash([5 * d, 7 * d]); g.beginPath(); g.arc(c[0], c[1], JN_REACH_M * drw.view.sc, 0, 2 * Math.PI); g.stroke();
    P.ch.forEach((id) => { const it = drwEdById(id); if (!it) return; const q = drwPx(it.xy); g.strokeStyle = '#e03131'; g.lineWidth = 2.5 * d; g.setLineDash([6 * d, 5 * d]); g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(q[0], q[1]); g.stroke();
      g.setLineDash([]); g.strokeStyle = P.fix.has(id) ? '#1c3f94' : '#2f9e44'; g.lineWidth = 4 * d; g.beginPath(); g.arc(q[0], q[1], 16 * d, 0, 2 * Math.PI); g.stroke(); });
    g.setLineDash([]); g.strokeStyle = '#e03131'; g.lineWidth = 3 * d; g.beginPath(); g.arc(c[0], c[1], 13 * d, 0, 2 * Math.PI); g.stroke(); g.restore();
  }
  /** Its record (Details): its poles, how many it still needs, Choose the poles. */
  function jnBoxRender() {
    const box = $('jnBox'); if (!box) return; const on = !!ed && !ed.acc && !!JN[ed.element]; box.hidden = !on; if (!on) return;
    const j = points.find((p) => p.id === ed.id), need = JN[ed.element].n, P = j ? jnAtt(j) : [], k = P.length;
    $('jnAtt').textContent = ed.mode === 'new' ? `Save it, then tap its ${need} poles on the map or the Drawing (on a cable: the cable's two poles are its first two).`
      : `${k ? P.map((p) => `${recName(p) || p.poleId} (${fmtLen(haversine(j, p))})`).join(', ') : 'no pole yet'}${k < need ? ` · needs ${need - k} more pole${need - k === 1 ? '' : 's'} (${k} of ${need})` : k > need ? ` · ${k} poles: a ${JN[ed.element].name} has ${need}` : ''}`;
    $('jnPickBtn').hidden = ed.mode === 'new' || ed.lock === 'closed';
  }
  $('jnPickBtn').addEventListener('click', async () => {
    if (!ed || !JN[ed.element] || ed.mode === 'new') return; const id = ed.id;
    if (edDirty()) { toast('Save your changes first, then Choose the poles', 3500); return; }
    ed.closeOK = true; await closeSheet(); const onD = !!drw && !$('drawing').hidden && stack[stack.length - 1] === 'drawing';
    if (!onD) { const j = points.find((p) => p.id === id); if (j) map.setView([j.lat, j.lon], Math.max(map.getZoom(), 17)); }
    jnPickStart(id, onD ? 'drawing' : 'map');
  });
  /* v2.42.24: the blocks the Drawing screen draws on the cable, as the plan does: a dummy NAP (DN: the template's green rounded box)
     and a hybrid closure (the template's P-Joint pentagon: proposed red filled, existing a blue outline) at their pole; each cable meets
     their sides. Keyed by the pole's ID: { kind: 'dn' | 'clo', xy, ax (the cable's direction through the pole, for the DN), old, cid, size }. */
  function drwBlocks(items, R, U) {
    const out = new Map(), nb = new Map(), byId = new Map(items.map((it) => [String(it.p.id), it]));
    (R.spans || []).forEach((sp) => { [[sp.ia, sp.ib], [sp.ib, sp.ia]].forEach(([a, b]) => { const q = byId.get(String(b)); if (!q) return; const k = String(a); if (!nb.has(k)) nb.set(k, []); nb.get(k).push(q.xy); }); });
    const dummy = (t) => /dummy/i.test(t || '');
    items.forEach((it) => {
      if (it.el !== 'Pole') return; const p = it.p, b = p.boq || {}, id = String(p.id), pins = items.filter((x) => x.on === it);
      const clPin = pins.find((x) => x.el === 'Closure'), dnPin = pins.find((x) => x.el === 'NAP' && dummy((x.p.boq || {}).napType));
      if (p.closure || p.closureId || clPin) { const cb = clPin && !(p.closure || p.closureId) ? clPin.p.boq || {} : b, old = clPin && !(p.closure || p.closureId) ? clPin.p.status === 'Existing' : b.cloSt === 'Existing';
        out.set(id, { kind: 'clo', xy: it.xy, old, cid: (p.closure || p.closureId ? p.closureId : clPin && (clPin.p.closureId || clPin.p.poleId)) || 'CLOSURE', size: cb.clo || '' }); return; }
      if (((p.nap || p.napId) && dummy(b.napType)) || ((p.nap2 || p.nap2Id) && dummy(b.nap2Type)) || dnPin) {
        const L = nb.get(id) || []; let ax = [1, 0];
        if (L.length === 1) { const v = [L[0][0] - it.xy[0], L[0][1] - it.xy[1]], l = Math.hypot(v[0], v[1]) || 1; ax = [v[0] / l, v[1] / l]; }
        else if (L.length > 1) { let best = null; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const u = [L[i][0] - it.xy[0], L[i][1] - it.xy[1]], w = [L[j][0] - it.xy[0], L[j][1] - it.xy[1]], c = (u[0] * w[0] + u[1] * w[1]) / ((Math.hypot(u[0], u[1]) * Math.hypot(w[0], w[1])) || 1); if (!best || c < best.c) best = { c, i, j }; }
          const v = [L[best.j][0] - L[best.i][0], L[best.j][1] - L[best.i][1]], l = Math.hypot(v[0], v[1]) || 1; ax = [v[0] / l, v[1] / l]; } // (the two most opposite spans: the cable through the pole)
        out.set(id, { kind: 'dn', xy: it.xy, ax, old: false, cid: p.napId || '' });
      }
    });
    return out;
  }
