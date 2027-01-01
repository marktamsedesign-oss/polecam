/* The splicing pages (CORE, ACCESS and ODN) · the test of one ODF port, opened by a double-click or a double-tap on the port (beta 8.0, the owner, 31 Dec 2026, photo 2: "on the access OPM and OTDR, can you allow for the ODF ports to be double clicked (computer and
   mobile) to trigger from to add OPM and OTDR results with picture for OPM or Picture/PDF on a OTDR. the test is not limited to the Port being use by the project but the app should allow user other ports test as needed or if available").
   One window for the three network types. What it reads and writes is the page's own (use(D)); the rules of a reading are modules/splice/linktest.js. The readings: A.read['<point>|<port>']; the files: A.photos['rd:<point>|<port>'] (the meter) and
   ['ot:<point>|<port>'] (the OTDR: pictures; (beta 8.1, the owner, 31 Dec 2026: "remove pdf, otdr only accepts picture") a PDF put there in beta 8.0 can still be opened and deleted), kept by the app as every photo of the splicing (menus.js UIph).
     D: { ports(id): how many, info(id, p): { name, sub, key, far, farName, lines: [html], budget }, readings(): A.read, put(id, p, { o, p, date }, say), unit(k) / setUnit(k, u): km | m, dB | dBm, undoN(), undo(), ro(): view only, wl(): the wavelength, after(): draw the page again, drop(): let go what the first tap picked } */
