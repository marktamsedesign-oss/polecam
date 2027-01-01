/* G-eSAA · Splicing details · the page (part 10: editing everything, Beta 7.34's feedback, stage 28).
   Item 70, the owner: everything on the drawing editable in Edit. A drawing's words edited where they are (a double-click, or a finger's
   double-tap, on a text in Edit); an element's details (its ID, its pole or site name, its size, New or Existing, its words) in one form from its
   page, one Undo step. A record's field goes back to the record where the app takes it (setEnclosure, setFdu, setOdfSize); anything else is
   kept with the splicing (D.rec, A.encSize, D.odf, A.st, the drawing's edits). */
(function () {
  'use strict';
  var C = window.UIcore, ST = C.ST, $ = C.$, esc = C.esc, H = C.H, nm = C.ptName;
  var B = function () { return ST.ctx.B; }, EN = function () { return window.UIenc; };
  var val = function (i) { var e = $(i); return e ? String(e.value || '').trim() : ''; };
  var toast = function (m, k) { window.UI.toast(m, k); };

  /* ---------- a drawing's words, where they are ---------- */
  function linesOf(key, view) {
    var O = C.out(view), L = [], grp = !O.boxes.has(key); O.prims.forEach(function (p) { if ((grp ? p.grp === key : p.part === key) && p.k === 'tx') L.push(p); });
    if (!grp) L.sort(function (a, b) { return b.p[1] - a.p[1] || a.p[0] - b.p[0]; }); return L; /* ([E56] a group's: its pieces' lines in the order they are drawn) */
  }
  var noteOf = function (key) { var id = String(key).slice(5); return (ST.A.texts || []).filter(function (t) { return t.id === id; })[0] || null; };
  var edOf = function (key, view) { return ((ST.E || {})[view || ST.view] || {})[key] || {}; };
  /* what the box shows: a text box of yours its words; the others what is drawn (the words typed for it, else the plan's) */
  function wordsOf(key) {
    if (/^note:/.test(key)) { var t = noteOf(key), e0 = edOf(key); return e0.text ? e0.text.slice() : t ? [String(t.s)] : []; }
    var e = edOf(key); return e.text ? e.text.slice() : linesOf(key).map(function (p) { return p.s; });
  }
  /* (beta 7.57, E22, the owner: "once a label's text is edited, later data changes (FDU size, ports, cable ID) never show in it") the plan's own
     lines now (the engine keeps them on the lines it wrote anew: q.plan { k, L, j }); a label whose words were typed keeps, with them, the plan's
     lines as they were then (E[view][key].was). Not the same now: Edit text says so, its "Use the new value" takes the changed lines (the others
     stay as typed). (A group whose pieces' words were typed: each line's own before them; a line added to a piece's: not the plan's) */
  function planNow(key, view) {
    var L = linesOf(key, view), q = L.filter(function (p) { return p.plan && p.plan.k === key; })[0]; if (q) return q.plan.L.slice();
    return L.filter(function (p) { return !p.plan || p.plan.j >= 0; }).map(function (p) { return String(p.plan ? p.plan.L[p.plan.j] : p.s); });
  }
  function dataChanged(key, view) {
    var e = edOf(key, view); if (/^note:/.test(key) || !Array.isArray(e.text) || !Array.isArray(e.was)) return null;
    var now = planNow(key, view), was = e.was.map(String), T = e.text.map(String), nz = function (x) { return x.join(' ').replace(/\s+/g, ' ').trim(); }; if (nz(now) === nz(was)) return null; /* (the same words, maybe on other lines) */
    var n = Math.max(was.length, now.length, T.length), lines = [], ch = [];
    for (var j = 0; j < n; j++) { var w = was[j], p = now[j]; if (w !== p) { ch.push({ j: j, was: w, now: p }); if (p != null) lines.push(p); } else if (T[j] != null) lines.push(T[j]); }
    return { now: now, lines: lines, ch: ch };
  }
  function canWords(key) { var i = C.partInfo(key); return !!(i.can && i.can.text) && i.kind !== 'title'; }
  /* ---------- (stage 37, item 138) Edit text: the As-Plan's dialog (modules/cmd/txtedit.js) on a label of the drawing. The owner: "can you allow
     text edit same as the asplan ? … includes highlighter and a shadow color shading". Its words, one line per line (a line from a record says so:
     its ID typed anew goes to its record, as Edit details does), its format over it (align, wrap, line spacing, font, bold, italic, underline, size,
     colour, highlight, shadow), for this one or for all like it (E[view]['@fmt'][kind], the engine's partKind); one Undo step, kept with the
     splicing. A double-click (a finger's double-tap) on a text in Edit, or the bar's Edit text, opens it. ---------- */
  var FMT_E = { align: 'al', wrap: 'wr', spacing: 'sp', font: 'fnt', bold: 'b', italic: 'it', underline: 'u', size: 'ts', color: 'col', hl: 'hl', sh: 'sh' };
  var kindOf = function (key) { return C.SP.partKind ? C.SP.partKind(key, C.ptType) : String(key).split(':')[0]; };
  var TYW = { closure: 'closure', site: 'ODF', dnap: 'dummy NAP' };
  /** what "All like it" is, in words: every closure's name, every cable's words */
  function kindWords(kind) {
    var a = String(kind).split(':'), t = TYW[a[1]] || 'element', pc = { n: 'name', r: 'details', c: 'connection lines', u: 'future cable words', pn: 'port notes' }[a[2]] || 'words';
    if (a[0] === 'lbl') return 'every ' + t + '\'s ' + pc; if (a[0] === 'tag') return 'every ' + t + '\'s As-Built tag'; if (a[0] === 'port') return 'every ' + t + '\'s port rows';
    return { clbl: 'every cable\'s words', len: 'every cable\'s length', fib: 'the fibers\' words at every closure', note: 'every text box of yours' }[a[0]] || 'every one like it';
  }
  var colId = function (c) { if (!c || !c.rgb) return 0; var x = C.COLS.filter(function (k) { return k[2] === c.rgb; })[0] || C.COLS.filter(function (k) { return k[0] === c.aci; })[0]; return x ? x[0] : 0; };
  /** its format as drawn now (its kind's, under its own), as the dialog's values; wrap in mm on the sheet */
  function fmtNow(key, view) {
    var E = ST.E[view] || {}, kf = (E['@fmt'] || {})[kindOf(key)] || {}, e = Object.assign({}, kf, E[key] || {}), L = linesOf(key, view), s = (C.out(view).place || {}).s || 1;
    return { align: e.al || '', wrap: +e.wr > 0 ? +(e.wr * s).toFixed(1) : 0, spacing: +e.sp > 0 ? +e.sp : 1, font: e.fnt || '', bold: typeof e.b === 'boolean' ? e.b : L.length > 0 && L.every(function (p) { return !!p.bold; }),
      italic: !!e.it, underline: !!e.u, size: +e.ts > 0 ? +e.ts : 1, color: colId(e.col), hl: e.hl || '', sh: e.sh || '' };
  }
  /** a dialog value as an edit's field (undefined: as the plan) */
  function fmtVal(k, v, s) {
    if (k === 'align') return v || undefined; if (k === 'wrap') return +v > 0 ? +(v / (s || 1)).toFixed(3) : undefined; if (k === 'spacing' || k === 'size') return +v > 0 && +v !== 1 ? +v : undefined;
    if (k === 'font') return v || undefined; if (k === 'bold') return !!v; if (k === 'italic' || k === 'underline') return v ? true : undefined;
    if (k === 'color') { var c = C.COLS.filter(function (x) { return x[0] === +v; })[0]; return c && c[0] ? { rgb: c[2], aci: c[0] } : undefined; }
    return v || undefined; /* (hl, sh: '#RRGGBB') */
  }
  /* (the value an own edit keeps to say "as the plan" over its kind's) */
  var OFF = { al: false, wr: 0, sp: 1, fnt: false, it: false, u: false, ts: 1, col: false, hl: false, sh: false }; /* (false, not '': kept when another change is made to it) */
  /** the lines of its words that come from a record: [{ j, what, f (the ID's field: a new one goes to its record) }] */
  function recLines(key, L) {
    var i = C.partInfo(key), id = i.enc; if (!id || !/^(lbl|tag)$/.test(i.kind) || !B().ptBy[id]) return [];
    var f = EN().recField(id), pole = poleNow(id).split(' / ')[0], id0 = f ? String(f.pre + f.val).toUpperCase() : '', out = [];
    L.forEach(function (s0, j) { var u = String(s0).toUpperCase();
      if (id0 && u.indexOf(id0) >= 0 && !out.some(function (x) { return x.f; })) out.push({ j: j, what: 'its ' + f.what, f: f, at: u.indexOf(id0) });
      else if (pole && u.indexOf(pole.toUpperCase()) >= 0 && !out.some(function (x) { return x.pole; })) out.push({ j: j, what: 'its ' + (C.ptType(id) === 'site' ? 'site' : 'pole'), pole: 1 }); });
    return out;
  }
  /** its ID: the record's (setEnclosure name, setFdu), else kept with the splicing (D.rec): the host's step into ops, the splicing's into post */
  function idChange(id, f, v, ops, post, say) {
    var fdu = f.field === 'poleId', op = !C.appRec(f.rec) ? null : fdu ? (C.canHost('setFdu') ? C.op('fdu', f.rec, v, f.raw) : null) : (C.canHost('setEnclosure') ? C.op('enc', C.encRec(id, f.t), { name: v }, { name: f.raw }) : null), i = op ? ops.push(op) - 1 : -1;
    post.push(function (res) { ST.D.rec = Object.assign({}, ST.D.rec); var o = Object.assign({}, ST.D.rec[f.rec]);
      if (i >= 0 && (fdu ? !!(res[i] && res[i].ok) : C.written(res[i], 'name'))) delete o[f.field]; else o[f.field] = v;
      if (Object.keys(o).length) ST.D.rec[f.rec] = o; else delete ST.D.rec[f.rec]; });
    say.push(f.what + ' ' + f.pre + v);
  }
  /** opens Edit text on a text part (Edit); false: not a text part (the caller opens it as before) */
  function inText(key) {
    if (!key || !canWords(key) || !window.GeTxt) return false;
    var view = ST.view, info = C.partInfo(key), e = edOf(key, view), L = wordsOf(key), RL = recLines(key, L), note = /^note:/.test(key), kind = kindOf(key), v0 = fmtNow(key, view);
    var hadF = Object.keys(FMT_E).some(function (k) { return e[FMT_E[k]] != null && e[FMT_E[k]] !== ''; }), had = !!e.text && !note, b = window.UIstage.boxOf(key), s = (C.out(view).place || {}).s || 1;
    var nth = function (x) { return 'line ' + (x.j + 1) + ' (' + x.what + ')'; }, idL = RL.filter(function (x) { return x.f; })[0], oth = RL.filter(function (x) { return !x.f; });
    var sub = 'As it goes on the ' + (view === 'det' ? 'detailed drawing' : 'single line diagram') + ' (its PDF and DXF), one line per line, its format over it' + (note ? '' : '; ' + (had || hadF ? 'changed by hand: Automatic puts the plan\'s own ' + (had && hadF ? 'words and format' : had ? 'words' : 'format') + ' back' : 'the plan\'s own words now')) + '. ' +
      (idL ? 'Line ' + (idL.j + 1) + ' is ' + idL.what + ', from its record: a new ID typed there goes to its record, as Edit details does. ' : '') +
      (oth.length ? oth.map(nth).join(', ').replace(/^l/, 'L') + (oth.length > 1 ? ' come' : ' comes') + ' from its record too: typed here, ' + (oth.length > 1 ? 'they are' : 'it is') + ' this drawing\'s own words (Edit details changes the record). ' : '') +
      (RL.length ? 'The other lines' : 'Its words') + ' and any other change are this drawing\'s own.';
    var after = function () { if (window.UI && window.UI.render) window.UI.render(); };
    var dc = dataChanged(key, view), q = function (x) { return x == null ? 'none' : '"' + x + '"'; }, plan = note ? null : planNow(key, view); /* (beta 7.57, E22) */
    var mark = dc ? { say: 'The data changed since you edited this label: ' + dc.ch.slice(0, 3).map(function (c) { return 'line ' + (c.j + 1) + ' ' + q(c.was) + ' → ' + q(c.now); }).join('; ') + (dc.ch.length > 3 ? '; and ' + (dc.ch.length - 3) + ' more' : '') + '. Save keeps your words.', btn: 'Use the new value', lines: dc.lines } : null;
    window.GeTxt.open({ doc: document, title: 'Edit text · ' + info.name, sub: sub, lines: L, v: v0, upper: true, units: 'mm', wrapDef: b ? Math.max(5, +(((b[2] - b[0]) * 0.75)).toFixed(1)) : 20, cols: C.COLS,
      scope: kindWords(kind), auto: had || hadF, need: note, ok: 'Save', mark: mark,
      onSave: function (L1, F) { fmtSave(key, view, L, L1, F, RL, s, kind, plan, !!dc); }, onAuto: function () { fmtAuto(key, view); }, after: after });
    return true;
  }
  /** Saved: its words (an ID line's new ID to its record), its format for this one or all like it: one change, one Undo */
  function fmtSave(key, view, L0, L1, F, RL, s, kind, plan, ack) { /* ((beta 7.57, E22) plan: the plan's own lines now, kept with the words typed (was); ack: the data changed since and Save keeps the words typed (the mark not shown again until it changes again)) */
    var note = /^note:/.test(key), ops = [], post = [], say = [], set = F.set || {}, id = C.partInfo(key).enc;
    /* its words (a line typed as it was, but for its letters' case, as it was: the drawing's own capitals are typed as capitals) */
    L1 = L1.map(function (x, j) { return j < L0.length && String(x).toUpperCase() === String(L0[j]).toUpperCase() ? L0[j] : x; });
    var same = L1.join('\n') === L0.join('\n'), text = null;
    if (!same) {
      var idL = RL.filter(function (x) { return x.f; })[0], words = L1.slice();
      if (idL && L1.length === L0.length && L1[idL.j] !== L0[idL.j]) {
        var f = idL.f, o = String(L0[idL.j]).toUpperCase(), A = o.slice(0, idL.at), Z = o.slice(idL.at + String(f.pre + f.val).length), n = String(L1[idL.j]).toUpperCase();
        var nv = n.indexOf(A + f.pre) === 0 && n.length >= A.length + f.pre.length + Z.length && n.slice(n.length - Z.length) === Z ? n.slice(A.length + f.pre.length, n.length - Z.length).trim() : '';
        if (nv && /^\S+$/.test(nv) && nv !== String(f.val).toUpperCase()) { idChange(id, f, nv, ops, post, say); words[idL.j] = L0[idL.j]; if (words.join('\n') === L0.join('\n')) words = null; }
      }
      if (words) text = words;
    }
    if (note && text) { var tid = key.slice(5), t1 = text.join(' ').replace(/\s+/g, ' ').trim(); if (!t1) { toast('A text box needs its words: Delete removes it', 'bad'); return; }
      post.push(function () { ST.A.texts = (ST.A.texts || []).map(function (t) { return t.id === tid ? Object.assign({}, t, { s: t1 }) : t; }); ['sld', 'det'].forEach(function (v) { var E = ST.E[v]; if (E && E[key] && E[key].text) { var o2 = Object.assign({}, E[key]); delete o2.text; if (Object.keys(o2).length) E[key] = o2; else delete E[key]; } }); });
      say.push('"' + t1 + '"'); text = null; }
    else if (text) { post.push(function () { var E = ST.E[view], o2 = Object.assign({}, E[key]); if (text.join('').trim() && !(plan && text.join('\n') === plan.join('\n'))) { o2.text = text; if (plan) o2.was = plan; else delete o2.was; } else { delete o2.text; delete o2.was; } if (Object.keys(o2).length) E[key] = o2; else delete E[key]; }); say.push('its words'); } /* ((beta 7.57, E22) the plan's own words typed (or taken by Use the new value): none kept, the label follows the data again) */
    else if (ack && plan && !note) { post.push(function () { var E = ST.E[view], o2 = Object.assign({}, E[key]); if (o2.text) { o2.was = plan; E[key] = o2; } }); say.push('its words kept'); }
    /* its format: this one (its own edit), or all like it (its kind's; the same fields of each one like it go back to the kind's) */
    var ks = Object.keys(set), kindAll = F.scope === 'kind';
    if (kindAll) { var own = edOf(key, view); Object.keys(FMT_E).forEach(function (k) { var f2 = FMT_E[k]; if (!(k in set) && own[f2] != null && own[f2] !== '') { set[k] = k === 'wrap' ? +own[f2] * s : k === 'color' ? colId(own[f2]) : k === 'bold' ? own[f2] : own[f2]; } }); ks = Object.keys(set); } /* (All like it: this one's own format too) */
    if (ks.length) {
      post.push(function () {
        var E = ST.E[view] = Object.assign({}, ST.E[view]);
        if (kindAll) {
          var KF = E['@fmt'] = Object.assign({}, E['@fmt']), kf = Object.assign({}, KF[kind]);
          ks.forEach(function (k) { var f2 = FMT_E[k], x = fmtVal(k, set[k], s); if (x === undefined || x === false && k !== 'bold') delete kf[f2]; else kf[f2] = x; });
          if (Object.keys(kf).length) KF[kind] = kf; else delete KF[kind]; if (!Object.keys(KF).length) delete E['@fmt'];
          Object.keys(E).forEach(function (k2) { if (k2[0] === '@' || kindOf(k2) !== kind) return; var o3 = Object.assign({}, E[k2]); ks.forEach(function (k) { delete o3[FMT_E[k]]; }); if (Object.keys(o3).length) E[k2] = o3; else delete E[k2]; });
        } else {
          var kf0 = (E['@fmt'] || {})[kind] || {}, o4 = Object.assign({}, E[key]);
          ks.forEach(function (k) { var f2 = FMT_E[k], x = fmtVal(k, set[k], s); if (x === undefined) { if (kf0[f2] != null && kf0[f2] !== '') o4[f2] = OFF[f2]; else delete o4[f2]; } else o4[f2] = x; });
          if (Object.keys(o4).length) E[key] = o4; else delete E[key];
        }
      });
      say.push((kindAll ? kindWords(kind) + ': ' : '') + fmtSay(set));
    }
    if (!post.length) return;
    var nm0 = C.partInfo(key).name;
    C.change(nm0 + ': text edited', function (res) { post.forEach(function (fn) { fn(res || []); }); }, { host: ops.length ? ops : null, quiet: !ops.length, words: true, say: nm0 + ': ' + say.join(', ') + (ops.length ? ' (its ID on its record)' : '') });
  }
  /** the format changed, in words: "italic, shadow, wrap 20 mm" */
  function fmtSay(set) {
    var w = []; Object.keys(set).forEach(function (k) { var v = set[k];
      w.push(k === 'align' ? (v ? { l: 'aligned left', c: 'centred', r: 'aligned right' }[v] : 'alignment as the plan') : k === 'wrap' ? (v > 0 ? 'wrap ' + v + ' mm' : 'no wrap') : k === 'spacing' ? 'line spacing ' + v + '×' : k === 'size' ? 'size ' + v + '×' :
        k === 'font' ? (v ? { narrow: 'Arial Narrow', times: 'Times New Roman', courier: 'Courier New' }[v] : 'font as the drawing') : k === 'color' ? (v ? 'colour' : 'colour as the plan') : k === 'hl' ? (v ? 'highlight' : 'highlight off') : k === 'sh' ? (v ? 'shadow' : 'shadow off') : (v ? '' : 'not ') + k); });
    return w.join(', ');
  }
  /** Automatic: its own words and format back to the plan's (its moves stay; a text box keeps its words) */
  function fmtAuto(key, view) {
    var e = edOf(key, view), F = Object.keys(FMT_E).map(function (k) { return FMT_E[k]; }).concat(/^note:/.test(key) ? [] : ['text', 'was']); /* ((beta 7.57, E22) was: the plan's lines as the words were typed) */
    if (!F.some(function (f) { return f in e; })) return;
    C.change(C.partInfo(key).name + ': text back to automatic', function () { var E = ST.E[view] = Object.assign({}, ST.E[view]), o = Object.assign({}, E[key]); F.forEach(function (f) { delete o[f]; }); if (Object.keys(o).length) E[key] = o; else delete E[key]; }, { quiet: true, words: true });
  }
  /** the open Edit text closed (save: saved); is it open */
  function closeIn(save) { if (window.GeTxt) window.GeTxt.close(document, save ? 'save' : 'no'); }
  var isOpen = function () { return !!(window.GeTxt && window.GeTxt.isOpen(document)); };

  /* ---------- an element's details in one form: a placed one its own form (ptForm: everything is its own); one of the survey: its ID (the record,
     where the app takes it), its pole's ID or its site's name (kept with the splicing), its size, New or Existing, its words on this drawing ---------- */
  var recOf = function (id) { return (ST.P.records || []).filter(function (r) { return r.id === id; })[0] || null; };
  var poleNow = function (id) { var o = (ST.D.rec || {})[id] || {}, r = recOf(id) || {}; return String(o.poleId != null ? o.poleId : r.poleId || ''); };
  function detForm(id) {
    var p = B().ptBy[id]; if (p && p.bypass && window.UIbyp && window.UIbyp.detForm) { window.UIbyp.detForm(id); return; } /* (item 60) its two FDUs */
    if (EN().placed(id)) { EN().ptForm(id); return; }
    if (!p) return; var t = C.ptType(id), f = EN().recField(id), r = recOf(id);
    var site = t === 'site', word = site ? 'The ODF' : t === 'dnap' ? 'The dummy NAP' : 'The closure', pole = poleNow(id), pa = pole.split(' / ');
    var h = '<div class="dlg xform" role="dialog" aria-label="Its details"><button class="x" type="button" data-ov="close" aria-label="Close">✕</button><h2>' + esc(word) + ' · ' + esc(nm(id)) + '</h2>' +
      '<p class="lead"><small>Its ID goes back to its survey record' + (C.canHost('setEnclosure') || C.canHost('setFdu') ? '' : ' when the app takes it') + '; the rest is kept with the splicing (its record is unchanged).</small></p>';
    if (f) h += '<div class="xf"><label for="dfId">' + esc(f.what.charAt(0).toUpperCase() + f.what.slice(1)) + (f.pre ? ' <small>after ' + esc(f.pre) + '</small>' : '') + '</label><input id="dfId" class="mono" value="' + esc(f.val) + '" autocomplete="off"></div>';
    if (r && site) h += '<div class="xf"><label for="dfPole">Site name <small>in bold beside it</small></label><input id="dfPole" value="' + esc(pa[0]) + '" autocomplete="off"></div>';
    else if (r) h += '<div class="xf"><label for="dfPole">' + (r.element === 'Handhole' ? 'Its handhole' : 'Its pole') + '</label><input id="dfPole" class="mono" value="' + esc(pole) + '" autocomplete="off"></div>';
    if (t === 'closure') { var s0 = EN().sizeOf(id) || 0, SZ = EN().CLO_SIZES.concat(s0 && EN().CLO_SIZES.indexOf(s0) < 0 ? [s0] : []).sort(function (a, b) { return a - b; });
      h += '<div class="xf"><label for="dfSize">Size</label><select id="dfSize">' + SZ.map(function (n) { return '<option value="' + n + '"' + (n === s0 ? ' selected' : '') + '>' + n + 'C</option>'; }).join('') + '</select></div>'; }
    if (site) h += '<div class="xf"><label for="dfSize">ODF size</label>' + EN().odfSizeSel('dfSize', odfNow(id)) + '</div>';
    h += '<div class="xf"><label for="dfSt">Record status</label>' + EN().stSel('dfSt', C.ptSt(id) === 'existing' ? 'Existing' : 'New') + '</div>';
    var lk = 'lbl:' + id; if (C.boxK(lk)) { var W0 = wordsOf(lk); h += '<div class="xf"><label for="dfW">Its words on the ' + (ST.view === 'det' ? 'detailed drawing' : 'single line diagram') + ' <small>one line per line; empty: the plan\'s</small></label><textarea id="dfW" rows="' + Math.max(2, W0.length) + '" spellcheck="false">' + esc(W0.join('\n')) + '</textarea></div>'; }
    h += '<div class="btnrow"><span style="flex:1"></span><button type="button" class="btn" data-ov="close">Cancel</button><button type="button" class="btn primary" data-df="save" data-v="' + esc(id) + '">Save</button></div></div>';
    window.UI.overlay(h); setTimeout(function () { var e = $('dfId') || $('dfPole'); if (e) { e.focus(); e.select(); } }, 30);
  }
  function odfNow(id) {
    var p = B().ptBy[id] || {}, rid = p.odf; if (rid && ST.D.odf && rid in ST.D.odf) return +ST.D.odf[rid] || 0; if (!rid && ST.A.size && id in ST.A.size) return +ST.A.size[id] || 0;
    var o = rid ? ((C.recOfApp(rid) || recOf(rid) || {}).boq || {}).odf : ''; return parseInt(String(o || ''), 10) || 0;
  }
  function detSave(id) {
    var p = B().ptBy[id]; if (!p) return; var t = C.ptType(id), f = EN().recField(id), r = recOf(id), ops = [], post = [], say = [];
    /* its ID: the record's (setEnclosure name, setFdu), else kept (D.rec) */
    var v = val('dfId').toUpperCase();
    if (f && $('dfId')) {
      if (!v) { toast('Give it an ID', 'bad'); return; }
      if (v !== f.val.toUpperCase()) idChange(id, f, v, ops, post, say); /* ((stage 37, item 138) as Edit text's ID line) */
    }
    /* its pole's ID, its site's name: kept with the splicing (D.rec) */
    if (r && $('dfPole')) {
      var pv = val('dfPole').toUpperCase(), cur = poleNow(id), code = cur.split(' / ')[1], full = t === 'site' ? pv + (code ? ' / ' + code : '') : pv;
      if (pv && full !== cur) post.push(function () { ST.D.rec = Object.assign({}, ST.D.rec); var o = Object.assign({}, ST.D.rec[id]); if (full === String(r.poleId || '')) delete o.poleId; else o.poleId = full; if (Object.keys(o).length) ST.D.rec[id] = o; else delete ST.D.rec[id]; }), say.push((t === 'site' ? 'site ' : 'on ') + pv);
    }
    /* its size: a closure's (setEnclosure size, else A.encSize), an ODF's (setOdfSize, else D.odf) */
    var sz = +val('dfSize');
    if (t === 'closure' && $('dfSize') && sz && sz !== EN().sizeOf(id)) {
      var rid = C.encRec(id, 'closure'), r0 = C.recOfApp(id), old = r0 ? String(((r0.boq || {}).clo) || '') : '', hop = C.appRec(id) && C.canHost('setEnclosure') ? C.op('enc', rid, { size: sz + 'C' }, { size: old }) : null, j = hop ? ops.push(hop) - 1 : -1;
      post.push(function (res) { ST.A.encSize = Object.assign({}, ST.A.encSize); var held = j >= 0 && !C.overlaid(res[j], 'size') && parseInt(String(((C.recOfApp(id) || {}).boq || {}).clo || ''), 10) === sz; if (held) delete ST.A.encSize[id]; else ST.A.encSize[id] = sz; });
      say.push(sz + 'C');
    }
    if (t === 'site' && $('dfSize') && sz !== odfNow(id)) {
      var od = p.odf, from = od ? parseInt(String(((C.recOfApp(od) || {}).boq || {}).odf || ''), 10) || 0 : 0, oop = od && C.appRec(od) && C.canHost('setOdfSize') && sz !== from ? C.op('odf', od, sz, from) : null; if (oop) ops.push(oop);
      post.push(function () { if (od && C.appRec(od) && C.canHost('setOdfSize')) { if (ST.D.odf && od in ST.D.odf) { ST.D.odf = Object.assign({}, ST.D.odf); delete ST.D.odf[od]; } return; }
        if (od) { ST.D.odf = Object.assign({}, ST.D.odf); ST.D.odf[od] = sz; } else { ST.A.size = Object.assign({}, ST.A.size); ST.A.size[id] = sz; } });
      say.push(sz ? sz + ' ports' : 'size not known yet');
    }
    /* New or Existing (A.st) */
    var st = val('dfSt'); if (st && (C.ptSt(id) === 'existing') !== (st === 'Existing')) { post.push(function () { EN().stMut(id, st); }); say.push(st.toLowerCase()); }
    /* its words on this drawing (the drawing's edits) */
    var lk = 'lbl:' + id, ta = $('dfW');
    if (ta) { var W1 = ta.value.replace(/\r/g, ''), W0 = wordsOf(lk).join('\n'); if (W1 !== W0) { var L = W1.split('\n').map(function (s) { return s.toUpperCase(); }); while (L.length > 1 && !L[L.length - 1].trim()) L.pop(); var vw = ST.view, pw = planNow(lk, vw); /* ((beta 7.57, E22) the plan's lines now, kept with the words typed) */
      post.push(function () { var E = ST.E[vw], o = Object.assign({}, E[lk]); if (L.join('').trim() && L.join('\n') !== pw.join('\n')) { o.text = L; o.was = pw; } else { delete o.text; delete o.was; } if (Object.keys(o).length) E[lk] = o; else delete E[lk];
        Object.keys(E).forEach(function (k2) { if (k2.indexOf(lk + ':') !== 0 || !E[k2] || !E[k2].text) return; var o2 = Object.assign({}, E[k2]); delete o2.text; delete o2.was; if (Object.keys(o2).length) E[k2] = o2; else delete E[k2]; }); }); say.push('its words'); } } /* ([E56] the whole: its pieces' own words go into it) */
    window.UI.closeOverlay();
    if (!post.length) return; /* (stage 31, item 87: saved as it came, nothing to say) */
    C.change(nm(id) + ': details', function (res) { post.forEach(function (fn) { fn(res || []); }); }, { host: ops.length ? ops : null, say: nm(id) + ': ' + say.join(', ') + (ops.length ? ' (its ID and size on its record)' : '') });
  }
  /* the button on an element's page (beside Delete) */
  function detBtn(id, cab) { return '<button type="button" class="btn sm" data-ed="' + (cab ? 'cab' : 'det') + '" data-v="' + esc(id) + '" title="Its details in one form: ID, ' + (cab ? 'size, New or Existing' : 'pole, size, New or Existing, its words') + '">Edit details…</button>'; }
  function act(a, v) {
    if (a === 'det') { detForm(v); return; }
    if (a === 'cab') { if (EN().placed(v, true)) EN().cabForm(v); else window.UI.openPanel('cab:' + v); return; }
    if (a === 'save') { detSave(v); return; }
  }

  window.UIedit = { dataChanged: dataChanged, planNow: planNow, inText: inText, closeIn: closeIn, isOpen: isOpen, wordsOf: wordsOf, canWords: canWords, detForm: detForm, detSave: detSave, detBtn: detBtn, act: act, odfNow: odfNow, fmtNow: fmtNow, kindOf: kindOf, kindWords: kindWords, fmtSay: fmtSay };

  /* ---------- (Beta 7.35, item 69) the command line (modules/cmd/cmdline.js, as on the Drawing and the CEF editor) on the splicing drawing, in
     Edit: a letter typed opens it at the pointer (a phone: the drawing's ⋯ menu, Commands). COPY (CO: a new point, a new ID, where asked; a
     closure or a dummy NAP onto the cable there; a text box), MOVE (M: as a drag), ROTATE (RO: in steps of 90°, about its middle or a base
     point), ERASE (E, DELETE: as Delete), ALIGN (AL: same row, same column, equal spacing), HIDE, SHOW, COLOR, DRAWORDER, RESET, TEXT, UNDO,
     REDO, ZOOM, PAN, DIST, ID. Points are the sheet's millimetres (x right, y up); each command one Undo step. ---------- */
  var CMD = null;
  var stg = function () { return window.UIstage; }, movable = function (k) { return !!(C.out().boxes.has(k) && (C.partInfo(k).can || {}).move); };
  function cmdOn() { var o = $('ovl'); return !!(ST.ctx && ST.mode === 'edit' && (!o || o.hidden) && !ST.place && !isOpen() && !(window.UIctx && window.UIctx.isOpen())); }
  function cmdEdits(what, keys, fn) {
    keys = keys.filter(function (k) { return C.out().boxes.has(k); }); if (!keys.length) return 0;
    var ok = C.change(what, function () { if (keys.some(function (k) { return /^frm:/.test(k); })) C.frmBake(ST.view); /* (stage 31, item 90) */ var E = ST.E[ST.view] = Object.assign({}, ST.E[ST.view]); keys.forEach(function (k) { var o = Object.assign({}, E[k]); fn(o, k);
      Object.keys(o).forEach(function (f) { if (o[f] == null || o[f] === '' || (o[f] === 0 && (f === 'dx' || f === 'dy' || f === 'rot'))) delete o[f]; }); if (o.s === 1) delete o.s; if (Object.keys(o).length) E[k] = o; else delete E[k]; }); }, { quiet: true, words: true });
    return ok ? keys.length : 0;
  }
  var many = function (n, a, b) { return n + ' ' + (n === 1 ? a : b); };
  function cmdAttach() {
    if (CMD || !window.GeCmd || !$('stage')) return;
    CMD = window.GeCmd.attach({
      name: 'splice', bar: $('stage'), ov: $('stage'), phone: function () { return C.phone(); }, on: cmdOn,
      keyOk: function (e, how) { var t = e.target; if (t && (/^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName || '') || t.isContentEditable)) return false; if (t && t.closest && t.closest('.ovl,.ctxm,.ddlist,.poptx,.gecmd-sheet')) return false;
        if (e.key === ' ' && !e._again && stg() && stg().space && !(t && t.closest && t.closest('button, a, select, summary, [role=button], [role=tab]'))) return false; /* (stage 32, Q1: Space + drag pans; Space let go without a drag comes again as e._again) */
        if (how === 'repeat' || (how !== true && (e.key === ' ' || e.key === 'Enter'))) return !(t && t.closest && t.closest('button, a, select, summary, [role=button], [role=tab]')) && !(e.key === 'Enter' && ST.sel.length === 1);
        return true; },
      toWorld: function (x, y) { var m = stg().toMM(x, y); return [m[0], C.H - m[1]]; }, toScreen: function (p) { return stg().scrOf(p); },
      sel: function () { return ST.sel.slice(); }, selSet: function (ids) { ST.sel = (ids || []).slice(); window.UI.renderTb(); stg().drawSel(); window.UI.renderInfo(); },
      has: function (k) { return C.out().boxes.has(k); }, pick: function (p, e) { return e && e.clientX != null ? stg().hitAt(e.clientX, e.clientY) : (stg().hitAllMM(p)[0] || null); },
      all: function () { var L = []; C.out().boxes.forEach(function (e, k) { if (/^(sym|note):/.test(k)) L.push(k); }); return L; },
      outline: function (k) { var b = stg().boxOf(k); return b ? { pts: [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]], closed: true } : null; }, selDraw: true,
      inBox: function (p0, p1, mode) { return stg().inBox(p0, p1, mode); }, /* (stage 32, item 91) "Select objects:" W / C, or a box dragged */
      edit: function () { if (ST.viewOnly) { toast('View only: nothing is changed here', 'bad'); return false; } return true; },
      mark: function () { return ST.undo.length; },
      merge: mergeUndo,
      say: function (t) { toast(t); },
      words: { COPY: 'Copy: a new one (a new ID) at the second point', MOVE: 'Move (as a drag)', ROTATE: 'Rotate: in steps of 90°', ERASE: 'Erase (delete, as Delete)', HIDE: 'Hide: off the sheets, the PDF and the DXF', TEXT: 'Text: a text box of yours, where you click', ID: 'ID point: its place on the sheet (mm)', RESET: 'Back to automatic (as the plan puts it)' },
      ops: {
        copy: function (ids, d) { var r = copyMake(ids, d); return { say: r.say }; }, /* (stage 32, item 95: never on another part; item 96: one Undo) */
        move: function (ids, d) { ids = stg().rootsOf(ids.filter(movable)); /* (item 92: what moves of itself) */ var n = cmdEdits(ids.length > 1 ? ids.length + ' items moved' : 'moved', ids, function (o, k) { var u = stg().unitOf(k); stg().from(k, o); o.dx = +((o.dx || 0) + d[0] / u).toFixed(3); o.dy = +((o.dy || 0) + d[1] / u).toFixed(3); });
          return { say: n ? many(n, 'item', 'items') + ' moved' : 'Nothing selected can be moved' }; },
        rotate: function (ids, a, base) {
          var q = Math.round(a / 90) * 90; if (!(((q % 360) + 360) % 360)) return { say: 'Not turned: ROTATE turns in steps of 90° (type 90, 180 or 270, or click a quarter round)' };
          var r = q * Math.PI / 180, cs = Math.round(Math.cos(r)), sn = Math.round(Math.sin(r)), keys = stg().rootsOf(ids.filter(function (k) { return (C.partInfo(k).can || {}).turn && C.out().boxes.has(k); }));
          if (!base && keys.filter(movable).length > 1) base = midOf(keys.filter(movable)); /* (stage 32, item 96: a group turns as one, about its middle) */
          var n = cmdEdits('turned ' + q + '°', keys, function (o, k) { o.rot = +((((o.rot || 0) + q) % 360 + 360) % 360).toFixed(1);
            if (base && movable(k)) { var b = stg().boxOf(k), c = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], x = c[0] - base[0], y = c[1] - base[1], u = stg().unitOf(k); stg().from(k, o); o.dx = +((o.dx || 0) + (base[0] + x * cs - y * sn - c[0]) / u).toFixed(3); o.dy = +((o.dy || 0) + (base[1] + x * sn + y * cs - c[1]) / u).toFixed(3); } });
          return { say: n ? many(n, 'item', 'items') + ' turned ' + q + '°' + (q !== Math.round(a) ? ' (in steps of 90°)' : '') : 'Nothing selected can be turned' }; },
        erase: function (ids) { var dl = window.UIenc.delOf(ids); if (!(dl.pts.length + dl.cabs.length + dl.notes.length)) return { say: 'Nothing selected can be deleted (Hide leaves a part off the drawing)' }; window.UIenc.delItems(ids); ST.sel = ST.sel.filter(function (k) { return C.out().boxes.has(k); }); return null; },
        hide: function (ids) { var n = cmdEdits('hidden', ids.filter(function (k) { return (C.partInfo(k).can || {}).hide; }), function (o) { o.hide = true; }); ST.sel = []; window.UI.render(); return { say: n ? many(n, 'item', 'items') + ' hidden (SHOW brings them back)' : 'Nothing selected can be hidden' }; },
        show: function (ids) { var E = ST.E[ST.view] || {}, L = (ids || Object.keys(E)).filter(function (k) { return E[k] && E[k].hide; }); if (!L.length) return { say: 'Nothing is hidden' }; cmdEdits('shown again', L, function (o) { delete o.hide; }); return { say: many(L.length, 'item', 'items') + ' shown again' }; },
        color: function (ids, v) { var c = C.COLS.filter(function (x) { return x[0] === +v; })[0]; cmdEdits('coloured', ids.filter(function (k) { return (C.partInfo(k).can || {}).color; }), function (o) { if (c && c[0]) o.col = { rgb: c[2], aci: c[0] }; else delete o.col; }); return null; },
        order: function (ids, v) { cmdEdits(v === 'back' || v === 'backward' ? 'sent to back' : 'brought to front', ids.filter(function (k) { return (C.partInfo(k).can || {}).order; }), function (o) { o.z = v === 'back' || v === 'backward' ? 'back' : 'front'; }); return null; },
        reset: function (ids) { var E = ST.E[ST.view] || {}, L = (ids || Object.keys(E)).filter(function (k) { return k[0] !== '@' && E[k] && Object.keys(E[k]).length; }); if (!L.length) return { say: 'Nothing changed by hand' + (ids ? ' in what is selected' : '') };
          cmdEdits('back to automatic', L, function (o) { Object.keys(o).forEach(function (f) { delete o[f]; }); }); return { say: many(L.length, 'item', 'items') + ' back to automatic' }; },
        text: function (p) { window.UIenc.cvForm('text', { at: p }); return null; },
        undo: function () { if (!ST.undo.length) return { say: 'Nothing to undo' }; C.undo(); return null; }, redo: function () { if (!ST.redo.length) return { say: 'Nothing to redo' }; C.redo(); return null; },
        zoom: function (k, a, b) { if (k === 'e') { stg().fit(); return null; } if (k === 'in' || k === 'out') { stg().zoomAt(k === 'in' ? 1.4 : 1 / 1.4); return null; } if (k === 'f') { stg().zoomAt(+a > 0 ? +a : 1); return null; }
          var P = k === 'w' ? [a, b] : (a || []).map(function (id) { var bx = stg().boxOf(id); return bx ? [[bx[0], bx[1]], [bx[2], bx[3]]] : []; }).reduce(function (x, y) { return x.concat(y); }, []); if (!P.length) return { say: 'Nothing to zoom to' };
          var xs = P.map(function (q) { return q[0]; }), ys = P.map(function (q) { return q[1]; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys), g = Math.max(4, 0.1 * Math.max(x1 - x0, y1 - y0));
          var R = $('stage').getBoundingClientRect(), w = Math.max(x1 - x0 + 2 * g, (y1 - y0 + 2 * g) * R.width / R.height); ST.vb[ST.view] = { x: (x0 + x1) / 2 - w / 2, y: C.H - (y0 + y1) / 2 - w * R.height / R.width / 2, w: w, h: w * R.height / R.width }; stg().applyVB(); stg().drawSel(); return null; },
        pan: function (d) { var v = ST.vb[ST.view]; if (!v) return null; ST.vb[ST.view] = { x: v.x - d[0], y: v.y + d[1], w: v.w, h: v.h }; stg().applyVB(); stg().drawSel(); return null; },
        idSay: function (p) { return 'X = ' + p[0].toFixed(1) + ' mm  Y = ' + p[1].toFixed(1) + ' mm on the sheet (from its bottom left)'; }
      },
      more: [{ name: 'ALIGN', alias: ['AL'], words: 'Align: same row, same column, or equal spacing', group: 'Edit', need: 'edit', sel: true, run: async function (c) {
        var ids = await c.sel(); if (!ids.length) { c.say('Nothing selected'); return; }
        var a = await c.ask({ kind: 'choice', prompt: 'Align [Row/Column/Across/Down] <Row>:', opts: [{ name: 'Row', v: 'h' }, { name: 'Column', v: 'v' }, { name: 'Across', v: 'sx' }, { name: 'Down', v: 'sy' }], enter: true });
        ST.sel = ids.slice(); window.UItb.align(a.opt ? a.opt.v : 'h'); } }]
    });
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('#cmdBtn'); if (!b) return; e.stopPropagation(); if (window.UI.closePop) window.UI.closePop(); if (ST.viewOnly) { toast('View only: nothing is changed here', 'bad'); return; } if (ST.mode !== 'edit') window.UI.setMode('edit'); if (CMD) CMD.list(); }, true);
  cmdAttach();
  /* ---------- (stage 32, item 95, the owner: "for the copy, allow user to drag it away from overlapping other details"; item 96: "select group
     will execute the command as whole") Copy (the bar, the drawing's menu, COPY): what can be copied (an ODF, a closure, a dummy NAP, a bypass,
     a text box), as one group; the copies never on another part. With a mouse they follow the pointer until a click puts them (Esc stops); a
     finger: beside them in free room, selected, to drag. One Undo step. The copies come without fibers (Q4: joined in the panel) ---------- */
  function mergeUndo(mk, what) { if (ST.undo.length > mk + 1) { var f = ST.undo[mk]; ST.undo.splice(mk, ST.undo.length - mk, { s: f.s, what: String(what || f.what).toLowerCase() }); window.UI.render(); } }
  function encOf(k) { var i = C.partInfo(k); return i.enc && /^(sym|lbl|tag)$/.test(i.kind) ? i.enc : null; }
  function copyable(k) { if (/^note:/.test(k)) return true; var id = encOf(k), t = id ? C.ptType(id) : ''; return !!id && (!!(window.UIbyp && window.UIbyp.isByp(id)) || t === 'site' || t === 'closure' || t === 'dnap'); }
  /** a closure's or a dummy NAP's copy goes on a cable (the plan then gives it room between its neighbours) */
  function onCab(k) { var id = encOf(k), t = id ? C.ptType(id) : ''; return (t === 'closure' || t === 'dnap') && !(window.UIbyp && window.UIbyp.isByp(id)); }
  /** what of the selection a copy takes: each part once (an element's words go with it) */
  function copyIds(ids) { var seen = {}, out = []; stg().rootsOf(ids.filter(copyable)).forEach(function (k) { var id = encOf(k), u = id ? 'sym:' + id : k; if (!seen[u] && C.out().boxes.has(u)) { seen[u] = 1; out.push(u); } }); return out; }
  var uni = function (L) { var U = null; L.forEach(function (b) { if (b) U = U ? [Math.min(U[0], b[0]), Math.min(U[1], b[1]), Math.max(U[2], b[2]), Math.max(U[3], b[3])] : b.slice(); }); return U; };
  function midOf(ids) { var U = uni(ids.map(function (k) { return stg().boxOf(k); })); return U ? [(U[0] + U[2]) / 2, (U[1] + U[3]) / 2] : [0, 0]; }
  /** each copied part's room: its box with its words and tags (sheet mm, y up) */
  function roomOf(ids) { return ids.map(function (k) { return { k: k, b: uni(stg().followers([k]).map(function (k2) { return stg().boxOf(k2); })), cab: onCab(k) }; }).filter(function (o) { return o.b; }); }
  /** the nearest point of a cable line on the single line to p (sheet mm, y up) */
  function cabNear(p) { var best = null; C.out().prims.forEach(function (q) { if (!q.pts || q.pts.length < 2 || !/^cab:/.test(q.part || '') || q.k !== 'pl') return;
    for (var j = 0; j + 1 < q.pts.length; j++) { var a = q.pts[j], b = q.pts[j + 1], vx = b[0] - a[0], vy = b[1] - a[1], l = vx * vx + vy * vy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vy) / l)) : 0, x = [a[0] + t * vx, a[1] + t * vy], d = Math.hypot(x[0] - p[0], x[1] - p[1]); if (!best || d < best.d) best = { d: d, p: x }; } });
    return best; }
  /** where the copies go: the move nearest d0 (sheet mm) that puts each copy on no other part (2 mm clear, the ones copied too) and each closure
      or dummy NAP on a cable; null: none within 90 mm */
  function freeD(ids, d0) {
    ids = copyIds(ids); var R = roomOf(ids), O = C.out(), oth = [], g = 2; if (!R.length) return null;
    O.boxes.forEach(function (e, k2) { if (/^(sym|note|lbl|tag|clbl|len|legend|conn|title)(:|$)/.test(k2)) oth.push(e.box); });
    var c1 = R.filter(function (o) { return o.cab; })[0], mid = function (o) { return [(o.b[0] + o.b[2]) / 2, (o.b[1] + o.b[3]) / 2]; };
    var ok = function (d) { return R.every(function (o) { if (o.cab) { var n = cabNear([mid(o)[0] + d[0], mid(o)[1] + d[1]]); return n && n.d < 0.6; }
      var q = [o.b[0] + d[0] - g, o.b[1] + d[1] - g, o.b[2] + d[0] + g, o.b[3] + d[1] + g]; return oth.every(function (b) { return q[2] <= b[0] || q[0] >= b[2] || q[3] <= b[1] || q[1] >= b[3]; }); }); };
    /* (one on a cable: each try put on the cable nearest it, the others moved as much) */
    var snapD = function (d) { if (!c1) return d; var m = mid(c1), n = cabNear([m[0] + d[0], m[1] + d[1]]); return n && n.d < 30 ? [n.p[0] - m[0], n.p[1] - m[1]] : null; };
    var tries = [d0]; for (var r = 3; r <= 90; r += 3) for (var a = 0; a < 24; a++) tries.push([d0[0] + r * Math.cos(a * Math.PI / 12), d0[1] + r * Math.sin(a * Math.PI / 12)]);
    for (var i = 0; i < tries.length; i++) { var d = snapD(tries[i]); if (d && (Math.abs(d[0]) + Math.abs(d[1]) > 0.5) && ok(d)) return d; }
    return null;
  }
  /** the copies made, moved d (sheet mm) from what they copy (put clear of the other parts), one Undo step; selected. { say, made } */
  function copyMake(ids, d) {
    ids = copyIds(ids); if (ST.view !== 'sld') return { say: 'Copy on the single line: the copies show on the detailed drawing too', made: [] };
    if (!ids.length) return { say: 'Nothing selected can be copied (an ODF, a closure, a dummy NAP, a bypass or a text box can)', made: [] };
    var dd = freeD(ids, d) || d, mk = ST.undo.length, why = '', made = [], ctr = ids.map(function (k) { var b = stg().boxOf(k); return b ? [(b[0] + b[2]) / 2 + dd[0], (b[1] + b[3]) / 2 + dd[1]] : null; });
    ids.forEach(function (k, i) { if (!ctr[i]) return; var r = window.UIenc.copyAt(k, ctr[i]); if (r && r.key) made.push(r.key); else if (r && r.why) why = r.why; });
    mergeUndo(mk, made.length > 1 ? made.length + ' copies made' : 'copied');
    if (made.length) { ST.sel = made.filter(function (k) { return C.out().boxes.has(k); }); window.UI.render(); }
    var n = made.length; return { made: made, say: n ? many(n, 'copy', 'copies') + ' made, each with a new ID, not joined (join their fibers in the panel)' + (why ? '; ' + why : '') + ' · Undo takes ' + (n === 1 ? 'it' : 'them') + ' back' : (why || 'Nothing to copy') };
  }
  /** Copy (the bar, the drawing's menu): with a mouse the copies follow the pointer; a finger: beside them, selected, to drag */
  function copyStart(ids) {
    ids = copyIds(ids || ST.sel); if (ST.viewOnly) { toast('View only: nothing is changed here', 'bad'); return; }
    if (ST.view !== 'sld') { toast('Copy on the single line: the copies show on the detailed drawing too', 'bad'); return; }
    if (!ids.length) { toast('Nothing selected can be copied (an ODF, a closure, a dummy NAP, a bypass or a text box can)', 'bad'); return; }
    if (stg().ptype() === 'mouse' && !C.phone()) { stg().carryStart(ids, midOf(ids)); toast('Copy: click where ' + (ids.length > 1 ? 'they go' : 'it goes') + ' (never on another part) · Esc: stop'); return; }
    var R = roomOf(ids), U = uni(R.map(function (o) { return o.b; })), d = freeD(ids, [U[2] - U[0] + 6, 0]);
    if (!d) { toast('No free room near ' + (ids.length > 1 ? 'them' : 'it') + ' for a copy: make room, or use COPY', 'bad'); return; }
    var r = copyMake(ids, d); toast(r.made.length ? r.say.replace(' made,', ' put beside ' + (ids.length > 1 ? 'them' : 'it') + ', selected: drag to place,') : r.say, r.made.length ? '' : 'bad');
  }
  window.UIedit.copyable = copyable; window.UIedit.copyStart = copyStart; window.UIedit.copyMake = copyMake; window.UIedit.freeD = freeD; window.UIedit.copyIds = copyIds; window.UIedit.midOf = midOf; window.UIedit.mergeUndo = mergeUndo;
  window.UIcmd = { wants: function () { return !!(CMD && CMD.wants()); }, tap: function (p, e) { return !!(CMD && CMD.tap(p, e)); }, ctl: function () { return CMD; },
    /* (stage 32, item 91) a box dragged while "Select objects:" waits: its answer (remove: Shift); what the command waits for */
    box: function (ids, remove) { return !!(CMD && CMD.boxSel && CMD.boxSel(ids, !!remove)); }, kind: function () { return CMD ? CMD.state().kind : null; } };
})();
