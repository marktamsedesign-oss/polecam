/* G-eSAA · Splicing details · the pipeline (beta 7.33): headless (no document, no page state), so the page (page/*.js), the app's one PDF and
   the Drawing's dots all draw the same sheets from the same answers. Needs Splice (splice.js) and Ask (ask.js), loaded before it.
   - UIjoinCore (also root.UIjoinCore): the joins at each closure or dummy NAP, fiber to fiber, each with a state (planned, spliced, tested,
     future), and the main's fibers cut there. Untouched, a closure's joins are what the engine planned (the app's choice); once changed, they
     are the user's (A.spl[closure]). Connections are traced through the joins, from a new site's or dummy NAP's ports to an ODF's; they are
     what the engine draws. names(): one continuous cable is one leg end to end (L1), its branches L2, L3 …
   - enc: the enclosures' limits (a hybrid closure takes as many splices as its size, a dummy NAP 24, fibers passing through uncut not
     counted), a dummy NAP's ports and pigtails, TBF, the BOQ counts. Each takes K = { A, ctx } (the answers, a compute's result).
   - inject(P, A, D): the page's own changes on its copy of the project (a bypass site, renames kept page-side (D.rec), the blank canvas's
     points and cables (A.canvas), a closure made a dummy NAP or back (A.encType), a closure's size (A.encSize), existing cables added by hand
     (A.xcab)). The app's records are never changed here.
   - open(proj, saved, opts): the page's state from a project (Ask.fromApp) and what the app keeps (meta.splice2 { v: 2, A, D, E, title,
     set }, or a v1 { A, tube } upgraded once).
   - compute(P, A, D, set, o): the answers to the model and the plan (the page's recompute).
   - recompute(proj, saved, opts): the app's call: { P, A, model, issues (left + fix), left, fix, boq, ftp, ctx }; Splice.build(model, ['sld', 'detailed']) gives
     the same sheets as the page's export. opts.stage 'plan' | 'built'; opts.lock: the fibers an export locks (A comes back locked).
   - lock(result): the fibers an export locks, on a copy of a result's answers: { A, add } (the app's One PDF).
   Also a CommonJS module (node tests). Plain ES2015 for old Android WebViews and iOS Safari. */
