/* G-eSAA · Splicing details · the page (part 4: the splicing panel: what is still missing, Next step, the legs, the enclosures and their
   splice panels, the FDUs' ports, the cables' buffers). Every answer is the Ask core's (modules/splice/ask.js), every fiber the engine's. */
(function () {
  'use strict';
  var C = window.UIcore, ST = C.ST, $ = C.$, esc = C.esc, SP = C.SP, AK = C.AK;
  var ctx = function () { return ST.ctx; }, B = function () { return ST.ctx.B; };
  var nm = C.ptName, A = function () { return ST.A; };
  var fr = function (arr, pre) { return SP.fmtRanges(arr, pre || ''); };
  var legC = function (l) { return (l && l.color) || C.LEGC[0]; }, Jn = function () { return ST.ctx.J; }, SPL = function () { return window.UIspl; };
  var liveOf = function (id) { var a = A(); return a.live[id] != null ? a.live[id] : (a.draft.live[id] != null ? a.draft.live[id] : '?'); };
  var tubesOf = function (fid) { var a = A(); return a.tubes[fid] != null ? a.tubes[fid] : (a.draft.tubes[fid] || []); };
  var FNAME = function (t) { return C.cap1(SP.FIBER[(t - 1) % 12].name); };
  var FRGB = function (t) { return SP.FIBER[(t - 1) % 12].rgb; };

  /* ---------- what is still missing: the Ask core's questions as a checklist (the pole form's starred items), the conflicts, the cable IDs ---------- */
  function items() {
    var c = ctx(), a = A(), L = [], plan = c.plan;
    c.qs.forEach(function (q) {
      if (q.key === 'ready') return; var k = q.key, it = { key: k, done: !!q.done, kind: q.done ? 'done' : 'todo' };
      if (k === 'start') { it.title = 'Where the work starts'; it.sub = a.start ? C.encWord(a.start) + ' · ' + C.encKind(a.start) : 'Pick the new site or small cell'; it.go = 'q:start'; }
      else if (k === 'to') { it.title = 'Where its fibers go'; it.sub = (a.to || []).length ? a.to.map(nm).join(', ') : 'Pick its homing(s)'; it.go = 'q:to'; }
      else if (k === 'count') { it.title = 'How many fibers'; it.sub = (c.basePlan.legs || []).map(function (l) { return l.n; }).filter(function (v, i, s) { return s.indexOf(v) === i; }).join(' / ') + ' fibers' + ((c.basePlan.legs || []).length > 1 ? ' each' : ''); it.go = 'q:count'; }
      else if (k.indexOf('off:') === 0) { it.title = 'Name where the cable leaves the map'; it.sub = 'at pole ' + q.off.at; it.go = 'q:' + k; }
      else if (k.indexOf('size:') === 0) { it.title = 'ODF size at ' + nm(q.id); it.sub = a.size[q.id] ? a.size[q.id] + ' ports' : 'How many ports'; it.go = 'fdu:' + q.id; }
      else if (k.indexOf('split:') === 0) { it.title = 'Ports shared at ' + nm(q.id); it.sub = a.split[q.id] ? (a.split[q.id] === 'half' ? 'Half and half' : 'Only what each connection uses') : 'Two cables end on this new ODF'; it.go = 'fdu:' + q.id; }
      else if (k === 'tested') { it.title = 'Tested end to end now?'; it.sub = 'As-Built: each connection tested, or spliced only'; it.go = 'q:tested'; }
      else if (k.indexOf('live:') === 0) { var v = a.live[q.id]; it.title = 'Live ports at ' + nm(q.id); it.sub = v == null ? 'Tap the ports in use now' : v === '?' ? 'Not sure yet: prints TO BE CONFIRMED' : v ? 'Live: P' + v : 'None live'; it.go = 'fdu:' + q.id; }
      else if (k.indexOf('tubes:') === 0) { var t = a.tubes[q.fid], pc = C.piecesOf(q.fid)[0]; it.title = 'Buffers in use on the existing ' + (pc ? pc.size + 'C' : 'cable'); it.sub = t == null ? 'Tick the buffers (tubes) in use' : t.length ? t.map(FNAME).join(', ') + ' in use' : 'None in use'; it.go = 'cab:' + q.fid; }
      else { it.title = k; it.go = 'home'; }
      L.push(it);
    });
    /* (demo 2) the real conflicts, at once: a fiber end spliced twice at one closure, a fiber both expressed and cut, a port used twice, a connection
       that reaches no homing, a fiber spliced while in use, a connection the engine could not draw as spliced */
    Jn().conf.forEach(function (q, i) { L.push({ key: 'cf' + i, kind: 'bad', title: q.title ? q.title : q.kind === 'stop' ? 'A connection stops at ' + nm(q.at) : q.kind === 'port' ? 'A port used twice at ' + nm(q.at) : q.kind === 'engine' ? 'Not drawn as spliced: ' + q.c.label : 'Splice conflict at ' + nm(q.at), sub: q.title ? q.text : SPL().confText(q), go: q.go || (q.kind === 'port' || q.dnap ? 'fdu:' + q.at : q.kind === 'engine' ? 'con:' + q.c.id : 'enc:' + q.at) }); }); /* (stage 36: q.go, a CEF closure's carry-over to check) */
    if (ST.set.stage === 'built') Jn().conns.forEach(function (cn) { if (cn.st === 'tested' && !(cn.test && (cn.test.date || cn.test.loss != null && cn.test.loss !== '' || cn.test.otdr || cn.test.opm)) && !readOf(cn).some(function (r) { return r.otdr || r.opm; })) L.push({ key: 'test:' + cn.id, kind: 'soft', title: 'Readings of ' + cn.label + ' (optional)', sub: 'OTDR (distance) and OPM (loss), for the FTP and the As-Built', go: 'con:' + cn.id }); });
    if (a.toDone && !Jn().conns.length && (a.to || []).length) L.push({ key: 'noconn', kind: 'bad', title: 'No connection reaches a homing', sub: 'Splice the fibers at the closures (or Back to automatic)', go: 'home' });
    /* a leg with no homing: a homing ticked Now that no cable reaches (it can only be Later), or no homing at all */
    var dist = (c.reach && c.reach.dist) || {};
    (a.to || []).forEach(function (t) { if (dist[t] == null) L.push({ key: 'nohome:' + t, kind: 'bad', title: 'No cable reaches ' + nm(t), sub: 'It can only be a later connection (prints xx-xx): untick it, or add the cable in Route', go: 'q:to' }); });
    unreached().forEach(function (t) { L.push({ key: 'unreached:' + t, kind: 'soft', title: 'No cable reaches ' + nm(t), sub: 'In the project, but no cable (RUN) is drawn to it: Add its cable, or draw its RUN in Route › Cables', go: 'q:to' }); }); /* (stage 35, item 124) */
    if (a.toDone && a.start && !(a.to || []).length && !(a.later || []).length) L.push({ key: 'nohome', kind: 'bad', title: 'No homing yet', sub: 'The work has no connection: pick where its fibers go', go: 'q:to' });
    (c.sizeIssues || []).forEach(function (x, i) { L.push({ key: 'size' + i, kind: 'bad', title: x.kind === 'fdu' ? 'ODF too small' : 'Cable too small', sub: x.text || x.why || '', go: x.kind === 'fdu' ? 'fdu:' + x.id : 'cab:' + x.fid }); });
    /* (demo 3) a branch RUN with no ID of its own takes its trunk's: named, not TBF */
    /* (demo 4, the owner: TBF where it is not known: information, never blocking) */
    Object.keys(a.live || {}).forEach(function (id) { if (/^TBF/i.test(String(a.live[id]))) L.push({ key: 'tbf:' + id, kind: 'soft', title: 'TBF at ' + nm(id), sub: /:/.test(a.live[id]) ? a.live[id].split(':')[1] + ' spare ports to be used, spliced to the new fiber · prints TBF' : 'Its active ports to be found · prints TBF', go: 'fdu:' + id }); });
    Object.keys(a.tbf || {}).forEach(function (fid) { var t = a.tbf[fid], pc = C.piecesOf(fid)[0]; if (!t || !pc) return; L.push({ key: 'tbfc:' + fid, kind: 'soft', title: 'TBF on ' + ((C.cabOf(pc.key) || {}).name || 'the existing ' + pc.size + 'C'), sub: t.kind === 'spare' ? t.n + ' spare fibers to be used, spliced to the new fiber · prints TBF' : 'Its fibers in use to be found · prints TBF', go: 'cab:' + fid }); });
    /* (demo 5, item 15) a stretch of a new main longer than a hybrid closure's straight splicing distance with nowhere to straight splice it */
    var AC = acloNow(); /* ((beta 7.59) Automatic closures: with it On, the long main is said only where no box can go; what the plan needs: its button, first) */
    if (AC && AC.label) L.unshift({ key: 'aclo', kind: 'soft', title: AC.label, sub: AC.text + ' (Plan style › Automatic closures)', go: 'aclo' });
    (Jn().strOver || []).filter(function (o) { return !(AC && AC.on) || (AC.over || []).indexOf(String(o.fid)) >= 0; }).forEach(function (o) { var pc = C.piecesOf(o.fid)[0]; L.push({ key: 'strover:' + o.fid, kind: 'soft', title: 'A long main uncut: ' + ((pc && (C.cabOf(pc.key) || {}).name) || 'TBF'), sub: window.UIjoinCore.km(o.len) + ' with no closure to straight splice it in (a ' + (o.k === 'dnap' ? 'dummy NAP' : 'hybrid closure') + ' every ' + (o.every / 1000) + ' km)', go: 'cab:' + o.fid }); });
    /* (demo 6, item 25) the Ask layer offers a bypass; (item 28) a closure's cable end TBF: information, never blocking */
    if (window.UIbyp) window.UIbyp.offers().forEach(function (it) { L.push(it); });
    Object.keys(a.ctbf || {}).forEach(function (k) { var t = a.ctbf[k], at = k.split('|')[0], pk = k.split('|')[1], cb = C.cabOf(pk); if (!t || !B().ptBy[at]) return; L.push({ key: 'ctbf:' + k, kind: 'soft', title: 'TBF at ' + nm(at) + ': ' + ((cb && cb.name) || 'a cable') + ' side', sub: (t.kind === 'spare' ? (t.n || '?') + ' spare fibers to be used' : 'its active fibers') + ' not known yet · prints TBF in place of the fiber numbers there', go: (C.ptType(at) === 'closure' ? 'enc:' : 'fdu:') + at }); });
    var noId = c.B.runs.filter(function (R) { var pc = C.piecesOf(R.fid)[0], named = pc && (C.cabOf(pc.key) || {}).name; return !named || (R.ex && !C.clegOf(R.fid).trim()); }).length;
    var np = C.notPlan(); if (np.length) L.push({ key: 'notplan', kind: 'soft', title: 'Not on the As-Plan: ' + np.length + ' added here', sub: np.map(nm).join(', ') + ' · drawn and printed as the others; the survey does not have ' + (np.length > 1 ? 'them' : 'it'), go: C.pageOf(np[0]) });
    /* (stage 37, item 141) where cables meet with no closure on the plan (a closure deleted there): said, its page says what to do */
    meets().forEach(function (id) { L.push({ key: 'meet:' + id, kind: 'soft', title: 'Cables meet at ' + nm(id) + ': no closure', sub: 'No closure on the plan there: no fiber goes from one cable to the other', go: 'meet:' + id }); });
    if (noId) L.push({ key: 'ids', kind: 'soft', title: 'Cable IDs: ' + noId + ' cable' + (noId > 1 ? 's' : '') + ' TBF', sub: 'A new cable its ID (the app adds -L1, -L2 for a branch); an existing one its ID and leg as recorded', go: 'cabs' });
    return L;
  }
  /* (stage 35, item 124, the owner: "why the project do not capture the 2 homings ... and only sees one") a site in the project that no cable
     reaches (no RUN drawn to it, so no connection can go there): said plainly on the list, the home page and Where its fibers go, with its one
     step: Add its cable (the Add a cable form, from the nearest closure on the work to it; once added it is a homing). A later connection, or
     one ticked (then it is a problem to fix), is not said again. How the app makes cables from RUNs is unchanged */
  function meets() { return (ctx().model.points || []).filter(function (p) { return p.meet; }).map(function (p) { return p.id; }); }
  function unreached() { var a = A(), R = ctx().reach || {}; return (R.none || []).filter(function (t) { return C.ptType(t) === 'site' && (a.later || []).indexOf(t) < 0 && (a.to || []).indexOf(t) < 0; }); }
  function fromFor(id) {
    var recs = {}, onCab = {}, best = A().start || '', bd = Infinity; (ST.P.records || []).concat(((ST.A.canvas || {}).recs) || []).forEach(function (r) { recs[r.id] = r; });
    (B().pieces || []).forEach(function (p) { onCab[p.from] = onCab[p.to] = 1; }); var to = recs[id], ok = function (r) { return r && isFinite(+r.lat) && isFinite(+r.lon) && r.lat != null && r.lon != null; };
    if (ok(to)) B().points.forEach(function (p) { var r = recs[p.id]; if (!onCab[p.id] || (p.type !== 'closure' && p.type !== 'dnap') || !ok(r)) return; var d = Math.hypot(r.lat - to.lat, (r.lon - to.lon) * Math.cos(to.lat * Math.PI / 180)); if (d < bd) { bd = d; best = p.id; } });
    return best;
  }
  var addCabBtn = function (t, w) { return ST.viewOnly ? '' : '<button type="button" class="btn sm" data-q="addcab" data-v="' + esc(t) + '">' + esc(w || 'Add its cable') + '</button>'; };
  var unreachMsg = function (t) { return '<div class="msg warn unr" data-unr="' + esc(t) + '"><b>No cable reaches ' + esc(C.encWord(t)) + '</b><span>It is in the project, but no cable (a RUN in Route › Cables) is drawn to it, so it has no connection here.</span>' + addCabBtn(t) + '</div>'; };
  function counts() { var L = items(), todo = L.filter(function (x) { return x.kind === 'todo'; }), bad = L.filter(function (x) { return x.kind === 'bad'; }), done = L.filter(function (x) { return x.kind === 'done'; }); return { L: L, todo: todo, bad: bad, done: done, pct: Math.round(100 * done.length / Math.max(1, done.length + todo.length + bad.length)) }; }
  function nextOf(k) { var c = k || counts(); return c.bad[0] || c.todo[0] || null; }

  /* ---------- the panel's head: how far, and the Next step ---------- */
  /* (demo 5, item 19) one line: the ring, how many are missing (a tap opens the list below it), Next. (stage 31, item 87, the owner: "too many
     flagged notif and guide ... make it more like not something new") quiet: one small count, opened when wanted; the blue button only for
     the first questions (where the work starts, where its fibers go, how many), the clearest start, and gone once they are answered */
  var FIRST = ['start', 'to', 'count'];
  function firstQ(k) { var c = k || counts(); return c.todo.filter(function (x) { return FIRST.indexOf(x.key) >= 0; })[0] || null; }
  function renderHead() {
    var k = counts(), el = $('pstat'), n = k.todo.length + k.bad.length, soft = k.L.filter(function (x) { return x.kind === 'soft'; }), op = !!ST.missOpen, fq = firstQ(k);
    var word = !n ? 'Ready' : k.bad.length ? (k.bad.length + ' to fix' + (k.todo.length ? ' · ' + k.todo.length + ' to do' : '')) : n + ' to do';
    var h = '<div class="status1"><button type="button" class="stl q' + (k.bad.length ? ' bad' : '') + (!n ? ' ok' : '') + '" data-p="miss" id="missBtn" aria-expanded="' + op + '" aria-controls="missList" title="' + (n ? 'What is still to do' : 'Everything is answered') + (soft.length ? ' · ' + soft.length + ' to note' : '') + ' · ' + (ST.set.stage === 'built' ? 'As-Built' : 'As-Plan') + '">' +
      '<span class="stw">' + (n ? '' : '✓ ') + esc(word) + '</span>' + C.CHEV + '</button>' +
      (fq ? '<button type="button" class="next" data-p="next" title="' + esc(fq.title + (fq.sub ? ' · ' + fq.sub : '')) + '"><span>' + esc(fq.title) + '</span><span aria-hidden="true">›</span></button>' : '') + '</div>';
    if (op) { var L = k.bad.concat(k.todo).concat(soft); h += '<div class="misslist" id="missList">' + (L.length ? more('items', L, itemHtml) : '<div class="msg ok"><b>Everything is answered.</b> See the A3 sheets, or export.</div>') +
      (k.done.length ? C.fold('h.done', 'What the project already says', k.done.length + ' answered', k.done.map(itemHtml).join(''), false) : '') + '</div>'; }
    el.innerHTML = h; if (window.UI && window.UI.navOwn) window.UI.navOwn(n);
  }
  function goNext() { var nx = firstQ() || nextOf(); if (!nx) { window.UI.openSheets(); return; } openPanel(nx.go, { from: 'next' }); }

  /* ---------- the panel's pages ---------- */
  /* ((beta 7.59) Automatic closures) what the plan needs, as the app works it out ({ on, label: 'Add 2 closures · 4 dummy NAPs', text, over: the
     cables where no box can go }), and its button: the app asks (Add them / Not now) and writes them, one step of the page's Undo */
  function acloNow() { try { return C.canHost('cloNeed') ? C.HOST.cloNeed() : null; } catch (e) { return null; } }
  function acloAdd() { if (ST.viewOnly || !C.canHost('cloAdd')) return; C.change('Automatic closures', function () {}, { host: [C.op('clo', '', { act: 'add' })], say: 'Automatic closures: added (Plan style › Automatic closures)' }); }
  function openPanel(at, o) {
    if (at === 'aclo') { acloAdd(); return; }
    ST.panel = { at: at || 'home' }; ST.join = null; if (!at || !/^(enc|fdu):/.test(at) || (ST.cx && ST.cx.id !== at.slice(4))) ST.cx = null;
    /* (stage 31, F19) after an Add on a phone: the sheet stays lowered, the drawing in sight; its handle raises the new item's page */
    if (C.phone() && o && (o.from === 'add' || o.from === 'boot')) { /* ((beta 7.70) and as the page opens: the drawing first) */ ST.panelOn = false; window.UI.sheetTo('peek'); }
    else if (C.phone()) { ST.panelOn = true; window.UI.sheetTo(at === 'home' || (o && o.from === 'tap') ? 'half' : 'full'); }
    else if (!ST.panelOn) { ST.panelOn = true; window.UI.render(); }
    renderPanel(); $('pbody').scrollTop = 0;
    /* the drawing shows what the panel is about */
    var id = at && at.split(':')[1], key = null;
    if (at && /^(enc|fdu):/.test(at)) key = 'sym:' + id; else if (at && at.indexOf('cab:') === 0) { var pc = C.piecesOf(id)[0]; if (pc) key = 'cab:' + pc.key; } /* (beta 7.57, E2: the detailed drawing's bundle by its cable's own key too) */
    if (key && !(o && o.from === 'tap')) { ST.sel = [key]; window.UIstage.drawSel(); if (!C.phone() && !inView(key)) window.UIstage.showPart(key, 1); }
  }
  /* (stage 31, F20) the panel follows what the user works on: a page about another element gives way to the one selected, moved or added
     (its height and the selection kept); the list and the questions stay */
  function follow(key) {
    var at = String(ST.panel.at || 'home'); if (!key || !/^(enc|fdu|cab|meet):/.test(at)) return; var r = C.routeOf(key); if (!r || r === at || !/^(enc|fdu|cab|meet):/.test(r)) return;
    ST.panel = { at: r }; ST.join = null; ST.cx = null; renderPanel(); $('pbody').scrollTop = 0;
  }
  function inView(key) { var b = window.UIstage.boxOf(key), v = ST.vb[ST.view]; if (!b || !v) return true; var y0 = C.H - b[3], y1 = C.H - b[1]; return b[0] >= v.x && b[2] <= v.x + v.w && y0 >= v.y + v.h * 0.12 && y1 <= v.y + v.h; }
  var PH = function (at) { return window.UIph ? window.UIph.row(at) : ''; }; /* (stage 28, item 68) the element's photos */
  function renderPanel() {
    if (window.UI && window.UI.closePop) window.UI.closePop(); renderHead(); var at = ST.panel.at || 'home', h = '';
    if (at === 'home') h = homeHtml();
    else if (at === 'cabs') h = top('Cables') + cablesHtml(true);
    else if (at.indexOf('q:') === 0) h = qHtml(at.slice(2));
    else if (at.indexOf('enc:') === 0) h = encHtml(at.slice(4));
    else if (at.indexOf('fdu:') === 0) h = fduHtml(at.slice(4));
    else if (at.indexOf('meet:') === 0) h = meetHtml(at.slice(5));
    else if (at.indexOf('nap:') === 0) h = napHtml(at.slice(4));
    else if (at.indexOf('cab:') === 0) h = cabHtml(at.slice(4));
    else if (at.indexOf('con:') === 0) h = connHtml(at.slice(4));
    if (/^(enc|fdu):/.test(at)) h = elPage(at, h); /* (stage 33, item 101) */
    if (/^cab:/.test(at)) h = h.replace('</h3></div>', '</h3></div>' + window.UIenc.cabStRow(at.slice(4)) + (window.UIenc.placed(at.slice(4), true) ? '<div class="btnrow delrow">' + window.UIedit.detBtn(at.slice(4), true) + '</div>' : '') + PH(at));
    $('pbody').innerHTML = h; if (window.UIph) window.UIph.fill();
    $('pbody').classList.toggle('elp', /^(enc|fdu):/.test(at)); $('pbody').classList.toggle('tips', tipsOn());
    /* (stage 30, item 84) an ODF's page too: its terminations' rows (typed numbers shown at once) and the drag from a fiber to a pigtail */
    if (at.indexOf('enc:') === 0 || at.indexOf('fdu:') === 0) bindSpl();
    /* (demo 4, the owner: "highlight them so that users can see where is the part we are working with ... a highlight on which end to end
       connectivity we are setting on") the enclosure whose page is open, and the connection being set (or opened) */
    ST.work = /^(enc|fdu):/.test(at) ? at.slice(4) : null; if (ST.pnFocus && ST.pnFocus.id !== ST.work) ST.pnFocus = null; /* (item 105: a port's own row, while on its page) */
    if (at.indexOf('con:') === 0) ST.focusConn = at.slice(4); else if (!ST.work) ST.focusConn = null;
    else if (ST.focusConn) { var fc = ST.connBy[ST.focusConn]; if (!fc || !(fc.start === ST.work || fc.end === ST.work || fc.via.indexOf(ST.work) >= 0)) ST.focusConn = null; }
    if (window.UIstage) window.UIstage.drawSel();
    if (/^(enc|fdu):/.test(at) && window.UIodf) requestAnimationFrame(function () { window.UIodf.hold($('pbody')); }); /* (beta 8.2: what was tapped stays under the finger) */
  }
  var top = function (t, sub) { return '<div class="ptop"><button type="button" class="bk" data-p="home">‹ Splicing</button><h3>' + esc(t) + '</h3></div>' + (sub ? '<p class="lead">' + sub + '</p>' : ''); };
  function itemHtml(it) { return '<button type="button" class="item ' + it.kind + '" data-go="' + esc(it.go) + '"><span class="ic"></span><span class="tx"><b>' + esc(it.title) + '</b><small>' + esc(it.sub || '') + '</small></span><span class="go">›</span></button>'; }

  /* (demo 4, the owner: "can you make this portion simplified? there are too many info being shown") one short line per item, at most 5 before
     More, a connection's way as short chips, what the project already says and the splices not in a connection yet folded */
  var MAXV = 5, short = function (id) { return String(nm(id)).replace(/\s+EXCHANGE$/i, ''); };
  var fold = function (key, label, n, open) { return '<button type="button" class="fold" data-p="fold:' + key + '" aria-expanded="' + !!open + '">' + esc(label) + ' <small>' + n + '</small><span aria-hidden="true">' + (open ? '▴' : '▾') + '</span></button>'; };
  var more = function (key, L, f) { var all = (ST.more2 || {})[key], h = (all ? L : L.slice(0, MAXV)).map(f).join(''); if (L.length > MAXV) h += '<button type="button" class="btn sm ghost morebtn" data-p="more:' + key + '">' + (all ? 'Less ▴' : 'More (' + (L.length - MAXV) + ') ▾') + '</button>'; return h; };
  /* (demo 7, item 47) its readings on its row (one line: the same for all, or how many fibers have them) */
  function rowRead(cn) { var rs = readOf(cn), w = rs.filter(function (r) { return r.otdr || r.opm; }), t0 = w.length ? readTxt(w[0]) : ''; if (!w.length) return '';
    return '<small class="crd">' + esc(w.length === rs.length && w.every(function (r) { return readTxt(r) === t0; }) ? t0 : 'readings: ' + w.length + ' of ' + rs.length + ' fibers') + '</small>'; }
  function connRow(cn) {
    var l = cn.leg || {}, way = [cn.start].concat(cn.via, [cn.end]).map(short).join(' → '), pB = l.portsB && l.portsB.length ? ' · P' + fr(l.portsB) : '';
    return '<button type="button" class="crow" data-go="con:' + esc(cn.id) + '" style="--lc:' + cn.color + '" title="' + esc(cn.label + ': ' + routeTxt(cn)) + '" aria-label="' + esc(cn.label + ': ' + way + pB + ', ' + STN8[cn.st]) + '"><span class="legdot" aria-hidden="true">' + cn.no + '</span>' +
      '<span class="cway">' + esc(way + pB) + (cn.st === 'tested' ? rowRead(cn) : '') + '</span><span class="cst st-' + cn.st + '">' + esc(STN8[cn.st]) + '</span></button>';
  }
  function homeHtml() {
    var k = counts(), c = ctx(), h = '';
    if (ST.viewOnly) h += '<div class="msg warn vonlymsg">View only: ' + esc(C.viewWhy()) + '. You can look and export; nothing is changed here.</div>';
    if (window.UIenc.hasCanvas()) h += window.UIenc.canvasHtml(); /* (what was added by hand: the blank canvas, kept with the splicing) */
    h += window.UIenc.hiddenHtml(); /* (Beta 7.34, item 66: the survey's items left out, each with Bring back) */
    var AC = acloNow(); if (AC && AC.label && !ST.viewOnly) h += '<div class="msg warn aclo"><b>' + esc(AC.text) + '</b><span>Plan style › Automatic closures: the app adds them as real closures and dummy NAP boxes, straight spliced here.</span><button type="button" class="btn sm" data-q="aclo" id="acloBtn">' + esc(AC.label) + '</button></div>'; /* ((beta 7.59) the button, only while a stretch needs a box) */
    h += '<div class="compact">';
    var cs = Jn().conns;
    h += '<div class="sec">Connections <small>' + cs.length + '</small>' + C.info('A site-to-homing path, as the sheet\'s CONNECTIONS table lists it. Tap one for its page: its way cable by cable, its state, its test result.', 'About the connections') + '</div>';
    if (!cs.length) h += '<div class="msg info">None yet: answer <b>Where its fibers go</b>, or splice at a closure.</div>';
    h += more('conns', cs, connRow);
    h += unreached().map(unreachMsg).join(''); /* (stage 35, item 124) */
    /* (demo 5, item 19: the rest folded to one line each, a tap opens it; each fold kept in this browser) */
    h += C.fold('h.done', 'What the project already says', k.done.length + ' answered', k.done.map(itemHtml).join(''), false);
    var sp = Jn().spare; if (sp.length) { var byC = {}; sp.forEach(function (x) { (byC[x.at] = byC[x.at] || []).push(x); });
      h += C.fold('h.spare', 'Spliced, not in a connection yet', sp.length + ' fiber' + (sp.length > 1 ? 's' : ''), Object.keys(byC).map(function (id) { var X = byC[id], w = function (r) { return r.end ? short(r.end) + ' F' + r.f : 'stops at ' + short(r.stop); };
        return '<button type="button" class="item soft" data-go="' + esc(C.pageOf(id)) + '"><span class="ic"></span><span class="tx"><b>' + esc(C.encWord(id) + ': ' + X.length) + '</b><small>' + esc(w(X[0].ra) + ' ⇄ ' + w(X[0].rb) + (X.length > 1 ? ' …' : '')) + '</small></span><span class="go">›</span></button>'; }).join(''), false); }
    h += window.UIenc.boqHtml();
    var el = encList(); h += C.fold('h.encs', 'Enclosures', el.length + ' · tap one: its splicing', more('encs', el, encRow), false);
    var cabs = cablesHtml(false, true); h += C.fold('h.cabs', 'Cables', c.B.runs.length, more('cabs', cabs, function (x) { return x; }), false);
    h += settingsHtml();
    return h + '</div>';
  }
  /* (demo 5, item 15) the project's settings: how often the main is straight spliced (the app's suggestion along each new cable) */
  function settingsHtml() {
    var K = window.UIjoinCore.strKm(A()), n = (Jn().strS ? Array.from(Jn().strS.values()).filter(function (v) { return v.on; }).length : 0);
    var body = '<div class="field"><label>Straight splice the main every</label><div class="kmrow"><label for="strKmD">dummy NAP</label><input type="number" id="strKmD" min="0.5" max="20" step="0.1" inputmode="decimal" value="' + K.dnap + '"><span>km</span>' +
      '<label for="strKmC">hybrid closure</label><input type="number" id="strKmC" min="0.5" max="40" step="0.1" inputmode="decimal" value="' + K.clo + '"><span>km</span></div></div>' +
      '<p class="lead"><small>Along each new cable, from its start or its last straight splice: the app suggests Straight spliced on a light cable at the last dummy NAP (or hybrid closure) before the first distance, on any other cable at the last hybrid closure before the second. Each enclosure\'s page can switch it either way (The main through here).</small></p>' +
      (A().strKm ? '<div class="btnrow"><button type="button" class="btn sm ghost" data-p="strkm0">Back to 2 km and 4 km</button></div>' : '');
    return C.fold('h.set', 'Project settings', 'straight splice every ' + K.dnap + ' km / ' + K.clo + ' km' + (n ? ' · ' + n + ' here' : ''), body, false);
  }
  function setStrKm() {
    var d = +(($('strKmD') || {}).value), c2 = +(($('strKmC') || {}).value);
    if (!(d >= 0.5 && d <= 20) || !(c2 >= 0.5 && c2 <= 40)) { window.UI.toast('Type a distance in km: 0.5 to 20 for a dummy NAP, 0.5 to 40 for a hybrid closure', 'bad'); return; }
    C.change('straight splice every ' + d + ' km / ' + c2 + ' km', function () { ST.A.strKm = { dnap: d, clo: c2 }; }, { say: 'Straight splice the main every ' + d + ' km (dummy NAP), ' + c2 + ' km (hybrid closure): ' + (Array.from(Jn().strS.values()).filter(function (v) { return v.on; }).length) + ' enclosures straight spliced' });
  }
  var STN8 = { planned: 'Planned', spliced: 'Spliced', tested: 'Tested', future: 'For the future' };
  function routeTxt(cn) { return nm(cn.start) + ' ' + fr(cn.pieces[0].list, 'F') + cn.pieces.slice(1).map(function (p) { return ' → ' + nm(p.from) + ' → ' + fr(p.list, 'F'); }).join('') + ' → ' + nm(cn.end); }
  function encList() { var c = ctx(), seen = {}, out = []; (c.model.points || []).forEach(function (p) { if (!seen[p.id]) { seen[p.id] = 1; out.push(p.id); } }); return out.sort(function (a, b) { var o = { closure: 1, dnap: 0, nap: 1, site: 2, meet: 3 }; return (o[C.ptType(a)] - o[C.ptType(b)]) || 0; }); }
  function encRow(id) {
    var t = C.ptType(id), sum = '';
    if (t === 'meet') return '<button type="button" class="item soft" data-go="meet:' + esc(id) + '"><span class="ic">×</span><span class="tx"><b>' + esc(C.encWord(id)) + '</b><small>' + esc(C.encKind(id)) + '</small></span><span class="go">›</span></button>';
    if (t === 'closure') { var S = Jn().C(id); sum = S.ends.length + ' cable ends · ' + window.UIenc.countTxt(id) + (S.express.length ? ' · ' + S.express.length + ' express' : '') + (S.user ? ' · changed by you' : ''); }
    else { var f = (ctx().plan.fdus || []).filter(function (x) { return x.id === id; })[0]; sum = (t === 'dnap' ? window.UIenc.countTxt(id) + ' · ' : '') + (f ? window.UIenc.portsN(f) + ' ports' + (f.legs.length ? ' · ' + f.legs.map(function (l) { return 'P' + fr(l.ports); }).join(', ') : '') : ''); }
    if (t === 'nap') return '<button type="button" class="item" data-go="nap:' + esc(id) + '"><span class="ic nap">◁</span><span class="tx"><b>' + esc(C.encWord(id)) + '</b><small>' + esc(C.encKind(id)) + '</small></span><span class="go">›</span></button>';
    return '<button type="button" class="item" data-go="' + (t === 'closure' ? 'enc:' : 'fdu:') + esc(id) + '"><span class="ic" style="background:' + (C.ptSt(id) === 'existing' ? 'var(--exist-bg)' : 'var(--new-bg)') + ';color:' + (C.ptSt(id) === 'existing' ? 'var(--exist)' : 'var(--new)') + '">' + (t === 'closure' ? '⬠' : t === 'dnap' ? 'N' : '▤') + '</span><span class="tx"><b>' + esc(C.encWord(id)) + '</b><small>' + esc(C.encKind(id) + (sum ? ' · ' + sum : '')) + '</small></span><span class="go">›</span></button>';
  }
  function cablesHtml(big, list) {
    var c = ctx(), L = c.B.runs.map(function (R) {
      var pcs = C.piecesOf(R.fid); if (!pcs.length) return ''; var cid = (C.cabOf(pcs[0].key) || {}).name || '', mt = (C.cabOf(pcs[0].key) || {}).meth || ''; /* (item 125) */
      return '<button type="button" class="item' + (cid ? '' : big ? ' todo' : '') + '" data-go="cab:' + esc(R.fid) + '"><span class="ic" style="background:' + (R.ex ? 'var(--exist-bg)' : 'var(--new-bg)') + ';color:' + (R.ex ? 'var(--exist)' : 'var(--new)') + '">' + (R.size || '') + '</span><span class="tx"><b>' + esc((cid || 'TBF') + ' · ' + R.size + 'C ' + (R.ex ? 'existing' : 'new') + (mt ? ' ' + mt : '') + (R.fpt === 6 ? ' · 6 per buffer' : '')) + '</b><small>' + esc(pcs.map(function (p) { return nm(p.from) + ' – ' + nm(p.to); }).join(' · ')) + '</small></span><span class="go">›</span></button>';
    }).filter(Boolean);
    return list ? L : L.join('');
  }

  /* ---------- the questions as cards (Where it starts, Where its fibers go, How many, a name, Tested now?) ---------- */
  function qHtml(k) {
    var a = A(), c = ctx();
    if (k === 'start') { var S = AK.startsOf(B()), allEx = S.length && S.every(function (p) { return p.status !== 'new'; }); return top('Where the work starts', allEx ? 'Nothing new to start from: the work joins these. Pick where it starts; its fibers go to the others.' : 'The new site or small cell this work joins to its homing. The project says which ones are new.') + (S.length ? '' : '<div class="msg info">No site or small cell has a cable yet: add one (Edit › Add › Cable).</div>') + S.map(function (p) { return '<button type="button" class="opt" aria-pressed="' + (a.start === p.id) + '" data-q="start" data-v="' + esc(p.id) + '"><span class="box"></span><span class="tx"><b>' + esc(C.encWord(p.id)) + '</b><small>' + esc(C.encKind(p.id)) + '</small></span></button>'; }).join(''); }
    if (k === 'to') {
      var R = AK.reachOf(B(), a), list = R.list.slice(), none = (R.none || []).slice(); (a.to || []).forEach(function (t) { if (list.indexOf(t) < 0 && none.indexOf(t) < 0) list.push(t); });
      var km = function (d) { return d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km'; };
      return top('Where its fibers go', 'The homings (and dummy NAPs) its cables reach through closures, nearest first. Tick each homing: the app plans a connection to it. A homing no cable reaches yet can be a <b>later</b> connection (a second cable, xx-xx).') + list.map(function (t) {
        var on = (a.to || []).indexOf(t) >= 0, d = R.dist[t];
        return '<button type="button" class="opt" aria-pressed="' + on + '" data-q="to" data-v="' + esc(t) + '"><span class="box"></span><span class="tx"><b>' + esc(C.encWord(t)) + '</b><small>' + esc(C.encKind(t)) + (d != null ? ' · ' + km(d) + ' of cable' : ' · no cable reaches it') + '</small></span></button>';
      }).join('') + (none.length ? '<div class="sec">No cable reaches these yet</div><p class="lead unrlead"><small>Each is in the project, but no cable (a RUN in Route › Cables) is drawn to it, so it cannot be a homing yet. Draw its RUN on the map (its spans and length come with it), or add its cable here; or keep it a later connection.</small></p>' + none.map(function (t) {
        var lt = (a.later || []).indexOf(t) >= 0;
        return '<button type="button" class="opt" aria-pressed="' + lt + '" data-q="later" data-v="' + esc(t) + '"><span class="box"></span><span class="tx"><b>' + esc(C.encWord(t)) + '</b><small>' + (lt ? 'A later connection (second cable, xx-xx)' : 'Add as a later connection') + '</small></span></button>' + (C.ptType(t) === 'site' ? '<div class="btnrow unrrow">' + addCabBtn(t, 'Add its cable to ' + C.encWord(t)) + '</div>' : '');
      }).join('') : '') + '<div class="btnrow"><button type="button" class="btn primary wide" data-q="toDone">Done</button></div>';
    }
    if (k === 'count') { var ns = (c.basePlan.legs || []).map(function (l) { return l.n; }), cur = ns.length && ns.every(function (x) { return x === ns[0]; }) ? ns[0] : 0;
      return top('How many fibers', 'What the app plans for each homing (2 is the usual for a small cell, 6 for a site): its splices at the closures you have not changed. Changed closures keep yours.') + '<div class="chips ddrow" data-dd="How many fibers">' + [2, 4, 6, 12].map(function (n) { return '<button type="button" class="chip" aria-pressed="' + (cur === n) + '" data-q="count" data-v="' + n + '">' + n + '</button>'; }).join('') + '</div>' + (c.basePlan.legs || []).filter(function (l) { return l.routed; }).map(function (l) { return '<div class="msg info"><b>The app → ' + esc(nm(l.b)) + ':</b> ' + l.fibers.map(function (f) { return '<span class="mono">' + esc(f.text) + '</span>'; }).join(' → ') + '</div>'; }).join(''); }
    if (k.indexOf('off:') === 0) { var pole = k.slice(4); return top('Where does the cable go?', 'It leaves the map at pole ' + esc(pole) + '. The site it reaches prints on the drawing.') + '<div class="okgrp"><div class="field"><label for="offIn">Its far end (a site or exchange)</label><input type="text" id="offIn" value="' + esc(a.off[pole] || '') + '"></div><div class="btnrow"><button type="button" class="btn primary wide" data-ok data-q="off" data-v="' + esc(pole) + '">Save</button></div></div>'; }
    if (k === 'tested') { var legs = (c.basePlan.legs || []).filter(function (l) { return l.state !== 'future' && l.routed; });
      return top('Tested end to end now?', 'The other connections stay spliced at the closures: their fibers are kept and drawn FOR FUTURE TESTING.') + '<button type="button" class="opt" data-q="tested" data-v="all"><span class="box"></span><span class="tx"><b>Yes, all</b><small>Every connection tested end to end</small></span></button>' + legs.map(function (l) { return '<button type="button" class="opt" data-q="tested" data-v="' + esc(l.id) + '"><span class="box"></span><span class="tx"><b>Only ' + esc(nm(l.b)) + '</b><small>The others spliced only, tested later</small></span></button>'; }).join(''); }
    return top(k);
  }
  function qAct(q, v) {
    var a = A();
    if (q === 'start') C.change('start changed', function () { a.start = v; a.started = true; a.to = []; a.later = []; a.toDone = false; a.legs = {}; }, { say: 'Starts at ' + nm(v) });
    else if (q === 'to' || q === 'later') C.change('legs changed', function () { var L = q === 'to' ? 'to' : 'later', O = q === 'to' ? 'later' : 'to'; a[L] = (a[L] || []).slice(); a[O] = (a[O] || []).filter(function (t) { return t !== v; }); var i = a[L].indexOf(v); if (i >= 0) a[L].splice(i, 1); else a[L].push(v); a.started = true; a.toDone = (a.to || []).length > 0; });
    else if (q === 'addcab') window.UIenc.cvForm('cab', { to: v, from: fromFor(v), home: v }); /* (stage 35, item 124) */
    else if (q === 'aclo') acloAdd(); /* ((beta 7.59) Automatic closures */
    else if (q === 'cefok') C.change('checked: what the CEF closure did not carry over', function () { a.cefIn = Object.assign({}, a.cefIn); a.cefIn[v] = Object.assign({}, a.cefIn[v], { ok: true }); }, { say: 'Checked: what was not carried over stays kept with the splicing' }); /* (stage 36) */
    else if (q === 'toDone') { C.change('legs answered', function () { a.toDone = true; a.started = true; }); openPanel('home'); }
    else if (q === 'count') { C.change('fibers: ' + v, function () { a.count = +v; a.counts = {}; a.countDone = true; }); }
    else if (q === 'off') { var val = ($('offIn').value || '').trim().toUpperCase(); C.change('far end named', function () { a.off[v] = val; }); openPanel('home'); }
    else if (q === 'tested') { C.change('tested now', function () { a.testedDone = true; (ctx().basePlan.legs || []).forEach(function (l) { if (l.state === 'future') return; var L = a.legs[l.id] = Object.assign({}, a.legs[l.id]); L.state = v === 'all' || v === l.id ? 'tested' : 'spliced'; }); }); openPanel('home'); }
  }

  /* ---------- a leg: its fibers, its state, its test (As-Built) ---------- */
  /* ---------- (demo 2) a connection: traced through its splices; its state is its splices' (set them all here); its test result (As-Built) ---------- */
  function connHtml(id) {
    var cn = ST.connBy[id]; if (!cn) return top('Connection') + '<div class="msg info">This connection is not there any more: a splice on its way was changed.</div>';
    var built = ST.set.stage === 'built', t = cn.test || {}, l = cn.leg || {};
    var h = top(cn.label + ' · ' + nm(cn.start) + ' → ' + nm(cn.end), '<span class="legdot" style="--lc:' + cn.color + '"></span> ' + cn.n + ' fiber' + (cn.n > 1 ? 's' : '') + (l.portsA ? ' · P' + esc(fr(l.portsA)) + ' → P' + esc(fr(l.portsB)) : '') + ' · traced through its splices');
    h += '<div class="sec">Its way, cable by cable</div>' + cn.pieces.map(function (p, i) {
      var cab = C.cabOf(p.k) || {}, at = i ? p.from : null, js = at ? cn.joins.filter(function (j) { return j.at === at; }) : [];
      return (at ? '<button type="button" class="item" data-go="enc:' + esc(at) + '"><span class="ic">' + (p.ex ? '║' : '⬠') + '</span><span class="tx"><b>' + esc(C.encWord(at)) + '</b><small>' + (p.ex ? 'passes through uncut (express)' : js.length + ' splice' + (js.length > 1 ? 's' : '') + ' · ' + esc(js.map(function (j) { return STN8[j.st]; }).filter(function (v, k2, A2) { return A2.indexOf(v) === k2; }).join(', '))) + '</small></span><span class="go">›</span></button>' : '') +
        '<div class="item" style="cursor:default"><span class="ic" style="background:' + (cab.status === 'existing' ? 'var(--exist-bg)' : 'var(--new-bg)') + '">' + (cab.size || '') + '</span><span class="tx"><b class="mono">' + esc(fr(p.list, 'F')) + '</b><small>' + esc((cab.name || 'TBF') + ' · ' + nm(p.from) + ' – ' + nm(p.to)) + '</small></span></div>';
    }).join('');
    h += '<div class="sec">State <small>sets all its ' + cn.joins.length + ' splice' + (cn.joins.length === 1 ? '' : 's') + '</small></div><div class="chips ddrow" data-dd="State">' + [['tested', 'Tested end to end'], ['spliced', 'Spliced, test later'], ['planned', 'Planned (not built yet)'], ['future', 'For the future']].map(function (x) { return '<button type="button" class="chip t-' + x[0] + '" aria-pressed="' + (cn.st === x[0]) + '" data-leg="state" data-id="' + esc(id) + '" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>';
    if (!built) h += '<p class="lead">The As-Plan prints no testing words. Switch to <b>As-Built</b> (top) for the test results.</p>';
    if (window.UItest) h += window.UItest.line(cn); /* ((beta 7.86) its loss budget) */
    if (cn.st === 'tested') h += readHtml(cn, id, built);
    if (built && cn.st === 'spliced') h += '<div class="msg info">Drawn <b>SPLICED ONLY · FOR FUTURE TESTING</b>: dashed fiber labels, hollow splice dots.</div>';
    if (cn.st === 'future') h += '<div class="msg info">Kept for the future: its splices are drawn (future look), it is not a row of CONNECTIONS yet.</div>';
    return h;
  }
  /* (demo 7, item 47: "Tested asks for the OTDR reading (distance) and the OPM reading (loss), per fiber, or one entry for the selection with
     per-fiber overrides") the readings: one entry for all its fibers, a row per fiber to differ. Kept per port (A.read['site|port']: { otdr,
     opm, date }), the FTP's key; optional */
  function rdKeys(cn) { var l = cn.leg || {}, fs = cn.pieces[0].list, a = l.portsA && l.portsA.length === fs.length, b = l.portsB && l.portsB.length === fs.length;
    return fs.map(function (f, i) { return { f: f, port: a ? l.portsA[i] : b ? l.portsB[i] : null, key: a ? cn.start + '|' + l.portsA[i] : b ? cn.end + '|' + l.portsB[i] : cn.key + '|F' + f, far: a && b ? cn.end + '|' + l.portsB[i] : '' }; }); } /* ((beta 7.86) far: the port at its other end: a reading is on both) */
  var LT = window.GeLinkTest;
  var splitR = function (v) { var m = /^\s*(-?[0-9.]+)\s*([a-zA-Z]*)/.exec(String(v || '')); return m ? { v: m[1], u: m[2] } : { v: '', u: '' }; };
  function readOf(cn) { var R = ST.A.read || {}; return rdKeys(cn).map(function (k) { return Object.assign({ f: k.f, port: k.port, key: k.key }, (LT ? LT.at(R, k.key, k.far) : R[k.key]) || {}); }); }
  function readTxt(r) { return [r.otdr ? 'OTDR ' + r.otdr : '', r.opm ? 'OPM ' + r.opm : ''].filter(Boolean).join(' · '); }
  function readHtml(cn, id, built) {
    var rs = readOf(cn), t = cn.test || {}, same = function (k) { var v = rs.map(function (r) { return r[k] || ''; }); return v.every(function (x) { return x === v[0]; }) ? v[0] : ''; }, o0 = splitR(same('otdr')), p0 = splitR(same('opm'));
    var unit = function (idn, list, cur) { return '<select id="' + idn + '" aria-label="Unit">' + list.map(function (u) { return '<option' + (u === cur ? ' selected' : '') + '>' + u + '</option>'; }).join('') + '</select>'; };
    var h = '<div class="sec">Readings' + C.info('Optional. The OTDR reading (distance, m or km) and the OPM reading (loss, dB or dBm), for all its fibers at once; a row per fiber to differ. They print in the FTP (fiber termination plan) and on the As-Built.', 'About the readings') + '</div>' +
      (built ? '' : '<p class="lead"><small>They print on the As-Built and in the FTP.</small></p>') +
      '<div class="field"><label for="tDate">Tested on</label><input type="date" id="tDate" value="' + esc(same('date') || t.date || '') + '"></div>' +
      '<div class="field rdrow"><label for="tOtdr">OTDR (distance)</label><input type="number" step="0.001" min="0" id="tOtdr" inputmode="decimal" value="' + esc(o0.v) + '" placeholder="e.g. 1.25">' + unit('tOtdrU', ['km', 'm'], o0.u || 'km') + '</div>' +
      '<div class="field rdrow"><label for="tOpm">OPM (loss)</label><input type="number" step="0.01" id="tOpm" inputmode="decimal" value="' + esc(p0.v || (t.loss != null ? t.loss : '')) + '" placeholder="e.g. 0.42">' + unit('tOpmU', ['dB', 'dBm'], p0.u || 'dB') + '</div>';
    var rows = rs.map(function (r, i) { var a = splitR(r.otdr), b = splitR(r.opm); return '<div class="rdf"><b class="mono">' + (r.port != null ? 'P' + r.port + ' · ' : '') + 'F' + r.f + '</b><input type="number" step="0.001" min="0" data-rd="o" data-i="' + i + '" aria-label="OTDR of F' + r.f + '" placeholder="as all" value="' + esc(a.v !== o0.v ? a.v : '') + '"><input type="number" step="0.01" data-rd="p" data-i="' + i + '" aria-label="OPM of F' + r.f + '" placeholder="as all" value="' + esc(b.v !== p0.v ? b.v : '') + '"></div>'; }).join('');
    h += C.fold('c.rdf', 'Per fiber', rs.length + ' fiber' + (rs.length > 1 ? 's' : '') + (rs.some(function (r) { return r.otdr || r.opm; }) ? ' · ' + rs.filter(function (r) { return r.otdr || r.opm; }).length + ' with readings' : ''), '<div class="rdf hd"><span>Fiber</span><span>OTDR</span><span>OPM</span></div>' + rows, false, { side: C.info('Leave a box empty: that fiber takes the reading above.', 'About per fiber') });
    h += '<div class="btnrow"><button type="button" class="btn" data-leg="today" data-id="' + esc(id) + '">Tested today</button><button type="button" class="btn primary" data-leg="test" data-id="' + esc(id) + '">Save the readings</button></div>';
    return h;
  }
  function saveRead(cn) {
    var d = $('tDate').value, ov = $('tOtdr').value, ou = $('tOtdrU').value, pv = $('tOpm').value, pu = $('tOpmU').value, ks = rdKeys(cn), per = {};
    document.querySelectorAll('#pbody [data-rd]').forEach(function (e) { if (e.value !== '') (per[e.getAttribute('data-i')] = per[e.getAttribute('data-i')] || {})[e.getAttribute('data-rd')] = e.value; });
    var n = ks.filter(function (k, i) { var p = per[i] || {}; return (p.o != null ? p.o : ov) !== '' || (p.p != null ? p.p : pv) !== '' || d; }).length;
    C.change('readings', function () {
      ST.A.read = Object.assign({}, ST.A.read);
      ks.forEach(function (k, i) { var p = per[i] || {}, o = p.o != null ? p.o : ov, q = p.p != null ? p.p : pv, r = { date: d || '', otdr: o !== '' ? o + ' ' + ou : '', opm: q !== '' ? q + ' ' + pu : '' };
        if (LT) { var was = LT.at(ST.A.read, k.key, k.far) || {}, put = function (at, t) { ST.A.read = LT.put(ST.A.read, at, t); }; if ((was.otdr || '') === r.otdr && (was.opm || '') === r.opm && (was.date || '') === r.date) return; put(was.fo ? k.far : k.key, { o: r.otdr, date: r.date }); put(was.fp ? k.far : k.key, { p: r.opm, date: r.date }); return; } /* ((beta 7.86) what was typed at the port at the other end is changed there) */
        if (r.otdr || r.opm || r.date) ST.A.read[k.key] = r; else delete ST.A.read[k.key]; });
      ST.A.ctest = Object.assign({}, ST.A.ctest); ST.A.ctest[cn.key] = { date: d, loss: pv === '' || pu !== 'dB' ? null : +pv, otdr: ov !== '' ? ov + ' ' + ou : false, opm: pv !== '' ? pv + ' ' + pu : '' };
    }, { say: n ? 'Readings saved for ' + n + ' fiber' + (n > 1 ? 's' : '') + ': in the FTP and on the As-Built' : 'Readings cleared', only: true });
  }
  /** the state of all a connection's splices (each closure on its way then the user's) */
  function connState(cn, st) { var byAt = {}; cn.joins.forEach(function (j) { (byAt[j.at] = byAt[j.at] || []).push(j); });
    Object.keys(byAt).forEach(function (at) { var s2 = window.UIjoinCore.touch(ST.A, Jn(), at); s2.joins.forEach(function (q) { if (byAt[at].some(function (j) { return q.a.k === j.a.k && q.a.f === j.a.f && q.b.k === j.b.k && q.b.f === j.b.f; })) { q.st = st; q.auto = false; } }); }); }
  function legAct(a, id, v) {
    var cn = ST.connBy[id]; if (!cn) return;
    if (a === 'state') { C.change(cn.label + ' ' + v, function () { connState(cn, v); }, { say: cn.label + ': ' + STN8[v].toLowerCase() + ' (its ' + cn.joins.length + ' splices)' + (v === 'tested' ? '. Its readings (optional): below' : ''), only: true });
      if (v === 'tested') setTimeout(function () { var e = $('tOtdr'); if (e) { e.scrollIntoView({ block: 'center' }); e.focus(); } }, 60); }
    else if (a === 'today') { $('tDate').value = new Date().toISOString().slice(0, 10); }
    else if (a === 'test') saveRead(cn);
  }

  /* ---------- (stage 33, item 101, as the owner approved in the demo) an element's page: its header kept on top (its name, New or Existing,
     its sub line; the map, the Drawing, its photos and ⋯: Edit all details…, Rename ID, Show tips, Remove), its details in one card (one
     line once all are set; what still needs a value in orange, "n to do" opening it), then the work: a closure's ports and its splicing, an
     ODF's or a dummy NAP's ports (a key as a brush), terminations and connections (a tap lights a connection's path). The explanations and
     (i)s only with ⋯ › Show tips, remembered in this browser. The owner: "do not remove these as this will help the user visualize main
     fiber and its branch cables also on the ODF": a closure's ports, its splice diagram and the terminations' diagram stay as they were ---------- */
  var TIPK = 'gesaa-splice-tips';
  function tipsOn() { if (ST.tips == null) { try { ST.tips = localStorage.getItem(TIPK) === '1'; } catch (e) { ST.tips = false; } } return !!ST.tips; }
  function setTips(on) { ST.tips = !!on; try { localStorage.setItem(TIPK, on ? '1' : '0'); } catch (e) { /* kept for this visit */ } }
  var SV = function (d) { return '<svg class="i" viewBox="0 0 20 20" aria-hidden="true">' + d + '</svg>'; };
  var ICO = { pin: SV('<path d="M10 17.5s5.5-5.1 5.5-9.2A5.5 5.5 0 0 0 4.5 8.3c0 4.1 5.5 9.2 5.5 9.2z"/><circle cx="10" cy="8.3" r="2"/>'), draw: SV('<rect x="3" y="3.5" width="14" height="13" rx="1.5"/><path d="M6 13.5l3-4 2.5 3 1.8-2 1.7 3"/>'),
    cam: SV('<path d="M3 6.5h3.2L7.7 4.5h4.6l1.5 2H17v9.5H3z"/><circle cx="10" cy="11" r="2.9"/>'), more: SV('<circle cx="4.5" cy="10" r="1.5" class="f"/><circle cx="10" cy="10" r="1.5" class="f"/><circle cx="15.5" cy="10" r="1.5" class="f"/>') };
  /* (stage 37, item 141, the owner: a closure deleted on the plan "is gone"; "two RUNs just meeting give a plain cables meet here, no closure
     note the user can act on") its page: the cables that meet, why no fiber goes on, what to do (on the plan, or a closure put here) */
  function meetHtml(id) {
    if (C.ptType(id) !== 'meet') return top('Not on the plan now', 'The plan has changed: this point is not on it any more.');
    var fids = []; B().pieces.forEach(function (p) { if ((p.from === id || p.to === id) && fids.indexOf(p.fid) < 0) fids.push(p.fid); });
    /* (a survey's closure left out here, item 66: Bring back is its way back) */
    var rec = id, ro = !!ST.viewOnly, hid = !!(ST.A.hide || {})[id], h = top(C.encWord(id), hid ? 'Its closure left out here' : 'No closure on the plan here');
    h += hid ? '<div class="msg info">The plan\'s closure on this pole is left out of the splicing details (on this page only; its survey record is unchanged). <b>No fiber goes from one to the other:</b> a connection stops here, and the drawings show a grey note in place of a closure.</div>'
      : '<div class="msg info">The cables below meet at this pole, but the plan has no closure here (deleted on the plan, or not put yet). <b>No fiber goes from one to the other:</b> a connection stops here, and the drawings show a grey note in place of a closure.</div>';
    h += '<div class="sec">Cables here <small>' + fids.length + '</small></div>' + fids.map(function (f) { var pc = C.piecesOf(f).filter(function (p) { return p.from === id || p.to === id; })[0], c = pc ? C.cabOf(pc.key) : null, far = pc ? (pc.from === id ? pc.to : pc.from) : '';
      return '<button type="button" class="item" data-go="cab:' + esc(f) + '"><span class="tx"><b>' + esc((c && c.name ? c.name : 'TBF') + (c ? ' · ' + C.cabSz(c) : '')) + '</b><small>' + esc('to ' + nm(far)) + '</small></span><span class="go">›</span></button>'; }).join('');
    /* (stage 38, item 147, the owner: "offer that this cables are connected without a closure or dummy NAP if the FOC type and Size match ...
       else offer closure only") the app's rule (P.meet): the same cable (type and size, AE or UG alike) ending here from both sides: Connected
       (one cable, no closure), a closure or a dummy NAP; cables that differ: a closure only. Each made on the plan (the page follows), Undo */
    var M = !hid && C.canHost('planEdit') && C.appRec(rec) ? ((ST.P || {}).meet || {})[id] : null;
    if (M) {
      /* (stage 39, item 152, the owner: "AE to UG same cable must be allow to be connected only without a closure") the same cable going from AE to
         UG (M.riser): Connected first and lit (one cable, no closure: it goes on underground), a closure still offered, no dummy NAP (an aerial box) */
      h += '<div class="sec">What to do <small>on the plan</small></div><p class="lead"><small>' + (M.riser ? 'The cables here are the <b>same cable</b> going from aerial to underground (AE to UG, the same kind and size): connect them (one cable, no closure: it goes on underground), or put a closure here if you want one.'
        : M.join ? 'The cables here are the <b>same cable</b> (type and size): treat them as one cable with no closure, or put a closure' + (M.dn ? ' or a dummy NAP' : '') + ' here.'
        : M.same ? 'The cables here are the same cable, but more than two meet: a closure' + (M.dn ? ' or a dummy NAP' : '') + ' joins them.' : 'The cables here <b>differ</b> (type or size): a closure joins them.') + ' It is made on the plan (the map, the Drawing and the BOQ follow); Undo takes it back.</small></p>';
      if (!ro) h += '<div class="meetch">' + (M.join ? '<button type="button" class="btn sm primary" data-xf="meetjoin" data-v="' + esc(id) + '" title="' + (M.riser ? 'One cable on the plan, no closure: the AE part goes on as the UG part (each keeps its own type and length); its fibers run straight through' : 'The two RUNs made one RUN on the plan (no closure); their fibers run straight through') + '"><b>Connected</b><small>' + (M.riser ? 'one cable, no closure: it goes on underground' : 'one cable, no closure') + '</small></button>' : '') +
        '<button type="button" class="btn sm' + (M.join ? '' : ' primary') + '" data-xf="meetpclo" data-v="' + esc(id) + '" title="A closure on this pole on the plan (new; its ID and size in the pole\'s record)"><b>Closure</b><small>on the plan</small></button>' +
        (M.dn ? '<button type="button" class="btn sm" data-xf="meetpdn" data-v="' + esc(id) + '" title="A dummy NAP on this pole on the plan (new; its ID and size in the pole\'s record)"><b>Dummy NAP</b><small>on the plan</small></button>' : '') + '</div>';
    }
    h += '<div class="sec">' + (M ? 'Or' : 'What to do') + '</div><p class="lead"><small>' + (hid ? 'Bring back puts its closure back (as it was, its splices too).' : (M ? '' : 'On the plan: put a closure on this pole, or draw the cables as one; the splicing follows the plan when it opens again. ') + (ro ? '' : (M ? 'Put a closure here on this page only (kept with the splicing, listed as not on the As-Plan).' : 'Or put a closure here on this page only (kept with the splicing, listed as not on the As-Plan).'))) + '</small></p>';
    var b = ''; if (C.canHost('showOnMap') && C.appRec(rec)) b += '<button type="button" class="btn sm ghost" data-map="' + esc(rec) + '" title="Show it on the map (the page closes, your work is kept)">Show on the map</button>';
    if (!ro && hid) b += '<button type="button" class="btn sm primary" data-cv="unhide" data-v="' + esc(id) + '" title="Its closure back in the splicing details">Bring back</button>';
    else if (!ro) b += '<button type="button" class="btn sm' + (M ? ' ghost' : ' primary') + '" data-xf="meetclo" data-v="' + esc(id) + '" title="A closure on this pole, on this page only">Put a closure here' + (M ? ' (this page only)' : '') + '</button>';
    if (b) h += '<div class="btnrow">' + b + '</div>';
    if (!ro && !hid) h += '<div class="btnrow delrow"><button type="button" class="btn sm bad-o" data-xf="del" data-v="' + esc(id) + '" title="It comes from the plan: delete it there">Delete</button></div>';
    return h;
  }
  function elPage(at, h) {
    var m = /^<div class="ptop"><button[^>]*>[^<]*<\/button><h3>([\s\S]*?)<\/h3><\/div>(?:<p class="lead">([\s\S]*?)<\/p>)?/.exec(h); if (!m) return h;
    var id = at.slice(4), phk = window.UIph ? window.UIph.keyOfAt(at) : '', phn = phk ? window.UIph.list(phk).length : 0;
    return elHead(at, m[1], m[2] || '', phk, phn) + cefLink(id) + (phk && (phn || ST.phOpen === at) ? PH(at) : '') + detCard(id, fieldsOf(id)) + h.slice(m[0].length);
  }
  /* (beta 7.69, navigation 3) a site's ODF: the CEF plan it comes from, opened from here (its back comes to this ODF) */
  function cefLink(id) {
    var q = (ST.cefPins || {})[id]; if (!q || C.ptType(id) !== 'site' || !C.HOST || typeof C.HOST.toCef !== 'function') return '';
    return '<div class="btnrow ceflink"><button type="button" class="btn sm" data-cefgo="' + esc(id) + '" title="' + (q.made ? 'Its CEF plan: how the cable enters the site' : 'No CEF plan yet: make it') + ' (your work here is kept, back comes to this ODF)">' + (q.made ? 'Open its CEF plan ›' : 'Add its CEF plan ›') + '</button></div>';
  }
  function elHead(at, title, sub, phk, phn) {
    var id = at.slice(4), ex = C.ptSt(id) === 'existing', f = window.UIenc.recField(id), t0 = C.ptType(id), rec = t0 === 'closure' || t0 === 'dnap' ? C.showRec(id) || (f && f.rec) : (f && f.rec) || C.showRec(id), ro = !!ST.viewOnly /* ((stage 40, item 156) a closure or dummy NAP: its pin, else its own record; an ODF: its record) */, byp = window.UIbyp && window.UIbyp.isByp(id);
    var b = '';
    if (rec && C.canHost('showOnMap') && C.planRec(rec)) b += '<button type="button" class="ib" data-map="' + esc(rec) + '" title="Show it on the map (the page closes, your work is kept)" aria-label="Show it on the map">' + ICO.pin + '</button>';
    if (rec && C.canHost('showOnDrawing') && C.planRec(rec)) b += '<button type="button" class="ib" data-drw="' + esc(rec) + '" title="Show it on the Drawing (the page closes, your work is kept)" aria-label="Show it on the Drawing">' + ICO.draw + '</button>';
    if (phk) b += '<button type="button" class="ib cam" data-el="cam" aria-expanded="' + !!(phn || ST.phOpen === at) + '" title="Its photos' + (phn ? ': ' + phn : '') + '" aria-label="Its photos: ' + phn + '">' + ICO.cam + (phn ? '<span class="n">' + phn + '</span>' : '') + '</button>';
    var del = (window.UIenc.delRow(id).match(/<button[\s\S]*<\/button>/) || [''])[0].replace('class="btn sm bad-o"', 'class="mi danger"');
    var menu = (ro ? '' : '<button type="button" class="mi" data-ed="det" data-v="' + esc(id) + '">Edit all details…</button>') + (byp && !ro ? '<button type="button" class="mi" data-by="fedit" data-v="' + esc(id) + '">Edit FDUs…</button>' : '') + (f && !ro ? '<button type="button" class="mi" data-ren="ask">Rename ID</button>' : '') +
      '<button type="button" class="mi" data-el="tips" aria-pressed="' + tipsOn() + '">' + (tipsOn() ? 'Hide tips' : 'Show tips') + '</button>' + (byp && !ro && (((ST.A.byp || {})[id] != null) || (B().ptBy[id] || {}).bypass) ? '<button type="button" class="mi" data-by="off" data-v="' + esc(id) + '">Not a bypass: both cables end here</button>' : '') + del;
    b += '<span class="ibw"><button type="button" class="ib" id="elMore" data-pop="1" data-menu="1" aria-haspopup="true" aria-expanded="false" title="More" aria-label="More">' + ICO.more + '</button><span class="poptx menu elmenu" hidden data-w="250"><span class="menu2 col">' + menu + '</span></span></span>';
    return '<div class="ehd"><button type="button" class="bk" data-p="home" title="Back to the splicing" aria-label="Back to the splicing">‹</button><div class="et"><h3><span class="tt">' + title + '</span><span class="rch ' + (ex ? 'ex' : 'nw') + '">' + (ex ? 'Existing' : 'New') + '</span></h3>' + (sub ? '<p class="es">' + sub + '</p>' : '') + '</div><div class="eb">' + b + '</div></div>';
  }
  /* the card: a field each ({ l, v, ctl, need, x, ro }); folded to one line (its values, "n to do") once nothing is needed, opened by a tap */
  function detCard(id, F, o) {
    if (!F.length) return ''; var need = F.filter(function (f) { return f.need; }).length, D = ST.detOpen || {}, open = ST.renAsk === id || (D[id] != null ? !!D[id] : need > 0 || !!(o && o.open));
    var sum = F.filter(function (f) { return f.v; }).map(function (f) { return String(f.v); }).join(' · ');
    var rows = F.map(function (f) { return '<div class="fd' + (f.need ? ' need' : '') + (f.ro ? ' ro' : '') + '"><span class="fl">' + esc(f.l) + (f.need ? ' · <span class="hint">' + esc(f.need) + '</span>' : f.h ? ' <small>' + esc(f.h) + '</small>' : '') + '</span><span class="fc">' + f.ctl + '</span>' + (f.x ? '<div class="fx">' + f.x + '</div>' : '') + '</div>'; }).join('');
    return '<section class="dcard' + (open ? ' open' : '') + (need ? ' needs' : '') + '" id="detCard"><button type="button" class="dsum" data-el="det" data-v="' + esc(id) + '" aria-expanded="' + open + '" aria-controls="detGrid"><b>Details</b><span class="st">' + esc(sum) + '</span>' + (need ? '<span class="nd">' + need + ' to do</span>' : '') + C.CHEV + '</button><div class="dgrid" id="detGrid"' + (open ? '' : ' hidden') + '>' + rows + '</div></section>';
  }
  var pressed = function (html) { var m2 = /aria-pressed="true"[^>]*>([^<]*)</.exec(html || ''); return m2 ? m2[1].trim() : ''; };
  var bare = function (html) { return String(html || '').replace(/<span class="lbl">[^<]*<\/span>/, ''); };
  /* (stage 34, item 108, the owner: "i prefer the GUI of photo2") its ID: a full-width box to type in (Enter or leaving it writes its record), the
     part the record does not hold (an FDU ID's front) shown in the box before it */
  function idFld(id, f) {
    var ro = !!ST.viewOnly;
    return { l: capF(f.what), v: f.pre + f.val, ctl: '<span class="fbox">' + (f.pre ? '<span class="pre mono">' + esc(f.pre) + '</span>' : '') + '<input type="text" id="renIn" class="mono" value="' + esc(f.val) + '" data-v0="' + esc(f.val) + '" aria-label="' + esc(capF(f.what)) + '" autocomplete="off" spellcheck="false"' + (ro ? ' readonly' : ' title="Type its ID: writes its record (' + esc(f.field) + ')"') + '></span>' };
  }
  var capF = function (t) { t = String(t || ''); return t.charAt(0).toUpperCase() + t.slice(1); }; /* (its first letter only: Closure ID, FDU ID) */
  function fieldsOf(id) {
    var EN = window.UIenc, F = [], f = EN.recField(id), t = C.ptType(id), byp = window.UIbyp && window.UIbyp.isByp(id), a = A();
    if (f) F.push(idFld(id, f));
    var sr = EN.stRow(id); if (sr) F.push({ l: 'Record', v: pressed(sr), ctl: bare(sr) });
    var ty = EN.typeHtml(id); if (ty) F.push({ l: 'Type', v: pressed(ty), ctl: bare(ty) });
    if (byp) return F.concat(window.UIbyp.flds(id));
    if (t === 'closure') {
      F.push(EN.sizeFld(id));
      var S = Jn().C(id), mn = S && S.ends.length > 1 && SPL() ? SPL().mainHtml(id, S, true) : null; if (mn) F.push(mn);
      return F.concat(EN.ctbfFlds(id));
    }
    var fx = (ctx().plan.fdus || []).filter(function (x) { return x.id === id; })[0], p = B().ptBy[id], ex = C.ptSt(id) === 'existing';
    if (t === 'dnap') { F = F.concat(EN.dnapFlds(id)); var S2 = Jn().C(id), mn2 = S2 && S2.ends.length > 1 && SPL() ? SPL().mainHtml(id, S2, true) : null; if (mn2) F.push(mn2); return F; }
    /* an ODF: its size (a new one's to choose), its ports shared, its live ports now (an existing one's: on the grid, or a choice) */
    if (fx && p) {
      var cur = (p.ports || +a.size[id] || 0);
      if (!ex) F.push({ l: 'Size', v: cur ? cur + ' ports' : 'size not given', need: cur ? '' : 'choose its size', h: cur ? '' : '', ctl: '<div class="chips ddrow" data-dd="ODF size" data-ph="Choose its size…">' + AK.ODF_SIZES.map(function (n) { return '<button type="button" class="chip sm" aria-pressed="' + (cur === n) + '" data-fdu="size" data-id="' + esc(id) + '" data-v="' + n + '">' + n + ' ports</button>'; }).join('') + '</div>' });
      else F.push({ l: 'Size', v: (fx.cap || cur) + ' ports', ro: 1, ctl: '<span class="fro">' + (fx.cap || cur) + ' ports · from its record</span>' });
      if (p.odfAt) F.push({ l: 'CEF plan', v: p.odfAt, ro: 1, ctl: '<span class="fro">' + esc(p.odfAt) + ' · its ODF in the site\'s CEF plan: a size or an FDU ID set here is written there</span>' }); /* (stage 36, item 130) */
      if (fx.split !== undefined && fx.windows && fx.windows.length > 1 && !ex) F.push({ l: 'Ports shared', v: a.split[id] === 'half' ? 'half and half' : a.split[id] === 'need' ? 'only what each uses' : '', ctl: '<div class="chips ddrow" data-dd="Ports shared" data-ph="Between its ' + fx.windows.length + ' cables…"><button type="button" class="chip sm" aria-pressed="' + (a.split[id] === 'half') + '" data-fdu="split" data-id="' + esc(id) + '" data-v="half">Half and half</button><button type="button" class="chip sm" aria-pressed="' + (a.split[id] === 'need') + '" data-fdu="split" data-id="' + esc(id) + '" data-v="need">Only what each connection uses</button></div>' });
      if (ex || ctx().qs.some(function (q) { return q.key === 'live:' + id; })) {
        var v = a.live[id], others = ctx().qs.filter(function (q) { return q.key.indexOf('live:') === 0 && q.id !== id && a.live[q.id] != null && a.live[q.id] !== '?'; }), lst = typeof v === 'string' && /^\d/.test(v);
        var vt = v == null ? 'not answered' : v === '?' ? 'TBC' : v === '' ? 'none' : v === 'TBF' ? 'TBF (Active)' : /^TBF:/.test(v) ? 'TBF (' + v.split(':')[1] + ' spare)' : 'P' + v;
        F.push({ l: 'Live ports now', v: 'live ' + vt, need: v == null ? 'tap the ports in use now on the grid, or choose' : v === '?' ? 'check on site' : '',
          ctl: '<div class="chips ddrow" data-dd="Live ports now" data-ph="Tap them on the grid below…"><button type="button" class="chip sm" data-fdu="grid" data-id="' + esc(id) + '" aria-pressed="' + lst + '"' + (lst ? ' data-ddtx="P' + esc(v) + ' (on the grid)"' : '') + '>Tapped on the grid</button>' + others.map(function (q) { return '<button type="button" class="chip sm" data-fdu="same" data-id="' + esc(id) + '" data-v="' + esc(q.id) + '">Same as ' + esc(nm(q.id)) + '</button>'; }).join('') +
            '<button type="button" class="chip sm" aria-pressed="' + (v === '') + '" data-fdu="none" data-id="' + esc(id) + '">None are live</button><button type="button" class="chip sm" aria-pressed="' + (v === '?') + '" data-fdu="tbc" data-id="' + esc(id) + '">Not sure yet (TBC)</button>' +
            '<button type="button" class="chip sm" aria-pressed="' + (v === 'TBF') + '" data-fdu="tbf" data-id="' + esc(id) + '">TBF (Active)</button><button type="button" class="chip sm" aria-pressed="' + /^TBF:/.test(v || '') + '" data-fdu="tbfn" data-id="' + esc(id) + '">TBF (spare to use…)</button>' +
            (/^TBF:/.test(v || '') || ST.tbfAsk === id ? '<span class="nother"><input type="number" id="tbfN" min="1" max="288" value="' + (String(v || '').split(':')[1] || 2) + '" aria-label="Spare ports to be used"><button type="button" class="btn sm" data-fdu="tbfset" data-ok title="OK (Enter)">OK</button></span>' : '') + '</div>',
          x: '<small class="tipx">' + (v === '?' ? 'Not sure yet: prints TO BE CONFIRMED.' : /^TBF/.test(v || '') ? 'TBF: prints TBF on the sheets; it is information, nothing waits for it.' : 'Tap the ports in use now (Live, on the grid); this work\'s legs take the vacant ports.') + '</small>' });
      }
    }
    return F;
  }
  /* its ports' brush: Live, Reserve, Broken or Vacant, then a tap on a port (or a row) marks it */
  var BR = [['live', 'Live'], ['reserve', 'Reserve'], ['broken', 'Broken'], ['vacant', 'Vacant']];
  function brushOf(id, live) { var b = (ST.brush || {})[id]; return b && (b !== 'live' || live) ? b : live ? 'live' : 'reserve'; }
  /* the connections at it: a tap lights its path on the drawing (again: unlit); › opens it */
  function connList(id, here) {
    return '<div class="wh">Connections <span class="m">' + here.length + '</span></div><div class="cnl">' + here.map(function (cn) { var l = cn.leg || {}, a1 = cn.start === id, mine = a1 ? l.portsA : l.portsB, theirs = a1 ? l.portsB : l.portsA, far = a1 ? cn.end : cn.start, n = (cn.pieces[a1 ? 0 : cn.pieces.length - 1] || { list: [] }).list.length;
      var w = (mine && mine.length ? 'P' + fr(mine) : 'F' + fr((cn.pieces[a1 ? 0 : cn.pieces.length - 1] || { list: [] }).list)) + ' → ' + short(far) + (theirs && theirs.length ? ' P' + fr(theirs) : ''), on = ST.focusConn === cn.id;
      return '<div class="cnr"><button type="button" class="cnb" data-el="lite" data-v="' + esc(cn.id) + '" aria-pressed="' + on + '" style="--lc:' + cn.color + '" title="' + esc(cn.label + ': ' + routeTxt(cn) + (on ? ' (lit: tap to unlight)' : ' (tap: light its path)')) + '"><span class="k">' + cn.no + '</span><span class="a">' + esc(w) + '</span><small>' + esc((cn.via.length ? 'via ' + cn.via.map(short).join(', ') + ' · ' : '') + n + 'F · ' + STN8[cn.st].toLowerCase()) + '</small></button><button type="button" class="ib" data-go="con:' + esc(cn.id) + '" title="Open ' + esc(cn.label) + '" aria-label="Open ' + esc(cn.label) + '">›</button></div>'; }).join('') + '</div>';
  }
  /* (stage 36, item 131) what a site's CEF closure could not carry over (pipe: cefChecks): said on its ODF's or closure's page, kept until Checked */
  function cefMsg(q) { return '<div class="msg bad unr cefchk"><b>' + esc(q.title) + '</b><span>' + esc(q.text) + '</span>' + (ST.viewOnly ? '' : '<button type="button" class="btn sm" data-q="cefok" data-v="' + esc(q.ug) + '">Checked</button>') + '</div>'; }
  function cefMsgs(id) { return Jn().conf.filter(function (q) { return q.kind === 'cef' && q.at === id; }).map(cefMsg).join(''); }
  function fduHtml(id) {
    var c = ctx(), f = (c.plan.fdus || []).filter(function (x) { return x.id === id; })[0], p = B().ptBy[id], ex = C.ptSt(id) === 'existing', a = A();
    var dnN = C.ptType(id) === 'dnap' ? window.UIenc.pigN(id) : -1;
    var h = top(C.encWord(id), esc(C.encKind(id)) + (dnN > 0 ? ' · ODF ports P1-' + dnN + ' of 24' : dnN < 0 && f ? ' · ' + f.cap + ' ports' : '')) + (window.UIbyp ? window.UIbyp.offerHtml(id) : '') + cefMsgs(id);
    /* (demo 3) a dummy NAP: its face (the pair port, the 2 extra ports) and its splicing, as a closure's (its size and pigtails: its details) */
    if (C.ptType(id) === 'dnap') { Jn().conf.filter(function (q) { return q.at === id && q.kind !== 'port' && q.kind !== 'cef'; }).forEach(function (q) { h += '<div class="msg bad">' + esc(q.title ? q.text : SPL().confText(q)) + '</div>'; }); h += window.UIenc.dnapHtml(id) + SPL().body(id); }
    else if (f && window.UIterm) h += window.UIterm.entryHtml(id); /* (beta 8.2, the owner: "i want to include ODF") its cable entry, as a closure's */
    var here = Jn().conns.filter(function (cn) { return cn.start === id || cn.end === id; });
    var asksLive = f && (ex || c.qs.some(function (q) { return q.key === 'live:' + id; }));
    /* (demo 7, item 48) a dummy NAP's ports here are its ODF ports (pigtails) only; none: no ports */
    var pgv = dnN >= 0 ? window.UIenc.pigOf(id) : null, fcap = !f ? 0 : dnN < 0 || pgv != null || dnN > 0 ? window.UIenc.portsN(f) : 0; /* (Beta 7.33: its pigtails, as drawn) */
    if (f && fcap && !(window.UIterm && window.UIterm.joining(id))) { /* ((beta 8.2) two cables open to be spliced to each other: their fibers, not the ports) */
      var v = asksLive ? liveOf(id) : '', on = v === '?' || !v || !/^\d/.test(v) ? [] : SP.parseRanges(v), legP = {}, fpt = 12, T = window.UIterm, ps = T ? T.pstOf(id) : {}, br = brushOf(id, asksLive), cw = [];
      f.legs.forEach(function (l) { var L = ST.connBy[l.leg]; if (L) { l.ports.forEach(function (pp) { legP[pp] = L; }); if (cw.indexOf(L) < 0) cw.push(L); } });
      /* (stage 33, item 101) the key as a brush: pick Live, Reserve, Broken or Vacant, then tap ports (a row's button: its 12); this work's
         legs in their connection's colour. (item 105) under it, the reserve and broken ports' details */
      var OV = window.UIodf, dest = {}, cnt = { live: 0, reserve: 0, broken: 0, vacant: 0, work: 0 }, pm = pmsOf(id); (ctx().plan.portDest || (ctx().plan.portDest = SP.portDest ? SP.portDest(ctx().plan) : [])).forEach(function (d) { dest[d.at] = d; });
      /* (demo 6, item 27) where each port goes, as its title: P5 → HILLTOP EXCH. P3; (item 105) a reserve or broken port's details. (beta 8.2) the rows: odfview.js grid, the same on an ODN */
      var FX = {}; if (T && window.UIfib && window.UIfib.host) T.curMap(id).forEach(function (e) { var m = window.UIfib.host.mark(e.k, e.f); if (m && m.own && m.st === 'broken') FX[e.p] = 'F' + e.f + ' on it: ' + m.say; }); /* (beta 8.3) the ports whose fiber is tagged broken */
      var G = OV.grid({ id: id, n: fcap, cls: pm && pm.on ? ' pmon' : '', color: FRGB, row: function (p0, p1) { return 'data-fdu="row" data-id="' + esc(id) + '" data-v="' + p0 + '-' + p1 + '" title="' + FNAME(Math.ceil(p0 / fpt)) + ' buffer: ports ' + p0 + '-' + p1 + ' (all of them: ' + br + ')"'; }, port: function (q) {
        var L = legP[q], dq = dest[id + '|' + q], st = L ? 'work' : ps[q] === 'broken' ? 'broken' : ps[q] === 'reserve' ? 'reserve' : on.indexOf(q) >= 0 ? 'live' : 'vacant', nt = T && (st === 'reserve' || st === 'broken') ? T.noteTxt(id, q) : '', ts = window.UIport ? window.UIport.say(id, q) : ''; cnt[st]++;
        return { cls: (st === 'live' ? ' live' : '') + (L ? ' leg' : '') + (st === 'reserve' ? ' res' : '') + (st === 'broken' ? ' brk' : '') + (nt ? ' nt' : '') + (ts ? ' tst' : '') + (pm && pm.set[q] ? ' ms' : '') + (FX[q] ? ' fbk' : '') + (ST.flash === 'p' + id + ':' + q ? ' bad' : ''), style: L ? '--lc:' + L.color : '', title: 'P' + q + ' ' + (st === 'work' ? C.cap1(L.label) : st) + (nt ? ': ' + nt : '') + (FX[q] ? ' · ' + FX[q] : '') + (dq ? ' · ' + dq.txt : '') + (ts ? ' · ' + ts : ''), attr: 'data-fdu="port" data-id="' + esc(id) + '" data-v="' + q + '"' }; } });
      /* (stage 33, item 101) the key as a brush: pick Live, Reserve, Broken or Vacant, then tap ports (a row's button: its 12); (beta 8.2, the owner: "removing unnecessary text") how many of each on its button, this work's by connection; what was under the grid in sentences: behind the (i) */
      h += '<div class="wh">' + (dnN >= 0 ? 'ODF ports' : 'Ports') + ' <span class="m">' + fcap + (dnN >= 0 ? ' pigtails of 24' : '') + '</span>' + C.info((C.phone() ? 'Double-tap' : 'Double-click') + ' any port for its OTDR and power meter test. Pick Live, Reserve, Broken or Vacant, then tap ports, a row\'s button, or drag over them; or type it: reserve P25-36, live P1-12, vacant P5. A reserved, live or broken port: tap it to change it, or use its row under the ports.', 'About the ports') + '</div>';
      h += '<div class="brush" role="group" aria-label="Mark the ports you tap as">' + BR.map(function (q) { var off = q[0] === 'live' && !asksLive, nn = q[0] === 'live' ? (!asksLive ? '' : v === '?' || v == null ? '?' : cnt.live) : cnt[q[0]]; return '<button type="button" data-el="brush" data-v="' + q[0] + '" aria-pressed="' + (br === q[0]) + '"' + (off ? ' disabled title="A new ODF: no ports live before this work"' : ' title="Tap ports to mark them ' + q[1].toLowerCase() + '"') + '><i class="sw ' + q[0] + '"></i>' + q[1] + (nn === '' ? '' : ' <span class="bn">' + nn + '</span>') + '</button>'; }).join('') +
        cw.map(function (L) { var nL = 0; for (var q in legP) if (legP[q] === L) nL++; return '<span class="cw" title="' + esc(C.cap1(L.label)) + '"><i class="sw" style="--lc:' + L.color + '"></i>conn ' + L.no + ' <span class="bn">· ' + nL + '</span></span>'; }).join('') + '</div>';
      if (!ST.viewOnly) h += pmTop(id, br);
      h += G + (pm && pm.on && !ST.viewOnly ? pmBar(id, asksLive) : '');
      /* (stage 39, item 151, the owner: "add how to delete reservation or to update it or to remove others like active, broken") the live runs each a row with Not live, the reserve and broken runs their cards (Remove reservation, Not broken, ports and date) */
      if (cnt.live && !ST.viewOnly) h += '<div class="pnotes lives" role="group" aria-label="Live ports">' + SP.parseRanges(fr(on.filter(function (q) { return q <= fcap && !legP[q] && ps[q] !== 'reserve' && ps[q] !== 'broken'; }))).reduce(function (G, q) { var g = G[G.length - 1]; if (g && g[g.length - 1] === q - 1) g.push(q); else G.push([q]); return G; }, []).map(function (L) {
        return '<div class="lvr" data-lvr="' + esc(fr(L)) + '"><span class="pk mono">' + esc(fr(L, 'P')) + '</span><span class="pw">Live</span><button type="button" class="chip xs pnoff" data-el="liveoff" data-v="' + esc(fr(L)) + '" title="' + esc(fr(L, 'P')) + ' not live: back to vacant (Undo puts it back)">Not live</button></div>'; }).join('') + '</div>';
      if (T) h += T.pnRows(id, fcap);
    }
    /* (stage 29, item 74) its terminations: the cables' fibers on its pigtails, as the closure's LEFT ⇄ RIGHT */
    if (f && window.UIterm) h += window.UIterm.html(id);
    if (f && here.length) h += connList(id, here);
    if (f && here.length && window.UItest) h += window.UItest.html(id, here); /* ((beta 7.86) the tests of its ports, the loss budget of its connections) */
    return h;
  }
  /* (stage 33, item 101) the element page's own taps: its tips, its details card, its photos, the brush, a connection lit, a port's row */
  function elAct(a, v) {
    var at = String(ST.panel.at || ''), id = at.slice(4), sc = $('pbody').scrollTop, keep = function () { renderPanel(); $('pbody').scrollTop = sc; };
    if (a === 'tips') { setTips(!tipsOn()); keep(); window.UI.toast(tipsOn() ? 'Tips shown: the (i)s and the sentences on how each part works' : 'Tips hidden: ⋯ › Show tips brings them back'); return; }
    if (a === 'det') { ST.detOpen = Object.assign({}, ST.detOpen); var cd = document.getElementById('detCard'); ST.detOpen[id] = !(cd && cd.classList.contains('open')); keep(); var b = document.querySelector('#pbody .dsum'); if (b) try { b.focus({ preventScroll: true }); } catch (x) { /* none */ } return; }
    if (a === 'cam') { ST.phOpen = ST.phOpen === at ? null : at; keep(); return; }
    if (a === 'brush') { ST.brush = Object.assign({}, ST.brush); ST.brush[id] = v; keep(); return; }
    if (a === 'lite') { ST.focusConn = ST.focusConn === v ? null : v; keep(); var cn = ST.connBy[v]; window.UI.toast(ST.focusConn && cn ? cn.label + ': its path lit on the drawing (tap it again to unlight)' : 'Unlit'); return; }
    if (a === 'pnone') { ST.pnFocus = { id: id, p: +v, one: true }; keep(); pnGo(id, +v); return; }
    /* (stage 39, item 151) a card's Remove reservation / Not broken, a live run's Not live (back to vacant), Join as P25-29: one step each */
    if (a === 'pnoff') { var Lo = SP.parseRanges(v), so = window.UIterm ? window.UIterm.pstOf(id)[Lo[0]] : ''; paintMany(id, Lo, 'vacant', { word: so === 'broken' ? 'not broken (repaired): vacant' : 'reservation removed: vacant', only: so || '' }); return; }
    if (a === 'liveoff') { paintMany(id, SP.parseRanges(v), 'live', { toggle: true }); return; }
    if (a === 'pnedit') { var k9 = String(v).split(':')[0], L9 = String(v).slice(k9.length + 1); ST.pnEdit = { id: id, L: L9, k: k9 }; keep(); /* ((item 151) a card's ports or date: a box in its place) */
      var e9 = document.querySelector('#pbody [data-pnr="' + L9 + '"] ' + (k9 === 'rg' ? 'input[data-pnrg]' : 'input[data-pn="date"]')); if (e9) { try { e9.focus({ preventScroll: true }); if (k9 === 'rg') e9.select(); else if (e9.showPicker) e9.showPicker(); } catch (x9) { /* none */ } } return; }
    if (a === 'pnjoin') { var bt = document.querySelector('#pbody [data-el="pnjoin"][data-v="' + v + '"]'), Lw = bt ? SP.parseRanges(bt.getAttribute('data-w')) : []; if (Lw.length && window.UIterm) window.UIterm.pnJoin(id, SP.parseRanges(v), Lw); return; }
    /* (stage 38, item 145) the ports several at once: Pick several on or off, the picked marked (one step), a change typed */
    if (a === 'pms') { ST.pms = pmsOf(id) && pmsOf(id).on ? null : { id: id, on: true, set: {} }; keep(); return; }
    if (a === 'pmdone') { ST.pms = null; keep(); return; }
    if (a === 'pmset') { var m = pmsOf(id), Lm = m ? Object.keys(m.set).map(Number).sort(function (x, y) { return x - y; }) : []; if (!Lm.length) return; if (paintMany(id, Lm, v, { done: function () { if (ST.pms) ST.pms.set = {}; } }) === false) keep(); return; }
    if (a === 'pmgo') { var P0 = pmOrders(id, pmT(id)); if (!P0 || !P0.ok) { if (P0) toastP(P0.say, 'bad'); return; } pmRun(id, P0); return; }
  }
  /* (stage 38, item 145, the owner: "ODF ports: drag over them, can you do the same for the live, broken, vacant, reserve port selection?") an ODF's
     (or a dummy NAP's) ports marked several at once, as its terminations are (item 139): a drag over the ports (the brush on all of them), Pick
     several (tap ports, a row's box; then Live, Reserve, Broken or Vacant), or typed ("reserve P25-36", "live P1-12", "vacant P5"). One Undo step
     each; a reserve gets its date by itself and its details are asked once for the run (its row); this work's ports are asked first. A single
     tap and the brush stay as they were */
  function pmsOf(id) { var m = ST.pms; return m && m.id === id ? m : null; }
  var pmT = function (id) { var t = ST.pmTyped; return t && t.id === id ? t.t : ''; };
  var fduOf = function (id) { return (ctx().plan.fdus || []).filter(function (x) { return x.id === id; })[0] || null; };
  var asksOf = function (id) { return C.ptSt(id) === 'existing' || ctx().qs.some(function (q) { return q.key === 'live:' + id; }); };
  function capOf(id) { var f = fduOf(id), dnN = C.ptType(id) === 'dnap' ? window.UIenc.pigN(id) : -1, pgv = dnN >= 0 ? window.UIenc.pigOf(id) : null; return !f ? 0 : dnN < 0 || pgv != null || dnN > 0 ? window.UIenc.portsN(f) : 0; }
  var BRW = { live: 'live', reserve: 'reserve', broken: 'broken', vacant: 'vacant' };
  function pmTop(id, br) {
    var m = pmsOf(id), on = !!(m && m.on), T = pmT(id), P0 = T ? pmOrders(id, T) : null, OV = window.UIodf;
    return OV.typeRow({ box: 'pmMs', cls: 'pmms', id: 'pmType', go: 'pmGo', say: 'pmSay', act: 'data-el="pmgo"', v: T, off: !(P0 && P0.ok), msg: P0 ? P0.say : '', bad: !!P0 && !P0.ok, ph: 'reserve P25-36, vacant P5', aria: 'Type a change: reserve P25-36, broken P5, vacant P1-4 or live P1-12', keys: (asksOf(id) ? [['live', 'live']] : []).concat(OV.SKEYS),
      pick: '<button type="button" class="chip sm" data-el="pms" aria-pressed="' + on + '" title="' + (on ? 'Tap ports or a row\'s box, or drag over them; then mark them' : 'Tap ports, then mark them; a drag over the ports marks all of them ' + esc(br)) + '">Pick several</button>' });
  }
  function pmBar(id, asks) {
    var m = pmsOf(id), L = m ? Object.keys(m.set).map(Number).sort(function (x, y) { return x - y; }) : [], done = '<button type="button" class="chip sm" data-el="pmdone">Done</button>';
    if (!L.length) return '<div class="selbar msbar" id="pmBar"><b>Pick several</b><small>Tap ports, or a row\'s box; or drag over them.</small><div class="chips">' + done + '</div></div>';
    var T = window.UIterm, ps = T ? T.pstOf(id) : {}, c = { reserve: 0, broken: 0 }; L.forEach(function (q) { if (c[ps[q]] != null) c[ps[q]]++; });
    return '<div class="selbar msbar" id="pmBar" role="group" aria-label="Picked ports"><b>' + esc(fr(L, 'P')) + ' · ' + L.length + ' port' + (L.length > 1 ? 's' : '') + ' picked</b><small>' + c.reserve + ' reserve · ' + c.broken + ' broken now</small><div class="chips">' +
      BR.map(function (q) { var off = q[0] === 'live' && !asks, cl = q[0] === 'vacant'; /* ((stage 39, item 151) Clear: their marks off, vacant) */
        return '<button type="button" class="chip sm" data-el="pmset" data-v="' + q[0] + '"' + (off ? ' disabled title="A new ODF: no ports live before this work"' : ' title="' + (cl ? 'Clear ' + esc(fr(L, 'P')) + ': not live, reserved or broken any more (vacant)' : 'Mark ' + esc(fr(L, 'P')) + ' ' + q[1].toLowerCase()) + '"') + '><i class="sw ' + q[0] + '"></i>' + (cl ? 'Clear (vacant)' : q[1]) + '</button>'; }).join('') + done + '</div></div>';
  }
  /* typed: "reserve P25-36", "P25-36 broken", "live 1-12", "vacant P5", "clear P5" (vacant): { ok, say, L, st } */
  function pmTyped(id, s) {
    var t = String(s || '').replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim(), lo = t.toLowerCase(); if (!t) return null;
    /* (stage 39, item 151) "not broken P5" (repaired), "not live P1-4", "not reserved P25-29", "unreserve P39": those of them back to vacant */
    var ng = (lo.match(/\b(?:not|no longer|un)\s*-?\s*(live|reserved?|broken)\b/) || lo.match(/\b(repaired|fixed)\b/) || [])[1], only = !ng ? '' : /^res/.test(ng) ? 'reserve' : ng === 'live' ? 'live' : 'broken';
    var w = (lo.match(/\b(live|reserved?|broken|vacant|free|clear|neither|none)\b/) || [])[1], st = ng ? 'vacant' : !w ? '' : /^res/.test(w) ? 'reserve' : w === 'live' ? 'live' : w === 'broken' ? 'broken' : 'vacant';
    var q = lo.replace(/\b(not|no longer|un|repaired|fixed|live|reserved?|broken|vacant|free|clear|neither|none|ports?|mark|as|them|to)\b/g, ' ').match(/p?\s*(\d[\d\s,p-]*)/), L = q ? SP.parseRanges(q[1].replace(/p/g, '').replace(/[\s,-]+$/, '')) : [], cap = capOf(id);
    if (!st) return { say: 'Type what they become and the ports: reserve P25-36, broken P5, vacant P1-4' + (asksOf(id) ? ', live P1-12' : '') };
    if (!L.length) return { say: 'Not yet: which ports? (' + st + ' P25-36)' };
    var bad = L.filter(function (p) { return p < 1 || p > cap; }); if (bad.length) return { say: 'Not yet: ' + nm(id) + ' has ' + cap + ' ports (no ' + fr(bad, 'P') + ')' };
    if (st === 'live' && !asksOf(id)) return { say: 'Not yet: a new ODF has no ports live before this work (reserve, broken or vacant)' };
    if (only) { var ps0 = window.UIterm ? window.UIterm.pstOf(id) : {}, lv0 = only === 'live' && asksOf(id) && /^\d/.test(liveOf(id)) ? SP.parseRanges(liveOf(id)) : [], has = L.filter(function (p) { return only === 'live' ? lv0.indexOf(p) >= 0 && !ps0[p] : ps0[p] === only; });
      if (!has.length) return { say: 'Not yet: ' + fr(L, 'P') + (L.length > 1 ? ' are' : ' is') + ' not ' + BRW[only] };
      return { ok: true, L: has, st: 'vacant', only: only, say: 'Will make ' + fr(has, 'P') + ' not ' + BRW[only] + ': vacant' + (has.length < L.length ? ' (the others are not ' + BRW[only] + ')' : '') }; }
    var fx = fduOf(id), W = {}; (fx ? fx.legs : []).forEach(function (l) { (l.ports || []).forEach(function (p) { W[p] = 1; }); }); var wk = L.filter(function (p) { return W[p]; });
    return { ok: true, L: L, st: st, say: 'Will mark ' + fr(L, 'P') + ' ' + st + (wk.length ? ' (' + fr(wk, 'P') + ' this work\'s: asked first)' : '') };
  }
  /* (beta 8.2) every order of a typed line ("reserve P25-36, live P1-12, vacant P5"), one after the other, as one step of Undo */
  function pmOrders(id, s) {
    var L = window.UIodf.orders(s); if (L.length < 2) return pmTyped(id, L[0] || ''); var Q = L.map(function (x) { return pmTyped(id, x); }), bad = Q.map(function (q) { return !!q && q.ok; }).indexOf(false);
    return bad >= 0 ? { say: (bad + 1) + '. ' + (Q[bad] ? Q[bad].say : L[bad]) } : { ok: true, list: Q, say: Q.map(function (q, i) { return (i + 1) + '. ' + q.say; }).join(' · ') };
  }
  function pmRun(id, P0) {
    var one = function (q, done) { return paintMany(id, q.L, q.st, { only: q.only || '', word: q.only ? 'not ' + BRW[q.only] + ': vacant' : '', done: done }); }; if (!P0.list) { one(P0, function () { ST.pmTyped = null; }); return; }
    var n0 = ST.undo.length, i = 0, next = function () { if (ST.undo.length > n0 + 1) ST.undo.splice(n0 + 1); if (i >= P0.list.length) { ST.pmTyped = null; keepP(); toastP(nm(id) + ': ' + P0.say.replace(/Will /g, ''), ''); return; } if (one(P0.list[i++], function () { setTimeout(next, 0); }) === false) next(); };
    next();
  }
  /* the ports L marked br (live, reserve, broken or vacant) in one step: set, not toggled (o.toggle: a row's Live, all live already, taken off);
     asked first when a port of this work's connection is among them (o.now: not asked); o.done: after it is done */
  function paintMany(id, L, br, o) {
    o = o || {}; var AA = A(), fx = fduOf(id), asks = asksOf(id), T = window.UIterm, ps = T ? T.pstOf(id) : {}, L0 = {}, cap = capOf(id);
    (fx ? fx.legs : []).forEach(function (l) { (l.ports || []).forEach(function (q) { L0[q] = l; }); });
    L = L.filter(function (q, i) { return q >= 1 && q <= cap && L.indexOf(q) === i; }).sort(function (x, y) { return x - y; }); if (!L.length) return false;
    var lv = asks && liveOf(id) !== '?' && /^\d/.test(liveOf(id)) ? SP.parseRanges(liveOf(id)) : [], chg, work, go, word = o.word || BRW[br] || 'vacant', lost = [];
    /* ((stage 39, item 151) o.only: only those of them in that state (not broken P5: the broken ones)) */
    if (o.only) { L = L.filter(function (q) { return o.only === 'live' ? lv.indexOf(q) >= 0 && !ps[q] : ps[q] === o.only; }); if (!L.length) { toastP('Nothing to change: none of them is ' + (BRW[o.only] || o.only), 'bad'); return false; } }
    var conns = function (W) { var o2 = []; W.forEach(function (q) { var Lc = ST.connBy[(L0[q] || {}).leg] || ST.legBy[(L0[q] || {}).leg]; var w2 = Lc ? C.cap1(Lc.label) : 'its connection'; if (o2.indexOf(w2) < 0) o2.push(w2); }); return o2.join(', '); };
    if (br === 'live') {
      if (!asks) { toastP('A new ODF: no ports live before this work (Reserve, Broken or Vacant)', 'bad'); return false; }
      var add = !(o.toggle && L.every(function (q) { return lv.indexOf(q) >= 0; })), next = add ? lv.concat(L.filter(function (q) { return lv.indexOf(q) < 0; })) : lv.filter(function (q) { return L.indexOf(q) < 0; });
      chg = add ? L.filter(function (q) { return lv.indexOf(q) < 0 || ps[q]; }) : L.slice(); if (!add) word = 'not live';
      if (!chg.length) { toastP(fr(L, 'P') + ' live already'); return false; }
      work = add ? chg.filter(function (q) { return L0[q]; }) : []; var off2 = add ? chg.filter(function (q) { return ps[q]; }) : [];
      go = function () { if (o.done) o.done(); C.change('live ports', function () { AA.live = Object.assign({}, AA.live); AA.live[id] = fr(next);
        if (off2.length) { AA.term = Object.assign({}, AA.term); var t2 = Object.assign({}, AA.term[id]); t2.pst = Object.assign({}, t2.pst); t2.pn = Object.assign({}, t2.pn); off2.forEach(function (q) { delete t2.pst[q]; delete t2.pn[q]; }); if (!Object.keys(t2.pn).length) delete t2.pn; if (!Object.keys(t2.pst).length) delete t2.pst; AA.term[id] = t2; } },
        { say: nm(id) + ': ' + fr(chg, 'P') + ' ' + word + (work.length ? ' · ' + conns(work) + ' takes other ports' : '') + (off2.length ? ' · ' + fr(off2, 'P') + ' no longer reserve or broken' : ''), always: true }); };
    } else {
      var want = br === 'vacant' ? '' : br; chg = L.filter(function (q) { return (ps[q] || '') !== want || lv.indexOf(q) >= 0; });
      if (!chg.length) { toastP(fr(L, 'P') + ' ' + (want || 'vacant') + ' already'); return false; }
      lost = chg.filter(function (q) { return T && T.pnOf(id)[q] && (ps[q] || '') !== want; }); work = want ? chg.filter(function (q) { return L0[q]; }) : [];
      go = function () { if (o.done) o.done(); if (want) ST.pnFocus = { id: id, p: chg[0] };
        T.setPst(id, chg, want, nm(id) + ': ' + fr(chg, 'P') + ' ' + word + (want === 'reserve' ? ', reserved today (its details: one row below)' : '') + (o.word && !want && !lost.length ? ' · Undo puts ' + (chg.length > 1 ? 'them' : 'it') + ' back' : '') + (work.length ? ' · ' + conns(work) + ' takes other ports' : '') + (lost.length ? ' · the details of ' + fr(lost, 'P') + ' dropped (Undo brings them back)' : ''),
          function (A2) { if (lv.length && chg.some(function (q) { return lv.indexOf(q) >= 0; })) { A2.live = Object.assign({}, A2.live); A2.live[id] = fr(lv.filter(function (q) { return chg.indexOf(q) < 0; })); } });
        if (want) setTimeout(function () { pnGo(id, chg[0]); }, 0); };
    }
    if (work.length && !o.now) {
      window.UIdd.ask('Mark <b>' + esc(fr(chg, 'P')) + '</b> ' + esc(word) + '? <b>' + esc(fr(work, 'P')) + '</b> ' + (work.length > 1 ? 'are' : 'is') + ' this work\'s: ' + esc(conns(work)) + ' end' + (work.length > 1 ? '' : 's') + ' there. Marked ' + esc(word) + ', the connection takes other ports here if it can, else it has no port at ' + esc(nm(id)) + '. Undo puts it back.',
        'Mark ' + (chg.length > 1 ? 'them' : 'it') + ' ' + word, go, { bad: true, title: 'Ports of this work' });
      return true;
    }
    go(); return true;
  }
  /* a drag over the ports (one finger or the mouse): the brush on all of them from the first to the last (in Pick several: picked) */
  function bindPorts() {
    var box = document.querySelector('#pbody .ports[data-pid]'); if (!box || box._b || ST.viewOnly) return; box._b = 1; var id = box.getAttribute('data-pid'), D = null, quiet = 0;
    var at = function (x, y) { var el = document.elementFromPoint(x, y), q = el && el.closest && el.closest('.pc[data-fdu="port"]'); return q && box.contains(q) ? +q.getAttribute('data-v') : null; };
    var lit = function (r) { box.querySelectorAll('.pc.msv').forEach(function (e) { e.classList.remove('msv'); }); if (r) box.querySelectorAll('.pc[data-fdu="port"]').forEach(function (e) { var q = +e.getAttribute('data-v'); if (q >= r[0] && q <= r[1]) e.classList.add('msv'); }); };
    var rg = function (d) { var b = d.to == null ? d.q : d.to; return [Math.min(d.q, b), Math.max(d.q, b)]; };
    box.addEventListener('pointerdown', function (e) { if (e.button > 0) return; var q = at(e.clientX, e.clientY); D = q == null ? null : { q: q, to: null, x: e.clientX, y: e.clientY, moved: false }; });
    box.addEventListener('pointermove', function (e) { var d = D; if (!d) return; if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8) return; d.moved = true; var q = at(e.clientX, e.clientY); if (q != null) d.to = q; lit(rg(d)); });
    box.addEventListener('pointercancel', function () { D = null; lit(null); });
    box.addEventListener('pointerup', function (e) { var d = D; D = null; lit(null); if (!d || !d.moved) return; var q = at(e.clientX, e.clientY); if (q != null) d.to = q; if (d.to == null || d.to === d.q) return; quiet = Date.now();
      var r = rg(d), Lr = []; for (var k = r[0]; k <= r[1]; k++) Lr.push(k); var m = pmsOf(id);
      if (m && m.on) { Lr.forEach(function (k2) { m.set[k2] = 1; }); keepP(); return; }
      paintMany(id, Lr, brushOf(id, asksOf(id))); });
    box.addEventListener('click', function (e) { if (Date.now() - quiet < 500) { e.stopPropagation(); e.preventDefault(); } }, true);
    var ty = document.getElementById('pmType');
    if (ty && !ty._b) { ty._b = 1; ty.addEventListener('input', function () { ST.pmTyped = { id: id, t: ty.value }; var P0 = pmOrders(id, ty.value), sy = document.getElementById('pmSay'), g = document.getElementById('pmGo');
        if (sy) { sy.hidden = !P0; sy.textContent = P0 ? P0.say : ''; sy.classList.toggle('bad', !!P0 && !P0.ok); } if (g) g.disabled = !(P0 && P0.ok); });
      ty.addEventListener('keydown', function (e) { if (e.key !== 'Enter') return; e.preventDefault(); elAct('pmgo'); }); }
  }
  /* (stage 39, item 151) a card's ports typed: more or fewer (P25-28 -> P25-30): the ones added take its state and its details, the ones taken off
     go back to vacant; one step; this work's ports asked first; false: not changed (said) */
  function pnRange(id, L, s) {
    var T = window.UIterm; if (!T || ST.viewOnly || !L.length) return false; var ps = T.pstOf(id), st = ps[L[0]], cap = capOf(id);
    var L2 = SP.parseRanges(String(s || '').replace(/[–—]/g, '-').replace(/p/gi, '').replace(/\s+/g, '')).filter(function (q, i, a) { return a.indexOf(q) === i; }).sort(function (x, y) { return x - y; });
    if (!st || !L2.length) { toastP('Type its ports, e.g. ' + fr(L, 'P') + ' (Remove reservation takes them all off)', 'bad'); return false; }
    var bad = L2.filter(function (q) { return q < 1 || q > cap; }); if (bad.length) { toastP('Not changed: ' + nm(id) + ' has ' + cap + ' ports (no ' + fr(bad, 'P') + ')', 'bad'); return false; }
    var add = L2.filter(function (q) { return L.indexOf(q) < 0; }), off = L.filter(function (q) { return L2.indexOf(q) < 0; }); if (!add.length && !off.length) return false;
    var fx = fduOf(id), W0 = {}; (fx ? fx.legs : []).forEach(function (l) { (l.ports || []).forEach(function (q) { W0[q] = l; }); });
    var lv = asksOf(id) && /^\d/.test(liveOf(id)) ? SP.parseRanges(liveOf(id)) : [], d = T.pnPick(st, T.pnOf(id)[L[0]]), work = add.filter(function (q) { return W0[q]; }), word = st === 'reserve' ? 'reserved' : 'broken';
    var other = add.filter(function (q) { return ps[q] && ps[q] !== st || lv.indexOf(q) >= 0; });
    var go = function () { C.change('port state at ' + nm(id), function () { var A2 = ST.A; A2.term = Object.assign({}, A2.term); var t = Object.assign({}, A2.term[id]); t.pst = Object.assign({}, t.pst); t.pn = Object.assign({}, t.pn);
        off.forEach(function (q) { delete t.pst[q]; delete t.pn[q]; });
        add.forEach(function (q) { t.pst[q] = st; var o2 = {}; Object.keys(d).forEach(function (k) { if (d[k] !== '' && d[k] != null) o2[k] = d[k]; }); if (Object.keys(o2).length) t.pn[q] = o2; else delete t.pn[q]; });
        if (!Object.keys(t.pn).length) delete t.pn; if (!Object.keys(t.pst).length) delete t.pst; A2.term[id] = t;
        if (lv.length && add.some(function (q) { return lv.indexOf(q) >= 0; })) { A2.live = Object.assign({}, A2.live); A2.live[id] = fr(lv.filter(function (q) { return add.indexOf(q) < 0; })); }
        if (ST.pnFocus && ST.pnFocus.id === id && ST.pnFocus.one) ST.pnFocus = null; },
      { say: nm(id) + ': ' + fr(L2, 'P') + ' ' + word + ' now' + (add.length ? ' (' + fr(add, 'P') + ' added, with its details' + (other.length ? '; ' + fr(other, 'P') + ' were live, reserved or broken otherwise' : '') + ')' : '') + (off.length ? ' · ' + fr(off, 'P') + ' back to vacant' : '') + ' · Undo puts it back', always: true }); };
    if (work.length) { window.UIdd.ask('Make <b>' + esc(fr(add, 'P')) + '</b> ' + esc(word) + '? <b>' + esc(fr(work, 'P')) + '</b> ' + (work.length > 1 ? 'are' : 'is') + ' this work\'s: its connection takes other ports here if it can. Undo puts it back.', 'Make ' + (add.length > 1 ? 'them' : 'it') + ' ' + word, go, { bad: true, title: 'Ports of this work' }); return true; }
    go(); return true;
  }
  /* a reserve or broken port tapped with its own brush: its row (its details) under the ports, its first box focused where it is in sight. (beta 8.2, the owner, with a video: "clicking ODF ports move the screen on the right which is i do not like. do this update to all elements with ports") nothing scrolls */
  function pnGo(id, p) {
    var r = Array.prototype.filter.call(document.querySelectorAll('#pbody [data-pnr]'), function (el) { return el.getAttribute('data-pid') === id && SP.parseRanges(el.getAttribute('data-pnr')).indexOf(p) >= 0; })[0]; if (!r) return;
    var pb = $('pbody').getBoundingClientRect(), rr = r.getBoundingClientRect(); if (rr.top < pb.top || rr.bottom > Math.min(pb.bottom, window.innerHeight)) return; var i = r.querySelector('input[data-pn]'); if (i) try { i.focus({ preventScroll: true }); } catch (x2) { /* none */ }
  }
  /* (stage 35, item 126) a smaller size than the ports in use: taken (the page shows what is left out), and said: which ports are past it */
  function pastOf(id, n) {
    var T = window.UIterm, W = [], cnt = 0, add = function (L, w) { L = L.filter(function (q) { return q > n; }); cnt += L.length; if (L.length) W.push(fr(L.filter(function (q, i) { return L.indexOf(q) === i; }).sort(function (x, y) { return x - y; }), 'P') + ' (' + w + ')'); };
    var lv = liveOf(id); add(typeof lv === 'string' && /^\d/.test(lv) ? SP.parseRanges(lv) : [], 'live');
    var fx = (ctx().plan.fdus || []).filter(function (x) { return x.id === id; })[0], wk = []; (fx ? fx.legs : []).forEach(function (l) { wk = wk.concat(l.ports || []); }); add(wk, 'this work\'s');
    if (T) { var tm = T.curMap(id).map(function (e) { return e.p; }).filter(function (q) { return wk.indexOf(q) < 0; }); add(tm, 'terminated');
      var ps = T.pstOf(id); ['reserve', 'broken'].forEach(function (k) { add(Object.keys(ps).filter(function (q) { return ps[q] === k; }).map(Number), k); }); }
    return W.length ? ' · ' + W.join(', ') + ' ' + (cnt > 1 ? 'are' : 'is') + ' past port ' + n + ': left out until it is larger (Undo puts it back)' : '';
  }
  function fduAct(a, id, v, one) {
    var AA = A(), p = B().ptBy[id], PT = window.UIport;
    /* (beta 8.0, the owner, photo 2) a second tap on the same port: its OTDR and power meter test, whatever the brush does with one tap */
    if (a === 'port' && !one && PT && !(ST.portMove && ST.portMove.id === id) && !(pmsOf(id) || {}).on) { PT.tap(id, +v, function () { fduAct(a, id, v, true); }, !!ST.viewOnly); return; }
    if (a === 'size') {
      /* the app: the ODF record's size (setOdfSize; its Undo writes back the size it had, 0: none); a point of the canvas: kept with the splicing */
      var rid = p && p.odf, n = +v, past = pastOf(id, n);
      if (rid && C.appRec(rid) && C.canHost('setOdfSize')) {
        var from = parseInt(String(((C.recOfApp(rid) || {}).boq || {}).odf || ''), 10) || 0;
        if (n === from && !(ST.D.odf && rid in ST.D.odf)) return;
        C.change('ODF size', function () { if (ST.D.odf && rid in ST.D.odf) { ST.D.odf = Object.assign({}, ST.D.odf); delete ST.D.odf[rid]; } }, { say: nm(id) + ': ' + v + ' ports (its ODF record)' + past, always: true, host: n === from ? null : [C.op('odf', rid, n, from)] });
        return;
      }
      if (p && +p.ports === n) { toastP(nm(id) + ' has ' + n + ' ports already', ''); return; }
      C.change('ODF size', function () { if (rid) { ST.D.odf = Object.assign({}, ST.D.odf); ST.D.odf[rid] = n; } else { AA.size = Object.assign({}, AA.size); AA.size[id] = n; } }, { say: nm(id) + ': ' + v + ' ports' + past, always: true }); return;
    }
    if (a === 'split') { C.change('ports shared', function () { AA.split = Object.assign({}, AA.split); AA.split[id] = v; }); return; }
    if (a === 'same') { C.change('live ports', function () { AA.live = Object.assign({}, AA.live); AA.live[id] = AA.live[v]; }); return; }
    if (a === 'none') { C.change('live ports', function () { AA.live = Object.assign({}, AA.live); AA.live[id] = ''; }); return; }
    if (a === 'tbc') { C.change('live ports', function () { AA.live = Object.assign({}, AA.live); AA.live[id] = '?'; }); return; }
    if (a === 'tbf') { ST.tbfAsk = null; C.change('live ports: TBF', function () { AA.live = Object.assign({}, AA.live); AA.live[id] = 'TBF'; }, { say: nm(id) + ': TBF (Active), printed TBF' }); return; }
    if (a === 'tbfn') { ST.tbfAsk = id; renderPanel(); setTimeout(function () { var e = $('tbfN'); if (e) { e.focus(); e.select(); } }, 30); return; }
    if (a === 'tbfset') { var n0 = Math.round(+(($('tbfN') || {}).value || 0)); if (!(n0 >= 1)) { toastP('Type how many spare ports', 'bad'); return; } ST.tbfAsk = null; C.change('live ports: TBF', function () { AA.live = Object.assign({}, AA.live); AA.live[id] = 'TBF:' + n0; }, { say: nm(id) + ': TBF (' + n0 + ' spare to be used, spliced to the new fiber)' }); return; }
    if (a === 'done') { if (AA.live[id] == null) C.change('live ports', function () { AA.live = Object.assign({}, AA.live); AA.live[id] = liveOf(id) === '?' ? '' : liveOf(id); }); openPanel('home'); return; }
    if (a === 'mv') { ST.portMove = ST.portMove && ST.portMove.id === id && ST.portMove.leg === v ? null : { id: id, leg: v }; renderPanel(); return; }
    if (a === 'port' && ST.portMove && ST.portMove.id === id) { movePorts(id, ST.portMove.leg, +v); return; }
    var fx = (ctx().plan.fdus || []).filter(function (x) { return x.id === id; })[0], asks = C.ptSt(id) === 'existing' || ctx().qs.some(function (q) { return q.key === 'live:' + id; });
    /* (stage 33, item 101) the live ports: the grid's taps (the first one answers it) */
    if (a === 'grid') { var g0 = AA.live[id]; if (typeof g0 === 'string' && /^\d/.test(g0)) return; C.change('live ports', function () { AA.live = Object.assign({}, AA.live); var d = AA.draft && AA.draft.live ? AA.draft.live[id] : null; AA.live[id] = typeof d === 'string' && /^\d/.test(d) ? d : ''; }, { say: nm(id) + ': tap its ports in use now (Live, on the grid)' }); return; }
    /* (stage 38, item 145) Pick several: a tap picks a port (again: not), a row's box its 12 (all picked: none); a row's box with the brush: its
       ports at once (one step; this work's asked first) */
    var pm = pmsOf(id);
    if (pm && pm.on && (a === 'port' || a === 'row')) { var Lq = SP.parseRanges(v), allIn = Lq.every(function (q) { return pm.set[q]; }); Lq.forEach(function (q) { if (allIn) delete pm.set[q]; else pm.set[q] = 1; }); keepP(); return; }
    if (a === 'row') { paintMany(id, SP.parseRanges(v), brushOf(id, asks), { toggle: true }); return; }
    /* (stage 33, items 101 and 105) a port (or a row) tapped with the brush: reserve, broken or vacant (its details go with its state; Undo) */
    var br = (a === 'port' || a === 'row') ? brushOf(id, asks) : 'live';
    if (br !== 'live') { var T = window.UIterm, ps = T ? T.pstOf(id) : {}, Lp = SP.parseRanges(v), want = br === 'vacant' ? '' : br, L0 = {}; (fx ? fx.legs : []).forEach(function (l) { (l.ports || []).forEach(function (q) { L0[q] = l; }); });
      if (a === 'port' && want && ps[+v] === want) { ST.pnFocus = { id: id, p: +v }; if (PT && PT.pending(id, +v)) { PT.later(id, +v, function () { renderPanel(); pnGo(id, +v); }); return; } renderPanel(); pnGo(id, +v); return; }
      var lv = asks && liveOf(id) !== '?' && /^\d/.test(liveOf(id)) ? SP.parseRanges(liveOf(id)) : [], chg = Lp.filter(function (q) { return (ps[q] || '') !== want || lv.indexOf(q) >= 0; });
      if (!chg.length) { if (a === 'port') toastP('P' + v + ' is ' + (want || 'vacant') + ' already'); return; }
      var lost = chg.filter(function (q) { return T.pnOf(id)[q] && (ps[q] || '') !== want; }), work = chg.filter(function (q) { return L0[q]; });
      if (want) { ST.pnFocus = { id: id, p: chg[0] }; }
      T.setPst(id, chg, want, nm(id) + ': ' + fr(chg, 'P') + ' ' + (want || 'vacant') + (work.length ? ' (this work\'s legs move to other ports)' : '') + (lost.length ? ' · the details of ' + fr(lost, 'P') + ' dropped (Undo brings them back)' : ''),
        function (A2) { if (lv.length && chg.some(function (q) { return lv.indexOf(q) >= 0; })) { A2.live = Object.assign({}, A2.live); A2.live[id] = fr(lv.filter(function (q) { return chg.indexOf(q) < 0; })); } });
      if (want && a === 'port') { if (PT) PT.later(id, chg[0], function () { pnGo(id, chg[0]); }); else setTimeout(function () { pnGo(id, chg[0]); }, 0); }
      return; }
    if (!asks) { if (a === 'port') toastP('Its ports follow its fibers: change the splice at the closure (At … › beside the connection)'); return; }
    if (a === 'port' || a === 'row') {
      var cur = liveOf(id) === '?' ? [] : SP.parseRanges(liveOf(id)), ps = SP.parseRanges(v), all = ps.every(function (q) { return cur.indexOf(q) >= 0; });
      var next = all ? cur.filter(function (q) { return ps.indexOf(q) < 0; }) : cur.concat(ps.filter(function (q) { return cur.indexOf(q) < 0; }));
      /* a conflict, at once: a port this work uses marked live (its leg moves to vacant ports: said) */
      var f = (ctx().plan.fdus || []).filter(function (x) { return x.id === id; })[0], hit = null; if (!all && f) f.legs.forEach(function (l) { ps.forEach(function (q) { if (l.ports.indexOf(q) >= 0) hit = { q: q, L: ST.legBy[l.leg] }; }); });
      if (hit) { ST.flash = 'p' + id + ':' + hit.q; setTimeout(function () { ST.flash = null; }, 1600); }
      var T2 = window.UIterm, ps2 = T2 ? T2.pstOf(id) : {}, off2 = all ? [] : ps.filter(function (q) { return ps2[q]; });
      C.change('live ports', function () { AA.live = Object.assign({}, AA.live); AA.live[id] = fr(next);
        if (off2.length) { AA.term = Object.assign({}, AA.term); var t2 = Object.assign({}, AA.term[id]); t2.pst = Object.assign({}, t2.pst); t2.pn = Object.assign({}, t2.pn); off2.forEach(function (q) { delete t2.pst[q]; delete t2.pn[q]; }); if (!Object.keys(t2.pn).length) delete t2.pn; if (!Object.keys(t2.pst).length) delete t2.pst; AA.term[id] = t2; } }, hit ? { say: 'P' + hit.q + ' was ' + C.cap1(hit.L.label) + '\'s port: live now, so ' + C.cap1(hit.L.label) + ' takes other ports' } : { quiet: false });
    }
  }

  /* the port picker: a leg moved to start on port q of an FDU. Its ports follow its fibers on the cable that ends there (the FDU's window:
     port i takes fiber i of that cable's terminated fibers), so the move is the leg's first fiber on that cable (a hand-moved run). */
  var toastP = function (m, k) { window.UI.toast(m, k); };
  var keepP = function () { var b = $('pbody'), sc = b ? b.scrollTop : 0; renderPanel(); if (b) b.scrollTop = sc; }; /* (item 145: the page where it was) */
  function movePorts(id, legId, q) {
    var f = (ctx().plan.fdus || []).filter(function (x) { return x.id === id; })[0], l = ST.legBy[legId], e = f && f.legs.filter(function (x) { return x.leg === legId; })[0];
    if (!f || !l || !e) { ST.portMove = null; renderPanel(); return; }
    var w = (f.windows || []).filter(function (x) { return x.key === e.key; })[0], n = l.n, want = []; for (var i = 0; i < n; i++) want.push(q + i);
    var live = SP.parseRanges(liveOf(id) === '?' ? '' : liveOf(id)), other = {}; f.legs.forEach(function (x) { if (x.leg !== legId) x.ports.forEach(function (pp) { other[pp] = ST.legBy[x.leg]; }); });
    var bad = want.filter(function (pp) { return pp > f.cap || live.indexOf(pp) >= 0 || other[pp] || (w && w.ports.indexOf(pp) < 0); });
    if (bad.length) {
      var pp = bad[0], why = pp > f.cap ? 'past the ODF\'s ' + f.cap + ' ports' : live.indexOf(pp) >= 0 ? 'live now' : other[pp] ? C.cap1(other[pp].label) + '\'s port' : 'not on this cable\'s side of the ODF (ports ' + fr(w.ports) + ')';
      ST.flash = 'p' + id + ':' + pp; renderPanel(); setTimeout(function () { ST.flash = null; if (ST.panel.at === 'fdu:' + id) renderPanel(); }, 1600);
      toastP('Not moved: P' + pp + ' is ' + why, 'bad'); return;
    }
    var fib = w ? w.fibers[w.ports.indexOf(q)] : q;
    var blk = window.UIspl.blocked(e.key, fib, n, legId);
    if (blk.length) { ST.flash = 'p' + id + ':' + q; renderPanel(); setTimeout(function () { ST.flash = null; if (ST.panel.at === 'fdu:' + id) renderPanel(); }, 1600); toastP('Not moved: P' + q + ' takes F' + fib + ' of ' + C.shortCab(e.key) + ', and ' + (blk[0].why) + ' (F' + blk[0].f + ')', 'bad'); return; }
    ST.portMove = null;
    C.change(C.cap1(l.label) + ' ports', function () { var L = ST.A.legs[legId] = Object.assign({}, ST.A.legs[legId]); L.fix = Object.assign({}, L.fix); L.fix[e.key] = fib; }, { say: C.cap1(l.label) + ' now on P' + fr(want) + ' at ' + nm(id) + ' (F' + fr([fib, fib + n - 1].filter(function (x, i, s) { return s.indexOf(x) === i; })) + ')' , only: true });
  }

  /* ---------- a cable (its RUN): size, fibers per buffer, cable ID, the buffers in use (an existing one), who uses it ---------- */
  function cabHtml(fid) {
    var R = C.runOf(fid), pcs = C.piecesOf(fid), a = A(), c = ctx(); if (!R || !pcs.length) return top('Cable') + '<div class="msg info">This cable is not there any more.</div>';
    var size = pcs[0].size, fpt = pcs[0].fpt || 12, nT = Math.ceil(size / fpt), on = tubesOf(fid), dots = c.dots[fid] || [], cid = C.cidOf(fid), full = (C.cabOf(pcs[0].key) || {}).name || '';
    var legF = []; pcs.forEach(function (p) { var ci = c.infoBy[p.key]; if (ci) ci.legs.forEach(function (l) { legF = legF.concat(l.fibers); }); });
    var mt = (C.cabOf(pcs[0].key) || {}).meth || '', amt = pcs[0].meth || ''; /* (stage 35, item 125) AE or UG: the app's (amt), else as set here (A.cmeth) */
    var h = top((full || 'TBF') + ' · ' + size + 'C ' + (R.ex ? 'existing' : 'new') + (mt ? ' ' + mt : ''), esc(pcs.map(function (p) { return nm(p.from) + ' – ' + nm(p.to) + (p.len ? ' (' + String(Math.round(p.len)).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + ' m)' : ''); }).join(' · ')));
    /* (stage 34, item 108) its details as every element's: a card of fields, each named over a full-width box */
    var tb = (a.tbf || {})[fid], inp = function (iid, v0, ph, lab) { return '<span class="fbox"><input type="text" id="' + iid + '" class="mono" value="' + esc(v0) + '" placeholder="' + esc(ph) + '" data-fid="' + esc(fid) + '" aria-label="' + esc(lab) + '" autocomplete="off" spellcheck="false"' + (ST.viewOnly ? ' readonly' : '') + '></span>'; };
    var F = [{ l: 'Cable ID', v: cid || 'TBF', h: R.ex ? 'as recorded' : 'prints ' + (full || (cid ? cid + '-L1' : 'TBF')), ctl: inp('cidIn', cid, R.ex ? 'e.g. 72A7Y21-001' : 'e.g. ' + cidEg(size), 'Cable ID'), x: R.ex ? '' : cidChk(fid, cid, size) }];
    if (R.ex) F.push({ l: 'Leg', v: C.clegOf(fid), h: 'as recorded', ctl: inp('clegIn', C.clegOf(fid), 'L1', 'Leg') });
    F.push({ l: 'Size', v: size + 'C', ctl: '<div class="chips ddrow" data-dd="Size">' + (R.sizes && R.sizes.length ? R.sizes : AK.CABLE_SIZES).map(function (n) { return '<button type="button" class="chip sm" aria-pressed="' + (size === n) + '" data-cab="size" data-id="' + esc(fid) + '" data-v="' + n + '">' + n + 'C</button>'; }).join('') + '</div>' },
      { l: 'Fibers per buffer', v: fpt + ' per buffer', ctl: '<div class="chips ddrow" data-dd="Fibers per buffer"><button type="button" class="chip sm" aria-pressed="' + (fpt === 12) + '" data-cab="fpt" data-id="' + esc(fid) + '" data-v="12">12 per buffer</button><button type="button" class="chip sm" aria-pressed="' + (fpt === 6) + '" data-cab="fpt" data-id="' + esc(fid) + '" data-v="6">6 per buffer</button></div>' });
    /* (stage 35, item 125) aerial or underground: the app's (its cable type, or its spans'), else chosen here (A.cmeth): printed after FOC */
    F.push(amt ? { l: 'Aerial or underground', v: METH[amt] || amt, ro: 1, ctl: '<span class="fro">' + esc(METH[amt] || amt) + ' · from the route</span>' }
      : { l: 'Aerial or underground', v: mt ? METH[mt] : '', h: 'printed after FOC: ' + size + 'C FOC ' + (mt || 'AE'), ctl: '<div class="chips ddrow" data-dd="Aerial or underground" data-ph="Not known (nothing printed)">' +
        ['AE', 'UG'].map(function (k) { return '<button type="button" class="chip sm" aria-pressed="' + (mt === k) + '" data-cab="meth" data-id="' + esc(fid) + '" data-v="' + k + '">' + METH[k] + '</button>'; }).join('') +
        (mt ? '<button type="button" class="chip sm" data-cab="meth" data-id="' + esc(fid) + '" data-v="">Not known</button>' : '') + '</div>' });
    if (R.ex) F.push({ l: 'Not known?', v: tb ? (tb.kind === 'active' ? 'TBF (Active)' : 'TBF (' + tb.n + ' spare)') : '', h: 'TBF prints on the sheets; nothing waits for it', ctl: '<div class="chips ddrow" data-dd="Not known?" data-ph="Known (as recorded)"><button type="button" class="chip sm" data-cab="tbf" data-id="' + esc(fid) + '" data-v="active" aria-pressed="' + !!(tb && tb.kind === 'active') + '">TBF (Active)</button><button type="button" class="chip sm" data-cab="tbf" data-id="' + esc(fid) + '" data-v="spare" aria-pressed="' + !!(tb && tb.kind === 'spare') + '">TBF (spare to use…)</button>' +
        (tb ? '<button type="button" class="chip sm" data-cab="tbf" data-id="' + esc(fid) + '" data-v="off">Clear TBF</button>' : '') + '</div>' + (tb && tb.kind === 'spare' || ST.tbfAskC === fid ? '<span class="nother"><input type="number" id="tbfC" min="1" max="288" value="' + ((tb && tb.n) || 2) + '" aria-label="Spare fibers to be used"><button type="button" class="btn sm" data-cab="tbfset" data-ok title="OK (Enter)" data-id="' + esc(fid) + '">OK</button></span>' : '') });
    h += (R.ex ? '<p class="lead">An existing cable: one leg end to end, through its closures. Its ID and leg as recorded (not numbered by the app).</p>' : '<p class="lead">A new cable: one leg end to end, through its closures. The app numbers it: <b>-L1</b>; a new cable with the same ID that branches off it at a closure <b>-L2</b>, <b>-L3</b>…</p>') + detCard(fid, F, { open: true }); /* (a cable's page: its details open until folded) */
    if (R.ex) {
      h += '<div class="sec">Buffers in use <small>tick a buffer (tube) in use for something else</small></div>' + (a.tubes[fid] == null ? '<div class="msg info">Not answered yet: the app starts from the safe guess below. Tick or untick, then Done.</div>' : '') + '<div class="tubes">';
      for (var t = 1; t <= nT; t++) {
        var f0 = (t - 1) * fpt + 1, f1 = Math.min(size, t * fpt), live = dots.filter(function (f) { return f >= f0 && f <= f1; }), ticked = on.indexOf(t) >= 0, mine = legF.filter(function (f) { return f >= f0 && f <= f1; });
        var st = ticked ? 'In use ✓' : mine.length ? 'This work: ' + fr(mine, 'F') : live.length ? live.length + ' live at the ODF' : 'Free';
        h += '<button type="button" class="tube' + (mine.length && !ticked ? ' leg' : '') + '" aria-pressed="' + ticked + '" data-cab="tube" data-id="' + esc(fid) + '" data-v="' + t + '" style="--tc:' + FRGB(t) + '"><span class="tt"><i></i><span>' + FNAME(t) + '<em>F' + f0 + '-' + f1 + '</em></span></span><span class="dots">';
        for (var f = f0; f <= f1; f++) h += '<i style="--fc:' + SP.fiberColor(f, fpt).fiber.rgb + (live.indexOf(f) >= 0 ? ';opacity:.35' : '') + '"></i>';
        h += '</span><span class="st">' + esc(st) + '</span></button>';
      }
      h += '</div><div class="btnrow"><button type="button" class="btn primary wide" data-cab="done" data-id="' + esc(fid) + '">Done</button></div>';
    }
    var who = Jn().conns.map(function (cn) { var ps = cn.pieces.filter(function (p) { return pcs.some(function (q) { return q.key === p.k; }); }); return ps.length ? '<div class="item" style="cursor:default;--lc:' + cn.color + '"><span class="legdot"></span><span class="tx"><b class="mono">' + esc(fr(ps[0].list, 'F')) + '</b><small>' + esc(cn.label + ' · ' + nm(cn.start) + ' → ' + nm(cn.end)) + '</small></span></div>' : ''; }).join('');
    var sp = Jn().spare.filter(function (x) { return pcs.some(function (q) { return q.key === x.j.a.k || q.key === x.j.b.k; }); });
    h += window.UIenc.removeHtml(fid);
    h += '<div class="sec">Who uses it</div>' + (who || '<div class="msg info">No connection.</div>') + (sp.length ? '<div class="msg info">' + sp.length + ' fiber' + (sp.length > 1 ? 's' : '') + ' spliced, not in a connection yet (at ' + esc(sp.map(function (x) { return nm(x.at); }).filter(function (v, i, A2) { return A2.indexOf(v) === i; }).join(', ')) + ')</div>' : '');
    return h;
  }
  /* ((beta 7.72) an example with the project's own letter (C CORE, A ACCESS; ODN's comes later); and what an ID typed by the template
     72A7Y25-00001 does not agree with, with the same ID put right one tap away. Said only: the ID stays as typed, free text) */
  function cidNet() { try { return C.canHost('net') ? String(C.HOST.net() || '') : ''; } catch (e) { return ''; } }
  function cidEg(size) { var K = window.GeCableId, y = new Date().getFullYear(); if (!K) return '12A7Y26-00001'; var t = K.suggest({ size: size, net: cidNet(), terr: 7, year: y, no: 1 }); return t; }
  function cidChk(fid, cid, size) {
    var K = window.GeCableId; if (!K || !cid) return ''; var r = K.check(cid, { size: size, net: cidNet(), appLeg: true }); if (!r.L.length) return '';
    return '<div class="cidchk" id="cidChk">' + r.L.map(function (x) { return '<span>' + esc(x.say) + '</span>'; }).join('') + (r.fix && !ST.viewOnly ? '<button type="button" class="chip sm" data-cab="cidfix" data-id="' + esc(fid) + '" data-v="' + esc(r.fix) + '">Use ' + esc(r.fix) + '</button>' : '') + '</div>';
  }
  var METH = { AE: 'Aerial (AE)', UG: 'Underground (UG)', 'AE/UG': 'Aerial and underground (AE/UG)' };
  function cabAct(a, fid, v) {
    var AA = A();
    if (a === 'meth') { v = METH[v] ? v : ''; if ((((AA.cmeth || {})[fid]) || '') === v) return; C.change('cable aerial or underground', function () { AA.cmeth = Object.assign({}, AA.cmeth); if (v) AA.cmeth[fid] = v; else delete AA.cmeth[fid]; if (!Object.keys(AA.cmeth).length) delete AA.cmeth; }, { say: 'Cable: ' + (v ? METH[v] : 'aerial or underground not known'), always: true }); return; } /* (stage 35, item 125) */
    if (a === 'cidfix') { cidSave(fid, v); return; } /* ((beta 7.72) the ID as the check has it) */
    if (a === 'st') return window.UIenc.setCabSt(fid, v); /* (Beta 7.34, item 64) */
    if (a === 'size' || a === 'fpt') {
      var say = a === 'size' ? 'Cable: ' + v + 'C' : v + ' fibers per buffer', R0 = C.runOfApp(fid);
      /* (stage 36, item 131) a CEF plan's UG cable: its size is the CEF's; its fibers per buffer kept with the splicing */
      if (R0 && R0.cef && a === 'size') { if (+v !== +R0.size) window.UI.toast('Its size is its CEF plan\'s UG cable' + (R0.cable ? ' (' + R0.cable + ')' : '') + ': change it in the CEF plan', 'bad'); return; }
      /* the app: written on its cable (RUN) as Route writes it (a new cable's type of that size; it may ask first); Undo writes back what it was */
      if (R0 && !R0.cef && C.appRun(fid) && C.canHost('setRun')) {
        var cur = a === 'size' ? +R0.size : (+R0.fpt || 12); if (+v === cur) return;
        var back = a === 'size' ? (R0.ex ? { size: +R0.size } : { cab: String(R0.cab || '') }) : { fpt: cur }, to = {}; to[a] = +v;
        C.change('cable ' + a, function () { if (ST.D.run && ST.D.run[fid]) { ST.D.run = Object.assign({}, ST.D.run); delete ST.D.run[fid]; } }, { say: say + ' (its RUN)', host: [C.op('run', fid, to, back)] });
        return;
      }
      C.change('cable ' + a, function () { ST.D.run = Object.assign({}, ST.D.run); ST.D.run[fid] = Object.assign({}, ST.D.run[fid]); ST.D.run[fid][a] = +v; }, { say: say }); return;
    }
    if (a === 'tube') { C.change('buffers in use', function () { var cur = tubesOf(fid).slice(), t = +v, i = cur.indexOf(t); if (i >= 0) cur.splice(i, 1); else cur.push(t); AA.tubes = Object.assign({}, AA.tubes); AA.tubes[fid] = cur.sort(function (x, y) { return x - y; }); }); return; }
    if (a === 'tbf') {
      if (v === 'spare') { ST.tbfAskC = fid; renderPanel(); return; } ST.tbfAskC = null;
      C.change('fibers in use: TBF', function () { AA.tbf = Object.assign({}, AA.tbf); if (v === 'off') delete AA.tbf[fid]; else { AA.tbf[fid] = { kind: 'active' }; AA.tubes = Object.assign({}, AA.tubes); if (AA.tubes[fid] == null) AA.tubes[fid] = []; } }, { say: v === 'off' ? 'TBF cleared' : 'TBF (Active): printed on the cable' }); return;
    }
    if (a === 'tbfset') { var n1 = Math.round(+(($('tbfC') || {}).value || 0)); if (!(n1 >= 1)) return; ST.tbfAskC = null; C.change('fibers: TBF spare', function () { AA.tbf = Object.assign({}, AA.tbf); AA.tbf[fid] = { kind: 'spare', n: n1 }; AA.tubes = Object.assign({}, AA.tubes); if (AA.tubes[fid] == null) AA.tubes[fid] = []; }, { say: 'TBF: ' + n1 + ' spare fibers to be used, spliced to the new fiber' }); return; }
    if (a === 'done') { if (AA.tubes[fid] == null) C.change('buffers in use', function () { AA.tubes = Object.assign({}, AA.tubes); AA.tubes[fid] = tubesOf(fid).slice(); }); openPanel('home'); return; }
  }
  /* (demo 2) a cable's ID (and an existing cable's leg as recorded): the same on all its pieces; a new cable's leg from the joins (L1 end to end,
     a branch L2…). The app: written on its RUN (setRun cid; an existing cable's leg with it, ID-L2); a cable added here: kept with the splicing */
  function cidSave(fid, val, leg) {
    var R = C.runOf(fid), v = String(val || '').trim().toUpperCase().replace(R && !R.ex ? /-L\d+$/i : /$^/, '');
    var R0 = C.runOfApp(fid);
    if (R0 && !R0.cef && C.appRun(fid) && C.canHost('setRun')) { /* ((stage 36, item 131) a CEF plan's UG cable: its ID kept with the splicing) */
      var id = leg ? C.cidOf(fid) : v, lg = leg ? v.replace(/^L?(\d+)$/, 'L$1') : C.clegOf(fid), full = (id + (R0.ex && id && lg ? '-' + lg : '')).slice(0, 24);
      if (leg && !id) { window.UI.toast('Type its cable ID first', 'bad'); return; }
      if (full === String(R0.cid || '').toUpperCase() && !((ST.A.cid || {})[fid] || (ST.A.cleg || {})[fid])) return;
      C.change(leg ? 'cable leg' : 'cable ID', function () { ['cid', 'cleg'].forEach(function (k) { if (ST.A[k] && fid in ST.A[k]) { ST.A[k] = Object.assign({}, ST.A[k]); delete ST.A[k][fid]; } }); },
        { say: 'Cable ID of RUN ' + (R0.n || fid) + ': ' + (full || 'TBF') + ' (its RUN)', only: true, host: full === String(R0.cid || '').toUpperCase() ? null : [C.op('run', fid, { cid: full }, { cid: String(R0.cid || '') })] });
      return;
    }
    C.change(leg ? 'cable leg' : 'cable ID', function () { if (leg) { ST.A.cleg = Object.assign({}, ST.A.cleg); var g = v.replace(/^L?(\d+)$/, 'L$1'); if (g) ST.A.cleg[fid] = g; else delete ST.A.cleg[fid]; } else { ST.A.cid = Object.assign({}, ST.A.cid); if (v) ST.A.cid[fid] = v; else delete ST.A.cid[fid]; } },
      { say: (C.cabOf(C.piecesOf(fid)[0].key) || {}).name ? 'It prints ' + (C.cabOf(C.piecesOf(fid)[0].key) || {}).name : 'Cable ID: TBF', only: true });
    var nmNow = (C.cabOf(C.piecesOf(fid)[0].key) || {}).name; if (nmNow) window.UI.toast('It prints ' + nmNow + ' on every piece');
  }

  function toggle(p) { if (p === 'miss') { ST.missOpen = !ST.missOpen; renderHead(); if (C.phone() && ST.missOpen && !ST.panelOn) { ST.panelOn = true; window.UI.sheetTo('half'); } /* ((beta 7.70) its list needs the room) */ var b = $('missBtn'); if (b) b.focus(); return; } if (p === 'strkm0') { C.change('straight splice every 2 km / 4 km', function () { delete ST.A.strKm; }); return; } var a = p.split(':'); if (a[0] === 'fold') { var m = { done: 'showDone', spare: 'showSpare', boq: 'showBoq' }[a[1]]; if (m) ST[m] = !ST[m]; } else if (a[0] === 'more') { ST.more2 = Object.assign({}, ST.more2); ST.more2[a[1]] = !ST.more2[a[1]]; } renderPanel(); }
  window.UIpanel = { cefMsg: cefMsg, cefMsgs: cefMsgs, elAct: elAct, tipsOn: tipsOn, follow: follow, setStrKm: setStrKm, more: more, itemHtml: itemHtml, toggle: toggle, renderPanel: renderPanel, renderHead: renderHead, openPanel: openPanel, goNext: goNext, items: items, counts: counts, qAct: qAct, legAct: legAct, fduAct: fduAct, cabAct: cabAct, cidSave: cidSave, liveOf: liveOf, tubesOf: tubesOf, top: top, legC: legC, FNAME: FNAME, FRGB: FRGB, paintMany: paintMany, pmTyped: pmTyped, napFix: napFix, napFrom: napFrom, boxPort: boxPort, napDel: napDel, pnRange: pnRange };
  function bindSpl() { if (window.UIspl) window.UIspl.bind(); if (window.UIbyp) window.UIbyp.bind(); if (window.UIterm) window.UIterm.bind(); bindPorts(); }
  function encHtml(id) { return window.UIspl ? window.UIspl.html(id) : ''; }
  /* (stage 39, item 149, the owner: "added a LCP 1:4 ... it does insert on the cable but does not appear on the splicing details") a NAP box on the
     cable (NAP 1x8, 1x16, Double NAP, LCP 1x4, Double LCP 2x1:8 ...): its kind and ID from the plan, the main passing through it, a fiber of the
     main dropped to each of its splitters (the app's choice: the next free fiber after this work's other drops; changed here, Undo), each
     splitter's outputs; removed from the plan too (its pole's NAP answer off, or its NAP record deleted), or from the splicing details only */
  function napLeg(id) { return (((ctx().basePlan || ctx().plan).legs || []).filter(function (l) { return l.id === 'n-' + id; })[0]) || null; }
  function napHtml(id) {
    var q = B().ptBy[id]; if (!q) return top('NAP box', 'not on the plan any more');
    var L = napLeg(id), fs = L && L.fibers && L.fibers.length ? L.fibers[L.fibers.length - 1] : null, ro = ST.viewOnly, home = L ? (L.a === id ? L.b : L.a) : '', hp = L ? (L.a === id ? L.portsB : L.portsA) || [] : [];
    var h = top(C.encWord(id), esc(C.encKind(id))), rec = C.showRec(id), sb = '';
    /* (stage 40, item 156) Show on the map and on the Drawing: its pin, or its pole (a pole's own box) */
    if (rec && C.canHost('showOnMap')) sb += '<button type="button" class="ib" data-map="' + esc(rec) + '" title="Show it on the map (the page closes, your work is kept)" aria-label="Show it on the map">' + ICO.pin + '</button>';
    if (rec && C.canHost('showOnDrawing')) sb += '<button type="button" class="ib" data-drw="' + esc(rec) + '" title="Show it on the Drawing (the page closes, your work is kept)" aria-label="Show it on the Drawing">' + ICO.draw + '</button>';
    if (sb) h = h.replace('</h3></div>', '</h3><span class="ptopb">' + sb + '</span></div>');
    var NS = ctx().napSrc || {}, src = (NS.src || {})[id] || '', ups = (NS.up || {})[id] || [];
    h += '<p class="lead"><small>A NAP box on the cable: the main passes through it; ' + (src ? (q.n > 1 ? 'its splitters take outputs' : 'its splitter takes an output') + ' of ' + esc(nm(src)) + '\'s splitter (an LCP feeds the NAP boxes after it on the cable), on the next free fiber after it' : 'a fiber of the main is dropped to ' + (q.n > 1 ? 'each of its ' + q.n + ' splitters' : 'its splitter') + ' (the app takes the next free fiber after this work\'s other drops' + (home ? ', from ' + esc(nm(home)) : '') + ')') + '. Its kind and ID come from the plan.</small></p>';
    h += '<div class="sec">' + (q.n > 1 ? 'Its splitters' : 'Its splitter') + '</div><div class="naps">';
    for (var i = 1; i <= q.n; i++) { var f = fs && fs.list ? fs.list[i - 1] : null;
      var feeds = q.lcp ? outsOf(id).filter(function (o) { return o.sp === i; }) : [];
      h += '<div class="napr" data-napi="' + i + '"><b>' + (q.n > 1 ? 'Splitter ' + i + ' · 1:' + q.ratio : 'Splitter 1:' + q.ratio) + '</b><span>In: ' + (f ? '<b class="mono">F' + f + '</b> of ' + esc(fs.cable && !/TBF/.test(fs.cable) ? fs.cable : C.cabSz(C.cabOf(fs.key)) || 'the main') + (hp[i - 1] ? ' · from ' + esc(nm(home)) + ' ' + boxPort(home, hp[i - 1]) : '') : 'not given yet (TBF)') + '</span><span>Out: P' + ((i - 1) * q.ratio + 1) + '-P' + (i * q.ratio) + ' (' + q.ratio + ' ports)</span>' +
        (feeds.length ? '<span class="napo">' + feeds.map(function (o) { return 'Out ' + o.o + ' → <b>' + esc(nm(o.box)) + '</b>'; }).join(' · ') + (feeds.length < q.ratio ? ' · ' + (q.ratio - feeds.length) + ' free' : '') + '</span>' : '') + '</div>'; }
    h += '</div>';
    if (!ro && fs && fs.list && fs.list.length) h += '<div class="sec">Its fiber' + (q.n > 1 ? 's' : '') + ' <small>dropped from the main</small></div><p class="lead"><small>The app\'s choice is F' + fr(fs.list) + '. Type another ' + (q.n > 1 ? 'first fiber of the main (the box takes ' + q.n + ' from it)' : 'fiber of the main') + '; Undo takes it back.</small></p>' +
      '<div class="napfx"><label>' + (q.n > 1 ? 'First fiber' : 'Fiber') + ' <input type="number" inputmode="numeric" min="1" max="' + (C.cabOf(fs.key) || {}).size + '" id="napFib" data-nap="' + esc(id) + '" value="' + fs.list[0] + '" aria-label="' + esc(nm(id) + ': the first fiber of the main dropped to it') + '"></label>' + ((ST.A.legs || {})['n-' + id] && ST.A.legs['n-' + id].fix ? '<button type="button" class="chip sm" data-xf="napauto" data-v="' + esc(id) + '" title="Back to the app\'s choice (the next free fiber)">The app\'s choice</button>' : '') + '</div>';
    /* (stage 40, item 153) a NAP box after an LCP: which feeds it (the app's choice: the nearest LCP before it with an output free), changed here */
    if (!q.lcp && (ups.length || src)) {
      var cur = (ST.A.napFrom || {})[id] || '', opt = function (v, t) { return '<option value="' + esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + esc(t) + '</option>'; };
      h += '<div class="sec">Fed from</div><p class="lead"><small>An LCP before it on the cable can feed it (an output of the LCP\'s splitter), or it takes its own fiber of the main. Undo takes a change back.</small></p>' +
        '<div class="napfx"><label>From <select id="napFrom" data-nap="' + esc(id) + '"' + (ro ? ' disabled' : '') + ' aria-label="' + esc(nm(id) + ': what feeds it') + '">' + opt('', 'The app\'s choice' + (!cur ? ' (' + (src ? nm(src) : 'its own fiber') + ')' : '')) + opt('home', 'Its own fiber of the main') +
        ups.map(function (l) { return opt(l, nm(l) + ' (an output of its splitter)'); }).join('') + '</select></label></div>';
    }
    if (!ro) h += '<div class="btnrow delrow"><button type="button" class="btn sm bad-o" data-xf="napdel" data-v="' + esc(id) + '" title="Remove it from the plan too (asked), or from the splicing details only">Remove…</button></div>';
    return h;
  }
  /* (stage 40, item 153) a box's port in words: an LCP's or NAP box's S1 IN, S1 OUT 2 (its outputs after its inputs), else P<n> */
  function boxPort(id, k) { var q = B().ptBy[id]; if (!q || q.type !== 'nap') return 'P' + k; var n = q.n || 1, r = q.ratio || 8; return k <= n ? 'S' + k + ' IN' : 'S' + Math.ceil((k - n) / r) + ' OUT ' + ((k - n - 1) % r + 1); }
  /* the NAP boxes an LCP's outputs feed: [{ box, sp: its splitter, o: the output }] */
  function outsOf(id) { var q = B().ptBy[id], src = (ctx().napSrc || {}).src || {}, o = []; if (!q) return o; var n = q.n || 1, r = q.ratio || 8;
    Object.keys(src).forEach(function (b) { if (src[b] !== id) return; var L = napLeg(b), ps = L ? (L.a === id ? L.portsA : L.portsB) || [] : []; ps.forEach(function (k) { if (k > n) o.push({ box: b, sp: Math.ceil((k - n) / r), o: (k - n - 1) % r + 1 }); }); });
    return o.sort(function (a, b) { return a.sp - b.sp || a.o - b.o; }); }
  /* what feeds a NAP box after an LCP: v '' the app's choice, 'home' its own fiber of the main, or an LCP before it (A.napFrom) */
  function napFrom(id, v) {
    var q = B().ptBy[id]; if (!q || q.lcp) return false; var cur = (ST.A.napFrom || {})[id] || ''; if (v === cur) return false;
    return C.change('what feeds ' + nm(id), function () { var A0 = ST.A, o = Object.assign({}, A0.napFrom); if (v) o[id] = v; else delete o[id]; if (Object.keys(o).length) A0.napFrom = o; else delete A0.napFrom; },
      { say: nm(id) + ': ' + (v === 'home' ? 'its own fiber of the main' : v ? 'fed from ' + nm(v) : 'fed as the app chooses') + ' · Undo takes it back', always: true });
  }
  /* its fibers set by hand on every piece of its cable its leg runs on (from first fiber v, as many as its splitters); '' : the app's choice */
  function napFix(id, v) {
    var L = napLeg(id), q = B().ptBy[id]; if (!L || !q || !L.fibers.length) return false; var last = L.fibers[L.fibers.length - 1], fid = (C.cabOf(last.key) || {}).fid, n = +v, sz = (C.cabOf(last.key) || {}).size || 0;
    if (v !== '' && !(n >= 1 && n + q.n - 1 <= sz)) { toastP('Not changed: ' + (sz ? 'the main has ' + sz + ' fibers' : 'not a fiber'), 'bad'); return false; }
    return C.change('fiber dropped at ' + nm(id), function () { var A0 = ST.A; A0.legs = Object.assign({}, A0.legs); var g = Object.assign({}, A0.legs['n-' + id]), fx = Object.assign({}, g.fix);
      L.fibers.forEach(function (x) { if ((C.cabOf(x.key) || {}).fid !== fid) return; if (v === '') delete fx[x.key]; else fx[x.key] = n; });
      if (Object.keys(fx).length) g.fix = fx; else delete g.fix; if (Object.keys(g).length) A0.legs['n-' + id] = g; else delete A0.legs['n-' + id]; },
      { say: nm(id) + ': ' + (v === '' ? 'its fiber' + (q.n > 1 ? 's' : '') + ' the app\'s choice again' : 'F' + fr(Array.apply(null, Array(q.n)).map(function (x, k) { return n + k; })) + ' of the main dropped to it') + ' · Undo takes it back', always: true });
  }
  /* removed: from the plan too (asked first, as a closure is: item 146), or from the splicing details only (A.hide, Bring back) */
  function napDel(id) {
    var q = B().ptBy[id]; if (!q) return; var rec = String(q.src || '').split(':'), pole = q.pole, box = rec[1] === 'nap2' ? 'nap2' : 'nap', how = q.pin ? 'its NAP record deleted' : 'the ' + (q.where && q.where !== 'Pole' ? String(q.where).toLowerCase() : 'pole') + '\'s ' + (box === 'nap2' ? 'second NAP' : 'NAP') + ' off';
    var hide = function () { C.change('removed from the splicing details: ' + nm(id), function () { ST.A.hide = Object.assign({}, ST.A.hide); ST.A.hide[id] = true; }, { say: 'Removed from the splicing details: ' + nm(id) + ' (the survey\'s record unchanged; Bring back on the Splicing page) · Undo brings it back', always: true }); window.UIpanel.openPanel('home'); };
    var plan = function () { C.change('removed from the plan: ' + nm(id), function () { }, { say: 'Removed from the plan: ' + nm(id) + ' (' + how + ') · the main goes on through its pole · Undo brings it back', always: true, host: [C.op('plan', pole, { act: 'off', type: 'nap', box: box, pin: q.pin ? q.src : '' }, null)] }); window.UIpanel.openPanel('home'); };
    if (!C.canHost('planEdit') || !C.appRec(pole)) { window.UIdd.ask('Remove <b>' + esc(nm(id)) + '</b> from the splicing details? The survey\'s record stays as it is. Undo brings it back.', 'Remove from the splicing details', hide, { bad: true, title: 'Remove?' }); return; }
    window.UIdd.ask('Remove ' + esc(q.lcp ? 'LCP' : 'NAP box') + ' <b>' + esc(nm(id)) + '</b> (' + esc(q.kind) + ') from the plan too? Its record changes as on the plan: ' + esc(how) + '; the map, the Drawing and the BOQ follow, and the main goes on through its pole here. Or remove it from the splicing details only (the plan unchanged). Undo brings it back.',
      'Remove from the plan', plan, { bad: true, title: 'Remove ' + esc(nm(id)) + ' from the plan too?', alt: { label: 'Only from the splicing', fn: hide, title: 'Left out of the splicing details only: the plan, its records and the map unchanged (Bring back on the Splicing page)' } });
  }
})();
