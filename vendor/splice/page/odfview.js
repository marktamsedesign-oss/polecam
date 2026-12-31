/* The splicing pages (CORE, ACCESS and ODN) · what an ODF shows, one file for the three network types (beta 8.2). The owner, 1 Jan 2027: "Closures, NAP boxes (Dummy, and ODN box) has this ports showing where is the cable entry, can we rename it all to "Cable Entry" instead? ... i want to include ODF ... can we align this ports with the
   Access/Core ODF ports design? and then add 1 for cable Entry model for ODF same with the closures since some ODF has 2 or more cables ... also allow splicing to a different cable acting as a closure all inside the ODF. i want you to make it more cleanly and intuitively by design removing unnecessary text."
   entry(): the ODF seen as a closure is: its ports above, each cable at its entry below with its letter, how many fibers go to the ports or to another cable. grid(): its ports in rows of twelve, in port order. typeRow(), orders(), norm(): the line where changes are typed, with its helper ("Do every order, but this time have a
   helper for the user to execute it properly. arrow is difficult to find on a keyboard"): several orders in one line, "to" in place of the arrow, and small keys that write F, to, P, off for the user. */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.UIodf = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }, cut = function (s, n) { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, Math.max(1, n - 1)) + '…' : s; };
  var LET = function (i) { return String.fromCharCode(65 + i % 26); };

  /* ---------- the cable entry ---------- */
  /** o: { cables: [{ k, tag, name, sub, ex, on: open below, n: its fibers on ports }], ports: how many, words: under them, joins: [{ a, b, n }] (cables spliced to each other), open: 'ports' when the terminations are open }. A cable's hole: data-tm="ent"; the ports: data-tm="entp". */
  function entry(o) {
    var N = o.cables.length, W = 360, s = N < 2 ? 0 : Math.min(150, 300 / (N - 1)), y = 132, r = N > 6 ? 10 : 13, ch = Math.floor((N < 2 ? 300 : Math.min(s, 170)) / 5.6), pos = {}, out = [], top = [];
    out.push('<svg id="odfEntry" viewBox="0 0 ' + W + ' 188" role="img" aria-label="Cable entry: ' + N + (N === 1 ? ' cable' : ' cables') + '"><rect x="20" y="6" width="320" height="148" rx="14" class="fbase"/><rect x="30" y="16" width="300" height="128" rx="9" class="fring"/>');
    out.push('<g class="fpanel' + (o.open === 'ports' ? ' on' : '') + '" data-tm="entp" role="button" tabindex="0" aria-label="' + esc(o.ports + ' ports: the fibers on them') + '"><rect x="60" y="26" width="240" height="26" rx="6"/><text x="180" y="43" text-anchor="middle">' + esc(o.ports + ' ports') + '</text></g>');
    o.cables.forEach(function (c, i) { pos[c.k] = [N < 2 ? 180 : 180 - (N - 1) * s / 2 + i * s, y]; });
    o.cables.forEach(function (c, i) { var p = pos[c.k], tx = N < 2 ? 180 : 80 + 200 * i / (N - 1); if (!c.n) return; out.push('<path d="M' + p[0].toFixed(1) + ' ' + y + ' C' + p[0].toFixed(1) + ' 96 ' + tx.toFixed(1) + ' 92 ' + tx.toFixed(1) + ' 52" class="fjoin' + (c.on && o.open === 'ports' ? ' on' : '') + '" stroke="' + (c.ex ? '#74c0fc' : '#ffa94d') + '"/>'); top.push('<text x="' + ((p[0] + tx) / 2 + 3).toFixed(1) + '" y="78" class="fcount">' + c.n + 'F</text>'); });
    (o.joins || []).forEach(function (j) { var a = pos[j.a], b = pos[j.b]; if (!a || !b) return; var m = (a[0] + b[0]) / 2; out.push('<path d="M' + a[0].toFixed(1) + ' ' + y + ' Q' + m.toFixed(1) + ' ' + (y - 46) + ' ' + b[0].toFixed(1) + ' ' + y + '" class="fjoin' + (o.open === j.a + '|' + j.b || o.open === j.b + '|' + j.a ? ' on' : '') + '" stroke="#ced4da"/>'); top.push('<text x="' + m.toFixed(1) + '" y="' + (y - 26) + '" class="fcount">' + j.n + 'F</text>'); });
    o.cables.forEach(function (c) { var p = pos[c.k]; top.push('<g class="fport' + (c.ex ? ' ex' : ' nw') + (c.on ? ' on' : '') + '" data-tm="ent" data-v="' + esc(c.k) + '" role="button" tabindex="0" aria-label="' + esc(c.tag + ': ' + c.name + ' ' + (c.sub || '')) + '"><rect class="hit" x="' + (p[0] - Math.min(80, (N < 2 ? 160 : s) / 2 - 1)).toFixed(1) + '" y="' + (y - r - 4) + '" width="' + (2 * Math.min(80, (N < 2 ? 160 : s) / 2 - 1)).toFixed(1) + '" height="' + (188 - y + r) + '" fill="transparent"/><circle cx="' + p[0].toFixed(1) + '" cy="' + y + '" r="' + r + '"/><text x="' + p[0].toFixed(1) + '" y="' + (y + 4) + '" class="fsz">' + esc(c.tag) + '</text><text x="' + p[0].toFixed(1) + '" y="167" text-anchor="middle" class="flab">' + esc(cut(c.name, ch)) + '</text><text x="' + p[0].toFixed(1) + '" y="178" text-anchor="middle" class="flab2">' + esc(cut(c.sub, ch + 3)) + '</text></g>'); });
    return '<div class="spl face oentry">' + out.join('') + top.join('') + '</svg></div>';
  }

  /* ---------- the ports, in rows of twelve ---------- */
  /* (large text on a small screen: a row's twelve on two lines of six, so no number is cut) */
  function six(n) { if (typeof document === 'undefined') return false; var b = document.getElementById('pbody') || document.querySelector('.oelp .pbody') || document.body, fs = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--fs')) || 1; return (Math.min(b.clientWidth || 360, 480) - 28 - 68) / 12 - 3 < (n > 99 ? 3 : 2) * 6.4 * fs + 3; }
  /** o: { id, n, color(row): a row's colour, row(p0, p1): its button's attributes, port(p): { cls, style, title, attr, mark } , cls }. In port order, whatever is on a port. */
  function grid(o) {
    var h = '<div class="ports' + (six(o.n) ? ' six' : '') + (o.cls || '') + '" data-pid="' + esc(o.id) + '">'; for (var r = 0; r * 12 < o.n; r++) { var p0 = r * 12 + 1, p1 = Math.min(o.n, r * 12 + 12); h += '<div class="prow"><button type="button" class="ph" ' + o.row(p0, p1) + ' style="--tc:' + o.color(r + 1) + '"><i></i>' + p0 + '-' + p1 + '</button><div class="pcs">';
      for (var q = p0; q <= p1; q++) { var c = o.port(q); h += '<span class="pc' + (c.cls || '') + '" role="button" tabindex="0" ' + c.attr + (c.style ? ' style="' + c.style + '"' : '') + ' title="' + esc(c.title) + '" aria-label="' + esc(c.title) + '">' + q + (c.mark || '') + '</span>'; }
      h += '</div></div>'; }
    return h + '</div>';
  }

  /* ---------- changes typed ---------- */
  /** The words of a typed line, one way for all: long dashes, an arrow in any of its forms and "on" or "into" are "to"; "to" between two numbers with no P is ports ("13-24 to 25-36": F13-24 to P25-36). */
  function norm(s, side) {
    var t = String(s == null ? '' : s).replace(/[–—−]/g, '-').replace(side === 'F' ? /\s*(?:→|⟶|➔|➜|-+>|=+>|>+|=|⇄|\bto\b)\s*/gi : /\s*(?:→|⟶|➔|➜|-+>|=+>|>+|=|⇄|\bto\b|\bon(?:to)?\b(?=\s*[pf]?\s*\d)|\binto\b)\s*/gi, ' to ').replace(/\s+/g, ' ').trim();
    return t.replace(/^(\d+\s*:\s*)?(\d[\d\s,-]*?) to (\d[\d\s,-]*)$/i, function (m, c, a, b) { return (c || '') + 'F' + a.trim() + ' to ' + (side || 'P') + b.trim(); });
  }
  var ACT = /^(?:off|un|take|free\b|remove|reserved?\b|broken|vacant|live|clear|not\b|no longer|repaired|fixed|mark|cut|through|thru|pass|express|disconnect|spare|pigtails?|drop|terminate|[a-z]\s*:|\d+\s*:)/i;
  /** The orders of a typed line, each whole: "F13-24 to P25-36, off F37-72" → 2. A list of numbers, or of fibers, stays with its order ("F1-12, F20 to P1-13", "off P5, P7"). */
  function orders(s, side) {
    var L = []; norm(s, side).split(/\s*[,;\n]\s*|\s+(?:then|and)\s+/i).forEach(function (c) {
      if (!c) return; var w = L[L.length - 1], full = !!w && (ACT.test(w) ? /\d/.test(w) : / to /i.test(w) || /p\s*\d/i.test(w.replace(/^\s*f[^p]*/i, ''))), own = ACT.test(c) || (/^f/i.test(c) && full && (!ACT.test(w) || / to /i.test(c) || /p\s*\d/i.test(c))) || (/^[fp]\s*\d/i.test(c) && full && /\b(?:off|reserved?|broken|vacant|live|cut|through|spare|unsplice)$/i.test(c));
      if (!w || own) L.push(c); else L[L.length - 1] = w + ', ' + (/ to /i.test(w) || ACT.test(w) ? c.replace(/^[fp]\s*(?=\d)/i, '') : c.replace(/^f\s*(?=\d)/i, '')); });
    return L;
  }
  /** The line itself. o: { id (the box's id), say (its line's id), go (its button's id), act: the button's attribute, v, ph, aria, keys: [[what it writes, its words]], msg, bad, off (the button), pick: the button before it }. The keys stand under it, over what is below, while it is typed in: nothing moves when it is left. */
  function typeRow(o) {
    return '<div class="tmms ' + (o.cls || '') + '" id="' + o.box + '"><div class="tmtype">' + (o.pick || '') + '<input type="text" id="' + o.id + '" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done" value="' + esc(o.v || '') + '" placeholder="' + esc(o.ph) + '" aria-label="' + esc(o.aria) + '"><button type="button" class="btn sm" ' + o.act + ' id="' + o.go + '"' + (o.off ? ' disabled' : '') + '>Do it</button></div>' +
      '<p class="tmsay' + (o.bad ? ' bad' : '') + '" id="' + o.say + '" role="status"' + (o.msg ? '' : ' hidden') + '>' + esc(o.msg || '') + '</p><div class="okeys" role="group" aria-label="Write for me">' + o.keys.map(function (k) { return '<button type="button" class="okey" tabindex="-1" data-okey="' + esc(k[0]) + '" data-for="' + o.id + '">' + esc(k[1]) + '</button>'; }).join('') + '</div></div>';
  }
  /** A key of the helper pressed: written where the cursor is, with the spaces it needs; the box keeps the focus, so a phone's keyboard stays. */
  function key(el, w) {
    var i = el.selectionStart == null ? el.value.length : el.selectionStart, j = el.selectionEnd == null ? i : el.selectionEnd, a = el.value.slice(0, i), b = el.value.slice(j), sp = a && !/\s$/.test(a) && !/^,/.test(w) && !(/^[FP]$/.test(w) && /[,\s]$/.test(a)) ? ' ' : '', t = sp + w + (/^[FP]$/.test(w) ? '' : ' ');
    el.value = a + t + b; el.setSelectionRange(a.length + t.length, a.length + t.length); el.dispatchEvent(new Event('input', { bubbles: true }));
  }
  /* ---------- what is tapped stays under the finger ---------- */
  /* (beta 8.2, the owner, 1 Jan 2027, with a video: "clicking ODF ports move the screen on the right which is i do not like. do this update to all elements with ports") the last thing tapped in a panel and where it was; hold(body): once the panel is drawn again, scrolled so that the same thing is there again, whatever opened or closed above it */
  var LAST = null, WHO = ['data-fdu', 'data-cx', 'data-tm', 'data-act', 'data-el'], ALSO = ['data-v', 'data-k', 'data-f', 'data-side', 'data-port', 'data-id', 'data-t', 'data-a', 'data-b'];
  function mark(e) {
    var el = e.target && e.target.closest ? e.target.closest(WHO.map(function (a) { return '[' + a + ']'; }).join(',')) : null, body = el && el.closest('.pbody,#pbody'); if (!body) { LAST = null; return; }
    var q = WHO.concat(ALSO).filter(function (a) { return el.hasAttribute(a); }).map(function (a) { return '[' + a + '="' + String(el.getAttribute(a)).replace(/["\\]/g, '\\$&') + '"]'; }).join(''), L = body.querySelectorAll(q); LAST = { q: q, i: Array.prototype.indexOf.call(L, el), y: mid(el), at: Date.now() };
  }
  /* (its words where it has some: a ring round a picked fiber is not a move) */
  function mid(el) { var t = el.querySelector && el.querySelector('text') || el, r = t.getBoundingClientRect(); return r.top + r.height / 2; }
  function hold(body) {
    if (!body) return; body.style.paddingBottom = ''; var L = LAST, el = L && Date.now() - L.at < 1500 ? body.querySelectorAll(L.q)[L.i] : null, d; if (!el) return; d = mid(el) - L.y; if (Math.abs(d) > 0.5) body.scrollTop += d;
    d = mid(el) - L.y; if (d > 0.5) { body.style.paddingBottom = Math.ceil((parseFloat(getComputedStyle(body).paddingBottom) || 0) + d) + 'px'; body.scrollTop += d; } /* (at its foot, and what closed made it shorter: room under it instead) */
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('pointerdown', mark, true);
    document.addEventListener('pointerdown', function (e) { if (e.target.closest && e.target.closest('[data-okey]')) e.preventDefault(); }, true); document.addEventListener('mousedown', function (e) { if (e.target.closest && e.target.closest('[data-okey]')) e.preventDefault(); }, true);
    document.addEventListener('click', function (e) { var k = e.target.closest && e.target.closest('[data-okey]'), el = k && document.getElementById(k.getAttribute('data-for')); if (!el) return; e.preventDefault(); e.stopPropagation(); el.focus({ preventScroll: true }); key(el, k.getAttribute('data-okey')); }, true);
  }
  return { hold: hold, entry: entry, grid: grid, norm: norm, orders: orders, typeRow: typeRow, key: key, letter: LET, FKEYS: [['F', 'F fibers'], ['to', 'to'], ['P', 'P ports'], [',', ', next'], ['off', 'off']], SKEYS: [['reserve', 'reserve'], ['broken', 'broken'], ['vacant', 'vacant'], ['P', 'P ports'], [',', ', next']] };
});
