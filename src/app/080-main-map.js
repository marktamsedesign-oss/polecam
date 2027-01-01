  /* ================= main map ================= */
  const map = L.map('map', { zoomControl: false, attributionControl: true, maxZoom: 21, keyboard: false }); // v2.42.27: keyboard: the keys below (deskKeys)
  map.attributionControl.setPrefix(false);
  let mainBase = baseLayer(S.base, 'main').addTo(map);
  map.createPane('refPane'); map.getPane('refPane').style.zIndex = 350; map.getPane('refPane').style.pointerEvents = 'none'; // under the pins, never catches taps
  const refLayer = L.layerGroup().addTo(map), refLabels = L.layerGroup().addTo(map);
  const poleLayer = L.layerGroup().addTo(map);
  map.createPane('gpsPane'); map.getPane('gpsPane').style.zIndex = 402; map.getPane('gpsPane').style.pointerEvents = 'none'; // (beta 7.53) its own pane: it stays when the project you work on is unticked in the Globe view
  const gpsLayer = L.layerGroup().addTo(map);
  if (S.view) map.setView([S.view.lat, S.view.lon], S.view.z); else map.setView([12.3, 122.6], 6);
  map.on('moveend', () => { const c = map.getCenter(); S.view = { lat: c.lat, lon: c.lng, z: map.getZoom() }; persist(); });
  const labelsFor = () => map.getContainer().classList.toggle('hide-labels', map.getZoom() < 16);
  map.on('zoomend', labelsFor); labelsFor();
  /* v2.42.26: the slow-step recorder: any block of work of 2 s or more goes into the app log with what was being done and the map's
     state; and when the app stopped while on the screen (closed by the browser as not answering, or ended by the phone), the next start
     says so in the log with the last step. Settings › App log › send it to support. */
  map.on('movestart', () => { lastAct = 'moving the map'; }); map.on('zoomstart', () => { lastAct = 'zooming the map'; });
  try { new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (e.duration >= 2000) LOG.warn('slow.step', { ms: Math.round(e.duration), during: lastAct, zoom: map.getZoom(), pins: pinMarkers.size, labels: document.querySelectorAll('#map .leaflet-tooltip').length }); })).observe({ type: 'longtask' }); } catch (e) { /* not on this browser */ }
  { const AK = `${STORE}.alive`;
    try { const prev = JSON.parse(localStorage.getItem(AK) || 'null'); if (prev && prev.vis && !prev.clean && Date.now() - prev.t < 7 * 864e5) LOG.warn('app.stopped', { at: new Date(prev.t).toISOString(), during: prev.act, note: `the app stopped while on the screen (closed as not answering, or ended by the ${DEV})` }); } catch (e) { /* none */ }
    const beat = (clean) => { try { localStorage.setItem(AK, JSON.stringify({ t: Date.now(), act: lastAct, vis: document.visibilityState === 'visible', clean: !!clean })); } catch (e) { /* storage blocked */ } };
    beat(false); setInterval(() => beat(false), 5000); document.addEventListener('visibilitychange', () => beat(false)); window.addEventListener('pagehide', () => beat(true)); }

  const TYPE_COLORS = ['#e8590c', '#1971c2', '#2b8a3e', '#9c36b5', '#c2255c', '#0c8599', '#5c940d', '#495057'];
  const typeColor = (t) => { const names = typeNames(), i = names.indexOf(t); return TYPE_COLORS[(i < 0 ? names.length : i) % TYPE_COLORS.length]; };

  /* v2.42.19: the map's pins by record id, their look and their label, so a tap in Route restyles only the pins that changed */
  const pinMarkers = new Map(); let pinShownSel = null;
  /* v2.42.26: only the labels near the screen are on the map (the poles' IDs, the span lengths), within half a screen round it, and none
     below zoom 16 (they are hidden there): moving round a big project no longer moves hundreds of labels at every step, which kept a
     phone so busy that the browser closed the page as not answering (RESULT_CODE_HUNG). Done again each time the map stops. */
  let spanLbls = [];
  function labelCull() {
    try {
      const show = map.getZoom() >= 16, b = map.getBounds().pad(0.5); let RR = null; const getR = () => RR || (RR = lastR || routeModel());
      pinMarkers.forEach((m) => { if (!m._tipO || !poleLayer.hasLayer(m)) return; const on = show && b.contains(m.getLatLng()), has = !!m.getTooltip();
        if (on && !has) m.bindTooltip(pinTip(m._tipP, getR()), m._tipO); else if (!on && has) m.unbindTooltip(); });
      spanLbls.forEach(({ ll, mk }) => { const on = show && b.contains(ll), has = routeLayer.hasLayer(mk); if (on && !has) routeLayer.addLayer(mk); else if (!on && has) routeLayer.removeLayer(mk); });
    } catch (e) { /* (early in the start: the route's layer not made yet) */ }
  }
  const pinLook = (p, sel) => { const acc = p.kind === 'acceptance', el = elemOf(p), xh = !acc && !!xHid && xHid.has(p.id); return { radius: sel ? 12 : acc && el !== 'Pole' ? 10 : 8, weight: sel ? 4 : !acc && p.status === 'New' ? 3 : 2,
    color: sel ? '#17202a' : acc && el !== 'Pole' ? '#17202a' : !acc && pinCol(p) ? pinCol(p) : !acc && p.status === 'Proposed' ? '#e03131' : !acc && p.status === 'New' ? '#17202a' : '#fff',
    dashArray: xh && !sel ? '2 3' : !acc && p.status === 'Proposed' && !sel ? '3 3' : null, opacity: xh ? 0.6 : 1, // (Hide: a pole left out of the exports, faded)
    fillColor: acc ? STATUS_COLORS[recStatus(p)] : pinCol(p) || typeColor(p.poleType), fillOpacity: xh ? 0.25 : !acc && p.status === 'Proposed' ? 0.5 : 1 }; };
  const pinTip = (p, R) => { const acc = p.kind === 'acceptance', n = acc ? openCount(p) : 0, role = R && R.poles[p.id] && (R.poles[p.id].role === 'Angle' ? ` · ${Math.round(R.poles[p.id].deflection)}°` : R.poles[p.id].role === 'Junction' ? ' · junction' : '');
    return `${C.xmlEsc(recName(p) || '(no ID)')}${acc && n ? ` · ${n} open` : ''}${role || ''}`; };
  /** v2.42.19: a tap in Route: the route and its bar again, and only the pins whose look changed (the one selected before, the one
      now, the ends of a span linked or unlinked): not every pin and label of the project (on 260 points that took 70–450 ms a tap). */
  function routeRefresh(ids) {
    const R = drawRoute(), by = new Map(projPoints().map((p) => [p.id, p]));
    new Set([pinShownSel, routeSel, ...(ids || [])].filter(Boolean)).forEach((id) => {
      const m = pinMarkers.get(id), p = by.get(id); if (!m || !p) return;
      const sel = routeMode && id === routeSel;
      if (m.setStyle) { const o = pinLook(p, sel); m.setStyle(o); m.setRadius(o.radius); if (sel && m.bringToFront) m.bringToFront(); }
      else { const e = m.getElement && m.getElement(), s = e && e.querySelector('.svsym, .svpin'); if (s) s.classList.toggle('sel', sel); }
      if (m.getTooltip && m.getTooltip() && R) m.setTooltipContent(pinTip(p, R));
    });
    pinShownSel = routeMode ? routeSel : null;
    renderSummary(projPoints());
  }
  function renderPoles() {
    odnKick(); arDraw(); projOpened(); if (drwRet && drwRet.project !== S.project) drwRetSync(); // v2.42.24 ((beta 7.69) another project: no ‹ Drawing back to the one before)
    poleLayer.clearLayers(); pinMarkers.clear();
    if (routeMode && (isAcc() || routeProj !== S.project)) setRouteMode(false); // v2.42.4: + another project
    $('routeBtn').hidden = isAcc(); $('pinAddBtn').hidden = !S.project || isAcc(); // v2.36
    const R = drawRoute();
    const pts = projPoints(), hidePins = viewHide().pins && !routeMode; // v2.30: pins hidden from the map button (shown while linking the route)
    for (const p of pts) {
      if (hidePins) break;
      const acc = p.kind === 'acceptance', n = openCount(p), sel = routeMode && p.id === routeSel, el = elemOf(p);
      const sy = !acc && (el === 'Site' || el === 'ODC') ? symOfRec(el, p.status, p.siteKind, p.boq, p.poleType) : null; // v2.37: a tower, OLT or ODC shows its model
      const m = sy ? L.marker([p.lat, p.lon], { keyboard: false, icon: L.divIcon({ className: 'svpin-wrap', html: `<span class="svsym${sel ? ' sel' : ''}" style="--c:${pinCol(p) || SV_COLORS[el]}">${symSvg(sy.kind, sy.isNew, 26)}</span>`, iconSize: [32, 32], iconAnchor: [16, 16] }) })
        : !acc && el !== 'Pole' && SV_SHORT[el] // survey element: a labelled square (dashed when proposed / new)
        ? L.marker([p.lat, p.lon], { keyboard: false, icon: L.divIcon({ className: 'svpin-wrap', html: `<span class="svpin${sel ? ' sel' : ''}${p.status === 'Proposed' || p.status === 'New' ? ' new' : ''}" style="--c:${pinCol(p) || SV_COLORS[el]}">${SV_SHORT[el]}</span>`, iconSize: [30, 24], iconAnchor: [15, 12] }) })
        : L.circleMarker([p.lat, p.lon], pinLook(p, sel)); // (v2.42.19: its look in pinLook)
      m._tipO = { permanent: true, direction: 'right', offset: [sy ? 16 : !acc && el !== 'Pole' ? 14 : 8, 0], className: 'pole-label' }; m._tipP = p; // v2.42.26: its label bound near the screen only (labelCull)
      m.on('click', () => { if (arPick) { if (!m.options.bubblingMouseEvents && arPick.surf === 'map') arTap(m.getLatLng()); return; } /* ((beta 7.72, ODN) an area's corners: a pin tapped is a place) */ if (XC) { if (XC.step === 'draw' && !m.options.bubblingMouseEvents) xcTap(m.getLatLng()); return; } /* (stage 11, existing cable) drawing one: a pin tapped is a place on it (a round pin's tap reaches the map's) */ if (!routeMode && jnPick && jnPick.surf === 'map') { jnPickTap(p.id); return; } /* beta 6.9: a pull-off's or cross-over's pole */ if (!routeMode && tmHooks.pinTap && tmHooks.pinTap(p.id)) return; /* v2.43 beta 3: the fix list */ if (hlId && hlId !== p.id && !routeMode) hlClear(); /* v2.42.27: the ring goes when another pole is tapped */ if (!routeMode) lkTap(lkSelf(p)); /* (beta 7.83; 7.86: not a pole's) */ return routeMode ? (Date.now() - rtGestAt < 700 ? null : rtTapAny(p.id)) : visitMode() ? openVisit(p.id) : openEditorFor(p.id); }); // (v2.42.21: a tap the drawing gesture took)
      m.addTo(poleLayer); pinMarkers.set(p.id, m);
    }
    pinShownSel = routeMode ? routeSel : null;
    $('projectName').textContent = S.project ? projBeside(S.project) : 'No project · tap to add'; $('projectName').title = S.project || ''; // ((beta 7.66, B4.3) the site's name for a task with an inner name ((beta 7.69) its badge says the task), its full name in the title)
    if (refFor !== S.project || !refLayer.getLayers().length) drawRef(false);
    if (drw && drw.project !== S.project) { if ($('drawing').hidden || !projPoints().length || !drawOn()) drw = null; else openDrawing(true); } // v2.42.12: the Drawing is of the project chosen (not the one before)
    { const mb = $('modeBadge'), B = taskBadge(); mb.textContent = S.project ? B.t : ''; mb.className = B.c; } // ((beta 7.69) As-Plan, As-Built, Audit or CEF-Plan; no project: no badge)
    $('listLbl').textContent = 'Records';
    const dr = drawOn(); $('drawLbl').textContent = dr ? 'Drawing' : 'Find'; $('drawIco').setAttribute('href', dr ? '#i-draw' : '#i-find'); // v2.28 (B4: "Find" on a computer only)
    $('drawBtn').classList.toggle('navoff', !dr); $('findBtn').hidden = !S.project; // B4: on a phone the Drawing only where it applies; Find on the top bar
    renderSummary(pts); labelCull(); declutterSoon(); if (cefHooks.main) cefHooks.main(); // v2.44: a CEF-Plan project's main screen
    if (typeof drawAreas === 'function') drawAreas();
    renderRefBtn(); // v2.30
    if (tmHooks.poles) tmHooks.poles(); // v2.43 beta 3: the fix list's pins and panel
    nbDraw(); lkSync(); abSync(); lkBar(); // (beta 7.77) an ODN project's NAP boxes, the link highlighted, the area button
    hlDraw(); deskRender(); // v2.42.27: the ring on a found pole; on a computer the Projects pane and the other projects shown
  }
  /** Project status at a glance: the strip above the navigation bar and the figures on the Records screen. */
  function projStats(pts) {
    const acc = isAcc(), st = { total: pts.length, open: 0, rect: 0, ver: 0, ok: 0, items: 0, itemsOpen: 0, itemsRect: 0, itemsVer: 0, notes: 0, long: 0, len: 0 };
    if (acc) {
      pts.forEach((p) => {
        const r = recStatus(p); if (r === 'Open') st.open++; else if (r === 'Rectified') st.rect++; else if (r === 'Verified') st.ver++; else st.ok++;
        (p.defs || []).forEach((d) => { if (d.sev === 'Note') { st.notes++; return; } st.items++; const q = defStatusOf(d); if (q === 'Open') st.itemsOpen++; else if (q === 'Rectified') st.itemsRect++; else st.itemsVer++; });
      });
    } else { const R = routeModel(); st.long = R.spans.filter((x) => x.long).length; st.len = R.spans.reduce((a, x) => a + x.len, 0); }
    return st;
  }
  function renderSummary(pts) {
    renderSummary0(pts);
    const W = pts.length && S.project ? workflowModel() : null, ready = !!(W && W.next && W.next.go === 'complete');
    $('mapSummary').dataset.complete = ready ? '1' : ''; if (W && W.next && W.next.check) splHooks.check(S.project); // ((beta 7.69) the splicing's state, worked out where it shows)
    if (ready) $('sumPills').insertAdjacentHTML('afterbegin', '<span class="pill ok done">✓ Complete</span>'); // every step done but the last: one tap to complete
    stripStep(W);
    if (!$('legend').hidden) renderLegend();
  }
  /* B5: the next step on the strip: "Next: <step>", one plain line, and the step's own button (#sumStep); Records (#sumRecords) on the right.
     No step count and no step list. The survey lines are the owner's; the others are written from workflowModel's steps, for the owner to reword. */
  const STRIP_LINES = {
    'Capture the poles': ['Capture the poles', 'Take a photo of each pole; its pin goes where you stand.', 'Capture'],
    'Site, ODF / ODC and POI': ['Site, ODF / ODC and POI', 'Capture the site, the ODF or ODC, and a closure or handhole: needed to complete.', 'Capture'],
    'Audit the network elements': ['Audit the network elements', 'Photograph the closures, NAPs, ODFs and handholes, with remarks on what you find.', 'Capture'],
    'Site, ODC / ODF, NAP and closures as built': ['Site, ODC / ODF, NAP and closures', 'Photograph the site, the ODC or ODF, the NAPs and the closures used in the build.', 'Capture'],
    'Link the route': ['Link the route', 'Join the poles in the order you captured them.', 'Link the route'],
    'Export the plan drawing': ['Export the plan drawing', 'Make the plan as one PDF, or as AutoCAD files.', 'Make the plan'],
    'Export the Google Earth map': ['Export the Google Earth map', 'Make the KMZ for Google Earth, or the pole list.', 'Export'],
    'Back up the project': ['Back up', 'Save one ZIP of the records and photos.', 'Back up'],
    'Form details': ['Form details', 'The location, the vendor and the representatives, printed on the form.', 'Fill in'],
    'Record the defects': ['Record the defects', 'Photograph each defect and say how serious it is, or No defects found.', 'Capture'],
    'Export the Deficiency List': ['Export the Deficiency List', 'The PDF to sign and the Excel to track the fixes.', 'Export'],
    'Share the PAT KMZ for the defect cleanup': ['Share the PAT KMZ', 'One file with the defect pins and photos, for the contractor.', 'Share KMZ'],
    'Fix each defect and photo it': ['Fix each defect and photo it', 'Go to the nearest pin with an open item.', 'Next defect'],
    'Complete the cleanup': ['Complete the cleanup', 'Every item is fixed: mark the cleanup complete.', 'Complete'],
    'Share the cleanup KMZ for the FAT': ['Share the cleanup KMZ', 'One file with the fixed items and photos, for the inspector.', 'Share KMZ'],
    'Contractor rectifies': ['Contractor rectifies', 'Items still open: the contractor fixes them, or fix one now with a photo.', 'Next pin'],
    'Check and accept each fix': ['Check and accept each fix', 'Accept or reject each fix at its pin.', 'Next pin'],
    'Export the final Deficiency List': ['Export the final Deficiency List', 'The PDF with the verified photos, and the report of the fixes.', 'Export'],
  };
  const STRIP_DONE = { Survey: 'Finish the survey and make the completion report.', PAT: 'Lock the PAT and make the completion report.', FAT: 'Approve the FAT and make the completion report.' };
  let stripRun = null;
  /** o: { title, line, btn, run }, or null: no step part (the totals as before). */
  function stripShow(o) {
    const ms = $('mapSummary'), b = $('sumStep');
    ms.classList.toggle('step', !!o); b.hidden = !o; stripRun = o ? o.run : null;
    if (o) {
      if (o.title != null) $('sumTitle').textContent = o.title;
      if (o.line != null) $('sumSub').textContent = o.line;
      b.textContent = o.btn;
    }
    galSync(); // (beta 7.64) the phone's round button and the Next block of the records follow the strip
  }
  function stripStepOf(W) {
    const pm = pmeta(), cat = W.cat, n = W.next;
    if (cat === 'Survey' && svPurpose() === 'CEF-plan') return null; // (its own line: Tap CEF below to open the plan)
    if (pm.completedAt && ['PAT', 'Cleanup'].includes(cat)) return null; // as #wfNext: the next stage's buttons take over
    if (!n) return { title: cat === 'Survey' ? 'Survey complete' : `${cat === 'FAT' ? 'FAT' : 'Task'} complete`, line: 'Export again after any change.', btn: 'Export again', run: () => closeAll().then(() => $('exportBtn').click()) };
    let [t, line, btn] = n.go === 'complete' ? (cat === 'Cleanup' ? STRIP_LINES[n.t] : ['Complete', STRIP_DONE[cat] || 'Mark the task complete.', 'Complete']) : STRIP_LINES[n.t] || [n.t, n.s, n.label];
    if (n.go === 'route') { const R = routeModel(), mx = pol().maxSpan || 200;
      if (R.spans.length && R.long) line = `${R.long} span${R.long === 1 ? '' : 's'} over ${mx} m: check the route.`;
      else if (R.spans.length && R.off) line = `${R.off} point${R.off === 1 ? '' : 's'} not on the route yet: link ${R.off === 1 ? 'it' : 'them'}.`; }
    const run = n.go === 'complete' ? () => closeAll().then(() => { openProjects(); requestAnimationFrame(() => $('doneBtn').scrollIntoView({ block: 'center' })); }) // (as tapping the strip did)
      : n.go === 'form' ? () => closeAll().then(() => { openProjects(); requestAnimationFrame(() => W.go.form()); }) : () => W.go[n.go]();
    return { title: `Next: ${t}`, line, btn, run };
  }
  function stripStep(W) {
    const ms = $('mapSummary');
    stripIco = ms.classList.contains('go') ? 'i-pin' : stripIcoOf(W); // (beta 7.64) the step's icon, for the Next block of the records
    if (ms.classList.contains('go')) { stripShow({ btn: 'Open the pin', run: () => { const t = nextTarget(); if (t) openVisit(t.r.id, true); else toast('No pin left to visit'); } }); return; } // visit mode: the next pin
    $('sumRecords').title = [$('sumTitle').textContent, $('sumSub').textContent].filter((x) => x && x !== '–').join(' · '); // (the totals: the Records button's tip)
    stripShow(W && S.project ? stripStepOf(W) : null);
  }
  function renderSummary0(pts) {
    const acc = isAcc(), st = projStats(pts), m = pmeta();
    const W = pts.length ? workflowModel() : null;
    const pill = (cls, text) => `<span class="pill ${cls}">${C.xmlEsc(text)}</span>`;
    if (!pts.length) { $('sumTitle').textContent = 'Nothing captured yet'; $('sumSub').textContent = acc ? 'Tap the camera to record the first element' : 'Tap the camera to capture the first pole'; $('sumPills').innerHTML = ''; return; }
    $('mapSummary').classList.remove('go');
    if (acc) {
      $('sumTitle').textContent = `${st.total} element${st.total === 1 ? '' : 's'} · ${st.items} deficienc${st.items === 1 ? 'y' : 'ies'}${st.notes ? ` · ${st.notes} note${st.notes === 1 ? '' : 's'}` : ''}`;
      $('sumSub').textContent = W && W.next ? `Next: ${W.next.t}` : [m.site, m.contractor].filter(Boolean).join(' · ') || 'All steps done';
      if (visitMode()) renderVisitStrip();
      $('sumPills').innerHTML = [st.itemsOpen && pill('bad', `${st.itemsOpen} open`), st.itemsRect && pill('rect', `${st.itemsRect} to verify`), st.itemsVer && pill('ver', `${st.itemsVer} verified`), !st.items && pill('ok', 'All clear')].filter(Boolean).join('');
    } else {
      const R = routeModel(), np = pts.filter((p) => elemOf(p) === 'Pole').length, no = pts.length - np, other = no ? ` · ${no} other` : '';
      $('sumTitle').textContent = R.spans.length ? `${np} pole${np === 1 ? '' : 's'}${other} · route ${fmtLen(st.len)} · ${R.spans.length} span${R.spans.length === 1 ? '' : 's'}` : `${np} pole${np === 1 ? '' : 's'}${other} captured`;
      $('sumSub').textContent = !R.spans.length ? (routePts().length > 1 ? 'Next: link the route (route button)' : 'Capture the next pole to start the route')
        : st.long ? `${st.long} span${st.long === 1 ? '' : 's'} over ${pol().maxSpan || 200} m — check the route` : R.off ? `${R.off} point${R.off === 1 ? '' : 's'} not on the route yet` : W && W.next ? `Next: ${W.next.t}` : 'All steps done';
      $('sumPills').innerHTML = !R.spans.length ? '' : st.long ? pill('bad', `${st.long} long`) : R.off ? pill('note', `${R.off} unlinked`) : pill('ok', 'Spans OK');
    }
  }
  $('sumRecords').addEventListener('click', () => $('listBtn').click()); // B5
  /* (beta 7.64, gallery button) The owner (third interface demo): "this thing takes so much space especially on mobile"; "The icon must be like a
     photo gallery icon not a camera since i think will confuse the user"; "i want a number on the icon stating how many captures already done by
     the user on the that project"; "Remove the guide and let the user start capture by himself"; "I do not want a additonal text that covers the
     map". On a phone or a tablet (no body.deskpane) the strip shows none of its words (index.html): #sumIcon, in the strip, is a round button
     with a photo gallery, the number of captures (#sumCount: projPoints().length, as the records list counts them, a coworker's shared ones
     too; none at 0; 99+) and the state's colour (data-state: step, ready, visit, none). A tap opens the records, the next step at their top
     (#listNext: the strip's own words and step, #listNextStep with the step's icon, running stripRun). A computer keeps the strip as it was.
     What the strip says and does (STRIP_LINES, stripStepOf, renderVisitStrip, workflowModel) is not changed. */
  var stripIco = '', galWas = null, galFrom = false; // (var: the strip may be drawn before this line has run)
  /** The icon of the next step's button (a symbol of index.html): the camera for a capture step, the route, the plan, the backup's box… */
  function stripIcoOf(W) {
    const n = W && W.next; if (!n) return 'i-export'; // (no step left: Export again)
    if (n.ico) return n.ico; // ((beta 7.69) the CEF plan's and the splicing details': the Drawing's own)
    if (n.go === 'export') return n.t === 'Export the plan drawing' ? 'i-draw' : 'i-export';
    return { capture: 'i-cam', route: 'i-route', backup: 'i-inbox', complete: 'i-check', form: 'i-pdf', share: 'i-map', next: 'i-pin', records: 'i-list', cef: 'i-cef', cefx: 'i-cef', fat: 'i-flag' }[n.go] || 'i-chev';
  }
  function galSync() {
    const ms = $('mapSummary'), g = $('sumIcon'); if (!g) return;
    const on = !!S.project, n = on ? projPoints().length : 0, go = ms.classList.contains('go'), ready = ms.dataset.complete === '1';
    const st = !on ? 'none' : go ? 'visit' : ready ? 'ready' : stripRun || !n ? 'step' : 'none'; // (a new project: its first capture is the step to do)
    const title = $('sumTitle').textContent, btn = $('sumStep').textContent, next = stripRun ? (/^Next: /.test(title) ? title.slice(6) : btn) : '';
    ms.classList.toggle('noproj', !on);
    g.dataset.state = st; g.dataset.count = String(n);
    g.setAttribute('aria-label', `Records and photos: ${n} captured.${next ? ` Next: ${next}` : ''}`); g.title = `Records and photos (${n})`;
    const c = $('sumCount'); c.textContent = !n ? '' : n > 99 ? '99+' : String(n); c.hidden = !n;
    { const r = $('sumRecN'); if (r) { r.textContent = !n ? '' : n > 999 ? '999+' : String(n); r.hidden = !n; } $('sumRecords').setAttribute('aria-label', n ? `Open the records of this project: ${n} captured` : 'Open the records of this project'); } // ((beta 7.65, the owner: "count on the computer's strip: yes", "count includes coworkers' records: yes") the same number on the strip's Records
    if (galWas && galWas[0] === S.project && galWas[1] === 0 && n > 0) { c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } // the first capture: a short pop
    galWas = [S.project, n];
    const L = $('listNext'), show = on && !!stripRun; L.hidden = !show;
    if (!show) return;
    L.dataset.state = st === 'none' ? 'step' : st;
    $('listNextTitle').textContent = title; $('listNextSub').textContent = $('sumSub').textContent;
    const b = $('listNextStep'), ico = stripIco || 'i-chev';
    b.dataset.ico = ico; b.querySelector('use').setAttribute('href', `#${ico}`); b.querySelector('span').textContent = btn;
  }
  $('sumIcon').addEventListener('click', () => { galFrom = true; if (S.listView !== 'photos') { S.listView = 'photos'; persist(); } $('listBtn').click(); }); // ((beta 7.64) always on Photos)
  $('listNextStep').addEventListener('click', async () => { const run = stripRun; if (!run) return; await closeAll(); run(); }); // (the records close first: the step is on the map or another screen)
  $('sumStep').addEventListener('click', () => { if (stripRun) stripRun(); });
  { const ms = $('mapSummary'), sumH = () => { const h = ms.offsetHeight; document.documentElement.style.setProperty('--sumh', `${h || 60}px`); }; // B5: the map buttons sit above the strip, whatever its height
    if (window.ResizeObserver) new ResizeObserver(sumH).observe(ms); else addEventListener('resize', sumH); }
  $('mapSummary').addEventListener('click', (e) => {
    if (e.target.closest && e.target.closest('button')) return; // (B5: its buttons do their own; a tap on its words does what it did)
    if ($('mapSummary').dataset.complete === '1') { openProjects(); requestAnimationFrame(() => $('doneBtn').scrollIntoView({ block: 'center' })); return; } // ready to complete
    const t = visitMode() && nextTarget(); if (t) openVisit(t.r.id, true); else $('listBtn').click();
  });
  /* ================= v2.28: the bar's Drawing (As-Plan / As-Built) or Find (every other project) ================= */
  const drawOn = () => !!S.project && !isAcc() && BOQ_PURPOSES.includes(svPurpose());
  $('findBtn').addEventListener('click', () => { if (!S.project) { openProjects(); return; } openFind(); }); // B4
  $('drawBtn').addEventListener('click', async () => { if (!S.project) { openProjects(); return; } if (drawOn()) { const g = stack.includes('drawing') ? true : cloGate('drawing'); if (g !== true) await g; await splBoqLoad(S.project); openDrawing(); if (splHooks.remind) splHooks.remind(); } else openFind(); }); // ((beta 7.59) Automatic closures asked first // (beta 4.6: the plans still to make, once)
  /* v2.36: a pin placed on the map by hand (no photo needed): v2.37 a tower or OLT site, or an ODC, with
     its name and colour. It is a survey record like the others: the route links it, the exports and the plan drawing have it
     (drawn exactly where it is placed). A photo can be added later (open the pin → Add photo).
     beta 6.8 (the owner): and a proposed pole, "since some did not take a picture during survey, it will only be plotted during plan
     drawing"; beta 6.9 (the owner): and a pull-off (3 poles) or a cross-over (4 poles) at a corner with no pole.
     (beta 7.9, Add Pin) the owner: "add pin: remove proposed pole name. Just put "Add Pin" and then the user will select which pin it is, either
     new Pole, HH, SB, MH and so on"; "NAP dummy box it should be.. allow other pin to add soon like LCP etc. may be this button can be
     add on the drawing side"; "MAP add Pin is not found". Add Pin, in words on the map (and ＋ Add Pin on the Drawing's route bar),
     asks which kind, in the approved demo's groups, each with the symbol the plan draws for it (symSvg); NEW marks a kind the map had
     no pin for (it was recorded with the camera only), until one is picked on this phone. Each kind is a record the app already has:
     a pole (as before: Proposed in an As-Plan, New in an As-Built, a Globe pole, put on a cable's span it is offered onto that cable,
     ppOnCable; but no PP- number given: an ID typed, or the generic P- number at Save), a pull-off or cross-over (beta 6.9, jnPlaced),
     a closure pin (CL-) and a NAP pin of the kind Dummy NAP or LCP 1x4 ((beta 7.72, ODN) the owner: "Always 1x4"; from stage 39 it asked 1:4, 1:8 or 1:16) (NAP-): they stand on their pole, the nearest pole of the
     route within 30 m, as the Drawing, the plan, the loops and the route check take NAP and closure pins; a handhole, manhole or
     service box (UG_BOXES); a tower or OLT site, an ODC. The closure, NAP and box kinds start Proposed (an As-Built: New; an Audit:
     Existing). Not in the list: a hybrid closure (the app's closure is the hybrid closure: one kind in the plan, the BOQ and the PMI),
     a riser (on its pole's record, AE to UG, or found from the cables: no pin of its own), and in an Audit a dummy NAP box or an LCP
     (their kind is a size, and an Audit keeps no sizes). */
  const PIN_KINDS = [
    ['Poles and corners', [{ k: 'pole', n: 'Pole', sub: 'new', el: 'Pole', pole: true }, { k: 'po', n: 'Pull-off', sub: '3 poles', el: 'Pull-off', pole: true },
      { k: 'co', n: 'Cross-over', sub: '4 poles', el: 'Cross-over', pole: true }]],
    ['On the cable', [{ k: 'cl', n: 'Hybrid closure', sub: 'CL · on its pole', el: 'Closure', nw: true } /* (the owner: one kind of closure, the hybrid closure, named so) */, { k: 'dnap', n: 'Dummy NAP box', sub: 'DN · on its pole', el: 'NAP', boq: { napType: 'Dummy NAP' }, nw: true, size: true },
      { k: 'lcp', n: 'LCP', sub: '1:4 · on its pole', el: 'NAP', boq: { napType: 'LCP 1x4' }, nw: true, size: true }]],
    ['Boxes underground', [{ k: 'hh', n: 'Handhole', sub: 'HH', el: 'Handhole', nw: true }, { k: 'mh', n: 'Manhole', sub: 'MH', el: 'Manhole', nw: true },
      { k: 'sb', n: 'Service box', sub: 'SB', el: 'Service box', nw: true }]],
    ['Sites', [{ k: 'tower', n: 'Tower', sub: 'site', el: 'Site', site: 'Tower' }, { k: 'odc', n: 'ODC', sub: 'cabinet', el: 'ODC' }, { k: 'olt', n: 'OLT', sub: 'site', el: 'Site', site: 'OLT' }]],
  ];
  const PIN_BY = new Map(PIN_KINDS.flatMap(([, L]) => L).map((x) => [x.k, x]));
  /** (beta 7.9, Add Pin) the status a pin of kind x starts with ('' : the survey has none, or its usual one, svDefaultStatus): a pole, pull-off or
      cross-over as before (ppStatus); a tower, OLT or ODC its usual one (Existing is set for the homing site); the others proposed. */
  function pinStatus(x) {
    if (x.el === 'Pole' || JN[x.el]) return ppStatus();
    if (x.el === 'Site' || x.el === 'ODC') return '';
    const L = svStatuses(x.el); return L.includes('Proposed') ? 'Proposed' : L.includes('New') ? 'New' : L[0] || '';
  }
  /** (beta 7.9, Add Pin) the record a pin of kind x opens with (openEditor), less where it is: a pole is a Globe pole (GT, as beta 6.8's) with no
      PP- number given (noPP); a NAP pin its kind (a size: napType). */
  function pinOpts(x) {
    const st = pinStatus(x);
    return { mode: 'new', element: x.el, siteKind: x.site || '', ...(st ? { status: st } : {}), ...(x.el === 'Pole' ? { type: globeType(), noPP: true } : {}), ...(x.boq ? { boq: { ...x.boq } } : {}), pinKind: x.k };
  }
  /** (beta 7.9, Add Pin) "Add Pin: what is it?": the kinds this survey can have (a pole, pull-off or cross-over where poles have a status; a dummy
      NAP box or LCP where sizes are kept), each with its symbol as it will start; where: 'map' (drag the map) or 'draw' (tap the
      Drawing). The kind picked (PIN_KINDS), or null. */
  async function pinAsk(where) {
    const pp = ppStatus(), sz = boqOn(), seen = S.pinSeen || {}, btns = [];
    PIN_KINDS.forEach(([g, L]) => { let first = true; L.forEach((x) => {
      if ((x.pole && !pp) || (x.size && !sz)) return;
      const st = pinStatus(x) || (svStatuses(x.el).length ? svDefaultStatus(x.el) : ''), sy = symOfRec(x.el, st, x.site, x.boq, globeType());
      btns.push({ label: `${x.n} (${x.sub})`, value: x.k, group: first ? g : '', pin: { svg: symSvg(sy.kind, sy.isNew, 40), name: x.n, sub: x.sub, isNew: !!x.nw && !seen[x.k] } }); first = false; }); });
    btns.push({ label: 'Cancel', value: '' });
    const k = await ask('Add Pin: what is it?', where === 'draw' ? 'Pick one, then tap the Drawing where it goes. Its record opens for its name; no photo needed.' : 'Pick one, then drag the map so the pin is where it goes. Its record opens for its name; no photo needed.', btns);
    const x = PIN_BY.get(k) || null;
    if (x && x.nw && !seen[x.k]) { S.pinSeen = { ...seen, [x.k]: 1 }; persist(); } // (its NEW goes once it was picked on this phone)
    return x;
  }
  async function pinAddAt(at) {
    if (!S.project) { openProjects(); return; }
    if (isAcc()) { if (at) toast('Add Pin is for a survey project: this one records what the camera captures.', 4200); return; }
    { const lk = tmHooks.locked ? tmHooks.locked() : ''; if (lk) { toast(lk, 6500); return; } } // beta 3.3 (QA-09): an accepted task
    const x = await pinAsk('map'); if (!x) return;
    const c = at || map.getCenter(); // ((beta 7.51, Globe) at: the place found by a lat/long typed in Find (Add Pin here))
    LOG.info('pin.add', { el: x.el, k: x.k });
    await openEditor({ ...pinOpts(x), lat: c.lat, lon: c.lng, source: 'map', takenAt: new Date().toISOString(), note: x.el === 'Pole' || JN[x.el] ? 'Placed on the map · no photo needed' : 'Placed on the map · photo optional' });
  }
  $('pinAddBtn').addEventListener('click', () => pinAddAt(null));
  /** beta 6.8: the status of a pole placed by hand (no photo): Proposed in an As-Plan, New in an As-Built; '' where a survey has none (Audit). */
  const ppStatus = () => { const L = svStatuses('Pole'); return L.includes('Proposed') ? 'Proposed' : L.includes('New') ? 'New' : ''; };
  /** beta 6.8: a proposed pole just placed by hand (the map's ＋ pin or the Drawing's ＋): on a span of a proposed cable (within tol
      metres of its line, between its ends), the question to put it on that cable, splitting the span at it (as a cable grabbed onto a
      pole: rtAttach); with ↶ in Route. */
  async function ppOnCable(id, tol) {
    const p = points.find((x) => x.id === id); if (!p || elemOf(p) !== 'Pole' || isAcc()) return false;
    const R = routeModel(); if (!R.fib) return false; const xy = xyOf(p.lat), Q = xy(p); let best = null;
    for (const h of R.fib.hops.values()) {
      const fs = h.fs.filter((f) => !f.ex && f.path.indexOf(id) < 0); if (!fs.length) continue; const A = R.fib.by.get(h.a), B = R.fib.by.get(h.b); if (!A || !B) continue;
      const r = projOn(Q, [xy(A), xy(B)]); if (r.d > tol || r.t < 1 || r.t > r.len - 1) continue;
      if (!best || r.d < best.d) best = { d: r.d, h, fs };
    }
    if (!best) return false;
    const nm = (x) => fibName(x), who = recName(p) || p.poleId || 'The pole', runs = best.fs.map((f) => f.n), rl = (L) => L.map((n) => `RUN ${n}`).join(' and ');
    const v = await ask(`Put ${who} on the cable?`, `It is on the span ${nm(best.h.a)} → ${nm(best.h.b)} (${rl(runs)}). On the cable, the span is split at it: ${nm(best.h.a)} → ${who} → ${nm(best.h.b)}.`,
      [{ label: `Put on ${rl(runs)}`, value: 'all', primary: true }, ...(runs.length > 1 ? runs.map((n) => ({ label: `RUN ${n} only`, value: `n${n}` })) : []), { label: 'Not on a cable', value: '' }]);
    if (!v || !points.some((x) => x.id === id)) return false;
    const F = fibers(), on = v === 'all' ? runs : [+v.slice(1)]; let L = null;
    if (routeMode) routeUndo.push(routeSnap());
    on.forEach((n) => { const f = F.find((x) => x.n === n); if (!f) return; const j = f.path.findIndex((x, i) => i > 0 && spanKey(f.path[i - 1], x) === spanKey(best.h.a, best.h.b)); if (j < 1) return; L = rtAttach(f, id, F, j, L || undefined) || L; });
    setRoute(L, F); LOG.info('pp.attach', { runs: on.length });
    if (routeMode) routeRefresh([id]); else renderPoles();
    toast(`${who} put on ${rl(on)}${routeMode ? ' (↶ takes it off)' : ''}`, 3500); return true;
  }
