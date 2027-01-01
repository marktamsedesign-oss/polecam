/* Ask & Draw: an ODF's or a dummy NAP's terminations (stage 29, item 74), as the closure's LEFT ⇄ RIGHT shows its splices.
   The owner: "on the odf or the NAP, can you create a termination connection as shown on the photo1 but with minor changes, on the odf or
   dummy nap we are terminating(splicing) fiber to pigtails in which these pigtails end are the ports of that odf or dummy nap. This is vital as
   some odf is connected to 2 different cables terminating on different pigtails. Or some pigtails was not terminated ... Add also a button that
   allow to auto straight splice the odf to its single fiber, or auto splice the odf each half to 2 fiber and allow 3rd option to be freely set
   by the user ... Add also a indication on the ports that aside from live ports, there will be a reserve ports or a broken ports or
   unterminated ports".
   The cables arriving on the left, each by buffer (stage 30, item 81: folded or opened like the closure's page, a heading block per cable
   saying where it goes); the pigtails P1..Pn on the right by 12 (n: the ODF's size, a dummy NAP's pigtails) under the FDU's ID, or another
   cable arriving (a fiber to fiber join in the ODF). A tap on a fiber then a pigtail (or a drag) terminates it there. Kept in
   A.term[id] = { mode: 'straight' | 'halves' | 'free', map: [{ k: cable end, f, p }], ff: [{ a: { k, f }, b: { k, f } }], pst: { port:
   'reserve' | 'broken' } }; none: as the app sets them (today's live ports terminated on their own fibers). The engine prints them ([E40]). */