(function () {
  'use strict';
  var LT = window.GeLinkTest, D = null, O = null, L = null, GOT = {}, DBL = 380, WANT = null;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var $ = function (id) { return document.getElementById(id); }, C = function () { return window.UIcore; }, toast = function (t, k) { window.UI.toast(t, k); };
  var touch = function () { try { return window.matchMedia('(pointer:coarse)').matches; } catch (e) { return false; } }, today = function () { var d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  var files = function (k, key) { return key && window.UIph ? window.UIph.list(k + ':' + key) : []; }, canAdd = function () { return D && !D.ro() && C().canHost('addPhoto'); };

  /* ---- a tap, or the first of two? ---- */
  /* (the time of the tap itself: what the first one changed can take longer to draw than the time between two taps) */
  function clock() { var e = window.event; return e && /click|touch|pointer|mouse|key/.test(e.type || '') && e.timeStamp > 0 ? e.timeStamp : performance.now(); }
  /** A tap on port p of the ODF id. act: what one tap does; hold: it asks something or moves the page, so it waits until no second tap can come. The second tap takes back what the first one did and opens the test. */
  function tap(id, p, act, hold) {
    var now = clock(), f = L, e = window.event || {}; if (f && f.id === id && f.p === p && now - f.t <= DBL) { second(f); return; }
    L = f = { id: id, p: p, t: now, n: D ? D.undoN() : 0, held: !!hold, x: +e.clientX || 0, y: +e.clientY || 0 }; if (hold) f.to = setTimeout(function () { if (L === f) L = null; act(); }, DBL); else act();
  }
  function second(f) { L = null; clearTimeout(f.to); if (!f.held) while (D.undoN() > f.n) { if (!D.undo()) break; } if (D.drop) D.drop(); var m = $('toast'); if (m) m.hidden = true; open(f.id, f.p); } /* (what the first tap said is not so any more) */
  /* (what the first tap did can move the port away from under the finger: the second tap of a double-tap is the one at the same spot, whatever is there now) */
  window.addEventListener('click', function (e) { var f = L; if (!f || O || !f.x || clock() - f.t > DBL || Math.hypot(e.clientX - f.x, e.clientY - f.y) > 24) return; e.preventDefault(); e.stopImmediatePropagation(); second(f); }, true);
  /** Was the port just tapped once, and may a second tap still come? (what would move the page waits for it) */
  function pending(id, p) { return touch() && !!(L && L.id === id && L.p === p && performance.now() - L.t < DBL * 3); }
  /* (what waits for a second tap is let go once the user goes on: a key, a tap or something typed. Else it took the cursor back to the first box from the one the user was in) */
  var WENT = 0; ['pointerdown', 'keydown', 'input'].forEach(function (k) { window.addEventListener(k, function () { WENT++; }, true); });
  /* (only for a finger: a box ready brings the keyboard up between the two taps. A mouse's second click is known by its place (above), so nothing waits) */
  function later(id, p, fn) { var w = WENT; setTimeout(function () { if (w === WENT && !(O && O.id === id)) fn(); }, touch() ? DBL + 20 : 0); }

  /* ---- what the grid and the lists show of a port ---- */
  /** { n: readings here, files }: is something kept at this port itself? */
  function has(id, p) { var k = id + '|' + p, r = ((D && D.readings()) || {})[k]; return { n: r && !LT.empty(r) ? 1 : 0, f: files('rd', k).length + files('ot', k).length }; }
  /** Every port of an ODF with a reading or a file of its own: [port]. */
  function tested(id) { var A = (D && D.readings()) || {}, P = {}, add = function (k, pre) { if (k.indexOf(pre + id + '|') !== 0) return; var p = +k.slice((pre + id + '|').length); if (p > 0) P[p] = 1; }; Object.keys(A).forEach(function (k) { if (!LT.empty(A[k])) add(k, ''); }); Object.keys((C().ST.A || {}).photos || {}).forEach(function (k) { if (files(k.slice(0, 2), k.slice(3)).length) { add(k, 'rd:'); add(k, 'ot:'); } }); return Object.keys(P).map(Number).sort(function (a, b) { return a - b; }); }
  /** A port's test in a few words. */
  function say(id, p) { var k = id + '|' + p, r = ((D && D.readings()) || {})[k] || {}, a = files('rd', k).length, b = files('ot', k), pdf = b.filter(function (x) { return x.t === 'pdf'; }).length, W = []; if (r.otdr) W.push('OTDR ' + r.otdr); if (r.opm) W.push('OPM ' + r.opm); if (a) W.push(a + (a > 1 ? ' photos of the meter' : ' photo of the meter')); if (b.length - pdf) W.push((b.length - pdf) + (b.length - pdf > 1 ? ' OTDR pictures' : ' OTDR picture')); if (pdf) W.push(pdf + ' OTDR PDF' + (pdf > 1 ? 's' : '')); if (r.date) W.push('tested ' + r.date); return W.join(' · '); }

  /* ---- the window ---- */
  function open(id, p) { if (!D || !(p > 0)) return; O = { id: id, p: +p, date: '', from: document.activeElement }; var e = $('ptw'); if (!e) { e = document.createElement('div'); e.id = 'ptw'; e.className = 'ovl ptw'; document.body.appendChild(e); e.addEventListener('mousedown', function (x) { if (x.target === e) close(); }); } e.hidden = false; draw(); var f = !touch() && e.querySelector('input:not([disabled])'); if (f) f.focus(); }
  function close() { var e = $('ptw'); if (!O) return false; var a = document.activeElement; if (a && e && e.contains(a) && a.blur) a.blur(); O = null; if (e) { e.hidden = true; e.innerHTML = ''; } if (D && D.after) D.after(); return true; }
  function seg(k, U, v, no) { return '<span class="ltu" role="group" aria-label="' + (k === 'km' ? 'The length is in' : 'The meter shows') + '">' + U.map(function (u) { return '<button type="button" data-pt="unit" data-k="' + k + '" data-v="' + u + '" aria-pressed="' + (v === u) + '"' + no + '>' + u + '</button>'; }).join('') + '</span>'; }
  function thumbs(k, key, own, no) { var F = files(k, key); return F.map(function (x, j) { return '<button type="button" class="pht' + (x.t === 'pdf' ? ' pdf' : '') + '" data-pt="see" data-v="' + esc(k + ':' + key + '~' + j) + '" title="' + (x.t === 'pdf' ? esc(x.nm || 'PDF') + ': open it' : 'Open it') + '" aria-label="' + (x.t === 'pdf' ? 'PDF ' + esc(x.nm || '') : 'Picture ' + (j + 1)) + '"><img alt="" data-phid="' + esc(x.id) + '">' + (x.t === 'pdf' ? '<span>PDF</span>' : '') + '</button>'; }).join(''); }
  /* (beta 8.1, the owner: "put a photo [logo] instead of text and make a clean look for it") a picture is added with one round camera button beside the test's name; the pictures stand under the box, only when there are any. The OTDR's: the phone asks camera or files (a trace is often a
     screen saved by the tester); the meter's on a phone: the camera only, as before */
  var CAM = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l1.6-2.4h6.8L17 8h3a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 20 19H4a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 4 8z"/><circle cx="12" cy="13.2" r="3.4"/></svg>';
  function head(k, t, w, add, T) { return '<div class="pth"><h3>' + t + '</h3>' + (add ? '<button type="button" class="ptcam" data-pt="' + (T && k === 'rd' ? 'cam' : 'pick') + '" data-k="' + k + '" title="' + w + '" aria-label="' + w + '">' + CAM + '</button>' : '') + '</div>'; }
  function pics(k, key, far, f) { var h = thumbs(k, key) + (f && !files(k, key).length ? thumbs(k, far) : ''); return h ? '<div class="ptf">' + h + '</div>' : ''; }
  function draw() {
    if (!O || !D) return; var e = $('ptw'), I = D.info(O.id, O.p), key = I.key, r = LT.at(D.readings(), key, I.far), no = D.ro() ? ' disabled' : '', o = LT.parse(r && r.otdr), p = LT.parse(r && r.opm), uo = r && r.otdr ? (o.u || 'km') : D.unit('km'), up = r && r.opm ? (p.u || 'dB') : D.unit('db'), n = D.ports(O.id), add = canAdd(), T = touch(), g = GOT[key];
    var v = function (z, m) { return z.v == null ? '' : m ? String(-Math.abs(z.v)) : String(z.v); }, inp = function (w, val, u, l) { return '<label class="lti' + (val === '' ? ' none' : '') + '" data-u="' + esc(u) + '"><input type="text" inputmode="decimal" autocomplete="off" enterkeyhint="done" data-ptv="' + w + '" value="' + esc(val) + '" aria-label="' + l + '"' + no + '></label>'; };
    var cp = function (f) { return f ? '<small class="ptn">Copied from ' + esc(I.farName) + '</small>' : ''; }, btn = function (a, t, x) { return '<button type="button" class="btn sm" data-pt="' + a + '"' + (x || '') + '>' + t + '</button>'; };
    var use = g && !no && !(r && r.opm && Math.abs(Math.abs(p.v) - Math.abs(g.v)) < 0.0051) ? '<div class="ptuse">' + btn('use', 'Use −' + Math.abs(g.v).toFixed(2) + ' ' + esc(g.u), '') + '<small>from the photo</small></div>' : '';
    var at = e.querySelector('.dlg'), y = at ? at.scrollTop : 0;
    e.innerHTML = '<div class="dlg ptd" role="dialog" aria-modal="true" aria-labelledby="ptT"><button class="x" type="button" data-pt="close" aria-label="Close">✕</button><h2 id="ptT">Port ' + O.p + ' · ' + esc(I.name) + '</h2><p class="sub mut">' + esc(I.sub) + '</p>' +
      '<section class="pts" data-s="o">' + head('ot', 'OTDR', 'Add a picture of the OTDR at port ' + O.p, add, T) + '<div class="ptr"><span>Length</span>' + inp('o', v(o), uo, 'OTDR length of port ' + O.p) + seg('km', ['km', 'm'], uo, no) + '</div>' + cp(r && r.fo) + pics('ot', key, I.far, r && r.fo) + '</section>' +
      '<section class="pts" data-s="p">' + head('rd', 'Power meter (OPM)', 'Add a picture of the power meter at port ' + O.p, add, T) + '<div class="ptr"><span>Reading</span>' + inp('p', v(p, /^dbm$/i.test(up)), up, 'Power meter reading of port ' + O.p) + seg('db', ['dB', 'dBm'], up, no) + '</div>' + cp(r && r.fp) + use + pics('rd', key, I.far, r && r.fp) + '</section>' +
      (I.lines && I.lines.length ? '<section class="pts" data-s="b">' + I.lines.join('') + '</section>' : '') + '<label class="ptdt">Tested on<input type="date" data-ptv="d" value="' + esc((r && r.date) || O.date || today()) + '"' + no + '></label>' +
      '<div class="btnrow ptnav"><button type="button" class="btn" data-pt="go" data-v="-1"' + (O.p > 1 ? '' : ' disabled') + '>‹ Port ' + (O.p > 1 ? O.p - 1 : '') + '</button><button type="button" class="btn" data-pt="go" data-v="1"' + (O.p < n ? '' : ' disabled') + '>Port ' + (O.p < n ? O.p + 1 : '') + ' ›</button><button type="button" class="btn primary" data-pt="close">Done</button></div></div>';
    var d = e.querySelector('.dlg'); if (d) d.scrollTop = y; if (window.UIph) window.UIph.fill();
  }
  function typed(t) {
    var w = t.getAttribute('data-ptv'), I = D.info(O.id, O.p), was = LT.at(D.readings(), I.key, I.far) || {}, x = t.value.trim(), P = LT.parse(x), date = was.date && !was.fo && !was.fp ? was.date : O.date || today(); if (w === 'd') { O.date = t.value; if (!LT.empty(D.readings()[I.key])) D.put(O.id, O.p, { date: t.value }, 'P' + O.p + ': tested on ' + t.value); return; }
    var known = w === 'o' ? /^(km|m)$/i : /^dbm?$/i; if (x && P.v == null) { toast('That is not a number', 'bad'); draw(); return; } if (P.u && !known.test(P.u)) { toast('Type the ' + (w === 'o' ? 'length in km or m' : 'reading in dB or dBm'), 'bad'); draw(); return; }
    var old = LT.parse(w === 'o' ? was.otdr : was.opm).u, u = P.u ? (/^dbm$/i.test(P.u) ? 'dBm' : /^db$/i.test(P.u) ? 'dB' : P.u.toLowerCase()) : old || D.unit(w === 'o' ? 'km' : 'db'); if (!x && (w === 'o' ? was.fo : was.fp)) { toast('It is copied from ' + I.farName + ': take it off there.', 'bad'); draw(); return; }
    set(w, P.v, u, date);
  }
  function set(w, n, u, date) { var v = n == null ? '' : (w === 'o' ? Math.abs(n) : u === 'dBm' ? -Math.abs(n) : Math.abs(n)) + ' ' + u, t = { date: date }; t[w] = v; D.put(O.id, O.p, t, 'P' + O.p + ': ' + (v || 'reading taken off')); draw(); }
  /* ---- its pictures: from the camera or the device ---- */
  function input(kind, cam) { var id = 'ptIn', e = $(id); if (e) e.remove(); e = document.createElement('input'); e.type = 'file'; e.id = id; e.hidden = true; e.accept = 'image/*'; if (cam) e.setAttribute('capture', 'environment'); else e.multiple = kind === 'ot'; e.addEventListener('change', function () { var F = [].slice.call(e.files || []); e.value = ''; take(F); }); document.body.appendChild(e); return e; }
  function take(F) {
    var w = WANT; WANT = null; if (!w || !F.length) return Promise.resolve(false); if (w.cam && F[0].lastModified > 0 && F[0].lastModified < w.at - 90000) { toast('That is an older picture. Take a new one with the camera.', 'bad'); return Promise.resolve(false); }
    return window.UIph.add(w.k + ':' + w.key, F).then(function (ok) { if (O) draw(); if (!ok || w.k !== 'rd' || !C().canHost('opmRead')) return ok; var X = files('rd', w.key), x = X[X.length - 1]; return !x ? ok : C().HOST.opmRead(x.id, D.wl()).then(function (g) { if (g && g.v != null && !g.low) { GOT[w.key] = { v: g.v, u: g.u || 'dB' }; if (O) draw(); } return ok; }, function () { return ok; }); });
  }
  function act(a, el) {
    var v = el.getAttribute('data-v'), k = el.getAttribute('data-k'); if (a === 'close') { close(); return; } if (a === 'go') { var n = O.p + +v; if (n > 0 && n <= D.ports(O.id)) { O.p = n; draw(); var d = $('ptw').querySelector('.dlg'); if (d) d.scrollTop = 0; } return; }
    if (a === 'see') { var q = v.lastIndexOf('~'); window.UIph.view(v.slice(0, q), +v.slice(q + 1)); return; } var I = D.info(O.id, O.p);
    if (a === 'unit') { var r = LT.at(D.readings(), I.key, I.far) || {}, w = k === 'km' ? 'o' : 'p', t = w === 'o' ? r.otdr : r.opm, P = LT.parse(t), f = w === 'o' ? r.fo : r.fp; D.setUnit(k, v); if (t && !f && P.u !== v) set(w, w === 'o' ? (v === 'm' ? P.v * 1000 : P.v / 1000) : P.v, v, r.date || today()); else draw(); return; }
    if (a === 'cam' || a === 'pick') { WANT = { k: k, key: I.key, cam: a === 'cam', at: Date.now() }; input(k, a === 'cam').click(); return; }
    if (a === 'use') { var g = GOT[I.key]; delete GOT[I.key]; if (g) set('p', g.v, g.u, today()); }
  }
  document.addEventListener('click', function (e) { var b = O && e.target && e.target.closest && e.target.closest('#ptw [data-pt]'); if (!b || b.disabled) return; e.preventDefault(); e.stopPropagation(); act(b.getAttribute('data-pt'), b); }, true);
  document.addEventListener('change', function (e) { var t = e.target; if (!O || !t || !t.getAttribute || !t.getAttribute('data-ptv')) return; e.stopPropagation(); if (!D.ro()) typed(t); }, true);
  document.addEventListener('keydown', function (e) { if (!O || !$('ovl') || !$('ovl').hidden) return; if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } else if (e.key === 'Enter' && e.target && e.target.getAttribute && e.target.getAttribute('data-ptv')) { e.preventDefault(); e.stopImmediatePropagation(); e.target.blur(); } else if ($('ptw').contains(e.target) || (e.ctrlKey || e.metaKey)) e.stopPropagation(); }, true);
  window.UIport = { use: function (d) { D = d; }, tap: tap, pending: pending, later: later, open: open, close: close, isOpen: function () { return !!O; }, draw: draw, has: has, tested: tested, say: say, files: files, take: function (k, key, F) { WANT = { k: k, key: key, at: Date.now() }; return take(F); } };
})();
