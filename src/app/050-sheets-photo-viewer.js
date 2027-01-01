  /* ================= on-screen keyboard (v2.15) =================
     The Save bar stays above the keyboard while typing, and the editor's small map gives way so the field stays in view.
     With interactive-widget=resizes-content the page itself shrinks; where a phone only shrinks the visible part, the
     sheets are lifted by the keyboard's height instead. */
  (() => {
    let tallest = window.innerHeight;
    const typing = () => { const a = document.activeElement; return !!a && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && !/^(checkbox|radio|button|file|range|color|date)$/.test(a.type))); };
    const update = () => {
      const vv = window.visualViewport, ih = window.innerHeight;
      if (!typing()) tallest = Math.max(ih, tallest > ih * 1.6 ? ih : tallest); // a rotated phone starts over
      const lift = vv ? Math.max(0, Math.round(ih - vv.height - vv.offsetTop)) : 0;
      const open = typing() && (lift > 80 || ih < tallest - 120);
      document.documentElement.style.setProperty('--kb', `${lift > 80 ? lift : 0}px`);
      if (document.body.classList.contains('kb') !== open) {
        document.body.classList.toggle('kb', open);
        if (typing() && kbField) kbField(open ? document.activeElement : null); // v2.30: Back closed the keyboard with the field still selected → the form comes back; a tap on it again → only the field
        if (!open && !window.ResizeObserver) setTimeout(() => { try { if (pinMap) pinMap.invalidateSize({ animate: false }); } catch (e) { /* not ready */ } }, 60); // v2.30: else the pin map keeps its spot by itself
      }
    };
    if (window.visualViewport) { window.visualViewport.addEventListener('resize', update); window.visualViewport.addEventListener('scroll', update); }
    window.addEventListener('resize', update);
    document.addEventListener('focusin', () => setTimeout(update, 300)); document.addEventListener('focusout', () => setTimeout(update, 120));
    /* v2.30: typing in a record shows only that field (its name and its box) under the small map, so the pin stays in view
       and nothing covers the field; the rest of the form and the Save bar come back when the keyboard closes. */
    let kbField = null; // only while an on-screen keyboard is up: a hardware keyboard or a computer keeps the whole form
    const ed0 = document.getElementById('editor'), body0 = ed0 && ed0.querySelector('.edbody');
    const fieldOf = (el) => (el && body0 && body0.contains(el) && typing() ? el.closest('.frow, .field, .pair, .defpanel') : null);
    let kbOff = 0;
    const clearKb = () => { ed0.classList.remove('kbfield'); body0.querySelectorAll('.kbshow').forEach((x) => x.classList.remove('kbshow', 'kbbox')); };
    if (body0) {
      kbField = (el) => {
        const box = fieldOf(el); clearTimeout(kbOff); clearKb(); if (!box) return;
        for (let x = box; x && x !== body0; x = x.parentElement) x.classList.add('kbshow');
        box.classList.add('kbbox');
        ed0.classList.add('kbfield');
        setTimeout(() => { try { box.scrollIntoView({ block: 'nearest' }); } catch (err) { /* gone */ } }, 320);
      };
      body0.addEventListener('focusin', (e) => { if (document.body.classList.contains('kb')) kbField(e.target); }); // the keyboard stays up from field to field (Next): follow the field
      const done = document.getElementById('kbDone');
      if (done) { done.addEventListener('pointerdown', (e) => e.preventDefault()); done.addEventListener('click', () => { const a = document.activeElement; if (a && a.blur) a.blur(); clearKb(); }); } // Done: closes the keyboard (also for Remarks, where Enter is a new line)
      body0.addEventListener('focusout', () => { clearTimeout(kbOff); kbOff = setTimeout(() => { if (!fieldOf(document.activeElement)) clearKb(); }, 160); });
      body0.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && fieldOf(e.target)) { e.preventDefault(); e.target.blur(); } }); // Enter / Done closes the keyboard
    }
  })();

  /* ================= full-size photo (v2.14): tap any photo; tap the photo to zoom; × or Back closes ================= */
  const PV_HINT = 'Tap the photo to zoom in or out · × or Back to close';
  let pvUrl = '', pvOpen = false, pvReadBlob = null; // pvReadBlob: a photo shown only to read the ID on it (v2.19 ID photo)
  let pvSet = null, pvRet = null, pvSeq = 0, pvBrowsing = false, pvSwipeAt = 0, pvSwp = null; // ((beta 7.65, photo flow) pvSet: the photos of Records › Photos gone through ({ L, i, q }); pvRet: where ‹ Photo goes back from (Map, Drawing, Record): pvShowAt, pvRetSync
  let edMk = null; // (beta 7.16, Photo marks) the other photo of the record whose marks the photo view and the marking screen are for (its pid; null: the main photo)
  function showBlob(blob, caption) {
    if (!blob && !pvBrowsing) return; // ((beta 7.65) a coworker's photo not on this phone, gone through in Records › Photos: shown without it, said under it)
    if (!pvBrowsing) pvSet = null;
    if (pvUrl) URL.revokeObjectURL(pvUrl);
    pvUrl = blob ? URL.createObjectURL(blob) : '';
    $('pvImg').src = pvUrl; $('pvCap').textContent = caption || ''; pvFitNow(); $('photoView').hidden = false;
    $('pvTools').hidden = true; $('pvHint').textContent = PV_HINT;
    $('photoView').classList.remove('reading'); $('pvMark').hidden = true; edMk = null; $('pvRead').hidden = false; // ((beta 7.16, Photo marks) the main photo's, unless another photo of the record is shown for its marks: svPhotoView)
    if (!pvOpen) { pvOpen = true; pvAt = Date.now(); history.pushState({ photo: 1 }, ''); }
    pvChrome();
  }
  function hidePhotoView() { pvSet = null; pvChrome(); pvReadBlob = null; $('photoView').hidden = true; pvFitNow(); $('photoView').classList.remove('reading'); $('pvMark').hidden = true; $('pvImg').src = ''; if (pvUrl) { URL.revokeObjectURL(pvUrl); pvUrl = ''; } }
  const closePhotoView = () => { if (pvOpen) history.back(); else hidePhotoView(); };
  $('pvClose').addEventListener('click', (e) => { e.stopPropagation(); closePhotoView(); });
  $('photoView').addEventListener('click', (e) => { if (e.target === $('photoView') && Date.now() - pvSwipeAt > 300) closePhotoView(); }); // ((beta 7.65) a swipe there is not a tap to close)
  $('pvImg').addEventListener('click', (e) => {
    e.stopPropagation();
    if ($('photoView').classList.contains('reading')) return; // a tap reads the ID there (v2.17)
    const now = Date.now(); if (now - pvSwipeAt < 300 || now - pvAt < 350 || (now - pvTapAt.t < 350 && Math.hypot(e.clientX - pvTapAt.x, e.clientY - pvTapAt.y) < 16)) return; // ((beta 7.65) a swipe to the next photo is not a tap to zoom; (beta 7.70) nor the double-click that opened it, nor the second tap of a double-tap)
    pvTapAt = { t: now, x: e.clientX, y: e.clientY }; if (pvZ > 1) pvZoom(1, e.clientX, e.clientY); else pvZoom(PVZ.tap, e.clientX, e.clientY, true);
  });
  /* ================= the photo zoomed as far as wanted (beta 7.70, the owner: "i want this photo to be zoom in an out as needed by the user") =================
     Every full-size photo: two fingers, the mouse's wheel, − and + at the top (and the keys − + 0), or a tap (nearer there, then the whole photo again); one
     finger or the mouse moves it. pvZ: how many times the whole photo's size on this screen (1: all of it in sight); the point under the fingers stays there. */
  const PVZ = { max: 10, tap: 2.6, step: 1.5 }; let pvZ = 1, pvW = 0, pvAt = 0, pvTapAt = { t: 0, x: 0, y: 0 }; const pvPt = new Map(); let pvPin = null, pvPan = null;
  function pvZoomUi() { $('pvZOut').disabled = pvZ <= 1; $('pvZIn').disabled = pvZ >= PVZ.max; }
  function pvFitNow() { pvZ = 1; pvPin = pvPan = null; pvPt.clear(); $('photoView').classList.remove('zoomed', 'moving'); $('pvImg').style.width = ''; pvWhole(); pvZoomUi(); }
  /** The whole photo in the room its words and buttons leave (it was cut a little at its top and foot where they take two rows). */
  function pvWhole() { const im = $('pvImg'), box = $('pvScroll'); im.style.maxHeight = ''; if (pvZ === 1 && !$('photoView').hidden && box.clientHeight && im.offsetHeight > box.clientHeight + 1) im.style.maxHeight = `${box.clientHeight}px`; }
  $('pvImg').addEventListener('load', pvWhole);
  /** Zooms to z, the photo's point at x, y (the screen; none: the middle) kept there (mid: brought to the middle, as a tap does). */
  function pvZoom(z, x, y, mid) {
    const v = $('photoView'), box = $('pvScroll'), im = $('pvImg'); if (v.hidden || !im.naturalWidth) return;
    z = Math.max(1, Math.min(PVZ.max, z)); if (z < 1.03) z = 1; if (z === pvZ) return;
    const b0 = box.getBoundingClientRect(), r = im.getBoundingClientRect(); if (pvZ === 1) pvW = r.width; if (!(pvW > 0)) return;
    if (x == null) { x = b0.left + b0.width / 2; y = b0.top + b0.height / 2; }
    const fx = Math.max(0, Math.min(1, (x - r.left) / r.width)), fy = Math.max(0, Math.min(1, (y - r.top) / r.height)); pvZ = z;
    if (z === 1) { v.classList.remove('zoomed', 'moving'); im.style.width = ''; pvWhole(); } else { v.classList.add('zoomed'); im.style.maxHeight = ''; im.style.width = `${Math.round(pvW * z)}px`; }
    if (z > 1) { const b = box.getBoundingClientRect(), q = im.getBoundingClientRect(), tx = mid ? b.left + b.width / 2 : x, ty = mid ? b.top + b.height / 2 : y; box.scrollLeft += q.left + fx * q.width - tx; box.scrollTop += q.top + fy * q.height - ty; }
    pvZoomUi();
  }
  $('pvZIn').addEventListener('click', (e) => { e.stopPropagation(); pvZoom(pvZ * PVZ.step); });
  $('pvZOut').addEventListener('click', (e) => { e.stopPropagation(); pvZoom(pvZ / PVZ.step); });
  $('photoView').addEventListener('wheel', (e) => { e.preventDefault(); const d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY; pvZoom(pvZ * Math.exp(-Math.max(-120, Math.min(120, d)) * (e.ctrlKey ? 0.01 : 0.0022)), e.clientX, e.clientY); }, { passive: false });
  { /* two fingers: nearer or farther, and along with them; one finger (or the mouse) on a zoomed photo: moved. While the ID is read, one finger is that */
    const box = $('pvScroll'), two = () => { const [a, b] = [...pvPt.values()]; return { d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }, reading = () => $('photoView').classList.contains('reading');
    box.addEventListener('dragstart', (e) => e.preventDefault());
    box.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button) return; if (e.isPrimary) pvPt.clear(); pvPt.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pvPt.size === 2) { const t = two(); pvPin = { z: pvZ, d: t.d, x: t.x, y: t.y }; pvPan = null; pvSwp = null; pvSw = null; $('pvMark').hidden = true; } else if (pvPt.size === 1 && pvZ > 1 && !reading()) pvPan = { id: e.pointerId, x: e.clientX, y: e.clientY, l: box.scrollLeft, t: box.scrollTop, on: false };
    });
    window.addEventListener('pointermove', (e) => {
      if (!pvPt.has(e.pointerId)) return; pvPt.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pvPin && pvPt.size === 2) { const t = two(); box.scrollLeft -= t.x - pvPin.x; box.scrollTop -= t.y - pvPin.y; pvPin.x = t.x; pvPin.y = t.y; pvZoom(pvPin.z * t.d / pvPin.d, t.x, t.y); pvSwipeAt = Date.now(); return; }
      if (pvPan && pvPan.id === e.pointerId) { const dx = e.clientX - pvPan.x, dy = e.clientY - pvPan.y; if (!pvPan.on && Math.hypot(dx, dy) < 6) return; if (!pvPan.on) { pvPan.on = true; $('photoView').classList.add('moving'); } box.scrollLeft = pvPan.l - dx; box.scrollTop = pvPan.t - dy; pvSwipeAt = Date.now(); }
    });
    const off = (e) => { if (!pvPt.delete(e.pointerId)) return; if (pvPin || (pvPan && pvPan.on)) pvSwipeAt = Date.now(); if (pvPin && pvPt.size === 1 && pvZ > 1) { const [[id, q]] = [...pvPt]; pvPan = { id, x: q.x, y: q.y, l: box.scrollLeft, t: box.scrollTop, on: true }; } else if (!pvPt.size) pvPan = null; pvPin = null; if (!pvPan) $('photoView').classList.remove('moving'); }; // (one finger left of two: it goes on moving the photo)
    window.addEventListener('pointerup', off, true); window.addEventListener('pointercancel', off, true); window.addEventListener('resize', () => { if (!$('photoView').hidden) pvFitNow(); });
  }
  document.addEventListener('keydown', (e) => { if ($('photoView').hidden || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || !['+', '=', '-', '_', '0'].includes(e.key)) return; e.preventDefault(); e.stopPropagation(); if (e.key === '0') pvZoom(1); else pvZoom(e.key === '-' || e.key === '_' ? pvZ / PVZ.step : pvZ * PVZ.step); }, true);

  /* ================= sheets + back button ================= */
  const stack = []; const pendingClose = [];
  let editorSaving = false;
  function openSheet(id, reuse) {
    LOG.info('open', id);
    if (SP.on && !reuse && splitPane(id)) return; // (beta 7.82) one of the views shown side by side
    const el = $(id); el.hidden = false; el.style.zIndex = 1000 + stack.length + (SP.on ? 5 : 0);
    stack.push(id); if (reuse || (FR.held && stack.length === 1)) { if (!reuse) FR.held = false; history.replaceState({ sheet: id }, ''); } else history.pushState({ sheet: id }, ''); // (reuse: it takes the place of the photo shown full size, beta 6.7; (beta 7.83, gap N10) FR.held: the entry a box on the map left)
    if (pvRet) pvRetSync(); // ((beta 7.65) ‹ Photo shown where it goes back from, only there)
    if (drwRet) { if (id === 'drawing') drwRetDrop(); else drwRetSync(); } // ((beta 7.69) ‹ Drawing likewise; the Drawing opened: gone)
  }
  function closeSheet() {
    if (editorSaving && stack[stack.length - 1] === 'editor') return Promise.resolve();
    return new Promise((r) => { if (!stack.length) return r(); pendingClose.push(r); history.back(); });
  }
  /* ---- (beta 7.83, the owner's gap N10: "Back closes the page behind a box, or leaves the app") What is in front, and how the phone's Back closes it: a question, a box over the page, a right-click menu, an area being
     drawn, a pull-off or cross-over being picked, Auto design's card. Only pages (openSheet) had an entry in the browser's history. Over a page (or the views side by side) Back is used for the box and the page's entry is
     put back; on the map alone what opens gets an entry of its own (FR.held). Closed with its own button, that entry stays: the next page takes its place, or one Back does nothing (never history.back() for it: it can
     meet a page that is just opening). A new box: its line in FR_BOX. ---- */
  const FR = { held: false, byBack: false, was: new Map() }, FR_BOX = { promptBox: () => $('promptNo').click(), arBox: () => arBoxOff(), odnInfo: () => odnInfoClose(), splitBox: () => splitBoxOff(), drawTxtBox: () => drwTxtEnd('no'), drawGuide: () => drwGuideClose('close'), pickMBox: () => $('pickMNo').click(), pickBox: () => $('pickNo').click(), pinBox: () => $('pinNo').click(), sendBox: () => $('sendNo').click() }, FR_TYPED = ['arBox', 'drawTxtBox', 'promptBox'];
  const frAlone = () => !stack.length && !SP.on, frVals = (id) => JSON.stringify([...$(id).querySelectorAll('input,textarea,select')].map((e) => (e.type === 'checkbox' ? e.checked : e.value)));
  /** What is in front of the page or the map: { shut: closes it, ask: [the question, its text, stay, leave] when something would be lost }, or null. */
  function frontOf() {
    if (!$('askBox').hidden) return { shut: () => { FR.byBack = true; if (askEsc) askEsc(); } }; // (one with no way out by itself: it stays, and the page under it too)
    for (const id of Object.keys(FR_BOX)) if (!$(id).hidden && !stack.includes(id)) return { shut: FR_BOX[id], ask: FR_TYPED.includes(id) && FR.was.has(id) && FR.was.get(id) !== frVals(id) ? ['Close without saving?', 'What you typed is not kept.', 'Keep typing', 'Close'] : null };
    const top = stack[stack.length - 1], P = arPick; if (top === 'newProj' && !$('npSites').hidden) return { shut: () => { $('npSites').hidden = true; } }; if (!top && !$('mapCtx').hidden) return { shut: () => mapMenuOff() }; if (top === 'drawing' && !$('drawCtx').hidden) return { shut: () => drwCtxClose() };
    if (P && top === (P.surf === 'drawing' ? 'drawing' : undefined)) return { shut: () => $('arBarCancel').click(), ask: P.hist.length ? ['Stop drawing this area?', 'What you drew is not kept.', 'Keep drawing', 'Stop'] : null };
    if (jnPick && !$('jnBar').hidden && top === (jnPick.surf === 'drawing' ? 'drawing' : undefined)) return { shut: () => $('jnBarCancel').click() };
    if (!top && odl && !$('odlCard').hidden) return { shut: () => { odlClose(); toast('The proposal is closed: nothing changed', 3000); }, ask: Object.keys(odl.out).length || Object.keys(odl.mv).length || odl.feeders > 1 || odl.all || odl.max !== odl.max0 ? ['Close this proposal?', 'What you changed on it is lost.', 'Keep it open', 'Close it'] : null };
    return null;
  }
  /** On the map alone: what opened there has an entry for Back. Called when a box, a bar or the card shows or goes, and after Back. */
  function frontSync() { if (frAlone() && !FR.held && !pvOpen && frontOf()) { FR.held = true; history.pushState({ front: 1 }, ''); } }
  /** Back: true when it was used for what is in front. */
  function frontBack() {
    const f = frontOf(); if (frAlone()) { const h = FR.held; FR.held = false; if (!f) return h; } else if (!f) return false; else history.pushState(stack.length ? { sheet: stack[stack.length - 1] } : { split: 1 }, '');
    LOG.info('back.front'); if (f.ask) ask(f.ask[0], f.ask[1], [{ label: f.ask[2], value: false, esc: true }, { label: f.ask[3], value: true, primary: true }]).then((v) => { if (v) f.shut(); }); else f.shut(); return true;
  }
  const frObs = new MutationObserver((L) => { for (const m of L) { const id = m.target.id; if (!FR_TYPED.includes(id)) continue; if (m.target.hidden) FR.was.delete(id); else if (!FR.was.has(id)) FR.was.set(id, frVals(id)); } frontSync(); });
  ['askBox', 'mapCtx', 'drawCtx', 'arBar', 'jnBar', 'odlCard', 'photoView', ...Object.keys(FR_BOX)].forEach((id) => frObs.observe($(id), { attributes: true, attributeFilter: ['hidden'] }));
  window.addEventListener('popstate', () => {
    if (SP.skip) { const f = SP.skip; SP.skip = null; f(); return; } // (beta 7.82) the split view tidies its own entries
    if (pvOpen) { pvOpen = false; hidePhotoView(); if (pendingClose.length) history.back(); return; } // Back closes the full-size photo first; a close asked meanwhile goes on
    if (editorSaving && stack[stack.length - 1] === 'editor') {
      history.pushState({ sheet: 'editor' }, '');
      LOG.info('back.blockedWhileSaving'); toast('Finishing the save. Your photo is still here.'); return;
    }
    // beta 4.6: a question open over a screen is answered first, as Esc answers it on a computer (Cancel, Later…); the screen stays; (beta 7.83, gap N10) and whatever else is in front of it
    if (!pendingClose.length && frontBack()) return;
    // beta 4.6: the splicing details: a panel open on the page (the A3 sheets, Your choices, Export) closes first, not the page
    if (!pendingClose.length && stack[stack.length - 1] === 'spliceSheet') {
      let shut = false; try { const w = $('spliceFrame').contentWindow; shut = !!(w && w.AskPage && w.AskPage.back && w.AskPage.back()); } catch (e) { /* not loaded yet */ }
      if (shut) { history.pushState({ sheet: 'spliceSheet' }, ''); return; }
    }
    // (stage 37, item 138) the CEF plan: its Edit text closes first, not the plan
    if (!pendingClose.length && stack[stack.length - 1] === 'cefSheet') {
      let shut = false; try { const w = $('cefFrame').contentWindow; shut = !!(w && w.CEF && w.CEF.back && w.CEF.back()); } catch (e) { /* not loaded yet */ }
      if (shut) { history.pushState({ sheet: 'cefSheet' }, ''); return; }
    }
    // v2.21: the phone's Back on a record with unsaved changes: it stays open and asks
    if (!pendingClose.length && stack[stack.length - 1] === 'editor' && ed && !ed.closeOK && edDirty()) {
      history.pushState({ sheet: 'editor' }, '');
      askLeaveEditor(); return;
    }
    if (!pendingClose.length && stack[stack.length - 1] === 'newProj' && !npMaking && npTyped()) { history.pushState({ sheet: 'newProj' }, ''); npLeave(); return; } // ((beta 7.83, gap N11)
    // (beta 7.59, admin) Admin settings: Back on a page goes to Admin home; on Admin home with changes not sent it asks first
    if (!pendingClose.length && stack[stack.length - 1] === 'admin' && admBackStays()) { history.pushState({ sheet: 'admin' }, ''); return; }
    planOwnBack = !pendingClose.length; // ((beta 7.69, navigation 3) the phone's Back on a plan's page goes where its button says, as the button does)
    const id = stack.pop();
    if (SP.on && !stack.length && (!id || SP.panes.includes(id))) splitBack(id); // (beta 7.82) side by side: that view closes; on the map: the map alone
    else if (id) { $(id).hidden = true; onSheetClosed(id); }
    frontSync(); const r = pendingClose.shift(); if (r) r();
  });
  document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => {
    if (stack[stack.length - 1] === 'editor' && ed && !ed.closeOK && edDirty()) { askLeaveEditor(); return; } // v2.21
    if (stack[stack.length - 1] === 'newProj' && b.closest('#newProj') && !npMaking && npTyped()) { npLeave(); return; } // ((beta 7.83, gap N11)
    if (stack[stack.length - 1] === 'admin' && admBackStays()) return; // (beta 7.59, admin) a page: back to Admin home; changes not sent: asked
    closeSheet();
  }));
  /* ---- (beta 7.82, the owner: "can you add a sliced view that when triggered i can see Drawing, MAP, CEF and splicing all at the same time or selected only. by default only one view. This will help the view
     align the drawing and correct the errors as needed"; "computer will have 3 views max while tablet and phone will be limited to 2 only due to its size") Views side by side: the map (#app), the
     Drawing, the CEF plan and the splicing, each in its own part of the window (beside each other; one over the other where the window is higher than wide).
     The view touched last is the one in front: the only one of them in stack, so that everything that asks which page is open works as with one view; the others stay shown and follow the changes
     (splitSync, after persist and the records' saves). While it is on, the history has one entry under the pages opened over the views: Back closes the view in front. Never kept: the app opens with one view. */
  const SPV = { map: 'Map', drawing: 'Drawing', cefSheet: 'CEF plan', spliceSheet: 'Splicing' }, SPO = Object.keys(SPV); // (SP: at the top of the file)
  const splitMax = () => (DEV === 'computer' ? 3 : 2), splitEl = (id) => $(id === 'map' ? 'app' : id), splitUnder = () => (SP.front === 'map' ? 0 : 1);
  /** The plan's page of a view (a CEF plan or the splicing) closes: nothing else is opened by it (planClosed). */
  function splitLet(id) { const c = id === 'cefSheet' ? cefNow : id === 'spliceSheet' ? splNow : null; if (c) c.go = true; }
  function splitShut(id) { if (id === 'map') { SP.panes = SP.panes.filter((x) => x !== id); return; } splitLet(id); if (SP.front === id) { stack.splice(0, 1); SP.front = 'map'; } SP.panes = SP.panes.filter((x) => x !== id); $(id).hidden = true; onSheetClosed(id); }
  /** A page asked for (openSheet): true when it is one of the views: brought in front, put in the free place, or in the place of the view not used for the longest time. */
  function splitPane(id) {
    if (!SPV[id] || stack.length > splitUnder()) return false; // (over another page, as Export: as without the views)
    if (!SP.panes.includes(id)) { if (SP.panes.length >= splitMax()) splitShut(SP.panes.filter((x) => x !== SP.front).sort((a, b) => SP.used.indexOf(b) - SP.used.indexOf(a))[0]); SP.panes = SPO.filter((x) => x === id || SP.panes.includes(x)); $(id).hidden = false; }
    splitFront(id); splitLay(); return true;
  }
  /** The view in front (touched, or asked for). false: a page is open over the views. */
  function splitFront(id) {
    if (!SP.on || !SP.panes.includes(id)) return false; if (SP.front === id) return true; if (stack.length > splitUnder()) return false;
    const was = SP.front; if (was === 'cefSheet' || was === 'spliceSheet') splitFlush(was); if (was !== 'map') stack.splice(0, 1); if (id !== 'map') stack.unshift(id); SP.front = id; SP.used = [id, ...SP.used.filter((x) => x !== id)];
    SP.panes.forEach((x) => splitEl(x).classList.toggle('pane-front', x === id)); const a = document.activeElement; if (a && a.tagName === 'IFRAME' && (id === 'map' || id === 'drawing')) { a.blur(); window.focus(); }
    if (was === 'cefSheet' || was === 'spliceSheet') SP.base[was] = splitNeed(was); if (drwRet) drwRetSync(); if (pvRet) pvRetSync(); lkSoon(); return true;
  }
  function splitFlush(id) { try { const w = $(id === 'cefSheet' ? 'cefFrame' : 'spliceFrame').contentWindow, p = w && (w.CEF || w.AskPage); if (p && p.flush) p.flush(); } catch (e) { /* not loaded yet */ } }
  /** The pages open over the views closed; true when none is left over them. */
  async function splitTop() { while (stack.length > splitUnder()) { const n = stack.length; await closeSheet(); if (stack.length >= n) return false; } return true; }
  /** The map asked for (closeAll): in front when it is a view, else put in the free place or the one not used for the longest time. */
  async function splitMap() { if (!(await splitTop()) || !SP.on) return; if (!SP.panes.includes('map')) { if (SP.panes.length >= splitMax()) splitShut(SP.panes.filter((x) => x !== SP.front).sort((a, b) => SP.used.indexOf(b) - SP.used.indexOf(a))[0]); SP.panes = SPO.filter((x) => x === 'map' || SP.panes.includes(x)); splitLay(); } splitFront('map'); }
  /** Back: the view in front closes (id), the others stay; one left: one view again. On the map ('' : nothing over it): the map alone. */
  function splitBack(id) {
    if (!id) { splitOff('map', true); return; } splitLet(id); SP.front = 'map'; SP.panes = SP.panes.filter((x) => x !== id); $(id).hidden = true; onSheetClosed(id);
    if (SP.panes.length < 2) { const k = SP.panes[0] || 'map'; if (k !== 'map') history.pushState({ sheet: k }, ''); splitOff(k, k === 'map'); return; }
    history.pushState({ split: 1 }, ''); const k = SP.used.find((x) => SP.panes.includes(x)) || SP.panes[0]; if (k !== 'map') { SP.front = 'map'; splitFront(k); } else SP.panes.forEach((x) => splitEl(x).classList.toggle('pane-front', x === 'map')); splitLay();
  }
  /** One view again: keep ('map' or a page). took: its history entry is gone already (Back). */
  function splitOff(keep, took) {
    if (!SP.on) return; if (keep !== 'map' && !SP.panes.includes(keep)) keep = 'map'; SP.panes.filter((x) => x !== keep && x !== 'map').forEach(splitShut); const over = stack.slice(splitUnder()); SP.on = false; clearTimeout(SP.t);
    stack.length = 0; if (keep !== 'map') stack.push(keep); stack.push(...over); SP.front = 'map'; SP.panes = []; SP.used = []; if (keep === 'map' && !took && !over.length) { SP.skip = () => {}; history.back(); }
    const c = keep === 'cefSheet' ? cefNow : keep === 'spliceSheet' ? splNow : null; if (c) { c.go = false; c.from = { k: 'map', label: 'Map' }; } LOG.info('split.off', { keep }); if (SP.tools) { SP.tools = false; mapToolsSet(true); } splitLay();
  }
  /** Shown side by side: ids (2 or more of SPV). The page it is asked from stays in front when it is one of them. */
  async function splitOn(ids) {
    const want = SPO.filter((x) => ids.includes(x)).slice(0, splitMax()), name = S.project; if (want.length < 2 || !name) return false; const was0 = { drawing: !!drw && !$('drawing').hidden, map: SP.on && SP.panes.includes('map'), b: map.getBounds().pad(0.05) }; if (routeMode && !want.includes('map')) setRouteMode(false);
    if (SP.on) { if (!(await splitTop())) return false; SP.panes.filter((x) => !want.includes(x)).forEach(splitShut); }
    else {
      const top = stack[stack.length - 1] || 'map', n = stack.length; if (drwEd && !want.includes('drawing')) drwEditSet(false);
      const out = stack.filter((x) => !want.includes(x)); out.forEach((x) => { splitLet(x); stack.splice(stack.indexOf(x), 1); $(x).hidden = true; onSheetClosed(x); });
      if (n > 1) await new Promise((r) => { SP.skip = r; history.go(1 - n); }); else if (!n) { if (FR.held) { FR.held = false; history.replaceState({ split: 1 }, ''); } else history.pushState({ split: 1 }, ''); }
      const has = stack.slice(); stack.length = 0; SP.on = true; SP.project = name; SP.panes = SPO.filter((x) => x === 'map' ? want.includes('map') : has.includes(x)); SP.front = 'map'; SP.used = SP.panes.slice(); if (has.includes(top)) splitFront(top); else if (!SP.panes.includes('map') && has.length) splitFront(has[0]);
    }
    splitLay(); const front = SP.panes.includes(SP.front) ? SP.front : ''; LOG.info('split.on', { v: want.join() });
    if (want.includes('drawing') && !SP.panes.includes('drawing')) openDrawing(); if (want.includes('cefSheet') && !cefNow) { const pin = isCefProj(name) ? '' : await planSite(name); if (pin || isCefProj(name)) await cefOpen(name, pin ? { pin } : {}); } if (want.includes('spliceSheet') && !splNow) await spliceOpen(name);
    if (!SP.on) return false; if (SP.panes.length < 2) { splitOff(SP.panes[0] || 'map'); return false; } if (front) splitFront(front); SP.sig = splitSig(); if (document.body.classList.contains('split-col') && S.mapTools !== 'shut') { SP.tools = true; mapToolsSet(false); } splitLay();
    if (!was0.drawing && SP.panes.includes('drawing') && drw) { fitDrawing(); drawDrawing(); } if (!was0.map && SP.panes.includes('map')) { const P = projPoints().filter((p) => Number.isFinite(+p.lat)); if (P.length > 1 && was0.b.contains(L.latLngBounds(P.map((p) => [p.lat, p.lon])))) fitProject(); }
    return true;
  }
  /** Where each view stands; one view: as always. The sides between two views are dragged. */
  function splitLay() {
    const b = document.body, on = SP.on, L0 = SP.panes, n = L0.length, row = window.innerWidth >= window.innerHeight, kb = on && !row && b.classList.contains('kb'), B = $('splitBars'), f = SP.f[L0.join()] || L0.map(() => 1 / n);
    b.classList.toggle('split', on); b.classList.toggle('split-row', on && row); b.classList.toggle('split-col', on && !row); B.textContent = ''; B.hidden = !on;
    SPO.forEach((id) => { const e = splitEl(id), i = L0.indexOf(id), st = e.style; e.classList.toggle('pane', on && i >= 0); e.classList.toggle('pane-low', on && !row && i > 0); if (!on || i < 0) { ['left', 'top', 'right', 'bottom', 'width', 'height', 'visibility'].forEach((k) => st.removeProperty(k)); e.classList.remove('pane-front'); st.zIndex = id === 'map' ? '' : 1000; return; }
      const a = f.slice(0, i).reduce((x, y) => x + y, 0), g0 = i ? 3 : 0, g1 = i < n - 1 ? 3 : 0, H = '(100% - var(--kb, 0px))'; e.classList.toggle('pane-front', SP.front === id); st.zIndex = ''; st.right = 'auto'; st.bottom = 'auto';
      if (row) { st.left = `calc(${(a * 100).toFixed(3)}% + ${g0}px)`; st.width = `calc(${(f[i] * 100).toFixed(3)}% - ${g0 + g1}px)`; st.top = '0'; st.height = `calc${H}`; st.visibility = ''; } else if (kb) { st.left = '0'; st.width = '100%'; st.top = '0'; st.height = `calc${H}`; st.visibility = id === SP.front ? '' : 'hidden'; } else { st.left = '0'; st.width = '100%'; st.top = `calc(${H} * ${a.toFixed(5)} + ${g0}px)`; st.height = `calc(${H} * ${f[i].toFixed(5)} - ${g0 + g1}px)`; st.visibility = ''; } });
    if (on && !kb) for (let i = 1; i < n; i++) { const d = document.createElement('div'), a = f.slice(0, i).reduce((x, y) => x + y, 0); d.className = 'splitbar'; d.setAttribute('role', 'separator'); d.tabIndex = 0; d.setAttribute('aria-orientation', row ? 'vertical' : 'horizontal'); d.setAttribute('aria-label', `Between ${SPV[L0[i - 1]]} and ${SPV[L0[i]]}: drag to size them`); d.title = 'Drag to size the views. Double-click: the same size'; d.style[row ? 'left' : 'top'] = `calc(${(a * 100).toFixed(3)}% - 3px)`; splitDrag(d, i, row); B.appendChild(d); }
    $('splitCover').hidden = !on || L0.includes('map'); deskLayout(); splitBtnAt(); splitCss(); splitNav(); window.dispatchEvent(new Event('resize')); try { map.invalidateSize({ animate: false }); } catch (e) { /* not ready */ }
    [['drawSplit', 'drawing'], ['splitBtn', 'map']].forEach(([id]) => { const e = $(id); if (e) e.setAttribute('aria-pressed', String(on)); });
  }
  /** The width rules of the map's and the Drawing's looks (index.html's @media) go by the view's width, not the window's. */
  let splitMQ = null;
  function splitCss() {
    if (!SP.on && !splitMQ) return; if (!splitMQ) { splitMQ = []; for (const sh of document.styleSheets) { let R = []; try { R = [...sh.cssRules]; } catch (e) { continue; } R.forEach((r) => { if (!r.media || !r.cssRules || !/^\((min|max)-width: ?[\d.]+px\)$/.test(r.media.mediaText)) return; const t = [...r.cssRules].map((q) => q.selectorText || '').join(','), of = /#draw|\.drw|\.rhsz/.test(t) ? 'drawing' : /#topbar|#brandBtn|#legendBtn|#odlCard/.test(t) ? 'map' : '', m = /(min|max)-width: ?([\d.]+)/.exec(r.media.mediaText); if (of) splitMQ.push({ r, was: r.media.mediaText, of, min: m[1] === 'min', w: +m[2] }); }); } }
    splitMQ.forEach((q) => { let t = q.was; if (SP.on && SP.panes.includes(q.of)) { const w = splitEl(q.of).clientWidth - (q.of === 'drawing' ? 50 : 0); t = (q.min ? w >= q.w : w <= q.w) ? 'all' : 'not all'; } if (q.r.media.mediaText !== t) q.r.media.mediaText = t; }); /* (50: its button for the views) */
  }
  /** The Drawing's button for the views: in its header; where the Drawing is narrow (a phone, a part of the window) the header is full, so with its round tools (folded there as they are; side by side: always shown). */
  function splitBtnAt() {
    const b = $('drawSplit'), T = $('drawToolsBtn').parentNode, nar = drwWide() < 700; if (nar && b.parentNode !== T) { T.insertBefore(b, $('drawToolsBtn')); b.className = 'round'; } else if (!nar && b.parentNode === T) { $('drawSetBtn').parentNode.insertBefore(b, $('drawSetBtn')); b.className = 'drwsetbtn drwsplit'; } b.classList.toggle('tfold', nar && !SP.on);
  }
  window.addEventListener('resize', () => { if (!$('drawing').hidden) splitBtnAt(); });
  function splitDrag(d, i, row) {
    const key = SP.panes.join(), set = (v) => { const f = (SP.f[key] || SP.panes.map(() => 1 / SP.panes.length)).slice(), a = f.slice(0, i - 1).reduce((x, y) => x + y, 0), two = f[i - 1] + f[i], m = 0.18; f[i - 1] = Math.max(m, Math.min(two - m, v - a)); f[i] = two - f[i - 1]; SP.f[key] = f; };
    let t = 0; const at = (e) => (row ? e.clientX / window.innerWidth : e.clientY / window.innerHeight);
    d.addEventListener('pointerdown', (e) => { if (e.button) return; e.preventDefault(); d.setPointerCapture(e.pointerId); d.classList.add('on'); const mv = (q) => { d.style[row ? 'left' : 'top'] = `calc(${(at(q) * 100).toFixed(2)}% - 3px)`; t = at(q); }, up = () => { d.removeEventListener('pointermove', mv); d.removeEventListener('pointerup', up); d.removeEventListener('pointercancel', up); d.classList.remove('on'); if (t) { set(t); t = 0; splitLay(); } }; d.addEventListener('pointermove', mv); d.addEventListener('pointerup', up); d.addEventListener('pointercancel', up); });
    d.addEventListener('dblclick', () => { delete SP.f[key]; splitLay(); }); d.addEventListener('keydown', (e) => { const k = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (!k) return; e.preventDefault(); e.stopPropagation(); const f = SP.f[key] || SP.panes.map(() => 1 / SP.panes.length); set(f.slice(0, i).reduce((x, y) => x + y, 0) + k * 0.03); splitLay(); const q = $('splitBars').children[i - 1]; if (q) q.focus(); });
  }
  /** What a view of the plan's pages is drawn from: made again only when it is not what it was. */
  function splitNeed(id) {
    try { const n = SP.project; if (id === 'spliceSheet') return splNow ? JSON.stringify([spliceData(splNow.name), spliceOf2(splNow.name)]) : ''; const c = cefNow; if (!c) return ''; const p = cefPlans(n).find((x) => x.id === c.id), q = cefFixOf(n, c.pin); return JSON.stringify([p && p.sk, q.site0, q.link, siteDetailsOf(n)]); } catch (e) { return ''; }
  }
  const splitSig = () => { const n = S.project; try { return JSON.stringify([pmeta(n), points.filter((p) => p.project === n)]); } catch (e) { return ''; } };
  /** Something was saved: the other views follow, shortly after. */
  function splitSoon(ms) { if (!SP.on) return; clearTimeout(SP.t); SP.t = setTimeout(() => guard(splitSync, 'The other views are not up to date'), ms || 450); }
  async function splitSync() {
    if (!SP.on) return; if (S.project !== SP.project) { splitOff('map'); return; } if (SP.busy || stack.length > splitUnder() || ed || editorSaving) { splitSoon(600); return; }
    const g = splitSig(); if (g === SP.sig) return; SP.sig = g; SP.busy = true; const at = SP.touch || 0;
    try {
      for (const id of SP.panes.slice()) {
        if (!SP.on || id === SP.front || !SP.panes.includes(id)) continue;
        if (id === 'map') renderPoles(); else if (id === 'drawing') { if (drw && drw.project === S.project) openDrawing(true, drw.view ? { ...drw.view } : null); } else { const nw = splitNeed(id); if (nw !== SP.base[id]) { SP.base[id] = nw; await splitAnew(id); } }
      }
    } finally { SP.busy = false; if (SP.on && (SP.touch || 0) === at) SP.sig = splitSig(); }
  }
  /** A plan's page made again from the project as it is now, where it was (the ODN splicing in its page; the others opened again). */
  async function splitAnew(id) {
    const cef = id === 'cefSheet', c = cef ? cefNow : splNow, f = $(cef ? 'cefFrame' : 'spliceFrame'), w = f.contentWindow, p = w && (cef ? w.CEF : w.AskPage); if (!c || !p) return; if (p.fresh) { await p.fresh(); return; }
    c[cef ? 'at' : 'back'] = p.placeOf ? splPlace(p.placeOf()) : null; c.focus = ''; w.location.reload(); // (the same frame, the same c)
  }
  /** The header of the plans' pages, again (its back says Close beside other views). */
  function splitNav() { if (cefNow && planCb.cef) try { planCb.cef(planNav(cefNow, planCb.cef)); } catch (e) { /* closed */ } if (splNow && planCb.splice) try { planCb.splice(planNav(splNow, planCb.splice)); } catch (e) { /* closed */ } }
  const planCb = { cef: null, splice: null };
  /* The view touched is in front, before the tap does anything (a plan's page is a frame: its own window says so). */
  document.addEventListener('pointerdown', (e) => { if (!SP.on || !e.target.closest) return; SP.touch = Date.now(); const p = SP.panes.find((id) => splitEl(id).contains(e.target)); if (p) splitFront(p); }, true);
  /** A tap in the CEF plan's or the splicing's page brings its view to the front. ((beta 7.85) From that page's first line (window.__gesaaHear), not only once it has loaded whole: it loads again after a change beside it, and a tap just then was lost.) */
  function splitHear(id) { try { const w = $(id === 'cefSheet' ? 'cefFrame' : 'spliceFrame').contentWindow; if (!w || w.__gesaaHeard) return; w.__gesaaHeard = true; w.addEventListener('pointerdown', () => { if (SP.on) { SP.touch = Date.now(); splitFront(id); } }, true); w.addEventListener('focusin', () => { if (SP.on) splitFront(id); }, true); } catch (x) { /* another page */ } }
  window.__gesaaHear = (w) => { if (w === $('cefFrame').contentWindow) splitHear('cefSheet'); else if (w === $('spliceFrame').contentWindow) splitHear('spliceSheet'); };
  document.addEventListener('load', (e) => { const f = e.target, id = f && f.id === 'cefFrame' ? 'cefSheet' : f && f.id === 'spliceFrame' ? 'spliceSheet' : ''; if (!id) return; splitHear(id); try { if (SP.on) SP.base[id] = splitNeed(id); } catch (x) { /* another page */ } }, true);
  let splitRow = null; window.addEventListener('resize', () => { if (!SP.on) return; const r = `${window.innerWidth >= window.innerHeight}|${document.body.classList.contains('kb')}`; if (r !== splitRow) { splitRow = r; setTimeout(() => { if (SP.on) splitLay(); }, 0); } });
  /** Which views: the box (its button on the Map, the Drawing, the CEF plan and the splicing). from: the view it is asked from. */
  let splitSel = [];
  function splitCan(id) { const n = S.project; if (id === 'map') return ''; if (id === 'drawing') return projPoints().length ? '' : 'Nothing recorded yet'; if (id === 'cefSheet') return isCefProj(n) || points.some((p) => p.project === n && elemOf(p) === 'Site') ? '' : 'It needs a site pin'; return splCables(n) ? '' : 'It needs the cables drawn'; }
  function splitAsk(from) {
    if (!S.project || !planTabsOn(S.project)) return; const now = SP.on ? SP.panes : [stack[stack.length - 1] || 'map'], me = from || (SPV[now[0]] ? now[0] : 'map'), last = Array.isArray(S.splitLast) ? S.splitLast.filter((x) => SPV[x]) : []; $('splitBox').dataset.from = me;
    splitSel = SP.on ? SP.panes.slice() : [...new Set([me, ...last, me === 'map' ? 'drawing' : 'map'])].filter((x) => !splitCan(x)).slice(0, last.length > 1 ? splitMax() : 2); $('splitOne').hidden = !SP.on; $('splitNote').textContent = `${splitMax()} at most on a ${DEV}: one more takes the place of the first`; splitBoxShow(); $('splitBox').hidden = false; setTimeout(() => $('splitGo').focus({ preventScroll: true }), 30);
  }
  function splitBoxShow() { document.querySelectorAll('#splitPick button').forEach((b) => { const id = b.dataset.v, no = splitCan(id), on = splitSel.includes(id); b.setAttribute('aria-pressed', String(on)); b.disabled = !!no; b.querySelector('small').textContent = no; }); $('splitGo').disabled = splitSel.length < 2; }
  const splitBoxOff = () => { $('splitBox').hidden = true; };
  $('splitPick').addEventListener('click', (e) => { const b = e.target.closest('button[data-v]'); if (!b || b.disabled) return; const id = b.dataset.v; if (splitSel.includes(id)) splitSel = splitSel.filter((x) => x !== id); else { splitSel.push(id); while (splitSel.length > splitMax()) splitSel.shift(); } splitBoxShow(); });
  $('splitGo').addEventListener('click', () => { const v = splitSel.slice(); splitBoxOff(); if (v.length < 2) return; S.splitLast = v; persist(); guard(() => splitOn(v), 'Not shown side by side'); });
  $('splitOne').addEventListener('click', () => { splitBoxOff(); guard(async () => { if (await splitTop()) splitOff($('splitBox').dataset.from || SP.front); }, 'Not changed'); });
  $('splitNo').addEventListener('click', splitBoxOff); $('splitBox').addEventListener('click', (e) => { if (e.target === $('splitBox')) splitBoxOff(); });
  document.addEventListener('keydown', (e) => { if ($('splitBox').hidden) return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); splitBoxOff(); } else if (e.key === 'Enter' && !(e.target.closest && e.target.closest('#splitBox button:not(#splitGo)'))) { e.preventDefault(); e.stopPropagation(); if (!$('splitGo').disabled) $('splitGo').click(); } }, true);
  $('splitBtn').addEventListener('click', () => splitAsk('map')); $('drawSplit').addEventListener('click', () => splitAsk('drawing'));
  function onSheetClosed(id) {
    if (drwRet) drwRetSync(); if (id === 'editor' && drwRec) drwRecClosed(); // ((beta 7.69, navigation 2) back on the map: ‹ Drawing; a record opened from the Drawing's card closed: the Drawing as it was)
    if (pvRet) pvRetClosed(id); // ((beta 7.65, photo flow) the record closed (Save, ×, Back, ‹ Photo): back to its photo; the Drawing closed by its own ×: ‹ Photo is gone
    if (id === 'tplReview') TPR = null; // (beta 7.15, Client templates) Back from the review: nothing saved
    if (id === 'drawing' && drwEd) drwEditSet(false); // beta 6.7: Back from the Drawing ends its Edit route
    if (id === 'drawing') { drwPhStop(); drwThumbsFree(); rhViewOut(); } // ((beta 7.26, RTA plans editable) the Drawing on another plan: the project's own Drawing edits again) // (beta 7.8, Drawing photos) where the plan puts the photos: no longer worked out ((beta 7.9, Drawing preview) the photos' pictures let go)
    if (id === 'drawing' && arPick && arPick.surf === 'drawing') arEnd(); // ((beta 7.72, ODN) an area's corners were being tapped there)
    if (id === 'drawing' && jnPick && jnPick.surf === 'drawing') jnPickEnd(); // beta 6.9: its poles were being tapped there
    if (id === 'editor' && drwEd) drwEdSoon(); // beta 6.7: a tower placed on the Drawing: its record saved (or not)
    if (id === 'editor') { document.body.classList.remove('edopen'); if (typeof ppxRefresh === 'function') ppxRefresh(); } // beta 4.1
    if (id !== 'export' && stack[stack.length - 1] === 'export') xBackOn(); // beta 6.7 (UX step 3 fixes): Export on top again (Look › Change ›, Get the roads…): its Plan drawing row anew
    if (id === 'export' || id === 'drwStyle') { // v2.42.28 (beta 6.7, UX step 4: Plan style, docked as Plan settings was)
      $(id).classList.remove('side'); if (id === 'export') $('export').classList.remove('plan');
      if (!['export', 'drwStyle'].some((k) => stack.includes(k) && $(k).classList.contains('side'))) document.body.classList.remove('drwside');
      if (stack.includes('drawing') && drw) { renderDrawBar(); drawSeqSoon(); drawDrawing(); renderDrawLegend(); }
    }
    if (id !== 'editor' && ed) scheduleDraft(); // back on the record from the camera, the marks or a photo: kept safe (v2.21)
    if (id === 'camera') stopCamera();
    if (id === 'camera' && ed && ed.svStale) { ed.svStale = false; renderSvPhotos(); } // beta 5.9: the photos added with the camera open
    if (id === 'camera' && cefHooks.camClosed) cefHooks.camClosed(); // v2.44
    if (id === 'cefPick' && cefHooks.pickClosed) cefHooks.pickClosed(); // beta 6.7: the CEF plan's photo picker
    if (id === 'cefSheet' && cefHooks.closed) cefHooks.closed();
    if (id === 'spliceSheet' && splHooks.closed) splHooks.closed(); // beta 4.6: the splicing details
    if (id === 'cefSheet' && splHooks.drawSync) splHooks.drawSync(); // (its line keeps Splicing details › after the CEF button)
    if ((id === 'cefSheet' || id === 'spliceSheet') && stack.includes('export') && splHooks.need) splHooks.need(true); // made from Export the plan: its line and the One PDF tile update
    if (id === 'editor') { cleanupEditor(); }
    if (sharedWaiting && (id === 'editor' || id === 'camera')) setTimeout(sharedResume, id === 'camera' ? 3000 : 400); // v2.21
    if (id === 'profile' && !profileOk()) sharedWaiting = null; // closed without the details: the file is not opened later by surprise
    if (id === 'boxer') { if (boxer && boxer.im && boxer.im.close) boxer.im.close(); boxer = null; }
    if (id === 'list') { revokeListUrls(); if (galFrom) { galFrom = false; requestAnimationFrame(() => { const g = $('sumIcon'); if (!stack.length && g && g.getClientRects().length) g.focus({ preventScroll: true }); }); } } // ((beta 7.64) the round button opened them: the focus goes back to it)
    if (id === 'qrScan') stopQrScan();
    if (id === 'visitCard') { visitId = null; document.body.classList.remove('visiting'); revokeVisitUrls(); wayLayer.clearLayers(); }
    if (id === 'profile' && !profileOk()) setTimeout(() => { openProfile(true); toast('Enter your details to start using G-eSAA', 3000); }, 0);
  }

  /* ================= help text: folded behind an "i" so screens stay short ================= */
  function setupHelp() {
    const isHelp = (el) => el.matches && el.matches('p.hint') && (!el.id || el.classList.contains('help')) && !el.classList.contains('mono');
    const fold = (host, hints, before) => {
      if (!hints.length) return;
      const det = document.createElement('details'); det.className = 'help'; det.open = !!S.showHelp;
      const sum = document.createElement('summary'); sum.textContent = 'Help'; det.appendChild(sum);
      host.insertBefore(det, before);
      hints.forEach((h) => det.appendChild(h));
    };
    document.querySelectorAll('.sheet .group, .sheet > .body').forEach((c) => {
      const hints = [...c.children].filter(isHelp); if (!hints.length) return;
      fold(c, hints, hints[0]);
    });
    document.querySelectorAll('.xcard').forEach((card) => {
      if (card.closest('#export')) return; // beta 6.7 (UX step 3): an Export row says what you get in its open row (You get), never folded
      const head = card.querySelector(':scope > .head'), p = head && head.querySelector('p'); if (!p) return;
      p.className = 'hint'; fold(card, [p], head.nextSibling);
    });
  }
  setupHelp();
  document.querySelectorAll('details.help').forEach((d) => { d.open = !!S.showHelp; }); // beta 6.7 (UX step 4): the ⓘ written in the page (Plan style's) follow Settings › Show help too
  // v2.18: text is Small unless another size was chosen; Very small added
  const applyTextSize = () => { const v = [0.8, 0.9, 1, 1.15, 1.3, 1.45].includes(+S.textScale) ? +S.textScale : 1; document.documentElement.style.setProperty('--fs', String(v)); $('setTextSize').value = String(v); try { window.dispatchEvent(new Event('gesaa-text')); } catch (e) { /* an old browser */ } }; /* (beta 7.80: the CEF plan and both splicing pages follow it: their first script) */ // (B7) Normal (1.0) unless a size is chosen
  applyTextSize();
  $('setTextSize').addEventListener('change', () => { S.textScale = +$('setTextSize').value; persist(); applyTextSize(); if (typeof map !== 'undefined' && map) setTimeout(() => map.invalidateSize(), 50); });
  /* (beta 7.16, Theme) Settings › Theme: Light (the default), Dark, or Same as the phone (auto: Dark while the phone is in dark mode); kept on the phone
     with the other settings (S.theme). index.html's first script has put it on the page before anything was drawn (GESAA_THEME): here the choice. */
  const themeOf = () => (['dark', 'auto', 'outdoor'].includes(S.theme) ? S.theme : 'light'); // ((B7) Outdoor: Light made for the sun)
  const applyTheme = () => { if (window.GESAA_THEME) window.GESAA_THEME.set(themeOf()); else document.documentElement.setAttribute('data-theme', themeOf() === 'dark' ? 'dark' : 'light'); $('setTheme').value = themeOf(); };
  applyTheme();
  $('setTheme').addEventListener('change', () => { S.theme = $('setTheme').value; persist(); applyTheme(); LOG.info('theme', S.theme); });
  $('setShowHelp').checked = !!S.showHelp;
  $('setShowHelp').addEventListener('change', () => { S.showHelp = $('setShowHelp').checked; persist(); document.querySelectorAll('details.help').forEach((d) => { d.open = S.showHelp; }); });

