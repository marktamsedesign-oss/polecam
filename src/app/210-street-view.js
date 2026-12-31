  /* ================= beta 6.7: Street View by dragging the little man =================
     The owner: "Street View at the pin works but is not user friendly: an icon where I can drop the man on the street". The little man
     on the map's column of buttons (and in the Drawing's tools): drag him onto a street and let go: Google Street View opens there, by
     the same free link as the record's Street View (streetViewUrl: no key, no cost). While dragged he walks under the finger, with
     "Drop on a street"; a tap on him says how; Esc, or letting go off the map, opens nothing. */
  function svPegInit(btn, where) { // where(x, y): the spot (L.latLng) under a point of the page, or null (off the map / the Drawing)
    const peg = $('svPeg'), lbl = peg.querySelector('span'); let pg = null;
    const stop = () => { pg = null; peg.hidden = true; document.body.classList.remove('svdrag'); };
    btn.addEventListener('pointerdown', (e) => { if (e.button > 0) return; e.preventDefault(); try { btn.setPointerCapture(e.pointerId); } catch (x) { /* (no capture) */ } pg = { pid: e.pointerId, x0: e.clientX, y0: e.clientY, moved: false }; });
    btn.addEventListener('pointermove', (e) => {
      if (!pg || e.pointerId !== pg.pid) return;
      if (!pg.moved) { if (Math.hypot(e.clientX - pg.x0, e.clientY - pg.y0) < 8) return; pg.moved = true; peg.hidden = false; document.body.classList.add('svdrag'); $('toast').hidden = true; } // (the last message is old now)
      const ok = !!where(e.clientX, e.clientY); peg.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; peg.classList.toggle('ok', ok); lbl.textContent = ok ? 'Drop on a street' : 'Drop him on the map';
    });
    const end = (e, cancel) => {
      if (!pg || e.pointerId !== pg.pid) return; const p = pg; stop();
      if (!p.moved) { if (!cancel) toast('Street View: drag the little man onto a street and let go. Google Street View opens there (in Google Maps)', 4500); return; }
      const ll = cancel ? null : where(e.clientX, e.clientY); if (!ll) { toast('Nothing opened: drop him on a street', 2500); return; }
      LOG.info('sv.peg', { on: btn.id }); openExternal(streetViewUrl(ll.lat, ll.lng)); toast('Street View opens in Google Maps (where Google has none here, the map)', 3500);
    };
    btn.addEventListener('pointerup', (e) => end(e)); btn.addEventListener('pointercancel', (e) => end(e, true));
    btn.addEventListener('click', (e) => e.preventDefault()); btn.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('keydown', (e) => { if (pg && e.key === 'Escape') { stop(); toast('Nothing opened', 1500); } });
  }
  svPegInit($('svPegBtn'), (x, y) => { const t = document.elementFromPoint(x, y), m = $('map'); if (!t || !m.contains(t) || (t.closest && t.closest('.leaflet-control, button, .round'))) return null; const r = m.getBoundingClientRect(); return map.containerPointToLatLng(L.point(x - r.left, y - r.top)); });
  svPegInit($('drawPeg'), (x, y) => { const t = document.elementFromPoint(x, y), cv = $('drawCanvas'); if (t !== cv || !drw || !drw.view) return null; const r = cv.getBoundingClientRect(); return RT_DRW.ll(L.point(x - r.left, y - r.top)); });
  async function rtUndo() {
    if (!routeUndo.length || rtDraft || rtConf || rtGrab) return; const u = routeUndo.pop(); rtPend = [];
    if (u && u.rec) { try { await dbPut('points', u.rec); const i = points.findIndex((x) => x.id === u.rec.id); if (i >= 0) points[i] = u.rec; rtAskedOff(u.rec.id); cloKick('record'); } catch (e) { toast('Could not undo the closure', 3000); } }
    else if (u && u.add) { try { await drwSiteUnadd(u.add); } catch (e) { toast('Could not undo: try again', 3000); } } // beta 6.7: a tower, OLT or ODC placed on the Drawing (beta 6.8: or a proposed pole)
    else if (u && u.odl) { await odlUndo(u.odl); } // ((beta 7.72, ODN session 10) an accepted proposal
    else if (u && u.clo) { await cloUndo(u.clo); } // ((beta 7.59) Add them, or Remove, of Automatic closures
    else if (u && u.del) { try { await rtUndel(u.del); } catch (e) { toast('Could not undo: try again', 3000); } } // beta 6.8: a record deleted in Route
    else if (Array.isArray(u)) setLinks(u); else setRoute(u.l, u.f);
    if (fibAdd != null && !fibers().some((f) => f.n === fibAdd)) { fibAdd = null; fibSel = null; }
    renderPoles();
  }
  /** v2.42.22: ＋ Closure / ＋ Dummy NAP (a pole's options, or the question at ✓): the map zooms in on the pole and the bar asks for a
      second tap on it (another pole: that one instead); adding it, or Cancel, takes the map back to where it was. */
  function rtGoTo(id, z) { const p = routePts().find((x) => x.id === id) || points.find((x) => x.id === id); if (!p) return; const bar = $('rtBar'), on = !!bar && !bar.hidden, side = on && deskOn(); // (2.44.4: a computer: the pole in the middle of the map left of the panel)
    const off = side ? [Math.max(0, map.getContainer().getBoundingClientRect().right - bar.getBoundingClientRect().left) / 2, 0] : [0, ((on ? bar.getBoundingClientRect().height : 0) + 40) / 2];
    map.setView(map.unproject(map.project([p.lat, p.lon], z).add(off), z), z, { animate: true }); }
  function rtAskConf(id, kind, src) { rtPop = null; routeSel = null; spanSel = null; rtConf = { id, id0: id, kind, src, back: { c: map.getCenter(), z: map.getZoom() } }; rtApplyMode(); routeRefresh([id]); rtGoTo(id, Math.max(map.getZoom(), 19)); }
  function rtConfEnd() { const q = rtConf; rtConf = null; rtApplyMode(); if (q) map.setView(q.back.c, q.back.z, { animate: true }); return q; }
  function rtConfCancel() { if (!rtConf) return; const id = rtConf.id; rtConfEnd(); routeRefresh([id]); }
  async function rtConfirm() {
    if (!rtConf) return; const q = rtConfEnd(), pend0 = rtPend; rtPend = rtPend.filter((x) => x.id !== q.id0 && x.id !== q.id);
    const ok = q.kind === 'dn' ? await rtAddDummyNap(q.id) : await rtAddClosure(q.id);
    if (ok) { rtAskedAt(q.id0); rtAskedAt(q.id); } else rtPend = pend0; // (not saved: the question stays)
    routeRefresh([q.id]);
  }
  function rtConfTap(id) {
    if (id === rtConf.id) { rtConfirm(); return; }
    const p = routePts().find((x) => x.id === id); if (!p || !(elemOf(p) === 'Pole' || (rtConf.kind === 'clo' && UG_BOXES.has(elemOf(p)))) || p.closure || p.closureId || p.nap || p.napId) return; // ((stage 36, item 132) a closure: in a hand hole too)
    const was = rtConf.id; rtConf.id = id; routeRefresh([was, id]); rtGoTo(id, map.getZoom()); // another pole: that one now
  }
  /** A dummy NAP on the pole's record (new; its ID and size are set in the record), with Undo. */
  async function rtAddDummyNap(id) {
    const i = points.findIndex((x) => x.id === id); if (i < 0) return false; const p = points[i];
    const prev = JSON.parse(JSON.stringify(p)), rec = { ...p, nap: true, boq: { ...(p.boq || {}), napType: 'Dummy NAP', napSt: (p.boq || {}).napSt || 'New' }, updated: new Date().toISOString() };
    try { await dbPut('points', rec); } catch (e) { toast('The dummy NAP could not be saved: try again', 3500); return false; }
    points[points.indexOf(p)] = rec; changedAfterApproval(rec.project, 'record'); routeUndo.push({ rec: prev }); rtAskedAt(id); cloKick('record');
    renderPoles(); toast(`Dummy NAP added at ${rec.poleId || '(no ID)'} (new): set its ID and size in the pole's record`, 4500); return true;
  }
  function rtFit() { // ⛶ the whole route above the bar
    const pts = projPoints(); if (!pts.length) return; const bar = !$('rtBar').hidden ? $('rtBar') : !$('routeBar').hidden ? $('routeBar') : null, bh = bar && !deskOn() ? bar.getBoundingClientRect().height : 0, rpx = bar && deskOn() ? bar.getBoundingClientRect().width : 0; // (beta 4.1: on a computer the bar is a panel on the right)
    if (pts.length === 1) { map.setView([pts[0].lat, pts[0].lon], 18); return; }
    map.fitBounds(L.latLngBounds(pts.map((p) => [p.lat, p.lon])), { paddingTopLeft: [40, 80], paddingBottomRight: [70 + rpx, 100 + bh], maxZoom: 19 });
  }
  $('routeFitBtn').addEventListener('click', rtFit);
  /** The bar at the bottom in Route: one card that changes with what you do (a closure question on top when there is one). v2.42.22: ✋ / ✎
      first; the second tap's Cancel; no tips. */
  const RT_PEN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-4.5L15.5 5a2.1 2.1 0 0 1 3 3L8 18.5 4 20Z"/><path d="m13.5 7 3 3"/></svg>', RT_HAND = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11.5V4a1.5 1.5 0 0 1 3 0v7.5M14 11.5V5.5a1.5 1.5 0 0 1 3 0V14M17 9.5a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-1.5a6 6 0 0 1-4.6-2.2L4.6 15.6a1.6 1.6 0 0 1 2.4-2.1L8 14.6"/></svg>';
  function renderRtBar(R) {
    rtApplyMode();
    const bar = $('rtBar'); if (!routeMode) { bar.hidden = true; return; }
    const all = fibers().sort((a, b) => a.n - b.n), f = fibAdd != null ? all.find((x) => x.n === fibAdd) : null, by = R && R.fib ? R.fib.by : new Map(routePts().map((p) => [p.id, p]));
    rtPendLive(all); // ((stage 36, item 132) a question whose cable is gone (deleted, Undo, a point taken off it) is not shown)
    const pen = rtPenOn(), undoB = `<button class="ib" type="button" id="rtUndo" aria-label="Undo" title="Undo${pen ? ' (right-click)' : ''}"${routeUndo.length && !rtConf ? '' : ' disabled'}>↶</button>`;
    const seg = rtPairs ? '' : `<div class="rt-penseg" role="group" aria-label="Move the map or draw"><button type="button" data-rt="mode" data-v="move" aria-pressed="${!pen}" aria-label="Move: one finger moves the map; a tap on a pole shows its options" title="Move">${RT_HAND}</button><button type="button" data-rt="mode" data-v="draw" aria-pressed="${pen}" aria-label="Draw: one finger draws, two fingers move the map" title="Draw">${RT_PEN}</button></div>`;
    const snapB = `<button class="ib" type="button" data-rt="pop" data-p="snap" aria-label="Snap distance: ${snapLbl()}">◎ ${snapLbl()}</button>`;
    let h = '';
    if (rtConf) {
      const p = by.get(rtConf.id) || points.find((x) => x.id === rtConf.id);
      h = `<div class="rt-ask rt-conf" role="group" aria-label="Confirm on the map"><div><b>Tap ${hEsc(p ? p.poleId || '(no ID)' : '')} again</b> to add a ${rtConf.kind === 'dn' ? 'dummy NAP' : 'closure'} there.</div><div class="rt-acts"><button class="ib" type="button" data-rt="confcancel">Cancel</button></div></div>`;
    } else {
      if (rtPend.length) { const q = rtPend[0], p = by.get(q.id) || points.find((x) => x.id === q.id);
        h += `<div class="rt-ask" role="group" aria-label="Closure question"><div><b>${hEsc(p ? p.poleId || '(no ID)' : '')}</b> · ${hEsc(q.text)}</div><div class="rt-acts"><button class="ib" type="button" data-rt="askno">Not now</button>${q.join ? `<button class="ib${q.riser ? ' primary' : ''}" type="button" data-rt="askjoin" title="${q.riser ? 'One cable, no closure: the cable goes on underground (AE to UG)' : 'The same cable (type and size): one cable, no closure'}">Connected</button>` : ''}${q.dn ? '<button class="ib" type="button" data-rt="askdn">Dummy NAP</button>' : ''}<button class="ib${q.riser ? '' : ' primary'}" type="button" data-rt="askclo">Closure</button></div></div>`; }
      const sel = routeSel && !rtPairs && (!f || !pen) ? by.get(routeSel) : null, LG = looseGroups(R), GP = rtPairs ? [] : rtGaps(R); // (stage 36, item 128) the spans on no RUN, the gaps
      if (rtPick && (rtPick.n != null ? fibSel !== rtPick.n || !all.some((g) => g.n === rtPick.n) : fibSel != null || !LG.some((g) => g.cab === rtPick.loose))) rtPick = null; // (a cable picked: gone, or another lit)
      if (rtSplit != null && (!rtPick || rtPick.n !== rtSplit)) rtSplit = null;
      const pk = !sel && !f && !rtPairs ? rtPick : null;
      if (sel) {
        const id = sel.id, here = all.filter((g) => g.path.includes(id)), ends = here.filter((g) => g.path[0] === id || g.path[g.path.length - 1] === id), mids = here.filter((g) => !ends.includes(g));
        const near = all.filter((g) => !g.path.includes(id) && fibPasses(g, by).includes(id)), e = fibEnd({ path: [id] }, 'from', by), pole = elemOf(sel) === 'Pole';
        h += `<div class="rt-row">${seg}<div class="rt-meta grow"><b>${hEsc(sel.poleId || '(no ID)')}</b>${e.kind !== 'Pole' && e.kind ? ` · ${hEsc(e.kind === 'Closure' ? `closure ${e.ref}` : e.kind)}` : ''} · ${here.length ? here.map((g) => `RUN ${g.n}`).join(', ') : 'no cable'}</div>${undoB}<button class="ib" type="button" data-rt="unsel" aria-label="Close">✕</button></div><div class="rt-acts">`
          + ends.map((g) => `<button class="ib" type="button" data-rt="cont" data-n="${g.n}" data-w="${g.path.length > 1 && g.path[0] === id ? 'start' : 'end'}">✎ Continue RUN ${g.n}</button>`).join('')
          + mids.map((g) => `<button class="ib" type="button" data-rt="pass" data-n="${g.n}">RUN ${g.n} only passes</button><button class="ib" type="button" data-rt="splithere" data-n="${g.n}">✂ Split RUN ${g.n} here</button>`).join('')
          + near.map((g) => `<button class="ib" type="button" data-rt="attach" data-n="${g.n}">Put on RUN ${g.n}</button>`).join('')
          + (pole && e.kind !== 'Closure' ? '<button class="ib" type="button" data-rt="clo">＋ Closure</button>' : '')
          + (pole && !['Closure', 'NAP', 'LCP', 'Dummy NAP'].includes(e.kind) ? '<button class="ib" type="button" data-rt="dn">＋ Dummy NAP</button>' : '')
          + `<button class="ib" type="button" data-rt="newhere">＋ New cable here</button><button class="ib" type="button" data-rt="spans">Spans ›</button></div>`;
      } else if (f) {
        const info = R && R.fib ? R.fib.list.find((x) => x.n === f.n) : null;
        h += `<div class="rt-row">${seg}<button class="rt-fname" type="button" data-rt="pop" data-p="cab" aria-label="Cable of RUN ${f.n}: ${hEsc(fibCabName(f))}. Change it for the whole cable"><i class="${f.ex ? 'ex' : ''}" style="background:${fibColor(f)};color:${fibColor(f)}"></i>RUN ${f.n} <u>${hEsc(fibCabShort(f))} ▾</u></button>${undoB}<button class="ib" type="button" data-rt="cancel" id="rtCancel" aria-label="Cancel RUN ${f.n}: take back what you changed since you started it" title="Cancel">✕</button><button class="ib primary" type="button" data-rt="finish" id="rtFinish" aria-label="Finish RUN ${f.n}" title="Finish (Esc)">✓</button></div>`
          + `<div class="rt-row"><div class="rt-meta grow" id="rtLive">${f.path.length} point${f.path.length === 1 ? '' : 's'}${info ? ` · ${fmtLen(info.len || 0)}` : ''}</div>${snapB}<button class="ib" type="button" data-rt="tools" aria-label="RUN ${f.n}: details (ends, side, Reverse) and the list of cables">⋯</button></div>`;
      } else if (pk && pk.n != null) { // (stage 36, item 128) a RUN picked: its ends, length, size, AE / UG; Extend, Split, Details, Delete
        const g = all.find((x) => x.n === pk.n), info = R && R.fib ? R.fib.list.find((x) => x.n === g.n) : null, spl = rtSplit === g.n;
        h += `<div class="rt-row"><button class="rt-fname" type="button" data-rt="pop" data-p="cab" aria-label="Cable of RUN ${g.n}: ${hEsc(fibCabName(g))}. Change it for the whole cable"><i class="${g.ex ? 'ex' : ''}" style="background:${fibColor(g)};color:${fibColor(g)}"></i>RUN ${g.n} <u>${hEsc(fibSay(g))} ▾</u></button>${undoB}<button class="ib" type="button" data-rt="unpick" id="rtUnpick" aria-label="Close" title="Close (Esc)">✕</button></div>`
          + `<div class="rt-meta rt-wrap" id="rtLive">${spl ? `<b>Tap the pole to split RUN ${g.n} at</b>` : `${hEsc(endSay(g, 'from', by))} → ${hEsc(endSay(g, 'to', by))} · ${fmtLen(info ? info.len || 0 : 0)}`}</div>`
          + `<div class="rt-acts"><button class="ib" type="button" data-rt="ext" data-n="${g.n}">✎ Extend</button><button class="ib" type="button" data-rt="split" data-n="${g.n}" aria-pressed="${spl}"${g.path.length > 2 ? '' : ' disabled'}>✂ Split</button>${spanSel ? '<button class="ib" type="button" data-rt="spanx">Span ›</button>' : ''}<button class="ib" type="button" data-rt="det" data-n="${g.n}">Details</button><button class="ib danger" type="button" data-rt="del" data-n="${g.n}">${rtDelArm === g.n ? 'Tap again to delete' : 'Delete'}</button></div>`
          + gapRows(GP.filter((q) => q.A.n === g.n || (q.B && q.B.n === g.n)));
      } else if (pk) { // (stage 36, item 128) the spans of a cable on no RUN, picked: Make cable, Delete
        const g = LG.find((x) => x.cab === pk.loose), dk = `L:${g.cab}`;
        h += `<div class="rt-row"><span class="rt-fname"><i class="loose" style="color:${(CAB[g.cab] || {}).css || '#868e96'}"></i>${hEsc(cabSay(g.cab))}</span>${undoB}<button class="ib" type="button" data-rt="unpick" id="rtUnpick" aria-label="Close" title="Close (Esc)">✕</button></div>`
          + `<div class="rt-meta rt-wrap" id="rtLive">${g.spans.length} span${g.spans.length === 1 ? '' : 's'} · ${fmtLen(g.len)} · not a cable yet</div>`
          + `<div class="rt-acts"><button class="ib primary" type="button" data-rt="mk" data-k="${hEsc(g.cab)}">Make cable</button>${spanSel ? '<button class="ib" type="button" data-rt="spanx">Span ›</button>' : ''}<button class="ib danger" type="button" data-rt="ldel" data-k="${hEsc(g.cab)}">${rtDelArm === dk ? 'Tap again to delete' : 'Delete'}</button></div>`
          + gapRows(GP.filter((q) => q.cab === g.cab));
      } else {
        const stats = R && R.spans.length ? `${R.spans.length} span${R.spans.length === 1 ? '' : 's'} · ${fmtLen(R.total)}${R.cableTotal > R.total + 0.05 ? ` · cable ${fmtLen(R.cableTotal)}` : ''}` : all.length ? `${all.length} cable${all.length === 1 ? '' : 's'}` : 'No cable yet';
        const pin = '<button class="ib pinadd" type="button" data-rt="site" id="rtDrwSite" aria-label="Add Pin: pick what it is (as the map\'s Add Pin), then tap the Drawing where it goes. Hold a site, ODC, pull-off or cross-over to move it" title="Add Pin"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-6.5-5.8-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 15.2 12 21 12 21Z"/><path d="M12 6.8v6M9 9.8h6"/></svg></button>'; // beta 6.7: on the Drawing (beta 6.8: + a proposed pole; beta 6.9: + a pull-off or cross-over; (beta 7.9, Add Pin): the map's list; (stage 36, item 128) in the first row, its words in its label)
        h += `<div class="rt-row"><button class="ib primary rt-new" type="button" data-rt="newcab" id="rtNewCab" aria-label="New cable: pick its type, then draw it or follow the capture order">＋ New cable</button><button class="ib" type="button" data-rt="tools" id="rtCables" aria-label="The list of cables (${all.length}): Continue, type, Details, Delete; and more">Cables · ${all.length}</button>${drwEd ? (rtPairs ? '' : pin) : '<button class="ib" type="button" data-rt="xc" id="rtXcNew" aria-label="Draw an existing cable along the road (for reference; no poles needed)">＋ Existing</button>'}<span class="rt-sp"></span><button class="ib primary" type="button" id="rtDone">Done</button></div>`
          + `<div class="rt-row">${seg}<div class="rt-meta grow" id="rtLive">${rtPairs ? '<b>Linking two poles without a cable:</b> tap a pole, then the next' : stats}</div>${(() => { const l = rtPairs ? '' : cloBtnLabel(cloNeed()); return l ? `<button class="ib clone" type="button" data-clo="need" id="rtCloNeed" aria-label="${hEsc(`${l}: what the plan needs (Plan style › Automatic closures)`)}">${hEsc(l)}</button>` : ''; })()}${pen && !rtPairs ? snapB : ''}${undoB}</div>`; // ((beta 7.59) the button, only while a stretch needs a box) v2.42.24: one way to start a cable; the list of cables ((stage 36, item 128) the totals, not a tip)
        if (!rtPairs) h += rtListHtml(R, all, LG, GP, by); // (stage 36, item 128) what is drawn, listed
      }
    }
    if (rtTools) { bar.innerHTML = ''; bar.hidden = true; $('routeBar').hidden = false; document.body.style.setProperty('--rtbh', deskOn() ? '0px' : `${Math.max(0, Math.round($('routeBar').getBoundingClientRect().height) - 4)}px`); rtPop = null; renderRtPop(); return; } // Route tools in its place (Close: back to the bar)
    bar.innerHTML = h; bar.hidden = false; $('routeBar').hidden = true;
    document.body.style.setProperty('--rtbh', deskOn() ? '0px' : `${Math.round(bar.getBoundingClientRect().height)}px`);
    renderRtPop();
  }
  function renderRtPop() {
    const pn = fibAdd != null ? fibAdd : rtPick && rtPick.n != null ? rtPick.n : null, el = $('rtPop'), f = pn != null ? fibers().find((x) => x.n === pn) : null; // ((stage 36, item 128) or the cable picked)
    if (!routeMode || !rtPop || (rtPop === 'cab' && !f)) { el.hidden = true; el.innerHTML = ''; return; }
    const opt = (k, v, t, on, lbl) => `<button class="ib" type="button" data-${k}="${v}" aria-pressed="${!!on}"${lbl ? ` aria-label="${hEsc(lbl)}"` : ''}>${hEsc(t)}</button>`;
    const snaps = `<div class="lbl">SNAP TO POLES WITHIN</div><div class="rt-opts">${SNAP_CH.map((v) => opt('snap', v, v === 'auto' ? `Auto (${Math.max(5, Math.min(25, Math.round(24 * mPerPx())))} m now)` : `${v} m`, snapPref() === v)).join('')}</div>`;
    const picker = (sp, pre) => `<div class="rt-seg" role="group" aria-label="Proposed or existing cable">${opt(`${pre}kind`, 'p', 'Proposed', !sp.ex)}${opt(`${pre}kind`, 'e', 'Existing', sp.ex)}</div>`
      + (!sp.ex ? CAB_GROUPS.map(([g, t]) => `<div class="lbl2">${hEsc(t)}</div><div class="rt-opts">${cabEnt(sp.cab).filter(([, c]) => c.fam === g).map(([k, c]) => opt(`${pre}cab`, k, c.short, sp.cab === k, c.label)).join('')}</div>`).join('') // v2.42.24: by family
        : `<div class="lbl">EXISTING CABLE SIZE</div><div class="rt-opts">${EX_SIZES.map((c) => opt(`${pre}cores`, c, `${c}C`, sp.cores === c)).join('')}<span class="rt-other"><input id="${pre}CoreIn" type="number" inputmode="numeric" min="2" max="1728" placeholder="Other" aria-label="Other size, in cores" value="${EX_SIZES.includes(sp.cores) ? '' : sp.cores}"><button class="ib" type="button" data-coreset="${pre}">C ✓</button></span></div><p class="rt-note">Existing: drawn dashed on the map, the Drawing and the DXF with its size; left out of the BOQ, the cable lengths, the loops and the hardware.</p>`);
    // beta 6.7: a new UG cable: how it is laid and its conduit (the defaults marked: HDD for air-blown fiber, open trench for conventional UG; 2 runs of 114.3 mm)
    const ugBlock = (sp, pre) => { if (sp.ex || !isUG(sp.cab)) return ''; const u = ugOf({ cab: sp.cab, ugm: sp.ugm, cd: sp.cd, cdr: sp.cdr }), d = ugDefM(sp.cab);
      return `<div class="lbl">LAID BY</div><div class="rt-opts" role="group" aria-label="How the UG cable is laid">${UG_METHODS.map(([k, t, l]) => opt(`${pre}ugm`, k, `${t}${k === d ? ' ·' : ''}`, u.m === k, `${l}${k === d ? ' (the default for this cable)' : ''}`)).join('')}</div>`
        + `<div class="lbl">CONDUIT (AS THE CEF PLAN)</div><div class="rt-opts" role="group" aria-label="Conduit size">${UG_CDS.map((c) => opt(`${pre}cd`, c, `${c} mm`, u.cd === c, `${c} mm conduit`)).join('')}</div><div class="rt-opts" role="group" aria-label="Conduit runs">${[1, 2].map((r) => opt(`${pre}cdr`, r, r === 1 ? '1 run' : '2 runs', u.cr === r)).join('')}</div>`
        + `<p class="rt-note">${hEsc(ugTxt(u))}. The default (·) for ${d === 'hdd' ? 'air-blown fiber: HDD' : 'a conventional UG cable: open trench'}, 2 runs of 114.3 mm. Counted so in the PMI and each sheet's BOQ; a trenched cable's road crossings are HDD.</p>`; };
    let h = '';
    if (rtPop === 'cab') h = `<div class="lbl">CABLE OF RUN ${f.n} · THE WHOLE CABLE</div>${picker({ cab: f.cab, ex: !!f.ex, cores: exCores(f) }, 'f')}${ugBlock(f, 'f')}`;
    else if (rtPop === 'newcab') { const q = rtSheet || {}, sp = nextSpec(), cap = !q.from && !q.seq; // v2.42.24: the New cable sheet
      h = `<div class="lbl">NEW CABLE · RUN ${nextFibN()}${q.seq ? ` · ALONG THE ${q.seq.length} POLES DRAWN` : q.from ? ` · FROM ${hEsc(fibName(q.from).toUpperCase())}` : ''}</div>${picker(sp, 'n')}${ugBlock(sp, 'n')}`
        + (cap ? `<div class="rt-how" role="radiogroup" aria-label="How"><label><input type="radio" name="rtHow" value="draw"${q.how !== 'cap' ? ' checked' : ''}> Draw it on the map: tap the poles, or drag along them</label><label><input type="radio" name="rtHow" value="cap"${q.how === 'cap' ? ' checked' : ''}> Follow the capture order: the poles in the order you surveyed them (a RUN for each stretch)</label>${rtWayLbl(q)}${isOdn() ? `<label><input type="radio" name="rtHow" value="link"${q.how === 'link' ? ' checked' : ''}> Link like a planner: along the roads from the OLT to your NAPs (a proposal you accept)</label><label><input type="radio" name="rtHow" value="auto"${q.how === 'auto' ? ' checked' : ''}> Auto design: the LCPs and closures too (a proposal you accept)</label>` : ''}</div>` : q.from ? `<div class="rt-how" role="radiogroup" aria-label="How"><label><input type="radio" name="rtHow" value="draw"${q.how !== 'way' ? ' checked' : ''}> Draw it on the map: tap the next pole, or drag along them</label>${rtWayLbl(q)}</div>` : '')
        + `<div class="rt-acts rt-end"><button class="ib" type="button" data-ns="cancel">Cancel</button><button class="ib primary" type="button" data-ns="start" id="rtSheetStart">${q.seq ? 'Save this cable' : 'Start'}</button></div>`; }
    else if (rtPop === 'snap') h = snaps;
    else if (rtPop === 'new') h = `<div class="lbl">NEXT FIBER · CABLE</div>${picker(nextSpec(), 'n')}`;
    el.innerHTML = h; el.hidden = false; el.classList.toggle('rtsheet', rtPop === 'newcab'); // (v2.42.24: the New cable sheet: taller, its buttons always in sight)
  }
  /** beta 6.7: the UG cable in the bar: how it is laid, its conduit (ch: { ugm } | { cd } | { cdr }), with Undo. */
  function rtSetUg(ch) {
    const F = fibers(), pn = fibAdd != null ? fibAdd : rtPick && rtPick.n != null ? rtPick.n : null, f = pn != null ? F.find((x) => x.n === pn) : null; if (!f || f.ex || !isUG(f.cab)) return; // ((stage 36, item 128) or the cable picked)
    const was = ugTxt(ugOf(f)); routeUndo.push(routeSnap()); Object.assign(f, ch); const now = ugTxt(ugOf(f));
    if (now === was) { routeUndo.pop(); renderRtPop(); return; }
    setRoute(null, F); if (fibAdd != null) fibTouched = true; toast(`RUN ${f.n}: ${now}`, 3000); renderRtPop(); routeRefresh();
  }
  /** The whole fiber's cable: proposed (its cable; spans on each step) or existing (any size; drawn only, no spans of its own). */
  function rtSetCable(ch, n0) {
    const n = n0 != null ? n0 : fibAdd != null ? fibAdd : rtPick && rtPick.n != null ? rtPick.n : null; if (n == null) return; /* (v2.42.24: or a cable in the list; (stage 36, item 128) or the one picked) */ const F = fibers(), f = F.find((x) => x.n === n); if (!f) return;
    const was = fibCabName(f), wasEx = !!f.ex; let L2 = null;
    const nf = { ...f, ...ch }; if (fibCabName(nf) === was && !!nf.ex === wasEx) { rtPop = null; renderRtPop(); return; }
    routeUndo.push(routeSnap()); const fam0 = ugDefM(f.cab); Object.assign(f, ch); if (f.ex) f.cores = exCores(f); else delete f.cores;
    if ('cab' in ch && ugDefM(f.cab) !== fam0) delete f.ugm; // (beta 6.7: air-blown ↔ conventional UG: its method back to that cable's default)
    if (f.ex && !wasEx) { const hop = (g) => new Set(g.path.slice(1).map((x, i) => spanKey(g.path[i], x))), mine = hop(f), others = new Set(F.filter((g) => g !== f && !g.ex).flatMap((g) => [...hop(g)])); L2 = links().filter((l) => !(mine.has(spanKey(l[0], l[1])) && !others.has(spanKey(l[0], l[1])) && !(Array.isArray(l[3]) && l[3].length))); }
    else if (!f.ex) L2 = linksFor(f.path, f.cab);
    setRoute(L2, F); if (n0 == null && fibAdd != null) fibTouched = true; toast(`RUN ${f.n}: ${was} → ${fibCabName(f)}, the whole cable`, 3000);
    if ((ch.ex === undefined || 'cab' in ch || 'cores' in ch) && !('cab' in ch && !f.ex && isUG(f.cab))) rtPop = null; routeRefresh(); // (beta 6.7: a UG cable picked: its method and conduit in view)
  }
  $('rtBar').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; if (e.detail) b.blur(); // (a pointer's click: Space stays the map's; the keyboard keeps its focus)
    if (b.id === 'rtUndo') { rtUndo(); return; }
    if (b.id === 'rtDone') { setRouteMode(false); return; }
    const a = b.dataset.rt, n = +b.dataset.n, F = fibers(), g = F.find((x) => x.n === n), id = routeSel; if (!a) return;
    if (a === 'mode') { rtSetPen(b.dataset.v === 'draw', [id]); return; } // v2.42.22
    if (a === 'confcancel') { rtConfCancel(); return; }
    if (a === 'pop') { rtPop = rtPop === b.dataset.p ? null : b.dataset.p; renderRtPop(); return; }
    if (a === 'finish') { rtFinish(); return; }
    if (a === 'cancel') { rtCancel(); return; } // v2.42.24
    if (a === 'newcab') { rtOpenSheet({}); return; }
    if (a === 'xc') { xcStart(null); return; } // (stage 11, existing cable) Draw an existing cable
    if (a === 'site') { drwSiteAsk(); return; } // beta 6.7: on the Drawing
    if (a === 'tools') { rtTools = !rtTools; if (rtTools && fibAdd != null) fibSel = fibAdd; const w = routeSel; if (!rtTools && rtPenOn()) routeSel = null; routeRefresh([w]); return; } // (v2.42.22: the route check's rings with it)
    if (a === 'fib' && g) { rtActivate(g.n, 'end'); routeRefresh(); return; }
    if (a === 'askno') { const q = rtPend.shift(); if (q) rtAskedAt(q.id); routeRefresh(); return; } // ((stage 36, item 132) for this meeting: what meets there now)
    if (a === 'askclo' || a === 'askdn') { const q = rtPend[0]; if (q) rtAskConf(q.id, a === 'askdn' ? 'dn' : 'clo', 'ask'); return; } // v2.42.22: zoom in, a second tap adds it
    if (a === 'askjoin') { const q = rtPend[0]; if (q) rtJoinAt(q.id); return; } // ((stage 38, item 147) the same cable: one cable, no closure)
    if (a === 'unsel') { routeSel = null; routeRefresh([id]); return; }
    if (a === 'cont' && g) { if (fibAdd != null && fibAdd !== g.n) rtFinish(true); rtStart(g.n, b.dataset.w); rtSetPen(true, [id]); return; }
    if (a === 'newhere') { if (fibAdd != null) rtFinish(); rtPenSet(); rtOpenSheet({ from: id }); return; } // v2.42.24: the New cable sheet from this pole
    if (a === 'spans') { rtTools = true; routeRefresh([id]); return; }
    // (stage 36, item 128) a cable picked: in the list, its card's Extend, Split, Details, Delete; the spans on no RUN: Make cable, Delete; a gap: Join
    if (a === 'pick' && g) { rtPickSet({ n: g.n }); rtShowCable(g); return; }
    if (a === 'lpick') { rtPickSet({ loose: b.dataset.k }); return; }
    if (a === 'unpick') { rtPickSet(null); return; }
    if (a === 'mk') { rtMakeCable(b.dataset.k); return; }
    if (a === 'join') { rtJoinGap(b.dataset.a, b.dataset.p, b.dataset.b); return; }
    if (a === 'ext' && g) { rtStart(g.n, 'end'); rtPenSet(); routeSel = null; spanSel = null; routeRefresh(g.path.slice(-1)); rtHint(`RUN ${g.n}: tap the next pole, or drag from its end`, 2500); return; }
    if (a === 'split' && g) { rtSplit = rtSplit === g.n ? null : g.n; renderRtBar(lastR || routeModel()); return; }
    if (a === 'splithere' && g && id) { rtSplitAt(g.n, id); return; }
    if (a === 'det' && g) { rtTools = true; fibSel = g.n; routeRefresh(); requestAnimationFrame(() => { const c = $('rbFib'); if (c && !c.hidden) c.scrollIntoView({ block: 'nearest' }); }); return; }
    if (a === 'spanx') { rtTools = true; routeRefresh(); return; }
    if (a === 'del' || a === 'ldel') { const k = a === 'del' ? n : `L:${b.dataset.k}`; if (a === 'del' && !g) return;
      if (rtDelArm !== k) { rtDelArm = k; clearTimeout(rtDelT); rtDelT = setTimeout(() => { if (rtDelArm === k) { rtDelArm = null; if (routeMode) renderRtBar(lastR || routeModel()); } }, 3500); renderRtBar(lastR || routeModel()); return; }
      rtDelArm = null; if (a === 'del') deleteCable(n); else rtLooseDel(b.dataset.k); return; }
    if (a === 'xcedit') { const c = xcList(S.project).find((x) => x.id === b.dataset.id); if (c) xcStart(c, null); return; }
    if ((a === 'clo' || a === 'dn') && id) { rtAskConf(id, a, 'pole'); return; }
    if ((a === 'pass' || a === 'attach') && g && id) {
      if (a === 'pass' && g.path.length <= 2) { toast('A cable needs two points', 2500); return; }
      routeUndo.push(routeSnap()); const L2 = a === 'pass' ? rtPassOff(g, id, F) : rtAttach(g, id, F); setRoute(L2, F); routeRefresh([id]);
    }
  });
  $('rtPop').addEventListener('change', (e) => { if (e.target.name === 'rtHow' && rtSheet) rtSheet.how = e.target.value; }); // v2.42.24
  $('rtPop').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; if (e.detail) b.blur(); const d = b.dataset, el0 = $('rtPop');
    if (d.snap != null) { S.routeSnap = d.snap === 'auto' ? 'auto' : +d.snap; persist(); toast(`Snap: ${snapLbl()}`, 1800); if (rtPop === 'snap') rtPop = null; renderRtBar(lastR || routeModel()); return; }
    if (d.fkind) { rtSetCable({ ex: d.fkind === 'e' }); rtPop = 'cab'; renderRtPop(); return; }
    if (d.fcab) { rtSetCable({ ex: false, cab: d.fcab }); return; }
    if (d.fugm || d.fcd || d.fcdr) { rtSetUg(d.fugm ? { ugm: d.fugm } : d.fcd ? { cd: d.fcd } : { cdr: +d.fcdr }); return; } // beta 6.7
    if (d.nugm || d.ncd || d.ncdr) { setNext(d.nugm ? { fibUgm: d.nugm } : d.ncd ? { fibCd: d.ncd } : { fibCdr: +d.ncdr }); renderRtPop(); return; } // beta 6.7: the next UG cable's
    if (d.fcores) { rtSetCable({ ex: true, cores: +d.fcores }); return; }
    const ready = () => { fibNew = false; rtPop = null; routeRefresh(); }; // (v2.42.22: the next line or tap with no fiber in the bar starts it)
    if (d.nkind) { setNext({ fibEx: d.nkind === 'e' }); renderRtPop(); return; }
    if (d.ns) { if (d.ns === 'start') { const r = el0.querySelector('input[name="rtHow"]:checked'); rtSheetStart(r ? r.value : 'draw'); } else { rtSheetClose(); routeRefresh(); } return; } // v2.42.24: the New cable sheet
    if (d.ncab) { setNext({ cable: d.ncab, fibEx: false, ...(ugDefM(d.ncab) !== ugDefM(cableSel()) ? { fibUgm: '' } : {}) }); renderCableSel(); /* (beta 6.7: air-blown ↔ conventional: the method back to its default) */ if (rtPop === 'newcab') renderRtPop(); else ready(); return; }
    if (d.ncores) { setNext({ fibEx: true, fibCores: +d.ncores }); if (rtPop === 'newcab') renderRtPop(); else ready(); return; }
    if (d.coreset) { const inp = $(`${d.coreset}CoreIn`), v = Math.round(+inp.value); if (!(v >= 2 && v <= 1728)) { toast('Type the number of cores, 2 to 1728', 2500); inp.focus(); return; }
      if (d.coreset === 'f') rtSetCable({ ex: true, cores: v }); else { setNext({ fibEx: true, fibCores: v }); if (rtPop === 'newcab') renderRtPop(); else ready(); } }
  });
  $('rtPop').addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input[type=number]')) { e.preventDefault(); const b = e.target.parentElement.querySelector('[data-coreset]'); if (b) b.click(); } });
  $('rbToolsClose').addEventListener('click', () => { rtTools = false; const w = routeSel; if (rtPenOn()) routeSel = null; routeRefresh([w]); }); // (✎: back to drawing, no pole's options)
  $('rbUndo').addEventListener('click', () => rtUndo()); $('rbDone').addEventListener('click', () => setRouteMode(false)); // (Route tools: as before)
  $('rbPairs').addEventListener('change', () => { rtPairs = $('rbPairs').checked; if (rtPairs) rtFinish(true); fibStartAt = null; fibNew = false; routeSel = null; routeRefresh(); toast(rtPairs ? 'Tap a pole, then the next pole, to link a span without a cable. Untick to draw again.' : 'Drawing again (✎)', 2500); });

