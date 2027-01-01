/* G-eSAA · Splicing details · the whole splicing in one piece (beta 8.2), one file for CORE, ACCESS and the ODN.
   The owner, 1 Jan 2027: "can you create a page ( not part of pdf export) for single line diagram and detailed splicing that shows the whole splicings without slices and only shows fiber continuously both for the single line
   diagram and on a detailed one. this is important as a reference by the user if needed on the implem because the user can now clearly see all details continuously."
     UIwhole.use({ model(): what Splice.build draws, view(): 'sld' | 'det', name(): the file's name, deliver(name, data, kind), toast(text, bad) })
       with the link highlighter (beta 8.4; the owner, 1 Jan 2027: "on the link highligther, can you allow it also on the Whole Splicing?"): lit(D, view): what is lit, on the whole drawing D ({ L: lines, F: signs, Z: boxes, color, name, sub }, or null),
       tap(D, view, x, y, tol): what is at a point of it (mm, y up) is lit (true), drop(): let go of it, closed(): the sheets show it from here on. One link at a time, the same one on the sheets, the Map and the Drawing
     UIwhole.open(view), .close() (true: it was open), .back() (what is lit let go of first), .isOpen(), .mark() (what is lit drawn again), .state (for the tests)
   It only reads: the drawing is Splice.whole's (../splice.js; an ODN's ../../odn/spldraw.js). Dragged with a finger or the mouse; zoomed about the pointer, the two fingers or a double tap: while it moves the drawing is one
   picture, at rest it is drawn sharp. */
