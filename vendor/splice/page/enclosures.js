/* G-eSAA · Splicing details · the page (part 8: the enclosures' types and limits, a dummy NAP's face, an existing cable added by hand).
   The owner (4 Dec): "for dummy NAP there will only be 24 splicings (pass through is not included).. for the Hybrid closures, the maximum number of
   splicings determined by the size of closures"; a dummy NAP "has 1 pair hole for main and another 2 for intersecting cables"; "Existing FOC on the
   other hand will be drawn by the user as needed.. or if possible be captured on the database". */
(function () {
  'use strict';
  var C = window.UIcore, ST = C.ST, $ = C.$, esc = C.esc, SP = C.SP, nm = C.ptName;
  var ctx = function () { return ST.ctx; }, Jn = function () { return ST.ctx.J; }, B = function () { return ST.ctx.B; };
  var fr = function (a, p) { return SP.fmtRanges(a, p || ''); };
  /* the enclosures' pure parts are the pipeline's (pipe.js, SplicePipe.enc), with K = { A, ctx }: the page and the app count the same way */
  var E = C.PIPE.enc, K = function () { return { A: ST.A, ctx: ST.ctx }; };
  /* a closure's sizes: the app's BOQ list (a size the record cannot hold would stay with the splicing only) */
  var SIZES = [12, 24, 48, 72, 144, 288], DNAP_MAX = E.DNAP_MAX, LIGHT = E.LIGHT /* (demo 4, the owner: "light cable is 12C") */, CAB_SIZES = [12, 24, 48, 72, 96, 144];
  /* (Beta 7.34, item 61, the owner: "ODF and Homing ODF must be one and the same, just allow user to add ODF details if it is new or existing
     sizes (dropdown: 12, 24, 48, 72, 144, 288)") an ODF's size: one drop-down wherever the page asks it; whether it is a homing follows from the
     work (where the fibers end), as for the app's ODFs */
  var ODF_SIZES = [12, 24, 48, 72, 144, 288];
  function odfSizeSel(id, cur, lbl) { cur = +cur || 0; return '<select id="' + id + '"' + (lbl ? ' aria-label="' + esc(lbl) + '"' : '') + '><option value="0"' + (cur ? '' : ' selected') + '>Not known yet</option>' + ODF_SIZES.concat(cur && ODF_SIZES.indexOf(cur) < 0 ? [cur] : []).map(function (n) { return '<option value="' + n + '"' + (n === cur ? ' selected' : '') + '>' + n + ' ports</option>'; }).join('') + '</select>'; }
  function stSel(id, st, lbl) { var ex = /exist/i.test(st || ''); return '<select id="' + id + '"' + (lbl ? ' aria-label="' + esc(lbl) + '"' : '') + '><option value="New"' + (ex ? '' : ' selected') + '>New</option><option value="Existing"' + (ex ? ' selected' : '') + '>Existing</option></select>'; }

  /* ---------- the limits: a hybrid closure takes as many splices as its size; a dummy NAP 24 (fibers passing through uncut not counted) ---------- */
  function sizeOf(id) { return E.sizeOf(K(), id); }
  function limit(id) { return E.limit(K(), id); }
  /* a dummy NAP's splices: the fibers its connections end on there (each spliced to a port's pigtail), as asked or as traced, the more */
  function dnapCount(id) { return E.dnapCount(K(), id); }
  /* (demo 7, item 48: "a dummy NAP as closure, ODF or both") its ODF ports (pigtails): A.pig[id] when given (0: none), else the ports its
     connections use (a small cell's), or none (one placed on a route only). Each pigtail takes one of its 24 splices; the rest are for splicing */
  function pigOf(id) { return E.pigOf(K(), id); }
  function pigN(id) { return E.pigN(K(), id); }
  /* (Beta 7.33) the ports of an FDU in the plan (plan.fdus): a new dummy NAP's are its pigtails only, P1 to its ODF ports (or past them where a
     connection ends higher), as its drawings label them; any other its size */
  function portsN(f) { if (!f) return 0; if (f.type !== 'dnap' || C.ptSt(f.id) === 'existing') return f.cap;
    return Math.max(pigN(f.id), Math.max.apply(null, [0].concat(f.legs.reduce(function (a, l) { return a.concat(l.ports || []); }, [])))); }
  /* (the app: offered to its record too (setEnclosure pig); a record has no field for them, so they stay in the answers, A.pig, which the drawings read) */
  function setPig(id, v) { var n = v === 'auto' ? null : Math.max(0, Math.min(DNAP_MAX, Math.round(+v || 0))), was = pigOf(id), rid = C.encRec(id, 'dnap');
    var host = C.appRec(id) && C.canHost('setEnclosure') && n !== was ? [C.op('enc', rid, { pig: n }, { pig: was })] : null;
    C.change(nm(id) + ': ODF ports ' + (n == null ? 'as used' : n), function () { ST.A.pig = Object.assign({}, ST.A.pig); if (n == null) delete ST.A.pig[id]; else ST.A.pig[id] = n; },
      { host: host, say: nm(id) + (n == null ? ': its ODF ports are the ports its connections use (' + dnapCount(id) + ')' : n ? ': ' + n + ' ODF port' + (n > 1 ? 's' : '') + ' (pigtails) P1-' + n + ', ' + (DNAP_MAX - n) + ' for splicing' : ': no ODF ports (it splices, as a hybrid closure)') }); }
  /* (demo 4: a dummy NAP splices like a closure: its splices between cables count too) */
  function count(id) { return E.count(K(), id); }
  function countTxt(id) { var m = limit(id); return count(id) + ' of ' + (m || '?') + ' splices'; }
  /* the red items: a closure too small, a dummy NAP over its 24, a heavy cable at a dummy NAP's extra port */
  function limits() { return E.limits(K()); }

  /* ---------- a dummy NAP's ports: the main through its pair port (in and out), the other cables at its 2 extra round ports ---------- */
  function portsOf(id) { return E.portsOf(K(), id); }
  function dnapFace(id) {
    var P2 = portsOf(id), n = count(id), over = n > DNAP_MAX, W = 360, H = 190, o = ['<svg id="dnFace" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="The dummy NAP seen from below: its pair port and 2 extra ports">'];
    /* the box seen from below (the owner's photo): its drop ports at the left, the 2 extra round holes, the oval pair port at the right */
    o.push('<rect x="20" y="34" width="320" height="118" rx="14" class="fbase"/><rect x="30" y="44" width="300" height="98" rx="9" class="fring"/>');
    /* (demo 7, item 48) its 24: the first n are its ODF ports (pigtails, lit), the rest for splicing */
    /* as set (A.pig), else as used; fibers ending beyond them in red (the conflict, said in Limits) */
    var g0 = pigOf(id), tu0 = dnapCount(id), pg = g0 == null ? tu0 : g0, ov = g0 != null && tu0 > g0 ? tu0 - g0 : 0;
    for (var r = 0; r < 4; r++) for (var q = 0; q < 6; q++) { var k0 = r * 6 + q + 1, bad0 = k0 > pg && k0 <= pg + ov; o.push('<circle cx="' + (44 + q * 14) + '" cy="' + (60 + r * 15) + '" r="5" class="fdrop' + (k0 <= pg ? ' on' : bad0 ? ' over' : '') + '"><title>' + (k0 <= pg ? 'P' + k0 + ': an ODF port (pigtail)' : bad0 ? 'A fiber ends here with no ODF port' : 'for splicing') + '</title></circle>'); }
    o.push('<text x="79" y="' + (ov ? 126 : 132) + '" class="flab3" text-anchor="middle">' + (pg ? 'ODF ports P1-' + pg + ' (' + pg + ' pigtail' + (pg > 1 ? 's' : '') + ')' : 'no ODF ports') + '</text>' + (ov ? '<text x="79" y="137" class="flab3 bad" text-anchor="middle">' + ov + ' more fiber' + (ov > 1 ? 's' : '') + ' end here</text>' : ''));
    var ox = 262, oy = 92; o.push('<ellipse cx="' + ox + '" cy="' + oy + '" rx="44" ry="24" class="foval"/>');
    var mn = P2.main.slice(); if (mn.length === 2 && ((window.UIspl.orient(id).by[mn[1].key]) || {}).role === 'A') mn.reverse(); /* (demo 7, item 37) A in, on the left */
    [[-20, mn[0]], [20, mn[1]]].forEach(function (h, i) { o.push(h[1] ? port(h[1], ox + h[0], oy, 13, i ? 'out' : 'in') : '<g class="fport free" data-cx="dnfree" data-v="main" role="button" aria-label="The pair port\'s free hole"><circle cx="' + (ox + h[0]) + '" cy="' + oy + '" r="13"/><text x="' + (ox + h[0]) + '" y="' + (oy + 4) + '">+</text></g>'); });
    [[150, 76], [150, 116]].forEach(function (xy, i) { var pc = P2.extra[i]; o.push(pc ? port(pc, xy[0], xy[1], 12, 'extra') : '<g class="fport free" data-cx="dnfree" data-v="extra" role="button" tabindex="0" aria-label="A free extra port: add an existing light cable"><circle cx="' + xy[0] + '" cy="' + xy[1] + '" r="12"/><text x="' + xy[0] + '" y="' + (xy[1] + 4) + '">+</text></g>'); });
    if (P2.main.length === 2) o.push('<path d="M' + (ox - 33) + ' ' + (oy - 2) + ' Q' + ox + ' ' + (oy - 34) + ' ' + (ox + 33) + ' ' + (oy - 2) + '" class="fexp"/>');
    o.push('<text x="180" y="22" text-anchor="middle" class="fcnt' + (over ? ' over' : '') + '" id="dnCount">' + n + ' of ' + DNAP_MAX + ' splices</text>');
    o.push('<text x="' + ox + '" y="' + (oy + 46) + '" text-anchor="middle" class="flab3">pair port: the main in · out</text><text x="150" y="168" text-anchor="middle" class="flab2">2 extra ports (light cables)</text>');
    o.push('</svg>'); return o.join('');
    function port(pc, px, py, rr, role) {
      var c = C.cabOf(pc.key) || {}, ex = pc.status === 'existing', far = pc.from === id ? pc.to : pc.from;
      var x = ST.cx && ST.cx.id === id ? ST.cx : null, side = x ? (x.A === pc.key ? 'A' : x.B === pc.key ? 'B' : '') : '';
      return '<g class="fport' + (ex ? ' ex' : ' nw') + (side ? ' on' : '') + '" data-cx="port" data-v="' + esc(pc.key) + '" role="button" tabindex="0" aria-label="' + esc((c.name || pc.size + 'C') + ' → ' + nm(far)) + '"><circle cx="' + px + '" cy="' + py + '" r="' + rr + '"/><text x="' + px + '" y="' + (py + 4) + '" class="fsz">' + esc((window.UIspl.tagOf ? window.UIspl.tagOf(id, pc.key) : '') || pc.size) + '</text>' +
        '<text x="' + px + '" y="' + (py + rr + 10) + '" text-anchor="middle" class="flab3">' + esc(role === 'extra' ? pc.size + 'C → ' + cut(nm(far), 14) : role + ' · ' + pc.size + 'C') + '</text></g>';
    }
  }
  var cut = function (t, n) { t = String(t); return t.length > n ? t.slice(0, n - 1) + '…' : t; };
  /* the dummy NAP's part of its page (above its FDU block) */
  function dnapHtml(id) {
    var P2 = portsOf(id), n = count(id), over = n > DNAP_MAX, h = '';
    h += '<div class="sec">Its ports' + C.info('A dummy NAP seen from below: one pair port (the main in and out), 2 extra ports for light cables (12C at most), the small cell\'s ports. Tap a cable\'s port: it opens in Its splicing below; + adds an existing light cable.', 'About its ports') + '</div><div class="spl face">' + dnapFace(id) + '</div>';
    var body = '<div class="msg ' + (n === DNAP_MAX ? 'warn' : 'info') + '"><b>' + n + ' of ' + DNAP_MAX + ' splices</b>' + (n === DNAP_MAX ? ': at its limit (fibers passing through uncut are not counted).' : ' (a dummy NAP takes 24; fibers passing through uncut are not counted; straight splices are).') +
      '<br><small>The main: ' + (P2.main.map(function (pc) { return esc(((C.cabOf(pc.key) || {}).name || 'TBF') + ' ' + pc.size + 'C'); }).join(' in · out ') || 'none') + '. Extra ports: ' + (P2.extra.length ? P2.extra.map(function (pc) { return esc(((C.cabOf(pc.key) || {}).name || 'TBF') + ' ' + pc.size + 'C'); }).join(', ') : '2 free') + '.</small></div>';
    if (over) h += '<div class="msg bad"><b>' + n + ' of ' + DNAP_MAX + ' splices: over its limit.</b> Use fewer fibers, or a hybrid closure here.</div>';
    /* (stage 33, item 101) its size and its ODF ports: in its details card (dnapFlds) */
    return h;
  }
  /* (stage 33, item 101) an element's details card: its fields, each { l: its label, v: its value in the card's one line, ctl: its control,
     need: what it still needs (orange), x: more under it } */
  function dnapFlds(id) {
    var n = count(id), g = pigOf(id), tu = dnapCount(id), pg = pigN(id), j = (Jn().C(id) || { joins: [] }).joins.length, bad = g != null && tu > g;
    var chips = [['auto', 'As used (' + tu + ')']].concat([0, 2, 4, 6, 8, 12, 16, 24].map(function (v) { return [String(v), v ? String(v) : '0 · none']; }));
    var pd = Math.max(pg, portsN((K().ctx.plan.fdus || []).filter(function (x) { return x.id === id; })[0])); /* (as its drawings label it) */
    return [{ l: 'ODF ports (pigtails)', v: pg + ' pigtails' + (g == null ? ' (as used)' : ''), need: bad ? tu + ' fibers end on its ports: more than ' + g : '',
      x: '<small class="tipx">' + (pg ? 'On the drawings: CAPACITY: ' + pd + ' · ODF PORTS: ' + (pd > 1 ? 'P1-P' + pd : 'P1') + ' · SPLICES: ' + (pg + j) + '.' : 'No ODF ports: it splices, as a hybrid closure (its title on the drawings: DUMMY NAP).') + ' Its first ports are ODF ports (pigtails, each spliced to a fiber), the rest of its 24 for splicing.</small>',
      ctl: '<div class="chips ddrow" data-dd="ODF ports (pigtails)">' + chips.map(function (c) { var on = c[0] === 'auto' ? g == null : g === +c[0]; return '<button type="button" class="chip sm" data-xf="pig" data-v="' + c[0] + '" aria-pressed="' + on + '"' + (c[0] !== 'auto' && +c[0] < tu ? ' title="Fewer than the ' + tu + ' fibers ending here"' : '') + '>' + esc(c[1]) + '</button>'; }).join('') +
        '<span class="nother"><input type="number" id="pigN" min="0" max="' + DNAP_MAX + '" value="' + pg + '" aria-label="ODF ports (pigtails)"><button type="button" class="btn sm" data-xf="pign" data-ok title="OK (Enter)">OK</button></span></div>' },
      { l: 'Splices', v: (pg + j) + ' of ' + DNAP_MAX, ro: 1, need: n > DNAP_MAX ? 'over its limit' : '', ctl: '<span class="fro">' + pg + ' pigtail' + (pg === 1 ? '' : 's') + ' + ' + j + ' splice' + (j === 1 ? '' : 's') + ' = ' + (pg + j) + ' of ' + DNAP_MAX + '</span>' }];
  }
  function sizeFld(id) {
    var m = sizeOf(id), n = count(id), over = m && n > m;
    return { l: 'Size', v: (m ? m + 'C' : 'size not given') + ' · ' + n + ' of ' + (m || '?'), need: over ? 'too small for its ' + n + ' splices' : !m ? 'choose its size' : '',
      ctl: '<div class="chips ddrow" id="encSize" data-dd="Size" data-ph="Choose its size…">' + SIZES.map(function (s) { return '<button type="button" class="chip sm" data-cx="esize" data-v="' + s + '" aria-pressed="' + (m === s) + '"' + (s < n ? ' title="Too small for its ' + n + ' splices"' : '') + '>' + s + 'C</button>'; }).join('') + '</div><small id="encCount" class="fsub' + (over ? ' over' : '') + '">' + n + ' of ' + (m || '?') + ' splices</small>' };
  }
  /* (per cable end: its fibers here known, or TBF) */
  function ctbfFlds(id) {
    var S = Jn().C(id); if (!S || S.ends.length < 2 || (B().ptBy[id] || {}).bypass) return [];
    var T = ST.A.ctbf || {};
    return S.ends.map(function (k) {
      var t = T[id + '|' + k], c = C.cabOf(k) || {}, pc = (B().pieces || []).filter(function (q) { return q.key === k; })[0], far = '→ ' + (pc ? nm(pc.from === id ? pc.to : pc.from) : window.UIspl.endName(k, id, true));
      return { l: 'Fibers of ' + (c.name || 'the cable ' + far), v: t ? (c.name || 'a cable') + ': TBF' : '', h: c.name ? far : '',
        ctl: '<span class="chips ddrow" data-dd="Its fibers here">' + '<button type="button" class="chip sm" data-ct="set" data-k="' + esc(k) + '" data-v="off" aria-pressed="' + !t + '" data-ddtx="Known">Known (the app\'s choice)</button><button type="button" class="chip sm" data-ct="set" data-k="' + esc(k) + '" data-v="active" aria-pressed="' + !!(t && t.kind === 'active') + '">TBF (Active)</button><button type="button" class="chip sm" data-ct="set" data-k="' + esc(k) + '" data-v="spare" aria-pressed="' + !!(t && t.kind === 'spare') + '"' + (t && t.kind === 'spare' ? ' data-ddtx="TBF (' + (t.n || '?') + ' spare)"' : '') + '>TBF (spare to use…)</button></span>' +
          ((t && t.kind === 'spare') || ST.ctAsk === id + '|' + k ? '<span class="nother"><input type="number" id="ctN" min="1" max="288" value="' + ((t && t.n) || 2) + '" aria-label="Spare fibers to be used"><button type="button" class="btn sm" data-ct="n" data-k="' + esc(k) + '" data-ok title="OK (Enter)">OK</button></span>' : '') };
    });
  }
  /* (demo 7, item 48) "ODF ports (pigtails): n of 24": n ports are ODF ports, the rest for splicing; its label on the drawings (Beta 7.33):
     CAPACITY: n · ODF PORTS: P1-Pn · SPLICES: its count (pigtails and joins) */
  function pigHtml(id) {
    var g = pigOf(id), tu = dnapCount(id), pg = pigN(id), j = (Jn().C(id) || { joins: [] }).joins.length, bad = g != null && tu > g;
    var pd = Math.max(pg, portsN((K().ctx.plan.fdus || []).filter(function (x) { return x.id === id; })[0])); /* (as its drawings label it) */
    var chips = [['auto', 'As used (' + tu + ')']].concat([0, 2, 4, 6, 8, 12, 16, 24].map(function (v) { return [String(v), v ? String(v) : '0 · none']; }));
    var body = '<div class="chips ddrow" data-dd="ODF ports (pigtails)">' + chips.map(function (c) { var on = c[0] === 'auto' ? g == null : g === +c[0]; return '<button type="button" class="chip sm" data-xf="pig" data-v="' + c[0] + '" aria-pressed="' + on + '"' + (c[0] !== 'auto' && +c[0] < tu ? ' title="Fewer than the ' + tu + ' fibers ending here"' : '') + '>' + esc(c[1]) + '</button>'; }).join('') +
      '<span class="nother"><input type="number" id="pigN" min="0" max="' + DNAP_MAX + '" value="' + pg + '" aria-label="ODF ports (pigtails)"><button type="button" class="btn sm" data-xf="pign" data-ok title="OK (Enter)">OK</button></span></div>' +
      '<div class="msg ' + (bad ? 'bad' : 'info') + '"><small>' + (pg ? 'On the drawings: CAPACITY: ' + pd + ' · ODF PORTS: ' + (pd > 1 ? 'P1-P' + pd : 'P1') + ' · SPLICES: ' + (pg + j) : 'No ODF ports: it splices, as a hybrid closure (its title on the drawings: DUMMY NAP)') +
      '. ' + pg + ' pigtail' + (pg === 1 ? '' : 's') + ' + ' + j + ' splice' + (j === 1 ? '' : 's') + ' = ' + (pg + j) + ' of ' + DNAP_MAX + '.' + (bad ? ' <b>' + tu + ' fibers end on its ports: more than its ' + g + '.</b>' : '') + '</small></div>';
    return C.fold('d.pig', 'ODF ports (pigtails)', (pg ? pg : 0) + ' of ' + DNAP_MAX + (g == null ? ' · as used' : ''), body, bad, { side: C.info('A dummy NAP can be a closure, an ODF, or both: its first n ports are ODF ports (pigtails, each spliced to a fiber), the rest of its 24 are for splicing. A small cell\'s dummy NAP: the ports in use by default; one placed on a route only: 0. Unused ODF ports read SPARE on the drawings and the FTP.', 'About its ODF ports') });
  }

  /* ---------- a closure's size: its row on its panel (Change size), the count on its face ---------- */
  /* (demo 5, item 19) one line: "Size · 24C · 6 of 24 splices"; Change size behind it (a red line when it is too small) */
  function sizeHtml(id) {
    var m = sizeOf(id), n = count(id), over = m && n > m;
    var body = '<div class="msg ' + (n === m ? 'warn' : 'info') + '"><b>' + n + ' of ' + (m || '?') + ' splices</b> · ' + (m ? m + 'C closure' : 'size not given') + (n === m ? ': full.' : '') + (Jn().C(id).strF.length ? ' (' + Jn().C(id).strF.length + ' of them straight splices of the main)' : '') + '</div>' +
      '<div class="chips ddrow" id="encSize"><span class="lbl">Change size</span>' + SIZES.map(function (s) { return '<button type="button" class="chip sm" data-cx="esize" data-v="' + s + '" aria-pressed="' + (m === s) + '"' + (s < n ? ' title="Too small for its ' + n + ' splices"' : '') + '>' + s + 'C</button>'; }).join('') + '</div>';
    return (over ? '<div class="msg bad"><b>' + n + ' of ' + m + ' splices: too small.</b> Change its size (Size, below), or splice fewer here.</div>' : '') +
      C.fold('e.size', 'Size', (m ? m + 'C' : '?') + ' · <span id="encCount" class="' + (over ? 'over' : '') + '">' + n + ' of ' + (m || '?') + ' splices</span>', body, over || !m, { side: C.info('A hybrid closure takes as many splices as its size: a 24C 24, a 72C 72. Fibers passing through uncut are not counted; straight splices are.', 'About its size') });
  }
  /* the app: written on its record (setEnclosure size, boq.clo); kept in the answers (A.encSize) only where the record cannot hold it */
  function setSize(id, s) {
    var rid = C.encRec(id, C.ptType(id)), r0 = C.recOfApp(id), old = r0 ? String(((r0.boq || {}).clo) || '') : '';
    var host = C.appRec(id) && C.canHost('setEnclosure') && C.ptType(id) === 'closure' ? [C.op('enc', rid, { size: s + 'C' }, { size: old })] : null;
    C.change(nm(id) + ': ' + s + 'C', function (res) { ST.A.encSize = Object.assign({}, ST.A.encSize);
      var held = host && !C.overlaid(res[0], 'size') && parseInt(String(((C.recOfApp(id) || {}).boq || {}).clo || ''), 10) === +s;
      if (held) delete ST.A.encSize[id]; else ST.A.encSize[id] = +s; }, { host: host, say: nm(id) + ' is a ' + s + 'C closure now: ' + count(id) + ' of ' + s + ' splices' }); }

  /* ---------- an existing cable drawn by the user at a free port (later: from a database of existing cables) ---------- */
  /* A.xcab: [{ id: its RUN (x1…), at: the closure or dummy NAP, to: another point of the project or '' (beyond this plan), beyond: that end's name,
     size, cid, cleg, tubes: [buffers in use], used: 'fibers in use' }]: added to the project's RUNs (as Route would have it) before the Ask core runs */
  /* the page's own changes on its copy of the project (the pipeline's) */
  function inject(P, A, D) { return C.PIPE.inject(P, A, D); }
  /* the fibers typed as in use: on the model's cable (prints IN USE BEFORE, a splice to one is refused as live) */
  /* (demo 4, the owner: TBF where a cable's fibers in use are not known) A.tbf[fid]: { kind: 'active' | 'spare', n }: printed on the cable */
  var tbfTxt = E.tbfTxt;
  function patchTbf(base) { E.patchTbf(ST.A, base); }
  function patchUsed(base) { return E.patchUsed(ST.A, base); }
  var isX = function (fid) { return (ST.A.xcab || []).some(function (x) { return x.id === fid; }); };
  /* the form: its ID and leg as recorded, its size, the fibers or buffers in use, where it goes */
  var F = null;
  function addForm(id, port) {
    var t = C.ptType(id);
    F = { at: id, dnap: t === 'dnap' && port === 'extra', size: t === 'dnap' ? 12 : 24, cid: '', cleg: 'L1', tubes: [], used: '', to: '', beyond: 'BEYOND THIS PLAN', err: '' };
    drawForm();
  }
  function drawForm() {
    var id = F.at, pts = (ctx().model.points || []).filter(function (p) { return p.id !== id && String(p.id).indexOf('off:') !== 0; }), nT = Math.ceil(F.size / 12);
    var h = '<div class="dlg xform" role="dialog" aria-label="Add an existing cable"><button class="x" type="button" data-ov="close" aria-label="Close">✕</button><h2>Add an existing cable</h2>' +
      '<p class="lead">At a free ' + (F.dnap ? 'extra port of the dummy NAP ' : C.ptType(id) === 'dnap' ? 'hole of the dummy NAP\'s pair port ' : 'port of ') + '<b>' + esc(C.encWord(id)) + '</b>: an existing cable already there, as recorded. It is added to the project (as if drawn in Route): the panel, the single line, the detailed drawing and the connections take it at once.' + (F.dnap ? ' A dummy NAP\'s extra ports take light cables (' + LIGHT + 'C at most).' : '') + '</p>' +
      '<div class="xf"><label for="xCid">Cable ID <small>as recorded</small></label><input id="xCid" class="mono" value="' + esc(F.cid) + '" placeholder="e.g. 24A7Y19-099" autocomplete="off"></div>' +
      '<div class="xf"><label for="xLeg">Leg <small>as recorded (never renumbered)</small></label><input id="xLeg" class="mono" value="' + esc(F.cleg) + '" placeholder="L1" autocomplete="off"></div>' +
      '<div class="sec">Size</div><div class="chips ddrow" data-dd="Size">' + CAB_SIZES.map(function (s) { return '<button type="button" class="chip sm" data-xf="size" data-v="' + s + '" aria-pressed="' + (F.size === s) + '">' + s + 'C' + (F.dnap && s > LIGHT ? ' ✕' : '') + '</button>'; }).join('') + '</div>' +
      '<div class="sec">Fibers in use now <small>its buffers, or the fibers</small></div><div class="chips xtubes">';
    for (var t = 1; t <= nT; t++) { var fc = SP.FIBER[(t - 1) % 12]; h += '<button type="button" class="chip sm" data-xf="tube" data-v="' + t + '" aria-pressed="' + (F.tubes.indexOf(t) >= 0) + '" style="--tc:' + fc.rgb + '"><i class="tdot" style="background:' + fc.rgb + '"></i>' + esc(C.cap1(fc.name)) + (t > 12 ? ' ' + t : '') + '</button>'; }
    h += '</div><div class="xf"><label for="xUsed">Fibers in use <small>typed, e.g. 1-4, 9</small></label><input id="xUsed" class="mono" value="' + esc(F.used) + '" placeholder="none" autocomplete="off"></div>' +
      '<div class="xf"><label for="xTo">Where it goes</label><select id="xTo"><option value=""' + (F.to ? '' : ' selected') + '>Beyond this plan</option>' + pts.map(function (p) { return '<option value="' + esc(p.id) + '"' + (F.to === p.id ? ' selected' : '') + '>' + esc(C.encWord(p.id) + ' · ' + C.encKind(p.id)) + '</option>'; }).join('') + '</select></div>' +
      '<div class="xf" id="xBeyW"' + (F.to ? ' hidden' : '') + '><label for="xBey">Its far end, beyond this plan <small>a name</small></label><input id="xBey" value="' + esc(F.beyond) + '" autocomplete="off"></div>' +
      (F.err ? '<div class="msg bad" id="xErr">' + esc(F.err) + '</div>' : '') +
      '<p class="lead" style="margin-top:8px"><small>Later: picked from a database of existing cables when there is one (its ID, leg, size, ends and fibers in use filled in from the record).</small></p>' +
      '<div class="btnrow"><span style="flex:1"></span><button type="button" class="btn" data-ov="close">Cancel</button><button type="button" class="btn primary" data-xf="add">Add the cable</button></div></div>';
    window.UI.overlay(h);
  }
  function readForm() { var g = function (i) { var e = $(i); return e ? e.value : ''; }; F.cid = g('xCid').trim().toUpperCase(); F.cleg = g('xLeg').trim().toUpperCase(); F.used = g('xUsed').trim(); F.to = g('xTo'); F.beyond = g('xBey').trim() || 'BEYOND THIS PLAN'; }
  function formAct(a, v) {
    if (!F) return; readForm();
    if (a === 'size') { F.size = +v; F.tubes = F.tubes.filter(function (t) { return t <= Math.ceil(F.size / 12); }); F.err = F.dnap && F.size > LIGHT ? 'Refused: a dummy NAP\'s extra port takes a light cable (' + LIGHT + 'C at most). A ' + F.size + 'C goes through its pair port as the main, or into a hybrid closure.' : ''; drawForm(); return; }
    if (a === 'tube') { var t = +v, i = F.tubes.indexOf(t); if (i >= 0) F.tubes.splice(i, 1); else F.tubes.push(t); F.tubes.sort(function (p, q) { return p - q; }); drawForm(); return; }
    if (a === 'to') { drawForm(); return; }
    if (a === 'add') {
      if (F.dnap && F.size > LIGHT) { F.err = 'Refused: a dummy NAP\'s extra port takes a light cable (' + LIGHT + 'C at most). A ' + F.size + 'C goes through its pair port as the main, or into a hybrid closure.'; drawForm(); window.UI.toast('Not added: ' + F.size + 'C is too heavy for a dummy NAP\'s extra port', 'bad'); return; }
      var bad = SP.parseRanges(F.used).filter(function (f) { return f > F.size; }); if (bad.length) { F.err = 'F' + bad[0] + ' is past the end of a ' + F.size + 'C.'; drawForm(); return; }
      var X = ST.A.xcab || [], no = 1; while (X.some(function (x) { return x.id === 'x' + no; })) no++; var fid = 'x' + no, at = F.at, f = F;
      C.change('existing cable added at ' + nm(at), function () {
        var A = ST.A; A.xcab = (A.xcab || []).concat([{ id: fid, at: at, to: f.to || '', beyond: f.to ? '' : f.beyond, size: f.size, cid: f.cid, cleg: f.cleg, used: f.used }]);
        A.cid = Object.assign({}, A.cid); A.cleg = Object.assign({}, A.cleg); if (f.cid) A.cid[fid] = f.cid; if (f.cleg) A.cleg[fid] = f.cleg;
        A.tubes = Object.assign({}, A.tubes); A.tubes[fid] = f.tubes.slice();
        if (!f.to) { A.off = Object.assign({}, A.off); A.off['xb_' + fid] = f.beyond; }
      }, { say: 'Added: ' + (f.cid ? f.cid + (f.cleg ? '-' + f.cleg : '') : 'an existing ' + f.size + 'C') + ' at ' + nm(at) + ' → ' + (f.to ? nm(f.to) : f.beyond) });
      window.UI.closeOverlay(); F = null;
      /* its end opened beside the cable already there, ready to splice */
      var pc = C.piecesOf(fid)[0];
      if (C.ptType(at) === 'closure' && pc) { window.UIpanel.openPanel('enc:' + at); var x = window.UIspl.cur(at).x; x.B = pc.key; x.lastSide = 'B'; window.UIpanel.renderPanel(); }
      else window.UIpanel.openPanel('fdu:' + at);
    }
  }
  /* (demo 6, item 24, the owner: "allow delete to remove newly added cable on any elements closure, dummy nap or odfs") a cable you added (at a
     closure's or a dummy NAP's free port, or on the canvas) removed: the Delete key, Remove this cable on its page, or in Edit; it asks once when
     it carries splices; its splices and (an added existing cable) its far end go; the connections it was in are said unfinished; Undo brings it back.
     A cable of the As-Plan (a RUN from Route) is the project's: not removed here, and said why. */
  function isCv(fid) { return ((ST.A.canvas || {}).runs || []).some(function (R) { return R.fid === fid; }); }
  function cabName(fid) { var cid = C.cidOf(fid), leg = C.clegOf(fid), pc = C.piecesOf(fid)[0], c = pc && C.cabOf(pc.key);
    return cid ? cid + (leg ? '-' + leg : '') : (c && c.name) || 'the ' + ((pc && pc.size) || '') + 'C cable'; }
  function splOf(fid) { var n = 0, mine = function (k) { return C.PIPE.fidOfKey(k) === fid; }; Object.keys(ST.A.spl || {}).forEach(function (id) { (ST.A.spl[id].joins || []).forEach(function (j) { if (mine(j.a.k) || mine(j.b.k)) n++; }); }); return n; }
  function removeCab(fid) {
    var nmC = cabName(fid);
    if (!isX(fid) && !isCv(fid)) { window.UI.toast('Not removed: ' + nmC + ' is a cable of the As-Plan (drawn in Route): the project\'s, not added here. Change it in Route; only the cables you added are removed here.', 'bad'); return false; }
    var n = splOf(fid), mine = function (k) { return C.PIPE.fidOfKey(k) === fid; };
    var cs = Jn().conns.filter(function (cn) { return cn.pieces.some(function (p) { return mine(p.k); }); }).map(function (cn) { return cn.label; });
    var go = function () {
      var x = (ST.A.xcab || []).filter(function (y) { return y.id === fid; })[0];
      C.change('cable removed: ' + nmC, function () {
        var A = ST.A; if (x) A.xcab = A.xcab.filter(function (y) { return y.id !== fid; }); else { var c1 = Object.assign({}, A.canvas); c1.runs = c1.runs.filter(function (R) { return R.fid !== fid; }); A.canvas = c1; }
        A.spl = Object.assign({}, A.spl); Object.keys(A.spl).forEach(function (id) { var s0 = A.spl[id]; A.spl[id] = Object.assign({}, s0, { joins: (s0.joins || []).filter(function (j) { return !mine(j.a.k) && !mine(j.b.k); }) }); });
        ['cid', 'cleg', 'tubes', 'tbf'].forEach(function (k) { if (A[k] && fid in A[k]) { A[k] = Object.assign({}, A[k]); delete A[k][fid]; } });
        if (A.off) { A.off = Object.assign({}, A.off); delete A.off['xb_' + fid]; } if (A.encType && A.encType['xb_' + fid]) { A.encType = Object.assign({}, A.encType); delete A.encType['xb_' + fid]; }
        if (A.ctbf) { A.ctbf = Object.assign({}, A.ctbf); Object.keys(A.ctbf).forEach(function (k) { if (mine(k.split('|')[1])) delete A.ctbf[k]; }); }
      }, { say: 'Removed ' + nmC + (n ? ' and its ' + n + ' splice' + (n > 1 ? 's' : '') : '') + (x ? ', and its far end' : '') + (cs.length ? ' · ' + cs.join(', ') + ' unfinished now (it stops where the cable was): see To fix' : '') + ' · Undo brings it back' });
      ST.unfin = cs.length ? { at: x ? x.at : '', list: cs } : null;
      ST.sel = ST.sel.filter(function (k) { return C.out().boxes.has(k); });
      if (x) window.UIpanel.openPanel(C.pageOf(x.at)); else if (/^cab:/.test(ST.panel.at || '')) window.UIpanel.openPanel('home'); else window.UI.render();
    };
    if (n) window.UIdd.ask('Remove <b>' + esc(nmC) + '</b> and its ' + n + ' splice' + (n > 1 ? 's' : '') + '?' + (cs.length ? ' ' + esc(cs.join(', ')) + (cs.length > 1 ? ' become' : ' becomes') + ' unfinished (it stops where the cable was).' : '') + ' Undo brings it back.', 'Remove', go, { bad: true, title: 'Remove this cable?' });
    else go();
    return true;
  }
  /* ---------- (Beta 7.34, item 66, the owner: "allow users to delete elements as needed") Delete (the bar's button, the Delete key, the right-click
     menu): an element or a cable placed on the page is deleted (its splices with it); one of the survey is removed from the splicing details
     (A.hide), its record unchanged, said on the Splicing page with Bring back; a text box is deleted. One step to Undo ---------- */
  /** fiber numbers as ranges: F1–4, F7 */
  function fRange(L) { L = L.filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (a, b) { return a - b; }); var out = [], s0 = null, p = null;
    L.concat([null]).forEach(function (v) { if (s0 != null && v === p + 1) { p = v; return; } if (s0 != null) out.push(s0 === p ? 'F' + s0 : 'F' + s0 + '–' + p); s0 = p = v; }); return out.join(', '); }
  function cvRec(id) { return (cv().recs || []).filter(function (r) { return r.id === id; })[0] || null; }
  function delOf(keys) {
    /* (stage 37, item 141) o.plan: what only the plan can take off (where cables meet with no closure, where a cable leaves the map) */
    var o = { pts: [], cabs: [], notes: [], plan: [] }, add = function (L, v) { if (v && L.indexOf(v) < 0) L.push(v); };
    keys.forEach(function (k) { var a = String(k).split(':'), p = C.partInfo(k);
      if (a[0] === 'note') add(o.notes, a.slice(1).join(':'));
      else if ((a[0] === 'sym' || a[0] === 'lbl') && a[1] === 'off' && a[2] && B().offBy && B().offBy['off:' + a[2]]) add(o.plan, 'off:' + a[2]);
      else if ((a[0] === 'sym' || a[0] === 'lbl') && a[1] && C.ptType(a[1]) === 'meet') add(o.plan, a[1]);
      else if ((a[0] === 'sym' || a[0] === 'lbl') && a[1] && !/^off$/.test(a[1]) && B().ptBy[a[1]]) add(o.pts, a[1]);
      else if (p.cab && /^(cab|clbl|len)$/.test(p.kind)) { var c = C.cabOf(p.cab); if (c) add(o.cabs, c.fid); } });
    return o;
  }
  /* what a point or a cable is to Delete: placed here (deleted) or the survey's (removed from the splicing details) */
  var placedPt = function (id) { return !!cvRec(id) || madeHere(id); }, placedCab = function (fid) { return isX(fid) || isCv(fid); };
  /* (stage 37, item 141) a plan's pole given a closure on this page (A.encType, from: 'pole'): deleted here; the cables meet there again */
  function madeHere(id) { var t = (ST.A.encType || {})[id]; return !!(t && t.from === 'pole' && !cvRec(id)); }
  /* (stage 38, item 146) a closure or dummy NAP of the plan (on a pole, a handhole, a manhole or a service box; not put here, not a CEF plan's), when
     the app can change the plan: what goes from the plan with it (its record's answer, or its Closure / NAP record) */
  function planEnc(id) {
    if (placedPt(id) || /^cefclo-/.test(String(id)) || !C.canHost('planEdit')) return false; var t = C.ptType(id); if (t !== 'closure' && t !== 'dnap') return false;
    var r = C.recOfApp(id); return !!r && !r.cef && /^(Pole|Handhole|Manhole|Service box)$/.test(r.element || 'Pole') && !!C.kindOfRec(r);
  }
  function cefEnc(id) { if (placedPt(id)) return false; var r = C.recOfApp(id); return C.ptType(id) === 'closure' && (/^cefclo-/.test(String(id)) || !!(r && r.cef)); }
  /* its CEF plan's site: the far end of the CEF plan's UG cable from it */
  function cefSite(id) { var R = ((ST.P && ST.P.runs) || []).filter(function (q) { return q.cef && q.path.indexOf(id) >= 0; })[0]; return R ? (R.path[0] === id ? R.path[R.path.length - 1] : R.path[0]) : ''; }
  function cefSay(ids) { return ids.map(function (id) { var s0 = cefSite(id); return '<b>' + esc(nm(id)) + '</b> is the CEF plan\'s closure (its riser pole' + (s0 ? ', ' + esc(nm(s0)) : '') + '): remove or change it on that CEF plan (its site on the map, CEF plan).'; }).join(' '); }
  var encWordOf = function (id) { var r = C.recOfApp(id); return C.kindOfRec(r) === 'dnap' ? 'dummy NAP' : 'closure'; };
  function planHow(id) { var r = C.recOfApp(id) || {}, t = C.kindOfRec(r), pin = C.encRec(id, t) !== id; return pin ? 'its ' + (t === 'dnap' ? 'NAP' : 'Closure') + ' record deleted' : 'the ' + (r.element && r.element !== 'Pole' ? String(r.element).toLowerCase() : 'pole') + '\'s ' + (t === 'dnap' ? 'NAP' : 'Closure') + ' off'; }
  function planOff(id) { var r = C.recOfApp(id) || {}, t = C.kindOfRec(r) || 'closure', pin = C.encRec(id, t); return C.op('plan', id, { act: 'off', type: t, pin: pin !== id ? pin : '' }, null); }
  /* (stage 38, item 147) where cables meet with no closure: made on the plan (the app's rule, P.meet): one cable (Connected), a closure, a dummy NAP */
  function planMeet(id, how) {
    if (ST.viewOnly || C.ptType(id) !== 'meet' || !C.canHost('planEdit')) return false; var M = ((ST.P || {}).meet || {})[id] || {};
    if (how === 'join' && !M.join) { window.UI.toast('Not one cable here: the cables differ (type or size), or more than two meet. A closure joins them', 'bad'); return false; }
    if (how === 'dn' && !M.dn) { window.UI.toast('A dummy NAP needs the same cable on both sides (and no figure 8): a closure here', 'bad'); return false; }
    var w = nm(id), say = how === 'join' ? (M.riser ? 'One cable at ' + w + ' (no closure): the AE cable goes on underground as its UG cable, each part its own type and length on the plan; the splicing and the drawings follow' : 'One cable at ' + w + ' (no closure): the two RUNs are one RUN on the plan; the splicing, the drawings and the BOQ follow') : (how === 'dn' ? 'Dummy NAP' : 'Closure') + ' put on the plan at ' + w + ' (new; its ID and size in the pole\'s record): the cables are spliced there';
    var goTo = how === 'join' ? 'home' : null;
    return C.change(how === 'join' ? 'one cable at ' + w : (how === 'dn' ? 'dummy NAP' : 'closure') + ' put on the plan at ' + w, function () { setTimeout(function () { window.UIpanel.openPanel(goTo || C.pageOf(id)); }, 0); },
      { host: [C.op('plan', id, { act: how }, null)], say: say + ' · Undo takes it back', always: true });
  }
  function planSay(ids) { return ids.map(function (id) { return C.ptType(id) === 'meet' ? nm(id) + ' (cables meet there with no closure)' : nm(id) + ' (where a cable leaves the map)'; }).join(', ') + ': on the plan. Delete or change it there (the page follows the plan)'; }
  function delItems(keys, o) {
    o = o || {}; var d = Array.isArray(keys) ? delOf(keys) : keys;
    if (!Array.isArray(keys)) { d = { pts: (d.pts || []).slice(), cabs: d.cabs || [], notes: d.notes || [], plan: (d.plan || []).slice() }; d.pts = d.pts.filter(function (id) { if (String(id).indexOf('off:') === 0 || C.ptType(id) === 'meet') { d.plan.push(id); return false; } return true; }); }
    var mk = d.pts.filter(madeHere); d.pts = d.pts.filter(function (id) { return !madeHere(id); });
    var n = d.pts.length + d.cabs.length + d.notes.length + mk.length;
    if (!n) { window.UI.toast(d.plan && d.plan.length ? planSay(d.plan) : 'Nothing to delete here: select an element, a cable or a text box', 'bad'); return false; }
    if (mk.length && !d.pts.length && !d.cabs.length && !d.notes.length) {
      C.change('closure deleted: ' + mk.map(nm).join(', '), function () { ['encType', 'encSize'].forEach(function (k) { if (ST.A[k]) { ST.A[k] = Object.assign({}, ST.A[k]); mk.forEach(function (id) { delete ST.A[k][id]; }); } }); },
        { say: 'Deleted: ' + mk.map(nm).join(', ') + ' (put here on this page) · the cables meet there with no closure; its splices are kept for when a closure is back · Undo brings it back', always: true });
      ST.sel = []; if (/^(enc|fdu):/.test(ST.panel.at || '') && mk.indexOf(String(ST.panel.at).slice(4)) >= 0) window.UIpanel.openPanel(C.pageOf(String(ST.panel.at).slice(4))); else window.UI.render();
      return true;
    }
    d.pts = d.pts.concat(mk); n = d.pts.length + d.cabs.length + d.notes.length;
    var pp = d.pts.filter(placedPt), sp = d.pts.filter(function (id) { return !placedPt(id); }), pc = d.cabs.filter(placedCab), sc = d.cabs.filter(function (f) { return !placedCab(f); });
    /* the cables placed here that end on a point deleted go with it */
    /* (stage 32, Q5, the owner: erasing a part that has fibers "asks first and says which fibers it cuts") the fibers of its splices, by cable */
    var cut = {}, cutAdd = function (e) { var f = e && e.k ? C.PIPE.fidOfKey(e.k) : ''; if (f && +e.f > 0) (cut[f] = cut[f] || []).push(+e.f); };
    var gone = {}; pp.forEach(function (id) { gone[id] = 1; var r = cvRec(id) || {}; [r._odf].concat(r._odfs || [], [id + 'o', id + 'a', id + 'b']).forEach(function (x) { if (x) gone[x] = 1; }); });
    var runsLeft = (cv().runs || []).map(function (R) { return Object.assign({}, R, { path: R.path.filter(function (x) { return !gone[x]; }) }); }), dropR = runsLeft.filter(function (R) { return R.path.length < 2; }).map(function (R) { return R.fid; });
    var fids = pc.concat(dropR.filter(function (f) { return pc.indexOf(f) < 0; })), mine = function (k) { var f = C.PIPE.fidOfKey(k); if (fids.indexOf(f) >= 0) return true; return String(k).split('~').slice(1).some(function (x) { return gone[x]; }); };
    var nSpl = 0; Object.keys(ST.A.spl || {}).forEach(function (at) { (ST.A.spl[at].joins || []).forEach(function (j) { if (gone[at] || mine(j.a.k) || mine(j.b.k)) { nSpl++; cutAdd(j.a); cutAdd(j.b); } }); });
    pp.concat(sp).forEach(function (id) { var J = []; try { J = (Jn().C(id) || {}).joins || []; } catch (x) { J = []; } J.forEach(function (j) { cutAdd(j.a); cutAdd(j.b); }); }); /* (its splices as the plan and you made them) */
    var cutTxt = Object.keys(cut).map(function (f) { return fRange(cut[f]) + ' of ' + cabName(f); }).join('; '), toR = runsLeft.filter(function (R) { return dropR.indexOf(R.fid) >= 0; }).map(function (R) { return R.path.length ? nm(R.path[0]) : 'nothing else'; });
    var names = pp.concat(sp).map(nm).concat(pc.concat(sc).map(cabName)).concat(d.notes.length ? [d.notes.length + ' text box' + (d.notes.length > 1 ? 'es' : '')] : []);
    var say = (pp.length + pc.length + d.notes.length ? 'Deleted: ' + pp.map(nm).concat(pc.map(cabName)).concat(d.notes.length ? [d.notes.length + ' text box' + (d.notes.length > 1 ? 'es' : '')] : []).join(', ') + (nSpl ? ' and ' + nSpl + ' splice' + (nSpl > 1 ? 's' : '') : '') + (dropR.length ? ' with ' + (pp.length > 1 ? 'their' : 'its') + ' cable' + (dropR.length > 1 ? 's' : '') + ' to ' + runsLeft.filter(function (R) { return dropR.indexOf(R.fid) >= 0; }).map(function (R) { return R.path.length ? nm(R.path[0]) : 'nothing else'; }).join(', ') : '') : '') +
      (sp.length + sc.length ? (pp.length + pc.length + d.notes.length ? ' · ' : '') + 'Removed from the splicing details: ' + sp.map(nm).concat(sc.map(cabName)).join(', ') + ' (the survey\'s records are unchanged; Bring back on the Splicing page)' : '') + ' · Undo brings ' + (n > 1 ? 'them' : 'it') + ' back';
    /* (stage 38, item 146) planIds: the plan's closures and dummy NAPs that go from the plan too (through the app, as on the plan), not left out here */
    var go = function (planIds) {
      var PL = planIds || [], spH = sp.filter(function (id) { return PL.indexOf(id) < 0; }), host = PL.map(planOff);
      var oth = pp.map(nm).concat(spH.map(nm), pc.concat(sc).map(cabName)).concat(d.notes.length ? [d.notes.length + ' text box' + (d.notes.length > 1 ? 'es' : '')] : []);
      var say1 = PL.length ? 'Removed from the plan: ' + PL.map(function (id) { return nm(id) + ' (' + planHow(id) + ')'; }).join(', ') + ' · the cables there only meet' + (oth.length ? ' · also ' + oth.join(', ') : '') + ' · Undo brings ' + (n > 1 ? 'them' : 'it') + ' back' : say;
      C.change(PL.length ? (n > 1 ? n + ' items deleted' : 'removed from the plan: ' + names[0]) : n > 1 ? n + ' items deleted' : (sp.length + sc.length ? 'removed from the splicing details: ' : 'deleted: ') + names[0], function () {
        var A = ST.A, c1 = Object.assign({}, cv());
        if (pp.length || fids.length) {
          c1.recs = (c1.recs || []).filter(function (r) { return !gone[r.id]; }); c1.runs = runsLeft.filter(function (R) { return fids.indexOf(R.fid) < 0; }); c1.ins = (c1.ins || []).filter(function (q) { return !gone[q.id]; });
          if (A.xcab) A.xcab = A.xcab.filter(function (x) { return fids.indexOf(x.id) < 0 && !gone[x.at]; });
          A.spl = Object.assign({}, A.spl); Object.keys(A.spl).forEach(function (at) { if (gone[at]) { delete A.spl[at]; return; } var s0 = A.spl[at]; A.spl[at] = Object.assign({}, s0, { joins: (s0.joins || []).filter(function (j) { return !mine(j.a.k) && !mine(j.b.k); }) }); });
          ['cid', 'cleg', 'tubes', 'tbf', 'cst'].forEach(function (k) { if (A[k]) { A[k] = Object.assign({}, A[k]); fids.forEach(function (f) { delete A[k][f]; }); } });
          ['byp', 'encType', 'encSize', 'pig', 'str', 'st', 'live', 'size', 'blive', 'odfx', 'asf'].forEach(function (k) { if (A[k]) { A[k] = Object.assign({}, A[k]); Object.keys(gone).forEach(function (id) { delete A[k][id]; }); } });
          ['sld', 'det'].forEach(function (v) { var E = ST.E[v] = Object.assign({}, ST.E[v]); Object.keys(gone).forEach(function (id) { delete E['sym:' + id]; delete E['lbl:' + id]; Object.keys(E).forEach(function (k2) { if (k2.indexOf('lbl:' + id + ':') === 0) delete E[k2]; }); }); }); /* ([E56] its words' pieces too) */
          if (A.photos) { A.photos = Object.assign({}, A.photos); Object.keys(gone).forEach(function (id) { delete A.photos['pt:' + id]; }); fids.forEach(function (f) { delete A.photos['cab:' + f]; }); } /* (stage 28, item 68) its photos with it (Undo brings them back) */
          A.canvas = c1;
        }
        if (spH.length || sc.length) { A.hide = Object.assign({}, A.hide); spH.forEach(function (id) { A.hide[id] = true; }); sc.forEach(function (f) { A.hide[f] = true; }); }
        if (d.notes.length) A.texts = (A.texts || []).filter(function (t) { return d.notes.indexOf(t.id) < 0; });
      }, { say: say1, always: !!(dropR.length || nSpl || PL.length), host: host.length ? host : null }); /* (stage 31, F17: what goes with it is always said) */
      ST.sel = []; if (/^(enc|fdu|cab):/.test(ST.panel.at || '') && d.pts.concat(d.cabs).indexOf(String(ST.panel.at).slice(4)) >= 0) window.UIpanel.openPanel('home'); else window.UI.render();
    };
    /* (stage 38, item 146, the owner: "remove a closure on the splicing details should also remove that same closure elsewhere on the plan") a
       closure or dummy NAP of the plan: from the plan too (the pole's Closure or NAP answer off, or its Closure / NAP record deleted, as on the
       plan; the page follows: the cables there only meet), or from the splicing details only (left out here, Bring back), or not at all. A CEF
       plan's closure on its riser pole is that CEF plan's: said, with its site (on the map) */
    var pe = o.now ? [] : sp.filter(planEnc), ce = o.now ? [] : sp.filter(cefEnc);
    if (pe.length) {
      var w1 = pe.map(function (id) { return encWordOf(id) + ' <b>' + esc(nm(id)) + '</b>'; }).join(', '), rest = pp.map(nm).concat(sp.filter(function (id) { return pe.indexOf(id) < 0; }).map(nm), pc.concat(sc).map(cabName));
      window.UIdd.ask('Remove ' + w1 + ' from the plan too? The cables there will only meet (no fiber goes from one to the other until a closure is back). ' + (pe.length > 1 ? 'Their records change' : 'Its record changes') + ' as on the plan: ' + esc(pe.map(planHow).join(', ')) + '; the map, the Drawing and the BOQ follow. ' +
        (ce.length ? cefSay(ce) + ' ' : '') + (rest.length ? 'Also: <b>' + esc(rest.join(', ')) + '</b>. ' : '') + (nSpl ? 'Its ' + nSpl + ' splice' + (nSpl > 1 ? 's are' : ' is') + ' kept for when a closure is back. ' : '') + 'Or remove ' + (pe.length > 1 ? 'them' : 'it') + ' from the splicing details only (the plan unchanged). Undo brings ' + (n > 1 ? 'them' : 'it') + ' back.',
        'Remove from the plan', function () { go(pe); }, { bad: true, title: 'Remove ' + (pe.length > 1 ? pe.length + ' closures' : encWordOf(pe[0])) + ' from the plan too?', alt: { label: 'Only from the splicing', fn: function () { go(); }, title: 'Left out of the splicing details only: the plan, its records and the map unchanged (Bring back on the Splicing page)' } });
      return true;
    }
    if (ce.length && !o.now) {
      var site = cefSite(ce[0]);
      window.UIdd.ask(cefSay(ce) + ' Here ' + (ce.length > 1 ? 'they' : 'it') + ' can be left out of the splicing details only (the CEF plan unchanged; Bring back on the Splicing page). Undo brings ' + (n > 1 ? 'them' : 'it') + ' back.', 'Only from the splicing', function () { go(); },
        { title: 'A CEF plan\'s closure', alt: site && C.canHost('showOnMap') && C.appRec(site) ? { label: 'Show its site on the map', fn: function () { window.UI.showOnMap(site); }, title: 'The page closes (your work is kept) and the map shows the site: open its CEF plan there' } : null });
      return true;
    }
    if ((sp.length || sc.length || nSpl || dropR.length || cutTxt) && !o.now) window.UIdd.ask((sp.length + sc.length ? 'Remove <b>' + esc(sp.map(nm).concat(sc.map(cabName)).join(', ')) + '</b> from the splicing details? The survey\'s record' + (sp.length + sc.length > 1 ? 's stay' : ' stays') + ' as ' + (sp.length + sc.length > 1 ? 'they are' : 'it is') + ' (the map is not changed). ' : '') +
      (pp.length + pc.length + d.notes.length ? 'Delete <b>' + esc(pp.map(nm).concat(pc.map(cabName)).join(', ') || 'the text') + '</b>' + (nSpl ? ' and ' + nSpl + ' splice' + (nSpl > 1 ? 's' : '') : '') + '? ' : nSpl ? 'Its ' + nSpl + ' splice' + (nSpl > 1 ? 's go' : ' goes') + ' with it. ' : '') +
      (cutTxt ? 'It cuts <b>' + esc(cutTxt) + '</b>. ' : '') + (toR.length ? (pp.length > 1 ? 'Their' : 'Its') + ' cable' + (toR.length > 1 ? 's' : '') + ' to ' + esc(toR.join(', ')) + (toR.length > 1 ? ' go' : ' goes') + ' with it. ' : '') + 'Undo brings ' + (n > 1 ? 'them' : 'it') + ' back.', sp.length + sc.length && !(pp.length + pc.length) ? 'Remove from the splicing details' : 'Delete', go, { bad: true, title: 'Delete?' });
    else go();
    return true;
  }
  /* (stage 32, item 97, the owner: "the single line diagram will be the source of truth in terms of elements and connections on the detailed") a
     cable placed here re-pointed on the single line: one of its ends' handles dropped on another element moves that end there. Its splices (and
     the plan's) at the old end go: asked first, named as an erase is (Q5). Its own hand moves go (it is laid again); everything else stays where
     it is, and the detailed drawing follows (its fiber lines re-routed, joined). A survey cable's ends are as surveyed. */
  function repoint(key, oldId, newId, o) {
    o = o || {}; var pk = String(key).replace(/^cab:/, ''), f = C.PIPE.fidOfKey(pk), R = (cv().runs || []).filter(function (q) { return q.fid === f; })[0];
    if (!R) { window.UI.toast('A cable from the survey: its ends are as surveyed (change them on the As-Plan)', 'bad'); return false; }
    var i = R.path[0] === oldId ? 0 : R.path[R.path.length - 1] === oldId ? R.path.length - 1 : -1;
    if (i < 0) { window.UI.toast('Only an end of the cable goes to another element: its closures and dummy NAPs stay on it', 'bad'); return false; }
    if (R.path.indexOf(newId) >= 0) { window.UI.toast(nm(newId) + ' is on this cable already', 'bad'); return false; }
    var p2 = R.path.slice(); p2[i] = newId; var mine = function (k) { return C.PIPE.fidOfKey(k) === f; }, cut = {}, nSpl = 0, cutAdd = function (e) { var g = e && e.k ? C.PIPE.fidOfKey(e.k) : ''; if (g && +e.f > 0) (cut[g] = cut[g] || []).push(+e.f); };
    ((((ST.A.spl || {})[oldId]) || {}).joins || []).forEach(function (j) { if (mine(j.a.k) || mine(j.b.k)) { nSpl++; cutAdd(j.a); cutAdd(j.b); } });
    var J = []; try { J = (Jn().C(oldId) || {}).joins || []; } catch (x) { J = []; } J.forEach(function (j) { if (mine(j.a.k) || mine(j.b.k)) { cutAdd(j.a); cutAdd(j.b); } });
    var cutTxt = Object.keys(cut).map(function (g) { return fRange(cut[g]) + ' of ' + cabName(g); }).join('; '), old = C.piecesOf(f).filter(function (q) { return q.from === oldId || q.to === oldId; }).map(function (q) { return q.key; });
    var say = cabName(f) + ': its end moved from ' + nm(oldId) + ' to ' + nm(newId) + (nSpl ? ', ' + nSpl + ' splice' + (nSpl > 1 ? 's' : '') + ' at ' + nm(oldId) + ' gone' : '') + ' · Undo puts it back';
    var go = function () {
      C.change('cable end moved to ' + nm(newId), function () {
        var A = ST.A, c1 = Object.assign({}, cv()); c1.runs = c1.runs.map(function (q) { return q.fid === f ? Object.assign({}, q, { path: p2 }) : q; }); A.canvas = c1;
        if (A.spl && A.spl[oldId]) { A.spl = Object.assign({}, A.spl); A.spl[oldId] = Object.assign({}, A.spl[oldId], { joins: (A.spl[oldId].joins || []).filter(function (j) { return !mine(j.a.k) && !mine(j.b.k); }) }); }
        ['sld', 'det'].forEach(function (v) { var E = ST.E[v] = Object.assign({}, ST.E[v]); Object.keys(E).forEach(function (k) { var a = C.pkOf(k, v); if (/^(cab|clbl|len)$/.test(a.kind) && old.indexOf(a.cab) >= 0) delete E[k]; }); });
      }, { say: say, always: true });
      ST.sel = []; window.UI.render();
    };
    if ((nSpl || cutTxt) && !o.now) window.UIdd.ask('Move the end of <b>' + esc(cabName(f)) + '</b> from ' + esc(nm(oldId)) + ' to <b>' + esc(nm(newId)) + '</b>? It cuts <b>' + esc(cutTxt) + '</b> at ' + esc(nm(oldId)) + '. Undo puts it back.', 'Move the end', go, { bad: true, title: 'Move the cable\'s end' });
    else go();
    return true;
  }
  /* the survey's items removed from the splicing details: listed on the Splicing page, each with Bring back */
  function hiddenHtml() {
    var H = ST.A.hide || {}, ids = Object.keys(H).filter(function (k) { return H[k]; }); if (!ids.length) return '';
    var nameOf = function (id) { var mN = /^(.*)~nap(\d*)$/.exec(id); if (mN) { var rp = C.recOfApp(mN[1]) || {}; return 'NAP box on ' + String(rp.poleId || mN[1]).split(' / ')[0]; } /* ((stage 39, item 149)) */ var R = C.runOfApp(id); if (R) return 'Cable ' + (R.cid || ('RUN ' + R.n)) + ' · ' + R.size + 'C'; var r = C.recOfApp(id) || {}; return String(r.closureId || r.napId || String(r.poleId || id).split(' / ')[0]); };
    return '<div class="sec">Removed from the splicing details <small>' + ids.length + '</small>' + C.info('Left out of the splicing details only: the survey\'s records and the map are not changed. Bring one back here, or Undo.', 'About removed items') + '</div>' +
      ids.map(function (id) { return '<div class="item cvrow"><span class="tx"><b>' + esc(nameOf(id)) + '</b><small>its survey record is unchanged</small></span><button type="button" class="btn sm ghost" data-cv="unhide" data-v="' + esc(id) + '">Bring back</button></div>'; }).join('');
  }
  function unhide(id) { C.change('brought back', function () { ST.A.hide = Object.assign({}, ST.A.hide); delete ST.A.hide[id]; }, { say: 'Back in the splicing details' }); }
  /* a page's Delete button: what it does for this one */
  function delRow(id, isCab) {
    if (ST.viewOnly) return ''; var placed = isCab ? placedCab(id) : placedPt(id), pl = !isCab && !placed && planEnc(id); /* ((stage 38, item 146) the plan's closure: from the plan too, or here only: asked) */
    return '<div class="btnrow delrow"><button type="button" class="btn sm bad-o" data-xf="' + (isCab ? 'delcab' : 'del') + '" data-v="' + esc(id) + '" title="' + (placed ? 'Delete it (Delete)' : pl ? 'Remove it from the plan too, or from the splicing details only (asked first) (Delete)' : 'Leave it out of the splicing details; its survey record stays as it is (Delete)') + '"><svg class="ic" aria-hidden="true"><use href="#ce-bin"/></svg>' + (placed ? 'Delete' : pl ? 'Remove ' + encWordOf(id) + '…' : 'Remove from the splicing details') + '</button></div>';
  }

  /* (stage 37, item 141) where cables meet with no closure on the plan: a closure put on that pole on this page only (kept with the splicing,
     listed as not on the As-Plan; its splices as any closure's). Put on the plan, the plan's closure takes its place */
  function putClosure(id) {
    if (ST.viewOnly || C.ptType(id) !== 'meet') return false; var all = (ST.P.records || []).concat(cv().recs || []), name = nextName('C', all);
    C.change('closure put at ' + nm(id), function () { ST.A.encType = Object.assign({}, ST.A.encType); ST.A.encType[id] = { to: 'closure', name: name, from: 'pole' }; },
      { say: name + ' put on ' + nm(id) + ': the cables are spliced there (straight through where they can). Not on the As-Plan: put it on the plan too' });
    window.UIpanel.openPanel('enc:' + id); return true;
  }
  /* (demo 6, item 20) your text boxes deleted (Delete in Edit) */
  function delNotes(ids) { var L = (ST.A.texts || []).filter(function (t) { return ids.indexOf(t.id) < 0; }); if (L.length === (ST.A.texts || []).length) return; C.change('text box deleted', function () { ST.A.texts = L; }, { say: (ids.length > 1 ? ids.length + ' text boxes' : 'Text box') + ' deleted · Undo brings it back' }); }
  function removeHtml(fid) {
    if (!isX(fid) && !isCv(fid)) return '<div class="sec">Remove <small>a cable of the As-Plan</small></div><p class="lead"><small>This cable is the project\'s (drawn in Route): removed here, it is only left out of the splicing details; the route keeps it.</small></p>' + delRow(fid, true);
    var n0 = splOf(fid);
    return '<div class="sec">Added by hand <small>' + (isX(fid) ? 'an existing cable drawn by you' : 'a cable you added on the canvas') + '</small></div><div class="btnrow"><button type="button" class="btn sm bad-o" data-xf="rmcab" data-v="' + esc(fid) + '" title="Remove this cable (Delete)"><svg class="ic" aria-hidden="true"><use href="#ce-bin"/></svg>Remove this cable</button>' + (n0 ? '<small class="mut">and its ' + n0 + ' splice' + (n0 > 1 ? 's' : '') + '</small>' : '') + '</div>';
  }
  function removeHtmlOld(fid) {
    if (!isX(fid)) return '';
    var n = 0; Object.keys(ST.A.spl || {}).forEach(function (id) { (ST.A.spl[id].joins || []).forEach(function (j) { if (C.PIPE.fidOfKey(j.a.k) === fid || C.PIPE.fidOfKey(j.b.k) === fid) n++; }); });
    if (ST.rmAsk === fid) return '<div class="msg bad">Remove this existing cable from the project' + (n ? ', and its ' + n + ' splice' + (n > 1 ? 's' : '') : '') + '? <div class="btnrow"><button type="button" class="btn sm" data-xf="rmno" data-v="' + esc(fid) + '">Keep it</button><button type="button" class="btn sm bad" data-xf="rmyes" data-v="' + esc(fid) + '">Remove</button></div></div>';
    return '<div class="sec">Added by hand <small>an existing cable drawn by you</small></div><div class="btnrow"><button type="button" class="btn sm ghost" data-xf="rm" data-v="' + esc(fid) + '">Remove this cable…</button></div>';
  }
  function removeAct(a, fid) {
    if (a === 'rm') { ST.rmAsk = fid; window.UIpanel.renderPanel(); return; }
    if (a === 'rmno') { ST.rmAsk = null; window.UIpanel.renderPanel(); return; }
    if (a === 'rmyes') {
      ST.rmAsk = null; var x = (ST.A.xcab || []).filter(function (y) { return y.id === fid; })[0]; if (!x) return; var mine = function (k) { return C.PIPE.fidOfKey(k) === fid; }, n = 0;
      C.change('existing cable removed', function () {
        var A = ST.A; A.xcab = A.xcab.filter(function (y) { return y.id !== fid; });
        A.spl = Object.assign({}, A.spl); Object.keys(A.spl).forEach(function (id) { var s = A.spl[id], js = (s.joins || []).filter(function (j) { return !mine(j.a.k) && !mine(j.b.k); }); n += (s.joins || []).length - js.length; A.spl[id] = Object.assign({}, s, { joins: js }); });
        ['cid', 'cleg', 'tubes'].forEach(function (k) { if (A[k] && fid in A[k]) { A[k] = Object.assign({}, A[k]); delete A[k][fid]; } }); if (A.off) { A.off = Object.assign({}, A.off); delete A.off['xb_' + fid]; }
      }, { say: 'Removed the existing cable' + (x.cid ? ' ' + x.cid : '') + ' and its splices' });
      window.UIpanel.openPanel(C.pageOf(x.at));
    }
  }
  function act(a, v) {
    if (a === 'napdel') return window.UIpanel.napDel(v); /* ((stage 39, item 149) a NAP box: removed, from the plan too (asked); its fiber the app's again) */
    if (a === 'napauto') return window.UIpanel.napFix(v, '');
    if (a === 'rmcab') return removeCab(v);
    if (a === 'type') return setType([String(ST.panel.at || '').slice(4)], v);
    if (a === 'st') return setSt(String(ST.panel.at || '').slice(4), v);
    if (a === 'del') return delItems({ pts: [v], cabs: [], notes: [] });
    if (a === 'meetclo') return putClosure(v);
    if (a === 'meetjoin') return planMeet(v, 'join');
    if (a === 'meetpclo') return planMeet(v, 'clo');
    if (a === 'meetpdn') return planMeet(v, 'dn');
    if (a === 'delcab') return delItems({ pts: [], cabs: [v], notes: [] });
    if (a === 'pig') return setPig(String(ST.panel.at || '').slice(4), v);
    if (a === 'pign') { var e = $('pigN'), n = e ? Math.round(+e.value) : NaN; if (!(n >= 0 && n <= DNAP_MAX)) { window.UI.toast('Type 0 to ' + DNAP_MAX, 'bad'); return; } return setPig(String(ST.panel.at || '').slice(4), n); }
    if (a === 'size' || a === 'tube' || a === 'add' || a === 'to') return formAct(a, v);
    if (a === 'rm' || a === 'rmno' || a === 'rmyes') return removeAct(a, v);
  }

  /* ---------- the detailed drawing's fiber crossings (the owner: "arrange it properly as to not to cross each fiber if possible"): every
     two fiber lines that cross, in all and inside a closure's ellipse ---------- */
  var crossings = C.PIPE.crossings;
  /* the crossings now: in all, and at each closure (inside its ellipse) */
  function crossNow() {
    var O = C.out('det'), X = crossings(O.prims), at = {};
    O.prims.forEach(function (p) { if (p.k === 'pl' && p.close && p.u && /^pt:/.test(p.u) && C.ptType(p.u.slice(3)) === 'closure') { var xs = p.pts.map(function (q) { return q[0]; }), ys = p.pts.map(function (q) { return q[1]; }), x0 = Math.min.apply(null, xs), x1 = Math.max.apply(null, xs), y0 = Math.min.apply(null, ys), y1 = Math.max.apply(null, ys);
      at[p.u.slice(3)] = X.filter(function (c) { return c[0] >= x0 && c[0] <= x1 && c[1] >= y0 && c[1] <= y1; }).length; } });
    return { total: X.length, at: at };
  }

  /* ---------- (demo 4, the owner: "as well as splicing and termination count on the BOQ") a small BOQ preview: closures by size, dummy NAPs,
     splices, terminations. The app writes the closure's size to its record (boq.clo) and counts the rest the same way ---------- */
  function boq() { var o = C.PIPE.boqOf(K()); o.cloEx = o.cloEx.map(nm); return o; }
  function boqHtml() {
    var b = boq(), sizes = Object.keys(b.clo).sort(function (x, y) { return parseInt(x, 10) - parseInt(y, 10); });
    var rows = [['New closures', sizes.length ? sizes.map(function (k) { return b.clo[k] + ' × ' + k; }).join(', ') : 'none'], ['Existing closures re-entered', b.cloEx.length ? b.cloEx.join(', ') : 'none'],
      ['Dummy NAPs (new)', String(b.dnap)], ['Fiber splices', b.splN + (b.spl.length ? ' (' + b.spl.map(function (x) { return nm(x.id) + ' ' + x.n; }).join(', ') + ')' : '')],
      ['of them straight splices of the main', b.strN + (b.str.length ? ' (' + b.str.map(function (x) { return nm(x.id) + ' ' + x.n; }).join(', ') + ')' : '')],
      ['Fiber terminations', b.termN + (b.term.length ? ' (' + b.term.map(function (x) { return nm(x.id) + ' ' + x.n; }).join(', ') + ')' : '')]].concat(b.cordN ? [['Patch cords (bypass)', b.cordN + ' (' + b.cord.map(function (x) { return nm(x.id) + ' ' + x.n; }).join(', ') + ')']] : []);
    return C.fold('h.boq', 'BOQ preview', b.splN + ' splices' + (b.strN ? ' (' + b.strN + ' straight)' : '') + ' · ' + b.termN + ' terminations' + (b.cordN ? ' · ' + b.cordN + ' patch cord' + (b.cordN > 1 ? 's' : '') : ''), '<div class="boqt" id="boqBox">' +
      rows.map(function (r) { return '<div><span>' + esc(r[0]) + '</span><b>' + esc(r[1]) + '</b></div>'; }).join('') + '<p class="lead"><small>From the closures\' records (their size as Change size sets it) and the splicing: the app\'s BOQ counts the same way. A straight splice is a splice: each one counts.</small></p></div>', false, { id: 'boqBtn' });
  }

  /* ---------- (demo 4, the owner: "select multiple new closure/Dummy NAP and set it as straight spliced (meaning all fiber splice in order). also
     allow selected to be changed to a dummynap to closure or closure to dummy nap") ---------- */
  var JC = window.UIjoinCore;
  function straight(ids) {
    var plan = [], skip = [], mains = [];
    ids.forEach(function (id) {
      var t = C.ptType(id); if (t !== 'closure' && t !== 'dnap') return; if (C.ptSt(id) === 'existing') { skip.push(nm(id) + ': existing'); return; }
      var S = Jn().C(id), two = S.main && S.main.ends.length === 2 ? S.main.ends.slice() : S.ends.length === 2 ? S.ends.slice() : null;
      if (!two) { skip.push(nm(id) + ': ' + S.ends.length + ' cables (choose two in its panel)'); return; }
      var pa = JC.netOf(ctx().B).byK.get(two[0]), pb = JC.netOf(ctx().B).byK.get(two[1]);
      if (pa.fid === pb.fid) { var w = strCheck(id); if (w) { skip.push(nm(id) + ': ' + w.short); return; } if (!S.str) mains.push(id); else skip.push(nm(id) + ': straight spliced already'); return; }
      var ci = function (k) { var x = (ctx().baseInfo || {})[k]; return new Set(x ? x.live.concat(x.liveAtFdu || []) : []); }, la = ci(two[0]), lb = ci(two[1]), fs = [];
      for (var f = 1; f <= Math.min(pa.size, pb.size); f++) if (!S.idx.get(JC.ekey(two[0], f)) && !S.idx.get(JC.ekey(two[1], f))) fs.push(f); /* (demo 6, item 22: the active ones too: they stay active) */
      if (!fs.length) { skip.push(nm(id) + ': nothing free to splice'); return; }
      var lim = limit(id), have = count(id); if (lim && have + fs.length > lim) { skip.push(nm(id) + ': ' + (have + fs.length) + ' splices, it takes ' + lim + ' (change its size)'); return; }
      plan.push({ id: id, a: two[0], b: two[1], fs: fs, main: !!(S.main && S.main.ends.length === 2) });
    });
    if (plan.length || mains.length) C.change('straight spliced: ' + plan.map(function (x) { return x.id; }).concat(mains).map(nm).join(', '), function () {
      plan.forEach(function (x) { var s = JC.touch(ST.A, Jn(), x.id); x.fs.forEach(function (f) { s.joins.push({ a: { k: x.a, f: f }, b: { k: x.b, f: f }, st: 'planned' }); if (x.main && s.cut.indexOf(f) < 0) s.cut.push(f); }); });
      /* (demo 5, item 15) the main passing through: cut, every fiber spliced in order (the switch on its page: Straight spliced) */
      if (mains.length) { ST.A.str = Object.assign({}, ST.A.str); mains.forEach(function (id) { ST.A.str[id] = true; }); }
    }, { quiet: true });
    var said = plan.map(function (x) { return nm(x.id) + ' F' + fr(x.fs) + ' in order (' + x.fs.length + ')'; }).concat(mains.map(function (id) { var S2 = Jn().C(id); return nm(id) + ' the main ' + fr(S2.strF, 'F') + ' (' + S2.strF.length + ')'; }));
    window.UI.toast((said.length ? 'Straight spliced: ' + said.join('; ') : 'Nothing straight spliced') + (skip.length ? ' · Skipped: ' + skip.join('; ') : ''), said.length ? '' : 'bad');
    return { done: plan.map(function (x) { return x.id; }).concat(mains), skip: skip };
  }
  /* (demo 5, item 15) can the main be straight spliced here? null: yes; else why not (a 72C main in a dummy NAP: no, it holds 24 splices) */
  function strNeed(id) {
    var S = Jn().C(id), M = S.main; if (!M || M.ends.length !== 2) return null;
    var own = S.joins.filter(function (j) { return !j.str; }), used = new Set(), no = new Set(S.nostr || []), tm = S.term || new Map(), tc = new Set();
    own.forEach(function (j) { [j.a, j.b].forEach(function (e) { if (M.ends.indexOf(e.k) >= 0) used.add(e.f); }); }); M.ends.forEach(function (k) { (tm.get(k) || []).forEach(function (f) { tc.add(f); }); });
    var n = 0; for (var f = 1; f <= M.size; f++) if (!used.has(f) && !no.has(f) && !tc.has(f)) n++;
    return { str: n, own: own.length + (C.ptType(id) === 'dnap' ? dnapCount(id) : 0), size: M.size };
  }
  function strCheck(id) {
    var q = strNeed(id); if (!q) return { short: 'no main through it', text: 'No main passes through ' + nm(id) + ': nothing to straight splice.' };
    var lim = limit(id), dn = C.ptType(id) === 'dnap', K = JC.strKm(ST.A);
    if (dn && q.size > DNAP_MAX) return { dnap: true, short: 'a ' + q.size + 'C main is straight spliced in a hybrid closure', text: 'A ' + q.size + 'C main is straight spliced in a hybrid closure (every ' + K.clo + ' km); a dummy NAP holds ' + DNAP_MAX + ' splices.' };
    if (lim && q.own + q.str > lim) return { dnap: dn, short: (q.own + q.str) + ' splices, it takes ' + lim, text: 'Straight splicing the ' + q.size + 'C main here makes ' + (q.own + q.str) + ' splices: ' + (dn ? 'a dummy NAP holds ' + DNAP_MAX : 'a ' + lim + 'C closure takes ' + lim) + '. ' + (dn ? 'Use a hybrid closure here.' : 'Change its size.') };
    return null;
  }
  function setStr(id, on) {
    if (on) { var w = strCheck(id); if (w) { ST.strNo = { id: id, w: w }; C.setOpen('e.main', true); window.UIpanel.renderPanel(); window.UI.toast('Not straight spliced: ' + w.text, 'bad'); return false; } }
    ST.strNo = null;
    C.change(nm(id) + ': ' + (on ? 'straight spliced' : 'express'), function () { ST.A.str = Object.assign({}, ST.A.str); ST.A.str[id] = !!on; },
      { say: nm(id) + (on ? ': the main is cut and straight spliced, F1 to F1, F2 to F2…' : ': the main passes through uncut (express)') });
    return true;
  }
  function strAuto(id) { ST.strNo = null; C.change(nm(id) + ': the app\'s suggestion', function () { ST.A.str = Object.assign({}, ST.A.str); delete ST.A.str[id]; }, { say: nm(id) + ': back to the app\'s suggestion' }); }
  function toType(ids, to) {
    var ok = [], skip = [], P0 = ST.P, by = {}; P0.records.forEach(function (r) { by[r.id] = r; });
    ids.forEach(function (id) {
      var t = C.ptType(id), r = by[id]; if (t !== 'closure' && t !== 'dnap') return; if (t === to) return;
      if (C.ptSt(id) === 'existing') { skip.push(nm(id) + ': existing (as recorded)'); return; }
      if (to === 'dnap' && r && r.element !== 'Pole') { skip.push(nm(id) + ': a dummy NAP goes on a pole (this is a ' + String(r.element || '').toLowerCase() + ')'); return; }
      if (to === 'closure' && (ST.A.start === id || (ST.A.to || []).indexOf(id) >= 0 || Jn().conns.some(function (cn) { return cn.start === id || cn.end === id; }))) { skip.push(nm(id) + ': it is the small cell\'s ODF (connections end on its ports): it stays a dummy NAP'); return; }
      ok.push(id);
    });
    var hs = C.canHost('setEnclosure') ? ok.filter(function (id) { return C.appRec(id); }) : [];
    if (ok.length) C.change(ok.length + ' changed to ' + (to === 'dnap' ? 'dummy NAP' : 'closure'), function (res) {
      ST.A.encType = Object.assign({}, ST.A.encType);
      ok.forEach(function (id) { var i = hs.indexOf(id), held = i >= 0 && !C.overlaid(res[i], 'type') && C.kindOfRec(C.recOfApp(id)) === to;
        if (held) delete ST.A.encType[id]; else ST.A.encType[id] = { to: to, name: nm(id) }; });
    }, { quiet: true, host: hs.length ? hs.map(function (id) { var from = C.ptType(id); return C.op('enc', C.encRec(id, from), { type: to }, { type: from }); }) : null });
    var say = ok.map(function (id) { return nm(id) + (to === 'dnap' ? ' is a dummy NAP now: 24 splices at most (now ' + count(id) + '), its extra ports take 12C at most, it can be a small cell\'s ODF' : ' is a closure now: ' + (sizeOf(id) || 24) + 'C, ' + (sizeOf(id) || 24) + ' splices at most (now ' + count(id) + ')'); });
    reroute(ok);
    if (say.length || skip.length) window.UI.toast((say.length ? say.join(' · ') : '') + (skip.length ? (say.length ? ' · ' : '') + 'Not changed: ' + skip.join('; ') : ''), skip.length ? 'bad' : ''); /* (stage 31, item 87: nothing changed, nothing said) */
    return { done: ok, skip: skip };
  }
  /* (demo 7, item 38: "a type change must change everything") the page open on a point whose type changed reopens as its new type's page: a
     closure's (enc:) with its round face, size row and limits, or a dummy NAP's / an ODF's (fdu:) with its face, its 24 and its ports */
  function reroute(ids) {
    var at = String(ST.panel.at || ''); if (!/^(enc|fdu):/.test(at)) return;
    var cur = recOf(at.slice(4)); ids.forEach(function (id) { if (recOf(id) !== cur) return; var nid = B().ptBy[cur] ? cur : 'off:' + cur, r = C.pageOf(nid); window.UIpanel.openPanel(r); });
  }

  /* ---------- (demo 6, item 28, the owner: "TBF is on the closure splicing details in replacement to the fiber shown ... instead of F3-6 it will be
     TBF") each cable end at a closure or a dummy NAP: Not known? TBF (Active), or TBF (spare to use…, how many). The single line prints TBF in
     place of its fiber numbers on that side, the detailed its lane labels and splice notes, CONNECTIONS too; its splices still count. Listed to
     note (no warning); Known (the app's choice) clears it; splicing its fibers there clears it too. ---------- */
  function ctbfHtml(id) {
    var S = Jn().C(id); if (!S || S.ends.length < 2 || (B().ptBy[id] || {}).bypass) return '';
    var T = ST.A.ctbf || {}, set = S.ends.filter(function (k) { return T[id + '|' + k]; }), ex = C.ptSt(id) === 'existing';
    var body = '<p class="lead"><small>Its fibers here not known yet (an existing closure above all): TBF prints in place of the fiber numbers on that side, on both drawings and in CONNECTIONS. Nothing waits for it; the splices still count.</small></p>' + S.ends.map(function (k) {
      var t = T[id + '|' + k], c = C.cabOf(k) || {}, pc = (B().pieces || []).filter(function (q) { return q.key === k; })[0], far = '→ ' + (pc ? nm(pc.from === id ? pc.to : pc.from) : window.UIspl.endName(k, id, true));
      return '<div class="ctrow"><span class="tx"><b>' + esc(c.name || far) + '</b><small>' + esc(far) + '</small></span><span class="chips ddrow" data-dd="Not known?"><button type="button" class="chip sm" data-ct="set" data-k="' + esc(k) + '" data-v="off" aria-pressed="' + !t + '" data-ddtx="Known">Known (the app\'s choice)</button><button type="button" class="chip sm" data-ct="set" data-k="' + esc(k) + '" data-v="active" aria-pressed="' + !!(t && t.kind === 'active') + '">TBF (Active)</button><button type="button" class="chip sm" data-ct="set" data-k="' + esc(k) + '" data-v="spare" aria-pressed="' + !!(t && t.kind === 'spare') + '"' + (t && t.kind === 'spare' ? ' data-ddtx="TBF (' + (t.n || '?') + ' spare)"' : '') + '>TBF (spare to use…)</button></span>' +
        ((t && t.kind === 'spare') || ST.ctAsk === id + '|' + k ? '<span class="nother"><input type="number" id="ctN" min="1" max="288" value="' + ((t && t.n) || 2) + '" aria-label="Spare fibers to be used"><button type="button" class="btn sm" data-ct="n" data-k="' + esc(k) + '" data-ok title="OK (Enter)">OK</button></span>' : '') + '</div>';
    }).join('');
    return C.fold('e.tbf', 'Not known? (TBF)', set.length ? 'TBF on ' + set.length + ' cable end' + (set.length > 1 ? 's' : '') : 'all known', body, ex || set.length > 0, { side: C.info('Per cable end at this closure: TBF (Active) when the fibers in use are not known, TBF (spare to use…) with how many. It prints TBF instead of F3-6 on that side; splicing its fibers here clears it.', 'About TBF here') });
  }
  function ctAct(a, k, v) {
    var id = String(ST.panel.at || '').slice(4), key = id + '|' + k, pc = (B().pieces || []).filter(function (q) { return q.key === k; })[0], nmE = ((C.cabOf(k) || {}).name || 'its cable') + (pc ? ' toward ' + nm(pc.from === id ? pc.to : pc.from) : '');
    if (a === 'set' && v === 'spare') { ST.ctAsk = key; window.UIpanel.renderPanel(); setTimeout(function () { var e = $('ctN'); if (e) { e.focus(); e.select(); } }, 30); return; }
    if (a === 'set' && v === 'off') { ST.ctAsk = null; if (!(ST.A.ctbf || {})[key]) return; C.change('TBF cleared at ' + nm(id), function () { ST.A.ctbf = Object.assign({}, ST.A.ctbf); delete ST.A.ctbf[key]; }, { say: nm(id) + ', ' + nmE + ': known again (the app\'s choice): its fiber numbers print' }); return; }
    if (a === 'set' && v === 'active') { ST.ctAsk = null; C.change('TBF (Active) at ' + nm(id), function () { ST.A.ctbf = Object.assign({}, ST.A.ctbf); ST.A.ctbf[key] = { kind: 'active' }; }, { say: nm(id) + ', ' + nmE + ': TBF (Active): TBF prints in place of its fiber numbers there' }); return; }
    if (a === 'n') { var n = Math.round(+(($('ctN') || {}).value || 0)); if (!(n >= 1)) { window.UI.toast('Type how many spare fibers', 'bad'); return; } ST.ctAsk = null;
      C.change('TBF (spare) at ' + nm(id), function () { ST.A.ctbf = Object.assign({}, ST.A.ctbf); ST.A.ctbf[key] = { kind: 'spare', n: n }; }, { say: nm(id) + ', ' + nmE + ': TBF, ' + n + ' spare fibers to be used: TBF prints in place of its fiber numbers there' }); }
  }

  /* ---------- (demo 6, item 23, the owner: "added sites or fiber to closure, please allow to replace ODF with Dummy NAP as needed") an end's ODF
     (an exchange's, a new site's, a canvas site's, the far end of a cable added at a closure) made a dummy NAP, and back: from the Type on its page,
     or To dummy NAP / To ODF on a selection. It keeps its cable and the fibers ending on it, and takes a dummy NAP's limits (24 splices, 12C at its
     extra ports). An existing exchange ODF with live ports: asked first. Refused only when the dummy NAP cannot hold what ends there (said why). */
  var recOf = function (id) { return String(id).indexOf('off:') === 0 ? String(id).slice(4) : id; };
  function fromSite(id) { var t = (ST.A.encType || {})[recOf(id)]; return !!(t && t.from === 'site' && t.to === 'dnap'); }
  function typeOf(id) { var t = C.ptType(id); return t === 'site' ? 'odf' : t; }
  function typeChoices(id) {
    var t = C.ptType(id), p = B().ptBy[id] || {}; if (p.bypass) return null;
    if (t === 'site' || (t === 'dnap' && fromSite(id))) return [['odf', 'ODF'], ['dnap', 'Dummy NAP']];
    if ((t === 'closure' || t === 'dnap') && C.ptSt(id) !== 'existing') return [['closure', 'Closure'], ['dnap', 'Dummy NAP']];
    return null;
  }
  function typeHtml(id) {
    var ch = typeChoices(id), cur = typeOf(id); if (!ch) return '';
    return '<div class="chips ddrow typerow" data-dd="Type" title="Its type: what it is on the drawings and what it holds"><span class="lbl">Type</span>' + ch.map(function (c) { return '<button type="button" class="chip sm" data-xf="type" data-v="' + c[0] + '" aria-pressed="' + (cur === c[0]) + '">' + c[1] + '</button>'; }).join('') + '</div>';
  }
  /* what ends at an ODF: the cables (the heaviest through the pair port, the others at the 2 extra ports, 12C at most), the ports in use */
  function holds(id) {
    var pcs = (B().pieces || []).filter(function (p) { return p.from === id || p.to === id; }).sort(function (a, b) { return b.size - a.size; });
    var f = (ctx().plan.fdus || []).filter(function (x) { return x.id === id; })[0], used = {};
    (f ? f.legs : []).forEach(function (l) { (l.ports || []).forEach(function (q) { used[q] = 1; }); });
    var lv = String((ST.A.live || {})[id] || ''), live = /^TBF|\?/.test(lv) ? [] : SP.parseRanges(lv); live.forEach(function (q) { used[q] = 1; });
    var mineN = f ? f.legs.reduce(function (a, l) { return a + (l.ports || []).length; }, 0) : 0;
    return { pcs: pcs, n: Object.keys(used).length, live: live, mine: mineN };
  }
  function setType(ids, to) {
    var flat = [], ends = [], back = [], skip = [];
    ids.forEach(function (id) { var t = C.ptType(id); if (to === 'odf') { if (t === 'dnap' && fromSite(id)) back.push(id); return; } if (t === 'site' && to === 'dnap') ends.push(id); else if (t === 'closure' || t === 'dnap') flat.push(id); });
    if (flat.length && to !== 'odf') toType(flat, to);
    if (back.length) { C.change(back.length + ' back to ODF', function () { ST.A.encType = Object.assign({}, ST.A.encType); back.forEach(function (id) { delete ST.A.encType[recOf(id)]; }); }, { say: back.map(nm).join(', ') + ': an ODF again, as recorded: its ports as before' });
      reroute(back); }
    if (!ends.length) return { done: flat.concat(back), skip: skip };
    var ok = [], ask = [], why = [];
    ends.forEach(function (id) {
      var H = holds(id), heavy = H.pcs.slice(1).filter(function (p) { return p.size > LIGHT; });
      if (H.n > DNAP_MAX) { skip.push(nm(id) + ': ' + H.n + ' ports are in use there (' + (H.live.length ? H.live.length + ' live, ' : '') + H.mine + ' of this work): a dummy NAP holds ' + DNAP_MAX + ' splices'); return; }
      if (H.pcs.length > 3) { skip.push(nm(id) + ': ' + H.pcs.length + ' cables end there: a dummy NAP takes one through its pair port and 2 at its extra ports'); return; }
      if (heavy.length) { skip.push(nm(id) + ': its ' + heavy[0].size + 'C goes to an extra port, which takes 12C at most'); return; }
      ok.push(id); if (C.ptSt(id) === 'existing' && H.live.length) { ask.push(id); why.push(nm(id) + ' (live now: ' + fr(H.live, 'P') + ')'); }
    });
    var go = function () {
      if (!ok.length) return;
      C.change(ok.length + ' ODF' + (ok.length > 1 ? 's' : '') + ' to dummy NAP', function () { ST.A.encType = Object.assign({}, ST.A.encType); ok.forEach(function (id) { ST.A.encType[recOf(id)] = { to: 'dnap', name: nm(id), from: 'site' }; }); }, { quiet: true });
      var said = ok.map(function (id) { var nid = recOf(id), H = B().ptBy[nid] ? holds(nid) : { n: 0, pcs: [] }; return nm(nid) + ' is a dummy NAP now: it keeps its cable' + (H.pcs.length > 1 ? 's' : '') + (H.n ? ' and the ' + H.n + ' fiber' + (H.n === 1 ? '' : 's') + ' ending on it' : ' (no fiber of this work ends on it yet)') + ', 24 splices at most (now ' + count(nid) + '), 12C at its extra ports; both drawings show a dummy NAP'; });
      window.UI.toast(said.join(' · ') + (skip.length ? ' · Not changed: ' + skip.join('; ') : ''));
      reroute(ok);
    };
    if (!ok.length) { window.UI.toast('Not changed: ' + skip.join('; '), 'bad'); return { done: [], skip: skip }; }
    if (ask.length) window.UIdd.ask(esc(why.join(', ')) + (ask.length > 1 ? ' are existing exchange ODFs' : ' is an existing exchange ODF') + ' with live ports. Make ' + (ask.length > 1 ? 'them dummy NAPs' : 'it a dummy NAP') + '? ' + (ask.length > 1 ? 'They keep their' : 'It keeps its') + ' cable and the fibers ending on ' + (ask.length > 1 ? 'them' : 'it') + ', and takes a dummy NAP\'s limits (24 splices, 12C at its extra ports). Undo brings it back.', 'Make a dummy NAP', go, { title: 'An existing ODF with live ports' });
    else go();
    return { done: ok, skip: skip };
  }

  /* ---------- (Beta 7.34, item 64, the owner: "cable must be set to existing or new.. other elements as well..") a closure, a dummy NAP, an ODF or a
     bypass: New or Existing on its page; one placed here: its own record; one of the survey: kept with the splicing (A.st), its record unchanged.
     The drawings' colours and line styles follow (red new, blue existing), as for the survey's ---------- */
  function stRec(id) { var t = C.ptType(id), p = B().ptBy[id] || {}; return p.bypass || t === 'site' ? id : C.encRec(id, t); }
  function surveySt(rec) { var r = C.recOfApp(rec); if (!r) return ''; var b = r.boq || {}; return /exist/i.test((r.closure || r.closureId) ? b.cloSt : (r.nap || r.napId) ? b.napSt : r.status) ? 'Existing' : 'New'; }
  function stRow(id) {
    var p = B().ptBy[id]; if (!p || /^off:/.test(id)) return '';
    var ex = C.ptSt(id) === 'existing', rec = stRec(id), kept = C.appRec(rec) && (ST.A.st || {})[rec];
    return '<div class="chips ddrow strow" data-dd="Record status" title="New (red on the drawings) or existing (blue)"><span class="lbl">Record</span><button type="button" class="chip sm" data-xf="st" data-v="New" aria-pressed="' + !ex + '">New</button><button type="button" class="chip sm" data-xf="st" data-v="Existing" aria-pressed="' + ex + '">Existing</button>' +
      (kept ? '<small class="mut">kept with the splicing; its survey record says ' + esc(surveySt(rec).toLowerCase()) + '</small>' : '') + '</div>';
  }
  function setSt(id, v) {
    v = /exist/i.test(v) ? 'Existing' : 'New'; if ((C.ptSt(id) === 'existing') === (v === 'Existing')) return;
    var rec = stRec(id), app = C.appRec(rec), say = nm(id) + ': ' + v.toLowerCase() + (app ? ' (kept with the splicing; its survey record is unchanged)' : '');
    C.change(nm(id) + ' ' + v.toLowerCase(), function () { stMut(id, v); }, { say: say });
  }
  /* the change itself (inside a change: its details form makes it with the others, one Undo step) */
  function stMut(id, v) {
    v = /exist/i.test(v) ? 'Existing' : 'New'; var rec = stRec(id);
    if (C.appRec(rec)) { ST.A.st = Object.assign({}, ST.A.st); if (surveySt(rec) === v) delete ST.A.st[rec]; else ST.A.st[rec] = v; return; }
    var c1 = cv(), by = {}; c1.recs = c1.recs.map(function (r) { r = JSON.parse(JSON.stringify(r)); by[r.id] = r; return r; }); if (by[rec]) C.PIPE.enc.setStOf(by[rec], v, by); ST.A.canvas = Object.assign({}, c1);
  }
  /* a cable: New, Existing or the existing main (its pieces at a closure the main there, its fibers passing through) */
  function cabSt(fid) { var R = C.runOf(fid) || {}; return R.ex ? (R.main ? 'main' : 'ex') : 'new'; }
  function cabStRow(fid) {
    var cur = cabSt(fid), kept = C.appRun(fid) && (ST.A.cst || {})[fid];
    return '<div class="chips ddrow strow" data-dd="Record status" title="New (red), existing (blue), or the existing main"><span class="lbl">Record</span>' + [['new', 'New'], ['ex', 'Existing'], ['main', 'Existing main']].map(function (x) { return '<button type="button" class="chip sm" data-cab="st" data-id="' + esc(fid) + '" data-v="' + x[0] + '" aria-pressed="' + (cur === x[0]) + '"' + (x[0] === 'main' ? ' title="Existing, and the main fiber at its closures: its fibers pass through (live or express) and the other cables there are spliced onto it"' : '') + '>' + x[1] + '</button>'; }).join('') +
      (kept ? '<small class="mut">kept with the splicing; the route says ' + ((C.runOfApp(fid) || {}).ex ? 'existing' : 'new') + '</small>' : '') + '</div>';
  }
  function setCabSt(fid, v) {
    if (cabSt(fid) === v) return; var o = { ex: v !== 'new', main: v === 'main' }, R0 = C.runOfApp(fid), app = C.appRun(fid);
    C.change('cable ' + (v === 'main' ? 'existing main' : v === 'ex' ? 'existing' : 'new'), function () {
      if (app) { ST.A.cst = Object.assign({}, ST.A.cst); if (!!R0.ex === o.ex && !o.main) delete ST.A.cst[fid]; else ST.A.cst[fid] = o; }
      else { var c1 = cv(); c1.runs = c1.runs.map(function (R) { if (R.fid !== fid) return R; R = Object.assign({}, R, { ex: o.ex }); if (o.main) R.main = true; else delete R.main; return R; }); ST.A.canvas = Object.assign({}, c1); }
      if (o.ex) { ST.A.tubes = Object.assign({}, ST.A.tubes); if (ST.A.tubes[fid] == null) ST.A.tubes[fid] = []; }
    }, { say: 'The cable: ' + (v === 'main' ? 'existing, the main fiber at its closures' : v === 'ex' ? 'existing' : 'new') + (app ? ' (kept with the splicing; the route is unchanged)' : '') });
  }

  /* ---------- (demo 4, the owner: "from a blank canvas, can add the Existing/new fibers, existing/new closures, dummynap, odf and its target
     homings (add text box)") the canvas: points and cables added by hand into A.canvas (later: from the survey and a database), text boxes A.texts ---------- */
  var LAT0 = 12.4, LON0 = 122.3, at = function (r, e, n) { r.lat = +(LAT0 + n / 111320).toFixed(6); r.lon = +(LON0 + e / 108730).toFixed(6); return r; };
  var CF = null;
  function cv() { ST.A.canvas = ST.A.canvas || { recs: [], runs: [] }; return ST.A.canvas; }
  function nextId(pre, list) { var n = 1; while (list.some(function (r) { return r.id === pre + n || r.fid === pre + n; })) n++; return pre + n; }
  /* where a new point goes at first: east of the others (the drawing's layout is the app's; move it on the Drawing) */
  function spot() { var rs = (ST.P.records || []).filter(function (r) { return r.lat != null; }); if (!rs.length) return [0, 0]; var e = Math.max.apply(null, rs.map(function (r) { return (r.lon - LON0) * 108730; })), n = (rs.length % 3 - 1) * 350; return [Math.round(e + 900), n]; }
  function hasCanvas() { var c = ST.A.canvas || {}; return !!((c.recs || []).length || (c.runs || []).length || (ST.A.texts || []).length); }
  function canvasHtml() {
    var c = cv(), pts = c.recs.filter(function (r) { return r.element !== 'ODF' && ctx().B.ptBy[r.id]; }) /* (route poles: not listed) */, h = '<div class="sec">The canvas' + C.info('Add by hand what the project does not have yet: homings, new sites, dummy NAPs, closures, cables (new or existing) and text boxes. Later these come from the survey and a database of existing cables.', 'About the canvas') + '</div>';
    /* (demo 7, items 35, 50) place on the drawing, then edit; the forms stay (… a form) */
    h += '<div class="chips addbar">' + [['site', '+ ODF'], ['dnap', '+ Dummy NAP'], ['clo', '+ Closure'], ['byp', '+ Bypass'], ['cab', '+ Cable'], ['text', '+ Text box']].map(function (x) { return '<button type="button" class="chip sm" data-place="' + x[0] + '" title="' + esc(PLW[x[0]] || 'Its words') + '">' + x[1] + '</button>'; }).join('') + '</div>' +
      '<div class="chips addbar"><span class="lbl">Or by a form</span>' + [['site', 'ODF'], ['dnap', 'Dummy NAP'], ['clo', 'Closure'], ['byp', 'Bypass'], ['cab', 'Cable'], ['text', 'Text box']].map(function (x) { return '<button type="button" class="chip sm ghost" data-cv="' + x[0] + '">' + x[1] + '…</button>'; }).join('') + '</div>';
    var drawn = {}; (ctx().model.points || []).forEach(function (p) { drawn[p.id] = 1; });
    pts.forEach(function (r) { var id = r.id; h += '<div class="item cvrow"><span class="tx"><b>' + esc(nm(id)) + '</b><small>' + esc(C.encKind(id) + (drawn[id] ? '' : ' · on the drawing once a cable reaches it')) + '</small></span><button type="button" class="btn sm ghost" data-cv="rm" data-v="' + esc(id) + '">Remove</button></div>'; });
    c.runs.forEach(function (R) { var pc = C.piecesOf(R.fid)[0]; h += '<div class="item cvrow"><span class="tx"><b>' + esc(((pc && (C.cabOf(pc.key) || {}).name) || 'TBF') + ' · ' + R.size + 'C ' + (R.ex ? 'existing' : 'new') + ((pc && (C.cabOf(pc.key) || {}).meth) ? ' ' + C.cabOf(pc.key).meth : '')) + '</b><small>' + esc(R.path.map(nm).join(' → ')) + '</small></span><button type="button" class="btn sm ghost" data-cv="rm" data-v="' + esc(R.fid) + '">Remove</button></div>'; });
    (ST.A.texts || []).forEach(function (t) { h += '<div class="item cvrow"><span class="tx"><b>"' + esc(t.s) + '"</b><small>a text box on the single line (move it in Edit)</small></span><button type="button" class="btn sm ghost" data-cv="rm" data-v="' + esc(t.id) + '">Remove</button></div>'; });
    if (!pts.length && !c.runs.length) h += '<div class="msg info">Nothing added by hand yet: the homing and the new site, the closures on the way, then the cables between them. Then splice as usual.</div>';
    return h;
  }
  /* (item 67) a part just added moved to where it was asked for (sheet mm, y up): an edit of the drawing, as a move by hand */
  function putAt(key, xy) {
    C.recompute(); var bx = window.UIstage.boxOf(key); if (!bx || !xy) return; var u = window.UIstage.unitOf(key), E = ST.E.sld = Object.assign({}, ST.E.sld), o = Object.assign({}, E[key]);
    o.dx = +(((xy[0] - (bx[0] + bx[2]) / 2) / u) + (o.dx || 0)).toFixed(3); o.dy = +(((xy[1] - (bx[1] + bx[3]) / 2) / u) + (o.dy || 0)).toFixed(3); o.pl = 1; E[key] = o;
  }
  /** (Beta 7.35, item 69: COPY) a copy of a point or a text box where asked (sheet mm, y up): a new one, a new ID and name, New or Existing and
      its size as the one copied; a closure or a dummy NAP goes on the cable there. { key } of the copy, or { why } */
  function copyAt(key, xy) {
    var a = String(key).split(':'), i = C.partInfo(key);
    if (a[0] === 'note') { var t0 = (ST.A.texts || []).filter(function (x) { return x.id === a.slice(1).join(':'); })[0], nid0 = null; if (!t0) return { why: 'That text box is gone' };
      C.change('text box copied', function () { var L = (ST.A.texts || []).slice(); nid0 = nextId('t', L); L.push({ id: nid0, s: t0.s }); ST.A.texts = L; putAt('note:' + nid0, xy); }, { quiet: true }); return { key: 'note:' + nid0 }; }
    var id = i.enc && /^(sym|lbl|tag)$/.test(i.kind) ? i.enc : null; if (!id) return { why: i.name + ' (' + i.sub + '): not one to copy (a point, an ODF, a bypass or a text box is)' };
    var t = C.ptType(id), byp = window.UIbyp && window.UIbyp.isByp(id), k = byp ? 'byp' : t === 'site' ? 'site' : t === 'closure' ? 'clo' : t === 'dnap' ? 'dnap' : '';
    if (!k) return { why: nm(id) + ': not one to copy' };
    var ck = null; if (k === 'clo' || k === 'dnap') { ck = window.UIstage.hitAllMM(xy).filter(function (h) { return /^cab:/.test(h); })[0] || null; if (!ck) return { why: nm(id) + ': a ' + (k === 'clo' ? 'closure' : 'dummy NAP') + ' is copied onto a cable: pick a point on one' }; }
    ST.place = { kind: k, pts: [] }; var nid = placeTap(ck, xy, { quiet: true }); if (!nid) { ST.place = null; return { why: nm(id) + ': not copied there' }; }
    var ex = C.ptSt(id) === 'existing', sz = k === 'clo' ? sizeOf(id) : 0, osz = k === 'site' && window.UIedit.odfNow ? window.UIedit.odfNow(id) : 0;
    if (ex !== (C.ptSt(nid) === 'existing') || sz || osz) C.change('copied as ' + nm(id), function () { if (ex !== (C.ptSt(nid) === 'existing')) stMut(nid, ex ? 'Existing' : 'New'); if (sz) { ST.A.encSize = Object.assign({}, ST.A.encSize); ST.A.encSize[nid] = sz; }
      if (osz) { var c1 = cv(), r0 = (c1.recs || []).filter(function (r) { return r.id === nid; })[0] || {}, oid = r0._odf || nid + 'o'; c1.recs = c1.recs.map(function (r) { return r.id === oid ? Object.assign({}, r, { boq: Object.assign({}, r.boq, { odf: osz + 'F' }) }) : r; }); ST.A.canvas = Object.assign({}, c1); } }, { quiet: true });
    return { key: 'sym:' + nid };
  }
  function cvForm(kind, o) {
    if (kind === 'home') kind = 'site'; /* (an old Homing ODF: an ODF) */
    CF = { kind: kind, st: 'New', size: kind === 'cab' ? 12 : kind === 'site' ? 48 : 24, ex: false, via: [], err: '', at: o && o.at || null /* (item 67: Add here) */ };
    /* (stage 35, item 124) Add its cable, for a site no cable reaches: its two ends chosen, and the site a homing once it is added */
    if (o && o.to) { CF.to = o.to; CF.from = o.from || undefined; CF.home = o.home || null; } cvDraw();
  }
  function cvDraw() {
    var k = CF.kind, pts = (ctx().B.points || []).filter(function (p) { return String(p.id).indexOf('off:') !== 0; }), T = { site: 'Add an ODF (its site and FDU)', dnap: 'Add a dummy NAP', clo: 'Add a closure', byp: 'Add a bypass site (two ODFs, patch cords)', cab: 'Add a cable', text: 'Add a text box' }[k];
    var h = '<div class="dlg xform" role="dialog" aria-label="' + esc(T) + '"><button class="x" type="button" data-ov="close" aria-label="Close">✕</button><h2>' + esc(T) + '</h2>';
    if (k === 'text') h += '<div class="xf"><label for="cvTxt">Its words</label><input id="cvTxt" value="" placeholder="e.g. TO BE SURVEYED: POLE P-7 ACCESS"></div>';
    else if (k === 'cab') {
      h += '<div class="chips ddrow" data-dd="New or existing"><button type="button" class="chip sm" data-cvf="ex" data-v="0" aria-pressed="' + !CF.ex + '">New</button><button type="button" class="chip sm" data-cvf="ex" data-v="1" aria-pressed="' + (CF.ex && !CF.main) + '">Existing</button><button type="button" class="chip sm" data-cvf="ex" data-v="main" aria-pressed="' + !!CF.main + '">Existing main</button></div>' +
        '<div class="xf"><label for="cvFrom">From</label><select id="cvFrom">' + pts.map(function (p) { return '<option value="' + esc(p.id) + '"' + (CF.from === p.id ? ' selected' : '') + '>' + esc(C.encWord(p.id)) + '</option>'; }).join('') + '</select></div>' +
        '<div class="sec">Through <small>tap the closures and dummy NAPs on its way, in order</small></div><div class="chips">' + pts.filter(function (p) { return p.type === 'closure' || p.type === 'dnap'; }).map(function (p) { var i = CF.via.indexOf(p.id); return '<button type="button" class="chip sm" data-cvf="via" data-v="' + esc(p.id) + '" aria-pressed="' + (i >= 0) + '">' + (i >= 0 ? (i + 1) + '. ' : '') + esc(nm(p.id)) + '</button>'; }).join('') + '</div>' +
        '<div class="xf"><label for="cvTo">To</label><select id="cvTo">' + pts.map(function (p, i) { return '<option value="' + esc(p.id) + '"' + ((CF.to ? CF.to === p.id : i === pts.length - 1) ? ' selected' : '') + '>' + esc(C.encWord(p.id)) + '</option>'; }).join('') + '</select></div>' +
        '<div class="sec">Size</div><div class="chips ddrow" data-dd="Size">' + CAB_SIZES.map(function (s2) { return '<button type="button" class="chip sm" data-cvf="size" data-v="' + s2 + '" aria-pressed="' + (CF.size === s2) + '">' + s2 + 'C</button>'; }).join('') + '</div>' +
        '<div class="xf"><label for="cvCid">Cable ID <small>' + (CF.ex ? 'as recorded' : 'the app adds -L1, -L2') + '</small></label><input id="cvCid" class="mono" value="' + esc(CF.cid || '') + '" autocomplete="off"></div>' + (CF.ex ? '<div class="xf"><label for="cvLeg">Leg <small>as recorded</small></label><input id="cvLeg" class="mono" value="' + esc(CF.leg || 'L1') + '" autocomplete="off"></div>' : '');
    } else {
      h += '<div class="xf"><label for="cvName">' + (k === 'clo' ? 'Closure ID <small>empty: C1, C2… in order</small>' : 'Name') + '</label><input id="cvName" value="" autocomplete="off" placeholder="' + (k === 'home' ? 'e.g. NORTHPARK EXCHANGE' : k === 'site' ? 'e.g. PALM GROVE' : k === 'dnap' ? 'e.g. SC-NORTH-01' : '') + '"></div>' +
        (k === 'byp' ? '<p class="lead"><small>A site not in the build: its two ODFs (ODF1, ODF2) joined by patch cords, no splicing. Add the two cables to it, then patch on its page.</small></p>' : '') + (k === 'site' || k === 'byp' ? '<div class="xf"><label for="cvCode">Site code</label><input id="cvCode" value="" autocomplete="off" placeholder="e.g. DMO901"></div>' : '') +
        (k === 'site' ? '<div class="xf"><label for="cvFdu">FDU ID <small>empty: its site code (or name)_FDU_001</small></label><input id="cvFdu" class="mono" value="" autocomplete="off"></div>' : '') +
        (k === 'clo' || k === 'site' ? '<div class="chips ddrow" data-dd="New or existing"><button type="button" class="chip sm" data-cvf="st" data-v="New" aria-pressed="' + (CF.st === 'New') + '">New</button><button type="button" class="chip sm" data-cvf="st" data-v="Existing" aria-pressed="' + (CF.st === 'Existing') + '">Existing</button></div>' : '') +
        (k === 'site' ? '<div class="xf"><label for="cvOdf">Size</label>' + odfSizeSel('cvOdf', CF.size) + '</div>' : '') +
        (k === 'clo' ? '<div class="sec">Size</div><div class="chips ddrow" data-dd="Size">' + SIZES.map(function (s2) { return '<button type="button" class="chip sm" data-cvf="size" data-v="' + s2 + '" aria-pressed="' + (CF.size === s2) + '">' + s2 + 'C</button>'; }).join('') + '</div>' : '');
    }
    h += (CF.err ? '<div class="msg bad">' + esc(CF.err) + '</div>' : '') + '<div class="btnrow"><span style="flex:1"></span><button type="button" class="btn" data-ov="close">Cancel</button><button type="button" class="btn primary" data-cvf="add">' + (k === 'import' ? 'Bring them in' : 'Add') + '</button></div></div>';
    window.UI.overlay(h);
  }
  var val = function (i) { var e = $(i); return e ? String(e.value || '').trim() : ''; };
  function cvAct(a, v) {
    if (a === 'rm') return cvRemove(v);
    if (a === 'unhide') return unhide(v);
    if (a === 'home' || a === 'site' || a === 'dnap' || a === 'clo' || a === 'byp' || a === 'cab' || a === 'text') return cvForm(a);
  }
  function cvFormAct(a, v) {
    if (!CF) return; if (CF.kind === 'site' && $('cvOdf')) { CF.size = +val('cvOdf') || 0; CF.fdu = val('cvFdu'); } if (CF.kind === 'cab') { CF.from = val('cvFrom'); CF.to = val('cvTo'); CF.cid = val('cvCid'); CF.leg = val('cvLeg'); }
    if (a === 'ex') { CF.ex = v !== '0'; CF.main = v === 'main'; return cvDraw(); } if (a === 'size') { CF.size = +v; return cvDraw(); } if (a === 'st') { CF.st = v; return cvDraw(); }
    if (a === 'via') { var i = CF.via.indexOf(v); if (i >= 0) CF.via.splice(i, 1); else CF.via.push(v); return cvDraw(); }
    if (a !== 'add') return;
    var k = CF.kind, c0 = cv(), xy = spot(), say = '';
    if (k === 'text') { var tx = val('cvTxt'); if (!tx) { CF.err = 'Type its words.'; return cvDraw(); } var at0 = CF.at; C.change('text box added', function () { var L = (ST.A.texts || []).slice(), tid = nextId('t', L); L.push({ id: tid, s: tx }); ST.A.texts = L; if (at0) putAt('note:' + tid, at0); }, { say: 'A text box on the single line: move it in Edit' }); window.UI.closeOverlay(); CF = null; return; }
    if (k === 'cab') {
      var path = [CF.from].concat(CF.via.filter(function (x) { return x !== CF.from && x !== CF.to; }), [CF.to]); if (!CF.from || !CF.to || CF.from === CF.to) { CF.err = 'Choose two different ends.'; return cvDraw(); }
      var fid = nextId('cv', c0.runs.concat((ST.P.runs || []))), ex = CF.ex, main = !!CF.main, cid = CF.cid.toUpperCase(), leg = CF.leg.toUpperCase(), size = CF.size;
      var home = CF.home && path.indexOf(CF.home) >= 0 ? CF.home : null;
      C.change('cable added', function () { var c1 = cv(); c1.runs = c1.runs.concat([Object.assign({ fid: fid, n: 50 + c1.runs.length, size: size, ex: ex, path: path, len: 0 }, ex && main ? { main: true } : {})]); ST.A.canvas = Object.assign({}, c1);
        if (home) { ST.A.to = (ST.A.to || []).filter(function (t) { return t !== home; }).concat([home]); ST.A.later = (ST.A.later || []).filter(function (t) { return t !== home; }); } /* (item 124: one step, one Undo) */
        if (cid) { ST.A.cid = Object.assign({}, ST.A.cid); ST.A.cid[fid] = cid; } if (ex && leg) { ST.A.cleg = Object.assign({}, ST.A.cleg); ST.A.cleg[fid] = leg; } if (ex) { ST.A.tubes = Object.assign({}, ST.A.tubes); if (ST.A.tubes[fid] == null) ST.A.tubes[fid] = []; } }, { say: 'Cable added: ' + path.map(nm).join(' → ') + (home ? ' · ' + nm(home) + ' is a homing now' : '') });
      window.UI.closeOverlay(); CF = null; return;
    }
    var name = val('cvName').toUpperCase(), code = val('cvCode').toUpperCase(), all = c0.recs.concat(ST.P.records || []);
    if ((k === 'site' || k === 'dnap' || k === 'byp') && !name) { CF.err = 'Give it a name.'; return cvDraw(); }
    var recs = [], id;
    if (k === 'site') { id = nextId('cs', all); recs.push(at({ id: id, element: 'Site', poleId: name + (code ? ' / ' + code : ''), status: CF.st, siteKind: 'Tower', boq: {} }, xy[0], xy[1])); if (CF.fdu) recs[0].fduId = CF.fdu.toUpperCase();
      recs.push(at({ id: id + 'o', element: 'ODF', poleId: 'FDU_001', status: CF.st, boq: CF.size ? { odf: CF.size + 'F' } : {} }, xy[0] + 12, xy[1] - 18)); recs[0]._odf = id + 'o'; }
    else if (k === 'byp') { recs = window.UIbyp.cvRecs(name, code, xy, at); id = recs[0].id; }
    else if (k === 'dnap') { id = nextId('cd', all); recs.push(at({ id: id, element: 'Pole', poleId: 'P-' + id.toUpperCase(), status: 'Existing', nap: true, napId: name, boq: { napType: 'Dummy NAP', napSt: 'New' } }, xy[0], xy[1])); }
    else { id = nextId('cc', all); recs.push(at({ id: id, element: 'Pole', poleId: 'P-' + id.toUpperCase(), status: 'Existing', closure: true, closureId: name, boq: { clo: CF.size + 'C', cloSt: CF.st } }, xy[0], xy[1])); }
    say = (k === 'site' ? 'ODF' : k === 'dnap' ? 'Dummy NAP' : k === 'byp' ? 'Bypass site (ODF1, ODF2)' : 'Closure') + ' added' + (name ? ': ' + name : '') + ' · it is on the drawing once a cable reaches it';
    C.change('added to the canvas', function () { var c1 = cv(); c1.recs = c1.recs.concat(recs); ST.A.canvas = Object.assign({}, c1); }, { say: say });
    window.UI.closeOverlay(); CF = null; if (k === 'byp') window.UIbyp.detForm(id, true); /* (Beta 7.34, item 60) its two FDUs */
  }
  /* ---------- (demo 7, item 50: "the blank canvas, place-then-edit") + ODF / site / bypass: where tapped; + closure / dummy NAP: tap the cable
     (it goes in the middle of that stretch, which becomes two); + cable: tap its points in order. Then its details open. Esc cancels; each is
     one step to Undo. The records are the host's (RUN paths, pole records), kept in A.canvas ---------- */
  var PLW = { home: 'Tap where the ODF goes', site: 'Tap where the ODF goes', byp: 'Tap where the bypass site goes', clo: 'Tap the cable the closure goes on', dnap: 'Tap the cable the dummy NAP goes on', cab: 'Tap the start ODF, then the closures, dummy NAPs and bypasses on the way, then the end ODF; tap the last one again (or Enter) to finish' };
  function placeStart(kind, o) { if (kind === 'home') kind = 'site'; /* (Beta 7.34, item 61: one ODF) */ if (!PLW[kind]) return cvForm(kind); o = o || {}; window.UI.closeOverlay(); if (ST.view !== 'sld') window.UI.setView('sld'); ST.place = { kind: kind, pts: o.from ? [o.from] : [], thenByp: o.thenByp || null }; ST.sel = []; window.UI.render(); window.UI.toast((o.from ? 'A cable from ' + nm(o.from) + ': tap its other points' + (o.thenByp ? ' (then it is made a bypass)' : '') + '; the last one twice (or Enter)' : PLW[kind]) + ' · Esc: cancel', '', { tip: 'place:' + kind + (o.from ? ':from' : '') }); }
  function placeEnd(msg) { ST.place = null; ST.placedT = Date.now(); /* (stage 31, F4: the double-click that finished it opens nothing) */ window.UI.render(); if (msg) window.UI.toast(msg); }
  function looseOf(m) { return E.looseOf(ST.A, m, ST.ctx && ST.ctx.B); }
  function recAt(e, n) { return at({}, e, n); }
  function placeTap(key, xy, qo) { /* (qo.quiet, item 69's COPY: no form; the new point's id back) */
    var Q = ST.place, k = Q.kind, c0 = cv(), all = c0.recs.concat(ST.P.records || []);
    if (k === 'cab') {
      var id = key && /^(sym|lbl):/.test(key) ? C.pkOf(key).id : null, t = id ? C.ptType(id) : '';
      if (!id || !(B().ptBy || {})[id] || !(t === 'site' || t === 'closure' || t === 'dnap' || (C.partInfo(key) || {}).enc)) { window.UI.toast('Tap an ODF, a closure or a dummy NAP (it snaps to it)', 'bad'); return; }
      if (Q.pts[Q.pts.length - 1] === id) return placeCab();
      Q.pts.push(id); window.UIstage.drawSel(); window.UI.render(); /* (stage 31, item 87: the chip says what comes next; no toast each tap) */
      return;
    }
    if (k === 'clo' || k === 'dnap') {
      var pk = key && /^(cab|clbl|len):/.test(key) ? key.replace(/^(cab|clbl|len):/, '') : null, /* (stage 31, F5: the cable's own words count as the cable) */ pc = pk ? (B().pieces || []).filter(function (p) { return p.key === pk; })[0] : null;
      if (!pc) { window.UI.toast('Tap a cable: the ' + (k === 'clo' ? 'closure' : 'dummy NAP') + ' snaps to the middle of that stretch', 'bad'); return; }
      var mid = pc.path[Math.floor((pc.path.length - 1) / 2)], nxt = pc.path[Math.floor((pc.path.length - 1) / 2) + 1], by = {}; (ST.P.records || []).concat(c0.recs).forEach(function (r) { by[r.id] = r; });
      var a = by[mid], b = by[nxt] || a, nid = nextId(k === 'clo' ? 'cc' : 'cd', all), name = nextName(k === 'clo' ? 'C' : 'DN-', all);
      var rec = { id: nid, element: 'Pole', poleId: 'P-' + nid.toUpperCase(), status: 'Existing', lat: a && b ? +((a.lat + b.lat) / 2).toFixed(6) : LAT0, lon: a && b ? +((a.lon + b.lon) / 2).toFixed(6) : LON0 };
      if (k === 'clo') Object.assign(rec, { closure: true, closureId: name, boq: { clo: '24C', cloSt: 'New' } }); else Object.assign(rec, { nap: true, napId: name, boq: { napType: 'Dummy NAP', napSt: 'New' } });
      var isCv = c0.runs.some(function (R) { return R.fid === pc.fid; });
      C.change((k === 'clo' ? 'closure' : 'dummy NAP') + ' placed on a cable', function () { var c1 = cv(); c1.recs = c1.recs.concat([rec]);
        if (isCv) c1.runs = c1.runs.map(function (R) { if (R.fid !== pc.fid) return R; var p2 = R.path.slice(); p2.splice(p2.indexOf(mid) + 1, 0, nid); return Object.assign({}, R, { path: p2 }); });
        else c1.ins = (c1.ins || []).concat([{ fid: pc.fid, after: mid, id: nid }]);
        ST.A.canvas = Object.assign({}, c1); }, { say: name + ' placed on ' + (((C.cabOf(pc.key) || {}).name) || 'the cable') + ': it is cut there into two stretches (same ID and leg)' });
      placeEnd(); window.UIpanel.follow('sym:' + nid); if (qo && qo.quiet) return nid; ptForm(nid); return;
    }
    /* an ODF (a homing's, a new site's) or a bypass site: where tapped */
    if (k === 'home') k = 'site'; var nm2 = nextName(k === 'byp' ? 'BYPASS ' : 'SITE ', all), xy0 = spot(), recs = [], id2;
    if (k === 'byp') { recs = window.UIbyp.cvRecs(nm2, '', xy0, at); id2 = recs[0].id; }
    else { id2 = nextId('cs', all); recs.push(at({ id: id2, element: 'Site', poleId: nm2, status: 'New', siteKind: 'Tower', boq: {} }, xy0[0], xy0[1]));
      recs.push(at({ id: id2 + 'o', element: 'ODF', poleId: 'FDU_001', status: 'New', boq: { odf: '48F' } }, xy0[0] + 12, xy0[1] - 18)); recs[0]._odf = id2 + 'o'; }
    C.change('placed: ' + nm2, function () { var c1 = cv(); c1.recs = c1.recs.concat(recs); ST.A.canvas = Object.assign({}, c1);
      /* where it was tapped: its symbol moved there (an edit of the drawing, as a move by hand) */
      C.recompute(); var bx = window.UIstage.boxOf('sym:' + id2); if (bx && xy) { var u = window.UIstage.unitOf ? window.UIstage.unitOf('sym:' + id2) : 1, E = ST.E.sld = ST.E.sld || {}, o = Object.assign({}, E['sym:' + id2]); o.dx = +(((xy[0] - (bx[0] + bx[2]) / 2) / u) + (o.dx || 0)).toFixed(3); o.dy = +(((xy[1] - (bx[1] + bx[3]) / 2) / u) + (o.dy || 0)).toFixed(3); o.pl = 1; /* (stage 31: placed where tapped, not a move by hand) */ E['sym:' + id2] = o; } },
      { say: nm2 + ' placed: no cable yet. Add a cable to it (+ Cable), then splice as usual' });
    placeEnd(); window.UIpanel.follow('sym:' + id2); if (qo && qo.quiet) return id2; if (k === 'byp') window.UIbyp.detForm(id2, true); /* (Beta 7.34, item 60) its two FDUs */ else ptForm(id2);
  }
  /* (stage 31, item 88, the owner: "ODF >> Closures/Dummy nap/Bypass >> ODF is hard to create") one way through: the start ODF, the closures,
     dummy NAPs and bypasses in order, the end ODF. An ODF or a bypass on the way ends a cable there: one cable per stretch between them (a
     bypass marked one, its two cables patched on its page); a closure or a dummy NAP on the way is passed through. Asked once: New or
     Existing, the size (default: the fibers the work needs, at least 12C), each cable's ID and length. Nothing answered yet: where the work
     starts (the new site or dummy NAP at an end, else the first tapped) and where its fibers go (the other end) */
  function placeCab() {
    var Q = ST.place, path = Q.pts.slice(); if (path.length < 2) { window.UI.toast('Tap at least two points', 'bad'); return; }
    var isByp = function (id) { return !!(window.UIbyp && window.UIbyp.isByp(id)) || id === Q.thenByp; };
    var segs = [], cur = [path[0]];
    path.slice(1).forEach(function (id, i) { cur.push(id); if (i < path.length - 2 && (C.ptType(id) === 'site' || isByp(id))) { segs.push(cur); cur = [id]; } });
    segs.push(cur);
    var c0 = cv(), used = c0.runs.concat(ST.P.runs || []), fids = segs.map(function () { var f = nextId('cv', used); used = used.concat([{ fid: f }]); return f; });
    var bys = path.filter(function (id, i) { return (i > 0 && i < path.length - 1 && isByp(id)) || id === Q.thenByp; });
    var a = ST.A, need = Math.max(1, +a.count || 0) * Math.max(1, (a.to || []).length), size = CAB_SIZES.filter(function (n) { return n >= need; })[0] || 12;
    var B0 = B(), stOf = function (id) { return ((B0.ptBy || {})[id] || {}).status; }, endT = function (id) { var t = C.ptType(id); return t === 'site' || t === 'dnap'; };
    var p0 = path[0], p1 = path[path.length - 1], ask = !a.started && endT(p0) && endT(p1) && !isByp(p0) && !isByp(p1) && p0 !== p1;
    var st0 = ask ? (stOf(p1) === 'new' && stOf(p0) !== 'new' ? p1 : p0) : null, to0 = st0 === p0 ? p1 : p0;
    C.change(fids.length > 1 ? fids.length + ' cables added' : 'cable added', function () { var c1 = cv(); c1.runs = c1.runs.concat(segs.map(function (sg, j) { return { fid: fids[j], n: 50 + c1.runs.length + j, size: size, ex: false, path: sg, len: 0 }; })); ST.A.canvas = Object.assign({}, c1);
      /* (Beta 7.35, item 62: its points stay where they were placed; nothing already there moves) */
      if (bys.length) { ST.A.byp = Object.assign({}, ST.A.byp); bys.forEach(function (b) { ST.A.byp[b] = true; }); }
      if (st0) { a.start = st0; a.to = [to0]; a.later = []; a.toDone = true; a.started = true; a.legs = {}; } }, { quiet: true });
    placeEnd(); if (Q.thenByp && fids.length === 1) { window.UIpanel.openPanel('enc:' + Q.thenByp, { from: 'add' }); return; } var pc = C.piecesOf(fids[0])[0]; if (pc) window.UIpanel.openPanel('cab:' + fids[0], { from: 'add' }); cabForm(fids);
  }
  /* (Beta 7.34, item 64) a cable placed here: its details at once (New, Existing or the existing main, its size, its ID); Keep as placed: new.
     (stage 31, item 88) several made at once: New or Existing and the size once, each one's ID and length */
  function cabForm(fids) {
    fids = [].concat(fids || []); var Rs = fids.map(function (f) { return cv().runs.filter(function (q) { return q.fid === f; })[0]; }).filter(Boolean); if (!Rs.length) return; var R = Rs[0], st = R.ex ? (R.main ? 'main' : 'ex') : 'new', many = Rs.length > 1;
    var h = '<div class="dlg xform" role="dialog" aria-label="The cable"><button class="x" type="button" data-ov="close" aria-label="Close">✕</button><h2>' + (many ? 'The ' + Rs.length + ' cables' : 'The cable') + '</h2><p class="lead"><small>' + esc(Rs.map(function (q) { return q.path.map(nm).join(' → '); }).join(' · ')) + '</small></p>' +
      '<div class="xf"><label for="cfSt">Record status</label><select id="cfSt"><option value="new"' + (st === 'new' ? ' selected' : '') + '>New</option><option value="ex"' + (st === 'ex' ? ' selected' : '') + '>Existing</option><option value="main"' + (st === 'main' ? ' selected' : '') + '>Existing main (its fibers pass through its closures)</option></select></div>' +
      '<div class="xf"><label for="cfSize">Size</label><select id="cfSize">' + CAB_SIZES.concat([288]).map(function (n) { return '<option value="' + n + '"' + (n === +R.size ? ' selected' : '') + '>' + n + 'C</option>'; }).join('') + '</select></div>' +
      Rs.map(function (q, j) { var sx = many ? '_' + j : '', lb = many ? ' <small>' + esc(nm(q.path[0]) + ' → ' + nm(q.path[q.path.length - 1])) + '</small>' : '';
        return '<div class="xf"><label for="cfCid' + sx + '">Cable ID' + (many ? lb : ' <small>new: the app adds -L1, -L2; existing: as recorded</small>') + '</label><input id="cfCid' + sx + '" class="mono" value="' + esc((ST.A.cid || {})[q.fid] || '') + '" autocomplete="off"></div>' +
          '<div class="xf"><label for="cfLen' + sx + '">Length (m) <small>' + (many ? 'empty: TBF' : 'as written on the drawing; empty: TBF (a cable placed here has no surveyed route)') + '</small></label><input id="cfLen' + sx + '" type="number" min="0" step="1" inputmode="numeric" value="' + (+q.len > 0 ? Math.round(+q.len) : '') + '" placeholder="TBF"></div>'; }).join('') +
      '<div class="btnrow"><span style="flex:1"></span><button type="button" class="btn" data-ov="close">Keep as placed</button><button type="button" class="btn primary" data-cf="save" data-v="' + esc(Rs.map(function (q) { return q.fid; }).join(',')) + '">Save</button></div></div>';
    window.UI.overlay(h);
  }
  function cabSave(fv) {
    var fids = String(fv || '').split(',').filter(Boolean), many = fids.length > 1, st = val('cfSt') || 'new', size = +val('cfSize') || 12, ex = st !== 'new';
    var per = fids.map(function (f, j) { var sx = many ? '_' + j : ''; return { fid: f, cid: val('cfCid' + sx).toUpperCase(), ln: Math.round(+val('cfLen' + sx) || 0) }; }); /* ((stage 29, item 77) its length as typed) */
    C.change('cable: details', function () { var c1 = cv(); c1.runs = c1.runs.map(function (R) { var q = per.filter(function (x) { return x.fid === R.fid; })[0]; if (!q) return R; R = Object.assign({}, R, { ex: ex, size: size }); if (st === 'main') R.main = true; else delete R.main; if (q.ln > 0) R.len = q.ln; else delete R.len; return R; }); ST.A.canvas = Object.assign({}, c1);
      ST.A.cid = Object.assign({}, ST.A.cid); per.forEach(function (q) { if (q.cid) ST.A.cid[q.fid] = q.cid; else delete ST.A.cid[q.fid]; });
      if (ex) { ST.A.tubes = Object.assign({}, ST.A.tubes); per.forEach(function (q) { if (ST.A.tubes[q.fid] == null) ST.A.tubes[q.fid] = []; }); } }, { quiet: true });
    window.UI.closeOverlay();
  }
  /* a site's FDU ID when none is typed: its code (or its name) and its ODF's ID, as the app's */
  function autoFdu(r) { var a = String(r.poleId || '').split(' / '), code = String(a[1] || '').trim().toUpperCase(), o = cv().recs.filter(function (q) { return q.id === r._odf; })[0]; return (code || String(a[0] || '').toUpperCase().replace(/[^A-Z0-9]+/g, '')) + '_' + String((o && o.poleId) || 'FDU_001').toUpperCase(); }
  function nextName(pre, all) { var n = 1, has = function (s) { return all.some(function (r) { return [r.poleId, r.closureId, r.napId].some(function (v) { return String(v || '').toUpperCase().split(' / ')[0] === s; }); }); }; while (has(pre + n)) n++; return pre + n; }
  /* its details, right after it is placed: its ID, size, type, its pole or handhole, its record status */
  function ptForm(id) {
    var r = cv().recs.filter(function (q) { return q.id === id; })[0]; if (!r) return; var site = r.element === 'Site', t = site ? 'site' : r.nap ? 'dnap' : 'closure', bq = r.boq || {};
    var o = (cv().recs.filter(function (q) { return q.id === r._odf; })[0] || {}), size = site ? parseInt((o.boq || {}).odf || '0', 10) || '' : parseInt(bq.clo || '24', 10), st = site ? r.status : (bq.cloSt || bq.napSt || 'New');
    var name = site ? String(r.poleId || '').split(' / ')[0] : r.nap ? r.napId : r.closureId;
    var h = '<div class="dlg xform" role="dialog" aria-label="Its details"><button class="x" type="button" data-ov="close" aria-label="Close">✕</button><h2>' + esc(site ? 'The ODF' : t === 'dnap' ? 'The dummy NAP' : 'The closure') + '</h2>' +
      '<div class="xf"><label for="pfName">' + (site ? 'Site name <small>in bold beside it</small>' : 'ID') + '</label><input id="pfName" value="' + esc(name || '') + '"></div>' +
      (site ? '<div class="xf"><label for="pfFdu">FDU ID <small>empty: ' + esc(autoFdu(r)) + '</small></label><input id="pfFdu" class="mono" value="' + esc(r.fduId || '') + '" placeholder="' + esc(autoFdu(r)) + '" autocomplete="off"></div>' +
        '<div class="xf"><label for="pfSize">Size</label>' + odfSizeSel('pfSize', size) + '</div>' :
        t === 'dnap' ? '' : '<div class="xf"><label for="pfSize">Size (C)</label><input id="pfSize" type="number" min="0" value="' + esc(size) + '"></div>') +
      (site ? '' : '<div class="xf"><label for="pfType">Type</label><select id="pfType"><option value="closure"' + (t === 'closure' ? ' selected' : '') + '>Closure</option><option value="dnap"' + (t === 'dnap' ? ' selected' : '') + '>Dummy NAP</option></select></div>' +
        '<div class="xf"><label for="pfMount">On</label><select id="pfMount"><option' + (r.element !== 'Handhole' ? ' selected' : '') + '>Pole</option><option' + (r.element === 'Handhole' ? ' selected' : '') + '>Handhole</option></select><input id="pfPole" aria-label="Its pole or handhole ID" value="' + esc(r.poleId || '') + '"></div>') +
      '<div class="xf"><label for="pfSt">Record status</label><select id="pfSt"><option' + (/new/i.test(st) ? ' selected' : '') + '>New</option><option' + (/exist/i.test(st) ? ' selected' : '') + '>Existing</option></select></div>' +
      '<div class="btnrow"><span style="flex:1"></span><button type="button" class="btn" data-ov="close">Keep as placed</button><button type="button" class="btn primary" data-pf="save" data-v="' + esc(id) + '">Save</button></div></div>';
    window.UI.overlay(h); setTimeout(function () { var e = $('pfName'); if (e) { e.focus(); e.select(); } }, 30);
  }
  function ptSave(id) {
    var nmv = val('pfName').toUpperCase(), sz = +val('pfSize') || 0, fdu = val('pfFdu').toUpperCase(), ty = val('pfType'), mo = val('pfMount'), po = val('pfPole').toUpperCase(), st = val('pfSt') || 'New';
    if (!nmv) { window.UI.toast('Give it an ID', 'bad'); return; }
    C.change(nmv + ': details', function () { var c1 = cv(); c1.recs = c1.recs.map(function (r) {
      if (r.id === id) { r = JSON.parse(JSON.stringify(r)); var bq = r.boq = r.boq || {};
        if (r.element === 'Site') { var cd = String(r.poleId || '').split(' / ')[1]; r.poleId = nmv + (cd ? ' / ' + cd : ''); r.status = st; if (fdu && fdu !== autoFdu(r)) r.fduId = fdu; else delete r.fduId; }
        else { r.element = mo === 'Handhole' ? 'Handhole' : 'Pole'; if (po) r.poleId = po; if (ty === 'dnap') { delete r.closure; delete bq.clo; delete bq.cloSt; r.nap = true; r.napId = nmv; bq.napType = 'Dummy NAP'; bq.napSt = st; } else { delete r.nap; delete r.napId; delete bq.napType; delete bq.napSt; r.closure = true; r.closureId = nmv; bq.clo = (sz || 24) + 'C'; bq.cloSt = st; } }
        return r; }
      if (r.id === id + 'o') { r = JSON.parse(JSON.stringify(r)); r.boq = Object.assign({}, r.boq); if (sz) r.boq.odf = sz + 'F'; else delete r.boq.odf; r.status = st; }
      return r; }); ST.A.canvas = Object.assign({}, c1); }, { say: nmv + ': saved' });
    window.UI.closeOverlay();
  }
  /* ---------- (demo 7, item 43: "closure, dummy NAP and ODF/FDU IDs come from the record. The page heading shows the ID with a pencil Rename;
     the edit writes the record's field") which record and field: a closure's closureId, a dummy NAP's napId, an ODF's poleId (its FDU ID) ---------- */
  function recField(id) {
    var p = B().ptBy[id], rs = ST.P.records || [], by = {}; rs.forEach(function (r) { by[r.id] = r; }); if (!p || p.bypass || /^off:/.test(id)) return null;
    var t = C.ptType(id), r = by[id]; if (!r) return null;
    if (t === 'closure') return { rec: r.id, field: 'closureId', val: String(r.closureId || p.name || ''), raw: String(r.closureId || ''), pre: '', what: 'closure ID', t: t };
    if (t === 'dnap' && r.napId != null) return { rec: r.id, field: 'napId', val: String(r.napId || ''), raw: String(r.napId || ''), pre: '', what: 'dummy NAP ID', t: t };
    /* (Beta 7.34, item 61) an ODF placed on the page: its FDU ID as typed (kept with the splicing) */
    if (t === 'site' && !C.appRec(r.id)) return { rec: r.id, field: 'fduId', val: String(p.fdu || ''), raw: String(r.fduId || ''), pre: '', what: 'FDU ID', t: 'odf' };
    if (t === 'site' || t === 'dnap') { var o = by[p.odf || r._odf], full = String(p.fdu || ''); if (!o || !full || /TBF/.test(full)) return null; var suf = String(o.poleId || '').toUpperCase(), pre = full.slice(0, Math.max(0, full.length - suf.length)); return { rec: o.id, field: 'poleId', val: suf, raw: String(o.poleId || ''), pre: full.slice(-suf.length) === suf ? pre : full + ' · ', what: 'FDU ID', t: 'odf' }; }
    return null;
  }
  function idRow(id) {
    var f = recField(id); if (!f) return '';
    if (ST.renAsk === id) return '<div class="idrow ask"><span class="lbl">' + esc(f.what) + '</span>' + (f.pre ? '<span class="mono">' + esc(f.pre) + '</span>' : '') + '<input id="renIn" value="' + esc(f.val) + '" aria-label="' + esc(f.what) + '"><button type="button" class="btn sm primary" data-ren="ok" data-ok title="OK (Enter)">OK</button><button type="button" class="btn sm ghost" data-ren="no">Cancel</button></div>';
    return '<div class="idrow"><span class="lbl">' + esc(f.what) + '</span><b class="mono">' + esc(f.pre + f.val) + '</b><button type="button" class="ib ren" data-ren="ask" title="Rename: writes its record (' + esc(f.field) + ')" aria-label="Rename">✎</button><small class="mut">from its record</small>' + (C.canHost('showOnMap') && C.appRec(f.rec) ? '<button type="button" class="ib map" data-map="' + esc(f.rec) + '" title="Show it on the map (the page closes, your work is kept)" aria-label="Show it on the map"><svg class="i" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 17.5s5.5-5.1 5.5-9.2A5.5 5.5 0 0 0 4.5 8.3c0 4.1 5.5 9.2 5.5 9.2z"/><circle cx="10" cy="8.3" r="2"/></svg></button>' : '') + (C.canHost('showOnDrawing') && C.appRec(f.rec) ? '<button type="button" class="ib map" data-drw="' + esc(f.rec) + '" title="Show it on the Drawing (the page closes, your work is kept; ‹ Back to splicing brings you back here)" aria-label="Show it on the Drawing"><svg class="i" viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="4" width="14" height="12" rx="1.5"/><path d="M6 13l3-4 2.5 3L14 8"/></svg></button>' : '') + '</div>';
  }
  function renAct(a) {
    var id = String(ST.panel.at || '').slice(4), f = recField(id); if (!f) return;
    /* (stage 34, item 108) ⋯ › Rename ID: its Details card opened, its ID's box ready to type in */
    if (a === 'ask') { if (/^(enc|fdu):/.test(String(ST.panel.at || ''))) { ST.detOpen = Object.assign({}, ST.detOpen); ST.detOpen[id] = true; } else ST.renAsk = id; window.UIpanel.renderPanel(); setTimeout(function () { var e = $('renIn'); if (e) { e.focus(); e.select(); } }, 30); return; }
    if (a === 'no') { ST.renAsk = null; window.UIpanel.renderPanel(); return; }
    var v = val('renIn').toUpperCase(), r0 = C.recOfApp ? C.recOfApp(f.rec) : null, cefAuto = !!(r0 && r0.cef && !r0.cef.el && r0.cef.rp && f.field === 'closureId'); ST.renAsk = null;
    /* ((beta 7.62, L4) the closure a CEF plan adds on its own: its ID is kept in the CEF plan, and left empty here it is cleared there too) */
    if ((!v && !(cefAuto && f.raw)) || v === f.val.toUpperCase()) { window.UIpanel.renderPanel(); return; }
    /* the app: the record's own field (a closure's or dummy NAP's ID: setEnclosure name; an ODF's FDU ID: setFdu); kept with the splicing
       (D.rec, the records' overrides) only for a point added here, or when the record did not take it */
    var fdu = f.field === 'poleId', host = !C.appRec(f.rec) ? null : fdu ? (C.canHost('setFdu') ? [C.op('fdu', f.rec, v, f.raw)] : null)
      : (C.canHost('setEnclosure') ? [C.op('enc', C.encRec(id, f.t), { name: v }, { name: f.raw })] : null);
    C.change(f.what + ' renamed', function (res) { ST.D.rec = Object.assign({}, ST.D.rec); var o = Object.assign({}, ST.D.rec[f.rec]);
      if (host && (fdu ? !!(res[0] && res[0].ok) : C.written(res[0], 'name'))) delete o[f.field]; else o[f.field] = v;
      if (Object.keys(o).length) ST.D.rec[f.rec] = o; else delete ST.D.rec[f.rec]; }, { host: host, say: 'Renamed: ' + f.pre + v + ' (its record\'s ' + f.field + '): on both drawings and in the lists' });
  }
  function cvRemove(id) {
    var c0 = cv(), isRun = c0.runs.some(function (R) { return R.fid === id; }), isTxt = (ST.A.texts || []).some(function (t) { return t.id === id; });
    var used = !isRun && !isTxt && c0.runs.filter(function (R) { return R.path.indexOf(id) >= 0; });
    if (used && used.length) { window.UI.toast('Remove its cables first (' + used.length + ')', 'bad'); return; }
    C.change('removed from the canvas', function () { var c1 = Object.assign({}, cv()); if (isTxt) ST.A.texts = ST.A.texts.filter(function (t) { return t.id !== id; }); else if (isRun) c1.runs = c1.runs.filter(function (R) { return R.fid !== id; }); else c1.recs = c1.recs.filter(function (r) { return [id, id + 'o', id + 'a', id + 'b'].indexOf(r.id) < 0; }); ST.A.canvas = c1;
      if (isRun) { ST.A.spl = Object.assign({}, ST.A.spl); Object.keys(ST.A.spl).forEach(function (k2) { var s0 = ST.A.spl[k2]; ST.A.spl[k2] = Object.assign({}, s0, { joins: (s0.joins || []).filter(function (j) { return C.PIPE.fidOfKey(j.a.k) !== id && C.PIPE.fidOfKey(j.b.k) !== id; }) }); }); } }, { say: 'Removed' });
  }
  /* ---------- (demo 4, the owner: "highlight them so that users can see where is the part we are working with ... a highlight on which end to end
     connectivity we are setting") the parts of a connection on the drawing now: its fibers, splices and ports (detailed), its cables (single line) ---------- */
  function connParts(cid, view) {
    var cn = (ST.connBy || {})[cid]; if (!cn) return [];
    var out = [], PK = SP.partKey; /* (beta 7.57, E2: a fiber and a splice by their cable's own key) */
    if (view === 'det') {
      cn.pieces.forEach(function (p) { p.list.forEach(function (f) { out.push(PK.fibD(p.k, f)); }); });
      cn.joins.forEach(function (j) { [j.a, j.b].forEach(function (e) { out.push(PK.spl(j.at, e.k, e.f)); }); });
      /* (beta 7.65, the owner's photo 1: "shows clicked ports but inside the closure the highlighter is not shown": an existing closure, NO
         SPLICES · PASS-THROUGH, its fibers lit up to the closure and dark inside it) where it passes a point between two pieces: what the
         drawing draws there, a splice or a straight pass, by the same keys as one fiber's path (fiberParts) */
      cn.pieces.forEach(function (p, n) { if (!n) return; var q = cn.pieces[n - 1]; [p.from, q.to].filter(function (x, w, A) { return x != null && A.indexOf(x) === w; }).forEach(function (at) {
        [q, p].forEach(function (e) { e.list.forEach(function (f) { if (f != null) out.push(PK.spl(at, e.k, f)); }); }); }); });
      var l = cn.leg || {}; (l.portsA || []).forEach(function (q) { out.push('port:' + cn.start + ':' + q); }); (l.portsB || []).forEach(function (q) { out.push('port:' + cn.end + ':' + q); });
    } else { cn.pieces.forEach(function (p) { out.push('cab:' + p.k); });
      /* ([E56] its own lines of words: at its ends' labels, and along its cables) */
      var O = C.out(view); if (O) O.prims.forEach(function (q) { if (q.cn && q.part && out.indexOf(q.part) < 0 && [].concat(q.cn).map(String).indexOf(String(cid)) >= 0 && /^(lbl|fib):/.test(q.part)) out.push(q.part); }); }
    return out;
  }

  /* (demo 7, item 46: "a click or tap on a port label or fiber label on either drawing highlights that fiber's whole path end to end") one
     fiber of a connection: its line on each cable (the detailed drawing; the cables on the single line), its splices, its ports at both ends */
  function fiberParts(cn, i, view) {
    var out = [], l = cn.leg || {}, PK = SP.partKey;
    if (view === 'det') {
      cn.pieces.forEach(function (p) { var f = p.list[i]; if (f != null) out.push(PK.fibD(p.k, f)); });
      cn.joins.forEach(function (j) { if (cn.pieces.some(function (p) { return (p.k === j.a.k && p.list[i] === j.a.f) || (p.k === j.b.k && p.list[i] === j.b.f); })) [j.a, j.b].forEach(function (e) { out.push(PK.spl(j.at, e.k, e.f)); }); });
      /* (where it passes a point between two pieces: what the drawing draws there, a splice or a straight pass, by the same keys) */
      cn.pieces.forEach(function (p, n) { if (!n) return; var q = cn.pieces[n - 1], at = p.from; [[q, q.list[i]], [p, p.list[i]]].forEach(function (e) { if (e[1] != null) out.push(PK.spl(at, e[0].k, e[1])); }); });
    } else cn.pieces.forEach(function (p) { out.push('cab:' + p.k); });
    if (l.portsA && l.portsA[i] != null) out.push('port:' + cn.start + ':' + l.portsA[i]);
    if (l.portsB && l.portsB[i] != null) out.push('port:' + cn.end + ':' + l.portsB[i]);
    return out;
  }
  /* (stage 29, item 73, the owner: "Add also animated connection for the existing one. This will be helpful to check where is the fiber ends.
     Is it on the closure, odf or odf ports? It will answer this question visually") a fiber traced both ways from a cable end, through each
     closure's join (found as it is, or a splice) or the main's express, to where it ends: a site's port (its fiber's number, or the port the
     ODF's panel terminates it on), a dummy NAP, a closure where it is cut (free), the cable's own end. { k, f, steps, joins, ends, say } */
  var LIVE_BLUE = '#1f5fd6';
  function portAt(site, k, f) { var T = window.UIterm && window.UIterm.portOf ? window.UIterm.portOf(site, k, f) : undefined; return T !== undefined ? T : f; }
  function fiberTrace(k, f) {
    var Bx = ctx().B, J = Jn(), byK = JC.netOf(Bx).byK, p = byK.get(k); f = +f; if (!p || !J || !J.C || !(f >= 1 && f <= p.size)) return null;
    var tr = JC.tracer(Bx, J.C), info = ctx().baseInfo || {};
    /* (item 74) on through a fiber to fiber join in an ODF (its terminations' page) */
    var run = function (k0, f0, from0) { var t = tr(k0, f0, from0), hops = 0;
      while (t.ok && hops++ < 6 && window.UIterm) { var at0 = t.end, l0 = t.steps[t.steps.length - 1], o0 = String(at0).indexOf('off:') !== 0 && JC.kindOf(Bx, at0) !== 'dnap' && window.UIterm.ffOf(at0, l0.k, l0.f); if (!o0) break;
        var t2 = tr(o0.k, +o0.f, at0); t = { ok: t2.ok, end: t2.end, stop: t2.stop, loop: t2.loop, steps: t.steps.concat(t2.steps), joins: t.joins.concat(t2.joins) }; }
      return t; };
    var a = run(k, f, p.from), b = run(k, f, p.to);
    var liveOn = function (k2, f2) { var ci = info[k2]; return !!ci && ci.live.concat(ci.liveAtFdu || []).indexOf(f2) >= 0; };
    var endOf = function (t) {
      var last = t.steps[t.steps.length - 1], at = t.ok ? t.end : t.stop, kd = JC.kindOf(Bx, at), e = { at: at, k: last.k, f: last.f, kind: t.ok ? (String(at).indexOf('off:') === 0 ? 'end' : kd === 'dnap' ? 'dnap' : 'site') : t.loop ? 'loop' : 'cut' };
      var as = last.f !== f ? ' (as F' + last.f + ')' : '', Sx = !t.ok && J.C(at), onM = Sx && Sx.main && Sx.main.ends.length === 2 && Sx.main.ends.indexOf(last.k) >= 0;
      /* (a connection of this work ending there: its port; else the ODF's panel, else the fiber's own number at a site) */
      var cp = null; (J.conns || []).forEach(function (cn) { if (cp != null) return; var l = cn.leg || {}; [[cn.start, cn.pieces[0], l.portsA], [cn.end, cn.pieces[cn.pieces.length - 1], l.portsB]].forEach(function (q) { if (cp != null || q[0] !== at || !q[1] || q[1].k !== last.k) return; var i = q[1].list.indexOf(last.f); if (i >= 0 && q[2] && q[2][i] != null) cp = q[2][i]; }); });
      if (e.kind === 'site') { e.port = cp != null ? cp : portAt(at, last.k, last.f); e.live = liveOn(last.k, last.f); e.words = nm(at) + (e.port ? ' P' + e.port : ', unterminated') + (e.live ? ' (live)' : '') + as; }
      else if (e.kind === 'dnap') { e.port = cp != null ? cp : window.UIterm && window.UIterm.portOf ? window.UIterm.portOf(at, last.k, last.f) : null; e.words = nm(at) + (e.port ? ' P' + e.port : ', on no port yet') + as; }
      else if (e.kind === 'end') e.words = nm(String(at).slice(4)) + as + ', the cable\'s end';
      else if (e.kind === 'loop') e.words = nm(at) + as + ', in a loop of joins';
      else { e.free = !onM; e.words = nm(at) + as + (onM ? ', cut, free' : ', free (not spliced)'); }
      return e;
    };
    var ends = [endOf(b), endOf(a)], steps = b.steps.slice(1).reverse().map(function (s0) { return { k: s0.k, f: s0.f, from: s0.to, to: s0.from }; }).concat(a.steps);
    return { k: k, f: f, steps: steps, joins: b.joins.concat(a.joins), ends: ends, color: LIVE_BLUE, say: 'F' + f + ' ends at ' + ends[0].words + ' and at ' + ends[1].words };
  }
  /* (beta 7.71) on the detailed drawing a cable may run as one line between its two ends, or to its lettered tags: that line, and the tags, with any of its fibers */
  function withWay(parts, view) {
    if (view !== 'det') return parts; var way = {}, out = parts.slice(); C.out(view).prims.forEach(function (q) { if (q.way && q.part) way[q.part] = 1; });
    parts.forEach(function (k) { var m = /^(?:fib|lane|cab):(.+?)(?:\|\d+|@.+)?$/.exec(k), w = m && 'cab:' + m[1]; if (w && way[w]) { way[w] = 0; out.push(w + '@way'); } }); return out;
  }
  /* what a trace lights on a drawing: on the detailed one each fiber's own line where it is drawn, else its cable's in-use or spare bundle, the
     splices and passes it goes through, its port's line at a site; on the single line its cables (the two ends: a halo, endsOf) */
  function traceParts(T, view) {
    var out = {}, prim = {}, PK = SP.partKey;
    var lanes = {}; C.out(view).prims.forEach(function (q) { if (q.part) (prim[q.part] = prim[q.part] || {})[q.lay] = 1; if (q.lnf && q.lnc) q.lnc.forEach(function (n2) { var L = lanes[n2] = lanes[n2] || {}; q.lnf.forEach(function (f2) { L[f2] = 1; }); }); });
    var add = function (q) { out[q] = 1; }, info = ctx().baseInfo || {};
    T.steps.forEach(function (s0, i) {
      if (view !== 'det') { add('cab:' + s0.k); return; }
      var n = s0.k; if (n == null) return; var ci = info[s0.k], lv = !!ci && ci.live.concat(ci.liveAtFdu || []).indexOf(s0.f) >= 0, lay = lv ? 'FIBER_ACTIVE' : 'FIBER_SPARE';
      /* (stage 30, item 82: "i only click the P13 but 2 fiber lit up") the lane of the rest that carries this fiber, with its passes ([E45]) */
      if (prim[PK.fibD(n, s0.f)]) add(PK.fibD(n, s0.f)); else if (lanes[n] && lanes[n][s0.f]) add(PK.lane(n, s0.f)); else if (prim['cab:' + n] && prim['cab:' + n][lay]) add('cab:' + n + '@' + lay); else if (prim['cab:' + n]) add('cab:' + n);
      [s0.from, s0.to].forEach(function (at) { if (prim[PK.spl(at, n, s0.f)]) add(PK.spl(at, n, s0.f)); });
      if (!i || i === T.steps.length - 1) T.ends.forEach(function (e) {
        if (e.kind !== 'site' || e.k !== s0.k) return; var hit = null;
        C.out(view).prims.forEach(function (q) { if (hit || q.k !== 'tx' || String(q.part || '').indexOf('port:' + e.at + ':') !== 0) return; var m = /^P(\d+)(?:-(\d+))?/.exec(q.s || ''); if (m && +m[1] <= e.port && e.port <= +(m[2] || m[1])) hit = q.part; });
        if (hit) add(hit);
      });
    });
    return withWay(Object.keys(out), view);
  }
  var endsOf = function (Ts) { var o = []; Ts.forEach(function (T) { T.ends.forEach(function (e) { var q = 'sym:' + (String(e.at).indexOf('off:') === 0 ? String(e.at).slice(4) : e.at); if (o.indexOf(q) < 0) o.push(q); }); }); return o; };
  /* a trace as the drawing's moving dash (ST.path), said; null: nothing to trace */
  function showTrace(k, f, quiet) {
    var T = fiberTrace(k, f); if (!T) return null;
    ST.path = { key: 'trace:' + k + ':' + f, parts: traceParts(T, ST.view), ends: endsOf([T]), color: T.color, view: ST.view, say: T.say, trace: { k: k, f: +f } };
    if (window.UIstage) window.UIstage.drawSel();
    if (!quiet) window.UI.toast(T.say + ' (Esc: stop)');
    return T;
  }
  /* (beta 7.76, the owner: "if i clicked a fiber or NAP ports or ODF ports or Splitter (show NAPS it splitted into if a 1:4 splitter is selected or a
     ODF ports)") from the connections a tap lights on through the splitters they end on: each connection out of such a splitter, and out of the next.
     on: [{ cn, i }] (i: the one fiber of it, by its place in the connection; null: all of them). -> { hits: the connections past a splitter, to: the
     boxes they reach }. A box's ports: 1..n its splitters' inputs, then each splitter's outputs in turn (the engine's napPorts). */
  function pastSplit(on) {
    var J = Jn(), Bx = ctx().B, seen = {}, out = [], to = [], q = on.slice(), N = function (id) { var p = (Bx.ptBy || {})[id]; return p && p.type === 'nap' ? p : null; };
    on.forEach(function (h) { seen[h.cn.id] = 1; });
    while (q.length && out.length < 400) {
      var h = q.shift(), l = h.cn.leg || {};
      [[h.cn.start, l.portsA], [h.cn.end, l.portsB]].forEach(function (e) {
        var p = N(e[0]), n = p && (p.n || 1), r = p && (p.ratio || 8); if (!p || !e[1]) return;
        (h.i == null ? e[1] : [e[1][h.i]]).forEach(function (port) {
          if (!(port >= 1 && port <= n)) return; /* (an input: its splitter's outputs) */
          (J.conns || []).forEach(function (c2) { if (seen[c2.id]) return; var l2 = c2.leg || {};
            [[c2.start, l2.portsA, c2.end], [c2.end, l2.portsB, c2.start]].forEach(function (s) { if (s[0] !== p.id || !s[1] || seen[c2.id]) return;
              if (!s[1].some(function (k) { return k > n && Math.ceil((k - n) / r) === port; })) return;
              seen[c2.id] = 1; out.push(c2); if (to.indexOf(s[2]) < 0) to.push(s[2]); q.push({ cn: c2, i: null }); }); });
        });
      });
    }
    return { hits: out, to: to };
  }
  /* a splitter's own box on the single line (an LCP, a NAP box): the connections at it, and on through its splitters */
  function boxPath(a, view, key) {
    var id = a.id, p = (ctx().B.ptBy || {})[id]; if (!p || p.type !== 'nap') return null;
    var at = (Jn().conns || []).filter(function (c) { return c.start === id || c.end === id; }); if (!at.length) return null;
    var n = p.n || 1, inn = at.filter(function (c) { var l = c.leg || {}; return ((c.start === id ? l.portsA : l.portsB) || []).some(function (k) { return k <= n; }); }), past = pastSplit(inn.map(function (c) { return { cn: c, i: null }; }));
    var set = {}, all = inn.concat(past.hits); if (!all.length) all = at; all.forEach(function (c) { connParts(c.id, view).forEach(function (k) { set[k] = 1; }); });
    return { key: String(key), parts: withWay(Object.keys(set), view), ends: ['sym:' + id].concat(past.to.map(function (t) { return 'sym:' + t; })), color: all[0].color, conns: all.map(function (c) { return c.id; }),
      say: nm(id) + ': ' + (inn.length ? 'fed from ' + inn.map(function (c) { return nm(c.start === id ? c.end : c.start); }).filter(function (v, i, L) { return L.indexOf(v) === i; }).join(', ') : 'no feed yet') + splitSay(past.to) };
  }
  function splitSay(to) { return to.length ? ' · split to ' + to.map(nm).join(', ') : ''; }
  /* (beta 7.84, the owner's finalized list, 29 Dec 2026: "Link highlighter (Map, Drawing, splicing the same)") the link of a closure, a dummy NAP, an ODF, a cable, or of what was picked on the Map or the Drawing: ../link.js */
  function linkPath(q, view, key) {
    var T = window.GeLink ? window.GeLink.of(ctx(), q, function (id) { return (ctx().B.ptBy || {})[id] ? nm(id) : ''; }) : null, set = {}; if (!T) return null; if (T.ids.length) T.ids.forEach(function (id) { connParts(id, view).forEach(function (k) { set[k] = 1; }); }); else T.pcs.forEach(function (p) { set['cab:' + p.key] = 1; });
    return { key: String(key || 'link'), parts: withWay(Object.keys(set), view), ends: T.ends.map(function (e) { return 'sym:' + ((ctx().B.ptBy || {})[e] ? e : 'off:' + e); }), color: LIVE_BLUE, conns: T.ids, say: T.name + ': ' + T.sub, link: q };
  }
  /* what is lit, as the app asks for it: the link itself, or its connections by their first cable and fiber */
  function linkOf(pth) { if (!pth) return null; if (pth.link) return pth.link; if (pth.trace) return { k: pth.trace.k }; var L = (Jn().conns || []).filter(function (c) { return (pth.conns || []).indexOf(c.id) >= 0; }).map(function (c) { return c.key; }); return L.length ? { cn: L } : null; }
  /* the path of what a tap picked (a port's label, a fiber's label or line, a splice): every fiber it is part of, end to end; null: none */
  function pathOf(key, view) {
    var a = C.pkOf(key || '', view), own = (a.kind === 'lbl' && /^c/.test(a.pc || '')) || (view !== 'det' && a.kind === 'fib' && a.pc != null) ? C.partInfo(key, view).conn || [] : null;
    if (ST.mode !== 'edit' && /^cab:/.test(key || '')) return linkPath({ k: String(key).slice(4).replace(/@.*$/, '') }, view, key) || null;
    if (a.kind === 'sym') return ST.mode === 'edit' ? null : boxPath(a, view, key) || linkPath({ pt: a.id }, view, key); /* (in Edit a box is picked to be moved: nothing lit) */
    if (!own && !/^(port|fib|spl):/.test(key || '')) return null;
    var hits = [], set = {}, ends = [];
    (Jn().conns || []).forEach(function (cn) {
      /* ([E56] stage 33, item 102: a line of words of one connection, at a point or along a cable: that connection alone, its two ends ringed) */
      if (own) { if (own.indexOf(String(cn.id)) >= 0) { hits.push({ cn: cn, parts: connParts(cn.id, view).concat([key]), n: cn.n }); [cn.start, cn.end].forEach(function (e) { if (e && ends.indexOf('sym:' + e) < 0) ends.push('sym:' + e); }); } return; }
      if (view !== 'det' && a.kind === 'fib') { var pk = a.cab; if (cn.pieces.some(function (p) { return p.k === pk; })) hits.push({ cn: cn, parts: connParts(cn.id, view).concat([key]), n: cn.n }); return; }
      for (var i = 0; i < cn.pieces[0].list.length; i++) { var ps = fiberParts(cn, i, view); if (ps.indexOf(key) >= 0) hits.push({ cn: cn, parts: ps, n: 1, f: cn.pieces[0].list[i], i: i }); }
    });
    if (!hits.length) return own ? null : exPath(a, view, key);
    hits.forEach(function (h) { h.parts.forEach(function (k) { set[k] = 1; }); });
    /* (on through a splitter to the boxes it feeds, each ringed) */
    var past = pastSplit(hits.map(function (h) { return { cn: h.cn, i: h.i == null ? null : h.i }; }));
    past.hits.forEach(function (c) { connParts(c.id, view).forEach(function (k) { set[k] = 1; }); }); past.to.forEach(function (t) { if (ends.indexOf('sym:' + t) < 0) ends.push('sym:' + t); });
    return { key: key, parts: withWay(Object.keys(set), view), ends: ends.length ? ends : undefined, color: hits[0].cn.color, conns: hits.map(function (h) { return h.cn.id; }).filter(function (v, i, A2) { return A2.indexOf(v) === i; }),
      say: hits.map(function (h) { return h.cn.label + (h.f != null ? ' F' + h.f : '') + ': ' + nm(h.cn.start) + ' → ' + nm(h.cn.end); }).filter(function (v, i, A2) { return A2.indexOf(v) === i; }).join(' · ') + splitSay(past.to) };
  }

  /* (item 73) a tap on the detailed drawing that no connection holds: an existing fiber's line or splice traced; a port's label (a range of
     live or spare ports: each fiber of it) traced from the cable that ends on those ports there */
  function exPath(a, view, key) {
    var Ts = [];
    if (a.kind === 'fib' && view === 'det') { var t1 = fiberTrace(a.cab, +a.f); if (t1) Ts.push(t1); }
    else if (a.kind === 'spl') { var t2 = fiberTrace(a.cab, +a.f); if (t2) Ts.push(t2); }
    else if (a.kind === 'port') {
      var site = a.id, pkey = 'port:' + a.id + ':' + a.f, tx = C.out(view).prims.filter(function (q) { return q.k === 'tx' && q.part === pkey && /^P\d/.test(q.s || ''); })[0], m = tx && /^P(\d+)(?:-(\d+))?/.exec(tx.s), lo = m ? +m[1] : +a.f, hi = m ? +(m[2] || m[1]) : +a.f;
      var pcs = (JC.netOf(ctx().B).at.get(site) || []).filter(function (p) { return p.status === 'existing'; });
      if (pcs.length) for (var P = lo; P <= hi && Ts.length < 144; P++) { var tf = window.UIterm && window.UIterm.fiberOf ? window.UIterm.fiberOf(site, P) : null; if (tf === false) continue; var t3 = fiberTrace(tf ? tf.k : pcs[0].key, tf ? tf.f : P); if (t3) Ts.push(t3); }
    }
    if (!Ts.length) return null;
    var set = {}; Ts.forEach(function (T) { traceParts(T, view).forEach(function (q) { set[q] = 1; }); });
    var ws = {}; Ts.forEach(function (T) { var w = T.ends.map(function (e) { return e.words.replace(/ P\d+/, ' P#').replace(/ \(as F\d+\)/, ''); }).join(' | '); (ws[w] = ws[w] || []).push(T); });
    var say = Object.keys(ws).map(function (w) { var L = ws[w]; return L.length === 1 ? L[0].say : fr(L.map(function (T) { return T.f; }), 'F') + ' end at ' + [0, 1].map(function (n) { return L[0].ends[n].words.replace(/ P\d+/, ' P' + fr(L.map(function (T) { return T.ends[n].port; }).filter(Boolean), '').replace(/^P/, '')); }).join(' and at '); }).join(' · ');
    return { key: String(key), parts: Object.keys(set), ends: endsOf(Ts), color: LIVE_BLUE, conns: [], say: say, trace: Ts.length === 1 ? { k: Ts[0].k, f: Ts[0].f } : null };
  }

  window.UIenc = { dnapFlds: dnapFlds, sizeFld: sizeFld, ctbfFlds: ctbfFlds, repoint: repoint, ctbfHtml: ctbfHtml, ctAct: ctAct, removeCab: removeCab, delNotes: delNotes, isCv: isCv, cabName: cabName, splOf: splOf, typeHtml: typeHtml, typeChoices: typeChoices, setType: setType, fromSite: fromSite, holds: holds, strCheck: strCheck, strNeed: strNeed, setStr: setStr, strAuto: strAuto, boq: boq, boqHtml: boqHtml, straight: straight, toType: toType, hasCanvas: hasCanvas, canvasHtml: canvasHtml, cvAct: cvAct, cvFormAct: cvFormAct, cvForm: cvForm, connParts: connParts, patchTbf: patchTbf, tbfTxt: tbfTxt, crossings: crossings, crossNow: crossNow, limit: limit, sizeOf: sizeOf, count: count, countTxt: countTxt, limits: limits, portsOf: portsOf, dnapFace: dnapFace, dnapHtml: dnapHtml, sizeHtml: sizeHtml, setSize: setSize,
    pigOf: pigOf, pigN: pigN, portsN: portsN, setPig: setPig, reroute: reroute, pathOf: pathOf, fiberParts: fiberParts, fiberTrace: fiberTrace, linkPath: linkPath, linkOf: linkOf, traceParts: traceParts, showTrace: showTrace, idRow: idRow, renAct: renAct, recField: recField, placeStart: placeStart, placeTap: placeTap, placeCab: placeCab, placeEnd: placeEnd, looseOf: looseOf, ptForm: ptForm, ptSave: ptSave, stRow: stRow, setSt: setSt, stMut: stMut, odfSizeSel: odfSizeSel, stSel: stSel, CLO_SIZES: SIZES, delOf: delOf, delItems: delItems, putClosure: putClosure, planSay: planSay, madeHere: madeHere, placed: function (id, cab) { return cab ? placedCab(id) : placedPt(id); }, delRow: delRow, hiddenHtml: hiddenHtml, unhide: unhide, cabStRow: cabStRow, cabSt: cabSt, copyAt: copyAt, setCabSt: setCabSt, cabForm: cabForm, cabSave: cabSave,
    inject: inject, patchUsed: patchUsed, addForm: addForm, act: act, removeHtml: removeHtml, isX: isX, DNAP_MAX: DNAP_MAX, LIGHT: LIGHT };
})();
