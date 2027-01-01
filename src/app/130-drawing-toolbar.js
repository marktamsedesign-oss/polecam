  /** (beta 7.21, editing aids) What an item's corners size, and its size now: a note's own (a photo's width in metres, a text's height), else a symbol's scale, else its text's
   *  height (as Size − / + and Text − / + keep them); null: none (a line, a pole's photo). */
  const drwSzOf = (m) => {
    if (!m || m.kind === 'cableline' || m.kind === 'messenger' || m.kind === 'photo' || m.kind === 'towerarrow') return null; // ((beta 7.25) a tower's arrow: its handles are its own; its width, Size − / +
    if (isNote(m)) { const n = noteNow(m); if (!n) return null; return n.kind === 'photo' ? { f: 'size', v: +n.size || +m.box[2] || +plStyle().photo.size || 18, lo: 1, hi: 200, steps: [] } : { f: 'h', v: +n.h || 1, lo: H_STEPS[0], hi: H_STEPS[H_STEPS.length - 1], steps: H_STEPS }; }
    const C = canOf(m), st = drwStyNow(m); if (C.scale) return { f: 'scale', v: +st.scale || 1, lo: S_STEPS[0], hi: S_STEPS[S_STEPS.length - 1], steps: S_STEPS }; if (C.text) return { f: 'h', v: +st.h || 1, lo: H_STEPS[0], hi: H_STEPS[H_STEPS.length - 1], steps: H_STEPS }; return null; };
  /** Where an item is sized about, as the plan shown made it (as drwMvShowPins and drwNoteLift size it, so that letting go does not move it): its turn's pivot, else a note's
   *  place, an attachment's pole, a closure's bubble's closure, else its middle. */
  const drwSzPiv = (m, i) => { const PL = drw.ph && drw.ph.plan, L = PL && PL.lifted ? PL.lifted.get(i) : null; if (L && L.xf && L.xf.piv) return L.xf.piv.slice();
    if (isNote(m)) { const n0 = noteMade(m); return n0 ? [+n0.at[0], +n0.at[1]] : [m.box[0], m.box[1]]; } const C = canOf(m); return C.about ? C.about.slice() : (m.kind === 'closurelabel' || m.kind === 'bubble') && C.scale ? m.anchor.slice() : [m.box[0], m.box[1]]; }; // ((beta 7.22, parts) a bubble's circle: about its closure
  /** A handle pressed: its item lifted off the plan (drawn turned or sized while the handle is held). */
  function drwHandleGrab(h, e) {
    const m = mvById(h.id), i = mvIx(h.id), PL = drw.ph && drw.ph.plan; if (!m || i == null || !PL) return null;
    if (/^a(tail|tip|bend)$/.test(h.kind)) return { kind: h.kind, id: h.id, i, S0: drwArwNow(m), x0: e.clientX, y0: e.clientY }; // ((beta 7.25, tower arrow) not lifted: drawn as it will be over the plan)
    const L = PL.lifted.get(i); drwPlanLift(PL, i, L ? L.off : [0, 0], L ? L.xf : null);
    if (h.kind === 'rot') { const pn = drwPivNow(m, i), f = drwEN(e); return { kind: 'rot', id: h.id, i, piv: drwPivMade(m), pn, a0: Math.atan2(f[1] - pn[1], f[0] - pn[0]) * 180 / Math.PI, base: drwAngNow(m), x0: e.clientX, y0: e.clientY }; }
    if (h.kind === 'sz') { const S = drwSzOf(m); if (!S) return null; const p = drwSzPiv(m, i), L2 = PL.lifted.get(i), o = L2 ? drwMvOff(i, L2) : [0, 0], pv = [p[0] + o[0], p[1] + o[1]], f = drwEN(e), d0 = Math.hypot(f[0] - pv[0], f[1] - pv[1]); if (!(d0 > 1e-6)) return null;
      return { kind: 'sz', id: h.id, i, k: h.k, piv: p, pv, d0, S, x0: e.clientX, y0: e.clientY }; } // ((beta 7.21, editing aids) a corner: how far from where it is sized about)
    return { kind: 'tip', id: h.id, i, x0: e.clientX, y0: e.clientY };
  }
  /** A handle dragged: the item turned by the finger about its pivot ((beta 7.21, editing aids) snapped to 0°, 45°, 90°… within 5°, whole degrees between; Shift: free),
   *  sized by its corner (as far from where it is sized about as the corner now is; snapped to the toolbar's steps within 4%), or its arrow's tip slid along its span. */
  function drwHandleMove(hD, e) {
    const f = drwEN(e), m = mvById(hD.id); if (!m) return;
    if (/^a(tail|tip|bend)$/.test(hD.kind)) { const S = hD.S0, near = (q) => q && Math.hypot(q[0] - f[0], q[1] - f[1]) * drw.view.sc < 10 * (window.devicePixelRatio || 1), o = { kind: hD.kind, id: hD.id, i: hD.i }; // ((beta 7.25, tower arrow) its tail or tip where the finger is (by where the plan starts it, at its point: back there), its bend through the finger
      if (hD.kind === 'atail') { o.tailAuto = !e.shiftKey && near(S.auto.from); o.A = o.tailAuto ? S.auto.from.slice() : f; }
      else if (hD.kind === 'atip') { o.tipAuto = !e.shiftKey && near(S.pt); o.B = o.tipAuto ? S.pt.slice() : f; }
      else { const A = S.A, B = S.B, dx = B[0] - A[0], dy = B[1] - A[1], L2 = dx * dx + dy * dy || 1; let b = 2 * ((f[0] - (A[0] + B[0]) / 2) * -dy + (f[1] - (A[1] + B[1]) / 2) * dx) / L2; b = Math.max(-3, Math.min(3, b)); if (!e.shiftKey) for (const s of [0, 0.5, -0.5]) if (Math.abs(b - s) < 0.04) b = s; o.bend = +b.toFixed(3); }
      drw.hDrag = o; return; }
    if (hD.kind === 'rot') { let da = ((Math.atan2(f[1] - hD.pn[1], f[0] - hD.pn[0]) * 180 / Math.PI - hD.a0 + 540) % 360) - 180, ang = hD.base + da;
      if (!e.shiftKey) { const s = Math.round(ang / 45) * 45; ang = Math.abs(ang - s) <= 5 ? s : Math.round(ang); } da = ang - hD.base;
      const X = (drw.ph.plan.lifted.get(hD.i) || {}).xf; drw.hDrag = { kind: 'rot', id: hD.id, i: hD.i, piv: X && X.piv ? X.piv : hD.piv, da, ang }; return; }
    if (hD.kind === 'sz') { const S = hD.S, dd = Math.hypot(f[0] - hD.pv[0], f[1] - hD.pv[1]); let v = Math.max(S.lo, Math.min(S.hi, S.v * dd / hD.d0)); const st = S.steps.find((x) => Math.abs(v / x - 1) < 0.04);
      v = st != null ? st : S.f === 'size' ? +v.toFixed(1) : +v.toFixed(2); drw.hDrag = { kind: 'sz', id: hD.id, i: hD.i, k: hD.k, piv: hD.piv, v, f: v / S.v, S }; return; }
    const Q = (m.spanPts || []).length > 1 ? drwSpanProj(m, f) : null, on = Q && Math.hypot(Q.p[0] - f[0], Q.p[1] - f[1]) * drw.view.sc < 12 * (window.devicePixelRatio || 1); if (Q && (on || !canOf(m).point)) drw.hDrag = { kind: 'tip', id: hD.id, i: hD.i, t: Q.t, at: Q.p }; else if (canOf(m).point) drw.hDrag = { kind: 'tip', id: hD.id, i: hD.i, at: f };
  }
  /** A handle let go: the turn kept (as Turn on the toolbar), the size ((beta 7.21) as Size − / + keeps it), or the arrow's tip (pins[id].tip). */
  function drwHandleDrop(hD) {
    const H = drw.hDrag, m = mvById(hD.id); drw.hDrag = null; if (!m || !H) { drawDrawing(); return; }
    if (hD.kind === 'rot') { drwRotSet([m], () => H.ang, 'turned'); return; }
    if (hD.kind === 'sz') { drwSizeSet(m, H.v); return; }
    if (/^a(tail|tip|bend)$/.test(hD.kind)) { drwArwSet(m, H); return; }
    if (hD.kind === 'tip' && H.t != null) drwTipSet(m, H.t); else if (hD.kind === 'tip' && H.at) drwTipSet(m, null, H.at); else drawDrawing();
  }
  /** (beta 7.21, editing aids) An item's size set by its corners (v: its size as drwSzOf says it): kept as the toolbar keeps it (Size − / +: job.style scale; Text − / +:
   *  its h; This one or All like it; a note: its own h or size), one Undo step. */
  function drwSizeSet(m, v) {
    const S = drwSzOf(m); if (!drw || !S || !(v > 0) || Math.abs(v - S.v) < 1e-3) { if (drw) drawDrawing(); return; }
    const proj = drw.project, m0 = pmeta(proj), all = !!drw.tbAll;
    if (isNote(m)) { const NT = notesOf(m0).map((x) => ({ ...x })), n = NT.find((x) => `note:${x.id}` === m.id); if (!n) { drawDrawing(); return; } if (S.f === 'size') n.size = +(+v).toFixed(2); else if (Math.abs(v - 1) < 1e-3) delete n.h; else n.h = v;
      drwUndoPush('resized'); LOG.info('draw.tools.size', { f: S.f, v, note: true }); drwKeep({ ...m0, drwNotes: NT }); return; }
    const St = { ...(m0.mvStyle || {}) }, Sk = { ...(m0.mvKind || {}) }, key = all ? m.kind : m.id, B = all ? Sk : St, o = { ...(B[key] || {}) }, inh = all ? {} : (m0.mvKind || {})[m.kind] || {};
    if (Math.abs(v - 1) < 1e-3 && inh[S.f] == null) delete o[S.f]; else o[S.f] = v; if (Object.keys(o).length) B[key] = o; else delete B[key];
    drwUndoPush('resized'); LOG.info('draw.tools.size', { f: S.f, v, all }); drwKeep({ ...m0, mvStyle: St, mvKind: Sk });
  }
  /** (beta 7.11, Drawing tools) The project's tools kept anew (nm: its pmeta() with them): saved, the grid kept from the first change by hand, the items drawn as
   *  changed until the plan made with them comes (made again in 250 ms), the information line, the toolbar and the chip. */
  function drwKeep(nm, now) {
    const proj = drw.project; for (const k of [...TOOL_KEYS, 'mvTurn', 'mvRec']) if (nm[k] && !Object.keys(nm[k]).length) delete nm[k]; lkKeep(proj, nm);
    S.meta = S.meta || {}; S.meta[proj] = nm; persist(); const P = drw.ph; if (P) planGridKeep(proj, P.grid, P.lab, P.split);
    const local = !!(now && now()); // ((beta 7.21, fast edits) drawn on the plan shown exactly as the plan made with it would be: no plan made for it)
    drwMvShowPins(); drwPlanUi(); drwSelSay(); drwTbRender(); drawDrawing(); if (!local) drwPhSoon(80, 'tools'); // ((beta 7.20, Drawing) only the Drawing's edits changed) ((beta 7.31, instant edits) 80 ms, not 250: the plans queue (drwPhRun), a burst of edits makes one more at most
  }
  /* (beta 7.21, fast edits) Items hidden or shown again (ids): the preview's plan keeps them drawn (job.hideKeep, the Drawing leaves them off itself), so the plan
     made with the change is the plan shown, but for their report entries (hidden): marked here, and no plan made for it. Not where an item placed by hand off
     the printed sheets would add or drop a sheet, nor on a plan shown that is not up to date (drwMoveNow's conditions). */
  function drwHideNow(ids, hide) {
    const P = drw && drw.ph, proj = drw && drw.project; if (P && P.base && !drwAutoOn(proj)) return false; // ((beta 7.22, automatic) Off: drawn with every other edit since the plan was made (drwOffNow))
    if (!P || !P.mv || P.row !== rowIdx() || drw.phBusy || phBuild || drwPhWait || drwPhFull || !drwJobC || drwJobC.proj !== proj || drwJobC.key !== drwJobKey(proj)) return false;
    const lk = planLockNow(proj); if (!lk || !(P.locked || lk === P.lock)) return false;
    if (ids.some((id) => /^nap:/.test(String(id)))) return false; // ((stage 39, item 150) a NAP's box hidden or shown again: the cable there whole or cut at it, its IDs with it: a plan made for it)
    const S0 = ((P.grid && P.grid.sheets) || []).map((x) => x.box), inS = (q) => S0.some((b) => q[0] >= b[0] && q[0] <= b[2] && q[1] >= b[1] && q[1] <= b[3]);
    const set = new Set(ids.map(String)); if (P.mv.some((m) => set.has(m.id) && m.how === 'by hand' && ![[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([a, b]) => inS([m.box[0] + a * m.box[2] / 2, m.box[1] + b * m.box[3] / 2])))) return false;
    const HM0 = pmeta(proj).mvHide || {}, hOf = (m, h) => (h ? { ...m, hidden: true } : (() => { const x = { ...m }; delete x.hidden; return x; })());
    const mv = P.mv.map((m) => (set.has(m.id) ? hOf(m, hide || drwHidOf(m, HM0)) : m.kind === 'towerarrow' && set.has(m.par) ? hOf(m, drwHidOf(m, HM0)) : m)), H = Object.keys(HM0); // ((beta 7.25, tower arrow) a tower's arrow hidden with its tower)
    let at = P.at; for (const m of mv) if (set.has(m.id) && m.kind === 'photo' && at && at[m.point]) { const A = { ...at[m.point] }; if (hide) A.hidden = true; else delete A.hidden; at = { ...at, [m.point]: A }; }
    drw.ph = { ...P, mv, at, planAt: at, keepHid: true, tools: { ...(P.tools || {}), hide: H.length ? H : null }, sig: '', n: ++drwPlanN, local: (P.local || 0) + 1 }; /* (keepHid: drawn, as job.hideKeep keeps them) */ drwPhMem.set(proj, drw.ph); LOG.info('draw.hide.now', { n: set.size, hide: !!hide }); return true;
  }
  /** Turned (fn(item): its new angle in degrees, counter-clockwise; null: as the plan): a pole's details and a cable label as 7.10 keeps them (their place with
   *  their angle), the rest in mvPin rot (an attachment turns about its pole). */
  function drwRotSet(L, fn, what) {
    const T = L.filter((m) => canOf(m).rotate), no = L.filter((m) => !canOf(m).rotate && fn(m) != null).length; if (no) toast(T.length ? `${no} of them cannot be turned: the plan prints ${no === 1 ? 'it' : 'them'} as ${no === 1 ? 'it is' : 'they are'}` : `${no === 1 ? 'This cannot' : 'These cannot'} be turned: the plan prints ${no === 1 ? 'it as it is' : 'them as they are'}`, 3500); // ((beta 7.57, Tidy label turn) refused with a note, never turned on the screen only
    if (!T.length) return; const proj = drw.project, m0 = pmeta(proj), nm = { ...m0 }, PL = drw.ph.plan; let n = 0;
    const atNow = (m) => { const i = mvIx(m.id), Lf = PL && PL.lifted ? PL.lifted.get(i) : null, o = Lf ? Lf.off : [0, 0], an = drwAnchorNow(m, nm); return [+(m.box[0] + o[0] - an[0]).toFixed(2), +(m.box[1] + o[1] - an[1]).toFixed(2)]; };
    const plan = [];
    for (const m of T) {
      const deg0 = fn(m), dg = deg0 == null ? null : +((((+deg0 + 540) % 360) - 180).toFixed(2)), had = drwRotOf(m, nm); if (dg == null && had == null) continue; if (dg != null && had != null && Math.abs(dg - had) < 0.01) continue;
      plan.push([m, dg]);
    }
    if (!plan.length) return; drwUndoPush(what);
    for (const [m, dg] of plan) {
      if (isNote(m)) { nm.drwNotes = notesOf(nm).map((x) => (`note:${x.id}` === m.id ? (() => { const y = { ...x }; if (dg == null) delete y.rot; else y.rot = dg; return y; })() : x)); n++; continue; } // ((beta 7.12, Drawing edit) a note turned: the note itself)
      if (m.kind === 'details' || m.kind === 'cable') { const key = PIN_OF[m.kind], k = m.kind === 'cable' ? m.key : m.point, v = (nm[key] || {})[k];
        const at = m.kind === 'cable' ? (v && Array.isArray(v.at) ? v.at : atNow(m)) : Array.isArray(v) ? [v[0], v[1]] : atNow(m);
        nm[key] = { ...(nm[key] || {}), [k]: m.kind === 'cable' ? (dg == null ? { at } : { at, rot: dg }) : dg == null ? [at[0], at[1]] : [at[0], at[1], dg] };
        if (dg != null) { const Tn = { ...(nm.mvTurn || {}) }; if (v == null) Tn[m.id] = [at[0], at[1]]; else if (Tn[m.id] == null) Tn[m.id] = 1; nm.mvTurn = Tn; } // ((beta 7.14, Changed by hand) turned where the plan put it ([E, N]: its place then, not moved), or after it was placed (1))
        n++; continue; }
      const t = { ...((nm.mvPin || {})[m.id] || {}) }; if (dg == null) delete t.rot; else t.rot = dg; const P2 = { ...(nm.mvPin || {}) }; if (Object.keys(t).length) P2[m.id] = t; else delete P2[m.id]; nm.mvPin = P2; n++;
    }
    LOG.info('draw.tools.turn', { n, what }); drwKeep(nm);
  }
  /** (beta 7.25, tower arrow) A tower's arrow's handle let go (H: drwHandleMove's): its tail or tip kept as [dE, dN] from its point (mvPin from / to; by where the plan
   *  starts it or at its point: none, the plan's again), its bend (bend); one Undo step; the plan made with it (Automatic Off: drawn at once, dxfpdf.js planEdit). */
  function drwArwSet(m, H) {
    const proj = drw.project, nm = { ...pmeta(proj) }, pt = (m.arrow && m.arrow.pt) || m.anchor, t0 = isObj((nm.mvPin || {})[m.id]) ? nm.mvPin[m.id] : {}, t = { ...t0 }, rel = (q) => [+(q[0] - pt[0]).toFixed(2), +(q[1] - pt[1]).toFixed(2)];
    if (H.kind === 'atail' && H.A) { if (H.tailAuto) delete t.from; else t.from = rel(H.A); }
    else if (H.kind === 'atip' && H.B) { if (H.tipAuto) delete t.to; else t.to = rel(H.B); }
    else if (H.kind === 'abend' && H.bend != null) t.bend = H.bend; else { drawDrawing(); return; }
    if (JSON.stringify(t) === JSON.stringify(t0)) { drawDrawing(); return; }
    drwUndoPush(H.kind === 'atail' ? 'arrow\'s tail moved' : H.kind === 'atip' ? 'arrow\'s tip moved' : 'arrow bent'); const P2 = { ...(nm.mvPin || {}) }; if (Object.keys(t).length) P2[m.id] = t; else delete P2[m.id]; nm.mvPin = P2;
    LOG.info('draw.tools.arrow', { h: H.kind, from: t.from || null, to: t.to || null, bend: t.bend != null ? t.bend : null }); drwKeep(nm);
  }
  /** A cable label's arrow tip let go: t along its span (0..1 from its point a to b), kept as pins[id].tip. */
  function drwTipSet(m, t, to) { // ((beta 7.86) or anywhere, to: a place on the plan; neither: as the plan points it)
    const proj = drw.project, nm = { ...pmeta(proj) }, p0 = isObj((nm.mvPin || {})[m.id]) ? nm.mvPin[m.id] : {}, p = { ...p0 }, b = (m.ptr && m.ptr.base) || m.anchor; delete p.tip; delete p.to; if (to) p.to = [+(to[0] - b[0]).toFixed(2), +(to[1] - b[1]).toFixed(2)]; else if (t != null) p.tip = +Math.max(0, Math.min(1, t)).toFixed(4);
    const off = (to || t != null) && !drwLeadNow(m); if (JSON.stringify(p) === JSON.stringify(p0) && !off) { drawDrawing(); return; } drwUndoPush(to || t != null ? 'arrow tip moved' : 'arrow back to automatic'); const P2 = { ...(nm.mvPin || {}) }; if (Object.keys(p).length) P2[m.id] = p; else delete P2[m.id]; nm.mvPin = P2;
    if (off) { const St = { ...(nm.mvStyle || {}) }, s = { ...(St[m.id] || {}) }; delete s.lead; if (((nm.mvKind || {})[m.kind] || {}).lead === false) s.lead = true; if (Object.keys(s).length) St[m.id] = s; else delete St[m.id]; nm.mvStyle = St; } // (a hidden arrow pointed somewhere: shown)
    LOG.info('draw.tools.tip', { t: p.tip != null ? p.tip : null, to: !!p.to }); drwKeep(nm);
  }
  /** (beta 7.86) Point arrow: the next tap on the plan is where the arrow of the one label selected points; pressed again, another selection or Escape: not. */
  const drwAimOn = () => !!(drw && drw.aim && drwSels().length === 1 && drwSels()[0] === drw.aim);
  function drwAim(on) { if (!drw) return; const was = drw.aim; drw.aim = on || null; drwTbRender(); if (on) { const i = $('drawInfo'); i.textContent = `${drwMvName(mvById(on))}: tap where its arrow points`; i.hidden = false; $('drawHint').hidden = true; } else if (was) drwSelSay(); }
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && drwAimOn()) { e.preventDefault(); e.stopPropagation(); drwAim(null); } }, true);
  /* The toolbar's styles: font size steps (a factor of the plan's size), symbol size steps; what each tool needs of the item (report.movable can). */
  const H_STEPS = [0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.15, 1.3, 1.5, 1.75, 2, 2.5, 3], S_STEPS = [0.5, 0.6, 0.75, 0.9, 1, 1.25, 1.5, 1.75, 2, 2.5, 3];
  const stepOf = (A, v, dir) => { let k = 0, best = Infinity; A.forEach((x, j) => { const dd = Math.abs(Math.log(x / (+v || 1))); if (dd < best) { best = dd; k = j; } }); return A[Math.max(0, Math.min(A.length - 1, k + dir))]; };
  const TB_NEED = { 'h-': 'text', 'h+': 'text', bold: 'text', italic: 'text', color: 'color', 's-': 'scale', 's+': 'scale', callout: 'callout', lead: 'lead', 'lw-': 'lw', 'lw+': 'lw', llform: 'text', hl: 'hl', hlpal: 'hl', napta: 'ta' }; // ((beta 7.30, text highlight) Highlight: an item with texts (report.movable can.hl))
  /* (beta 7.23, fixes) the owner: "for the pole latlong, can you allow user to select. Lat over long or Lat, Long ? also editable on the drawing but i want the
     user to select a default format": a pole's details (lbl:<id>) or another point's lat / long (ll:<id>) in the other format than Plan style's, its style ll
     ('one' or 'over'; the job's style, as a closure label's Arrow / Bubble), with This one / All like it, Undo and Automatic; Edit text edits it as text. */
  const LL_KINDS = new Set(['details', 'latlong']), llTakes = (m) => !!m && LL_KINDS.has(m.kind) && !!canOf(m).text;
  const drwLlNow = (m, M) => styOf(m, M.mvStyle, M.mvKind).ll || plStyle().pole.llForm;
  /** (beta 7.12, Drawing edit) A line's weight (a span's cable, a messenger arm: style lw, 1/100 mm as AutoCAD's), its steps, and what the plan draws without one. */
  const LW_STEPS = [13, 18, 25, 35, 50, 70, 100, 140, 200], LW_BASE = { cableline: 70, messenger: 18, towerarrow: 18, refline: 18, refarea: 18 }; // ((beta 7.25) a tower's line to its point: a thin line)
  /** An item's own texts on the plan shown (display list texts), for its bold / italic now. */
  const drwOwnTexts = (m) => { const P = drw.ph, PL = P && P.plan, i = mvIx(m.id); if (!PL || !PL.byOwn || i == null || !PL.byOwn.has(i)) return []; const IT = PL.raw.items; return PL.byOwn.get(i).filter((k) => IT[4 * k] === 3).map((k) => PL.texts[IT[4 * k + 1]]).filter(Boolean); };
  const drwStyNow = (m) => { if (isNote(m)) { const n = noteNow(m) || {}; return { h: n.h, bold: n.bold, italic: n.italic, color: n.color, hl: n.hl }; } const M = pmeta(drw.project); return styOf(m, M.mvStyle, M.mvKind); }; // ((beta 7.12, Drawing edit) a note: its own)
  const drwBoldNow = (m) => { const s = drwStyNow(m); if (s.bold != null) return !!s.bold; const T = drwOwnTexts(m); return T.length > 0 && T.every((t) => (t.f & 1) === 1); };
  const drwItalNow = (m) => { const s = drwStyNow(m); if (s.italic != null) return !!s.italic; const T = drwOwnTexts(m); return T.length > 0 && T.every((t) => (t.f & 2) === 2); };
  const drwLeadDef = (m) => { const P = plStyle(); return (m.ptr && (m.ptr.arw || m.ptr.hand)) || isEN(((pmeta(drw.project).mvPin || {})[m.id] || {}).to) || isNote(m) || m.kind === 'closurelabel' || m.kind === 'cable' ? true : m.kind === 'photo' ? P.lead.photo : m.kind === 'details' ? P.lead.details : m.kind === 'number' ? P.num.leader : P.lead.labels; }; // ((beta 7.66) an item's line with no style of its own: Plan style's for its kind)
  const drwLeadNow = (m) => { const s = drwStyNow(m); if (s.lead === false) return false; if (s.lead === true) return true; return drwLeadDef(m); }; // ((beta 7.66) a label's line off by default: an arrow or callout (a closure's label, a cable's) and the user's notes as before)
  /* (stage 40, item 157) The owner: "increase the thickness of the NAP box model for all (dummy NAP, 1:4, 1:8, 1:16) and if possible its label parallel to the
     orientation of its model by default. allow the user to adjust it as needed". A NAP box's lines: Plan style › NAP boxes › Lines (Thin: the template's own; else
     a weight, Thick by default), the box's own Line (Thinner / Thicker: its style lw); its label (naptext, napt:<pid>): Along the box (reading upright) or Level,
     from Plan style › NAP boxes › Label, the label's own or its box's (style ta: This one), all of them (styleKind naptext: All like it), or turned by hand (Turn). */
  const napLw0 = () => { const w = plStyle().nap.lw; return w === 'thin' ? 25 : +w || 50; };
  /** A NAP box label's angle now (m: the label or its box; M: pmeta): 'along', 'level', or '' (turned by hand). */
  const drwNapTaNow = (m, M) => { const St = M.mvStyle || {}, Sk = M.mvKind || {}, g = (o) => (o && (o.ta === 'level' || o.ta === 'along') ? o.ta : null);
    if (m.kind === 'naptext' && ((M.mvPin || {})[m.id] || {}).rot != null) return ''; const par = m.kind === 'naptext' ? m.par : m.id;
    return (m.kind === 'naptext' ? g(St[m.id]) : null) || g(St[par]) || g(Sk.naptext) || g(Sk.nap) || plStyle().nap.ta; };
  /** Along the box or Level for the NAP box labels selected, or the labels of the boxes selected (This one: each one's style ta; All like it: every label's,
   *  styleKind naptext); a label turned by hand is turned back to it. */
  function drwNapTaSet(L, v) {
    const T = L.filter((m) => canOf(m).ta); if (!T.length) return; const val = v === 'level' ? 'level' : 'along', m0 = pmeta(drw.project), all = !!drw.tbAll;
    const St = { ...(m0.mvStyle || {}) }, Sk = { ...(m0.mvKind || {}) }, Pn = { ...(m0.mvPin || {}) }, js = JSON.stringify([St, Sk, Pn]), MV = (drw.ph && drw.ph.mv) || [];
    const labs = new Set(); for (const m of T) { if (m.kind === 'naptext') labs.add(m.id); else for (const x of MV) if (x && x.kind === 'naptext' && x.par === m.id) labs.add(x.id); }
    const own = (B, id, on) => { const o = { ...(B[id] || {}) }; if (on) o.ta = val; else delete o.ta; if (Object.keys(o).length) B[id] = o; else delete B[id]; };
    if (all) { own(Sk, 'naptext', true); own(Sk, 'nap', false); for (const id of labs) own(St, id, false); for (const m of T) if (m.kind === 'nap') own(St, m.id, false); }
    else for (const m of T) { own(St, m.id, true); if (m.kind === 'nap') for (const x of MV) if (x && x.kind === 'naptext' && x.par === m.id) own(St, x.id, false); }
    for (const id of labs) if (Pn[id] && Pn[id].rot != null) { const p = { ...Pn[id] }; delete p.rot; if (Object.keys(p).length) Pn[id] = p; else delete Pn[id]; }
    if (JSON.stringify([St, Sk, Pn]) === js) { drwTbRender(); return; }
    drwUndoPush(`NAP box label ${val === 'level' ? 'level' : 'along the box'}`); LOG.info('draw.tools.style', { a: 'napta', v: val, n: T.length, all });
    drwKeep({ ...m0, mvStyle: St, mvKind: Sk, mvPin: Pn });
  }
  /** A style of the toolbar (a: its tool, v: its value) for the items selected that take it: each one's own (This one: job.style), or every item of their kinds
   *  (All like it: job.styleKind). Toggles (Bold, Italic, Line) go on for all unless all are on. */
  function drwStyleSet(L, a, v) {
    const T = L.filter((m) => canOf(m)[TB_NEED[a]]); if (!T.length) return; const proj = drw.project, m0 = pmeta(proj), all = !!drw.tbAll, St = { ...(m0.mvStyle || {}) }, Sk = { ...(m0.mvKind || {}) }, done = new Set();
    const tgt = a === 'bold' ? !T.every(drwBoldNow) : a === 'italic' ? !T.every(drwItalNow) : a === 'lead' ? !T.every(drwLeadNow) : null; let n = 0;
    // ((beta 7.12, Drawing edit) a note: the note itself (a text: its size h, bold, italic, colour; a photo: its width on the plan, size); All like it: every note of its kind)
    const TN = T.filter(isNote); let NT = null;
    if (TN.length) {
      NT = notesOf(m0).map((x) => ({ ...x })); const kinds = new Set(TN.map((m) => (noteNow(m, m0) || {}).kind)), ids = new Set(TN.map((m) => m.id)), boxW = new Map(TN.map((m) => [m.id, +m.box[2] || 0]));
      for (const x of NT) {
        if (!(all ? kinds.has(x.kind) : ids.has(`note:${x.id}`))) continue; const js = JSON.stringify(x), up = a === 'h+' || a === 's+';
        if (x.kind === 'photo') { if (a === 's-' || a === 's+') { const w0 = +x.size || boxW.get(`note:${x.id}`) || (mvById(`note:${x.id}`) || { box: [0, 0, 0] }).box[2] || +plStyle().photo.size || 18; x.size = +Math.max(1, Math.min(200, w0 * (up ? 1.25 : 0.8))).toFixed(2); } }
        else if (a === 'h-' || a === 'h+' || a === 's-' || a === 's+') { const h = stepOf(H_STEPS, x.h || 1, up ? 1 : -1); if (h === 1) delete x.h; else x.h = h; }
        else if (a === 'bold' || a === 'italic') { if (tgt) x[a] = true; else delete x[a]; }
        else if (a === 'color') { if (+v > 0) x.color = +v; else delete x.color; }
        else if (a === 'hlpal') { const hx = hlHex(v); if (hx) x.hl = hx; else delete x.hl; } // ((beta 7.30, text highlight) its fill's colour, or none
        if (JSON.stringify(x) !== js) n++;
      }
    }
    for (const m of T) {
      if (isNote(m)) continue;
      const key = all ? m.kind : m.id; if (done.has(key)) continue; done.add(key);
      const B = all ? Sk : St, o = { ...(B[key] || {}) }, eff = styOf(m, m0.mvStyle, m0.mvKind), inh = all ? {} : (m0.mvKind || {})[m.kind] || {}, js = JSON.stringify(o);
      const put = (f, val, dflt) => { if (val === dflt && inh[f] == null) delete o[f]; else o[f] = val; };
      if (a === 'h-' || a === 'h+') put('h', stepOf(H_STEPS, eff.h, a === 'h+' ? 1 : -1), 1);
      else if (a === 's-' || a === 's+') put('scale', stepOf(S_STEPS, eff.scale, a === 's+' ? 1 : -1), 1);
      else if (a === 'bold' || a === 'italic') o[a] = tgt;
      else if (a === 'color') { if (+v > 0) o.color = +v; else if (inh.color != null) o.color = 0; else delete o.color; } // (0 with a kind's colour: this one as the plan)
      else if (a === 'hlpal') { const hx = hlHex(v); if (hx) o.hl = hx; else if (inh.hl) o.hl = ''; else delete o.hl; } // ((beta 7.30, text highlight) '': none, with its kind's
      else if (a === 'callout') put('callout', v === 'bubble' ? 'bubble' : 'arrow', plStyle().clo.style);
      else if (a === 'llform') put('ll', v === 'one' ? 'one' : 'over', plStyle().pole.llForm); // ((beta 7.23, fixes) its lat / long's format; Plan style's: none of its own)
      else if (a === 'lead') put('lead', !!tgt, drwLeadDef(m)); // ((beta 7.66) kept when it differs from Plan style's for its kind: on, now that the lines are off by default)
      else if (a === 'lw-' || a === 'lw+') { const w0 = +eff.lw || (m.kind === 'nap' ? napLw0() : LW_BASE[m.kind]) || 35, w = stepOf(LW_STEPS, w0, a === 'lw+' ? 1 : -1); if (w !== w0) o.lw = w; } // ((beta 7.12) thinner, thicker)
      if (JSON.stringify(o) !== js) n++; if (Object.keys(o).length) B[key] = o; else delete B[key];
    }
    if (!n) { drwTbRender(); return; }
    drwUndoPush(`style ${a}`); LOG.info('draw.tools.style', { a, v: v || null, n, all });
    drwKeep({ ...m0, mvStyle: St, mvKind: Sk, ...(NT ? { drwNotes: NT } : {}) });
  }
  /** (beta 7.11, Drawing tools) Existing ↔ Proposed of an item (report.movable can.status): what its record says now (the toolbar shows the change at once). */
  const ST_BOQ = { closureOld: 'cloSt', napOld: 'napSt', nap2Old: 'nap2St', cloSt: 'cloSt', napSt: 'napSt', nap2St: 'nap2St' };
  const ARM_F = new Set(['armType', 'armText']), armOn = (p) => ((p && p.details) || []).findIndex((d) => ARMS_ON_POLE.some(([re]) => re.test(String((d && d.item) || '').trim())));
  const stOk = (s) => { if (!(s && s.point != null && (s.field === 'status' || ST_BOQ[s.field] || ARM_F.has(s.field)))) return false; const p = points.find((x) => String(x.id) === String(s.point)); if (!p) return false;
    const now = drwStatusNow(s); return !!drwStatusRec(p, s.field, now === 'existing' ? 'proposed' : 'existing'); }; // (one this app can change in its record, both ways: else it is changed in the record's form) // (one this app can change in its record: else it is changed in the record's form)
  const drwStatusNow = (s) => { const p = points.find((x) => String(x.id) === String(s.point)); if (!p) return s.now; if (s.field === 'status') return p.status === 'Existing' ? 'existing' : 'proposed'; const k = ST_BOQ[s.field]; if (k) return (p.boq || {})[k] === 'Existing' ? 'existing' : 'proposed'; if (ARM_F.has(s.field)) return s.field === 'armType' ? ((p.boq || {}).arm ? 'proposed' : armOn(p) >= 0 ? 'existing' : s.now) : armOn(p) >= 0 ? 'existing' : (p.boq || {}).arm ? 'proposed' : s.now; return s.now; };
  /** Its record changed as its record editor changes it (the job's field back to the record's: status Existing / Proposed or New; a closure's or a NAP's on a pole:
   *  its cloSt / napSt / nap2St Existing / New), or null: no such choice for it here. */
  function drwStatusRec(p, field, to) {
    const ex = to === 'existing', stamp = { updated: new Date().toISOString(), updatedBy: byLine() };
    if (field === 'status') { const L = svStatuses(elemOf(p), svPurpose(p.project)); if (!L.includes('Existing') || L.length < 2) return null; const st = ex ? 'Existing' : L.find((v) => v !== 'Existing'); return p.status === st ? null : { ...p, status: st, ...stamp }; }
    if (ARM_F.has(field)) { // (an arm: a new one is the record's BOQ arm (armType); one already on the pole is in what is on the pole (armText). Only an extension arm or a 10-pin alley arm,
      // which the plan draws either way with its own model: a single or double arm has no such arm on a pole, a telco arm none to propose; those are changed in the record)
      const b = { ...(p.boq || {}) }, det = Array.isArray(p.details) ? p.details.map((d) => ({ ...d })) : [], k0 = armOn(p), both = (t) => !/telco/i.test(t) && ARMS_ON_POLE.some(([re]) => re.test(t)) && BOQ_OPT.arm.some((x) => x.toLowerCase() === t.toLowerCase());
      if (ex) { const t = String(b.arm || '').trim(); if (!t || k0 >= 0 || !both(t)) return null; delete b.arm; det.push({ item: t, qty: 1 }); return { ...p, boq: b, details: det, ...stamp }; }
      if (k0 < 0 || b.arm) return null; const t = String(det[k0].item).trim(); if (!both(t)) return null; det.splice(k0, 1); b.arm = BOQ_OPT.arm.find((x) => x.toLowerCase() === t.toLowerCase()); return { ...p, boq: b, details: det, ...stamp };
    }
    const k = ST_BOQ[field]; if (!k) return null; const b = { ...(p.boq || {}) }, st = ex ? 'Existing' : 'New'; if (b[k] === st) return null; b[k] = st; return { ...p, boq: b, ...stamp };
  }
  /** The items selected made existing or proposed: their records changed (one Undo step), the Drawing and its plan made again with them (the BOQ follows). */
  /** (stage 11, riser detail) The record of a pole the plan draws a riser on, for an item of the Drawing (the pole itself), or null. */
  function drwRiserRec(m) { if (!m || (m.kind !== 'pole' && m.kind !== 'riserdet') || m.point == null) return null; /* ((beta 7.19, riser detail) or its detail on the plan, selected) */ const p = points.find((x) => String(x.id) === String(m.point)); return p && elemOf(p) === 'Pole' && ((p.boq && p.boq.riser) || riserAuto(p)) ? p : null; }
  /** (stage 11, riser detail) The selected riser poles' detail put on a sheet of its own ('page'), on the plan ('plan') or none: in each one's record (riserDet.show), one Undo step, the
      Drawing made again (an inset on the plan shows there; a sheet of its own in the export and the PDF). */
  async function drwRiserSet(L, to, f) { // ((beta 7.20, riser detail) f 'kind': the riser proposed or existing)
    const kd = f === 'kind'; if (!(kd ? RISER_KIND : RISER_SHOW).some(([k]) => k === to)) return; const recs = new Map(), why = [], stamp = { updated: new Date().toISOString(), updatedBy: byLine() };
    for (const m of L) { const p0 = drwRiserRec(m); if (!p0 || recs.has(String(p0.id)) || (kd ? riserKindOf(p0.riserDet, p0.status) : riserShow(p0)) === to) continue; const lk = tmHooks.locked ? tmHooks.locked(p0.id, 'edit') : ''; if (lk) { why.push(lk); continue; } recs.set(String(p0.id), { ...p0, riserDet: { ...(riserOk(p0.riserDet) || {}), [kd ? 'kind' : 'show']: to }, ...stamp }); }
    if (!recs.size) { if (why.length) toast(why[0], 6000); return; }
    const prev = [...recs.keys()].map((pid) => JSON.parse(JSON.stringify(points.find((x) => String(x.id) === pid))));
    if (kd) { drwUndoPush(`riser detail: ${to} riser`, prev); LOG.info('draw.tools.riserkind', { to, n: recs.size }); if (await drwRecsPut([...recs.values()])) toast(`${recs.size === 1 ? `${recName([...recs.values()][0]) || 'The pole'}: its` : `${recs.size} poles: their`} riser detail with ${to === 'existing' ? 'an existing riser (only the fiber new)' : 'a proposed riser'} (↶ undoes)`, 3500); return; }
    drwUndoPush(`riser detail: ${RISER_SHOW.find(([k]) => k === to)[1].toLowerCase()}`, prev); LOG.info('draw.tools.riser', { to, n: recs.size });
    if (await drwRecsPut([...recs.values()])) toast(`${recs.size === 1 ? `${recName([...recs.values()][0]) || 'The pole'}: its` : `${recs.size} poles: their`} riser detail ${to === 'page' ? 'on a sheet of its own (in the export)' : to === 'plan' ? 'on the plan, near the pole' : 'left out'} (↶ undoes)`, 3500);
  }
  async function drwStatusSet(L, to) {
    const T = L.filter((m) => { const s = canOf(m).status; return stOk(s) && drwStatusNow(s) !== to; }); if (!T.length) return;
    const recs = new Map(), why = [];
    for (const m of T) {
      const s = canOf(m).status, pid = String(s.point), p0 = recs.get(pid) || points.find((x) => String(x.id) === pid); if (!p0) continue;
      const lk = tmHooks.locked ? tmHooks.locked(p0.id, 'edit') : ''; if (lk) { why.push(lk); continue; }
      const r = drwStatusRec(p0, s.field, to); if (r) recs.set(pid, r); else why.push(`${drwMvName(m)}: change it in its record`);
    }
    if (!recs.size) { if (why.length) toast(why[0], 6000); return; }
    const prev = [...recs.keys()].map((pid) => JSON.parse(JSON.stringify(points.find((x) => String(x.id) === pid))));
    drwUndoPush(`${to} (${recs.size === 1 ? 'its record' : `${recs.size} records`})`, prev); LOG.info('draw.tools.status', { to, n: recs.size });
    { const pj = drw.project; S.meta = S.meta || {}; S.meta[pj] = drwRecLog({ ...pmeta(pj) }, T.filter((m) => recs.has(String(canOf(m).status.point))).map((m) => [m.id, [String(canOf(m).status.point)]]), 'status'); persist(); } // ((beta 7.14, Changed by hand) in the record)
    if (await drwRecsPut([...recs.values()])) toast(`${recs.size === 1 ? `${recName([...recs.values()][0]) || 'The record'} is` : `${recs.size} records are`} ${to} now: its record, the BOQ and the plan (↶ undoes)`, 3500);
  }
  /** Records saved (as the record editor saves one: the approval of a task after the change cancelled), the map, and the Drawing made again with them (its view and
   *  its selection kept). */
  async function drwRecsPut(recs, SH) {
    recs = recs.filter((r) => r && r.rtaOf == null); // ((beta 7.26, RTA plans editable) a proposed pole of the proposed poles plan or the merged plan has no record: its pole's (rtaPP)
    for (const r of recs) { try { await dbPut('points', r); } catch (e) { toast('Could not save: try again', 3500); return false; } const i = points.findIndex((x) => x.id === r.id); if (i >= 0) points[i] = r; changedAfterApproval(r.project, 'record'); }
    try { renderPoles(); } catch (e) { /* not ready */ }
    if (SH) drwRecNow(SH); // ((beta 7.21, fast edits) points moved on the Drawing (SH): the plan shown moved with them at once, until the plan made with them comes)
    drwRecsShow(); return true;
  }
  /** The Drawing made again with the records as they are now (its view and its selection kept; an item no longer on it: off the selection). */
  function drwRecsShow() { if (drw && !$('drawing').hidden) { const v = drw.view ? { ...drw.view } : null, sel = drwSels(), all = !!drw.tbAll, more = !!drw.tbMore; drwPhNow = true; openDrawing(true, v); drwPhNow = false; /* ((beta 7.21, fast edits) its plan asked for at once, not after the usual pause) */ if (drw) { drw.mvSels = sel; drw.mvSel = sel.length ? sel[sel.length - 1] : null; drw.tbAll = all; drw.tbMore = more; drwSelSay(); drwTbRender(); drawDrawing(); } } }
  /* (beta 7.11, Drawing tools) The toolbar of what is selected: shown only while something on the plan is (the plan shown, Labels on), its tools those the selection
     can take (report.movable can), over the plan at its top, or at its bottom while the selection is under it. */
  const TB_COLS = [[0, 'As the plan'], [1, 'Red'], [2, 'Yellow'], [3, 'Green'], [4, 'Cyan'], [5, 'Blue'], [6, 'Magenta'], [7, 'Black (white in CAD)'], [8, 'Grey']];
  /* (beta 7.30, text highlight) the owner: "on the drawing, can you add a color fill background or highlight text color that can be user by the user on certain
     scenarios?": Highlight (a marker), for any item with texts: a fill behind its texts, a box a little larger than their lines, turned with them, under them and over
     what is under it; Off, yellow first, light colours, white, or any colour (the browser's picker). Its style hl ('#RRGGBB'; '': none, with its kind's), a note's own hl,
     kept as Colour is (Undo, the list of changes, Back to automatic, shares); its text keeps its own Colour. dxftpl.js draws it (a SOLID just behind the text, on its
     layer), planEdit at once with Automatic Off. */
  const TB_HLS = [['#FFFF00', 'Yellow'], ['#FFF3A0', 'Light yellow'], ['#C8F7C5', 'Light green'], ['#CDE8FF', 'Light blue'], ['#FFD1E8', 'Pink'], ['#FFD8A8', 'Light orange'], ['#FFFFFF', 'White']];
  const hlHex = (v) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v.trim()) ? v.trim().toUpperCase() : ''), drwHlNow = (m) => hlHex(drwStyNow(m).hl);
  const hlName = (h) => (!h ? 'off' : ((TB_HLS.find((x) => x[0] === h) || [h, h])[1]).toLowerCase());
  /** The highlights of the items selected (L) that take one (hs: each one's, '' none), h1: theirs when all the same (else null); its palette's choice marked. */
  const drwTbHlMark = (L) => { const hs = [...new Set(L.filter((m) => canOf(m).hl).map(drwHlNow))], h1 = hs.length === 1 ? hs[0] : null; $('drawTbHl').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(h1 != null && (b.dataset.v === '0' ? h1 === '' : b.dataset.v === h1)))); return { hs, h1 }; };
  function drwTbRender() {
    const tb = $('drawTb'); if (!tb) return; const L = drw ? drwSels().map(mvById).filter(Boolean) : [], on = !!drw && drwPlanOn() && L.length > 0 && drw.labels !== false && drwEditing(); // ((beta 7.14, View / Edit) in Edit only)
    if (!on) { if (!tb.hidden) { tb.hidden = true; drwTbPal(false); } if (drw) drw.tbX = false; tb.classList.remove('xopen'); $('drawWrap').classList.remove('tbtop'); return; } // ((beta 7.21, editing aids) More put away with it)
    const C = L.map(canOf), any = (f) => C.some((c) => !!c[f]), M = pmeta(drw.project), pl = plStyle();
    const vis = { 'lw-': any('lw'), 'lw+': any('lw'), 'h-': any('text'), 'h+': any('text'), bold: any('text'), italic: any('text'), color: any('color'), 'rot-': any('rotate'), 'rot+': any('rotate'), rot0: L.some((m) => canOf(m).rotate && drwRotOf(m, M) != null), 's-': any('scale'), 's+': any('scale'), status: L.some((m) => stOk(canOf(m).status)), callout: any('callout'), lead: any('lead'), point: L.length === 1 && any('point'), pointauto: L.length === 1 && any('point') && (() => { const v = (M.mvPin || {})[L[0].id] || {}; return isEN(v.to) || v.tip != null; })(), llform: L.every(llTakes), napta: any('ta'), hl: any('hl'), cloend: L.length === 1 && ((L[0].kind === 'closure' && isSnap(L[0])) || !!drwNapEnds(L[0])) }; // ((stage 37, item 143) a closure: Snap › Cable ends
    // ((beta 7.12, Drawing edit) Edit text: one item with texts (or a text note); the draw order: anything; Delete: notes only (the plan's own items are not deleted); Automatic: not for notes)
    const ord = !L.some((m) => m.kind === 'sheetgrid'); // ((beta 7.29, grid moved) the map sheets: not drawn in the plan's order
    Object.assign(vis, { copy: !!window.GeBox && drwCopyPlan(L.map((m) => m.id)).ids.length > 0, text: L.length === 1 && canText(L[0]), front: ord, forward: ord, backward: ord, back: ord, del: L.every((m) => !!delOf(m)), auto: !L.every(isNote) }); // ((beta 7.12) Delete: as the plan says for each)
    { const db = tb.querySelector('[data-a="del"]'), t = vis.del ? delSay(L) : 'Delete'; if (db.title !== t) { db.title = t; db.setAttribute('aria-label', t); } }
    const RP = L.map(drwRiserRec); vis.riserdet = RP.length > 0 && RP.every(Boolean); // ((stage 11, riser detail) riser poles only: where each one's detail goes)
    { const HM = M.mvHide || {}, sh = L.every((m) => HM[m.id]), hb = tb.querySelector('[data-a="hide"]'); vis.hide = L.every(canHide); // ((beta 7.20, Drawing) Hide, or Show on what is hidden (Show hidden)
      if (sh && vis.hide) vis.del = false; // (on what is hidden, Show in Delete's place, on the bar)
      if (vis.hide && hb.dataset.s !== (sh ? 'show' : 'hide')) { hb.dataset.s = sh ? 'show' : 'hide'; hb.querySelector('use').setAttribute('href', sh ? '#ce-eye' : '#ce-eyeoff'); hb.querySelector('span').textContent = sh ? 'Show' : 'Hide';
        const t = sh ? 'Show: on the plan, its DXF and PDF again' : 'Hide: left off the plan, its DXF and PDF; its record stays (Hidden in the row shows it again)'; hb.title = t; hb.setAttribute('aria-label', sh ? 'Show again' : 'Hide'); } }
    vis.riserkind = vis.riserdet && RP.every((p) => riserShow(p) !== 'none'); // ((beta 7.20, riser detail) its riser proposed or existing: a detail drawn)
    vis.scope = vis['h-'] || vis.color || vis.hl || vis['s-'] || vis.callout || vis.lead || vis['lw-'] || vis.napta;
    tb.querySelectorAll('[data-a]').forEach((b) => { const a = b.dataset.a; if (a in vis) b.hidden = !vis[a]; });
    const press = (a, on2) => tb.querySelectorAll(`[data-a="${a}"]`).forEach((b) => b.setAttribute('aria-pressed', String(!!on2))), seg = (a, v) => tb.querySelectorAll(`[data-a="${a}"] button`).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v)));
    const T = L.filter((m) => canOf(m).text), LD = L.filter((m) => canOf(m).lead); press('bold', T.length && T.every(drwBoldNow)); press('italic', T.length && T.every(drwItalNow)); press('lead', LD.length && LD.every(drwLeadNow)); press('point', drwAimOn()); { const b = tb.querySelector('[data-a="lead"]'), ar = LD.length > 0 && LD.every((m) => m.ptr ? m.ptr.arw || m.ptr.hand || isEN(((M.mvPin || {})[m.id] || {}).to) : m.kind === 'cable'), w = ar ? 'Show arrow' : 'Line'; if (b.lastElementChild.textContent !== w) { b.lastElementChild.textContent = w; b.title = ar ? 'Its arrow to what it names: shown or hidden' : 'Line to its pole: on or off'; b.setAttribute('aria-label', ar ? 'Show its arrow' : 'Line to its pole'); } } press('more', drw.tbMore); press('cloend', drwCloEndOn());
    const cs = [...new Set(L.filter((m) => canOf(m).color).map((m) => +drwStyNow(m).color || 0))], sw = $('drawTbSw'), c1 = cs.length === 1 ? cs[0] : -1; // ((beta 7.12) a note's own colour)
    sw.style.background = c1 > 0 ? drwAciCss(c1) : 'conic-gradient(#e03131, #f59f00, #2f9e44, #1098ad, #1c7ed6, #ae3ec9, #e03131)'; sw.classList.toggle('mix', c1 <= 0);
    tb.querySelector('[data-a="color"]').title = `Colour: ${c1 > 0 ? TB_COLS.find((x) => x[0] === c1)[1].toLowerCase() : c1 === 0 ? 'as the plan' : 'mixed'}`;
    $('drawTbPal').querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.v === c1)));
    { const { hs, h1 } = drwTbHlMark(L), hb = tb.querySelector('[data-a="hl"]'); // ((beta 7.30, text highlight) its colour on the marker; Off: an empty box
      hb.style.setProperty('--hlc', h1 || (h1 == null && hs.length ? 'var(--muted)' : 'transparent')); const t = `Highlight: ${h1 == null ? 'mixed' : hlName(h1)} (a fill behind the text; the text keeps its colour)`; if (hb.title !== t) hb.title = t; }
    const st = [...new Set(L.map((m) => canOf(m).status).filter(stOk).map(drwStatusNow))]; seg('status', st.length === 1 ? st[0] : '');
    const co = [...new Set(L.filter((m) => canOf(m).callout).map((m) => styOf(m, M.mvStyle, M.mvKind).callout || pl.clo.style))]; seg('callout', co.length === 1 ? co[0] : '');
    { const lf = vis.llform ? [...new Set(L.map((m) => drwLlNow(m, M)))] : []; seg('llform', lf.length === 1 ? lf[0] : ''); }
    { const ta = vis.napta ? [...new Set(L.filter((m) => canOf(m).ta).map((m) => drwNapTaNow(m, M)))] : []; seg('napta', ta.length === 1 ? ta[0] : ''); } // ((stage 40, item 157) a NAP box label: along, level, or neither (turned by hand) // ((beta 7.23, fixes) its lat / long's format now)
    { const rs = vis.riserdet ? [...new Set(RP.map((p) => riserShow(p)))] : []; seg('riserdet', rs.length === 1 ? rs[0] : ''); } // ((stage 11, riser detail) as its record has it, else its default)
    { const rk = vis.riserkind ? [...new Set(RP.map((p) => riserKindOf(p.riserDet, p.status)))] : []; seg('riserkind', rk.length === 1 ? rk[0] : ''); } // ((beta 7.20, riser detail)) ((beta 7.22, entrance post) a post's built-in conduits: as the post, unless set)
    seg('scope', drw.tbAll ? 'kind' : 'one');
    const ab = tb.querySelector('[data-a="auto"]'); ab.disabled = !L.some((m) => drwHandOf(m, M)) && !(drw.tbAll && L.some((m) => (M.mvKind || {})[m.kind]));
    drwTbName(L); tb.hidden = false; drwTbArrange(L, vis); drwTbPlace(); // ((beta 7.21, editing aids) named in plain words; its main tools on the bar, the rest under More)
  }
  /* (beta 7.21, editing aids) The owner: "make it more dynamic and intuitive editing like a professional way.. helping non technical people understand it even better"
     (beta 7.20's bar: up to 20 buttons in one row). The bar names what is selected in plain words ("Pole CC-9003 · its details", "Cable label · PROPOSED 12C …",
     "Riser detail · pole CC-9009", "Your text"), then its main tools, chosen by its kind, most used first (TB_ORDER: Edit text, its one size (a symbol's Size, else
     Text size, else a line's weight), Colour, Turn, Hide, Delete; on what is hidden Show first), as many as fit the bar (a computer: 6), a pair (Text − / Text +) as one
     tool with one caption; More ▾ holds the rest in plain-worded groups (index.html #drawTbMore: Apply to, Text, Size and line, Colour, Turn, Label, Draw order,
     Existing or proposed, Riser detail, Riser, Hide or delete, Automatic, Select), Done ends it. Each tool is the same button as before (its data-a, its state, what
     it does), moved between the bar and its group of More; the right-click menu lists them in the bar's order, then More's groups. */
  const TB_MAIN = { text: ['text'], hsz: ['h-', 'h+'], ssz: ['s-', 's+'], lw: ['lw-', 'lw+'], color: ['color'], hl: ['hl'], turn: ['rot+', 'rot-'], hide: ['hide'], del: ['del'] }; // ((beta 7.30) Highlight beside Colour
  const TB_PAIR = { hsz: 'Text size', ssz: 'Size', lw: 'Line', turn: 'Turn' };
  let tbHome = null; // (each tool's place in its group of More: its box and its order there)
  /** The tools the bar shows for what is selected (vis: the tools it can take), most used first; at most n of them (one size: a text's when all of it is text, else a
   *  symbol's, else a line's weight). */
  function drwTbMainOf(L, vis, n) {
    const HM = pmeta(drw.project).mvHide || {}, sh = vis.hide && L.every((m) => HM[m.id]), own = L.every(isNote); // (a text of your own: its text's size, and Delete before Hide)
    const sz = vis['h-'] && L.every((m) => (isNote(m) ? canText(m) : !canOf(m).scale)) ? 'hsz' : vis['s-'] ? 'ssz' : vis['h-'] ? 'hsz' : vis['lw-'] ? 'lw' : null;
    const lw2 = sz !== 'lw' && vis['lw-'] && L.every((m) => m.kind === 'nap') ? 'lw' : null; // ((stage 40, item 157) a NAP box: its Line on the bar too, beside its Size
    return (sh ? ['hide', 'text', sz, lw2, 'color', 'hl', 'turn', 'del'] : own ? ['text', sz, 'color', 'hl', 'turn', 'del', 'hide'] : ['text', sz, lw2, 'color', 'hl', 'turn', 'hide', 'del']).filter((k) => k && TB_MAIN[k].every((a) => vis[a])).slice(0, n);
  }
  /** Each tool to the bar (K: the keys of TB_MAIN shown there, in order) or back to its group of More; a pair in its box with its one caption. */
  function drwTbPut(K) {
    const tb = $('drawTb'), main = $('drawTbMain'), el = (a) => tb.querySelector(`[data-a="${a}"]`);
    if (!tbHome) { tbHome = new Map(); tb.querySelectorAll('#drawTbMore .drwtbgb').forEach((box) => [...box.children].forEach((c, k) => tbHome.set(c, { box, k }))); }
    const want = []; for (const k of K) { const B = TB_MAIN[k].map(el); if (B.length === 1) want.push(B[0]); else { let p = main.querySelector(`.drwtbpair[data-k="${k}"]`); if (!p) { p = document.createElement('span'); p.className = 'drwtbpair'; p.dataset.k = k; const i = document.createElement('i'); i.setAttribute('aria-hidden', 'true'); i.textContent = TB_PAIR[k]; p.appendChild(i); } B.forEach((b) => { if (b.parentElement !== p) p.insertBefore(b, p.querySelector('i')); }); want.push(p); } }
    for (const c of [...main.children]) if (!want.includes(c)) { if (c.classList.contains('drwtbpair')) { [...c.querySelectorAll('[data-a]')].forEach((b) => drwTbHome(b)); c.remove(); } else drwTbHome(c); }
    want.forEach((c, k) => { if (main.children[k] !== c) main.insertBefore(c, main.children[k] || null); });
  }
  /** A tool back in its group of More, in its place there. */
  function drwTbHome(b) { const H = tbHome && tbHome.get(b); if (!H || b.parentElement === H.box) return; const after = [...H.box.children].find((c) => (tbHome.get(c) || { k: -1 }).k > H.k); H.box.insertBefore(b, after || null); }
  /** The bar arranged for what is selected: its main tools (as many as fit on one line), More shown while it holds a tool, its groups with nothing to offer put away. */
  function drwTbArrange(L, vis) {
    const tb = $('drawTb'), xb = tb.querySelector('[data-a="xtra"]'), dn = tb.querySelector('[data-a="done"]'), main = $('drawTbMain');
    const more = () => { $('drawTbMore').querySelectorAll('.drwtbg').forEach((g) => { g.hidden = ![...g.querySelectorAll('.drwtbgb > [data-a]')].some((b) => !b.hidden); }); xb.hidden = !$('drawTbMore').querySelector('.drwtbgb > [data-a]:not([hidden])'); };
    const one = () => { const T = [main, xb.hidden ? null : xb, dn].filter(Boolean).map((e) => e.getBoundingClientRect()); return Math.max(...T.map((r) => r.top)) - Math.min(...T.map((r) => r.top)) < 8 && Math.max(...T.map((r) => r.right)) <= tb.getBoundingClientRect().right + 1; };
    let K = drwTbMainOf(L, vis, 7); drwTbPut(K); more(); // ((beta 7.30) Highlight too: as many as fit
    { const cap = main.querySelector('.drwtbpair[data-k="ssz"] > i'); if (cap) cap.textContent = L.length && L.every((m) => m.kind === 'towerarrow') ? 'Width' : TB_PAIR.ssz; } // ((beta 7.25, tower arrow) its Size: its width
    { const cap = main.querySelector('.drwtbpair[data-k="lw"] > i'); if (cap) cap.textContent = L.length && L.every((m) => m.kind === 'refline' || m.kind === 'refarea') ? 'Width' : TB_PAIR.lw; } // ((beta 7.26, grid and reference items) a reference line's or area's weight: its width
    while (K.length && !one()) { K = drwWide() < 700 && K.includes('hl') && K.includes('turn') ? K.filter((k) => k !== 'hl') : K.slice(0, -1); drwTbPut(K); more(); } // (what does not fit waits under More, the least used first; (beta 7.80, interface fix 7) the words are 12 px on a phone: Highlight goes before Turn)
    if (xb.hidden) drw.tbX = false; tb.classList.toggle('xopen', !!drw.tbX); xb.setAttribute('aria-expanded', String(!!drw.tbX)); xb.setAttribute('aria-pressed', String(!!drw.tbX));
    tb.dataset.main = K.join(' '); // (for a check: the bar's tools)
  }
  /** What is selected, named in plain words: [what it is, of what] ("Pole CC-9003", "its details"; "Cable label", its words; "Riser detail", "pole CC-9009"). */
  function drwPlainName(m) {
    if (isNote(m)) { const n = noteNow(m); return n && n.kind === 'photo' ? ['Your photo', 'added on the plan'] : ['Your text', ((n && n.lines) || []).map((x) => String(x == null ? '' : x)).find((x) => x.trim()) || '']; }
    const pid = pidOf(m), q = pid != null ? drwEdById(pid) : null, id = q ? q.p.poleId || elemOf(q.p) : '', pt = q ? (q.el === 'Pole' ? `Pole ${id}` : `${q.el || elemOf(q.p)} ${id}`.trim()) : '', low = pt.replace(/^Pole /, 'pole ');
    const T0 = (pmeta(drw.project).mvText || {})[m.id] || m.text, t1 = Array.isArray(T0) ? String(T0.map((x) => String(x == null ? '' : x)).find((x) => x.trim()) || '').trim() : '';
    const ends = (L) => (Array.isArray(L) ? L.map((x) => { const r = drwEdById(String(x)); return r ? r.p.poleId || elemOf(r.p) : String(x); }).join(' – ') : '');
    switch (m.kind) {
      case 'pole': case 'site': return [pt || (m.kind === 'site' ? 'Site' : 'Pole'), ''];
      case 'number': return [pt || 'Pole number', pt ? 'its number' : m.seq || ''];
      case 'details': return [pt || 'Pole details', pt ? 'its details' : ''];
      case 'photo': return [pt || 'Photo', pt ? 'its photo' : ''];
      case 'sitedetails': return [pt || 'Site', 'its details'];
      case 'sitename': return [pt || 'Site', 'its name'];
      case 'cable': return ['Cable label', t1 || m.name || ''];
      case 'span': return ['Span length', [t1, ends(m.span)].filter(Boolean).join(' · ')];
      case 'cablename': return ['Cable name', t1 || m.name || ''];
      case 'cableline': return ['Cable', ends(String(m.id).replace(/^cableline:/, '').split('|'))];
      case 'landmark': return ['Landmark', m.name || t1];
      case 'road': return ['Street name', m.name || t1];
      case 'riserlbl': return ['Riser detail label', [low, ((RISER_LBLS.find(([k]) => k === String(m.id).split(':').pop()) || [])[1] || '').toLowerCase()].filter(Boolean).join(' · ')];
      // ((beta 7.22, parts) an element's parts: "Handhole HH-0003 · its ID", "… · its lat / long", "Closure CL-01 · its bubble", a guy's code, an arm's name, a landmark's name)
      case 'idtext': return [pt || 'ID', q && JN[q.el] ? 'its name' : q && q.el === 'Pole' ? 'its NAP\'s ID' : 'its ID'];
      case 'naptext': return [pt || 'NAP', 'its NAP box\'s label']; // ((stage 40, item 157))
      case 'latlong': return [pt || 'Lat / long', 'its lat / long'];
      case 'bubble': return [pt || 'Closure', q && q.el === 'Pole' ? 'its closure\'s bubble' : 'its bubble'];
      case 'guytext': return [pt || 'Guy', 'its guy\'s code'];
      case 'armtext': return [pt || 'Arm', 'its arm\'s name'];
      case 'lmname': return ['Landmark', [String(m.id).replace(/^lmtx:/, '').replace(/@[-\d.,]+$/, ''), 'its name'].filter(Boolean).join(' · ')];
      case 'towerarrow': return [pt || 'Site', m.arrow && m.arrow.line ? 'its line to its point' : 'its arrow']; // ((beta 7.25, tower arrow) "Site DEMO-TWR · its arrow")
      case 'gridname': return ['Grid name', m.name || t1]; // ((beta 7.26, grid and reference items) "Grid name · B-2", "Reference area · DEMO SERVING AREA", "Reference · … · its name")
      case 'refpin': return ['Reference pin', m.name || '']; case 'refline': return ['Reference line', m.name || '']; case 'refarea': return ['Reference area', m.name || ''];
      case 'refname': return ['Reference', [m.name || t1, 'its name'].filter(Boolean).join(' · ')];
      case 'sheetgrid': return ['Map sheets', 'their grid']; // ((beta 7.29, grid moved))
      default: { const nm = (MV_NOUN[m.kind] || [m.kind || 'item'])[0]; return [nm.charAt(0).toUpperCase() + nm.slice(1), low || m.name || t1]; }
    }
  }
  /** The bar's name of what is selected (several: how many and of what). */
  function drwTbName(L) {
    const N = $('drawTbN'); if (!N) return; let t = '', u = '';
    if (L.length === 1) [t, u] = drwPlainName(L[0]);
    else { const C = new Map(); for (const m of L) { const k = isNote(m) ? (canText(m) ? 'note' : 'notephoto') : m.kind; C.set(k, (C.get(k) || 0) + 1); } t = `${L.length} selected`; u = `${[...C].slice(0, 3).map(([k, n]) => `${n} ${(MV_NOUN[k] || ['item', 'items'])[n === 1 ? 0 : 1]}`).join(', ')}${C.size > 3 ? '…' : ''}`; }
    const b = N.querySelector('b'), sm = N.querySelector('small'), all = u ? `${t} · ${u}` : t; if (b.textContent !== t) b.textContent = t; if (sm.textContent !== u) sm.textContent = u; if (N.title !== all) N.title = all;
  }
  window.addEventListener('resize', () => { if (drw && !$('drawTb').hidden) drwTbRender(); }); // (a phone turned: the bar's tools as many as fit now)
  /** Where the toolbar goes: at the top of the plan, at its bottom (above the information line, clear of the round tools) while the selection is under it.
   *  ((beta 7.21, editing aids) a phone: at the bottom by the thumb, at the top while the selection is under it; it does not jump while something is dragged; More
   *  opens toward the middle of the plan, as tall as the room there.) */
  function drwTbPlace() {
    const tb = $('drawTb'); if (!tb || tb.hidden || !drw || !drw.view) return; const wr = $('drawWrap').getBoundingClientRect(), cr = $('drawCanvas').getBoundingClientRect(), d = window.devicePixelRatio || 1, sc = drw.view.sc;
    let y0 = Infinity, y1 = -Infinity; for (const id of drwSels()) { const m = mvById(id), i = mvIx(id); if (!m) continue; const B = drwMvBox(m, i), a = B[4] * Math.PI / 180, ey = (Math.abs(Math.sin(a)) * B[2] + Math.abs(Math.cos(a)) * B[3]) / 2, [, py] = drwPx([B[0], B[1]]), c = cr.top - wr.top + py / d; y0 = Math.min(y0, c - ey * sc / d - 6); y1 = Math.max(y1, c + ey * sc / d + 6); }
    const place = (at) => { if (tb.classList.contains('bot') !== (at === 'bot')) tb.classList.toggle('bot', at === 'bot'); const h = tb.offsetHeight, info = $('drawCard'), ih = info.hidden ? 0 : info.offsetHeight + 8, top = 14, bot = Math.max(top, wr.height - h - 12 - ih); return { at, y: at === 'bot' ? bot : top, h }; }; // (top 14 px: its ✕ badge on its corner, inside the plan)
    const pref = drwWide() < 700 ? 'bot' : 'top', held = !!(drw.mvDrag || drw.hDrag || drw.phDrag); // ((beta 7.21, editing aids) a phone: by the thumb)
    let at = held && drw.tbAt ? drw.tbAt : pref, p = place(at); const over = (q) => y1 > q.y && y0 < q.y + q.h;
    if (!held && over(p)) { const q = place(at === 'top' ? 'bot' : 'top'); if (!over(q)) p = q; else p = place(at); }
    drw.tbAt = p.at; const T = `${Math.round(p.y)}px`, Hh = `${Math.round(p.y + p.h)}px`, wr2 = $('drawWrap'); if (tb.style.top !== T) tb.style.top = T; // (written only when it changes: drawn at every move of a pan)
    if (wr2.classList.contains('tbtop') !== (p.at === 'top')) wr2.classList.toggle('tbtop', p.at === 'top'); if (wr2.style.getPropertyValue('--tbh') !== Hh) wr2.style.setProperty('--tbh', Hh); // (the chips at the upper right below it)
    { const mh = `${Math.max(120, Math.round(p.at === 'top' ? wr.height - p.y - p.h - 18 : p.y - 18))}px`; if (tb.style.getPropertyValue('--tbmh') !== mh) tb.style.setProperty('--tbmh', mh); } // ((beta 7.21) More as tall as the room toward the middle)
  }

  /** The colour palette (the plan's colours as the PDF prints them; As the plan: its own), opened under the toolbar (above it at the bottom). */
  function drwTbPal(open) {
    const P = $('drawTbPal'), b = $('drawTb').querySelector('[data-a="color"]'); if (!P) return; drwTbHl(false, true); // ((beta 7.30) one palette open at a time
    if (open && !P.childElementCount) TB_COLS.forEach(([c, nm]) => { const s = document.createElement('button'); s.type = 'button'; s.dataset.v = String(c); s.title = nm; s.setAttribute('aria-label', nm); if (c) s.style.background = drwAciCss(c); else s.classList.add('asplan'); P.appendChild(s); });
    P.hidden = !open; if (b) b.setAttribute('aria-expanded', String(!!open));
  }
  /** (beta 7.30, text highlight) Highlight's palette, where Colour's opens: Off, yellow first, the light colours, white, any colour (the browser's picker); under
   *  them how it goes with Colour. only: this one put away, Colour's left as it is. */
  function drwTbHl(open, only) {
    const P = $('drawTbHl'), b = $('drawTb').querySelector('[data-a="hl"]'); if (!P) return; if (open && !only) drwTbPal(false);
    if (open && !P.childElementCount) {
      const sw = (v, nm, cls) => { const s = document.createElement('button'); s.type = 'button'; s.dataset.v = v; s.title = nm; s.setAttribute('aria-label', `Highlight: ${nm.toLowerCase()}`); if (cls) s.className = cls; else s.style.background = v; P.appendChild(s); };
      sw('0', 'Off', 'hloff'); TB_HLS.forEach(([h, nm]) => sw(h, nm));
      const lb = document.createElement('label'), inp = document.createElement('input'); lb.className = 'hlpick'; lb.title = 'Another colour'; inp.type = 'color'; inp.value = '#ffff00'; inp.setAttribute('aria-label', 'Highlight: another colour');
      inp.addEventListener('change', () => drwTbAct('hlpal', inp.value)); lb.appendChild(inp); P.appendChild(lb);
      const say = document.createElement('small'); say.textContent = 'A fill behind the text, over what is under it. The text keeps its own colour (Colour).'; P.appendChild(say);
    }
    if (open) drwTbHlMark(drwSels().map(mvById).filter(Boolean)); P.hidden = !open; if (b) b.setAttribute('aria-expanded', String(!!open));
  }
  /** A tool of the toolbar used (a: its data-a; v: a choice's data-v). */
  function drwTbAct(a, v) {
    const L = drw ? drwSels().map(mvById).filter(Boolean) : []; if (!L.length) return;
    drwNudgeEnd(); // ((beta 7.21, editing aids) the arrow keys' nudge kept first, its own Undo step)
    if (a === 'done') { drwSelClear(); return; }
    if (a === 'xtra') { drw.tbX = !drw.tbX; drwTbPal(false); drwTbRender(); return; } // ((beta 7.12, Drawing edit) a phone: the tools used less, shown or put away; (beta 7.21, editing aids) More, everywhere)
    if (drw.tbX && a !== 'scope') { drw.tbX = false; drwTbRender(); } // ((beta 7.21, editing aids) More put away to show what the tool did, as a menu (This one / All like it: it stays, the bar's tools next))
    if (a === 'more') { drw.tbMore = !drw.tbMore; drwSelSay(); drwTbRender(); return; }
    if (a === 'point') { drwAim(drwAimOn() ? null : L[0].id); return; } if (a === 'pointauto') { drw.aim = null; drwTipSet(L[0], null); drwTbRender(); return; } // ((beta 7.86) where a label's arrow points
    if (a === 'text') { drwTxtEdit(L[0]); return; }
    if (a === 'cloend') { S.drwCloEnd = !drwCloEndOn(); persist(); drwTbRender(); toast(drwCloEndOn() ? 'Snap to cable ends: on (a closure or a NAP box dragged near where cables meet at its pole snaps onto it: cable ends meeting, a cable\'s end on a cable, a cable\'s end)' : 'Snap to cable ends: off (a closure slides along its cable only; a NAP box goes where it is let go)', 3500); LOG.info('draw.cloend', { on: drwCloEndOn() }); return; } // ((stage 37, item 143) this phone's or computer's choice
    if (a === 'copy') { drwCopyGo(L); return; } // ((stage 32) Copy: base point, then the copies follow the pointer (a computer); beside it, selected (a finger)
    if (a === 'del') { drwDelete(L); return; } // ((beta 7.12) each as the plan says: a note, a field of its record, the point, from the plan only)
    if (a === 'hide') { const HM = pmeta(drw.project).mvHide || {}; drwHideSet(L, !L.every((m) => HM[m.id])); return; } // ((beta 7.20, Drawing) Hide, or Show what is hidden
    if (a === 'front' || a === 'forward' || a === 'backward' || a === 'back') { drwOrderSet(L, a); return; }
    if (a === 'scope') { drw.tbAll = v === 'kind'; drwSelSay(); drwTbRender(); return; }
    if (a === 'color') { drwTbPal($('drawTbPal').hidden); return; }
    if (a === 'pal') { drwTbPal(false); drwStyleSet(L, 'color', v); return; }
    if (a === 'hl') { drwTbHl($('drawTbHl').hidden); return; } // ((beta 7.30, text highlight) its palette
    if (a === 'hlpal') { drwTbHl(false); drwStyleSet(L, 'hlpal', v); return; }
    if (a === 'auto') { drwMvAuto(null, L.map((m) => m.id), !!drw.tbAll); return; }
    if (a === 'status') { drwStatusSet(L, v === 'existing' ? 'existing' : 'proposed'); return; }
    if (a === 'riserdet') { drwRiserSet(L, v); return; } // ((stage 11, riser detail))
    if (a === 'napta') { drwNapTaSet(L, v); return; } // ((stage 40, item 157) a NAP box's label: Along the box or Level
    if (a === 'llform') { drwStyleSet(L.filter(llTakes), a, v); return; } // ((beta 7.23, fixes) a pole's details or a point's lat / long only)
    if (a === 'riserkind') { drwRiserSet(L, v, 'kind'); return; } // ((beta 7.20, riser detail))
    if (a === 'rot-' || a === 'rot+') { const dd = a === 'rot+' ? 15 : -15; drwRotSet(L, (m) => drwAngNow(m) + dd, `turned ${dd > 0 ? '+' : ''}${dd}°`); return; }
    if (a === 'rot0') { drwRotSet(L, () => null, 'turned back'); return; }
    if (TB_NEED[a]) drwStyleSet(L, a, v);
  }
  $('drawTb').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || !drw || b.disabled) return; const g = b.closest('[data-a]'); if (!g) return; e.preventDefault(); drwTbAct(g.dataset.a, b.dataset.v); });
  /* (beta 7.13, Drawing fixes) The owner (after beta 7.12): "allow right click to open options tool for that element". On a computer, a right-click on the plan
     selects what is under the pointer (what a tap there selects; on an item already selected: the selection as it is) and opens its tools as a menu at the
     pointer: the toolbar's tools it can take (as drwTbRender shows them), each with the toolbar's icon and words, doing what its button does (drwTbAct: one
     Undo step); on the empty plan: Add text here (a text of yours there, as the row's Text). Kept inside the window; Esc, a click elsewhere or a choice closes it. The
     browser's own menu does not open over the plan (it still does elsewhere in the app); a phone: as before (a long press is not taken). */
  const CTX_SKIP = new Set(['done', 'more', 'xtra', 'scope', 'pal', 'hlpal']); // (the toolbar's own: Done, Several, More, This one / All like it, its palette)
  /** The right-click menu put away: true when it was open. */
  function drwCtxClose() { const M = $('drawCtx'); if (!M || M.hidden) return false; M.hidden = true; M.textContent = ''; return true; }
  /* (beta 7.76.1; the owner's photos 1 and 3: "can you add go to splicing when right clicked?", "allow the user to change the offset if right clicked or plan style") An ODN project's right-click menu, in View
     and in Edit: on a NAP, an LCP, a closure, their labels, a pole or a site with one, or a cable: Go to splicing (the splicing details at that place; their back comes to the Drawing again);
     on a cable: Space between cables, its choices under it (the project's own: Plan style has it too; one step of Undo). CORE and ACCESS: as before. */
  const CTX_BOX = new Set(['nap', 'idtext', 'closure', 'closurelabel', 'naptext', 'bubble', 'pole', 'site', 'details', 'number']), CTX_CAB = new Set(['cable', 'cablename', 'cableline']);
  /** A record's NAP (n 2: its second box) as the splicing page is asked for it: 'nap:<its box>'; '' without a NAP. */
  const drwNapKey = (id, n) => { const p = points.find((x) => String(x.id) === String(id)), B = p ? ODN.boxes({ records: [{ ...p, id: String(p.id), element: elemOf(p) }] }, {}).filter((x) => !x.lcp) : [], z = (n === 2 ? B.find((x) => x.slot === 2) : null) || B[0]; return z ? `nap:${z.key}` : ''; };
  function drwCtxOdn(L, M) {
    if (!drw || isAcc(drw.project) || L.length !== 1) return; const odn = isOdn(drw.project), m = L[0], cab = CTX_CAB.has(m.kind), pid = pidOf(m) || (/^(nap|idt|clo|clolbl|pole|site|lbl|num|nat|bub):/.test(m.id) ? m.id.split(':')[1] : ''), it = pid ? drwEdById(pid) : null;
    const add = (P, a, t, tip, ico, go, role) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', role || 'menuitem'); b.dataset.a = a; b.title = tip; if (ico) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); s.setAttribute('class', 'dpi'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', ico); s.appendChild(u); b.appendChild(s); } const c = document.createElement('span'); c.textContent = t; b.appendChild(c); b.addEventListener('click', () => go(b)); P.appendChild(b); return b; };
    let focus = ''; if (cab) { const r = /^cab(?:name)?:R(?:UN )?(\d+)\|/.exec(m.id), on = r ? [+r[1]] : drwRunsAt(m.kind === 'cableline' ? m.id.slice(10) : ''), f = on.length ? drwRunOf(on[0]) : null; if (f && f.path && f.path.length > 1) focus = `cab:${fidOf(f)}`; } else if (it && CTX_BOX.has(m.kind) && splHooks.pin && splHooks.pin(it)) { focus = String(it.on && it.el !== 'Site' ? it.on.p.id : it.p.id); const z = /^(?:nap|idt):[^:]+(:2)?$/.exec(m.id); if (z && odn) focus = drwNapKey(focus, z[1] ? 2 : 0) || focus; else if (/^clo/.test(m.kind) && odn) focus = `clo:${focus}`; /* (beta 7.82) a closure: itself, not the NAP on its pole */ } /* (beta 7.77, the owner: "it did not show the exact NAP") a NAP's own block or ID: that NAP */
    if (!focus && !cab) return; if (M.childElementCount) M.appendChild(document.createElement('hr'));
    if (focus && splHooks.can && splHooks.can()) add(M, 'gospl', 'Go to splicing', `The splicing details ${cab ? 'of this cable' : 'here'}`, '#i-splice', () => { const proj = drw.project; drwCtxClose(); splHooks.open(proj, { focus }); });
    { const one = /^(nap|cab):/.test(focus), p = one ? null : points.find((x) => String(x.id) === String(focus)), B = p ? nbOf(p).filter((x) => !x.ex) : [], say = (q, id) => { const x = lkItem(q); add(M, x.a, x.a === 'lk' && id ? `Highlight ${id}\u2019s link` : x.t, x.tip, x.ico, () => { drwCtxClose(); guard(x.go, 'Not shown'); }); };
      if (B.length > 1) B.forEach((z) => say(z.lcp ? { lcp: z.key } : { nap: z.key }, z.id || (z.lcp ? 'the LCP' : 'the NAP'))); else { const q = lkOfFocus(focus); if (q) say(q); } /* (a pole with an LCP and its NAP: each by its name) */ const n1 = B.find((x) => !x.lcp), z = /^nap:(.+)$/.exec(focus) || (n1 ? [0, n1.key] : null); if (z) opmItem(z[1]).forEach((x) => add(M, x.a, x.t, x.tip, x.ico, () => { drwCtxClose(); x.go(); })); if (z && abOn()) { const had = arList().some((a) => a.k === 'nap' && a.nap === z[1]); add(M, 'bound', had ? 'Change its boundary' : 'Draw its boundary', 'The area this NAP covers: tap its corners', '#i-odnarea', () => { drwCtxClose(); guard(() => arForNap(z[1], 'drawing'), 'Not drawn'); }); }
      { const k = z ? z[1] : (/^lcp:(.+)$/.exec(focus) || [])[1] || (B.length ? B[0].key : ''); if (k) ordItem(k).forEach((x) => add(M, x.a, x.t, x.tip, x.ico, () => { drwCtxClose(); guard(x.go, 'Not opened'); })); } } // (beta 7.77)
    if (cab && (odn || ODN.lookOf(pmeta(drw.project)).sd)) { const b = add(M, 'cabgap', 'Space between cables', 'How far apart cables on the same street are drawn', '#i-route', () => { const was = M.querySelector('.sub'); if (was) { was.remove(); b.setAttribute('aria-expanded', 'false'); return; }
      const now = cabGapNow(pmeta(drw.project)), D = document.createElement('div'); D.className = 'sub'; D.setAttribute('role', 'group'); D.setAttribute('aria-label', 'Space between cables'); ODN.CABLE_GAPS.forEach(([v, t]) => { const x = add(D, 'cabgapto', t, `${t}${v === 1 ? ' (as it comes)' : ''}`, '', () => drwGapSet(v), 'menuitemradio'); x.dataset.v = String(v); x.setAttribute('aria-checked', String(v === now)); });
      b.after(D); b.setAttribute('aria-expanded', 'true'); drwCtxPlace(+M.dataset.x || 0, +M.dataset.y || 0); (D.querySelector('[aria-checked="true"]') || D.querySelector('button')).focus({ preventScroll: true }); }); b.setAttribute('aria-haspopup', 'true'); b.setAttribute('aria-expanded', 'false'); }
  }
  /** The RUNs that go along a span (its key "a|b"), the first one first. */
  const drwRunsAt = (key) => { const [a, b] = String(key || '').split('|'); return drw && drw.R && drw.R.fib ? drw.R.fib.list.filter((f) => f.path && f.path.some((p, i) => i && ((f.path[i - 1] === a && p === b) || (f.path[i - 1] === b && p === a)))).map((f) => f.n) : []; };
  /** The space between the cables changed on the Drawing (in View: Edit on first, as any change to the plan): one step of Undo, the plan drawn again. */
  function drwGapSet(v) {
    drwCtxClose(); if (!drw) return; const now = cabGapNow(pmeta(drw.project)); if (now === v) return; if (!drwEditing()) { drwModeSet('edit', 'menu'); if (!drwEditing()) return; }
    drwUndoPush('space between cables', null, { og: now }); cabGapPut(v); LOG.info('draw.cable.gap', { v }); drwRecsShow();
  }
  /** The menu opened at (x, y) (page pixels): the toolbar's tools for what is selected; at: the empty plan there ({ clientX, clientY }): Add text here. False: nothing to offer. */
  function drwCtxOpen(x, y, at) {
    const M = $('drawCtx'), tb = $('drawTb'); if (!M || !drw) return false; M.textContent = '';
    const cap = (el) => ((el.querySelector('span:last-child') || el).textContent || '').trim();
    const item = (o) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', o.role || 'menuitem'); b.dataset.a = o.a; if (o.v != null) b.dataset.v = o.v; if (o.checked != null) b.setAttribute('aria-checked', String(!!o.checked));
      if (o.title) b.title = o.title; if (o.label) b.setAttribute('aria-label', o.label); if (o.disabled) b.disabled = true; if (o.ico) { const i = o.ico.cloneNode(true); i.removeAttribute('id'); b.appendChild(i); }
      const t = document.createElement('span'); t.textContent = o.cap; b.appendChild(t); b.addEventListener('click', () => o.go(b)); M.appendChild(b); return b; };
    const hr = () => { if (M.lastElementChild && M.lastElementChild.tagName !== 'HR') M.appendChild(document.createElement('hr')); };
    if (!at) {
      if (tb.hidden) return false;
      const secs = [[...$('drawTbMain').querySelectorAll('[data-a]')], ...[...$('drawTbMore').querySelectorAll('.drwtbg')].map((g) => [...g.querySelectorAll('.drwtbgb > [data-a]')])]; // ((beta 7.21, editing aids) the bar's tools, then each group of More, a line between)
      for (const sec of secs) { hr(); for (const el of sec) {
        const a = el.dataset.a; if (!a || CTX_SKIP.has(a) || el.hidden) continue;
        if (el.classList.contains('drwtbseg')) { el.querySelectorAll('button').forEach((b) => item({ a, v: b.dataset.v, role: 'menuitemradio', checked: b.getAttribute('aria-pressed') === 'true', title: b.title, ico: b.querySelector('svg.dpi'), cap: cap(b), go: () => drwCtxDo(a, b.dataset.v) })); continue; } // (Existing / Proposed, Arrow / Bubble)
        if (a === 'color') { const b = item({ a, title: el.title, label: el.getAttribute('aria-label'), ico: $('drawTbSw'), cap: cap(el), go: (bb) => drwCtxPal(bb) }); b.setAttribute('aria-haspopup', 'true'); b.setAttribute('aria-expanded', 'false'); continue; } // (its colours under it)
        if (a === 'hl') { const b = item({ a, title: el.title, label: el.getAttribute('aria-label'), ico: el.querySelector('svg.dpi'), cap: cap(el), go: (bb) => drwCtxHl(bb) }); b.style.setProperty('--hlc', el.style.getPropertyValue('--hlc')); b.setAttribute('aria-haspopup', 'true'); b.setAttribute('aria-expanded', 'false'); continue; } // ((beta 7.30) its colours under it
        const pr = el.getAttribute('aria-pressed'); item({ a, title: el.title, label: el.getAttribute('aria-label'), ico: el.querySelector('svg.dpi'), cap: cap(el), disabled: el.disabled, role: pr != null ? 'menuitemcheckbox' : 'menuitem', checked: pr != null ? pr === 'true' : null, go: () => drwCtxDo(a) });
      } }
    } else { const t = $('drawIcons').querySelector('[data-a="addtext"]'); item({ a: 'addtext', title: 'Add text here: type it, it goes where you clicked', label: 'Add text here', ico: t.querySelector('svg.dpi'), cap: 'Add text here', go: () => { drwCtxClose(); if (drw.add) drwAddEnd(); drwAddStart({ kind: 'text' }); if (drw.add) drwAddAt(at); } }); }
    while (M.lastElementChild && M.lastElementChild.tagName === 'HR') M.lastElementChild.remove(); if (!at) drwCtxOdn(drwSels().map(mvById).filter(Boolean), M); else arDrwAdd(M, x, y, at);
    if (!M.childElementCount) return false;
    M.hidden = false; drwCtxPlace(x, y); M.dataset.x = String(x); M.dataset.y = String(y);
    const f = M.querySelector('button:not([disabled])'); if (f) f.focus({ preventScroll: true }); LOG.info('draw.ctx', { n: M.querySelectorAll('button').length, sel: drwSels().length }); return true;
  }
  /** The menu at (x, y), inside the window: to the left of the pointer where it has no room at its right, up where none below. */
  function drwCtxPlace(x, y) { const M = $('drawCtx'); M.style.left = '0px'; M.style.top = '0px'; const r = M.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight, pad = 8; let L = x + 2, T = y + 2; if (L + r.width > W - pad) L = Math.max(pad, x - r.width - 2); if (T + r.height > H - pad) T = Math.max(pad, H - pad - r.height); M.style.left = `${Math.round(L)}px`; M.style.top = `${Math.round(T)}px`; }
  /** A tool of the menu chosen: the menu put away, its toolbar button's work done. */
  function drwCtxDo(a, v) { drwCtxClose(); if (drw) drwTbAct(a, v); }
  /** Colour in the menu: the colours under it (as the toolbar's palette), the one of the selection ticked; again: put away. */
  function drwCtxPal(b) {
    const M = $('drawCtx'); M.querySelectorAll('.pal.hl').forEach((x) => x.remove()); const was = M.querySelector('.pal'); if (was) { was.remove(); b.setAttribute('aria-expanded', 'false'); return; } // ((beta 7.30) Highlight's put away
    const L = drwSels().map(mvById).filter(Boolean), cs = [...new Set(L.filter((m) => canOf(m).color).map((m) => +drwStyNow(m).color || 0))], c1 = cs.length === 1 ? cs[0] : -1, P = document.createElement('div'); P.className = 'pal'; P.setAttribute('role', 'group'); P.setAttribute('aria-label', 'Colour');
    TB_COLS.forEach(([c, nm]) => { const s0 = document.createElement('button'); s0.type = 'button'; s0.setAttribute('role', 'menuitemradio'); s0.setAttribute('aria-checked', String(c === c1)); s0.dataset.a = 'pal'; s0.dataset.v = String(c); s0.title = nm; s0.setAttribute('aria-label', nm); if (c) s0.style.background = drwAciCss(c); else s0.classList.add('asplan'); s0.addEventListener('click', () => drwCtxDo('pal', String(c))); P.appendChild(s0); });
    b.after(P); b.setAttribute('aria-expanded', 'true'); drwCtxPlace(+M.dataset.x || 0, +M.dataset.y || 0); (P.querySelector('[aria-checked="true"]') || P.querySelector('button')).focus({ preventScroll: true });
  }
  /** (beta 7.30, text highlight) Highlight in the menu: Off and its colours under it (the toolbar's palette has the picker too), the selection's ticked; again: put away. */
  function drwCtxHl(b) {
    const M = $('drawCtx'); M.querySelectorAll('.pal:not(.hl)').forEach((x) => x.remove()); const was = M.querySelector('.pal.hl'); if (was) { was.remove(); b.setAttribute('aria-expanded', 'false'); return; }
    const L = drwSels().map(mvById).filter(Boolean), hs = [...new Set(L.filter((m) => canOf(m).hl).map(drwHlNow))], h1 = hs.length === 1 ? hs[0] : null, P = document.createElement('div'); P.className = 'pal hl'; P.setAttribute('role', 'group'); P.setAttribute('aria-label', 'Highlight');
    [['0', 'Off'], ...TB_HLS].forEach(([v, nm]) => { const s0 = document.createElement('button'); s0.type = 'button'; s0.setAttribute('role', 'menuitemradio'); s0.setAttribute('aria-checked', String(h1 != null && (v === '0' ? h1 === '' : v === h1))); s0.dataset.a = 'hlpal'; s0.dataset.v = v; s0.title = nm; s0.setAttribute('aria-label', `Highlight: ${nm.toLowerCase()}`); if (v === '0') s0.classList.add('hloff'); else s0.style.background = v; s0.addEventListener('click', () => drwCtxDo('hlpal', v)); P.appendChild(s0); });
    b.after(P); b.setAttribute('aria-expanded', 'true'); drwCtxPlace(+M.dataset.x || 0, +M.dataset.y || 0); (P.querySelector('[aria-checked="true"]') || P.querySelector('button')).focus({ preventScroll: true });
  }
  $('drawCtx').addEventListener('keydown', (e) => { // (the keys of a menu: ↑ ↓ (← → among the colours) to go through it, Home / End, Enter to choose, Esc or Tab to put it away)
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); drwCtxClose(); return; }
    if (e.key === 'Tab') { drwCtxClose(); return; }
    const B = [...$('drawCtx').querySelectorAll('button:not([disabled])')], i = B.indexOf(document.activeElement), k = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (k || e.key === 'Home' || e.key === 'End') { e.preventDefault(); e.stopPropagation(); if (B.length) B[e.key === 'Home' ? 0 : e.key === 'End' ? B.length - 1 : i < 0 ? 0 : (i + k + B.length) % B.length].focus({ preventScroll: true }); }
  });
  document.addEventListener('pointerdown', (e) => { if (!$('drawCtx').hidden && !(e.target instanceof Element && e.target.closest('#drawCtx'))) drwCtxClose(); }, true); // (a click elsewhere: put away, before what it does)
  $('drawCtx').addEventListener('contextmenu', (e) => e.preventDefault()); // (a right-click on the menu itself: not the browser's over it)
  window.addEventListener('resize', () => drwCtxClose()); window.addEventListener('blur', () => drwCtxClose());
  /* (beta 7.12, Drawing edit) The text of an item of the plan edited (the owner: "allow also the user to edit the text if needed. just to make everything correct before
     exporting"): Edit text on the toolbar, or a double-tap (a double-click) on it, opens a small editor with its text as the plan writes it (report.movable text: one
     line per line), kept as mvText[id] (job.text: the plan only, the record stays as it is); Automatic puts the plan's own text back; ↶ undoes. A text note the same. */
  let drwTxtCb = null, drwTxtAt = 0; const DBL_MS = 300; // (a second tap on the same spot within this: a double-tap, as a phone counts one; slower: the next item under it, as 7.11)
  /** An item's text as the plan writes it: report.movable text (one string a line), else its own texts on the plan shown, from the top. */
  function drwTextOf(m) {
    if (Array.isArray(m.text)) return m.text.map(String);
    const T = drwOwnTexts(m); if (!T.length) return []; const u = [T[0].m[2], T[0].m[3]], l = Math.hypot(u[0], u[1]) || 1; // (a builder that does not say: its texts from the top, along their own up, turned or not)
    return T.map((t) => ({ t, y: (t.m[4] * u[0] + t.m[5] * u[1]) / l })).sort((a, b) => b.y - a.y).map((x) => String(x.t.s));
  }
  /* (beta 7.14, Text editor) The owner: "add text editor (center line, left, or right , wrap text and so on) . Add also a font style selection." The Edit text sheet
     (a plan item's, a text note's, Add text's) has a format bar over the text: Align left / centre / right (the item's lines aligned to each other on that side, its
     middle where it was), Wrap (off, or on at a width in metres on the plan: the builder breaks the lines at spaces with the measure it places labels with, so AutoCAD,
     the PDF and the Drawing show the same lines; the text stays as written, the editor edits that), Line spacing (− / +: 0.5× to 3×, 1× as the plan spaces them), Font
     (report.fonts: the template's text styles first, then the app's seven; an SHX font has no bold or italic in AutoCAD: B and I greyed), B / I / U, size (A− / A+,
     the toolbar's steps) and colour (the toolbar's), This one / All like it (a plan item). The text box shows the look as near as a browser can (the font's family as
     the PDF prints it, its alignment, bold, italic, underline, spacing, colour, the lines as the width breaks them). Save: one Undo step for the lines (job.text, as
     7.12) and the format: a plan item's job.style[id] (All like it: job.styleKind[kind]); a note's own fields (job.notes[i]: align, wrap, spacing, font, underline, h,
     bold, italic, color). Kept per project as 7.12's edits are (pmeta mvStyle, mvKind, drwNotes), out of shareMeta as they are. Automatic: the plan's own text and format
     back (this one's). */
  const FMT_KEYS = ['align', 'wrap', 'spacing', 'font', 'underline', 'bold', 'italic', 'h', 'color'], SPC_STEPS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3];
  /** The app's fonts, as the builder adds them after the template's (until a plan says report.fonts). */
  const FONTS_APP = [['Arial', 'arial.ttf'], ['Arial Narrow', 'arialn.ttf'], ['Times New Roman', 'times.ttf'], ['Courier New', 'cour.ttf'], ['Romans', 'romans.shx'], ['Simplex', 'simplex.shx'], ['ISOCP', 'isocp.shx']].map(([name, file]) => ({ name, file, kind: /\.shx$/.test(file) ? 'shx' : 'ttf', from: 'app' }));
  /** The fonts a text may take: the plan shown's (report.fonts), else the app's. */
  const drwFonts = () => { const F = drw && drw.ph && Array.isArray(drw.ph.fonts) && drw.ph.fonts.length ? drw.ph.fonts : FONTS_APP; return F.filter((f) => f && f.name); };
  const drwFontOf = (nm) => (nm ? drwFonts().find((f) => String(f.name).toLowerCase() === String(nm).toLowerCase()) || null : null);
  /** A font as a browser shows it, as the PDF prints it: serif TrueType in Times, monospaced in Courier, narrow in Helvetica narrowed, the rest (SHX too) in Helvetica.
   *  (beta 7.57, the template's fonts) through the one font map (GeFonts.look), as the PDF and the Drawing: the bundled font it prints with (its four faces loaded
   *  for the box), a narrow one narrowed as near as a box can; an SHX font in the bundled sans (a box cannot draw strokes). Without the map: as before. */
  const drwFontCss = (f) => { const t = `${(f && (f.family || f.name)) || ''} ${(f && f.file) || ''}`.toLowerCase(), G = window.GeFonts;
    if (G && f) { const k = f.kind === 'shx' ? G.look(/\.\w+$/.test(String(f.file || '')) ? f.file : `${f.file || f.name}.shx`, '', 0) : G.look(f.file || '', f.family || (f.file ? '' : f.name || ''), 0), fam = k.f.x ? 0 : k.f.fam || 0, F = G.FAMS[fam];
      G.load([4 * fam, 4 * fam + 1, 4 * fam + 2, 4 * fam + 3]); const nw = !k.f.x && k.f.nw && k.f.nw < 1;
      return { family: `${nw ? "'Arial Narrow', " : ''}"${F.css}", ${F.back}`, narrow: nw }; }
    if (!f || f.kind === 'shx') return { family: 'Arial, Helvetica, sans-serif', narrow: false };
    if (/cour|consol|mono/.test(t)) return { family: "'Courier New', Courier, monospace", narrow: false };
    if (/narrow|condensed|arialn/.test(t)) return { family: "'Arial Narrow', Arial, Helvetica, sans-serif", narrow: true };
    if (!/sans/.test(t) && /times|georgia|garamond|serif|roman|cambria|book/.test(t)) return { family: "'Times New Roman', Times, serif", narrow: false };
    return { family: 'Arial, Helvetica, sans-serif', narrow: false }; };
  const fmtX = (x) => String(+(+x).toFixed(2));
  let drwFmt = null; // (the format being edited: v now, v0 as opened, m its item (null: a text being added), note, scope 'one' | 'kind', emM: an em of its text in metres at h0, boxW)
  /** A plan item's format as drawn now (report.movable fmt; the styles kept since, on top), a note's own, a text being added's (as the plan draws a note). */
  function drwFmtOf(m) {
    const D = { align: 'center', wrap: 0, spacing: 1, font: '', underline: false, bold: false, italic: false, h: 1, color: 0 }; if (!m) return D;
    const F = m.fmt || {};
    if (isNote(m)) { const n = noteNow(m) || {}; return { ...D, align: n.align || F.align || 'center', wrap: +n.wrap || 0, spacing: +n.spacing || 1, font: n.font || '', underline: !!n.underline, bold: !!n.bold, italic: !!n.italic, h: +n.h || 1, color: +n.color || 0 }; }
    const M = pmeta(drw.project), st = styOf(m, M.mvStyle, M.mvKind);
    return { align: st.align || F.align || '', wrap: +(st.wrap != null ? st.wrap : F.wrap) || 0, spacing: +(st.spacing != null ? st.spacing : F.spacing) || 1, font: st.font != null ? String(st.font) : '', underline: st.underline != null ? !!st.underline : !!F.underline, bold: drwBoldNow(m), italic: drwItalNow(m), h: +st.h || 1, color: +st.color || 0 };
  }
  /** The format bar opened for f: { m (null: a text being added), scope (This one / All like it offered: a plan item) }. */
  function drwFmtOpen(f) {
    const m = f.m || null, v = drwFmtOf(m), own = m ? drwOwnTexts(m) : [], em = own.length ? Math.hypot(own[0].m[2], own[0].m[3]) : 0;
    const hM = m && m.fmt && +m.fmt.height > 0 ? +m.fmt.height : null; // (its first line's height on the plan, metres: what a wrap width is measured against)
    drwFmt = { m, note: !m || isNote(m), v: { ...v }, v0: { ...v }, scope: f.scope && drw && drw.tbAll ? 'kind' : 'one', scopeOk: !!f.scope, emM: hM ? hM / 0.718 : em > 0 ? em : 3.05 * (v.h || 1), hM: hM || (em > 0 ? em * 0.718 : 2.2 * (v.h || 1)), h0: v.h || 1, boxW: m ? +m.box[2] || 20 : 20, pal: false };
    const sel = $('drawTxtFont'), L = drwFonts(), plan = m && m.fmt && m.fmt.font ? m.fmt.font : m ? '' : 'Arial'; sel.textContent = '';
    const opt = (p, val, t) => { const o = document.createElement('option'); o.value = val; o.textContent = t; p.appendChild(o); };
    opt(sel, '', `As the plan${plan ? ` (${plan})` : ''}`);
    for (const [lab, G] of [['In the template', L.filter((x) => x.from === 'template')], ['The app\'s', L.filter((x) => x.from !== 'template')]]) { if (!G.length) continue; const g = document.createElement('optgroup'); g.label = lab; G.forEach((x) => opt(g, x.name, `${x.name}${x.kind === 'shx' ? ' (SHX)' : ''}`)); sel.appendChild(g); }
    if (v.font && !drwFontOf(v.font)) opt(sel, v.font, v.font); // (one kept that this template has not: still shown)
    $('drawTxtFmt').hidden = false; drwFmtRender();
  }
  /** The bar as the format is now, and the text box's look. */
  function drwFmtRender() {
    const B = $('drawTxtFmt'), F = drwFmt; if (!B || !F) return; const v = F.v, f = drwFontOf(v.font), shx = !!f && f.kind === 'shx', one = (sel) => B.querySelector(sel);
    B.querySelectorAll('[data-f="align"]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === v.align)));
    const wi = $('drawTxtWrapM'); one('[data-f="wrap"]').setAttribute('aria-pressed', String(v.wrap > 0)); wi.disabled = !(v.wrap > 0); if (document.activeElement !== wi) wi.value = v.wrap > 0 ? fmtX(v.wrap) : '';
    $('drawTxtSpc').textContent = `${fmtX(v.spacing)}×`; one('[data-f="spc-"]').disabled = v.spacing <= SPC_STEPS[0]; one('[data-f="spc+"]').disabled = v.spacing >= SPC_STEPS[SPC_STEPS.length - 1];
    $('drawTxtFont').value = v.font || '';
    for (const k of ['bold', 'italic']) { const b = one(`[data-f="${k}"]`), w = k === 'bold' ? 'Bold' : 'Italic', t = shx ? `${w}: not with an SHX font (AutoCAD cannot)` : w; b.disabled = shx; b.setAttribute('aria-pressed', String(!shx && !!v[k])); if (b.title !== t) { b.title = t; b.setAttribute('aria-label', t); } }
    one('[data-f="underline"]').setAttribute('aria-pressed', String(!!v.underline));
    $('drawTxtH').textContent = `${fmtX(v.h)}×`; one('[data-f="h-"]').disabled = v.h <= H_STEPS[0]; one('[data-f="h+"]').disabled = v.h >= H_STEPS[H_STEPS.length - 1];
    const sw = $('drawTxtSw'), cb = one('[data-f="color"]'), cn = v.color > 0 ? ((TB_COLS.find((x) => x[0] === v.color) || [0, `colour ${v.color}`])[1]).toLowerCase() : 'as the plan';
    sw.style.background = v.color > 0 ? drwAciCss(v.color) : ''; sw.classList.toggle('mix', !(v.color > 0)); cb.title = `Colour: ${cn}`; cb.setAttribute('aria-label', `Colour: ${cn}`); cb.setAttribute('aria-expanded', String(!!F.pal));
    const P = $('drawTxtPal'); P.hidden = !F.pal;
    if (F.pal && !P.childElementCount) TB_COLS.forEach(([c, nm]) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.f = 'pal'; b.dataset.v = String(c); b.title = nm; b.setAttribute('aria-label', nm); if (c) b.style.background = drwAciCss(c); else b.classList.add('asplan'); P.appendChild(b); });
    P.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.v === (v.color || 0))));
    one('.fscope').hidden = !F.scopeOk; B.querySelectorAll('[data-f="scope"]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === F.scope)));
    drwFmtLook();
  }
  /** The text box as the plan will show the text, as near as a browser can (none being formatted: as 7.12's box). */
  function drwFmtLook() {
    const t = $('drawTxtArea'), F = drwFmt; if (!t) return; if (!F) { t.removeAttribute('style'); t.wrap = 'soft'; if ($('drawTxtWrapPrev')) $('drawTxtWrapPrev').hidden = true; return; }
    const v = F.v, f = drwFontOf(v.font), shx = !!f && f.kind === 'shx', c = drwFontCss(f || (v.font ? null : drwFontOf((F.m && F.m.fmt && F.m.fmt.font) || 'Arial')));
    Object.assign(t.style, { fontFamily: c.family, fontStretch: c.narrow ? 'condensed' : '', textAlign: v.align || 'left', fontWeight: v.bold && !shx ? '700' : '400', fontStyle: v.italic && !shx ? 'italic' : 'normal', textDecoration: v.underline ? 'underline' : 'none', lineHeight: String(+(1.3 * v.spacing).toFixed(2)), color: v.color > 0 ? (ACI_INK[v.color] || drwAciCss(v.color)) : '' });
    const T = window.GeDxfTpl, P = $('drawTxtWrapPrev'), exact = v.wrap > 0 && !!T && typeof T.wrapLine === 'function'; // ((beta 7.14, Text editor) the builder's own breaks, when it has them: shown under the text)
    if (P) { P.hidden = !exact; if (exact) { const L = drwTxtLines(), H = F.hM * (v.h / (F.h0 || 1)), out = []; for (const line of L.length ? L : ['']) { try { out.push(...T.wrapLine(line, v.wrap, H, !!v.bold && !shx)); } catch (e) { out.push(line); } }
      const B = $('drawTxtWrapLines'); B.textContent = ''; out.forEach((x) => { const d = document.createElement('div'); d.textContent = x; B.appendChild(d); }); Object.assign(B.style, { fontFamily: c.family, fontStretch: c.narrow ? 'condensed' : '', textAlign: v.align || 'left', fontWeight: v.bold && !shx ? '700' : '400', fontStyle: v.italic && !shx ? 'italic' : 'normal', textDecoration: v.underline ? 'underline' : 'none', lineHeight: String(+(1.3 * v.spacing).toFixed(2)), color: v.color > 0 ? (ACI_INK[v.color] || drwAciCss(v.color)) : '' });
      $('drawTxtWrapSay').textContent = `As the plan wraps it at ${fmtX(v.wrap)} m: ${out.length} line${out.length === 1 ? '' : 's'}`; } }
    if (v.wrap > 0 && !exact) { const fs = parseFloat(getComputedStyle(t).fontSize) || 15, em = F.emM * (v.h / (F.h0 || 1)), w = Math.max(40, Math.round(v.wrap / Math.max(em, 0.01) * fs)); t.wrap = 'soft'; Object.assign(t.style, { whiteSpace: 'pre-wrap', overflowWrap: 'normal', wordBreak: 'normal', overflowX: 'auto', width: `min(100%, ${w + 22}px)` }); } // (as wide as the width on the plan, in its letters (+ the box's padding); a word wider than it stays whole, as the builder keeps it)
    else { t.wrap = 'off'; Object.assign(t.style, { whiteSpace: 'pre', overflowWrap: 'normal', wordBreak: 'normal', overflowX: 'auto', width: '' }); } // (no wrap, or the plan's breaks shown under it: its lines as written)
  }
  /** The format as changed in the bar: { scope, set: { field: value } } (only what changed), or null (no bar). */
  const drwFmtOut = () => { const F = drwFmt; if (!F) return null; const set = {}; for (const k of FMT_KEYS) if (JSON.stringify(F.v[k]) !== JSON.stringify(F.v0[k])) set[k] = F.v[k]; return { scope: F.scope, set }; };
  /** A plan item's format kept (nm: its project's pmeta, changed here): F.set into job.style[id] (All like it: job.styleKind[kind]), a value as the plan's dropped
   *  (unless its kind's is set); F.clear: this one's format fields dropped. True when something changed. */
  function drwFmtPut(nm, m, F) {
    if (!F || !m || isNote(m) || (!F.clear && !Object.keys(F.set || {}).length)) return false; const all = F.scope === 'kind' && !F.clear, key = all ? m.kind : m.id, K = all ? 'mvKind' : 'mvStyle';
    const P = { ...(nm[K] || {}) }, o = { ...(P[key] || {}) }, inh = all ? {} : ((nm.mvKind || {})[m.kind] || {}), js = JSON.stringify(o), DF = { wrap: 0, spacing: 1, underline: false, h: 1, color: 0, font: '' };
    if (F.clear) { for (const k of FMT_KEYS) delete o[k]; } else for (const [k, v] of Object.entries(F.set)) { if (k in DF && v === DF[k] && inh[k] == null) delete o[k]; else o[k] = v; }
    if (JSON.stringify(o) === js) return false; if (Object.keys(o).length) P[key] = o; else delete P[key]; if (Object.keys(P).length) nm[K] = P; else delete nm[K]; return true;
  }
  /** A note's fields from the format changed (fresh: a note being added, the plan's values left out; else null: taken off the note). */
  const noteFmt = (F, fresh) => { const o = {}; if (!F || !F.set) return o; const DF = { wrap: 0, spacing: 1, underline: false, bold: false, italic: false, h: 1, color: 0, font: '' };
    for (const [k, v] of Object.entries(F.set)) { if (k in DF && v === DF[k]) { if (!fresh) o[k] = null; } else o[k] = v; } return o; };
  $('drawTxtFmt').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-f]'); if (!b || b.disabled || !drwFmt || drwTxtGhost()) return; e.preventDefault(); const f = b.dataset.f, v = drwFmt.v;
    if (f === 'align') v.align = b.dataset.v;
    else if (f === 'wrap') { if (v.wrap > 0) { drwFmt.wrapLast = v.wrap; v.wrap = 0; } else v.wrap = drwFmt.wrapLast || Math.max(1, Math.round(drwFmt.boxW * 0.6 * 2) / 2); } // (on: the width it had, else six tenths of the item's)
    else if (f === 'spc-' || f === 'spc+') v.spacing = stepOf(SPC_STEPS, v.spacing, f === 'spc+' ? 1 : -1);
    else if (f === 'bold' || f === 'italic' || f === 'underline') v[f] = !v[f];
    else if (f === 'h-' || f === 'h+') v.h = stepOf(H_STEPS, v.h, f === 'h+' ? 1 : -1);
    else if (f === 'color') drwFmt.pal = !drwFmt.pal;
    else if (f === 'pal') { v.color = +b.dataset.v || 0; drwFmt.pal = false; }
    else if (f === 'scope') drwFmt.scope = b.dataset.v === 'kind' ? 'kind' : 'one';
    drwFmtRender();
  });
  $('drawTxtFont').addEventListener('change', () => { if (drwFmt) { drwFmt.v.font = $('drawTxtFont').value; drwFmtRender(); } });
  $('drawTxtWrapM').addEventListener('input', () => { if (!drwFmt) return; const x = parseFloat($('drawTxtWrapM').value); if (x > 0) { drwFmt.v.wrap = Math.min(999, +x.toFixed(2)); drwFmt.wrapLast = drwFmt.v.wrap; drwFmtLook(); } });
  $('drawTxtWrapM').addEventListener('change', () => { if (drwFmt) drwFmtRender(); });
  /** The editor opened (o: title, sub, lines, auto: Automatic offered, need: a line needed, onSave(lines), onAuto()). */
  function drwTxtOpen(o) {
    drwTxtCb = o; drwTxtAt = Date.now(); $('drawTxtTitle').textContent = o.title; $('drawTxtSub').textContent = o.sub || ''; $('drawTxtArea').value = (o.lines || []).join('\n');
    if (o.fmt) drwFmtOpen(o.fmt); else { drwFmt = null; $('drawTxtFmt').hidden = true; drwFmtLook(); } // ((beta 7.14, Text editor) its format bar: o.fmt { m (none: a text being added), scope: This one / All like it offered })
    $('drawTxtAuto').hidden = !o.auto; $('drawTxtYes').textContent = o.ok || 'Save'; $('drawTxtBox').hidden = false; drwTxtCheck();
    setTimeout(() => { const t = $('drawTxtArea'); if ($('drawTxtBox').hidden) return; try { t.focus(); t.setSelectionRange(t.value.length, t.value.length); } catch (e) { /* not focusable yet */ } }, 40);
  }
  /** Its lines as typed: one a line, the spaces at their ends and the empty lines at the end left off. */
  const drwTxtLines = () => { const L = $('drawTxtArea').value.replace(/\r/g, '').split('\n').map((x) => x.replace(/\s+$/, '')); while (L.length && !L[L.length - 1].trim()) L.pop(); return L; };
  const drwTxtCheck = () => { const cb = drwTxtCb; $('drawTxtYes').disabled = !!(cb && cb.need && !drwTxtLines().some((x) => x.trim())); };
  function drwTxtEnd(how) { const cb = drwTxtCb; if (!cb) return; const L = drwTxtLines(); if (how === 'save' && cb.need && !L.some((x) => x.trim())) return; const F = drwFmtOut(); drwTxtCb = null; drwFmt = null; $('drawTxtBox').hidden = true; drwFmtLook(); if (how === 'save') cb.onSave(L, F); else if (how === 'auto' && cb.onAuto) cb.onAuto(); else if (cb.onCancel) cb.onCancel(); } // ((beta 7.14, Text editor) F: the format as changed, with the lines)
  const drwTxtGhost = () => Date.now() - drwTxtAt < 450; // (opened by a tap on the plan: the click a phone sends after that tap lands on the editor, maybe on a button: not taken)
  $('drawTxtYes').addEventListener('click', () => { if (!drwTxtGhost()) drwTxtEnd('save'); }); $('drawTxtNo').addEventListener('click', () => { if (!drwTxtGhost()) drwTxtEnd('no'); }); $('drawTxtAuto').addEventListener('click', () => { if (!drwTxtGhost()) drwTxtEnd('auto'); });
  $('drawTxtArea').addEventListener('input', () => { drwTxtCheck(); if (drwFmt && drwFmt.v.wrap > 0) drwFmtLook(); }); // ((beta 7.14, Text editor) the plan's breaks follow the typing)
  $('drawTxtBox').addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); drwTxtEnd('no'); } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); drwTxtEnd('save'); } }); // (Esc: Cancel; Ctrl + Enter: Save)
  /** Edit text of an item (a plan item with texts, or a text note). */
  function drwTxtEdit(m) {
    if (!m || !drw || !canText(m)) return;
    if (isNote(m)) { const n = noteNow(m); if (!n) return; drwTxtOpen({ title: 'Edit the note', sub: 'One line per line, as it goes on the plan (the DXF, its PDF and the One PDF); its format over it.', lines: n.lines || [], need: true, fmt: { m }, onSave: (L, F) => drwNoteSet(m, { lines: L, ...noteFmt(F) }, 'note edited') }); return; } // ((beta 7.14, Text editor) its format: the note's own)
    const had = (pmeta(drw.project).mvText || {})[m.id], own = drwTextOf(m), S0 = own.map((_, k) => srcOf(m, k)), recL = S0.map((x, k) => (x ? `${k + 1} (${x.point === pidOf(m) ? 'its' : `${recName(x.rec) || x.rec.poleId || elemOf(x.rec)}'s`} ${x.R.say})` : '')).filter(Boolean); // ((beta 7.12) the lines from its record)
    const hadF = FMT_KEYS.some((k) => k in (((pmeta(drw.project).mvStyle || {})[m.id]) || {})); // ((beta 7.14, Text editor) its format changed by hand: Automatic too)
    drwTxtOpen({ title: `Edit text · ${drwMvName(m)}`, fmt: { m, scope: true }, sub: `As it goes on the plan (the DXF, its PDF and the One PDF), one line per line, its format over it (the plan only); ${had || hadF ? `changed by hand: Automatic puts the plan's own ${had && hadF ? 'text and format' : had ? 'text' : 'format'} back` : 'the plan\'s own text now'}. ${recL.length ? `Line${recL.length > 1 ? 's' : ''} ${andList(recL)} ${recL.length > 1 ? 'are' : 'is'} from its record: changed, ${recL.length > 1 ? 'they are' : 'it is'} written into the record (the KMZ, the BOQ and every export follow); the others change the plan only.` : 'The record stays as it is.'}`, lines: had || own, auto: !!had || hadF, onSave: (L, F) => drwTextSave(m, L, F), onAuto: () => drwTextSet(m, had ? null : undefined, { scope: 'one', clear: true }) });
  }
  /* (beta 7.12, Drawing edit) The owner: "after edit or update or delete. the kmz and other related docs must be updated as well": an item's text lines that show a field of
     a record (report.movable src) are written into that record when changed, as its form writes it (updated by this user; an ID in capitals, a size one of its form's),
     so the KMZ, the BOQ and every export show them; the other lines (a line not in its form, a span's measured length, its cable's label, the plan's own words) stay the
     plan's (job.text). One step of Undo / Redo. */
  /* SRC_REC: a field the plan names (report src; job.pts' names) written into the app's record as its form writes it: say (the editor's words), put(record, value)
     → the record, { err } (said, nothing saved) or null (not in the record's form: the plan's only). */
  const srcId = (p, v) => ({ ...p, poleId: v.toUpperCase().slice(0, 60) }), srcUp = (k) => (p, v) => ({ ...p, [k]: v.toUpperCase().slice(0, 40) });
  const srcOpt = (k, nm) => (p, v) => { const o = (BOQ_OPT[k] || []).find((x) => [v, `${v}m`, `${v}C`].some((y) => x.toLowerCase() === y.toLowerCase())); return o ? { ...p, boq: { ...(p.boq || {}), [k]: o } } : { err: `${v}: ${nm} is one of ${(BOQ_OPT[k] || []).join(', ')}` }; };
  const SRC_REC = {
    poleId: { say: 'ID', put: srcId }, tag: { say: 'ID', put: srcId }, siteName: { say: 'name', put: srcId },
    label1: { say: 'ID', put: (p, v) => { const x = /^PROP\.?\s*POLE\s+(\S.*)$/i.exec(v); return x ? srcId(p, x[1].trim()) : null; } }, // ('PROP.POLE <its ID>')
    napId: { say: 'NAP ID', put: srcUp('napId') }, nap2Id: { say: 'second NAP ID', put: srcUp('nap2Id') }, closureId: { say: 'closure ID', put: srcUp('closureId') },
    height: { say: 'pole size', put: srcOpt('height', 'a new pole\'s size') }, clamp: { say: 'clamp size', put: srcOpt('clamp', 'a clamp size') }, cloSize: { say: 'closure size', put: srcOpt('clo', 'a closure size') },
    ownerName: { say: 'owner\'s name', put: (p, v) => ({ ...p, boq: { ...(p.boq || {}), ownerName: v.slice(0, 60) } }) },
    armText: { say: 'arm', put: (p, v) => { const a = ARMS_ON_POLE.find((x) => x[2].toLowerCase() === v.toLowerCase() || x[3].toLowerCase() === v.toLowerCase()), k = armOn(p); if (!a) return { err: `${v}: an arm on the pole is one of ${ARMS_ON_POLE.map((x) => x[2]).join(', ')}` }; if (k < 0) return null; const det = (p.details || []).map((d) => ({ ...d })); det[k] = { ...det[k], item: a[3] }; return { ...p, details: det }; } },
    mloopM: { say: 'loop length', put: (p, v) => { const n = parseFloat(v); if (!(n > 0 && n <= 300)) return { err: `${v}: a loop's length in metres` }; const b = { ...(p.boq || {}), mloopM: String(+n.toFixed(1)) }; if (!loopsAt(p).own) b.mloop = 'Yes'; return { ...p, boq: b }; } }, // (as its form's length chips)
  };
  /** The record field line k of an item's text shows (report src: { point, field, line?, value? }), with its record; null: not a record's (a span's measured length,
      its cable's label, a street's name, the plan's own words). */
  function srcOf(m, k) {
    const x = Array.isArray(m && m.src) ? m.src[k] : null; if (!x || typeof x !== 'object' || x.point == null || !SRC_REC[x.field]) return null;
    const rec = points.find((p) => String(p.id) === String(x.point)); return rec ? { ...x, point: String(x.point), rec, R: SRC_REC[x.field] } : null;
  }
  /** The value the line typed (t) gives its field: its line's form round the value ('{v}m LOOP'), the field made from it ('CC-{v}'); null: not in that form (the plan's only). */
  function srcVal(x, t) {
    let v = String(t).trim(); if (!v) return null;
    if (x.line) { const [a, b] = String(x.line).split('{v}'); if (b == null || v.length <= a.length + b.length || v.slice(0, a.length).toUpperCase() !== a.toUpperCase() || v.slice(v.length - b.length).toUpperCase() !== b.toUpperCase()) return null; v = v.slice(a.length, v.length - b.length).trim(); }
    if (x.value) v = String(x.value).replace('{v}', v);
    return v || null;
  }
  /** Edit text saved: its record's lines into the record, the rest kept for the plan (job.text). */
  async function drwTextSave(m, L, F) {
    const own = drwTextOf(m), had = (pmeta(drw.project).mvText || {})[m.id], recs = new Map(), errs = [], L2 = L.slice(); let plan = false;
    L.forEach((t, k) => {
      if (t === own[k]) return; const x = srcOf(m, k), v = x && t !== (had ? had[k] : own[k]) ? srcVal(x, t) : null; if (v == null) { plan = true; return; } // (not a record's, or not in its form: the plan's only)
      const cur = recs.get(x.point) || x.rec, r = x.R.put(cur, v); if (!r) plan = true; else if (r.err) errs.push(r.err); else if (JSON.stringify(r) !== JSON.stringify(cur)) recs.set(x.point, r); else L2[k] = own[k]; // (the record says it already, as its form writes it: the plan writes it so)
    });
    if (L.length !== own.length) plan = true; if (errs.length) { toast(`Not saved: ${errs[0]}`, 5000); return; }
    if (!recs.size) { drwTextSet(m, JSON.stringify(L2) === JSON.stringify(own) && had ? null : L2, F); return; } // ((beta 7.14, Text editor) and its format)
    const proj = drw.project, m0 = pmeta(proj), T = { ...(m0.mvText || {}) }, now = new Date().toISOString(), before = [...recs.keys()].map((pid) => JSON.parse(JSON.stringify(points.find((p) => String(p.id) === pid))));
    for (const b of before) { const lk = tmHooks.locked ? tmHooks.locked(b.id, 'edit') : ''; if (lk) { toast(lk, 6500); return; } }
    const dup = [...recs.values()].filter((r) => r.poleId && r.poleId !== (before.find((b) => b.id === r.id) || {}).poleId && points.some((q) => q.project === r.project && q.id !== r.id && String(q.poleId || '').toUpperCase() === r.poleId)).map((r) => r.poleId); // (as its form warns: the ID already used in this project)
    drwUndoPush('text written into its record', before); if (plan) T[m.id] = L2.slice(); else delete T[m.id]; S.meta = S.meta || {}; const nm = lkKeep(proj, { ...m0, mvText: T }); if (!Object.keys(T).length) delete nm.mvText;
    drwFmtPut(nm, m, F); drwRecLog(nm, [[m.id, [...recs.keys()]]], 'text'); S.meta[proj] = nm; persist(); // ((beta 7.14, Text editor; Changed by hand) its format in the same step; the record's lines: in the record)
    LOG.info('draw.text.rec', { kind: m.kind, recs: recs.size, plan });
    if (await drwRecsPut([...recs.values()].map((r) => ({ ...r, updated: now, updatedBy: byLine() })))) toast(`${recs.size === 1 ? `${recName([...recs.values()][0]) || 'Its record'}` : `${recs.size} records`}: written, the KMZ, the BOQ and the plan follow (↶ undoes)${dup.length ? `. ${dup[0]} is already used in this project.` : ''}`, dup.length ? 6000 : 3500);
  }
  /** An item's text kept as edited (L: its lines; [] its texts left off) or, null, the plan's own again. */
  function drwTextSet(m, L, F) { // ((beta 7.14, Text editor) L undefined: the lines as they are; F: the format too (drwFmtPut), in the same Undo step)
    const proj = drw.project, m0 = pmeta(proj), T = { ...(m0.mvText || {}) }, had = T[m.id], js = (x) => JSON.stringify(x || null); let tx = false;
    if (L === null) { if (had) { delete T[m.id]; tx = true; } } else if (L !== undefined && !(had ? js(L) === js(had) : js(L) === js(drwTextOf(m)))) { T[m.id] = L.slice(); tx = true; }
    const nm = { ...m0, mvText: T }, fx = drwFmtPut(nm, m, F); if (!tx && !fx) return;
    drwUndoPush(tx && fx ? (L === null ? 'text and format back to automatic' : 'text and format edited') : fx ? (F && F.clear ? 'format back to automatic' : 'format edited') : L === null ? 'text back to automatic' : 'text edited'); LOG.info('draw.text', { kind: m.kind, lines: L ? L.length : null, auto: L === null, fmt: fx ? Object.keys((F && F.set) || {}) : null, all: !!(F && F.scope === 'kind') });
    drwKeep(nm);
  }
  /** A note changed (o: its fields; null value: taken off), one Undo step (what). */
  function drwNoteSet(m, o, what) {
    const proj = drw.project, m0 = pmeta(proj), id = String(m.id || m).replace(/^note:/, ''); let hit = false;
    const N = notesOf(m0).map((x) => { if (String(x.id) !== id) return x; const y = { ...x }; for (const [k, v] of Object.entries(o)) { if (v == null) delete y[k]; else y[k] = v; } hit = JSON.stringify(y) !== JSON.stringify(x); return y; });
    if (!hit) return; drwUndoPush(what); LOG.info('draw.note.set', { what, keys: Object.keys(o) }); drwKeep({ ...m0, drwNotes: N });
  }
  /* (beta 7.12, Drawing edit) Notes: a text or a photo the user adds on the plan, not from a record (the owner: "let the user also add a text or photo no related with
     the capture on plans as needed"). Add text: a tap on the plan where it goes, then the editor; Add photo: the camera or the gallery (a file input: the phone's
     camera app or its gallery, in the APK's WebView as in a browser), kept in the photo store as the app keeps its photos (made smaller: makeStoredImages), then a
     tap on the plan where it goes. Each one a job.notes entry the plan draws (the DXF, its PDF, the One PDF; a photo's JPEG beside the DXF, NOTE_<id>.jpg, made as
     the poles' photos are); selected, moved, turned, sized, styled, edited and deleted (↶ brings it back) with the toolbar, which changes the note itself. */
  const NOTE_W = () => +plStyle().photo.size || 18; // (a photo note drawn, until the plan has it, as wide as the plan's photos)
  function drwAddStart(o) {
    if (!drw || !drwPlanOn() || !drwEditing()) return; drwSelClear(true); drw.add = o; $('drawWrap').classList.add('adding'); LOG.info('draw.note.adding', { kind: o.kind }); // ((beta 7.14, View / Edit) in Edit only)
    const info = $('drawInfo'); info.textContent = o.kind === 'photo' ? 'Add photo: tap the plan where it goes' : 'Add text: tap the plan where it goes'; const b = document.createElement('button'); b.type = 'button'; b.id = 'drawAddNo'; b.className = 'btn small'; b.textContent = 'Cancel'; b.addEventListener('click', () => drwAddEnd()); info.appendChild(b);
    info.hidden = false; $('drawHint').hidden = true; drwTbRender(); drwIcoRender(); drawDrawing();
  }
  /** Adding ended (keep: the photo kept for its note; otherwise a photo taken for it is let go). */
  function drwAddEnd(keep) {
    if (!drw || !drw.add) return; const A = drw.add; drw.add = null; $('drawWrap').classList.remove('adding');
    if (A.kind === 'photo' && A.pid && !keep) dbDel('photos', A.pid).catch(() => {});
    if ($('drawAddNo')) { $('drawInfo').hidden = true; $('drawHint').hidden = !!S.drawHintOff; } drwIcoRender(); drawDrawing();
  }
  /** A tap on the plan while adding: a text there (the editor first), or the photo there. */
  function drwAddAt(e) {
    const A = drw.add; if (!A) return; const at = drwEN(e).map((v) => +v.toFixed(2));
    if (A.kind === 'photo') { drwAddEnd(true); drwNoteAdd({ kind: 'photo', at, photo: { pid: A.pid, px: A.px, py: A.py } }); return; }
    drwTxtOpen({ title: 'Add text', sub: 'One line per line, its format over it. It goes where you tapped; drag it to move it, the toolbar turns, sizes and colours it.', lines: [], need: true, ok: 'Add', fmt: { m: null }, onSave: (L, F) => { drwAddEnd(); drwNoteAdd({ kind: 'text', at, lines: L, ...noteFmt(F, true) }); }, onCancel: () => drwAddEnd() }); // ((beta 7.14, Text editor) with its format)
  }
  /** A note added to the project's plan (selected once the plan made with it is shown). */
  function drwNoteAdd(n0) {
    const proj = drw.project, m0 = pmeta(proj), N = notesOf(m0); let k = Date.now(); while (N.some((x) => String(x.id) === `n${k}`)) k++;
    const n = { id: `n${k}`, ...n0 }; drwUndoPush(n.kind === 'photo' ? 'photo added' : 'text added'); drw.selWant = `note:${n.id}`;
    LOG.info('draw.note.add', { kind: n.kind, n: N.length + 1, lines: n.lines ? n.lines.length : 0 }); drwKeep({ ...m0, drwNotes: [...N, n] });
    toast(n.kind === 'photo' ? 'Photo added to the plan: drag it to move it (↶ undoes)' : 'Text added to the plan: drag it to move it (↶ undoes)', 2600);
  }
  /** A photo picked or taken for a note: kept in the photo store (as the app keeps its photos), its size as the plan's photos are made (800 px on its long side); then a tap places it. */
  async function drwNotePhoto(file) {
    if (!file || !drw) return; if (!/^image\//.test(file.type || '') && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name || '')) { toast('That file is not a picture', 3500); return; }
    busy('Keeping the photo…'); drwNotePrep++;
    try {
      const im = await makeStoredImages(file), pid = `drwn${uid()}`; await dbPut('photos', { id: pid, clean: im.clean, thumb: im.thumb });
      const d = await phDims(pid); if (!d) { await dbDel('photos', pid).catch(() => {}); throw new Error('the picture could not be read'); }
      LOG.info('draw.note.photo', { kb: Math.round(im.clean.size / 1024), px: d.w, py: d.h }); busy(false);
      if (!drw || !drwPlanOn() || !drwEditing()) { await dbDel('photos', pid).catch(() => {}); return; } if (drw.add) drwAddEnd(); drwAddStart({ kind: 'photo', pid, px: d.w, py: d.h }); // ((beta 7.14, View / Edit) back to View meanwhile: let go)
    } catch (e) { busy(false); LOG.warn('draw.note.photo', errInfo(e)); toast(`Photo not added: ${e.message || e}`, 4500); } finally { drwNotePrep--; }
  }
  for (const id of ['drawNoteCam', 'drawNotePick']) $(id).addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; e.target.value = ''; if (f) drwNotePhoto(f); });
  /** Notes deleted (the toolbar's Delete; ↶ brings them back: their photos stay in the photo store meanwhile). */
  function drwNotesDel(L) {
    const T = L.filter(isNote); if (!T.length || !drw) return; const ids = new Set(T.map((m) => m.id)), m0 = pmeta(drw.project);
    drwUndoPush(T.length > 1 ? `${T.length} notes deleted` : 'note deleted'); LOG.info('draw.note.del', { n: T.length });
    const nm = { ...m0, drwNotes: notesOf(m0).filter((x) => !ids.has(`note:${x.id}`)) }; if (Array.isArray(nm.mvOrder)) nm.mvOrder = nm.mvOrder.filter((o) => !(o && ids.has(o.id)));
    drwSelClear(); drwKeep(nm); toast(`${T.length > 1 ? `${T.length} notes` : 'Note'} deleted (↶ Undo brings ${T.length > 1 ? 'them' : 'it'} back)`, 3000);
  }
  /* (beta 7.12, Drawing edit) Delete (the owner: "double check every plan element and ensure that it can be edit, delete or update(text, colors and etc) as user requires.
     after edit or update or delete. the kmz and other related docs must be updated as well"): each item as the plan says (report.movable del): 'field', its record's
     field set off as its record's form sets it off (the BOQ, the KMZ, the PMI and the plan follow); 'point', the point itself deleted as its record's Delete does (asked
     first, naming it; its spans' cable stays joined); 'hide', left off the plan only (job.hide: More › Hidden lists them, Show or Back to automatic brings one back);
     a note, the note. One step of Undo / Redo for all of it (the records and their photos and the route as they were). */
  const FIELD_OFF = {
    closure: (p) => { const b = { ...(p.boq || {}) }, app = cloAppOf(p).clo; delete b.clo; delete b.cloSt; delete b.cloAuto; delete b.cloCef; delete b.cloApp; if (app) b.cloNo = 'Yes'; return { ...p, closure: false, closureId: '', boq: b }; }, // ((beta 7.59) one the app added: No closure on the pole, so the next ask takes another pole) // (the survey form's Closure switch off: its size, status and ID with it)
    nap: (p) => { const b = { ...(p.boq || {}) }, app = cloAppOf(p).n1; ['napType', 'napSz', 'napSt', 'napApp'].forEach((k) => delete b[k]); if (app && !p.closure) b.cloNo = 'Yes'; return { ...p, nap: false, napId: '', boq: b }; },
    nap2: (p) => { const b = { ...(p.boq || {}) }, app = cloAppOf(p).n2; ['nap2Type', 'nap2Sz', 'nap2St', 'nap2App'].forEach((k) => delete b[k]); if (app && !p.closure) b.cloNo = 'Yes'; return { ...p, nap2: false, nap2Id: '', boq: b }; }, // (as its Remove)
    ground: (p) => ({ ...p, boq: { ...(p.boq || {}), ground: 'No' } }), // (No grounding)
    mloop: (p) => { if (loopsAt(p).own) return p; const b = { ...(p.boq || {}), mloop: 'No' }; delete b.mloopM; return { ...p, mloop: false, boq: b }; }, // (its form's No loop; a NAP's, closure's or riser's own loop has none)
    riser: (p) => { const b = { ...(p.boq || {}) }; delete b.riser; return { ...p, boq: b }; },
  };
  /** (beta 7.12) The plan's del { how: 'field', field, off, also } (field: job.pts' name) as the record's form changes the record: (rec) → the record, or null when
      its record cannot say it (then it is left off the plan only, said why). */
  function delFieldFn(d) {
    const f = String(d.field || '');
    if (f === 'closure') return FIELD_OFF.closure;
    if (f === 'nap') return (p) => { const a = cloAppOf(p), r = FIELD_OFF.nap2(FIELD_OFF.nap(p)); if ((a.n1 || a.n2) && !r.closure) r.boq = { ...(r.boq || {}), cloNo: 'Yes' }; return r; }; // (a pole's NAP and its second one: the plan draws them as one) ((beta 7.59) one the app added: No closure)
    if (f === 'nap2' || f === 'mloop' || f === 'ground' || f === 'riser') return FIELD_OFF[f];
    if (f === 'guy') return (p) => { const b = { ...(p.boq || {}) }, g = String(d.off == null ? '' : d.off).trim(); if (g) b.guy = g; else delete b.guy; if (!/pole.?to.?pole/i.test(b.guy || '')) delete b.p2p; return { ...p, boq: b }; }; // (its other guys kept, as its form's chips keep them)
    if (f === 'armType') return (p) => { const b = { ...(p.boq || {}) }; delete b.arm; return { ...p, boq: b }; }; // (the new arm)
    if (f === 'armText' || f === 'telcoArm') return (p) => { const k = armOn(p); if (k < 0) return p; const det = (p.details || []).slice(); det.splice(k, 1); return { ...p, details: det }; }; // (the arm on the pole: its line in the details)
    if (f === 'att') return (p) => { // (a messenger arm: that pole taken off the pull-off's or cross-over's poles, as its poles' picker does; a pole that carries its cable stays)
      const keep = new Set((Array.isArray(d.off) ? d.off : []).map(String)), drop = jnAtt(p).map((q) => String(q.id)).filter((id) => !keep.has(id)), fix = new Set(jnCablePoles(p).map(String));
      if (!drop.length || drop.some((id) => fix.has(id))) return null;
      const r = { ...p, att: (Array.isArray(p.att) ? p.att : []).filter((id) => !drop.includes(String(id))) };
      try { const fit = jnFit(r, jnAtt(r)); if (fit && fit.main) r.jm = fit.main; else if (Array.isArray(r.jm) && r.jm.some((id) => drop.includes(String(id)))) delete r.jm; } catch (e) { /* (its messenger as it was) */ }
      return r;
    };
    return null;
  }
  /** (beta 7.12) Still on the plan by the plan's own rule once its record says no: a loop (the cable's spacing; a NAP's, closure's or riser's own), a riser (the cable goes under there). */
  function delStill(f, r) { if (f === 'riser') return riserAuto(r); if (f === 'mloop') { const o = loopsAt(r); return o.auto || o.own; } return false; }
  /** The loops the plan puts on a pole by its own rule, with its record r: auto (the cable's spacing), own (a NAP's, a closure's, a riser's…), as planJob works them out. */
  function loopsAt(r) { try { const pts = points.filter((q) => q.project === r.project).map((q) => (q.id === r.id ? r : q)), R = routeModel(), LA = autoLoops(pts, R); return { auto: LA.has(r.id) || !!(LA.fib && LA.fib.list.has(r.id)), own: loopOwnMap(pts, R).has(r.id) }; } catch (e) { return { auto: false, own: false }; } }
  const DEL_WHY = { mloop: 'the plan puts a loop there by its own rule (the cable\'s spacing, or a NAP\'s, a closure\'s or a riser\'s own)', riser: 'the cable goes under there', att: 'that pole carries its cable' };
  /** How an item is deleted (null: it is not): its note; the plan's del: 'field' (fn: its record changed), 'point', 'hide' (a field the app does not keep: 'hide' too). */
  function delOf(m) {
    if (isNote(m)) return noteNow(m) ? { how: 'note' } : null;
    const d = m && m.del; if (!d || m.hidden) return null; const how = typeof d === 'string' ? d : d.how; if (!/^(field|point|hide)$/.test(how || '')) return null;
    const point = d.point != null ? String(d.point) : pidOf(m), rec = point != null ? points.find((p) => String(p.id) === point) : null;
    if (how === 'point') return rec ? { how, point } : null;
    /* (stage 39, item 150; the owner: "if i delete it, the loop and cable is broken") a NAP (LCP…) or closure pin drawn on its pole (d.pins): its record deleted, as
       its record's Delete does (asked first; ↶ brings it back), with its pole's own box or closure off when it has one */
    const pins = how === 'field' && Array.isArray(d.pins) ? d.pins.map(String).filter((id) => points.some((p) => String(p.id) === id)) : [];
    if (pins.length) { const fn = delFieldFn(d), own = !!rec && !!fn && JSON.stringify(fn(rec)) !== JSON.stringify(rec) && (d.field === 'nap' ? !!(rec.nap || rec.napId || rec.nap2 || rec.nap2Id) : !!(rec.closure || rec.closureId)); return { how: 'point', point: pins[0], pins, ...(own ? { pole: point, field: String(d.field), fn } : {}) }; }
    if (how === 'field') { if (!rec) return null; const fn = delFieldFn(d); return fn ? { how, point, field: String(d.field), fn } : { how: 'hide', point, field: String(d.field || '') }; }
    return { how: 'hide', point };
  }
  /** What Delete does to them, said (the toolbar's tip). */
  const delSay = (L) => { const H = new Set(L.map((m) => (delOf(m) || {}).how)); return H.size !== 1 ? 'Delete: each as the plan says' : { note: 'Delete this note (↶ brings it back)', hide: 'Delete from the plan only (More › Hidden brings it back)', field: 'Delete: off in its record, as its form does (the BOQ and the KMZ follow; ↶ brings it back)', point: 'Delete the point: its record (asked first; ↶ brings it back)' }[[...H][0]]; };
  async function drwDelete(L) {
    if (!drw) return; const T = L.map((m) => ({ m, d: delOf(m) })).filter((x) => x.d); if (!T.length) return;
    if (T.every((x) => x.d.how === 'note')) { drwNotesDel(T.map((x) => x.m)); return; }
    const proj = drw.project, pts = [...new Set(T.filter((x) => x.d.how === 'point').flatMap((x) => x.d.pins || [x.d.point]))], nameOf = (pid) => { const p = points.find((q) => String(q.id) === pid); return p ? recName(p) || p.poleId || elemOf(p) : pid; };
    for (const pid of new Set(T.filter((x) => x.d.how === 'field' || x.d.how === 'point').flatMap((x) => [x.d.point, ...(x.d.pins || []), ...(x.d.pole ? [x.d.pole] : [])]))) { const lk = tmHooks.locked ? tmHooks.locked(pid, 'edit') : ''; if (lk) { toast(lk, 6500); return; } }
    if (pts.length) { const nm1 = pts.map(nameOf); if (!(await ask(`Delete ${nm1.length === 1 ? nm1[0] : `${nm1.length} points`}?`, `${nm1.length === 1 ? 'Its record and its photos are' : `${nm1.join(', ')}: their records and photos are`} removed from this ${DEV}, as Delete in ${nm1.length === 1 ? 'its record' : 'their records'} does: the KMZ, the BOQ and the plan follow; a cable through ${nm1.length === 1 ? 'it' : 'them'} stays joined. ↶ Undo brings ${nm1.length === 1 ? 'it' : 'them'} back.`, [{ label: 'Cancel', value: false }, { label: 'Delete', value: true, primary: true }])) || !drw || drw.project !== proj) return; }
    // the records' fields off, as their forms set them off; what its record cannot say (the plan puts it there by its own rule) left off the plan too, said why
    const recs = new Map(), why = [];
    for (const x of T) {
      if (x.d.pole && x.d.fn && !pts.includes(x.d.pole)) { const cur = recs.get(x.d.pole) || points.find((q) => String(q.id) === x.d.pole); const r = cur ? x.d.fn(cur) : null; if (r && JSON.stringify(r) !== JSON.stringify(cur)) recs.set(x.d.pole, r); continue; } // ((stage 39, item 150) its pins deleted, its pole's own box off too)
      if (x.d.how !== 'field' || pts.includes(x.d.point)) continue; const cur = recs.get(x.d.point) || points.find((q) => String(q.id) === x.d.point); if (!cur) continue;
      const r = x.d.fn(cur), same = !r || JSON.stringify(r) === JSON.stringify(cur); if (!same) recs.set(x.d.point, r);
      if (same || delStill(x.d.field, r)) { x.hide = true; why.push(x); }
    }
    const ids = [...new Set([...recs.keys(), ...pts])], before = ids.map((pid) => points.find((q) => String(q.id) === pid)).filter(Boolean).map((p) => JSON.parse(JSON.stringify(p))), ph = [];
    for (const pid of pts) { const p = points.find((q) => String(q.id) === pid); if (p) for (const x of allPids(p)) { const st = await dbGet('photos', x).catch(() => null); if (st) ph.push(st); } }
    const what = T.length === 1 ? { field: `${T[0].m.kind} off in its record`, point: 'point deleted', hide: `${T[0].m.kind} deleted from the plan`, note: 'note deleted' }[T[0].d.how] : `${T.length} items deleted`;
    drwUndoPush(what, before.length ? before : null, { ph, route: pts.length ? routeSnap() : null }); LOG.info('draw.delete', { n: T.length, how: [...new Set(T.map((x) => x.d.how))], rule: why.length });
    // the plan's own: left off, the notes
    const m0 = pmeta(proj), nm = { ...m0 }, H = { ...(nm.mvHide || {}) }; for (const x of T) if (x.d.how === 'hide' || x.hide) H[x.m.id] = true; if (Object.keys(H).length) nm.mvHide = H;
    drwRecLog(nm, T.filter((x) => x.d.how === 'field' && recs.has(x.d.point)).map((x) => [x.m.id, [x.d.point]]), 'del'); // ((beta 7.14, Changed by hand) off in its record)
    const nid = new Set(T.filter((x) => x.d.how === 'note').map((x) => x.m.id)); if (nid.size) { nm.drwNotes = notesOf(nm).filter((n) => !nid.has(`note:${n.id}`)); if (!nm.drwNotes.length) delete nm.drwNotes; }
    S.meta = S.meta || {}; S.meta[proj] = nm; persist(); drwSelClear(true); $('drawInfo').hidden = true; $('drawHint').hidden = !!S.drawHintOff; // (what was selected is gone: its line too)
    // a point deleted (as its record's Delete)
    const now = new Date().toISOString();
    for (const pid of pts) {
      const p = points.find((q) => String(q.id) === pid); if (!p) continue; await dbDel('points', p.id); await deletePhotosIfUnused(allPids(p), new Set([p.id])); points = points.filter((q) => q.id !== p.id);
      if (links().some(([a, b]) => a === p.id || b === p.id) || fibers().some((f) => f.path.includes(p.id))) { const q = routeDrop(new Set([p.id]), links(), fibers()); setRoute(q.l, q.f); } // (as its record's Delete: off its spans and cables, a cable through it stays joined)
      const mm = { ...(S.meta[proj] || {}) }; mm.gone = { ...(mm.gone || {}), [p.id]: now }; S.meta[proj] = mm; persist(); changedAfterApproval(proj, 'delete');
    }
    if (recs.size) await drwRecsPut([...recs.values()].map((r) => ({ ...r, updated: now, updatedBy: byLine() }))); else if (pts.length) { try { renderPoles(); } catch (e) { /* not ready */ } drwRecsShow(); } else { drwMvShowPins(); drwPlanUi(); drwTbRender(); drawDrawing(); drwPhSoon(250, 'tools'); } // ((beta 7.20, Drawing) the plan only: the last job with it)
    const w0 = why[0], rule = w0 ? ` ${drwMvName(w0.m)}: ${DEL_WHY[w0.d.field] || 'not a field its record keeps'}, so it is left off the plan only (More › Hidden brings it back).` : '';
    toast(`${T.length === 1 ? 'Deleted' : `${T.length} items deleted`}${recs.size || pts.length ? ': the record, the KMZ, the BOQ and the plan follow' : ' from the plan'} (↶ Undo brings ${T.length === 1 ? 'it' : 'them'} back).${rule}`, rule ? 6000 : 3500);
  }
  /* (beta 7.20, Drawing) Hide / Show, as the CEF drawing's eye: what is selected left off the plan (pmeta mvHide; the export's job.hide: not in its DXF, its PDF or the
     One PDF; its record as it is), at once (the preview keeps it in its drawing, job.hideKeep, and the Drawing leaves it off), one Undo step, kept with the project
     (its backups) as the Drawing's other edits; Show hidden (the row's orange eye, there while something is hidden) draws them faded to select one and Show it. */
  /** Whether an item can be hidden: what the plan's job.hide leaves out (a span's cable is its span's record; a riser detail has its own None). */
  const canHide = (m) => !!m && m.kind !== 'cableline' && m.kind !== 'riserdet' && m.kind !== 'sheetgrid'; // ((beta 7.29, grid moved) the map sheets: not left off (the grid button shows or hides their frames)
  /** Items hidden (hide) or shown again (L: the items). */
  function drwHideSet(L, hide) {
    if (!drw) return; const T = L.filter(canHide), m0 = pmeta(drw.project), H = { ...(m0.mvHide || {}) }, ch = T.filter((m) => !!H[m.id] !== !!hide); if (!ch.length) return;
    drwUndoPush(ch.length > 1 ? `${ch.length} items ${hide ? 'hidden' : 'shown again'}` : hide ? `${ch[0].kind} hidden` : 'shown again'); for (const m of ch) { if (hide) H[m.id] = true; else delete H[m.id]; }
    LOG.info('draw.hide', { n: ch.length, hide: !!hide, kinds: [...new Set(ch.map((m) => m.kind))] });
    if (hide && !drw.showHid) { drwSelClear(true); $('drawInfo').hidden = true; $('drawHint').hidden = !!S.drawHintOff; } // (gone from the plan: off the selection, its line too)
    drwKeep({ ...m0, mvHide: H }, () => drwHideNow(ch.map((m) => m.id), hide)); drwIcoRender();
    toast(hide ? `${ch.length === 1 ? 'Hidden' : `${ch.length} hidden`}: left off the plan, its DXF and PDF (↶ Undo, or Hidden in the row to show ${ch.length === 1 ? 'it' : 'them'} again)` : `Shown again${ch.length > 1 ? `: ${ch.length} items` : ''}`, 3500);
  }
  /** Show hidden on or off: what is hidden drawn faded (to select and Show), or not drawn; off: off the selection too. */
  function drwShowHid(on) {
    if (!drw) return; drw.showHid = !!on; LOG.info('draw.showhid', { on: !!on, n: Object.keys(pmeta(drw.project).mvHide || {}).length });
    if (!on) { const HM = pmeta(drw.project).mvHide || {}, keep = drwSels().filter((id) => !HM[id]); if (keep.length !== drwSels().length) { drw.mvSels = keep; drw.mvSel = keep.length ? keep[keep.length - 1] : null; if (!keep.length) $('drawInfo').hidden = true; } }
    drwMvShowPins(); drwIcoRender(); drwSelSay(); drwTbRender(); drawDrawing();
  }
  /** (beta 7.12, Drawing edit) Items left off the plan shown again (ids; none: all of them). */
  function drwUnhide(ids) {
    if (!drw) return; const m0 = pmeta(drw.project), H = { ...(m0.mvHide || {}) }, L = ids || Object.keys(H); if (!L.some((id) => H[id])) return;
    drwUndoPush(L.length > 1 ? `${L.length} items shown again` : 'shown again'); for (const id of L) delete H[id]; LOG.info('draw.unhide', { n: L.length }); drwKeep({ ...m0, mvHide: H }, () => drwHideNow(L, false));
  }
  /** (beta 7.12, Drawing edit) The photos of notes no project keeps any more (deleted, and no Undo step of this session left to bring them back), let go from the photo store. */
  let drwNotePrep = 0;
  async function drwNotesSweep() {
    if (drwNotePrep) return;
    try {
      const keys = (await dbKeys('photos')).filter((k) => /^drwn/.test(String(k))); if (!keys.length) return;
      const keep = new Set(), add = (N) => { for (const n of Array.isArray(N) ? N : []) if (n && n.photo && n.photo.pid) keep.add(n.photo.pid); };
      for (const mm of Object.values(S.meta || {})) { add(mm && mm.drwNotes); add(mm && mm.notes); } for (const u of drwUndoStack) add(u.pins && u.pins.drwNotes); // ((beta 7.16, Fixes) drwNotes; a project not moved yet (notesMove): its notes' photos kept too) if (drw && drw.add && drw.add.pid) keep.add(drw.add.pid);
      const gone = keys.filter((k) => !keep.has(k)); if (gone.length && !drwNotePrep) { await dbDelMany('photos', gone); LOG.info('draw.note.sweep', { n: gone.length }); }
    } catch (e) { LOG.warn('draw.note.sweep', errInfo(e)); }
  }
  /* (beta 7.12, Drawing edit) The draw order of what is selected (the owner: "allow order on the selected item, say, sent to back, backward, sent to front or forward"):
     job.order, kept as mvOrder; a To front or To back drops the item's earlier ops (the list stays short). Shown over or under the rest until the plan made with it comes. */
  function drwOrderSet(L, op) {
    if (!L.length || !drw) return; const m0 = pmeta(drw.project); let O = Array.isArray(m0.mvOrder) ? m0.mvOrder.slice() : [];
    for (const m of L) { if (op === 'front' || op === 'back') O = O.filter((x) => !(x && x.id === m.id)); O.push({ id: m.id, op }); }
    if (O.length > 400) O = O.slice(-400);
    drwUndoPush({ front: 'brought to front', forward: 'brought forward', backward: 'sent backward', back: 'sent to back' }[op]); LOG.info('draw.tools.order', { op, n: L.length, ops: O.length });
    drwKeep({ ...m0, mvOrder: O });
  }
  /* (beta 7.22, command line) The owner: "allow to use a commands by typing the command and appear the text on cursor+selectables list of function related to what
     was typed,. same as any cad does its work ... this is for advanced user that is an engineer. example of common commands: Copy, Move, Scale, Rotate, and other
     helping commands. this is for the all plans includes Asplan, asbuilt and CEF." The Drawing's commands (the line, its list and its steps: modules/cmd/cmdline.js),
     each done by the Drawing's own operations: a drag's drop (drwMvDrop, drwPhDrop: the pins, a pole's record), Turn (drwRotSet), a corner's size (drwSizeSet),
     Hide / Show, Delete, the colours, the draw order, Back to automatic, the notes, Undo / Redo, Regenerate, Re-arrange, Export, Plan style; each command one Undo
     step (drwUndoFold folds the steps it made into one, as CAD's). A typed letter (no field being typed in) opens the line, but E in View (Edit) and V in Edit (View):
     the keys of 7.14; W A S D Q no longer pan or zoom the Drawing (the arrows, + and - still do; the map keeps them all).
     COPY, the owner (asked): "Copy only the details that is not survey related. for example, those elements that do not require photos line the add pin (must be
     added to BOQ if it is new). Labels can be copied but will now be a text copy and not related to the survey..": a text of yours (a note) → another one; a label or
     any text of the plan → a text of yours with its words (drawing-only: no record changes); an element Add Pin places with no photo needed (a hybrid closure, a dummy
     NAP box or an LCP, a handhole, manhole or service box, a pull-off, a cross-over, a pole placed by hand) → a new record of its kind and sizes at the second point,
     numbered as Save numbers one, in the BOQ as any pin added (its labels come with it: its own texts are not copied as well); a surveyed point (a pole from the
     camera, a site, an ODC, an ODF), or a NAP or closure in a surveyed pole's record → not copied, said why. */
  let drwCmd = null;
  /** The Undo steps of this project made after step `after` (the last step when the command began; null: none) folded into one (what): the plan's tools as they were
   *  before the first, each record as it was before it was first changed (one the command made: gone again), the photos, route, roads and kept places of the first
   *  that had them. */
  function drwUndoFold(after, what) {
    if (!drw) return; const proj = drw.project, k0 = after ? drwUndoStack.indexOf(after) + 1 : 0, I = []; for (let k = k0; k < drwUndoStack.length; k++) if (drwUndoStack[k].project === proj) I.push(k);
    if (!I.length) return; if (I.length === 1) { if (what) drwUndoStack[I[0]].what = what; return; }
    const S0 = I.map((k) => drwUndoStack[k]), U = { ...S0[0], what: what || S0[0].what }, seen = new Map();
    for (const u of S0) for (const r of u.recs || []) if (!seen.has(String(r.id))) seen.set(String(r.id), r);
    if (seen.size) U.recs = [...seen.values()]; else delete U.recs;
    const ph = S0.flatMap((u) => u.ph || []); if (ph.length) U.ph = ph; else delete U.ph;
    for (const k of ['route', 'roads', 'lk']) { const f = S0.find((u) => k in u && u[k] != null); if (f) U[k] = f[k]; }
    for (let j = I.length - 1; j >= 1; j--) drwUndoStack.splice(I[j], 1); drwUndoStack[I[0]] = U; LOG.info('draw.cmd.fold', { n: I.length, what: U.what }); drwIcoRender();
  }
  /** The line can work on the Drawing now: the plan shown with its tools (the template plan), not in ✎ Edit route, the Drawing on top. */
  const drwCmdOn = () => !!drw && !!drw.view && !$('drawing').hidden && stack[stack.length - 1] === 'drawing' && drwModeOn() && drwPlanOn();
  /** A command waits for a click on the plan (the Drawing's own clicks are then the command's; a drag still pans, two fingers still zoom). */
  const drwCmdWants = () => !!(drwCmd && drwCmd.wants());
  /** Items selected for a command (ids of report.movable), shown as a tap selects them. */
  function drwCmdSel(ids) {
    if (!drw) return; const P = drw.ph; drw.mvSels = [...new Set((ids || []).filter((id) => P && P.mvIdx && P.mvIdx.has(id)))]; drw.mvSel = drw.mvSels.length ? drw.mvSels[drw.mvSels.length - 1] : null;
    const one = drw.mvSels.length === 1 ? mvById(drw.mvSels[0]) : null; drw.selPh = one && one.kind === 'photo' ? String(one.point) : null;
    if (drw.mvSels.length) drwSelSay(); else { $('drawInfo').hidden = true; $('drawHint').hidden = !!S.drawHintOff; } drwTbRender(); drawDrawing();
  }
  /** An item's box now as a closed outline (plan metres). */
  const drwCmdOut = (id) => { const m = mvById(id), i = mvIx(id); if (!m || i == null) return null; const B = drwMvBox(m, i), a = B[4] * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), w = B[2] / 2 + 0.15, h = B[3] / 2 + 0.15;
    return { pts: [[-w, -h], [w, -h], [w, h], [-w, h]].map(([u, v]) => [B[0] + u * c - v * s, B[1] + u * s + v * c]), closed: true }; };
  const drwCmdN = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  const cmdM = (v) => String(Math.round(v * 100) / 100);
  /** Its record, for an item that is a point's symbol (a pole, a site, a box, a NAP, a closure), else null. */
  const DRW_SYMK = new Set(['pole', 'site', 'nap', 'closure']);
  const drwCmdRec = (m) => { if (!m || isNote(m) || !DRW_SYMK.has(m.kind)) return null; const d = m.del && typeof m.del === 'object' && m.del.how === 'point' && m.del.point != null ? String(m.del.point) : null, pid = d || pidOf(m); if (pid == null) return null;
    const p = points.find((q) => String(q.id) === String(pid)) || null;
    if ((m.kind === 'nap' || m.kind === 'closure') && p && elemOf(p) === 'Pole' && !(m.kind === 'nap' ? p.nap || p.napId : p.closure || p.closureId)) { const el = m.kind === 'nap' ? 'NAP' : 'Closure', pin = (drw.items || []).find((x) => x.el === el && x.on && String(x.on.p.id) === String(pid)); if (pin) return pin.p; } // (a NAP or closure pin: drawn on its pole, the nearest within 30 m)
    return p; };
