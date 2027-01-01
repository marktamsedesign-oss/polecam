/* G-eSAA · splicing details · a broken fiber's tag and what happened to it, on the screen (beta 8.3). One file for CORE, ACCESS and the ODN: a closure's, a dummy NAP's and an ODF's details all show it, at both ends of the cable. The rule: ../fibmark.js.
   The owner, 1 Jan 2027: "allow it to be set anywhere, on the closure details, on the ODF details, by clicking the fiber we can tag it broken and the broken tag be viewable on the other end of that cable connected to it. tag and remarks also to be properly tag what really happen."
     UIfib.host     the page's: { ro(), items(id): the broken fibers of the cables at a point [{ k, f, cab, d: its note, use: what it carries ('' nothing), mv: the button that moves it ('' none) }], mark(k, f): { st, own, say } or null, pick(id): { k, f } or null,
                    name(point), tag(id, k, F), untag(id, k, F), set(id, k, F, field, value), move(id, k, F), draw() }
     UIfib.chip(id, k, f, label)  the button beside a fiber tapped (tagged already: says so, its row has the rest) · UIfib.rows(id)  a row for each broken fiber (or run with the same said of it): What happened, Break at, Remarks; Not broken · UIfib.today() */
(function () {
  'use strict';
  var FM = window.GeFibMark, SP = window.Splice, U = { host: null }, solo = null, esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var H = function () { return U.host; }, fr = function (F) { return SP.fmtRanges(F, 'F'); }, rg = function (v) { return SP.parseRanges(String(v || '')); };
  U.today = function () { var d = new Date(), z = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); };
  U.chip = function (id, k, f, label) { var h = H(); if (!h || h.ro()) return ''; var m = h.mark(k, f), on = !!(m && m.own && m.st === 'broken'); return on ? '<span class="fbon">' + esc(label || 'F' + f) + ' is tagged broken: see below</span>' : '<button type="button" class="chip sm fbchip" data-fb="tag" data-k="' + esc(k) + '" data-v="' + f + '" data-pid="' + esc(id) + '">Tag ' + esc(label || 'F' + f) + ' as broken</button>'; };
  function row(id, G, pk) {
    var h = H(), x = G[0], d = x.d, F = G.map(function (q) { return +q.f; }), w = fr(F), ro = h.ro() ? ' disabled' : '', from = h.name(d.from || d.at || id) || '', a = ' data-fbf data-k="' + esc(x.k) + '" data-v="' + esc(SP.fmtRanges(F)) + '" data-pid="' + esc(id) + '"', on = pk && pk.k === x.k && F.indexOf(+pk.f) >= 0;
    var opt = FM.WHAT.concat(d.what && FM.WHAT.indexOf(d.what) < 0 ? [d.what] : []).map(function (t) { return '<option' + (t === d.what ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('');
    return '<div class="pnr broken fbr' + (on ? ' on' : '') + '" data-fbr="' + esc(x.k + '|' + SP.fmtRanges(F)) + '"><span class="pk mono">' + esc(w) + '</span><span class="pw">Broken</span><small class="pt">' + esc(x.cab) + '</small>' + (ro ? '' : (on && G.length > 1 ? '<button type="button" class="chip xs" data-fb="solo" data-k="' + esc(x.k) + '" data-v="' + pk.f + '" data-pid="' + esc(id) + '" title="Its own details: this fiber alone">Only F' + pk.f + '</button>' : '') +
        (x.mv ? '<button type="button" class="chip xs" data-fb="move" data-k="' + esc(x.k) + '" data-v="' + esc(SP.fmtRanges(F)) + '" data-pid="' + esc(id) + '">' + esc(x.mv) + '</button>' : '') + '<button type="button" class="chip xs pnoff" data-fb="off" data-k="' + esc(x.k) + '" data-v="' + esc(SP.fmtRanges(F)) + '" data-pid="' + esc(id) + '" title="' + esc(w) + ' repaired: its details go with the tag (Undo brings them back)">Not broken</button>') +
      '<span class="pi"><label class="pf"><span>What happened</span><select' + a + ' data-w="what" aria-label="' + esc(w + ': what happened') + '"' + (d.what ? '' : ' class="need"') + ro + '><option value="">Choose…</option>' + opt + '</select></label>' +
      '<label class="pf"><span>Break at (m)' + (from ? ' from ' + esc(from) : '') + '</span><input type="number" inputmode="decimal" min="0" step="any"' + a + ' data-w="m" value="' + esc(d.m || '') + '" placeholder="Metres" aria-label="' + esc(w + ': metres to the break' + (from ? ' from ' + from : '')) + '"' + ro + '></label>' +
      '<label class="pf fbrem"><span>Remarks</span><input type="text" maxlength="120" autocomplete="off" enterkeyhint="done"' + a + ' data-w="rem" value="' + esc(d.rem || '') + '" placeholder="e.g. hit by a truck at the gate" aria-label="' + esc(w + ': remarks') + '"' + (d.rem ? '' : ' class="need"') + ro + '></label></span>' +
      '<small class="fbu">' + (d.at || d.date ? 'Tagged' + (d.date ? ' ' + esc(d.date) : '') + (d.at && h.name(d.at) ? ' at ' + esc(h.name(d.at)) : '') + '. ' : '') + (x.use ? '<b>' + esc(x.use) + '</b>' : '') + '</small></div>';
  }
  /** Every broken fiber of the cables at a point, whichever end it was tagged at. */
  U.rows = function (id) {
    var h = H(), L = h ? h.items(id) : [], pk = h && h.pick ? h.pick(id) : null; if (!L.length) return ''; var one = function (x) { return solo && solo.k === x.k && +solo.f === +x.f; }, key = function (x) { return JSON.stringify([x.d, x.use, x.mv]); };
    return '<div class="pnotes fbrs" role="group" aria-label="Broken fibers: what happened"><div class="wh">Broken fibers <span class="m">' + L.length + ' · seen at both ends of the cable</span></div>' + FM.runs(L, function (a, b) { return !one(a) && !one(b) && key(a) === key(b); }).map(function (G) { return row(id, G, pk); }).join('') + '</div>';
  };
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-fb]') : null, h = H(); if (!b || !h || b.disabled) return; e.stopPropagation(); var a = b.getAttribute('data-fb'), k = b.getAttribute('data-k'), F = rg(b.getAttribute('data-v')), id = b.getAttribute('data-pid'); if (!F.length) return;
    if (a === 'solo') { solo = { k: k, f: F[0] }; h.draw(); } else if (h.ro()) return; else if (a === 'tag') { solo = null; h.tag(id, k, F); } else if (a === 'off') h.untag(id, k, F); else if (a === 'move') h.move(id, k, F);
  }, true);
  /* a detail typed: kept once the box is left; the box gone to next keeps the cursor */
  document.addEventListener('change', function (e) {
    var t = e.target, h = H(); if (!t || !t.hasAttribute || !t.hasAttribute('data-fbf') || !h) return; e.stopPropagation(); var g = function (w) { return t.getAttribute('data-' + w); }, k = g('k'), F = rg(g('v')), id = g('pid'), w = g('w'), v = t.value;
    setTimeout(function () {
      var n = document.activeElement, nw = n && n.hasAttribute && n.hasAttribute('data-fbf') ? [n.getAttribute('data-k'), rg(n.getAttribute('data-v'))[0], n.getAttribute('data-w')] : null; h.set(id, k, F, w, v); if (!nw) return;
      var q = Array.prototype.filter.call(document.querySelectorAll('[data-fbf]'), function (x) { return x.getAttribute('data-k') === nw[0] && x.getAttribute('data-w') === nw[2] && rg(x.getAttribute('data-v')).indexOf(nw[1]) >= 0; })[0]; if (q && q !== document.activeElement) try { q.focus({ preventScroll: true }); } catch (x) { /* none */ }
    }, 0);
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target && e.target.hasAttribute && e.target.hasAttribute('data-fbf') && e.target.tagName === 'INPUT') { e.preventDefault(); e.stopPropagation(); e.target.blur(); } }, true);
  window.UIfib = U;
})();
