  /* ================= beta 4.6: Splicing details (the single line diagram and the splicing details, Access OSP) =================
     The splicing details of an As-Plan or As-Built project. The approved Ask & Draw page (vendor/splice/splice.html, with the questions
     in ask.js and the drawing engine splice.js) runs in a frame over the app (#spliceSheet), as the CEF plan does, and this part is the
     app's side of it (window.__spliceHost). The page reads the project as it is: the survey records (sites, ODFs, closures, dummy NAPs,
     poles) and the cable RUNs of Route. It asks a few plain questions; the answers are kept in the project (meta.splice) and travel with
     it (Share, backup, the team mailbox), taken whole with the project ((beta 7.57, no merge) Replace, Keep both or Cancel; never put
     together with this phone's). One source of truth: a size changed on the page is written on the
     project's own ODF record (its FDU size) or cable RUN (its size, fibers per buffer, cable ID), as Route and the record form would.
     Exports go through the app's save and share. An accepted task is view-only.
     meta.splice = { v: 1, A: the page's answers, tube: 'lowest' | 'fresh', at, by, o (who saved it), made }
     A phone on an older version keeps meta.splice as it came (it does not know it) and sends it back unchanged. */
  const SPL_PAGE = 'vendor/splice/splice.html', ODN_SPL_PAGE = 'vendor/odn/splice.html', /* (beta 7.72, ODN session 7) an ODN project's own splicing page: the company's rules, the LCPs, the closures */ SPL_MAX = 200000, SPL_NEW_SIZES = [...new Set(Object.values(CAB).filter((c) => !c.odn).map((c) => c.cores))].sort((a, b) => a - b);
  let splNow = null; // { name, focus, wrote }: the project open on the page; wrote: a record or a cable was changed there
  /** A project's splicing answers, well formed (null: none, or not readable). */
  function spliceClean(s) {
    if (!s || typeof s !== 'object' || s.v !== 1 || !s.A || typeof s.A !== 'object' || Array.isArray(s.A)) return null;
    let n = 0; try { n = JSON.stringify(s.A).length; } catch (e) { return null; } if (n > SPL_MAX) return null;
    const t = (v, k) => String(v == null ? '' : v).slice(0, k);
    return { v: 1, A: s.A, tube: s.tube === 'fresh' ? 'fresh' : 'lowest', at: t(s.at, 40), by: t(s.by, 100), o: t(s.o, 120), made: t(s.made || s.at, 40) };
  }
  /* (stage 26) meta.splice2: the redesigned page's work, beside meta.splice (v1), never in place of it. An older phone keeps only the
     answers it knows and saves them back as the later copy: written to meta.splice2 it never overwrites the new work. It keeps meta.splice2
     as it came (a project new to it takes the meta whole) and sends it back unchanged; its own copy never gets newer, so it never wins.
     meta.splice2 = { v: 2, A: the answers (the joins, the enclosures, the TBFs…), D: the page's data overrides (D.rec renames, D.odf / D.run
     sizes as the page last knew them: kept as given, not read here), E: the drawing's edits, title: the title block's edits,
     set: { tube, detOne… }, at, by, o, made }. The page reads saved2 first; a project with only v1 is upgraded by the page once.
     (stage 26) The pure part: tests/splice-v2.test.cjs runs it on its own (from this line to its end). */
  const splObj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
  /** A project's splicing work (v2), well formed (null: none, or not readable). */
  function spliceClean2(s) {
    if (!splObj(s) || s.v !== 2 || !splObj(s.A)) return null;
    const D = splObj(s.D) || {}, E = splObj(s.E) || {}, title = splObj(s.title) || {}, set = splObj(s.set) || {};
    let n = 0; try { n = JSON.stringify({ A: s.A, D, E, title, set }).length; } catch (e) { return null; } if (n > SPL_MAX) return null;
    const t = (v, k) => String(v == null ? '' : v).slice(0, k);
    return { v: 2, A: s.A, D, E, title, set: { ...set, tube: set.tube === 'fresh' ? 'fresh' : 'lowest' }, at: t(s.at, 40), by: t(s.by, 100), o: t(s.o, 120), made: t(s.made || s.at, 40) }; // ((beta 7.57, no merge) a copy's part dates (T, G, kept for a merge part by part until 7.56) are not kept
  }
  /** The BOQ's splicing group from the splicing pipeline's count (its .boq): the fiber splices by enclosure (straight splices included),
      the fiber terminations by ODF or dummy NAP, the patch cords (a bypass). nameOf(id): a record's name ('' : the id as given).
      [{ item, size, forWhat, id, n }], none with a count of 0. (Closures by size stay the records' own, as before.) */
  function splBoqRows(b, nameOf) {
    const B = splObj(b) || {}, out = [], num = (v) => Math.max(0, Math.round(+v || 0)), nm = (v) => String((nameOf && nameOf(v)) || (v == null ? '' : v));
    (Array.isArray(B.splices) ? B.splices : []).forEach((x) => { const n = num(x && x.n); if (n) out.push({ item: 'Fiber splice', size: 'Fusion', forWhat: B.where || 'Closure / dummy NAP', id: (B.where && x.name) || nm(x.enc), n }); }); // ((beta 7.72) where: an ODN's are in closures and NAPs
    (Array.isArray(B.terminations) ? B.terminations : []).forEach((x) => { const n = num(x && x.n); if (n) out.push({ item: 'Fiber termination', size: 'Port', forWhat: B.where ? 'ODF' : 'ODF / dummy NAP', id: (B.where && x.name) || nm(x.at), n }); });
    const pc = num(B.patchCords); if (pc) out.push({ item: 'Patch cord', size: 'ODF to ODF', forWhat: 'Bypass', id: '', n: pc });
    return out;
  }
  /* (stage 26) the end of the pure part */
  const spliceOf = (name) => spliceClean(pmeta(name).splice);
  const spliceOf2 = (name) => spliceClean2(pmeta(name).splice2);
  /** Started: the v2 work when there is some (the page writes it only once started), else the v1 answers. */
  const spliceStarted = (name) => { const s2 = spliceOf2(name); if (s2) return !!s2.A.started; const s = spliceOf(name); return !!(s && s.A && s.A.started); };
  function splicePut(name, s) { S.meta = S.meta || {}; S.meta[name] = { ...pmeta(name), splice: s }; persist(); }
  /** Writes the v2 work as it is. ((beta 7.57, no merge) no part dates are kept: until 7.56 each part changed was dated for a merge part by part) */
  function splicePut2(name, s) { const { T, G, ...w } = s || {}; S.meta = S.meta || {}; S.meta[name] = { ...pmeta(name), splice2: s ? w : s }; persist(); }
  const splCables = (name) => fibers(name).some((f) => f.path.length > 1);
  /** What the page is given: the survey records (no photos) and the cable RUNs as Route has them, and the title block as the plan's. */
  /** (stage 29, item 77, the owner: "the pmi shows 1,045 meters of new cable but the SLD only shows 845 meters") A cable run's length as the
      PMI counts it: each span on its way as the plan writes it (planWs: whole metres + its span length allowance) and each of its loops
      (this run's, as fiberLoops gives them). segW[i]: the span from path[i] to path[i + 1] (null: no span of the route there); loopW[i]:
      its loops at path[i]; len: their sum (lenM: as measured, when no span was found). The page cuts it at its closures with these. */
  function splRunLen(f, SB, LA) {
    const segW = [], loopW = [], P = f.path.map(String); let tot = 0, got = 0;
    P.forEach((id, i) => {
      const E = LA && LA.fib ? LA.fib.list.get(id) || LA.fib.list.get(+id) || [] : [], lm = E.filter((e) => e.n === f.n).reduce((t, e) => t + (+e.len || 0), 0); loopW.push(lm); tot += lm;
      if (i) { const sp = SB && SB.get(spanKey(P[i - 1], id)), w = sp ? planWs(sp) : null; segW.push(w); if (w != null) { tot += w; got++; } }
    });
    return got ? { len: Math.round(tot), segW, loopW, lenM: Math.round(f.len || 0) } : { len: Math.round(f.len || 0) };
  }
  /** (stage 35, item 125, the owner: "add on the cable details inside the splicing the AE if aerial FOC and UG for the underground") a cable's
      placement for the splicing details: AE (aerial) or UG (underground), from its cable type; an existing one of no known type, from its
      spans' (AE/UG when it has both); '' when nothing says. */
  function splMeth(f, SB) {
    const mo = (k) => { const c = CAB[k]; return c ? (c.method === 'UG' ? 'UG' : 'AE') : ''; }, own = mo(f.cab); if (own) return own;
    const P = f.path.map(String), M = new Set(); for (let i = 1; i < P.length; i++) { const sp = SB && SB.get(spanKey(P[i - 1], P[i])), m = sp ? mo(sp.cable) : ''; if (m) M.add(m); }
    return M.size > 1 ? 'AE/UG' : M.size ? [...M][0] : '';
  }
  /* (stage 36, items 130 and 131, the owner: "it should capture that ODF detials from the CEF and if the use updates the splcing ODF size or
     name, it should reflect correct on the asplan and cef"; "the photo 3 does not show photo 5 and photo 6 closure on a riser Pole") A site's
     CEF plan in the splicing details. One place for a site's ODF: where the site's CEF plan has an ODF, that ODF (its element in the plan:
     its size, PROPOSED or EXISTING, where it stands, and its FDU ID, el.fdu) is the site's ODF. The page reads it (a record of its own,
     cefodf-<plan>) and writes a size or an FDU ID back on it (setOdfSize, setFdu); the As-Plan's ODF record beside the site (45 m), when there
     is one, takes a copy (its size and its ID, for the plan, the BOQ and the record form), from the page and when the CEF plan is saved
     (splCefCopy). A site with no CEF plan, or a CEF plan with no ODF, as before. The CEF's closure on the riser pole (one it draws there, or the
     one it adds where its UG cable meets the aerial one) and its UG cable come into the chain: ODF, UG cable, closure, the RUN's cable. The
     closure stands on the As-Plan's pole when the riser pole is one (10 m: the RUN cut there, its stretch to the site is the UG cable), else on
     a pole of its own (cefclo-<plan>: the RUN starts there); the UG cable is a cable of its own (cefug-<plan>, its size and its length to 0.1 m
     the CEF's). A CEF plan with no closure there: the RUN at the ODF as before. Its engine (vendor/cef) works it out in a hidden frame of its
     own, loaded once (splCefEngine, from splLibs and the page's start); the results kept per plan until it is saved again. */
  const SPL_CEF_FILES = ['20_isokit', '30_core', '40_iso', '50_export'];
  let splCefW = null, splCefP = null; const splCefMemo = new Map();
  function splCefEngine() {
    if (splCefW) return Promise.resolve(splCefW); if (splCefP) return splCefP;
    splCefP = new Promise((res) => {
      const f = document.createElement('iframe'); let done = false;
      const end = () => { if (done) return; done = true; let w = null; try { w = f.contentWindow; } catch (e) { w = null; }
        splCefW = w && typeof w.routeGeom === 'function' && typeof w.elLabel === 'function' && typeof w.geo === 'function' && typeof w.cables === 'function' ? w : null;
        if (!splCefW) { splCefP = null; f.remove(); LOG.warn('splice.cef.engine', {}); } res(splCefW); };
      f.hidden = true; f.tabIndex = -1; f.setAttribute('aria-hidden', 'true'); f.title = 'CEF engine'; f.onload = end; setTimeout(end, 20000);
      f.srcdoc = `<!doctype html><meta charset="utf-8">${SPL_CEF_FILES.map((n) => `<script src="vendor/cef/${n}.js"></script>`).join('')}`;
      document.body.appendChild(f);
    });
    return splCefP;
  }
  /** The CEF engine for a project that has CEF plans (none: nothing loaded). */
  const splCefNeed = (name) => (name && cefPlans(name).some((p) => p.pin) ? splCefEngine().catch(() => null) : Promise.resolve(null));
  /** (beta 7.61, C) The sites whose CEF plan the splicing details could not read (the CEF engine did not load): the page then uses the
      survey's ODF there, says so (splCefDownText, its banner) and does not change that ODF's size or FDU ID (splCefDownOdf) until the CEF loads. */
  const splCefDownSites = (name) => (!name || splCefW ? [] : cefPlans(name).filter((p) => p.pin).map((p) => points.find((x) => String(x.id) === String(p.pin) && x.project === name && elemOf(x) === 'Site')).filter(Boolean));
  const splSiteSay = (name, s) => siteNameOf(name, s) || s.poleId || 'this site';
  function splCefDownText(name) {
    const L = splCefDownSites(name); if (!L.length) return '';
    return `The CEF plan${L.length > 1 ? 's' : ''} for ${andList(L.map((s) => splSiteSay(name, s)))} couldn't be read, so this page is using the survey's ODF. Reopen the CEF plan, then reopen this page.`;
  }
  function splCefDownOdf(name, p) {
    for (const s of splCefDownSites(name)) { const t = cefOdfTarget(name, s); if (t && t.p.id === p.id) return `The CEF plan for ${splSiteSay(name, s)} couldn't be read, and it sets this ODF's size and FDU ID: reopen the CEF plan, then reopen this page`; }
    return '';
  }
  /** A site record's code as the page reads it (the part after "/" in its ID, else its ID's letters and digits). */
  const splSiteCode = (p) => { const s = String((p && p.poleId) || ''), i = s.indexOf('/'); return (i < 0 ? s.replace(/[^A-Za-z0-9]+/g, '') : s.slice(i + 1).trim()).toUpperCase(); };
  /** A CEF plan's ODF element (on the site sketch, else inside a cabin): { e, S (the sketch it is on), cab } of a sketch, the one with id first. */
  function splCefOdfOf(sk, id) {
    const L = []; (sk && Array.isArray(sk.els) ? sk.els : []).forEach((e) => { if (!e) return; if (e.t === 'odf') L.push({ e, S: sk, cab: null });
      if (e.t === 'cabin' && e.inside && Array.isArray(e.inside.els)) e.inside.els.forEach((q) => { if (q && q.t === 'odf') L.push({ e: q, S: e.inside, cab: e }); }); });
    return (id ? L.find((x) => String(x.e.id) === String(id)) : null) || (id ? null : L[0] || null);
  }
  /** A CEF plan as the splicing details take it (null: nothing for them, or the engine not loaded): odf { el, ports, st, label, fdu }, and
      for each cable of the plan that ends in a closure on a riser pole clos [{ k, el ('' the one the CEF adds), st, ll [lat, lon] of the
      pole, cable, cores, len (m, to 0.1), rp (the riser pole's id in the sketch), id (the ID kept for the one the CEF adds: sk.cloIds, beta 7.62, L4) }]. */
  function splCefSum(plan, site) {
    const W = splCefW; if (!W || !plan || !plan.sk) return null;
    const pin = site && Number.isFinite(+site.lat) && Number.isFinite(+site.lon) ? [+(+site.lat).toFixed(7), +(+site.lon).toFixed(7)] : null; // ((beta 7.61, E) the site pin where it is now, not where the sketch last took it
    const k = `${plan.at}|${allowPct()}|${mloopLen()}|${pin ? pin.join(',') : ''}`, m = splCefMemo.get(plan.id); if (m && m.k === k) return m.r;
    let r = null;
    try {
      W.setAllowPct(allowPct()); if (typeof W.setLoopM === 'function') W.setLoopM(mloopLen());
      const S = W.JSON.parse(JSON.stringify(plan.sk)); if (pin && S.site) { S.site.lat = pin[0]; S.site.lon = pin[1]; } const G = W.geo(S), ll = (x, y) => { const q = G ? G.ll(+x, +y) : null; return q && Number.isFinite(+q[0]) && Number.isFinite(+q[1]) ? [+q[0], +q[1]] : null; };
      const o = splCefOdfOf(S, ''), e = o && o.e, lab = e ? W.elLabel(o.S, Object.assign(W.JSON.parse(W.JSON.stringify(e)), { fdu: '' })) : '';
      const odf = e ? { el: String(e.id), ports: parseInt(String(e.size || ''), 10) || 0, st: e.st === 'P' ? 'Proposed' : 'Existing', label: String(lab || '').trim().toUpperCase(), fdu: String(e.fdu || '').trim().toUpperCase() } : null;
      const rg = W.routeGeom(S), CB = W.cables(S), clos = [], pole = (q) => !!q && (q.t === 'rpole' || q.t === 'epole');
      CB.forEach((R, kk) => {
        const ug = R && R.ug && Array.isArray(R.ug.pts) ? R.ug.pts : []; if (ug.length < 2) return;
        const P = (rg.parts || [])[kk] || (kk ? null : rg), j = P && P.join, ends = [ug[0], ug[ug.length - 1]].map((p) => [+p.x, +p.y]);
        const pl = (j && j.pole) || S.els.find((q) => pole(q) && ends.some((p) => Math.hypot(q.x - p[0], q.y - p[1]) < 0.6)) || null; if (!pl) return;
        const ex = S.els.find((q) => q && q.t === 'clo' && Math.hypot(q.x - pl.x, q.y - pl.y) < 0.6) || null, auto = !ex && !!(j && j.pole && j.auto);
        if (!ex && !auto) return; /* (none: the cable goes on as one length, or no closure is drawn there) */
        const cab = String(R.ug.cable || '').trim().toUpperCase(), sum = (P && P.sum) || {};
        clos.push({ k: kk, el: ex ? String(ex.id) : '', st: ex && ex.st !== 'P' ? 'Existing' : 'New', ll: ll(pl.x, pl.y), cable: cab, cores: parseInt(cab, 10) || 0, len: Math.round((+sum.ugt || 0) * 10) / 10,
          rp: String(pl.id || ''), id: ex ? '' : cefAutoId(plan.sk, pl.id), loop: Math.round((+sum.loop || 0) * 10) / 10, ae: String((R.ae && R.ae.cable) || '').trim().toUpperCase() }); // ((beta 7.63, G3-2) its loop at the riser, on its aerial cable
      });
      r = odf || clos.length ? { odf, clos } : null;
    } catch (e) { LOG.warn('splice.cef', errInfo(e)); r = null; }
    splCefMemo.set(plan.id, { k, r }); return r;
  }
  /** The CEF plans of a project's sites put into what the page is given (recs, runs: changed in place): their ODFs, closures and UG cables
      (see above). [{ plan, site, odf, clos: [record ids], ugs: [fids] }]. was (filled): what those records and RUNs were before (records
      added: null), so the page can see the chain as it was and carry the site's answers over (a UG cable's cut: { run, site, clo }). */
  function splCefIn(name, recs, runs, was) {
    const out = []; if (!splCefW) return out;
    const W = was || { recs: {}, runs: {} }, keepR = (r) => { if (!Object.prototype.hasOwnProperty.call(W.recs, r.id)) W.recs[r.id] = JSON.parse(JSON.stringify(r)); };
    const by = new Map(recs.map((r) => [r.id, r])), used = new Set();
    cefPlans(name).forEach((plan) => {
      const site = plan.pin ? by.get(String(plan.pin)) : null; if (!site || site.element !== 'Site') return;
      const sm = splCefSum(plan, site); if (!sm) return;
      const pid = String(plan.id).replace(/[^A-Za-z0-9_-]+/g, '').slice(0, 40), o = { plan: plan.id, site: site.id, odf: '', clos: [], ugs: [], want: {}, loops: [], ent: [] };
      const near = recs.filter((r) => r.element === 'ODF' && !r.cef && haversine(r, site) <= 45).sort((a, b) => haversine(a, site) - haversine(b, site)), atSite = (id) => id === site.id || near.some((r) => r.id === id);
      if (sm.odf) {
        const q = sm.odf, code = splSiteCode(site), part = q.fdu ? (code && q.fdu.startsWith(`${code}_`) && q.fdu.length > code.length + 1 ? q.fdu.slice(code.length + 1) : q.fdu) : near[0] ? near[0].poleId : '', id = `cefodf-${pid}`;
        recs.push({ id, element: 'ODF', poleId: part, status: q.st, siteKind: '', closure: false, closureId: '', nap: false, napId: '', nap2: false, nap2Id: '', lat: +site.lat, lon: +site.lon,
          boq: { odf: q.ports ? `${q.ports}F` : '', conn: '', clo: '', cloSt: '', cloAuto: false, napType: '', napSt: '', nap2Type: '', nap2St: '' }, cef: { plan: plan.id, el: q.el, label: q.label } });
        W.recs[id] = null; keepR(site); site._odf = id; o.odf = id;
      }
      sm.clos.forEach((c, i) => {
        if (!c.ll) return;
        /* the RUN that leaves the site (its first or last points the site or an ODF record beside it), the one whose next point is nearest the riser pole */
        let best = null;
        runs.forEach((R) => { if (R.cef) return; const P = R.path, n = P.length; if (n < 2) return;
          [0, n - 1].forEach((e) => { if (used.has(`${R.fid}|${e}`) || !atSite(P[e])) return; const st = e ? -1 : 1; let x = e; while (x >= 0 && x < n && atSite(P[x])) x += st; if (x < 0 || x >= n) return;
            const q = by.get(P[x]), d = q ? haversine(q, { lat: c.ll[0], lon: c.ll[1] }) : Infinity; if (!best || d < best.d) best = { R, e, x, q, d }; }); });
        if (!best) return; /* (no RUN leaves the site yet: the closure waits for one) */
        used.add(`${best.R.fid}|${best.e}`);
        if (!W.runs[best.R.fid]) W.runs[best.R.fid] = JSON.parse(JSON.stringify({ path: best.R.path, segW: best.R.segW, loopW: best.R.loopW, len: best.R.len }));
        const R = best.R, rev = best.e > 0, flip = (a) => (Array.isArray(a) ? a.slice().reverse() : a), P0 = rev ? flip(R.path) : R.path.slice(), sW = rev ? flip(R.segW) : R.segW && R.segW.slice(), lW = rev ? flip(R.loopW) : R.loopW && R.loopW.slice(), x = rev ? R.path.length - 1 - best.x : best.x;
        const same = best.q && best.q.element === 'Pole' && best.d <= 10, sz = Math.max(c.cores, +R.size || 0), auto = sz ? `${CLO_CORES.find((v) => v >= sz) || 288}C` : '';
        let cid, P1, S1 = null, L1 = null;
        if (same) { /* the As-Plan's pole: the RUN cut there; its stretch to the site is the UG cable */
          const q = best.q; cid = q.id; P1 = P0.slice(x); if (sW && lW) { S1 = sW.slice(x); L1 = lW.slice(x); } keepR(q);
          { const raw = points.find((z) => String(z.id) === q.id && z.project === name), w = W.recs[q.id]; // ((beta 7.61, E) a closure this plan saved on the record: not there before the plan (the answers carried as before)
            if (raw && raw.cefClo && raw.cefClo.plan === plan.id && w && !w.cef) { w.closure = false; w.closureId = ''; w.boq = { ...w.boq, clo: '', cloSt: '', cloAuto: false }; } }
          if (!(q.closure || q.closureId)) { q.closure = true; q.boq = { ...q.boq, clo: auto, cloSt: c.st, cloAuto: true }; }
          o.want[q.id] = { clo: auto, st: c.st === 'Existing' ? 'Existing' : 'New' }; // ((beta 7.63, G3-1) what the CEF plan says of it: cefRiserSync keeps the record so
          q.cef = { plan: plan.id, el: c.el }; if (!c.el && c.rp) q.cef.rp = c.rp; // ((beta 7.62, L4) the one the CEF adds: by its riser pole
        } else { /* a pole of its own where the CEF has its riser pole: the RUN starts there */
          cid = `cefclo-${pid}${i ? `-${i + 1}` : ''}`; P1 = [cid].concat(P0.slice(x)); if (sW && lW) { S1 = [sW[x - 1]].concat(sW.slice(x)); L1 = [0].concat(lW.slice(x)); }
          const q = { id: cid, element: 'Pole', poleId: '', status: c.st === 'Existing' ? 'Existing' : 'Proposed', siteKind: '', closure: true, closureId: c.el ? '' : c.id || '', nap: false, napId: '', nap2: false, nap2Id: '', lat: c.ll[0], lon: c.ll[1],
            boq: { odf: '', conn: '', clo: auto, cloSt: c.st, cloAuto: true, napType: '', napSt: '', nap2Type: '', nap2St: '' }, cef: c.el || !c.rp ? { plan: plan.id, el: c.el } : { plan: plan.id, el: '', rp: c.rp } }; // ((beta 7.62, L4) the one the CEF adds: its ID from the plan
          recs.push(q); by.set(cid, q); W.recs[cid] = null;
        }
        const hv = (a) => { let t = 0; for (let j = 1; j < a.length; j++) { const u = by.get(a[j - 1]), w = by.get(a[j]); if (u && w) t += haversine(u, w); } return t; };
        if (S1) { R.segW = rev ? flip(S1) : S1; R.loopW = rev ? flip(L1) : L1; R.len = Math.round(S1.reduce((t, v) => t + (+v || 0), 0) + L1.reduce((t, v) => t + (+v || 0), 0)); }
        else if (same) { const h0 = hv(P0), h1 = hv(P1); if (h0 > 0) R.len = Math.round((+R.len || 0) * h1 / h0); }
        R.path = rev ? flip(P1) : P1;
        const fid = `cefug-${pid}${i ? `-${i + 1}` : ''}`;
        runs.push({ fid, n: 0, ex: false, size: c.cores, cab: '', fam: '', notSet: !c.cores, fpt: 12, cid: '', meth: 'UG', len: c.len, dec: true, path: [site.id, cid], sizes: c.cores ? [c.cores] : SPL_NEW_SIZES.slice(), cef: plan.id, cable: c.cable, cut: { run: R.fid, site: site.id, clo: cid } });
        o.clos.push(cid); o.ugs.push(fid); o.loops.push({ len: c.loop || 0, cable: c.ae || '' }); if (!o.ent.length) o.ent = [site.id, ...near.map((r) => r.id)]; // ((beta 7.63, G3-2) the CEF plan's riser loop; the site's entrance (with the ODF records beside it), where the route's cable now ends at the riser
      });
      out.push(o);
    });
    return out;
  }
  /** A size or an FDU ID set on the page for an ODF of a CEF plan (cefodf-<plan>): written on its element in the CEF plan, and on the
      As-Plan's ODF record beside the site (its copy). ch: { size } (n 0: none) or { fdu } (the whole FDU ID or its ODF's part). */
  async function splCefSetOdf(recId, ch) {
    const no = splWriteNo(); if (no) return { ok: false, msg: no };
    const name = splNow.name, d0 = spliceData(name), r0 = d0.records.find((r) => r.id === recId), info = r0 && r0.cef;
    const G = cefOf(name), i = info ? G.plans.findIndex((p) => p.id === info.plan) : -1;
    if (i < 0) return { ok: false, msg: 'That CEF plan has no ODF any more: close the splicing details and open them again' };
    const plan = G.plans[i], sk = JSON.parse(JSON.stringify(plan.sk)), o = splCefOdfOf(sk, info.el), site = points.find((x) => String(x.id) === String(plan.pin) && x.project === name);
    if (!o || !site) return { ok: false, msg: 'That CEF plan has no ODF any more: close the splicing details and open them again' };
    const res = {}; let size = null, part = null;
    if (Object.prototype.hasOwnProperty.call(ch, 'size')) {
      const n = +ch.size; if (!(n === 0 || BOQ_OPT.odf.includes(`${n}F`))) return { ok: false, msg: `An FDU comes in ${BOQ_OPT.odf.join(', ')}` };
      size = n ? `${n}F` : ''; if (size) o.e.size = size; else delete o.e.size;
    }
    if (Object.prototype.hasOwnProperty.call(ch, 'fdu')) {
      const code = splSiteCode(site); let v = String(ch.fdu == null ? '' : ch.fdu).trim().toUpperCase();
      if (code && v.startsWith(`${code}_`) && v.length > code.length + 1) v = v.slice(code.length + 1);
      v = v.slice(0, 40); part = v; res.poleId = v; if (v) o.e.fdu = code ? `${code}_${v}` : v; else delete o.e.fdu; /* ('' : as the page names it again, <site code>_FDU_001: the Undo of a first ID) */
    }
    if (JSON.stringify(sk) !== JSON.stringify(plan.sk)) {
      G.plans[i] = { ...plan, sk, at: new Date().toISOString(), by: (S.user && S.user.name) || '', o: cefMe() }; delete G.gone[plan.id]; cefPut(name, G);
      LOG.info('splice.cef.odf', { size: size != null, fdu: part != null });
    }
    const err = await splCefCopy(name, G.plans[i], { size, part }); if (err) return { ok: false, msg: err };
    if (splNow) splNow.wrote = true;
    return { ok: true, msg: '', ...res, project: spliceData(name) };
  }
  /* (beta 7.61, D: the CEF plan is the one source for the site's ODF) The BOQ counted the As-Plan's ODF record (boq.odf) while the splicing
     details and the CEF sheet showed the CEF plan's ODF, and the copy ran only when the CEF sketch changed (cefSave) onto the ODF record
     nearest the site: a record added or edited later never took the CEF's values, and at a site with two ODFs the wrong one could. Now
     the copy runs every time the CEF editor opens, the splicing page opens or its data is built, and before an export; it goes to the ODF
     the site's cable leaves from (as the splicing page takes it: ask.js, an ODF record on a cable's path whose nearest site, within
     45 m, is this one), else (no cable leaves the site) to the nearest ODF within 45 m. Its size, its FDU ID and New / Existing; a value
     cleared in the CEF plan is cleared on the record (what the CEF had at the last copy: meta.cefOdfSeen, so a record's own ID is never
     wiped by a CEF plan that never had one). Nothing is written when nothing differs (the project is not marked changed, no approval is
     cancelled). A record locked by an accepted task is not changed (cefHooks.odfLocked is told). */
  /** The ODF record a site's CEF plan writes to: { p, rule: 'cable' | 'near' } (null: no ODF record within 45 m). */
  function cefOdfTarget(name, site) {
    const all = points.filter((x) => x.project === name), sites = all.filter((x) => elemOf(x) === 'Site');
    const odfs = all.filter((x) => elemOf(x) === 'ODF' && haversine(x, site) <= 45).sort((a, b) => haversine(a, site) - haversine(b, site)); if (!odfs.length) return null;
    const onPath = new Set(); fibers(name).forEach((f) => f.path.forEach((id) => onPath.add(String(id))));
    const home = (o) => { let best = null, bd = 45; sites.forEach((q) => { const d = haversine(o, q); if (d <= bd) { bd = d; best = q; } }); return best; };
    const lv = odfs.find((o) => onPath.has(String(o.id)) && home(o) && home(o).id === site.id);
    return lv ? { p: lv, rule: 'cable' } : { p: odfs[0], rule: 'near' };
  }
  /** A CEF plan's ODF as the record takes it: { size ('72F' or ''), part (the FDU ID's part after the site code, or ''), st } (null: no ODF on the plan). */
  function cefOdfWant(name, plan, site) {
    const o = plan && plan.sk ? splCefOdfOf(plan.sk, '') : null; if (!o) return null;
    const code = splSiteCode(site), f = String(o.e.fdu || '').trim().toUpperCase(), sz = String(o.e.size || '').trim().toUpperCase();
    const sts = svStatuses('ODF', svPurpose(name)), stP = sts.includes('Proposed') ? 'Proposed' : sts.includes('New') ? 'New' : 'Proposed';
    return { size: /^\d+F$/.test(sz) ? sz : '', part: f ? (code && f.startsWith(`${code}_`) && f.length > code.length + 1 ? f.slice(code.length + 1) : f).slice(0, 40) : '', st: o.e.st === 'P' ? stP : 'Existing' };
  }
  /** The As-Plan's copy of a CEF plan's ODF (see above). '' or why it could not be saved. (want: no longer used: the plan as it is now is copied.)
      (beta 7.62, L1: the owner's group B, "CEF edits after an on-site approval stay allowed") o.byCef: a copy that comes from the CEF plan
      itself (cefOdfSync: the CEF editor, the splicing page opened or its data built, an export, Take its CEF plans only; and the CEF sketch
      saved, cefSave) writes the ODF record without cancelling the on-site approval. A size or FDU ID set on the splicing page (spliceSetOdf,
      no o.byCef) is a splicing edit made by hand: it still cancels it, as the ODF record's own form does. */
  /** (beta 7.62, L2; the owner, 18 Dec) An As-Built's ODF record that came from its As-Plan and was changed on site since: the CEF plan's copy
      leaves it as found, and the form and the export check say it differs. Changed: its size, FDU ID or New / Existing differ from what it had
      when it came from the As-Plan or when it last agreed with its CEF plan (meta.fromPlan.odf, travels with the project); an As-Built made in
      beta 7.61 kept none: saved since it was made. */
  function asbOdfOf(p) { return { size: String((p.boq || {}).odf || ''), part: String(p.poleId || ''), st: String(p.status || '') }; }
  function asbOnSite(name, p) {
    if (!p || !p.fromPlan || svPurpose(name) !== 'As-built') return false;
    const b = ((pmeta(name).fromPlan || {}).odf || {})[p.id], h = asbOdfOf(p);
    if (!b) return String(p.updated || '') > String(p.created || '');
    return b.size !== h.size || b.part !== h.part || b.st !== h.st;
  }
  /** The As-Built's record p as its CEF plan's copy left it, or agreeing with it: what asbOnSite compares with from now on. */
  function asbOdfBase(name, p) {
    if (!p || !p.fromPlan || svPurpose(name) !== 'As-built') return;
    const cur = pmeta(name), fp = cur.fromPlan; if (!fp || typeof fp !== 'object') return;
    const h = asbOdfOf(p), b = (fp.odf || {})[p.id]; if (b && b.size === h.size && b.part === h.part && b.st === h.st) return;
    S.meta[name] = { ...cur, fromPlan: { ...fp, odf: { ...(fp.odf || {}), [p.id]: h } } }; persist();
  }
  /** (beta 7.63, G3-1) The CEF plan just saved: its riser closure's size and New / Existing on its pole record at once (one it put there before). */
  function cefSavedRiser(name, plan) {
    if (!plan || !plan.pin || !points.some((p) => p.project === name && p.cefClo && p.cefClo.plan === plan.id)) return;
    splCefNeed(name).then(() => cefRiserSync(name)).then(() => { if (S.project === name) renderPoles(); }).catch((e) => LOG.warn('cef.clo.sync', errInfo(e)));
  }
  async function splCefCopy(name, plan, want, o) { // eslint-disable-line no-unused-vars
    o = o || {};
    if (o.riser) cefSavedRiser(name, plan); // ((beta 7.63, G3-1) from the CEF save (cefSave stays free of the rest of the app)
    const site = plan && plan.pin ? points.find((x) => String(x.id) === String(plan.pin) && x.project === name && elemOf(x) === 'Site') : null; if (!site) return '';
    const w = cefOdfWant(name, plan, site); if (!w) return '';
    const t = cefOdfTarget(name, site); if (!t) return '';
    const p = t.p, m = pmeta(name), seen = ((m.cefOdfSeen || {})[plan.id]) || {}, b0 = p.boq || {}, boq = { ...b0 }, rec = { ...p, boq }, ch = [];
    if (w.size) { if ((b0.odf || '') !== w.size) { boq.odf = w.size; ch.push('size'); } } else if (seen.size && b0.odf) { delete boq.odf; ch.push('size'); }
    if (w.part) { if (String(p.poleId || '') !== w.part) { rec.poleId = w.part; ch.push('fdu'); } } else if (seen.part && p.poleId) { rec.poleId = ''; ch.push('fdu'); }
    if ((p.status || '') !== w.st) { rec.status = w.st; ch.push('st'); }
    const keep = () => { if (seen.size !== w.size || seen.part !== w.part || seen.st !== w.st || seen.rec !== p.id) { const cur = pmeta(name); S.meta[name] = { ...cur, cefOdfSeen: { ...(cur.cefOdfSeen || {}), [plan.id]: { rec: p.id, size: w.size, part: w.part, st: w.st } } }; persist(); } };
    if (!ch.length) { keep(); asbOdfBase(name, p); return ''; }
    if (tmHooks.locked && tmHooks.locked(p.id, 'edit')) { LOG.info('cef.odf.locked', { rule: t.rule, what: ch.join(',') }); if (cefHooks.odfLocked) cefHooks.odfLocked(name, site, p, w); return ''; } // (group C says it)
    if (asbOnSite(name, p)) { LOG.info('cef.odf.onsite', { rule: t.rule, what: ch.join(',') }); return ''; } // ((beta 7.62, L2) an As-Built's record changed on site: left as found (the owner, 18 Dec); the form and the export check say it
    const r1 = { ...rec, updated: new Date().toISOString(), updatedBy: byLine() };
    try { await dbPut('points', r1); } catch (e) { LOG.warn('splice.cef.copy', errInfo(e)); return 'The ODF record could not be saved: try again'; }
    const j = points.findIndex((x) => x.id === p.id); if (j >= 0) points[j] = r1;
    keep(); asbOdfBase(name, r1); LOG.info('cef.odf.copy', { rule: t.rule, what: ch.join(','), byCef: !!o.byCef });
    if (!o.byCef) changedAfterApproval(name, 'record'); renderPoles(); return '';
  }
  const cefOdfBusy = new Map();
  /** Every CEF plan of a project copied onto its ODF record (see above): cheap when nothing differs; one at a time per project. */
  function cefOdfSync(name) {
    if (!name || !cefPlans(name).some((pl) => pl.pin)) return Promise.resolve();
    const was = cefOdfBusy.get(name); if (was) return was.then(() => cefOdfSync(name));
    const run = (async () => { for (const pl of cefPlans(name)) { if (!pl.pin) continue; try { const err = await splCefCopy(name, pl, null, { byCef: true }); if (err) LOG.warn('cef.odf.sync', { err }); } catch (e) { LOG.warn('cef.odf.sync', errInfo(e)); } } })();
    const done = run.finally(() => { if (cefOdfBusy.get(name) === done) cefOdfBusy.delete(name); }); cefOdfBusy.set(name, done); return done;
  }
  /** The ODF records that still differ from their CEF plan: [{ site (its name), plan, rec, have { size, part, st }, want, locked }]. */
  function cefOdfDiffs(name) {
    const out = [];
    cefPlans(name).forEach((plan) => {
      const site = plan.pin ? points.find((x) => String(x.id) === String(plan.pin) && x.project === name && elemOf(x) === 'Site') : null; if (!site) return;
      const w = cefOdfWant(name, plan, site), t = w && cefOdfTarget(name, site); if (!t) return;
      const p = t.p, have = { size: (p.boq || {}).odf || '', part: String(p.poleId || ''), st: p.status || '' };
      if ((w.size && have.size !== w.size) || (w.part && have.part !== w.part) || have.st !== w.st) out.push({ site: siteNameOf(name, site) || site.poleId || 'a site', plan: plan.id, rec: p.id, have, want: w, locked: !!(tmHooks.locked && tmHooks.locked(p.id, 'edit')), onSite: asbOnSite(name, p) });
    });
    return out;
  }
  /** (beta 7.61, C) A locked ODF record that still differs: what it shows and what the CEF plan says (the fields that differ). */
  function cefOdfLockSay(site, have, want) {
    const f = [['size', 'no size'], ['part', 'no FDU ID'], ['st', 'no status']].filter(([k]) => (have[k] || '') !== (want[k] || '') && (k === 'st' || want[k]));
    const L = f.length ? f : [['size', 'no size']], v = (o) => L.map(([k, none]) => o[k] || none).join(', ');
    return `The ODF record at ${site} is locked by an accepted task, so it still shows ${v(have)}. The CEF plan says ${v(want)}.`;
  }
  const cefOdfSay = (d) => (d.locked ? cefOdfLockSay(d.site, d.have, d.want) : `${d.site}: the ODF record ${d.onSite ? 'was changed on site after it came from the As-Plan, so it is left as found: it ' : ''}says ${[d.have.size || 'no size', d.have.part || 'no FDU ID', d.have.st || 'no status'].join(', ')}; the CEF plan says ${[d.want.size || 'no size', d.want.part || 'no FDU ID', d.want.st].join(', ')}`);
  const cefOdfTold = new Set(); // (beta 7.61, C) project|site|what the CEF plan says: said once
  cefHooks.odfLocked = (name, site, p, w) => {
    const k = `${name}|${site.id}|${w.size}|${w.part}|${w.st}`; if (cefOdfTold.has(k)) return; cefOdfTold.add(k);
    toast(cefOdfLockSay(siteNameOf(name, site) || site.poleId || 'this site', { size: (p.boq || {}).odf || '', part: String(p.poleId || ''), st: p.status || '' }, w), 9000, 'The ODF record is locked by an accepted task: the CEF plan differs');
  };
  /** Before an export: the copy made, then what still differs is said (Cancel, or Export anyway). true: go on. */
  async function cefOdfGate(what) {
    const name = S.project; if (!cefCopyOn(name)) return true;
    try { await cefOdfSync(name); } catch (e) { /* said below */ }
    const D = cefOdfDiffs(name); if (!D.length) return true;
    LOG.info('cef.odf.export', { what, n: D.length, locked: D.filter((d) => d.locked).length });
    return ask('The ODF differs from its CEF plan', `${D.map(cefOdfSay).join('\n')}\n\nThe CEF plan is the one source for a site's ODF (its size, FDU ID and New / Existing): the material list and the plan would not match the CEF sheet and the splicing details.`,
      [{ label: 'Cancel', value: false, primary: true }, { label: 'Export anyway', value: true }]);
  }
  /** The ODF record open in the form, when a site's CEF plan sets it: { plan, site } (null: not one). */
  function cefOdfOfRec(name, id) {
    for (const plan of cefPlans(name)) {
      const site = plan.pin ? points.find((x) => String(x.id) === String(plan.pin) && x.project === name && elemOf(x) === 'Site') : null; if (!site || !cefOdfWant(name, plan, site)) continue;
      const t = cefOdfTarget(name, site); if (t && t.p.id === id) return { plan, site };
    }
    return null;
  }
  /* (beta 7.61, E: the site pin moved; the riser closure on the pole record) The CEF engine placed a site's riser from the place its sketch took
     the site pin when the CEF editor last opened (sk.site), so a pin moved since put the riser closure at the old spot (an extra pole) until the
     plan was opened again: the riser is placed from the pin as it is now (splCefSum), and the Drawing says "Site moved: open the CEF plan to
     update." while a pin is more than CEF_MOVED_M from where its plan has it (opening the plan puts the sketch at the pin). A riser within 10 m of
     a pole of the survey had its closure only in the splicing details' copy: it is saved on that pole record (closure, size, New / Existing, the
     CEF closure's ID; cefClo: { plan, el } marks it from the CEF plan), once, when the record has no closure of its own; the ID set on the
     splicing page or the record's form is written back to the CEF closure (its name), so both show the same ID. A record locked by an accepted
     task is not changed (said once, as group C says it); Undo on the splicing page takes it back off and it stays off (meta.cefCloOff); the
     form's closure switched off does the same. A riser with no survey pole within 10 m keeps its own pole (cefclo-), and the page says so.
     The BOQ counts each riser closure once (the record's, or the CEF's own pole's) and the CEF's UG cable from the riser to the ODF once, with
     the CEF's length, in place of the As-Plan's spans it replaces (cefTakes, surveyQty). */
  const CEF_MOVED_M = 5;
  /** The site pins moved more than CEF_MOVED_M since their CEF plan took them: [{ plan, site, m }]. */
  function cefMoved(name) {
    const out = []; if (!name || isAcc(name)) return out;
    cefPlans(name).forEach((plan) => { const s = plan.pin ? points.find((x) => String(x.id) === String(plan.pin) && x.project === name) : null, k = plan.sk && plan.sk.site;
      if (!s || !k || !Number.isFinite(+k.lat) || !Number.isFinite(+k.lon) || k.lat === '' || k.lon === '') return; const m = haversine(s, { lat: +k.lat, lon: +k.lon }); if (m > CEF_MOVED_M) out.push({ plan, site: s, m }); });
    return out;
  }
  const CEF_MOVED_SAY = 'Site moved: open the CEF plan to update.';
  /** The CEF editor opened from a site pin: the sketch's site at the pin (the editor puts it there too), kept, its saved time as it was. */
  function cefSiteFollow(name, plan) {
    const s = points.find((x) => String(x.id) === String(plan.pin) && x.project === name), k = plan.sk && plan.sk.site; if (!s || !k) return;
    const lat = +(+s.lat).toFixed(6), lon = +(+s.lon).toFixed(6); if (Number.isFinite(+k.lat) && Number.isFinite(+k.lon) && k.lat !== '' && haversine(s, { lat: +k.lat, lon: +k.lon }) <= 0.5) return;
    const G = cefOf(name), i = G.plans.findIndex((p) => p.id === plan.id); if (i < 0) return;
    G.plans[i] = { ...G.plans[i], sk: { ...G.plans[i].sk, site: { ...G.plans[i].sk.site, lat, lon } } }; cefPut(name, G); LOG.info('cef.site.follow', {});
  }
  /** The Drawing's line while a site pin moved since its CEF plan took it (its button opens that plan). */
  function cefMovedNote() {
    const el = $('drawCefNote'); if (!el) return; const n = drawCefName(), L = drw && drawCefOn() ? cefMoved(n) : [];
    el.hidden = !L.length; if (!L.length) return;
    $('drawCefNoteT').textContent = `${CEF_MOVED_SAY} (${andList(L.map((x) => `${siteNameOf(n, x.site) || x.site.poleId || 'a site'}, ${Math.round(x.m)} m`))})`;
    $('drawCefNoteGo').dataset.pin = String(L[0].site.id);
  }
  const splCefElOf = (sk, id) => { const f = (els) => { for (const e of els || []) { if (!e) continue; if (String(e.id) === String(id)) return e; if (e.inside && Array.isArray(e.inside.els)) { const q = f(e.inside.els); if (q) return q; } } return null; }; return id && sk ? f(sk.els) : null; };
  /** The ID kept in a CEF plan for the closure the CEF adds on its own on the riser pole rp ('' : none; beta 7.62, L4). */
  function cefAutoId(sk, rp) { const v = sk && sk.cloIds && typeof sk.cloIds === 'object' && rp != null ? sk.cloIds[rp] : ''; return typeof v === 'string' ? v.trim().toUpperCase().slice(0, 40) : ''; }
  /** A closure ID set on the app's side written on its CEF closure (its name; '' : none): both show the same ID. The closure the CEF adds on its own
      (no closure drawn: info.rp, its riser pole): kept in the plan, sk.cloIds (beta 7.62, the owner's leftover list, L4; the owner chose the plan). */
  function cefCloName(name, info, v) {
    if (!info || !info.plan || !(info.el || info.rp)) return; const G = cefOf(name), i = G.plans.findIndex((p) => p.id === info.plan); if (i < 0) return;
    const plan = G.plans[i], sk = JSON.parse(JSON.stringify(plan.sk)), w = String(v || '').trim().toUpperCase().slice(0, 40);
    if (!info.el) { if (!splCefElOf(sk, info.rp) || cefAutoId(sk, info.rp) === w) return; const c = { ...(sk.cloIds && typeof sk.cloIds === 'object' ? sk.cloIds : {}) }; if (w) c[info.rp] = w; else delete c[info.rp]; if (Object.keys(c).length) sk.cloIds = c; else delete sk.cloIds; }
    else { const e = splCefElOf(sk, info.el); if (!e || e.t !== 'clo') return; if (String(e.name || '') === w) return; if (w) e.name = w; else delete e.name; }
    G.plans[i] = { ...plan, sk, at: new Date().toISOString(), by: (S.user && S.user.name) || '', o: cefMe() }; delete G.gone[plan.id]; cefPut(name, G); LOG.info('cef.clo.name', { set: !!w });
  }
  const cefCloTold = new Set(), cefRiserBusy = new Map();
  /** The riser closures of the sites' CEF plans that fall on a pole of the survey (10 m) saved on that pole record (see above). The engine
      loaded, an As-Plan or an As-Built with CEF plans (cefCopyOn, beta 7.62). [{ pole, plan, name }] written now. */
  function cefRiserSync(name) {
    if (!cefCopyOn(name) || !splCefW || pointsLost || !cefPlans(name).some((p) => p.pin)) return Promise.resolve([]); // (a locked project: each record's lock said below)
    const was = cefRiserBusy.get(name); if (was) return was.then(() => cefRiserSync(name));
    const run = (async () => {
      const out = []; let d, upd = false; try { d = spliceData(name); } catch (e) { LOG.warn('cef.clo.sync', errInfo(e)); return out; } if (!d.cef) return out;
      const off = pmeta(name).cefCloOff || {}, by = new Map(d.records.map((r) => [r.id, r]));
      for (const o of d.cef) for (const cid of o.clos) {
        if (/^cefclo-/.test(cid)) continue; const q = by.get(cid), p = points.find((x) => String(x.id) === cid && x.project === name); if (!q || !q.cef || !p || elemOf(p) !== 'Pole') continue;
        if (off[`${o.plan}|${p.id}`]) continue; // (taken off on the page: as it is)
        if (p.closure || p.closureId || p.cefClo) { // (its own closure: as it is) ((beta 7.63, G3-1) one this plan put: as the plan says, until chosen by hand
          const w = (o.want || {})[cid], b0 = p.boq || {}; if (!p.cefClo || p.cefClo.plan !== o.plan || !(b0.cloCef || b0.cloAuto) || !w) continue; // (cloAuto with cefClo: marked by 7.61 / 7.62, the CEF plan's)
          if ((b0.clo || '') === (w.clo || '') && (b0.cloSt || 'New') === w.st && !b0.cloAuto) continue;
          if (tmHooks.locked && tmHooks.locked(p.id, 'edit')) { const k = `${name}|${p.id}|${o.plan}|${w.clo}|${w.st}`; LOG.info('cef.clo.locked', {}); if (!cefCloTold.has(k)) { cefCloTold.add(k); const s = by.get(o.site);
            toast(`The pole record ${recName(p) || p.poleId || ''} at ${(s && s.poleId) || 'the site'} is locked by an accepted task, so its riser closure still shows ${[b0.clo || 'no size', b0.cloSt || 'New'].join(', ')}. The CEF plan says ${[w.clo || 'no size', w.st].join(', ')}.`, 9000, 'A pole record is locked by an accepted task: the CEF plan changed its riser closure'); } continue; }
          const b1 = { ...b0, clo: w.clo || '', cloSt: w.st, cloCef: true }; delete b1.cloAuto; const r1 = { ...p, boq: b1 };
          try { await dbPut('points', r1); } catch (x) { LOG.warn('cef.clo.put', errInfo(x)); continue; }
          const j = points.indexOf(p); if (j >= 0) points[j] = r1; LOG.info('cef.clo.follow', { size: b1.clo, st: b1.cloSt }); upd = true; continue; // (no approval cancelled: the owner's group B, 17 Dec)
        }
        if (tmHooks.locked && tmHooks.locked(p.id, 'edit')) { const k = `${name}|${p.id}|${o.plan}`; LOG.info('cef.clo.locked', {}); if (!cefCloTold.has(k)) { cefCloTold.add(k); const s = by.get(o.site);
          toast(`The pole record ${recName(p) || p.poleId || ''} at ${(s && s.poleId) || 'the site'} is locked by an accepted task, so it still has no closure. The CEF plan puts its riser closure there.`, 9000, 'A pole record is locked by an accepted task: the CEF plan puts its riser closure there'); } continue; }
        const plan = cefPlans(name).find((x) => x.id === o.plan), e = plan && q.cef.el ? splCefElOf(plan.sk, q.cef.el) : null, b = { ...(p.boq || {}), clo: (q.boq || {}).clo || '', cloSt: (q.boq || {}).cloSt || 'New', cloCef: true }; delete b.cloNo; delete b.cloAuto; // ((beta 7.63, G3-1) cloCef: the CEF plan's size (7.61 / 7.62: cloAuto, which the route resized)
        const rec = { ...p, boq: b, closure: true, closureId: e && e.name ? String(e.name).trim().toUpperCase().slice(0, 40) : !q.cef.el && plan ? cefAutoId(plan.sk, q.cef.rp) : '', cefClo: q.cef.el || !q.cef.rp ? { plan: o.plan, el: String(q.cef.el || '') } : { plan: o.plan, el: '', rp: String(q.cef.rp) }, updated: new Date().toISOString(), updatedBy: byLine() }; // ((beta 7.62, L4) the one the CEF adds: its ID kept in the plan
        try { await dbPut('points', rec); } catch (x) { LOG.warn('cef.clo.put', errInfo(x)); continue; }
        const i = points.indexOf(p); if (i >= 0) points[i] = rec; out.push({ pole: p.id, plan: o.plan, name: recName(rec) || rec.poleId || 'a pole' }); LOG.info('cef.clo.put', { size: b.clo || '', st: b.cloSt });
      }
      if (out.length || upd) { try { renderPoles(); } catch (e) { /* (drawn at the next change) */ } } // (no approval cancelled: the closure was already in the CEF plan, now on its record too; CEF edits after an on-site approval stay allowed, the owner, 17 Dec 2026)
      return out;
    })();
    const done = run.finally(() => { if (cefRiserBusy.get(name) === done) cefRiserBusy.delete(name); }); cefRiserBusy.set(name, done); return done;
  }
  /** The splicing page's Undo and Redo of a riser closure put on a pole record: off (and kept off), or on again. */
  async function cefRiserPage(name, v) {
    const pole = String(v.pole || ''), plan = String(v.plan || ''), k = `${plan}|${pole}`, m = pmeta(name), off = { ...(m.cefCloOff || {}) };
    if (v.act === 'cefoff') {
      const p = points.find((x) => String(x.id) === pole && x.project === name);
      if (p && p.cefClo && p.cefClo.plan === plan) {
        const lk = tmHooks.locked ? tmHooks.locked(p.id, 'edit') : ''; if (lk) return { ok: false, msg: String(lk) };
        const b = { ...(p.boq || {}) }; delete b.clo; delete b.cloSt; delete b.cloAuto; delete b.cloCef; const { cefClo, ...r0 } = p;
        const err = await splWriteRec(p, { ...r0, boq: b, closure: false, closureId: '', updated: new Date().toISOString(), updatedBy: byLine() }, 'enc'); if (err) return { ok: false, msg: err };
      }
      off[k] = 1; S.meta[name] = { ...pmeta(name), cefCloOff: off }; persist(); LOG.info('cef.clo.off', {});
      return { ok: true, project: spliceData(name), back: { act: 'cefput', pole, plan } };
    }
    if (off[k]) { delete off[k]; S.meta[name] = { ...pmeta(name), cefCloOff: off }; persist(); }
    await cefRiserSync(name);
    return { ok: true, project: spliceData(name), back: { act: 'cefoff', pole, plan } };
  }
  /** What the sites' CEF plans take over from the As-Plan's route, for the BOQ (the engine loaded, an As-Plan; null: nothing): the riser
      closures on a pole of their own (clos: [{ site, size, st, id }]), the UG cables from the riser to the ODF with the CEF's length (ug: [{ site,
      cable, len }]) and the route spans they replace (spans: Map 'a|b' → the aerial length left on it: 0, none). Beta 7.63, G3-2 (the owner: "B. Count
      the CEF plan's loop"): ent, the ids of the sites' entrances (the site and the ODF records beside it) whose route loop the CEF plan's riser loop
      replaces, and loops: [{ site, cable, len }], each plan's riser loop on its aerial cable (len 0: none drawn). */
  function cefTakes(name) {
    if (!cefCopyOn(name) || !splCefW || !cefPlans(name).some((p) => p.pin)) return null;
    let d; try { d = spliceData(name); } catch (e) { LOG.warn('cef.takes', errInfo(e)); return null; } if (!d.cef || !d.cef.length) return null;
    const by = new Map(d.records.map((r) => [r.id, r])), key = (a, b) => [a, b].map(String).sort().join('|'), F = fibers(name), out = { clos: [], ug: [], spans: new Map(), ent: new Set(), loops: [] };
    d.cef.forEach((o) => {
      const site = by.get(o.site), sn = (site && site.poleId) || 'a site', near = d.records.filter((r) => r.element === 'ODF' && !r.cef && site && haversine(r, site) <= 45).map((r) => r.id), atSite = (id) => id === o.site || near.includes(id);
      if (o.clos.length) { (o.ent || []).forEach((id) => out.ent.add(String(id))); (o.loops || []).forEach((l) => out.loops.push({ site: sn, cable: l.cable || '', len: +l.len || 0 })); } // ((beta 7.63, G3-2)
      o.clos.forEach((cid) => { const q = by.get(cid); if (q && /^cefclo-/.test(cid)) out.clos.push({ site: sn, size: (q.boq || {}).clo || '', st: (q.boq || {}).cloSt || 'New', id: q.closureId || `${sn.split(' / ').pop()} riser (CEF plan)` }); }); // ((beta 7.62, L4) its ID when one is kept
      o.ugs.forEach((fid) => {
        const U = d.runs.find((r) => r.fid === fid); if (!U) return; out.ug.push({ site: sn, cable: U.cable || (U.size ? `${U.size}C` : ''), len: Math.round((+U.len || 0) * 10) / 10 });
        const c = U.cut, f = c && F.find((g) => fidOf(g) === c.run), P = f ? f.path.map(String) : null; if (!P || P.length < 2) return;
        for (const e of [0, P.length - 1]) { if (!atSite(P[e])) continue; const st = e ? -1 : 1; let x = e; while (x >= 0 && x < P.length && atSite(P[x])) x += st; if (x < 0 || x >= P.length) continue;
          const own = /^cefclo-/.test(String(c.clo)); if (!own && P[x] !== String(c.clo)) continue;
          for (let j = e; j !== x; j += st) { const a = P[j], b = P[j + st]; let left = 0; if (own && j + st === x) { const q = by.get(c.clo), z = by.get(b); left = q && z ? Math.round(haversine(q, z)) : 0; } out.spans.set(key(a, b), left); }
          break; }
      });
    });
    return out.clos.length || out.ug.length || out.spans.size ? out : null;
  }
  /** The page's line for a riser with no survey pole within 10 m ('' : none). */
  function cefOwnPoleText(name, d) {
    const L = ((d && d.cef) || []).filter((o) => o.clos.some((c) => /^cefclo-/.test(c))).map((o) => { const s = d.records.find((r) => r.id === o.site); return (s && s.poleId) || 'a site'; });
    return L.length ? `${andList(L)}: the CEF plan's riser pole is not a pole of the survey (none within 10 m), so its closure is on a pole of its own here, and the BOQ counts it from the CEF plan.` : '';
  }
  function spliceData(name) {
    const m = pmeta(name), F = siteFieldsOf(name);
    if (isOdn(name)) odnBuilt(name);
    const NUM = name === S.project && isOdn(name) && odnSet(name).ver === 1 ? xNow(() => poleNums(projPoints(), routeModel(), true)) : null;
    const slim = (p) => { const b = p.boq || {};
      return { id: String(p.id), element: elemOf(p), poleId: elemOf(p) === 'Site' ? siteNameOf(name, p) : String(p.poleId || recName(p) || ''), /* ((stage 36, item 129) a site: its own name and ID, else the project's) */ status: p.status || '', siteKind: p.siteKind || '', closure: !!p.closure, closureId: p.closureId || '',
        nap: !!p.nap, napId: p.napId || '', nap2: !!p.nap2, nap2Id: p.nap2Id || '', lat: +p.lat, lon: +p.lon, ...(NUM && elemOf(p) === 'Pole' ? { seq: NUM.get(p.id) || 0, pre: recPre(p) } : {}), /* ((beta 7.75) the pole's number on the plan and its type, for the single line of Version 1) */
        boq: { odf: b.odf || '', conn: b.conn || '', clo: b.clo || '', cloSt: b.cloSt || '', cloAuto: !!b.cloAuto, napType: b.napType || '', napSt: b.napSt || '', nap2Type: b.nap2Type || '', nap2St: b.nap2St || '', ...(b.cloDn ? { cloDn: 1 } : {}), ...(isOdn(name) ? { napSz: b.napSz || '', nap2Sz: b.nap2Sz || '', ...odnMarks(b) } : {}) }, ...(cloAppAny(p) ? { aclo: true } : {}), ...(p.opm ? { opm: p.opm } : {}) /* ((beta 7.74) its loss figures and readings) */ }; }; // ((beta 7.59) aclo: a box the app added, as it wrote it (the page says so)
    const R = name === S.project ? routeModel() : null, list = R && R.fib ? R.fib.list : []; // (the cables as Route has them: their paths on the records there are)
    const LA = R ? (() => { try { return autoLoops(projPoints(), R); } catch (e) { return null; } })() : null, SB = R ? new Map(R.spans.map((s) => [spanKey(s.ia, s.ib), s])) : null; // ((stage 29, item 77) the PMI's figures)
    const runs = list.filter((f) => f.path.length > 1).map((f) => ({ fid: fidOf(f), n: f.n, ex: !!f.ex, size: f.ex ? exCores(f) : (CAB[f.cab] || {}).cores || 0, cab: f.ex ? '' : f.cab || '',
      fam: f.ex ? '' : (CAB[f.cab] || {}).fam || '', notSet: !f.ex && !CAB[f.cab], fpt: +f.fpt === 6 ? 6 : 12, cid: String(f.cableId || ''), ...fibTk(f), meth: splMeth(f, SB), ...splRunLen(f, SB, LA), path: f.path.map(String),
      sizes: f.ex ? EX_SIZES.slice() : SPL_NEW_SIZES.slice() }));
    const { siteName: site, plaId: planId } = site3(name);
    const g = cefSign(), T = tmTeam(name), ck = T && T.accepted ? String(T.accepted.byName || T.accepted.by || '') : ''; // (the names of the CEF sheets: the same three)
    const records = points.filter((p) => p.project === name && (SV_ELEMENTS.includes(elemOf(p)) || isJn(p))).sort((x, y) => (x.created < y.created ? -1 : x.created > y.created ? 1 : 0)).map(slim);
    if (cefPlans(name).some((pl) => pl.pin) && !splLook && !cefOdfBusy.has(name)) cefOdfSync(name).catch(() => {}); // ((beta 7.61, D) the ODF records follow their CEF plans (written after: nothing when they match)
    const was = { recs: {}, runs: {} }, cef = splCefIn(name, records, runs, was); // ((stage 36, items 130 and 131) the sites' CEF plans: their ODFs, closures on the riser pole and UG cables)
    const meet = {}, conn = []; if (R) { const F0 = fibers(name), by = new Map(routePts().map((p) => [p.id, p])); // ((stage 38, item 147) where cables end with no closure: Connected, a closure, a dummy NAP (meetHow))
      F0.forEach((f) => [f.path[0], f.path[f.path.length - 1]].forEach((id) => { if (meet[String(id)] || conn.some((c) => c.id === String(id))) return; const mh = meetHow(id, F0, by);
        if (mh.cn) conn.push({ id: String(id), a: fidOf(mh.at[0]), b: fidOf(mh.at[1]) }); /* ((stage 39, item 152) an AE cable going on as its UG cable there: one cable on the page) */
        else if (mh.at.length + mh.loose.length > 1) meet[String(id)] = { join: mh.join || mh.link, dn: mh.dn, same: mh.same, ...(mh.link ? { riser: true } : {}) }; })); }
    return { id: name, name, site, refNames: [],
      title: { company: expCo(m), project: sfGet(F, /project\s*name/i) || (planId || site ? '' : name), /* (no site details yet: the project's own name) */ planId, site, exchange: sfGet(F, /exchange/i), ...(isOdn(name) && oltPin(name) ? { olt: siteNameOf(name, oltPin(name)) } : {}), dwgNo: sfGet(F, /dwg|drawing\s*no/i), date: todayIso(), note: '',
        sign: [{ name: g.by || (S.user && S.user.name) || '', role: 'PREPARED BY' }, { name: g.chk || ck, role: 'CHECKED BY' }, { name: g.apr || '', role: 'APPROVED BY' }] },
      records, runs, ...((X) => (X ? { oltChk: { k: X.k, t: X.t } } : {}))(oltCheck(name)), ...(isOdn(name) ? { cabs: Object.entries(CAB).filter(([k]) => cabOk(k) || runs.some((r) => r.cab === k)).map(([k, c]) => ({ k, n: c.cores, m: c.method, f: c.fam, t: c.label })) } : {}), /* ((beta 7.76.1) the cables a new one can be, for the ODN page's own fields) */ ...(cef.length ? { cef, cefWas: was } : {}), ...(Object.keys(meet).length ? { meet } : {}), ...(conn.length ? { conn } : {}), ...(splSymC && splSymC.name === name ? { napSyms: splSymC.syms } : {}) }; // ((stage 40, item 153) napSyms: the NAP boxes as the Drawing draws them, as last read) (cefWas: the chain as it was without them, for the page's carry-over of the site's answers)
  }
  /** Opens the splicing details of a project (an As-Plan or As-Built with cables). o.focus: the record to show first (a site or a closure). */
  async function spliceOpen(name, o) {
    const nm = name || S.project, opt = o || {}; if (!opt.test && !permGate('plan', 'splice')) return false; // (beta 7.16, Permissions) the splicing details are sheets of the plan: Plan drawing ((beta 7.78) a NAP's power meter test is survey work: open to whoever surveys, and nothing else of the page)
    if (!nm || !allProjects().includes(nm) || isAcc(nm) || !BOQ_PURPOSES.includes(svPurpose(nm))) return false;
    if (!profileOk()) { toast('Enter your details first (Settings → You)'); return false; }
    if (SP.on && splNow) { if (!(await splitTop())) return false; const w = $('spliceFrame').contentWindow, p = w && w.AskPage; if (splNow && splNow.name === nm && !opt.back && !opt.test && (!opt.focus || (p && p.go))) { splitFront('spliceSheet'); if (opt.focus) p.go(String(opt.focus)); return true; } if (splNow) splitShut('spliceSheet'); } // (beta 7.82) shown beside others already
    if (stack.includes('spliceSheet') || (stack.includes('cefSheet') && !SP.on) || splNow) return false;
    if (nm !== S.project) { S.project = nm; persist(); renderPoles(); }
    if (!splCables(nm)) { toast('Draw the cables first (Route → Cables): the splicing details follow them', 5000); return false; }
    await cloGate('splice'); // ((beta 7.59) Automatic closures: asked first (Not now goes on)
    await cefOdfSync(nm).catch((e) => LOG.warn('cef.odf.sync', errInfo(e))); // ((beta 7.61, D) each site's ODF record as its CEF plan has it
    if (stack.includes('spliceSheet') || (stack.includes('cefSheet') && !SP.on) || splNow) return false;
    splNow = { name: nm, from: planFrom(opt), focus: String(opt.focus || ''), back: opt.back && typeof opt.back === 'object' ? opt.back : null, wrote: false, had: splPids(nm), taken: [], opmPh: points.filter((p) => p.project === nm).flatMap(opmPids), test: String(opt.test || ''), testOnly: !!opt.test && !permOk('plan') }; splBack = null; try { splBackSync(); } catch (e) { /* the Drawing not there */ } // ((stage 29, item 71) where the page was: given back (opt.back) or let go) // ((stage 28) the photos it had and those added: swept at the close when nothing uses them)
    LOG.info('splice.open', { view: !!cefLockText(nm), focus: !!opt.focus });
    openSheet('spliceSheet');
    const f = $('spliceFrame'); try { f.contentWindow.location.replace(new URL(isOdn(nm) ? ODN_SPL_PAGE : SPL_PAGE, location.href).href); } catch (e) { f.src = isOdn(nm) ? ODN_SPL_PAGE : SPL_PAGE; } // (replace: the phone's Back closes the page, it does not go back inside the frame)
    return true;
  }
  /** (beta 7.59, the owner: "can you add a Vendor or Contractor Logo to splicing details on the PDF and dxf lower left?" and "Same Company logo") The
      logo a project's splicing details print in their title block: the plan drawings' and the CEF plan sheets' (logoFor: the exporter's company's, beta 7.85). { type, data, px, py, jpg } (data: the picture file as it is, for
      the screen and the DXF's picture file; jpg: a PNG as a JPEG on white, for the PDF; both base64), or null: the company name prints. */
  async function splLogo(name) {
    try {
      const lg = await logoFor(name); if (!lg || !lg.data || (lg.type !== 'image/png' && lg.type !== 'image/jpeg')) return null;
      const jpg = lg.type === 'image/jpeg' ? lg.data : await pngToJpeg(b64ToBytes(lg.data)).then((u) => (u ? mbxB64(u) : null));
      return jpg ? { type: lg.type, data: lg.data, px: +lg.px || 0, py: +lg.py || 0, jpg } : null;
    } catch (e) { LOG.warn('splice.logo', errInfo(e)); return null; }
  }
  async function spliceInit() {
    const c = splNow; if (!c) return null; await splCefNeed(c.name); if (splNow !== c) return null; await splSymRead(c.name); if (splNow !== c) return null; const s = spliceOf(c.name), s2 = spliceOf2(c.name); // ((stage 36, items 130 and 131) the CEF engine first, for its sites' CEF plans)
    const logo = await splLogo(c.name); if (splNow !== c) return null; // ((beta 7.59) the Company logo, for the title block)
    const cefDown = splCefDownText(c.name); if (cefDown) LOG.warn('splice.cef.down', { n: splCefDownSites(c.name).length }); // ((beta 7.61, C) the page's banner)
    const cefPut = await cefRiserSync(c.name).catch((e) => { LOG.warn('cef.clo.sync', errInfo(e)); return []; }); if (splNow !== c) return null; // ((beta 7.61, E) the riser closures saved on their pole records: the page's Undo takes one back off
    let lossPlan = {}; { const fp = pmeta(c.name).fromPlan; if (isOdn(c.name) && fp && fp.name) { if (!fp.loss && asbHere(c.name, asbFrom(c.name))) await splLibs(c.name).catch((e) => LOG.warn('odn.loss.libs', errInfo(e))); if (splNow !== c) return null; lossPlan = odnLossPlan(c.name); } } // ((beta 7.74) each NAP's budget as planned, beside the As-Built's
    const pd = spliceData(c.name), cefNote = cefOwnPoleText(c.name, pd);
    const fp = pmeta(c.name).fromPlan, fromPlan = fp && fp.A && typeof fp.A === 'object' && svPurpose(c.name) === 'As-built' ? { name: asbFrom(c.name), A: fp.A, names: fp.names || {} } : null; // ((beta 7.61, H) the As-Plan's answers it started from
    return { project: pd, cefDown, cefPut, cefNote, cefSwap: cefSwapText(c.name), fromPlan, saved: s ? { A: s.A, tube: s.tube } : null, stage: svPurpose(c.name) === 'As-built' ? 'built' : 'plan', viewOnly: cefLockText(c.name), test: c.test, testOnly: c.testOnly, focus: c.focus, light: lk && lk.project === c.name ? lk.q : null, /* (beta 7.77) the link highlighted on the Map or the Drawing */ back: c.back, cefPins: planPins(c.name), /* (beta 7.69: its sites with a CEF plan to open) */ ver: `${APP_NAME} ${VER_LABEL}`, logo, ...(isOdn(c.name) ? { odn: pmeta(c.name).odn || {}, lossPlan, me: String((S.user && S.user.name) || S.userName || '').trim(), appr: odnAppr(c.name), apprBy: odnApprBy(c.name) } : {}), /* (beta 7.72, ODN session 7) its rules, LCPs set by hand, lock */
      saved2: s2 ? { v: 2, A: s2.A, D: s2.D, E: s2.E, title: s2.title, set: s2.set, at: s2.at } : null }; // (stage 26: the v2 work first; saved (v1) kept for the page to upgrade a v1 project once)
  }
  /** (stage 26) The redesigned page's save: { v: 2, A, D, E, title, set } to meta.splice2 (meta.splice, v1, left as it is: an older phone keeps
      its own). The same rules as v1: not when view-only, at most SPL_MAX, nothing written when nothing changed or nothing was started yet,
      fibers locked by an export alone cancel no approval. { ok, msg }. */
  /** (stage 31, F12) work drawn on the splicing page before a question is answered: an element or cable added, a part moved or edited, a
      survey item left out, a title set. Kept (saved) like a photo; still not "started" */
  const splDrawn = (nw) => { const n = (x) => (x && typeof x === 'object' ? Object.keys(x).length : 0), cv = nw.A && nw.A.canvas;
    return Object.values(nw.E || {}).some((e) => Object.keys(e || {}).some((k) => k !== '@pin' && k !== '@at' && k !== '@fit' && k !== '@fold' && k !== '@lh')) || !!(cv && ((cv.recs || []).length || (cv.runs || []).length || (cv.ins || []).length)) || n(nw.A && nw.A.hide) > 0 || Object.values(nw.D || {}).some((v) => n(v) > 0) || Object.values(nw.title || {}).some((v) => v != null && String(v).trim() !== ''); };
  function spliceSave2(o) {
    const c = splNow; if (!c) return { ok: false, msg: 'The splicing details are not open' };
    const lk = cefLockText(c.name); if (lk) return { ok: false, msg: String(lk) };
    if (!splObj(o.A)) return { ok: false, msg: 'Nothing to save' };
    const nw = { A: o.A, D: splObj(o.D) || {}, E: splObj(o.E) || {}, title: splObj(o.title) || {}, set: { ...(splObj(o.set) || {}), tube: o.set && o.set.tube === 'fresh' ? 'fresh' : 'lowest' } };
    let txt; try { txt = JSON.stringify(nw); } catch (e) { return { ok: false, msg: 'The splicing details could not be read' }; }
    if (txt.length > SPL_MAX) return { ok: false, msg: 'The splicing details are too large to keep' };
    const old = spliceOf2(c.name), was = old ? JSON.stringify({ A: old.A, D: old.D, E: old.E, title: old.title, set: old.set }) : '';
    if (was === txt) return { ok: true, msg: '' };
    if (!old && !nw.A.started && !splPhotoIds(nw).length && !splDrawn(nw)) return { ok: true, msg: '' }; // (nothing saved yet and nothing started: a look is not kept) ((stage 28) photos added are kept all the same, still not started) ((stage 31, F12) so is anything drawn or added before a question is answered)
    const strip = (x) => { const L = {}; Object.entries((x.A && x.A.legs) || {}).forEach(([k, v]) => { const { fix, ...r } = v || {}; if (Object.keys(r).length) L[k] = r; }); return JSON.stringify({ ...x, A: { ...x.A, locked: false, kept: undefined, legs: L } }); }; // ((beta 7.72) kept: an ODN project's outputs as an export locked them)
    const lockOnly = !!old && strip(JSON.parse(was)) === strip(nw), now = new Date().toISOString(), v1 = spliceOf(c.name);
    splicePut2(c.name, { v: 2, ...JSON.parse(txt), at: now, by: (S.user && S.user.name) || '', o: cefMe(), made: (old && old.made) || (v1 && v1.made) || now });
    if (!lockOnly) changedAfterApproval(c.name, 'splice');
    if (!lockOnly) cloSplTouched(c.name, old, nw); // ((beta 7.59) splicing work at a box the app added: the user's from then on
    if (isOdn(c.name) && JSON.stringify((old && old.A && old.A.nos) || null) !== JSON.stringify(nw.A.nos || null)) odnSync('splice').then((n) => { if (!n) return; c.wrote = true; if (S.project === c.name) renderPoles(); }).catch((e) => LOG.warn('odn.sync', errInfo(e))); // ((beta 8.0, data link 60) an LCP on another ODF port has that port's number: on its record and the map at once, also with the views side by side)
    return { ok: true, msg: '' };
  }
  /** The page saves as the user works: the answers only. Nothing is written when nothing changed (looking never changes its saved
      time); fibers locked by an export alone (it issues the drawing) do not cancel an on-site approval. (stage 26: o.v 2: spliceSave2) */
  function spliceSave(o) {
    if (o && typeof o === 'object' && o.v === 2) return spliceSave2(o);
    const c = splNow; if (!c || !o || typeof o !== 'object' || cefLockText(c.name)) return false;
    let txt; try { txt = JSON.stringify(o.A); } catch (e) { return false; }
    if (!txt || txt.length > SPL_MAX || !o.A || typeof o.A !== 'object' || Array.isArray(o.A) || o.A.v !== 1) return false;
    const old = spliceOf(c.name), tube = o.tube === 'fresh' ? 'fresh' : 'lowest';
    if (old && JSON.stringify(old.A) === txt && old.tube === tube) return true;
    if (!old && !o.A.started) return true; // (nothing saved yet and nothing started: a look is not the splicing details, it is not kept)
    const strip = (A) => { const L = {}; Object.entries((A && A.legs) || {}).forEach(([k, v]) => { const { fix, ...r } = v || {}; if (Object.keys(r).length) L[k] = r; }); return JSON.stringify({ ...A, locked: false, legs: L }); };
    const lockOnly = !!old && old.tube === tube && strip(old.A) === strip(o.A), now = new Date().toISOString();
    splicePut(c.name, { v: 1, A: JSON.parse(txt), tube, at: now, by: (S.user && S.user.name) || '', o: cefMe(), made: (old && old.made) || now });
    if (!lockOnly) changedAfterApproval(c.name, 'splice');
    return true;
  }
  /** Why a size cannot be written now ('' when it can). */
  function splWriteNo() {
    const c = splNow; if (!c || c.name !== S.project) return 'The project is not open any more: close the splicing details and open them again';
    if (pointsLost) return `The records did not load from the ${DEV}’s storage at start: close and reopen G-eSAA first`;
    if (isAcc(c.name) || !drawOn()) return 'Only an As-Plan or As-Built survey has splicing details';
    return cefLockText(c.name);
  }
  /** An FDU's size on the page: the ODF record's size (plan and BOQ). n 0: no size (the Undo of a first size). */
  async function spliceSetOdf(recId, n) {
    if (/^cefodf-/.test(String(recId))) return splCefSetOdf(String(recId), { size: n }); // ((stage 36, item 130) the ODF of a CEF plan: written there)
    const no = splWriteNo(); if (no) return { ok: false, msg: no };
    const name = splNow.name, p = points.find((x) => String(x.id) === recId && x.project === name);
    if (!p || elemOf(p) !== 'ODF') return { ok: false, msg: 'That ODF record is not in the project any more' };
    const dn = splCefDownOdf(name, p); if (dn) return { ok: false, msg: dn }; // ((beta 7.61, C) its CEF plan sets it and could not be read
    if (!(n === 0 || BOQ_OPT.odf.includes(`${n}F`))) return { ok: false, msg: `An FDU comes in ${BOQ_OPT.odf.join(', ')}` };
    const lk = tmHooks.locked ? tmHooks.locked(p.id, 'edit') : ''; if (lk) return { ok: false, msg: String(lk) };
    const want = n ? `${n}F` : '', b0 = p.boq || {};
    if ((b0.odf || '') === want) return { ok: true, project: spliceData(name) };
    const boq = { ...b0 }; if (want) boq.odf = want; else delete boq.odf;
    const rec = { ...p, boq, updated: new Date().toISOString(), updatedBy: byLine() };
    try { await dbPut('points', rec); } catch (e) { LOG.warn('splice.odf', errInfo(e)); return { ok: false, msg: 'The ODF record could not be saved: try again' }; }
    const i = points.indexOf(p); if (i >= 0) points[i] = rec; else { const j = points.findIndex((x) => x.id === p.id); if (j >= 0) points[j] = rec; }
    changedAfterApproval(name, 'record'); if (splNow) splNow.wrote = true; renderPoles(); LOG.info('splice.odf', { n });
    return { ok: true, project: spliceData(name) };
  }
  /** (stage 26) A record written from the page, as the survey form writes it (the Drawing drawn anew at Done): '' or why not. */
  async function splWriteRec(p, rec, what) {
    try { await dbPut('points', rec); } catch (e) { LOG.warn(`splice.${what}`, errInfo(e)); return 'The record could not be saved: try again'; }
    const i = points.indexOf(p); if (i >= 0) points[i] = rec; else { const j = points.findIndex((x) => x.id === p.id); if (j >= 0) points[j] = rec; }
    changedAfterApproval(rec.project, 'record'); if (splNow) splNow.wrote = true; renderPoles(); return '';
  }
  /** (stage 26) A closure or a dummy NAP changed on the page: ch = { type: 'closure' | 'dnap', size: '24C'…, name, pig }. Written where the
      survey record holds it (the ID comes from the record and a rename writes it): a pole holds a closure (closure, closureId, boq.clo, cloSt)
      and a dummy NAP (nap, napId, boq.napType 'Dummy NAP', napSz, napSt), one made the other with its ID, size and New / Existing carried
      over; a handhole, manhole or service box holds a closure only. The rest is overlay, kept by the page in its answers: a dummy NAP in a
      box, a closure made a dummy NAP on a pole that has a NAP already, a dummy NAP made a closure on a pole with a second box, a size not in
      the list, an ID or size with no closure or dummy NAP there, the pigtails (the record has no field for them).
      { ok, msg, written: [fields], overlay: [fields], project }. */
  async function spliceSetEnc(recId, ch) {
    const no = splWriteNo(); if (no) return { ok: false, msg: no, written: [], overlay: [] };
    if (/^cefclo-/.test(String(recId))) { // ((stage 36, item 131) a CEF plan's closure on its own riser pole: its ID and size kept with the splicing)
      const d0 = spliceData(splNow.name), q0 = d0.records.find((r) => r.id === String(recId)), nm = !!(ch && Object.prototype.hasOwnProperty.call(ch, 'name') && q0 && q0.cef); if (nm) cefCloName(splNow.name, q0.cef, ch.name); // ((beta 7.61, E) its ID on the CEF closure too
      const kept = nm && !q0.cef.el && !!q0.cef.rp; // ((beta 7.62, L4) the closure the CEF adds: its ID kept in the CEF plan (the project's closureId), no copy on the page
      return { ok: true, msg: '', written: kept ? ['name'] : [], overlay: Object.keys(ch || {}).filter((k) => !(kept && k === 'name')), project: spliceData(splNow.name) }; }
    const name = splNow.name, p = points.find((x) => String(x.id) === recId && x.project === name), el = p ? elemOf(p) : '', pole = el === 'Pole';
    if (!p) return { ok: false, msg: 'That record is not in the project any more', written: [], overlay: [] };
    if (!pole && !UG_BOXES.has(el)) return { ok: false, msg: 'A closure or a dummy NAP is on a pole, a handhole, a manhole or a service box', written: [], overlay: [] };
    const lk = tmHooks.locked ? tmHooks.locked(p.id, 'edit') : ''; if (lk) return { ok: false, msg: String(lk), written: [], overlay: [] };
    const b = { ...(p.boq || {}) }, rec = { ...p, boq: b }, written = [], overlay = [], has = (k) => Object.prototype.hasOwnProperty.call(ch, k);
    const dnOf = (r) => pole && !!(r.nap || r.napId) && /dummy/i.test((r.boq || {}).napType || '');
    let kind = p.closure || p.closureId ? 'closure' : dnOf(p) ? 'dnap' : ''; // (as the page reads a record: a closure first)
    Object.keys(ch).filter((k) => !['type', 'size', 'name', 'pig'].includes(k)).forEach((k) => overlay.push(k));
    if (has('type') && ch.type !== kind) {
      if (ch.type === 'closure' && !dnOf(p)) { rec.closure = true; if (!b.cloSt) b.cloSt = 'New'; kind = 'closure'; written.push('type'); } // (a box, or a pole with no dummy NAP: a closure added)
      else if (ch.type === 'closure' && !(p.nap2 || p.nap2Id)) { // a dummy NAP made a closure
        rec.closure = true; rec.closureId = p.napId || ''; if (b.napSz) b.clo = b.napSz; b.cloSt = b.napSt || 'New';
        rec.nap = false; rec.napId = ''; delete b.napType; delete b.napSz; delete b.napSt; kind = 'closure'; written.push('type');
      } else if (ch.type === 'dnap' && pole && !(p.nap || p.napId)) { // a closure (or a plain pole) made a dummy NAP
        rec.nap = true; rec.napId = p.closureId || ''; b.napType = 'Dummy NAP'; b.napSz = b.clo || '12C'; b.napSt = b.cloSt || 'New';
        rec.closure = false; rec.closureId = ''; delete b.clo; delete b.cloSt; delete b.cloAuto; delete b.cloCef; kind = 'dnap'; written.push('type');
      } else overlay.push('type');
    }
    if (has('size')) {
      const v = String(ch.size == null ? '' : ch.size).trim().toUpperCase(), sz = /^\d+$/.test(v) ? `${v}C` : v;
      if (!kind || !(boqList('clo') || BOQ_OPT.clo).includes(sz)) overlay.push('size');
      else if (kind === 'closure') { if (b.clo !== sz || b.cloAuto || b.cloCef) { b.clo = sz; delete b.cloAuto; delete b.cloCef; written.push('size'); } } // (chosen: no longer the app's, nor the CEF plan's (beta 7.63, G3-1))
      else if (b.napSz !== sz) { b.napSz = sz; written.push('size'); }
    }
    if (written.includes('type') && kind === 'closure' && !b.clo && b.cloSt !== 'Existing') { const a = cloAutoSize(p.id); if (a) { b.clo = a; b.cloAuto = true; } } // (a new closure with no size: its largest cable's, as Route adds one)
    if (has('name')) {
      const v = String(ch.name == null ? '' : ch.name).trim().toUpperCase().slice(0, 40), k = kind === 'closure' ? 'closureId' : 'napId';
      if (!kind) overlay.push('name'); else if ((rec[k] || '') !== v) { rec[k] = v; written.push('name'); }
    }
    if (has('pig')) overlay.push('pig');
    if (written.length) {
      const err = await splWriteRec(p, { ...rec, updated: new Date().toISOString(), updatedBy: byLine() }, 'enc'); if (err) return { ok: false, msg: err, written: [], overlay };
      LOG.info('splice.enc', { written: written.join(','), overlay: overlay.join(',') });
      if (written.includes('name') && kind === 'closure' && p.cefClo) cefCloName(name, p.cefClo, rec.closureId); // ((beta 7.61, E) the riser closure's ID on its CEF closure too
    }
    return { ok: true, msg: '', written, overlay, project: spliceData(name) };
  }
  /** (stage 26) An FDU's ID on the page: the ODF record's own ID (poleId; the plan, the BOQ and the record form show it). id: the whole FDU
      ID (DMX01_FDU_002) or the ODF's part (FDU_002): the page puts its site's code before it, so the code of a site within 45 m (as the page
      pairs them) is taken off its front. { ok, msg, poleId, project }. */
  async function spliceSetFdu(recId, id) {
    if (/^cefodf-/.test(String(recId))) return splCefSetOdf(String(recId), { fdu: id }); // ((stage 36, item 130) the ODF of a CEF plan: written there)
    const no = splWriteNo(); if (no) return { ok: false, msg: no };
    const name = splNow.name, p = points.find((x) => String(x.id) === recId && x.project === name);
    if (!p || elemOf(p) !== 'ODF') return { ok: false, msg: 'That ODF record is not in the project any more' };
    const dn = splCefDownOdf(name, p); if (dn) return { ok: false, msg: dn }; // ((beta 7.61, C) its CEF plan sets it and could not be read
    const lk = tmHooks.locked ? tmHooks.locked(p.id, 'edit') : ''; if (lk) return { ok: false, msg: String(lk) };
    let v = String(id == null ? '' : id).trim().toUpperCase();
    const codes = points.filter((x) => x.project === name && elemOf(x) === 'Site' && haversine(x, p) <= 45).map((x) => { const s = siteNameOf(name, x), i = s.indexOf('/'); return (i < 0 ? s.replace(/[^A-Za-z0-9]+/g, '') : s.slice(i + 1).trim()).toUpperCase(); }); // ((stage 36, item 129) the site's name as the page shows it)
    const cut = codes.filter(Boolean).sort((a, c) => c.length - a.length).find((c) => v.startsWith(`${c}_`) && v.length > c.length + 1); if (cut) v = v.slice(cut.length + 1);
    v = v.slice(0, 40); if (!v) return { ok: false, msg: 'An FDU needs an ID (e.g. FDU_002)' };
    if ((p.poleId || '') !== v) {
      const err = await splWriteRec(p, { ...p, poleId: v, updated: new Date().toISOString(), updatedBy: byLine() }, 'fdu'); if (err) return { ok: false, msg: err };
      LOG.info('splice.fdu', { cut: !!cut });
    }
    return { ok: true, msg: '', poleId: v, project: spliceData(name) };
  }
  /* (stage 38, items 146 and 147) The plan changed from the splicing details, as the user changes it on the plan (one step of the page, with its
     Undo): v.act 'off' (the closure or dummy NAP at record recId taken off the plan, v.type 'closure' | 'dnap': the pole's or box's Closure (or
     NAP) answer off, as its form's switch, or the Closure / NAP pin that holds it (v.pin) deleted, as its record's Delete), 'join' (the two
     cables that end at recId made one cable, no closure: meetHow, rtConnect), 'clo' / 'dn' (a closure or a dummy NAP added there, as Route's
     question adds one), 'back' (one of these undone: v.key, what it changed kept here; its answer's back is the change again, for Redo).
     Drawing editing allowed, the record's lock, the approval (changedAfterApproval) and the Drawing's ↶ (when it is open on the project) as the
     plan's own edits. { ok, msg, project, back: what undoes it }. */
  const splPlanSnaps = new Map();
  async function splicePlanEdit(recId, v) {
    const no = splWriteNo(); if (no) return { ok: false, msg: no };
    if (!permOk('edit')) return { ok: false, msg: permAsk('edit') };
    const name = splNow.name, o = v && typeof v === 'object' ? v : {}, id = String(recId);
    if (o.act === 'back') return splPlanBack(name, String(o.key || ''));
    const p = points.find((x) => String(x.id) === id && x.project === name), el = p ? elemOf(p) : '';
    if (!p) return { ok: false, msg: 'That record is not in the project any more' };
    if (!(el === 'Pole' || UG_BOXES.has(el))) return { ok: false, msg: 'A closure or a dummy NAP is on a pole, a handhole, a manhole or a service box' };
    let pin = o.act === 'off' && o.pin && String(o.pin) !== id ? points.find((x) => String(x.id) === String(o.pin) && x.project === name) : null; if (pin && !['Closure', 'NAP'].includes(elemOf(pin))) pin = null;
    const tgt = pin || p, lk = tmHooks.locked ? tmHooks.locked(tgt.id, 'edit') : ''; if (lk) return { ok: false, msg: String(lk) };
    const key = `pe${uid()}`, snap = { v: JSON.parse(JSON.stringify(o)), recs: [JSON.parse(JSON.stringify(tgt))], ph: [], route: null }, now = new Date().toISOString(), nm = p.poleId || '(no ID)';
    let what = '';
    try {
      if (o.act === 'off') {
        const dn = o.type === 'dnap', nb = o.type === 'nap', box = o.box === 'nap2' ? 'nap2' : 'nap', wd = nb ? 'NAP box' : dn ? 'dummy NAP' : 'closure'; // ((stage 39, item 149) nb: a NAP box (not a dummy NAP), the pole's first or second (box), or its NAP record (pin))
        if (pin) { // (its record's Delete: the record and its photos, its spans and cables (a cable through it stays joined), the deletion passed on)
          for (const x of allPids(pin)) { const st = await dbGet('photos', x).catch(() => null); if (st) snap.ph.push(st); }
          const onR = links().some(([a, b]) => a === pin.id || b === pin.id) || fibers().some((f) => f.path.includes(pin.id)); if (onR) snap.route = routeSnap();
          await dbDel('points', pin.id); await deletePhotosIfUnused(allPids(pin), new Set([pin.id])); points = points.filter((x) => x.id !== pin.id);
          if (onR) { const q = routeDrop(new Set([pin.id]), links(), fibers()); setRoute(q.l, q.f); }
          S.meta = S.meta || {}; const mm = { ...(S.meta[name] || {}) }; mm.gone = { ...(mm.gone || {}), [pin.id]: now }; S.meta[name] = mm; persist(); changedAfterApproval(name, 'delete');
          what = `${wd} deleted`;
        } else {
          const b0 = p.boq || {}, has = nb ? (box === 'nap2' ? (p.nap2 || p.nap2Id) && !/dummy/i.test(b0.nap2Type || '') : (p.nap || p.napId) && !/dummy/i.test(b0.napType || ''))
            : dn ? (p.nap || p.napId) && /dummy/i.test(b0.napType || '') : p.closure || p.closureId;
          if (!has) return { ok: false, msg: `There is no ${wd} at ${nm} on the plan any more` };
          const err = await splWriteRec(p, { ...FIELD_OFF[nb ? box : dn ? 'nap' : 'closure'](p), updated: now, updatedBy: byLine() }, 'planoff'); if (err) return { ok: false, msg: err };
          what = `${wd} off in its record`;
        }
      } else if (o.act === 'join') {
        const F = fibers(), R0 = routeSnap(), lk = meetHow(p.id, F).link; if (!(lk ? rtLink(p.id, F) : rtConnect(p.id, F))) return { ok: false, msg: 'Not one cable here: the cables differ (type or size), or more than two meet. A closure joins them' };
        snap.route = R0; snap.recs = []; setRoute(null, F); if (routeMode) routeUndo.push(R0); what = lk ? 'cables connected, AE to UG (no closure)' : 'cables joined (no closure)'; // ((stage 39, item 152))
      } else if (o.act === 'clo' || o.act === 'dn') {
        if (p.closure || p.closureId || p.nap || p.napId) return { ok: false, msg: `${nm} has a closure or a NAP on the plan already` };
        if (o.act === 'dn' && !meetHow(p.id).dn) return { ok: false, msg: 'A dummy NAP goes on a pole where the cables are the same cable (and none a figure 8): a closure here' };
        if (!(o.act === 'dn' ? await rtAddDummyNap(p.id) : await rtAddClosure(p.id))) return { ok: false, msg: 'Not saved: try again' };
        what = o.act === 'dn' ? 'dummy NAP added' : 'closure added';
      } else return { ok: false, msg: 'This G-eSAA cannot do that yet: update the app' };
    } catch (e) { LOG.warn('splice.plan', errInfo(e)); return { ok: false, msg: 'The plan could not be saved: try again' }; }
    if (splNow) splNow.wrote = true; renderPoles();
    splPlanSnaps.set(key, snap); while (splPlanSnaps.size > 80) splPlanSnaps.delete(splPlanSnaps.keys().next().value);
    try { if (drw && drw.project === name) drwUndoPush(`${what} (splicing details)`, snap.recs.length ? snap.recs : null, { ph: snap.ph, route: snap.route }); } catch (e) { /* the Drawing's ↶ only */ }
    LOG.info('splice.plan', { act: o.act, pin: !!pin, el });
    return { ok: true, msg: '', project: spliceData(name), back: { act: 'back', key } };
  }
  /** (stage 38) A plan change from the splicing details undone: the records, photos and route as they were; its answer's back: the change again. */
  async function splPlanBack(name, key) {
    const s = splPlanSnaps.get(key); if (!s) return { ok: false, msg: 'The splicing details were opened again since: change it on the plan' };
    for (const r of s.recs) { const lk = tmHooks.locked ? tmHooks.locked(r.id, 'edit') : ''; if (lk) return { ok: false, msg: String(lk) }; }
    try {
      for (const x of s.ph) await dbPut('photos', x).catch(() => {});
      if (s.recs.length) { const mm = { ...(S.meta[name] || {}) }, g = { ...(mm.gone || {}) };
        for (const r of s.recs) { await dbPut('points', r); const i = points.findIndex((x) => x.id === r.id); if (i >= 0) points[i] = r; else points.push(r); delete g[r.id]; rtAskedOff(r.id); }
        mm.gone = g; if (!Object.keys(g).length) delete mm.gone; S.meta[name] = mm; persist(); changedAfterApproval(name, 'record'); }
      if (s.route) setRoute(s.route.l, s.route.f);
    } catch (e) { LOG.warn('splice.plan.back', errInfo(e)); return { ok: false, msg: 'The plan could not be saved: try again' }; }
    splPlanSnaps.delete(key); if (splNow) splNow.wrote = true; renderPoles(); LOG.info('splice.plan.back', { act: s.v.act });
    return { ok: true, msg: '', project: spliceData(name), back: s.v };
  }
  /** A new cable of n fibers: the cable type of that size, in the RUN's own family first, then the project's, figure 8, UG, light. */
  const splCab = (f, n) => { const pc = pmeta().cable, fams = [CAB[f.cab] && CAB[f.cab].fam, CAB[pc] && CAB[pc].fam, 'fig8', 'conv', 'ug', 'convug', 'light'].filter(Boolean);
    for (const fam of fams) { const k = Object.keys(CAB).find((x) => CAB[x].fam === fam && CAB[x].cores === n && cabOk(x)); if (k) return k; } return ''; };
  const SPL_FAM = { light: 'a light cable', fig8: 'a figure 8 cable', conv: 'a conventional AE cable', ug: 'a UG air-blown cable', convug: 'a conventional UG cable' };
  const splExL = new Map(); // ((beta 7.76.1) the spans a new cable had alone when the ODN page made it existing, put back as they were when it is new again)
  /** A cable (RUN) changed on the page: o = { size | cab, fpt, cid, ex (the ODN page: new or existing) }. Written on the RUN as Route writes it (the closures' sizes follow). */
  async function spliceSetRun(fid, o) {
    let no = splWriteNo(); if (no) return { ok: false, msg: no };
    if (/^cefug-/.test(String(fid))) return { ok: false, msg: 'This UG cable is the CEF plan’s: change it in the CEF plan' }; // ((stage 36, item 131))
    const c = splNow, name = c.name, F = fibers(name), f = F.find((x) => fidOf(x) === fid);
    if (!f) return { ok: false, msg: 'This cable is not in the route any more' };
    let L2 = null;
    if (Object.prototype.hasOwnProperty.call(o, 'ex') && !!o.ex !== !!f.ex) { // ((beta 7.76.1) as the Route list does it: an existing cable has no spans of its own, a new one has one on each step)
      const hop = (g) => g.path.slice(1).map((x, i) => spanKey(g.path[i], x)), key = `${name}|${fid}`;
      if (o.ex) { const oth = new Set(F.filter((g) => g !== f && !g.ex).flatMap(hop)), mine = new Set(hop(f).filter((k) => !oth.has(k))), off = (l) => mine.has(spanKey(l[0], l[1])) && !(Array.isArray(l[3]) && l[3].length); splExL.set(key, links().filter(off)); L2 = links().filter((l) => !off(l)); f.cores = Math.round(+o.size) || (CAB[f.cab] || {}).cores || 12; f.ex = true; }
      else { const have = new Set(links().map((l) => spanKey(l[0], l[1]))), H = new Set(hop(f)), add = (splExL.get(key) || []).filter((l) => H.has(spanKey(l[0], l[1])) && !have.has(spanKey(l[0], l[1]))); splExL.delete(key); const n = exCores(f); f.ex = false; if (!CAB[f.cab] || CAB[f.cab].cores !== n) f.cab = splCab(f, n); delete f.cores; L2 = links().concat(add); const h2 = new Set(L2.map((l) => spanKey(l[0], l[1]))); f.path.slice(1).forEach((x, i) => { const k = spanKey(f.path[i], x); if (!h2.has(k)) { h2.add(k); L2.push(linkWith(f.path[i], x, f.cab)); } }); }
    }
    if (Object.prototype.hasOwnProperty.call(o, 'cab') && !f.ex) { // (the Undo of a size: the cable type it had, no question)
      const k = String(o.cab || ''); if (k && !CAB[k]) return { ok: false, msg: 'Unknown cable type' };
      if (isOdn(name) && ugDefM(k) !== ugDefM(f.cab)) delete f.ugm; /* (as Route: air-blown or conventional, its method back to that cable's) */ f.cab = k; delete f.cores; if (k && !L2) L2 = linksFor(f.path, k);
    }
    if (Object.prototype.hasOwnProperty.call(o, 'size')) {
      const n = Math.round(+o.size);
      if (f.ex) { if (!(n >= 2 && n <= 1728)) return { ok: false, msg: 'An existing cable has 2 to 1728 fibers' }; f.cores = n; }
      else {
        const k = splCab(f, n); if (!k) return { ok: false, msg: `A new cable does not come in ${n}C` };
        if (k !== f.cab) {
          const fam0 = CAB[f.cab] ? CAB[f.cab].fam : '';
          if (!fam0 || CAB[k].fam !== fam0) { // another kind of cable: asked first (it changes the hardware and the BOQ)
            const yes = await ask(`Change RUN ${f.n} to ${CAB[k].label}?`, `${fam0 ? `${n}C does not come as ${SPL_FAM[fam0] || 'this cable'}.` : `RUN ${f.n} has no cable type yet.`} It changes the hardware, the BOQ and the plan's line for this cable.`,
              [{ label: 'Cancel', value: false }, { label: `Use ${CAB[k].short}`, value: true, primary: true }]);
            if (!yes) return { ok: false, cancelled: true };
            no = splWriteNo(); if (no || splNow !== c) return { ok: false, msg: no || 'The splicing details were closed' };
          }
          f.cab = k; delete f.cores; L2 = linksFor(f.path, k) || L2;
        }
      }
    }
    if (Object.prototype.hasOwnProperty.call(o, 'fpt')) { if (+o.fpt === 6) f.fpt = 6; else if (+o.fpt === 12) delete f.fpt; else return { ok: false, msg: 'A buffer has 12 or 6 fibers' }; } // (12, the usual, is not written: older RUNs do not show as changed)
    if (Object.prototype.hasOwnProperty.call(o, 'cid')) { const v = String(o.cid || '').trim().toUpperCase().slice(0, 24); if (v) f.cableId = v; else delete f.cableId; }
    routeWrite(name, L2, F);
    try { await cloSync('route'); } catch (e) { LOG.warn('clo.sync', errInfo(e)); } // (now, not in a moment: the page shows the closures' sizes)
    c.wrote = true; renderPoles(); LOG.info('splice.run', { keys: Object.keys(o).join(',') });
    return { ok: true, project: spliceData(name) };
  }
  /** Save or send an export of the page: the app's own save and share, with who exported it. No credits. */
  async function spliceDeliver(name, data, kind) {
    const TY = { pdf: 'application/pdf', dxf: 'application/dxf', csv: 'text/csv', zip: 'application/zip', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }; // (stage 26: + a CSV, the fiber termination plan's table (FTP), kind 'csv')
    let fn = String(name || 'SPLICING'); const ext = ((fn.match(/\.(pdf|dxf|csv|zip|xlsx)$/i) || [])[1] || '').toLowerCase(), k = String(kind || '').toLowerCase(), e = ext || (TY[k] ? k : 'zip'); if (!ext) fn += `.${e}`;
    const c = splNow, type = TY[e]; // (by its name, else by its kind: a name with no extension gets the kind's)
    const blob = new Blob([typeof data === 'string' ? data : new Uint8Array(data)], { type }); // (a copy made here: the page's bytes are of its own window)
    if (c) noteExport('splice', c.name);
    LOG.info('splice.export', { kind: kind || '', mb: +(blob.size / 1048576).toFixed(2) });
    await shareFile(blob, `${fn.slice(0, -(e.length + 1)).replace(/[^A-Za-z0-9._-]+/g, '_').slice(0, 115)}.${e}`, type);
  }
  /** (beta 7.72, ODN session 7) The ODN splicing page's changes that are the network's own, kept in meta.odn: the rules, an LCP's fiber (its number follows,
      and the NAPs' IDs on their records), what an export locks, (beta 7.76.1) a NAP's splitters. o: { rules, lcp, lock, split }, each whole (null: none). { ok, msg, project, odn }. */
  async function odnSplSave(o) {
    const c = splNow, no = splWriteNo(); if (no) return { ok: false, msg: no }; if (!isOdn(c.name)) return { ok: false, msg: 'This project is not an ODN' };
    const was = pmeta(c.name).odn || {}, nw = { ...was }; let real = false; ['rules', 'rules1', 'lcp', 'lock', 'loss', 'split'].forEach((k) => { if (!Object.prototype.hasOwnProperty.call(o || {}, k)) return; const v = splObj(o[k]) && Object.keys(o[k]).length ? JSON.parse(JSON.stringify(o[k])) : null; if (JSON.stringify(v) === JSON.stringify(was[k] || null)) return; if (v) nw[k] = v; else delete nw[k]; if (k !== 'lock' && k !== 'loss') real = true; });
    if (JSON.stringify(nw) !== JSON.stringify(was)) { S.meta[c.name] = { ...pmeta(c.name), odn: nw }; LOG.info('project.odn', { k: 'splice' }); if (real) changedAfterApproval(c.name, 'splice'); netAfter(); if (await odnSync('splice')) c.wrote = true; if (real) c.wrote = true; }
    return { ok: true, msg: '', project: spliceData(c.name), odn: pmeta(c.name).odn || {} };
  }
  /** (beta 7.83) A record with the ID of one of its boxes as the splicing page has it (typed; '': the app's own again), or null: as it is. */
  function odnIdSet(p, slot, name) { if (name == null) return null; const [fld, mk] = ODN_ID[slot], b = { ...(p.boq || {}) }, cur = String(p[fld] || ''), was = cur && cur === b[mk] ? '' : cur, v = String(name).trim().toUpperCase().slice(0, 60); if (v === was) return null; delete b[mk]; return { ...p, [fld]: v, boq: b }; }
  /** (beta 7.83) A NAP's boundary for the splicing page: { has, can, say }; and to it: its details over the page, or its shape on the map (‹ Back to splicing comes back). */
  function odnNapArea(key) { const n = (splNow || {}).name, a = n ? arList(n).find((x) => x.k === 'nap' && x.nap === key) : null, d = (a && a.d) || {}; return { has: !!a, can: n === S.project && abOn(), say: a ? [arM2(ODN.areaM2(a.pts)), d.homes ? `${d.homes} homes` : '', d.brgy || ''].filter(Boolean).join(' \u00b7 ') : '' }; }
  async function odnNapAreaGo(key, w, place) { const c = splNow; if (!c || c.name !== S.project) return; const a = arList().find((x) => x.k === 'nap' && x.nap === key); if (w === 'details' && a) { arBoxOpen(a.id, 'map'); return; } const id = key.replace(/:\d$/, ''); if (!(await spliceShowOnMap(id, place))) return; await arForNap(key, 'map'); splBackSync(); }
  /** (beta 7.76, the owner: "allow the ODF and closures sizes, names/id, existing or new be edited") An ODF or the closure of a place, as an ODN's splicing page has it now, written on its record as the survey form writes it.
      k: 'odf' | 'clo'; o: { size: 144 | '24C', name, ex }, or null (a closure the page had added and took back). { ok, msg }. */
  async function odnSetPart(k, id, o) {
    const no = splWriteNo(); if (no) return { ok: false, msg: no }; const c = splNow, odf = k === 'odf';
    if (k === 'nap') { // (beta 7.77) a NAP box's splitters: 16 ports active, or 8 (one 1:8, the other 8 ports for a future upgrade): its type, on its own record
      const m = /^(.+):([012])$/.exec(id), p = m && points.find((x) => String(x.id) === m[1] && x.project === c.name), f = m && m[2] === '2' ? 'nap2Type' : 'napType', n = o && +o.ports === 8 ? 8 : 16; if (!p) return { ok: false, msg: 'This NAP is not in the project any more' };
      const lk = tmHooks.locked ? tmHooks.locked(p.id, 'edit') : ''; if (lk) return { ok: false, msg: String(lk) }; const nw = odnIdSet(p, +m[2], o && o.name), same = ODN.ports((p.boq || {})[f] || (f === 'nap2Type' ? 'NAP 1x16' : 'NAP 1x8')) === n; if (same && !nw) return { ok: true, msg: '' };
      const p1 = nw || p, err = await splWriteRec(p, { ...p1, boq: { ...(p1.boq || {}), ...(same ? {} : { [f]: `NAP 1x${n}` }) }, updated: new Date().toISOString(), updatedBy: byLine() }, 'part'); if (err) return { ok: false, msg: err }; LOG.info('odn.part', { k, n, id: !!nw }); if (nw) await odnSync('splice'); return { ok: true, msg: '' }; }
    if (k === 'lcp') { const m = /^(.+):([012])$/.exec(id), p = m && points.find((x) => String(x.id) === m[1] && x.project === c.name); if (!p) return { ok: false, msg: 'This LCP is not in the project any more' }; const lk = tmHooks.locked ? tmHooks.locked(p.id, 'edit') : ''; if (lk) return { ok: false, msg: String(lk) }; const nw = odnIdSet(p, +m[2], o && o.name); if (!nw) return { ok: true, msg: '' }; const err = await splWriteRec(p, { ...nw, updated: new Date().toISOString(), updatedBy: byLine() }, 'part'); if (err) return { ok: false, msg: err }; await odnSync('splice'); return { ok: true, msg: '' }; }
    if (/^cefodf-/.test(id)) { const r = o ? await splCefSetOdf(id, { size: Math.round(+o.size) || 0, fdu: o.name }) : null; return r || { ok: true, msg: '' }; } if (/^cefclo-/.test(id)) return o ? spliceSetEnc(id, { name: o.name }) : { ok: true, msg: '' };
    const p = points.find((x) => String(x.id) === id && x.project === c.name), el = p ? elemOf(p) : ''; if (!p || (odf ? el !== 'ODF' : el !== 'Pole' && !UG_BOXES.has(el))) return { ok: false, msg: `That ${odf ? 'ODF' : 'closure’s'} record is not in the project any more` };
    const lk = tmHooks.locked ? tmHooks.locked(p.id, 'edit') : ''; if (lk) return { ok: false, msg: String(lk) }; const b = { ...(p.boq || {}) }, rec = { ...p, boq: b }, nm = String((o && o.name) || '').trim().toUpperCase().slice(0, 40), ex = !!(o && o.ex);
    if (odf) { const n = Math.round(+o.size) || 0; if (n && !BOQ_OPT.odf.includes(`${n}F`)) return { ok: false, msg: `An ODF comes in ${BOQ_OPT.odf.join(', ')}` }; const dn = splCefDownOdf(c.name, p); if (dn) return { ok: false, msg: dn }; if (n) b.odf = `${n}F`; else delete b.odf; if (nm) rec.poleId = nm; if (ex !== (p.status === 'Existing')) rec.status = ex ? 'Existing' : svPurpose(c.name) === 'As-built' ? 'New' : 'Proposed'; }
    else if (!hasClo(p) && ODN.dnSlot(p)) { const two = ODN.dnSlot(p) === 2, K = two ? ['nap2', 'nap2Id', 'nap2Type', 'nap2Sz', 'nap2St'] : ['nap', 'napId', 'napType', 'napSz', 'napSt']; if (!o) { rec[K[0]] = false; rec[K[1]] = ''; K.slice(2).forEach((f) => delete b[f]); } else { rec[K[1]] = nm; if (o.size) b[K[3]] = o.size; b[K[4]] = ex ? 'Existing' : 'New'; } } /* (beta 7.84) */
    else if (!o) { rec.closure = false; rec.closureId = ''; ['clo', 'cloSt', 'cloAuto', 'cloCef', 'cloDn'].forEach((f) => delete b[f]); }
    else { rec.closure = true; rec.closureId = nm; if (o.size) { if (b.clo !== o.size) { delete b.cloAuto; delete b.cloCef; } b.clo = o.size; } else delete b.clo; b.cloSt = ex ? 'Existing' : 'New'; }
    let dnNew = false; if (!odf && o && el === 'Pole' && !hasClo(p) && rec.closure && c.name === S.project && dnAt(p.id)) { dnTurn(rec); const s2 = ODN.dnSlot(rec), f = s2 === 2 ? 'nap2Id' : s2 ? 'napId' : 'closureId'; if (!rec[f]) rec[f] = dnNext(p.id, c.name); dnNew = true; } // ((beta 7.84) a splice place put where only 12C cables pass: a Dummy NAP with its ID, as everywhere)
    if (JSON.stringify(rec) === JSON.stringify(p)) return { ok: true, msg: '' };
    const err = await splWriteRec(p, { ...rec, updated: new Date().toISOString(), updatedBy: byLine() }, 'part'); if (err) return { ok: false, msg: err }; LOG.info('odn.part', { k, off: !o }); if (dnNew) { await odnSync('splice'); return { ok: true, msg: '', project: spliceData(c.name) }; } if (!odf && o && p.cefClo && rec.closureId !== p.closureId) cefCloName(c.name, p.cefClo, rec.closureId); return { ok: true, msg: '' };
  }
  /** (beta 7.74, the owner's photos 8 and 9) A NAP's loss figures and power meter readings (vendor/odn/loss.js says what they are), kept on its own record: opm[its box's slot].
      key: the box's key, 'record:slot'. They change nothing drawn: no approval is cancelled. { ok, msg }. */
  async function odnSetOpm(key, o) {
    const no = splWriteNo(); if (no) return { ok: false, msg: no }; const c = splNow, m = /^(.+):([012])$/.exec(key), i = m ? points.findIndex((p) => p.id === m[1] && p.project === c.name) : -1; if (i < 0) return { ok: false, msg: 'This NAP is not in the project any more' };
    const p = points[i], all = { ...(p.opm || {}) }; if (o && Object.keys(o).length) all[m[2]] = o; else delete all[m[2]]; if (JSON.stringify(all) === JSON.stringify(p.opm || {})) return { ok: true, msg: '' };
    const rec = { ...p, updated: new Date().toISOString() }; if (Object.keys(all).length) rec.opm = all; else delete rec.opm;
    try { await dbPut('points', rec); } catch (e) { LOG.warn('odn.opm', errInfo(e)); return { ok: false, msg: 'Could not save: try again' }; } const j = points.findIndex((x) => x.id === rec.id); if (j >= 0) points[j] = rec; LOG.info('odn.opm', { ports: Object.keys((o && o.t) || {}).length });
    const read = (h) => JSON.stringify(h ? [h.ref, h.t, h.km, h.sp, h.un || null, h.u || null] : [null, null, null, null, null, null]); const ph0 = ((p.opm || {})[m[2]] || {}).ph || {}, ph1 = (all[m[2]] || {}).ph || {}, seen = Object.keys(ph0).some((k) => ph0[k] && ph0[k] !== ph1[k]); if (seen || read(all[m[2]]) !== read((p.opm || {})[m[2]])) changedAfterApproval(c.name, 'record'); // ((beta 7.76) what was approved was the readings as they were; ((beta 7.79, the owner's gap 31) and the photos: one changed or removed; one added to a port that had none is not
    return { ok: true, msg: '', appr: odnAppr(c.name) };
  }
  /** (beta 7.76, the owner's photo 2: "tested and witness by and date must be automatically captured from whose app is editing it and who is approving it") The task's on-site approval as the test forms print
      it: { n, d } (its approver, the day on this device), or null. */
  function odnAppr(name) { const a = pmeta(name).approval; if (!a || !a.n) return null; const t = new Date(a.at); return { n: a.n, d: isNaN(t) ? '' : dayStr(t) }; }
  const dayStr = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  /** How a test is approved on this device: 'self' (its user is an approver of this task on the company list), 'scan' (the approver's QR code), 'own' (no company list: the user, as its witness). */
  const odnApprBy = (name) => (!(S.team && S.team.key) ? 'own' : canShowAppr() && mayApprove(S.user.email, taskJob(name)) ? 'self' : 'scan');
  /** The witness of a power meter test: the approver's name and today, from their own app or their approval QR code (Settings → On-site approval QR: signed, checked and 10 minutes old at most, as for a task).
      what: the NAPs in words; mine: this user typed its readings. { n, d }, or null (not approved). */
  async function odnWitness(what, mine, tell) { // (tell: beta 7.80, what the approver is told first: readings not as on their photo, and with no photo; '' : nothing)
    const c = splNow; if (!c) return null; const no = splWriteNo(); if (no) { toast(no, 4000); return null; } const how = odnApprBy(c.name), d = dayStr(new Date());
    if (how !== 'scan') {
      const n = String((S.user && S.user.name) || '').trim(); if (!n) { toast('Enter your name in Your details first', 4000); return null; }
      if (how === 'self' && !S.user.idno) { toast('Enter your company ID no. in Your details first: an approval needs it', 5000); return null; }
      if (!(await ask('Approve the test?', `${what}\n${tell ? `\n${tell}\n\n` : ''}${mine ? 'You typed its readings yourself. ' : ''}Your name and today go on its form as Witnessed by: ${n}.`, [{ label: 'Cancel', value: false }, { label: 'Approve', value: true, primary: true }]))) return null; LOG.info('odn.witness', { how }); return { n, d };
    }
    if (!cryptoOk()) return null; if (tell && !(await ask('Scan the approver\u2019s QR?', `${what}\n\n${tell}\n\nShow this to the approver.`, [{ label: 'Cancel', value: false }, { label: 'Scan the QR', value: true, primary: true }]))) return null; const t = await scanQr('Point the camera at the approval QR code on the approver\u2019s phone (Settings \u2192 On-site approval QR)'); if (!t) return null;
    const a = await readApproval(t, c.name); LOG.info('odn.witness', { how }); return { n: a.n, d };
  }
  /** Its Excel file: the page's sheets (GeOdnLoss.sheets) by the app's own writer, with the project's logo, saved or shared. */
  /** A test's photo for the Excel form: 900 px at most, a sheet of sixteen stays small enough to send. {}: not on this device. */
  async function opmPic(pid) {
    const ph = await dbGet('photos', pid).catch(() => null), b = ph && (ph.clean || ph.thumb); if (!b) return {}; const im = await loadImage(b, 900), { w, h } = dims(im), k = Math.min(1, 900 / Math.max(w, h)), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k)); const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, cv.width, cv.height); if (im.close) im.close();
    const j = await new Promise((res) => cv.toBlob(res, 'image/jpeg', 0.8)), o = { px: cv.width, py: cv.height, ext: 'jpeg' }; cv.width = cv.height = 0; return j ? { ...o, bytes: new Uint8Array(await j.arrayBuffer()) } : {};
  }
  async function odnXlsx(name, sheets) {
    const c = splNow; if (!c || !sheets.length) return { ok: false, msg: 'Nothing to write' }; const lg = await splLogo(c.name).catch(() => null), logo = lg && lg.px > 0 && lg.py > 0 ? { bytes: b64ToBytes(lg.data), ext: lg.type === 'image/png' ? 'png' : 'jpeg', px: lg.px, py: lg.py } : null;
    const PH = sheets.flatMap((s) => s.pics || []); try { for (let i = 0; i < PH.length; i++) { busy(`Photos ${i + 1} / ${PH.length}`, i / PH.length); Object.assign(PH[i], await opmPic(PH[i].pid).catch((e) => { LOG.warn('odn.opm.pic', errInfo(e)); return {}; })); } } finally { if (PH.length) busy(false); }
    const PW = window.PoleReports, parts = PW.buildXlsxParts(PW.wordStyles(sheets, logo)), b = new Uint8Array(await new Blob(parts).arrayBuffer()); await spliceDeliver(name, b, 'xlsx'); return { ok: true, msg: '', bytes: b.length };
  }
  /** Each NAP's budget on the As-Plan an As-Built was made from: what came with it (meta.fromPlan.loss), else worked out from that As-Plan when it is on this device. {}: none. */
  function odnLossPlan(name) {
    const fp = pmeta(name).fromPlan; if (!isOdn(name) || !fp || !fp.name) return {}; if (fp.loss) return fp.loss; const from = asbFrom(name); if (!asbHere(name, from) || !isOdn(from)) return {};
    try { return odnLossOf(from, new Map(points.filter((p) => p.project === name && p.fromPlan).map((p) => [String(p.fromPlan), String(p.id)]))); } catch (e) { LOG.warn('odn.loss.plan', errInfo(e)); return {}; }
  }
  /** The budgets of an ODN project's NAPs, by their boxes' keys on the records of map (its ids → the other project's). */
  function odnLossOf(from, map) {
    const L = window.GeOdnLoss, X = window.GeOdnSpl, m = pmeta(from); if (!L || !X) return {}; const own = {}; points.forEach((p) => { if (p.project === from && p.opm) Object.keys(p.opm).forEach((s) => { own[`${p.id}:${s}`] = p.opm[s]; }); });
    const B = asPlanIn(from, () => X.plan(spliceData(from), m, JSON.parse(JSON.stringify((spliceOf2(from) || {}).A || {})))), K = L.keep(B, (m.odn || {}).loss, own), R = {}; Object.keys(K).forEach((k) => { const a = k.split(':'), id = map.get(a[0]); if (id) R[`${id}:${a[1]}`] = K[k]; }); return R;
  }
  /** The page closed (Done, or the phone's Back): its last change is saved, the frame is emptied, the Drawing drawn anew when a record changed. */
  function spliceClosed() {
    const f = $('spliceFrame'), c = splNow;
    try { if (f.contentWindow && f.contentWindow.AskPage && f.contentWindow.AskPage.flush) f.contentWindow.AskPage.flush(); } catch (e) { /* closed already */ }
    splNow = null;
    if (c) { const now = new Set(splPids(c.name)), gone = [...c.had, ...c.taken].filter((x) => !now.has(x)); if (gone.length) splSweep(gone, '').catch(() => {}); if (c.opmPh.length) deletePhotosIfUnused(c.opmPh, new Set()).catch(() => {}); } // ((stage 28) photos deleted there; ((beta 7.78) and of the power meter tests: kept until here for the page's Undo)
    // a new, empty frame in its place (not the old one sent to about:blank): a frame navigated after the screen's history entry was made
    // is sent back by the phone's Back, so the next time a panel closed by Back (or a question answered by it) would empty the page
    { const nf = document.createElement('iframe'); nf.id = 'spliceFrame'; nf.title = f.title || 'Splicing details'; try { f.contentWindow.location.replace('about:blank'); } catch (e) { /* closed already */ } f.replaceWith(nf); }
    renderPoles(); if (!$('projects').hidden) renderProjects();
    if (c && c.wrote && stack.includes('drawing') && drw && drw.project === S.project) openDrawing(true, drw.view ? { ...drw.view } : null); // the records changed: drawn anew, where it was
    else { if (cefHooks.drawSync) cefHooks.drawSync(); splDrawSync(); }
    planClosed(c);
  }
  /** Show on the map (a map pin on the page's cards and warnings): the page closes (its answers saved) and the map shows that record,
      centred and ringed as a pick in Records is, so the user can fix it there (add the site, move the pin). false: no such record or position. */
  async function spliceShowOnMap(id, place) {
    const c = splNow; if (!c || c.name !== S.project) return false;
    const p = points.find((x) => String(x.id) === id && x.project === c.name);
    if (!p || !Number.isFinite(+p.lat) || !Number.isFinite(+p.lon)) return false;
    LOG.info('splice.map', { el: elemOf(p) });
    if (SP.on) splBack = null; else splBack = { name: c.name, place: splPlace(place), from: planRun(c), lit: c.light || null, id: String(id || '') }; c.go = true; // (stage 29, item 71) where the page was, for ‹ Back to splicing ((beta 7.69) and what its own back goes to, when that is a CEF plan)
    await closeAll(); hlId = p.id; hlFrom = 'splice'; hlQ = ''; hlSpl = c.name; hlDraw();
    map.setView([+p.lat, +p.lon], Math.max(map.getZoom(), 19)); mapPulse(+p.lat, +p.lon); // ((stage 40, item 156) it pulses)
    return true;
  }
  /* (stage 40, item 156) the map's pulse on what Show on the map found: three red rings grow out of it, one after the other, for about 3 s (CSS; reduced
     motion: one ring, still), then gone (the found record's own ring stays) */
  let mapPulseM = null;
  function mapPulse(lat, lon) {
    if (!document.getElementById('gesaaPulseCss')) { const st = document.createElement('style'); st.id = 'gesaaPulseCss'; st.textContent = '.gesaa-pulse{pointer-events:none}.gesaa-pulse i{position:absolute;left:50%;top:50%;width:20px;height:20px;margin:-10px 0 0 -10px;border:4px solid rgba(240,62,62,.95);border-radius:50%;opacity:0;animation:gpulse 1.1s ease-out 3}.gesaa-pulse i:nth-child(2){animation-delay:.5s}.gesaa-pulse i:nth-child(3){animation-delay:1s}@keyframes gpulse{0%{transform:scale(.6);opacity:1}100%{transform:scale(5.5);opacity:0;border-width:1px}}@media (prefers-reduced-motion:reduce){.gesaa-pulse i{animation:none;opacity:1;transform:scale(2.2)}.gesaa-pulse i+i{display:none}}'; document.head.appendChild(st); }
    if (mapPulseM) { map.removeLayer(mapPulseM); mapPulseM = null; }
    const m = L.marker([lat, lon], { keyboard: false, interactive: false, zIndexOffset: 2000, icon: L.divIcon({ className: 'gesaa-pulse', html: '<i></i><i></i><i></i>', iconSize: [0, 0] }) }).addTo(map); mapPulseM = m;
    setTimeout(() => { if (mapPulseM === m) { map.removeLayer(m); mapPulseM = null; } }, 3400);
  }
  /* (stage 29, item 71, the owner: "If show on map clicked, add go back to splicing and it should go back to where it is in splicing. Add show
     on drawing") where the page was when it showed a record on the map or the Drawing (its view, zoom and pan, panel, selection, View / Edit),
     given back to it by "‹ Back to splicing" (on the map: the found record's chip; on the Drawing: a button over it) */
  /** (beta 7.73) A NAP's, an LCP's or a closure's own record from the splicing: its pin ringed on the map, then the record; closed, the map has ‹ Back to splicing. */
  async function spliceOpenRec(id, place) { if (!await spliceShowOnMap(id, place)) return false; if (points.some((p) => String(p.id) === id)) await openEditorFor(id); return true; }
  let splBack = null;
  const splPlace = (o) => { try { const t = JSON.stringify(o); return o && typeof o === 'object' && t.length < 200000 ? JSON.parse(t) : null; } catch (e) { return null; } };
  function splBackGo() { const b = splBack; if (!b) return; splBack = null; splBackSync(); guard(() => spliceOpen(b.name, { back: b.place, from: b.from }), 'Splicing details not opened'); }
  function splBackSync() {
    const w = $('drawWrap'); if (!w) return; let b = $('drawSplBack');
    const on = !!splBack && !!drw && drw.project === splBack.name && stack[stack.length - 1] === 'drawing';
    lkSoon(); // ((beta 7.77) the highlight's bar stands under it)
    if (!on) { if (b) b.hidden = true; return; }
    if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'drawSplBack'; b.className = 'btn small primary'; b.textContent = '‹ Back to splicing'; b.title = 'Back to the splicing details, where you were';
      b.style.cssText = 'position:absolute;top:12px;left:50%;transform:translateX(-50%);z-index:6;box-shadow:0 2px 10px rgba(0,0,0,.25)'; b.addEventListener('click', splBackGo); w.appendChild(b); }
    b.hidden = false;
  }
  /** (beta 7.82) The Drawing opened at a record (from the map's menu of a closure), centred and picked. */
  /** Side by side: the Drawing in front, as it is or opened (false: one view). */
  const splitDraw = async () => { if (!SP.on) return false; await splitTop(); if (!SP.on) return false; if (SP.panes.includes('drawing') && drw && drw.project === S.project) splitFront('drawing'); else openDrawing(); return true; };
  splHooks.toDraw = async (id) => {
    if (!(await splitDraw())) { await closeAll(); openDrawing(); } await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const it = drw && drw.items.find((x) => String(x.p.id) === String(id)); if (!it) return false; const cv = $('drawCanvas'); drw.view = { ...drw.view, sc: Math.max(drw.view.sc || 0, cv.width / 90) }; drw.found = String(it.p.id); drw.pulse = { id: String(it.p.id), t0: performance.now(), tm: 0 }; drawCefShow(it.p.id); return true;
  };
  /** Show on the Drawing: the page closes (its work saved), the Drawing opens on that record, centred and picked, with ‹ Back to splicing. */
  async function spliceShowOnDrawing(id, place) {
    const c = splNow; if (!c || c.name !== S.project) return false;
    const p = points.find((x) => String(x.id) === id && x.project === c.name); if (!p) return false;
    LOG.info('splice.drawing', { el: elemOf(p) });
    if (SP.on) splBack = null; else splBack = { name: c.name, place: splPlace(place), from: planRun(c), lit: c.light || null, id: String(id || '') }; c.go = true;
    if (!(await splitDraw())) { await closeAll(); openDrawing(); }
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const it = drw && drw.items.find((x) => String(x.p.id) === id); if (!it) { splBackSync(); return false; }
    const cv = $('drawCanvas'); drw.view = { ...drw.view, sc: Math.max(drw.view.sc || 0, cv.width / 90) };
    drw.found = String(it.p.id); drw.pulse = { id: String(it.p.id), t0: performance.now(), tm: 0 }; drawCefShow(it.p.id); splBackSync(); // ((stage 40, item 156) it pulses)
    return true;
  }
  function splBackOn() { const top = stack[stack.length - 1]; return !!splBack && splBack.name === S.project && (top === 'drawing' || (!stack.length && hlFrom === 'splice')); } // the page shown was asked for by the splicing page: Esc goes back
  /* (stage 30, item 80, the owner: "add pressing esc on keyboard goes back to splicing") Esc on the Drawing or the map after Show: back */
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !splBack || splBack.name !== S.project || e.defaultPrevented || /^(INPUT|SELECT|TEXTAREA)$/.test((e.target && e.target.tagName) || '') || !$('askBox').hidden) return;
    const top = stack[stack.length - 1], onMap = !stack.length && hlFrom === 'splice';
    if (top !== 'drawing' && !onMap) return;
    e.preventDefault(); e.stopPropagation(); splBackGo();
  }, true);
  /* (stage 40, item 153, the owner: "to reduce confusion, just use the model block in the drawing same for the splicing single line diagram") each kind
     of NAP box of this project as the plan draws it (item 157): GeDxfTpl.napShape, the plan's own NAP box from the company template (its block, its
     lines at Plan style's "NAP boxes: lines", its texts along its long side or level as "NAP box labels" says), in the block's own way, centred, block
     units: { '<NAP type>|new' | '<NAP type>|ex': { w, h, lw (mm on the sheet), block, prims: [{ k: 'pl', pts, close } | { k: 'fl', pts } | { k: 'tx', p,
     s, h, rot, ha, va }] } }. A kind the template has no block for (or no template, the simple DXF): not given, and the splicing draws its own. */
  let splSymC = null, splSymK = null; // (the last read: { name, syms }; the shapes made from one template at one Plan style: { txt, lw, ta, by })
  async function splSymRead(name) { let syms = {}; try { syms = await spliceNapSyms(); } catch (e) { LOG.warn('splice.napsym', errInfo(e)); } splSymC = { name, syms }; return syms; }
  async function spliceNapSyms() {
    const out = {}; if (dxfMode() !== 'tpl') return out;
    const txt = await seedText(S.project).catch(() => null); if (typeof txt !== 'string' || !txt) return out;
    if (!window.GeDxfTpl) await loadScript('dxftpl.js'); if (!window.GeDxfTpl || typeof GeDxfTpl.napShape !== 'function') return out; // (loaded when first needed, as the plan does)
    const st = plStyle().nap || {}, lw = st.lw === 'thin' ? 'thin' : +st.lw || 50, ta = st.ta === 'level' ? 'level' : 'along';
    if (!splSymK || splSymK.txt !== txt || splSymK.lw !== lw || splSymK.ta !== ta) splSymK = { txt, lw, ta, by: new Map() };
    const want = new Set(), key = (t, ex) => `${t || 'NAP 1x8'}|${ex ? 'ex' : 'new'}`;
    projPoints().forEach((p) => { const b = p.boq || {};
      if (elemOf(p) === 'NAP') want.add(key(b.napType, p.status === 'Existing'));
      if (p.nap || p.napId) want.add(key(b.napType, b.napSt === 'Existing'));
      if (p.nap2 || p.nap2Id) want.add(key(b.nap2Type, b.nap2St === 'Existing')); });
    const r3 = (v) => Math.round(v * 1000) / 1000;
    for (const k of want) {
      if (!splSymK.by.has(k)) { const [type, ex] = k.split('|'); let s = null;
        try { s = GeDxfTpl.napShape(txt, type, ex === 'ex', { lw }); } catch (e) { LOG.warn('splice.napshape', { type, ...errInfo(e) }); }
        let sym = null;
        if (s && s.w > 0 && s.h > 0) {
          const prims = [];
          (s.lines || []).forEach((l) => { if (l && Array.isArray(l.pts) && l.pts.length > 1) prims.push(l.fill ? { k: 'fl', pts: l.pts } : { k: 'pl', pts: l.pts, close: !!l.closed }); });
          (s.texts || []).forEach((t) => { if (t && String(t.s || '').trim()) prims.push({ k: 'tx', p: [r3(+t.x || 0), r3(+t.y || 0)], s: String(t.s), h: r3(+t.h || 1), rot: ta === 'level' ? 0 : +t.a || 0, ha: +t.ha || 0, va: +t.va || 0 }); });
          if (prims.some((o) => o.k !== 'tx')) sym = { w: s.w, h: s.h, lw: s.lw == null ? 0.25 : r3(s.lw / 100), block: s.block, prims }; // (Thin: the template's own lines, drawn at 0.25 mm)
        }
        splSymK.by.set(k, sym); }
      const sym = splSymK.by.get(k); if (sym) out[k] = sym;
    }
    return out;
  }
  window.__spliceHost = { net: () => (splNow ? netOf(splNow.name) : 'access') /* ((beta 7.72) the cable ID's letter */, init: () => spliceInit(), data: async () => { if (splNow) await splSymRead(splNow.name); return splNow ? spliceData(splNow.name) : null; }, save: (o) => spliceSave(o), odnSave: (o) => odnSplSave(o && typeof o === 'object' ? o : {}), // (beta 7.72, ODN session 7)
    lit: () => (splNow && lk && lk.project === splNow.name ? JSON.parse(JSON.stringify(lk.q)) : null), // (beta 7.83) what is lit on the Map or the Drawing as the page opens
    light: (q) => { if (!splNow || splNow.name !== S.project || isAcc(splNow.name)) return; if (q) splNow.light = JSON.parse(JSON.stringify(q)); else splNow.light = null; lkSet(splNow.light, true, 'spl').catch((e) => LOG.warn('odn.link', errInfo(e))); }, // (beta 7.77) the link highlighted on the splicing page: on the Map and the Drawing too
    napArea: (key) => odnNapArea(String(key || '')), napAreaGo: (key, w, place) => guard(() => odnNapAreaGo(String(key || ''), w, place), 'Not opened'), // (beta 7.83)
    setPart: (k, id, o) => odnSetPart(String(k || ''), String(id || ''), o && typeof o === 'object' ? { ...o } : null), // ((beta 7.76) an ODF's or a closure's size, ID, new or existing, from an ODN's splicing
    oltFix: () => oltFix((splNow || {}).name || S.project).catch((e) => { LOG.warn('olt.fix', errInfo(e)); return { ok: false }; }), // ((beta 7.78) the OLT in Project details and on its pin made the same
    witness: (what, mine, tell) => odnWitness(String(what || ''), !!mine, String(tell || '').slice(0, 1200)).catch((e) => { toast((e && e.message) || 'Not approved', 7000); return null; }), setOpm: (k, o) => odnSetOpm(String(k || ''), o && typeof o === 'object' ? JSON.parse(JSON.stringify(o)) : null), sheets: (n, L) => odnXlsx(String(n || ''), JSON.parse(JSON.stringify(L || []))), // ((beta 7.74, the owner's photos 8 and 9) a NAP's loss figures and test readings; its test form in Excel
    setOdfSize: (id, n) => spliceSetOdf(String(id), Math.round(+n) || 0), setRun: (fid, o) => spliceSetRun(String(fid), o && typeof o === 'object' ? { ...o } : {}),
    setEnclosure: (id, ch) => spliceSetEnc(String(id), ch && typeof ch === 'object' ? JSON.parse(JSON.stringify(ch)) : {}), setFdu: (id, name) => spliceSetFdu(String(id), name), // (stage 26)
    planEdit: (id, v) => splicePlanEdit(String(id || ''), v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : {}), // (stage 38, items 146 and 147)
    cefSwapOk: () => { const n = splNow && splNow.name; if (!n || !pmeta(n).cefSwap) return false; const { cefSwap, ...m } = pmeta(n); S.meta[n] = m; persist(); LOG.info('cef.swap.ok', { n: (cefSwap.sites || []).length }); return true; }, // ((beta 7.61, G) the sites checked after CEF plans were taken alone
    cloNeed: () => (splNow && splNow.name === S.project ? cloForPage() : null), cloAdd: (id, v) => cloFromPage(v && typeof v === 'object' ? v : {}), // ((beta 7.59) Automatic closures: the button, Add them, its Undo and Redo
    deliver: (n, d, k) => spliceDeliver(n, d, k), close: () => { if (stack[stack.length - 1] === 'spliceSheet') { if (splNow) splNow.done = true; closeSheet(); } }, exporter: () => exporterInfo(),
    split: () => splitAsk('spliceSheet'), nav: (cb) => planNav(splNow, cb), goTab: (t, at) => guard(() => planGo(String(t || ''), at), 'Not opened'), toCef: (id, at) => guard(() => spliceToCef(String(id || ''), at), 'CEF plan not opened'), // (beta 7.69, navigation 3)
    showOnMap: (id, place) => spliceShowOnMap(String(id || ''), place), showOnDrawing: (id, place) => spliceShowOnDrawing(String(id || ''), place), openRec: (id, place) => spliceOpenRec(String(id || ''), place), addPhoto: (f) => splAddPhoto(f), addDoc: (f) => splAddDoc(f), openDoc: (id, n) => splOpenDoc(String(id || ''), n), opmPhoto: (f) => splAddPhoto(f, true), opmSrc: (id, big) => opmSrc(String(id || ''), !!big), opmRead: (id, nm) => opmRead(String(id || ''), nm), /* ((beta 7.78) a photo of the meter at a NAP's port */ photo: (id, big) => splPhotoSrc(String(id || ''), !!big) }; // (stage 28, item 68) photos on an element
  /* (stage 28, item 68) Photos on an element of the splicing (a closure, an ODF, a dummy NAP, a bypass, a cable): kept in the photo store
     as the Drawing's photo notes are (splp…); meta.splice2.A.photos holds only references: { 'pt:<id>' | 'cab:<fid>': [{ id, at, w, h }] }.
     They travel with the project's backup and its shares (with only the changes: when the splicing was saved since), and come back from them. */
  const splPhotoIds = (s) => { const o = [], P = s && s.A && splObj(s.A.photos); if (P) Object.values(P).forEach((L) => (Array.isArray(L) ? L : []).forEach((x) => { if (x && typeof x.id === 'string' && /^splp[A-Za-z0-9]{4,40}$/.test(x.id)) o.push(x.id); })); return o; };
  function splPids(name, since) { const s = spliceOf2(name); return s && (!since || String(s.at || '') > since) ? [...new Set(splPhotoIds(s))] : []; }
  async function splAddPhoto(file, opm) { // (opm: of a NAP's power meter test, kept on its record: opmPids)
    const c = splNow; if (!c || !file) return null; const lk = cefLockText(c.name); if (lk) throw new Error(String(lk));
    if (!/^image\//.test(file.type || '') && !/\.(jpe?g|png|webp|heic|heif)$/i.test(file.name || '')) throw new Error('that file is not a picture');
    busy('Keeping the photo…');
    try {
      const own = file instanceof Blob ? file : new Blob([await file.arrayBuffer()], { type: file.type || 'image/jpeg' }); // (a file picked inside the page's frame: the app takes its own copy)
      const im = await makeStoredImages(own), id = `${opm ? 'opmp' : 'splp'}${uid()}`; await dbPut('photos', { id, clean: im.clean, thumb: im.thumb });
      const d = await phDims(id); if (!d) { await dbDel('photos', id).catch(() => {}); throw new Error('the picture could not be read'); }
      (opm ? c.opmPh : c.taken).push(id); LOG.info(opm ? 'odn.opm.photo' : 'splice.photo', { kb: Math.round(im.clean.size / 1024), px: d.w, py: d.h }); return { id, w: d.w, h: d.h };
    } finally { busy(false); }
  }
  /** (beta 8.0, the owner, 31 Dec 2026: "Picture/PDF on a OTDR") An OTDR's result as a PDF, kept as the photos of the splicing are (its big one: the file as it came; its small one: a picture of a page), so it travels and is deleted with them. */
  const DOC_MAX = 20 * 1048576, pdfIs = async (b) => /^\s*%PDF-/.test(new TextDecoder('latin1').decode(await b.slice(0, 64).arrayBuffer()));
  async function splAddDoc(file) {
    const c = splNow; if (!c || !file) return null; const lk = cefLockText(c.name); if (lk) throw new Error(String(lk)); if (file.size > DOC_MAX) throw new Error('that PDF is over 20 MB');
    busy('Keeping the PDF…');
    try {
      const own = new Blob([await file.arrayBuffer()], { type: 'application/pdf' }); if (!(await pdfIs(own))) throw new Error('that file is not a PDF'); const cv = document.createElement('canvas'); cv.width = 240; cv.height = 300; const x = cv.getContext('2d');
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, 240, 300); x.fillStyle = '#ced4da'; for (let y = 50; y < 200; y += 24) x.fillRect(28, y, y % 72 === 50 ? 120 : 184, 8); x.fillStyle = '#c92a2a'; x.fillRect(0, 222, 240, 78); x.fillStyle = '#ffffff'; x.font = '700 48px sans-serif'; x.textAlign = 'center'; x.fillText('PDF', 120, 278);
      const thumb = await new Promise((r) => cv.toBlob(r, 'image/jpeg', 0.85)), id = `splpdf${uid()}`; await dbPut('photos', { id, clean: own, thumb }); c.taken.push(id); LOG.info('splice.pdf', { kb: Math.round(own.size / 1024) }); return { id, w: 240, h: 300, t: 'pdf' };
    } finally { busy(false); }
  }
  /** The PDF opened: in the browser's own reader; in the APK handed to the phone (its reader, or a file). */
  async function splOpenDoc(id, name) {
    const ph = /^splpdf[A-Za-z0-9]{4,40}$/.test(id) ? await dbGet('photos', id).catch(() => null) : null, b = ph && ph.clean; if (!(b instanceof Blob) || !(await pdfIs(b))) return { ok: false, msg: `This PDF is not on this ${DEV} (it did not come with the file)` };
    const pdf = new Blob([b], { type: 'application/pdf' }), fn = `${String(name || 'OTDR').replace(/\.pdf$/i, '').replace(/[^A-Za-z0-9._-]+/g, '_').slice(0, 80) || 'OTDR'}.pdf`; if (!NATIVE) { const u = URL.createObjectURL(pdf), w = window.open(u, '_blank'); setTimeout(() => URL.revokeObjectURL(u), 120000); if (w) { try { w.opener = null; } catch (e) { /* its own */ } return { ok: true }; } } await shareFile(pdf, fn, 'application/pdf'); return { ok: true };
  }
  /** A photo of the splicing as the page shows it (big: the photo as kept, else its small copy): a data URL ('' when it is not there). */
  async function splPhotoSrc(id, big, ok) {
    if (!ok && !/^splp[A-Za-z0-9]{4,40}$/.test(id)) return ''; const ph = await dbGet('photos', id).catch(() => null), b = ph && (big ? ph.clean || ph.thumb : ph.thumb || ph.clean);
    if (!(b instanceof Blob)) return ''; return new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result || '')); fr.onerror = () => res(''); fr.readAsDataURL(b); });
  }
  /** (beta 7.79, the owner's gap 30) A photo of a power meter test of the project open, by whatever id it has there (a copy kept on beta 7.78 lost the start of its ids), and no other: those it had when the page
      opened, those taken since, those on its records now. */
  async function opmSrc(id, big) { return opmMine(id) ? splPhotoSrc(id, big, true) : ''; }
  const opmMine = (id) => { const c = splNow; return !!(c && id && (c.opmPh.includes(id) || c.taken.includes(id) || splPids(c.name).includes(id) /* ((beta 7.86) a meter's photo at an ODF port of ACCESS and CORE) */ || points.some((p) => p.project === c.name && opmPids(p).includes(id)))); };
