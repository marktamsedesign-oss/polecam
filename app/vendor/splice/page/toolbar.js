/* G-eSAA · Splicing details · the page (part 3: the Drawing's bar for what is selected, the list of changes, the text and title editors) */
(function () {
  'use strict';
  var C = window.UIcore, ST = C.ST, $ = C.$, esc = C.esc, S = function () { return window.UIstage; };
  var ico = function (id) { return '<svg class="i" aria-hidden="true"><use href="#' + id + '"/></svg>'; };
  var btn = function (a, icon, label, o) { o = o || {}; return '<button type="button" class="drwtbb' + (o.cls ? ' ' + o.cls : '') + '" data-a="' + a + '"' + (o.v != null ? ' data-v="' + esc(o.v) + '"' : '') + (o.pressed != null ? ' aria-pressed="' + !!o.pressed + '"' : '') + (o.dis ? ' disabled' : '') + ' title="' + esc(o.title || label) + '" aria-label="' + esc(o.title || label) + '">' + (o.raw || ico(icon)) + '<span>' + esc(label) + '</span></button>'; };
  var E = function () { return ST.E[ST.view]; };
  var edOf = function (key) { return E()[key] || {}; };
  /* the items selected that can take a tool */
  var can = function (f) { return ST.sel.filter(function (k) { return C.partInfo(k).can[f]; }); };

  /* ---------- the bar (the Drawing's: the name of what is selected, its main tools, More ▾, Done) ---------- */
  function renderTb() {
    var tb = $('tb');
    if (ST.mode !== 'edit' || !ST.sel.length) { tb.hidden = true; tb.innerHTML = ''; return; }
    var info = ST.sel.map(function (k) { return C.partInfo(k); }), one = info.length === 1 ? info[0] : null;
    var name = one ? one.name : info.length + ' items', sub = one ? one.sub : info.map(function (i) { return i.kind; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).length === 1 ? 'all ' + (info[0].sub || '') : 'several kinds';
    var cols = info.map(function (i) { return (edOf(i.key).col || {}).rgb || ''; }), c1 = cols.every(function (c) { return c === cols[0]; }) ? cols[0] : null;
    var hls = info.map(function (i) { return edOf(i.key).hl || ''; }), h1 = hls.every(function (c) { return c === hls[0]; }) ? hls[0] : null;
    var hid = info.every(function (i) { return edOf(i.key).hide; }), route = one ? C.routeOf(one.key) : '', ph = C.phone();
    var main = [];
    if (can('text').length === 1 && info.length === 1) main.push(btn('text', 'ce-pen', 'Edit text', { title: one.kind === 'title' ? 'Edit the title block: project, plan ID, site, names' : 'Edit its words' }));
    if (can('size').length) main.push('<span class="drwtbpair">' + btn('s-', 'ce-sizem', 'Smaller', { title: 'Smaller' }) + btn('s+', 'ce-sizep', 'Larger', { title: 'Larger' }) + '<i aria-hidden="true">Size</i></span>');
    if (can('color').length) main.push(btn('col', '', 'Colour', { raw: '<span class="sw" style="background:' + (c1 ? c1 : 'conic-gradient(#e03131,#f59f00,#2f9e44,#1098ad,#1c7ed6,#ae3ec9,#e03131)') + '"></span>', title: 'Colour: ' + (c1 ? (C.COLS.filter(function (x) { return x[2] === c1; })[0] || [0, 'own'])[1].toLowerCase() : c1 === '' ? 'as the plan' : 'mixed') }));
    if (can('hl').length) main.push(btn('hl', 'ce-hl', 'Highlight', { title: 'Highlight: ' + (h1 ? h1 : h1 === '' ? 'off' : 'mixed') + ' (a fill behind it; its own colour stays)' }));
    if (!ph && can('turn').length) main.push('<span class="drwtbpair">' + btn('rot+', 'ce-turnl', 'Turn ↺', { title: 'Turn 15° anticlockwise (or drag its round handle)' }) + btn('rot-', 'ce-turn', 'Turn ↻', { title: 'Turn 15° clockwise' }) + '<i aria-hidden="true">Turn</i></span>');
    /* (Beta 7.35, item 62) Align two or more: their centres level or one above the other, or equal spacing */
    var nAl = alignable().length;
    if (!ph && nAl >= 2) main.push(btn('align', 'ce-align', 'Align ▾', { pressed: ST.pal === 'align', title: 'Align the ' + nAl + ' selected: same row, same column, equal spacing' }));
    /* (Beta 7.35, item 63) a cable's ends: on which side of each box (Auto: the side facing the other end) */
    var cE = cabEnds();
    if (!ph && cE) main.push(btn('ends', 'ce-ends', 'Ends ▾', { pressed: ST.pal === 'ends', title: 'Where it ends on each box: the middle of its left, right, top or bottom side (Auto: the side facing the other end)' }));
    if (!ph && can('hide').length) main.push(btn('hide', hid ? 'ce-eye' : 'ce-eyeoff', hid ? 'Show' : 'Hide', { title: hid ? 'Show it again' : 'Hide: left off the sheets, the PDF and the DXF' }));
    /* (demo 4, the owner: several new closures / dummy NAPs at once: straight splice, or change to a dummy NAP / to a closure) */
    var encs = ST.sel.filter(function (k) { return /^sym:/.test(k); }).map(function (k) { return k.slice(4); }).filter(function (id) { var t = C.ptType(id); return (t === 'closure' || t === 'dnap') && C.ptSt(id) !== 'existing'; });
    if (encs.length) {
      main.push(btn('straight', 'ce-splice', 'Straight splice', { title: 'Every fiber in order through ' + (encs.length > 1 ? 'each of the ' + encs.length + ' selected' : 'it') + ' (F1 to F1, F2 to F2…)', v: encs.join(',') }));
      if (encs.some(function (id) { return C.ptType(id) === 'closure'; })) main.push(btn('todnap', 'ce-prop', 'To dummy NAP', { title: 'Make the selected closure(s) a dummy NAP: 24 splices at most, 12C at its extra ports', v: encs.join(',') }));
      if (encs.some(function (id) { return C.ptType(id) === 'dnap'; })) main.push(btn('toclo', 'ce-prop', 'To closure', { title: 'Make the selected dummy NAP(s) a hybrid closure: as many splices as its size', v: encs.join(',') }));
    }
    /* (demo 6, item 23) an end's ODF to a dummy NAP, and back */
    var ends = ST.sel.filter(function (k) { return /^sym:/.test(k); }).map(function (k) { return k.slice(4); }), odfs = ends.filter(function (id) { return C.ptType(id) === 'site' && window.UIenc.typeChoices(id); }), back = ends.filter(function (id) { return window.UIenc.fromSite(id); });
    if (odfs.length) main.push(btn('todnap2', 'ce-prop', 'To dummy NAP', { title: 'Make the selected ODF(s) a dummy NAP: it keeps its cable and the fibers ending on it; 24 splices at most, 12C at its extra ports', v: odfs.join(',') }));
    if (back.length) main.push(btn('toodf', 'ce-exist', 'To ODF', { title: 'Back to an ODF, as recorded', v: back.join(',') }));
    /* (demo 6, items 20, 24) Disconnect the splices selected, delete a text box of yours, remove a cable you added (each: the Delete key too) */
    var spls = ST.sel.filter(function (k) { return /^spl:/.test(k); }), notes = ST.sel.filter(function (k) { return /^note:/.test(k); }), mycab = '';
    info.forEach(function (i) { var c = i.cab && C.cabOf(i.cab); if (c && (window.UIenc.isX(c.fid) || window.UIenc.isCv(c.fid))) mycab = c.fid; });
    if (spls.length) main.push(btn('disc', 'ce-cut', 'Disconnect', { title: 'Disconnect the selected splice' + (spls.length > 1 ? 's' : '') + ' (Delete)' }));
    /* (Beta 7.34, item 66) Delete: what is placed here is deleted, the survey's is removed from the splicing details (its record unchanged) */
    var dl = window.UIenc.delOf(ST.sel), dn = dl.pts.length + dl.cabs.length + dl.notes.length, svy = dl.pts.filter(function (id) { return !window.UIenc.placed(id); }).length + dl.cabs.filter(function (f) { return !window.UIenc.placed(f, true); }).length;
    /* (stage 32, item 95) Copy: with a mouse the copies follow the pointer, a click puts them; a finger: beside them, selected */
    var ncp = window.UIedit && window.UIedit.copyIds ? window.UIedit.copyIds(ST.sel).length : 0;
    if (ncp && !ST.viewOnly && ST.view === 'sld') main.push(btn('copy', 'ce-copy', 'Copy', { title: 'Copy ' + (ncp > 1 ? 'the ' + ncp + ' selected, as a group' : 'it') + ': ' + (ph ? 'put beside ' + (ncp > 1 ? 'them' : 'it') + ' in free room, selected, to drag' : 'the copies follow the pointer; click where they go (Esc: stop)') + '. A new ID each, not joined' }));
    if (!dn && dl.plan && dl.plan.length && !ST.viewOnly) main.push(btn('del', 'ce-bin', 'Delete', { title: 'On the plan: delete it there (the page follows the plan)' })); /* (stage 37, item 141) */
    if (dn && !ST.viewOnly) main.push(btn('del', 'ce-bin', svy === dn ? 'Remove' : 'Delete', { title: svy === dn ? 'Remove from the splicing details: the survey\'s record stays as it is (Delete)' : 'Delete ' + (dn > 1 ? 'them' : 'it') + (svy ? '; the survey\'s are removed from the splicing details only' : '') + ' (Delete)' }));
    if (route && route !== 'home') main.push(btn('splice', 'ce-splice', route === 'title' ? 'Title' : 'Splicing ›', { cls: 'go', title: route === 'title' ? 'The title block\'s words' : 'Its splicing: ' + (route.indexOf('enc:') === 0 ? 'the splice panel' : route.indexOf('fdu:') === 0 ? 'its ports' : 'the cable') }));
    var more = '<div class="drwtbmore" role="group" aria-label="More tools">' +
      (ph && can('turn').length ? '<b>Turn</b><div class="grp">' + btn('rot+', 'ce-turnl', 'Turn ↺') + btn('rot-', 'ce-turn', 'Turn ↻') + btn('rot0', 'ce-turn0', 'Turn back') + '</div>' : !ph && can('turn').length ? '<b>Turn</b><div class="grp">' + btn('rot0', 'ce-turn0', 'Turn back', { title: 'Turn back as the plan puts it' }) + '</div>' : '') +
      (ph && can('hide').length ? '<b>Hide</b><div class="grp">' + btn('hide', hid ? 'ce-eye' : 'ce-eyeoff', hid ? 'Show' : 'Hide') + '</div>' : '') +
      (ph && cE ? '<b>Cable ends</b><div class="grp">' + btn('ends', 'ce-ends', 'Ends', { title: 'Where it ends on each box: left, right, top or bottom side' }) + '</div>' : '') +
      (ph && nAl >= 2 ? '<b>Align</b><div class="grp">' + ALG.map(function (x) { return btn('alg', '', x[1], { v: x[0], title: x[2], raw: '<span class="algtx">' + esc(x[1]) + '</span>' }); }).join('') + '</div>' : '') +
      /* (item 78, model space) the sheets laid over the drawing: one more (its frame moved and hidden as the legend is) */
      /* (item 85) the grid of sheets: one more frame; the drawing fitted to 1 sheet, 2 × 1, 2 × 2 or as many as it takes to read */
      (C.noFrames ? '' : '<b>Sheets</b><div class="grp">' + btn('sheet+', 'ce-sheet', 'Add a sheet', { title: 'One more sheet laid over the drawing, at the right of the last: move its frame over what it prints (tap its edge or its name); Hide takes it off' }) +
        btn('fit', 'ce-sheet', '1 sheet', { v: '1x1', title: 'Fit: the drawing on one sheet' }) + btn('fit', 'ce-sheet', '2 × 1', { v: '2x1', title: 'Fit: the drawing across two sheets side by side' }) +
        btn('fit', 'ce-sheet', '2 × 2', { v: '2x2', title: 'Fit: the drawing across four sheets' }) + btn('fit', 'ce-sheet', 'Auto (readable)', { v: 'auto', title: 'Fit: as few sheets as it takes for its smallest words to print readable' }) + '</div>') +
      (can('order').length ? '<b>Draw order</b><div class="grp">' + btn('front', 'ce-front', 'To front', { title: 'Drawn over everything' }) + btn('back', 'ce-back', 'To back', { title: 'Drawn under everything' }) + '</div>' : '') +
      '<b>Automatic</b><div class="grp">' + btn('auto', 'ce-auto', 'Back to automatic', { title: 'Where and as the plan puts it', dis: !ST.sel.some(function (k) { return E()[k]; }) }) + '</div>' +
      '<b>Select</b><div class="grp">' + btn('multi', 'ce-sel2', 'Select more', { pressed: ST.multi, title: 'Each tap adds an item or takes it off (on a computer: Shift + click)' }) + '</div></div>';
    tb.innerHTML = '<div class="drwtbn"><b>' + esc(name) + '</b><small>' + esc(sub) + '</small></div>' + main.join('') + btn('more', 'ce-more', 'More ▾', { pressed: ST.more, title: 'More tools' }) + btn('done', 'ce-ok', 'Done', { title: 'Done: nothing selected' }) + more + palHtml();
    tb.hidden = false; tb.classList.toggle('xopen', !!ST.more);
    var hb = tb.querySelector('[data-a="hl"]'); if (hb) hb.style.setProperty('--hlc', h1 || (h1 == null ? 'var(--muted)' : 'transparent'));
  }
  var ALG = [['h', 'Same row', 'Their centres level, as the first selected'], ['v', 'Same column', 'Their centres one above the other, as the first selected'], ['sx', 'Space across', 'Equal spacing, left to right (3 or more)'], ['sy', 'Space down', 'Equal spacing, top to bottom (3 or more)']];
  function alignable() { return ST.mode === 'edit' ? ST.sel.filter(function (k) { return /^(sym|note|lbl):/.test(k) && (C.partInfo(k).can || {}).move && window.UIstage.boxOf(k); }) : []; }
  /** (item 62) the selected moved so their centres line up (as the first selected) or are equally spaced; one step */
  function align(how) {
    var keys = alignable(), B = keys.map(function (k) { return { k: k, b: window.UIstage.boxOf(k) }; }), need = how === 'sx' || how === 'sy' ? 3 : 2;
    if (B.length < need) { window.UI.toast('Select ' + need + ' or more to ' + (need === 3 ? 'space them equally' : 'align them'), 'bad'); return; }
    var cx = function (x) { return (x.b[0] + x.b[2]) / 2; }, cy = function (x) { return (x.b[1] + x.b[3]) / 2; }, d = {};
    if (how === 'h') B.forEach(function (x) { d[x.k] = [0, cy(B[0]) - cy(x)]; });
    if (how === 'v') B.forEach(function (x) { d[x.k] = [cx(B[0]) - cx(x), 0]; });
    if (how === 'sx' || how === 'sy') { var f = how === 'sx' ? cx : cy, S2 = B.slice().sort(function (p, q) { return f(p) - f(q); }), a = f(S2[0]), z = f(S2[S2.length - 1]);
      S2.forEach(function (x, i) { var t = a + (z - a) * i / (S2.length - 1) - f(x); d[x.k] = how === 'sx' ? [t, 0] : [0, t]; }); }
    var w = ALG.filter(function (x) { return x[0] === how; })[0][1].toLowerCase();
    C.change(keys.length + ' aligned: ' + w, function () { var E = ST.E[ST.view] = Object.assign({}, ST.E[ST.view]); keys.forEach(function (k) { var t = d[k]; if (!t || Math.abs(t[0]) + Math.abs(t[1]) < 0.01) return;
      var u = window.UIstage.unitOf(k), o = window.UIstage.from(k, Object.assign({}, E[k])); o.dx = +((o.dx || 0) + t[0] / u).toFixed(3); o.dy = +((o.dy || 0) + t[1] / u).toFixed(3); E[k] = o; }); }, { say: keys.length + ' aligned: ' + w, words: true });
  }
  /** (item 63) the one cable line selected on the single line: its two ends (the boxes it ends on), the side each is set to, and the side
      Auto took ('' while the plan's line is as drawn) */
  var SDN = { L: 'left', R: 'right', T: 'top', B: 'bottom' }, SDS = [['', 'Auto'], ['L', 'Left'], ['R', 'Right'], ['T', 'Top'], ['B', 'Bottom']];
  function cabEnds() {
    if (ST.view !== 'sld' || ST.mode !== 'edit' || ST.sel.length !== 1 || !/^cab:/.test(ST.sel[0])) return null;
    var key = ST.sel[0], a = key.slice(4).split('~'), O = C.out(); if (a.length < 3) return null;
    var ln = O.prims.filter(function (p) { return p.part === key && p.k === 'pl'; })[0]; if (!ln) return null;
    var at = edOf(key).at || {}, sd = ln.sides || {}, L = [a[1], a[2]].filter(function (id) { return O.boxes.has('sym:' + id); });
    return L.length === 2 ? L.map(function (id) { return { id: id, name: C.partInfo('sym:' + id).name || id, set: /^[LRTB]$/.test(at[id]) ? at[id] : '', now: sd[id] || '' }; }) : null;
  }
  function setEnd(key, id, sd) {
    sd = /^[LRTB]$/.test(sd) ? sd : ''; var nm = C.partInfo('sym:' + id).name || id;
    return C.change('cable end at ' + nm + ': ' + (sd ? SDN[sd] : 'auto'), function () {
      var E = ST.E.sld = Object.assign({}, ST.E.sld), o = Object.assign({}, E[key]), at = Object.assign({}, o.at); if (sd) at[id] = sd; else delete at[id];
      if (Object.keys(at).length) o.at = at; else delete o.at; if (Object.keys(o).length) E[key] = o; else delete E[key];
    }, { say: 'The cable ends at ' + nm + (sd ? ' on its ' + SDN[sd] + ' side' : ': Auto, the side facing the other end') });
  }
  function palHtml() {
    if (ST.pal === 'ends') { var cE = cabEnds(); if (!cE) return '';
      return '<div class="pal ends" role="group" aria-label="Cable ends">' + cE.map(function (x) { return '<div class="endrow"><b>End at ' + esc(x.name) + '</b><span>' + SDS.map(function (s2) {
        var lab = s2[0] ? s2[1] : 'Auto' + (!x.set && x.now ? ' (' + SDN[x.now] + ')' : ''); return '<button type="button" data-a="endat" data-v="' + esc(x.id + '|' + s2[0]) + '" aria-pressed="' + (x.set === s2[0]) + '" title="' + esc(s2[0] ? 'The middle of its ' + SDN[s2[0]] + ' side' : 'The side facing the other end') + '">' + esc(lab) + '</button>'; }).join('') + '</span></div>'; }).join('') +
        '<small>The middle of that side of its box; several ends on one side are spread along it, and the line runs square. Or drag a round end on the drawing to another side.</small></div>'; }
    if (ST.pal === 'align') return '<div class="pal alg" role="group" aria-label="Align">' + ALG.map(function (x) { return '<button type="button" data-a="alg" data-v="' + x[0] + '" title="' + esc(x[2]) + '">' + esc(x[1]) + '</button>'; }).join('') + '<small>Lines up the centres; while you drag, guides snap to the other elements (hold Alt: no snapping).</small></div>';
    if (ST.pal === 'col') return '<div class="pal" role="group" aria-label="Colour">' + C.COLS.map(function (c) { return '<button type="button" data-a="colpick" data-v="' + c[0] + '" title="' + esc(c[1]) + '" aria-label="' + esc(c[1]) + '"' + (c[0] ? ' style="background:' + c[2] + '"' : ' class="asplan"') + '></button>'; }).join('') + '<small>As the plan: its own colour (red new, blue existing).</small></div>';
    if (ST.pal === 'hl') return '<div class="pal" role="group" aria-label="Highlight"><button type="button" class="off" data-a="hlpick" data-v="0" title="Off" aria-label="Highlight off"></button>' + C.HLS.map(function (h) { return '<button type="button" data-a="hlpick" data-v="' + h[0] + '" title="' + esc(h[1]) + '" aria-label="Highlight ' + esc(h[1].toLowerCase()) + '" style="background:' + h[0] + '"></button>'; }).join('') + /* (stage 34, item 110) as the Drawing's: any other colour too */ '<label class="hlpick" title="Another colour"><input type="color" id="hlAny" value="#ffff00" aria-label="Highlight: another colour"></label>' + '<small>A fill behind it, over what is under it. Its words keep their own colour (Colour).</small></div>';
    return '';
  }
  var aciOf = function (rgb) { var c = C.COLS.filter(function (x) { return x[2] === rgb; })[0]; return c ? c[0] : 7; };
  function kindF(k) { var KF = (E() || {})['@fmt'] || {}, kd = C.SP && C.SP.partKind ? C.SP.partKind(k, C.ptType) : ''; return (kd && KF[kd]) || {}; } /* ((stage 37, item 138) its kind's format, All like it's) */
  function setAll(keys, what, fn) { keys = keys.filter(function (k) { return k; }); if (!keys.length) return; C.change(what, function () { if (keys.some(function (k) { return /^frm:/.test(k); })) C.frmBake(ST.view); /* (stage 31, item 90) */ keys.forEach(function (k) { var o = Object.assign({}, E()[k]); fn(o, k); Object.keys(o).forEach(function (f) { if (o[f] == null || o[f] === '' || o[f] === 0 && (f === 'dx' || f === 'dy' || f === 'rot')) delete o[f]; }); if (o.s === 1) delete o.s; if (Object.keys(o).length) E()[k] = o; else delete E()[k]; }); }, { quiet: true, words: true }); } /* (stage 34, item 106: the other words stay) */
  /* (stage 32, item 96: "select group will execute the command as whole") several turned together: each turned, their places too, about the
     group's middle (one alone: about its own) */
  function turnAll(deg) {
    var keys = can('turn'), mv = S().rootsOf(keys.filter(function (k) { return C.partInfo(k).can.move; })), c = null;
    if (mv.length > 1) { var U = null; mv.forEach(function (k) { var b = S().boxOf(k); if (b) U = U ? [Math.min(U[0], b[0]), Math.min(U[1], b[1]), Math.max(U[2], b[2]), Math.max(U[3], b[3])] : b.slice(); }); if (U) c = [(U[0] + U[2]) / 2, (U[1] + U[3]) / 2]; }
    var r = deg * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r);
    setAll(keys, keys.length > 1 ? keys.length + ' items turned' : 'turned', function (o, k) { o.rot = +(((o.rot || 0) + deg) % 360).toFixed(1);
      if (c && mv.indexOf(k) >= 0) { var b = S().boxOf(k), m = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], x = m[0] - c[0], y = m[1] - c[1], u = S().unitOf(k); S().from(k, o); o.dx = +((o.dx || 0) + (c[0] + x * cs - y * sn - m[0]) / u).toFixed(3); o.dy = +((o.dy || 0) + (c[1] + x * sn + y * cs - m[1]) / u).toFixed(3); } });
  }
  function tbAct(a, v) {
    if (a === 'done') { ST.sel = []; ST.more = false; ST.pal = ''; ST.multi = false; render(); return; }
    if (a === 'straight' || a === 'todnap' || a === 'toclo') { var ids = String(v || '').split(',').filter(Boolean); if (a === 'straight') window.UIenc.straight(ids); else window.UIenc.toType(ids, a === 'todnap' ? 'dnap' : 'closure'); ST.sel = ST.sel.filter(function (k) { return C.out().boxes.has(k); }); render(); return; }
    if (a === 'todnap2' || a === 'toodf') { window.UIenc.setType(String(v || '').split(',').filter(Boolean), a === 'toodf' ? 'odf' : 'dnap'); ST.sel = ST.sel.filter(function (k) { return C.out().boxes.has(k); }); render(); return; }
    if (a === 'disc') { window.UIspl.discParts(ST.sel.filter(function (k) { return /^spl:/.test(k); })); return; }
    if (a === 'rmnote') { window.UIenc.delNotes(ST.sel.filter(function (k) { return /^note:/.test(k); }).map(function (k) { return k.slice(5); })); ST.sel = []; render(); return; }
    if (a === 'rmcab') { window.UIenc.removeCab(v); return; }
    if (a === 'del') { window.UIenc.delItems(ST.sel.slice()); return; }
    if (a === 'copy') { window.UIedit.copyStart(ST.sel.slice()); return; } /* (stage 32, item 95) */
    if (a === 'more') { ST.more = !ST.more; ST.pal = ''; renderTb(); return; }
    if (a === 'endat') { var pv = String(v || '').split('|'); if (ST.sel[0]) setEnd(ST.sel[0], pv[0], pv[1]); return; }
    if (a === 'col' || a === 'hl' || a === 'align' || a === 'ends') { ST.pal = ST.pal === a ? '' : a; ST.more = false; renderTb(); return; }
    if (a === 'alg') { ST.pal = ''; ST.more = false; align(v); return; }
    /* (item 85, [E44]) Fit: the drawing (as arranged) scaled onto a grid of sheets; the frames laid again, the legend and CONNECTIONS box at its foot */
    if (a === 'fit') {
      var fv = ST.view, g = /^(\d)x(\d)$/.exec(String(v || '')), nm = fv === 'det' ? 'The detailed drawing' : 'The single line'; ST.more = false;
      C.change('fitted to ' + (g ? g[1] + ' × ' + g[2] + ' sheets' : 'readable sheets'), function () {
        var E = ST.E[fv] = Object.assign({}, ST.E[fv]), set = E['@sheets'] != null, foot = /^(legend|conn)$/; delete E['@pin']; delete E['@sheets'];
        /* ((beta 7.71) sheets were laid over it: where the legend and the CONNECTIONS box then stood was written down with them; back at its foot) */
        if (set) ['legend', 'conn'].forEach(function (k) { if (!E[k]) return; var o = Object.assign({}, E[k]); delete o.dx; delete o.dy; if (Object.keys(o).length) E[k] = o; else delete E[k]; }); Object.keys(E).forEach(function (k) { if (/^frm:/.test(k)) delete E[k]; });
        if (!Object.keys(E).some(function (k) { return k[0] !== '@' && !(E['@fold'] && E['@fold'].v === 2 && foot.test(k)) && E[k] && (E[k].dx || E[k].dy); })) delete E['@fold']; /* ((beta 7.70) its rows laid again for those sheets, unless something was moved by hand) */
        else if (!g && E['@fold'] && E['@fold'].v === 2) { var ar = (C.out(fv).ms || {}).area; if (ar) E['@pin'] = { s: E['@fold'].s, px: ar.x0, py: ar.y1 }; } /* ((beta 7.71) moved by hand: its rows as they are, sheets over all of it) */
        if (g) E['@fit'] = [+g[1], +g[2]]; else delete E['@fit'];
      }, { keep: false, say: nm + ' fitted: ' + (g ? (g[1] * g[2] === 1 ? 'one sheet' : g[1] + ' × ' + g[2] + ' sheets') : 'as few sheets as it takes to read') });
      return;
    }
    /* (item 78) a sheet laid over the drawing at the right of the last one ([E41]: '@sheets' how many, 'frm:<i>' its move in sheet mm) */
    if (a === 'sheet+') {
      var sv = ST.view, ms = C.out(sv).ms; if (!ms) return; ST.more = false;
      var W = ms.fw, right = ms.frames.reduce(function (m, f) { return Math.max(m, f.x); }, -W) + W, top = ms.frames.reduce(function (m, f) { return Math.max(m, f.y); }, -1e9), nx = 0;
      C.change('a sheet added', function () { C.frmBake(sv); /* (stage 31, item 90: the frames as they are, then one more) */ var E = ST.E[sv] = Object.assign({}, ST.E[sv]); nx = Math.max(0, Math.floor(+E['@sheets'] || 0)) + 1; E['@sheets'] = nx; var dx = +(right - nx * W).toFixed(3), dy = +(top > -1e9 ? top : 0).toFixed(3); E['frm:' + nx] = dx || dy ? { dx: dx, dy: dy } : {}; },
        { keep: true, quiet: true }); window.UI.toast('Sheet ' + (nx + 1) + ' laid over the drawing at the right: move its frame over what it prints');
      return;
    }
    if (a === 'multi') { ST.multi = !ST.multi; renderTb(); C.ST.more = false; window.UI.toast(ST.multi ? 'Select more: each tap adds an item or takes it off' : 'One at a time'); return; }
    if (a === 'splice') { var r = C.routeOf(ST.sel[0]); if (r === 'title') openTitle(); else if (r) window.UI.openPanel(r); return; }
    if (a === 'text') { var k0 = ST.sel[0]; if (C.partInfo(k0).kind === 'title') openTitle(); else openText(k0); return; }
    ST.pal = a === 'colpick' || a === 'hlpick' ? '' : ST.pal; ST.more = false;
    if (a === 's-' || a === 's+') setAll(can('size'), a === 's+' ? 'larger' : 'smaller', function (o) { o.s = +Math.max(0.3, Math.min(4, (o.s || 1) * (a === 's+' ? 1.25 : 0.8))).toFixed(3); });
    else if (a === 'rot+' || a === 'rot-') turnAll(a === 'rot+' ? 15 : -15);
    else if (a === 'rot0') setAll(can('turn'), 'turned back', function (o) { delete o.rot; });
    else if (a === 'colpick') setAll(can('color'), 'coloured', function (o, k) { var c = C.COLS.filter(function (x) { return String(x[0]) === String(v); })[0]; if (c && c[0]) o.col = { rgb: c[2], aci: c[0] }; else if (kindF(k).col) o.col = false; else delete o.col; });
    else if (a === 'hlpick') setAll(can('hl'), v === '0' ? 'highlight off' : 'highlighted', function (o, k) { if (v && v !== '0') o.hl = v; else if (kindF(k).hl) o.hl = false; else delete o.hl; }); /* ((stage 37, item 138) off over its kind's: false) */
    else if (a === 'hide') { var hid = ST.sel.every(function (k) { return edOf(k).hide; }); setAll(can('hide'), hid ? 'shown again' : 'hidden', function (o) { if (hid) delete o.hide; else o.hide = true; }); if (!hid) { ST.sel = []; render(); } }
    else if (a === 'front' || a === 'back') setAll(can('order'), a === 'front' ? 'brought to front' : 'sent to back', function (o) { o.z = a; });
    else if (a === 'auto') setAll(ST.sel.slice(), 'back to automatic', function (o) { Object.keys(o).forEach(function (f) { delete o[f]; }); });
  }

  /* ---------- the information line (bottom left, as on the Drawing). (demo 5, the owner: "click - Select ... double click open") one tap
     selects: this line says what it is, in View and in Edit, with Open; a double-click (a double-tap on a phone) or Enter opens it too ---------- */
  function infoOf(key) {
    var i = C.partInfo(key), t = i.enc ? C.ptType(i.enc) : '', bits = [], sh = [];
    if (i.enc && (i.kind === 'sym' || i.kind === 'lbl' || i.kind === 'tag')) {
      if (window.UIbyp && window.UIbyp.isByp(i.enc)) { var nb = window.UIenc.count(i.enc); bits.push(nb + ' patch cord' + (nb === 1 ? '' : 's')); sh.push(nb + ' cord' + (nb === 1 ? '' : 's')); } /* (demo 6, item 25) */
      else if (t === 'closure' || t === 'dnap') { var cn = window.UIenc.count(i.enc), lm = window.UIenc.limit(i.enc); bits.push(C.ptSt(i.enc) === 'existing' ? 'existing' : 'proposed'); if (t === 'dnap') bits.push('dummy NAP'); bits.push(window.UIenc.countTxt(i.enc)); sh.push(cn + '/' + (lm || '?')); }
      else { bits.push(C.encKind(i.enc)); var f = (ST.ctx.plan.fdus || []).filter(function (x) { return x.id === i.enc; })[0]; var fc = f ? window.UIenc.portsN(f) : 0; if (fc) { var used = f.legs.reduce(function (a, l) { return a + l.ports.length; }, 0); bits.push(used + ' of ' + fc + ' ports'); sh.push(used + '/' + fc + ' P'); } }
      if (i.kind !== 'sym') bits.push(i.sub);
    } else if (i.cab && (i.kind === 'cab' || i.kind === 'clbl' || i.kind === 'len')) { bits.push(C.shortCab(i.cab)); if (i.kind !== 'cab') bits.push(i.sub); sh.push((C.cabOf(i.cab) || {}).size ? C.cabOf(i.cab).size + 'C' : ''); }
    else bits.push(i.sub);
    return { i: i, t: t, bits: bits.filter(Boolean), sh: sh.filter(Boolean) };
  }
  var KICO = { sym: 'ce-splice', lbl: 'ce-txtp', tag: 'ce-txtp', cab: 'ce-list', clbl: 'ce-txtp', len: 'ce-txtp', fib: 'ce-one', spl: 'ce-splice', port: 'ce-one', legend: 'ce-list', conn: 'ce-list', title: 'ce-sheet', note: 'ce-txtp', frm: 'ce-sheet' };
  function renderInfo() {
    var el = $('info'); if (!ST.sel.length || (ST.mode === 'edit' && ST.sel.length > 1)) { el.hidden = true; el.innerHTML = ''; return; }
    var key = ST.sel[0], o = infoOf(key), i = o.i, r = C.routeOf(key), e = edOf(key), ph = C.phone(), canOpen = r && r !== 'home', hb = Object.keys(e).length;
    var open = canOpen ? '<button type="button" class="btn sm primary" data-info="open" title="Open: ' + esc(r === 'title' ? 'the title block' : r.indexOf('enc:') === 0 ? 'its splicing' : r.indexOf('fdu:') === 0 ? 'its ports and splicing' : 'the cable') + ' (or double-' + (ph ? 'tap' : 'click') + ' it, or Enter)">Open ›</button>' : '';
    var edit = ST.mode === 'view' ? '<button type="button" class="btn sm ghost ico" data-info="edit" title="Edit on the drawing: move, size, colour" aria-label="Edit on the drawing">' + ico('ce-pen') + (ph ? '' : '<span>Edit</span>') + '</button>' : '';
    var nm0 = i.name, words = ph ? (o.sh.length ? o.sh.join(' · ') : '') : o.bits.join(' · ');
    el.innerHTML = '<span class="ik" aria-hidden="true">' + ico(KICO[i.kind] || 'ce-ptr') + '</span><span class="iw"><b>' + esc(nm0) + '</b>' + (words ? ' <span class="ib2">· ' + esc(words) + '</span>' : '') + (hb ? ' · <b class="hb" title="Changed by hand on the drawing">' + (ph ? '✎' : 'changed by hand') + '</b>' : '') +
      (canOpen ? ' <small class="dbl">· double-' + (ph ? 'tap' : 'click') + ' to open</small>' : '') + '</span>' + open + edit;
    el.setAttribute('data-key', key); el.classList.toggle('ph', ph); el.hidden = false;
  }
  /* ---------- the chip of what was changed by hand, and its list (the Drawing's) ---------- */
  var GRP = [['ends', 'Cable ends'], ['moved', 'Moved'], ['turned', 'Turned'], ['size', 'Resized'], ['style', 'Colour and highlight'], ['text', 'Words changed'], ['fmt', 'Text format'], ['hide', 'Hidden'], ['order', 'Drawn over or under']];
  /* ((stage 37, item 138) Edit text's format: align, wrap, line spacing, font, bold, italic, underline, size, shadow) */
  var hasFmt = function (e) { return ['al', 'wr', 'sp', 'fnt', 'b', 'it', 'u', 'ts', 'sh'].some(function (f) { return e[f] != null && e[f] !== ''; }); };
  function grpOf(e) { return e.at && !(e.dx || e.dy) ? 'ends' : e.dx || e.dy ? 'moved' : e.rot ? 'turned' : e.s ? 'size' : e.col || e.hl ? 'style' : e.text ? 'text' : hasFmt(e) ? 'fmt' : e.hide ? 'hide' : e.z ? 'order' : 'style'; }
  /* (stage 31, item 87) a place the app kept (kp: nothing else moved it, the page put it back where it was after a change) is not the user's.
     ((stage 37, item 138) a format for all like it (E[view]['@fmt'][kind]): a row of its own, its key '@fmt:<kind>') */
  function chgRows() { var rows = []; ['sld', 'det'].forEach(function (v) { Object.keys(ST.E[v] || {}).forEach(function (k) { var e = ST.E[v][k]; if (k[0] !== '@' && e && Object.keys(e).length && !((e.kp || e.pl) && Object.keys(e).every(function (f) { return f === 'dx' || f === 'dy' || f === 'kp' || f === 'pl'; }))) rows.push({ v: v, k: k, e: e, g: grpOf(e) }); });
    var KF = (ST.E[v] || {})['@fmt'] || {}; Object.keys(KF).forEach(function (kd) { if (KF[kd] && Object.keys(KF[kd]).length) rows.push({ v: v, k: '@fmt:' + kd, e: KF[kd], g: 'fmt', kind: kd }); }); }); return rows; }
  function renderChg() {
    var rows = chgRows(), b = $('chgBtn'); if (!rows.length) { b.hidden = true; return; }
    var mv = rows.filter(function (r) { return r.g === 'moved'; }).length; $('chgN').textContent = rows.length; $('chgT').textContent = mv && mv < rows.length ? 'changed by hand · ' + mv + ' moved' : mv ? 'moved by hand' : 'changed by hand'; b.hidden = false;
  }
  function openChanges() {
    var rows = chgRows(), say = function (e) { var w = []; if (e.dx || e.dy) w.push('moved'); if (e.rot) w.push('turned ' + Math.round(e.rot) + '°'); if (e.s) w.push('size ×' + (+e.s).toFixed(2)); if (e.col) w.push('colour'); if (e.hl) w.push('highlight'); if (e.text) w.push('words'); if (hasFmt(e) && window.UIedit && window.UIedit.fmtSay) w.push(fmtWords(e)); if (e.hide) w.push('hidden'); if (e.z) w.push(e.z === 'front' ? 'to front' : 'to back'); if (e.at) w.push('ends: ' + Object.keys(e.at).map(function (id) { return C.partInfo('sym:' + id).name + ' ' + (SDN[e.at[id]] || 'auto'); }).join(', ')); return w.join(' · '); };
    var html = '<div class="dlg" role="dialog" aria-label="Changed by hand"><button class="x" type="button" data-ov="close" aria-label="Close">✕</button><h2>Changed by hand</h2><p class="lead">What you changed on the drawings, as the Drawing lists it. A row: Show selects it; Back to automatic puts it where and as the plan does. The splicing answers are not here: they are in the panel.</p>';
    if (!rows.length) html += '<div class="msg info">Nothing changed by hand yet. Switch to <b>Edit</b>, tap something on the drawing and use the bar.</div>';
    GRP.forEach(function (g) { var R = rows.filter(function (r) { return r.g === g[0]; }); if (!R.length) return; html += '<div class="sec">' + esc(g[1]) + ' <small>' + R.length + '</small></div>';
      R.forEach(function (r) { var i = r.kind ? { name: 'All like it', sub: window.UIedit.kindWords(r.kind) } : C.partInfo(r.k, r.v); html += '<div class="item done" style="cursor:default"><span class="ic"></span><span class="tx"><b>' + esc(i.name) + '</b><small>' + esc(i.sub) + ' · ' + (r.v === 'det' ? 'detailed' : 'single line') + ' · ' + esc(say(r.e)) + '</small></span>' + (r.kind ? '' : '<button type="button" class="btn sm" data-chg="show" data-v="' + r.v + '" data-k="' + esc(r.k) + '">Show</button>') + '<button type="button" class="btn sm" data-chg="auto" data-v="' + r.v + '" data-k="' + esc(r.k) + '">' + (r.e.hide && Object.keys(r.e).length === 1 ? 'Show again' : 'Back to automatic') + '</button></div>'; }); });
    if (rows.length) html += '<div class="btnrow"><button type="button" class="btn" data-chg="all">All back to automatic</button></div>';
    window.UI.overlay(html + '</div>');
  }
  function chgAct(a, v, k) {
    if (a === 'all') { window.UI.closeOverlay(); window.UIdd.ask('Everything changed by hand on both drawings goes where and as the plan puts it. Undo brings it back.', 'All back to automatic', function () { C.change('all back to automatic', function () { ST.E = { sld: {}, det: {} }; }, { keep: false }); }, { title: 'All back to automatic?' }); return; }
    if (a === 'auto') { C.change('back to automatic', function () { if (/^@fmt:/.test(k)) { var KF = ST.E[v]['@fmt'] = Object.assign({}, ST.E[v]['@fmt']); delete KF[k.slice(5)]; if (!Object.keys(KF).length) delete ST.E[v]['@fmt']; } else delete ST.E[v][k]; }); openChanges(); return; } /* ((stage 37, item 138) all like it: its kind's format) */
    if (a === 'show') { window.UI.closeOverlay(); window.UI.setView(v); window.UI.setMode('edit'); ST.sel = [k]; render(); S().showPart(k); S().flash(k); }
  }

  /* (stage 37, item 138) a format in the list's words: as Edit text says it (aligned left, wrap 20 mm, italic, shadow) */
  function fmtWords(e) {
    var o = {}; if (e.al) o.align = e.al; if (+e.wr > 0) o.wrap = +(e.wr * (((C.out().place || {}).s) || 1)).toFixed(1); if (+e.sp > 0 && +e.sp !== 1) o.spacing = +e.sp; if (e.fnt) o.font = e.fnt; if (typeof e.b === 'boolean') o.bold = e.b;
    if (e.it) o.italic = true; if (e.u) o.underline = true; if (+e.ts > 0 && +e.ts !== 1) o.size = +e.ts; if (e.sh) o.sh = e.sh; return window.UIedit.fmtSay(o) || 'format';
  }
  /* ---------- Edit text (a label's words), the title block ---------- */
  function linesOf(key) { var O = C.out(), L = []; O.prims.forEach(function (p) { if (p.part === key && p.k === 'tx') L.push(p); }); L.sort(function (a, b) { return b.p[1] - a.p[1] || a.p[0] - b.p[0]; }); return L.map(function (p) { return p.s; }); }
  function openText(key) {
    if (window.UIedit && window.UIedit.inText(key)) return; /* ((stage 37, item 138) the As-Plan's Edit text: its words and its format) */
    var i = C.partInfo(key), e = edOf(key), L = e.text || linesOf(key);
    window.UI.overlay('<div class="dlg" role="dialog" aria-label="Edit text"><button class="x" type="button" data-ov="close" aria-label="Close">✕</button><h2>Edit text</h2><p class="lead">' + esc(i.name) + ' · ' + esc(i.sub) + '. One line per line. What the splicing says (fibers, ports) still comes from the answers: change those in the panel; words written here print as written.</p><div class="field"><label for="txtA">Its words</label><textarea id="txtA" rows="' + Math.max(3, L.length + 1) + '">' + esc(L.join('\n')) + '</textarea></div><div class="btnrow">' + (e.text ? '<button type="button" class="btn" data-txt="auto">Automatic: the plan\'s words</button>' : '') + '<span style="flex:1"></span><button type="button" class="btn" data-ov="close">Cancel</button><button type="button" class="btn primary" data-txt="ok" data-k="' + esc(key) + '">Save</button></div></div>');
    setTimeout(function () { var t = $('txtA'); if (t) t.focus(); }, 30);
  }
  /* (Beta 7.34, item 70) a part's words typed in place (page/edit.js): L the lines, null back to the plan's own */
  function setWords(key, L) { if (L) setAll([key], 'words edited', function (o) { o.text = L; }); else setAll([key], 'words back to automatic', function (o) { delete o.text; }); }
  function txtAct(a, key) {
    key = key || ST.sel[0];
    if (a === 'auto') { setAll([key], 'words back to automatic', function (o) { delete o.text; }); window.UI.closeOverlay(); return; }
    var L = $('txtA').value.replace(/\r/g, '').split('\n').map(function (s) { return s.toUpperCase(); }); while (L.length > 1 && !L[L.length - 1].trim()) L.pop();
    setAll([key], 'words edited', function (o) { o.text = L; }); window.UI.closeOverlay();
  }
  var TF = [['project', 'Project'], ['planId', 'Plan ID'], ['site', 'Site name'], ['exchange', 'Exchange'], ['dwgNo', 'Dwg. no.'], ['date', 'Issue date'], ['company', 'Company (logo box)']];
  function openTitle() {
    var t = Object.assign({}, ST.model.title), sg = t.sign || [];
    var html = '<div class="dlg" role="dialog" aria-label="Title block"><button class="x" type="button" data-ov="close" aria-label="Close">✕</button><h2>Title block</h2><p class="lead">Its words on every sheet. They are the project\'s (the plan\'s title block): change them here or in Plan style.</p>' +
      TF.map(function (f) { return '<div class="field"><label for="tf_' + f[0] + '">' + f[1] + '</label><input type="' + (f[0] === 'date' ? 'date' : 'text') + '" id="tf_' + f[0] + '" value="' + esc(t[f[0]] || '') + '">' + (f[0] === 'company' ? logoNote() : '') + '</div>'; }).join('') +
      [0, 1, 2].map(function (j) { var s = sg[j] || {}; return '<div class="field"><label>Name and role ' + (j + 1) + '</label><div style="display:flex;gap:6px"><input type="text" id="tn_' + j + '" value="' + esc(s.name || '') + '" style="flex:1"><input type="text" id="tr_' + j + '" value="' + esc(s.role || '') + '" style="flex:1"></div></div>'; }).join('') +
      '<div class="btnrow"><span style="flex:1"></span><button type="button" class="btn" data-ov="close">Cancel</button><button type="button" class="btn primary" data-ttl="ok">Save</button></div></div>';
    window.UI.overlay(html);
    var lg = ST.logo, im = $('tfLogo'); if (lg && im) { im.setAttribute('src', 'data:' + lg.type + ';base64,' + lg.data); im.hidden = false; } /* ((beta 7.59) its picture, set here: never in the dialog's HTML) */
  }
  /* (beta 7.59, the owner: "Same Company logo") what prints in the logo box: the Company logo of Settings (as the plan drawings print it), else this name */
  function logoNote() {
    return '<div id="tfLogoNote" style="display:flex;align-items:center;gap:8px;margin-top:4px;color:var(--muted);font-size:12px"><img id="tfLogo" alt="Company logo" hidden style="height:28px;max-width:110px;object-fit:contain;background:#fff;border:1px solid #ccd;border-radius:3px;padding:1px">' +
      '<span>' + (ST.logo ? 'The Company logo of Settings › Exports and files prints in this box on every sheet (PDF, DXF and the sheets here), in place of this name.' : 'No company logo: this name prints in the box. The Company logo of Settings › Exports and files (the one your plan drawings print) goes here once it is set.') + '</span></div>';
  }
  function ttlSave() {
    var o = {}; TF.forEach(function (f) { o[f[0]] = $('tf_' + f[0]).value.trim(); }); o.sign = [0, 1, 2].map(function (j) { return { name: $('tn_' + j).value.trim(), role: $('tr_' + j).value.trim() }; });
    C.change('title block edited', function () { ST.title = o; }); window.UI.closeOverlay();
  }
  function render() { window.UI.render(); }

  window.UItb = { align: align, setEnd: setEnd, cabEnds: cabEnds, setWords: setWords, linesOf: linesOf, infoOf: infoOf, renderTb: renderTb, tbAct: tbAct, renderInfo: renderInfo, renderChg: renderChg, openChanges: openChanges, chgAct: chgAct, txtAct: txtAct, ttlSave: ttlSave, openTitle: openTitle, openText: openText, chgRows: chgRows };
})();
