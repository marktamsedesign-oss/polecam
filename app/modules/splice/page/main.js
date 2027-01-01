/* G-eSAA · Splicing details · the page (part 6: the page itself: render, the A3 sheets and the export through the app, keys, the start from the
   app's project, the app's calls (AskPage: back, flush)) */
(function () {
  'use strict';
  var C = window.UIcore, ST = C.ST, $ = C.$, esc = C.esc, SP = C.SP;
  var S = function () { return window.UIstage; }, T = function () { return window.UItb; }, P = function () { return window.UIpanel; }, X = function () { return window.UIspl; };

  /* ---------- the page drawn from the state ---------- */
  function render() {
    if (!ST.ctx) return;
    (ST.seen = ST.seen || {})[ST.view] = 1; /* (stage 31, F9: a drawing once seen is kept where it is from the next change on; both once the first questions are answered, core.arranged) */
    $('projName').textContent = ST.name || (ST.model.title || {}).project || 'Project';
    var sb = $('stageBadge'); sb.textContent = ST.set.stage === 'built' ? 'AS-BUILT' : 'AS-PLAN'; sb.setAttribute('data-stage', ST.set.stage);
    sb.title = ST.set.stage === 'built' ? 'As-Built: the project\'s purpose (the testing is asked)' : 'As-Plan: the project\'s purpose';
    var vo = $('viewOnly'); vo.hidden = !ST.viewOnly; if (ST.viewOnly) vo.textContent = 'View only: ' + C.viewWhy() + '. You can look and export; nothing is changed.';
    var cd = $('cefDown'); if (cd) { cd.hidden = !ST.cefDown; cd.textContent = ST.cefDown || ''; }
    var cn = $('cefNote'); if (cn) { cn.hidden = !ST.cefNote; cn.textContent = ST.cefNote || ''; }
    var ab = $('asbPlan'), AX = ab ? asbDiff() : null; if (ab) { ab.hidden = !AX; if (AX) { ab.textContent = AX.text; ab.classList.toggle('chg', AX.changed.length + AX.gone.length > 0); } } /* ((beta 7.61, H) started from the As-Plan: what differs from it */
    var cw = $('cefSwap'); if (cw) { cw.hidden = !ST.cefSwap; $('cefSwapT').textContent = ST.cefSwap || ''; $('cefSwapOk').hidden = !!ST.viewOnly; } /* ((beta 7.61, G) CEF plans taken alone from a file: the sites to check, until Checked */ /* ((beta 7.61, E) a CEF plan's riser pole that is not a pole of the survey) */ /* ((beta 7.61, C) a site's CEF plan the app could not read: the survey's ODF is used, and said) */
    notesFold();
    $('resetBtn').hidden = !!ST.viewOnly; $('addBtn').hidden = !!ST.viewOnly; document.body.classList.toggle('busy', !!ST.busy);
    document.querySelectorAll('[data-mode]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-mode') === ST.mode)); });
    document.querySelectorAll('[data-view]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-view') === ST.view)); });
    $('undoBtn').disabled = !ST.undo.length || !!ST.viewOnly; $('redoBtn').disabled = !ST.redo.length || !!ST.viewOnly;
    $('undoBtn').title = ST.undo.length ? 'Undo: ' + ST.undo[ST.undo.length - 1].what + ' (Ctrl+Z)' : 'Undo (Ctrl+Z)';
    $('redoBtn').title = ST.redo.length ? 'Redo: ' + ST.redo[ST.redo.length - 1].what + ' (Ctrl+Y)' : 'Redo (Ctrl+Y)';
    $('stage').classList.toggle('edit', ST.mode === 'edit');
    /* (stage 32, item 91) the Select box tool: in Edit (a finger's drag then boxes instead of panning) */
    var bxb = $('boxBtn'); if (bxb) { bxb.hidden = ST.mode !== 'edit' || !!ST.viewOnly; if (bxb.hidden) ST.boxTool = false; bxb.setAttribute('aria-pressed', String(!!ST.boxTool)); }
    $('stage').classList.toggle('boxing', !!ST.boxTool);
    var ph = C.phone(), pn = $('panel');
    pn.hidden = !ph && !ST.panelOn; $('panelBtn').setAttribute('aria-pressed', String(!!ST.panelOn));
    if (ph) { pn.classList.remove('peek', 'half', 'full'); pn.classList.add(ST.panelOn ? ST.sheetH || 'half' : 'peek'); } sizeApply();
    var O = C.out(); ST.sel = ST.sel.filter(function (k) { return O.boxes.has(k); });
    S().renderStage(); T().renderTb(); T().renderInfo(); T().renderChg();
    /* (demo 5, item 19) the bar's banner: a small chip, its words behind an (i); item 14: a tap selects, a double-click (a double-tap) opens */
    var dbl = C.phone() ? 'double-tap' : 'double-click';
    $('viewChip').innerHTML = (ph ? '' : '<b>' + (ST.view === 'det' ? 'Detailed' : 'Single line') + '</b> · ' + (ST.set.stage === 'built' ? 'As-Built' : 'As-Plan') + ' · ' + (ST.mode === 'edit' ? 'Edit' : 'View') + ' · ') + shCount() + /* ((beta 7.70) a phone: the sheets only, one line; which drawing, and View or Edit, are lit in the row over it) */
      C.info(fewer() + (ST.mode === 'edit' ? '<b>Edit: a tap selects, a drag moves.</b> The bar does the rest (size, turn, colour, hide). A ' + dbl + ' on a text edits its words where they are; on a part (or Enter) it opens its splicing; Shift + click (or Select more) selects several. A box selects several too: drag on empty paper (a finger: the Select box tool first, or a long press then a drag), left to right for what is wholly inside, right to left for what it touches; then drag any of them to move them together. Lines stay joined to their boxes. On the single line, drag a selected cable\'s end onto another element to move that end there (the detailed drawing follows). The wheel zooms; its button, or Space held, moves the sheet.' : '<b>View: a tap selects a part</b> (its name at the foot, with Open). A ' + dbl + ' (or Open, or Enter) opens its splicing; a slower second tap on the same spot takes the next part under it.') + KEYS, 'How the drawing answers a tap', { id: 'viewHint' });
    /* (Beta 7.33) placing what Add gave: the banner says what and where to tap, with ✕ to cancel (Esc too) */
    var pk = ST.place && PLS[ST.place.kind]; if (pk) $('viewChip').innerHTML = '<b>Add ' + pk[0] + '</b> · ' + (ST.place.pts && ST.place.pts.length && ST.place.kind === 'cab' ? esc(ST.place.pts.map(C.ptName).join(' → ')) + ' · the next one; the last one twice' : pk[1]) + '<button type="button" class="ib" data-plx="1" aria-label="Cancel: add nothing" title="Cancel: add nothing (Esc)">✕</button>';
    $('viewChip').classList.toggle('placing', !!pk);
    var lb = $('lanesBtn'); lb.disabled = ST.view !== 'det'; var ab = $('arrBtn'); if (ab) ab.hidden = !!ST.viewOnly || (ST.view !== 'det' && !toArrange()); /* (item 99; (beta 7.71) the single line's too, while it has something to arrange) */
    lb.innerHTML = '<b>Fiber order</b><small>' + (ST.view !== 'det' ? 'on the detailed drawing' : ST.set.lanesOff ? 'by number · tap: fewer crossings' : 'fewer crossings · tap: by number') + '</small>'; lb.setAttribute('aria-pressed', String(!ST.set.lanesOff));
    P().renderPanel();
  }
  /* (beta 7.70, the owner: "on mobile, some info takes too much space of the splicing details", and "Drawing first") on a phone each note over the
     drawing is one line; a tap reads it all, another folds it again */
  var NOTES = ['viewOnly', 'cefDown', 'cefNote', 'asbPlan', 'cefSwapT'];
  function notesFold() {
    var ph = C.phone(), op = ST.noteOpen || {};
    NOTES.forEach(function (id) { var el = $(id); if (!el) return; var on = ph && !!op[id], shut = ph && !on;
      el.classList.toggle('nfold', shut); el.classList.toggle('nopen', on); var more = on || (shut && el.scrollWidth > el.clientWidth + 1); el.classList.toggle('nmore', more);
      if (more) { el.setAttribute('tabindex', '0'); el.setAttribute('aria-expanded', String(on)); el.title = on ? 'Tap: one line' : 'Tap to read it all'; } else { el.removeAttribute('tabindex'); el.removeAttribute('aria-expanded'); el.removeAttribute('title'); } });
  }
  function noteTap(el) { var op = ST.noteOpen = ST.noteOpen || {}; op[el.id] = !op[el.id]; notesFold(); }
  /* (beta 7.57, E7, the owner: "Fiber order: by number is screen-only") the detailed drawing's fiber order is kept with the work (set.lanesOff):
     the page's export, the One PDF and the next opening draw it the same; one Undo step. A view-only project: on the screen only, as before */
  function lanesSet(off) {
    var say = off ? 'Fiber order by number: working fibers first, then the rest' : 'Fiber order: each fiber on the side it goes to, fewer crossings';
    if (ST.viewOnly) { ST.set = Object.assign({}, ST.set, { lanesOff: off }); if (!off) delete ST.set.lanesOff; C.recompute(); render(); toast(say); return; }
    C.change(off ? 'Fiber order by number' : 'Fiber order: fewer crossings', function () { ST.set = Object.assign({}, ST.set, { lanesOff: off }); if (!off) delete ST.set.lanesOff; }, { say: say });
  }
  function setView(v) { if (v !== 'sld' && v !== 'det') return; if (v === 'det' && ST.place) ST.place = null; /* (stage 31, F10: placing is on the single line) */ ST.view = v; ST.sel = []; ST.path = null; ST.hover = null; ST.lit = null; if (window.UIstage) window.UIstage.carryOff(); render(); if (!ST.vb[v]) S().fit(); }
  var PLS = { clo: ['closure', 'tap a cable'], dnap: ['dummy NAP', 'tap a cable'], site: ['ODF', 'tap where it goes'], home: ['ODF', 'tap where it goes'] /* (Beta 7.34, item 61: one ODF; an old 'home' is an ODF) */, byp: ['bypass', 'tap where it goes'], cab: ['cable', 'tap the points it joins'] };
  function setMode(m) { ST.mode = m === 'edit' ? 'edit' : 'view'; ST.more = false; ST.pal = ''; if (ST.mode === 'view') { ST.multi = false; ST.boxTool = false; if (window.UIstage) window.UIstage.carryOff(); } render(); }
  function openPanel(at, o) { if (at === 'title') { T().openTitle(); return; } P().openPanel(at, o); }
  /* (item 85) how many sheets the PDF takes, always in sight: this drawing's frames and the other's */
  function shCount() {
    try { var cnt = function (v) { var o = C.out(v); return (o.ms ? o.ms.n : 1) + Math.max(0, (o.n || 1) - 1); }, /* ((beta 7.70) and a CONNECTIONS table or a legend too long for the drawing's sheet, on its own: printed, so counted) */ here = cnt(ST.view === 'det' ? 'det' : 'sld'), n = cnt('sld') + cnt('det'), m = C.out(ST.view === 'det' ? 'det' : 'sld').ms || { n: 1 };
      return '<span class="shcount" title="This drawing prints on ' + here + ' sheet' + (here > 1 ? 's' : '') + '; the PDF has ' + n + ' (the single line and the detailed drawing; the FTP apart)">PDF: ' + n + ' sheet' + (n > 1 ? 's' : '') + '</span>' +
        /* (stage 31, item 90, [E47]) frames set by hand with something outside them: said quietly, Fit at hand (never cut silently) */
        (m.outside ? ' <button type="button" class="chip sm shout" data-a="fit" title="Outside every sheet\'s frame: not printed. Fit lays the sheets over the whole drawing again">' + m.outside + (C.phone() ? ' outside' : ' item' + (m.outside > 1 ? 's' : '') + ' outside the sheets') + ' · Fit</button>' : ''); } catch (e) { return ''; }
  }
  /* (beta 7.70, the owner: "is there a way we can compress this detailed splicing details? it takes up too many sheet"; "Fold when I press Arrange") a detailed
     drawing laid out before 7.70 stays as it is; on more than two sheets, the label's (i) says how it takes fewer */
  /* (beta 7.71, the owner: "i cannot see where the wires is going", "Single Line diagram legends is a mess") one kept as an earlier version laid it out, of either drawing */
  function fewer() { try { var own = ST.view === 'det' && ST.set.rows >= 2 && !ST.viewOnly && ((ST.E.det || {})['@fold'] || {}).rows; own = Array.isArray(own) ? own.filter(function (r) { return r && r.add; }).length : 0;
    if (own) return '<b>New ' + (own > 1 ? 'points' : 'point') + ' below the others:</b> nothing already drawn was moved. Arrange' + (C.phone() ? ' (in More)' : '') + ' puts ' + (own > 1 ? 'them' : 'it') + ' in line with the rest; one Undo puts it all back.<br>'; /* ((beta 7.71) added where its row had no room) */
    var det = ST.view === 'det', old = det ? ST.set.rows !== 3 : ST.set.sldRows !== 2, m = C.out(ST.view).ms; return old && !ST.viewOnly && m && m.n > (det && !ST.set.rows ? 2 : 1) ? '<b>' + (det ? (ST.set.rows === true ? 'Easier to follow:' : 'Fewer sheets:') : 'Whole rows on each sheet:') + '</b> Arrange' + (C.phone() ? ' (in More)' : '') + (det ? ' lays this drawing out in rows that fill its sheets, each read from left to right: the cable goes on from one row to the next, with a letter only where it goes to another sheet.' : ' lays this diagram out so that no sheet cuts through a row.') + ' What was moved by hand is laid out again too; one Undo puts it all back.<br>' : ''; } catch (e) { return ''; } }
  /* (beta 7.71) the single line: kept as an earlier version laid it out, or a part moved by hand */
  function toArrange() { var E = ST.E.sld || {}; return ST.set.sldRows !== 2 || Object.keys(E).some(function (k) { return k[0] !== '@' && !/^(note:|title$|frm:)/.test(k) && E[k] && (E[k].dx || E[k].dy) && !E[k].kp; }); }
  function sheetTo(h) { var pn = $('panel'), was = pn.classList.contains('peek') ? 'peek' : pn.classList.contains('full') ? 'full' : 'half'; if (h !== 'peek') ST.sheetH = h; pn.classList.remove('peek', 'half', 'full'); pn.classList.add(h); sizeApply(); if (was !== h && (h === 'peek' || was === 'peek' || !ST.vb[ST.view])) setTimeout(function () { S().fit(); S().drawSel(); }, 240); }
  function togglePanel() {
    if (C.phone()) { var h = $('panel').classList.contains('peek') ? 'half' : 'peek'; ST.panelOn = h !== 'peek'; sheetTo(h); return; }
    ST.panelOn = !ST.panelOn; render(); S().fit();
  }

  /* ---------- toast, overlay ---------- */
  var tT = null;
  /* (stage 31, item 87, the owner: "too many flagged notif and guide that i think overrule it intended work") quiet: a refusal or an error
     (kind 'bad') says why, not twice in a row; anything else is said once a visit (its numbers aside), except what answers a request with
     nothing to see on the drawing (Undone, Exported, Saving, a path traced) */
  var toastSeen = {}, toastLast = { m: '', t: 0 }, TOAST_ALWAYS = /^(Undone|Redone|Not undone|Not redone|Exported|Saving|Its path|Back where you were)/;
  function toast(m, kind, o) {
    m = String(m || ''); if (!m) return; var now = Date.now(), key = (m.split(/[:·]/)[0] || m).replace(/\d+/g, '#').trim(); /* (its kind: the words before a colon) */
    if (o && o.tip) { var seen = {}; try { seen = JSON.parse(localStorage.getItem('splice.tips') || '{}') || {}; } catch (e) { seen = {}; } if (seen[o.tip]) return; seen[o.tip] = 1; try { localStorage.setItem('splice.tips', JSON.stringify(seen)); } catch (e) { /* (a private window: once a visit) */ } } /* (a tip: once, never again) */
    if (kind === 'bad') { if (toastLast.m === m && now - toastLast.t < 6000) return; }
    else if (!TOAST_ALWAYS.test(m) && !(o && o.always)) { if (toastSeen[key]) return; toastSeen[key] = 1; }
    toastLast = { m: m, t: now };
    var t = $('toast'); t.textContent = m; t.className = 'toast' + (kind ? ' ' + kind : ''); t.hidden = false; clearTimeout(tT); tT = setTimeout(function () { t.hidden = true; }, kind === 'bad' ? 4200 : 3200); }
  var ovlAt = 0; /* (a finger's tap that opened it: its click, a moment later, lands on the backdrop and must not close it) */
  function overlay(html) { var o = $('ovl'); o.innerHTML = html; o.hidden = false; ovlAt = Date.now(); var f = o.querySelector('.dlg'); if (f) f.scrollTop = 0; }
  function closeOverlay() { var o = $('ovl'); o.hidden = true; o.innerHTML = ''; }

  /* ---------- the A3 sheets as they print, and the export (the engine's own PDF and DXF writers; saved and shared by the app) ---------- */
  function sheetLabel(sh, i, all) {
    var sl = all.filter(function (x) { return x.vw === 'sld'; }), dt = all.filter(function (x) { return x.vw === 'det'; });
    if (sh.vw === 'sld') return 'Single line' + (sl.length > 1 ? ' ' + (sl.indexOf(sh) + 1) : '');
    if (sh.vw === 'ftp') return sh.label || 'FTP';
    if (sh.keymap) return 'Key map';
    if (sh.cell) return 'Grid ' + sh.cell;
    return 'Detailed' + (dt.length > 1 ? ' ' + (dt.indexOf(sh) + 1) : '');
  }
  /* (demo 6, item 29) how many A3 sheets each drawing takes, said before export: "Single line: 1 sheet · Detailed: 1 sheet" */
  function sheetCount(all) {
    var nS = all.filter(function (s) { return s.vw === 'sld'; }).length, nF = all.filter(function (s) { return s.vw === 'ftp'; }).length, D = all.filter(function (s) { return s.vw === 'det'; }), km = D.some(function (s) { return s.keymap; }), g = D.length - (km ? 1 : 0);
    var cells = D.filter(function (s) { return s.cell; }).map(function (s) { return s.cell; });
    return '<span class="shcount" id="shCount">Single line: <b>' + nS + ' sheet' + (nS === 1 ? '' : 's') + '</b> · Detailed: <b>' + D.length + ' sheet' + (D.length === 1 ? '' : 's') + '</b>' + (km ? ' (a key map and ' + g + ' grid sheet' + (g === 1 ? '' : 's') + ')' : cells.length > 1 ? ' (' + cells.join(' and ') + ', side by side)' : '') + (nF ? ' · FTP: <b>' + nF + ' sheet' + (nF === 1 ? '' : 's') + '</b>' : '') + '</span>' + oneChoice();
  }
  /* (demo 6, item 29) the detailed drawing readable (its smallest words 1.8 mm on paper: the sheets it needs) or on one sheet (its words
     smaller, said in mm); offered only when it takes more than one sheet readable */
  function oneChoice() {
    var m = Object.assign({}, ST.model, { grid: undefined }), rd = SP.build(m, ['detailed']), n = rd.sheets.length;
    if (n < 2) return '';
    var TXT = (SP.GRID && SP.GRID.text) || 1.5; /* (demo 7, item 30: 1.5 mm smallest printed) */
    var one = SP.build(Object.assign({}, m, { grid: false }), ['detailed']), pl = one.place && one.place.det, mh = one.plan && one.plan.detMinH, mm = pl && mh ? Math.round(mh * pl.s * 10) / 10 : null, on = !!ST.set.detOne;
    return '<div class="chips ddrow onechoice" data-dd="Detailed drawing" title="The detailed drawing: readable on paper, or all on one sheet with smaller words">' +
      '<button type="button" class="chip sm" data-detone="0" aria-pressed="' + !on + '" data-ddtx="Readable: ' + n + ' sheets, smallest words ' + TXT + ' mm">Readable: <b>' + n + ' sheets</b>, smallest words ' + TXT + ' mm</button>' +
      '<button type="button" class="chip sm" data-detone="1" aria-pressed="' + on + '" data-ddtx="On one sheet: smallest words ' + (mm || '?') + ' mm">On one sheet: smallest words <b>' + (mm || '?') + ' mm</b></button></div>';
  }
  /* (demo 6, item 20) the keys, said in the (i) help */
  var KEYS = '<br><br><b>Keys</b><br><span class="kbd">Delete</span> or <span class="kbd">Backspace</span>: disconnect the splices (or patch cords) selected; remove a cable you added (it asks first when it carries splices); in Edit, delete your text box. <span class="kbd">Enter</span>: OK, Done, Add, Save in a box or a field; on a part, open it. <span class="kbd">Esc</span>: cancel, close. <span class="kbd">Ctrl</span>+<span class="kbd">Z</span> undo, <span class="kbd">Ctrl</span>+<span class="kbd">Y</span> redo. A dropdown: <span class="kbd">↑</span> <span class="kbd">↓</span> and <span class="kbd">Enter</span>.';
  function openSheets(i) {
    var all = C.sheetsAll(); ST.shAll = all; i = Math.max(0, Math.min(all.length - 1, i || 0));
    var h = '<div class="dlg wide" role="dialog" aria-label="The A3 sheets"><button class="x" type="button" data-ov="close" aria-label="Close">✕</button><h2>The A3 sheets</h2>' + sheetCount(all) + '<p class="lead">As they print: ' + all.length + ' sheet' + (all.length > 1 ? 's' : '') + ' from the drawings as edited (moved, sized, coloured, hidden), the title block on each. The same sheets go into the PDF and the DXF.</p>' +
      '<div class="sheets"><div class="shlist" role="group" aria-label="Sheets">' + all.map(function (sh, j) { return '<button type="button" data-sh="' + j + '" aria-pressed="' + (j === i) + '">' + esc(sheetLabel(sh, j, all)) + '</button>'; }).join('') + '</div><div class="shview" id="shView">' + SP.toSVG(all[i]) + '</div></div>' +
      '<div class="btnrow"><span style="flex:1"></span><button type="button" class="btn" data-ex="dxf">Export DXF</button><button type="button" class="btn primary" data-ex="pdf">Export PDF</button></div></div>';
    overlay(h); if (SP.logoInto) SP.logoInto($('shView'), all[i]); /* ((beta 7.59) the Company logo's picture in its title block) */
  }
  function fileBase() { var t = ST.model.title || {}; return String(t.dwgNo || 'SPL').replace(/[^A-Za-z0-9_-]+/g, '_') + '_' + (ST.set.stage === 'built' ? 'AS-BUILT' : 'AS-PLAN') + '_splicing_details'; }
  /* the app's own save and share (the website's Send panel, the phone's share sheet), with who exported it */
  function deliver(name, data, kind) {
    var H = C.HOST; if (!H || typeof H.deliver !== 'function') { toast('The app is not there: close this page and open it again from the Drawing.', 'bad'); return Promise.resolve(false); }
    var n = (data && (data.length || data.byteLength)) || 0, p;
    try { p = Promise.resolve(H.deliver(name, data, kind)); } catch (e) { p = Promise.reject(e); }
    return p.then(function () { ST.lastExport = { name: name, bytes: n, kind: kind }; return true; }, function (e) { toast('Not saved: ' + ((e && e.message) || 'try again'), 'bad'); return false; });
  }
  /* an export issues the drawing: the fibers it shows are locked (one step, Undo unlocks them); a view-only project is exported as it is */
  function lockNow() {
    if (ST.viewOnly || ST.busy || !ST.ctx) return; var lk = C.PIPE.lockOf(ST.ctx, ST.A); if (!lk.add && ST.A.locked) return;
    C.change('fibers locked by the export', function () { ST.A.locked = true; lk.apply(ST.A); }, { quiet: true });
  }
  /* (demo 7, item 47) the FTP (fiber termination plan): one row per ODF / dummy NAP port, as CSV, or as its table sheets in a PDF */
  function ftpBase() { return fileBase().replace(/_splicing_details$/, '') + '_FTP'; }
  function exportAs(kind) {
    if (ST.busy) { toast('Saving…'); return; }
    lockNow();
    var all = C.sheetsAll(), base = fileBase(), t = ST.model.title || {}, meta = { title: (t.site || 'Splicing details') + ' · splicing details' }, job = null, nS = all.length + ' A3 sheet' + (all.length > 1 ? 's' : '');
    try {
      if (kind === 'pdf') job = [base + '.pdf', SP.toPDF(all, meta), 'pdf', nS];
      /* (beta 7.59, the owner: "Picture file next to DXF") with the Company logo, a ZIP: the DXF and the logo's picture file its IMAGE links to */
      else if (kind === 'dxf') { var df = SP.dxfFiles(all, base); job = df.length > 1 ? [base + '.zip', SP.zip(df), 'zip', nS + ' (DXF and ' + df[1].name + ')', 'Unzip it into one folder: the DXF shows the logo from ' + df[1].name + ' next to it'] : [base + '.dxf', df[0].data, 'dxf', nS]; }
      else if (kind === 'ftp') { var rows = C.PIPE.ftpOut(ST.ctx); job = [ftpBase() + '.csv', C.PIPE.ftpCsv(rows), 'csv', 'the FTP, ' + rows.length + ' port' + (rows.length === 1 ? '' : 's')]; }
      else if (kind === 'ftppdf') { var fs = SP.build(ST.model, ['ftp']).sheets; if (!fs.length) { toast('No ODF or dummy NAP port to list yet', 'bad'); return; } job = [ftpBase() + '.pdf', SP.toPDF(fs, { title: (t.site || 'Splicing details') + ' · fiber termination plan' }), 'pdf', 'the FTP, ' + fs.length + ' A3 sheet' + (fs.length > 1 ? 's' : '')]; }
      else { var zf = SP.dxfFiles(all, base); job = [base + '.zip', SP.zip([{ name: base + '.pdf', data: SP.toPDF(all, meta) }].concat(zf)), 'zip', nS, zf.length > 1 ? 'Unzip it into one folder: the DXF shows the logo from ' + zf[1].name + ' next to it' : '']; }
    } catch (e) { toast('The export did not work here: ' + e.message, 'bad'); return; }
    deliver(job[0], job[1], job[2]).then(function (ok) { if (ok) toast('Exported ' + job[3] + ': ' + job[0] + (job[4] ? ' · ' + job[4] : '')); });
  }
  function openExport() {
    var all = C.sheetsAll(), un = (ST.ctx.unnamed || []).length, left = P().counts(), lg = SP.logoIn ? SP.logoIn(all) : null;
    var h = '<div class="dlg" role="dialog" aria-label="Export"><button class="x" type="button" data-ov="close" aria-label="Close">✕</button><h2>Export</h2>' + sheetCount(all) + '<p class="lead">' + all.length + ' A3 sheet' + (all.length > 1 ? 's' : '') + ' (single line, detailed' + (all.some(function (s) { return s.keymap; }) ? ', key map and grid' : '') + '), with every change by hand. ' + (ST.viewOnly ? 'View only: exported as it is.' : 'An export locks the fibers it shows (Undo unlocks them).') + '</p>' +
      (left.bad.length + left.todo.length ? '<div class="msg info">Still to answer or fix: ' + (left.bad.length + left.todo.length) + '. What is not answered prints as TO BE CONFIRMED.</div>' : '<div class="msg ok">Everything is answered.</div>') + (un ? '<div class="msg info">' + un + ' cable ID' + (un > 1 ? 's print' : ' prints') + ' TBF.</div>' : '') +
      '<button type="button" class="item" data-ex="pdf"><span class="ic">PDF</span><span class="tx"><b>PDF</b><small>A3 landscape, one page per sheet</small></span><span class="go">⤓</span></button>' +
      '<button type="button" class="item" data-ex="dxf"><span class="ic">DXF</span><span class="tx"><b>DXF (AutoCAD 2000)</b><small>' + (lg ? 'A ZIP: the DXF and ' + SP.logoName(lg) + ', its logo. Keep the two in one folder' : 'The sheets side by side, 1 unit = 1 mm, the app\'s layers') + '</small></span><span class="go">⤓</span></button>' +
      '<button type="button" class="item" data-ex="zip"><span class="ic">ZIP</span><span class="tx"><b>Both, in one ZIP</b><small>PDF and DXF' + (lg ? ', and the logo\'s picture file for the DXF' : '') + '</small></span><span class="go">⤓</span></button>' +
      '<div class="sec">FTP <small>fiber termination plan</small></div>' +
      '<button type="button" class="item" data-ex="ftp"><span class="ic">CSV</span><span class="tx"><b>FTP as CSV</b><small>A row per ODF / dummy NAP port: its fiber, cable, far end, state and readings (opens in a spreadsheet)</small></span><span class="go">⤓</span></button>' +
      '<button type="button" class="item" data-ex="ftppdf"><span class="ic">FTP</span><span class="tx"><b>FTP as PDF</b><small>The same rows as A3 table sheets</small></span><span class="go">⤓</span></button>' +
      '<div class="btnrow"><button type="button" class="btn" data-ex="sheets">See the A3 sheets first</button></div></div>';
    overlay(h);
  }
  /* (Start again: this project's splicing answers, splices and drawing changes cleared, asked first; one step, Undo brings it all back) */
  function startAgain() {
    if (ST.viewOnly) { toast('View only: ' + C.viewWhy() + '. Nothing is changed here.', 'bad'); return; }
    window.UIdd.ask('Start the splicing details of <b>' + esc(ST.name || 'this project') + '</b> again? Your answers, splices and changes on both drawings are cleared. The project\'s records and cables stay as they are. Undo brings it all back.', 'Start again', function () {
      C.change('started again', function () { var D = C.PIPE.cleanD(null); ST.P._dataKey = null; C.AK.applyData(ST.P, D); ST.A = C.AK.freshAnswers(ST.P); ST.D = D; ST.E = { sld: {}, det: {} }; ST.title = {}; ST.set = { stage: ST.set.stage, tube: 'lowest', rows: 3, sldRows: 2, ports: 1 }; },
        { say: 'Started again · Undo brings your work back', keep: false });
      ST.sel = []; ST.path = null; P().openPanel('home');
    }, { bad: true, title: 'Start again?' });
  }

  /* ---------- the events ---------- */
  /* ---------- (demo 5, item 19) the (i) popovers: a tap opens one, a tap on it again or anywhere else closes it, Esc too; its words are moved to the
     page's top layer while open (so no panel or chip clips them) and back when it closes ---------- */
  var pop = null;
  function closePop() {
    if (!pop) return; var p = pop; pop = null; p.btn.setAttribute('aria-expanded', 'false'); p.tx.hidden = true; p.tx.classList.remove('popover');
    if (p.home && p.home.isConnected) p.home.appendChild(p.tx); else if (p.tx.parentNode) p.tx.parentNode.removeChild(p.tx);
  }
  /* (beta 7.69, navigation 6) The owner: on a phone the strip of tools scrolled sideways, Export and the Splicing panel off the screen, Start again in
     the main row. Under 900 px the row keeps View / Edit, Add, Undo, Single line / Detailed, Export, the Splicing panel and More, and fits the screen; More holds
     the others, the same buttons (their ids, keys and hidden rules), Start again last. A tool added to the row goes in ROWMORE when the row would not fit. */
  var ROWMORE = ['redoBtn', 'arrBtn', 'wholeBtn', 'sheetsBtn', 'resetBtn'];
  function bindRow() {
    var mq = window.matchMedia('(max-width:899px)'), at = ROWMORE.map(function (id) { var b = $(id), m = document.createComment(id); b.parentNode.insertBefore(m, b); return { b: b, m: m }; }), menu = $('moreMenu');
    var put = function () { closePop(); at.forEach(function (o) { if (mq.matches) menu.appendChild(o.b); else o.m.parentNode.insertBefore(o.b, o.m.nextSibling); }); $('moreW').hidden = !mq.matches; };
    put(); if (mq.addEventListener) mq.addEventListener('change', put); else mq.addListener(put);
  }
  function openPop(btn) {
    var same = pop && pop.btn === btn; closePop(); if (same) return;
    var w = btn.closest('.ibw'), tx = w && w.querySelector('.poptx'); if (!tx) return;
    pop = { btn: btn, tx: tx, home: w, t: Date.now() }; document.body.appendChild(tx); tx.hidden = false; tx.classList.add('popover'); btn.setAttribute('aria-expanded', 'true');
    tx.setAttribute('role', 'dialog'); tx.setAttribute('aria-label', btn.getAttribute('aria-label') || 'About this');
    var r = btn.getBoundingClientRect(), W = window.innerWidth, Hh = window.innerHeight, cw = Math.min(+tx.getAttribute('data-w') || 320, W - 24); tx.style.width = cw + 'px'; /* (Add's palette: wider, one row on a computer) */
    var ch = tx.offsetHeight, x = Math.max(12, Math.min(W - cw - 12, r.left + r.width / 2 - cw / 2)), y = r.bottom + 8 + ch < Hh ? r.bottom + 8 : Math.max(12, r.top - ch - 8);
    tx.style.left = x + 'px'; tx.style.top = y + 'px';
    var f = tx.querySelector('button:not([disabled]):not([hidden]), [tabindex], input'); if (f && btn.getAttribute('data-menu')) setTimeout(function () { try { f.focus(); } catch (x2) { /* none */ } }, 0);
  }
  function foldAt(key) { var sc = $('pbody').scrollTop, on = C.isOpen(key, false); C.setOpen(key, !on); closePop(); P().renderPanel(); $('pbody').scrollTop = sc; var b = document.querySelector('[data-fold="' + key + '"]'); if (b) try { b.focus({ preventScroll: true }); } catch (x) { /* none */ } }
  function onClick(e) {
    if (pop && !(e.target.closest && (e.target.closest('.poptx') || e.target.closest('[data-pop]') === pop.btn))) closePop();
    var nt = e.target.closest && e.target.closest('.nmore'); if (nt) { noteTap(nt); return; }
    var pb = e.target.closest && e.target.closest('[data-pop]');
    /* (Beta 7.33, the owner: "can you put the add button on the toolbar?") Add: its menu (closure, dummy NAP, ODF, cable …), then the same
       place-then-edit; from View it goes to Edit first */
    if (pb && pb.id === 'addBtn' && (!pop || pop.btn !== pb)) { if (ST.viewOnly) { toast('View only: ' + C.viewWhy() + '. Nothing is added here.', 'bad'); return; } if (ST.mode !== 'edit') setMode('edit'); }
    if (pb) { openPop(pb); return; }
    var fb = e.target.closest && e.target.closest('[data-fold]'); if (fb) { foldAt(fb.getAttribute('data-fold')); return; }
    var el = e.target.closest('button, [data-fdu], [data-cx], [data-by], [data-tm], [data-ov], .wf'); var o = $('ovl');
    if (el && pop && el.closest('.poptx') && !el.closest('[data-keep]')) setTimeout(closePop, 0);
    if (e.target === o) { if (Date.now() - ovlAt > 450) closeOverlay(); return; }
    if (!el) return;
    var g = function (n) { return el.getAttribute(n); };
    if (g('data-ov') === 'close') { closeOverlay(); return; }
    if (g('data-pho')) { window.UIph.act(g('data-pho'), g('data-v')); return; } /* (stage 28, item 68) photos */
    if (g('data-tm')) { window.UIterm.act(g('data-tm'), g('data-v'), g('data-k')); return; } /* (stage 29, item 74) an ODF's terminations */
    if (g('data-chg')) { T().chgAct(g('data-chg'), g('data-v'), g('data-k')); return; }
    if (g('data-txt')) { T().txtAct(g('data-txt'), g('data-k')); return; }
    if (g('data-ttl')) { T().ttlSave(); return; }
    if (g('data-info')) { if (g('data-info') === 'edit') setMode('edit'); else S().openKey(ST.sel[0]); return; }
    if (g('data-a') && (el.closest('#tb') || el.closest('#viewChip'))) { T().tbAct(g('data-a'), g('data-v')); return; }
    if (g('data-sh') != null) { var i = +g('data-sh'); $('shView').innerHTML = SP.toSVG(ST.shAll[i]); if (SP.logoInto) SP.logoInto($('shView'), ST.shAll[i]); document.querySelectorAll('[data-sh]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === el)); }); return; }
    if (g('data-ex')) { if (g('data-ex') === 'sheets') openSheets(0); else exportAs(g('data-ex')); return; }
    if (g('data-detone')) { var d1 = g('data-detone') === '1', inSh = !!el.closest('[aria-label="The A3 sheets"]'); if (d1 !== !!ST.set.detOne) C.change(d1 ? 'Detailed on one sheet' : 'Detailed readable', function () { ST.set = Object.assign({}, ST.set, { detOne: d1 }); }, { say: d1 ? 'The detailed drawing on one sheet, its words smaller' : 'The detailed drawing readable: its smallest words 1.8 mm on paper' }); if (inSh) openSheets(0); else openExport(); return; }
    if (g('data-el')) { P().elAct(g('data-el'), g('data-v')); return; } /* (stage 33, item 101) an element's page */
    if (g('data-go')) { P().openPanel(g('data-go')); return; }
    if (g('data-p')) { var p = g('data-p'); if (p === 'next') P().goNext(); else if (p === 'done') { ST.showDone = !ST.showDone; P().renderPanel(); } else if (/^(fold|more):/.test(p) || p === 'miss' || p === 'strkm0') P().toggle(p); else P().openPanel(p); return; }
    if (g('data-cv')) { window.UIenc.cvAct(g('data-cv'), g('data-v')); return; }
    if (g('data-cvf')) { window.UIenc.cvFormAct(g('data-cvf'), g('data-v')); return; }
    if (g('data-q')) { P().qAct(g('data-q'), g('data-v')); return; }
    if (g('data-leg')) { P().legAct(g('data-leg'), g('data-id'), g('data-v')); return; }
    if (g('data-fdu')) { P().fduAct(g('data-fdu'), g('data-id'), g('data-v')); return; }
    if (g('data-cab')) { P().cabAct(g('data-cab'), g('data-id'), g('data-v')); return; }
    if (g('data-by')) { window.UIbyp.act(g('data-by'), g('data-v'), el); return; }
    if (g('data-ct')) { window.UIenc.ctAct(g('data-ct'), g('data-k'), g('data-v')); return; }
    if (g('data-cx') && g('data-cx') !== 'dot') { X().act(g('data-cx'), g('data-v'), el); return; }
    if (g('data-xf')) { window.UIenc.act(g('data-xf'), g('data-v')); return; }
    if (g('data-pf')) { window.UIenc.ptSave(g('data-v')); return; }
    if (g('data-cf')) { window.UIenc.cabSave(g('data-v')); return; }
    if (g('data-ed')) { window.UIedit.act(g('data-ed'), g('data-v')); return; }
    if (g('data-df')) { window.UIedit.act('save', g('data-v')); return; }
    if (g('data-bf')) { window.UIbyp.detSave(g('data-v')); return; }
    if (g('data-ren')) { window.UIenc.renAct(g('data-ren')); return; }
    if (g('data-map')) { showOnMap(g('data-map')); return; }
    if (g('data-drw')) { showOnDrawing(g('data-drw')); return; }
    if (g('data-place')) { closePop(); window.UIenc.placeStart(g('data-place')); return; }
    if (g('data-plx')) { if (ST.place) window.UIenc.placeEnd('Cancelled: nothing placed'); return; }
    if (g('data-mode')) { setMode(g('data-mode')); return; }
    if (g('data-view')) { setView(g('data-view')); return; }
    var id = el.id;
    if (id === 'doneBtn') { done(); return; }
    if (g('data-ptab')) { goTab(g('data-ptab')); return; }
    if (g('data-cefgo')) { var H0 = C.HOST; if (H0 && H0.toCef) { closePop(); C.flush(); H0.toCef(g('data-cefgo'), placeOf()); } return; }
    if (id === 'lanesBtn') { if (ST.view !== 'det') return; lanesSet(!ST.set.lanesOff); return; }
    if (id === 'undoBtn') { C.undo(); return; }
    if (id === 'redoBtn') { C.redo(); return; }
    if (id === 'sheetsBtn') { openSheets(0); return; }
    if (id === 'wholeBtn') { closePop(); window.UIwhole.open(); return; } /* (beta 8.2) */
    if (id === 'exportBtn') { openExport(); return; }
    if (id === 'panelBtn') { togglePanel(); return; }
    if (id === 'chgBtn') { T().openChanges(); return; }
    if (id === 'resetBtn') { startAgain(); return; }
    if (id === 'arrBtn') { arrange(); return; }
  }
  /* ---------- (stage 33, item 99, the owner: "on the detailed splicing details, can you add a button the re arrange the elements inside the plan to
     straighten up fibers, re align labels and elements to portray the details properly and not overlapping any other details") Arrange: the
     detailed drawing laid out by the app again, every element, fiber line and word where the app puts them (straight fiber lines, in line,
     nothing over anything) and its sheets laid over it again. Asked for, so what was placed by hand moves too; what things say, their colours,
     highlights, what is hidden or in front, and your text boxes stay. One Undo puts it all back ---------- */
  var POS = ['dx', 'dy', 's', 'rot', 'at', 'pl', 'kp'];
  function arrange() {
    var v = ST.view === 'det' ? 'det' : 'sld', det = v === 'det'; if (ST.viewOnly || !ST.model || (!det && !toArrange())) return false; /* ((beta 7.71) the single line too: its rows whole on each sheet) */
    var E0 = ST.E[v] || {}, E1 = {}, n = 0;
    Object.keys(E0).forEach(function (k) {
      var e = E0[k];
      if (k === '@pin' || k === '@lh' || k === '@at' || k === '@sheets' || k === '@fit' || k === '@fold' || /^frm:/.test(k)) { if (k !== '@at') n++; return; } /* (placed as the app places it, where each was noted as well; the sheets laid again) */
      if (k[0] === '@' || /^note:/.test(k) || k === 'title' || !e || typeof e !== 'object') { E1[k] = e; return; }
      var o = Object.assign({}, e), had = POS.some(function (f) { return o[f] != null; }); POS.forEach(function (f) { delete o[f]; }); if (had) n++; if (Object.keys(o).length) E1[k] = o;
    });
    if (det && !n && ST.set.rows === 3 && ST.set.ports) { toast('The detailed drawing is already as the app lays it out'); return false; } /* ((beta 7.70) one drawn before 7.70: in rows from here, on fewer sheets) */
    var ok = C.change('arranged', function () { ST.E[v] = E1; ST.set = Object.assign({}, ST.set, det ? { rows: 3, ports: 1 } : { sldRows: 2 }); ST.sel = []; ST.path = null; }, { keep: false, say: det ? 'Arranged: each cable straight along its row, nothing over anything, on as few sheets as it takes (Undo puts it back)' : 'Arranged: whole rows on each sheet, every word in its place (Undo puts it back)' });
    if (ok) S().fit(); return ok;
  }
  /* (stage 40, item 155, the owner: "esc deselect it") Esc on the open page: a fiber picked to splice or terminate, or Several at once (its picks,
     then Pick several off), let go first; true when it let one go */
  function escPicks() {
    var at = String((ST.panel || {}).at || ''), id = at.slice(4), x = ST.cx && ST.cx.id === id ? ST.cx : null, t = ST.termX && ST.termX[id];
    var one = function (o) { if (!o) return false; if (o.pick || o.sel) { o.pick = null; o.sel = null; return true; } if (o.ms) { if (o.ms.on && o.ms.set && Object.keys(o.ms.set).length) o.ms.set = {}; else o.ms = null; return true; } return false; };
    if (one(x) || one(t) || (ST.pms && ST.pms.id === id && ((ST.pms = null), true))) { P().renderPanel(); return true; }
    return false;
  }
  function onKey(e) {
    var tg = e.target, typing = tg && (/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName) || tg.isContentEditable);
    if (e.key === 'Escape' && pop) { var b0 = pop.btn; closePop(); try { b0.focus(); } catch (x) { /* none */ } return; }
    if (e.key === 'Escape') { if (!$('ovl').hidden) { closeOverlay(); return; }
      if (typing) { if (ST.tbfAsk || ST.tbfAskC || ST.ctAsk) { ST.tbfAsk = null; ST.tbfAskC = null; ST.ctAsk = null; P().renderPanel(); } else { if (tg.id === 'renIn' && tg.hasAttribute('data-v0')) tg.value = tg.getAttribute('data-v0'); /* (stage 34, item 108: Esc leaves its ID as it was) */ tg.blur(); } return; } /* (demo 6) Esc in a field: its question goes, or it is left */
      if (ST.place) { window.UIenc.placeEnd('Cancelled: nothing placed'); return; }
      if (ST.join || ST.portMove) { ST.join = null; ST.portMove = null; P().renderPanel(); return; } if (ST.carry) { window.UIstage.carryOff(); toast('Copy: stopped'); return; } /* (item 95) */ if (ST.boxTool && !ST.sel.length) { ST.boxTool = false; render(); return; } /* (item 91) */
      if (escPicks()) return; /* ((stage 40, item 155) a picked fiber, Several at once) */
      if (ST.sel.length || ST.path || ST.lit) { ST.sel = []; ST.path = null; ST.lit = null; ST.more = false; ST.pal = ''; render(); return; }
      if (C.phone() && ST.panelOn) { ST.panelOn = false; sheetTo('peek'); return; } /* ((stage 40, item 155) an open sheet: lowered) */
      return; }
    /* (demo 6, item 20, the owner: "can you allow delete as disconnect? and enter as ok or done") Enter in a field: the OK / Done / Add / Save
       beside it (a box's own default button); Ctrl+Enter in a text area; Esc in a field: leaves it (an open box closes, above) */
    if (typing) {
      if (e.key === 'Enter' && !e.isComposing && (tg.tagName !== 'TEXTAREA' || e.ctrlKey || e.metaKey)) { var ok = okNear(tg); if (ok) { e.preventDefault(); ok.click(); return; } if (tg.id === 'cidIn' || tg.id === 'clegIn' || tg.id === 'nOther' || tg.id === 'renIn') tg.blur(); }
      if (e.key === 'Escape') { if (ST.tbfAsk || ST.tbfAskC || ST.ctAsk) { ST.tbfAsk = null; ST.tbfAskC = null; ST.ctAsk = null; P().renderPanel(); } else { if (tg.id === 'renIn' && tg.hasAttribute('data-v0')) tg.value = tg.getAttribute('data-v0'); /* (item 108: Esc leaves its ID as it was) */ tg.blur(); } }
      return;
    }
    if (e.key === 'Enter' && !$('ovl').hidden && !(tg && tg.closest && tg.closest('button, a, [role="button"], select'))) { var ok2 = okNear(document.querySelector('#ovl .dlg') || $('ovl')); if (ok2) { e.preventDefault(); ok2.click(); } return; }
    if ((e.key === 'Delete' || e.key === 'Backspace') && $('ovl').hidden && !e.ctrlKey && !e.metaKey && !e.altKey) { if (delKey(tg)) e.preventDefault(); return; }
    var mod = e.ctrlKey || e.metaKey;
    if (mod && (e.key === 'z' || e.key === 'Z')) { e.preventDefault(); if (e.shiftKey) C.redo(); else C.undo(); return; }
    if (mod && (e.key === 'y' || e.key === 'Y')) { e.preventDefault(); C.redo(); return; }
    if (!$('ovl').hidden) return;
    /* (demo 5, item 14) Enter on a selected part opens it (as a double-click does) */
    if (e.key === 'Enter' && ST.place && ST.place.kind === 'cab' && !typing) { e.preventDefault(); window.UIenc.placeCab(); return; } /* (demo 7, item 50) the cable's last point */
    if (e.key === 'Enter' && ST.sel.length === 1 && !(tg && tg.closest && tg.closest('button, a, [role="button"], .panel, .poptx'))) { e.preventDefault(); S().openKey(ST.sel[0]); return; }
    if (ST.mode === 'edit' && ST.sel.length && /^Arrow/.test(e.key)) { e.preventDefault(); var st = e.shiftKey ? 5 : 1; S().nudge(e.key === 'ArrowLeft' ? -st : e.key === 'ArrowRight' ? st : 0, e.key === 'ArrowUp' ? st : e.key === 'ArrowDown' ? -st : 0); }
  }
  /* the default button of the box a field (or a box) is in: [data-ok], else its primary button */
  function okNear(el) {
    for (var a = el; a && a !== document.body; a = a.parentElement) {
      if (a.id === 'pbody') return null;
      var b = a.querySelector && (a.querySelector('[data-ok]') || (a.classList && (a.classList.contains('dlg') || a.id === 'ovl') ? a.querySelector('.btn.primary') : null));
      if (b && !b.disabled) return b;
      if (a.classList && (a.classList.contains('dlg') || a.classList.contains('poptx'))) return null;
    }
    return null;
  }
  /* (demo 6, item 20) Delete (or Backspace): the splice picked in the splicing (or its row in the table) disconnected, a patch cord too; on the
     drawing: the splices selected disconnected, a text box of yours deleted (Edit), a cable you added removed (it asks first). Undo brings it back. */
  function delKey(tg) {
    var at = ST.panel && ST.panel.at || '', row = tg && tg.closest && tg.closest('.srow');
    if (row && row.querySelector('[data-cx="disc"]')) { row.querySelector('[data-cx="disc"]').click(); return true; }
    if (!(ST.lastIn === 'stage' && ST.sel.length) && window.UIbyp && window.UIbyp.delKey && window.UIbyp.delKey()) return true;
    if (/^(enc|fdu):/.test(at) && ST.cx && ST.cx.id === at.slice(4) && ST.cx.sel && !(ST.lastIn === 'stage' && ST.sel.length)) { var d = document.querySelector('.selbar [data-cx="disc"], .selbar [data-cx="fstr"]'); if (d) { d.click(); return true; } }
    if (ST.sel.length) {
      var spl = ST.sel.filter(function (k) { return /^spl:/.test(k); }), notes = ST.sel.filter(function (k) { return /^note:/.test(k); }), cabs = [];
      ST.sel.forEach(function (k) { var p = C.partInfo(k); if (p.cab && (p.kind === 'cab' || p.kind === 'clbl' || p.kind === 'len')) { var c = C.cabOf(p.cab); if (c && cabs.indexOf(c.fid) < 0) cabs.push(c.fid); } });
      if (spl.length) { window.UIspl.discParts(spl); return true; }
      /* (Beta 7.34, item 66) elements, cables, text boxes: Delete (placed here) or removed from the splicing details (the survey's) */
      var dl = window.UIenc.delOf(ST.sel); if (dl.pts.length || dl.cabs.length || dl.notes.length) { if (ST.mode !== 'edit') { toast('Delete in Edit: switch to Edit, then Delete'); return true; } window.UIenc.delItems(dl); return true; }
      if (cabs.length) { window.UIenc.removeCab(cabs[0]); return true; }
      return false;
    }
    if (/^cab:/.test(at)) { window.UIenc.removeCab(at.slice(4)); return true; }
    return false;
  }
  function onChange(e) { var t = e.target; if (t && t.id === 'napFib') { P().napFix(t.getAttribute('data-nap'), String(t.value).trim()); return; } if (t && t.id === 'napFrom') { P().napFrom(t.getAttribute('data-nap'), String(t.value)); return; } /* ((stage 40, item 153) what feeds it) */ /* ((stage 39, item 149) a NAP box's fiber) */ if (t && t.id === 'hlAny') { if (/^#[0-9a-f]{6}$/i.test(t.value)) T().tbAct('hlpick', String(t.value).toUpperCase()); return; } /* (stage 34, item 110) */ if (t && t.id === 'xTo') { var w0 = $('xBeyW'); if (w0) w0.hidden = !!t.value; return; } if (t && t.id === 'nOther') { X().act('nset', t.value); return; } if (t && (t.id === 'strKmD' || t.id === 'strKmC')) { P().setStrKm(); return; } if (t && t.id === 'renIn' && !t.readOnly) { window.UIenc.renAct('ok'); return; } /* (stage 34, item 108: its ID typed in its box) */ if (t && t.id === 'cidIn') P().cidSave(t.getAttribute('data-fid'), t.value); if (t && t.id === 'clegIn') P().cidSave(t.getAttribute('data-fid'), t.value, true); }
  /* ---------- (stage 33, item 100, the owner: "edit details pane, can you allow user to adjust the size as needed?") the panel's size: on a
     computer its width, its left edge dragged (or the arrow keys on it; a double-click: as it was); on a phone the sheet's height, its head
     dragged (it stays where it is let go; lowered or raised to the end: peek or full). Kept on this device (localStorage), for every project ---------- */
  var SKEY = 'gesaa-splice-panel';
  function sizeGet() { try { return JSON.parse(localStorage.getItem(SKEY) || '{}') || {}; } catch (e) { return {}; } }
  function sizeSet(o) { try { localStorage.setItem(SKEY, JSON.stringify(Object.assign(sizeGet(), o))); } catch (e) { /* this visit only */ } }
  function bodyBox() { var b = document.querySelector('.body'); return b ? b.getBoundingClientRect() : { width: window.innerWidth, height: window.innerHeight }; }
  var PW0 = 400, PWMIN = 300;
  function pwMax() { return Math.max(PWMIN, Math.min(1000, bodyBox().width - 340)); } /* (the drawing keeps 340 px at least) */
  /* ((beta 7.70) lowered, the phone's panel is as high as its one row (status, next step), whatever the text size; the drawing's round buttons stand
     over it, and are away while it is raised over them) */
  function peekSize(pn) {
    var ph = C.phone(), rw = ph && $('pstat') ? $('pstat').firstElementChild : null, h = rw ? Math.round(rw.getBoundingClientRect().bottom - pn.getBoundingClientRect().top + 16) : 0;
    if (h > 40 && h < 240) document.documentElement.style.setProperty('--peek', h + 'px'); document.body.classList.toggle('pup', ph && !pn.classList.contains('peek'));
  }
  function sizeApply() {
    var pn = $('panel'), g = $('pgrip'), o = sizeGet(); if (!pn) return; peekSize(pn);
    if (C.phone()) { pn.style.width = ''; pn.style.height = o.h > 0 && pn.classList.contains('half') && !pn.classList.contains('dragh') ? (Math.round(o.h * 1000) / 10) + '%' : ''; return; }
    pn.style.height = ''; pn.style.width = o.w > 0 ? Math.round(Math.max(PWMIN, Math.min(pwMax(), o.w))) + 'px' : '';
    if (g) { var w = Math.round(pn.getBoundingClientRect().width) || PW0; g.setAttribute('aria-valuenow', String(w)); g.setAttribute('aria-valuemin', String(PWMIN)); g.setAttribute('aria-valuemax', String(Math.round(pwMax()))); }
  }
  /* (the drawing's own box changed: its view kept at the same zoom; the panel's diagrams laid out for their new width) */
  var relT = null;
  function relayout(fin) { if (relT) cancelAnimationFrame(relT); relT = requestAnimationFrame(function () { relT = null; window.dispatchEvent(new Event('resize')); if (fin) P().renderPanel(); }); }
  function bindSize() {
    var g = $('pgrip'), d = null; if (!g) return;
    var setW = function (w) { sizeSet({ w: Math.round(Math.max(PWMIN, Math.min(pwMax(), w))) }); sizeApply(); };
    g.addEventListener('pointerdown', function (e) { if (C.phone() || (e.button && e.button > 0)) return; e.preventDefault(); try { g.setPointerCapture(e.pointerId); } catch (x) { /* none */ } d = { x: e.clientX, w: $('panel').getBoundingClientRect().width }; g.classList.add('on'); document.body.classList.add('psize'); });
    g.addEventListener('pointermove', function (e) { if (!d) return; setW(d.w + (d.x - e.clientX)); relayout(false); });
    var end = function () { if (!d) return; d = null; g.classList.remove('on'); document.body.classList.remove('psize'); relayout(true); };
    g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
    g.addEventListener('dblclick', function () { sizeSet({ w: 0 }); sizeApply(); relayout(true); toast('The panel as it was'); });
    g.addEventListener('keydown', function (e) { var w = $('panel').getBoundingClientRect().width, st = e.shiftKey ? 80 : 20;
      if (e.key === 'ArrowLeft') w += st; else if (e.key === 'ArrowRight') w -= st; else if (e.key === 'Home') w = pwMax(); else if (e.key === 'End') w = PWMIN; else return;
      e.preventDefault(); setW(w); relayout(true); });
    window.addEventListener('resize', function (e) { if (e.isTrusted) { sizeApply(); notesFold(); } });
    sizeApply();
  }
  /* the phone's bottom sheet: tap its head (lower, half, full in turn), flick it up or down a step, or drag it to the height wanted */
  function bindSheet() {
    var hd = $('phead'), pn = $('panel'), d = null, order = ['peek', 'half', 'full'];
    hd.addEventListener('pointerdown', function (e) { if (!C.phone() || e.target.closest('button,.misslist,input,select,textarea')) return; d = { y0: e.clientY, h0: pn.getBoundingClientRect().height, t0: Date.now(), id: e.pointerId, moved: false }; });
    hd.addEventListener('pointermove', function (e) { if (!d) return; var dy = e.clientY - d.y0; if (!d.moved && Math.abs(dy) < 8) return;
      if (!d.moved) { d.moved = true; try { hd.setPointerCapture(d.id); } catch (x) { /* none */ } pn.classList.add('dragh'); }
      pn.style.height = Math.round(Math.max(96, Math.min(bodyBox().height - 8, d.h0 - dy))) + 'px'; });
    var end = function (e) {
      if (!d) return; var D = d, dy = (e && e.clientY != null ? e.clientY : D.y0) - D.y0, cur = order.indexOf(ST.panelOn ? ST.sheetH || 'half' : 'peek'), nx; d = null;
      var go = function (h) { pn.classList.remove('dragh'); ST.panelOn = h !== 'peek'; if (ST.panelOn) ST.sheetH = h; sheetTo(h); };
      if (Math.abs(dy) < 8) { go(order[(cur + 1) % 3]); return; } /* (a tap) */
      if (Date.now() - D.t0 < 260 && Math.abs(dy) < 90) { nx = Math.max(0, Math.min(2, cur + (dy < 0 ? 1 : -1))); go(order[nx]); return; } /* (a flick: a step, as before) */
      var BH = bodyBox().height, h = pn.getBoundingClientRect().height;
      if (h < 170) { go('peek'); return; } if (h > BH - 48) { go('full'); return; }
      sizeSet({ h: +(h / BH).toFixed(3) }); go('half');
    };
    hd.addEventListener('pointerup', end); hd.addEventListener('pointercancel', end);
  }

  window.UI = { navOwn: navOwn, render: render, fit: function () { S().fit(); }, toast: toast, openPanel: openPanel, renderTb: function () { T().renderTb(); }, renderInfo: function () { T().renderInfo(); },
    arrange: arrange, showOnMap: showOnMap, showOnDrawing: showOnDrawing, placeOf: placeOf, placeBack: placeBack, sheetCount: sheetCount, closePop: closePop, openPop: openPop, overlay: overlay, closeOverlay: closeOverlay, setView: setView, setMode: setMode, sheetTo: sheetTo, openSheets: openSheets, openExport: openExport, exportAs: exportAs, deliver: deliver, startAgain: startAgain };

  /* ---------- Done (and the phone's Back with nothing open): the work saved now, the app closes the page ---------- */
  /* a record shown on the app's map: the page closes (its work saved first), the map shows the record, centred and ringed */
  function showOnMap(id) { showIn('showOnMap', id, 'map'); }
  /* (stage 29, item 71, the owner: "If show on map clicked, add go back to splicing and it should go back to where it is in splicing. Add show
     on drawing") the same on the app's Drawing (centred and picked); the app keeps where the page is, and its "‹ Back to splicing" brings it
     back as it was: its view, zoom and pan, the panel open (and the closure's two sides), the selection, View or Edit */
  function showOnDrawing(id) { showIn('showOnDrawing', id, 'Drawing'); }
  function showIn(fn, id, w) {
    var H = C.HOST; if (!H || typeof H[fn] !== 'function' || !id) return; C.flush();
    var no = function () { toast('The ' + w + ' could not be shown. Try again.'); };
    try { Promise.resolve(H[fn](id, placeOf())).then(function (ok) { if (ok === false) toast('This point has no place on the ' + w + ' yet.'); }, no); } catch (e) { no(); }
  }
  var cl = function (v) { try { return v == null ? null : JSON.parse(JSON.stringify(v)); } catch (e) { return null; } };
  function placeOf() {
    var pb = $('pbody');
    return { v: 1, view: ST.view, vb: cl(ST.vb) || {}, panel: cl(ST.panel) || { at: 'home' }, sel: (ST.sel || []).slice(), mode: ST.mode, sheetH: ST.sheetH || '', panelOn: !!ST.panelOn, scroll: pb ? pb.scrollTop : 0,
      cx: cl(ST.cx), splOpen: cl(ST.splOpen), termX: cl(ST.termX), work: ST.work || null };
  }
  function placeBack(pl) {
    if (!pl || pl.v !== 1 || !ST.ctx) return false;
    try {
      if (pl.vb && typeof pl.vb === 'object') ST.vb = cl(pl.vb);
      if (pl.splOpen) ST.splOpen = pl.splOpen; if (pl.termX) ST.termX = pl.termX; if (pl.cx) ST.cx = pl.cx;
      if (pl.view === 'sld' || pl.view === 'det') ST.view = pl.view;
      ST.mode = pl.mode === 'edit' && !ST.viewOnly ? 'edit' : 'view';
      var at = pl.panel && pl.panel.at || 'home'; P().openPanel(at); if (pl.panel) Object.keys(pl.panel).forEach(function (k) { if (k !== 'at') ST.panel[k] = pl.panel[k]; });
      ST.sel = (pl.sel || []).filter(function (k) { return !!S().boxOf(k); }); ST.work = pl.work || ST.work;
      if (pl.vb && typeof pl.vb === 'object') ST.vb = cl(pl.vb); /* (after the panel: opening a closure's page pans to it) */
      if (C.phone() && pl.sheetH) { ST.panelOn = pl.panelOn !== false; sheetTo(pl.sheetH); }
      render(); S().applyVB(); P().renderPanel();
      setTimeout(function () { var pb = $('pbody'); if (pb) pb.scrollTop = +pl.scroll || 0; }, 60);
      return true;
    } catch (e) { return false; }
  }
  function done() { C.flush(); try { if (C.HOST && C.HOST.close) C.HOST.close(); } catch (e) { /* closed already */ } }
  /* (beta 7.69, navigation 3) the header: where the back button goes (the app knows what the page was opened from), and the task's three plans with their
     dots (C.HOST.nav; the splicing's own dot as the page counts it: navOwn, at each change). A tab: the work saved, the app closes the page and
     opens the other one over the same screen */
  var NAV = null, OWN = null;
  function drawNav(n) {
    if (!n) return; NAV = n; var d = $('doneBtn'), l = String((n.from || {}).label || 'Back'), T = $('planTabs');
    d.querySelector('.lbl').textContent = l; var say = l === 'Back' ? 'Back' : n.from.k === 'split' ? 'Close this view' : 'Back to ' + (/^(cef|drawing|map|editor)$/.test(n.from.k) ? 'the ' : '') + l; d.setAttribute('aria-label', say); d.title = say + ' (your work is kept)'; var sp = document.getElementById('planSplit'); if (n.split && !sp) { sp = document.createElement('button'); sp.type = 'button'; sp.id = 'planSplit'; sp.className = 'psplit'; sp.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4zM12 5v14"/></svg>'; sp.setAttribute('aria-label', 'Side by side: this page with the map, the Drawing or the other plan'); sp.title = 'Side by side: this page with the map, the Drawing or the other plan'; sp.addEventListener('click', function () { C.HOST.split(); }); var pt = document.getElementById('planTabs'); pt.parentNode.insertBefore(sp, pt.nextSibling); } if (sp) { sp.hidden = !n.split; sp.style.display = n.split ? '' : 'none'; sp.setAttribute('aria-pressed', String(n.split === 'on')); } /* (beta 7.82) */
    T.hidden = !n.tabs; document.querySelector('.hdr').classList.toggle('nav', !!n.tabs); if (!n.tabs) return;
    T.innerHTML = n.tabs.map(function (t) { var o = t.t === n.cur && OWN ? OWN : t, w = t.label + (o.say ? ': ' + o.say : ''); return '<button type="button" role="tab" data-ptab="' + C.esc(t.t) + '" aria-selected="' + (t.t === n.cur) + '" aria-label="' + C.esc(w) + '" title="' + C.esc(w) + '"><span>' + C.esc(t.label) + '</span>' + (t.t === 'plan' ? '' : '<i class="pdot' + (o.st ? ' ' + o.st : '') + '"></i>') + '</button>'; }).join('');
  }
  function navOwn(left) { var o = left ? { st: 'miss', say: left + ' to do or to fix' } : { st: 'ok', say: 'ready' }, was = OWN; OWN = o; if (NAV && (!was || was.st !== o.st || was.say !== o.say)) drawNav(NAV); }
  function navRead() { var H = C.HOST; if (!H || typeof H.nav !== 'function') return; try { drawNav(H.nav(drawNav)); } catch (e) { /* the app is gone */ } }
  function goTab(t) { var H = C.HOST; if (!H || !H.goTab || (NAV && t === NAV.cur)) return; closePop(); C.flush(); H.goTab(t, placeOf()); }
  /* the point the app asked to show first (a pin tapped on the Drawing): a closure or dummy NAP pin is its pole, an ODF its site, or the end
     where a cable leaves the map */
  function focusOn(f0) {
    f0 = String(f0 || ''); if (!f0 || !ST.ctx) return; var B0 = ST.ctx.B, f = f0;
    if (/^cab:/.test(f0)) { if (C.piecesOf(f0.slice(4)).length) P().openPanel(f0); return; } /* ((beta 7.69) a cable tapped on the Drawing) */
    if (!B0.ptBy[f]) f = (ST.P.folded || {})[f] || '';
    if (!f) { var oe = (B0.offEnds || []).filter(function (e) { return e.odf === f0 || e.pole === f0; })[0]; if (oe) f = oe.id; }
    var t = f ? C.ptType(f) : ''; if (t !== 'closure' && t !== 'dnap' && t !== 'site' && t !== 'meet') return;
    ST.sel = ['sym:' + f]; P().openPanel(C.pageOf(f));
  }
  /* the app calls these: back (the phone's Back: a box or a list open closes, not the page; false: nothing was open), flush (closing: save now) */
  window.AskPage = { app: true, light: function (q) { if (window.UIstage) window.UIstage.lightFrom(q || null); } /* (beta 7.84) what is lit on the Map or the Drawing */, placeOf: placeOf, state: ST, asbDiff: function () { return asbDiff(); }, flush: function () { C.flush(); }, undo: function () { C.undo(); }, redo: function () { C.redo(); }, render: render, exportAs: exportAs, compute: function () { return ST.ctx; },
    back: function () {
      if (window.UIwhole && window.UIwhole.back()) return true; /* ((beta 8.2) the whole splicing) */
      if (pop) { closePop(); return true; }
      if (window.GeTxt && window.GeTxt.close(document)) return true; /* ((stage 37, item 138) Edit text open: Cancel) */
      if (window.UIdd && window.UIdd.isOpen()) { window.UIdd.close(true); return true; }
      if (!$('ovl').hidden) { closeOverlay(); return true; }
      if (window.UIport && window.UIport.close()) return true; /* ((beta 8.0) a port's test) */
      if (ST.place) { window.UIenc.placeEnd('Cancelled: nothing placed'); return true; }
      return false;
    } };

  /* ---------- start: the app's project as it is now, the work it keeps (v2, or a v1 save upgraded), As-Plan or As-Built (its purpose),
     view-only, the point to show first. Without the app: a short note ---------- */
  /* ((beta 7.61, H) an As-Built started from its As-Plan (the app's New project › Start from this As-Plan): the As-Plan's splicing answers,
     on this project's record ids (d.fromPlan.A), were its starting answers, not locked. What differs from them now is said, by place: changed
     (as found: the ports at an ODF or dummy NAP, the joins at a closure, a cable piece's fibers, the start, the ends, the counts, sizes, cable
     IDs), and not matched (the As-Plan's answer names a point or a cable piece the As-Built's route no longer has: left empty). The As-Plan's
     answers are read as this page reads saved work (SplicePipe.open, on this project as it is now), so only a real change is said. Nothing is
     written. */
  var asbJs = function (v) { return JSON.stringify(v === undefined ? null : v, function (k, x) { return x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce(function (o, q) { o[q] = x[q]; return o; }, {}) : x; }); };
  function asbDiff() {
    var X = ST.asb; if (!X || !ST.ctx || !ST.ctx.B) return null;
    if (!X.norm) { try { X.norm = C.PIPE.open(C.AK.fromApp(X.proj), { v: 2, A: X.raw }, { stage: ST.set.stage }).A || {}; } catch (e) { X.norm = {}; } }
    var B = ST.ctx.B, A = ST.A || {}, N = X.norm, R = X.raw, chg = [], gone = [], add = function (L, s) { if (s && L.indexOf(s) < 0) L.push(s); };
    var nm = function (id) { return B.ptBy[id] ? C.AK.nameOf(B, A, id) : String(X.names[id] || id); };
    var pc = function (key) { var q = String(key).split('~'); return B.pieceBy[key] || (q.length === 3 ? B.pieceBy[q[0] + '~' + q[2] + '~' + q[1]] : null) || null; };
    var pcName = function (key) { var p = pc(key), q = String(key).split('~'); return p ? nm(p.from) + ' – ' + nm(p.to) : nm(q[1]) + ' – ' + nm(q[2]); };
    [['term', 'ports'], ['spl', 'joins']].forEach(function (w) {
      var r = R[w[0]] || {}, n = N[w[0]] || {}, a = A[w[0]] || {};
      Object.keys(r).forEach(function (id) { if (!B.ptBy[id]) add(gone, nm(id) + ' (' + w[1] + ')'); });
      Object.keys(Object.assign({}, n, a)).forEach(function (id) { if (B.ptBy[id] && asbJs(n[id]) !== asbJs(a[id])) add(chg, nm(id) + ' (' + w[1] + ')'); });
    });
    /* (a piece's fibers as answered: its first fiber (the page's move), or a range an export locked ('F13-24'); said as a range, the leg's count of fibers) */
    var lr = R.legs || {}, ln = N.legs || {}, la = A.legs || {}, fx = function (L) { return (L && L.fix) || {}; }, s = function (v) { return v == null ? '' : String(v); };
    var nOf = function (lid) { var l = ((ST.ctx.basePlan || ST.ctx.plan).legs || []).filter(function (x) { return x.id === lid; })[0]; return l && +l.n > 0 ? +l.n : 1; };
    var fs = function (v, lid) { var t = s(v), n = nOf(lid); return /^[0-9]+$/.test(t) ? 'F' + t + (n > 1 ? '-' + (+t + n - 1) : '') : t; };
    /* ((beta 7.62, L3) a CEF plan's UG cable whose riser end is another pole here: its fibers went to its piece now (Ask.pruneAnswers), not left empty) */
    var moved = function (lid, key) { var f = String(key).split('~')[0]; return /^cefug-/.test(f) && Object.keys(fx(ln[lid])).some(function (k) { return k.split('~')[0] === f && !!pc(k); }); };
    Object.keys(lr).forEach(function (lid) { Object.keys(fx(lr[lid])).forEach(function (key) { if (!pc(key) && !moved(lid, key)) add(gone, pcName(key) + ' (fibers ' + fs(fx(lr[lid])[key], lid) + ')'); }); });
    Object.keys(Object.assign({}, ln, la)).forEach(function (lid) { var fn = fx(ln[lid]), fa = fx(la[lid]);
      Object.keys(Object.assign({}, fn, fa)).forEach(function (key) { if (pc(key) && s(fn[key]) !== s(fa[key])) add(chg, pcName(key) + ' (fibers ' + (fs(fn[key], lid) || 'none') + ' → ' + (fs(fa[key], lid) || 'none') + ')'); }); });
    [['start', 'the start'], ['to', 'the ends'], ['count', 'the fiber count'], ['counts', 'the fiber counts'], ['size', 'the cable sizes'], ['ids', 'the cable IDs']].forEach(function (w) { if (asbJs(N[w[0]]) !== asbJs(A[w[0]])) add(chg, w[1]); });
    var t = 'Started from the As-Plan “' + X.name + '”: its answers were filled in, not locked.' + (chg.length ? ' Changed from it (as found): ' + chg.join(', ') + '.' : ' Nothing changed from it yet.') + (gone.length ? ' Not matched (the route differs), left empty: ' + gone.join(', ') + '.' : '');
    return { text: t, changed: chg, gone: gone };
  }
  function boot() {
    var H = C.HOST, none = function () { $('nohost').hidden = false; document.querySelector('.app').hidden = true; };
    if (!H || typeof H.init !== 'function') { none(); return; }
    if (!C.READY) { /* a file of the page missing: say so; nothing is changed or written (AskPage.state.A: the work as the app keeps it) */
      $('nohost').innerHTML = '<p>Part of the splicing details did not load. Close this page and open it again with a signal. Your splicing work is kept as it was.</p><p><button class="btn primary" type="button" id="nhDone">Done</button></p>'; none();
      $('nhDone').addEventListener('click', function () { try { H.close(); } catch (e) { /* closed already */ } });
      ST.viewOnly = 'not loaded'; ST.A = {};
      try { Promise.resolve(H.init()).then(function (d) { var s = d && (d.saved2 || d.saved); if (s && s.A) ST.A = s.A; }, function () { /* kept as it was */ }); } catch (e) { /* kept as it was */ }
      return;
    }
    /* (demo 6, item 20) where the person last acted: Delete takes the drawing's selection after a tap on the drawing, the panel's after one there */
    document.addEventListener('pointerdown', function (e) { var t = e.target; if (!t || !t.closest) return; if (t.closest('#panel')) ST.lastIn = 'panel'; else if (t.closest('#stage')) ST.lastIn = 'stage'; }, true);
    document.addEventListener('click', onClick); document.addEventListener('keydown', onKey); document.addEventListener('change', onChange);
    window.UIwhole.use({ model: function () { return ST.model; }, view: function () { return ST.view === 'det' ? 'det' : 'sld'; }, name: function () { return fileBase().replace(/_splicing_details$/, '') + '_WHOLE_SPLICING.pdf'; }, deliver: function (n, d, k) { return deliver(n, d, k); }, toast: toast, lit: function (D, v) { return S().wholeLit(D, v); }, tap: function (D, v, x, y, tol) { return S().wholeTap(D, v, x, y, tol); }, drop: function () { S().wholeDrop(); }, closed: function () { S().wholeClosed(); } }); /* ((beta 8.4) with the link highlighter) */
    bindRow(); S().bind(); bindSheet(); bindSize(); $('pbody').addEventListener('scroll', function () { if (pop && Date.now() - pop.t < 250) return; /* (a scroll that brought its button into view, said just after it opened) */ closePop(); }, { passive: true }); window.addEventListener('resize', closePop);
    navRead(); if (C.phone()) { ST.panelOn = false; ST.sheetH = 'half'; } /* ((beta 7.70, the owner: "Drawing first") the panel lowered: its status and the next step; a tap or a pull raises it) */
    Promise.resolve(H.init()).then(function (d) {
      if (!d || !d.project) { none(); return; }
      var s2 = d.saved2 && typeof d.saved2 === 'object' && d.saved2.A ? d.saved2 : null, s1 = !s2 && d.saved && d.saved.A ? { A: d.saved.A, tube: d.saved.tube } : null, o = { stage: d.stage, viewOnly: d.viewOnly };
      ST.cefPins = d.cefPins && typeof d.cefPins === 'object' ? d.cefPins : {}; /* (beta 7.69) the sites whose CEF plan opens from here */ ST.cefDown = String(d.cefDown || ''); ST.cefNote = String(d.cefNote || ''); ST.cefSwap = String(d.cefSwap || '');
      ST.asb = d.fromPlan && d.fromPlan.A && typeof d.fromPlan.A === 'object' ? { name: String(d.fromPlan.name || ''), raw: d.fromPlan.A, names: d.fromPlan.names || {}, proj: d.project, norm: null } : null; /* ((beta 7.61, H)) */
      var sw = $('cefSwapOk'); if (sw) sw.onclick = function () { var ok = false; try { ok = !!(C.HOST && C.HOST.cefSwapOk && C.HOST.cefSwapOk()); } catch (e) { /* the app is gone */ } ST.cefSwap = ''; $('cefSwap').hidden = true; if (ok) toast('Checked: the CEF plans\' sites'); }; /* ((beta 7.61, C) the app's banner text: '' when every CEF plan was read) */
      ST.logo = SP.logo ? SP.logo(d.logo) : null; /* ((beta 7.59) the Company logo for the title block, read (a PNG or a JPEG only); none: the company name) */
      try { C.openProject(C.AK.fromApp(d.project), s2 || s1, o); }
      catch (e) { /* work this page cannot draw: the project afresh rather than a blank page (the app keeps the saved work until a change) */
        C.openProject(C.AK.fromApp(d.project), null, o); toast('Your saved splicing could not be shown, so this starts afresh. It is kept until you change something.', 'bad'); }
      P().openPanel('home', { from: 'boot' }); if (!(d.back && placeBack(d.back))) focusOn(d.focus); else toast('Back where you were');
      try { var lq = C.HOST && C.HOST.lit ? C.HOST.lit() : null; if (lq && window.UIstage) window.UIstage.lightFrom(lq); } catch (e) { /* no light */ } /* (beta 7.84) */
      /* ((beta 7.61, E) the CEF plans' riser closures the app has just saved on their pole records: one step, so Undo takes them back off (and they stay off) */
      var cp = Array.isArray(d.cefPut) ? d.cefPut.filter(function (x) { return x && x.pole; }) : [];
      if (cp.length && !ST.viewOnly && C.canHost('cloAdd')) C.change('Riser closure from the CEF plan', function () {}, { look: true, host: cp.map(function (x) { return C.op('clo', '', { act: 'cefput', pole: x.pole, plan: x.plan }); }), say: 'From the CEF plan: a closure on ' + cp.map(function (x) { return x.name; }).join(', ') + ' (its riser pole). Undo takes it off.' });
    }, function (e) { toast('The project could not be read (' + ((e && e.message) || 'try again') + '). Close this page and open it again.', 'bad'); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
