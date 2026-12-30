/* Ask & Draw: the tests of an ODF's ports (OTDR and power meter) and the loss budget of its connections, on ACCESS and CORE (beta 7.86, the owner, 30 Dec 2026: "On the Access ODF, allow also to add a OPM and OTDR Test on either ODF ports of both ends since
   it is connected, then we can assume that the result is the same so the app just copy the input from one end to the another with note where it came from. add also budget loss for access and core"). On the page of an ODF or a Dummy NAP: a card for each connection
   that starts or ends there: its budget, a row for each of its ports. The rules are vendor/splice/linktest.js; the readings are A.read, as the connection's page and the fiber termination plan have them; the photos of the meter are kept as the elements' (A.photos['rd:<port>']). */
(function () {
  'use strict';
  var C = window.UIcore, ST = C.ST, esc = C.esc, SP = C.SP, nm = C.ptName, LT = window.GeLinkTest, JC = window.UIjoinCore;
  var fr = function (a, p) { return SP.fmtRanges(a, p || ''); }, many = function (n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }, today = function () { var d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  var touch = function () { try { return window.matchMedia('(pointer:coarse)').matches; } catch (e) { return false; } }, pcOf = function (k) { return JC.netOf(ST.ctx.B).byK.get(k) || null; };
  var CAM = '<svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6.5h3.2L7.7 4.5h4.6l1.5 2H17v9.5H3z"/><circle cx="10" cy="11" r="2.9"/></svg>', GOT = {};
  var S = function () { return ST.lt || (ST.lt = { open: {}, km: 'km', db: 'dB', date: '', vals: false }); }, R = function () { return LT.rates(ST.A.loss); };
  /** A connection's way: { km (null: a cable with no length), splices (closures where it is spliced), patches (patch cords) }. */
  function wayOf(cn) { var km = 0, s = 0, p = 0; cn.pieces.forEach(function (q, i) { var c = pcOf(q.k), L = c && +c.len; km = km == null || !(L > 0) ? null : km + L; if (!i || q.ex) return; if (C.ptType(q.from) === 'site') p++; else s++; }); return { km: km == null ? null : Math.round(km) / 1000, splices: s, patches: p }; }
  /** Its ports seen from one end (id; none: its start): [{ i, f, port, key, far, farAt, farPort }]. */
  function rowsOf(cn, id) {
    var l = cn.leg || {}, n = cn.pieces[0].list.length, a = id == null || cn.start === id, P = function (L) { return L && L.length === n ? L : null; }, pa = P(l.portsA), pb = P(l.portsB), my = a ? pa : pb, fa = a ? pb : pa, me = a ? cn.start : cn.end, ot = a ? cn.end : cn.start, F = cn.pieces[a ? 0 : cn.pieces.length - 1].list;
    return F.map(function (f, i) { return { i: i, f: f, port: my ? my[i] : null, key: my ? me + '|' + my[i] : fa ? '' : cn.key + '|F' + F[i], far: fa ? ot + '|' + fa[i] : '', farAt: ot, farPort: fa ? fa[i] : null }; });
  }
  var portName = function (k) { var i = String(k).lastIndexOf('|'); return nm(k.slice(0, i)) + ' P' + k.slice(i + 1); }, dB = LT.dB;
  /** Its readings and what they say: { L: [{ q, r, b, l, bad }], n, bad, worst }. */
  function read(cn, id) { var w = wayOf(cn), Rt = R(), L = rowsOf(cn, id).map(function (q) { var r = q.key ? LT.at(ST.A.read, q.key, q.far) : null, b = LT.budget(w, Rt, r ? LT.kmOf(r.otdr) : null), l = r ? LT.loss(r.opm, Rt) : null; return { q: q, r: r, b: b, l: l, bad: !!l && LT.over(l.la, b.db) }; }), W = null; L.forEach(function (x) { if (x.l && x.l.la != null && (!W || x.l.la < W.l.la)) W = x; }); return { w: w, b: LT.budget(w, Rt, null), L: L, n: L.filter(function (x) { return !LT.empty(x.r); }).length, bad: L.filter(function (x) { return x.bad; }).length, worst: W, need: L.some(function (x) { return x.l && x.l.need; }) }; }
  function parts(w, b) { return (b.km == null ? 'cable with no length' : 'cable ' + b.km.toFixed(3) + ' km') + ', ' + many(w.splices, 'splice') + ', ' + many(2 + 2 * w.patches, 'connector') + ', termination'; }
  /** One line for the connection's own page. */
  function line(cn) { var x = read(cn); return '<div class="ltsum" id="ltSum"><b>Loss budget ' + (x.b.ok ? dB(x.b.db) : '–') + '</b><small>' + (x.b.ok ? x.b.wl + ' nm · ' + esc(parts(x.w, x.b)) : esc(x.b.why)) + (x.worst ? ' · highest loss read ' + dB(x.worst.l.la) : '') + '</small></div>'; }

  function card(cn, id, open) {
    var x = read(cn, id), s = S(), no = ST.viewOnly ? ' disabled' : '', K = ' data-cn="' + esc(cn.id) + '" data-at="' + esc(id) + '"', far = cn.start === id ? cn.end : cn.start, mine = x.L.map(function (q) { return q.q.port; }), theirs = x.L.map(function (q) { return q.q.farPort; }), has = mine[0] != null;
    var say = [x.b.ok ? 'Budget ' + dB(x.b.db) : 'No budget yet', x.n ? x.n + ' of ' + x.L.length + ' read' : 'not read yet'].concat(x.worst ? ['highest ' + dB(x.worst.l.la)] : [], x.bad ? ['<b class="bad">' + x.bad + ' over the budget</b>'] : []).join(' · ');
    var h = '<details class="ltc" data-ltc="' + esc(cn.id) + '"' + (open ? ' open' : '') + '><summary><i class="sw" style="--lc:' + cn.color + '"></i><span><b>' + esc((has ? 'P' + fr(mine) : 'conn ' + cn.no) + ' → ' + nm(far) + (theirs[0] != null ? ' P' + fr(theirs) : '')) + '</b><small>' + say + '</small></span></summary>'; if (!open) return h + '</details>';
    h += '<p class="ltb">' + (x.b.ok ? '<b>Loss budget ' + dB(x.b.db) + '</b> at ' + x.b.wl + ' nm: ' : '') + esc(x.b.ok ? parts(x.w, x.b) + '.' : x.b.why) + '</p>'; if (!has) return h + '<p class="lead">Its fibers are on no port of this ODF yet: terminate them first.</p></details>';
    if (x.need) h += '<div class="msg info">A reading in dBm needs the level of the light source: type it in Loss values.</div>';
    var seg = function (k, L) { return '<span class="ltu" role="group" aria-label="' + (k === 'km' ? 'OTDR in' : 'The meter shows') + '">' + L.map(function (u) { return '<button type="button" data-lt="unit" data-k="' + k + '" data-v="' + u + '" aria-pressed="' + (s[k] === u) + '"' + no + '>' + u + '</button>'; }).join('') + '</span>'; };
    h += '<div class="ltr hd"><b>Port</b><span>OTDR ' + seg('km', ['km', 'm']) + '</span><span>OPM ' + seg('db', ['dB', 'dBm']) + '</span><span>Loss</span></div>';
    var inp = function (w, i, v, u, l) { return '<label class="lti' + (u ? '' : ' none') + '" data-u="' + esc(u) + '"><input type="text" inputmode="decimal" autocomplete="off" enterkeyhint="next" data-ltv="' + w + '" data-i="' + i + '"' + K + ' value="' + esc(v) + '" aria-label="' + l + '"' + no + '></label>'; };
    if (x.L.length > 1 && !ST.viewOnly) h += '<div class="ltr all"><b>All ' + x.L.length + '</b>' + inp('o', 'all', '', '', 'OTDR of all its ports') + inp('p', 'all', '', '', 'Power meter of all its ports') + '<span></span></div>';
    x.L.forEach(function (y) {
      var r = y.r, q = y.q, o = LT.parse(r && r.otdr), p = LT.parse(r && r.opm), num = function (z, m) { return z.v == null ? '' : m ? String(-Math.abs(z.v)) : String(z.v); }, ph = photosOf(r && r.fp ? r.from : q.key), un = r && r.otdr ? o.u || 'km' : '', up = r && r.opm ? p.u || 'dB' : '', N = [];
      h += '<div class="ltr' + (y.bad ? ' over' : '') + '" data-port="' + q.port + '"><b>P' + q.port + '<small>F' + q.f + '</small></b>' + inp('o', q.i, num(o), un, 'OTDR of port ' + q.port) + inp('p', q.i, num(p, /^dbm$/i.test(up)), up, 'Power meter of port ' + q.port) + '<span class="la' + (y.bad ? ' bad' : '') + '">' + (y.l && y.l.la != null ? dB(y.l.la) : '–') + camBtn(q, r, ph) + '</span></div>';
      if (r && r.from) N.push('<span class="ltn" data-from="' + esc(r.from) + '">' + ((r.fo || !r.otdr) && (r.fp || !r.opm) ? 'Copied' : r.fo ? 'OTDR copied' : 'OPM copied') + ' from ' + esc(((ST.A.read || {})[r.from] || {}).e ? portName(r.from) : 'its connection') + (r.date ? ', tested ' + esc(r.date) : '') + '</span>');
      else if (!LT.empty(r)) { var f = q.far && (ST.A.read || {})[q.far]; N.push('<span class="ltn">' + (r.e ? 'Typed here' : 'Typed on its connection') + (r.date ? ', tested ' + esc(r.date) : '') + (f && !LT.empty(f) ? '. ' + esc(portName(q.far)) + ' has its own' + (f.opm && r.opm ? ': ' + esc(f.opm) : '') : '') + '</span>'); }
      if (y.bad) N.push('<span class="ltn bad">Over the budget of ' + dB(y.b.db) + '</span>'); var g = GOT[q.key]; if (g && !ST.viewOnly && !(r && !r.fp && r.opm && Math.abs(Math.abs(p.v) - Math.abs(g.v)) < 0.0051)) N.push('<button type="button" class="btn sm primary" data-lt="use" data-v="' + q.i + '"' + K + '>Use ' + esc('−' + Math.abs(g.v).toFixed(2) + ' ' + g.u) + '</button><span class="ltn">from the photo</span>');
      if (N.length) h += '<div class="ltnote">' + N.join('') + '</div>'; });
    var st = cn.st === 'tested'; if (!ST.viewOnly) h += '<div class="ltfoot"><label>Tested on<input type="date" data-ltv="d" value="' + esc(s.date || today()) + '"></label>' + (x.n && !st ? '<button type="button" class="btn sm" data-lt="tested" data-v="' + esc(cn.id) + '">Mark it tested end to end</button>' : '') + '</div>'; return h + '</details>';
  }
  function vals() {
    var r = R(), no = ST.viewOnly ? ' disabled' : ''; return '<details class="ltc" data-ltc="@vals"' + (S().vals ? ' open' : '') + '><summary><span><b>Loss values</b><small>' + r.wl + ' nm · ' + r['a' + r.wl] + ' dB a km · splice ' + r.splice + ' · connector ' + r.coup + ' · termination ' + r.term + '</small></span></summary><div class="ltvals"><label>Wavelength<select data-ltr="wl"' + no + '>' + LT.WAVES.map(function (w) { return '<option value="' + w + '"' + (w === r.wl ? ' selected' : '') + '>' + w + ' nm</option>'; }).join('') + '</select></label>' +
      ['a' + r.wl, 'splice', 'coup', 'term', 'ref'].map(function (k) { return '<label>' + LT.NAMES[k] + (k === 'ref' ? '' : ', dB') + '<input type="text" inputmode="decimal" data-ltr="' + k + '" value="' + (r[k] == null ? '' : r[k]) + '"' + (k === 'ref' ? ' placeholder="only for a meter in dBm"' : '') + no + '></label>'; }).join('') + '</div></details>';
  }
  /** The tests of an ODF's (or a Dummy NAP's) ports: here: the connections that start or end there. */
  function html(id, here) {
    if (!LT || !here.length) return ''; var s = S(), h = '<div class="wh" id="ltHead">Tests and loss budget <span class="m">OTDR · power meter</span></div><div class="ltwrap">';
    here.forEach(function (cn) { h += card(cn, id, s.open[cn.id] != null ? s.open[cn.id] : here.length === 1); }); h += vals(); if (C.canHost('sheets')) h += '<div class="btnrow"><button type="button" class="btn sm" data-lt="xls">Excel: budgets and tests</button></div>'; return h + '</div>';
  }
  /* ---- the photos of the meter: always taken (the owner: "always camera"); a computer shows them ---- */
  function photosOf(k) { return k ? ((ST.A.photos || {})['rd:' + k] || []) : []; }
  function canPh() { return !ST.viewOnly && C.canHost('addPhoto') && touch(); }
  function camBtn(q, r, ph) { var k = r && r.fp ? r.from : q.key; if (ph.length) return '<button type="button" class="ltph has" data-lt="photo" data-v="' + esc(k) + '" aria-label="Photo of the meter at ' + esc(portName(k)) + '">' + CAM + '</button>'; return canPh() && !(r && r.fp) ? '<button type="button" class="ltph" data-lt="cam" data-v="' + esc(q.key) + '" aria-label="Take a photo of the meter at port ' + q.port + '">' + CAM + '</button>' : ''; }
  var PH = null; function pick() { var e = document.getElementById('ltCam'); if (e) return e; e = document.createElement('input'); e.type = 'file'; e.id = 'ltCam'; e.accept = 'image/*'; e.setAttribute('capture', 'environment'); e.hidden = true; e.addEventListener('change', function () { var f = this.files && this.files[0]; take(f); this.value = ''; }); document.body.appendChild(e); return e; }
  function take(f) {
    var w = PH; PH = null; if (!f || !w) return; if (f.lastModified > 0 && f.lastModified < w.at - 90000) { window.UI.toast('That is an older picture. Take a new photo of the meter with the camera.', 'bad'); return; }
    window.UIph.add('rd:' + w.key, [f]).then(function (ok) { var L = ok && photosOf(w.key), x = L && L[L.length - 1]; if (!x || !C.canHost('opmRead')) return; return C.HOST.opmRead(x.id, R().wl).then(function (g) { if (g && g.v != null && !g.low) { GOT[w.key] = { v: g.v, u: g.u || 'dB' }; again(); } }); }).catch(function () { /* the photo stays; its number is typed */ });
  }
  function again() { var b = document.getElementById('pbody'), y = b ? b.scrollTop : 0; window.UIpanel.renderPanel(); if (b) b.scrollTop = y; }

  /* ---- what is typed: one Undo step each; the field after it keeps the keyboard ---- */
  function change(what, fn, say) { var e = document.activeElement, q = e && e.getAttribute && (e.getAttribute('data-ltv') || e.getAttribute('data-ltr')) ? [e.getAttribute('data-ltv'), e.getAttribute('data-ltr'), e.getAttribute('data-i'), e.getAttribute('data-cn')] : null, b = document.getElementById('pbody'), y = b ? b.scrollTop : 0; C.change(what, fn, { say: say, only: true }); if (b) b.scrollTop = y; if (q) [].slice.call(document.querySelectorAll('#pbody [data-ltv], #pbody [data-ltr]')).some(function (n) { if (n.getAttribute('data-ltv') !== q[0] || n.getAttribute('data-ltr') !== q[1] || n.getAttribute('data-i') !== q[2] || n.getAttribute('data-cn') !== q[3]) return false; n.focus({ preventScroll: true }); if (n.select && n.type === 'text') n.select(); return true; }); }
  /** Readings put on ports: L: [{ q (rowsOf), o, p }] (null: as it is); the copy at the other end with them. */
  function write(cn, L, say) {
    var s = S(); change('readings', function () {
      var Rd = ST.A.read || {}; L.forEach(function (x) { Rd = LT.put(Rd, x.q.key, { o: x.o, p: x.p, date: s.date || today() }, 1); });
      ST.A.read = Rd; tested(cn); }, say);
  }
  /** The connection's own line (A.ctest: the drawings and its page) from its ports' readings. */
  function tested(cn) { var t = LT.sum(rowsOf(cn).map(function (q) { return LT.at(ST.A.read, q.key || q.far, q.key ? q.far : ''); })); ST.A.ctest = Object.assign({}, ST.A.ctest); if (t) ST.A.ctest[cn.key] = t; else delete ST.A.ctest[cn.key]; }
  function typed(e) {
    var w = e.getAttribute('data-ltv'), s = S(), cn = ST.connBy[e.getAttribute('data-cn')], id = e.getAttribute('data-at'), i = e.getAttribute('data-i'), t = e.value.trim(), P = LT.parse(t); if (w === 'd') { s.date = e.value; return; } if (!cn) return;
    if (t && P.v == null) { window.UI.toast('That is not a number', 'bad'); again(); return; } var rows = rowsOf(cn, id), L = i === 'all' ? rows : [rows[+i]], one = L[0], was = LT.at(ST.A.read, one.key, one.far) || {}, old = LT.parse(w === 'o' ? was.otdr : was.opm).u, known = w === 'o' ? /^(km|m)$/i : /^dbm?$/i;
    if (P.u && !known.test(P.u)) { window.UI.toast('Type the ' + (w === 'o' ? 'length in km or m' : 'reading in dB or dBm'), 'bad'); again(); return; } var u = P.u ? (/^dbm$/i.test(P.u) ? 'dBm' : /^db$/i.test(P.u) ? 'dB' : P.u.toLowerCase()) : i !== 'all' && old ? old : s[w === 'o' ? 'km' : 'db'];
    var v = P.v == null ? '' : (w === 'o' ? Math.abs(P.v) : u === 'dBm' ? -Math.abs(P.v) : Math.abs(P.v)) + ' ' + u; if (i === 'all' && !v) return; if (!v && (w === 'o' ? was.fo : was.fp)) { window.UI.toast('It is copied from ' + portName(was.from) + ': take it off there.', 'bad'); again(); return; } var far = one.far ? nm(one.farAt) : '', own = L.filter(function (q) { var f = (ST.A.read || {})[q.far]; return f && !!(w === 'o' ? f.otdr : f.opm); }).length;
    write(cn, L.map(function (q) { return w === 'o' ? { q: q, o: v } : { q: q, p: v }; }), v ? (L.length > 1 ? many(L.length, 'port') : 'P' + one.port) + ': ' + v + (far && own < L.length ? ', also on ' + far + (own ? ' (' + own + ' there have their own)' : '') : far && own ? '. ' + far + ' has its own reading: kept' : '') : 'P' + one.port + ': reading taken off');
  }
  function rate(e) { var k = e.getAttribute('data-ltr'), o = R(), v = LT.num(e.value); if (k === 'ref') o.ref = v == null ? null : -Math.abs(v) === 0 ? 0 : v; else if (v == null) o[k] = LT.RATES[k]; else o[k] = k === 'wl' ? v : Math.abs(v); var own = LT.ratesOwn(LT.rates(o)); change('loss values', function () { if (own) ST.A.loss = own; else delete ST.A.loss; }, 'Loss values kept for this project'); }
  function act(a, el) {
    var v = el.getAttribute('data-v'), s = S(), cn = ST.connBy[el.getAttribute('data-cn')], id = el.getAttribute('data-at');
    if (a === 'unit') { s[el.getAttribute('data-k')] = v; again(); return; } if (a === 'tested') { window.UIpanel.legAct('state', v, 'tested'); return; } if (a === 'photo') { window.UIph.view('rd:' + v, 0); return; } if (a === 'cam') { PH = { key: v, at: Date.now() }; pick().click(); return; } if (a === 'xls') { xls(); return; }
    if (a === 'use' && cn) { var q = rowsOf(cn, id)[+v], g = GOT[q.key]; if (!g) return; delete GOT[q.key]; write(cn, [{ q: q, p: (g.u === 'dBm' ? -1 : 1) * Math.abs(g.v) + ' ' + g.u }], 'P' + q.port + ': the number on the photo'); }
  }
  function xls() {
    var J = ST.ctx.J.conns, t = ST.model && ST.model.title || {}, built = ST.set.stage === 'built', base = String(t.dwgNo || t.site || 'SPLICING').replace(/[^A-Za-z0-9_-]+/g, '_').slice(0, 60) + '_' + (built ? 'AS-BUILT' : 'AS-PLAN') + '_loss_and_tests';
    var T = J.filter(function (cn) { return cn.st !== 'future'; }).map(function (cn) { var w = wayOf(cn); return { no: cn.no, name: C.cap1(cn.label), a: nm(cn.start), b: nm(cn.end), w: w, rows: rowsOf(cn).map(function (q) { var k = q.key || q.far, r = LT.at(ST.A.read, k, q.key ? q.far : ''); return { pa: q.port, pb: q.farPort, f: q.f, r: r, at: r && !LT.empty(r) && r.e ? portAt(r.from || k) : '' }; }) }; });
    Promise.resolve(C.HOST.sheets(base + '.xlsx', LT.sheets(T, ST.A.loss, { name: t.site || '', built: built }))).then(function (r) { if (r && r.ok === false) window.UI.toast('Not saved: ' + (r.msg || 'try again'), 'bad'); else { ST.lastExport = { name: base + '.xlsx', bytes: (r && r.bytes) || 0, kind: 'xlsx' }; window.UI.toast('Exported: ' + base + '.xlsx'); } }, function (e) { window.UI.toast('Not saved: ' + ((e && e.message) || 'try again'), 'bad'); });
  }
  function portAt(k) { return /\|\d+$/.test(k) ? portName(k) : ''; }
  document.addEventListener('change', function (e) { var t = e.target; if (!t || !t.getAttribute || ST.viewOnly) return; if (t.getAttribute('data-ltv')) setTimeout(function () { typed(t); }, 0); else if (t.getAttribute('data-ltr')) setTimeout(function () { rate(t); }, 0); });
  document.addEventListener('click', function (e) { var b = e.target && e.target.closest && e.target.closest('[data-lt]'); if (!b || b.disabled) return; e.preventDefault(); act(b.getAttribute('data-lt'), b); });
  document.addEventListener('keydown', function (e) { var t = e.target; if (e.key !== 'Enter' || !t || !t.getAttribute || !t.getAttribute('data-ltv') || t.type !== 'text') return; e.preventDefault(); var L = [].slice.call(document.querySelectorAll('#pbody [data-ltv="' + t.getAttribute('data-ltv') + '"][data-cn="' + t.getAttribute('data-cn') + '"]')), n = L[L.indexOf(t) + 1]; if (n) n.focus(); else t.blur(); });
  document.addEventListener('toggle', function (e) { var k = e.target && e.target.getAttribute && e.target.getAttribute('data-ltc'), s; if (!k) return; s = S(); if (k === '@vals') { s.vals = e.target.open; return; } if (!!s.open[k] === e.target.open && s.open[k] != null) return; var had = !!e.target.querySelector('.ltb'); s.open[k] = e.target.open; if (e.target.open && !had) again(); }, true);
  window.UItest = { html: html, line: line, wayOf: wayOf, rowsOf: rowsOf, read: read, write: write, tested: tested };
})();
