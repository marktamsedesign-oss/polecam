/* (beta 7.72, ODN sessions 7 and 8) The ODN splicing page (splice.html): what it shows and what a tap does. The project, the work kept and the saving are the app's
   (window.parent.__spliceHost, app.js: init, save, odnSave, deliver, close, nav …), the rules spl.js's, the drawings spldraw.js's. The work: ST.A (meta.splice2.A:
   outputs, closures by hand, what an export locked) and ST.O (meta.odn's rules, LCPs set by hand, lock). Every change is one step: Undo brings it back. Nothing is typed. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, X = window.GeOdnSpl, O = window.GeOdn, SP = window.Splice, PIPE = window.SplicePipe, HOST = null;
  try { HOST = window.parent !== window ? window.parent.__spliceHost : null; } catch (e) { HOST = null; }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }, js = function (o) { return JSON.stringify(o === undefined ? null : o); }, clone = function (o) { return o == null ? o : JSON.parse(js(o)); };
  var ST = { ready: false, view: 'fib', A: {}, O: {}, C: {}, undo: [], redo: [], P: null, B: null, viewOnly: '', stage: 'plan', name: '', zoom: 1, logo: null, D: {}, E: {}, title: {}, set: { tube: 'lowest' } }, BOX = null;

  /* ---- the state and its steps ---- */
  var OK = ['rules', 'lcp', 'lock'], pickO = function (o) { var r = {}; OK.forEach(function (k) { if (o && o[k] && Object.keys(o[k]).length) r[k] = clone(o[k]); }); return r; };
  function meta() { return { odn: Object.assign({}, ST.odn0 || {}, { rules: ST.O.rules, lcp: ST.O.lcp, lock: ST.O.lock }) }; }
  function cidsOf(P) { var m = {}; ((P && P.runs) || []).forEach(function (r) { m[r.fid] = String(r.cid || ''); }); return m; }
  function compute() { ((ST.P && ST.P.runs) || []).forEach(function (r) { if (ST.C[r.fid] != null) r.cid = ST.C[r.fid]; }); ST.R = X.recompute(ST.P, meta(), { A: ST.A, title: ST.title }); ST.B = ST.R.plan; if (ST.logo) ST.R.model.logo = ST.logo; ST.sheets = {}; }
  var snap = function () { return js({ A: ST.A, O: ST.O, C: ST.C }); }; /* (C: the cable IDs, by RUN) */
  /** One step: ch { A, O } (each whole; O merged by key, null takes a key off). say: what changed, in a few words. */
  function change(say, ch, o) {
    if (ST.viewOnly) { toast('View only: ' + ST.viewOnly + '. Nothing is changed here.', 'bad'); return false; }
    var was = snap(); if (ch.A) ST.A = ch.A; if (ch.C) ST.C = Object.assign({}, ST.C, ch.C); if (ch.O) { var n = Object.assign({}, ST.O); Object.keys(ch.O).forEach(function (k) { if (ch.O[k] && Object.keys(ch.O[k]).length) n[k] = ch.O[k]; else delete n[k]; }); ST.O = n; } if (!(o && o.look)) ST.A = Object.assign({}, ST.A, { started: true });
    if (snap() === was) return false; ST.undo.push(was); if (ST.undo.length > 100) ST.undo.shift(); ST.redo = []; after(say); return true;
  }
  function step(from, to, w) { if (!from.length || ST.viewOnly) return; to.push(snap()); var s = JSON.parse(from.pop()); ST.A = s.A; ST.O = s.O; ST.C = s.C || {}; if (BOX) closeBox(); after(w); }
  function undo() { step(ST.undo, ST.redo, 'Undone'); } function redo() { step(ST.redo, ST.undo, 'Done again'); }
  function after(say) { compute(); render(); if (say) toast(say); saveSoon(); }
  var sT = 0, sO = '', sC = {}, busy = Promise.resolve();
  function saveSoon() { clearTimeout(sT); sT = setTimeout(save, 350); }
  /** Saved as it changes: the network's own part first (its LCP numbers and IDs can change on the plan), then the splicing work. */
  function save() {
    clearTimeout(sT); sT = 0; if (!HOST || ST.viewOnly) return busy; var o = js(ST.O), p = null, bad = function (r) { if (r && r.ok === false) toast('Not saved: ' + (r.msg || 'try again'), 'bad'); };
    var C0 = ST.C, W = Object.keys(C0).filter(function (f) { return C0[f] !== (sC[f] || ''); }); sC = clone(C0); if (HOST.setRun) W.forEach(function (f) { busy = busy.then(function () { return HOST.setRun(f, { cid: C0[f] }); }).then(bad, function (e) { bad({ ok: false, msg: e && e.message }); }); });
    if (o !== sO && HOST.odnSave) { sO = o; p = HOST.odnSave({ rules: ST.O.rules || null, lcp: ST.O.lcp || null, lock: ST.O.lock || null }); }
    try { bad(HOST.save({ v: 2, A: clone(ST.A), D: ST.D, E: ST.E, title: ST.title, set: ST.set })); } catch (e) { bad({ ok: false, msg: e.message }); }
    if (p && p.then) busy = p.then(function (r) { bad(r); if (r && r.ok && r.project && js(ST.O) === o) { ST.P = r.project; sC = cidsOf(ST.P); compute(); render(); } }, function (e) { bad({ ok: false, msg: e && e.message }); }); return busy;
  }
  function flush() { if (sT) save(); }

  /* ---- words and small pieces ---- */
  var FC = ['#1f5fd6', '#f28c28', '#159947', '#8b5a2b', '#8a94a0', '#ffffff', '#d92b2b', '#20262d', '#f4d21f', '#8a3ab9', '#f49ac1', '#3fc6d6'], fcol = function (f) { var i = (f - 1) % 12; return '--fc:' + FC[i] + ';--ft:' + ([1, 5, 8, 10, 11].indexOf(i) >= 0 ? '#132033' : '#fff'); };
  var dot = function (f) { return f ? '<span class="fd" style="' + fcol(f) + '" title="F' + f + ' · ' + X.colorName(f) + '">' + f + '</span>' : '<span class="fd none">–</span>'; };
  var many = function (n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }, cn = function (fid) { return (ST.B.cab[fid] || {}).name || ''; };
  var tT = 0; function toast(m, kind) { if (BOX && kind !== 'bad') return; /* (a box open shows the change itself) */ var t = $('toast'); t.textContent = m; t.className = 'toast' + (kind ? ' ' + kind : ''); t.hidden = false; clearTimeout(tT); tT = setTimeout(function () { t.hidden = true; }, kind === 'bad' ? 4600 : 2600); }
  var handN = function () { var n = Object.keys(ST.A.joins || {}).length + Object.keys(ST.O.lcp || {}).length + (ST.O.rules && Object.keys(ST.O.rules).length ? 1 : 0); Object.keys(ST.A.outs || {}).forEach(function (k) { n += Object.keys(ST.A.outs[k]).length; }); return n; };

  /* ---- the Fibers view ---- */
  function render() {
    var B = ST.B, u = $('undoBtn'), r = $('redoBtn'); u.disabled = !ST.undo.length || !!ST.viewOnly; r.disabled = !ST.redo.length || !!ST.viewOnly; $('rulesBtn').disabled = !B.legs.length; $('exportBtn').disabled = !B.legs.length;
    $('projName').textContent = ST.name || (B.title || {}).project || 'Project'; var sb = $('stageBadge'); sb.textContent = ST.stage === 'built' ? 'AS-BUILT' : 'AS-PLAN'; sb.setAttribute('data-stage', ST.stage);
    $('viewOnly').textContent = ST.viewOnly ? 'View only: ' + ST.viewOnly + '.' : ''; $('viewOnly').hidden = !ST.viewOnly; ['cefDown', 'cefNote'].forEach(function (k) { $(k).textContent = ST[k] || ''; $(k).hidden = !ST[k]; });
    document.querySelectorAll('[data-view]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-view') === ST.view)); }); $('fib').hidden = ST.view !== 'fib'; $('draw').hidden = ST.view === 'fib';
    navOwn(B.bad); if (ST.view === 'fib') renderFib(); else renderDraw(); if (BOX) BOX.draw();
  }
  function renderFib() {
    var B = ST.B, H = [], n = B.counts, hn = handN(), at = $('fib').scrollTop; if (!B.cables.length) { $('fib').innerHTML = '<div class="oempty">No feeder yet: put the OLT site, draw the feeder from it in Route, then the sub-feeders with their LCPs and NAPs.</div>'; return; }
    H.push('<div class="osum"><span><b>' + many(n.lcps, 'LCP') + '</b></span><span><b>' + many(n.nap16 + n.nap8, 'NAP') + '</b>' + (n.nap8 ? ' (' + n.nap16 + ' of 1:16, ' + n.nap8 + ' of 1:8)' : '') + '</span><span><b>' + n.lines + '</b> lines</span><span>ODF ports: <b>' + B.odf.need + '</b>' + (B.odf.ports ? ' of ' + B.odf.ports : '') + '</span><span class="ochip' + (hn ? ' hand' : '') + '">' + (hn ? hn + ' changed by hand' : 'By the rules') + '</span>' + (ST.A.locked ? '<span class="ochip lock" title="An export issued these fibers: what is added later takes free ones">Fibers kept as exported</span>' : '') + '</div>');
    var cg = B.cables.filter(function (c) { return c.ug; }); if (B.odf.cef || cg.length) H.push('<p class="ocef">From the CEF plan: ' + esc((B.odf.cef ? [B.odf.name + (B.odf.ports ? ', ' + B.odf.ports + ' ports' : '')] : []).concat(cg.map(function (c) { return 'UG ' + c.ug.cable + (c.ug.len != null ? ', ' + Math.round(c.ug.len) + ' m' : '') + ', to ' + B.name(c.ug.node); })).join(' · ')) + '</p>');
    if (!ST.A.started && !ST.viewOnly && B.lcps.length) H.push('<div class="okeep"><p><b>Filled in by the rules.</b> Look at each LCP below. Tap an output to change where it goes.</p><button type="button" class="btn primary" data-act="keep">Keep these splices</button></div>');
    var bad = B.issues.filter(function (x) { return x.bad; }), info = B.issues.filter(function (x) { return !x.bad; }), row = function (x) { return '<button type="button" class="onote' + (x.bad ? ' bad' : '') + '" data-k="' + x.k + '" data-note="' + B.issues.indexOf(x) + '"><i class="d" aria-hidden="true">' + (x.bad ? '!' : 'i') + '</i><span>' + esc(x.t) + '</span></button>'; };
    if (bad.length) H.push('<div class="onotes" id="oBad" role="alert">' + bad.map(row).join('') + '</div>'); if (info.length) H.push('<details class="oinfo" id="oInfo"' + (ST.infoOn ? ' open' : '') + '><summary>' + many(info.length, 'thing') + ' to know</summary>' + info.map(row).join('') + '</details>');
    H.push(cidHtml()); B.legs.forEach(function (g) { H.push(legHtml(g)); });
    $('fib').innerHTML = H.join(''); $('fib').scrollTop = at; var cd = $('oCids'); if (cd) cd.addEventListener('toggle', function () { ST.cidsOn = cd.open; }); var d = $('oInfo'); if (d) d.addEventListener('toggle', function () { ST.infoOn = d.open; });
  }
  /* (D2) the cables' own IDs: free text; one typed by the template 72D7Y25-00001 is looked at, with the fix one tap away. A leg (L1) is not asked for, the sub-feeder's number tells it; one typed is left */
  function cidHtml() {
    var B = ST.B, K = window.GeCableId, net = 'odn', L = B.cables.filter(function (c) { return !c.ug || c.fid.indexOf('cefug-') < 0; }), n = L.filter(function (c) { return ST.C[c.fid]; }).length; if (!L.length) return '';
    return '<details class="oinfo" id="oCids"' + (ST.cidsOn ? ' open' : '') + '><summary>Cable IDs' + (n ? ' · ' + n + ' of ' + L.length : ' · none typed') + '</summary>' + L.map(function (c) { var v = ST.C[c.fid] || '', r = K && v ? K.check(v, { size: c.cores, net: net, appLeg: !/L\s*\d*$/i.test(v) }) : { L: [] };
      return '<div class="ocid"><label for="cid-' + esc(c.fid) + '">' + esc(c.name.replace(v, '').trim() || c.name) + ' <small>' + c.cores + 'C</small></label><input class="ocidin" id="cid-' + esc(c.fid) + '" data-cid="' + esc(c.fid) + '" value="' + esc(v) + '" maxlength="24" autocomplete="off" autocapitalize="characters" placeholder="' + esc(K ? 'e.g. ' + K.suggest({ size: c.cores, net: net, terr: 7, year: new Date().getFullYear(), no: 1 }) : 'Cable ID') + '"' + (ST.viewOnly ? ' disabled' : '') + '>'
        + (r.L.length ? '<div class="ocidchk">' + r.L.map(function (x) { return '<span>' + esc(x.say) + '</span>'; }).join('') + (r.fix && !ST.viewOnly ? '<button type="button" class="btn sm" data-act="cidfix" data-fid="' + esc(c.fid) + '" data-v="' + esc(r.fix) + '">Use ' + esc(r.fix) + '</button>' : '') + '</div>' : '') + '</div>'; }).join('') + '</details>';
  }
  function setCid(fid, v) { v = String(v || '').trim().toUpperCase().slice(0, 24); if (v === (ST.C[fid] || '')) return; var c = {}; c[fid] = v; change(v ? 'Cable ID ' + v : 'Cable ID taken off', { C: c }, { look: true }); }
  function legHtml(g) {
    var B = ST.B, c = B.cab[g.fid], j = B.joint[g.fid], L = B.U.legFibers, H = '<section class="oleg" data-leg="' + esc(g.fid) + '"><div class="olegh"><h2>' + esc(g.name) + '</h2><small>' + c.cores + 'C · leg ' + g.no + ' · ODF ports ' + (g.f0 + 1) + ' to ' + (g.f0 + L) + '</small></div><div class="ostrip" aria-label="What its fibers feed">';
    for (var f = 1; f <= Math.min(L, 12); f++) { var l = g.lcps.filter(function (x) { return x.f === f; })[0], u = (c.used[f] || []).some(function (x) { return x.out; }); H += '<span class="of' + (l || u ? '' : ' no') + '"><i style="' + fcol(f) + '">' + f + '</i><b>' + esc(l ? l.id || 'LCP' : '') + '</b>' + (l ? '' : u ? 'NAPs' : f > B.U.feed + B.U.perLeg - 1 ? 'spare' : '') + '</span>'; }
    H += '</div>'; if (j) H += '<div class="ojoin" data-joint="' + esc(j.fid) + '"><p><b>' + esc(j.name) + '</b>' + (j.name !== j.at ? ' · ' + esc(j.at) : '') + '<small>' + esc(cn(j.up)) + ' onto ' + esc(g.name) + ': ' + (j.pairs.length ? esc(pairsTxt(j.pairs)) : 'nothing spliced') + (j.hand ? ' · by hand' : '') + '</small></p><button type="button" class="btn sm" data-act="clo" data-fid="' + esc(j.fid) + '">Splice by hand</button></div>';
    H += '<div class="olcps">'; g.lcps.forEach(function (l) { H += lcpHtml(l, g); }); return H + '</div></section>';
  }
  /* the pairs in words: F2-F6 onto F2-F6, F14 onto F2 */
  function pairsTxt(P) { var R = []; P.forEach(function (q) { var z = R[R.length - 1]; if (z && q[0] === z[1] + 1 && q[1] === z[3] + 1) { z[1] = q[0]; z[3] = q[1]; } else R.push([q[0], q[0], q[1], q[1]]); }); var t = function (a, b) { return a === b ? 'F' + a : 'F' + a + '–' + b; }; return R.map(function (z) { return t(z[0], z[1]) + ' onto ' + t(z[2], z[3]); }).join(', '); }
  function lcpHtml(l, g) {
    var B = ST.B, no = ST.viewOnly ? ' disabled' : '', bad = function (n) { return B.issues.some(function (x) { return x.bad && x.lcp === l.key && (n ? x.out === n : x.k === 'nofeed'); }); };
    var up = l.feed.path[0], H = '<div class="olcp" data-lcp="' + esc(l.key) + '"><h3>' + esc(l.name) + ' <small>1:4 at ' + esc(l.at) + (l.hold === 'closure' ? ', in its closure' : l.hold === 'nap' ? ', with its N01' : '') + '</small></h3>';
    H += '<button type="button" class="orow' + (l.hand ? ' hand' : '') + (bad(0) ? ' bad' : '') + '" data-act="feed" data-lcp="' + esc(l.key) + '"' + no + '><span class="n">In</span>' + dot(l.f) + '<span class="tx"><b>Fed on F' + l.f + ' of ' + esc(g.name) + '</b><small>' + (l.feed.ok ? 'ODF port ' + l.feed.port + (l.feed.path.length > 1 ? ' · F' + up.f + ' of ' + esc(cn(up.fid)) : '') : 'No feed: ' + esc(l.feed.why)) + '</small></span><span class="go">›</span></button>';
    [1, 2, 3, 4].forEach(function (n) { var o = l.outs[n], z = o.to ? B.nap[o.to] : null; H += '<button type="button" class="orow' + (o.hand ? ' hand' : '') + (o.cap ? ' cap' : '') + (bad(n) ? ' bad' : '') + '" data-act="out" data-lcp="' + esc(l.key) + '" data-out="' + n + '"' + no + '><span class="n">' + n + '</span>' + dot(o.f) + '<span class="tx"><b>' + (z ? esc(z.id) : 'Capped') + '</b><small>' + (z ? (o.here ? 'its own 1:' + z.size + ', on this pole' : esc(z.at) + ' · 1:' + z.size + (o.path.length ? ' · F' + o.f + ' of ' + esc(o.path.map(function (w) { return cn(w.fid); }).join(', ')) : '')) : 'No NAP on this output') + '</small></span><span class="go">›</span></button>'; });
    if (!ST.viewOnly && (B.A.outs || {})[l.key]) H += '<div class="obtns"><button type="button" class="btn sm" data-act="byrules" data-lcp="' + esc(l.key) + '">Back to the rules</button></div>'; return H + '</div>';
  }

  /* ---- the boxes: an output, a feed, a closure, the rules, the export ---- */
  var ovlAt = 0;
  function openBox(draw) { BOX = { draw: function () { var o = $('ovl'), d = o.querySelector('.dlg'), at = d ? d.scrollTop : 0; o.innerHTML = '<div class="dlg" role="dialog" aria-modal="true">' + '<button class="x" type="button" data-act="close" aria-label="Close">✕</button>' + draw() + '</div>'; d = o.querySelector('.dlg'); d.scrollTop = at; var h = d.querySelector('h2'); if (h) d.setAttribute('aria-label', h.textContent); if (BOX && BOX.after) BOX.after(); } }; $('ovl').hidden = false; ovlAt = Date.now(); BOX.draw(); }
  function closeBox() { BOX = null; $('ovl').hidden = true; $('ovl').innerHTML = ''; }
  var done = '<div class="btnrow"><button type="button" class="btn primary wide" data-act="close">Done</button></div>';
  function dots(L, act, extra) { return '<div class="odots" role="radiogroup">' + L.map(function (q) { return '<button type="button" role="radio" class="odot' + (q.by ? ' lit' : '') + '" aria-checked="' + !!q.now + '" data-act="' + act + '" data-f="' + q.f + '"' + (extra || '') + ' title="F' + q.f + ' · ' + X.colorName(q.f) + (q.by ? ' · ' + esc(q.by) : '') + '">' + dot(q.f) + '<span>' + esc(q.by ? q.by.replace(/’s feed$/, '') : q.now ? 'now' : q.rule ? 'the rule’s' : 'free') + '</span></button>'; }).join('') + '</div>'; }
  function boxOut(key, n) { openBox(function () { var B = ST.B, l = B.lcp[key]; if (!l) return ''; var o = l.outs[n], F = X.outFibers(B, key, n), at = ' data-lcp="' + esc(key) + '" data-out="' + n + '"', iss = B.issues.filter(function (x) { return x.bad && x.lcp === key && x.out === n; });
      return '<h2>' + esc(l.name) + ' · output ' + n + '</h2><p class="lead">Where this output of the 1:4 goes. A NAP another output feeds: the two change places.</p>' + iss.map(function (x) { return '<div class="msg bad">' + esc(x.t) + '</div>'; }).join('') + '<div class="sec">It goes to</div><div role="radiogroup">' +
        X.napChoices(B, key, n).map(function (z) { return '<button type="button" class="opick" role="radio" aria-checked="' + z.now + '" data-act="setout" data-nap="' + esc(z.key) + '"' + at + '><i class="r"></i><span><b>' + esc(z.id) + '</b><small>' + esc(z.at) + ' · 1:' + z.size + (z.by && !z.now ? ' · now on ' + esc(z.by) : '') + (z.ok ? '' : ' · no cable reaches it') + '</small></span></button>'; }).join('') +
        '<button type="button" class="opick" role="radio" aria-checked="' + o.cap + '" data-act="setout" data-nap=""' + at + '><i class="r"></i><span><b>Nothing</b><small>Capped, kept for later</small></span></button></div>' +
        (F.length ? '<div class="sec">On fiber <small>of ' + esc(o.path.map(function (w) { return cn(w.fid); }).join(', ')) + '</small></div>' + dots(F, 'outf', at) : o.here ? '<p class="lead">On its own pole: no fiber of a cable is used.</p>' : '') + (o.to ? goRow('nap:' + o.to) : '') + done; }); }
  function boxFeed(key) { openBox(function () { var B = ST.B, l = B.lcp[key]; if (!l) return ''; return '<h2>' + esc(l.name) + ' · its feed</h2><p class="lead">The fiber of ' + esc(cn(l.fid)) + ' that comes into its 1:4. Its number follows the fiber. One that feeds another LCP: the two change places.</p>' + dots(X.feedFibers(B, key), 'setfeed', ' data-lcp="' + esc(key) + '"') + (l.hand ? '<div class="btnrow"><button type="button" class="btn" data-act="feedauto" data-lcp="' + esc(key) + '">Back to the rules</button></div>' : '') + goRow('lcp:' + key) + done; }); }
  function boxClo(fid) {
    var tube = 0, sel = null, j0 = ST.B.joint[fid]; if (!j0) return; tube = Math.floor((ST.B.base(ST.B.cab[j0.up], ST.B.cab[fid].legs[0]) || 0) / 12);
    openBox(function () { var B = ST.B, j = B.joint[fid]; if (!j) return ''; var u = B.cab[j.up], c = B.cab[fid], T = Math.ceil(u.cores / 12), by = {}, bf = {}; j.pairs.forEach(function (q) { by[q[0]] = q[1]; bf[q[1]] = q[0]; }); var side = function (s, n, off) { var H = ''; for (var i = 1; i <= Math.min(12, n - off); i++) { var f = off + i, p = s === 'a' ? by[f] : bf[f], port = s === 'a' ? (u.up ? 0 : B.portOf(u, f)) : 0, l = s === 'b' ? c.legs[0].lcps.filter(function (x) { return x.f === f; })[0] : null; H += '<button type="button" class="ofb ' + s + '" data-act="fb" data-side="' + s + '" data-f="' + f + '" aria-pressed="' + !!(sel && sel.s === s && sel.f === f) + '"' + (p ? ' data-to="' + p + '"' : '') + '>' + dot(f) + '<small>' + (s === 'a' ? (port ? 'port ' + port : p ? 'spliced' : '') : l ? esc(l.id || 'LCP') : p ? 'spliced' : '') + '</small></button>'; } return H; };
      BOX.pick = function (s, f) { if (ST.viewOnly) return; if (!sel || sel.s === s) { sel = sel && sel.f === f ? null : { s: s, f: f }; BOX.draw(); return; } var a = s === 'a' ? f : sel.f, b = s === 'b' ? f : sel.f, on = by[a] === b; sel = null; if (!change(on ? 'F' + a + ' taken apart from F' + b : 'F' + a + ' onto F' + b, { A: X.setJoin(ST.B, fid, a, b) })) BOX.draw(); };
      BOX.tube = function (t) { tube = t; sel = null; BOX.draw(); };
      return '<h2>' + esc(j.name) + '</h2><p class="lead">' + esc(u.name) + ' (left) onto ' + esc(c.name) + ' (right). Tap a fiber, then the one it is spliced to. The same two again: taken apart.</p>' + (T > 1 ? '<div class="otubes" role="group" aria-label="Fibers of ' + esc(u.name) + '">' + Array.apply(null, { length: T }).map(function (_, i) { return '<button type="button" class="btn sm" data-act="tube" data-t="' + i + '" aria-pressed="' + (i === tube) + '">F' + (i * 12 + 1) + '–' + Math.min(u.cores, i * 12 + 12) + '</button>'; }).join('') + '</div>' : '') +
        '<div class="oclo" id="oclo"><div class="col a">' + side('a', u.cores, tube * 12) + '</div><div class="col b">' + side('b', c.cores, 0) + '</div><svg aria-hidden="true"></svg></div><p class="lead" id="ocloN">' + (j.pairs.length ? esc(pairsTxt(j.pairs)) : 'Nothing spliced') + '.</p><div class="btnrow"><button type="button" class="btn" data-act="spares" data-fid="' + esc(fid) + '">Splice the spares too</button>' + (j.hand ? '<button type="button" class="btn" data-act="joinrules" data-fid="' + esc(fid) + '">Back to the rules</button>' : '') + '</div>' + goRow('clo:' + fid) + done; });
    BOX.after = function () { var W = $('oclo'); if (!W) return; var s = W.querySelector('svg'), r = W.getBoundingClientRect(), at = function (e, x) { var q = e.getBoundingClientRect(); return [(x ? q.left : q.right) - r.left, (q.top + q.bottom) / 2 - r.top]; }, H = ''; s.setAttribute('viewBox', '0 0 ' + r.width + ' ' + r.height);
      W.querySelectorAll('.ofb.a[data-to]').forEach(function (a) { var b = W.querySelector('.ofb.b[data-f="' + a.getAttribute('data-to') + '"]'); if (!b) return; var p = at(a), q = at(b, 1), m = (p[0] + q[0]) / 2; H += '<path d="M' + p[0] + ' ' + p[1] + 'C' + m + ' ' + p[1] + ' ' + m + ' ' + q[1] + ' ' + q[0] + ' ' + q[1] + '" fill="none" stroke="#d71920" stroke-width="2.4"/><circle cx="' + m + '" cy="' + (p[1] + q[1]) / 2 + '" r="4" fill="#d71920"/>'; }); s.innerHTML = H; }; BOX.after();
  }
  /* the rules (D7, D8): this project's, changed by tap; the company's defaults stay in odn.js */
  function rulePut(ch, say) { var R0 = O.RULES, R = Object.assign({}, ST.O.rules || {}, ch); Object.keys(R).forEach(function (k) { if (js(R[k]) === js(R0[k])) delete R[k]; }); change(say || 'Rule changed', { O: { rules: R } }); }
  function boxRules() { openBox(function () { var U = ST.B.U, no = ST.viewOnly ? ' disabled' : '', stp = function (k, v, t, a, b) { return '<span class="ostep"><button type="button" data-act="rstep" data-rk="' + k + '" data-d="-1" aria-label="Less"' + (v <= a ? ' disabled' : no) + '>−</button><b>' + t + '</b><button type="button" data-act="rstep" data-rk="' + k + '" data-d="1" aria-label="More"' + (v >= b ? ' disabled' : no) + '>+</button></span>'; };
      var row = function (t, s, c) { return '<div class="orule"><span class="t"><b>' + t + '</b><small>' + s + '</small></span>' + c + '</div>'; }, fst = function (k, i, v) { return '<span class="ostep"><button type="button" data-act="rfib" data-rk="' + k + '" data-i="' + i + '" data-d="-1" aria-label="The fiber before"' + (v <= 1 ? ' disabled' : no) + '>−</button><b>' + dot(v) + '</b><button type="button" data-act="rfib" data-rk="' + k + '" data-i="' + i + '" data-d="1" aria-label="The next fiber"' + (v >= U.legFibers ? ' disabled' : no) + '>+</button></span>'; }, last = U.feed + U.perLeg - 1;
      return '<h2>Rules of this project</h2><p class="lead">The fibers are given by these. What you changed by hand on an LCP or a closure stays as you set it.</p>' +
        row('The first LCP of a leg', 'fed on F' + U.feed + '; the next ones on the fibers after it', stp('feed', U.feed, 'F' + U.feed, 1, 12 - U.perLeg + 1)) + row('LCPs on a leg', 'F' + U.feed + ' to F' + last + (last < U.legFibers ? '; F' + (last + 1) + ' to F' + U.legFibers + ' are spare' : ''), stp('perLeg', U.perLeg, String(U.perLeg), 1, 12 - U.feed + 1)) +
        row('Output 1, to the N02', 'on this fiber of the leg', fst('outs', 0, U.outs[0])) + row('Output 2, to the N03', 'on this fiber of the leg', fst('outs', 1, U.outs[1])) + row('Output 3, to the N04', 'on this fiber of the leg', fst('outs', 2, U.outs[2])) + row('Output 4', 'the N01’s own splitter, on the LCP’s pole', '') +
        row('Second cable, the N03', 'the first LCP of a leg: on this fiber of its second cable', fst('outs2', 0, U.outs2[0])) + row('Second cable, the N04', 'on this fiber of its second cable', fst('outs2', 1, U.outs2[1])) +
        (ST.viewOnly ? '' : '<div class="btnrow">' + (ST.O.rules && Object.keys(ST.O.rules).length ? '<button type="button" class="btn" data-act="rdef">Back to the company’s rules</button>' : '') + (handN() || ST.A.locked ? '<button type="button" class="btn" data-act="afresh">Give every fiber again by the rules</button>' : '') + '</div>') + done; }); }
  function boxExport() { openBox(function () { var all = sheetsAll(), B = ST.B, lg = SP.logoIn ? SP.logoIn(all) : null, it = function (k, ic, t, s) { return '<button type="button" class="item" data-ex="' + k + '"><span class="ic">' + ic + '</span><span class="tx"><b>' + t + '</b><small>' + s + '</small></span><span class="go">⤓</span></button>'; };
      return '<h2>Export</h2><p class="lead">' + many(all.length, 'A3 sheet') + ' (single line, detailed)</p>' + (B.bad ? '<div class="msg info">Still to fix: ' + B.bad + '. It prints as it is now.</div>' : '<div class="msg ok">Every NAP has its light.</div>') + '<p class="lead">An export keeps these fibers: what is added later takes free ones.</p>' + it('pdf', 'PDF', 'PDF', 'A3 landscape, one page per sheet') + it('dxf', 'DXF', 'DXF (AutoCAD 2000)', lg ? 'A ZIP: the DXF and ' + SP.logoName(lg) + ', its logo' : 'The sheets side by side, 1 unit = 1 mm') + it('zip', 'ZIP', 'Both, in one ZIP', 'PDF and DXF') + '<div class="sec">FTP <small>fiber termination plan</small></div>' + it('ftp', 'CSV', 'FTP as CSV', 'A row per ODF port: its fiber, cable and LCP') + it('ftppdf', 'FTP', 'FTP as PDF', 'The same rows as A3 table sheets'); }); }

  /* ---- the drawings, as they print ---- */
  function sheetsOf(v) { if (!ST.sheets[v]) ST.sheets[v] = SP.build(ST.R.model, [v === 'sld' ? 'sld' : v === 'ftp' ? 'ftp' : 'detailed']).sheets; return ST.sheets[v]; }
  function sheetsAll() { if (!ST.sheets.all) ST.sheets.all = SP.build(ST.R.model, ['sld', 'detailed']).sheets; return ST.sheets.all; }
  function renderDraw() { var L = sheetsOf(ST.view), box = $('sheets'), t = box.scrollTop / (box.scrollHeight || 1), l = box.scrollLeft / (box.scrollWidth || 1); box.innerHTML = L.map(function (sh, i) { return '<div class="osl">' + esc(sh.label || 'Sheet ' + (i + 1)) + '</div><div class="osh" data-sheet="' + i + '">' + SP.toSVG(sh) + '</div>'; }).join('') || '<div class="oempty">Nothing to draw yet.</div>'; if (SP.logoInto) box.querySelectorAll('.osh').forEach(function (e, i) { try { SP.logoInto(e, L[i]); } catch (x) { /* its name prints */ } }); zoomTo(ST.zoom); box.scrollTop = t * box.scrollHeight; box.scrollLeft = l * box.scrollWidth; if (ST.sel) pick(ST.sel.ref, ST.sel.i); }
  function zoomTo(z, at) { var box = $('sheets'), W = Math.max(200, box.clientWidth - 28), was = ST.zoom, x = at ? at[0] : box.clientWidth / 2, y = at ? at[1] : box.clientHeight / 2, fx = (box.scrollLeft + x) / was, fy = (box.scrollTop + y) / was; ST.zoom = Math.max(0.5, Math.min(8, z)); box.querySelectorAll('.osh,.osl').forEach(function (e) { e.style.width = Math.round(W * ST.zoom) + 'px'; }); box.scrollLeft = fx * ST.zoom - x; box.scrollTop = fy * ST.zoom - y; }
  function bindZoom() { var box = $('sheets'), P = {}, d0 = 0, z0 = 1; $('zIn').onclick = function () { zoomTo(ST.zoom * 1.5); }; $('zOut').onclick = function () { zoomTo(ST.zoom / 1.5); }; $('zFit').onclick = function () { zoomTo(1); };
    box.addEventListener('wheel', function (e) { if (!e.ctrlKey && !e.metaKey) return; e.preventDefault(); var r = box.getBoundingClientRect(); zoomTo(ST.zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15), [e.clientX - r.left, e.clientY - r.top]); }, { passive: false });
    var two = function (e) { var a = e.touches[0], b = e.touches[1], r = box.getBoundingClientRect(); return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), m: [(a.clientX + b.clientX) / 2 - r.left, (a.clientY + b.clientY) / 2 - r.top] }; };
    box.addEventListener('touchstart', function (e) { if (e.touches.length === 2) { P = two(e); d0 = P.d; z0 = ST.zoom; } }, { passive: true }); box.addEventListener('touchmove', function (e) { if (e.touches.length !== 2 || !d0) return; e.preventDefault(); var q = two(e); zoomTo(z0 * q.d / d0, q.m); }, { passive: false }); box.addEventListener('touchend', function () { d0 = 0; }, { passive: true });
    box.addEventListener('dblclick', function (e) { var r = box.getBoundingClientRect(); zoomTo(ST.zoom > 1.6 ? 1 : 3, [e.clientX - r.left, e.clientY - r.top]); }); window.addEventListener('resize', function () { if (ST.ready && ST.view !== 'fib') zoomTo(ST.zoom); if (BOX && BOX.after) BOX.after(); }); }

  /* ---- the export: the engine's own PDF and DXF writers, saved and shared by the app; it keeps the fibers as they are now ---- */
  function lockNow() { if (ST.viewOnly || !ST.B.legs.length) return; var L = X.lock(ST.B); change('', { A: Object.assign({}, L.A, { started: true }), O: { lock: L.odn } }, { look: true }); flush(); }
  function exportAs(k) {
    closeBox(); lockNow(); var all = sheetsAll(), t = ST.R.model.title || {}, base = String(t.dwgNo || 'SPL').replace(/[^A-Za-z0-9_-]+/g, '_') + '_' + (ST.stage === 'built' ? 'AS-BUILT' : 'AS-PLAN') + '_splicing_details', ftp = base.replace(/_splicing_details$/, '') + '_FTP', mt = { title: (t.site || 'Splicing details') + ' · splicing details' }, job;
    try {
      if (k === 'pdf') job = [base + '.pdf', SP.toPDF(all, mt), 'pdf']; else if (k === 'dxf') { var df = SP.dxfFiles(all, base); job = df.length > 1 ? [base + '.zip', SP.zip(df), 'zip'] : [base + '.dxf', df[0].data, 'dxf']; }
      else if (k === 'ftp') job = [ftp + '.csv', PIPE.ftpCsv(ST.R.ftp), 'csv']; else if (k === 'ftppdf') job = [ftp + '.pdf', SP.toPDF(sheetsOf('ftp'), { title: (t.site || 'Splicing details') + ' · fiber termination plan' }), 'pdf'];
      else job = [base + '.zip', SP.zip([{ name: base + '.pdf', data: SP.toPDF(all, mt) }].concat(SP.dxfFiles(all, base))), 'zip'];
    } catch (e) { toast('The export did not work here: ' + e.message, 'bad'); return; }
    if (!HOST || !HOST.deliver) { toast('The app is not there: close this page and open it again from the Drawing.', 'bad'); return; }
    Promise.resolve(HOST.deliver(job[0], job[1], job[2])).then(function () { ST.lastExport = { name: job[0], bytes: job[1].length || job[1].byteLength || 0, kind: job[2] }; toast('Exported: ' + job[0]); }, function (e) { toast('Not saved: ' + ((e && e.message) || 'try again'), 'bad'); });
  }

  /* ---- (beta 7.73, the owner: "on ODN splicing, i cannot rightclick and go to map or drawing of that selected NAP or closure") A NAP, an LCP, a closure, a cable, the OLT: tapped on
     the drawings it is picked, with its buttons under it; a right-click (a long press on a phone) on it, on the drawings or in Fibers, opens its menu: its splicing, the app's map,
     the Drawing, its record. The app keeps where this page was: its "‹ Back to splicing" brings it back there. ---- */
  /** What a part is: { ref, name, sub, rec: its record on the plan, open(): its splicing }, or null. */
  function what(ref) {
    var B = ST.B, m = /^(nap|lcp|clo|pt|cab):(.+)$/.exec(String(ref || '')); if (!B || !m) return null; var k = m[1], v = m[2], z = k === 'nap' ? B.nap[v] : null, l = k === 'lcp' ? B.lcp[v] : null, j = k === 'clo' ? B.joint[v] : null, c = k === 'cab' ? B.cab[v] : null, r = k === 'pt' ? B.by[v] : null;
    if (z) { var q = z.from[0]; return { ref: ref, name: z.id, sub: 'NAP 1:' + z.size + (z.at !== z.id ? ' · ' + z.at : ''), rec: z.rec, open: q ? function () { toFib('data-lcp', q.lcp); boxOut(q.lcp, q.out); } : z.lcp && B.lcp[z.lcp] ? function () { toFib('data-lcp', z.lcp); } : null }; }
    if (l) return { ref: ref, name: 'LCP ' + (l.id || ''), sub: '1:4' + (l.at ? ' · ' + l.at : ''), rec: l.rec, open: function () { toFib('data-lcp', l.key); } };
    if (j) return { ref: ref, name: j.name, sub: 'Closure' + (j.name !== j.at ? ' · ' + j.at : ''), rec: j.node, open: function () { toFib('data-joint', j.fid); boxClo(j.fid); } };
    if (c) return { ref: ref, name: c.name, sub: 'Cable · ' + c.cores + 'C', rec: c.ids.filter(function (id) { return (B.by[id] || {}).element !== 'Site'; })[0] || c.ids[0], first: true, open: c.leg ? function () { toFib('data-leg', c.fid); } : null };
    if (r) { var olt = v === B.olt.id, n = olt ? B.olt.name : B.odf.rec === v ? B.odf.name : B.name(v); return { ref: ref, name: n, sub: olt ? 'OLT site' : B.odf.rec === v ? 'ODF' : 'Closure' + (n !== B.nm(v) ? ' · ' + B.nm(v) : ''), rec: v, open: null }; }
    return null;
  }
  function toFib(a, v) { if (ST.view !== 'fib') { ST.view = 'fib'; render(); } flash(q(a, v)); }
  var GOES = [['map', 'Show on the map', 'showOnMap', 'Map'], ['drw', 'Open in the Drawing', 'showOnDrawing', 'Drawing'], ['rec', 'Open its record', 'openRec', 'Record']];
  function goesOf(w) { return GOES.filter(function (g) { return HOST && typeof HOST[g[2]] === 'function'; }).map(function (g) { return { a: g[0], t: g[1], s: g[3], sub: w.first ? 'Its first pole' : '' }; }); }
  function go(a, w) {
    var g = GOES.filter(function (x) { return x[0] === a; })[0]; if (!g || !w || !HOST || !HOST[g[2]]) return; closeBox(); flush(); var no = function () { toast(w.name + ' could not be opened there. Try again.', 'bad'); };
    busy.then(function () { return HOST[g[2]](w.rec, placeOf()); }).then(function (ok) { if (!ok) no(); }, no);
  }
  /** Where this page is now (kept by the app while the map or the Drawing is looked at), and back there. */
  function placeOf() { var s = $('sheets'), f = $('fib'); return { v: 'odn1', view: ST.view, zoom: ST.zoom, x: s.scrollLeft, y: s.scrollTop, fib: f.scrollTop, sel: ST.sel ? ST.sel.ref : '', at: ST.sel ? ST.sel.i : 0 }; }
  function placeBack(p) { if (!p || p.v !== 'odn1' || ['fib', 'sld', 'det'].indexOf(p.view) < 0) return false; ST.view = p.view; ST.zoom = Math.max(0.5, Math.min(8, +p.zoom || 1)); render(); $('fib').scrollTop = +p.fib || 0; if (p.view !== 'fib') { $('sheets').scrollLeft = +p.x || 0; $('sheets').scrollTop = +p.y || 0; if (p.sel && what(p.sel)) pick(p.sel, +p.at || 0); } return true; }
  /** What is at a point of the page: on a sheet, the smallest part round it, else the nearest cable within a finger; in Fibers, the row's own. { ref, i: its sheet } */
  function refAt(x, y, el) {
    var e = el || document.elementFromPoint(x, y), sh = e && e.closest ? e.closest('.osh') : null;
    if (sh) { var i = +sh.getAttribute('data-sheet'), S = sheetsOf(ST.view)[i], r = sh.getBoundingClientRect(), k = SP.SHEET.W / r.width, px = (x - r.left) * k, py = SP.SHEET.H - (y - r.top) * k, best = null, near = null, tol = Math.max(1.4, 9 * k); if (!S) return null;
      S.prims.forEach(function (p) { if (!p.ref || !/^(nap|lcp|clo|pt|cab):/.test(p.ref)) return; var b = SP.primBox([p]), shut = p.k === 'fl' || p.k === 'tx' || p.k === 'ci' || p.close, c = p.ref.indexOf('cab:') === 0;
        if (shut && px >= b[0] - 0.4 && px <= b[2] + 0.4 && py >= b[1] - 0.4 && py <= b[3] + 0.4) { var a = Math.max(0.01, (b[2] - b[0]) * (b[3] - b[1])); if (!best || a < best.a) best = { a: a, ref: p.ref }; }
        else if (c && p.k === 'pl' && !p.close) for (var n = 1; n < p.pts.length; n++) { var d = segD(px, py, p.pts[n - 1], p.pts[n]); if (d <= tol && (!near || d < near.d)) near = { d: d, ref: p.ref }; } });
      var hit = best || near; return hit ? { ref: hit.ref, i: i } : null; }
    var row = e && e.closest ? e.closest('[data-out],.olcp,.ojoin,.oleg') : null; if (!row || ST.view !== 'fib') return null; var out = +row.getAttribute('data-out'), lk = row.getAttribute('data-lcp'), l = lk ? ST.B.lcp[lk] : null;
    return { ref: l && out && l.outs[out].to ? 'nap:' + l.outs[out].to : l ? 'lcp:' + lk : row.hasAttribute('data-joint') ? 'clo:' + row.getAttribute('data-joint') : 'cab:' + row.getAttribute('data-leg') };
  }
  function segD(x, y, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L)) : 0; return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); }
  /** Picked on a sheet: ringed, its buttons at the foot of the drawing. */
  function pick(ref, i) {
    var w = ref ? what(ref) : null, bar = $('oPick'); document.querySelectorAll('.oring').forEach(function (e) { e.remove(); }); ST.sel = w ? { ref: ref, i: i } : null; bar.hidden = !w; if (!w) { bar.innerHTML = ''; return; }
    var S = sheetsOf(ST.view)[i], sh = document.querySelector('.osh[data-sheet="' + i + '"]'); if (S && sh) { var P = S.prims.filter(function (p) { return p.ref === ref; }), C = P.filter(function (p) { return p.k === 'fl' || p.close; }), big = (C.length ? C : P).map(function (p) { return SP.primBox([p]); }).sort(function (a, b) { return (b[2] - b[0]) * (b[3] - b[1]) - (a[2] - a[0]) * (a[3] - a[1]); })[0];
      if (big) { var d = document.createElement('div'); d.className = 'oring'; d.style.cssText = 'left:' + (big[0] - 1) / SP.SHEET.W * 100 + '%;top:' + (SP.SHEET.H - big[3] - 1) / SP.SHEET.H * 100 + '%;width:' + (big[2] - big[0] + 2) / SP.SHEET.W * 100 + '%;height:' + (big[3] - big[1] + 2) / SP.SHEET.H * 100 + '%'; sh.appendChild(d); } }
    bar.innerHTML = '<span class="t"><b>' + esc(w.name) + '</b><small>' + esc(w.sub) + '</small></span>' + (w.open ? '<button type="button" class="btn sm" data-act="go" data-go="open">Splicing</button>' : '') + goesOf(w).map(function (g) { return '<button type="button" class="btn sm" data-act="go" data-go="' + g.a + '" title="' + esc(g.t) + '">' + g.s + '</button>'; }).join('') + '<button type="button" class="btn sm" data-act="unpick" aria-label="Close">✕</button>';
  }
  /* the same three ways in a box: the NAP an output goes to, the LCP of a feed, the closure */
  function goRow(ref) { var w = what(ref), G = w ? goesOf(w) : []; return G.length ? '<div class="sec">' + esc(w.name) + '</div><div class="btnrow ogo">' + G.map(function (g) { return '<button type="button" class="btn sm" data-act="go" data-go="' + g.a + '" data-ref="' + esc(ref) + '">' + esc(g.t) + '</button>'; }).join('') + '</div>' : ''; }
  /* the menu */
  var CM = null;
  function menuAt(x, y, ref) {
    menuOff(); var w = what(ref); if (!w) return false; var L = (w.open ? [{ a: 'open', t: 'Its splicing', sub: '' }] : []).concat(goesOf(w)), m = document.createElement('div'); m.id = 'ctxm'; m.className = 'ctxm'; m.setAttribute('role', 'menu'); m.setAttribute('aria-label', w.name + ': menu');
    m.innerHTML = '<div class="cmh">' + esc(w.name) + '<small>' + esc(w.sub) + '</small></div>' + L.map(function (g) { return '<button type="button" role="menuitem" class="cmi" data-act="go" data-go="' + g.a + '" data-ref="' + esc(ref) + '"><span class="cmt">' + esc(g.t) + '</span>' + (g.sub ? '<small>' + esc(g.sub) + '</small>' : '') + '</button>'; }).join('');
    document.body.appendChild(m); CM = { el: m, back: document.activeElement, at: Date.now() }; m.style.left = Math.max(8, Math.min(window.innerWidth - m.offsetWidth - 8, x)) + 'px'; m.style.top = Math.max(8, Math.min(window.innerHeight - m.offsetHeight - 8, y)) + 'px'; var b = m.querySelector('.cmi'); if (b) b.focus({ preventScroll: true }); return true;
  }
  function menuOff() { if (!CM) return false; var o = CM; CM = null; o.el.remove(); return true; }
  function menuKey(e) { var B = [].slice.call(CM.el.querySelectorAll('.cmi')), i = B.indexOf(document.activeElement), k = e.key; if (k === 'Escape' || k === 'Tab') { var b = CM.back; menuOff(); if (b && b.focus) b.focus({ preventScroll: true }); } else if (k === 'ArrowDown') B[(i + 1) % B.length].focus(); else if (k === 'ArrowUp') B[(i + B.length - 1) % B.length].focus(); else return; e.preventDefault(); e.stopPropagation(); }
  function bindMenu() {
    var lp = null, off = function () { if (lp) clearTimeout(lp.t); lp = null; }, open = function (x, y, el) { var h = refAt(x, y, el); if (!h || !menuAt(x, y, h.ref)) return false; if (h.i != null) pick(h.ref, h.i); return true; };
    document.addEventListener('contextmenu', function (e) { if (BOX || (e.target.closest && e.target.closest('input,.ctxm'))) return; if (CM && Date.now() - CM.at < 900) { e.preventDefault(); return; } if (open(e.clientX, e.clientY, e.target)) e.preventDefault(); });
    /* (a finger, still for 550 ms: iPhones send no right-click of their own) */
    document.addEventListener('touchstart', function (e) { off(); if (BOX || e.touches.length !== 1 || !(e.target.closest && e.target.closest('.osh,.olcp,.ojoin,.oleg')) || e.target.closest('input')) return; var t = e.touches[0]; lp = { x: t.clientX, y: t.clientY, el: e.target }; lp.t = setTimeout(function () { var p = lp; lp = null; if (p && open(p.x, p.y, p.el)) held = Date.now(); }, 550); }, { passive: true });
    document.addEventListener('touchmove', function (e) { var t = e.touches[0]; if (lp && (e.touches.length > 1 || Math.hypot(t.clientX - lp.x, t.clientY - lp.y) > 10)) off(); }, { passive: true }); ['touchend', 'touchcancel'].forEach(function (n) { document.addEventListener(n, function (e) { off(); if (held && Date.now() - held < 1500) { if (n === 'touchend' && e.cancelable) e.preventDefault(); } held = 0; }); });
    document.addEventListener('pointerdown', function (e) { if (CM && !(e.target.closest && e.target.closest('.ctxm'))) menuOff(); }, true); $('sheets').addEventListener('scroll', function () { menuOff(); }, { passive: true }); $('fib').addEventListener('scroll', function () { menuOff(); }, { passive: true });
    $('sheets').addEventListener('click', function (e) { if (CM) return; var h = refAt(e.clientX, e.clientY, e.target); pick(h && h.ref, h && h.i); });
  }
  var held = 0;

  /* ---- the header (as the splicing page of CORE and ACCESS has it): the way back, the task's plans ---- */
  var NAV = null, OWN = null;
  function drawNav(n) { if (!n) return; NAV = n; var d = $('doneBtn'), l = String((n.from || {}).label || 'Back'), T = $('planTabs'), say = l === 'Back' ? 'Back' : 'Back to ' + (/^(cef|drawing|map|editor)$/.test(n.from.k) ? 'the ' : '') + l; d.querySelector('.lbl').textContent = l; d.setAttribute('aria-label', say); d.title = say + ' (your work is kept)'; T.hidden = !n.tabs; document.querySelector('.hdr').classList.toggle('nav', !!n.tabs); if (!n.tabs) return;
    T.innerHTML = n.tabs.map(function (t) { var o = t.t === n.cur && OWN ? OWN : t, w = t.label + (o.say ? ': ' + o.say : ''); return '<button type="button" role="tab" data-ptab="' + esc(t.t) + '" aria-selected="' + (t.t === n.cur) + '" aria-label="' + esc(w) + '" title="' + esc(w) + '"><span>' + esc(t.label) + '</span>' + (t.t === 'plan' ? '' : '<i class="pdot' + (o.st ? ' ' + o.st : '') + '"></i>') + '</button>'; }).join(''); }
  function navOwn(n) { var o = !ST.A.started ? { st: 'miss', say: 'not made yet' } : n ? { st: 'miss', say: n + ' to fix' } : { st: 'ok', say: 'ready' }, was = OWN; OWN = o; if (NAV && (!was || js(was) !== js(o))) drawNav(NAV); }
  function goTab(t) { if (!HOST || !HOST.goTab || (NAV && t === NAV.cur)) return; closeBox(); flush(); HOST.goTab(t, placeOf()); }

  /* ---- the taps ---- */
  function flash(e) { if (!e) return; e.scrollIntoView({ block: 'center' }); e.classList.add('flash'); setTimeout(function () { e.classList.remove('flash'); }, 1600); }
  var q = function (a, v) { return document.querySelector('[' + a + '="' + String(v).replace(/["\\]/g, '\\$&') + '"]'); };
  function toNote(x) { if (ST.view !== 'fib') { ST.view = 'fib'; render(); } if (x.lcp && x.out) { flash(q('data-lcp', x.lcp)); boxOut(x.lcp, x.out); } else if (x.lcp) flash(q('data-lcp', x.lcp)); else if (x.rec && HOST && HOST.showOnMap) { flush(); HOST.showOnMap(x.rec, placeOf()); } }
  function act(b) {
    var a = b.getAttribute('data-act'), g = function (k) { return b.getAttribute('data-' + k); }, B = ST.B, key = g('lcp'), n = +g('out'), l = key ? B.lcp[key] : null;
    if (a === 'go') { var rf = g('ref') || (ST.sel && ST.sel.ref), w = what(rf), d = g('go'); menuOff(); if (!w) return; if (d === 'open') { pick(''); if (w.open) w.open(); } else go(d, w); return; } if (a === 'unpick') { pick(''); return; }
    if (a === 'close') closeBox(); else if (a === 'keep') change('Kept', { A: Object.assign({}, ST.A, { started: true }) });
    else if (a === 'out') boxOut(key, n); else if (a === 'feed') boxFeed(key); else if (a === 'clo') boxClo(g('fid'));
    else if (a === 'setout') { var z = g('nap'); change(z ? l.name + ', output ' + n + ' to ' + B.nap[z].id : l.name + ', output ' + n + ' capped', { A: X.setOut(B, key, n, z) }); }
    else if (a === 'outf') change(l.name + ', output ' + n + ' on F' + g('f'), { A: X.setOutFiber(B, key, n, +g('f')) });
    else if (a === 'setfeed') { if (+g('f') !== l.f) change('Fed on F' + g('f'), { O: { lcp: X.setFeed(B, ST.O, key, +g('f')) } }); }
    else if (a === 'feedauto') { var H = clone(ST.O.lcp || {}); delete H[key]; change('By the rules', { O: { lcp: H } }); }
    else if (a === 'byrules') change('By the rules', { A: X.byRules(B, key) }); else if (a === 'spares') change('The spares spliced too', { A: X.joinAll(B, g('fid'), true) }); else if (a === 'joinrules') change('By the rules', { A: X.joinAll(B, g('fid'), false) });
    else if (a === 'fb') BOX.pick(g('side'), +g('f')); else if (a === 'tube') BOX.tube(+g('t')); else if (a === 'cidfix') setCid(g('fid'), g('v'));
    else if (a === 'rstep') { var c = {}; c[g('rk')] = B.U[g('rk')] + (+g('d')); rulePut(c); } else if (a === 'rfib') { var v = B.U[g('rk')].slice(), i = +g('i'); v[i] += +g('d'); var o = {}; o[g('rk')] = v; rulePut(o); }
    else if (a === 'rdef') change('The company’s rules', { O: { rules: null } }); else if (a === 'afresh') { change('Given again by the rules', { A: X.afresh(ST.A), O: { lcp: null, lock: null } }); }
  }
  function onClick(e) {
    var t = e.target.closest ? e.target.closest('button,.ovl') : null; if (!t) return; if (t.id === 'ovl') { if (e.target === t && Date.now() - ovlAt > 350) closeBox(); return; }
    if (t.disabled) return; if (t.hasAttribute('data-act')) return act(t); if (t.hasAttribute('data-ex')) return exportAs(t.getAttribute('data-ex')); if (t.hasAttribute('data-note')) return toNote(ST.B.issues[+t.getAttribute('data-note')]); if (t.hasAttribute('data-ptab')) return goTab(t.getAttribute('data-ptab'));
    if (t.hasAttribute('data-view')) { ST.view = t.getAttribute('data-view'); pick(''); render(); return; } if (t.id === 'undoBtn') undo(); else if (t.id === 'redoBtn') redo(); else if (t.id === 'rulesBtn') boxRules(); else if (t.id === 'exportBtn') boxExport(); else if (t.id === 'doneBtn') { flush(); try { HOST.close(); } catch (x) { /* closed already */ } }
  }
  function onKey(e) { if (CM) return menuKey(e); var k = (e.key || '').toLowerCase(); if ((k === 'contextmenu' || (k === 'f10' && e.shiftKey)) && !BOX) { var f = document.activeElement, r = f && f.getBoundingClientRect && f.closest('.olcp,.ojoin,.oleg') ? f.getBoundingClientRect() : null, h = r ? refAt(r.left + 8, r.top + 8, f) : ST.sel; if (h && menuAt(r ? r.left + 20 : window.innerWidth / 2, r ? r.bottom : window.innerHeight / 2, h.ref)) e.preventDefault(); return; }
    if (k === 'escape' && !BOX && ST.sel) { pick(''); e.preventDefault(); } else if (k === 'escape' && BOX) { closeBox(); e.preventDefault(); } else if (e.target && e.target.getAttribute && e.target.getAttribute('data-cid')) { if (k === 'enter') e.target.blur(); } else if ((e.ctrlKey || e.metaKey) && k === 'z' && !e.shiftKey) { undo(); e.preventDefault(); } else if ((e.ctrlKey || e.metaKey) && (k === 'y' || (k === 'z' && e.shiftKey))) { redo(); e.preventDefault(); } }
  function focusOn(f) { f = String(f || ''); if (!f || !ST.B) return; var B = ST.B; if (/^cab:/.test(f)) { var c = B.cables.filter(function (x) { return x.fids.indexOf(f.slice(4)) >= 0; })[0]; if (c) flash(q('data-leg', c.leg ? c.fid : c.second ? B.lcp[c.second].fid : c.fid)); return; }
    var l = B.lcps.filter(function (x) { return x.pole === f || x.rec === f; })[0], z = B.naps.filter(function (x) { return x.pole === f || x.rec === f; })[0], j = B.joints.filter(function (x) { return x.node === f; })[0]; if (l) flash(q('data-lcp', l.key)); else if (z && z.lcp) flash(q('data-lcp', z.lcp)); else if (j) flash(q('data-leg', j.fid)); }

  /* the app calls these: back (the phone's Back: a box open closes, not the page), flush (closing: saved now) */
  window.AskPage = { app: true, odn: true, state: ST, flush: flush, saved: function () { flush(); return busy; }, undo: undo, redo: redo, compute: function () { return ST.B; }, exportAs: exportAs, back: function () { if (menuOff()) return true; if (BOX) { closeBox(); return true; } if (ST.sel) { pick(''); return true; } return false; }, pick: pick, refAt: refAt, what: what, placeOf: placeOf };
  function boot() {
    var none = function (t) { if (t) $('nohost').innerHTML = t; $('nohost').hidden = false; document.querySelector('.app').hidden = true; }; if (!HOST || typeof HOST.init !== 'function') { none(); return; }
    if (!X || !O || !SP || !window.GeOdnDraw) { none('<p>Part of the splicing details did not load. Close this page and open it again with a signal. Your splicing work is kept as it was.</p><p><button class="btn primary" type="button" id="nhDone">Done</button></p>'); $('nhDone').onclick = function () { try { HOST.close(); } catch (e) { /* closed already */ } }; return; }
    document.addEventListener('click', onClick); document.addEventListener('change', function (e) { var f = e.target && e.target.getAttribute && e.target.getAttribute('data-cid'); if (f) setCid(f, e.target.value); }); document.addEventListener('keydown', onKey); bindZoom(); bindMenu(); try { if (HOST.nav) drawNav(HOST.nav(drawNav)); } catch (e) { /* the app is gone */ }
    Promise.resolve(HOST.init()).then(function (d) {
      if (!d || !d.project) { none(); return; } var s = d.saved2 && d.saved2.A ? d.saved2 : null; ST.P = d.project; ST.name = d.project.name || ''; ST.stage = d.stage === 'built' ? 'built' : 'plan'; ST.viewOnly = String(d.viewOnly || ''); ST.cefDown = String(d.cefDown || ''); ST.cefNote = String(d.cefNote || ''); ST.odn0 = d.odn || {};
      ST.A = s ? clone(s.A) : {}; ST.D = (s && s.D) || {}; ST.E = (s && s.E) || {}; ST.title = (s && s.title) || {}; ST.set = (s && s.set) || { tube: 'lowest' }; ST.O = pickO(d.odn); sO = js(ST.O); ST.C = cidsOf(ST.P); sC = clone(ST.C); ST.logo = SP.logo ? SP.logo(d.logo) : null; compute(); ST.ready = true; render(); if (placeBack(d.back)) toast('Back where you were'); else focusOn(d.focus);
    }, function (e) { toast('The project could not be read (' + ((e && e.message) || 'try again') + '). Close this page and open it again.', 'bad'); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