(function () {
  'use strict';
  var H = null, W = null; /* W: { el, svg, view, w, h (mm), x, y (mm at the window's corner), k (px per mm), d: { sld, det } } */
  var KMAX = 14, ico = function (id) { return '<svg class="i" aria-hidden="true"><use href="#' + id + '"/></svg>'; };
  var stageOf = function () { return W.el.querySelector('.whs'); }, size = function () { var s = stageOf(); return [s.clientWidth || 1, s.clientHeight || 1]; };
  var fitK = function () { var s = size(); return Math.min((s[0] - 8) / W.w, (s[1] - 8) / W.h); };
  function bound() { var s = size(), kf = fitK(); W.k = Math.max(Math.min(kf, KMAX), Math.min(KMAX, W.k)); var vw = s[0] / W.k, vh = s[1] / W.k, m = 24 / W.k; /* (never off its sheet; one smaller than the window: in its middle) */
    W.x = vw >= W.w + 2 * m ? (W.w - vw) / 2 : Math.max(-m, Math.min(W.w - vw + m, W.x)); W.y = vh >= W.h + 2 * m ? (W.h - vh) / 2 : Math.max(-m, Math.min(W.h - vh + m, W.y)); }
  /* at rest: the window on the drawing. Moving: the same picture moved and scaled (from what was drawn last: W.at) */
  function rest() { if (!W) return; clearTimeout(W.t); bound(); var s = size(); W.svg.style.transform = ''; widths(); W.svg.setAttribute('viewBox', [W.x, W.y, s[0] / W.k, s[1] / W.k].map(function (v) { return Math.round(v * 1000) / 1000; }).join(' ')); W.at = { x: W.x, y: W.y, k: W.k }; }
  function move(wait) { bound(); var a = W.at, z = W.k / a.k; W.svg.style.transform = 'translate(' + (a.x - W.x) * W.k + 'px,' + (a.y - W.y) * W.k + 'px) scale(' + z + ')'; clearTimeout(W.t); if (wait) W.t = setTimeout(rest, wait); }
  function zoom(f, px, py, wait) { var r = stageOf().getBoundingClientRect(), x = px - r.left, y = py - r.top, mx = W.x + x / W.k, my = W.y + y / W.k; W.k = Math.max(Math.min(fitK(), KMAX), Math.min(KMAX, W.k * f)); W.x = mx - x / W.k; W.y = my - y / W.k; move(wait || 0); }
  function fit() { W.k = fitK(); W.x = W.y = 0; rest(); }
  function show(view) {
    W.view = view === 'det' ? 'det' : 'sld'; W.el.querySelectorAll('[data-wv]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-wv') === W.view)); }); var s = stageOf(), D = W.d[W.view];
    if (!D) { try { D = W.d[W.view] = window.Splice.whole(H.model(), W.view); } catch (e) { s.innerHTML = '<p class="whn">It could not be drawn here: ' + String(e.message || e).replace(/[<&]/g, '') + '</p>'; W.svg = null; return; } }
    W.w = D.w; W.h = D.h; s.innerHTML = window.Splice.toSVG(D); W.svg = s.querySelector('svg'); W.svg.setAttribute('role', 'img'); W.svg.setAttribute('aria-label', D.name + ', in one piece'); W.svg.setAttribute('preserveAspectRatio', 'xMinYMin meet'); W.at = null; fit(); mark();
  }
  /* ---- the link highlighter: the lit way over the drawing, in the drawing itself, so that it moves and zooms with it; as on an ODN's sheets: a soft band, a moving dash, the signs and the boxes it reaches ---- */
  function widths() { var k = W.k, m = Math.max(2 / k, Math.min(0.7, 6 / k)), s = W.svg.style; s.setProperty('--lb', Math.max(5 / k, Math.min(1.5, 14 / k)).toFixed(3) + 'px'); s.setProperty('--lm', m.toFixed(3) + 'px'); s.setProperty('--ld', (m * 3.4).toFixed(3) + 'px'); s.setProperty('--lg', (m * 2.3).toFixed(3) + 'px'); s.setProperty('--lp', (-m * 5.7).toFixed(3) + 'px'); }
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }, HINT = true;
  function bar(q) { var b = W.el.querySelector('.whb'); clearTimeout(W.ht); if (!q && HINT && H.tap) { HINT = false; b.innerHTML = '<span class="t"><small>Tap a NAP, a port or a fiber: its link is lit</small></span>'; b.hidden = false; W.ht = setTimeout(function () { b.hidden = true; }, 5000); return; } b.hidden = !q; if (q) HINT = false; b.innerHTML = q ? '<span class="t"><b>' + esc(q.name) + '</b><small>' + esc(q.sub) + '</small></span><button type="button" class="btn sm" data-wa="unlit" aria-label="Let go of it">✕</button>' : ''; }
  function mark() {
    if (!W) return; var s = W.svg, o = s && s.querySelector('.whl'), q = null; if (o) o.remove(); try { q = s && H.lit ? H.lit(W.d[W.view], W.view) : null; } catch (e) { q = null; /* (the drawing is there all the same) */ } W.on = !!q; W.lines = q ? q.L.length : 0; bar(q); if (!q) return;
    var h = W.h, f = function (v) { return Math.round(v * 100) / 100; }, pt = function (P) { return P.map(function (a) { return f(a[0]) + ',' + f(h - a[1]); }).join(' '); }, sh = function (c) { return function (p) { return p.c ? '<circle class="d" cx="' + f(p.c[0]) + '" cy="' + f(h - p.c[1]) + '" r="' + f(p.r + 0.15) + '"/>' : '<polygon class="' + c + '" points="' + pt(p) + '"/>'; }; };
    s.insertAdjacentHTML('beforeend', '<g class="whl" aria-hidden="true" style="--fc:' + esc(q.color || '#1f5fd6') + '">' + (q.Z || []).map(sh('z')).join('') + (q.F || []).map(sh('s')).join('') + ['b', 'm'].map(function (c) { return q.L.map(function (P) { return '<polyline class="' + c + '" points="' + pt(P) + '"/>'; }).join(''); }).join('') + '</g>');
  }
  function unlit() { clearTimeout(W.off); H.drop(); mark(); }
  function lightAt(px, py, touch) { if (!W || !W.svg || !H.tap) return; var r = stageOf().getBoundingClientRect(), hit = H.tap(W.d[W.view], W.view, W.x + (px - r.left) / W.k, W.h - (W.y + (py - r.top) / W.k), (touch ? 13 : 7) / W.k); clearTimeout(W.off); if (hit) mark(); else if (W.on) W.off = setTimeout(function () { if (W) unlit(); }, 340); /* (on empty paper: let go, unless it was the first tap of a double one) */ }
  function bind() {
    var s = stageOf(), P = new Map(), last = null, tap = null, Z = window.GeZoom, glide = Z ? Z.glide({ step: function (dz, x, y) { if (W && W.svg) zoom(Math.pow(2, dz), x, y); }, end: rest }) : null;
    var mid = function () { var A = Array.from(P.values()), a = A[0], b = A[1] || a; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: A[1] ? Math.hypot(a.x - b.x, a.y - b.y) || 1 : 0 }; };
    var go = (Z ? Z.frame : function (f) { return f; })(function () { if (!W || !W.svg || !P.size || !last) return; var m = mid(); W.x -= (m.x - last.x) / W.k; W.y -= (m.y - last.y) / W.k; if (m.d && last.d) zoom(m.d / last.d, m.x, m.y); else move(); last = m; });
    s.addEventListener('pointerdown', function (e) { if (!W.svg || (e.pointerType === 'mouse' && e.button > 1)) return; P.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { s.setPointerCapture(e.pointerId); } catch (x) { /* none */ } last = mid(); s.classList.add('on'); clearTimeout(W.t); clearTimeout(W.off);
      if (P.size === 1) { var t = Date.now(); if (tap && t - tap.t < 330 && Math.hypot(tap.x - e.clientX, tap.y - e.clientY) < 24) { tap = null; var far = W.k > fitK() * 3.2 || W.k > KMAX * 0.7; if (far) fit(); else { zoom(2.4, e.clientX, e.clientY); rest(); } last = mid(); } else tap = { t: t, x: e.clientX, y: e.clientY, b: e.button }; } else tap = null; });
    s.addEventListener('pointermove', function (e) { if (!P.has(e.pointerId)) return; P.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (tap && Math.hypot(tap.x - e.clientX, tap.y - e.clientY) > 8) tap = null; go(); });
    ['pointerup', 'pointercancel'].forEach(function (n) { s.addEventListener(n, function (e) { if (!P.delete(e.pointerId)) return; last = P.size ? mid() : null; if (!P.size) { s.classList.remove('on'); if (W && W.svg) rest(); if (n === 'pointerup' && tap && !tap.up && !tap.b && Date.now() - tap.t < 700) { tap.up = 1; lightAt(tap.x, tap.y, e.pointerType !== 'mouse'); } } }); });
    s.addEventListener('wheel', function (e) { if (!W.svg) return; e.preventDefault(); if (glide) glide.by(Z.stepOf(e, 0.26), e.clientX, e.clientY, Math.abs(e.deltaY) < 50); else { zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX, e.clientY, 120); } }, { passive: false });
    ['touchmove', 'gesturestart'].forEach(function (n) { s.addEventListener(n, function (e) { e.preventDefault(); }, { passive: false }); });
    W.el.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('button'); if (!b) return; e.stopPropagation(); var a = b.getAttribute('data-wa'), r = s.getBoundingClientRect(), c = [r.left + r.width / 2, r.top + r.height / 2];
      if (b.hasAttribute('data-wv')) show(b.getAttribute('data-wv')); else if (a === 'x') close(); else if (a === 'save') save(b); else if (!W.svg) return; else if (a === 'unlit') unlit(); else if (a === 'fit') fit(); else if (a === 'in' || a === 'out') { zoom(a === 'in' ? 1.5 : 1 / 1.5, c[0], c[1]); rest(); }
    });
    W.key = function (e) { if (!W) return; var k = e.key, st = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k]; if (k === 'Tab') { var B = [].slice.call(W.el.querySelectorAll('button')), i = B.indexOf(document.activeElement); e.preventDefault(); B[(i + (e.shiftKey ? B.length - 1 : 1)) % B.length].focus(); return; }
      if (k === 'Enter' || k === ' ') { e.stopPropagation(); return; } e.stopPropagation(); if (k === 'Escape') { e.preventDefault(); back(); return; } if (!W.svg) return; if (st) { var z = size(); W.x += st[0] * z[0] * 0.2 / W.k; W.y += st[1] * z[1] * 0.2 / W.k; rest(); } else if (k === '+' || k === '=' || k === '-') { var r = s.getBoundingClientRect(); zoom(k === '-' ? 1 / 1.5 : 1.5, r.left + r.width / 2, r.top + r.height / 2); rest(); } else if (k === '0') fit(); else return; e.preventDefault(); };
    window.addEventListener('keydown', W.key, true); W.size = function () { if (W && W.svg) { var k = W.k, was = W.was || 0; W.was = fitK(); if (was && Math.abs(k - was) < 1e-6) fit(); else rest(); } }; window.addEventListener('resize', W.size); W.was = fitK();
  }
  function open(view) {
    if (!H || W) return false; var d = document.createElement('div'), back = document.activeElement; d.className = 'whole'; d.id = 'whole'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'The whole splicing, in one piece');
    d.innerHTML = '<div class="whh"><button type="button" class="hbtn" data-wa="x" aria-label="Back to the splicing" title="Back to the splicing (Esc)"><span class="chv" aria-hidden="true">‹</span> <span class="lbl">Back</span></button><b class="wht">Whole splicing</b>' +
      '<span class="vseg v2" role="group" aria-label="Which drawing"><button type="button" data-wv="sld">' + ico('ce-splice') + 'Single line</button><button type="button" data-wv="det">' + ico('ce-list') + 'Detailed</button></span>' +
      '<button type="button" class="btn whsv" data-wa="save" title="Save or send both drawings as one file (a PDF of two large pages): it opens on any phone or computer, without the app">' + ico('ce-export') + '<span>Save file</span></button></div>' +
      '<div class="whs" tabindex="-1"></div><div class="whb" role="status" hidden></div><div class="whz" role="group" aria-label="Zoom"><button type="button" class="round" data-wa="in" aria-label="Zoom in" title="Zoom in (+)">' + ico('ce-zin') + '</button><button type="button" class="round" data-wa="out" aria-label="Zoom out" title="Zoom out (−)">' + ico('ce-zout') + '</button><button type="button" class="round" data-wa="fit" aria-label="The whole drawing" title="The whole drawing (0)">' + ico('ce-fit') + '</button></div>';
    document.body.appendChild(d); W = { el: d, d: {}, back: back, k: 1, x: 0, y: 0 }; bind(); show(view || H.view()); W.was = fitK(); d.querySelector('[data-wa="x"]').focus({ preventScroll: true }); return true;
  }
  /** The phone's Back and Esc: what is lit is let go of first, then the page closes. */
  function back() { if (!W) return false; if (W.on) { unlit(); return true; } return close(); }
  function close() { if (!W) return false; var w = W; W = null; clearTimeout(w.t); clearTimeout(w.off); clearTimeout(w.ht); if (H.closed) setTimeout(H.closed, 0); window.removeEventListener('keydown', w.key, true); window.removeEventListener('resize', w.size); w.el.remove(); if (w.back && w.back.isConnected && w.back.focus) w.back.focus({ preventScroll: true }); return true; }
  function save(b) {
    var n, data; b.disabled = true; try { n = H.name(); data = window.Splice.wholePDF(H.model(), { title: 'Whole splicing' }); } catch (e) { b.disabled = false; H.toast('The file could not be made here: ' + (e.message || e), 'bad'); return; }
    Promise.resolve(H.deliver(n, data, 'pdf')).then(function (ok) { b.disabled = false; if (ok !== false) H.toast('Saved: ' + n); }, function (e) { b.disabled = false; H.toast('Not saved: ' + ((e && e.message) || 'try again'), 'bad'); });
  }
  window.UIwhole = { use: function (o) { H = o; }, open: open, close: close, back: back, mark: function () { if (W) mark(); }, isOpen: function () { return !!W; }, get state() { return W && { view: W.view, x: W.x, y: W.y, k: W.k, w: W.w, h: W.h, fit: fitK(), on: !!W.on, lines: W.lines || 0 }; } };
})();