(function (root) {
  'use strict';
  var SP = root.Splice, AK = root.Ask;
  var fibMark = function () { return root.GeFibMark || (typeof require === 'function' ? require('./fibmark.js') : null); }; /* (beta 8.3) a fiber tagged broken: its rule, shared with the ODN */
  var clone = function (o) { return o == null ? o : JSON.parse(JSON.stringify(o)); };
  var isObj = function (o) { return !!o && typeof o === 'object' && !Array.isArray(o); };

  /* =====================================================================================================
     THE JOINS (UIjoinCore)
     ===================================================================================================== */
  var JC = (function () {
    var SP = root.Splice, fr = function (a, p) { return SP.fmtRanges(a, p || ''); };
    var ST8 = ['planned', 'spliced', 'tested', 'future'], RANK = { future: 0, planned: 1, spliced: 2, tested: 3 };
    var ekey = function (k, f) { return k + '|' + f; };
  
    /* ---------- the network: the cable ends at each point, a point's kind ---------- */
    function netOf(B) {
      if (B._net) return B._net;
      var at = new Map(); B.pieces.forEach(function (p) { [p.from, p.to].forEach(function (x) { if (!at.has(x)) at.set(x, []); at.get(x).push(p); }); });
      var byK = new Map(B.pieces.map(function (p) { return [p.key, p]; }));
      B._net = { at: at, byK: byK }; return B._net;
    }
    var kindOf = function (B, id) { if (String(id).indexOf('off:') === 0) return 'end'; var p = B.ptBy[id]; return !p ? '' : p.type === 'closure' ? 'closure' : p.type === 'dnap' || p.type === 'nap' ? 'dnap' : p.type === 'meet' ? 'meet' : 'end'; }; /* ((stage 39, item 149) a NAP box splices as a dummy NAP does: the main through it, its drop fibers ending on its splitters) */ /* (stage 37, item 141: 'meet', cables that meet with no closure: no splicing, no end) */
    /* (demo 4, the owner: "dummy NAP and hybrid closure act the same thing.. the only difference is that it size and dummy NAP can be serve as ODF of
       SmallCells") a dummy NAP splices like a closure (its joins, the main through its pair port) and also ends connections on its ports */
    /* (beta 8.2, the owner, 1 Jan 2027: "some ODF has 2 or more cables ... also allow splicing to a different cable acting as a closure all inside the ODF") an ODF with fibers of two of its cables spliced to each other (A.term[id].ff) splices as a dummy NAP does: a fiber spliced there goes on, the others end on its ports. B.odfJ: { id: its splices }, set by derive */
    var odfJ = function (B, id) { return !!(B.odfJ && B.odfJ[id]); };
    function odfJoins(B, A) {
      var o = {}; Object.keys(A.term || {}).forEach(function (id) { var L = (A.term[id] || {}).ff, at = netOf(B).at.get(id) || [], seen = {}, J = []; if (!Array.isArray(L) || !L.length || kindOf(B, id) !== 'end') return;
        var ok = function (e) { var p = e && at.filter(function (q) { return q.key === e.k; })[0]; return !!p && +e.f >= 1 && +e.f <= p.size && !seen[ekey(e.k, +e.f)]; };
        L.forEach(function (j) { if (!j || !ok(j.a) || !ok(j.b) || j.a.k === j.b.k) return; seen[ekey(j.a.k, +j.a.f)] = seen[ekey(j.b.k, +j.b.f)] = 1; J.push({ a: { k: j.a.k, f: +j.a.f }, b: { k: j.b.k, f: +j.b.f }, st: ST8.indexOf(j.st) >= 0 ? j.st : 'planned' }); }); if (J.length) o[id] = J; });
      return Object.keys(o).length ? o : null;
    }
    var splicer = function (B, id) { var k = kindOf(B, id); return k === 'closure' || k === 'dnap' || odfJ(B, id); };
    var farOf = function (p, id) { return p.from === id ? p.to : p.from; };
    /** the main FOC at a closure: a cable passing through (two of its pieces end here; the biggest if several), else its biggest cable (one hole) */
    function mainOf(B, id) {
      var pcs = netOf(B).at.get(id) || [], byF = {};
      /* (Beta 7.34, item 65) the cables set as the existing main (two of their pieces here): the main, whatever else passes */
      var mk = pcs.filter(function (p) { return p.main; }); if (mk.length >= 2) return { fid: mk[0].fid, ends: [mk[0].key, mk[1].key], size: Math.min(mk[0].size, mk[1].size), marked: true }; pcs.forEach(function (p) { (byF[p.fid] = byF[p.fid] || []).push(p); });
      var pass = Object.keys(byF).filter(function (f) { return byF[f].length >= 2; }).sort(function (a, b) { return byF[b][0].size - byF[a][0].size; });
      if (pass.length) return { fid: pass[0], ends: byF[pass[0]].slice(0, 2).map(function (p) { return p.key; }), size: Math.min(byF[pass[0]][0].size, byF[pass[0]][1].size) };
      var big = pcs.slice().sort(function (a, b) { return b.size - a.size || (a.status === 'existing' ? -1 : 1); })[0];
      return big ? { fid: big.fid, ends: [big.key], size: big.size } : null;
    }
  
    /* ---------- the app's choice at each closure: the engine's plan (its legs' fibers, cable by cable) as joins; the same fiber on the main: express ---------- */
    function autoOf(B, plan, set) {
      var out = new Map(), stOf = function (l) { return set.stage === 'built' ? (l.state === 'spliced' ? 'spliced' : l.state === 'tested' ? 'tested' : 'planned') : 'planned'; };
      var S = function (id) { if (!out.has(id)) out.set(id, { joins: [], cut: new Set() }); return out.get(id); };
      (plan.legs || []).forEach(function (l) {
        if (!l.routed || l.bad || l.state === 'future') return;
        for (var i = 0; i + 1 < l.fibers.length; i++) {
          var a = l.fibers[i], b = l.fibers[i + 1], X = a.ends.filter(function (e) { return b.ends.indexOf(e) >= 0; })[0]; if (!X || !splicer(B, X)) continue;
          var M = mainOf(B, X), onMain = function (k) { return M && M.ends.indexOf(k) >= 0; }, s = S(X);
          for (var j = 0; j < Math.min(a.list.length, b.list.length); j++) {
            var fa = a.list[j], fb = b.list[j];
            if (M && M.ends.length === 2 && onMain(a.key) && onMain(b.key) && a.key !== b.key && fa === fb) continue; // (express: the main's fiber passes through, uncut)
            s.joins.push({ a: { k: a.key, f: fa }, b: { k: b.key, f: fb }, st: stOf(l), auto: true });
            if (M && M.ends.length === 2) { if (onMain(a.key)) s.cut.add(fa); if (onMain(b.key)) s.cut.add(fb); } // (the main's fiber cut here: it no longer passes through)
          }
        }
      });
      return out;
    }
  
    /* ---------- (demo 5, the owner: "dummy NAP or hybrid closures needs straight splicing every 2km and 4km respectively. So express (main uncut)
       does not mean no splicing on these cases, there will be splicing but straight splicings (ordered splicing but also allow the user to specify
       splicing fibers connections if needed)") the main through a closure or a dummy NAP: Express (uncut) or Straight spliced (cut, F1 to F1, F2 to
       F2… up to the smaller side). The app's suggestion along each new cable: its uncut length from its start, or from its last straight splice;
       at the last dummy NAP before it passes 2 km, or the last hybrid closure before 4 km (A.strKm), Straight spliced; the user's switch (A.str)
       wins, either way. A dummy NAP only where the main fits its 24 splices; none of a kind before the distance: the first one after it.
       (stage 36, item 136, the owner: "automatic closure creation is set to not exceed 2km for light cables and 4km for the non light cables. closure
       type for light cables is a NAP box (dummy NAP) and then for non light cables is the hybrid closures") by the RUN's cable (the app's key, R.cab:
       CABLES' family light, the app's isLight): a light cable at the last dummy NAP (or hybrid closure) before A.strKm.dnap (2 km), any other cable
       at the last hybrid closure before A.strKm.clo (4 km), a dummy NAP on it not counted; a RUN with no cable key (drawn by hand, a demo) as
       before, either. The lengths as before: the pieces' (p.len, the PMI's: the spans as the plan writes them, and the loops). ---------- */
    var DNAP_MAX = 24;
    var km = function (m) { return (Math.round(m / 100) / 10).toFixed(1) + ' km'; };
    function strKm(A) { var k = A.strKm || {}; return { dnap: +k.dnap > 0 ? +k.dnap : 2, clo: +k.clo > 0 ? +k.clo : 4 }; }
    function strRule(B, A, term) {
      var out = new Map(), over = [], K = strKm(A), T = { dnap: K.dnap * 1000, closure: K.clo * 1000 }, U = A.str || {}, byF = {};
      B.pieces.forEach(function (p) { (byF[p.fid] = byF[p.fid] || []).push(p); });
      var CB = root.PoleCore && root.PoleCore.CABLES, litOf = function (fid) { var R = (B.runs || []).filter(function (r) { return String(r.fid) === String(fid); })[0], k = R && R.cab ? String(R.cab) : ''; return !k ? null : CB && CB[k] ? CB[k].fam === 'light' : /^L\d+$/.test(k); };
      /* the user's switch: kept as asked */
      Object.keys(U).forEach(function (id) { if (U[id] === true || U[id] === false) out.set(id, { on: U[id], user: true }); });
      Object.keys(byF).forEach(function (fid) {
        var pcs = byF[fid].slice().sort(function (a, b) { return a.j - b.j; }); if (!pcs.length || pcs[0].status === 'existing') return; /* ((beta 7.59, B1) only an existing cable: a new cable in one piece, longer than its distance, is said too) */
        var total = 0, stops = [], lit = litOf(fid), KS = lit === true ? [['any', T.dnap]] : lit === false ? [['closure', T.closure]] : [['dnap', T.dnap], ['closure', T.closure]], cap = lit === true ? T.dnap : T.closure;
        pcs.forEach(function (p, i) { total += +p.len || 0; if (i === pcs.length - 1) return; var id = p.to, k = kindOf(B, id); if ((k !== 'closure' && k !== 'dnap') || (B.ptBy[id] || {}).type === 'nap') return; /* ((item 149) never at a NAP box) */
          var M = mainOf(B, id); if (!M || M.ends.length !== 2 || String(M.fid) !== String(fid)) return; stops.push({ id: id, s: total, k: k, size: M.size, M: M }); });
        if (!stops.length && total <= cap) return;
        var fits = function (st) { if (st.k !== 'dnap') return true; var tm = term.get(st.id), n = 0; if (tm) tm.forEach(function (fs, k) { if (st.M.ends.indexOf(k) < 0) n += fs.length; }); return st.size + n <= DNAP_MAX; };
        var last = 0, from = pcs[0].from, ons = [];
        for (var guard = 0; guard < 60; guard++) {
          var cands = [];
          KS.forEach(function (tp) {
            var lim = last + tp[1]; if (total <= lim + 1) return;
            var ok = stops.filter(function (st) { return (tp[0] === 'any' || st.k === tp[0]) && st.s > last + 1 && st.s <= lim && U[st.id] !== false && fits(st); });
            if (ok.length) cands.push({ st: ok[ok.length - 1], T: tp[1], k: ok[ok.length - 1].k });
            /* (none of that kind before the distance: the first one after it, so the stretch uncut is as short as it can be) */
            else { var lt = stops.filter(function (st) { return (tp[0] === 'any' || st.k === tp[0]) && st.s > lim && st.s < total - 1 && U[st.id] !== false && fits(st); })[0]; if (lt) cands.push({ st: lt, T: tp[1], k: lt.k, late: true }); }
          });
          var uOn = stops.filter(function (st) { return st.s > last + 1 && U[st.id] === true; })[0], best = cands.sort(function (a, b) { return a.st.s - b.st.s; })[0];
          if (uOn && (!best || uOn.s <= best.st.s)) { ons.push(uOn.s); last = uOn.s; from = uOn.id; continue; }
          if (!best) break;
          var nx = stops.filter(function (st) { return st.s > best.st.s; })[0];
          if (U[best.st.id] == null) out.set(best.st.id, { on: true, auto: true, from: from, len: best.st.s - last, next: nx ? nx.id : pcs[pcs.length - 1].to, nextLen: (nx ? nx.s : total) - last, every: best.T, k: best.k, late: !!best.late, light: lit === true });
          ons.push(best.st.s); last = best.st.s; from = best.st.id;
        }
        /* a stretch still longer than its cable's distance (a light cable's 2 km, a hybrid closure's 4 km) with nothing to straight splice it in: said, as a note */
        var cuts = [0].concat(ons).concat([total]); for (var i = 0; i + 1 < cuts.length; i++) if (cuts[i + 1] - cuts[i] > cap + 1) over.push({ fid: fid, len: cuts[i + 1] - cuts[i], every: cap, k: lit === true ? 'dnap' : 'closure' });
      });
      out.over = over; return out;
    }
  
    /* ---------- (Beta 7.35, item 59, the owner: "allow to re arrange fiber splicing on the in use or active fibers ... to correct record vs
       actual for some fibers are not spliced straight or inorder but sometimes it crosses") the joins found at a closure, as they are: A.asf
       { closure: [{ a: { k, f }, b: { k, f } }] }, between two existing cable ends there. Existing joins: no splice of this work (not in its
       count nor the BOQ), each fiber end in one at most (the first kept) ---------- */
    function foundOf(B, A, id) {
      var L = (A.asf && A.asf[id]) || [], net = netOf(B), ends = (net.at.get(id) || []).map(function (p) { return p.key; }), seen = {}, out = [];
      var ok = function (e) { var p = e && net.byK.get(e.k); return !!p && p.status === 'existing' && ends.indexOf(e.k) >= 0 && +e.f >= 1 && +e.f <= p.size; };
      (Array.isArray(L) ? L : []).forEach(function (j) {
        if (!j || !ok(j.a) || !ok(j.b) || j.a.k === j.b.k) return; var a = { k: j.a.k, f: +j.a.f }, b = { k: j.b.k, f: +j.b.f }, ka = ekey(a.k, a.f), kb = ekey(b.k, b.f);
        if (seen[ka] || seen[kb]) return; seen[ka] = seen[kb] = 1; out.push({ a: a, b: b });
      });
      return out;
    }
    /* ---------- each closure now: the user's joins (A.spl) where it was changed, else the app's choice ---------- */
    function closOf(B, A, auto, id, term, strS) {
      var OJ = odfJ(B, id) ? B.odfJ[id] : null; if (OJ) { strS = null; term = null; } /* (an ODF: only what the user spliced there; nothing passes through uncut) */
      var M = OJ ? null : mainOf(B, id), ends = (netOf(B).at.get(id) || []).map(function (p) { return p.key; }), user = OJ ? { joins: OJ, cut: [] } : A.spl && A.spl[id], src = user || auto.get(id) || { joins: [], cut: [] };
      var byK = netOf(B).byK, okE = function (e) { var p = e && byK.get(e.k); return !!p && ends.indexOf(e.k) >= 0 && e.f >= 1 && e.f <= p.size; };
      var joins = [], idx = new Map(), bad = [], found = [], hit = [], fcut = new Set();
      /* (item 59) the joins found here first: a splice of this work on one of their fibers is left out, and said (hit) */
      (OJ ? [] : foundOf(B, A, id)).forEach(function (j) { var o = { at: id, a: j.a, b: j.b, st: 'tested', found: true, auto: false }; o.id = id + ':' + ekey(o.a.k, o.a.f) + '~' + ekey(o.b.k, o.b.f);
        idx.set(ekey(o.a.k, o.a.f), o); idx.set(ekey(o.b.k, o.b.f), o); found.push(o); if (M && M.ends.length === 2) [o.a, o.b].forEach(function (e) { if (M.ends.indexOf(e.k) >= 0) fcut.add(e.f); }); });
      (src.joins || []).forEach(function (j) {
        if (!okE(j.a) || !okE(j.b)) return; var o = { at: id, a: { k: j.a.k, f: +j.a.f }, b: { k: j.b.k, f: +j.b.f }, st: ST8.indexOf(j.st) >= 0 ? j.st : 'planned', auto: !!j.auto };
        if (j.cef) o.cef = true; /* (stage 36: a splice carried over at a CEF plan's closure, on a fiber no connection used: a spare, as the RUN's fiber was) */
        o.id = id + ':' + ekey(o.a.k, o.a.f) + '~' + ekey(o.b.k, o.b.f);
        var fh = [o.a, o.b].map(function (e) { var q = idx.get(ekey(e.k, e.f)); return q && q.found ? { e: e, j: q } : null; }).filter(Boolean); if (fh.length) { hit.push({ j: o, on: fh }); return; }
        [o.a, o.b].forEach(function (e) { var k2 = ekey(e.k, e.f); if (idx.has(k2)) bad.push({ e: e, j1: idx.get(k2), j2: o }); else idx.set(k2, o); });
        joins.push(o);
      });
      var cut = new Set([].concat(src.cut instanceof Set ? Array.from(src.cut) : src.cut || []).map(Number));
      /* (a dummy NAP: the main's fibers its connections end on are cut there, on its ports) */
      var tm = term && term.get(id), tcut = new Set(); if (tm && M) M.ends.forEach(function (k) { (tm.get(k) || []).forEach(function (f) { cut.add(f); tcut.add(f); }); });
      var cutBase = new Set(cut), str = strS && strS.on && M && M.ends.length === 2 ? strS : null, strF = [];
      fcut.forEach(function (f) { cut.add(f); }); /* (item 59: the main's fibers a join found here takes are cut here; kept out of A.spl's cut) */
      /* (demo 5) the main straight spliced here: cut, and each fiber free on both sides spliced to the same fiber, in order (the fibers the user
         took out of it, nostr, left cut); its splices count as any other, the leg name stays (one RUN: one leg) */
      if (str) {
        var no = new Set(((user && user.nostr) || []).map(Number)), sst = (user && user.strSt) || {};
        for (var f = 1; f <= M.size; f++) {
          cut.add(f); if (no.has(f) || tcut.has(f)) continue; var ka = ekey(M.ends[0], f), kb = ekey(M.ends[1], f); if (idx.has(ka) || idx.has(kb)) continue;
          var o2 = { at: id, a: { k: M.ends[0], f: f }, b: { k: M.ends[1], f: f }, st: ST8.indexOf(sst[f]) >= 0 ? sst[f] : 'planned', auto: true, str: true };
          o2.id = id + ':' + ka + '~' + kb; idx.set(ka, o2); idx.set(kb, o2); joins.push(o2); strF.push(f);
        }
      }
      var express = M && M.ends.length === 2 ? SP.parseRanges('1-' + M.size).filter(function (f) { return !cut.has(f); }) : [];
      return { id: id, main: M, ends: ends, user: !!user, joins: joins, idx: idx, cut: cut, cutBase: cutBase, express: express, twice: bad, dnap: kindOf(B, id) === 'dnap', odf: !!OJ, term: tm || new Map(),
        str: str, strS: strS || null, strF: strF, nostr: ((user && user.nostr) || []).map(Number), found: found, fcut: fcut, hit: hit };
    }
  
    /* ---------- tracing: a fiber from a point, through each closure (its join, else the main's express), to an FDU or a stop ---------- */
    function tracer(B, C) {
      var byK = netOf(B).byK;
      return function (k, f, from) {
        var steps = [{ k: k, f: f, from: from, to: farOf(byK.get(k), from) }], joins = [], seen = {}, cur = steps[0];
        for (var guard = 0; guard < 200; guard++) {
          var at = cur.to; if (!splicer(B, at)) return kindOf(B, at) === 'meet' ? { ok: false, stop: at, steps: steps, joins: joins } : { ok: true, end: at, steps: steps, joins: joins }; /* (stage 37: no fiber goes on where cables meet with no closure) */
          var S = C(at), j = S.idx.get(ekey(cur.k, cur.f)), nx = null;
          if (j) { var o = j.a.k === cur.k && j.a.f === cur.f ? j.b : j.a; nx = { k: o.k, f: o.f }; joins.push({ at: at, j: j }); }
          else if (S.main && S.main.ends.length === 2 && S.main.ends.indexOf(cur.k) >= 0 && !S.cut.has(cur.f)) nx = { k: S.main.ends[0] === cur.k ? S.main.ends[1] : S.main.ends[0], f: cur.f, ex: true };
          if (!nx) return kindOf(B, at) === 'dnap' || odfJ(B, at) ? { ok: true, end: at, steps: steps, joins: joins } : { ok: false, stop: at, steps: steps, joins: joins }; /* (a dummy NAP: ends on its port) */
          var sk = at + '>' + ekey(nx.k, nx.f); if (seen[sk]) return { ok: false, stop: at, steps: steps, joins: joins, loop: true }; seen[sk] = 1;
          cur = { k: nx.k, f: nx.f, from: at, to: farOf(byK.get(nx.k), at), ex: !!nx.ex }; steps.push(cur);
        }
        return { ok: false, stop: cur.to, steps: steps, joins: joins };
      };
    }
    var stOfJoins = function (js) { if (!js.length) return 'planned'; var r = Math.min.apply(null, js.map(function (x) { return RANK[x.j.st]; })); return ST8.filter(function (s) { return RANK[s] === r; })[0]; };
    var sig = function (t) { return t.steps.map(function (s) { return s.k + '@' + s.from; }).join('>') + '>' + (t.end || t.stop); };
  
    /** (beta 8.2, the owner, 1 Jan 2027: "can you allow user to tag a fiber if it is broken? and if an ODF ports is marked reserve then the splicings on the closures should be able to capture that reservation so that he or she will know
        that the ports connected to this fibers are reserve.") What is known of a fiber on each piece of cable: { at: { piece|fiber: { st: 'reserve' | 'broken' | 'spare', say, own: tagged on the fiber itself, by: the point } }, notes: { closure: its lines on the
        drawing } }. A port marked reserve or broken: along its fiber through each closure, as far as it goes; a tag: on its piece, at both its ends, with what happened ((beta 8.3) fibmark.js; own: { v, by, d: its note }) */
    function fiberMarks(ctx, A, tr, closures) {
      var M = {}, N = {}, OW = {}, B = ctx.B, nm = function (id) { var p = B.byId && (B.byId.get ? B.byId.get(id) : B.byId[id]); p = p || B.points.filter(function (x) { return x.id === id; })[0]; return p ? String(p.name || p.pole || '') : ''; }, line = function (id, w, f) { var o = N[id] = N[id] || {}; (o[w] = o[w] || []).push(f); };
      Object.keys(A.term || {}).forEach(function (id) { var T = A.term[id] || {}, s = ctx.plan.sites.get(id), W = (s && s.term) || []; if (!T.pst) return; Object.keys(T.pst).forEach(function (p) { var st = T.pst[p]; if (st !== 'reserve' && st !== 'broken') return; W.forEach(function (w) { var i = (w.ports || []).indexOf(+p); if (i < 0) return;
        var d = (T.pn || {})[p] || {}, x = st === 'reserve' ? [d.site, d.project].filter(Boolean).join(', ') : String(d.rem || d.m && 'break at ' + d.m + ' m' || ''), say = (st === 'reserve' ? 'Reserved at ' : 'On a broken port: ') + nm(id) + ' P' + p + (x ? ' (' + x + ')' : '');
        tr(w.c.key, w.fibers[i], id).steps.forEach(function (q) { M[ekey(q.k, q.f)] = M[ekey(q.k, q.f)] || { st: st, say: say, by: id, port: +p }; if (kindOf(B, q.to) === 'closure') line(q.to, st === 'reserve' ? 'RESERVED' : 'BROKEN PORT', q.f); }); }); }); });
      var FM = fibMark(); Object.keys(A.fmark || {}).forEach(function (e) { Object.keys(A.fmark[e] || {}).forEach(function (k) { var pc = netOf(B).byK.get(k); if (!pc) return; Object.keys(A.fmark[e][k] || {}).forEach(function (f) { var v = A.fmark[e][k][f], brk = FM.isBrk(v), d = brk ? FM.note(A, k, f) : null, w = brk ? FM.words(d, nm) : ''; if (!brk && v !== 'spare') return;
        if (!brk && (M[ekey(k, +f)] || {}).own) return; M[ekey(k, +f)] = { st: brk ? 'broken' : 'spare', own: true, by: e, v: v, d: d, say: (brk ? 'Tagged broken at ' : 'Kept as a spare at ') + nm(e) + (w ? ': ' + w : '') };
        if (brk) [pc.from, pc.to].forEach(function (c) { var E = netOf(B).at.get(c) || [], two = E.some(function (x) { return x.fid !== pc.fid; }); (OW[c] = OW[c] || []).push({ f: +f, d: d, c: two ? pc.cid || pc.size + 'C' : '' }); }); }); }); });
      var out = {}, rest = function (id) { var o = N[id] || {}; return ['RESERVED', 'BROKEN PORT'].filter(function (w) { return o[w]; }).map(function (w) { return w + ': ' + SP.fmtRanges(o[w].filter(function (f, i, L) { return L.indexOf(f) === i; }).sort(function (a, b) { return a - b; }), 'F'); }); }, own = function (id) { return OW[id] ? FM.lines(OW[id], nm, function (F) { return SP.fmtRanges(F, 'F'); }, 60) : []; };
      closures.forEach(function (S) { var L = own(S.id).concat(rest(S.id)); if (L.length) out[S.id] = L; }); ctx.plan.sites.forEach(function (s, id) { if (out[id] || !OW[id]) return; out[id] = own(id); }); return { at: M, notes: out }; /* (an ODF: among its port notes) */
    }
    /* ---------- everything for one state: the closures, the connections, the joins no connection uses, the conflicts, the engine's model ---------- */
    function derive(ctx, A, set, opt) {
      opt = opt || {}; var B = ctx.B; B.odfJ = odfJoins(B, A); var auto = autoOf(B, ctx.plan, set), cache = new Map();
      /* (the fibers the app's connections end on at each dummy NAP, cable end by cable end) */
      var term = new Map(); (ctx.plan.legs || []).forEach(function (l) { if (!l.routed || l.bad || l.state === 'future' || !l.fibers.length) return; [[l.a, l.fibers[0]], [l.b, l.fibers[l.fibers.length - 1]]].forEach(function (x) { if (kindOf(B, x[0]) !== 'dnap') return; if (!term.has(x[0])) term.set(x[0], new Map()); var m = term.get(x[0]); m.set(x[1].key, (m.get(x[1].key) || []).concat(x[1].list)); }); });
      var strS = strRule(B, A, term);
      var C = function (id) { if (!cache.has(id)) cache.set(id, closOf(B, A, auto, id, term, strS.get(id))); return cache.get(id); };
      var closures = B.points.filter(function (p) { return (p.type === 'closure' || p.type === 'dnap' || p.type === 'nap' || odfJ(B, p.id)) && (netOf(B).at.get(p.id) || []).length; }).map(function (p) { return C(p.id); });
      var tr = tracer(B, C), at = netOf(B).at, used = new Set(), conns = [], stops = [], seenPath = new Set();
      /* where connections start: the work's start, then the other new sites and dummy NAPs (a path found from both ends: once) */
      var starts = [A.start].concat(B.points.filter(function (p) { return (p.type === 'site' || p.type === 'dnap') && p.status === 'new' && p.id !== A.start; }).map(function (p) { return p.id; })).filter(Boolean);
      /* ((stage 39, item 149) then each NAP box: its drop fibers, from its splitters to the homing) */
      B.points.forEach(function (p) { if (p.type === 'nap' && starts.indexOf(p.id) < 0) starts.push(p.id); });
      /* (stage 31, F22) and the ends of the ways drawn here through a bypass (an existing exchange's ODF too) */
      (ctx.model.links || []).forEach(function (l) { if (/^x-/.test(l.id) && starts.indexOf(l.a) < 0) starts.push(l.a); });
      var baseUse = new Set(); (ctx.plan.legs || []).forEach(function (l) { if (l.routed && l.fibers.length) l.fibers[0].list.forEach(function (f) { baseUse.add(ekey(l.fibers[0].key, f)); }); });
      var raw = [];
      starts.forEach(function (s0) {
        var S0 = splicer(B, s0) ? C(s0) : null; /* (a dummy NAP: only the fibers that end on its ports start there, not those it splices or passes) */
        (at.get(s0) || []).forEach(function (p) {
          for (var f = 1; f <= p.size; f++) {
            if (S0 && (S0.idx.get(ekey(p.key, f)) || (S0.main && S0.main.ends.length === 2 && S0.main.ends.indexOf(p.key) >= 0 && !S0.cut.has(f)))) continue;
            var t = tr(p.key, f, s0); t.start = s0;
            /* (demo 5) a fiber carried only by straight splices of the main is a spare fiber, not a connection (nor one that stops) */
            var own = t.joins.some(function (x) { return !x.j.str && !x.j.found && !x.j.cef; }); /* (item 59: nor joins found as they are: live fibers, not this work's; stage 36: nor a CEF closure's splices carried over on fibers no connection used) */
            if (t.ok && t.end !== s0 && (own || baseUse.has(ekey(p.key, f)))) { var pk = t.steps.map(function (x) { return ekey(x.k, x.f); }).sort().join(','); if (seenPath.has(pk)) continue; seenPath.add(pk); raw.push(t); }
            else if (!t.ok && own) stops.push(t);
          }
        });
      });
      /* fibers of one way, back to back: one connection (each cable's fibers in the order of the first's, so the engine pairs them as joined) */
      var groups = {}; raw.forEach(function (t) { t.st = stOfJoins(t.joins); var g = sig(t) + '#' + t.st; (groups[g] = groups[g] || []).push(t); });
      Object.keys(groups).forEach(function (g) {
        var T = groups[g].sort(function (a, b) { return a.steps[0].f - b.steps[0].f; }), cur = null;
        T.forEach(function (t) {
          var ok = cur && t.steps.every(function (s, i) { return s.f > cur.ts[cur.ts.length - 1].steps[i].f; });
          if (!ok) { cur = { ts: [] }; conns.push(cur); } cur.ts.push(t);
        });
      });
      conns.forEach(function (c) {
        var t0 = c.ts[0]; c.start = t0.start; c.end = t0.end; c.st = t0.st; c.n = c.ts.length;
        c.pieces = t0.steps.map(function (s, i) { return { k: s.k, from: s.from, to: s.to, ex: s.ex, list: c.ts.map(function (t) { return t.steps[i].f; }) }; });
        c.via = c.pieces.slice(1).map(function (p) { return p.from; });
        c.joins = []; c.ts.forEach(function (t) { t.joins.forEach(function (x) { if (c.joins.indexOf(x.j) < 0) c.joins.push(x.j); used.add(x.j); }); });
        c.key = c.pieces[0].k + ':' + c.pieces[0].list[0]; c.test = (A.ctest || {})[c.key] || null;
      });
      conns.sort(function (a, b) { var sa = starts.indexOf(a.start), sb = starts.indexOf(b.start); return sa - sb || a.pieces[0].list[0] - b.pieces[0].list[0]; });
      conns.forEach(function (c, i) { c.no = i + 1; c.id = 'k' + (i + 1); });
      /* the joins no connection uses: drawn as spares; where each one reaches, both ways */
      var spare = [], strFree = []; closures.forEach(function (S) { S.joins.forEach(function (j) { if (!used.has(j)) (j.str ? strFree : spare).push({ at: S.id, j: j }); }); }); /* (demo 5: the straight splices no connection uses: not listed as spares) */
      var reach = function (at0, e) { var t = tr(e.k, e.f, at0); return t.ok ? { end: t.end, f: t.steps[t.steps.length - 1].f, k: t.steps[t.steps.length - 1].k } : { stop: t.stop }; };
      spare.forEach(function (x) { x.ra = reach(x.at, x.j.a); x.rb = reach(x.at, x.j.b); });
  
      /* the conflicts, only real ones: a fiber end joined twice at one closure, a fiber both expressed and cut, a port used twice, a connection that
         reaches no homing, a fiber spliced while it is in use (live) */
      var conf = [], live = function (k) { var ci = ctx.infoBy[k]; return new Set(ci ? ci.live.concat(ci.liveAtFdu || []) : []); };
      closures.forEach(function (S) {
        S.twice.forEach(function (x) { conf.push({ kind: 'twice', at: S.id, text: 'F' + x.e.f + ' spliced twice at one closure', e: x.e }); });
        if (S.main && S.main.ends.length === 2) S.joins.forEach(function (j) { [j.a, j.b].forEach(function (e) { if (S.main.ends.indexOf(e.k) >= 0 && !S.cut.has(e.f)) conf.push({ kind: 'express', at: S.id, text: 'F' + e.f + ' of the main both passes through and is spliced', e: e }); }); });
        /* (demo 6, item 22, the owner: "existing active and then straight must not generate an error... it can be") a fiber in use straight spliced
           (to the same fiber number) stays active: no conflict, no warning; it counts as a splice */
        S.joins.forEach(function (j) { if (j.str || j.a.f === j.b.f) return; [j.a, j.b].forEach(function (e) { if (live(e.k).has(e.f)) conf.push({ kind: 'live', at: S.id, text: 'F' + e.f + ' is in use (live) but spliced here', e: e }); }); });
      });
      /* (item 59) a splice of this work on a fiber a join found here takes (left out), a connection through a join found here (fibers in use) */
      closures.forEach(function (S) { S.hit.forEach(function (x) { x.on.forEach(function (q) { var o = q.j.a.k === q.e.k && q.j.a.f === q.e.f ? q.j.b : q.j.a; conf.push({ kind: 'found', at: S.id, e: q.e, text: 'F' + q.e.f + ' is joined as found to F' + o.f + ' (in use): a splice of this work on it is left out' }); }); }); });
      conns.forEach(function (c) { c.joins.filter(function (j) { return j.found; }).forEach(function (j) { conf.push({ kind: 'found', at: j.at, c: c, text: 'a new connection runs on fibers joined as found (in use): F' + j.a.f + ' ⇄ F' + j.b.f }); }); });
      var stopG = {}; stops.forEach(function (t) { var g = t.start + '>' + t.stop + '>' + t.steps[0].k; (stopG[g] = stopG[g] || []).push(t); });
      Object.keys(stopG).forEach(function (g) { var T = stopG[g]; conf.push({ kind: 'stop', at: T[0].stop, start: T[0].start, fibers: T.map(function (t) { return t.steps[0].f; }), text: 'reaches no homing: it stops at the closure', last: T.map(function (t) { return t.steps[t.steps.length - 1]; }) }); });
      /* (stage 31, F22: two connections at one ODF on two cables: each cable's fibers on its own window of ports, as the plan gives them) */
      var portAt = function (id, k, f) { var fd = (ctx.plan.fdus || []).filter(function (x) { return x.id === id; })[0], w = fd && (fd.windows || []).filter(function (x) { return x.key === k; })[0], i = w ? w.fibers.indexOf(f) : -1; return i >= 0 && w.ports[i] != null ? w.ports[i] : null; };
      var portUse = {}; conns.forEach(function (c) { var p = c.pieces[c.pieces.length - 1]; p.list.forEach(function (f) { var pt = portAt(c.end, p.k, f), k2 = c.end + '|' + (pt != null ? pt : p.k + '#' + f); if (portUse[k2]) conf.push({ kind: 'port', at: c.end, text: 'port ' + (pt != null ? pt : f) + ' used twice', c: c }); portUse[k2] = c; }); });
      conns.forEach(function (c) { var p = c.pieces[c.pieces.length - 1], lv = live(p.k), hit = p.list.filter(function (f) { return lv.has(f); }); if (hit.length) conf.push({ kind: 'port', at: c.end, c: c, text: 'arrives on ' + fr(hit, 'P') + ', live now (a port used twice)' }); });
  
      /* the engine's model: the connections as its links (each fiber locked to the one joined), the later legs kept, the spares */
      var model = JSON.parse(JSON.stringify(ctx.model)), stage = set.stage === 'built';
      var engSt = function (s) { return s === 'tested' ? 'tested' : s === 'spliced' ? 'spliced' : s === 'future' ? 'future' : stage ? 'tbc' : 'tested'; };
      var links = []; conns.forEach(function (c) {
        if (c.st === 'future') return; var fix = {}; c.pieces.forEach(function (p) { fix[p.k] = p.list.join(','); if (p.list.length === 1) fix[p.k] = String(p.list[0]); });
        var L = { id: c.id, a: c.start, b: c.end, fibers: c.n, state: engSt(c.st), via: c.via, fix: fix }; if (c.test) L.test = c.test; links.push(L);
      });
      (model.links || []).forEach(function (L) { if (L.state === 'future') links.push(L); }); // (a later leg: a second cable, xx-xx)
      model.links = links;
      var sp = {}, strU = {}; spare.concat(strFree).concat(conns.filter(function (c) { return c.st === 'future'; }).reduce(function (a, c) { return a.concat(c.joins.map(function (j) { return { at: j.at, j: j }; })); }, [])).forEach(function (x) {
        if (x.j.str) { (strU[x.at] = strU[x.at] || []).push(x.j.a.f); return; } /* ([E16] demo 5: the rest of the main straight spliced: model.straight) */
        var a = x.j.a, b = x.j.b; if (a.k > b.k) { var t = a; a = b; b = t; } var g = x.at + '|' + a.k + '|' + b.k + '|' + x.j.st;
        var o = sp[g] = sp[g] || { at: x.at, a: { k: a.k, f: [] }, b: { k: b.k, f: [] }, st: engSt(x.j.st) }; o.a.f.push(a.f); o.b.f.push(b.f);
      });
      model.spares = Object.keys(sp).map(function (g) { return sp[g]; });
      /* (beta 7.62) the main's fibers cut at a closure or a dummy NAP and not straight spliced there, for the engine (model.cuts): a splice made
         by hand carried on along its cable stops there (splice.js, model.spares) */
      var cuts = closures.filter(function (S) { return S.main && S.main.ends.length === 2 && S.cut && S.cut.size; }).map(function (S) { return { at: S.id, k: S.main.ends.slice(), f: Array.from(S.cut).filter(function (f) { return S.strF.indexOf(f) < 0; }).sort(function (x, y) { return x - y; }) }; }).filter(function (x) { return x.f.length; });
      if (cuts.length) model.cuts = cuts;
      model.straight = closures.filter(function (S) { return S.str && S.strF.length; }).map(function (S) { return { at: S.id, a: S.main.ends[0], b: S.main.ends[1], f: (strU[S.id] || []).sort(function (x, y) { return x - y; }), all: S.strF.slice() }; });
      /* (what the app itself suggests, the user's switches left out: said beside a switch the user turned) */
      var strApp = A.str && Object.keys(A.str).length ? strRule(B, Object.assign({}, A, { str: {} }), term) : strS;
      var mk = fiberMarks(ctx, A, tr, closures); if (Object.keys(mk.notes).length) model.fnotes = mk.notes; else delete model.fnotes;
      return { marks: mk.at, closures: closures, C: C, conns: conns, spare: spare, conf: conf, model: model, auto: auto, starts: starts, strS: strS, strApp: strApp, strOver: strS.over || [] };
    }
    /** after the engine's plan: a connection it could not draw as joined (its own words) */
    function checkPlan(J, plan) {
      var out = []; J.conns.forEach(function (c) { if (c.st === 'future') return; var l = (plan.legs || []).filter(function (x) { return x.id === c.id; })[0]; if (!l) return; c.leg = l;
        var bad = c.pieces.some(function (p, i) { var f = l.fibers[i]; return !f || f.key !== p.k || f.list.slice().sort(function (x, y) { return x - y; }).join() !== p.list.slice().sort(function (x, y) { return x - y; }).join(); });
        if (bad) out.push({ kind: 'engine', c: c, text: (l.warnings && l.warnings[0]) || 'the plan could not draw it as spliced' }); });
      return out;
    }
  
    /* ---------- changing a closure: its joins copied from the app's choice the first time (each kept "the app's choice" until changed) ---------- */
    function touch(A, J, id) {
      A.spl = Object.assign({}, A.spl); if (A.spl[id]) { A.spl[id] = JSON.parse(JSON.stringify(A.spl[id])); return A.spl[id]; }
      /* (demo 5: the straight splices are not copied: they follow the switch; the fibers taken out of them, nostr, and their states, strSt, are kept) */
      var S = J.C(id); A.spl[id] = { joins: S.joins.filter(function (j) { return !j.str; }).map(function (j) { var o = { a: { k: j.a.k, f: j.a.f }, b: { k: j.b.k, f: j.b.f }, st: j.st, auto: j.auto }; if (j.cef) o.cef = 1; return o; }), cut: Array.from(S.cutBase || S.cut).sort(function (a, b) { return a - b; }) }; return A.spl[id];
    }
    /** why fiber f of cable end k cannot be joined here (null: it can): in use, joined already */
    function whyNot(ctx, S, k, f) {
      var ci = ctx.infoBy[k], j = S.idx.get(ekey(k, f));
      if (j) { var o = j.a.k === k && j.a.f === f ? j.b : j.a; return { why: 'joined', j: j, o: o }; }
      if (S.fcut && S.fcut.has(f) && S.main && S.main.ends.indexOf(k) >= 0) return null; /* (item 59: cut by a join found here: no longer passing, free) */
      if (ci && (ci.live.indexOf(f) >= 0 || (ci.liveAtFdu || []).indexOf(f) >= 0)) return { why: 'live' };
      return null;
    }
  
    /** (demo 3, the owner: "the leg comes from how the cable is drawn in Route") each RUN is one cable end to end, so one leg: a RUN that goes on
        through a closure keeps its leg (L1) on every piece. A new RUN that starts or ends at a closure on another new RUN branches off it: it takes
        that RUN's ID (unless it has an ID of its own) and the next leg, L2, L3… in the order of the branch points along it. An existing RUN: its ID
        and leg as recorded (typed where not known, never renumbered). No ID yet: none (TBF). isClo(id): the point is a closure. */
    function names(runs, A, isClo) {
      var out = {}, cid = A.cid || {}, cleg = A.cleg || {}, up = function (s) { return String(s == null ? '' : s).trim().toUpperCase(); };
      runs = runs || [];
      runs.forEach(function (R) { if (!R.ex) return; var id = up(cid[R.fid]); if (!id) return; var lg = up(cleg[R.fid]).replace(/^L?(\d+)$/, 'L$1'); out[R.fid] = lg ? id + '-' + lg : id; });
      var nu = runs.filter(function (R) { return !R.ex; }), ix = function (R) { return nu.indexOf(R); };
      /* its parent: the new RUN it branches off (one of its ends is a closure along that RUN: inside it, or at its end when that RUN came first) */
      var par = new Map(), at = new Map();
      nu.forEach(function (R) {
        var ends = [R.path[0], R.path[R.path.length - 1]].filter(isClo), best = null;
        nu.forEach(function (Q) {
          if (Q === R) return;
          ends.forEach(function (x) { var k = Q.path.indexOf(x); if (k < 0) return; var inner = k > 0 && k < Q.path.length - 1; if (!inner && ix(Q) > ix(R)) return;
            var sc = (inner ? 0 : 1) * 1e6 + ix(Q); if (!best || sc < best.sc) best = { Q: Q, k: k, sc: sc }; });
        });
        if (best) { par.set(R, best.Q); at.set(R, best.k); }
      });
      var idOf = function (R) { var seen = new Set(); while (R && !seen.has(R)) { seen.add(R); var id = up(cid[R.fid]); if (id) return id; R = par.get(R); } return ''; };
      /* one leg number per ID: the RUN at the root first, then the branches by depth and by where they leave their parent */
      var depth = function (R) { var d = 0, seen = new Set(); while (par.has(R) && !seen.has(R)) { seen.add(R); R = par.get(R); d++; } return d; };
      var grp = {};
      nu.forEach(function (R) { var id = idOf(R); if (!id) return; (grp[id] = grp[id] || []).push(R); });
      Object.keys(grp).forEach(function (id) {
        var G = grp[id].slice().sort(function (a, b) { return depth(a) - depth(b) || (at.get(a) || 0) - (at.get(b) || 0) || ix(a) - ix(b); });
        /* (a branch with an ID of its own is in a group of its own, so it starts at L1) */
        G.forEach(function (R, i) { out[R.fid] = id + '-L' + (i + 1); });
      });
      return out;
    }
  
    /** (item 59) every join found, for the engine: model.found [{ at, a: { k, f: [] }, b: { k, f: [] } }] (one per closure and pair of ends) */
    function foundModel(B, A) {
      var out = []; Object.keys(A.asf || {}).forEach(function (id) { var g = {}; foundOf(B, A, id).forEach(function (j) { var a = j.a, b = j.b; if (a.k > b.k) { var t = a; a = b; b = t; } var k = a.k + '|' + b.k;
        var o = g[k] = g[k] || { at: id, a: { k: a.k, f: [] }, b: { k: b.k, f: [] } }; o.a.f.push(a.f); o.b.f.push(b.f); }); Object.keys(g).forEach(function (k) { out.push(g[k]); }); });
      return out;
    }
    return { foundOf: foundOf, foundModel: foundModel, strKm: strKm, km: km, DNAP_MAX: DNAP_MAX, splicer: splicer, names: names, derive: derive, checkPlan: checkPlan, touch: touch, whyNot: whyNot, mainOf: mainOf, netOf: netOf, kindOf: kindOf, farOf: farOf, ekey: ekey, ST8: ST8, RANK: RANK, tracer: tracer };
  })();
  root.UIjoinCore = JC;

  /* the cable a piece key belongs to: the app keys a piece by its RUN and its two ends ('fid~a~b'), a made-up project by its place ('fid.2') */
  function fidOfKey(k) { k = String(k == null ? '' : k); var i = k.indexOf('~'); return i >= 0 ? k.slice(0, i) : k.replace(/\.\d+$/, ''); }

  /* the cable IDs: the answers' (A.cid, A.cleg: typed on this page) first, else the RUN's own (the app's cable ID; a leg it carries, -L2,
     is kept for an existing cable and left to the joins for a new one: one continuous cable is one leg) */
  function cidMaps(runs, A) {
    var cid = Object.assign({}, A.cid), cleg = Object.assign({}, A.cleg), up = function (s) { return String(s == null ? '' : s).trim().toUpperCase(); };
    (runs || []).forEach(function (R) {
      var own = up(R.cid); if (!own || up(cid[R.fid])) return;
      var m = /^(.+?)-(L\d+)$/.exec(own);
      if (!m) { cid[R.fid] = own; return; }
      cid[R.fid] = m[1]; if (R.ex && !up(cleg[R.fid])) cleg[R.fid] = m[2];
    });
    return { cid: cid, cleg: cleg };
  }

  /* =====================================================================================================
     THE ENCLOSURES (the pure parts of the page's UIenc): K = { A, ctx }
     ===================================================================================================== */
  var DNAP_MAX = JC.DNAP_MAX || 24, LIGHT = 12 /* (a light cable is 12C) */, LEGC = ['#d71920', '#7b3fbf', '#0b7285', '#e8590c', '#2b8a3e'];
  var FIBL = { FIBER: 1, FIBER_USED: 1, FIBER_RESERVED: 1, FIBER_ACTIVE: 1, FIBER_SPARE: 1, FIBER_NEW: 1 };
  function ptType(K, id) { if (String(id).indexOf('off:') === 0) return 'site'; var p = K.ctx.B.ptBy[id]; return p ? p.type : ''; }
  function ptSt(K, id) { var p = K.ctx.B.ptBy[id]; return p ? p.status : 'existing'; }
  function nm(K, id) { return AK.nameOf(K.ctx.B, K.A, id) || id; }
  function sizeOf(K, id) { var e = (K.A.encSize || {})[id]; if (+e) return +e; var p = K.ctx.B.ptBy[id]; return parseInt(p && p.size, 10) || 0; }
  function limit(K, id) { return ptType(K, id) === 'dnap' ? DNAP_MAX : sizeOf(K, id); }
  /* a dummy NAP's splices: the fibers its connections end on there (each spliced to a port's pigtail), as asked or as traced, the more */
  function dnapCount(K, id) {
    var c = K.ctx, asked = ((c.basePlan || c.plan).legs || []).filter(function (l) { return !l.bad && l.state !== 'future' && (l.a === id || l.b === id); }).reduce(function (a, l) { return a + l.n; }, 0);
    var traced = c.J.conns.filter(function (cn) { return cn.st !== 'future' && (cn.start === id || cn.end === id); }).reduce(function (a, cn) { return a + cn.n; }, 0);
    return Math.max(asked, traced);
  }
  /* its ODF ports (pigtails): A.pig[id] when given (0: none), else the ports its connections use; each pigtail takes one of its 24 splices */
  function pigOf(K, id) { var v = (K.A.pig || {})[id]; return v == null || v === '' ? null : Math.max(0, Math.min(DNAP_MAX, +v || 0)); }
  function pigN(K, id) { var g = pigOf(K, id), t = dnapCount(K, id); return g == null ? t : Math.max(g, t); }
  /* a dummy NAP used as a closure only (no fiber ends on it, no ODF ports given): 'closure'; with ports: 'odf' */
  function dnUse(K, id) { return ptType(K, id) !== 'dnap' ? '' : pigN(K, id) > 0 ? 'odf' : 'closure'; }
  function count(K, id) { var S = K.ctx.J.C(id), j = S ? S.joins.length : 0; return ptType(K, id) === 'dnap' ? pigN(K, id) + j : j; }
  /* a dummy NAP's ports: the main through its pair port (in and out), the other cables at its 2 extra round ports */
  function portsOf(K, id) {
    var pcs = (K.ctx.B.pieces || []).filter(function (p) { return p.from === id || p.to === id; }), main = [], extra;
    for (var i = 0; i < pcs.length && !main.length; i++) for (var j = i + 1; j < pcs.length; j++) if (pcs[i].fid === pcs[j].fid) { main = [pcs[i], pcs[j]]; break; }
    /* (stage 31, F21) no cable goes on through it: the biggest in the pair port, and the next one out of it when it is heavier than a light
       cable (it could not take an extra port): two 24C met at a dummy NAP pass its pair port in and out, nothing to fix */
    if (!main.length && pcs.length) { var bs = pcs.slice().sort(function (a, b) { return b.size - a.size; }); main = bs[1] && bs[1].size > LIGHT ? bs.slice(0, 2) : [bs[0]]; }
    extra = pcs.filter(function (p) { return main.indexOf(p) < 0; });
    return { main: main, extra: extra };
  }
  /* the red items: a closure too small, a dummy NAP over its 24, more fibers ending than its pigtails, a heavy cable at a dummy NAP's extra port */
  function limits(K) {
    var out = [], c = K.ctx; if (!c || !c.J) return out;
    (c.model.points || []).forEach(function (p) {
      var id = p.id, t = ptType(K, id);
      if (t === 'closure') { var S = c.J.C(id), n = S ? S.joins.length : 0, m = sizeOf(K, id);
        if (m && n > m) out.push({ kind: 'size', at: id, title: 'Closure too small: ' + nm(K, id), text: n + ' splices in a ' + m + 'C closure: it takes ' + m + ' at most (fibers passing through uncut not counted). Change its size, or splice fewer here' }); }
      if (t === 'dnap') { var k = pigN(K, id), g = pigOf(K, id), tu = dnapCount(K, id);
        k += (c.J.C(id) || { joins: [] }).joins.length;
        if (g != null && tu > g) out.push({ kind: 'pig', at: id, dnap: true, title: 'More fibers end than its ODF ports: ' + nm(K, id), text: tu + ' fibers end on its ports, but it has ' + (g ? g + ' ODF port' + (g > 1 ? 's' : '') + ' (pigtails)' : 'no ODF ports') + '. Give it ' + tu + ' or more ODF ports, or end fewer fibers there' });
        if (k > DNAP_MAX) out.push({ kind: 'size', at: id, dnap: true, title: 'Over a dummy NAP\'s 24 splices: ' + nm(K, id), text: k + ' fibers spliced at the dummy NAP: it takes ' + DNAP_MAX + ' at most (fibers passing through uncut not counted). Use fewer fibers, or a hybrid closure there' });
        portsOf(K, id).extra.forEach(function (pc) { if (pc.size > LIGHT) out.push({ kind: 'light', at: id, dnap: true, title: 'A heavy cable at a dummy NAP: ' + nm(K, id), text: 'A ' + pc.size + 'C at an extra port of the dummy NAP: its 2 extra ports take light cables (' + LIGHT + 'C at most). Bring it through the pair port as the main, or use a hybrid closure' }); }); }
    });
    return out;
  }
  /* TBF where a cable's fibers in use are not known (A.tbf[fid]: { kind: 'active' | 'spare', n }): printed on the cable */
  var tbfTxt = function (t) { return !t ? '' : t.kind === 'spare' ? 'SPARE: TBF (' + (t.n || '?') + ' TO BE USED, SPLICED TO THE NEW FIBER)' : 'IN USE: TBF (ACTIVE)'; };
  function patchTbf(A, base) { var T = A.tbf || {}; base.model.cables.forEach(function (c) { if (T[c.fid]) c.tbf = tbfTxt(T[c.fid]); }); }
  /* the fibers typed as in use on an existing cable added by hand: on the model's cable (prints ACTIVE, a splice to one is refused as live) */
  function patchUsed(A, base) {
    var X = (A.xcab || []).filter(function (x) { return String(x.used || '').trim(); }); if (!X.length) return false;
    base.model.cables.forEach(function (c) { var x = X.filter(function (y) { return y.id === c.fid; })[0]; if (!x) return; c.used = SP.fmtRanges(SP.parseRanges(c.used || '').concat(SP.parseRanges(x.used)).filter(function (f) { return f <= c.size; }), ''); });
    return true;
  }
  /* a point placed on the blank canvas that no cable reaches yet: drawn with NO CABLE YET */
  function looseOf(A, m, B) {
    var have = {}, bp = (B && B.ptBy) || {}; (m.points || []).forEach(function (p) { have[p.id] = 1; });
    return (((A.canvas || {}).recs) || []).filter(function (r) { return !have[r.id] && r.element !== 'ODF' && !r._route && !r._byp2; }).map(function (r) {
      var t = r.bypass ? 'closure' : r.element === 'Site' ? 'site' : r.nap ? 'dnap' : r.closure ? 'closure' : ''; if (!t) return null;
      /* (Beta 7.34, item 60) a bypass placed here: its own symbol (not an ODF's) */
      var o = { id: r.id, type: t, name: String(r.element === 'Site' ? String(r.poleId || '').split(' / ')[0] : r.nap ? r.napId : r.closureId || r.id).toUpperCase(), status: /exist/i.test(r.element === 'Site' ? r.status : (r.boq || {}).cloSt || (r.boq || {}).napSt || r.status) ? 'existing' : 'new', loose: true }; if (r.bypass) o.bypass = true;
      /* (stage 35, item 126) a site with no cable yet: its ODF's ports as its page sets them (its record's size, or the size picked: D.odf, A.size),
         not 12 (the engine's guess for a site with no cable) */
      if (t === 'site' && !r.bypass) { var q = bp[r.id] || {}, sz = +q.ports || +(A.size || {})[r.id] || 0; if (sz) o.ports = sz; if (q.fdu) o.fdu = q.fdu; }
      return o;
    }).filter(Boolean);
  }
  /* a site made a bypass (A.byp): its two ODFs (its own, or a second one beside the first) */
  function injectByp(P, A) {
    var by = {}; P.records.forEach(function (r) { by[r.id] = r; });
    Object.keys(A.byp || {}).forEach(function (id) {
      var r = by[id]; if (!r || r.element !== 'Site') return; if (!A.byp[id]) { r.bypass = false; return; } r.bypass = true;
      var os = P.records.filter(function (q) { return q.element === 'ODF' && (q.id === r._odf || (r._odfs || []).indexOf(q.id) >= 0 || (Math.abs(q.lat - r.lat) < 0.0005 && Math.abs(q.lon - r.lon) < 0.0005)); });
      if (os.length < 2) { var o1 = os[0] || { boq: { odf: '48F' }, lat: r.lat, lon: r.lon, status: r.status }; var o2 = { id: id + '_o2', element: 'ODF', poleId: 'FDU_002', status: o1.status || r.status, boq: { odf: (o1.boq || {}).odf || '48F' }, lat: +(o1.lat || r.lat), lon: +((o1.lon || r.lon) + 0.00012).toFixed(6) }; P.records.push(o2); os.push(o2); }
      r._odfs = os.slice(0, 2).map(function (q) { return q.id; });
    });
  }
  /* the page's own changes on its copy of the project (P, after Ask.applyData): never on the app's records */
  function hav(a, b) { var t = Math.PI / 180, dLa = (b.lat - a.lat) * t, dLo = (b.lon - a.lon) * t, s = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a.lat * t) * Math.cos(b.lat * t) * Math.sin(dLo / 2) * Math.sin(dLo / 2); return 2 * 6371000 * Math.asin(Math.min(1, Math.sqrt(s))); }
  function inject(P, A, D) {
    A = A || {}; injectByp(P, A);
    /* a record's field renamed here and not written by the app (D.rec: a point of the blank canvas, or the app could not write it) */
    /* (stage 37, item 141, the owner: "the page always follows the current plan") a closure's or a dummy NAP's ID kept here names it only while the
       plan still has it there: a pole whose closure was deleted on the plan stays a plain pole (the name kept, back with the closure) */
    var RW = (D && D.rec) || {}, rw = function () { P.records.forEach(function (r) { var o = RW[r.id]; if (!o) return; o = Object.assign({}, o);
      if (!(r.closure || r.closureId)) delete o.closureId; if (!(r.nap || r.napId)) delete o.napId; Object.assign(r, o); }); }; rw();
    hideOver(P, A);
    var X = A.xcab || [], by = {}; P.records.forEach(function (r) { by[r.id] = r; });
    /* the blank canvas: the points and cables the user added by hand (A.canvas), as the survey and Route would have them */
    var cv = A.canvas || {};
    /* (stage 35, item 126, the owner: "i am unable to adjust ports as needed by the user") an ODF placed here takes the size picked on its page
       (D.odf, as an ODF of the survey the app could not write: applyData sizes those, before the canvas is added) */
    var DO = (D && D.odf) || {};
    (cv.recs || []).forEach(function (r) { if (by[r.id]) return; var c = clone(r); if (+DO[c.id] > 0 && c.element === 'ODF') c.boq = Object.assign({}, c.boq, { odf: Math.round(+DO[c.id]) + 'F' }); P.records.push(c); by[c.id] = c; });
    (cv.runs || []).forEach(function (R) { var d = (D && D.run || {})[R.fid] || {}; P.runs.push(Object.assign({}, R, { hand: true }, +d.size ? { size: +d.size } : {}, +d.fpt ? { fpt: +d.fpt } : {})); }); /* ((stage 29, item 77) hand: no length from the points' coordinates) */
    /* a closure or a dummy NAP placed on a cable: in its RUN's path (the cable is cut there into two stretches, same ID and leg) */
    rw();
    /* (Beta 7.34, item 60) a bypass's FDU details kept with the splicing (A.odfx: { odfRecId: { fdu, label, size, st } }): where the app did not
       write them (an ODF of the survey, or the second ODF a site made a bypass gets) */
    Object.keys(A.odfx || {}).forEach(function (id) { var r = by[id], x = A.odfx[id]; if (!r || !x) return;
      if (x.fdu) r.fduId = String(x.fdu); if (x.label != null) r.fduLabel = String(x.label); if (x.size != null) r.boq = Object.assign({}, r.boq, { odf: +x.size ? Math.round(+x.size) + 'F' : '' }); if (x.st) r.status = /exist/i.test(x.st) ? 'Existing' : 'New'; });
    (cv.ins || []).forEach(function (q) { P.runs.forEach(function (R, i) { if (R.fid !== q.fid || R.path.indexOf(q.id) >= 0) return; var k = R.path.indexOf(q.after); if (k < 0 || !by[q.id]) return; var p2 = R.path.slice(); p2.splice(k + 1, 0, q.id); var o = { path: p2 };
      /* ((stage 29, item 77) the span it stands on shared by the two stretches as their measured lengths share it; no loop there) */
      if (Array.isArray(R.segW) && R.segW.length === R.path.length - 1 && by[q.after] && by[R.path[k + 1]]) { var a = hav(by[q.after], by[q.id]), b = hav(by[q.id], by[R.path[k + 1]]), w = R.segW[k], s2 = R.segW.slice(), l2 = (R.loopW || []).slice(); s2.splice(k, 1, w == null ? null : Math.round(w * (a + b > 0 ? a / (a + b) : 0.5)), w == null ? null : w - Math.round(w * (a + b > 0 ? a / (a + b) : 0.5))); l2.splice(k + 1, 0, 0); o.segW = s2; o.loopW = l2; }
      P.runs[i] = Object.assign({}, R, o); }); });
    /* a closure made a dummy NAP, or back, and a closure's size, where the app could not write its record (kept here) */
    Object.keys(A.encType || {}).forEach(function (id) {
      var r = by[id], t = A.encType[id]; if (!r || !t) return;
      /* (stage 37, item 141) a type changed here on an enclosure the plan no longer has (deleted there): left out, kept for when it is back;
         a pole given a closure here (from: 'pole') keeps it */
      if (t.from !== 'site' && t.from !== 'pole' && !(r.closure || r.closureId || r.nap || r.napId)) return; var st = /exist/i.test((r.boq || {}).cloSt || (r.boq || {}).napSt || '') ? 'Existing' : 'New';
      /* an end's ODF made a dummy NAP: its record a pole with a dummy NAP, its ODF record left out (the dummy NAP's ports take the fibers ending there) */
      if (t.from === 'site') { if (t.to !== 'dnap') return; var near = function (q) { return q.element === 'ODF' && (q.id === r._odf || (Math.abs(q.lat - r.lat) < 0.0005 && Math.abs(q.lon - r.lon) < 0.0005)); };
        P.records = P.records.filter(function (q) { return !near(q); }); by = {}; P.records.forEach(function (q) { by[q.id] = q; });
        r.element = 'Pole'; r.poleId = 'P-' + String(id).toUpperCase(); r.nap = true; r.napId = t.name; r.boq = { napType: 'Dummy NAP', napSt: /exist/i.test(r.status || '') ? 'Existing' : 'New' }; delete r.siteKind; delete r._odf; return; }
      if (t.to === 'dnap') { delete r.closure; delete r.closureId; r.nap = true; r.napId = t.name; r.boq = { napType: 'Dummy NAP', napSt: st }; }
      else { delete r.nap; delete r.napId; r.closure = true; r.closureId = t.name; r.boq = { clo: (+(A.encSize || {})[id] || 24) + 'C', cloSt: st }; }
    });
    Object.keys(A.encSize || {}).forEach(function (id) { var r = by[id]; if (r && (r.closure || r.closureId)) r.boq = Object.assign({}, r.boq, { clo: A.encSize[id] + 'C' }); });
    if (!X.length) { stOver(P, A); delete P._B; return; }
    /* existing cables added by hand at a free port (A.xcab): a RUN each, to a record of its far end (or a stub pole, xb_…) */
    X.forEach(function (x, i) {
      var at = by[x.at]; if (!at) return; var end = x.to && by[x.to] ? x.to : null;
      if (!end) { end = 'xb_' + x.id; if (!by[end]) { var rec = { id: end, element: 'Pole', poleId: 'X-' + String(x.id).toUpperCase(), status: 'Existing', boq: {}, lat: +(at.lat + 0.0022 * (i % 2 ? -1 : 1)).toFixed(6), lon: +(at.lon + 0.0031).toFixed(6) };
          var tx = (A.encType || {})[end]; if (tx && tx.to === 'dnap') { rec.nap = true; rec.napId = tx.name; rec.boq = { napType: 'Dummy NAP', napSt: 'Existing' }; }
          P.records.push(rec); by[end] = rec; } }
      var d = (D && D.run || {})[x.id] || {};
      P.runs.push({ fid: x.id, n: 90 + i, size: +d.size || +x.size || 12, fpt: +d.fpt || 12, ex: true, path: [x.at, end], len: +x.len || 0, xcab: true });
    });
    stOver(P, A); delete P._B;
  }
  /* (Beta 7.34, items 64/65: "cable must be set to existing or new.. other elements as well"; "homing 1 and 2 ODF connecting cable should be allow
     to set as Existing main fiber") New or Existing set here on a record of the survey (A.st: { recId: 'New' | 'Existing' }) and New, Existing or
     the existing main on a cable (A.cst: { fid: { ex, main } }), kept with the splicing (the survey's record unchanged); a point or a cable
     placed here keeps its own (its record in A.canvas) */
  /* (Beta 7.34, item 66: "allow users to delete elements as needed") a survey's closure, dummy NAP, ODF or cable removed from the splicing details
     (A.hide: { id: true }): left out here only, its record unchanged; a closure or a dummy NAP leaves a plain pole the cable passes, an ODF's site
     and its ODF go (its cable ends at the pole before it), a cable goes */
  function hideOver(P, A) {
    var H = (A && A.hide) || {}, ids = Object.keys(H).filter(function (k) { return H[k]; }); if (!ids.length) return;
    var gone = {}, by = {}; P.records.forEach(function (r) { by[r.id] = r; });
    ids.forEach(function (id) {
      /* ((stage 39, item 149) a NAP box left out here: its pole keeps its others, each its own place (<pole>~nap, ~nap2)) */
      var mN = /^(.*)~nap(\d*)$/.exec(id), q0 = mN && by[mN[1]]; if (q0 && Array.isArray(q0._naps)) { q0._naps = q0._naps.slice(); q0._naps[mN[2] ? +mN[2] - 1 : 0] = null; return; }
      var r = by[id]; if (!r) return; var b = r.boq = Object.assign({}, r.boq);
      if (r.closure || r.closureId || r.nap || r.napId) { delete r.closure; delete r.nap; r.closureId = ''; r.napId = ''; ['clo', 'cloSt', 'cloAuto', 'napType', 'napSt', 'napSz'].forEach(function (k) { delete b[k]; }); delete r.bypass; return; }
      gone[id] = 1; [r._odf].concat(r._odfs || []).forEach(function (o) { if (o) gone[o] = 1; });
      if (r.element === 'Site') P.records.forEach(function (q) { if (q.element === 'ODF' && Math.abs(q.lat - r.lat) < 0.0005 && Math.abs(q.lon - r.lon) < 0.0005) gone[q.id] = 1; });
    });
    P.records = P.records.filter(function (r) { return !gone[r.id]; });
    P.runs = P.runs.filter(function (R) { return !H[R.fid]; }).map(function (R) { return R.path.some(function (x) { return gone[x]; }) ? Object.assign({}, R, { path: R.path.filter(function (x) { return !gone[x]; }) }) : R; }).filter(function (R) { return R.path.length > 1; });
  }
  function setStOf(r, st, by) {
    var b = r.boq = Object.assign({}, r.boq);
    if (r.bypass || r.element === 'Site' || r.element === 'ODF') { r.status = st; (r._odfs || []).concat(r._odf ? [r._odf] : []).forEach(function (o) { if (by[o]) by[o].status = st; }); return; }
    if (r.closure || r.closureId) b.cloSt = st; else if (r.nap || r.napId) b.napSt = st; else r.status = st;
  }
  function stOver(P, A) {
    var S = (A && A.st) || {}, CS = (A && A.cst) || {}, by = {}; P.records.forEach(function (r) { by[r.id] = r; });
    Object.keys(S).forEach(function (id) { if (by[id] && /^(New|Existing)$/.test(S[id])) setStOf(by[id], S[id], by); });
    P.runs.forEach(function (R) { var o = CS[R.fid]; if (!o || typeof o !== 'object') return; R.ex = !!o.ex; if (o.ex && o.main) R.main = true; else delete R.main; });
  }
  /* fiber lines that cross on a drawing (its primitives): where */
  function crossings(prims) {
    var segs = [], X = [];
    prims.forEach(function (p, pi) { if (p.k !== 'pl' || !FIBL[p.lay]) return; for (var i = 1; i < p.pts.length; i++) segs.push({ a: p.pts[i - 1], b: p.pts[i], pi: pi }); });
    for (var i = 0; i < segs.length; i++) for (var j = i + 1; j < segs.length; j++) {
      var s = segs[i], t = segs[j]; if (s.pi === t.pi) continue;
      var r0 = s.b[0] - s.a[0], r1 = s.b[1] - s.a[1], q0 = t.b[0] - t.a[0], q1 = t.b[1] - t.a[1], den = r0 * q1 - r1 * q0; if (Math.abs(den) < 1e-9) continue;
      var w0 = t.a[0] - s.a[0], w1 = t.a[1] - s.a[1], u = (w0 * q1 - w1 * q0) / den, v = (w0 * r1 - w1 * r0) / den;
      if (u > 1e-6 && u < 1 - 1e-6 && v > 1e-6 && v < 1 - 1e-6) { var x = s.a[0] + u * r0, y = s.a[1] + u * r1; if (!X.some(function (o) { return Math.abs(o[0] - x) < 0.05 && Math.abs(o[1] - y) < 0.05; })) X.push([x, y]); }
    }
    return X;
  }
  /* the BOQ counts: closures by size, dummy NAPs, splices (a straight splice is a splice), terminations, patch cords (a bypass's) */
  function boqOf(K) {
    var c = K.ctx, J = c.J, pts = c.model.points || [], o = { clo: {}, cloEx: [], dnap: 0, dnapEx: 0, spl: [], splN: 0, str: [], strN: 0, term: [], termN: 0, cord: [], cordN: 0 }, dnBy = {};
    (c.plan.fdus || []).forEach(function (f) { if (f.type === 'dnap') dnBy[f.id] = f; });
    pts.forEach(function (p) {
      var t = ptType(K, p.id), st = ptSt(K, p.id), S = J.C(p.id), n = S ? S.joins.length : 0;
      if (t === 'closure' && !p.bypass) { if (st === 'existing') o.cloEx.push(p.id); else { var k = (sizeOf(K, p.id) || '?') + 'C'; o.clo[k] = (o.clo[k] || 0) + 1; } }
      if (t === 'dnap') { if (st === 'existing') o.dnapEx++; else o.dnap++; }
      /* a bypass: patch cords, not splices; each cord two terminations (a port on ODF1, one on ODF2) */
      if (p.bypass) { if (n) { o.cord.push({ id: p.id, n: n }); o.cordN += n; o.term.push({ id: p.id, n: 2 * n }); o.termN += 2 * n; } return; }
      /* (Beta 7.33: a new dummy NAP: its splices as its page counts them, each pigtail one, and its terminations its pigtails, the spare ones
         too; one outside the job none; an existing one as before: its joins, and the ports its connections end on) */
      if (t === 'dnap' && st !== 'existing') { var nd = dnBy[p.id] && !dnBy[p.id].beyond ? count(K, p.id) : 0; if (nd) { o.spl.push({ id: p.id, n: nd }); o.splN += nd; } }
      else if ((t === 'closure' || t === 'dnap' || (S && S.odf)) && n) { o.spl.push({ id: p.id, n: n }); o.splN += n; } /* ((beta 8.2) and the splices made inside an ODF) */
      /* ((stage 39, item 149) a NAP box: each fiber of the main dropped to a splitter one splice, and its joins) */
      else if (t === 'nap') { var nn = (dnBy[p.id] && !dnBy[p.id].beyond ? dnapCount(K, p.id) : 0) + n; if (nn) { o.spl.push({ id: p.id, n: nn }); o.splN += nn; } }
      if ((t === 'closure' || t === 'dnap') && n) { var ns = S.strF.length; if (ns) { o.str.push({ id: p.id, n: ns }); o.strN += ns; } }
    });
    (c.plan.fdus || []).forEach(function (f) { if (ptType(K, f.id) === 'nap') return; /* ((item 149) spliced, not terminated) */ var n = f.type === 'dnap' && ptSt(K, f.id) !== 'existing' ? (f.beyond ? 0 : pigN(K, f.id)) : f.legs.reduce(function (a, l) { return a + l.ports.length; }, 0); if (n) { o.term.push({ id: f.id, n: n }); o.termN += n; } });
    return o;
  }

  /* =====================================================================================================
     THE PAGE'S STATE AND THE PIPELINE
     ===================================================================================================== */
  /* the page's own data, checked: the sizes it knew (D.odf, D.run) and the record fields renamed here that the app did not write (D.rec) */
  var REC_FIELDS = ['closureId', 'napId', 'poleId', 'fduId', 'fduLabel'];
  function cleanD(d) {
    var D = AK.cleanData(d); D.rec = {};
    if (isObj(d) && isObj(d.rec)) Object.keys(d.rec).forEach(function (id) { var r = d.rec[id], o = {}; if (!isObj(r)) return; REC_FIELDS.forEach(function (f) { if (typeof r[f] === 'string' && r[f].trim()) o[f] = r[f].trim().slice(0, 60); }); if (Object.keys(o).length) D.rec[id] = o; });
    return D;
  }
  /* the answers from what was kept: the Ask core's own (checked, those about records no longer there dropped) and the page's (joins, cable IDs,
     enclosures, canvas, texts …) as they were. P: the project with the page's own changes injected (its points are answered too) */
  function answersOf(P, raw) {
    var A = AK.mergeAnswers(P, isObj(raw) && raw.v === 1 ? raw : null);
    if (isObj(raw)) Object.keys(raw).forEach(function (k) { if (!(k in A)) A[k] = clone(raw[k]); });
    return A;
  }
  /* (stage 36, item 131, follow-up) a site's splicing answers carried over once, when the chain first gains its CEF plan's closure on the
     riser pole. The app gives the cut (the CEF's UG cable: R.cut { run, site, clo }) and the project as it was without it (P.cefOld). The
     RUN's piece at the site (K0: <run>~<site>~<far end>) is now the UG cable (the site to the closure) and the RUN's piece on from the
     closure (K1). As a splicer does it: at the closure each of the RUN's fibers that reached the site (terminated on an ODF port: live, this
     work's, reserve, broken or vacant; in a connection; joined fiber to fiber in the ODF) goes straight onto the UG cable's fiber of the
     same number (F n to F n, where the UG cable has that many), so each ODF port keeps the same outside fiber end to end. The answers on K0
     go to the UG cable at the site (its terminations, the ODF's fiber to fiber joins, a TBF there, the readings of a connection from
     there), to K1 at the far end (the joins there, the joins found as they are, a TBF there) and to both (the fibers an export locked); a
     line or words moved by hand on the single line to K1. A.cefIn[<the UG cable>] = { run, site, clo, from (K0), ug, to (K1), n (the
     splices made), was (each answer as it was, kept: nothing is lost), held: [{ at, kind, f, p }] (what could not be carried: said on that
     ODF's or closure's page, something to check, until Checked: ok) }. Nothing is written until the page saves a change (the same each
     time it opens until then); null: nothing to carry (no answer names K0: the app's choice there, as at any new closure). */
  function cefCarry(P, s, opts) {
    var raw = s.A, old = P.cefOld; if (!old || !isObj(raw)) return null;
    var done = isObj(raw.cefIn) ? raw.cefIn : {}, cuts = (P.runs || []).filter(function (R) { return R.cef && isObj(R.cut); });
    if (!cuts.some(function (R) { return !done[R.fid]; })) return null;
    var st0 = open(old, s, opts), B0 = AK.bridge(st0.P), B1 = AK.bridge(P), txt = JSON.stringify(raw) + JSON.stringify(isObj(s.E) ? s.E : {}), cutAt = {};
    cuts.forEach(function (R) { cutAt[R.cut.run + '|' + R.cut.site] = R; });
    var olds = B0.pieces.filter(function (p) { return [p.from, p.to].some(function (e) { var R = cutAt[p.fid + '|' + e]; return R && !done[R.fid]; }) && txt.indexOf(p.key) >= 0; });
    if (!olds.length) return null;
    var ctx0 = compute(st0.P, st0.A, st0.D, st0.set, { E: st0.E, title: st0.title }), A = clone(raw), E = clone(isObj(s.E) ? s.E : {}), In = {};
    /* (beta 7.57, E2) edits saved before 7.57 named their cables by their places in this chain, the one they were made on: read by it
       (SP.editsNow), before the closure changes the cables */
    var ekOld = !(isObj(s.set) && +s.set.ek >= EKEYS); if (ekOld) E = SP.editsNow(E, ctx0.model).E;
    var same = function (p, a, b) { return (p.from === a && p.to === b) || (p.from === b && p.to === a); };
    var pcOf = function (fid, a, b) { return B1.pieces.filter(function (p) { return p.fid === fid && (b == null || same(p, a, b)); })[0] || null; };
    olds.forEach(function (p0) {
      var ends = [p0.from, p0.to], cs = ends.map(function (e) { return cutAt[p0.fid + '|' + e] || null; });
      var mid = ends.map(function (e, i) { return cs[i] ? cs[i].cut.clo : e; }), K1 = mid[0] !== mid[1] ? pcOf(p0.fid, mid[0], mid[1]) : null;
      var Ku = cs.map(function (R) { return R ? pcOf(R.fid) : null; }), to = {}, was = {}, held = [];
      ends.forEach(function (e, i) { to[e] = cs[i] ? Ku[i] : K1 || (cs[1 - i] && cs[1 - i].cut.clo === e ? Ku[1 - i] : null); });
      var T = K1 || Ku[0] || Ku[1], keep = function (k, v) { if (!(k in was) && v !== undefined) was[k] = clone(v); };
      var mapE = function (e, k, f) { if (k !== p0.key) return { k: k, f: f }; var t = to[e]; return t && f >= 1 && f <= t.size ? { k: t.key, f: f } : null; };
      /* an existing ODF where an existing cable (K0) became the CEF's new UG cable: its pigtails take a new cable only on its vacant ports, as
         the app sets them (fibers from F1), so its terminations and its fibers at the closure are the app's there (answers on them: to check) */
      var noT = {}; ends.forEach(function (e, i) { var q = B1.ptBy[e]; noT[e] = !!(cs[i] && Ku[i] && q && q.status === 'existing' && p0.status === 'existing' && Ku[i].status !== 'existing'); });
      var hitJ = function (j) { return !!j && isObj(j.a) && isObj(j.b) && (j.a.k === p0.key || j.b.k === p0.key); };
      var joinsOf = function (L, e, kind, ok) {
        var o = []; L.forEach(function (j) {
          if (!hitJ(j)) { o.push(j); return; } var a = mapE(e, j.a.k, +j.a.f), b = mapE(e, j.b.k, +j.b.f);
          if (a && b && (!ok || ok(a) && ok(b))) o.push(Object.assign({}, j, { a: a, b: b })); else held.push({ at: e, kind: kind, f: j.a.k === p0.key ? +j.a.f : +j.b.f });
        }); return o;
      };
      /* the terminations and the joins at each end of K0 */
      ends.forEach(function (e) {
        var t = A.term && A.term[e], t2 = isObj(t) ? Object.assign({}, t) : null, hit = false;
        if (t2 && Array.isArray(t.map)) t2.map = t.map.reduce(function (o, x) { if (!x || x.k !== p0.key) { o.push(x); return o; } hit = true; var m = noT[e] ? null : mapE(e, x.k, +x.f); if (m) o.push({ k: m.k, f: m.f, p: +x.p }); else held.push({ at: e, kind: 'term', f: +x.f, p: +x.p }); return o; }, []);
        if (t2 && Array.isArray(t.ff) && t.ff.some(hitJ)) { hit = true; t2.ff = joinsOf(t.ff, e, 'ff'); }
        if (hit) { keep('term:' + e, t); A.term = Object.assign({}, A.term); A.term[e] = t2; }
        var sp = A.spl && A.spl[e]; if (isObj(sp) && Array.isArray(sp.joins) && sp.joins.some(hitJ)) { keep('spl:' + e, sp); A.spl = Object.assign({}, A.spl); A.spl[e] = Object.assign({}, sp, { joins: joinsOf(sp.joins, e, 'join') }); }
        var af = A.asf && A.asf[e]; if (Array.isArray(af) && af.some(hitJ)) { keep('asf:' + e, af); A.asf = Object.assign({}, A.asf); A.asf[e] = joinsOf(af, e, 'asf', function (x) { var q = B1.pieceBy[x.k]; return !!q && q.status === 'existing'; }); }
      });
      /* a TBF at a cable end, the fibers an export locked, a connection's readings */
      Object.keys(A.ctbf || {}).forEach(function (k) { var i = k.indexOf('|'), at = k.slice(0, i); if (k.slice(i + 1) !== p0.key) return; keep('ctbf:' + k, A.ctbf[k]); A.ctbf = Object.assign({}, A.ctbf); var v = A.ctbf[k]; delete A.ctbf[k]; if (to[at]) A.ctbf[at + '|' + to[at].key] = v; else held.push({ at: at, kind: 'tbf' }); });
      Object.keys(A.legs || {}).forEach(function (lid) {
        var L = A.legs[lid]; if (!isObj(L) || !isObj(L.fix) || L.fix[p0.key] == null) return; keep('fix:' + lid, L.fix);
        var v = L.fix[p0.key], fs = SP.parseRanges(String(v)), fx = Object.assign({}, L.fix), tl = []; delete fx[p0.key];
        [K1, Ku[0], Ku[1]].forEach(function (t) { if (t && tl.indexOf(t) < 0) tl.push(t); });
        tl.forEach(function (t) { if (fx[t.key] != null) return; if (fs.every(function (f) { return f <= t.size; })) fx[t.key] = v; else held.push({ at: ends[Ku.indexOf(t)] || ends[0], kind: 'fix', f: fs[0] }); });
        A.legs = Object.assign({}, A.legs); A.legs[lid] = Object.assign({}, L, { fix: fx });
      });
      Object.keys(A.ctest || {}).forEach(function (k) {
        var i = k.lastIndexOf(':'); if (k.slice(0, i) !== p0.key) return; var f = +k.slice(i + 1), cn = (ctx0.J.conns || []).filter(function (c) { return c.key === k; })[0], at = cn ? cn.start : ends[0], m = mapE(at, p0.key, f);
        keep('ctest:' + k, A.ctest[k]); A.ctest = Object.assign({}, A.ctest); var v = A.ctest[k]; delete A.ctest[k]; if (m) A.ctest[m.k + ':' + m.f] = v; else held.push({ at: at, kind: 'test', f: f });
      });
      /* the single line: K0's line or words moved by hand (its fibers' words at a closure: that closure's cable end) */
      var rk = function (k) {
        if (k === 'cab:' + p0.key || k === 'clbl:' + p0.key || k === 'len:' + p0.key) return T ? k.slice(0, k.indexOf(':') + 1) + T.key : null;
        var fp = 'fib:' + p0.key + '|'; if (k.indexOf(fp) === 0) { var rest = k.slice(fp.length), at = rest.split('|')[0]; return to[at] ? 'fib:' + to[at].key + '|' + rest : null; } /* (beta 7.57, E2: fib:<its cable's key>|<the point>|<piece>) */
        return k;
      };
      var ren = function (O) { if (!isObj(O)) return O; var O2 = {}, hit = false; Object.keys(O).forEach(function (k) { var n = rk(k); if (n !== k) hit = true; if (n && !(n in O2)) O2[n] = O[k]; }); return hit ? O2 : O; };
      if (isObj(E.sld)) { var s2 = ren(E.sld); if (isObj(s2['@at'])) s2 = Object.assign({}, s2, { '@at': ren(s2['@at']) }); if (JSON.stringify(s2) !== JSON.stringify(E.sld)) { keep('E.sld', E.sld); E.sld = s2; } }
      /* the closure: the RUN's fibers that reached the site straight onto the UG cable's */
      ends.forEach(function (e, i) {
        var R = cs[i], ku = Ku[i]; if (!R || done[R.fid] || !ku) return; var clo = R.cut.clo, S = {};
        if (noT[e]) { In[R.fid] = { run: p0.fid, site: e, clo: clo, from: p0.key, ug: ku.key, to: K1 ? K1.key : '', n: 0, exOdf: 1, held: [] }; return; }
        var inC = {}, usr = {}, add = function (f, st, u) { f = +f; if (!(f >= 1)) return; if (!S[f] || st) S[f] = st || 'planned'; if (st) inC[f] = 1; if (u || st) usr[f] = 1; };
        var jn = function (a, b, f) { var o = { a: a, b: b, st: S[f] }; if (!inC[f]) o.cef = 1; return o; }; /* (a fiber no connection used: a spare splice, not a connection of this work) */
        var site0 = ctx0.plan.sites && ctx0.plan.sites.get(e); if (site0) (site0.term || []).forEach(function (w) { if (w.c && w.c.key === p0.key) w.fibers.forEach(function (f) { if (f != null) add(f); }); });
        var t0 = raw.term && raw.term[e]; if (isObj(t0)) { (Array.isArray(t0.map) ? t0.map : []).forEach(function (x) { if (x && x.k === p0.key) add(x.f, '', 1); }); (Array.isArray(t0.ff) ? t0.ff : []).forEach(function (j) { [j && j.a, j && j.b].forEach(function (x) { if (isObj(x) && x.k === p0.key) add(x.f, '', 1); }); }); }
        (ctx0.J.conns || []).forEach(function (cn) { cn.pieces.forEach(function (pc) { if (pc.k === p0.key) pc.list.forEach(function (f) { add(f, cn.st); }); }); });
        var fs = Object.keys(S).map(Number).sort(function (a, b) { return a - b; }), ok = fs.filter(function (f) { return f <= ku.size; });
        /* (past the UG cable: those the app had terminated by itself are its choice again; a port held already says its fiber) */
        fs.filter(function (f) { return f > ku.size && usr[f] && !held.some(function (h) { return h.at === e && h.kind === 'term' && h.f === f; }); }).forEach(function (f) { held.push({ at: e, kind: 'fiber', f: f }); });
        if (!B0.ptBy[clo]) { /* a closure new to the chain: these splices are its own */
          if (K1 && ok.length && !(A.spl && A.spl[clo])) { A.spl = Object.assign({}, A.spl); A.spl[clo] = { joins: ok.map(function (f) { return jn({ k: K1.key, f: f }, { k: ku.key, f: f }, f); }), cut: [] }; }
        } else { /* the CEF's closure on an As-Plan pole that had one: its joins as they were (K0's on the UG cable), and the RUN's fibers that passed it uncut spliced straight */
          var C0 = ctx0.J.C(clo), sp1 = A.spl && A.spl[clo], M0 = C0 && C0.main;
          var js = isObj(sp1) && Array.isArray(sp1.joins) ? sp1.joins.slice() : joinsOf((C0 ? C0.joins : []).filter(function (j) { return !j.found; }).map(function (j) { return { a: { k: j.a.k, f: j.a.f }, b: { k: j.b.k, f: j.b.f }, st: j.st, auto: j.auto }; }), clo, 'join');
          var thru = !!(M0 && M0.ends.length === 2 && M0.ends.indexOf(p0.key) >= 0 && String(M0.fid) === String(p0.fid)), kn = thru ? M0.ends.filter(function (k) { return k !== p0.key; })[0] : '';
          var on = {}; js.forEach(function (j) { on[j.a.k + '|' + j.a.f] = on[j.b.k + '|' + j.b.f] = 1; });
          if (thru) ok.forEach(function (f) { if (C0.cut.has(f) || on[ku.key + '|' + f] || on[kn + '|' + f]) return; js.push(jn({ k: ku.key, f: f }, { k: kn, f: f }, f)); });
          keep('spl:' + clo, sp1); A.spl = Object.assign({}, A.spl); A.spl[clo] = Object.assign({}, isObj(sp1) ? sp1 : {}, { joins: js, cut: thru ? [] : isObj(sp1) && Array.isArray(sp1.cut) ? sp1.cut : Array.from((C0 && (C0.cutBase || C0.cut)) || []) });
        }
        In[R.fid] = { run: p0.fid, site: e, clo: clo, from: p0.key, ug: ku.key, to: K1 ? K1.key : '', n: ok.length, held: [] };
      });
      var mine = Object.keys(In).filter(function (u) { return In[u].from === p0.key; }); if (!mine.length) return;
      held.forEach(function (h) { var u = mine.filter(function (x) { return In[x].site === h.at || In[x].clo === h.at; })[0] || mine[0]; In[u].held.push(h); });
      In[mine[0]].was = was;
    });
    if (!Object.keys(In).length) return null;
    /* a site whose terminations were the app's (no map of its own): the same port for each fiber now, else written as they were (a map) */
    var ctx1 = null;
    Object.keys(In).forEach(function (u) {
      var x = In[u], e = x.site, t0 = raw.term && raw.term[e], s0 = ctx0.plan.sites && ctx0.plan.sites.get(e), ku = B1.pieceBy[x.ug]; if ((isObj(t0) && Array.isArray(t0.map) && t0.map.length) || !s0 || !ku || x.exOdf) return;
      var want = []; (s0.term || []).forEach(function (w) { w.ports.forEach(function (p, i) { var f = w.fibers[i], k = w.c.key === x.from ? (f <= ku.size ? ku.key : null) : w.c.key; if (p != null && f != null && k) want.push({ k: k, f: f, p: p }); }); });
      ctx1 = ctx1 || compute(P, answersOf(P, clone(A)), st0.D, st0.set, { E: E, title: st0.title });
      var s1 = ctx1.plan.sites && ctx1.plan.sites.get(e), have = {}; if (s1) (s1.term || []).forEach(function (w) { w.ports.forEach(function (p, i) { have[p] = w.c.key + '|' + w.fibers[i]; }); });
      if (want.every(function (m) { return have[m.p] === m.k + '|' + m.f; })) return;
      A.term = Object.assign({}, A.term); A.term[e] = Object.assign({ mode: 'free' }, A.term[e], { map: want }); x.map = 1;
    });
    A.cefIn = Object.assign({}, raw.cefIn, In);
    return { A: A, E: E, ek: ekOld };
  }
  /* (stage 36, item 131, follow-up) what could not be carried over onto a CEF plan's UG cable: one thing to check on each ODF's or closure's page */
  function cefChecks(A, B) {
    var o = [], In = isObj(A.cefIn) ? A.cefIn : {}, fr = function (a, p) { return SP.fmtRanges(a, p); };
    Object.keys(In).forEach(function (u) {
      var x = In[u]; if (!isObj(x) || x.ok || !Array.isArray(x.held) || !x.held.length) return;
      var by = {}; x.held.forEach(function (h) { if (h && B.ptBy[h.at]) (by[h.at] = by[h.at] || []).push(h); });
      var ug = B.pieceBy[x.ug], R = (B.runs || []).filter(function (r) { return r.fid === x.run; })[0], run = R && R.n ? 'RUN ' + R.n : 'its cable';
      Object.keys(by).forEach(function (at) {
        var L = by[at], g = function (k) { return L.filter(function (h) { return h.kind === k; }); }, w = [];
        var t = g('term'); if (t.length) w.push('ports ' + fr(t.map(function (h) { return h.p; }), 'P') + ' (they were on ' + fr(t.map(function (h) { return h.f; }), 'F') + ')');
        var tf = t.map(function (h) { return h.f; }), fb = g('fiber').filter(function (h) { return tf.indexOf(h.f) < 0; }); if (fb.length) w.push(fr(fb.map(function (h) { return h.f; }), 'F') + ' of ' + run + ', not spliced on');
        var j = g('join').concat(g('asf'), g('ff')); if (j.length) w.push('joins on ' + fr(j.map(function (h) { return h.f; }), 'F'));
        if (g('fix').length) w.push('fibers an export locked');
        var ts = g('test'); if (ts.length) w.push('the readings of ' + (ts.length > 1 ? ts.length + ' connections' : 'a connection'));
        if (g('tbf').length) w.push('a TBF');
        o.push({ kind: 'cef', at: at, ug: u, title: 'Check at ' + AK.nameOf(B, A, at), go: (B.ptBy[at].type === 'closure' ? 'enc:' : 'fdu:') + at,
          text: 'Not carried onto the CEF plan\'s UG cable (' + (ug ? ug.size + ' fibers' : 'not there now') + ') when its closure came in on ' + run + ': ' + w.join('; ') + '. Kept as they were: see to them here, then tap Checked.' });
      });
    });
    return o;
  }
  /* (beta 7.57, E2's check, the owner: "Make sure Keep both's id renaming also renames the new keys") A cable piece is named by its RUN and
     its two ends, the ends in sorted order (<fid>~<a>~<b>, Ask's bridge), and the answers and the drawings' edits name it so (A.legs[].fix,
     the joins, cab:/clbl:/len:/fib:/spl: and the label places). A project kept beside one of the same name (Keep both) gets new record ids
     and the app swaps them wherever they are written, but new ids do not sort as the old ones did: <fid>~<b>~<a> is then written where the
     plan says <fid>~<a>~<b>, and the piece's answers and edits would be lost (pruned, or drawn on nothing). Each such name is put back in the
     plan's order, once, when the work is read (s: the saved work; P: the project with it; null: nothing to put back). Only the exact names of
     this project's pieces, read the other way round, are matched: nothing else in the text is touched. */
  function endsNow(P, s) {
    if (P.keys !== 'ends') return null;
    var B = AK.bridge(P), fl = {}, L = [];
    B.pieces.forEach(function (p) { var e = [String(p.from), String(p.to)].sort(); if (e[0] === e[1]) return; var f = p.fid + '~' + e[1] + '~' + e[0]; if (!fl[f]) { fl[f] = p.fid + '~' + e[0] + '~' + e[1]; L.push(f); } });
    if (!L.length) return null;
    var txt = JSON.stringify(s); if (!L.some(function (f) { return txt.indexOf(f) >= 0; })) return null;
    var esc = function (t) { return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); };
    L.sort(function (a, b) { return b.length - a.length; }); /* (the longest first: an end that holds '~', a NAP box's <pole>~nap) */
    var re = new RegExp('(^|[^A-Za-z0-9~])(' + L.map(esc).join('|') + ')(?=$|[^A-Za-z0-9~]|~[0-9]+(?:[^A-Za-z0-9]|$))', 'g'), n = 0; /* (whole names; a twin's ~2 after it stays) */
    var t2 = txt.replace(re, function (m, a, f) { n++; return a + fl[f]; });
    return n ? JSON.parse(t2) : null;
  }
  /* the page's state: saved = meta.splice2 ({ v: 2, A, D, E, title, set }; the app's own call may leave out v) or a v1 meta.splice ({ A, tube })
     upgraded, or none */
  function open(proj, saved, opts) {
    opts = opts || {}; var s = isObj(saved) ? saved : null, v2 = !!(s && (s.v === 2 || isObj(s.set) || isObj(s.D) || isObj(s.E))), set0 = (v2 ? s.set : s) || {};
    var P = Object.assign({}, proj); delete P._B; delete P._dataKey; delete P._base;
    var D = cleanD(v2 ? s.D : null), raw = s && isObj(s.A) ? s.A : null;
    P.records = clone(proj.records || []); P.runs = clone(proj.runs || []);
    AK.applyData(P, D); inject(P, raw || {}, D);
    if (s && !opts.endsOk) { var s1 = endsNow(P, s); if (s1) return open(proj, s1, Object.assign({}, opts, { endsOk: true })); } /* (beta 7.57: a copy kept beside, Keep both) */
    var cv = raw && P.cefOld && v2 ? cefCarry(P, s, opts) : null; if (cv) raw = cv.A; /* (stage 36: a site's answers onto its CEF plan's UG cable) */
    var A = answersOf(P, raw), sE = cv ? cv.E : v2 ? s.E : null;
    var set = { stage: (opts.stage || set0.stage) === 'built' ? 'built' : 'plan', tube: set0.tube === 'fresh' ? 'fresh' : 'lowest' };
    if (v2 && set0.detOne) set.detOne = true;
    if (v2 && set0.outs1) set.outs1 = true; /* (splice.js portOf: as before 7.76, for the guard tests) */
    if (v2 && set0.lanesOff) set.lanesOff = true; /* (beta 7.57, E7: the detailed drawing's fiber order by number, kept with the work) */
    /* (beta 7.70, the owner: "it takes up too many sheet", and "Fold when I press Arrange") the detailed drawing in rows (the engine's [E75]): a splicing whose
       first questions are not answered yet starts so; one drawn before stays as it is until Arrange (set.rows, kept with the work) */
    /* ((beta 7.71, the owner: "i cannot see where the wires is going", "Single Line diagram legends is a mess") 2: in rows from left to right and back, as the single line folds: the
       engine's [E76]; sldRows 2: the single line's rows whole on each sheet, [E78]. One 7.70 laid in rows (true) and kept, or a single line kept: as it was, until Arrange) */
    var none = function (v) { return !(raw && raw.started && raw.toDone && raw.countDone) && !(isObj(sE) && isObj(sE[v]) && Object.keys(sE[v]).length); };
    /* (beta 7.74, the owner: "photo1 offers compact drawing and info that are useful for the user without redundancy labels. "A" separation is ok but only if necessary") rows 3: every
       row from left to right, the cable back between them, a letter only to another sheet: the engine's [E80]; one 7.71 laid (2) and kept: as it was, until Arrange */
    if (none('det') || (v2 && set0.ports)) set.ports = 1; /* ((beta 7.76, the owner: "show the whole ODF ports ... including the spare ... also same with the access network") an ODF's ports past its cables said in its box (splice.js model.odfAll): a splicing begun or arranged from here on; one kept stays as it is) */
    if (none('det') || (v2 && set0.rows === 3)) set.rows = 3; else if (v2 && set0.rows) set.rows = set0.rows === 2 ? 2 : true;
    if ((v2 && set0.sldRows === 2) || none('sld')) set.sldRows = 2;
    if (!v2 || +set0.ek >= EKEYS || (cv && cv.ek)) set.ek = EKEYS; /* (beta 7.57, E2: its edits' keys are 7.57's; else read once, keysNow) */
    return { P: P, A: A, D: D, set: set, E: isObj(sE) ? { sld: Object.assign({}, sE.sld), det: Object.assign({}, sE.det) } : { sld: {}, det: {} }, title: v2 && isObj(s.title) ? clone(s.title) : {}, v: v2 ? 2 : s && s.A ? 1 : 0 };
  }
  /* (beta 7.57, E2, the owner: "splicing edits jump to another cable") The drawing's edits saved before 7.57 were kept by places in
     lists (a cable's place among the cables, a connection's number). Read once when saved work is opened, by the plan as it
     is then (the engine's editsNow: each old key of a part the drawing has is renamed; one that names no part now stays where it is, never
     put on another part), and marked (set.ek) so they are not read again: a second run changes nothing. st: { E, set } (the page's state,
     or open()'s); true: st.E was changed (st.set is marked either way). Nothing is written until the page saves a change. */
  var EKEYS = 2;
  function keysNow(st, ctx) {
    if (!st || (isObj(st.set) && +st.set.ek >= EKEYS)) return false;
    var r = SP.editsNow && ctx && ctx.model ? SP.editsNow(st.E, ctx.model) : { n: 0 };
    st.set = Object.assign({}, st.set, { ek: EKEYS }); if (!r.n) return false;
    st.E = r.E; ctx.model.edits = st.E; return true;
  }
  /* (beta 7.57, E15, the owner: "Splicing text boxes drift ~2.4 mm when another is added, ~0.6 mm when a closure is hidden") each text box its
     own place on the single line (A.texts[i].at: [x, y], the drawing's units), so another text box added, or a closure hidden, never moves it.
     One without (just added, or an older project's: drawn on a place stacked by the text boxes' order and count, under the drawing's top,
     plus its move by hand E.sld['note:<id>'] dx, dy) given, once, the place it is drawn on now (the engine's plan.noteAt); its move by hand
     stays its edit, from that place now: drawn exactly as before. st: { A, E } (the page's state, or open's), changed in place; ctx: compute's
     for it. true: changed (compute again) */
  var atOk = function (a) { return Array.isArray(a) && a.length === 2 && typeof a[0] === 'number' && typeof a[1] === 'number' && isFinite(a[0]) && isFinite(a[1]); };
  var noteFree = function (A) { return ((A && A.texts) || []).some(function (t) { return t && String(t.s || '').trim() && !atOk(t.at); }); };
  function notesAt(st, ctx) {
    if (!st || !noteFree(st.A) || !ctx || !ctx.model || !SP.build) return false;
    var d = null; try { d = SP.build(Object.assign({}, ctx.model), ['sld']).plan.noteAt; } catch (e) { d = null; } if (!d) return false;
    var n = 0, L = st.A.texts.map(function (t) { var p = t && !atOk(t.at) ? d[t.id] : null; if (!p || !atOk(p)) return t; n++; return Object.assign({}, t, { at: [p[0], p[1]] }); });
    if (!n) return false;
    st.A = Object.assign({}, st.A, { texts: L }); return true;
  }
  /* the answers to the model and the plan: the page's recompute. o: { E: the drawing's edits, title: the title block's, lanesOff }; set.lanesOff
     (beta 7.57, E7): "Fiber order: by number" on the detailed drawing, saved with the work, so the page, its export and the One PDF agree */
  function compute(P, A, D, set, o) {
    o = o || {}; set = set || { stage: 'plan', tube: 'lowest' };
    /* the project rebuilt each time from its records as they came, with the page's own changes */
    P._dataKey = null; AK.applyData(P, D || AK.freshData()); inject(P, A, D);
    var base = AK.compute(P, A, set), ctx = base;
    /* the cables' names: an existing cable its ID and leg as recorded; a new one its ID and its leg (L1 end to end, a branch L2 …) */
    var B = base.B, ids = cidMaps(P.runs, A), NM = JC.names(P.runs, ids, function (id) { var p = B.ptBy[id]; return !!p && p.type === 'closure'; });
    base.model.cables.forEach(function (c) { c.name = NM[c.fid] || ''; });
    patchTbf(A, base);
    /* (item 59) the joins found at closures: their fibers in use, so the engine gives them to no leg (model.found) */
    var fnd = JC.foundModel(B, A); if (fnd.length) base.model.found = fnd;
    if (patchUsed(A, base) || fnd.length) { base.plan = SP.assign(base.model); base.infoBy = {}; (base.plan.cableInfo || []).forEach(function (c) { base.infoBy[c.key] = c; }); }
    /* the joins at each closure are the data: connections traced through them, drawn by the engine (its links locked to the joined fibers) */
    var J = JC.derive(base, A, set);
    J.model.title = Object.assign({}, J.model.title, o.title); J.model.edits = o.E || { sld: {}, det: {} }; if (o.lanesOff || set.lanesOff) J.model.noLanes = true; /* (beta 7.57, E7: set.lanesOff, as saved) */ J.model.texts = (A.texts || []).slice();
    J.model.points = (J.model.points || []).concat(looseOf(A, J.model, B));
    if (set.ports) J.model.odfAll = true; if (set.rows) J.model.detRows = set.rows === 2 || set.rows === 3 ? set.rows : true; if (set.sldRows === 2) J.model.sldRows = 2;
    if (set.detOne) J.model.grid = false; /* the detailed drawing on one sheet, its words smaller */
    J.model.ctbf = Object.keys(A.ctbf || {}).map(function (k) { var t = A.ctbf[k], q = k.split('|'); return { at: q[0], key: q[1], kind: t.kind, n: t.n }; });
    /* (Beta 7.33, the owner: "dummy nap was set to have 8 pigtails but details says P1-P24") a dummy NAP's pigtails and splices on the drawings
       as its page counts them: its ODF ports as set (A.pig) or as used, the more (pigN); its splices, its pigtails and its joins (count) */
    var K0 = { A: A, ctx: { B: B, basePlan: base.plan, plan: base.plan, J: J } };
    (J.model.points || []).forEach(function (p) { if (p.type !== 'dnap') return; p.pig = pigN(K0, p.id); p.splN = count(K0, p.id); });
    var plan = SP.assign(J.model); J.conf = J.conf.concat(JC.checkPlan(J, plan));
    ctx.basePlan = base.plan; ctx.baseInfo = base.infoBy; ctx.plan = plan; ctx.model = J.model; ctx.J = J; ctx.cids = ids;
    ctx.cab = {}; J.model.cables.forEach(function (c) { ctx.cab[c.id] = c; });
    ctx.infoBy = {}; (plan.cableInfo || []).forEach(function (c) { ctx.infoBy[c.key] = c; });
    ctx.fduBy = {}; (plan.fdus || []).forEach(function (f) { ctx.fduBy[f.id] = f; });
    ctx.unnamed = J.model.cables.filter(function (c) { return !c.name; }).map(function (c) { return c.id; });
    ctx.kmap = {}; (plan.cables || []).forEach(function (c) { ctx.kmap[c.k] = c.key; });
    ctx.connBy = {}; J.conns.forEach(function (c, i) { c.color = LEGC[i % LEGC.length]; c.label = 'Connection ' + c.no; ctx.connBy[c.id] = c; });
    /* the enclosures' limits: a closure too small, a dummy NAP over its 24 splices, a heavy cable at a dummy NAP's extra port */
    J.conf = J.conf.concat(limits({ A: A, ctx: ctx })).concat(cefChecks(A, B)); /* (stage 36: what a site's CEF closure could not carry over) */
    return ctx;
  }
  /* the fibers an export locks (it issues the drawing), from the plan the answers give (the joins follow it) */
  function lockOf(ctx, A) { return AK.locks({ B: ctx.B, qs: ctx.qs, plan: ctx.basePlan || ctx.plan }, A); }
  /* what is still to fix: the page's red items (a splice conflict, a limit, a connection that reaches no homing, a size too small); the
     questions still to answer are ctx.left (counted as if every homing were picked, so the number only goes down) */
  function fixesOf(ctx, A) {
    var n = 0, J = ctx.J, dist = (ctx.reach && ctx.reach.dist) || {};
    n += J.conf.length + (ctx.sizeIssues || []).length;
    if (A.toDone && !J.conns.length && (A.to || []).length) n++;
    (A.to || []).forEach(function (t) { if (dist[t] == null) n++; });
    if (A.toDone && A.start && !(A.to || []).length && !(A.later || []).length) n++;
    return n;
  }
  /* the BOQ, as the app counts it: closures by size and state, dummy NAPs, the ODFs, splices per enclosure, terminations per ODF / dummy NAP */
  function boqOut(K) {
    var b = boqOf(K), c = K.ctx, cl = {}, name = function (id) { return nm(K, id); };
    (c.model.points || []).forEach(function (p) {
      if (ptType(K, p.id) !== 'closure' || p.bypass || p.loose) return; var st = ptSt(K, p.id) === 'existing' ? 'Existing' : 'New', size = (sizeOf(K, p.id) || '?') + 'C', k = size + '|' + st;
      (cl[k] = cl[k] || { size: size, st: st, n: 0 }).n++;
    });
    return { closures: Object.keys(cl).map(function (k) { return cl[k]; }), dnaps: b.dnap, dnapsExisting: b.dnapEx,
      odfs: (c.plan.fdus || []).filter(function (f) { return f.type !== 'dnap' && !/^off:/.test(f.id); }).map(function (f) { return { id: f.id, name: name(f.id), size: f.cap || 0, st: f.existing ? 'Existing' : 'New' }; }),
      splices: b.spl.map(function (x) { return { enc: x.id, name: name(x.id), n: x.n }; }), splicesN: b.splN, straight: b.strN,
      terminations: b.term.map(function (x) { return { at: x.id, name: name(x.id), n: x.n }; }), terminationsN: b.termN, patchCords: b.cordN };
  }
  /* the fiber termination plan: one row per ODF / dummy NAP port */
  function ftpOut(ctx) {
    /* (stage 35, item 116) a reserve port's site, site ID, project and reserve date, a broken port's break (m) and remarks ([E63]) */
    return SP.ftp(ctx.plan).map(function (r) { return { port: r.port, fdu: r.fdu, fiber: r.fiber, cable: r.cable, far: r.far, state: r.state, otdr: r.otdr, opm: r.opm, date: r.date, site: r.site, at: r.at,
      resSite: r.rsite || '', resSiteId: r.rsiteId || '', resProject: r.rproject || '', resDate: r.rdate || '', breakM: r.bm != null ? r.bm : '', breakRem: r.brem || r.rfrom || '' /* ((beta 7.86) a reading copied from the port at the other end: where it was read) */, cableType: r.ctype || '' }; }); /* (item 125) 72C FOC AE */
  }
  /* the FTP as CSV (Excel opens it), the same columns as its table sheet; (stage 35, item 116) the reserve and broken ports' details in
     columns at the end, so a reader of the older columns reads them as before; (item 125) then its cable's size and AE / UG */
  function ftpCsv(rows) {
    var q = function (v) { v = String(v == null ? '' : v); return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    return [['Site', 'ODF (FDU ID)', 'Port', 'Fiber', 'Cable ID / leg', 'Goes to (site, port)', 'State', 'OTDR', 'OPM', 'Date', 'Reserved for (site)', 'Site ID / PLA ID', 'Project', 'Reserve date', 'Break at (m)', 'Remarks', 'Cable (size, AE / UG)']].concat(rows.map(function (r) { return [r.site, r.fdu, 'P' + r.port, r.fiber === '' || r.fiber == null ? '' : 'F' + r.fiber, r.cable, r.far, r.state, r.otdr, r.opm, r.date, r.resSite, r.resSiteId, r.resProject, r.resDate, r.breakM, r.breakRem, r.cableType]; }))
      .map(function (a) { return a.map(q).join(','); }).join('\r\n') + '\r\n';
  }
  /* the fibers an export locks, on a copy of a result's answers: { A (the same object when nothing more is locked), add (how many) } */
  function lock(res) {
    if (!res || !res.ctx || !isObj(res.A)) return { A: res && res.A, add: 0 };
    var lk = lockOf(res.ctx, res.A); if (!lk.add && res.A.locked) return { A: res.A, add: 0 };
    var A = clone(res.A); A.locked = true; lk.apply(A); return { A: A, add: lk.add || 0 };
  }
  /* the app's call: from a project (Ask.fromApp of the host's data) and what it keeps, everything the page would show and print.
     opts: { stage: 'plan' | 'built', lock: the fibers an export locks, app: the app's own call (no difference here) } */
  function recompute(proj, saved, opts) {
    opts = opts || {}; var st = open(proj, saved, opts), o = { E: st.E, title: st.title }, ctx = compute(st.P, st.A, st.D, st.set, o), add = 0;
    if (keysNow(st, ctx)) o.E = st.E; /* (beta 7.57, E2: edits saved before 7.57, on their keys of now) */
    if (opts.lock) { var L = lock({ ctx: ctx, A: st.A }); if (L.A !== st.A) { st.A = L.A; add = L.add; ctx = compute(st.P, st.A, st.D, st.set, o); } }
    var K = { A: st.A, ctx: ctx };
    return { version: VERSION, P: st.P, A: st.A, D: st.D, E: st.E, title: st.title, set: st.set, ctx: ctx, model: ctx.model, issues: (ctx.left || 0) + fixesOf(ctx, st.A), left: ctx.left || 0, fix: fixesOf(ctx, st.A),
      boq: boqOut(K), ftp: ftpOut(ctx), locked: add };
  }

  var VERSION = 'pipe-7.33';
  var SplicePipe = { version: VERSION, recompute: recompute, lock: lock, open: open, compute: compute, keysNow: keysNow, notesAt: notesAt, noteFree: noteFree, answersOf: answersOf, cleanD: cleanD, inject: inject, lockOf: lockOf, fixesOf: fixesOf,
    boqOf: boqOf, boqOut: boqOut, ftpOut: ftpOut, ftpCsv: ftpCsv, fidOfKey: fidOfKey, cidMaps: cidMaps, crossings: crossings, LEGC: LEGC,
    enc: { DNAP_MAX: DNAP_MAX, LIGHT: LIGHT, ptType: ptType, ptSt: ptSt, nm: nm, sizeOf: sizeOf, limit: limit, dnapCount: dnapCount, pigOf: pigOf, pigN: pigN, dnUse: dnUse, count: count,
      setStOf: setStOf, portsOf: portsOf, limits: limits, tbfTxt: tbfTxt, patchTbf: patchTbf, patchUsed: patchUsed, looseOf: looseOf, injectByp: injectByp } };
  root.SplicePipe = SplicePipe;
  if (typeof module !== 'undefined' && module.exports) module.exports = SplicePipe;
})(typeof window !== 'undefined' ? window : globalThis);
