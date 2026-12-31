  /* ================= v2.42.27: a pole found in Records or Find stays ringed on the map ================= */
  // A tap on a record in Records (or Find) closes the list; the map goes to it (zoom 19 or closer) and rings it; then its form opens.
  // Closed, the map is still there with the ring. The chip at the top: its ID shows it again, Edit opens it, List opens the list with
  // the search still typed, ✕ stops the ring. The ring goes too when another pole is tapped, or with the next pick.
  var hlLayer = null, hlId = null, hlFrom = '', hlQ = '', hlSpl = '';
  function hlDraw() {
    if (!hlLayer) hlLayer = L.layerGroup().addTo(map);
    hlLayer.clearLayers();
    const p = hlId ? projPoints().find((x) => x.id === hlId) : null;
    if (!p) { if (hlId) hlClear(); return; }
    L.circleMarker([p.lat, p.lon], { radius: 18, color: '#f08c00', weight: 3, fill: false, interactive: false, className: 'target-ring' }).addTo(hlLayer);
    L.circleMarker([p.lat, p.lon], { radius: 11, color: '#f08c00', weight: 3, fill: false, interactive: false }).addTo(hlLayer);
    $('hlChipId').textContent = recName(p) || '(no ID)'; $('hlChip').hidden = false;
    // (from the splicing details' map pin: the record named by its kind, and List becomes the way back to the page, on that record)
    const spl = hlFrom === 'splice' && !!hlSpl, kind = elemOf(p) === 'ODF' ? 'ODF' : spl && (p.closure || p.closureId) ? 'closure' : spl && (p.nap || p.napId) && /dummy/i.test((p.boq || {}).napType || '') ? 'dummy NAP' : elemOf(p).toLowerCase();
    $('hlChip').setAttribute('aria-label', spl ? 'The ' + kind + ' from the splicing details' : 'The ' + kind + ' you found');
    $('hlList').textContent = spl ? '‹ Back to splicing' : 'List'; $('hlList').title = spl ? 'Back to the splicing details' : 'The list, with your search';
  }
  function hlClear() { hlId = null; if (hlLayer) hlLayer.clearLayers(); $('hlChip').hidden = true; if (tmHooks.hlClear) tmHooks.hlClear(); }
  const hlOpen = (p) => (hlFrom === 'find' && visitMode() ? openVisit(p.id) : openEditorFor(p.id));
  async function findPick(p, from) {
    hlFrom = from; hlQ = from === 'find' ? $('findQ').value : $('listSearch').value;
    await closeSheet(); hlId = p.id; hlDraw();
    map.setView([p.lat, p.lon], Math.max(map.getZoom(), 19));
    LOG.info('find.pick', { from });
    setTimeout(() => hlOpen(p), 350);
  }
  const hlRec = () => (hlId ? projPoints().find((x) => x.id === hlId) : null);
  $('hlGo').addEventListener('click', () => { const p = hlRec(); if (p) map.setView([p.lat, p.lon], Math.max(map.getZoom(), 18)); });
  $('hlEdit').addEventListener('click', () => { const p = hlRec(); if (p) hlOpen(p); });
  $('hlList').addEventListener('click', () => {
    if (hlFrom === 'splice' && hlSpl) { const id = hlId ? String(hlId) : '', B = splBack && splBack.name === hlSpl ? splBack : null; splBack = null; guard(() => spliceOpen(hlSpl, { focus: id, back: B ? B.place : null, from: B ? B.from : null }), 'Splicing details not opened'); return; } // ((stage 29, item 71) back where the page was)
    if (hlFrom === 'find') { $('findQ').value = hlQ; renderFind(); openSheet('find'); }
    else { $('listSearch').value = hlQ; renderList(); openSheet('list'); }
  });
  $('hlX').addEventListener('click', () => { hlClear(); drwRetDrop(); });

  /* ================= v2.42.27: on a computer: keys move the map, Esc closes the pole form ================= */
  // Arrow keys or W A S D move the map a quarter of the screen (with Shift, half); E or + zooms in, Q or − out. The main map when no
  // screen is open over it (also while a cable is drawn in Route: the drawing goes on), the Drawing screen when it is open. Not while
  // typing in a field, nor while a question is asked.
  // a field you type in (a tick or a button is not one; a slider takes the arrows)
  const typingIn = (t) => !!(t && (t.isContentEditable || (t.tagName && /^(SELECT|TEXTAREA)$/.test(t.tagName)) || (t.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|reset|file|color|image)$/i.test(t.type || ''))));
  // another box over the screen (a text to type, a list to pick from, the full-size photo, a busy box…): Esc and the keys leave it alone
  const boxOpen = () => !!document.querySelector('.overlay:not([hidden]):not(#askBox)') || !$('photoView').hidden || pvOpen;
  function escKey(e) {
    if (!$('askBox').hidden) { if (askEsc) { e.preventDefault(); askEsc(); } return; }
    if (boxOpen()) return;
    if (ppMenuClose()) { e.preventDefault(); return; }
    const top = stack[stack.length - 1];
    if (top === 'newProj' && npEsc()) { e.preventDefault(); return; } // ((beta 7.67)
    if (top === 'editor' && !$('editor').hidden) {
      e.preventDefault();
      if (!$('edQuick').hidden) { $('edQuick').hidden = true; return; } // the small sheet of a chip first
      if (!$('idPfxMenu').hidden) { $('idPfxMenu').hidden = true; return; } // the ID prefix menu
      $('edClose').click(); return; // with changes not saved it asks first (Esc again: keep editing)
    }
    // ((stage 40, item 155) the owner: "esc deselect it": something selected on the Drawing beside a panel (Drawings, Plan style, on a computer): Esc puts
    // its right-click menu away, then ends the selection (its bar and More with it), then closes the panel)
    if ((top === 'export' || top === 'drwStyle') && $(top).classList.contains('side') && stack.includes('drawing') && drw && !$('drawing').hidden && (drwCtxClose() || drwSelClear())) { e.preventDefault(); return; }
    if ((top === 'export' || top === 'drwStyle') && $(top).classList.contains('side')) { e.preventDefault(); closeSheet(); return; } // v2.42.28: a panel beside the plan (beta 6.7, UX step 4: Plan style)
    if (top === 'drawing' && drwCtxClose()) { e.preventDefault(); return; } // ((beta 7.13, Drawing fixes) Esc: the right-click menu put away first, the selection kept)
    if (top === 'drawing' && drwChgOpen(false)) { e.preventDefault(); return; } // ((beta 7.14, Changed by hand) Esc: its list put away)
    if (top === 'drawing' && drw && drw.icoPop) { e.preventDefault(); drwIcoPop(null); drwIcoRender(); return; } // ((beta 7.12, Drawing edit) Esc: the row's tray put away, adding a text or a photo stopped)
    if (top === 'drawing' && drw && drw.tbX && !drwSels().length) { e.preventDefault(); drw.tbX = false; drwTbRender(); return; } // ((beta 7.21, editing aids) Esc: the bar's More put away ((stage 40, item 155) with something selected: the selection ended, More with it, below)
    if (top === 'drawing' && drw && drw.add) { e.preventDefault(); drwAddEnd(); return; }
    if (top === 'drawing' && drw && drwSelClear()) { e.preventDefault(); return; } // ((beta 7.11, Drawing tools) Esc: nothing selected on the plan any more)
    if (top === 'drawing' && drw && drw.boxOn) { e.preventDefault(); drwBoxSet(false, 'esc'); return; } // ((stage 32, item 91) Esc: then Box off
    if (top === 'drawing' && !$('drawWhatBox').hidden) { e.preventDefault(); setWhat(false, false); return; }
    if (!stack.length && map._popup) map.closePopup();
  }
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    if (e.key === 'Escape') { escKey(e); return; }
    if (typingIn(e.target) || !$('askBox').hidden || boxOpen()) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if ((k === 'e' || k === 'v') && stack[stack.length - 1] === 'drawing' && drwModeOn()) { e.preventDefault(); drwModeSet(k === 'e' ? 'edit' : 'view', 'key'); return; } // ((beta 7.14, View / Edit) E: Edit, V: View (E zoomed in here before: + and = still do))
    if (/^Arrow(Up|Down|Left|Right)$/.test(k) && stack[stack.length - 1] === 'drawing' && drwNudge(k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0, k === 'ArrowUp' ? -1 : k === 'ArrowDown' ? 1 : 0, e.shiftKey)) { e.preventDefault(); return; } // ((beta 7.21, editing aids) the arrows nudge what is selected (Shift: ten pixels); nothing selected: they pan)
    const pan = { ArrowUp: [0, -1], w: [0, -1], ArrowDown: [0, 1], s: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], ArrowRight: [1, 0], d: [1, 0] }[k];
    const zin = k === 'e' || k === '+' || k === '=', zout = k === 'q' || k === '-' || k === '_';
    if (!pan && !zin && !zout) return;
    const top = stack[stack.length - 1], f = e.shiftKey ? 0.5 : 0.25;
    if (top === 'drawing' && drw && drw.view) {
      e.preventDefault(); const cv = $('drawCanvas'), v = drw.view;
      if (pan) { v.cx += pan[0] * cv.width * f / v.sc; v.cy -= pan[1] * cv.height * f / v.sc; } else v.sc *= zin ? 1.25 : 0.8;
      drawDrawing(); return;
    }
    if (stack.length) return;
    e.preventDefault();
    if (pan) { const z = map.getSize(); map.panBy([pan[0] * z.x * f, pan[1] * z.y * f], { animate: true, duration: 0.2 }); }
    else if (zin) map.zoomIn(); else map.zoomOut();
  });

  /* ================= v2.42.27: the Projects pane, on a computer only ================= */
  // On a computer (a mouse and a screen 1180 px wide or more) a pane at the left of the map lists the projects on this computer. «
  // closes it to a thin strip. A tick shows a project on the map (faded, no labels, one canvas layer, only what is near the screen) to
  // line up projects that meet; the project you work on is always shown. A name: the map goes there (you switch project at the top,
  // in Projects, as before). ⋯: Zoom to it, Share, Export DXF, Mark complete, Delete: the same steps as in Projects (Export and Mark
  // complete work on the project open, so they switch to it first). + New: the New project form. A click on another project's pole:
  // its ID, and its project lit in the pane. Sort by the last edit or name; group by category or territory. Phones and tablets keep
  // Projects as before.
  // (var and function: renderPoles reaches these; they work whenever it runs, also before this part of the script has run)
  var otherLayer = null, otherRenderer = null, ppLit = null, ppMenuFor = null, otherT = 0;
  var deskMQ = window.matchMedia ? window.matchMedia('(min-width: 1180px) and (hover: hover) and (pointer: fine)') : null;
  /* (beta 7.65, the owner: "tablet in landscape keeps the strip like a computer: yes") body.tabland: not a computer, landscape, 600 px high or more (a phone on its side is
     less): the strip keeps its words, its step and Records as on a computer (index.html); the map tools fold as on a phone */
  var tabMQ = window.matchMedia ? window.matchMedia('(orientation: landscape) and (min-height: 600px)') : null;
  function tabLand() { document.body.classList.toggle('tabland', !deskOn() && !!(tabMQ && tabMQ.matches)); }
  tabLand(); if (tabMQ) { if (tabMQ.addEventListener) tabMQ.addEventListener('change', tabLand); else if (tabMQ.addListener) tabMQ.addListener(tabLand); }
  var PP_COL = ['#d6336c', '#1c7ed6', '#2f9e44', '#ae3ec9', '#e8590c', '#0c8599', '#5c7cfa', '#f59f00'];
  function ppState() { S.pane = S.pane || {}; if (S.pane.open == null) S.pane.open = true; S.pane.show = S.pane.show || {}; return S.pane; }
  function ppColor(name) { return PP_COL[Math.max(0, allProjects().indexOf(name)) % PP_COL.length]; }
  function deskOn() { return !!(deskMQ && deskMQ.matches) && !SP.on; } // ((beta 7.82) side by side: the map has no panes, its place is for the map)
  // (beta 7.53) In the Globe view the project you work on has a tick too, and one tick on the Projects heading is for all of them (the owner,
  // 11 Dec: "if globe button is used, the projects can also be deselect (add a deselect or select button on projects"). Unticked, its pins,
  // lines and labels leave the map: the panes they are drawn in are hidden (index.html, body.pp-nowork). Nothing is deleted; the GPS dot, the
  // Globe's plan and the other projects stay. It is kept with the project's name, so another project opened is on the map. In the Capture view
  // and on a phone or a tablet the project you work on is always shown. It comes back by itself when the map goes to it (its name clicked, one
  // of its sites found), when one of its records is saved, and when a cable or a place is worked on.
  function workHidden() { const st = ppState(); return !!(st.hideWork && st.hideWork === S.project && deskOn() && !st.gcap && window.GeGlobe); }
  function workApply() { const h = workHidden(), b = document.body; if (b.classList.contains('pp-nowork') === h) return; b.classList.toggle('pp-nowork', h); if (h) map.closePopup(); }
  function workBack() { const st = ppState(); if (!st.hideWork) return; delete st.hideWork; persist(); workApply(); if (deskOn() && st.open) ppRows(); }
  /** How many projects are on the map, of how many (the tick on the Projects heading). */
  function ppShown() { const st = ppState(), hid = workHidden(); let on = 0, n = 0; for (const x of allProjects()) { n++; if (x === S.project ? !hid : st.show[x]) on++; } return { on, n }; }
  function ppHead() { const b = $('ppSel'); if (!b) return; const c = ppShown(), all = c.n > 0 && c.on === c.n; b.checked = all; b.indeterminate = !all && c.on > 0; b.disabled = !c.n; b.title = all ? 'All the projects are on the map. Untick: hide them all' : 'Tick: show all the projects on the map'; }
  /** All the projects on the map, or none (in the Globe view the project you work on too). */
  function ppShowAll(on) { const st = ppState(); if (on) { allProjects().forEach((n) => { if (n !== S.project) st.show[n] = true; }); delete st.hideWork; } else { st.show = {}; if (deskOn() && !st.gcap && window.GeGlobe && S.project) st.hideWork = S.project; } persist(); workApply(); ppRows(); otherDraw(); pfTickSync(); LOG.info('pane.all', { on: !!on }); }
  const ppWidth = (w) => Math.round(Math.max(240, Math.min(Number(w) || 292, Math.min(640, innerWidth - 432))));
  /* (beta 7.77, the owner, with a picture: "can you add a collapsible panel side ways? on computer there will be a side button to view the MAP Layer Pane, Project Pane, and Soon to
     add the Network Layer pane … allow user to drag the pane sorting as needed. by default: MAP Layer, Project") The side buttons (#paneRail): one for each pane, always there on a
     computer. A click shows its pane or puts it away; with none shown the map has the whole width. A pane is dragged by its title, or by its button, above or under the other (Alt +
     up / down on the button). A pane to come (the Network Layers) is one more line of PANES. Kept in S.pane: open (one shown or more), poff { key: true } (put away), pord (their order). */
  function PANES() { return [['lay', 'paneLay', () => [$('ggLay')]], ['proj', 'paneProj', () => [document.querySelector('#projPane .pp-head'), $('ppBody'), document.querySelector('#projPane .pp-foot')]]]; }
  function paneCap() { return !!ppState().gcap || !window.GeGlobe; } // (the Capture view: Find and the Projects, as before)
  function paneOrd() { const L = PANES().map(([k]) => k), o = ppState().pord; return [...new Set((Array.isArray(o) ? o : []).filter((k) => L.includes(k)).concat(L))]; }
  /** Is a pane shown (on a computer)? */
  function paneOn(k) { const st = ppState(); return !!st.open && (paneCap() ? k === 'proj' : !(st.poff || {})[k]); }
  /** The panes as the user left them: which are shown, and their order (moved in the page too, so that Tab goes through them in it). */
  function paneApply() {
    const st = ppState(), b = document.body, P = $('projPane'), ord = paneOrd(), low = ord.indexOf('lay') > ord.indexOf('proj');
    b.classList.toggle('pane-nolay', !paneOn('lay')); b.classList.toggle('pane-noproj', !paneOn('proj')); b.classList.toggle('pane-laylow', low);
    if (P.dataset.ord !== ord.join()) { P.dataset.ord = ord.join(); const at = $('ppMenu'), y = $('ppBody').scrollTop, z = $('ggLayBody').scrollTop; ord.forEach((k, i) => { if (i === 1) P.insertBefore($('ggSplit'), at); PANES().find(([x]) => x === k)[2]().forEach((e) => P.insertBefore(e, at)); $('paneRail').appendChild($(PANES().find(([x]) => x === k)[1])); }); $('ppBody').scrollTop = y; $('ggLayBody').scrollTop = z; }
    PANES().forEach(([k, id]) => { const e = $(id), on = paneOn(k), nm = e.dataset.nm; e.setAttribute('aria-pressed', String(on)); e.title = `${nm}: ${on ? 'put it away' : 'show it'}. Drag: above or under the other`; }); $('paneLay').hidden = paneCap();
    const t = $('ppTog'); t.textContent = st.open ? '\u00ab' : '\u00bb'; t.title = st.open ? 'Put the panes away' : 'Show the panes'; t.setAttribute('aria-label', t.title); t.setAttribute('aria-expanded', String(!!st.open));
  }
  /** A pane shown (true), put away (false). The last one put away: all closed; one shown from there: that one alone. */
  function paneSet(k, on) {
    const st = ppState(); if (paneOn(k) === on) return; const off = { ...(st.poff || {}) };
    if (paneCap()) st.open = on; else if (on) { if (!st.open) PANES().forEach(([x]) => { off[x] = true; }); delete off[k]; st.open = true; } else if (PANES().every(([x]) => x === k || !paneOn(x))) st.open = false; else off[k] = true;
    if (Object.keys(off).length) st.poff = off; else delete st.poff; persist(); deskLayout(); if (st.open) ppRows(); map.invalidateSize({ animate: false }); LOG.info('pane.show', { k, on });
  }
  function paneMove(k, to) { const o = paneOrd(), i = o.indexOf(k); if (i < 0 || to < 0 || to >= o.length || to === i) return; o.splice(i, 1); o.splice(to, 0, k); const st = ppState(); if (o.join() === PANES().map(([x]) => x).join()) delete st.pord; else st.pord = o; persist(); paneApply(); LOG.info('pane.order', { o: o.join() }); }
  function deskLayout() {
    const on = deskOn(), st = ppState(), b = document.body;
    const was = b.classList.contains('deskpane') + ':' + b.classList.contains('pp-closed');
    b.classList.toggle('deskpane', on); b.classList.toggle('pp-closed', on && !st.open); tabLand(); paneApply();
    if (on && st.open && st.w) b.style.setProperty('--ppw', `${ppWidth(st.w)}px`); else b.style.removeProperty('--ppw'); // v2.43 beta 2.1: the width the user dragged ((beta 7.77) --pw: the side buttons and the panes)
    if (on) { b.style.setProperty('--tbh', `${$('topbar').offsetHeight}px`); b.style.setProperty('--bbh', `${$('bottombar').offsetHeight}px`); }
    try { if (window.GeGlobe) window.GeGlobe.layout(on, st); } catch (e) { /* (beta 7.51, Globe) the Globe never stops the app */ } // on a computer, two views ((beta 7.52) st.gcap): Globe in the middle and the small camera under the location button, or Capture in the middle as before and the small Globe there
    workApply(); // (beta 7.53) the project you work on, unticked in the Globe view: off the map
    if (was !== b.classList.contains('deskpane') + ':' + b.classList.contains('pp-closed')) map.invalidateSize({ animate: false });
  }
  function deskRender() {
    if (!deskOn()) { otherDraw(); workApply(); return; } // ((beta 7.66, B11) on a phone too: the ticked tasks, faded)
    deskLayout(); // (the bars' heights: the text size may have changed)
    const st = ppState(), names = new Set(allProjects()); let gone = false;
    if (st.hideWork && st.hideWork !== S.project) { delete st.hideWork; gone = true; workApply(); } // (beta 7.53) another project opened: it is on the map
    for (const k of Object.keys(st.show)) if (!names.has(k)) { delete st.show[k]; gone = true; } // a deleted project is not ticked if made again
    if (gone) persist();
    if (st.open) ppRows();
    otherDraw();
  }
  // Sort by the last edit (newest or oldest first) or the name; group by category (Survey, PAT, Cleanup, FAT) or territory (the
  // online sheet's Project Data → Territory, as T1…T8). The last edit: the newest save of its records, its route or its completion.
  const PP_KIND = ['survey', 'PAT', 'Cleanup', 'FAT'];
  function ppFigures() { // each project's records, poles and newest save, in one pass over the records
    const F = new Map(), get = (n) => F.get(n) || F.set(n, { n: 0, poles: 0, t: '' }).get(n);
    for (const x of points) { const f = get(x.project); f.n++; if (elemOf(x) === 'Pole') f.poles++; const u = String(x.updated || x.created || x.takenAt || ''); if (u > f.t) f.t = u; }
    return (name) => { const f = F.get(name) || { n: 0, poles: 0, t: '' }, m = pmeta(name); let t = f.t; for (const v of [m.linksAt, m.completedAt]) if (String(v || '') > t) t = String(v); return { ...f, t }; };
  }
  function ppTerr(name) {
    const m = pmeta(name), task = m.taskId && S.cloud && (S.cloud.tasks || []).find((t) => t.id === m.taskId);
    const v = (task && (task.territory || extraOf(task, 'Territory'))) || m.territory || ((m.siteExtra || []).find(([k]) => /^territory$/i.test(String(k).trim())) || [])[1] || sfGet(siteFieldsOf(name), /^territory$/i);
    return terrCode(v);
  }
  const ppWhen = (t) => { const d = new Date(t); if (!t || isNaN(d)) return ''; return d.toDateString() === new Date().toDateString() ? `today, ${d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : ppDate(t); }; // v2.43 beta 2.1: the time only for today
  const ppDate = (t) => { const d = new Date(t); if (!t || isNaN(d)) return ''; const o = { day: 'numeric', month: 'short' }; if (d.getFullYear() !== new Date().getFullYear()) o.year = 'numeric'; return d.toLocaleDateString(undefined, o); };
  /* (beta 7.67, the owner: "add a date added sorting. aside from name") */
  const PP_SORTS = [['new', 'Last edit, newest first'], ['old', 'Last edit, oldest first'], ['added', 'Date added, newest first'], ['addedOld', 'Date added, oldest first'], ['name', 'Name, A to Z']];
  function ppSortNow() { const s = ppState().sort; return PP_SORTS.some(([v]) => v === s) ? s : 'new'; }
  function ppRows() {
    const st = ppState(), q = $('ppQ').value.trim().toUpperCase(), box = $('ppRows'), names = allProjects();
    pfAutoRun(); const au = pfAutoOn(); $('ppGroupBtn').hidden = au; // ((beta 7.66, B5.7) the app's folders: the tree replaces Group (sorting stays); Group as before after Put them back
    const sort = ppSortNow(), group = !au && ['cat', 'terr'].includes(st.group) ? st.group : '';
    const SL = Object.fromEntries(PP_SORTS), GL = { '': 'None', cat: 'Category', terr: 'Territory' };
    $('ppSortBtn').title = `Sort: ${SL[sort]}`; $('ppSortBtn').setAttribute('aria-label', `Sort: ${SL[sort]}`); $('ppSortBtn').classList.toggle('set', sort !== 'new');
    $('ppGroupBtn').title = `Group: ${GL[group]}`; $('ppGroupBtn').setAttribute('aria-label', `Group: ${GL[group]}`); $('ppGroupBtn').classList.toggle('set', !!group);
    $('ppN').textContent = String(names.length);
    box.innerHTML = '';
    const fig = ppFigures(), gview = deskOn() && !st.gcap && !!window.GeGlobe; ppHead();
    const list = names.filter((n) => !q || String(n).toUpperCase().includes(q)).map((name) => ({ name, t: fig(name).t, kind: projKind(name), terr: group === 'terr' ? ppTerr(name) : '' }));
    // ((beta 7.67) by its last edit (a project with no record yet: the day it came), the day it came, or its name; no date: last; the project just made: first
    const vOf = /^added/.test(sort) ? pfAddedOf : (n) => fig(n).t || pfAddedOf(n), top = pfTopName(), dir = sort === 'old' || sort === 'addedOld' ? 1 : -1;
    const cmp = (a, b) => { if (a !== b && (a === top || b === top)) return a === top ? -1 : 1; let c = 0; if (sort !== 'name') { const x = vOf(a), y = vOf(b); c = !x || !y ? (x ? 0 : 1) - (y ? 0 : 1) : dir * ((x > y) - (x < y)); } return c || String(a).localeCompare(String(b), undefined, { numeric: true }); };
    list.sort((x, y) => cmp(x.name, y.name));
    const pfT = group ? null : pfPaneRows(q, (n) => fig(n).t, sort, cmp, vOf); // (beta 7.57, project folders) with a folder: the list as a tree, folders first (not while grouped by category or territory)
    box.classList.toggle('pf-tree', !!pfT); // ((beta 7.68) its rows' look: from the first time it is drawn)
    const gKey = (x) => (group === 'cat' ? x.kind : group === 'terr' ? x.terr || '' : '');
    const gLbl = (k) => (group === 'cat' ? (k === 'survey' ? 'SURVEY' : k.toUpperCase()) : k || 'No territory');
    const keys = pfT ? [''] : [...new Set(list.map(gKey))].sort((a, c) => (group === 'cat' ? PP_KIND.indexOf(a) - PP_KIND.indexOf(c) : (a === '') - (c === '') || a.localeCompare(c, undefined, { numeric: true })));
    for (const k of keys) {
      const rowsOf = list.filter((x) => gKey(x) === k), fk = `${group}:${k}`, folded = !!(group && st.fold && st.fold[fk]);
      if (group) { // a group's heading folds and unfolds it (kept)
        const h = document.createElement('button'); h.type = 'button'; h.className = 'pp-grp'; h.dataset.k = fk; h.textContent = `${gLbl(k)} · ${rowsOf.length}`;
        h.setAttribute('aria-expanded', String(!folded)); h.title = folded ? 'Unfold' : 'Fold';
        h.addEventListener('click', () => { st.fold = st.fold || {}; if (folded) delete st.fold[fk]; else st.fold[fk] = true; persist(); ppRows(); });
        box.appendChild(h);
      }
      if (folded) continue;
      for (const { name, t, pf, d, ip } of pfT || rowsOf) {
      if (pf) { box.appendChild(pfFolderRow(pf, true)); continue; } // (beta 7.57) a folder's row
      const m = pmeta(name), work = name === S.project, kind = projKind(name), acc = m.mode === 'acceptance', fg = fig(name);
      const n = acc ? fg.n : fg.poles;
      const r = document.createElement('div'); r.className = `pp-row${work ? ' on' : ''}${ppLit === name ? ' lit' : ''}${pfT ? ' pp-t' : ''}`; /* ((beta 7.67) in a project folder: one line ((beta 7.68) every row of the tree) */ r.style.setProperty('--c', ppColor(name)); r.dataset.name = name;
      const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = work ? !workHidden() : !!st.show[name]; cb.disabled = work && !gview; // (beta 7.53) in the Globe view the project you work on can be unticked too
      cb.title = work && !gview ? 'The project you work on is always shown' : 'Show it on the map'; cb.setAttribute('aria-label', `Show ${name} on the map`);
      if (!work) { cb.className = 'pf-tk'; cb.dataset.tn = name; } else cb.className = 'pp-wk'; // ((beta 7.66, B11) its folder's tick follows it)
      cb.addEventListener('change', () => { if (work) { if (cb.checked) delete st.hideWork; else st.hideWork = name; persist(); workApply(); pfTickSync(); } else pfTick([name], cb.checked); ppHead(); }); // ((beta 7.68) its folders' ticks follow)
      const sw = document.createElement('span'); sw.className = 'pp-sw'; sw.setAttribute('aria-hidden', 'true');
      const nb = document.createElement('button'); nb.type = 'button'; nb.className = 'pp-name'; nb.textContent = pfTaskLabel(name, ip); nb.title = `${name}: the map goes there`;
      if (ip && q && !nb.textContent.toUpperCase().includes(q) && name.toUpperCase().includes(q)) nb.textContent += ` · ${name}`; // ((beta 7.68) found by its own name: that is said)
      nb.addEventListener('click', () => ppGo(name));
      let ob; // v2.42.28: Open works on it at once; the project you work on says so
      if (work) { ob = document.createElement('span'); ob.className = 'pp-here'; ob.textContent = 'Working on'; ob.title = 'The project you work on'; }
      else { ob = document.createElement('button'); ob.type = 'button'; ob.className = `pp-open${au ? ' pf-open' : ''}`; ob.textContent = 'Open'; ob.setAttribute('aria-label', `Open ${name}: work on it`); ob.disabled = !!routeMode; ob.title = routeMode ? 'Finish the cable first (Done)' : `Work on ${name}`; ob.addEventListener('click', () => ppOpen(name)); }
      const mb = document.createElement('button'); mb.type = 'button'; mb.className = 'pp-more'; mb.textContent = '⋯'; mb.setAttribute('aria-haspopup', 'menu');
      mb.setAttribute('aria-expanded', String(ppMenuFor === name)); mb.setAttribute('aria-label', `More for ${name}`);
      mb.addEventListener('click', (e) => { e.stopPropagation(); ppMenu(name, mb); });
      const meta = document.createElement('span'); meta.className = 'pp-meta';
      [group !== 'cat' && [taskBadge(name).t, ''], [`${n} ${acc ? 'element' : 'pole'}${n === 1 ? '' : 's'}`, ''], t && [`Edited ${ppWhen(t)}`, ''], m.completedAt && ['✓ Complete', 'done']]
        .filter(Boolean).forEach(([tx, c]) => { const x = document.createElement('span'); x.textContent = tx; if (c) x.className = c; meta.appendChild(x); });
      const acts = document.createElement('span'); acts.className = 'pp-acts'; // v2.43 beta 2.1: Site details, the mailbox and Send, then Open and More
      { const fl = C.driveLink(pmeta(name).siteLink); if (fl) { const fb = ppIcon('folder', 'Folder', `Open the Google Drive folder of ${name}`); fb.addEventListener('click', (e) => { e.stopPropagation(); openExternal(fl); }); acts.appendChild(fb); } } // beta 3.9: its site's Drive folder (none without one)
      if (siteInfoRows(name).length > 1) { const ib = ppIcon('info', 'Site details', `Site details of ${name}: to copy`); ib.addEventListener('click', (e) => { e.stopPropagation(); siteInfoOpen(name); }); acts.appendChild(ib); }
      if (tmHooks.ppIcons) tmHooks.ppIcons(name).forEach((x) => acts.appendChild(x));
      if (au && name !== S.project && pfCanDraw(name)) { const db = ppIcon('pfdraw', 'Drawing', cefHooks.isCef && cefHooks.isCef(name) ? `Open the CEF plan of ${name}` : `Open ${name} in the Drawing`); db.classList.add('pf-draw'); db.disabled = !!routeMode; db.addEventListener('click', (e) => { e.stopPropagation(); guard(() => pfDraw(name), 'Not opened'); }); acts.appendChild(db); } // ((beta 7.66, B12) the pencil
      if (pfT) { // (beta 7.67, the owner: "compress the details so that it will not take up so much space") one line: the task's name, its poles, Open; its buttons over its figures while the row is pointed at or has the focus, always when one of them waits for the user (a badge)
        r.title = [...meta.children].map((x) => x.textContent).join(' · '); const ic = document.createElement('span'); ic.className = 'pp-ics'; ic.append(...acts.childNodes); if (!work) ic.append(ob); ic.append(mb); acts.append(ic); // ((beta 7.68) Open and ⋯ with them
        { const nx = [...meta.children].find((x) => /^\d+ (pole|element)s?$/.test(x.textContent)); if (nx) nx.className = 'n'; const dn = [...meta.children].find((x) => x.className === 'done'); if (dn && nx) { nx.textContent = `✓ ${nx.textContent}`; dn.remove(); } } // ((beta 7.68) one figure beside the name; ✓: complete)
      }
      if (!pfT) acts.append(ob, mb); else if (work) acts.append(ob);
      const sub2 = document.createElement('span'); sub2.className = 'pp-sub'; sub2.append(meta, acts);
      r.append(cb, sw, nb, sub2); if (pfT) pfRowMark(r, PF.pkey(name), d); box.appendChild(r);
      if (work && !acc && isOdn(name)) { const q = document.createElement('div'); q.className = 'pp-odn'; q.setAttribute('role', 'group'); q.setAttribute('aria-label', `ODN network of ${name}`); if (r.style.getPropertyValue('--d')) q.style.setProperty('--d', r.style.getPropertyValue('--d')); /* ((beta 7.73) the open ODN task's network, in sight: the page was behind the project's badge only */
        pfOdnRows(name).slice(0, 2).forEach((x) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn small'; b.dataset.odn = /^Auto/.test(x.t) ? 'auto' : 'open'; b.textContent = x.t.replace('…', ''); b.disabled = !!routeMode; b.addEventListener('click', (e) => { e.stopPropagation(); guard(() => x.do(), 'Not opened'); }); q.appendChild(b); }); box.appendChild(q); }
      }
    }
    if (!names.length) box.innerHTML = '<p class="hint">No project yet: + New.</p>';
    else if (!list.length && !(pfT && pfT.length)) box.innerHTML = `<p class="hint">No project matches “${C.xmlEsc($('ppQ').value.trim())}”.</p>`;
  }
  /** v2.43 beta 2.1: a small icon button of the pane (its name shows on hover and to screen readers). */
  function ppIcon(kind, label, title) {
    const b = document.createElement('button'); b.type = 'button'; b.className = `ppi ${kind}`; b.title = title || label; b.dataset.tip = label; b.setAttribute('aria-label', title || label);
    b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${TOOL_ICON[kind]}"/></svg>`;
    return b;
  }
  function ppGo(name) {
    ppMenuClose();
    const pts = points.filter((x) => x.project === name && Number.isFinite(x.lat) && Number.isFinite(x.lon));
    if (!pts.length) { toast(`“${name}” has no records yet`); return; }
    const st = ppState(); if (name === S.project) workBack(); else if (!st.show[name]) { st.show[name] = true; persist(); ppRows(); }
    if (pts.length === 1) map.setView([pts[0].lat, pts[0].lon], 18); else map.fitBounds(L.latLngBounds(pts.map((x) => [x.lat, x.lon])).pad(0.15), { maxZoom: 19 });
    otherDraw();
  }
  function ppMenuClose() {
    if (!ppMenuFor) return false;
    ppMenuFor = null; $('ppMenu').hidden = true;
    $('projPane').querySelectorAll('.pp-more[aria-expanded="true"], .pp-ico[aria-expanded="true"]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
    return true;
  }
  const ppAct = (name, fn) => { if (name !== S.project) openTask(name); fn(); }; // Export and Mark complete: on the project open
  /** v2.42.28: Open (the pane, its ⋯, a pole of another project): work on that project, as Projects does at the top. The project you
      leave stays on the map, faded (its tick on). From a pole: the map stays where it is and that pole is ringed. Not while a cable is
      drawn (finish it first). */
  function ppOpen(name, keepView, pole) {
    ppMenuClose();
    if (routeMode) { toast('Finish the cable first: tap Done', 3000); return; }
    if (!name || name === S.project) return;
    const st = ppState(), prev = S.project; if (prev) { st.show[prev] = !workHidden(); delete st.hideWork; persist(); } // ((beta 7.53) a project left unticked stays off the map)
    map.closePopup();
    if (pole) { hlFrom = ''; hlQ = ''; hlId = pole.id; }
    openTask(name, { keepView: !!keepView });
    if (pole) hlDraw();
    LOG.info('pane.open', { from: pole ? 'pole' : keepView ? 'here' : 'pane' });
  }
  function ppMenu(name, btn) {
    const was = ppMenuFor === name; ppMenuClose(); if (was) return;
    ppMenuFor = name; btn.setAttribute('aria-expanded', 'true');
    const m = pmeta(name), acc = m.mode === 'acceptance', menu = $('ppMenu'); menu.innerHTML = '';
    const items = [...(name !== S.project ? [['Open this project', () => ppOpen(name), 'first']] : []), ['Zoom to the project', () => ppGo(name)],
      ...(pfAutoOn() ? [pfCanDraw(name) && ['Open in Drawing', () => guard(() => pfDraw(name), 'Not opened')], !acc && ['Open CEF plan', () => guard(() => pfDraw(name, 'cef'), 'Not opened')], !acc && BOQ_PURPOSES.includes(svPurpose(name)) && ['Open splicing', () => guard(() => pfDraw(name, 'splice'), 'Not opened')],
        ...pfOdnRows(name).map((x) => [x.t, () => guard(() => x.do(), `${x.t.replace('…', '')} not opened`)]),
        ...pfNextRows(name).filter((x) => x && x !== '-').map((x) => [x.t, () => guard(() => x.do(), `${x.t.replace('…', '')} failed`)])].filter(Boolean) : []), // ((beta 7.66, B5.5) the task's items too
      ['Share…', () => guard(() => shareProject(name))],
      [acc ? 'Export…' : 'Export plan…', () => ppAct(name, () => { exportPick = acc ? null : 'doDxf'; planExport = !acc; $('exportBtn').click(); })], /* beta 6.7 (UX step 3): as the Drawing's Export plan */
      [m.completedAt ? 'Undo complete…' : 'Mark complete…', () => ppAct(name, () => $('doneBtn').click())],
      ...(pfOn() ? [['Move to folder…', () => guard(() => pfMoveAsk(pfMenuKeys(name)), 'Move to folder')], ['Cut', () => pfCut(pfMenuKeys(name))], ...(pfClip ? [['Paste here', () => pfPaste(pfIntoOf(PF.pkey(name)))]] : [])] : []), /* (beta 7.57, project folders) once there is a folder; several rows picked and this one among them: all of them */
      null,
      ['Delete…', () => guard(() => deleteProject(name)), 'del']];
    for (const it of items) {
      if (!it) { menu.appendChild(document.createElement('hr')); continue; }
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'menuitem'); b.textContent = it[0]; if (it[2]) b.className = it[2];
      b.addEventListener('click', () => { ppMenuClose(); LOG.info('pane.menu', { what: it[0].replace('…', '') }); it[1](); }); menu.appendChild(b);
    }
    const pr = $('projPane').getBoundingClientRect(), br = btn.getBoundingClientRect();
    menu.hidden = false; menu.style.top = `${Math.max(4, Math.min(br.bottom - pr.top + 4, pr.height - Math.max(266, menu.offsetHeight + 8)))}px`; // ((beta 7.57) a longer menu still fits)
    menu.querySelector('button').focus({ preventScroll: true });
  }
  document.addEventListener('click', (e) => { if (ppMenuFor && !(e.target.closest && e.target.closest('#ppMenu, .pp-more, .pp-ico'))) ppMenuClose(); });
  // Sort and Group: two icons beside the search, each a small menu (✓ on the one chosen; a dot on the icon when not the default)
  function ppPick(kind, btn) {
    const key = `:${kind}`, was = ppMenuFor === key; ppMenuClose(); if (was) return;
    ppMenuFor = key; btn.setAttribute('aria-expanded', 'true');
    const st = ppState(), menu = $('ppMenu'), cur = kind === 'sort' ? ppSortNow() : (['cat', 'terr'].includes(st.group) ? st.group : '');
    const opts = kind === 'sort' ? PP_SORTS : [['', 'None'], ['cat', 'Category'], ['terr', 'Territory']];
    menu.innerHTML = `<span class="mh">${kind === 'sort' ? 'Sort by' : 'Group by'}</span>`;
    for (const [v, t] of opts) {
      const b = document.createElement('button'); b.type = 'button'; b.setAttribute('role', 'menuitemradio'); b.setAttribute('aria-checked', String(v === cur)); b.dataset.v = v; b.textContent = t;
      b.addEventListener('click', () => { ppMenuClose(); st[kind] = v; if (kind === 'sort') delete S.pfTop; persist(); ppRows(); }); menu.appendChild(b);
    }
    const pr = $('projPane').getBoundingClientRect(), br = btn.getBoundingClientRect(); menu.hidden = false;
    menu.style.top = `${Math.max(4, Math.min(br.bottom - pr.top + 4, pr.height - menu.offsetHeight - 6))}px`; // ((beta 7.67) all of it inside the pane: five sorts now, and the Layers above take part of the height)
    (menu.querySelector('[aria-checked="true"]') || menu.querySelector('button')).focus({ preventScroll: true });
  }
  $('ppSortBtn').addEventListener('click', (e) => { e.stopPropagation(); ppPick('sort', e.currentTarget); });
  $('ppGroupBtn').addEventListener('click', (e) => { e.stopPropagation(); ppPick('group', e.currentTarget); });
  function otherDraw() {
    if (!otherLayer) { map.createPane('otherPane'); map.getPane('otherPane').style.zIndex = 390; otherRenderer = L.canvas({ pane: 'otherPane', padding: 0.3 }); otherLayer = L.layerGroup().addTo(map); }
    otherLayer.clearLayers();
    const st = ppState(), names = allProjects().filter((n) => n !== S.project && st.show[n]).slice(0, deskOn() ? Infinity : PF_TICK_MAX), z = map.getZoom(); // ((beta 7.66, B11) on a phone too, at most PF_TICK_MAX)
    if (!names.length || z < 12) return; // far out: nothing (thousands of points); from zoom 12 the spans, from 15 the poles too
    const bb = map.getBounds().pad(0.5), poles = z >= 15;
    for (const name of names) {
      const col = ppColor(name), pts = points.filter((x) => x.project === name && Number.isFinite(x.lat) && Number.isFinite(x.lon)), by = new Map(pts.map((x) => [String(x.id), x]));
      for (const l of pmeta(name).links || []) { // its route: the spans between its records
        const A = by.get(String(l[0])), B = by.get(String(l[1])); if (!A || !B || (!bb.contains([A.lat, A.lon]) && !bb.contains([B.lat, B.lon]))) continue;
        L.polyline([[A.lat, A.lon], [B.lat, B.lon]], { renderer: otherRenderer, color: col, weight: 2.5, opacity: 0.5, interactive: false }).addTo(otherLayer);
      }
      for (const x of poles ? pts : []) {
        if (!bb.contains([x.lat, x.lon])) continue;
        const mk = L.circleMarker([x.lat, x.lon], { renderer: otherRenderer, radius: 4.5, color: col, weight: 1, opacity: 0.75, fillColor: col, fillOpacity: 0.5, bubblingMouseEvents: false });
        mk.on('click', () => otherTap(x, name)); mk.addTo(otherLayer);
      }
    }
  }
  function otherTap(x, name) {
    ppLit = name; const st = ppState();
    if (deskOn()) { paneSet('proj', true); ppRows(); const row = [...$('ppRows').children].find((r) => r.dataset && r.dataset.name === name); if (row) row.scrollIntoView({ block: 'nearest' }); } // ((beta 7.66, B11) on a phone: the pole's ID and Open only)
    const el = document.createElement('div'); el.innerHTML = `<b class="mono">${C.xmlEsc(recName(x) || '(no ID)')}</b><br><span>${C.xmlEsc(name)}</span>`;
    const go = document.createElement('button'); go.type = 'button'; go.className = 'pp-go'; go.textContent = 'Open this project'; go.disabled = !!routeMode; go.title = routeMode ? 'Finish the cable first (Done)' : `Work on ${name}; the map stays here`; // v2.42.28
    go.addEventListener('click', () => ppOpen(name, true, x)); el.appendChild(go);
    L.popup({ closeButton: false, autoPan: true, className: 'pp-pop', offset: [0, -4] }).setLatLng([x.lat, x.lon]).setContent(el).openOn(map);
  }
  map.on('popupclose', () => { if (ppLit) { ppLit = null; if (deskOn()) ppRows(); } });
  map.on('moveend', () => { clearTimeout(otherT); if (Object.values(ppState().show).some(Boolean)) otherT = setTimeout(otherDraw, 120); }); // ((beta 7.66, B11) a phone's ticks too) // (once the map has stopped: not at each step of a held key)
  $('ppTog').addEventListener('click', () => { const st = ppState(); st.open = !st.open; persist(); deskLayout(); ppRows(); });
  { // (beta 7.77) the side buttons: a click shows or puts away; a drag (of the button, or of a pane's title) puts the pane above or under the other
    let d = null, tick = 0; const secs = (k) => PANES().find(([x]) => x === k)[2]().filter((e) => e && e.offsetHeight), mark = () => document.querySelectorAll('.pane-into').forEach((e) => e.classList.remove('pane-into', 'top'));
    const down = (e, k, rail) => { if (e.button || !deskOn() || (!rail && (!paneOn('lay') || !paneOn('proj'))) || paneCap()) return; d = { k, y: e.clientY, rail, on: false, to: -1 }; };
    PANES().forEach(([k, id]) => { const b = $(id); b.addEventListener('pointerdown', (e) => down(e, k, true));
      b.addEventListener('click', (e) => { if (Date.now() - tick < 350) { e.preventDefault(); return; } paneSet(k, !paneOn(k)); });
      b.addEventListener('keydown', (e) => { if (!e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return; e.preventDefault(); paneMove(k, paneOrd().indexOf(k) + (e.key === 'ArrowDown' ? 1 : -1)); b.focus(); }); });
    [['lay', '#ggLay .gg-head'], ['proj', '#projPane .pp-head']].forEach(([k, q]) => document.querySelector(q).addEventListener('pointerdown', (e) => { if (!e.target.closest('button,input,label')) down(e, k, false); }));
    const stop = () => { if (!d) return; d = null; mark(); document.body.classList.remove('pane-drag'); };
    window.addEventListener('pointermove', (e) => { if (!d) return; if (!d.on) { if (Math.abs(e.clientY - d.y) < 7) return; d.on = true; document.body.classList.add('pane-drag'); }
      e.preventDefault(); const o = paneOrd(), was = o.indexOf(d.k); mark(); d.to = -1;
      o.forEach((k, i) => { if (k === d.k) return; const E = d.rail ? [$(PANES().find(([x]) => x === k)[1])] : secs(k); if (!E.length) return; const a = E[0].getBoundingClientRect(), z = E[E.length - 1].getBoundingClientRect(), mid = d.rail ? (a.top + z.bottom) / 2 : i < was ? a.top + Math.min(90, (z.bottom - a.top) / 2) + 20 : a.top + 20;
        if (i < was ? e.clientY < mid : e.clientY > mid) { if (d.to < 0 || i < was) d.to = i; const L = i < was ? E[0] : E[E.length - 1]; L.classList.add('pane-into'); L.classList.toggle('top', i < was); } }); });
    window.addEventListener('pointerup', () => { if (!d) return; const { k, to, on } = d; stop(); if (!on) return; tick = Date.now(); if (to >= 0) paneMove(k, to); }); window.addEventListener('pointercancel', stop);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && d && d.on) { e.preventDefault(); e.stopPropagation(); stop(); tick = Date.now(); } }, true);
  }
  $('ppQ').addEventListener('input', ppRows);
  $('ppAll').addEventListener('click', () => ppShowAll(true));
  $('ppNone').addEventListener('click', () => ppShowAll(false));
  $('ppSel').addEventListener('change', (e) => ppShowAll(e.target.checked)); // (beta 7.53) the tick on the Projects heading: all of them, or none
  try { new MutationObserver(() => { if (S.pane && S.pane.hideWork && ['routing', 'xcdraw', 'fixing', 'xfix'].some((c) => document.body.classList.contains(c))) workBack(); }).observe(document.body, { attributes: true, attributeFilter: ['class'] }); } catch (e) { /* (a cable or a place worked on: the project is on the map again) */ }
  $('ppNew').addEventListener('click', () => { ppMenuClose(); openNewProject(); });
  $('pfMapBtn').addEventListener('click', () => guard(pfMapShow, 'Not shown')); // ((beta 7.66, B11) Projects' heading: the ticked tasks on the map)
  $('ppOpenShared').addEventListener('click', () => { ppMenuClose(); $('openShared').click(); }); // v2.43 beta 2.1: beside + New
  $('ppShareMany').addEventListener('click', () => { ppMenuClose(); $('bulkShareBtn').click(); });
  if (deskMQ) { const ch = () => { deskLayout(); deskRender(); if (!$('drawing').hidden) setWhat(deskOn() && S.drwWhatDesk !== false, false);
      if (stack.includes('drawing')) { [['export', () => $('export').classList.contains('plan')], ['drwStyle', () => stack.indexOf('drwStyle') > stack.indexOf('drawing')]].forEach(([k, f]) => { if (stack.includes(k) && f()) $(k).classList.toggle('side', deskOn()); }); document.body.classList.toggle('drwside', deskOn() && ['export', 'drwStyle'].some((k) => stack.includes(k) && $(k).classList.contains('side'))); } }; /* v2.42.28 */ if (deskMQ.addEventListener) deskMQ.addEventListener('change', ch); else if (deskMQ.addListener) deskMQ.addListener(ch); }
  { let rz = 0; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (deskOn()) deskLayout(); }, 150); }); }
  deskLayout();