(function () {
  'use strict';
  /* ((beta 8.1, the owner, 31 Dec 2026: "on the ODF for termination, can we make the fiber to port termination and deletion be the same with the Access/Core?") one screen for the three network types: on the ODN's page UItermCore (modules/odn/odfterm.js) stands for UIcore, with
     JC (the cables at the ODF), panel (draws it again), oneByOne(id, cable) (the words of a cable whose ports were set one by one) and, where an ODN says it in its own words: termWords, portSay(id, port, state), fibSay(cable, fiber), offSay(ports), selMore(id, port, its fiber), note(id), head(id, n), noJoin (no fiber to fiber join in the ODF)) */
  var OV = window.UIodf, VM = null; /* (VM: the terminations after the orders before this one of a typed line: { id, map, ff }) */
  var C = window.UItermCore || window.UIcore, ST = C.ST, esc = C.esc, SP = C.SP, nm = C.ptName, JC = C.JC || window.UIjoinCore, PN = function () { return C.panel || window.UIpanel; };
  var ctx = function () { return ST.ctx; };
  var G = { W: 360, col: 150, row: 18, top: 10 }, PG = 12, EXB = '#1f5fd6', NWR = '#d71920';
  var fr = function (a, p) { return SP.fmtRanges(a, p || ''); };
  var site = function (id) { var s = ctx() && ctx().plan && ctx().plan.sites; return s && s.get ? s.get(id) || null : null; };
  var endsAt = function (id) { return (JC.netOf(ctx().B).at.get(id) || []).slice(); };
  var pcOf = function (k) { return JC.netOf(ctx().B).byK.get(k) || null; };
  /* a cable in words: its ID, else its size (stage 35, item 125: with AE or UG when known) */
  var szW = function (k) { var p = pcOf(k), c = C.cabOf(k) || {}; return p ? p.size + 'C ' + (p.status === 'existing' ? 'existing' : 'new') + (c.meth ? ' ' + c.meth : '') : ''; };
  var cabW = function (k) { var p = pcOf(k), c = C.cabOf(k) || {}; return p ? (c.name || szW(k)) : k; };
  function nPig(id) { if (C.ptType(id) === 'dnap') return window.UIenc.pigN(id) || 0; var s = site(id); return s ? s.cap || 0 : 0; }
  function T0(id) { var t = (ST.A.term || {})[id]; return t && typeof t === 'object' ? t : {}; }
  /* the terminations now: as set, else as the app sets them (the engine's windows) */
  function curMap(id) {
    if (VM && VM.id === id) return VM.map.map(function (e) { return { k: e.k, f: +e.f, p: +e.p }; }); var t = T0(id); if (Array.isArray(t.map)) return t.map.map(function (e) { return { k: e.k, f: +e.f, p: +e.p }; });
    var s = site(id), o = []; if (s) (s.term || []).forEach(function (w) { w.fibers.forEach(function (f, i) { o.push({ k: w.c.key, f: f, p: w.ports[i] }); }); });
    return o;
  }
  function liveSet(id) { var v = (ST.A.live || {})[id]; return typeof v === 'string' && /^[\d,\s-]+$/.test(v) && v.trim() ? SP.parseRanges(v) : []; }
  function workSet(id) { var s = site(id), o = []; if (s) (s.ends || []).forEach(function (e) { (e.ports || []).forEach(function (q) { if (q != null) o.push(q); }); }); return o; }
  /* a port's state: live, this work's, reserve, broken, unterminated, vacant */
  function stateOf(id, p, M) {
    var ps = T0(id).pst || {}; if (ps[p] === 'broken') return 'broken'; if (ps[p] === 'reserve') return 'reserve';
    if (workSet(id).indexOf(p) >= 0) return 'work'; if (liveSet(id).indexOf(p) >= 0) return 'live';
    return (M || curMap(id)).some(function (e) { return e.p === p; }) ? 'vacant' : 'unterm';
  }
  var WORD = { live: 'live', work: 'this work\'s', reserve: 'reserve', broken: 'broken', unterm: 'unterminated', vacant: 'vacant' }; if (C.termWords) Object.keys(C.termWords).forEach(function (k) { WORD[k] = C.termWords[k]; });
  /* (stage 33, item 105, the owner: "On the odf/dummy NAP ports details please allow user to add: 1. reserve: site and project details it is
     reserved for 2. BROKEN: how many meters and remarks") a reserve port's site and project, a broken port's metres to the break and its
     remarks: A.term[id].pn = { port: { site, siteId, project, date } (item 109) | { m, rem } }, kept with its state (pst); a port no longer reserve (or broken) drops them.
     Under the port grid, a row per run of ports with the same state and details (P13-16 · Reserved · site · project), typed in place; a
     tap on such a port in the grid (or a pigtail on the drawing) goes to its row. The detailed drawing lists them beside the ODF (PORT NOTES) */
  /* (stage 34, item 109, the owner: "for the Reserve ports: put Site Details and Reserve date (planning to have a common tracker to trace this
     ODF, CLOSURES and so on)") a reserve port's note: { site: its site's name, siteId: its site ID (PLA ID), project, date: YYYY-MM-DD } (an
     older note's proj read as its project, written as project when changed). One plain shape, the same for any port that may be reserved
     later (a closure's too), for a tracker to read across the ODFs and NAPs */
  var PNF = { reserve: ['site', 'siteId', 'project', 'date'], broken: ['m', 'rem'] };
  var PNL = { site: 'Site name', siteId: 'Site ID / PLA ID', project: 'Project', date: 'Reserve date', m: 'Break at (m)', rem: 'Remarks' };
  var isDate = function (v) { return /^\d{4}-\d{2}-\d{2}$/.test(String(v || '')); };
  /* (stage 35, item 120, the owner: "reserve date will be automatically capture on the background. no user can edit it. it will capture during
     reserve port selected") the day a port is set reserve: the device's own date (YYYY-MM-DD, local), kept in its details (pn[port].date). Set
     only when the port becomes reserve (re-saving or editing its site or project keeps it; reserve again after vacant: that day). A port
     reserved before this (no date kept) stays without one: the page cannot know the day; a date typed before is kept */
  function today() { var d = new Date(), z = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); }
  function pstOf(id) { return T0(id).pst || {}; }
  function pnOf(id) { return T0(id).pn || {}; }
  var fmtM = function (m) { var n = +m; return (isFinite(n) ? n.toLocaleString('en-US', { maximumFractionDigits: 1 }) : String(m)) + ' m'; };
  function pnPick(st, d) { var o = {}; (PNF[st] || []).forEach(function (k) { o[k] = d && d[k] != null && d[k] !== '' ? d[k] : ''; }); if (st === 'reserve' && o.project === '' && d && d.proj != null && d.proj !== '') o.project = d.proj; return o; }
  /* its details in words ('' when none): "reserved for SAMPLE SITE / SAMPLE PROJECT", "break at 1,250 m · cut near pole 12" */
  function noteTxt(id, p) { var st = pstOf(id)[p], d = pnPick(st, pnOf(id)[p]);
    if (st === 'reserve') { var sn = d.site && d.siteId ? d.site + ' (' + d.siteId + ')' : d.site || d.siteId, w = [sn, d.project].filter(Boolean).join(' / '); return w || d.date ? 'reserved' + (w ? ' for ' + w : '') + (d.date ? ' · ' + d.date : '') : ''; }
    if (st === 'broken') return [d.m !== '' ? 'break at ' + fmtM(d.m) : '', d.rem].filter(Boolean).join(' · ');
    return ''; }
  function stInto(t, L) { var day = today(); t.pst = Object.assign({}, t.pst); t.pn = Object.assign({}, t.pn); L.forEach(function (q) { q.L.forEach(function (p) { var was = t.pst[p] || ''; if (was !== (q.st || '')) delete t.pn[p]; if (q.st) t.pst[p] = q.st; else delete t.pst[p]; if (q.st === 'reserve' && was !== 'reserve') t.pn[p] = { date: day }; }); }); if (!Object.keys(t.pn).length) delete t.pn; if (!Object.keys(t.pst).length) delete t.pst; }
  /* ports set reserve, broken or '' (neither: live or vacant), one step (Undo); also(t, A): more in the same step (the live ports) */
  function setPst(id, ports, st, say, also) {
    return C.change('port state at ' + nm(id), function () { var A = ST.A; A.term = Object.assign({}, A.term); var t = Object.assign({}, A.term[id]); stInto(t, [{ L: ports, st: st }]); /* (item 120) */ A.term[id] = t; if (also) also(A); }, { say: say, always: true }); /* (stage 35, item 126: said each time, a port tapped answered) */
  }
  /* a detail typed for a run of ports (all of them; one port alone: its own row) */
  function pnSet(id, ports, k, v) {
    var ps = pstOf(id); v = String(v == null ? '' : v).trim();
    if (k === 'm' && v !== '') { var n = +v.replace(/,/g, ''); v = isFinite(n) && n >= 0 ? Math.round(n * 10) / 10 : ''; }
    /* (stage 39, item 151, the owner: "add how to delete reservation or to update it") its date changeable too: set by the page when reserved
       (item 120), changed here when it was another day (a date, or none) */
    if (k === 'date' && v !== '' && !isDate(v)) return false;
    ports = ports.filter(function (p) { return (PNF[ps[p]] || []).indexOf(k) >= 0; }); if (!ports.length) return false;
    var cur = function (p) { var o = pnPick(ps[p], pnOf(id)[p]); return o[k] == null ? '' : String(o[k]); };
    if (ports.every(function (p) { return cur(p) === String(v); })) return false;
    var lab = { site: 'reserved for (site name)', siteId: 'site ID / PLA ID', project: 'reserved for (project)', date: 'reserve date', m: 'break at', rem: 'remarks' }[k];
    return C.change('port details at ' + nm(id), function () { var A = ST.A; A.term = Object.assign({}, A.term); var t = Object.assign({}, A.term[id]); t.pn = Object.assign({}, t.pn);
      ports.forEach(function (p) { var o = Object.assign({}, t.pn[p]); if (o.proj != null) { if (o.project == null || o.project === '') o.project = o.proj; delete o.proj; } /* (an older note: its project as project) */ if (v === '') delete o[k]; else o[k] = v; if (Object.keys(o).length) t.pn[p] = o; else delete t.pn[p]; });
      if (!Object.keys(t.pn).length) delete t.pn; A.term[id] = t; if (ST.pnFocus && ST.pnFocus.id === id) ST.pnFocus = { id: id, p: ST.pnFocus.p }; }, { say: nm(id) + ' ' + fr(ports, 'P') + ', ' + lab + ': ' + (v === '' ? 'none' : k === 'm' ? fmtM(v) : v) }); /* ((item 151) Only P29 typed: its details say which row it is in; made the same as its neighbours', it joins them) */
  }
  /* (stage 39, item 151) two reservations side by side (or two broken runs) made one: the second takes the first's details (site, site ID, project,
     date; a break's metres and remarks), one step */
  function pnJoin(id, La, Lb) {
    var ps = pstOf(id), st = ps[La[0]]; if (!st || Lb.some(function (p) { return ps[p] !== st; })) return false; var d = pnPick(st, pnOf(id)[La[0]]), all = La.concat(Lb).sort(function (x, y) { return x - y; });
    return C.change('port details at ' + nm(id), function () { var A = ST.A; A.term = Object.assign({}, A.term); var t = Object.assign({}, A.term[id]); t.pn = Object.assign({}, t.pn);
      Lb.forEach(function (p) { var o = {}; Object.keys(d).forEach(function (k) { if (d[k] !== '' && d[k] != null) o[k] = d[k]; }); if (Object.keys(o).length) t.pn[p] = o; else delete t.pn[p]; });
      if (!Object.keys(t.pn).length) delete t.pn; A.term[id] = t; if (ST.pnFocus && ST.pnFocus.id === id && ST.pnFocus.one) ST.pnFocus = null; }, { say: nm(id) + ' ' + fr(all, 'P') + ': one ' + (st === 'reserve' ? 'reservation' : 'broken run') + ' now (' + fr(Lb, 'P') + ' takes ' + fr(La, 'P') + '\'s details) · Undo splits them again', always: true });
  }
  /* the rows: runs of ports with the same state and details (the port tapped last on its own when asked: Only P14) */
  function pnRow(id, L, st, d, o) {
    o = o || {}; var rg = fr(L, 'P'), ro = !!ST.viewOnly;
    /* (stage 34, items 108, 109) each detail named over its own box: a reserve's site name, site ID (PLA ID), project and reserve date (stage 35,
       item 120: as words, the day it was reserved); a broken port's break (metres) and remarks */
    var inp = function (k, ph, ty, opt) { var v = d[k] == null ? '' : String(d[k]), t = ty === 'num' ? ' type="number" inputmode="decimal" min="0" step="any"' : ty === 'date' ? ' type="date"' : ' type="text"';
      return '<label class="pf' + (ty === 'date' ? ' pd' : '') + '"><span>' + esc(PNL[k]) + '</span><input' + t + ' data-pn="' + k + '" value="' + esc(v) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + ' aria-label="' + esc(rg + ' ' + PNL[k]) + '"' + (v || opt ? '' : ' class="need"') + (ro ? ' disabled' : '') + '></label>'; };
    /* (item 120) the reserve date as words: set by the page, not a box */
    /* (stage 39, item 151) ... and Change beside it: a date box in its place (another day, or none), kept when picked */
    var ed = !ro && ST.pnEdit && ST.pnEdit.id === id && ST.pnEdit.L === fr(L) ? ST.pnEdit.k : '';
    var dt = function () { if (ed === 'date') return inp('date', '', 'date', 1); var v = isDate(d.date) ? d.date : ''; return '<span class="pf pd pdt"><span>' + esc(PNL.date) + '</span><span class="dtw"><span class="dtv' + (v ? '' : ' none') + '" aria-label="' + esc(rg + ' ' + PNL.date + ': ' + (v || 'not recorded')) + '">' + (v ? 'Reserved on ' + esc(v) : 'Not recorded') + '</span>' +
      (ro ? '' : '<button type="button" class="chip xs pdc" data-el="pnedit" data-v="date:' + esc(fr(L)) + '" title="Change the day ' + esc(rg) + ' was reserved" aria-label="' + esc(rg + ': change its reserve date') + '">Change</button>') + '</span></span>'; };
    var empty = (PNF[st] || []).every(function (k) { return k === 'date' || d[k] === '' || d[k] == null; });
    /* (stage 39, item 151, the owner: "add how to delete reservation or to update it or to remove others like active, broken") its ports typed in
       place (more or fewer: P25-30), its date changeable (Reserved on), Remove reservation (Not broken: repaired), and Join as P25-29 beside the
       run before it of the same kind; each one step (Undo) */
    var rgIn = ro ? '<span class="pk mono">' + esc(rg) + '</span>' : ed === 'rg' ? '<input type="text" class="pk mono prg" data-pnrg="1" value="' + esc(rg) + '" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done" aria-label="' + esc(rg + ': its ports (type more or fewer, e.g. P25-30)') + '" title="Its ports: type more or fewer (P25-30)">'
      : '<button type="button" class="pk mono prgb" data-el="pnedit" data-v="rg:' + esc(fr(L)) + '" title="Change its ports: type more or fewer (P25-30)" aria-label="' + esc(rg + ': change its ports') + '">' + esc(rg) + '</button>';
    var acts = ro ? '' : (o.join ? '<button type="button" class="chip xs" data-el="pnjoin" data-v="' + esc(o.join) + '" data-w="' + esc(fr(L)) + '" title="One ' + (st === 'reserve' ? 'reservation' : 'broken run') + ': ' + esc(fr(L, 'P')) + ' takes the details of the one before it">Join as ' + esc(fr(SP.parseRanges(o.join).concat(L), 'P')) + '</button>' : '') +
      '<button type="button" class="chip xs pnoff" data-el="pnoff" data-v="' + esc(fr(L)) + '" data-st="' + st + '" title="' + esc(rg) + (st === 'reserve' ? ' back to vacant (its details go; Undo brings them back)' : ' repaired: back to vacant') + '">' + (st === 'reserve' ? 'Remove reservation' : 'Not broken') + '</button>';
    return '<div class="pnr ' + st + (o.on ? ' on' : '') + (empty ? ' todo' : '') + '" data-pnr="' + esc(fr(L)) + '" data-pid="' + esc(id) + '">' + rgIn + '<span class="pw">' + (st === 'reserve' ? 'Reserved' : 'Broken') + '</span><span class="pi">' +
      (st === 'reserve' ? inp('site', 'Its site\'s name', 'text') + inp('siteId', 'e.g. PLA-0000', 'text', 1) + inp('project', 'Project name', 'text') + dt() : inp('m', 'Metres', 'num') + inp('rem', 'Remarks', 'text')) + '</span>' + (o.one ? '<button type="button" class="chip xs" data-el="pnone" data-v="' + o.one + '" title="Its own details: this port alone">Only P' + o.one + '</button>' : '') + acts + '</div>';
  }
  function pnRows(id, n) {
    var ps = pstOf(id), pn = pnOf(id), F = ST.pnFocus && ST.pnFocus.id === id ? ST.pnFocus : null, G = [], g = null;
    for (var p = 1; p <= n; p++) { var st = ps[p]; if (st !== 'reserve' && st !== 'broken') { g = null; continue; }
      var d = JSON.stringify(pnPick(st, pn[p])), solo = !!(F && F.one && F.p === p);
      if (g && g.st === st && g.d === d && g.L[g.L.length - 1] === p - 1 && !g.solo && !solo) g.L.push(p); else { g = { st: st, d: d, L: [p], solo: solo }; G.push(g); } }
    if (!G.length) return '';
    return '<div class="pnotes" role="group" aria-label="Reserved and broken ports: their details">' + G.map(function (q, i) { var on = !!(F && q.L.indexOf(F.p) >= 0), pv = G[i - 1], jn = pv && pv.st === q.st && pv.L[pv.L.length - 1] + 1 === q.L[0] ? fr(pv.L) : '';
      return pnRow(id, q.L, q.st, JSON.parse(q.d), { on: on, one: on && !F.one && q.L.length > 1 ? F.p : 0, join: jn }); }).join('') + '</div>';
  }
  /* a typed detail: kept once the box is left (Tab goes on to the next box, kept too) */
  function pnBind() {
    var pb = document.getElementById('pbody'); if (!pb || pb._pn) return; pb._pn = 1;
    pb.addEventListener('change', function (e) { var el = e.target, k = el && el.getAttribute && el.getAttribute('data-pn'), row = k && el.closest('[data-pnr]'); if (!row) return;
      var id = row.getAttribute('data-pid'), L = SP.parseRanges(row.getAttribute('data-pnr')), v = el.value;
      if (k === 'date') { ST.pnEdit = null; if (!pnSet(id, L, k, v)) back1(); return; }
      setTimeout(function () { var nx = document.activeElement, nk = nx && nx.getAttribute && nx.getAttribute('data-pn'), nr = nk && nx.closest('[data-pnr]'), keep = nr ? { p: SP.parseRanges(nr.getAttribute('data-pnr'))[0], k: nk } : null;
        if (!pnSet(id, L, k, v) || !keep) return;
        var r2 = Array.prototype.filter.call(document.querySelectorAll('#pbody [data-pnr]'), function (r) { return SP.parseRanges(r.getAttribute('data-pnr')).indexOf(keep.p) >= 0; })[0], f2 = r2 && r2.querySelector('[data-pn="' + keep.k + '"]');
        if (f2) try { f2.focus({ preventScroll: true }); } catch (x) { /* none */ } }, 0); });
    /* ((stage 39, item 151) a card's ports typed (more or fewer) or its date picked: kept, the card back to words; left unchanged or Escape: back) */
    var back = function () { if (!ST.pnEdit) return; ST.pnEdit = null; if (PN()) { var sc = pb.scrollTop; PN().renderPanel(); pb.scrollTop = sc; } };
    pb.addEventListener('change', function (e) { var el = e.target, row = el && el.getAttribute && el.getAttribute('data-pnrg') && el.closest('[data-pnr]'); if (!row || !PN() || !PN().pnRange) return;
      var id = row.getAttribute('data-pid'), L = SP.parseRanges(row.getAttribute('data-pnr')); ST.pnEdit = null; PN().pnRange(id, L, el.value); if (document.body.contains(el)) back1(); /* (not changed, or asked first: its words again) */ });
    var back1 = function () { ST.pnEdit = { k: '' }; back(); };
    pb.addEventListener('focusout', function (e) { var el = e.target; if (el && el.getAttribute && el.getAttribute('data-pnrg')) setTimeout(function () { if (ST.pnEdit && ST.pnEdit.k === 'rg' && document.activeElement !== el) back(); }, 0); });
    pb.addEventListener('keydown', function (e) { var el = e.target; if (!el || !el.getAttribute) return; var ok = el.getAttribute('data-pn') || el.getAttribute('data-pnrg');
      if (e.key === 'Escape' && ok && ST.pnEdit && (el.getAttribute('data-pnrg') || el.getAttribute('data-pn') === 'date')) { e.preventDefault(); back(); return; }
      if (e.key === 'Enter' && ok) { e.preventDefault(); el.blur(); } });
  }
  /* (for the trace, item 73) the port a fiber is terminated on at a site (null: none; undefined: not known), and the fiber on a port */
  function portOf(id, k, f) { var s = site(id); if (!s) return undefined; var M = curMap(id), e = M.filter(function (q) { return q.k === k && q.f === +f; })[0]; return e ? e.p : null; }
  function fiberOf(id, p) { var s = site(id); if (!s) return null; var e = curMap(id).filter(function (q) { return q.p === +p; })[0]; return e ? { k: e.k, f: e.f } : false; }
  function ffNow(id) { return (VM && VM.id === id ? VM.ff : T0(id).ff) || []; } /* the fibers spliced to another cable's in the ODF */
  function ffOf(id, k, f) { var j = ffNow(id).filter(function (q) { return (q.a.k === k && +q.a.f === +f) || (q.b.k === k && +q.b.f === +f); })[0]; return j ? (j.a.k === k && +j.a.f === +f ? j.b : j.a) : null; }

  function xOf(id) {
    var X = ST.termX = ST.termX || {}, E = endsAt(id); if (!X[id]) X[id] = { k: '', lp: 1, rp: 1, rk: '', pick: null, sel: null };
    var x = X[id]; if (!E.some(function (p) { return p.key === x.k; })) x.k = E.length ? (E.filter(function (p) { return p.status === 'existing'; })[0] || E[0]).key : '';
    if (x.rk && !E.some(function (p) { return p.key === x.rk; })) x.rk = '';
    if (x.rk && x.rk === x.k) { var o2 = E.filter(function (p) { return p.key !== x.rk; })[0]; if (o2) x.k = o2.key; else x.rk = ''; }
    return x;
  }
  /* (stage 30, item 81, the owner: "allow the same setup as the photo3 in splicing that fibers is collapsible by buffer ... instead of fiber
     range and port range on top, it would be beneficial if it tells the cable id + details it is pointing to and FDU ID + labels") as the
     closure's page: on the left each cable (one block each), its fibers by buffer, a tap folds or opens one; on the right the pigtails by 12
     (or the other cable's buffers); a termination to a folded buffer or group drawn as one band with how many */
  var HD = 22, TIA = function (t) { return SP.FIBER[(t - 1) % 12]; };
  var leftOf = function (id, x) { return endsAt(id).filter(function (p) { return p.key !== x.rk; }); };
  var tubesOf = function (size, per) { var o = []; for (var t = 1; (t - 1) * per < size; t++) o.push({ t: t, f0: (t - 1) * per + 1, f1: Math.min(size, t * per) }); return o; };
  function opOf(x, k, first) { x.op = x.op || {}; if (!x.op[k]) { x.op[k] = {}; if (first) x.op[k][1] = 1; } return x.op[k]; }
  /* a cable end's words: its ID, what it is, where the cable goes from here (its far end, the points it passes on the way); several cables
     here: each a number (1, 2 …) on its heading, its buffers and its pigtails */
  /* (beta 8.2) a cable's letter at the ODF: A, B, C as at a closure, the same in the picture of its cable entry, its row and the list */
  function letOf(id, k) { var i = endsAt(id).map(function (p) { return p.key; }).indexOf(k); return i < 0 ? '' : OV.letter(i); }
  function leadOf(id, k, x) {
    var net = JC.netOf(ctx().B), p = pcOf(k), cur = id, q = p, path = [], seen = {}; if (!p) return { tag: '', txt: '', what: '' }; seen[k] = 1;
    for (var g = 0; g < 400 && q; g++) { var nx = q.from === cur ? q.to : q.from; path.push(nx); cur = nx; q = p.fid ? (net.at.get(cur) || []).filter(function (o) { return !seen[o.key] && o.fid === p.fid; })[0] : null; if (q) seen[q.key] = 1; }
    var N = path.map(nm), via = N.slice(0, -1), Lc = x ? leftOf(id, x) : [], i = Lc.map(function (o) { return o.key; }).indexOf(k);
    return { tag: Lc.length > 1 && i >= 0 ? letOf(id, k) : '', txt: '→ ' + N[N.length - 1] + (via.length ? ' (via ' + (via.length > 3 ? via.slice(0, 3).join(', ') + ' +' + (via.length - 3) : via.join(', ')) + ')' : ''), what: cabW(k) === szW(k) ? '' : szW(k) };
  }
  function jLit(id, x, k, f) { var j = x.rk && x.jsel; if (!j) return false; var o = ffOf(id, j.k, j.f); return (j.k === k && j.f === f) || (!!o && o.k === k && +o.f === f); } /* (the splice picked: both its fibers ringed) */
  /* (beta 8.3, the owner: "allow it to be set anywhere, on the closure details, on the ODF details, by clicking the fiber we can tag it broken") a fiber of a cable here tagged broken, at either end of the cable (fibtag.js) */
  var FB = function () { return window.UIfib && window.UIfib.host ? window.UIfib : null; }, brkAt = function (k, f) { var b = FB(), m = b && b.host.mark(k, f); return m && m.st === 'broken' && !m.port ? m : null; };
  var brkX = function (cx, cy) { return '<path class="mkx" d="M' + (cx - 7) + ' ' + (cy + 5) + 'L' + (cx + 7) + ' ' + (cy - 5) + '"/>'; };
  function svg(id, x, Mo) {
    var n = nPig(id), M = Mo || curMap(id), R = x.rk ? pcOf(x.rk) : null, Lc = leftOf(id, x); if (!Lc.length) return '';
    var lx = G.col - 10, rx = G.W - G.col + 10, mx = (lx + rx) / 2, y = G.top, lp = {}, lo = {}, rows = [], o = [];
    /* (item 139) picked several: each picked row lit; in Pick several a box on each buffer's (or 12 pigtails') heading picks it whole */
    var pm = !!(x.ms && x.ms.on) && !R, ms = !R && x.ms ? x.ms : null, isP = function (sd, k, q) { return !!ms && ms.side === sd && (sd === 'R' || ms.k === k) && !!ms.set[q]; };
    var box = function (a, k, v, bx, by, nIn, nAll) { var c = !nIn ? '' : nIn === nAll ? ' all' : ' some'; return '<g class="msb' + c + '" data-tm="' + a + '"' + (k ? ' data-k="' + esc(k) + '"' : '') + ' data-v="' + v + '" role="checkbox" aria-checked="' + (c === ' all' ? 'true' : c ? 'mixed' : 'false') + '"><rect class="hit" x="' + (bx - 6) + '" y="' + (by - 3) + '" width="26" height="' + (HD - 2) + '" fill="transparent"/><rect class="bx" x="' + bx + '" y="' + (by + 1) + '" width="12" height="12" rx="2.5"/>' + (c === ' all' ? '<path class="ck" d="M' + (bx + 2.6) + ' ' + (by + 7.2) + 'l2.6 2.6 4.6 -5.4"/>' : c ? '<path class="ck" d="M' + (bx + 3) + ' ' + (by + 7) + 'h6"/>' : '') + '</g>'; };
    Lc.forEach(function (p, ci) {
      var k = p.key, op = opOf(x, k, !ci), pos = lp[k] = {}, vis = lo[k] = {};
      if (Lc.length > 1) { rows.push({ cab: p, y: y }); y += HD; }
      tubesOf(p.size, p.fpt || 12).forEach(function (tb) {
        var r = { k: k, p: p, t: tb.t, f0: tb.f0, f1: tb.f1, y: y, open: !!op[tb.t], nt: 0, nj: 0 }; rows.push(r); y += HD;
        for (var f = tb.f0; f <= tb.f1; f++) { if (M.some(function (e) { return e.k === k && e.f === f; })) r.nt++; else if (ffOf(id, k, f)) r.nj++; }
        if (r.open) for (f = tb.f0; f <= tb.f1; f++) { pos[f] = y + G.row / 2; vis[f] = 1; y += G.row; } else for (f = tb.f0; f <= tb.f1; f++) pos[f] = r.y + (HD - 2) / 2;
        r.y1 = y; y += 3;
      });
    });
    var hL = y; y = G.top; var rpos = {}, rvis = {}, rrows = [], per = R ? R.fpt || 12 : PG; x.pg = x.pg || { 1: 1 }; x.rop = x.rop || { 1: 1 }; var gop = R ? x.rop : x.pg;
    tubesOf(R ? R.size : n, per).forEach(function (tb) {
      var r = { t: tb.t, f0: tb.f0, f1: tb.f1, y: y, open: !!gop[tb.t], cnt: {} }; rrows.push(r); y += HD;
      if (!R) for (var q = tb.f0; q <= tb.f1; q++) { var st = stateOf(id, q, M); r.cnt[st] = (r.cnt[st] || 0) + 1; }
      if (r.open) for (q = tb.f0; q <= tb.f1; q++) { rpos[q] = y + G.row / 2; rvis[q] = 1; y += G.row; } else for (q = tb.f0; q <= tb.f1; q++) rpos[q] = r.y + (HD - 2) / 2;
      r.y1 = y; y += 3;
    });
    var H = Math.max(hL, y) + G.top - 3;
    o.push('<svg id="tmSvg" viewBox="0 0 ' + G.W + ' ' + H + '" width="100%" role="img" aria-label="Terminations at ' + esc(nm(id)) + '">');
    var cv = function (y1, y2) { return 'M' + lx + ' ' + y1 + ' C' + mx + ' ' + y1 + ' ' + mx + ' ' + y2 + ' ' + rx + ' ' + y2; };
    /* the lines first: each termination (or join) shown a curve; to or from a folded buffer or group, one band each with how many */
    var band = {};
    var line = function (k, f, q, ff, ttl) { var col = (pcOf(k) || {}).status === 'existing' ? EXB : NWR, yl = lp[k][f], yr = rpos[q]; if (yl == null || yr == null) return;
      if (lo[k][f] && rvis[q]) { o.push('<path class="tml' + (ff ? ' ff' : '') + (!ff && x.sel === q ? ' on' : '') + '" d="' + cv(yl, yr) + '" stroke="' + col + '"><title>' + esc(ttl) + '</title></path>'); return; }
      var bk = yl + '|' + yr + '|' + col; (band[bk] = band[bk] || { yl: yl, yr: yr, col: col, n: 0, ff: ff }).n++; };
    Lc.forEach(function (p) { var k = p.key;
      if (!R) M.forEach(function (e) { if (e.k === k) line(k, e.f, e.p, false, 'F' + e.f + ' → P' + e.p); });
      else for (var f = 1; f <= p.size; f++) { var j = ffOf(id, k, f); if (j && j.k === x.rk) line(k, f, +j.f, true, 'F' + f + ' ⇄ F' + j.f); } });
    Object.keys(band).forEach(function (bk) { var b = band[bk], w = Math.min(9, 1.6 + b.n * 0.45);
      o.push('<path class="tml band' + (b.ff ? ' ff' : '') + '" d="' + cv(b.yl, b.yr) + '" stroke="' + b.col + '" stroke-width="' + w.toFixed(1) + '"><title>' + b.n + (b.ff ? ' joined' : ' terminated') + '</title></path>');
      if (b.n > 1) o.push('<text class="tmx bn" x="' + mx + '" y="' + ((b.yl + b.yr) / 2 - w / 2 - 2).toFixed(1) + '" text-anchor="middle">' + b.n + '</text>'); });
    /* the left: each cable's name (several here), its buffers */
    rows.forEach(function (r) {
      if (r.cab) { var Ld = leadOf(id, r.cab.key, x), cc = r.cab.status === 'existing' ? EXB : NWR;
        o.push('<g class="tmcab"><rect x="0" y="' + r.y + '" width="' + G.col + '" height="' + (HD - 4) + '" rx="5" fill="' + cc + '" fill-opacity=".1" stroke="' + cc + '" stroke-opacity=".6"/><text x="8" y="' + (r.y + 13) + '" class="th">' + (Ld.tag ? esc(Ld.tag) + ' · ' : '') + esc(cabW(r.cab.key)) + ' <tspan class="tm">' + esc(Ld.what) + '</tspan></text></g>'); return; }
      var tc = TIA(r.t), nmT = C.cap1(tc.name) + (r.t > 12 ? ' ' + r.t : ''), sum = [r.nt ? r.nt + ' on ports' : '', r.nj ? r.nj + ' joined' : '', r.f1 - r.f0 + 1 - r.nt - r.nj ? (r.f1 - r.f0 + 1 - r.nt - r.nj) + ' free' : ''].filter(Boolean).join(' · ');
      var nIn = 0; if (ms) for (var q0 = r.f0; q0 <= r.f1; q0++) if (isP('L', r.k, q0)) nIn++; if (pm) sum = nIn ? nIn + ' picked' : '';
      o.push('<g class="tb" data-tm="tube" data-k="' + esc(r.k) + '" data-v="' + r.t + '" role="button" aria-expanded="' + r.open + '"><rect x="0" y="' + r.y + '" width="' + G.col + '" height="' + (r.open ? r.y1 - r.y : HD - 2) + '" rx="6" fill="' + tc.rgb + '" fill-opacity=".13" stroke="' + tc.rgb + '" stroke-opacity=".55"/>' +
        '<rect x="0" y="' + r.y + '" width="6" height="' + (r.open ? r.y1 - r.y : HD - 2) + '" rx="3" fill="' + tc.rgb + '" stroke="#555" stroke-width=".4"/><text x="' + (pm ? 28 : 12) + '" y="' + (r.y + 14) + '" class="th">' + (r.open ? '▾ ' : '▸ ') + esc(nmT) + ' <tspan class="tm">F' + r.f0 + '-' + r.f1 + (sum ? ' · ' + esc(sum) : '') + '</tspan></text></g>');
      if (pm) o.push(box('tsel', r.k, r.t, 12, r.y + 3, nIn, r.f1 - r.f0 + 1));
      if (!r.open) return;
      for (var g = r.f0; g <= r.f1; g++) {
        var fpt = r.p.fpt || 12, c = SP.fiberColor(g, fpt).fiber, me = M.filter(function (q) { return q.k === r.k && q.f === g; })[0], jj = ffOf(id, r.k, g), pk = (x.pick && x.pick.side === 'L' && x.pick.f === g && (x.pick.k || x.k) === r.k) || jLit(id, x, r.k, g), yy = lp[r.k][g];
        var bk = brkAt(r.k, g), w = (bk ? 'broken ' : '') + (C.fibSay && C.fibSay(r.k, g) ? C.fibSay(r.k, g) + ' ' : '') + (me ? '→ P' + me.p : jj ? '⇄ F' + jj.f : bk ? '' : 'free');
        o.push('<g class="tmd' + (isP('L', r.k, g) ? ' ms' : '') + (bk ? ' fbk' : '') + '" data-tm="fib" data-k="' + esc(r.k) + '" data-v="' + g + '"><rect class="hit" x="6" y="' + (yy - G.row / 2 + 1) + '" width="' + (G.col - 6) + '" height="' + (G.row - 2) + '" fill="transparent"/>' + (pk ? '<circle cx="' + lx + '" cy="' + yy + '" r="9.5" class="tpk"/>' : '') +
          '<circle cx="' + lx + '" cy="' + yy + '" r="5.2" fill="' + c.rgb + '" stroke="#444" stroke-width=".7"/>' + (bk ? brkX(lx, yy) : '') + '<text x="' + (lx - 10) + '" y="' + (yy + 3.6) + '" text-anchor="end" class="fn' + (me || jj ? '' : ' us') + '">F' + g + ' <tspan class="tm">' + c.ab + ' · ' + esc(w.trim()) + '</tspan></text>' + (bk ? '<title>' + esc('F' + g + ': ' + bk.say) + '</title>' : '') + '</g>');
      }
    });
    /* the right: the pigtails by 12 (or the other cable's buffers) */
    var x1 = G.W - G.col, ORD = ['work', 'live', 'vacant', 'reserve', 'broken', 'unterm'];
    rrows.forEach(function (r) {
      var tc = R ? TIA(r.t) : null, col = tc ? tc.rgb : '#868e96', ttl = R ? C.cap1(tc.name) + (r.t > 12 ? ' ' + r.t : '') + ' ' : '', rng = (R ? 'F' : 'P') + r.f0 + '-' + r.f1;
      /* (stage 33) a folded group's ports in words (an open one shows each port's), short words where the long ones would not fit its band */
      var SW = { work: 'work', live: 'live', vacant: 'vac.', reserve: 'res.', broken: 'brk.', unterm: 'unt.' }, sumOf = function (W2) { return ORD.filter(function (k2) { return r.cnt[k2]; }).map(function (k2) { return r.cnt[k2] + ' ' + W2[k2]; }).join(' · '); };
      var sum = R || r.open ? '' : sumOf(Object.assign({}, WORD, { unterm: 'unterm.' })); if (sum && (2 + ttl.length + rng.length) * 6.4 + (sum.length + 3) * 5.4 > G.col - 12) sum = sumOf(SW);
      var nIn2 = 0; if (ms && !R) for (var q1 = r.f0; q1 <= r.f1; q1++) if (isP('R', '', q1)) nIn2++; if (pm) sum = nIn2 ? nIn2 + ' picked' : '';
      o.push('<g class="tb" data-tm="' + (R ? 'rtube' : 'pg') + '" data-v="' + r.t + '" role="button" aria-expanded="' + r.open + '"><rect x="' + x1 + '" y="' + r.y + '" width="' + G.col + '" height="' + (r.open ? r.y1 - r.y : HD - 2) + '" rx="6" fill="' + col + '" fill-opacity=".1" stroke="' + col + '" stroke-opacity=".55"/>' +
        '<rect x="' + (G.W - 6) + '" y="' + r.y + '" width="6" height="' + (r.open ? r.y1 - r.y : HD - 2) + '" rx="3" fill="' + col + '" stroke="#555" stroke-width=".4"/><text x="' + (x1 + (pm ? 24 : 8)) + '" y="' + (r.y + 14) + '" class="th">' + (r.open ? '▾ ' : '▸ ') + esc(ttl) + (R ? '<tspan class="tm">' + rng + '</tspan>' : rng + (sum ? ' <tspan class="tm">· ' + esc(sum) + '</tspan>' : '')) + '</text></g>');
      if (pm) o.push(box('psel', '', r.t, x1 + 8, r.y + 3, nIn2, r.f1 - r.f0 + 1));
      if (!r.open) return;
      for (var q = r.f0; q <= r.f1; q++) {
        var pk2 = (x.pick && x.pick.side === 'R' && x.pick.f === q) || (R && jLit(id, x, x.rk, q)), yq = rpos[q];
        if (R) { var c2 = SP.fiberColor(q, per).fiber, bk2 = brkAt(x.rk, q); o.push('<g class="tmd' + (bk2 ? ' fbk' : '') + '" data-tm="rfib" data-v="' + q + '">' + (pk2 ? '<circle cx="' + rx + '" cy="' + yq + '" r="9.5" class="tpk"/>' : '') + '<rect x="' + (rx - 6) + '" y="' + (yq - G.row / 2 + 1) + '" width="' + (G.col - 10) + '" height="' + (G.row - 2) + '" fill="transparent"/><circle cx="' + rx + '" cy="' + yq + '" r="5.2" fill="' + c2.rgb + '" stroke="#444" stroke-width=".7"/>' + (bk2 ? brkX(rx, yq) : '') + '<text x="' + (rx + 10) + '" y="' + (yq + 3.6) + '" class="fn">F' + q + ' <tspan class="tm">' + c2.ab + (bk2 ? ' · broken' : '') + '</tspan></text>' + (bk2 ? '<title>' + esc('F' + q + ': ' + bk2.say) + '</title>' : '') + '</g>'); continue; }
        var st = stateOf(id, q, M), e2 = M.filter(function (z) { return z.p === q; })[0], ow = e2 ? (Lc.length < 2 || !lp[e2.k] ? (lp[e2.k] ? '' : cabW(e2.k) + ' ') + 'F' + e2.f : leadOf(id, e2.k, x).tag + ':F' + e2.f) : '';
        o.push('<g class="tmd tp ' + st + (x.sel === q ? ' on' : '') + (isP('R', '', q) ? ' ms' : '') + '" data-tm="pig" data-v="' + q + '">' + (pk2 || x.sel === q ? '<circle cx="' + rx + '" cy="' + yq + '" r="9.5" class="tpk"/>' : '') + '<rect class="hit" x="' + (rx - 6) + '" y="' + (yq - G.row / 2 + 1) + '" width="' + (G.col - 10) + '" height="' + (G.row - 2) + '" fill="transparent"/>' +
          '<rect class="pq" x="' + (rx - 5.5) + '" y="' + (yq - 5.5) + '" width="11" height="11" rx="2"/>' + (st === 'broken' ? '<path d="M' + (rx - 3.5) + ' ' + (yq - 3.5) + 'l7 7m0 -7l-7 7" class="px"/>' : '') +
          '<text x="' + (rx + 10) + '" y="' + (yq + 3.6) + '" class="fn">P' + q + ' <tspan class="tm">' + esc((C.portSay && C.portSay(id, q, st)) || WORD[st]) + (ow ? ' · ' + esc(ow) + (brkAt(e2.k, e2.f) ? ' broken' : '') : '') + '</tspan></text>' + (noteTxt(id, q) ? '<title>' + esc('P' + q + ' ' + WORD[st] + ': ' + noteTxt(id, q)) + '</title>' : '') + '</g>');
      }
    });
    return o.join('') + '</svg>';
  }
  /* ---------- (stage 30, item 84) the cables on the ports, a row each ---------- */
  /* The owner: "ODF 2 leg cable is confusing to set up especially the straight and halves button... can you make it intuitive and user friendly
     even for new hire?" Each cable here on a row of its own: its fibers F_ to F_ on the ports from P_ (to P_ worked out); Same numbers (F1 on
     P1 …) or Next free ports (the first ports no other row takes) with a tap; Take it off / Put it on the ports. What will happen said in one
     line and shown on the drawing below (dashed) before Apply; Apply is one step (Undo). Straight and Halves are these rows' quick choices now. */
  var seqTo = function (a, b) { var o = []; for (var i = a; i <= b; i++) o.push(i); return o; };
  function rowsNow(id) {
    var M = curMap(id);
    return endsAt(id).map(function (p) { var L = M.filter(function (e) { return e.k === p.key; }).sort(function (a, b) { return a.f - b.f; });
      if (!L.length) return { k: p.key, off: true, f0: 1, f1: p.size, p0: 0 };
      var f0 = L[0].f, f1 = L[L.length - 1].f, p0 = L[0].p;
      return { k: p.key, f0: f0, f1: f1, p0: p0, mixed: L.length !== f1 - f0 + 1 || L.some(function (e) { return e.p !== p0 + e.f - f0; }) }; });
  }
  /* the first port from which len ports are free of the other rows; and how many free ports run on from p */
  function freeFor(rows, i, n, len) { var tk = {}; rows.forEach(function (o, j) { if (j !== i && !o.off) for (var q = o.p0; q <= o.p0 + o.f1 - o.f0; q++) tk[q] = 1; });
    var run = function (p) { var c = 0; while (p + c <= n && !tk[p + c]) c++; return c; };
    for (var p = 1; p <= n; p++) if (!tk[p] && run(p) >= len) return { p: p, run: run(p) };
    for (p = 1; p <= n; p++) if (!tk[p]) return { p: p, run: run(p) }; return { p: n + 1, run: 0 }; }
  function rowsOf(id, x) {
    var E = endsAt(id); if (!x.draft || !x.rows || x.rows.length !== E.length || x.rows.some(function (r, i) { return r.k !== E[i].key; })) { x.rows = rowsNow(id); x.draft = false; }
    var n = nPig(id); x.rows.forEach(function (r, i) { if (r.off && !r.p0) r.p0 = freeFor(x.rows, i, n, r.f1 - r.f0 + 1).p; }); return x.rows;
  }
  /* what the rows do: the terminations, what is wrong, said in one line; ok: Apply can go */
  function plan(id, rows) {
    var n = nPig(id), map = [], bad = [], words = [], on = {}, dup = {}, pr = [];
    rows.forEach(function (r) { if (r.off) return; var p = pcOf(r.k) || { size: 0 }, w = cabW(r.k), p1 = r.p0 + r.f1 - r.f0;
      if (!(r.f0 >= 1 && r.f1 >= r.f0 && r.f1 <= p.size)) { bad.push(w + ': its fibers are F1 to F' + p.size); return; }
      if (!(r.p0 >= 1) || p1 > n) { bad.push(w + ': P' + r.p0 + '-' + p1 + ' is past the ' + n + ' ports'); return; }
      for (var f = r.f0; f <= r.f1; f++) { var q = r.p0 + f - r.f0; if (on[q]) { dup[q] = 1; if (pr.indexOf(on[q]) < 0) pr.push(on[q]); if (pr.indexOf(w) < 0) pr.push(w); } on[q] = w; map.push({ k: r.k, f: f, p: q }); }
      words.push(w + ' F' + r.f0 + (r.f1 > r.f0 ? '-' + r.f1 : '') + ' on P' + r.p0 + (p1 > r.p0 ? '-' + p1 : '')); });
    var dl = Object.keys(dup).map(Number); if (dl.length) bad.push(fr(dl, 'P') + ' taken twice (' + pr.join(', ') + '): change one row, or Next free ports');
    var empty = seqTo(1, n).filter(function (q) { return !on[q]; });
    var key = function (L) { return L.map(function (e) { return e.k + '|' + e.f + '|' + e.p; }).sort().join(','); }, same = key(map) === key(curMap(id)) && Array.isArray(T0(id).map);
    var say = bad.length ? 'Not yet: ' + bad.join(' · ') : same ? 'As it is now.' : (words.length ? 'Will put ' + words.join(' · ') : 'Will take every fiber off the ports') + (empty.length && words.length ? ' · ' + fr(empty, 'P') + ' without a fiber' : '') + '.';
    return { map: map, bad: bad, ok: !bad.length && !same, say: say };
  }
  /* (stage 33, item 101, Q5: "this button is ok but do not remove photo4") each cable's row: its fibers on the ports in one line and how,
     Same numbers, Next free ports, Custom or not on the ports, done at once (no Apply; Undo puts it back); Custom: its numbers typed (kept once
     the box is left) or fiber by fiber on the drawing below, which stays */
  var MDS = [['same', 'Same numbers', 'Each fiber on the port of its own number: F1 on P1, F2 on P2 …'], ['nextp', 'Next free ports', 'On the first ports no other cable takes'], ['cust', 'Custom', 'As you set them: the numbers here, or fiber by fiber on the drawing below'], ['off', 'Not on the ports', 'None of its fibers on the ports']];
  function mdOf(x, r, i) { return r.off ? 'off' : (x.cm || {})[i] || r.mixed ? 'cust' : r.p0 === r.f0 ? 'same' : 'nextp'; }
  function setHtml(id, x, mode) {
    var rows = rowsOf(id, x), P = plan(id, rows), multi = rows.length > 1, last = ST.undo && ST.undo[ST.undo.length - 1], mine = last && /^(ports|termination|join) at /.test(last.what || '') && (last.what || '').slice(-nm(id).length) === nm(id);
    var inp = function (r, w, v, mx, lab) { return '<input type="number" inputmode="numeric" min="1" max="' + mx + '" step="1" data-r="' + w + '" value="' + v + '" aria-label="' + esc(lab) + '">'; };
    var h = '<div class="tmset" id="tmSet">', cust = false;
    rows.forEach(function (r, i) { var p = pcOf(r.k) || { size: 0, status: '' }, Ld = leadOf(id, r.k, x), p1 = r.p0 + r.f1 - r.f0, w = cabW(r.k), md = mdOf(x, r, i), one = !!C.oneByOne && r.mixed && !x.draft && !(x.cm || {})[i]; if (md === 'cust' && !one) cust = true; /* (one: ports set one by one, said so: their range, no numbers to type until Custom is picked) */
      h += '<div class="tmrow' + (r.off ? ' off' : '') + '" data-i="' + i + '" style="--cc:' + (p.status === 'existing' ? EXB : NWR) + '"><div class="tmrh">' + (multi ? '<i class="tg">' + letOf(id, r.k) + '</i>' : '') + '<b>' + esc(w) + '</b><small>' + esc([Ld.what, Ld.txt].filter(Boolean).join(' · ')) + '</small></div>' +
        '<div class="tmrf"><span class="mono tmfp">' + (r.off ? 'not on the ports' : one ? C.oneByOne(id, r.k) : 'F' + r.f0 + (r.f1 > r.f0 ? '-' + r.f1 : '') + ' → P' + r.p0 + (p1 > r.p0 ? '-' + p1 : '')) + '</span>' +
        '<span class="chips ddrow tmmd" data-dd="' + esc(w) + ': on the ports">' + MDS.map(function (c) { return '<button type="button" class="chip sm" data-tm="' + c[0] + '" data-v="' + i + '" aria-pressed="' + (md === c[0]) + '" title="' + esc(c[2]) + '">' + c[1] + '</button>'; }).join('') + '</span></div>';
      if (md === 'cust' && !r.off && !one) h += '<div class="tmrf tmin"><span class="w">Fibers</span>F' + inp(r, 'f0', r.f0, p.size, w + ': first fiber') + '<span class="w">to</span>F' + inp(r, 'f1', r.f1, p.size, w + ': last fiber') + '<span class="ar">→</span><span class="w">ports</span>P' + inp(r, 'p0', r.p0, nPig(id), w + ': first port') + '<span class="p1">to P' + p1 + '</span></div>' +
        (r.mixed && !x.draft ? '<small class="tmmix">Set fiber by fiber on the drawing below.</small>' : '');
      h += '</div>'; });
    h += '<p class="tmsay' + (P.bad.length ? ' bad' : '') + '" id="tmSay" role="status"' + ((P.bad.length && !(C.oneByOne && !x.draft && !cust)) || x.draft || cust ? '' : ' hidden') + '>' + esc(P.say) + '</p>';
    h += '<div class="btnrow' + (x.draft || mode || mine ? '' : ' none') + '"><button type="button" class="btn ghost sm" data-tm="reset" id="tmReset"' + (x.draft ? '' : ' hidden') + '>Cancel</button>' +
      (mode ? '<button type="button" class="btn ghost sm" data-tm="auto" title="Back to the app\'s: each cable on its own ports, today\'s live ports on their fibers">As the app sets</button>' : '') + (mine ? '<button type="button" class="btn ghost sm" data-tm="undo">Undo</button>' : '') + '</div></div>';
    return h;
  }
  /* (a number typed) the line, the last port and the drawing follow at once, nothing applied yet */
  function live(id, x) {
    var P = plan(id, rowsOf(id, x)), $ = function (q) { return document.getElementById(q); }, box = $('tmBox');
    if ($('tmSay')) { $('tmSay').textContent = P.say; $('tmSay').classList.toggle('bad', !!P.bad.length); $('tmSay').hidden = false; } if ($('tmReset')) { $('tmReset').hidden = false; $('tmReset').parentNode.classList.remove('none'); }
    document.querySelectorAll('#tmSet .tmrow').forEach(function (el) { var r = x.rows[+el.getAttribute('data-i')], t = el.querySelector('.p1'); if (r && t) t.textContent = 'to P' + (r.p0 + r.f1 - r.f0); });
    if (box) { box.innerHTML = svg(id, x, P.ok ? P.map : null); box.classList.toggle('pv', P.ok); bind(); }
  }
  /* (item 139) above the drawing: Pick several, and a change typed; under it (kept in sight): what the picked can do */
  function msTop(id, x) {
    var on = !!(x.ms && x.ms.on), T = x.typed || '', P0 = T ? typed(id, x, T) : null, R = !!x.rk, two = !R && leftOf(id, x).length > 1;
    return OV.typeRow({ box: 'tmMs', id: 'tmType', go: 'tmTypeGo', say: 'tmTypeSay', act: 'data-tm="type"', v: T, off: !(P0 && P0.ok), msg: P0 ? P0.say : '', bad: !!P0 && !P0.ok, ph: R ? 'F1-12 to F1-12, off F13-24' : (two ? 'A: ' : '') + 'F13-24 to P25-36, off F37-72', aria: R ? 'Type the fibers to splice: F1-12 to F1-12, or off F13-24' : 'Type a change: fibers on ports (F13-24 to P25-36), or off F37-72',
      pick: R ? '' : '<button type="button" class="chip sm" data-tm="ms" aria-pressed="' + on + '" title="Tap fibers or ports, or drag over them, then say what to do with them">Pick several</button>', keys: (two ? endsAt(id).map(function (p) { var l = letOf(id, p.key); return [l + ':', l + ':']; }) : []).concat(R ? [['F', 'F fibers'], ['to', 'to'], ['off', 'off'], [',', ', next']] : OV.FKEYS, C.states && !R ? [['reserve', 'reserve'], ['broken', 'broken'], ['vacant', 'vacant']] : []) });
  }
  function msBar(id, x) {
    var m = x.ms, L = m ? nums(m.set) : []; if (!m) return '';
    var done = '<button type="button" class="chip sm" data-tm="msdone">Done</button>';
    if (!L.length) return '<div class="selbar msbar" id="tmMsBar"><b>Pick several</b><small>Tap fibers or pigtails, or a buffer\'s box; or drag over them.</small><div class="chips">' + done + '</div></div>';
    var MP = msPlans(id, x), M = curMap(id), b = function (a, v, P, w) { return '<button type="button" class="chip sm' + (a === 'msoff' ? ' bad' : '') + '" data-tm="' + a + '"' + (v ? ' data-v="' + v + '"' : '') + (P.ok ? '' : ' disabled') + ' title="' + esc(P.say) + '">' + esc(w) + '</button>'; };
    var h = '<div class="selbar msbar" id="tmMsBar" role="group" aria-label="Picked">';
    if (m.side === 'L') { var on = M.filter(function (e) { return e.k === m.k && L.indexOf(e.f) >= 0; }).length;
      h += '<b>' + esc(fr(L, 'F') + ' of ' + cabW(m.k)) + ' · ' + pl(L.length, 'fiber') + ' picked</b><small>' + on + ' on ports · ' + (L.length - on) + ' not</small><div class="chips">' +
        b('msput', 'same', MP.same, 'On ' + fr(L, 'P') + ' (same numbers)') + b('msput', 'next', MP.next, 'On ' + (MP.next.ok ? fr(MP.next.Pn, 'P') : 'the next free ports') + ' (next free)') + b('msoff', '', MP.off, 'Unterminate') + (ST.viewOnly || !FB() ? '' : '<button type="button" class="chip sm" data-tm="msbrk">Tag as broken</button>') + done + '</div>'; }
    else { var tk = M.filter(function (e) { return L.indexOf(e.p) >= 0; }).length, ow = leftOf(id, x).length > 1 ? ' of ' + cabW(x.k) : '';
      h += '<b>' + esc(fr(L, 'P')) + ' · ' + pl(L.length, 'port') + ' picked</b><small>' + tk + ' terminated · ' + (L.length - tk) + ' free</small><div class="chips">' +
        b('msoff', '', MP.off, 'Unterminate') + b('msput', 'same', MP.same, 'Put ' + fr(L, 'F') + ow + ' on them') + b('msput', 'next', MP.next, 'Put ' + (MP.next.ok ? fr(MP.next.F, 'F') : 'free fibers') + ow + ' on them') +
        '<button type="button" class="chip sm" data-tm="mspst" data-v="reserve">Reserve</button><button type="button" class="chip sm" data-tm="mspst" data-v="broken">Broken</button><button type="button" class="chip sm" data-tm="mspst" data-v="">Neither</button>' + done + '</div>'; }
    return h + '</div>';
  }
  /** (beta 8.2, the owner, photo 3: "add 1 for cable Entry model for ODF same with the closures since some ODF has 2 or more cables depending on the scenario that terminate to it") the picture of the ODF's cables and ports (odfview.js entry): a cable tapped is picked, a second one: the two spliced to each other below; the ports: the terminations */
  function entryHtml(id) {
    var E = endsAt(id); if (!E.length || !site(id)) return ''; var x = xOf(id), M = curMap(id), J = {}; ffNow(id).forEach(function (j) { var a = j.a.k, b = j.b.k, k = a < b ? a + '\u0001' + b : b + '\u0001' + a; J[k] = (J[k] || 0) + 1; });
    var h = '<div class="sec oesec">Cable Entry' + (x.ep && !x.rk && E.length > 1 ? ' <small>' + esc(letOf(id, x.ep)) + ' picked: tap another cable to splice the two</small>' : '') + '</div>' + OV.entry({ ports: nPig(id), open: x.rk ? x.k + '|' + x.rk : 'ports', joins: Object.keys(J).map(function (k) { var q = k.split('\u0001'); return { a: q[0], b: q[1], n: J[k] }; }),
      cables: E.map(function (p) { var c = C.cabOf(p.key) || {}, Ld = leadOf(id, p.key, null); return { k: p.key, tag: letOf(id, p.key), name: c.name || szW(p.key), sub: p.size + 'C ' + Ld.txt, ex: p.status === 'existing', on: x.rk ? p.key === x.k || p.key === x.rk : x.ep === p.key, n: M.filter(function (e) { return e.k === p.key; }).length }; }) });
    return h;
  }
  /** Under a port picked: its state, its fiber, what can be done with it. */
  function selBar(id, x) {
    if (x.sel == null || x.rk || x.ms) return ''; var t = T0(id), M = curMap(id), se = M.filter(function (z) { return z.p === x.sel; })[0], st = stateOf(id, x.sel, M), ps = (t.pst || {})[x.sel];
    return '<div class="selbar"><b>P' + x.sel + ' · ' + esc(WORD[st]) + '</b><small>' + (se ? 'F' + se.f + ' of ' + esc(cabW(se.k)) : 'No fiber on it') + '</small><div class="chips">' +
        '<button type="button" class="chip sm" data-tm="pst" data-v="reserve" aria-pressed="' + (ps === 'reserve') + '">Reserve</button><button type="button" class="chip sm" data-tm="pst" data-v="broken" aria-pressed="' + (ps === 'broken') + '">Broken</button>' + (ps ? '<button type="button" class="chip sm" data-tm="pst" data-v="">Clear</button>' : '') +
        (se ? '<button type="button" class="chip sm bad" data-tm="unterm" data-v="' + x.sel + '" title="Its fiber stays in its cable; the port is free">Unterminate</button>' : '') + (se && FB() ? FB().chip(id, se.k, se.f, 'its fiber F' + se.f) : '') + '</div>' + (C.selMore ? C.selMore(id, x.sel, se) : '') + (ps === 'reserve' || ps === 'broken' ? pnRow(id, [x.sel], ps, pnPick(ps, pnOf(id)[x.sel])) : '') + '</div>';
  }
  function html(id) {
    var E = endsAt(id), n = nPig(id); if (!E.length || !site(id)) return '';
    var x = xOf(id), t = T0(id), M = curMap(id), mode = Array.isArray(t.map) ? t.mode || 'free' : '', R = x.rk ? pcOf(x.rk) : null, dn = C.ptType(id) === 'dnap';
    var un = []; for (var q = 1; q <= n; q++) if (stateOf(id, q, M) === 'unterm') un.push(q);
    var key = '<span class="spllg tmkey"><span><i class="tq live"></i>live</span><span><i class="tq work"></i>this work\'s</span><span><i class="tq reserve"></i>reserve</span><span><i class="tq broken"></i>broken</span><span><i class="tq unterm"></i>unterminated (free: no fiber)</span><span><i class="tq vacant"></i>vacant</span></span>';
    /* (beta 8.2) two cables open in the picture: spliced to each other in the ODF, as in a closure: fiber by fiber, typed, or the same numbers */
    if (R) { var nj = ffNow(id).filter(function (j) { return (j.a.k === x.k && j.b.k === x.rk) || (j.a.k === x.rk && j.b.k === x.k); }).length, sp = samePairs(id, x), cabHd = function (k, sd) { var Ld = leadOf(id, k, null); return '<div class="ch ' + sd + '" style="--cc:' + ((pcOf(k) || {}).status === 'existing' ? EXB : NWR) + '"><b><i class="tg">' + esc(letOf(id, k)) + '</i> ' + esc(cabW(k)) + '</b><small>' + esc(Ld.txt) + '</small></div>'; }, js = x.jsel && ffOf(id, x.jsel.k, x.jsel.f);
      var g = '<div class="wh">Splicing in the ' + (dn ? 'dummy NAP' : 'ODF') + ' <span class="m">' + pl(nj, 'splice') + '</span><button type="button" class="chip sm" data-tm="entp">Back to the ports</button></div><div class="splcols tmcols"><div class="chs">' + cabHd(x.k, 'L') + '</div><div class="chs">' + cabHd(x.rk, 'R') + '</div></div>';
      if (!ST.viewOnly) g += '<div class="chips tmjn"><button type="button" class="chip sm" data-tm="jsame"' + (sp.length ? '' : ' disabled') + ' title="' + esc(sp.length ? fr(sp, 'F') + ' of both, one to one' : 'No fiber free on both') + '">Same numbers</button>' + (nj ? '<button type="button" class="chip sm bad" data-tm="joff">Take all apart</button>' : '') + '</div>' + msTop(id, x);
      g += '<div class="spl tm" id="tmBox">' + svg(id, x, null) + '</div>';
      if (x.pick) g += '<p class="spltip fl"><b>F' + x.pick.f + ' of ' + esc(cabW(x.pick.side === 'L' ? x.k : x.rk)) + ' picked.</b> Now tap a fiber of ' + esc(cabW(x.pick.side === 'L' ? x.rk : x.k)) + '. ' + (FB() ? FB().chip(id, x.pick.side === 'L' ? x.k : x.rk, x.pick.f) : '') + '</p>';
      if (js && !ST.viewOnly) g += '<div class="selbar"><b>F' + x.jsel.f + ' of ' + esc(cabW(x.jsel.k)) + ' ⇄ F' + js.f + ' of ' + esc(cabW(js.k)) + '</b><div class="chips"><button type="button" class="chip sm bad" data-tm="junj">Take apart</button>' + (FB() ? FB().chip(id, x.jsel.k, x.jsel.f, 'F' + x.jsel.f + ' of ' + cabW(x.jsel.k)) + FB().chip(id, js.k, js.f, 'F' + js.f + ' of ' + cabW(js.k)) : '') + '</div></div>'; return g + (FB() ? FB().rows(id) : ''); }
    /* (stage 33, item 101) its heading says how many are on the ports; the sentence on how it is set: a tip (⋯ › Show tips) */
    var onP = {}; M.forEach(function (e) { if (e.p >= 1 && e.p <= n) onP[e.p] = 1; }); var tN = Object.keys(onP).length, frL = seqTo(1, n).filter(function (q) { return !onP[q]; }), frW = fr(frL, 'P');
    /* (stage 37, item 139) how many terminated and free (no fiber) at the top */
    var h = '<div class="wh">Terminations <span class="m">' + tN + ' of ' + n + (frL.length ? ' · <b>' + frL.length + ' free</b>' + (frW.length <= 24 ? ' (' + frW + ')' : '') : '') + '</span>' + C.info('Each cable\'s fibers terminated (spliced) on the pigtails, whose ends are the ' + (dn ? 'dummy NAP\'s' : 'ODF\'s') + ' ports. Each cable has a row: Same numbers puts F1 on P1, Next free ports on the first ports no other cable takes, Custom as you set them. One by one: tap a fiber on the left, then a port on the right (or drag from one to the other); what was on that port comes off. Tap a port to set it reserve or broken, or to take its fiber off. Several at once: Pick several, drag over them, or type it: F13-24 to P25-36, off F37-72 (several orders in one line; the keys under the line write F, to and P). A fiber of this work\'s or a live one: asked first. A fiber spliced to another cable\'s here: tap the two cables in Cable Entry.', 'About the terminations') + C.info(key, 'Key: the ports', { txt: 'Key', cls: 'key' }) + '</div>';
    h += '<p class="lead tipx"><small>' + (mode ? 'Set by you.' : 'As the app sets them: each cable on its own ports, today\'s live ports on their fibers.') + ' ' + n + ' pigtails · ' + M.length + ' terminated' + (un.length ? ' · <b>' + fr(un, 'P') + ' unterminated</b>' : '') + '.</small></p>';
    h += setHtml(id, x, mode);
    if (C.note) h += C.note(id);
    var PL = x.draft ? plan(id, rowsOf(id, x)) : null;
    h += msTop(id, x) + '<div class="spl tm' + (PL && PL.ok ? ' pv' : '') + '" id="tmBox">' + svg(id, x, PL && PL.ok ? PL.map : null) + '</div>';
    if (x.pick) h += '<p class="spltip fl">' + (x.pick.side === 'L' ? '<b>F' + x.pick.f + (leftOf(id, x).length > 1 ? ' of ' + esc(cabW(x.k)) : '') + ' picked.</b> Now tap a port. ' + (FB() ? FB().chip(id, x.k, x.pick.f) : '') : '<b>P' + x.pick.f + ' picked.</b> Now tap a fiber on the left.') + '</p>';
    h += msBar(id, x);
    return h + (x.from === 'grid' ? '' : selBar(id, x)) + (FB() ? FB().rows(id) : '');
  }
  /* ---------- (stage 37, item 139) several at once ---------- */
  /* The owner (photo3, the ODF's fibers on its ports): unterminate (the fiber stays in its cable, its port is free) and terminate, one at a
     time and many at once: a range of fibers, a whole buffer or a range of ports ("F13-24 → P25-36", "unterminate F37-72"), a drag over the
     rows, a buffer's heading; asked first when a fiber of this work (a connection's) or a live one would come off its port; one step each
     (Undo); how many are terminated and free at the top. Picked: x.ms = { side: 'L' (fibers of one cable, k) | 'R' (ports), set: { n: 1 },
     on: Pick several tapped (a tap picks, a buffer's heading picks it whole) }. The map is A.term[id].map as before: the FTP, the single line,
     the detailed drawing and the BOQ follow it. */
  var nums = function (o) { return Object.keys(o || {}).map(Number).sort(function (a, b) { return a - b; }); };
  var pl = function (n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); };
  function msPick(x, side, k, L, add) {
    var m = x.ms; if (!m || (m.side && (m.side !== side || (side === 'L' && m.k !== k)))) x.ms = m = { side: '', k: '', set: {}, on: !!(m && m.on) };
    m.side = side; m.k = side === 'L' ? k : '';
    L.forEach(function (q) { if (add === true || (add == null && !m.set[q])) m.set[q] = 1; else delete m.set[q]; });
  }
  /* the map after a change: drop (a test on each termination) off; add (each fiber on its port: what was on that port, or that fiber's port before, comes off) */
  function after(id, drop, add) {
    var M = curMap(id), aK = {}, aP = {}, keep = [], off = [];
    add.forEach(function (e) { aK[e.k + '|' + e.f] = 1; aP[e.p] = 1; });
    M.forEach(function (e) { if ((drop && drop(e)) || aK[e.k + '|' + e.f] || aP[e.p]) { if (!aK[e.k + '|' + e.f]) off.push(e); } else keep.push(e); });
    var map = keep.concat(add.map(function (e) { return { k: e.k, f: +e.f, p: +e.p }; })), key = function (L) { return L.map(function (e) { return e.k + '|' + e.f + '|' + e.p; }).sort().join(','); };
    return { map: map, off: off, same: key(map) === key(M) };
  }
  /* fibers in words, by cable: F1-12 of 72C new UG; F5 of the other */
  function fibW(L, k0) { var by = {}, o = []; L.forEach(function (e) { (by[e.k] = by[e.k] || []).push(e.f); }); Object.keys(by).forEach(function (k) { o.push(fr(by[k], 'F') + (k === k0 ? '' : ' of ' + cabW(k))); }); return o.join('; '); }
  function planPut(id, k, F, Pn) {
    var n = nPig(id), p = pcOf(k), w = p ? cabW(k) : '';
    if (!p) return { say: 'Not yet: no such cable at ' + nm(id) };
    if (!F.length) return { say: 'Not yet: which fibers? (F13-24 to P25-36)' };
    var bF = F.filter(function (f) { return f < 1 || f > p.size; }); if (bF.length) return { say: 'Not yet: ' + w + ' has ' + p.size + ' fibers (no ' + fr(bF, 'F') + ')' };
    if (F.length !== Pn.length) return { say: 'Not yet: ' + pl(F.length, 'fiber') + ' (' + fr(F, 'F') + '), ' + pl(Pn.length, 'port') + ' (' + fr(Pn, 'P') + ')' };
    var bP = Pn.filter(function (q) { return q < 1 || q > n; }); if (bP.length) return { say: 'Not yet: ' + nm(id) + ' has ' + n + ' pigtails (no ' + fr(bP, 'P') + ')' };
    var ps = pstOf(id), M0 = curMap(id), bk = Pn.filter(function (q, i) { return ps[q] === 'broken' && !M0.some(function (e) { return e.k === k && e.f === F[i] && e.p === q; }); }); if (bk.length) return { say: 'Not yet: ' + fr(bk, 'P') + ' broken' };
    /* (beta 8.2) a fiber spliced to another cable here, put on a port: that splice comes off, as a fiber on a port it is put on does */
    var jn = F.filter(function (f) { return ffOf(id, k, f); }), ff = jn.length ? ffLess(id, jn.map(function (f) { return { k: k, f: f }; })) : null;
    var R0 = after(id, null, F.map(function (f, i) { return { k: k, f: f, p: Pn[i] }; })), txt = fr(F, 'F') + ' of ' + w + ' on ' + fr(Pn, 'P');
    if (R0.same) return { say: 'Nothing to change: ' + txt + ' already', same: true };
    var off = R0.off.filter(function (e) { return !(e.k === k && F.indexOf(e.f) >= 0); });
    return { ok: true, R0: R0, ff: ff, F: F, Pn: Pn, what: 'terminations', say: 'Will put ' + txt + (jn.length ? ' (' + fr(jn, 'F') + ' no longer spliced to another cable)' : '') + (off.length ? ' (' + fibW(off, k) + ' off ' + fr(off.map(function (e) { return e.p; }), 'P') + ')' : ''), done: nm(id) + ': ' + txt + (off.length ? ', ' + fibW(off, k) + ' unterminated' : '') };
  }
  function planOff(id, drop, what) {
    var R0 = after(id, drop, []), P0 = R0.off.map(function (e) { return e.p; }), n = nPig(id);
    if (!R0.off.length) return { say: 'Nothing to take off: ' + what + ' not on a port', same: true };
    var t = fibW(R0.off, '') + ' off ' + fr(P0, 'P');
    return { ok: true, R0: R0, what: 'unterminate', say: 'Will take ' + t + ' (' + (n - R0.map.length) + ' free then)', done: nm(id) + ': ' + t + ', unterminated (' + (n - R0.map.length) + ' free)' };
  }
  /* ---------- (beta 8.2, the owner, 1 Jan 2027: "allow splicing to a different cable acting as a closure all inside the ODF") a fiber of one cable spliced to a fiber of another in the ODF (A.term[id].ff): both leave their ports ---------- */
  function ffLess(id, L) { return ffNow(id).filter(function (j) { return !L.some(function (e) { return (j.a.k === e.k && +j.a.f === e.f) || (j.b.k === e.k && +j.b.f === e.f); }); }); }
  function planJoin(id, x, F, G) {
    var k1 = x.k, k2 = x.rk, p1 = pcOf(k1), p2 = pcOf(k2); if (!p1 || !p2) return { say: 'Not yet: two cables are needed' };
    if (!F.length || !G.length) return { say: 'Not yet: which fibers? (F1-12 to F1-12)' }; if (G.length === 1 && F.length > 1) G = F.map(function (f, i) { return G[0] + i; });
    var b1 = F.filter(function (f) { return f < 1 || f > p1.size; }), b2 = G.filter(function (f) { return f < 1 || f > p2.size; }); if (b1.length || b2.length) return { say: 'Not yet: ' + (b1.length ? cabW(k1) + ' has ' + p1.size + ' fibers (no ' + fr(b1, 'F') + ')' : cabW(k2) + ' has ' + p2.size + ' fibers (no ' + fr(b2, 'F') + ')') };
    if (F.length !== G.length) return { say: 'Not yet: ' + pl(F.length, 'fiber') + ' (' + fr(F, 'F') + ') to ' + pl(G.length, 'fiber') + ' (' + fr(G, 'F') + ')' };
    var E = F.map(function (f) { return { k: k1, f: f }; }).concat(G.map(function (f) { return { k: k2, f: f }; })), txt = fr(F, 'F') + ' of ' + cabW(k1) + ' to ' + fr(G, 'F') + ' of ' + cabW(k2);
    if (F.every(function (f, i) { var o = ffOf(id, k1, f); return o && o.k === k2 && +o.f === G[i]; })) return { say: 'Nothing to change: ' + txt + ' already', same: true };
    var R0 = after(id, function (e) { return E.some(function (q) { return q.k === e.k && q.f === e.f; }); }, []), ff = ffLess(id, E).concat(F.map(function (f, i) { return { a: { k: k1, f: f }, b: { k: k2, f: G[i] } }; }));
    return { ok: true, R0: R0, ff: ff, what: 'join', say: 'Will splice ' + txt + (R0.off.length ? ' (off ' + fr(R0.off.map(function (e) { return e.p; }), 'P') + ')' : ''), done: nm(id) + ': ' + txt + ', spliced in the ODF' };
  }
  function planApart(id, x, F) {
    var L = F.filter(function (f) { var o = ffOf(id, x.k, f); return o && (!x.rk || o.k === x.rk); }), txt = fr(L, 'F') + ' of ' + cabW(x.k); if (!L.length) return { say: 'Nothing to take apart: ' + fr(F, 'F') + ' not spliced here', same: true };
    return { ok: true, R0: { map: curMap(id), off: [], same: true }, ff: ffLess(id, L.map(function (f) { return { k: x.k, f: f }; })), what: 'join', say: 'Will take apart ' + txt, done: nm(id) + ': ' + txt + ' no longer spliced' };
  }
  /* the pairs of the same number on both cables that can be spliced: neither in use (a live port, this work's), nor spliced */
  function samePairs(id, x) { var p1 = pcOf(x.k), p2 = pcOf(x.rk), M = curMap(id), W = workSet(id).concat(liveSet(id)), use = {}; if (!p1 || !p2) return []; M.forEach(function (e) { if (W.indexOf(e.p) >= 0) use[e.k + '|' + e.f] = 1; }); return seqTo(1, Math.min(p1.size, p2.size)).filter(function (f) { return !use[x.k + '|' + f] && !use[x.rk + '|' + f] && !ffOf(id, x.k, f) && !ffOf(id, x.rk, f); }); }
  /* free ports (no fiber, not reserve or broken) and free fibers of a cable (on no port, not joined): the first run of them long enough, else the first ones */
  function freeRun(L, len) { for (var i = 0; i + len <= L.length; i++) if (L[i + len - 1] - L[i] === len - 1) return L.slice(i, i + len); return L.length >= len ? L.slice(0, len) : null; }
  function freePorts(id) { var M = curMap(id), ps = pstOf(id), tk = {}, o = []; M.forEach(function (e) { tk[e.p] = 1; }); for (var q = 1; q <= nPig(id); q++) if (!tk[q] && ps[q] !== 'reserve' && ps[q] !== 'broken') o.push(q); return o; }
  function freeFibers(id, k) { var p = pcOf(k), M = curMap(id), tk = {}, o = []; if (!p) return o; M.forEach(function (e) { if (e.k === k) tk[e.f] = 1; }); for (var f = 1; f <= p.size; f++) if (!tk[f] && !ffOf(id, k, f)) o.push(f); return o; }
  /* what the picked can do: { same, next, off } plans */
  function msPlans(id, x) {
    var m = x.ms, L = m ? nums(m.set) : []; if (!L.length) return null;
    if (m.side === 'L') { var k = m.k, inL = function (e) { return e.k === k && L.indexOf(e.f) >= 0; }, fp = freeRun(freePorts(id), L.length);
      return { same: planPut(id, k, L, L), next: fp ? planPut(id, k, L, fp) : { say: 'Not yet: fewer than ' + L.length + ' free ports at ' + nm(id) }, off: planOff(id, inL, fr(L, 'F')) }; }
    var k2 = x.k, ff = freeRun(freeFibers(id, k2), L.length);
    return { same: planPut(id, k2, L, L), next: ff ? planPut(id, k2, ff, L) : { say: 'Not yet: fewer than ' + L.length + ' free fibers in ' + cabW(k2) }, off: planOff(id, function (e) { return L.indexOf(e.p) >= 0; }, fr(L, 'P')) };
  }
  /* typed: "F13-24 → P25-36", "F13-24 P25" (from P25), "F1-12" (the same numbers), "unterminate F37-72", "off P5-8", "2: F1-12 → P13-24" (the second cable) */
  /* (beta 8.2, the owner, 1 Jan 2027: "Do every order, but this time have a helper for the user to execute it properly. arrow is difficult to find on a keyboard") every order of the line, one after the other, as one step (odfview.js orders, norm): "F13-24 to P25-36, off F37-72" */
  function typed(id, x, s) {
    var L = OV.orders(s, x.rk ? 'F' : 'P'); if (!L.length) return null; if (L.length === 1) return one(id, x, L[0]); var M0 = curMap(id), W = [], D = [], ps = [], what = 'terminations', did = false, bad = null; VM = { id: id, map: M0, ff: ffNow(id).slice() }; var F0 = VM.ff;
    try { for (var i = 0; i < L.length; i++) { var P = one(id, x, L[i]); if (!P || !P.ok) { if (P && P.same) { W.push((i + 1) + '. ' + P.say); continue; } bad = { say: (i + 1) + '. ' + (P ? P.say : L[i]) }; break; } did = true; if (P.pst) ps.push(P.pst); if (P.R0) VM.map = P.R0.map; if (P.ff) VM.ff = P.ff; what = P.what; W.push((i + 1) + '. ' + P.say); D.push(P.done.replace(nm(id) + ': ', '')); } var Z = VM; } finally { VM = null; }
    if (bad) return bad; if (!did) return { say: W.join(' · '), same: true };
    return { ok: true, R0: { map: Z.map, off: M0.filter(function (e) { return !Z.map.some(function (q) { return q.k === e.k && q.f === e.f; }); }) }, ff: Z.ff === F0 ? null : Z.ff, pst: ps.length ? ps : null, what: what, say: W.join(' · '), done: nm(id) + ': ' + D.join(' · ') };
  }
  function one(id, x, s) {
    var t = String(s || '').replace(/[–—]/g, '-').replace(/\s+/g, ' ').trim(), lo = t.toLowerCase(); if (!t) return null;
    if (x.rk) { var off = /^(?:off|un|take|free|remove)/.test(lo), h = lo.split(' to '), nm1 = function (q) { return SP.parseRanges(String(q || '').replace(/^[a-z]\s*:/, '').replace(/[^\d,\s-]/g, ' ').replace(/^[\s,-]+|[\s,-]+$/g, '')); }, A1 = nm1(h[0]); return off ? planApart(id, x, A1) : planJoin(id, x, A1, h.length > 1 ? nm1(h[1]) : A1.slice()); }
    if (/\bbroken\b/.test(lo) && /(?:^|[^a-z])f\s*\d/.test(lo)) return { say: 'A fiber: tap it, or Pick several, then Tag as broken' }; /* (beta 8.3) */
    /* a port's state, where the page has no box of its own for it (the ODN) */
    var sw = C.states && lo.match(/\b(reserved?|broken|vacant|clear)\b/); if (sw) { var st0 = /^res/.test(sw[1]) && !/\bnot\b/.test(lo) ? 'reserve' : sw[1] === 'broken' && !/\bnot\b/.test(lo) ? 'broken' : '', Lp = SP.parseRanges(lo.replace(/[^\d,\s-]/g, ' ').replace(/^[\s,-]+|[\s,-]+$/g, '')), nP = nPig(id), bP = Lp.filter(function (q) { return q < 1 || q > nP; });
      if (!Lp.length) return { say: 'Not yet: which ports? (' + (st0 || 'vacant') + ' P25-36)' }; if (bP.length) return { say: 'Not yet: ' + nm(id) + ' has ' + nP + ' ports (no ' + fr(bP, 'P') + ')' }; return { ok: true, pst: { L: Lp, st: st0 }, what: 'port state', say: 'Will mark ' + fr(Lp, 'P') + ' ' + (st0 || 'vacant'), done: nm(id) + ': ' + fr(Lp, 'P') + ' ' + (st0 || 'vacant') }; }
    var un = /^(un ?-?term\w*|take (them |it )?off|off|free|remove)\b/.test(lo) || /\b(off|unterminated?)$/.test(lo);
    var rg = function (re) { var q = lo.match(re); return q ? SP.parseRanges(q[1].replace(/[\s,-]+$/, '')) : null; };
    var F = rg(/(?:^|[^a-z])f(?:ibers?)?\s*(\d[\d\s,-]*)/), Pn = rg(/(?:^|[^a-z])p(?:orts?)?\s*(\d[\d\s,-]*)/), tg = lo.match(/(?:^|\s)(\d+|[a-z])\s*:\s*f/);
    var Lc = leftOf(id, x), k = tg ? (/\d/.test(tg[1]) ? Lc[+tg[1] - 1] || {} : Lc.filter(function (p) { return letOf(id, p.key).toLowerCase() === tg[1]; })[0] || {}).key : (x.ms && x.ms.side === 'L' ? x.ms.k : x.k);
    if (tg && !k) return { say: 'Not yet: no cable ' + tg[1].toUpperCase() + ' here (' + Lc.length + ')' };
    if (un) { if (F && F.length) return planOff(id, function (e) { return e.k === k && F.indexOf(e.f) >= 0; }, fr(F, 'F') + (Lc.length > 1 ? ' of ' + cabW(k) : ''));
      if (Pn && Pn.length) return planOff(id, function (e) { return Pn.indexOf(e.p) >= 0; }, fr(Pn, 'P'));
      return { say: 'Not yet: which fibers or ports? (unterminate F37-72, or P37-72)' }; }
    if (!F || !F.length) return { say: Pn && Pn.length ? 'Not yet: which fibers go on ' + fr(Pn, 'P') + '? (F13-24 to ' + fr(Pn, 'P') + ')' : 'Type the fibers and the ports: F13-24 to P25-36, or off F37-72' };
    if (Pn && Pn.length === 1 && F.length > 1) { var p0 = Pn[0]; Pn = F.map(function (f, i) { return p0 + i; }); }
    return planPut(id, k, F, Pn && Pn.length ? Pn : F.slice());
  }
  /* done: one step (Undo); asked first when a fiber of this work's or a live one comes off its port */
  function run(id, x, PL) {
    if (!PL || !PL.ok) { if (PL) window.UI.toast(PL.say, 'bad'); return false; }
    var W = workSet(id), Lv = liveSet(id), w = [], l = [];
    (PL.R0 ? PL.R0.off : []).forEach(function (e) { if (W.indexOf(e.p) >= 0) w.push(e.p); else if (Lv.indexOf(e.p) >= 0) l.push(e.p); });
    /* (a connection whose fibers came off its ports goes on other fibers here if it can: said) */
    var go = function () { if (x.ms) { if (x.ms.on) x.ms.set = {}; else x.ms = null; } x.sel = null; x.pick = null; x.jsel = null; x.typed = ''; var w0 = fr(workSet(id), 'P'), sts = [].concat(PL.pst || []);
      if (!PL.R0) { setPst(id, sts[0].L, sts[0].st, PL.done); return; }
      if (!edit(id, PL.what, function (t) { t.map = PL.R0.map.slice(); t.mode = 'free'; if (PL.ff) { if (PL.ff.length) t.ff = PL.ff; else delete t.ff; } if (sts.length) stInto(t, sts); }, PL.done, true)) return; var w1 = fr(workSet(id), 'P');
      if (w.length && w1 !== w0 && !C.offSay) window.UI.toast(PL.done + ' · this work\'s now ' + (w1 ? 'on ' + w1 : 'on no port here'), '', { always: true }); };
    if (!w.length && !l.length) { go(); return true; }
    var all = w.concat(l), n = all.length;
    window.UIdd.ask(esc(PL.say.replace(/^Will /, '').replace(/ \(\d+ free then\)$/, '').replace(/^./, function (c) { return c.toUpperCase(); })) + '? ' +
      (w.length && C.offSay ? C.offSay(w) : w.length ? '<b>' + esc(fr(w, 'P')) + '</b> ' + (w.length > 1 ? 'are' : 'is') + ' this work\'s: the connection\'s fiber' + (w.length > 1 ? 's end' : ' ends') + ' there. Taken off, the connection goes on other fibers here if it can, else it has no port at ' + esc(nm(id)) + '. ' : '') +
      (l.length ? '<b>' + esc(fr(l, 'P')) + '</b> ' + (l.length > 1 ? 'are' : 'is') + ' live (today\'s fiber' + (l.length > 1 ? 's' : '') + '). ' : '') + 'Undo puts ' + (n > 1 ? 'them' : 'it') + ' back.',
      'Take ' + (n > 1 ? 'them' : 'it') + ' off', go, { bad: true, title: w.length ? C.offTitle || 'A fiber of this work' : 'A live fiber' });
    return true;
  }
  /* ---------- the changes (one step each, Undo) ---------- */
  function edit(id, what, fn, say, always) {
    return C.change(what + ' at ' + nm(id), function () { var A = ST.A; A.term = Object.assign({}, A.term); var t = Object.assign({}, A.term[id]); if (!Array.isArray(t.map)) { t.map = curMap(id); t.mode = 'free'; } t.map = t.map.slice(); fn(t); A.term[id] = t; }, { say: say, always: !!always });
  }
  function terminate(id, k, f, p) { return run(id, xOf(id), planPut(id, k, [+f], [+p])); }
  /* (stage 38, item 145) a dummy NAP's fibers picked on its splicing put on its free pigtails (the first run of them): planned, then done */
  function pigPlan(id, k, F) { var M = curMap(id), on = F.filter(function (f) { return M.some(function (e) { return e.k === k && e.f === f; }); }), F0 = F.filter(function (f) { return on.indexOf(f) < 0; });
    if (!F0.length) return { say: 'Nothing to change: ' + fr(F, 'F') + ' of ' + cabW(k) + ' on its pigtails already' };
    var fp = freeRun(freePorts(id), F0.length); return fp ? planPut(id, k, F0, fp) : { say: 'Not yet: fewer than ' + F0.length + ' free pigtails at ' + nm(id) + ' (' + freePorts(id).length + ')' }; }
  function pigRun(id, PL) { return run(id, xOf(id), PL); }
  function act(a, v, k0) {
    var id = String((ST.panel || {}).at || '').slice(4), x = xOf(id), n = nPig(id), E = endsAt(id), re = function () { PN().renderPanel(); };
    if (a === 'lk') { x.k = v; x.pick = null; if (x.rk === v) x.rk = ''; re(); return; }
    /* (stage 37, item 139) several at once: Pick several (a tap picks), a buffer's box, the picked put on ports or taken off, reserve or broken; typed */
    if (a === 'ms') { if (x.ms && x.ms.on) x.ms = null; else { x.ms = x.ms || { side: '', k: '', set: {} }; x.ms.on = true; } x.pick = null; x.sel = null; re(); return; }
    if (a === 'msdone') { x.ms = null; re(); return; }
    if (a === 'msbrk') { var Lb = x.ms && x.ms.side === 'L' ? nums(x.ms.set) : [], kb = x.ms && x.ms.k; if (!Lb.length || !FB()) return; x.ms = null; FB().host.tag(id, kb, Lb); return; } /* (beta 8.3) */
    if (a === 'msput' || a === 'msoff') { var MP = msPlans(id, x); if (MP) run(id, x, a === 'msoff' ? MP.off : MP[v]); return; }
    if (a === 'mspst') { var Lp = x.ms && x.ms.side === 'R' ? nums(x.ms.set) : []; if (!Lp.length) return; if (x.ms.on) x.ms.set = {}; else x.ms = null;
      var drp = Lp.filter(function (q) { return pnOf(id)[q] && (pstOf(id)[q] || '') !== (v || ''); });
      if (!setPst(id, Lp, v || '', nm(id) + ': ' + fr(Lp, 'P') + (v ? ' ' + v : ' neither reserve nor broken') + (drp.length ? ', ' + fr(drp, 'P') + '\'s details dropped (Undo brings them back)' : ''))) re(); return; }
    if (a === 'type') { run(id, x, typed(id, x, x.typed)); return; }
    if (a === 'tsel' || a === 'psel') { var sd = a === 'tsel' ? 'L' : 'R', kk = sd === 'L' ? k0 || x.k : '', pc = sd === 'L' ? pcOf(kk) : null, per = pc ? pc.fpt || 12 : PG, t0 = +v;
      var Lt = seqTo((t0 - 1) * per + 1, Math.min(pc ? pc.size : n, t0 * per)), allIn = !!x.ms && x.ms.side === sd && (sd === 'R' || x.ms.k === kk) && Lt.every(function (q) { return x.ms.set[q]; });
      msPick(x, sd, kk, Lt, !allIn); if (kk) x.k = kk; re(); return; }
    if ((a === 'fib' || a === 'pig') && x.ms && x.ms.on && !x.rk) { var kf = a === 'fib' ? k0 || x.k : ''; msPick(x, a === 'fib' ? 'L' : 'R', kf, [+v], null); if (kf) x.k = kf; re(); return; }
    if ((a === 'fib' || a === 'pig') && x.ms) x.ms = null;
    if (a === 'rk') { x.rk = v || ''; x.pick = null; x.sel = null; xOf(id); re(); return; }
    /* (beta 8.2) the picture of the cable entry: a cable picked; a second one: the two spliced to each other; the ports: the terminations */
    if (a === 'ent') { x.pick = x.sel = x.jsel = x.ms = null; x.typed = ''; if (x.rk) { if (v === x.k || v === x.rk) { x.rk = ''; x.ep = x.k = v; } else x.rk = v; } else if (x.ep && x.ep !== v) { x.k = x.ep; x.rk = v; x.ep = ''; } else { x.ep = x.ep === v ? '' : v; x.k = v; } re(); return; }
    if (a === 'entp') { x.rk = x.ep = x.typed = ''; x.pick = x.jsel = null; re(); return; }
    if (a === 'jsame') { var sj = samePairs(id, x); if (sj.length) run(id, x, planJoin(id, x, sj, sj.slice())); return; }
    if (a === 'joff') { run(id, x, planApart(id, x, seqTo(1, pcOf(x.k).size))); return; }
    if (a === 'junj') { var j0 = x.jsel; if (j0) { x.jsel = null; var kk0 = x.k, rk0 = x.rk; if (j0.k === x.rk) { x.k = rk0; x.rk = kk0; } var PA = planApart(id, x, [j0.f]); x.k = kk0; x.rk = rk0; run(id, x, PA); } return; }
    /* (item 81) a buffer of a cable on the left, a group of 12 pigtails (or the other cable's buffer) on the right: folded or opened */
    if (a === 'tube') { var k1t = k0 || x.k, op = opOf(x, k1t, false); if (op[v]) delete op[v]; else op[v] = 1; re(); return; }
    if (a === 'pg' || a === 'rtube') { var gp = a === 'pg' ? (x.pg = x.pg || { 1: 1 }) : (x.rop = x.rop || { 1: 1 }); if (gp[v]) delete gp[v]; else gp[v] = 1; re(); return; }
    if (a === 'lp') { opOf(x, x.k, false)[+v] = 1; re(); return; } if (a === 'rp') { if (x.rk) (x.rop = x.rop || {})[+v] = 1; else (x.pg = x.pg || {})[+v] = 1; re(); return; }
    if (a === 'fib' || a === 'pig' || a === 'rfib') {
      if (a === 'fib' && k0 && E.some(function (p) { return p.key === k0; }) && k0 !== x.rk) x.k = k0;
      var side = a === 'fib' ? 'L' : 'R', q = +v, P = x.pick;
      if (P && P.side !== side) { var f = side === 'L' ? q : P.f, o = side === 'L' ? P.f : q; x.pick = null; x.sel = null;
        if (x.rk) run(id, x, planJoin(id, x, [f], [o]));
        else terminate(id, x.k, f, o); return; }
      if (a === 'pig' && !P) { x.sel = x.sel === q && x.from !== 'grid' ? null : q; x.from = ''; re(); return; }
      if (x.rk && !P) { var kj = a === 'fib' ? x.k : x.rk; if (ffOf(id, kj, q)) { x.jsel = x.jsel && x.jsel.k === kj && x.jsel.f === q ? null : { k: kj, f: q }; re(); return; } } x.jsel = null;
      x.pick = P && P.side === side && P.f === q && (side === 'R' || P.k === x.k) ? null : { side: side, f: q, k: side === 'L' ? x.k : null }; x.sel = null; re(); return;
    }
    if (a === 'cust') { x.cm = x.cm || {}; x.cm[+v] = 1; re(); return; }
    if (a === 'same' || a === 'nextp' || a === 'on' || a === 'off') {
      var rows = rowsOf(id, x), r = rows[+v]; if (!r) return; x.draft = true; x.cm = x.cm || {}; delete x.cm[+v];
      var sz = (pcOf(r.k) || { size: 1 }).size; if (r.off && a !== 'off') { a = a === 'same' ? 'same' : 'on'; r.off = false; r.f0 = 1; r.f1 = C.fitPorts && a === 'same' ? Math.min(sz, n) : sz; }
      if (a === 'same') r.p0 = r.f0;
      else if (a === 'off') r.off = true;
      else { if (a === 'on') { r.off = false; r.f0 = 1; r.f1 = sz; } var fp = freeFor(rows, +v, n, r.f1 - r.f0 + 1); r.p0 = fp.p; if (a === 'on' && fp.run && fp.run < r.f1 - r.f0 + 1) r.f1 = r.f0 + fp.run - 1; }
      /* (stage 33, item 101) done at once: what it does said in the line (Undo puts it back); a row that clashes waits, said in red */
      var PL0 = plan(id, rows); if (!PL0.bad.length) { x.draft = false; if (PL0.ok) { edit(id, 'ports', function (t) { t.map = PL0.map.slice(); t.mode = 'set'; }, nm(id) + ': ' + PL0.say.replace(/^Will put /, '')); return; } }
      re(); return; }
    if (a === 'apply') { var PL = plan(id, rowsOf(id, x)); if (!PL.ok) return; x.draft = false; edit(id, 'ports', function (t) { t.map = PL.map.slice(); t.mode = 'set'; }, nm(id) + ': ' + PL.say.replace(/^Will put /, '')); return; }
    if (a === 'reset') { x.draft = false; re(); return; }
    if (a === 'undo') { C.undo(); return; }
    /* (stage 33, item 105) its state alone (its terminations as they are); its details go when it is no longer reserve or broken */
    if (a === 'pst') { var p0 = x.sel; setPst(id, [p0], v || '', nm(id) + ': P' + p0 + (v ? ' ' + v : ' cleared') + ((pnOf(id)[p0] && (pstOf(id)[p0] || '') !== (v || '')) ? ', its details dropped (Undo brings them back)' : '')); return; }
    if (a === 'unterm') { var p1 = +v; run(id, x, planOff(id, function (e) { return e.p === p1; }, 'P' + p1)); return; }
    if (a === 'straight') { var L = pcOf(x.k); if (!L) return; edit(id, 'Straight', function (t) { t.map = []; for (var f2 = 1; f2 <= Math.min(L.size, n); f2++) t.map.push({ k: L.key, f: f2, p: f2 }); t.mode = 'straight'; }, nm(id) + ': Straight, ' + cabW(L.key) + ' F1-' + Math.min(L.size, n) + ' on P1-' + Math.min(L.size, n)); return; }
    if (a === 'halves') { var two = [pcOf(x.k)].concat(E.filter(function (p) { return p.key !== x.k; })).filter(Boolean).slice(0, 2);
      if (two.length < 2) { window.UI.toast('Halves needs two cables here: one cable arrives at ' + nm(id) + ' (Straight puts it on all its pigtails)', 'bad'); return; }
      var h2 = Math.ceil(n / 2); edit(id, 'Halves', function (t) { t.map = []; for (var i = 1; i <= Math.min(two[0].size, h2); i++) t.map.push({ k: two[0].key, f: i, p: i }); for (var j = 1; j <= Math.min(two[1].size, n - h2); j++) t.map.push({ k: two[1].key, f: j, p: h2 + j }); t.mode = 'halves'; }, nm(id) + ': Halves, ' + cabW(two[0].key) + ' on P1-' + h2 + ', ' + cabW(two[1].key) + ' on P' + (h2 + 1) + '-' + n); return; }
    if (a === 'free') { edit(id, 'Free', function (t) { t.mode = 'free'; }, nm(id) + ': Free, as you set them'); return; }
    if (a === 'auto') { C.change('terminations as the app sets them at ' + nm(id), function () { var A = ST.A; A.term = Object.assign({}, A.term); var t = Object.assign({}, A.term[id]); delete t.map; delete t.mode; delete t.ff; A.term[id] = t; }, { say: nm(id) + ': terminations as the app sets them' }); }
  }
  /* a drag from a fiber to a pigtail (or the other way): the same as the two taps */
  var drag = null;
  function bind() {
    var st = document.getElementById('tmSet');
    if (st && !st._b) { st._b = 1; st.addEventListener('input', function (e) { var el = e.target, rw = el && el.closest && el.closest('[data-i]'), w = el && el.getAttribute && el.getAttribute('data-r'); if (!rw || !w) return;
      var id = String(ST.panel.at).slice(4), x = xOf(id), rows = rowsOf(id, x), r = rows[+rw.getAttribute('data-i')]; if (!r) return; x.draft = true; r[w] = Math.round(+el.value) || 0; live(id, x); });
      st.addEventListener('change', function (e) { var el = e.target; if (!el || !el.getAttribute || !el.getAttribute('data-r')) return; var id = String(ST.panel.at).slice(4), x = xOf(id), PL = plan(id, rowsOf(id, x));
        if (PL.ok) { x.draft = false; edit(id, 'ports', function (t) { t.map = PL.map.slice(); t.mode = 'set'; }, nm(id) + ': ' + PL.say.replace(/^Will put /, '')); } }); }
    pnBind();
    /* (item 139) a change typed: what it will do said at once; Enter or Do it */
    var ty = document.getElementById('tmType');
    if (ty && !ty._b) { ty._b = 1; ty.addEventListener('input', function () { var id = String(ST.panel.at).slice(4), x = xOf(id), P0 = typed(id, x, x.typed = ty.value), sy = document.getElementById('tmTypeSay'), go = document.getElementById('tmTypeGo');
        if (sy) { sy.hidden = !P0; sy.textContent = P0 ? P0.say : ''; sy.classList.toggle('bad', !!P0 && !P0.ok); } if (go) go.disabled = !(P0 && P0.ok); });
      ty.addEventListener('keydown', function (e) { if (e.key !== 'Enter') return; e.preventDefault(); act('type'); }); }
    var sv = document.getElementById('tmSvg'); if (!sv || sv._b) return; sv._b = 1;
    var at = function (el) { var g = el && el.closest && el.closest('[data-tm]'), a = g && g.getAttribute('data-tm'); return a === 'fib' || a === 'pig' || a === 'rfib' ? { a: a, v: g.getAttribute('data-v'), k: g.getAttribute('data-k') } : null; };
    /* (item 139) a drag over rows on one side (one cable's fibers, or pigtails): those picked, lit as it goes */
    var span = function (D, t) { return t && D && t.a === D.d.a && t.a !== 'rfib' && (t.a !== 'fib' || t.k === D.d.k) && t.v !== D.d.v ? [Math.min(+t.v, +D.d.v), Math.max(+t.v, +D.d.v)] : null; };
    var lit = function (a, k, r) { sv.querySelectorAll('.tmd.msv').forEach(function (g) { g.classList.remove('msv'); }); if (r) sv.querySelectorAll('[data-tm="' + a + '"]').forEach(function (g) { var q = +g.getAttribute('data-v'); if ((a !== 'fib' || g.getAttribute('data-k') === k) && q >= r[0] && q <= r[1]) g.classList.add('msv'); }); };
    sv.addEventListener('pointerdown', function (e) { var d = at(e.target); if (d) drag = { d: d, x: e.clientX, y: e.clientY }; });
    sv.addEventListener('pointermove', function (e) { var D = drag; if (!D || D.d.a === 'rfib') return; var r = span(D, at(document.elementFromPoint(e.clientX, e.clientY))); lit(D.d.a, D.d.k, r); });
    sv.addEventListener('pointercancel', function () { drag = null; lit('', '', null); });
    sv.addEventListener('pointerup', function (e) { var D = drag; drag = null; lit('', '', null); if (!D || Math.hypot(e.clientX - D.x, e.clientY - D.y) < 8) return; var t = at(document.elementFromPoint(e.clientX, e.clientY)); if (!t) return;
      var id = String(ST.panel.at).slice(4), x = xOf(id), r = span(D, t);
      if (r) { if (x.rk) return; if (!(x.ms && x.ms.on)) x.ms = null; msPick(x, t.a === 'fib' ? 'L' : 'R', t.a === 'fib' ? t.k : '', seqTo(r[0], r[1]), true); if (t.a === 'fib') x.k = t.k; x.pick = null; x.sel = null; PN().renderPanel(); return; }
      if ((t.a === 'fib') === (D.d.a === 'fib')) return;
      x.pick = null; if (t.a === 'pig' || D.d.a === 'pig') { var fe = t.a === 'fib' ? t : D.d, pe = t.a === 'fib' ? D.d : t; if (fe.k) x.k = fe.k; terminate(id, fe.k || x.k, +fe.v, +pe.v); return; }
      act(D.d.a, D.d.v, D.d.k); act(t.a, t.v, t.k); });
  }
  /** The letters of the open ODF's cables, for the drawing (stage.js): as a closure's (beta 8.2: its cable entry has them, "same with the closures"). */
  function lettersLit() { var at = String((ST.panel || {}).at || ''), id = at.slice(4); if (at.indexOf('fdu:') !== 0 || C.ptType(id) === 'dnap' || !site(id)) return []; return endsAt(id).map(function (p) { var l = letOf(id, p.key); return { det: ['fib:' + p.key + '|'], side: '', key: p.key, at: id, hole: l, color: p.status === 'existing' ? EXB : NWR, parts: ['cab:' + p.key], words: l + ': ' + cabW(p.key) + ' ' + leadOf(id, p.key, null).txt }; }); }
  window.UIterm = { picked: function (id) { var x = site(id) ? xOf(id) : null, p = x && x.pick, e = x && !p && x.sel != null ? curMap(id).filter(function (q) { return q.p === +x.sel; })[0] : null; return p && (p.side === 'L' || x.rk) ? { k: p.side === 'L' ? p.k || x.k : x.rk, f: p.f } : e ? { k: e.k, f: e.f } : null; }, joining: function (id) { return !!site(id) && !!xOf(id).rk; }, lettersLit: lettersLit, entryHtml: entryHtml, selBar: function (id) { return selBar(id, xOf(id)); }, letOf: letOf, ffNow: ffNow, pigPlan: pigPlan, pigRun: pigRun, html: html, act: act, bind: bind, portOf: portOf, fiberOf: fiberOf, ffOf: ffOf, curMap: curMap, stateOf: stateOf, nPig: nPig, pstOf: pstOf, pnOf: pnOf, noteTxt: noteTxt, setPst: setPst, pnSet: pnSet, pnJoin: pnJoin, pnPick: pnPick, pnRows: pnRows, pnBind: pnBind, WORD: WORD };
})();
