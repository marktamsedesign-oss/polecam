/* G-eSAA · ODN splicing · the terminations of the ODF (beta 8.1). The owner, 31 Dec 2026: "on the ODF for termination, can we make the fiber to port termination and deletion be the same with the Access/Core?"
   The screen is CORE's and ACCESS's own file (../splice/page/term.js): this file is what joins it to an ODN. The feeders arrive at the ODF; the terminations are A.ports (spl.js termMap, setMap: only what differs from the rules is kept), a port marked reserve or broken
   A.pst, its details A.pn. A port that feeds an LCP says the LCP's ID. Under a picked port: the LCP moved to another port or another fiber (a damaged port, a damaged fiber: spl.js movePort, moveFiber, setPort) with its ID, or an LCP fed from it.
   Loaded before term.js; elpanel.js starts it: GeOdnTerm(H) and shows html(). */
(function () {
  'use strict';
  var SP = window.Splice, E = window.GeOdnEnds, X = window.GeOdnSpl, H = null, DR = null, MINE = -1, esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var B = function () { return H.ST.B; }, idNow = function () { return String(B().odf.rec || B().olt.id); }, cap1 = function (s) { s = String(s || '').toLowerCase(); return s.charAt(0).toUpperCase() + s.slice(1); }, ports = function () { return Math.max(B().odf.ports || 0, B().odf.need || 0); };
  var roots = function () { return B().cables.filter(function (c) { return !c.up; }); }, lcpAt = function (p) { return B().lcps.filter(function (l) { return l.feed.ok && l.feed.port === p; })[0] || null; }, fr = function (L, a) { return SP.fmtRanges(L, a || ''); };
  /* ---- the cables at the ODF, as the screen asks for them ---- */
  var piece = function (c) { return { key: c.fid, size: B().topF(c), fpt: c.fpt || 12, status: c.ex ? 'existing' : 'new', fid: '', from: idNow(), to: 'far:' + c.fid }; };
  var JC = { netOf: function () { return { at: { get: function (id) { return String(id) === idNow() ? roots().map(piece) : []; } }, byK: { get: function (k) { var c = roots().filter(function (z) { return z.fid === k; })[0]; return c ? piece(c) : null; } } }; } };
  var site = function (id) { if (String(id) !== idNow()) return null; var M = X.termMap(B()); return { cap: ports(), term: roots().map(function (c) { var L = M.filter(function (e) { return e.k === c.fid; }); return { c: { key: c.fid }, fibers: L.map(function (e) { return e.f; }), ports: L.map(function (e) { return e.p; }) }; }), ends: [{ ports: B().lcps.filter(function (l) { return l.feed.ok; }).map(function (l) { return l.feed.port; }) }] }; };
  var far = function (k) { var p = E.at(B(), 'pt:' + idNow()), e = p && p.ends['c:' + k + ':d']; if (e && e.far) return e.far; var c = B().cab[k]; return c ? B().name(c.ids[c.ids.length - 1]) : ''; }; /* ((beta 8.2) one with no LCP on it yet: where it ends) */
  /* ---- what is kept, in the screen's own form: { ODF: { map (only when set by hand), mode, pst, pn } } ---- */
  function kept() { var A = B().A || {}, o = {}, t = o[idNow()] = {}; if ((A.ports && Object.keys(A.ports).length) || B().odf.oj.length) { t.map = X.termMap(B()); t.mode = 'free'; } if (B().odf.oj.length) t.ff = B().odf.oj.map(function (j) { return { a: { k: j[0], f: j[1] }, b: { k: j[2], f: j[3] } }; }); if (A.pst) t.pst = Object.assign({}, A.pst); if (A.pn) t.pn = Object.assign({}, A.pn); return o; }
  var AA = { live: {} }; Object.defineProperty(AA, 'term', { get: function () { return DR || kept(); }, set: function (v) { DR = v; } });
  var ST = { ctx: { B: {}, plan: { sites: { get: site }, byId: { get: function () { return {}; } } } }, panel: { at: '' }, connBy: {}, termX: {} };
  Object.defineProperty(ST, 'A', { get: function () { return AA; } }); Object.defineProperty(ST, 'viewOnly', { get: function () { return H.ST.viewOnly || H.ST.testOnly || ''; } });
  Object.defineProperty(ST, 'undo', { get: function () { return MINE === H.ST.undo.length && MINE > 0 ? [{ what: 'ports at ' + B().odf.name }] : []; } });
  /** One step of the page's: fn changes the kept form; written back as the ODN keeps it. */
  function change(what, fn, o) {
    if (ST.viewOnly) { H.toast('View only: ' + ST.viewOnly + '. Nothing is changed here.', 'bad'); return false; } DR = null; fn(); var v = DR && DR[idNow()]; DR = null; if (!v) return false;
    var A = Array.isArray(v.map) ? X.setOj(X.setMap(B(), v.map), (v.ff || []).map(function (j) { return [j.a.k, +j.a.f, j.b.k, +j.b.f]; })) : X.termRules(B()); A = Object.assign({}, A); ['pst', 'pn'].forEach(function (k) { if (v[k] && Object.keys(v[k]).length) A[k] = v[k]; else delete A[k]; }); return put(o && o.say, A, o && o.always);
  }
  function put(say, A, always) { var was = MINE; MINE = Math.min(100, H.ST.undo.length + 1); /* (the panel is drawn again within the change: its Undo button is there at once) */ var ok = H.change(say, { A: A }, { keepId: true }); if (!ok) { MINE = was; if (always && say) H.toast(say); H.again(); } return ok; }

  /* ---- an ODN's own words ---- */
  var short = function (l) { var s = l.name; return s.length > 12 ? '…' + s.slice(-11) : s; };
  function fibSay(k, f) { var l = B().lcps.filter(function (z) { var h = z.feed.path && z.feed.path[0]; return h && h.fid === k && h.f === f && z.feed.path.length; })[0]; return l ? short(l) : ''; }
  function offSay(L) { var N = L.map(function (p) { return lcpAt(p); }).filter(Boolean); return '<b>' + esc(N.map(function (l) { return l.name; }).join(', ')) + '</b> ' + (N.length > 1 ? 'are' : 'is') + ' fed from ' + esc(fr(L, 'P')) + ': taken off, ' + (N.length > 1 ? 'they have' : 'it has') + ' no light until ' + (N.length > 1 ? 'their fibers are' : 'its fiber is') + ' on a port again. '; }
  /** Under a picked port: its LCP moved, or one fed from it; the LCP's ID after a move. */
  function selMore(id, p, e) {
    var b = B(), l = lcpAt(p), op = function (v, t) { return '<option value="' + esc(v) + '">' + esc(t) + '</option>'; }, grp = function (t, L) { return L.length ? '<optgroup label="' + esc(t) + '">' + L.join('') + '</optgroup>' : ''; }, h = ''; if (ST.viewOnly) return '';
    if (l) {
      var h0 = l.feed.path[0], c = b.cab[h0.fid], j = l.feed.path[1], a1 = X.portsFor(b, l.key).map(function (q) { return op('p|' + l.key + '|' + q.port, 'P' + q.port + (q.u ? ' · spare F' + q.u + ' comes off it' : ' · free')); }), a2 = X.fibersFor(b, l.key).map(function (u) { return op('f|' + l.key + '|' + u, 'F' + u + ' ' + SP.fiberColor(u, c.fpt || 12).fiber.ab); }),
        a3 = X.portChoices(b, l.key).filter(function (q) { return !q.now && !q.by && !b.odf.pst[q.port] && q.port !== p; }).map(function (q) { return op('s|' + l.key + '|' + q.port, 'P' + q.port + ' · F' + q.u); });
      h = '<div class="tmlcp"><b>' + esc(l.name) + ' is fed from here' + (b.odf.pst[p] === 'broken' ? ', and the port is broken' : '') + '</b><select data-lcpmv="1" aria-label="Move ' + esc(l.name) + '"><option value="">Move ' + esc(l.name) + ' to…</option>' + grp('Another port, the same fiber F' + h0.f + ' (port damaged)', a1) + grp('Another fiber, the same port P' + p + ' (fiber damaged)', a2) + grp('Another port with its own fiber (spliced in the closure)', a3) + '</select>' + (l.feed.path.length < 2 ? '<small>Its fiber is one from the ODF to the LCP: change it at the LCP.</small>' : '');
      var o = X.offPort(b).filter(function (x) { return x.key === l.key; })[0]; if (o) h += '<small>Its ID stays with it. Port ' + p + ' is the port of L' + o.no + '.' + (b.lcps.some(function (z) { return z.key !== l.key && z.no === o.no; }) ? ' Another LCP has that number: the two would exchange theirs.' : '') + '</small><button type="button" class="chip sm" data-act="elno" data-l="' + esc(l.key) + '">Name it L' + o.no + ', by its port</button>'; return h + '<button type="button" class="chip sm" data-act="eopen" data-ref="lcp:' + esc(l.key) + '">Open ' + esc(l.name) + '</button></div>';
    }
    if (b.odf.pst[p]) return ''; var N = b.lcps.filter(function (z) { return X.portsFor(b, z.key).some(function (q) { return q.port === p; }); }); return N.length ? '<div class="tmlcp"><select data-lcpmv="1" aria-label="Feed an LCP from port ' + p + '"><option value="">Feed an LCP from P' + p + '…</option>' + N.map(function (z) { return op('p|' + z.key + '|' + p, z.name + (z.feed.ok ? ' · now P' + z.feed.port : ' · on no port now')); }).join('') + '</select></div>' : '';
  }
  function moved(v) {
    var q = String(v || '').split('|'), l = B().lcp[q[1]], n = +q[2], A = null, w = ''; if (!l || !n) return; if (q[0] === 'p') { A = X.movePort(B(), l.key, n); w = ' on port ' + n; } else if (q[0] === 'f') { A = X.moveFiber(B(), l.key, n); w = ' on F' + n + ', port ' + l.feed.port + ' as before'; } else if (q[0] === 's') { A = X.setPort(B(), l.key, n); w = ' on port ' + n + ', spliced onto its own fiber in the closure'; }
    if (!A) { H.toast('Not possible: that port or fiber is taken.', 'bad'); H.again(); return; } var x = xNow(); x.sel = q[0] === 'f' ? l.feed.port : n; x.pg = x.pg || { 1: 1 }; x.pg[Math.ceil(x.sel / 12)] = 1; put(l.name + w, A);
  }
  function byPort(key) { var L = X.offPort(B()); if (key) L = L.filter(function (x) { return x.key === key; }); if (!L.length) return; put('Numbered by ' + (L.length > 1 ? 'their ports' : 'its port'), X.numByPort(B(), L.map(function (x) { return x.key; }))); }
  function note() { var L = X.offPort(B()); return L.length ? '<div class="msg info tmnote">' + esc(L.map(function (x) { return x.name; }).slice(0, 6).join(', ') + (L.length > 6 ? ' and ' + (L.length - 6) + ' more' : '')) + (L.length > 1 ? ' keep their IDs' : ' keeps its ID') + ' on ' + (L.length > 1 ? 'other ports' : 'another port') + '.' + (ST.viewOnly ? '' : ' <button type="button" class="chip sm" data-act="elno">Name ' + (L.length > 1 ? 'them by their ports' : 'it by its port') + '</button>') + '</div>' : ''; }
  /* ---- its ports, as ACCESS shows them (beta 8.2, the owner, photo 4: "can we align this ports with the Access/Core ODF ports design?"): rows of twelve in port order (odfview.js grid), the key as a brush with how many of each; Select: the port tapped is opened under the ports ---- */
  var BR = [['', 'Select'], ['reserve', 'Reserve'], ['broken', 'Broken'], ['vacant', 'Vacant']];
  function portsHtml() {
    var T = window.UIterm, OV = window.UIodf, b = B(), id = idNow(), n = ports(), x = xNow(), ps = b.odf.pst, on = {}, c = { reserve: 0, broken: 0, vacant: 0, work: 0 }, U = window.UIport, MK = X.marks(b); if (!T || !n || T.joining(id)) return ''; b.lcps.forEach(function (l) { if (l.feed.ok) on[l.feed.port] = l; });
    var G = OV.grid({ id: id, n: n, color: function (r) { return SP.fiberColor(r, 12).fiber.rgb; }, row: function (p0, p1) { return 'data-act="eprow" data-v="' + p0 + '-' + p1 + '"' + (ST.viewOnly || !x.br ? ' tabindex="-1"' : '') + ' title="Ports ' + p0 + '-' + p1 + (x.br ? ': all of them ' + x.br : '') + '"'; }, port: function (p) {
      var q = b.onP[p], l = on[p], st = ps[p] || '', nt = st ? T.noteTxt(id, p) : '', ts = U ? U.say(id, p) : '', fb = q && MK[q.c.fid + '|' + q.u], fk = fb && fb.own, f = q ? 'F' + q.u + ' of ' + q.c.name + (fk ? ' (broken)' : '') : 'no fiber on it'; c[st || (l ? 'work' : 'vacant')]++;
      return { cls: (l ? ' leg' : '') + (st === 'reserve' ? ' res' : st === 'broken' ? ' brk' : '') + (q || l || st ? '' : ' nofib') + (fk ? ' fbk' : '') + (nt ? ' nt' : '') + (ts ? ' tst' : '') + (x.sel === p ? ' on' : ''), style: l ? '--lc:#d71920' : '', title: 'P' + p + (l ? ' · ' + l.name : '') + ' · ' + f + (st ? ' · ' + (nt || st) : '') + (ts ? ' · ' + ts : ''), attr: 'data-act="efb" data-side="a" data-f="' + p + '" data-port="' + p + '"' }; } });
    return '<div class="wh oewh">Ports <span class="m">' + n + ' · ' + esc(b.odf.conn) + '</span><details class="tmky"><summary aria-label="About the ports">ⓘ</summary><small>' + (window.innerWidth < 900 ? 'Double-tap' : 'Double-click') + ' any port for its OTDR and power meter test. Select: a port tapped opens under the ports. Reserve, Broken or Vacant: then tap ports, or a row’s button.</small></details></div>' + '<div class="brush oebr" role="group" aria-label="What a tap on a port does">' + BR.filter(function (q) { return !ST.viewOnly || !q[0]; }).map(function (q) { return '<button type="button" data-act="ebr" data-v="' + q[0] + '" aria-pressed="' + ((x.br || '') === q[0]) + '" title="' + (q[0] ? 'Tap ports to mark them ' + q[0] : 'Tap a port to open it under the ports; ' + (window.innerWidth < 900 ? 'double-tap' : 'double-click') + ' it for its OTDR and power meter test') + '">' + (q[0] ? '<i class="sw ' + q[0] + '"></i>' : '') + q[1] + (q[0] ? ' <span class="bn">' + c[q[0]] + '</span>' : '') + '</button>'; }).join('') + '<span class="cw"><i class="sw" style="--lc:#d71920"></i>LCP <span class="bn">· ' + c.work + '</span></span></div>' + G + (x.from === 'grid' ? T.selBar(id) : '') + T.pnRows(id, n);
  }
  function brush(v) { var x = xNow(); x.br = v || ''; if (x.br) x.sel = null; H.again(); }
  function rowPorts(v) { var x = xNow(), T = window.UIterm, L = SP.parseRanges(v), w = x.br === 'vacant' ? '' : x.br; if (!x.br || ST.viewOnly) return; x.sel = null; if (!T.setPst(idNow(), L, w, B().odf.name + ': ' + fr(L, 'P') + ' ' + (w || 'vacant'))) H.again(); }
  var xNow = function () { return ST.termX[idNow()] = ST.termX[idNow()] || { k: '', lp: 1, rp: 1, rk: '', pick: null, sel: null }; };

  window.UItermCore = {
    ST: ST, SP: SP, JC: JC, esc: esc, cap1: cap1, ptType: function () { return 'odf'; }, ptName: function (id) { return /^far:/.test(id) ? far(String(id).slice(4)) : B().odf.name; }, cabOf: function (k) { var c = B().cab[k]; return c ? { name: c.name + (c.cid ? ' · ' + c.cid : ''), meth: c.meth || '' } : null; }, phone: function () { return window.innerWidth < 900; },
    info: function (h, l, o) { return o && o.txt ? '<details class="tmky"><summary>' + esc(o.txt) + '</summary>' + h + '</details>' : ''; }, oneByOne: function (id, k) { var L = X.termMap(B()).filter(function (e) { return e.k === k; }); return fr(L.map(function (e) { return e.f; }).sort(function (a, b) { return a - b; }), 'F') + ' on ' + fr(L.map(function (e) { return e.p; }), 'P') + ', set one by one'; }, change: change, undo: function () { H.undo(); H.again(); }, termWords: { work: 'feeds an LCP' }, portSay: function (id, p, st) { var l = lcpAt(p); return l ? short(l) + (st === 'broken' ? ' · broken' : st === 'reserve' ? ' · reserve' : '') : ''; }, fibSay: fibSay, offSay: offSay, offTitle: 'An LCP is fed there', selMore: selMore, note: note, states: true, fitPorts: true,
    head: function () { return { b: B().odf.name, s: B().olt.name }; },
    panel: { renderPanel: function () { H.again(); }, pnRange: function (id, L, s) {
      var T = window.UIterm, st = T.pstOf(id)[L[0]], n = ports(), L2 = SP.parseRanges(String(s || '').replace(/[–—]/g, '-').replace(/p/gi, '').replace(/\s+/g, '')).filter(function (q, i, a) { return a.indexOf(q) === i; }).sort(function (x, y) { return x - y; }); if (!st || !L2.length) { H.toast('Type its ports, e.g. ' + fr(L, 'P'), 'bad'); return false; }
      if (L2.some(function (q) { return q < 1 || q > n; })) { H.toast('Not changed: ' + B().odf.name + ' has ' + n + ' ports', 'bad'); return false; } var add = L2.filter(function (q) { return L.indexOf(q) < 0; }), off = L.filter(function (q) { return L2.indexOf(q) < 0; }), d = T.pnPick(st, T.pnOf(id)[L[0]]); if (!add.length && !off.length) return false;
      return change('port state', function () { AA.term = Object.assign({}, AA.term); var t = AA.term[id] = Object.assign({}, AA.term[id]); t.pst = Object.assign({}, t.pst); t.pn = Object.assign({}, t.pn); off.forEach(function (q) { delete t.pst[q]; delete t.pn[q]; }); add.forEach(function (q) { t.pst[q] = st; var o = {}; Object.keys(d).forEach(function (k) { if (d[k] !== '' && d[k] != null) o[k] = d[k]; }); if (Object.keys(o).length) t.pn[q] = o; }); }, { say: B().odf.name + ': ' + fr(L2, 'P') + (st === 'reserve' ? ' reserved now' : ' broken now'), always: true });
    } }
  };

  /* ---- the panel's side ---- */
  window.GeOdnTerm = function (hooks) {
    H = hooks; var T = function () { return window.UIterm; };
    /* its taps: the screen's own (data-tm), and the rows of the reserve and broken ports (data-el); the lists that open stand outside the panel, so the page is listened to */
    document.addEventListener('click', function (e) {
      if (!H.on() || !e.target.closest) return; var el = e.target.closest('[data-tm],[data-el]'); if (!el || el.disabled || (el.hasAttribute('data-el') && !el.closest('.oelp'))) return; var v = el.getAttribute('data-v'), a = el.getAttribute('data-tm'), id = idNow();
      if (a) { T().act(a, v, el.getAttribute('data-k')); return; } a = el.getAttribute('data-el');
      if (a === 'pnoff') { var L = SP.parseRanges(v); T().setPst(id, L, '', B().odf.name + ': ' + fr(L, 'P') + ' vacant again'); } else if (a === 'pnone') { ST.pnFocus = { id: id, p: +v, one: true }; H.again(); }
      else if (a === 'pnedit') { var k = String(v).split(':')[0], r = String(v).slice(k.length + 1); ST.pnEdit = { id: id, L: r, k: k }; H.again(); var i = document.querySelector('.oelp [data-pnr="' + r + '"] ' + (k === 'rg' ? 'input[data-pnrg]' : 'input[data-pn="date"]')); if (i) { i.focus(); if (k === 'rg') i.select(); } }
      else if (a === 'pnjoin') { T().pnJoin(id, SP.parseRanges(v), SP.parseRanges(el.getAttribute('data-w'))); }
    });
    document.addEventListener('change', function (e) { var t = e.target; if (H.on() && t && t.getAttribute && t.getAttribute('data-lcpmv')) { e.stopPropagation(); if (t.value) moved(t.value); } });
    return {
      html: function () { ST.panel.at = 'fdu:' + idNow(); return T() ? T().html(idNow()) : ''; }, brush: brush, row: rowPorts, bind: function () { if (T()) T().bind(); }, byPort: byPort,
      /** A port tapped on the picture: picked in the list below, its twelve opened. */
      pick: function (p) { var x = xNow(), T1 = T(), st = T1.pstOf(idNow())[p] || ''; if (x.br && !ST.viewOnly) { var w = x.br === 'vacant' ? '' : x.br; if (st === w) { H.toast('P' + p + ' is ' + (w || 'vacant') + ' already'); return; } x.sel = w ? p : null; x.from = 'grid'; T1.setPst(idNow(), [p], w, B().odf.name + ': P' + p + ' ' + (w || 'vacant')); return; }
        x.pick = x.ms = x.jsel = null; x.rk = ''; x.sel = x.sel === p && x.from === 'grid' ? null : p; x.from = 'grid'; H.again(); }, /* (beta 8.2, the owner, with a video: "clicking ODF ports move the screen on the right which is i do not like") nothing scrolls: what can be done with it stands right under the ports */
      entry: function () { ST.panel.at = 'fdu:' + idNow(); return T() ? T().entryHtml(idNow()) : ''; }, ports: portsHtml,
      sel: function () { return xNow().sel; }, drop: function () { var x = ST.termX[idNow()]; if (x) { x.sel = null; x.pick = null; x.ms = null; } },
      /** What is lit on the drawing: the port or the fiber picked. */
      lit: function () { var x = xNow(); return x.sel ? { port: x.sel } : x.pick && x.pick.side === 'L' ? { fid: x.pick.k || x.k, f: x.pick.f, i0: -1, i1: 0 } : null; }
    };
  };
})();
