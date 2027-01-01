  /** Why a record is not copied ('' : it is: an element Add Pin places with no photo needed). */
  function drwCopyWhy(r, m) {
    const el = elemOf(r), nm = recName(r) || r.poleId || el;
    if (m && (m.kind === 'nap' || m.kind === 'closure') && el === 'Pole') return `${m.kind === 'nap' ? 'The NAP' : 'The closure'} at ${nm} is in that pole's survey record: add one with Add Pin, or copy its label as a text`;
    if (el === 'Closure' || el === 'NAP' || UG_BOXES.has(el) || JN[el]) return '';
    if (el === 'Pole' && r.source === 'map' && /^(Proposed|New)$/.test(r.status || '')) return '';
    if (el === 'Pole') return `${nm} is a surveyed pole (its photos and GPS are the survey): add a new one with Add Pin, or copy its label as a text`;
    return `${nm} is a ${el === 'Site' ? (r.siteKind === 'OLT' ? 'OLT site' : 'tower site') : el} of the survey: add another with Add Pin`;
  }
  /** The next free number of a prefix in the project (its records' IDs, closure, NAP IDs), as Save gives one to a record saved without its ID. */
  function drwNextNo(pre, proj) { const re = new RegExp(`^${pre}-(\\d+)$`); let n = 0; for (const p of points) { if (p.project !== proj) continue; for (const v of [p.poleId, p.closureId, p.napId, p.nap2Id]) { const x = re.exec(String(v || '').toUpperCase()); if (x) n = Math.max(n, +x[1]); } } return `${pre}-${String(n + 1).padStart(4, '0')}`; }
  /** A new record copied from r, d (E, N metres) from where the Drawing shows r: its element, status, kind and sizes (its BOQ), its own new number; not its photos,
   *  marks, remarks, GPS, the route, a riser, a pull-off's or cross-over's chosen poles (its poles: its record, or the route). */
  function drwCopyRec(r, d, proj) {
    const it = drwEdById(r.id); if (!it) return null; const at = drwAt(it), E = at[0] + d[0], N = at[1] + d[1], ll = C.utmInverse(E, N, drw.zone, !!drw.south), now = new Date().toISOString(), el = elemOf(r);
    const b = JSON.parse(JSON.stringify(r.boq || {})); delete b.riser; delete b.p2p;
    const id = JN[el] ? jnNextId(el, points.filter((p) => p.project === proj)) : drwNextNo(GEN_PRE[el] || 'X', proj);
    const n = { id: uid(), project: proj, created: now, takenAt: now, source: 'map', poleId: id, poleType: el === 'Pole' ? r.poleType || '' : '', lat: +(+ll[0]).toFixed(7), lon: +(+ll[1]).toFixed(7), updated: now, by: byLine(),
      element: el, status: r.status || '', details: [], boq: b, remarks: '', closureId: '', nap: false, napId: '', nap2: false, nap2Id: '', closure: false, boxes: 0, marks: [], poleModel: false, models: [],
      gpsLat: null, gpsLon: null, accuracy: null, alt: null, adjusted: true, ...(r.color ? { color: r.color } : {}) };
    recTypeP(n, r); // ((beta 7.57, C5) the type's prefix as the pole it copies has it)
    if (r.closure && (el === 'Pole' || UG_BOXES.has(el))) { n.closure = true; n.closureId = drwNextNo('CL', proj); } // (its closure with it, a number of its own)
    if (r.nap && el === 'Pole') { n.nap = true; n.napId = drwNextNo('NAP', proj); if (r.nap2) { n.nap2 = true; n.nap2Id = drwNextNo('NAP', proj).replace(/\d+$/, (x) => String(+x + 1).padStart(x.length, '0')); } }
    if (!Object.keys(n.boq).length) delete n.boq;
    return n;
  }
  /** COPY's first look at what is selected: what can be copied (ids), the rest said with why. */
  function drwCopyPlan(ids) {
    const L = ids.map(mvById).filter(Boolean), recs = new Map(), txt = [], notes = [], why = [];
    for (const m of L) { const r = drwCmdRec(m); if (!r) continue; const w = drwCopyWhy(r, m); if (w) why.push(w); else recs.set(String(r.id), { r, m }); }
    for (const m of L) {
      if (DRW_SYMK.has(m.kind) && drwCmdRec(m)) continue;
      if (isNote(m)) { if (noteNow(m)) notes.push(m); continue; }
      const own = /^clo/.test(m.kind) ? drwCmdRec({ ...m, kind: 'closure' }) : /^nap/.test(m.kind) ? drwCmdRec({ ...m, kind: 'nap' }) : null, pid = own ? own.id : pidOf(m); if (pid != null && recs.has(String(pid))) continue; // (its labels come with the new one)
      const lines = ((pmeta(drw.project).mvText || {})[m.id] || drwTextOf(m)).map((x) => (x == null ? '' : String(x))); if (canOf(m).text && lines.some((x) => x.trim())) txt.push({ m, lines }); else why.push(`${drwMvName(m)}: not a text nor an Add Pin element`);
    }
    return { recs: [...recs.values()], txt, notes, why, ids: [...recs.values()].map((x) => x.m.id).concat(txt.map((x) => x.m.id), notes.map((m) => m.id)) };
  }
  /** The height of an item's texts (its first), for a text copy as high as it is. */
  const drwTxtH = (m) => { const T = drwOwnTexts(m); return T.length && T[0].m ? Math.hypot(T[0].m[2], T[0].m[3]) : 0; };
  /** COPY: what is selected copied d (E, N metres) away (one placement: one Undo step; the command folds its placements into one). */
  async function drwCmdCopy(ids, d, pick) {
    const K = drwCopyPlan(ids), proj = drw.project; if (!K.ids.length) return { say: K.why[0] || 'Nothing to copy' };
    const lk = K.recs.length && tmHooks.locked ? tmHooks.locked() : ''; if (lk) return { say: lk };
    const FR = drwCopyFree(K.ids, d); d = FR.d; // ((stage 32) the owner: "copies must never land on top of other details": the nearest free room
    const m0 = pmeta(proj), N = notesOf(m0).map((x) => ({ ...x })), add = []; let k = Date.now(); const nid = () => { while (N.some((x) => String(x.id) === `n${k}`) || add.some((x) => x.id === `n${k}`)) k++; return `n${k++}`; };
    for (const m of K.notes) { const n = noteNow(m, m0); if (n) add.push({ ...JSON.parse(JSON.stringify(n)), id: nid(), at: [+(+n.at[0] + d[0]).toFixed(2), +(+n.at[1] + d[1]).toFixed(2)] }); }
    const base = (() => { const q = drwMvs().find((x) => x.kind === 'details'); return q ? drwTxtH(q) : 0; })();
    for (const { m, lines } of K.txt) {
      const i = mvIx(m.id), B = drwMvBox(m, i), st = drwStyNow(m), n = { id: nid(), kind: 'text', at: [+(B[0] + d[0]).toFixed(2), +(B[1] + d[1]).toFixed(2)], lines }, a = drwAngNow(m), th = drwTxtH(m);
      if (Math.abs(((a + 540) % 360) - 180) > 0.05) n.rot = +(((a + 540) % 360) - 180).toFixed(2);
      const h = base > 0 && th > 0 ? Math.max(0.2, Math.min(5, th / base)) : +st.h || 1; if (Math.abs(h - 1) > 0.02) n.h = +h.toFixed(2);
      if (+st.color > 0) n.color = +st.color; if (drwBoldNow(m)) n.bold = true; if (drwItalNow(m)) n.italic = true;
      add.push(n);
    }
    const recs = K.recs.map(({ r }) => { const n = drwCopyRec(r, d, proj); if (n) points.push(n); return n; }).filter(Boolean); // (in points at once: the next one's number follows it)
    drwUndoPush(recs.length ? (add.length ? 'copied (texts and elements)' : `copied (${drwCmdN(recs.length, 'element', 'elements')})`) : `copied (${drwCmdN(add.length, 'text', 'texts')})`, recs.length ? recs.map((r) => ({ id: r.id, gone: true, project: proj })) : null);
    LOG.info('draw.cmd.copy', { texts: K.txt.length, notes: K.notes.length, recs: recs.length, why: K.why.length });
    const nm = { ...m0, ...(add.length ? { drwNotes: [...N, ...add] } : {}) }; S.meta = S.meta || {}; S.meta[proj] = nm; persist();
    const say = [K.txt.length ? `${drwCmdN(K.txt.length, 'label', 'labels')} copied as ${K.txt.length === 1 ? 'a text' : 'texts'} of yours` : '', K.notes.length ? drwCmdN(K.notes.length, 'text of yours copied', 'texts of yours copied') : '',
      recs.length ? `${recs.map((r) => `${r.poleId} (a new ${String(elemOf(r)).toLowerCase()})`).join(', ')}: ${recs.length === 1 ? 'a record' : 'records'} of the survey, counted in the BOQ as any pin added` : ''].filter(Boolean).join('; ');
    if (recs.length) { for (const r of recs) { try { await dbPut('points', r); } catch (e) { points.splice(points.indexOf(r), 1); toast('Could not save: try again', 3500); return null; } } changedAfterApproval(proj, 'record'); try { renderPoles(); } catch (e) { /* not ready */ } drwRecsShow(); }
    else drwKeep(nm);
    if (pick) drwCopyPick(add.map((n) => `note:${n.id}`)); // ((stage 32) a finger's Copy: the copies selected, ready to drag (the texts; a new record's items come with its plan). The command's COPY keeps what it copies selected, as CAD
    return { say: `${say}${FR.moved ? '; put in the free room nearby, not on other details' : ''}${K.why.length ? `. Not copied: ${K.why[0]}${K.why.length > 1 ? ` (and ${K.why.length - 1} more)` : ''}` : ''} (↶ undoes)` };
  }
  /** (stage 32) The copies selected once the plan has them (the selection left alone if it was changed meanwhile). */
  function drwCopyPick(ids) {
    if (!ids.length || !drw) return; const was = (drw.mvSels || []).join('|'), top = drwUndoStack[drwUndoStack.length - 1]; let n = 0; // (given up once the selection or the last change is another: Undo, a new change)
    const go = () => { if (!drw || (drw.mvSels || []).join('|') !== was || drwUndoStack[drwUndoStack.length - 1] !== top) return; const P = drw.ph; if (P && P.mvIdx && ids.every((id) => P.mvIdx.has(id))) { drwCmdSel(ids); return; } if (++n < 40) setTimeout(go, 150); };
    go();
  }
  /** MOVE: what is selected moved d (E, N metres), as a drag let go there (a pole's or a site's record moves with it, as when dragged). */
  async function drwCmdMove(ids, d, quiet) {
    const L = ids.map(mvById).filter((m) => m && canOf(m).move !== false); if (!L.length) return { say: 'Nothing selected can be moved' };
    drwNudgeEnd(); drw.mvDrag = null; const sc = drw.view.sc, dx = d[0] * sc, dy = -d[1] * sc;
    if (L.length === 1 && L[0].kind === 'photo') drwPhDrop(String(L[0].point), dx, dy); else await drwMvDrop(L[0].id, dx, dy, { grp: L.map((m) => m.id) });
    return quiet ? null : { say: `${L.length === 1 ? drwMvName(L[0]) : drwCmdN(L.length, 'item', 'items')} moved ${cmdM(Math.hypot(d[0], d[1]))} m (↶ undoes)` };
  }
  /** ROTATE and SCALE about a base point: each plan item's middle swung round it (f: 1) or taken from it (f: the factor), as a drag would move it; a pole's or a site's
   *  place is its record's and stays. */
  async function drwCmdAbout(ids, base, deg, f) {
    const a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); let n = 0;
    for (const id of ids) { const m = mvById(id), i = mvIx(id); if (!m || i == null || canOf(m).move === false || m.kind === 'pole' || m.kind === 'site') continue;
      const B = drwMvBox(m, i), x = (B[0] - base[0]) * f, y = (B[1] - base[1]) * f, nx = base[0] + x * c - y * s, ny = base[1] + x * s + y * c; if (Math.hypot(nx - B[0], ny - B[1]) < 0.01) continue;
      await drwCmdMove([id], [nx - B[0], ny - B[1]], true); n++; }
    return n;
  }
  async function drwCmdTurn(ids, deg, base) {
    const all = drw.tbAll; drw.tbAll = false; let sw = 0;
    if (!base && ids.length > 1) { const P = ids.map((id) => drwCmdOut(id)).filter(Boolean).flatMap((o) => o.pts); if (P.length) { const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]); base = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; } } // ((stage 32) a group is one unit: about its own middle
    try { if (base) sw = await drwCmdAbout(ids, base, deg, 1); const L = ids.map(mvById).filter(Boolean), T = L.filter((m) => canOf(m).rotate); if (T.length) drwRotSet(T, (m) => drwAngNow(m) + deg, `turned ${deg > 0 ? '+' : ''}${cmdM(deg)}°`);
      drwCmdSel(ids); return { say: `${T.length || sw ? `${drwCmdN(T.length, 'item', 'items')} turned ${cmdM(deg)}°${sw ? `, ${sw} swung round the base point` : ''}` : 'Nothing selected can be turned'}${L.length > T.length && T.length ? ` (${L.length - T.length} cannot turn)` : ''}` };
    } finally { drw.tbAll = all; }
  }
  async function drwCmdSize(ids, f, base) {
    const all = drw.tbAll; drw.tbAll = false; let sw = 0, n = 0, held = 0;
    try { if (base) sw = await drwCmdAbout(ids, base, 0, f);
      for (const id of ids) { const m = mvById(id), Z = m && drwSzOf(m); if (!Z) continue; let v = Z.v * f; if (v < Z.lo || v > Z.hi) { v = Math.max(Z.lo, Math.min(Z.hi, v)); held++; } v = Z.f === 'size' ? +v.toFixed(1) : +v.toFixed(2); if (Math.abs(v - Z.v) < 1e-3) continue; drwSizeSet(m, v); n++; }
      drwCmdSel(ids); return { say: n || sw ? `${drwCmdN(n, 'item', 'items')} sized ×${cmdM(f)}${held ? ` (${held} held to the sizes the plan takes: 50% to 300%)` : ''}${sw ? `, ${sw} moved from the base point` : ''}` : 'Nothing selected has a size to change' };
    } finally { drw.tbAll = all; }
  }
  /** ERASE: each as the bar's Delete does it (a note, a field of its record, a point: asked first; left off the plan); what Delete does not take: hidden. */
  async function drwCmdErase(ids) {
    const L = ids.map(mvById).filter(Boolean), D = L.filter((m) => !!delOf(m)), H2 = L.filter((m) => !delOf(m) && canHide(m)); if (!D.length && !H2.length) return { say: 'Nothing selected can be erased' };
    if (D.length) await drwDelete(D); const h = H2.map((m) => mvById(m.id)).filter(Boolean); if (h.length) drwHideSet(h, true); return null;
  }
  /** MATCHPROP: the source's style (text size, bold, italic, format, colour, highlight, symbol size, line weight) onto each destination that takes it; one Undo step. */
  function drwCmdMatch(srcId, ids) {
    const s = mvById(srcId), T = ids.map(mvById).filter((m) => m && m.id !== srcId); if (!s) return { say: 'No source' }; if (!T.length) return { say: 'Nothing to match' };
    const sty = drwStyNow(s), proj = drw.project, m0 = pmeta(proj), St = { ...(m0.mvStyle || {}) }; let NT = null, n = 0;
    const TXT = ['h', 'bold', 'italic', ...FMT_KEYS.filter((k) => k !== 'color' && k !== 'h' && k !== 'bold' && k !== 'italic')], put = (o, k) => { if (sty[k] != null) o[k] = sty[k]; else delete o[k]; };
    for (const m of T) {
      if (isNote(m)) { NT = NT || notesOf(m0).map((x) => ({ ...x })); const x = NT.find((q) => `note:${q.id}` === m.id); if (!x || x.kind === 'photo') continue; const js = JSON.stringify(x); for (const k of ['h', 'bold', 'italic', 'color', 'hl']) put(x, k); if (JSON.stringify(x) !== js) n++; continue; }
      const C2 = canOf(m), o = { ...(St[m.id] || {}) }, js = JSON.stringify(o);
      if (C2.text) TXT.forEach((k) => put(o, k)); if (C2.color) put(o, 'color'); if (C2.hl) put(o, 'hl'); /* ((beta 7.30) its highlight */ if (C2.scale) put(o, 'scale'); if (C2.lw) put(o, 'lw');
      if (JSON.stringify(o) !== js) { n++; if (Object.keys(o).length) St[m.id] = o; else delete St[m.id]; }
    }
    if (!n) return { say: 'Nothing changed: they already look like it' };
    drwUndoPush('properties matched'); LOG.info('draw.cmd.match', { n }); drwKeep({ ...m0, mvStyle: St, ...(NT ? { drwNotes: NT } : {}) }); return { say: `${drwCmdN(n, 'item', 'items')} now look like ${drwMvName(s)} (↶ undoes)` };
  }
  /** SELECTSIMILAR: every item of the plan of the kinds selected (those left off the plan only with Show hidden). */
  function drwCmdSimilar(ids) {
    const K = new Set(ids.map(mvById).filter(Boolean).map((m) => m.kind)), HM = pmeta(drw.project).mvHide || {}, L = drwMvs().filter((m) => K.has(m.kind) && !(HM[m.id] && !drw.showHid) && !(m.hidden && !HM[m.id]) && !(isNote(m) && !noteNow(m))).map((m) => m.id);
    drwCmdSel(L); return { say: `${L.length} selected: ${[...K].map((k) => (MV_NOUN[k] || ['item', 'items'])[1]).join(', ')}` };
  }
  /** ZOOM: k 'e' (the whole drawing, as Fit), 'in', 'out', 'f' (a factor a), 'w' (a window: corners a, b), 's' (what is selected: ids a). */
  function drwCmdZoom(k, a, b) {
    const cv = $('drawCanvas'), v = drw.view, box = (P) => { const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
    if (k === 'e') fitDrawing(); else if (k === 'in' || k === 'out') v.sc *= k === 'in' ? 1.25 : 0.8; else if (k === 'f') v.sc *= +a > 0 ? +a : 1;
    else { const B = k === 'w' ? box([a, b]) : box(a.map(drwCmdOut).filter(Boolean).flatMap((o) => o.pts)); if (!B.every(Number.isFinite)) return { say: 'Nothing to zoom to' }; const w = Math.max(1, B[2] - B[0]), h = Math.max(1, B[3] - B[1]); drw.view = { ...v, cx: (B[0] + B[2]) / 2, cy: (B[1] + B[3]) / 2, sc: Math.min(cv.width / (w * 1.15), cv.height / (h * 1.15)) }; }
    drawDrawing(); return null;
  }
  /** The Drawing's part of the command line: what it shows, picks and does. */
  function drwCmdAttach() {
    if (!window.GeCmd || drwCmd) return;
    const keep = (k) => (k === 'e' && !drwEditing()) || (k === 'v' && drwEditing()); // (7.14's E: Edit, V: View)
    drwCmd = window.GeCmd.attach({
      name: 'drawing', bar: $('drawWrap'), ov: $('drawWrap'), on: drwCmdOn, keep, alive: () => !!drw && !$('drawing').hidden && stack[stack.length - 1] === 'drawing' && !drwEd, // (a plan being made again after a record changed: the command goes on) phone: () => !!(window.matchMedia && window.matchMedia('(max-width: 699px), (hover: none) and (pointer: coarse)').matches),
      keyOk: (e, how) => { const t = e.target; if (typingIn(t) || !$('askBox').hidden || boxOpen() || !$('drawTxtBox').hidden || !$('drawCtx').hidden || !$('drawGuide').hidden) return false;
        if (t && t.closest && t.closest('#drawChgBox, #drawWhatBox, #drawIcoPop, #drawMapMenu, #drawCefMenu, .gecmd-sheet')) return false;
        if (how === 'repeat' || (how !== true && (e.key === ' ' || e.key === 'Enter'))) return !(t && t.closest && t.closest('button, a, select, summary, [role=button], [role=menuitem]'));
        return true; },
      toWorld: (x, y) => drwEN({ clientX: x, clientY: y }), toScreen: (p) => { const q = drwPx(p), r = $('drawCanvas').getBoundingClientRect(), d = window.devicePixelRatio || 1; return [r.left + q[0] / d, r.top + q[1] / d]; },
      sel: () => drwSels(), selSet: (ids) => drwCmdSel(ids), selDraw: true, has: (id) => !!mvById(id),
      pick: (p, e) => { let ev = e; if (!ev || ev.clientX == null) { const q = drwPx(p), r = $('drawCanvas').getBoundingClientRect(), d = window.devicePixelRatio || 1; ev = { clientX: r.left + q[0] / d, clientY: r.top + q[1] / d, pointerType: 'mouse' }; } for (const c of drwCands(ev)) if (c.id) return c.id; return null; },
      all: () => { const HM = pmeta(drw.project).mvHide || {}; return drwMvs().filter((m) => !(HM[m.id] && !drw.showHid) && !(m.hidden && !HM[m.id]) && !(isNote(m) && !noteNow(m))).map((m) => m.id); },
      outline: drwCmdOut, inBox: (p0, p1, mode) => drwInBox(p0, p1, mode), // ((stage 32, item 91) Select objects: Window / Crossing
      edit: () => { drwCtxClose(); if (!drwEditing()) drwModeSet('edit', 'cmd'); if (drw && drw.add) drwAddEnd(); return drwEditing(); },
      mark: () => (drwUndoStack.length ? drwUndoStack[drwUndoStack.length - 1] : null), merge: (mk, name) => drwUndoFold(mk, `${String(name).toLowerCase()} (command)`),
      say: (t) => toast(t, 4500), log: (w, o) => LOG.info(`draw.${w}`, o || {}),
      words: { COPY: 'Copy: a label as a text of yours, an Add Pin element as a new one', ERASE: 'Erase: as Delete (the plan only, or its record)', HIDE: 'Hide: leave off the plan', RESET: 'Back to automatic', ID: 'ID point: its E / N and latitude, longitude' },
      ops: {
        copyCheck: (ids) => { const K = drwCopyPlan(ids); return { ids: K.ids, say: K.ids.length ? `${drwCmdN(K.ids.length, 'item', 'items')} to copy${K.why.length ? `; not copied: ${K.why[0]}${K.why.length > 1 ? ` (and ${K.why.length - 1} more)` : ''}` : ''}` : `Not copied: ${K.why[0] || 'nothing selected'}` }; },
        copy: (ids, d) => drwCmdCopy(ids, d), move: (ids, d) => drwCmdMove(ids, d), rotate: drwCmdTurn, scale: drwCmdSize, erase: drwCmdErase,
        hide: (ids) => { const L = ids.map(mvById).filter((m) => m && canHide(m)); if (!L.length) return { say: 'Nothing selected can be hidden' }; drwHideSet(L, true); return null; },
        show: (ids) => { const HM = pmeta(drw.project).mvHide || {}; if (!Object.keys(HM).length) return { say: 'Nothing is hidden' }; if (ids) { const L = ids.map(mvById).filter((m) => m && HM[m.id]); if (!L.length) return { say: 'None of these is hidden' }; drwHideSet(L, false); return null; } drwUnhide(); return { say: 'Everything hidden is shown again (↶ undoes)' }; },
        text: (at) => new Promise((res) => { const p = at.map((v) => +(+v).toFixed(2)); drwTxtOpen({ title: 'Add text', sub: 'One line per line, its format over it. It goes where you clicked; drag it to move it, the toolbar turns, sizes and colours it.', lines: [], need: true, ok: 'Add', fmt: { m: null }, onSave: (L, F) => { drwNoteAdd({ kind: 'text', at: p, lines: L, ...noteFmt(F, true) }); res(null); }, onCancel: () => res({ say: 'No text added' }) }); }),
        color: (ids, v) => { const L = ids.map(mvById).filter((m) => m && canOf(m).color); if (!L.length) return { say: 'Nothing selected takes a colour' }; const all = drw.tbAll; drw.tbAll = false; try { drwStyleSet(L, 'color', String(v)); } finally { drw.tbAll = all; } return null; },
        order: (ids, op) => { const L = ids.map(mvById).filter(Boolean); if (L.length) drwOrderSet(L, op); return null; },
        match: drwCmdMatch, similar: drwCmdSimilar,
        reset: (ids) => { if (!ids) { drwChgAllBack(); return null; } const L = ids.map(mvById).filter((m) => m && drwHandOf(m)); if (!L.length) return { say: 'Nothing selected was changed by hand' }; drwMvAuto(null, L.map((m) => m.id)); return null; },
        undo: () => drwUndo(), redo: () => drwRedo(),
        zoom: drwCmdZoom, pan: (d) => { drw.view.cx -= d[0]; drw.view.cy -= d[1]; drawDrawing(); return null; },
        regen: () => { if (typeof drwUpdateNow === 'function') return drwUpdateNow(); $('drawRegen').click(); return { say: 'Making the plan preview again' }; }, // ((beta 7.22, automatic) Update now, when the Drawing has it)
        autoNow: () => (typeof drwAutoOn === 'function' ? !!drwAutoOn() : null),
        auto: (on) => { if (typeof drwAutoSet === 'function') return drwAutoSet(!!on); return { say: 'Automatic On / Off: not in this version of the Drawing' }; }, // ((beta 7.22, automatic) its switch, when the Drawing has it)
        rearrange: () => { if (!drwLockOn()) return { say: 'Nothing to re-arrange yet: the plan keeps its places from your first edit' }; return drwRearrange(); },
        exportPlan: () => { openPlanExport(); return null; }, planStyle: () => { openStyle(); return null; },
        idSay: (p) => { const ll = C.utmInverse(p[0], p[1], drw.zone, !!drw.south); return `E = ${cmdM(p[0])} m, N = ${cmdM(p[1])} m (UTM ${drw.zone}${drw.south ? 'S' : 'N'}); ${(+ll[0]).toFixed(6)}°, ${(+ll[1]).toFixed(6)}°`; },
      },
      more: [{ name: 'EDIT', alias: ['ED'], words: 'Edit: select and change the plan', group: 'Look', run: () => { drwModeSet('edit', 'cmd'); } },
        { name: 'VIEW', alias: ['VI'], words: 'View: nothing on the plan moves', group: 'Look', run: () => { drwModeSet('view', 'cmd'); } }],
    });
    $('drawCmd').addEventListener('click', () => { if (drwCmd) drwCmd.list(); });
  }
  drwCmdAttach();
  /* (beta 7.14, View / Edit) The owner: "add view and edit button on drawing. The user need to click edit mode before going to select and do some editing. This is so
     that the user cannot accidentally move or edit the element while dragging." The switch View | Edit heads the row of the Drawing's tools (Edit took Select's place).
     The Drawing opens in View, every time (another project, another visit; drawn anew in the same visit, as after a record changed, it stays as it was): a drag pans,
     a pinch or the wheel zooms, nothing on the plan is selected, moved, turned or changed (no toolbar, no handles; Text, Photo and More put away); Undo and Redo stay.
     A tap on the plan's elements says, once a visit, a moment, by the switch: "Tap Edit to change the plan"; a point tapped still says what it is (its record's line,
     a site's CEF plan, the splicing details) and a cable tapped still lights its run: looking, not changing. A right-click: a menu of one, "Edit this" (Edit on, it
     selected), on the empty plan "Edit". ✎ Edit route (an editing tool, as Add Pin in it) turns Edit on first. Edit: as beta 7.13, a thin blue frame round the plan;
     Edit pressed again while a text or a photo is being added: back to selecting (Select's job). Leaving Edit drops the selection and stops adding. Keys: E Edit,
     V View (not while typing; E zoomed in on the Drawing before: + and = still do). Shown with the template plan, as the row (without it the Drawing is a viewer). */
  let drwModeSayT = 0;
  /** Whether the plan can be changed now: Edit on. */
  const drwEditing = () => !!drw && drw.mode === 'edit';
  /** The switch is there: the row of the Drawing's tools shown (the template plan; not in ✎ Edit route). */
  const drwModeOn = () => !!drw && !!drw.plWant && !drwEd && !$('drawing').hidden;
  /** View or Edit (why: what asked for it, for the log). Leaving Edit: the selection dropped, adding stopped, the trays, the menu and the list put away. */
  function drwModeSet(mode, why) {
    if (!drw) return; const m = mode === 'edit' ? 'edit' : 'view';
    if (m === 'edit' && drw.mode !== 'edit' && !permGate('edit', why || 'button')) { drwIcoRender(); return; } // (beta 7.16, Permissions) Edit (the switch, E, the right-click menu's Edit this, a test's hook)
    if (drw.mode === m) { if (m === 'edit' && drw.add) drwAddEnd(); drwIcoRender(); return; } // (Edit pressed again while adding a text or a photo: back to selecting, as Select did)
    drw.mode = m; LOG.info('draw.mode', { mode: m, why: why || 'button' });
    if (m === 'edit' && !S.drwGuideOff && !drw.guideSaid && (why || 'button') === 'button') { drw.guideSaid = true; drwGuideOpen(0, 'edit'); } // ((beta 7.21, editing aids) the first time: how to edit the plan, in three steps
    if (m === 'view') { if (drwCmd && drwCmd.busy()) drwCmd.cancel(); drwNudgeEnd(); drwBoxDrop(); drw.boxOn = false; drwBoxChip(); /* ((stage 32, item 91) View: Box off) */ drwCtxClose(); drwIcoPop(null); drwChgOpen(false); if (drw.add) drwAddEnd(); drw.mvDrag = null; drw.hDrag = null; drw.phDrag = null; drwSelClear(); drw.tbMore = false; drw.tapC = null; drw.tapLast = null; if (drw.showHid) { drw.showHid = false; drwMvShowPins(); drawDrawing(); } } // ((beta 7.20, Drawing) View: what is hidden left off the screen too)
    else drwModeSay(null);
    drwIcoRender(); drwPlanUi(); drwPhHint(); drwTbRender(); drawDrawing();
  }
  /* (beta 7.21, editing aids) The owner: "make it more dynamic and intuitive editing like a professional way.. helping non technical people understand it even better".
     The first time Edit is turned on (on this phone or computer), a guide of three steps over the screen (DRW_GUIDE, a picture each): select; drag, size by a corner,
     turn by the round handle; Undo and the list of changes. Next / Back (the arrow keys too), Got it at the end (seen: not shown again), Don't show again at any step
     (S.drwGuideOff), ✕ or Esc (shown again the next time Edit is turned on, on another visit). On the switch's Edit (the way a person new to it turns it on; not E, the
     right-click menu's Edit this, ✎ Edit route or a test's hook, which go straight to work); the Tutorial's Drawing topic opens it again (Show the guide). */
  const GPIC = (b) => `<svg viewBox="0 0 300 132" xmlns="http://www.w3.org/2000/svg" font-family="Arial, Helvetica, sans-serif">${b}</svg>`;
  const GBOX = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#fff" stroke-width="4"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#1c7ed6" stroke-width="1.8"/>${[[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([a, b]) => `<rect x="${a - 4.5}" y="${b - 4.5}" width="9" height="9" fill="#fff" stroke="#1c7ed6" stroke-width="1.8"/>`).join('')}`;
  const GLBL = (x, y) => `<text x="${x}" y="${y}" font-weight="700" font-size="13" fill="#111">CC-9003</text><text x="${x}" y="${y + 15}" font-size="11" fill="#111">CA 8-10</text>`;
  const GPOLE = '<path d="M14 108H286" stroke="#e03131" stroke-width="2" stroke-dasharray="9 6"/><circle cx="74" cy="108" r="6" fill="#fbfbf8" stroke="#111" stroke-width="1.6"/><path d="M68 108h12M74 102v12" stroke="#111" stroke-width="1.4"/><circle cx="226" cy="108" r="6" fill="#fbfbf8" stroke="#111" stroke-width="1.6"/><path d="M220 108h12M226 102v12" stroke="#111" stroke-width="1.4"/>';
  const DRW_GUIDE = [
    { t: 'Tap to select', x: 'Tap anything on the plan (a label, a number, a pole, a photo) to select it. A blue box goes round it, and the bar names it with its main tools; More ▾ has the rest.',
      pic: GPIC(`${GPOLE}${GLBL(96, 56)}${GBOX(90, 40, 74, 38)}<circle cx="140" cy="62" r="15" fill="#1c7ed6" opacity=".18"/><path d="M136 56l13 8.5-5.6 1.4 3.1 6.4-2.5 1.2-3.1-6.4-4.9 4z" fill="#132033" stroke="#fff" stroke-width="1.2" stroke-linejoin="round"/><path d="M90 30h-4M168 30h4" stroke="none"/>`) },
    { t: 'Drag it, size it, turn it', x: 'Drag it to move it: a pink line shows when it lines up with what is near (rest a moment and it snaps to it; Alt on a computer drags it free). Pull a corner to make it bigger or smaller. Turn it with the round handle above it: it stops at level, upright and 45°.',
      pic: GPIC(`${GPOLE}<rect x="36" y="30" width="62" height="32" fill="none" stroke="#868e96" stroke-width="1.2" stroke-dasharray="4 3"/><path d="M102 50h34m-6-5 6 5-6 5" fill="none" stroke="#1c7ed6" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M146 22V96" stroke="#e64980" stroke-width="1.3"/>${GLBL(152, 54)}${GBOX(146, 38, 74, 38)}<path d="M226 82l10 10m0-7v7h-7" fill="none" stroke="#1c7ed6" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M183 38V24" stroke="#1c7ed6" stroke-width="1.6"/><circle cx="183" cy="16" r="9" fill="#fff" stroke="#1c7ed6" stroke-width="1.8"/><path d="M187.4 14.2a4.6 4.6 0 1 0 .3 3.6" fill="none" stroke="#1c7ed6" stroke-width="1.6" stroke-linecap="round"/><path d="M188.5 10.8v3.6h-3.6" fill="none" stroke="#1c7ed6" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><text x="200" y="20" font-size="11" font-weight="700" fill="#1c7ed6">45°</text>`) },
    { t: 'Undo, and your changes', x: '↶ Undo takes back the last change, one step at a time (Ctrl + Z on a computer). The chip at the top lists every change you made, in plain words: tap one to see it, or put it back to automatic.',
      pic: GPIC(`<rect x="34" y="34" width="74" height="64" rx="14" fill="#fff" stroke="#d2d9e4" stroke-width="1.5"/><path d="M56 60h20a11 11 0 0 1 0 22H65M56 60l8-8M56 60l8 8" fill="none" stroke="#132033" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><text x="71" y="94" font-size="11" font-weight="700" fill="#132033" text-anchor="middle">Undo</text><rect x="128" y="48" width="146" height="34" rx="17" fill="#fff" stroke="#1c7ed6" stroke-width="1.8"/><path d="M146 57v16M138 65h16M146 57l-2.6 2.6M146 57l2.6 2.6M146 73l-2.6-2.6M146 73l2.6-2.6M138 65l2.6-2.6M138 65l2.6 2.6M154 65l-2.6-2.6M154 65l-2.6 2.6" fill="none" stroke="#0b3d70" stroke-width="1.5" stroke-linecap="round"/><text x="162" y="70" font-size="13" font-weight="700" fill="#0b3d70">2 moved · 3 changed</text>`) },
  ];
  let drwGuideK = 0, drwGuideFrom = null;
  /** The guide opened at step k (from: what opened it, for the log: edit, tutorial). */
  function drwGuideOpen(k, from) {
    const B = $('drawGuide'); if (!B) return; drwGuideK = Math.max(0, Math.min(DRW_GUIDE.length - 1, k || 0)); drwGuideFrom = from || 'edit'; drwCtxClose();
    B.hidden = false; drwGuideRender(); LOG.info('draw.guide', { from: drwGuideFrom }); const n = B.querySelector('[data-g="next"]'); if (n) n.focus({ preventScroll: true });
  }
  /** Its step shown: the picture, "1 of 3", the words, the dots, Back while not the first, Got it on the last. */
  function drwGuideRender() {
    const G = DRW_GUIDE[drwGuideK], n = DRW_GUIDE.length; $('drawGuidePic').innerHTML = G.pic; $('drawGuideN').textContent = `${drwGuideK + 1} of ${n}`; $('drawGuideT').textContent = G.t; $('drawGuideX').textContent = G.x;
    $('drawGuideDots').innerHTML = DRW_GUIDE.map((x, k) => `<i${k === drwGuideK ? ' class="on"' : ''}></i>`).join('');
    const B = $('drawGuide'), bk = B.querySelector('[data-g="back"]'), nx = B.querySelector('[data-g="next"]'); bk.hidden = drwGuideK === 0; nx.textContent = drwGuideK === n - 1 ? 'Got it' : 'Next';
    if (!B.contains(document.activeElement) || document.activeElement.hidden) nx.focus({ preventScroll: true }); // (the keys stay with it when Back goes)
  }
  /** The guide put away (how: done, off, close): done (Got it) or off (Don't show again): not shown by itself again. */
  function drwGuideClose(how) {
    const B = $('drawGuide'); if (!B || B.hidden) return false; B.hidden = true; $('drawGuidePic').innerHTML = '';
    if (how === 'done' || how === 'off') { S.drwGuideOff = true; persist(); } LOG.info('draw.guide.end', { how, step: drwGuideK + 1, from: drwGuideFrom }); return true;
  }
  $('drawGuide').addEventListener('click', (e) => { const b = e.target.closest('button[data-g]'); if (!b) { if (e.target === $('drawGuide')) drwGuideClose('close'); return; } e.preventDefault(); const g = b.dataset.g;
    if (g === 'close') drwGuideClose('close'); else if (g === 'off') drwGuideClose('off'); else if (g === 'back') { drwGuideK = Math.max(0, drwGuideK - 1); drwGuideRender(); }
    else if (g === 'next') { if (drwGuideK >= DRW_GUIDE.length - 1) drwGuideClose('done'); else { drwGuideK++; drwGuideRender(); } } });
  document.addEventListener('keydown', (e) => { // (while it is open: Esc puts it away; ← →: Back, Next; before the plan's keys)
    if ($('drawGuide').hidden) return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); drwGuideClose('close'); }
    else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); drwGuideK = Math.max(0, Math.min(DRW_GUIDE.length - 1, drwGuideK + (e.key === 'ArrowRight' ? 1 : -1))); drwGuideRender(); } }, true);
  /** Said by the switch, a moment, once a visit (Edit nudged with it); null: put away now. */
  function drwModeSay(t) {
    const P = $('drawModeSay'), E = $('drawModeEdit'); if (!P) return; clearTimeout(drwModeSayT);
    if (t == null) { P.hidden = true; P.textContent = ''; if (E) E.classList.remove('nudge'); return; }
    if (!drw || drw.modeSaid) return; drw.modeSaid = true; P.textContent = t; P.hidden = false; if (E) { E.classList.remove('nudge'); void E.offsetWidth; E.classList.add('nudge'); }
    drwCardSync(); { const I = [$('drawCard'), $('drawHint')].find((x) => x && !x.hidden && x.offsetHeight); P.style.bottom = drwWide() < 700 && I ? `${I.offsetHeight + 22}px` : ''; } // (a phone: by the switch under the plan, above the information line)
    LOG.info('draw.mode.say', {}); drwModeSayT = setTimeout(() => { P.hidden = true; if (E) E.classList.remove('nudge'); }, 2600);
  }
  /** A tap in View: a point says what it is (its record's line, as before the plan's tools; nothing of the plan selected), elsewhere a cable's run lit or the line put
   *  away; on the plan's elements also "Tap Edit to change the plan", once a visit. */
  function drwTapView(e) {
    const C = drwCands(e), pt = C.find((c) => c.pt), el = C.some((c) => c.id || c.photo); drw.tapC = null; drw.tapLast = null;
    const bx = isOdn(drw.project) ? C.find((c) => c.pt || /^(nap|idt|clo|clolbl):/.test(c.id || '')) : null, bp = bx && !bx.pt ? pidOf(mvById(bx.id)) : null; drw.viewHit = bp != null ? bx.id : ''; // ((beta 7.83, photo 2) an ODN's box or closure itself: its pole's line, its own link lit)
    if (bp != null) drwPtTap(bp, null); else if (pt) drwPtTap(pt.pt, null); else drwTapNone(e, false);
    if (el && drwModeOn()) drwModeSay(drwPhUnder(e) ? `${matchMedia('(pointer:coarse)').matches ? 'Double-tap' : 'Double-click'} a photo to open it` : 'Tap Edit to change the plan'); // ((beta 7.70) on a photo: how it opens)
  }
  /** The right-click menu in View (x, y: page pixels; hit: what is there, { clientX, clientY }, or null on the empty plan): Edit this, or Edit. */
  function drwCtxView(x, y, hit) {
    const M = $('drawCtx'); if (!M || !drw) return false; M.textContent = '';
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'menuitem'); b.dataset.a = 'edit'; const t = hit ? 'Edit this: Edit on, it selected' : 'Edit: select, move and change what is on the plan'; b.title = t; b.setAttribute('aria-label', t);
    const ic = $('drawModeEdit').querySelector('svg.dpi'); if (ic) b.appendChild(ic.cloneNode(true)); const sp = document.createElement('span'); sp.textContent = hit ? 'Edit this' : 'Edit'; b.appendChild(sp);
    b.addEventListener('click', () => { drwCtxClose(); if (!drw) return; drwModeSet('edit', 'menu'); if (hit) { drw.tapC = null; drwTapAt0({ clientX: hit.clientX, clientY: hit.clientY, pointerType: 'mouse' }, false); drw.tapLast = null; } });
    M.appendChild(b); if (hit) { const c = drwCands(hit).find((q) => q.id); if (c) drwCtxOdn([mvById(c.id)].filter(Boolean), M); }
    else if (abOn()) abItems('drawing').forEach((x) => { const n = document.createElement('button'); n.type = 'button'; n.setAttribute('role', 'menuitem'); n.dataset.a = x.a; n.title = x.tip; n.innerHTML = `<svg class="dpi" viewBox="0 0 24 24" aria-hidden="true"><use href="${x.ico}"/></svg><span>${x.t}</span>`; n.addEventListener('click', () => { drwCtxClose(); guard(x.go, 'Not drawn'); }); M.appendChild(n); }); // (beta 7.77)
    if (!hit) arDrwAdd(M, x, y); // (beta 7.81)
    M.hidden = false; drwCtxPlace(x, y); M.dataset.x = String(x); M.dataset.y = String(y); b.focus({ preventScroll: true }); LOG.info('draw.ctx', { n: M.querySelectorAll('button').length, view: true }); return true;
  }
  $('drawMode').addEventListener('click', (e) => { const b = e.target.closest('button[data-m]'); if (!b || !drw) return; e.preventDefault(); drwModeSet(b.dataset.m, 'button'); });
  /* (beta 7.14, Changed by hand) The owner: "under edit, the # if edit items changed by hand . If possible an icon with number of move items." In Edit, a chip over the
     plan (its upper right, where 7.9–7.13's "placed by hand · Back to automatic" chip was, clear of the round tools): a move icon with the number of the plan's
     elements MOVED by hand (placed, slid along their cable, a cable label's arrow tip, a pole or a point drawn elsewhere or moved on the Drawing) and how many were
     changed by hand in all (moved, turned, sized or styled, their text, left off the plan, their draw order; texts and photos of your own added; each element once;
     a style for All like it, one each), following every change, Undo and Redo. Tapped: the list "Changed by hand": each element by its name and what was done
     (Moved, Turned, Size and style, Text, Left off, Order, Added), Show (selected, brought into view) and Put back (its plan-only changes undone: one Undo step; a
     text or photo of yours: Remove); Put all back at its foot (asked first; one Undo step; your own texts and photos stay). What the Drawing changed in a record
     (Existing / Proposed, a field deleted, a pole moved on the Drawing, a line written into its record) is counted and listed too, "in the record": Undo takes it
     back, Put back does not. Kept per project with the Drawing's other edits (pmeta: mvRec, the elements whose record the Drawing changed and how; mvTurn, a pole's
     details or a cable label turned where the plan put it, so that it counts as turned, not moved), out of shareMeta as they are, in every Undo step. */
  const CHG_DID = { moved: 'Moved', turned: 'Turned', style: 'Size and style', text: 'Text', hide: 'Left off', order: 'Order', added: 'Added' }, CHG_REC = { moved: 'Moved', status: 'Existing / Proposed', del: 'Deleted', text: 'Text' };
  const CHG_PT = new Set(['ph', 'num', 'lbl', 'pole', 'site', 'sitelbl', 'sitename', 'nap', 'clo', 'clolbl', 'loop', 'loopsym', 'guy', 'gnd', 'arm', 'clamp', 'msg', 'msgtext']);
  /** The point an element's id names (its first part after the kind), or null (a cable label, a span, a street, a landmark…). */
  const chgPid = (id) => { const s0 = String(id), i = s0.indexOf(':'); return i > 0 && CHG_PT.has(s0.slice(0, i)) ? s0.slice(i + 1).split(':')[0] : null; };
  /** What the Drawing changed in records, kept with the plan's edits (nm: the project's pmeta being kept, changed here; E: [[element id, [point ids]], …]; w: moved,
   *  status, del, text). */
  const drwRecLog = (nm, E, w) => { if (E && E.length) { const L = { ...mvOk(nm.mvRec, isObj) }; for (const [id, P] of E) { const x = L[id] || {}, p0 = Array.isArray(x.p) ? x.p : [], w0 = Array.isArray(x.w) ? x.w : []; L[id] = { p: [...new Set([...p0.map(String), ...P.map(String)])], w: [...new Set([...w0, w])] }; } nm.mvRec = L; } return nm; }; // ((beta 7.16, Fixes) an entry left broken: made whole)
  /** The elements changed by hand on a project's plan: rows { id, kind, did (Set of CHG_DID), rec (Set of CHG_REC: in the record), moved, note, of (All like it: the
   *  kind) }, in the plan's order (the others after, the styles for All like it last). An element of a point deleted since: not listed. */
  function drwChgRows(proj) {
    const m = pmeta(proj), R = new Map(), alive = new Set(points.filter((p) => p && p.project === proj).map((p) => String(p.id))), T = mvOk(m.mvTurn, (v) => v != null), NT = notesOf(m), N = new Set(NT.map((n) => `note:${n.id}`)); // ((beta 7.16, Fixes) whole entries only (mvOk, notesOf): a leftover of an older version or of a point deleted since is not counted)
    const row = (id) => { const k = String(id); let r = R.get(k); if (!r) { r = { id: k, did: new Set(), rec: new Set() }; R.set(k, r); } return r; };
    const near = (a, b) => Array.isArray(a) && Array.isArray(b) && Math.hypot(+a[0] - +b[0], +a[1] - +b[1]) < 0.05;
    for (const pid of Object.keys(mvOk(m.phPin, isEN))) row(`ph:${pid}`).did.add('moved');
    for (const pid of Object.keys(mvOk(m.numPin, isEN))) row(`num:${pid}`).did.add('moved');
    for (const [pid, v] of Object.entries(mvOk(m.lblPin, isEN))) { const id = `lbl:${pid}`, t = T[id], r = row(id); if (!(Array.isArray(t) && near(t, v))) r.did.add('moved'); if (t && v.length > 2 && v[2] != null) r.did.add('turned'); } // (turned where the plan put it: turned, not moved)
    for (const [k, v] of Object.entries(mvOk(m.cabPin, (x) => isObj(x) && isEN(x.at)))) { const id = `cab:${k}`, t = T[id], r = row(id); if (!(Array.isArray(t) && near(t, v.at))) r.did.add('moved'); if (t && v.rot != null) r.did.add('turned'); }
    for (const [id, t] of Object.entries(mvOk(m.mvPin, isObj))) { const r = row(id); if (Array.isArray(t.at) || t.along != null || t.tip != null || Array.isArray(t.from) || Array.isArray(t.to) || t.bend != null) r.did.add('moved'); if (t.rot != null) r.did.add('turned'); } // (placed, slid along its cable, its arrow's tip; turned) ((beta 7.25) a tower's arrow: its tail, tip or bend)
    for (const pid of Object.keys(mvOk(m.poleAt, isEN))) row(`${ptNoun(pid)}:${pid}`).did.add('moved');
    for (const id of Object.keys(mvOk(m.mvStyle, (v) => isObj(v) && Object.keys(v).length))) row(id).did.add('style');
    for (const id of Object.keys(mvOk(m.mvText, Array.isArray))) row(id).did.add('text');
    for (const id of Object.keys(mvOk(m.mvHide, (v) => !!v))) row(id).did.add('hide');
    if (isObj(m.gridOff) && (+m.gridOff.e || +m.gridOff.n)) row('sheetgrid').did.add('moved'); // ((beta 7.29, grid moved) the map sheets' grid
    for (const o of orderOk(m)) row(o.id).did.add('order');
    for (const id of N) row(id).did.add('added');
    for (const [id, x] of Object.entries(mvOk(m.mvRec, isObj))) { const P = Array.isArray(x.p) ? x.p.map(String) : []; if (!P.some((q) => alive.has(q))) continue; const r = row(id); for (const w of Array.isArray(x.w) ? x.w : []) if (CHG_REC[w]) r.rec.add(w); }
    const out = [];
    for (const r of R.values()) {
      if (!r.did.size && !r.rec.size) continue; const note = /^note:/.test(r.id);
      if (note ? !N.has(r.id) : (chgPid(r.id) != null && !alive.has(chgPid(r.id)) && !mvById(r.id))) continue; // (a note deleted since; a point deleted)
      const kind = note ? ((NT.find((n) => `note:${n.id}` === r.id) || {}).kind === 'photo' ? 'notephoto' : 'note') : (mvById(r.id) || {}).kind || mvKindOf(r.id);
      out.push({ ...r, kind, moved: r.did.has('moved') || r.rec.has('moved'), note });
    }
    const ix = (id) => { const i = mvIx(id); return i == null ? 1e9 : i; }; out.sort((a, b) => ix(a.id) - ix(b.id));
    for (const k of Object.keys(mvOk(m.mvKind, (v) => isObj(v) && Object.keys(v).length))) out.push({ id: `kind:${k}`, kind: k, of: k, did: new Set(['style']), rec: new Set(), moved: false, note: false });
    return out;
  }
  /** How many: moved, all (each element once), and the rows. */
  const drwChgCount = (proj) => { const R = drwChgRows(proj); return { moved: R.filter((r) => r.moved).length, all: R.length, rows: R }; };
  /** A row's name: the element as the information line names it; not on the plan shown, its kind and its point; All like it: "All <the kind>". */
  function drwChgName(r) {
    if (r.of) return `All ${(MV_NOUN[r.of] || ['item', 'items'])[1]}`;
    const m = mvById(r.id); if (m) return drwMvName(m); if (r.note) return drwMvName({ id: r.id, kind: r.kind });
    const pid = chgPid(r.id), p = pid != null ? points.find((x) => String(x.id) === pid) : null, nm = (MV_NOUN[r.kind] || ['item'])[0];
    return `${nm.charAt(0).toUpperCase()}${nm.slice(1)}${p ? ` · ${recName(p) || p.poleId || elemOf(p)}` : ''}`;
  }
  /** What was done to it, in words (a change in its record: "… (in the record)"). */
  const drwChgWhat = (r) => [...Object.keys(CHG_DID).filter((w) => r.did.has(w) && !(w === 'moved' && r.rec.has('moved'))).map((w) => CHG_DID[w]), ...Object.keys(CHG_REC).filter((w) => r.rec.has(w)).map((w) => `${CHG_REC[w]} (in the record)`)].join(', ');
  /** The chip (pl: the plan shown): in Edit, how many moved and changed. */
  function drwChgRender(pl) {
    const ch = $('drawChg'); if (!ch || !drw) return; const on = !!pl && drwEditing() && drwModeOn(); if (ch.hidden !== !on) ch.hidden = !on; if (!on) { drwChgOpen(false); return; }
    const C = drwChgCount(drw.project), say = `Changed by hand on this plan: ${C.moved} moved, ${C.all} changed in all${C.all ? ' (the list of changes: show each, back to automatic)' : ''}`;
    $('drawChgN').textContent = String(C.moved); $('drawChgT').textContent = `moved · ${C.all} changed`; if (ch.title !== say) { ch.title = say; ch.setAttribute('aria-label', say); } ch.classList.toggle('none', !C.all);
    if (!$('drawChgBox').hidden) drwChgList();
  }
  /** The list opened (on) or put away; true when it was open and is put away now. */
  function drwChgOpen(on) {
    const B = $('drawChgBox'), ch = $('drawChg'); if (!B) return false;
    if (!on) { const was = !B.hidden; if (was) { B.hidden = true; B.textContent = ''; } if (ch) ch.setAttribute('aria-expanded', 'false'); return was; }
    if (!drw || !drwEditing()) return false; drwCtxClose(); drwIcoPop(null); drwTbPal(false); B.hidden = false; ch.setAttribute('aria-expanded', 'true'); drwChgList();
    LOG.info('draw.chg.list', { n: drwChgRows(drw.project).length }); const f = B.querySelector('.chgl button:not([disabled]), .chgf button, button'); if (f) f.focus({ preventScroll: true }); return true;
  }
  /* (beta 7.21, editing aids) The chip's list, "Changes on this plan": its rows grouped in plain words (Moved, Turned, Resized, Colour and style, Text changed, Hidden,
     Drawn over or under, Added by you, Changed in its record), each element once (in the first group it is in; what else was done said under its name); a row tapped
     selects its element and shows it (as Show did); Back to automatic on each (one Undo step; a text or photo of yours: Remove), All back to automatic at its foot
     (asked first). The foot keeps a place for what re-arranges the plan (drwChgSlotHtml: the layout lock's Re-arrange automatically, beta 7.21 fast edits). */
  const CHG_GRP = [['moved', 'Moved'], ['turned', 'Turned'], ['size', 'Resized'], ['style', 'Colour and style'], ['text', 'Text changed'], ['hide', 'Hidden'], ['order', 'Drawn over or under'], ['added', 'Added by you'], ['rec', 'Changed in its record']];
  /** The group a row goes in (m: the project's pmeta): its first change, a style split into its size (h, scale) and the rest. */
  const drwChgGrp = (r, m) => { const sty = r.did.has('style') ? (r.of ? (m.mvKind || {})[r.of] : (m.mvStyle || {})[r.id]) || {} : {}, sz = 'h' in sty || 'scale' in sty;
    if (r.did.has('moved') || r.rec.has('moved')) return 'moved'; if (r.did.has('turned')) return 'turned'; if (r.did.has('style')) return sz ? 'size' : 'style'; if (r.did.has('text') || r.rec.has('text')) return 'text';
    if (r.did.has('hide')) return 'hide'; if (r.did.has('order')) return 'order'; if (r.did.has('added')) return 'added'; return 'rec'; };
  /** What the foot of the list offers besides All back to automatic (a place kept for the layout lock's Re-arrange automatically: its buttons' HTML, data-c of its own). */
  const drwChgSlotHtml = () => (drw && asbOld(drw.project) ? '<button type="button" data-c="asplan" title="Take the As-Plan’s drawing: its pole numbers, label places, notes, text sizes and Plan style in place of this plan’s (↶ Undo puts it back)">Take the As-Plan’s drawing</button> ' : '') /* ((beta 7.70) an As-Built made before its As-Plan's drawing came with it) */ + (drwLockOn() ? `<button type="button" data-c="rearrange" title="Re-arrange automatically: the plan places again everything you have not placed yourself (asked first; ↶ Undo puts it back)" aria-label="Re-arrange automatically">Re-arrange automatically</button>` : ''); // (beta 7.21, fast edits) the layout lock's Re-arrange automatically, in the slot the editing aids keep for it
  /** Its rows, as the plan's edits are now. */
  function drwChgList() {
    const B = $('drawChgBox'); if (!B || B.hidden || !drw) return; const C = drwChgCount(drw.project), back = C.rows.some((r) => r.did.size && !r.note), m = pmeta(drw.project);
    const btn = (c, id, t, lab, dis, cls) => `<button type="button"${cls ? ` class="${cls}"` : ''} data-c="${c}"${id ? ` data-id="${hEsc(id)}"` : ''} title="${hEsc(lab)}" aria-label="${hEsc(lab)}"${dis ? ' disabled' : ''}>${t}</button>`;
    const rowH = (r) => { const nm = drwChgName(r), sh = r.of ? drwMvs().some((q) => q.kind === r.of && !q.hidden) : !!mvById(r.id), what = drwChgWhat(r);
      return `<div class="chgr" data-id="${hEsc(r.id)}"><button type="button" class="chgn" data-c="show" data-id="${hEsc(r.id)}" title="${hEsc(sh ? `Show ${nm}: selected, in view` : `${nm}: not on the plan shown`)}"${sh ? '' : ' disabled'}><b>${hEsc(nm)}</b><small>${hEsc(what)}</small></button>${r.note ? btn('back', r.id, 'Remove', `Remove ${nm} (↶ Undo brings it back)`) : r.did.size ? btn('back', r.id, 'Back to automatic', `Back to automatic: ${nm} where and as the plan puts it (↶ Undo takes it back)`) : ''}</div>`; };
    const G = new Map(CHG_GRP.map(([k]) => [k, []])); for (const r of C.rows) G.get(drwChgGrp(r, m)).push(r);
    const groups = CHG_GRP.filter(([k]) => G.get(k).length).map(([k, t]) => `<div class="chgg" data-g="${k}" role="group" aria-label="${hEsc(t)}"><h4>${hEsc(t)} <span>${G.get(k).length}</span></h4>${G.get(k).map(rowH).join('')}</div>`).join('');
    B.innerHTML = `<div class="chgh"><b id="drawChgH">Changes on this plan</b><small>${C.moved} moved · ${C.all} changed</small><button type="button" data-c="close" aria-label="Close the list (Esc)" title="Close (Esc)">×</button></div>`
      + (C.rows.length ? `<div class="chgl">${groups}</div>` : '<p class="none">Nothing changed on this plan yet: what you move, turn, size, colour, edit, hide or add on it is listed here.</p>')
      + `<div class="chgf">${back ? btn('all', null, 'All back to automatic', 'All back to automatic: every element changed by hand where and as the plan puts it (asked first; your own texts and photos stay)') : ''}<span class="chgslot" data-slot="rearrange">${drwChgSlotHtml()}</span></div>`
      + (C.rows.some((r) => r.rec.size) ? '<p class="hint">Changed in its record: the Drawing changed its record; ↶ Undo takes it back (while the app is open), Back to automatic leaves it.</p>' : '');
  }
  /** Show: the element selected and brought into view (All like it: every one of its kind on the plan, the style for all of them). */
  function drwChgShow(id) {
    if (!drw || !drw.view) return; drwChgOpen(false);
    const k = /^kind:/.test(id) ? id.slice(5) : null, L = k ? drwMvs().filter((m) => m.kind === k && !m.hidden) : [mvById(id)].filter(Boolean); if (!L.length) return;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const m of L) { const B = drwMvBox(m, mvIx(m.id)), r = Math.hypot(B[2], B[3]) / 2; x0 = Math.min(x0, B[0] - r); x1 = Math.max(x1, B[0] + r); y0 = Math.min(y0, B[1] - r); y1 = Math.max(y1, B[1] + r); }
    const cv = $('drawCanvas'), d = window.devicePixelRatio || 1, v = drw.view, w = Math.max(x1 - x0, 0.5), h = Math.max(y1 - y0, 0.5), fit = Math.min(cv.width / (w * 1.6), cv.height / (h * 1.6));
    v.cx = (x0 + x1) / 2; v.cy = (y0 + y1) / 2; if (v.sc > fit) v.sc = fit; else if (Math.max(w, h) * v.sc < 48 * d) v.sc = Math.min(fit, 48 * d / Math.max(w, h)); // (all of it in view; a small one large enough to see)
    if (k) { drw.sel = null; drw.selPh = null; drw.selRun = null; drw.mvSels = L.map((m) => m.id); drw.mvSel = drw.mvSels[drw.mvSels.length - 1]; drw.tbAll = true; drwSelSay(); drwTbRender(); drawDrawing(); }
    else if (L[0].kind === 'photo') drwPhTap(L[0].point); else drwMvTap(L[0].id);
    LOG.info('draw.chg.show', { kind: k || L[0].kind, n: L.length });
  }
  /** Put back: the element's plan-only changes undone (one Undo step); a text or photo of yours: removed; All like it: that kind's style. Its record stays. */
  function drwChgBack(id) {
    if (!drw) return; const proj = drw.project, s0 = String(id);
    if (/^note:/.test(s0)) { drwNotesDel([mvById(s0) || { id: s0, kind: 'note' }]); return; }
    const m0 = pmeta(proj), nm = { ...m0 }; let n = 0;
    const drop = (key, k) => { if (!nm[key] || !(k in nm[key])) return; const Q = { ...nm[key] }; delete Q[k]; if (Object.keys(Q).length) nm[key] = Q; else delete nm[key]; n++; };
    if (/^kind:/.test(s0)) drop('mvKind', s0.slice(5));
    else {
      const i = s0.indexOf(':'), pfx = s0.slice(0, i), rest = s0.slice(i + 1), key = { ph: 'phPin', num: 'numPin', lbl: 'lblPin', cab: 'cabPin' }[pfx];
      if (key) drop(key, rest); drop('mvPin', s0); drop('mvStyle', s0); drop('mvText', s0); drop('mvHide', s0); if (pfx === 'pole' || pfx === 'site') drop('poleAt', rest);
      if (s0 === 'sheetgrid' && nm.gridOff) { delete nm.gridOff; n++; } // ((beta 7.29, grid moved) the map sheets where the plan puts them
      if ((nm.mvOrder || []).some((o) => o && o.id === s0)) { nm.mvOrder = nm.mvOrder.filter((o) => !(o && o.id === s0)); if (!nm.mvOrder.length) delete nm.mvOrder; n++; }
      if (n && nm.mvTurn && s0 in nm.mvTurn) { const Q = { ...nm.mvTurn }; delete Q[s0]; if (Object.keys(Q).length) nm.mvTurn = Q; else delete nm.mvTurn; }
    }
    if (!n) return; const kd = /^kind:/.test(s0) ? `style of all ${(MV_NOUN[s0.slice(5)] || ['', 'items'])[1]}` : mvKindOf(s0); drwUndoPush(`${kd} put back`);
    if (!pinsAny(nm)) delete nm.planGrid; // ((beta 7.10, Plan kept) nothing placed by hand left: the grid is worked out again)
    S.meta = S.meta || {}; S.meta[proj] = lkKeep(proj, nm); persist(); LOG.info('draw.chg.back', { kind: kd });
    const pid = s0.startsWith('ph:') ? s0.slice(3) : null; if (pid && drw.ph && drw.ph.at && drw.ph.at[pid]) drw.ph = { ...drw.ph, sig: '', at: { ...drw.ph.at, [pid]: { ...drw.ph.at[pid], how: 'auto' } } }; // (a photo: where it is until the plan's place comes)
    drwMvShowPins(); drwPlanUi(); if (drw.selPh) drwPhTap(drw.selPh); else if (drw.mvSel && drwSels().length <= 1) drwMvTap(drw.mvSel); else if (drwSels().length) { drwSelSay(); drwTbRender(); } drawDrawing(); drwPhSoon(0);
  }
  /** Put all back: asked first (what stays: your own texts and photos, the changes in records); then every plan-only change undone, one Undo step. */
  async function drwChgAllBack() {
    if (!drw) return; const proj = drw.project, R = drwChgRows(proj), n = R.filter((r) => r.did.size && !r.note).length, nN = R.filter((r) => r.note).length, nR = R.filter((r) => r.rec.size).length; if (!n) return;
    if (!(await ask(`All back to automatic: ${n} ${n === 1 ? 'element' : 'elements'}?`, `Every element changed by hand on this plan goes back where and as the plan puts it: its place, its turn, its size and style, its text and its draw order; one left off the plan comes back. The plan's sheets are worked out again.${nN ? ` Your ${nN === 1 ? 'text or photo added stays' : `${nN} texts and photos added stay`} (Remove takes one off).` : ''}${nR ? ` What the Drawing changed in ${nR === 1 ? 'a record stays' : 'records stays'} (↶ Undo takes it back).` : ''} ↶ Undo brings them all back.`, [{ label: 'Cancel', value: false }, { label: 'All back to automatic', value: true, primary: true }]))) return; // ((beta 7.21, editing aids) the list's words: Back to automatic)
    if (!drw || drw.project !== proj) return; drwAllBack(proj, 'all put back', { n, from: 'changed by hand' });
  }
  $('drawChg').addEventListener('click', () => { if (drw) drwChgOpen($('drawChgBox').hidden); });
  $('drawChgBox').addEventListener('click', (e) => { const b = e.target.closest('button[data-c]'); if (!b || b.disabled || !drw) return; e.preventDefault(); const c = b.dataset.c, id = b.dataset.id;
    if (c === 'close') drwChgOpen(false); else if (c === 'show') drwChgShow(id); else if (c === 'back') drwChgBack(id); else if (c === 'all') drwChgAllBack(); else if (c === 'rearrange') { drwChgOpen(false); drwRearrange(); } else if (c === 'asplan') { drwChgOpen(false); guard(() => asbTakeDrw(drw.project), 'Not taken'); } }); // ((beta 7.21, fast edits) Re-arrange automatically)
  /* (beta 7.12, Drawing edit) The Drawing's own tools in a row (the CEF editor's look): Select (pressed while nothing is being added), Add text, Add photo (its tray: the
     camera, the gallery), Undo (while there is a change to take back), More (its tray: select several, the photos' lines, everything back to automatic).
     ((beta 7.14, View / Edit) the switch in Select's place; in View only Undo and Redo) */
  function drwIcoRender() {
    const R = $('drawIcons'); if (!R) return; const on = !!drw && !!drw.plWant && !drwEd && !$('drawing').hidden;
    { const cb = $('drawCmd'); if (cb && cb.hidden !== !on) cb.hidden = !on; } // ((beta 7.22, command line) Command: with the row of tools)
    if (R.hidden !== !on) R.hidden = !on; if (!on) { drwIcoPop(null); if (drw && drw.add) drwAddEnd(); $('drawWrap').classList.remove('editing'); drwBoxChip(); return; } // (Edit route, the Drawing closed: adding stops)
    const pl = drwPlanOn() && drw.labels !== false, ad = drw.add ? drw.add.kind : '', b = (a) => R.querySelector(`[data-a="${a}"]`), ed = drwEditing();
    $('drawModeView').setAttribute('aria-pressed', String(!ed)); $('drawModeEdit').setAttribute('aria-pressed', String(ed)); $('drawWrap').classList.toggle('editing', ed); // ((beta 7.14, View / Edit))
    b('addtext').setAttribute('aria-pressed', String(ad === 'text')); b('addphoto').setAttribute('aria-pressed', String(ad === 'photo' || drw.icoPop === 'photo'));
    for (const a of ['addtext', 'addphoto', 'more']) { b(a).disabled = !pl; b(a).hidden = !ed; } R.querySelectorAll('i[data-e]').forEach((i) => { i.hidden = !ed; }); // ((beta 7.14) View: the editing tools put away)
    { const nh = Object.keys(pmeta(drw.project).mvHide || {}).length, hb = b('showhid'), sh = !!drw.showHid && nh > 0; if (!nh && drw.showHid) drw.showHid = false; // ((beta 7.20, Drawing) Show hidden: while something is hidden, in Edit
      hb.hidden = !ed || !nh; hb.disabled = !pl; R.classList.toggle('hid6', !hb.hidden); hb.setAttribute('aria-pressed', String(sh)); const t = `Show hidden (${nh}): ${sh ? 'drawn faded; tap again to leave them off the screen' : 'what you hid drawn faded on the plan, to select and show again'}`;
      if (hb.querySelector('.hidn').textContent !== String(nh)) hb.querySelector('.hidn').textContent = String(nh); hb.title = t; hb.setAttribute('aria-label', t); hb.querySelector('use').setAttribute('href', sh ? '#ce-eye' : '#ce-eyeoff'); }
    b('addphoto').setAttribute('aria-expanded', String(drw.icoPop === 'photo')); b('more').setAttribute('aria-expanded', String(drw.icoPop === 'more')); b('more').setAttribute('aria-pressed', String(drw.icoPop === 'more'));
    const nu = drwUndoStack.filter((u) => u.project === drw.project).length, ub = $('drawUndo'); ub.disabled = !nu; ub.title = nu ? `Undo (Ctrl + Z): where things were before the last change (${nu})` : 'Undo (Ctrl + Z): nothing to take back yet';
    const nr = drwRedoStack.filter((u) => u.project === drw.project).length, rb = $('drawRedo'); rb.disabled = !nr; rb.title = nr ? `Redo (Ctrl + Y): the change taken back, made again (${nr})` : 'Redo (Ctrl + Y): nothing to make again'; // ((beta 7.12, Drawing edit) Redo)
    const say = !ed ? 'View: nothing on the plan moves. Edit (E) to change it' : ad === 'text' ? 'Tap the plan where the text goes' : ad === 'photo' ? 'Tap the plan where the photo goes' : drw.boxOn ? 'Box: drag on the plan (left to right: wholly inside; right to left: touched)' : drw.tbMore && !drwSels().length ? 'Select several: tap each one' : ''; drwBoxChip(); if ($('drawIcoSay').textContent !== say) $('drawIcoSay').textContent = say;
  }
  /** The row's tray (k: 'photo', 'more'; null: put away). */
  function drwIcoPop(k) {
    const P = $('drawIcoPop'); if (!P) return; if (drw) drw.icoPop = k || null;
    if (!k || !drw) { if (!P.hidden) { P.hidden = true; P.textContent = ''; } return; }
    const tile = (a, icon, cap, label, o) => `<button type="button" data-a="${a}" aria-label="${label}" title="${label}"${o && o.pressed != null ? ` aria-pressed="${o.pressed}"` : ''}${o && o.dis ? ' disabled' : ''}><svg class="dpi" aria-hidden="true"><use href="#ce-${icon}"/></svg><span>${cap}</span></button>`;
    if (k === 'photo') P.innerHTML = `<b>Add a photo</b><div class="tiles">${tile('cam', 'cam', 'Camera', 'Take a photo with the camera')}${tile('gal', 'img', 'Gallery', 'Choose a photo from the gallery')}</div><p class="hint">Then tap the plan where it goes. It is printed on the plan, its PDF and the One PDF, as the poles' photos are.</p>`;
    else if (k === 'hidden') { const H = Object.keys(pmeta(drw.project).mvHide || {}), nm = (id) => { const m = mvById(id); return m ? drwMvName(m) : ((MV_NOUN[mvKindOf(id)] || ['item'])[0]).replace(/^./, (c) => c.toUpperCase()); };
      P.innerHTML = `<b>Deleted from the plan (${H.length})</b><div class="hidl">${H.map((id) => `<div class="hidr"><span>${hEsc(nm(id))}</span><button type="button" data-a="unhide" data-id="${hEsc(id)}" aria-label="Show ${hEsc(nm(id))} again" title="Show it on the plan again"><svg class="dpi" aria-hidden="true"><use href="#ce-undo"/></svg><span>Show</span></button></div>`).join('')}</div>${H.length > 1 ? `<div class="tiles">${tile('unhideall', 'undo', 'Show all', 'Every item deleted from the plan shown again')}</div>` : ''}<p class="hint">Deleted from the plan only: their records are as they were.</p>`; } // ((beta 7.12, Drawing edit) the items deleted from the plan only, each shown again)
    else { /* ((beta 7.80, interface fix 18) All automatic and Re-arrange are in the list of the orange button only, where the user sees what goes back) */ const nh = Object.keys(pmeta(drw.project).mvHide || {}).length; P.innerHTML = `<b>More</b><div class="tiles">${tile('several', 'sel2', 'Several', 'Select several: each tap adds one or takes it off', { pressed: !!drw.tbMore })}${tile('box', 'boxsel', 'Box', 'Select by a box: drag on the plan, left to right for what is wholly inside, right to left for what the box touches too', { pressed: !!drw.boxOn })}${tile('phlines', 'lead', 'Photo lines', 'Lines from the photos to their poles: on or off (Plan style › Photos › Line to its pole)', { pressed: !!plStyle().lead.photo })}${drw.plWant ? tile('autoset', drwAutoOn() ? 'auto' : 'autooff', drwAutoOn() ? 'Auto On' : 'Auto Off', drwAutoOn() ? 'Automatic: On. Every edit makes the plan again behind it (tap: Off, edits drawn at once, no plan made)' : 'Automatic: Off. Edits are drawn at once, no plan is made (tap: On)', { pressed: !drwAutoOn() }) : ''}${nh ? tile('hidden', 'eyeoff', `Hidden (${nh})`, `The items deleted from the plan only (${nh}): show them again`) : ''}</div>`; }
    P.hidden = false; drwIcoRender();
  }
  $('drawIcons').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-a]'); if (!b || b.disabled || !drw) return; const a = b.dataset.a; e.preventDefault();
    if (a === 'undo' || a === 'redo') { drwIcoPop(null); return; } // (Undo, Redo: their own listeners)
    if (a === 'auto') { drwIcoPop(null); drwAutoSet(!drwAutoOn(), 'button'); return; } // ((beta 7.22, automatic) Automatic On / Off
    if (a === 'showhid') { drwIcoPop(null); drwShowHid(!drw.showHid); return; } // ((beta 7.20, Drawing) Show hidden
    if (a === 'addtext') { drwIcoPop(null); if (drw.add && drw.add.kind === 'text') drwAddEnd(); else { if (drw.add) drwAddEnd(); drwAddStart({ kind: 'text' }); } return; }
    if (a === 'addphoto' || a === 'more') { const k = a === 'addphoto' ? 'photo' : 'more'; drwIcoPop(drw.icoPop === k ? null : k); drwIcoRender(); }
  });
  $('drawBoxOn').addEventListener('click', (e) => { e.preventDefault(); drwBoxSet(false, 'chip'); }); // ((stage 32, item 91) the chip of Box: off
  $('drawAuto').addEventListener('click', (e) => { const b = e.target.closest('button[data-a="upd"]'); if (!b || !drw) return; e.preventDefault(); drwUpdateNow('button'); }); // ((beta 7.22, automatic) Update now: the values now
  $('drawIcoPop').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-a]'); if (!b || b.disabled || !drw) return; const a = b.dataset.a; e.preventDefault();
    if (a === 'cam' || a === 'gal') { drwIcoPop(null); if (drw.add) drwAddEnd(); const inp = $(a === 'cam' ? 'drawNoteCam' : 'drawNotePick'); inp.value = ''; inp.click(); return; } // (the click itself: the phone opens its camera or gallery only from a tap)
    if (a === 'several') { drw.tbMore = !drw.tbMore; drwIcoPop(null); if (drw.add) drwAddEnd(); if (drwSels().length) drwSelSay(); drwTbRender(); drwIcoRender(); return; }
    if (a === 'box') { drwIcoPop(null); drwBoxSet(!drw.boxOn, 'more'); return; } // ((stage 32, item 91) Box: a finger's drag draws a box
    if (a === 'phlines') { drwPhLines(!plStyle().lead.photo); drwIcoPop('more'); return; }
    if (a === 'autoset') { drwAutoSet(!drwAutoOn(), 'more'); drwIcoPop('more'); return; } // ((beta 7.22, automatic) Automatic On / Off (a phone: here only)
    if (a === 'hidden') { drwIcoPop('hidden'); return; } // ((beta 7.12, Drawing edit) the items deleted from the plan only)
    if (a === 'unhide' || a === 'unhideall') { drwUnhide(a === 'unhide' ? [b.dataset.id] : null); const n = Object.keys(pmeta(drw.project).mvHide || {}).length; drwIcoPop(n ? 'hidden' : null); }
  });
  /** (beta 7.11, Drawing tools) A point tapped (7.10: its record said on the information line): its pole's (or site's) item selected too, with the toolbar (add: to the selection). */
  function drwPtTap(pid, itemId, add) {
    const it = drwEdById(pid); if (!it || !drw) return; if (add && itemId) { drwMvTap(itemId, 'add'); return; }
    const p = it.p, u = it.xy, n = drw.seq.get(String(p.id)), tg = itemTags(it).map((x) => x[0]), info = $('drawInfo');
    drw.sel = p.id; drw.selPh = null; drw.mvSel = null; drw.selRun = null; if (!(drwSels().length === 1 && drwSels()[0] === itemId)) drw.tbAll = false; drw.mvSels = itemId ? [itemId] : [];
    info.textContent = `${n ? `No. ${n} · ` : ''}${p.poleId || elemOf(p)} · ${svDesc(p)}${isJn(p) ? ` · extended messengers to ${jnAtt(p).map((q) => q.poleId || '(no ID)').join(', ') || 'no pole yet'} (${jnAtt(p).length} of ${JN[elemOf(p)].n})` : ''}${boqText(p) ? ` · ${boqText(p)}` : ''}${tg.length ? ` · on the plan: ${tg.join(', ')}` : ''}${it.on ? ` · on pole ${it.on.p.poleId || '(no ID)'}` : ''} · E ${u[0].toFixed(1)} N ${u[1].toFixed(1)}`;
    const m = itemId ? mvById(itemId) : null, M = pmeta(drw.project); if (m && drwHandOf(m, M)) { info.textContent += (M.poleAt || {})[String(p.id)] ? ' · moved on the plan (its record\'s place stays)' : ' · changed by hand on the plan'; const b = document.createElement('button'); b.type = 'button'; b.id = 'drawMvAuto'; b.className = 'btn small'; b.textContent = 'Back to automatic'; b.addEventListener('click', () => drwMvAuto(itemId)); info.appendChild(b); }
    rhInfo(p, info); // ((beta 7.24, RTA strategy) its proposed pole, with the strategy on)
    { const w = cloAppOf(p); if (w.clo || w.n1 || w.n2) info.textContent += ` · ${[w.clo ? 'hybrid closure' : '', w.n1 || w.n2 ? 'dummy NAP box' : ''].filter(Boolean).join(' and ')}: ${CLO_SAY}`; } // ((beta 7.59))
    info.hidden = false; $('drawHint').hidden = true; drwTbRender();
    if (cefHooks.drawSync) cefHooks.drawSync(); if (splHooks.drawSync) splHooks.drawSync(); drawDrawing();
  }
  /** A cable tapped (v2.42.26: its whole run lit), said on the information line. */
  const drwRunOf = (n) => (drw && drw.R && drw.R.fib ? drw.R.fib.list.find((x) => x.n === n) || null : null);
  function drwRunSay(n) {
    drw.selRun = n; const f = drwRunOf(n), info = $('drawInfo'); if (!f) return;
    const by = drw.R.fib.by, a = fibEnd(f, 'from', by), z = fibEnd(f, 'to', by); let len = 0; for (let k = 1; k < f.path.length; k++) { const p = by.get(f.path[k - 1]), q = by.get(f.path[k]); if (p && q) len += haversine(p, q); }
    info.textContent = `RUN ${f.n} · ${fibCabName(f)} · ${a.ref || a.kind} → ${z.ref || z.kind} · ${fmtLen(len)} · ${f.path.length - 1} spans`; info.hidden = false; $('drawHint').hidden = true;
  }
  /* (beta 7.69, navigation 2) The owner: a pole tapped on the Drawing was a dead end, one long line and no way to its record nor to the map. What is
     tapped is a small card now (#drawCard), the same in View and Edit, on a phone and a computer: its ID and kind ("CC-0012 · Concrete pole · Proposed ·
     No. 12"), its buttons (Open record; Show on map; its CEF plan and its splicing details, where they apply), then all the line said, as before, under
     Details (#drawInfo, still written by everything that says something there: the card follows it); Back to automatic stands with the buttons. Details
     starts closed in View (open where it holds controls: a proposed pole's height, class, distance) and open in Edit on a computer (it says how to move the
     item); closed in Edit on a phone, where the selection's bar stands above the card and the plan needs the room (its first line keeps to one line there). Several items, or a text being placed: the line alone. A cable:
     Show on map (all of it) and its splicing. drwPlaceNow, drwPlaceBack: the Drawing's view and selection, given back by "‹ Drawing" on the map and
     after the record opened over it (drwRec) is saved or closed. */
  const drwCardFold = { view: false, edit: null }; // (edit, null: as the screen: open on a computer, closed on a phone)
  const drwCardOpen = (info) => { const wide = drwWide() >= 700, ed = drw.mode === 'edit', f = drwCardFold[ed ? 'edit' : 'view']; return f == null ? wide : f || ((wide || !ed) && !!info.querySelector('button,select')); };
  let drwCardKey = '', drwRet = null, drwRec = null; // (drwRet: the Drawing left by Show on map; drwRec: left under a record opened from its card)
  /** What the card is of: { it, rec } a point and its record, { run } a cable, or null (the line alone). */
  function drwCardOf() {
    if (!drw || $('drawInfo').hidden || $('drawAddNo') || /^Nothing (in|wholly)/.test($('drawInfo').textContent)) return null;
    if (drw.selRun != null) { const f = drwRunOf(drw.selRun); return f ? { run: f } : null; }
    const L = drwSels(); if (L.length > 1) return null; let id = drw.sel != null ? drw.sel : drw.selPh;
    if (id == null && L.length) { const m = mvById(L[0]); id = m && !isNote(m) ? pidOf(m) : null; }
    const it = id != null ? drwEdById(id) : null, own = it ? String(it.p.rtaOf != null ? it.p.rtaOf : it.p.id) : '', rec = it ? points.find((x) => String(x.id) === own && x.project === drw.project) : null;
    return rec ? { it, rec } : null;
  }
  const drwKindOf = (p) => { const el = elemOf(p), t = el === 'Pole' && p.poleType ? poleTypes().find((x) => x.p === String(p.poleType).toUpperCase() || x.n === p.poleType) : null;
    return el === 'Pole' ? (t ? `${t.n} pole` : 'Pole') : el === 'Site' ? (p.siteKind === 'OLT' ? 'OLT site' : 'Tower site') : el === 'NAP' ? (p.boq || {}).napType || 'NAP' : el; };
  function drwCardName(c) {
    if (c.run) return `RUN ${c.run.n} · ${fibCabName(c.run)}`;
    const p = c.it.p, n = drw.seq && drw.seq.get(String(p.id)), st = svStatusLabel(p.status), id = p.poleId || recName(p) || '', m = /^(.+?) on (.+?) · /.exec($('drawInfo').textContent);
    if (p.rtaOf != null) return `Proposed pole beside ${c.rec.poleId || '(no ID)'}`;
    if (drw.found === String(p.id) && m && (m[1] === p.closureId || m[1] === p.napId || m[1] === 'Closure' || m[1] === 'NAP')) return `${m[1]} on ${m[2]}${st ? ` · ${st}` : ''}${n ? ` · No. ${n}` : ''}`; // (shown from the splicing details: the closure or box on its pole)
    return [id, drwKindOf(p), st, n ? `No. ${n}` : ''].filter(Boolean).join(' · ');
  }
  function drwCardSync() {
    const K = $('drawCard'), info = $('drawInfo'); if (!K) return; const on = !!drw && !info.hidden; if (K.hidden === on) K.hidden = !on;
    const row = $('drawCardRow'), au = info.querySelector('#drawMvAuto,#drawPhAuto'), old = [...row.querySelectorAll('#drawMvAuto,#drawPhAuto')];
    if (!on) { drwCardKey = ''; lkPicked = ''; old.forEach((b) => b.remove()); return; }
    const c = drwCardOf(), key = c ? `${drw.mode}|${c.run ? `run:${c.run.n}` : c.it.p.id}|${drwSels().join()}` : 'plain', D = $('drawCardMore'); K.classList.toggle('plain', !c); K.classList.toggle('ed', drw.mode === 'edit');
    if (c && au) { old.forEach((b) => b.remove()); row.append(au); au.of = info.textContent; } else old.forEach((b) => { if (!c || b.of !== info.textContent) b.remove(); }); // (Back to automatic, written on the line: in the card's row)
    if (key !== drwCardKey) { drwCardKey = key; D.open = !c || drwCardOpen(info); K.scrollTop = 0; }
    if (!c) return;
    const t = drwCardName(c); if ($('drawCardT').textContent !== t) $('drawCardT').textContent = $('drawCardT').title = t;
    $('drawCardRec').hidden = !!c.run; const nPh = c.run ? 0 : drwPhotosOf(c.rec).length; $('drawCardPh').hidden = !nPh; $('drawCardPh').textContent = nPh > 1 ? `Photos (${nPh})` : 'Photo'; if (cefHooks.cardRow) cefHooks.cardRow(c); arCardRow(c.run ? null : c); if (splHooks.cardRow) splHooks.cardRow(c); boxCardRow(c);
    // ((beta 7.70) a phone in Edit: one row whatever is in it (the plan stays in view): where the buttons do not fit, their short words (data-s))
    K.classList.remove('tight'); if (drw.mode === 'edit' && drwWide() < 700) { const B = [...row.children].filter((b) => b.offsetWidth); if (B.length > 1 && B[B.length - 1].offsetTop > B[0].offsetTop + 4) { row.querySelectorAll('#drawMvAuto,#drawPhAuto').forEach((b) => { b.dataset.s = 'Automatic'; }); K.classList.add('tight'); } }
  }
  /** (beta 7.72, ODN) The card of a box of a kind no longer offered: Change to NAP 1x16 / LCP 1x4 (its record saved; one step of Undo). */
  function boxCardRow(c) {
    const old = $('drawBoxNow'); if (old) old.remove(); const O = c.rec ? boxOffers(c.rec) : []; if (!O.length || (tmHooks.locked && tmHooks.locked(c.rec.id, 'edit'))) return;
    const b = document.createElement('button'); b.type = 'button'; b.id = 'drawBoxNow'; b.className = 'btn small'; b.textContent = `Change to ${O[0][2]}`; b.dataset.s = O[0][2]; b.title = `${O[0][1]} is no longer offered for a new box`;
    b.addEventListener('click', () => guard(() => boxNowSet(c.rec.id), 'Not changed')); $('drawCardRow').appendChild(b);
  }
  async function boxNowSet(id) {
    const p = points.find((x) => String(x.id) === String(id)), O = p ? boxOffers(p) : []; if (!drw || !O.length) return;
    const to = O[0][2], what = [...new Set(O.map((x) => x[2]))].join(' and ');
    if (pmeta(p.project).approval && !await ask(`Change to ${what}?`, `${recName(p) || 'This box'} is a ${O.map((x) => x[1]).join(' and a ')}. This project is approved: a change to a record ends the approval.`, [{ label: 'Not now', value: false }, { label: `Change to ${what} (this ends the approval)`, value: true, primary: true }])) return;
    const prev = JSON.parse(JSON.stringify(p)), boq = { ...p.boq }; O.forEach(([k, , t]) => { boq[k] = t; });
    drwUndoPush(`changed to ${to}`, [prev]); LOG.info('draw.box.now', { to, n: O.length });
    if (await drwRecsPut([{ ...p, boq, updated: new Date().toISOString(), updatedBy: byLine() }])) toast(`${recName(p) || 'The box'} is ${/^LCP/.test(to) ? 'an' : 'a'} ${what} now: its record, the BOQ and the plan (\u21b6 undoes)`, 3500);
  }
  $('drawCardMore').addEventListener('toggle', () => { if (drw && !$('drawTb').hidden) drwTbPlace(); }); // (the selection's bar keeps clear of the card as Details opens and closes)
  $('drawCardMore').querySelector('summary').addEventListener('click', () => { if (drw) drwCardFold[drw.mode === 'edit' ? 'edit' : 'view'] = !$('drawCardMore').open; });
  try { new MutationObserver(() => { drwCardSync(); if (drw && !$('drawTb').hidden) drwTbPlace(); }).observe($('drawInfo'), { attributes: true, attributeFilter: ['hidden'], childList: true, characterData: true, subtree: true }); } catch (e) { LOG.warn('draw.card', errInfo(e)); }
  /** The Drawing as it is: where it looks, View or Edit, its labels, what is selected. */
  function drwPlaceNow() { return { project: drw.project, view: drw.view ? { ...drw.view } : null, mode: drw.mode, labels: drw.labels, run: drw.selRun, sel: drw.sel, ph: drw.selPh, items: drwSels().slice() }; }
  function drwPlaceBack(r) {
    if (!r || !drw || drw.project !== r.project) return; const has = (id) => !!mvById(id), one = r.items.length === 1 && has(r.items[0]) ? r.items[0] : null;
    if (r.mode === 'edit' && drw.mode !== 'edit') drwModeSet('edit', 'back'); if (r.labels != null && drw.labels !== r.labels) { drw.labels = r.labels; $('drawLabels').setAttribute('aria-pressed', String(drw.labels)); }
    if (r.run != null && drwRunOf(r.run)) { drw.sel = null; drw.mvSels = []; drwRunSay(r.run); }
    else if (r.items.length > 1 && r.items.every(has)) { drw.mvSels = r.items.slice(); drw.mvSel = r.items[r.items.length - 1]; drwSelSay(); drwTbRender(); }
    else if (r.sel != null) { if (drwEdById(r.sel)) drwPtTap(r.sel, one); }
    else if (r.ph != null && drwEdById(r.ph)) drwPhTap(r.ph); else if (one) drwMvTap(one);
    drwCardSync(); drawDrawing();
  }
  const twoFrames = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  /** Open record: the record's form over the Drawing; saved or closed (Save, ×, Back), the Drawing is as it was, drawn anew when the record changed. */
  async function drwOpenRec(id) {
    const rec = points.find((x) => String(x.id) === String(id)); if (!drw || !rec || stack.includes('editor')) return;
    const r = { ...drwPlaceNow(), id: String(id), at: String(rec.updated || rec.created || '') }; LOG.info('draw.card', { go: 'record' });
    drwRec = r; await openEditorFor(rec.id); if (!stack.includes('editor')) drwRec = null;
  }
  function drwRecClosed() {
    const r = drwRec; drwRec = null; if (!r) return;
    setTimeout(async () => {
      if (stack[stack.length - 1] !== 'drawing' || !drw || drw.project !== r.project || drwEd) return;
      const p = points.find((x) => String(x.id) === r.id); if (p && String(p.updated || p.created || '') === r.at) return; // (nothing saved: as it was)
      openDrawing(true, r.view); await twoFrames(); if (stack[stack.length - 1] === 'drawing' && $('drawInfo').hidden) drwPlaceBack(r);
    }, 0);
  }
  /** Show on map: the Drawing closes, the map centres on the pin (ringed, as Find does) or fits the whole cable, with "‹ Drawing" back to where the Drawing was. */
  async function drwShowOnMap() {
    const c = drwCardOf(); if (!c) return; const r = drwPlaceNow(), P = c.run ? c.run.path.map((id) => points.find((x) => String(x.id) === String(id))).filter((p) => p && Number.isFinite(+p.lat) && Number.isFinite(+p.lon)) : [c.rec];
    if (!P.length || !Number.isFinite(+P[0].lat)) { toast('It has no position on the map', 3000); return; }
    LOG.info('draw.card', { go: 'map', run: !!c.run }); await closeAll();
    if (pvRet) { pvRet = null; pvRetSync(); } hlClear(); drwRet = r;
    if (c.run) { if (!hlLayer) hlLayer = L.layerGroup().addTo(map); const ll = P.map((p) => [+p.lat, +p.lon]); L.polyline(ll, { color: '#ffd43b', weight: 11, opacity: 0.6, interactive: false, className: 'drwret-run' }).addTo(hlLayer); map.fitBounds(L.latLngBounds(ll), { paddingTopLeft: [48, 60], paddingBottomRight: [84, 60], maxZoom: 19, animate: false }); }
    else { hlFrom = 'drawing'; hlQ = ''; hlId = c.rec.id; hlDraw(); map.setView([+c.rec.lat, +c.rec.lon], Math.max(map.getZoom(), 19), { animate: false }); mapPulse(+c.rec.lat, +c.rec.lon); }
    drwRetSync();
  }
  /** "‹ Drawing" shown only on the map, for the project it was left in. */
  function drwRetSync() { if (drwRet && drwRet.project !== S.project) drwRetDrop(); $('drwRetMap').hidden = !drwRet || stack.length > 0; }
  function drwRetDrop() { if (!drwRet) return; const run = drwRet.run != null; drwRet = null; $('drwRetMap').hidden = true; if (run && hlLayer) { hlLayer.clearLayers(); if (hlId) hlDraw(); } }
  async function drwRetGo() {
    const r = drwRet; if (!r) return; if (r.project !== S.project || !drawOn()) { drwRetSync(); return; }
    drwRetDrop(); hlClear(); const g = cloGate('drawing'); if (g !== true) await g; await splBoqLoad(S.project); openDrawing(false, r.view);
    if (!stack.includes('drawing')) return; await twoFrames(); drwPlaceBack(r); splBackSync();
  }
  $('drwRetMap').addEventListener('click', () => guard(drwRetGo, 'Drawing not opened'));
  $('drawCardRec').addEventListener('click', () => { const c = drwCardOf(); if (c && c.rec) guard(() => drwOpenRec(c.rec.id), 'Record not opened'); });
  $('drawCardMap').addEventListener('click', () => guard(drwShowOnMap, 'Not shown on the map'));
  $('drawCardPh').addEventListener('click', () => { const c = drwCardOf(); if (c && c.rec) guard(() => drwPhotoOpen(String(c.it.p.id)), 'Photo not opened'); }); // ((beta 7.70)
  /** The photo under a tap on the plan, when it is what a tap there takes first: its point's id, a photo note's, or ''. */
  function drwPhUnder(e) {
    if (!drw || drw.tbMore || jnPick || arPick) return ''; const c = drwCands(e)[0]; if (!c) return ''; if (c.photo) return c.photo; const m = c.id ? mvById(c.id) : null, n = m && isNote(m) ? noteNow(m) : null; return n && n.kind === 'photo' && n.photo && n.photo.pid ? String(c.id) : '';
  }
  /** A double-click or a double-tap on a photo of the plan: that photo full size (in Edit: it selected under it). */
  function drwDblPhoto(e) {
    const id = drwPhUnder(e); if (!id) return false; drw.tapC = null; drw.tapLast = null; if (drwEditing()) { if (/^note:/.test(id)) drwMvTap(id); else drwPhTap(id); } return drwPhotoOpen(id);
  }
  /** A tap on nothing of the plan: a cable there (7.10: its run lit and said), else the selection cleared (Select more, Shift or Ctrl: kept). */
  function drwTapNone(e, add) {
    if (add && drwSels().length) { drwSelSay(); return; }
    const cv = $('drawCanvas'), r = cv.getBoundingClientRect(), d = window.devicePixelRatio || 1, tx = (e.clientX - r.left) * d, ty = (e.clientY - r.top) * d, info = $('drawInfo');
    drw.sel = null; drw.selPh = null; drw.mvSel = null; drw.mvSels = []; drw.tbMore = false; drw.tbAll = false; drw.tbX = false; drw.selRun = null;
    let bc = null; (drw.hitL || []).forEach(({ n, lines }) => lines.forEach((Ln) => { for (let k = 1; k < Ln.length; k++) { const a = Ln[k - 1], b = Ln[k], vx = b[0] - a[0], vy = b[1] - a[1], t = Math.max(0, Math.min(1, ((tx - a[0]) * vx + (ty - a[1]) * vy) / (vx * vx + vy * vy || 1))), dd = Math.hypot(a[0] + vx * t - tx, a[1] + vy * t - ty); if (dd < 16 * d && (!bc || dd < bc.dd)) bc = { n, dd }; } }));
    if (bc) drwRunSay(bc.n); else if (!add) { const L0 = arPick ? [] : arDrwAt(e, true); if (L0.length) setTimeout(() => mapMenu(arItems(L0, 'drawing'), { clientX: e.clientX, clientY: e.clientY }, arTitle(L0)), 0); } // ((beta 7.81) an area's line tapped)
    if (drw.selRun == null) { info.hidden = true; $('drawHint').hidden = !!S.drawHintOff; } // (v2.42.26: a cable tapped keeps its line)
    drwTbRender(); if (cefHooks.drawSync) cefHooks.drawSync(); if (splHooks.drawSync) splHooks.drawSync(); drawDrawing();
  }
