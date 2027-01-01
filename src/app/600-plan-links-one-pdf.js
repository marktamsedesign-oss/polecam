  /** (beta 7.79, the owner: "add a opm photo or image reader for the result") The number on the meter in a photo of a power meter test: { v, u: 'dBm' | 'dB' | '' (not read), sure } or null. Read on the device,
      nothing is sent (modules/odn/meternet.js). It writes nothing. */
  async function opmRead(id, nm) {
    if (!opmMine(id)) return null; const ph = await dbGet('photos', id).catch(() => null), b = ph && (ph.clean || ph.thumb); return b instanceof Blob ? meterRead(b, nm) : null;
  }
  /* (beta 7.81, the owner: "reader accuracy is not so much, it is confuse and treat 1310, 1490 or 1550 as the reading ... it must be fast and accurate") The reader is a small network of this app's own, made for the screens of
     power meters (modules/odn/meternet.js; how it was made: tools/meter-reader): it finds the words of the screen, reads them, and tells the reading from the wavelength, the reference and the watts. It is loaded with the first
     photo read and works beside the page (a worker), so the page does not stand still. nm: the wavelength the loss budget is at. */
  let mtW = null, mtN = 0; const mtWait = new Map();
  function meterWorker() {
    if (mtW !== null) return mtW; try { mtW = new Worker('modules/odn/meternet.js'); mtW.onmessage = (e) => { const w = mtWait.get(e.data.n); if (w) { mtWait.delete(e.data.n); w[e.data.err ? 1 : 0](e.data.err ? new Error(e.data.err) : e.data.r); } }; mtW.onerror = (e) => { LOG.warn('opm.read.worker', { why: String((e && e.message) || 'not started').slice(0, 120) }); mtW = false; const L0 = [...mtWait.values()]; mtWait.clear(); L0.forEach((w) => w[1](new Error('worker'))); }; } catch (e) { mtW = false; } return mtW;
  }
  const meterHere = async (px, w, h, nm) => { if (!window.GeMeterNet) await loadScript('modules/odn/meternet.js'); await window.GeMeterNet.ready('modules/odn/'); return window.GeMeterNet.read(px, w, h, { nm }); };
  async function meterRead(b, nm) {
    const t0 = Date.now(), im = await loadImage(b, 1280), { w, h } = dims(im), k = Math.min(1, 1280 / Math.max(w, h)), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k)); const g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, cv.width, cv.height); if (im.close) im.close(); const px = g.getImageData(0, 0, cv.width, cv.height).data; let r = null;
    const W = meterWorker(); if (W) try { const c = px.slice(); r = await new Promise((ok, no) => { const n = ++mtN; mtWait.set(n, [ok, no]); W.postMessage({ n, px: c, w: cv.width, h: cv.height, nm: nm || 0 }, [c.buffer]); }); } catch (e) { if (mtW) throw e; r = await meterHere(px, cv.width, cv.height, nm); } else r = await meterHere(px, cv.width, cv.height, nm);
    LOG.info('opm.read', { ms: Date.now() - t0, ok: !!(r && r.v != null), sure: !!(r && r.sure), unit: r ? r.u : '', nm: r ? r.nm : 0, rows: r ? r.rows.length : 0 }); return r;
  }
  /** Photos of the photo store that no project's splicing uses any more (except: a project being deleted). */
  async function splSweep(pids, except) {
    const used = new Set(); allProjects().forEach((n) => { if (n !== except) splPids(n).forEach((x) => used.add(x)); });
    for (const pid of new Set(pids)) if (/^splp/.test(pid) && !used.has(pid)) await dbDel('photos', pid).catch(() => {});
  }
  /** The photos of a splicing from the file it came in (a backup, a share), when the file has them. */
  async function splPhotosIn(z, pre, s) {
    if (!z || !s) return; for (const pid of new Set(splPhotoIds(s))) {
      const clean = await z.get(`${pre}photos/${pid}.jpg`), thumb = await z.get(`${pre}thumbs/${pid}.jpg`);
      if (clean || thumb) await dbPut('photos', { id: pid, clean: clean && new Blob([clean], { type: 'image/jpeg' }), thumb: thumb && new Blob([thumb], { type: 'image/jpeg' }) });
    }
  }
  splHooks.pids = splPids; splHooks.drop = async (name) => { const p = splPids(name); if (p.length) await splSweep(p, name); };
  /** A project that came in a file or through the team mailbox: its splicing work came whole with its details ((beta 7.57, no merge) always: after
      Replace, Keep both or Open, nothing of it is put together with a copy on this phone (until 7.56: the one saved later, or part by part));
      its photos from the file, and the word for the toast. */
  async function spliceTake(z, pre, proj, fm, o) {
    const inc = spliceClean(fm && fm.splice), inc2 = spliceClean2(fm && fm.splice2); if ((!inc && !inc2) || !S.meta || !S.meta[proj]) return;
    await splPhotosIn(z, pre, inc2).catch((e) => LOG.warn('splice.photos.in', errInfo(e))); if ((inc2 && inc2.A.started) || (inc && inc.A.started)) o.splSaid = 'the splicing details';
  }
  /** 1 when this user saved the splicing answers after a time (the team mailbox: what changed since the last send). (stage 26: the v2 work too) */
  const spliceChanged = (name, since) => { const me = cefMe(), mine = (s) => !!s && String(s.at || '') > String(since || '') && (!s.o || s.o === me); return mine(spliceOf2(name)) || mine(spliceOf(name)) ? 1 : 0; };
  splHooks.open = (name, o) => guard(() => spliceOpen(name, o), 'Splicing details not opened');
  splHooks.closed = spliceClosed; splHooks.take = spliceTake; splHooks.changed = spliceChanged;
  splHooks.inFile = (fm) => { const a = spliceClean(fm && fm.splice), b = spliceClean2(fm && fm.splice2); return (a && a.A && a.A.started) || (b && b.A && b.A.started) ? 1 : 0; }; // ((beta 7.57, no merge) a file's project has splicing details started (said before it is opened))

  /* (beta 7.69, navigation 3) The owner: the Drawing, the CEF plan and the splicing details were three rooms with no doors between them, and their Done
     said "back to the Drawing" wherever they were opened from. The CEF plan's and the splicing's pages now have the Drawing's tabs (planNav: Plan, CEF
     plan, Splicing, each with its dot, the page's own marked) and a back button that says where it goes.
     Where a page was opened from: { k, label, run }: the screen under it (planFrom, by its sheet: closing the page shows it), or, given by who opens
     it (o.from), a page of its own that run() opens again once this one is closed (the item left there with it: the CEF plan's closure, the
     splicing's ODF). A new way in (the cable route's "‹ Route") gives its own { k, label, run }, or its sheet's name here.
     A tab: the page closes as its back button closes it (its work saved), then the other opens over the same screen, where it was left (planAt). */
  const PLAN_SHEETS = { drawing: 'Drawing', export: 'Export', projects: 'Projects', list: 'Records', editor: 'Record' };
  let planOwnBack = false, planBusy = false, planAt = null; // (planAt: { name, cef, spl }: where each page was left by a tab, until one of them is closed by its back)
  function planFrom(o) { if (o && o.from && o.from.run) return o.from; const t = stack[stack.length - 1]; return { k: t || 'map', label: t ? PLAN_SHEETS[t] || 'Back' : 'Map' }; }
  /** What the page's back goes to when that is a page of its own (null: the screen under it). */
  const planRun = (c) => (c && c.from && c.from.run ? c.from : null);
  /** The page on top closed, its history step done with, before another opens. */
  const planShut = async () => { await closeSheet(); await new Promise((r) => setTimeout(r, 0)); };
  /** A plan's page closed (cefClosed, spliceClosed): by its back button or the phone's Back, it goes back to the page it was opened from. */
  function planClosed(c) {
    if (!c || c.go) return; planAt = null; const f = planRun(c); if (!f || !(c.done || planOwnBack)) return;
    setTimeout(() => guard(f.run, 'Not opened'), 0);
  }
  /** What a plan's page shows in its header: { cur, from, tabs: [{ t, label, st, say }] or null (a CEF-Plan task: none) }. cb: again, once the splicing's state is worked out. */
  function planNav(c, cb) {
    if (!c) return null; if (typeof cb === 'function') planCb[c === cefNow ? 'cef' : 'splice'] = cb; const name = c.name, cur = c === cefNow ? 'cef' : 'splice', from = SP.on ? { k: 'split', label: 'Close' } : { k: c.from.k, label: c.from.label }, make = (P) => ({ cur, from, ...(planTabsOn(name) ? { split: SP.on ? 'on' : 'off' } : {}), tabs: planTabsOn(name) ? [{ t: 'plan', label: 'Plan', st: '', say: '' }, { t: 'cef', label: 'CEF plan', ...P.cef }, { t: 'splice', label: 'Splicing', ...P.spl }] : null });
    const P = planState(name); if (P.spl.wait && planTabsOn(name) && typeof cb === 'function') splReady(name).then((r) => { if (c === cefNow || c === splNow) cb(make({ ...planState(name), spl: splSay(r) })); }).catch((e) => LOG.warn('splice.state', errInfo(e)));
    return make(P);
  }
  /** The site whose CEF plan the CEF plan tab opens: the one it was left at, else the task's only site, else asked. '' : none (said). */
  async function planSite(name) {
    if (planAt && planAt.name === name && planAt.cefPin && points.some((p) => String(p.id) === planAt.cefPin && p.project === name)) return planAt.cefPin;
    const L = cefOnFor(name) ? points.filter((p) => p.project === name && elemOf(p) === 'Site') : [];
    if (!L.length) { toast('No CEF plan yet: a CEF plan is made on a site pin. Add the site to the plan first.', 5000); return ''; }
    if (L.length === 1) return String(L[0].id);
    const made = new Set(cefPlans(name).map((x) => String(x.pin)));
    return String((await ask('Which CEF plan?', 'One for each tower site of this task.', [...L.map((p) => ({ label: `${siteNameOf(name, p) || p.poleId || 'Tower site'} · ${made.has(String(p.id)) ? 'open' : 'not made yet'}`, value: String(p.id) })), { label: 'Cancel', value: '' }])) || '');
  }
  const splCan = (name) => { if (!permGate('plan', 'splice')) return false; if (splCables(name)) return true; toast('Draw the cables first (Route → Cables): the splicing details follow them', 5000); return false; };
  async function planGo(t, at) {
    const sh = stack[stack.length - 1], c = sh === 'cefSheet' ? cefNow : sh === 'spliceSheet' ? splNow : null; if (!c || planBusy || !planTabsOn(c.name) || (t === 'cef') === (c === cefNow) && t !== 'plan') return false;
    const name = c.name; planBusy = true;
    try {
      if (SP.on) { LOG.info('plan.tab', { tab: t, from: sh, split: 1 }); if (t === 'plan') { if (!splitFront('drawing')) openDrawing(); return true; } if (t === 'splice') return splCan(name) ? await spliceOpen(name) : false; if (cefNow) return splitFront('cefSheet'); const pin = await planSite(name); return pin ? await cefOpen(name, { pin }) : false; } // (beta 7.82) side by side: beside this one
      if (t === 'splice' && !splCan(name)) return false;
      let pin = ''; if (t === 'cef') { pin = await planSite(name); if (!pin || !permGate('cef', 'open') || (c !== splNow)) return false; }
      LOG.info('plan.tab', { tab: t, from: sh }); c.go = true; const A = planAt && planAt.name === name ? planAt : { name };
      if (c === cefNow) { A.cefPin = String(c.pin || ''); A.cef = splPlace(at); } else A.spl = splPlace(at);
      await planShut(); planAt = t === 'plan' ? null : A;
      if (t === 'cef') return await cefOpen(name, { pin, at: A.cefPin === pin ? A.cef : null });
      if (t === 'splice') return await spliceOpen(name, { back: A.spl || null });
      if (stack.includes('drawing')) { while (stack.length && stack[stack.length - 1] !== 'drawing' && !$(stack[stack.length - 1]).classList.contains('side')) await closeSheet(); return true; }
      if (stack.includes('export')) await closeAll(); // (Export is opened from the Drawing too: never twice)
      $('drawBtn').click(); return true;
    } finally { planBusy = false; }
  }
  /** The CEF plan's riser closure › Open in splicing: the splicing on that closure (o.pole: its riser pole on the plan, o.el: a closure drawn there); its back comes to the CEF plan, where it was (o.at). */
  async function cefToSplice(o) {
    const c = cefNow; if (!c || stack[stack.length - 1] !== 'cefSheet' || !planTabsOn(c.name) || !splCan(c.name)) return false;
    const { name, id, pin } = c, up = planRun(c), at = splPlace(o.at); LOG.info('plan.link', { to: 'splice' }); c.go = true; if (!SP.on) await planShut(); await splCefNeed(name);
    let focus = pin; try { const d = spliceData(name), q = (d.cef || []).find((x) => x.plan === id), of = (cid) => { const r = d.records.find((x) => x.id === cid); return (r && r.cef) || {}; };
      if (q) focus = q.clos.find((cid) => (o.el ? of(cid).el === String(o.el) : !!o.pole && of(cid).rp === String(o.pole))) || q.clos[0] || pin; } catch (e) { LOG.warn('plan.link', errInfo(e)); }
    const from = { k: 'cef', label: 'CEF plan', run: () => cefOpen(name, { id, pin, at, from: up }) };
    const ok = await spliceOpen(name, SP.on ? { focus } : { focus, from }); if (!ok && !SP.on) await from.run(); return ok;
  }
  /** The sites of the splicing whose CEF plan can be opened from there: { a site's or its ODF's id on the page: { pin, made } }. */
  function planPins(name) {
    const o = {}; if (!cefOnFor(name)) return o; const L = cefPlans(name), all = points.filter((p) => p.project === name), sites = all.filter((p) => elemOf(p) === 'Site' && p.siteKind !== 'OLT'), lock = !!cefLockText(name);
    const add = (id, s) => { const pl = L.find((x) => x.pin === s.id); if (pl || (!lock && s.status !== 'Existing')) o[String(id)] = { pin: String(s.id), made: !!pl }; if (pl) o[`cefodf-${String(pl.id).replace(/[^A-Za-z0-9_-]+/g, '').slice(0, 40)}`] = { pin: String(s.id), made: true }; };
    sites.forEach((s) => add(s.id, s));
    all.filter((p) => elemOf(p) === 'ODF').forEach((p) => { let b = null, bd = 45; sites.forEach((s) => { const d = haversine(p, s); if (d <= bd) { bd = d; b = s; } }); if (b) add(p.id, b); });
    return o;
  }
  /** A site's ODF in the splicing › Open its CEF plan: its back comes to the splicing, where it was (at). */
  async function spliceToCef(id, at) {
    const c = splNow; if (!c || stack[stack.length - 1] !== 'spliceSheet' || !permGate('cef', 'open')) return false;
    const name = c.name, P = planPins(name)[id]; if (!P) return false;
    const up = planRun(c), place = splPlace(at); LOG.info('plan.link', { to: 'cef' }); if (SP.on) return cefOpen(name, { pin: P.pin }); c.go = true; await planShut();
    const from = { k: 'splice', label: 'Splicing', run: () => spliceOpen(name, { back: place, focus: id, from: up }) };
    const ok = await cefOpen(name, { pin: P.pin, from }); if (!ok) await from.run(); return ok;
  }

  /* On the Drawing: the two plans made from it, side by side at the top of the round buttons, each with its name: CEF plan (As-Plan) and
     Splicing details (As-Plan and As-Built). A site, ODF, closure or dummy NAP tapped on the drawing offers Splicing details › in its line. */
  const splDrawOn = () => !!drw && !!drw.project && !isAcc(drw.project) && BOQ_PURPOSES.includes(svPurpose(drw.project));
  const splPin = (it) => { const p = it.p, b = p.boq || {}, el = it.el, dn = (t) => /dummy/i.test(t || ''); if (isOdn(p.project) && (el === 'NAP' || p.nap || p.napId || p.nap2 || p.nap2Id)) return true; // ((beta 7.76.1) an ODN project's splicing shows every NAP and LCP)
    return (el === 'Site' && p.siteKind !== 'OLT') || el === 'ODF' || el === 'Closure' || (el === 'NAP' && dn(b.napType)) || (['Pole', 'Handhole', 'Manhole', 'Service box'].includes(el) && !!(p.closure || p.closureId))
      || (el === 'Pole' && (((p.nap || p.napId) && dn(b.napType)) || ((p.nap2 || p.nap2Id) && dn(b.nap2Type)))); };
  splHooks.pin = splPin; splHooks.can = splDrawOn;
  function splDrawSync() {
    pfTabs(); const on = splDrawOn(), old = $('drawSplGo'); if (old) old.remove();
    if (on) splDots();
    drwCardSync();
  }
  /** The card of what the splicing details show (a site, an ODF, a closure, a dummy NAP, a pole with one; (beta 7.69) a cable): Splicing details ›. */
  let lkPicked = '';
  splHooks.cardRow = (c) => {
    { const it = c && !c.run ? c.it : null, p = it ? (it.on && it.el !== 'Site' ? it.on.p : it.p) : null, id0 = String(drwSels()[0] || (!drwEditing() && drw && drw.viewHit) || ''), z = /^(?:nap|idt):[^:]+(:2)?$/.exec(id0), key = z ? drwNapKey(p && p.id, z[1] ? 2 : 0) : /^clo/.test(id0) && p ? `clo:${p.id}` : '', q = p && drw && !isAcc(drw.project) ? (key ? lkOf(p, key) : /^num:/.test(id0) ? null : lkSelf(p)) : null, k = JSON.stringify(q); if (k !== lkPicked) { lkPicked = k; if (q) lkTap(q); } } // ((beta 7.83, photo 2) in View and in Edit; ended with its x: not lit again until something else is picked)
    const old = $('drawSplGo'); if (old) old.remove(); { const k = $('drawLkGo'); if (k) k.remove(); } if (!splDrawOn()) return; const it = c.it; if (c.run ? !(c.run.path.length > 1) : !splPin(it)) return;
    const b = document.createElement('button'); b.type = 'button'; b.id = 'drawSplGo'; b.className = 'btn small'; b.textContent = 'Splicing details ›'; b.dataset.s = 'Splicing';
    const focus = c.run ? `cab:${fidOf(c.run)}` : String(it.on && it.el !== 'Site' ? it.on.p.id : it.p.id); // (a closure or NAP pin: the pole it stands on)
    b.addEventListener('click', () => guard(() => spliceOpen(drw.project, { focus }), 'Splicing details not opened')); $('drawCardRow').appendChild(b);
    const q = !isAcc(drw.project) && !drwEditing() ? lkOfFocus(focus) : null, ol = $('drawLkGo'); if (ol) ol.remove(); if (q) { const x = lkItem(q), k = document.createElement('button'); k.type = 'button'; k.id = 'drawLkGo'; k.className = 'btn small'; k.textContent = x.a === 'lk' ? 'Highlight link' : 'Highlight off'; k.title = x.tip; k.addEventListener('click', () => guard(async () => { await x.go(); drwCardSync(); }, 'Not shown')); $('drawCardRow').appendChild(k); } // (beta 7.77; in View: Edit's card stays one row on a phone)
  };
  /** (beta 7.69, navigation 2) A record the splicing details show (splPin's rule), of an As-Plan or As-Built with cables: Splicing details › in its form opens them
      on it, and their back comes to the record again. */
  splHooks.pinRow = () => {
    const box = $('splPinBox'); if (!box) return; const p = ed && !ed.acc && ed.mode === 'edit' ? points.find((x) => x.id === ed.id) : null;
    box.hidden = !(p && !isAcc(p.project) && BOQ_PURPOSES.includes(svPurpose(p.project)) && splCables(p.project) && splPin({ p, el: elemOf(p) }));
  };
  /** The pole a closure's or NAP's pin stands on, as the Drawing has it (openDrawing0): the splicing names them by it. */
  const splPoleOf = (p) => { if (!['Closure', 'NAP'].includes(elemOf(p))) return String(p.id); const R = routeModel(), on = new Set(R.spans.flatMap((s) => [s.ia, s.ib])); let b = null, bd = 30;
    projPoints().forEach((q) => { if (elemOf(q) !== 'Pole' || !on.has(q.id)) return; const d = haversine(p, q); if (d < bd) { bd = d; b = q; } }); return String((b || p).id); };
  $('splPinBtn').addEventListener('click', () => guard(async () => {
    if (!ed || ed.mode !== 'edit') return; const id = ed.id, p = points.find((x) => x.id === id); if (!p) return;
    if (edDirty()) { toast('Save the changes of this record first, then open its splicing details', 5000); return; }
    const name = p.project; if (!splCan(name)) return; const keep = drwRec; LOG.info('plan.link', { to: 'splice', from: 'record' }); drwRec = null; ed.closeOK = true; await planShut();
    await spliceOpen(name, { focus: splPoleOf(p), from: { k: 'editor', label: 'Record', run: async () => { if (!points.some((x) => x.id === id)) return; drwRec = keep; await openEditorFor(id); if (!stack.includes('editor')) drwRec = null; } } });
  }, 'Splicing details not opened'));
  splHooks.drawSync = () => { try { splDrawSync(); } catch (e) { /* the drawing works without it */ } };
  /** The splicing details' state (the Drawing's dot, the One PDF): '' no cables, 'none' not made yet, 'open' questions left, 'fix' a size or
      fibers to fix, 'ok' ready. Worked out as the page works it out (the engine in this window), kept until the answers, route or records change. */
  const splReadyMemo = new Map(); // ((beta 7.69) per project: { k, r }: the steps of every task in Projects read theirs)
  /** What the splicing details are worked out from, as one key (the answers v1 and v2, the route, the records, the purpose): kept results stay until it changes. */
  const splKey = (name) => { const P = points.filter((p) => p.project === name), up = P.reduce((t, p) => (String(p.updated || p.created || '') > t ? String(p.updated || p.created || '') : t), ''), s = spliceOf(name), s2 = spliceOf2(name);
    return `${name}|${s ? s.at : ''}|${s2 ? s2.at : ''}|${pmeta(name).linksAt || ''}|${P.length}|${up}|${svPurpose(name)}|${splCefW ? cefPlans(name).map((p) => p.at).join(',') : ''}${isOdn(name) ? `|${JSON.stringify([(pmeta(name).odn || {}).rules || {}, (pmeta(name).odn || {}).lcp || {}, (pmeta(name).odn || {}).lock || {}, ...((pmeta(name).odn || {}).ver === 1 ? [1, pmeta(name).odn.rules1 || {}] : []), ...((pmeta(name).odn || {}).split ? [pmeta(name).odn.split] : []), ...(['ord', 'naps', 'pre'].some((q) => (pmeta(name).odn || {})[q]) ? [pmeta(name).odn.ord || 0, pmeta(name).odn.naps || 0, pmeta(name).odn.pre ? pmeta(name).odn.preId || '' : 0] : [])])}` : ''}`; }; // ((beta 7.72) an ODN project's rules, its LCPs set by hand and what an export locked) ((stage 36) and its sites' CEF plans)
  const splReadyKey = (name) => `${splKey(name)}|${(splPipe() || {}).version || ''}`;
  const splReadyKept = (name) => { const M = splReadyMemo.get(name); return M && M.r && M.k === splReadyKey(name) ? M.r : null; };
  async function splReady(name) {
    if (!splCables(name)) return { st: '' };
    if (!spliceStarted(name)) return { st: 'none' }; // (stage 26: the v2 work first)
    { const r0 = splReadyKept(name); if (r0) return r0; }
    await splLibs(name); const was = S.project;
    try { S.project = name; return splReadyNow(name); } finally { S.project = was; } // ((beta 7.69) worked out with that project the open one, at once, as taskInfo does its steps: its route (spliceData) and photos are read as the open project's)
  }
  function splReadyNow(name) {
    if (isOdn(name)) { const r2 = splPipeRun(name); if (!r2) throw new Error('the ODN splicing was not worked out'); const n = Math.max(0, +r2.issues || 0), r = { st: n ? 'fix' : 'ok', left: 0, fix: n, issues: n, notSet: 0, small: 0, short: 0 }; splReadyMemo.set(name, { k: splReadyKey(name), r }); return r; } // (beta 7.72, ODN session 7)
    const k = splReadyKey(name), c = splState(name).ctx, sizes = c.sizeIssues || [], short = c.shortOwn || [];
    // (stage 26) with the splicing pipeline: its questions left and its issues (the joins, the enclosures' limits, the sizes…), as the page counts them
    const r2 = splPipeRun(name); if (r2) { const left = splLeftOf(r2, c), n = Math.max(0, Math.round(+r2.issues || 0)), r = { st: left ? 'open' : n ? 'fix' : 'ok', left, fix: n, issues: n, notSet: 0, small: 0, short: 0 }; splReadyMemo.set(name, { k, r }); return r; }
    const r = { st: c.left ? 'open' : sizes.length || short.length ? 'fix' : 'ok', left: c.left, fix: sizes.length + short.length, notSet: sizes.filter((x) => x.notSet).length, small: sizes.filter((x) => !x.notSet).length, short: short.length };
    splReadyMemo.set(name, { k, r }); return r;
  }
  /** What is still to do on the splicing details, in a few words ('2 questions to answer', 'a cable has no type yet'…). */
  const splTodo = (r) => [r.left ? `${r.left} question${r.left === 1 ? '' : 's'} to answer` : '', r.notSet ? (r.notSet === 1 ? 'a cable has no type yet' : `${r.notSet} cables have no type yet`) : '',
    r.small ? (r.small === 1 ? 'a size is too small' : `${r.small} sizes are too small`) : '', r.short ? `not enough free fibers on ${r.short === 1 ? 'a leg' : `${r.short} legs`}` : '',
    r.issues ? (r.issues === 1 ? 'one thing to fix' : `${r.issues} things to fix`) : ''].filter(Boolean).join(', ');
  let splDotTok = 0;
  /** The state of a task's two plans, as their dots show it: { cef, spl }, each { st: 'ok' made or ready, 'miss' not made yet or not finished, '' nothing
      to say; say: in words }; spl.wait: its engine has still to work it out (splReady). */
  function planState(name) {
    const M = plansMissing(name), n = cefPlans(name).length, r = M.cab && !M.spl ? splReadyKept(name) : null;
    return { cef: { st: M.cef.length ? 'miss' : n ? 'ok' : '', say: M.cef.length ? `${M.cef.length} not made yet` : n ? 'made' : '' },
      spl: !M.cab ? { st: '', say: '' } : M.spl ? { st: 'miss', say: 'not made yet' } : r ? splSay(r) : { st: '', say: '', wait: true } };
  }
  const splSay = (r) => (r.st === 'ok' ? { st: 'ok', say: 'made' } : { st: 'miss', say: `not finished: ${splTodo(r)}` });
  /** The dots on the Drawing's CEF plan and Splicing tabs: green made, amber still to make (or to finish); said in their names. */
  function splDots() {
    if (!drw || !drw.project) return; const name = drw.project, P = planState(name), tab = (t) => $('drwTabs').querySelector(`[data-tab="${t}"]`);
    const set = (L, x) => L.forEach(([b, base]) => { if (!b) return; const d = b.querySelector('.pdot'); if (d) d.className = `pdot${x.st ? ` ${x.st}` : ''}`; const t = `${base}${x.say ? `: ${x.say}` : ''}`; b.setAttribute('aria-label', t); b.title = t; });
    set([[tab('cef'), 'CEF plan']], P.cef);
    const spl = [[tab('splice'), 'Splicing']], tok = ++splDotTok; if (!P.spl.wait) { set(spl, P.spl); return; }
    splReady(name).then((r) => { if (tok !== splDotTok || !drw || drw.project !== name) return; set(spl, splSay(r)); },
      (e) => { LOG.warn('splice.state', errInfo(e)); });
  }

  /* The reminder: the Drawing of a project with a route that has no CEF plan (As-Plan: a new tower site without one) or no splicing
     details yet. Once per project each time the app is opened (Later: until the next time); Export the plan says it again, softly. */
  const splRemindSaid = new Set();
  /** The new tower sites, each of which needs a CEF plan (an OLT or an existing site does not). */
  const cefNewSites = (name) => points.filter((p) => p.project === name && elemOf(p) === 'Site' && p.siteKind !== 'OLT' && p.status !== 'Existing');
  function plansMissing(name) {
    const cab = splCables(name), L = cefPlans(name), route = cab || (pmeta(name).links || []).length > 0;
    const cef = svPurpose(name) === 'As-plan' ? cefNewSites(name).filter((p) => !L.some((x) => x.pin === p.id)) : [];
    return { route, cab, cef, spl: cab && !spliceStarted(name) };
  }
  async function splRemind() {
    const name = drw && drw.project;
    if (!name || name !== S.project || splRemindSaid.has(name) || tutTour || !$('askBox').hidden || !$('busy').hidden || !profileOk() || (tmHooks.locked && tmHooks.locked())) return;
    const M = plansMissing(name); if (!M.route || (!M.cef.length && !M.spl)) return;
    splRemindSaid.add(name);
    const both = M.cef.length && M.spl, what = both ? 'the CEF plan and the splicing details' : M.cef.length ? 'the CEF plan' : 'the splicing details';
    const at = M.cef.length === 1 ? recName(M.cef[0]) || 'the tower site' : `each of the ${M.cef.length} new tower sites`;
    LOG.info('splice.remind', { cef: M.cef.length, spl: !!M.spl });
    const v = await ask(both ? 'Two plans to make' : M.cef.length ? 'CEF plan to make' : 'Splicing details to make',
      `Please create ${what} for this project.${M.cef.length ? ` The CEF plan shows how the cable enters ${at}.` : ''}${M.spl ? ' The splicing details show every fiber, splice and port on the cables.' : ''}\n\n${both ? 'Both are also tabs' : 'It is also a tab'} at the top of the Drawing (amber dot: still to make).`,
      [...(M.cef.length ? [{ label: 'Make the CEF plan', caption: 'CEF plan', value: 'cef', primary: true, tile: true, icon: 'i-cef' }] : []), ...(M.spl ? [{ label: 'Make the splicing details', caption: 'Splicing details', value: 'spl', primary: !M.cef.length, tile: true, icon: 'i-splice' }] : []), { label: 'Later', value: '', x: true }]);
    if (v === 'cef') { if (M.cef.length === 1 || !stack.includes('drawing')) await cefOpen(name, { pin: M.cef[0].id }); else drawCefMenu(true); }
    else if (v === 'spl') await spliceOpen(name);
  }
  /* (beta 7.69, navigation 1) The owner: the CEF plan and the splicing details were not among an As-Plan's steps: a field user met them only through two
     small round buttons on the Drawing. They are steps now, right after Link the route (workflowModel), of an As-Plan and an As-Built only: "CEF plan ·
     <site>" for each new tower site (an As-Built: where it has CEF plans, cefOnFor), done once that site has one; "Splicing details" with cables, done
     when ready. They never keep a task from being completed, and are not the next step of a completed one. What this user may not open (Permissions) is
     no step of theirs. The splicing's state is worked out by its engine (splReady: not at once): the kept result while nothing changed, else
     "checking…", worked out where it shows (Projects, or it is the next step), then the steps, the strip and the records' Next drawn again. */
  function splStepOf(name) {
    if (!name || isAcc(name) || !BOQ_PURPOSES.includes(svPurpose(name)) || !splCables(name)) return null;
    if (!spliceStarted(name)) return { st: 'none', say: 'not made yet' };
    const r = splReadyKept(name); if (r) return r.st === 'ok' ? { st: 'ok', say: 'ready' } : { st: r.st, say: splTodo(r) || 'not finished' };
    return splChkBad.get(name) === splReadyKey(name) ? { st: 'bad', say: 'open them to see what is left' } : { st: 'wait', say: 'checking…' };
  }
  const splGo = (name) => guard(() => spliceOpen(name), 'Splicing details not opened');
  splHooks.stepSay = (name) => { const q = splStepOf(name); return q ? q.say : ''; };
  splHooks.steps = (name) => {
    const out = [], L = cefPlans(name), up1 = (t) => `${t[0].toUpperCase()}${t.slice(1)}`;
    if (permOk('cef') && cefOnFor(name)) cefNewSites(name).forEach((p) => { const pl = L.find((x) => x.pin === p.id), nm = String(siteNameOf(name, p) || recName(p) || 'the tower site').split(' / ')[0];
      out.push({ t: `CEF plan · ${nm}`, s: pl ? `Made · saved ${fmtTime(pl.at)}` : 'Not made yet: how the cable enters this site.', done: !!pl, go: `cef:${p.id}`, label: pl ? 'Open' : 'Start', ico: 'i-cef', later: true, run: () => cefHooks.open(name, { pin: p.id }) }); });
    const q = permOk('plan') ? splStepOf(name) : null;
    if (q) out.push({ t: 'Splicing details', s: q.st === 'none' ? 'Not made yet: every fiber, splice and port on the cables.' : `${up1(q.say)}${/[.…]$/.test(q.say) ? '' : '.'}`, done: q.st === 'ok', go: 'splice', label: q.st === 'none' ? 'Start' : 'Open', ico: 'i-splice', later: true, check: q.st === 'wait', run: () => splGo(name) }); // ((beta 7.69, navigation 3) over the screen it is on: its back goes there)
    return out;
  };
  /** Projects: the splicing details' row beside the CEF plans' (cefHooks.projects), only where the step is. */
  splHooks.row = (name) => { const q = permOk('plan') ? splStepOf(name) : null; if (q && q.st === 'wait') splHooks.check(name); return q ? { t: `Splicing details · ${q.say}`, b: q.st === 'none' ? 'Start' : 'Open', go: () => splGo(name), spl: q.st } : null; };
  const splChkQ = new Set(), splChkBad = new Map(), splChkN = new Map(); let splChkT = 0; // (asked for; could not be worked out, at that key; times in a row it changed meanwhile; the wait)
  splHooks.check = (name) => { splChkQ.add(name); if (!splChkT) splChkT = setTimeout(splChkRun, 400); };
  async function splChkRun() {
    const names = [...splChkQ]; splChkQ.clear(); if (routeMode) { splChkT = 0; return; } // (a cable being drawn: asked again when it is done)
    for (const name of names) { if (name !== S.project && $('projects').hidden) continue; await new Promise((r) => setTimeout(r, 30)); try { // (one at a time, a breath between: the screen goes on answering)
       await splReady(name); const n = splReadyKept(name) ? 0 : (splChkN.get(name) || 0) + 1; splChkN.set(name, n); if (n > 3) splChkBad.set(name, splReadyKey(name)); } catch (e) { splChkBad.set(name, splReadyKey(name)); LOG.warn('splice.state', errInfo(e)); } }
    splChkT = 0; if (S.project && projPoints().length) renderSummary(projPoints());
    if (!$('projects').hidden) { renderWorkflow(); renderProg(); renderDoneHint(); cefHooks.projects(); if (names.some((n) => n !== S.project && splReadyKept(n))) renderTaskList(); } // (not the whole screen: a field may be being typed in)
  }
  splHooks.remind = () => setTimeout(() => { if (stack[stack.length - 1] === 'drawing' && !(SP.on && splNow)) guard(splRemind, 'Reminder not shown'); }, 400);
  /** Export the plan: the plans still to make for this project, with a button to each (softer than a download warning). */
  function renderPlansNeed() {
    const box = $('dxfPlansNeed'); if (!box) return; if (!drawOn() || isAcc()) { box.hidden = true; return; }
    const M = plansMissing(S.project), H = [], e = (x) => C.xmlEsc(String(x == null ? '' : x)); if (!M.route) { box.hidden = true; return; }
    const mk = (k, what) => `<button class="btn mk" type="button" data-plan="${k}" aria-label="${what}" title="${what}"><svg aria-hidden="true"><use href="#i-draw"/></svg></button>`; // (icon buttons: the plan's icon, a pencil to make it)
    if (M.cef.length) H.push(`<div class="r"><span class="ic" aria-hidden="true"><svg><use href="#i-cef"/></svg></span><span class="tx"><b>CEF plan</b> not made yet for ${e(M.cef.map((p) => recName(p) || p.poleId || 'the tower site').join(', '))}.</span>${mk('cef', 'Make the CEF plan')}</div>`);
    if (M.spl) H.push(`<div class="r"><span class="ic" aria-hidden="true"><svg><use href="#i-splice"/></svg></span><span class="tx"><b>Splicing details</b> not made yet: every fiber, splice and port on the cables.</span>${mk('spl', 'Make the splicing details')}</div>`);
    box.innerHTML = H.length ? `<p class="hd">Still to make for this project</p>${H.join('')}` : ''; box.hidden = !H.length;
  }
  $('dxfPlansNeed').addEventListener('click', (ev) => { const b = ev.target.closest('[data-plan]'); if (!b) return; const M = plansMissing(S.project);
    guard(async () => { if (b.dataset.plan === 'cef') { if (M.cef[0]) await cefOpen(S.project, { pin: M.cef[0].id }); } else await spliceOpen(S.project); }, 'Not opened'); });
  splHooks.need = (after) => { try { renderPlansNeed(); renderOneBox(after); } catch (e) { LOG.warn('plans.need', errInfo(e)); } };

  /* One PDF with the three plans (Export the plan, template mode): the plan's sheets (the drawing the Drawing shows, on the company template,
     as Also a PDF to print draws them), then the CEF plan of each tower site (each plan's own PDF), then the splicing details (the single line
     diagram, the key map and the grid sheets, as the page's Export draws them). Each part is made by its own export; pdf-lib puts them in
     one PDF, with a bookmark for each part, and it goes out through the app's save and share (the website's download or Share, the
     Android app's Documents or share sheet). A plan not made yet (or splicing details with questions left) is said first: Make it now or
     Export without it. An export issues the splicing details: their fibers lock as the page's Export locks them (no approval cancelled). */
  let onePending = '', oneSkip = null; // onePending: the project whose plan was opened from the One PDF question (its tile is shown again at Done)
  const andList = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
  const splIcon = (id) => `<svg aria-hidden="true"><use href="#${id}"/></svg>`;
  /** The splicing engine and the questions (modules/splice), loaded in the app's window to draw the sheets with no page (ask.js reads Splice). */
  let splPipeTried = false;
  async function splLibs(name, again) { // ((beta 7.57, E16) again: a project with saved work (meta.splice2), the pipeline tried again if it is not there)
    await splCefNeed(name || S.project); // ((stage 36, items 130 and 131) the CEF engine, for a project whose sites have CEF plans)
    if (!window.Splice) await loadScript('modules/splice/splice.js');
    if (!window.Ask) await loadScript('modules/splice/ask.js');
    if (!window.Splice || !window.Ask || !window.Ask.locks) throw new Error('the splicing details could not be loaded');
    // (stage 26) then the splicing pipeline (pipe.js: the page's own model, headless), tried once: without it (an older copy, or it failed to load) the old path
    if (!window.GeFibMark) await loadScript('modules/splice/fibmark.js'); // (beta 8.3: a broken fiber's tag, before the two that use it)
    if (isOdn(name || S.project)) { if (!window.GeOdnSpl) await loadScript('modules/odn/spl.js'); if (!window.GeOdnDraw) await loadScript('modules/odn/spldraw.js'); if (!window.GeOdnLoss) await loadScript('modules/odn/loss.js').catch((e) => LOG.warn('odn.loss', errInfo(e))); if (!window.GeOdnSpl || !window.GeOdnDraw) throw new Error('the ODN splicing could not be loaded'); } // (beta 7.72, ODN session 7)
    if (!window.SplicePipe && (!splPipeTried || again)) { splPipeTried = true; try { await loadScript('modules/splice/pipe.js'); } catch (e) { LOG.warn('splice.pipe', errInfo(e)); } if (!window.SplicePipe) delete scripts['modules/splice/pipe.js']; } // ((beta 7.57, E16) one that loaded but did not start: asked for again next time)
  }
  /* (stage 26) The splicing pipeline (window.SplicePipe, modules/splice/pipe.js): recompute(Ask.fromApp(the project), saved2 { A, D, E, title, set },
     opts) gives { P, A, model, issues, boq, ftp }, the model the page draws (the joins, the enclosures, the TBFs, the edits). It takes the v2
     work, else the v1 answers as the page upgrades them. A failure is logged and the old path draws (the One PDF never breaks for it). */
  const splPipe = () => (window.SplicePipe && typeof window.SplicePipe.recompute === 'function' ? window.SplicePipe : null);
  function splSaved2(name) { const s2 = spliceOf2(name); if (s2) return { A: s2.A, D: s2.D, E: s2.E, title: s2.title, set: s2.set }; const s = spliceOf(name); return s ? { A: s.A, D: {}, E: {}, title: {}, set: { tube: s.tube } } : null; }
  let splPipeMemo = { k: '', r: null };
  /** The pipeline's result for a project (null: no pipeline, nothing saved, or it failed). Kept until the work, route or records change;
      o.fresh: worked out again (a model to draw: the engine may change it); o.A: these answers in place of the saved ones (fibers locked). */
  function splPipeRun(name, o) {
    const PP = splPipe(), sv = PP ? splSaved2(name) : null; if (!sv) return null;
    const own = !!(o && (o.fresh || o.A)), k = `${splKey(name)}|${PP.version || ''}`; if (!own && splPipeMemo.k === k) return splPipeMemo.r;
    let r = null; if (isOdn(name)) { try { r = window.GeOdnSpl ? window.GeOdnSpl.recompute(spliceData(name), pmeta(name), JSON.parse(JSON.stringify({ ...sv, ...(o && o.A ? { A: o.A } : {}) }))) : null; } catch (e) { LOG.warn('odn.spl.run', errInfo(e)); } if (!own && r) splPipeMemo = { k, r }; return r; } // (beta 7.72, ODN session 7) an ODN project: by its own rules (modules/odn/spl.js)
    try { r = PP.recompute(window.Ask.fromApp(spliceData(name)), JSON.parse(JSON.stringify({ ...sv, ...(o && o.A ? { A: o.A } : {}) })), { stage: svPurpose(name) === 'As-built' ? 'built' : 'plan', app: true }); if (!r || !r.model) r = null; }
    catch (e) { LOG.warn('splice.pipe.run', errInfo(e)); r = null; }
    if (!own) splPipeMemo = { k, r }; return r;
  }
  /** The questions left: the pipeline's when it says, else the Ask core's (ctx). */
  const splLeftOf = (r, ctx) => [r.left, r.P && r.P.left].find((v) => typeof v === 'number' && Number.isFinite(v)) ?? ctx.left;
  /** (stage 26) The BOQ's splicing group for a project's records (boqGroups): from the pipeline's count, only with v2 work and the pipeline
      loaded (splBoqLoad, before an export); a project without splicing, or with v1 answers only, as before. */
  const splBoqMiss = new Set(); // ((beta 7.61, C) the projects whose last BOQ was made without the splicing rows: the pipeline not loaded or it failed)
  const SPL_BOQ_MISS = 'Made without the splicing rows (splices, terminations, patch cords). Open Splicing details, then export again.';
  function splBoqOf(pts) {
    const name = pts.length ? pts[0].project : ''; if (!name || !spliceOf2(name) || !pts.every((p) => p.project === name)) return [];
    splBoqMiss.delete(name); const miss = (why) => { splBoqMiss.add(name); LOG.warn('splice.boq.miss', { why }); return []; };
    if (!splPipe()) return miss('pipe');
    const r = splPipeRun(name); if (!r || !r.boq) return miss('run');
    const by = new Map(points.filter((p) => p.project === name).map((p) => [String(p.id), p]));
    const mp = new Map((((r.model || {}).points) || []).map((q) => [String(q.id), q.name || ''])); // ((stage 36, item 131) a CEF plan's closure on its own riser pole: its name on the page)
    try { return splBoqRows(r.boq, (id) => { const p = by.get(String(id)); return p ? p.closureId || p.napId || recName(p) || '' : mp.get(String(id)) || ''; }); } catch (e) { LOG.warn('splice.boq', errInfo(e)); return miss('rows'); }
  }
  /** (beta 7.77) What an ODN's BOQ tables count of its network: { rows: [[label, key, how many]], points: [{ id, v }] (each at its record), splices }. The splices: every one the splicing details
      make to join fibers and splitters (GeOdnSpl.plan's, by its place), whether the page has been opened or not; the splicing not loaded: no row for them, and it is logged. */
  async function odnQty(name) {
    const Q = ODN.qty(odnIn(name), pmeta(name)), at = new Map(), put = (id, k, n) => { if (!n) return; const v = at.get(String(id)) || at.set(String(id), {}).get(String(id)); v[k] = (v[k] || 0) + n; };
    Object.entries(Q.at).forEach(([id, q]) => { put(id, 'PMI_NAP_BOX', q.nap); put(id, 'PMI_SPL_4', q.s4); put(id, 'PMI_SPL_8', q.s8); put(id, 'PMI_SPL_16', q.s16); });
    let n = null; try { await splLibs(name); const r = splSaved2(name) ? splPipeRun(name) : window.GeOdnSpl.recompute(spliceData(name), pmeta(name), {}); if (r && r.plan) { n = 0; r.plan.splices.forEach((x) => { n += x.n; put(x.id, 'PMI_SPLICES', x.n); }); } } catch (e) { LOG.warn('odn.qty', errInfo(e)); }
    return { rows: [['PROPOSED NAP BOX', 'PMI_NAP_BOX', Q.nap], ['PROPOSED 1:4 SPLITTER', 'PMI_SPL_4', Q.s4], ...(Q.s8 ? [['PROPOSED 1:8 SPLITTER', 'PMI_SPL_8', Q.s8]] : []), ...(Q.s16 ? [['PROPOSED 1:16 SPLITTER', 'PMI_SPL_16', Q.s16]] : []), ...(n == null ? [] : [['FIBER SPLICING', 'PMI_SPLICES', n]])], points: [...at].map(([id, v]) => ({ id, v })), splices: n };
  }
  let splLook = false; // ((beta 7.76.1) a project only looked at (asPlanIn: an As-Built reading its As-Plan): the CEF plans' ODF copy is not written on it)
  async function splBoqRead(name) { if (name && (spliceOf2(name) || fibers(name).some((f) => String(f.cableId || '').trim()))) { try { await splLibs(name); } catch (e) { LOG.warn('splice.boq.load', errInfo(e)); } } } // (nothing is saved by it)
  async function splBoqLoad(name) { await splBoqRead(name); // ((beta 7.65, F-b) a RUN with a cable ID: its name with its leg (cabNames)
    if (name && cefPlans(name).some((p) => p.pin)) { await splCefNeed(name); await cefRiserSync(name).catch((e) => LOG.warn('cef.clo.sync', errInfo(e))); } } // ((beta 7.61, E) the CEF plans read for the BOQ: their riser closures and UG cables
  /** The project's splicing details as the page has them: the bridge, the answers, the stage and the computed state (questions left…). */
  function splState(name) {
    // (stage 26) a project with v2 work: its answers as the Ask core reads them (the ones it knows); s (v1) only when there is no v2 work, so the old path never writes v1 over it
    const K = window.Ask, s2 = spliceOf2(name), s = s2 ? null : spliceOf(name), P = K.fromApp(spliceData(name)), A = K.mergeAnswers(P, s2 ? { ...s2.A, v: 1 } : s && s.A);
    const set = { stage: svPurpose(name) === 'As-built' ? 'built' : 'plan', tube: (s2 ? s2.set.tube : s && s.tube) === 'fresh' ? 'fresh' : 'lowest' };
    return { s, s2, P, A, set, ctx: K.compute(P, A, set) };
  }
  /** The splicing details' sheets as a PDF (single line diagram, then the splicing details: key map and grid sheets). lock: drawn with the
      fibers locked as an export locks them; keep() saves that lock (called once the One PDF is made; a view-only project is drawn as it is). */
  async function splicePdf(name, lock) {
    await splLibs(name, !!spliceOf2(name));
    if (name === S.project) await splSymRead(name); // ((beta 7.57, E8, the owner: "Splicing One PDF uses template NAP boxes only if splicing was opened this session") the NAP boxes as the plan draws them (the template's block), read here too: a One PDF made before the splicing page was opened draws them as the page does; never fails (splSymRead: none, the splicing's own look). The template is the open project's (spliceNapSyms: seedText(S.project))
    const logo = await splLogo(name); // ((beta 7.59) the Company logo in the title blocks, as the page prints it)
    if (isOdn(name)) return odnSplPdf(name, lock, logo); // (beta 7.72, ODN session 7)
    const K = window.Ask, SP = window.Splice, st = splState(name), A = JSON.parse(JSON.stringify(st.A)); let add = 0;
    if (lock && st.s && !cefLockText(name)) { const lk = K.locks(st.ctx, A); if (lk.add || !A.locked) { A.locked = true; lk.apply(A); add = lk.add || 0; } }
    const keep = lock && st.s && !cefLockText(name) && JSON.stringify(A) !== JSON.stringify(st.A) ? () => {
      splicePut(name, { ...st.s, A, at: new Date().toISOString(), by: (S.user && S.user.name) || '', o: cefMe() }); LOG.info('splice.lock', { add, from: 'onepdf' }); } : null; // (fibers locked only: no approval cancelled)
    const pp = splPipe() ? splPdfPipe(name, lock, st, A, keep, logo) : null; // (stage 26) the page's own sheets, when the pipeline is there
    if (pp) return { bytes: SP.toPDF(pp.r.sheets, { title: `${fileBase()}_SPLICING`, creator: `${APP_NAME} ${VER_LABEL}` }), sheets: pp.r.sheets.length, labels: pp.r.sheets.map((x) => x.label || ''), left: pp.left, keep: pp.keep, locked: pp.locked, pipe: true };
    /* ((beta 7.57, E16, the owner: "Splicing One PDF silently drops every edit if the engine fails") the work saved by the page (v2: its edits, its
       places, its text boxes) is drawn by the pipeline only: when it is not there or fails, the splicing details are not drawn (said by the One
       PDF), never the old drawing without the edits. v1 work only (an older phone's answers): the old path, as before */
    if (st.s2) throw new Error('the splicing details could not be drawn');
    const r = SP.build({ ...K.modelOf(st.P, A, st.set).model, logo }, ['sld', 'detailed']);
    return { bytes: SP.toPDF(r.sheets, { title: `${fileBase()}_SPLICING`, creator: `${APP_NAME} ${VER_LABEL}` }), sheets: r.sheets.length, labels: r.sheets.map((x) => x.label || ''), left: st.ctx.left, keep, locked: !!(lock && st.s && !cefLockText(name) && A.locked) };
  }
  /** (beta 8.2, the owner, 1 Jan 2027: "as a file in the plan ZIP (just add a drawing file containing the whole single line and detailed splicing for the users or viewers without an app access)") The whole splicing in one piece, CORE,
      ACCESS and ODN: { name, data } a PDF of two large pages, or null (no splicing started, or it could not be drawn: the plan goes without it). Only read: no fiber is locked by it. */
  async function wholeSplFile(name) {
    try {
      if (!splCables(name) || !spliceStarted(name)) return null; busy('The whole splicing…'); await splLibs(name, !!spliceOf2(name)); if (name === S.project) await splSymRead(name);
      const r = splPipeRun(name, { fresh: true }), st = r ? null : splState(name), model = r ? r.model : window.Ask.modelOf(st.P, st.A, st.set).model; return { name: `${fileBase()}_WHOLE_SPLICING.pdf`, data: window.Splice.wholePDF(model, { title: `${fileBase()}_WHOLE_SPLICING`, creator: `${APP_NAME} ${VER_LABEL}` }) };
    } catch (e) { LOG.warn('splice.whole.file', errInfo(e)); return null; }
  }
  /** (beta 7.72, ODN sessions 7 and 8) An ODN project's splicing sheets as a PDF, as splicePdf gives them: its own rules and drawings (modules/odn/spl.js, spldraw.js);
      lock: its legs, LCPs, outputs and closures kept as issued (keep() saves that). */
  function odnSplPdf(name, lock, logo) {
    const SP = window.Splice, X = window.GeOdnSpl, s2 = spliceOf2(name), sv = splSaved2(name) || { A: {}, D: {}, E: {}, title: {}, set: {} }, ro = cefLockText(name), res = X.recompute(spliceData(name), pmeta(name), JSON.parse(JSON.stringify(sv)));
    const r = SP.build({ ...res.model, logo: logo || null }, ['sld', 'detailed']); let keep = null;
    if (lock && !ro && res.plan.legs.length) { const L = X.lock(res.plan), A = { ...L.A, started: true }, o = pmeta(name).odn || {}; if (JSON.stringify(A) !== JSON.stringify(sv.A) || JSON.stringify(o.lock || null) !== JSON.stringify(L.odn)) keep = () => { S.meta[name] = { ...pmeta(name), odn: { ...(pmeta(name).odn || {}), lock: L.odn } };
      splicePut2(name, { v: 2, ...sv, A, at: new Date().toISOString(), by: (S.user && S.user.name) || '', o: cefMe(), made: (s2 && s2.made) || new Date().toISOString() }); LOG.info('splice.lock', { from: 'onepdf', odn: true }); }; }
    return { bytes: SP.toPDF(r.sheets, { title: `${fileBase()}_SPLICING`, creator: `${APP_NAME} ${VER_LABEL}` }), sheets: r.sheets.length, labels: r.sheets.map((x) => x.label || ''), left: 0, keep, locked: !!(lock && !ro), pipe: true };
  }
  /** (stage 26) The sheets from the pipeline's model (null: none, or it could not be drawn: the old path). v1 work: its fibers locked as
      before (A, by the Ask core's locks) and drawn with them; v2 work: locked by the pipeline's own lock(result) → { A, add } when it has one
      (else drawn as saved, not locked). */
  function splPdfPipe(name, lock, st, A1, keep1, logo) {
    const PP = splPipe(), s2 = st.s2; let res = splPipeRun(name, { fresh: true, A: keep1 ? A1 : null }), keep = keep1, locked = !!(lock && st.s && !cefLockText(name) && A1.locked);
    if (!res) return null;
    if (lock && s2 && !cefLockText(name) && typeof PP.lock === 'function') {
      try {
        const L = PP.lock(res), A2 = L && splObj(L.A) ? JSON.parse(JSON.stringify(L.A)) : null;
        if (A2 && JSON.stringify(A2) !== JSON.stringify(s2.A)) { const r3 = splPipeRun(name, { A: A2 }); if (r3) { res = r3; locked = true; keep = () => { splicePut2(name, { ...s2, A: A2, at: new Date().toISOString(), by: (S.user && S.user.name) || '', o: cefMe() }); LOG.info('splice.lock', { add: +L.add || 0, from: 'onepdf', v: 2 }); }; } }
        else if (A2) locked = true;
      } catch (e) { LOG.warn('splice.pipe.lock', errInfo(e)); }
    }
    try { const r = window.Splice.build({ ...res.model, logo: logo || null }, ['sld', 'detailed']); return { r, left: splLeftOf(res, st.ctx), keep, locked }; } catch (e) { LOG.warn('splice.pipe.build', errInfo(e)); return null; }
  }
  /** Puts PDFs one after the other (parts: [{ kind, label, data }] in order); a part that cannot be read is left out and said. A bookmark per part. */
  async function onePdfMerge(parts) {
    if (!window.PDFLib) await loadScript('vendor/pdf-lib/pdf-lib.min.js');
    const L = window.PDFLib, out = await L.PDFDocument.create(), said = [];
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i]; busy(`Putting the plans in one PDF (${i + 1} of ${parts.length})…`, i / parts.length); await sleep(20);
      try {
        const src = await L.PDFDocument.load(p.data instanceof Uint8Array ? p.data : new Uint8Array(p.data), { ignoreEncryption: true, updateMetadata: false }), first = out.getPageCount(); // (bytes of another window, e.g. the CEF plan's page, copied: pdf-lib does not take them as they are)
        (await out.copyPages(src, src.getPageIndices())).forEach((pg) => out.addPage(pg)); said.push({ kind: p.kind, label: p.label, first, pages: src.getPageCount() });
      } catch (e) { LOG.warn('export.one.part', { kind: p.kind, ...errInfo(e) }); said.push({ kind: p.kind, label: p.label, first: -1, pages: 0, err: String((e && e.message) || e).slice(0, 120) }); }
      p.data = null; // (each part let go once it is in: a phone's memory)
    }
    if (!out.getPageCount()) throw new Error('none of the plans could be read');
    try { // the bookmarks: one per part, open beside the pages in a PDF reader
      const ok = said.filter((x) => x.pages), cx = out.context, root = cx.nextRef(), refs = ok.map(() => cx.nextRef());
      ok.forEach((x, k) => { const d = { Title: L.PDFHexString.fromText(x.label), Parent: root, Dest: [out.getPage(x.first).ref, 'Fit'] }; if (k) d.Prev = refs[k - 1]; if (k < ok.length - 1) d.Next = refs[k + 1]; cx.assign(refs[k], cx.obj(d)); });
      cx.assign(root, cx.obj({ Type: 'Outlines', First: refs[0], Last: refs[ok.length - 1], Count: ok.length }));
      out.catalog.set(L.PDFName.of('Outlines'), root); out.catalog.set(L.PDFName.of('PageMode'), L.PDFName.of('UseOutlines'));
    } catch (e) { LOG.warn('export.one.marks', errInfo(e)); }
    const e = exporterInfo(), ver = `${APP_NAME} ${VER_LABEL}`;
    out.setTitle(`${S.project}: ${said.filter((x) => x.pages).map((x) => x.label).join(', ')}`); out.setAuthor(e.name || ''); out.setSubject(exporterLine(' · ')); out.setCreator(ver); out.setProducer(`${ver} (pdf-lib)`); out.setCreationDate(new Date());
    return { bytes: await out.save(), said };
  }
  /** The One PDF from the parts exportPlanDxf made (the plan's sheets, the CEF plans' PDFs) and the splicing details, offered in the result box. */
  async function onePdfFinish(pdfFiles, cefFiles, o) { // ((beta 7.24, RTA strategy) o: { suffix: after the project's name in the file's, noSpl: no splicing details })
    const name = S.project, parts = [], skip = oneSkip || {}, PL = cefPlans(name);
    pdfFiles.forEach((f) => parts.push({ kind: 'plan', label: f.label || 'Plan', data: f.data })); // ((beta 7.24, RTA strategy) a plan's own: RTA plan, Proposed poles plan)
    cefFiles.forEach((f, i) => { const p = cefFiles.length === PL.length && points.find((x) => x.id === PL[i].pin), dir = f.name.split('/')[0].replace(/^CEF_PLAN_/, '').replace(/_+/g, ' ');
      parts.push({ kind: 'cef', label: `CEF plan · ${(p && recName(p)) || dir}`, data: f.data }); });
    let sp = null, spFail = false; // ((beta 7.57, E16) spFail: the splicing details could not be drawn: said in the result and its toast, not only on the way)
    if (splCables(name) && spliceStarted(name) && !(o && o.noSpl)) {
      try { busy('The splicing details…'); await sleep(20); sp = await splicePdf(name, true); parts.push({ kind: 'spl', label: 'Splicing details', data: sp.bytes }); }
      catch (e) { spFail = true; LOG.warn('export.one.splice', errInfo(e)); toast('The splicing details could not be drawn: the One PDF has the other plans', 6000); }
    }
    if (!parts.length) { busy(false); toast(spFail ? 'The splicing details could not be drawn: no PDF made. Try again; the app log says why' : 'Nothing to put in the PDF', spFail ? 8000 : 4000); return; }
    const { bytes, said } = await onePdfMerge(parts); busy(false);
    const has = (k) => said.some((x) => x.kind === k && x.pages);
    if (has('spl')) { if (sp && sp.keep) sp.keep(); noteExport('splice', name); }
    const tag = [has('plan') && 'PLAN', has('cef') && 'CEF', has('spl') && 'SPLICING'].filter(Boolean).join('_') || 'PLANS';
    const icon = { plan: 'i-sheet', cef: 'i-cef', spl: 'i-splice' }, pg = (x) => (x.pages === 1 ? `Page ${x.first + 1}` : `Pages ${x.first + 1}–${x.first + x.pages}`);
    const spWhat = sp ? `${sp.labels.filter((l) => /^single line/i.test(l)).length ? 'single line diagram' : ''}${sp.labels.some((l) => /key ?map/i.test(l)) ? ', key map' : ''}${sp.labels.filter((l) => !/^single line|key ?map/i.test(l)).length ? `, ${sp.labels.filter((l) => !/^single line|key ?map/i.test(l)).length} grid sheet${sp.labels.filter((l) => !/^single line|key ?map/i.test(l)).length === 1 ? '' : 's'}` : ''}`.replace(/^, /, '') + (sp.locked ? ' · its fibers are now locked as issued' : '') : '';
    resultInside = [...said.map((x) => [splIcon(icon[x.kind]), x.label, x.pages ? `${pg(x)} · ${x.kind === 'plan' ? 'the plan’s sheets on A3' : x.kind === 'cef' ? 'its sheets' : spWhat || 'its sheets'}` : `Left out: ${x.err || 'it could not be read'}`, !x.pages]),
      ...(skip.cef && skip.cef.length ? [[splIcon('i-cef'), 'CEF plan', `Not made yet for ${andList(skip.cef)}: not in this PDF`, true]] : []), // (also when another site's plan is in it)
      ...(spFail ? [[splIcon('i-splice'), 'Splicing details', 'Could not be drawn: not in this PDF. Try again; the app log says why', true]] : skip.spl && !has('spl') ? [[splIcon('i-splice'), 'Splicing details', 'Not made yet: not in this PDF', true]] : [])];
    LOG.info('export.one', { parts: said.map((x) => `${x.kind}:${x.pages}`).join(','), mb: +(bytes.length / 1048576).toFixed(2) });
    offerResult(new Blob([bytes], { type: 'application/pdf' }), `${fileBase()}${(o && o.suffix) || ''}_${tag}${has('plan') || has('cef') ? tplTestTag(...(has('plan') ? ['geo'] : []), ...(has('cef') ? ['cef'] : [])) : ''}.pdf`); notePlan(); // beta 6.7 (UX step 3) ((stage 11, templates) on a testing template: _TEST)
    toast(`One PDF: ${said.reduce((t, x) => t + x.pages, 0)} pages · ${said.filter((x) => x.pages).map((x) => x.label.replace(/ · .*$/, '')).filter((v, i, a) => a.indexOf(v) === i).join(' + ')}${spFail ? ' · the splicing details could not be drawn: not in it' : ''}`, spFail ? 8000 : 5000);
  }
  splHooks.onePdf = (pdfFiles, cefFiles) => onePdfFinish(pdfFiles, cefFiles);
  /** beta 6.7 (UX step 3; was the round tile): under Plan drawing › One PDF to print, what goes in it, each with a dot: green made, amber
      not made yet or not finished (Plan ✓ · CEF plan: not made for X · Splicing details: 3 fibers to place). after: back from a plan opened
      by its question: One PDF to print is chosen again and its button pulses (one tap to go on). */
  let oneTok = 0;
  function renderOneBox(after) {
    const box = $('xOneBox'), btn = $('xOnePdf'); if (!box || !btn) return;
    dxfOutRender();
    const on = drawOn() && !isAcc(); box.hidden = !on; if (!on) { onePending = ''; return; }
    xOneHint(); // (beta 6.8, UX step 6)
    const tpl = dxfMode() === 'tpl', name = S.project, M = plansMissing(name), haveCef = cefPlans(name).length > 0, cefOn = svPurpose(name) === 'As-plan' || haveCef, splOn = M.cab;
    const parts = [['plan', 'Plan', 'ok', '']];
    if (cefOn) parts.push(['cef', 'CEF plan', M.cef.length ? 'miss' : 'ok', M.cef.length ? `not made for ${andList(M.cef.map((p) => recName(p) || p.poleId || 'the tower site'))}` : '']);
    if (splOn) parts.push(['spl', 'Splicing details', M.spl ? 'miss' : 'ok', M.spl ? 'not made yet' : '']);
    $('dxfDescOne').textContent = `one PDF to print, with a bookmark for each part: ${andList(parts.map(([k]) => ({ plan: 'the plan', cef: 'the CEF plans', spl: 'the splicing details' })[k]))}.`; // beta 6.7 (UX step 3 fixes): You get, with the parts this project has
    const draw = () => {
      $('xOneParts').innerHTML = parts.map(([k, t, st, v]) => `<span role="listitem" data-p="${k}"><i class="${st === 'miss' ? 'miss' : ''}" aria-hidden="true"></i>${C.xmlEsc(t)}${v ? `: ${C.xmlEsc(v)}` : ' ✓'}</span>`).join('');
      const lbl = tpl ? `One PDF: ${andList(parts.map((x) => x[1].toLowerCase()))}${parts.some((x) => x[2] === 'miss') ? ` (${parts.filter((x) => x[2] === 'miss').map((x) => `${x[1].toLowerCase()}: ${x[3]}`).join('; ')})` : ''}` : 'One PDF: it needs your company’s plan template (Plan style › More settings › Plan file)';
      btn.title = lbl;
    };
    draw();
    if (splOn && !M.spl && spliceStarted(name)) { const tok = ++oneTok; splReady(name).then((r) => { if (tok !== oneTok || S.project !== name || r.st === 'ok') return; const sp = parts.find((x) => x[0] === 'spl'); if (sp) { sp[2] = 'miss'; sp[3] = splTodo(r); } draw(); }, (e) => LOG.warn('export.one.state', errInfo(e))); } // (not finished: amber, as on the Drawing)
    if (after && onePending === name) {
      onePending = ''; if (tpl) { S.exp.planOut = 'onepdf'; persist(); dxfOutRender(); }
      if (!$('export').hidden && !xMany) xOpen('doDxf', { scroll: false });
      btn.classList.remove('pulse'); void btn.offsetWidth; btn.classList.add('pulse'); setTimeout(() => btn.classList.remove('pulse'), 4000); try { btn.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (e) { /* old WebView */ }
    }
  }
  $('xOnePdf').addEventListener('animationend', () => $('xOnePdf').classList.remove('pulse'));
  $('xOnePdf').addEventListener('click', () => xguard(async () => {
    if (dxfMode() !== 'tpl') { // (Simple DXF: the plan's sheets of the One PDF are drawn on the company template)
      const v = await ask('One PDF needs your plan template', 'The plan’s sheets in the One PDF are drawn on your company’s template, as the Plan drawing draws them. Load the template in Plan style › More settings › Plan file, then come back here.',
        [{ label: 'Cancel', value: false }, { label: 'Plan style', value: true, primary: true }]);
      if (v) openStyle('advanced', 'stFile'); return; // (beta 6.7, UX step 4: Plan style › Plan file)
    }
    await cloGate('onepdf'); // ((beta 7.59) Automatic closures
    if (!(await cefOdfGate('onepdf'))) return; // ((beta 7.61, D) an ODF record that still differs from its CEF plan
    const pts = needPoints(); if (!pts) return;
    const name = S.project, M = plansMissing(name), view = !!cefLockText(name), gaps = [];
    if (!view) { // (an accepted task is view-only: nothing can be made, it is exported as it is)
      const at = andList(M.cef.map((p) => recName(p) || p.poleId || 'the tower site'));
      if (M.cef.length) gaps.push({ k: 'cef', icon: 'i-cef', line: `CEF plan: not made yet for ${at}.`, solo: `${at} ${M.cef.length === 1 ? 'has' : 'have'} no CEF plan yet.` });
      if (M.spl) gaps.push({ k: 'spl', icon: 'i-splice', line: 'Splicing details: not made yet.', solo: 'The cables have no splicing details yet.' });
      else if (M.cab && spliceStarted(name)) { try { const r = await splReady(name), q = splTodo(r); if (r.st === 'open' || r.st === 'fix') gaps.push({ k: 'spl', open: r.left || r.fix || 1, icon: 'i-splice', line: `Splicing details: ${q}.`, solo: `${q[0].toUpperCase()}${q.slice(1)}.` }); } catch (e) { LOG.warn('export.one.state', errInfo(e)); } } // (questions left, or a size or fibers to fix: not finished)
    }
    if (gaps.length) {
      const g = gaps[0], solo = gaps.length === 1, open = gaps.some((x) => x.open);
      const title = solo ? (g.open ? 'Splicing details not finished' : g.k === 'cef' ? 'No CEF plan yet' : 'No splicing details yet') : 'Two plans not ready';
      const B = solo ? [{ label: g.open ? 'Finish it now' : 'Make it now', value: g.k, primary: true, icon: g.icon }, { label: g.open ? 'Export as it is' : 'Export without it', value: 'go', icon: 'i-pdf' }, { label: 'Cancel', value: '' }]
        : [...gaps.map((x, i) => ({ label: x.k === 'cef' ? 'Make the CEF plan' : x.open ? 'Finish the splicing details' : 'Make the splicing details', value: x.k, primary: !i, icon: x.icon })), { label: open ? 'Export as it is' : 'Export without them', value: 'go', icon: 'i-pdf' }, { label: 'Cancel', value: '' }];
      LOG.info('export.one.ask', { gaps: gaps.map((x) => x.k + (x.open ? '-open' : '')).join(',') });
      const v = await ask(title, `${solo ? g.solo : gaps.map((x) => x.line).join('\n')}\n\n${solo ? (g.open ? 'Finish it now, or export the PDF as it is.' : 'Make it now, or export the PDF without it.') : open ? 'Make them now, or export the PDF as it is.' : 'Make them now, or export the PDF without them.'}`, B);
      if (v === 'cef' || v === 'spl') { onePending = name; const ok = v === 'cef' ? await cefOpen(name, { pin: M.cef[0].id }) : await spliceOpen(name); if (!ok) onePending = ''; return; }
      if (v !== 'go') return;
    }
    if (!(await creditGate('dxf'))) return; // (the plan is drawn on the template, as Export DXF draws it)
    oneSkip = { cef: M.cef.map((p) => recName(p) || p.poleId || 'the tower site'), spl: !!M.spl };
    try { await exportPlanDxf(pts, { one: true }); } finally { oneSkip = null; }
  }, 'Export failed'));

  /* beta 4.1 (MarkT): on a computer the map tools are panels on the right; the map's round buttons and its summary line move clear of an open panel */
  { const RP = ['routeBar', 'rtBar', 'visitCard', 'fixPanel', 'photoPane'].map((k) => $(k)).filter(Boolean);
    let rpZ = 540; // the panel opened last lies on top (e.g. Photos opened while the cable route is open)
    const rpSync = (muts) => { const dk = deskOn(); if (Array.isArray(muts)) muts.forEach((m) => { const el = m.target; if (dk && el && !el.hidden) { rpZ = rpZ >= 900 ? 541 : rpZ + 1; el.style.zIndex = String(rpZ); } }); if (!dk) RP.forEach((el) => { el.style.zIndex = ''; }); document.body.classList.toggle('rpanel', dk && RP.some((el) => !el.hidden)); };
    if (window.MutationObserver) { const mo = new MutationObserver(rpSync); RP.forEach((el) => mo.observe(el, { attributes: true, attributeFilter: ['hidden'] })); }
    if (deskMQ) { if (deskMQ.addEventListener) deskMQ.addEventListener('change', rpSync); else if (deskMQ.addListener) deskMQ.addListener(rpSync); } rpSync(); }
  /* beta 4.1 (MarkT): every photo of the open project in a panel on the right (on a computer); a click opens its pin */
  let ppxUrls = [], ppxFor = '';
  function ppxClose() { $('photoPane').hidden = true; ppxUrls.forEach((u) => URL.revokeObjectURL(u)); ppxUrls = []; $('ppxGrid').innerHTML = ''; $('photosBtn').setAttribute('aria-pressed', 'false'); ppxFor = ''; }
  function ppxList() {
    const L = [];
    projPoints().forEach((p) => {
      photosOf(p).forEach((x, i) => { if (x && x.pid) L.push({ p, pid: x.pid, label: x.label && x.label !== 'Photo' ? x.label : i ? 'Photo' : 'Overview' }); });
      (p.defs || []).forEach((d) => [['pid', 'As found'], ['afterPid', 'After the fix'], ['verifyPid', 'Verified']].forEach(([k, t]) => { if (d && d[k]) L.push({ p, pid: d[k], label: t }); }));
    });
    return L;
  }
  function ppxOpen() {
    const L = ppxList(), g = $('ppxGrid'), top = $('photoPane').scrollTop; g.innerHTML = ''; ppxUrls.forEach((u) => URL.revokeObjectURL(u)); ppxUrls = []; ppxFor = S.project;
    $('ppxN').textContent = L.length ? String(L.length) : ''; $('ppxHint').textContent = L.length ? `Every photo of ${S.project}. Click one to open its pin.` : 'No photos in this project yet.';
    const io = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); e.target._load(); } }), { root: $('photoPane'), rootMargin: '400px' }) : null;
    L.forEach((x) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'ppxi'; b.dataset.id = String(x.p.id); b.dataset.pid = String(x.pid);
      const img = document.createElement('img'); img.alt = ''; const c = document.createElement('span'); c.className = 'ppxc'; const nm = document.createElement('b'); nm.textContent = recName(x.p) || elemOf(x.p); const lb = document.createElement('small'); lb.textContent = x.label; c.append(nm, lb); b.append(img, c);
      b._load = () => dbGet('photos', x.pid).then((ph) => { const bl = ph && (ph.thumb || ph.clean); if (bl) { const u = URL.createObjectURL(bl); ppxUrls.push(u); img.src = u; } else b.classList.add('none'); }).catch(() => b.classList.add('none'));
      b.addEventListener('click', () => guard(() => openEditorFor(x.p.id), 'The record did not open'));
      g.appendChild(b); if (io) io.observe(b); else b._load();
    });
    $('photoPane').hidden = false; $('photosBtn').setAttribute('aria-pressed', 'true'); $('photoPane').scrollTop = top;
  }
  function ppxRefresh() { if (!$('photoPane').hidden) { if (ppxFor === S.project && deskOn()) ppxOpen(); else ppxClose(); } }
  $('photosBtn').addEventListener('click', () => ($('photoPane').hidden ? ppxOpen() : ppxClose())); $('ppxClose').addEventListener('click', ppxClose);
  window.__polecam = { geoStamp: (...a) => geoStamp(...a), win: () => WIN.state(), lit: { set: (q) => lkSet(q), ways: () => lkWays(), q: () => (lk ? lk.q : null), segs: () => (lk ? lk.segs.map((s) => ({ fids: s.fids, ids: s.ids })) : []), lines: () => (drw && drw.ph && drw.ph.odnLines) || [], fids: () => (drw && drw.R && drw.R.fib ? drw.R.fib.list.map((f) => [f.n, fidOf(f)]) : []) }, odn: { design: () => (odl ? { how: odl.how, max: odl.max, out: Object.keys(odl.out), roads: odl.roads.length, lines: odl.lines.length, why: odl.R.why || '', n: odl.R.n, more: odl.R.more || 0, runs: odl.R.runs, boxes: odl.R.boxes || [], away: odl.R.away, notes: odl.R.notes, poles: (odl.R.poles || []).map((x) => ({ ...x })) } : null), designStart: (h) => odlStart(h), tree: (n) => odnTree(n), names: () => cabNames(S.project), sync: () => odnSync('change'), open: () => odnOpen(), put: (o) => odnPut(o), say: () => odnSay(S.project), areas: (n) => JSON.parse(JSON.stringify(arList(n))), area: () => (arPick ? { k: arPick.k, id: arPick.id, nap: arPick.nap, n: arPick.pts.length, pts: arPick.pts.map((p) => p.slice()), surf: arPick.surf, bad: arPick.bad ? arPick.bad.why : null, bar: $('arBarT').textContent } : null), areaStart: (o) => arStart(o) }, boxKinds: { filter: (k, L) => boxNew(k, L), list: () => boqList('napType'), admin: () => renderAdmLists() }, admPages: { openFor: (id) => admOpenFor(id), page: () => admPg, changes: () => admChanges() }, invites: { hideKey: (k) => hideKey(k), lists: () => invLists, v10: () => sheetV10() }, /* ((beta 7.59, admin, invites) tests: Admin home and its pages; the invites) */ lists: { of: (k) => (k === 'details' ? detailItems() : k === 'insp' ? inspList() : k === 'prefix' ? poleTypes().filter((t) => !BUILTIN_TYPES.some((b) => b.p === t.p) && !t.own).map((t) => `${t.p} ${t.n}`) : boqList(k)), src: (k) => listSrc(k), defects: () => defChecklist(), defSrc: (c) => defSrc(c), cats: (el) => catsFor(el) }, /* ((beta 7.59, lists) tests) */ bin: { list: () => binList(), sweep: () => binSweep() }, /* ((beta 7.59, Recently deleted) tests) */ pfAuto: { back: () => pfAutoBack(), sort: () => pfAutoSort(), run: () => pfAutoRun(), info: (n) => pfAutoInfo(n), open: (id) => pfInfoOpen(id), tasks: (id) => pfTasksIn(id), draw: (n, t) => pfDraw(n, t), add: (id, pre) => !!atOpen(id, pre), links: () => ({ ...(S.phLinks || {}) }), shared: (pid) => phShared(pid, ''), del: (n) => deleteProject(n), photoUrl: async (id) => { const ph = await dbGet('photos', id).catch(() => null); if (!ph || !ph.clean) return ''; return new Promise((res) => { const fr = new FileReader(); fr.onload = () => res(String(fr.result || '')); fr.onerror = () => res(''); fr.readAsDataURL(ph.clean); }); }, /* ((beta 7.66, B7, B8) tests: Add a task; the photos one task shows by another's */ accKmz: async () => { try { return await b64Of(await buildAccKmz(accModel(), true)); } finally { busy(false); } }, stageFile: (b64, stage, name) => importStageFile(new File([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))], 'shared.kmz'), stage, null, name) /* (the PAT shared as a file, opened as New project opens it) */, shareFake: (o) => (pfShareFake ? pfShareFake(o) : null) /* (B10, tests: field partners as given and each send recorded, no mailbox server; 'read': the sends so far) */, overlay: () => (otherLayer ? otherLayer.getLayers().map((l) => ({ kind: l instanceof L.CircleMarker ? 'pole' : 'span', col: l.options.color, op: l.options.opacity })) : []) /* (B11: what the ticks draw, faded) */, color: (n) => ppColor(n) }, /* ((beta 7.66, B5) tests: Put them back (the flat list of 7.64), Sort into project folders, the app's filing */ photosPane: { open: () => ppxOpen(), close: () => ppxClose(), list: () => ppxList().map((x) => ({ id: String(x.p.id), pid: String(x.pid), label: x.label })) }, autoLoops: () => [...autoLoops(projPoints(), routeModel())], openEditorFor,
    /* v2.42.17 */ edTab: (k, f) => goEdTab(k, f), edTabs: () => edTabList(), edCur: () => (edTabsOn() ? edTab : ''), edMissing: () => edMissing().map((x) => `${x.req ? '!' : ''}${x.tab}:${x.k}`), edShow: (sel) => { const el = document.querySelector(sel), g = el && el.closest('#editor .edbody>[data-pane]'); if (g && edTabsOn()) goEdTab(g.dataset.pane); return !!g; }, /* v2.42.16 */ boqTable: () => boqTable(projPoints(), null), routeStats: () => { const R = routeModel(); updateRouteBar(R); return $('rbStats').textContent; }, get points() { return points; }, get S() { return S; }, drwSeq: () => (drw ? { n: drw.seq.size, max: Math.max(0, ...drw.seq.values()) } : null), get map() { return map; }, get pinMap() { return pinMap; }, get drw() { return drw; }, planRoads, get lastQr() { return lastQrText; }, get lastQrLink() { return qrLink; }, get lastQrFull() { return qrAlt ? qrAlt.full : qrLink; }, shortJoin, linkFromNative, openEditor, addEdPhoto, exportPhoto, showExport: (sel) => showExport(String(sel).replace(/^#/, '')), tilesFor, vicinityJpeg, vicinityFromRoads, closeDb: async () => (await idb()).close(), nativeWrite, grabGuideCrop, prepForOcr, ocrRun,
    packShare, unpackShare, importTeamText, readIdFrom, stackToLine, readStrip, checkQuality, makeStoredImages, poleTypes, LOG, selfTest, logReport,
    surveyQty, buildPmtiles, pmTileId, areaTiles, regionAt, regionSuggest, pmBuildUrls, PackSource, /* every pack at once */ packPicture, vicinityFromPack, roadsFromRoadPacks, adminFromRoadPacks, shownPacks, routeAdvice: () => routeAdvice(routeModel()), cloNeed: () => { cloMemo = null; return JSON.parse(JSON.stringify(cloNeed())); }, cloStretches: () => cloStretches(), cloForPage: () => cloForPage(), /* ((beta 7.59) Automatic closures) */ /* 2.44.7 */ risers: () => { routeModel(); return [...(riserAutoIds || [])]; }, renderPoles, persist, cloudSync: (f) => cloudSync(f), renderSig, // v2.42.12
    setDxfRows: (R, sel) => { setRows(R); if (sel != null) { S.exp.dxfRowSel = sel; persist(); } renderDxfMarks(); }, dxfRows: () => dxfRows(), // v2.42.14
    clamps: () => { const R = routeModel(), all = projPoints(); return Object.fromEntries(all.filter((p) => elemOf(p) === 'Pole').map((p) => [p.id, clampOf(p, R, all).join('+')])); }, // for testing (v2.39: the poles' clamps)
    /* v2.42.18 */ hw: () => { const R = routeModel(); return Object.fromEntries(projPoints().filter((p) => elemOf(p) === 'Pole').map((p) => [p.id, hwOf(p, R)])); }, filled: () => { const all = projPoints(), f = boqFilled(all); return Object.fromEntries(all.map((p) => [p.id, f(p) || {}])); },
    poleNums: () => Object.fromEntries([...poleNums(projPoints(), routeModel()).entries()]), setNumCfg: (c) => setNumCfg(c), route: () => { const R = routeModel(); return { total: R.total, cableTotal: R.cableTotal, spans: R.spans.map((s) => ({ ia: s.ia, ib: s.ib, runs: s.runs, len: s.len })) }; },
    mapPt: (lat, lon) => { const p = map.latLngToContainerPoint([lat, lon]), r = $('map').getBoundingClientRect(); return [r.left + p.x, r.top + p.y]; }, mapView: (lat, lon, z) => map.setView([lat, lon], z, { animate: false }), siteReq: () => siteReq(), adminOk: (e) => adminUserOk(e), jobsOf: (e) => jobsOf(e), shareProject: (n) => shareProject(n || S.project), apprText: () => apprText(), readApproval: (t, n) => readApproval(t, n || S.project),
    /* v2.42.19 */ boxMarks: () => (boxer ? boxer.marks.map((m) => ({ k: m.k, pts: m.pts ? m.pts.map(([x, y]) => [Math.round(x), Math.round(y)]) : null, raw: !!m.raw })) : null), boxSel: () => (boxer ? boxer.sel : null), pinOwn: () => pinOwnLines.map(({ pl, o }) => ({ to: o.id, ll: pl.getLatLngs().map((q) => [q.lat, q.lng]) })), pinCenter: () => { const c = pinMap.getCenter(); return [c.lat, c.lng]; },
    /* v2.42.21 */ routeTools: (on, pairs) => { rtTools = !!on; rtPairs = !!pairs; $('rbPairs').checked = rtPairs; if (rtPairs) rtFinish(true); routeRefresh(); const pts = projPoints(); if (on && pts.length > 1) map.fitBounds(L.latLngBounds(pts.map((p) => [p.lat, p.lon])), { paddingTopLeft: [40, 110], paddingBottomRight: deskOn() ? [40 + Math.round($('routeBar').getBoundingClientRect().width || 0), 120] : [40, Math.round(($('routeBar').getBoundingClientRect().height || 240) + 30)], maxZoom: 19, animate: false }); }, /* (Route tools open, linking by pairs: the route bar as before v2.42.21, for the earlier versions' tests) */ rtState: () => ({ fibAdd, fibAt, fibTouched, fibStartAt, fibNew, rtTools, rtPairs, pend: rtPend.map((q) => (points.find((p) => p.id === q.id) || {}).poleId), pop: rtPop, snap: snapPref(), snapM: snapM(), routeSel, pen: rtPenOn(), conf: rtConf && { id: rtConf.id, kind: rtConf.kind }, dragging: map.dragging.enabled(), draft: !!rtDraft, zoom: map.getZoom(), grab: rtGrab && { kind: rtGrab.kind, n: rtGrab.n, id: rtGrab.id, a: rtGrab.A, b: rtGrab.B, tid: rtGrab.tid, v: rtGrab.v }, grabN: rtGrabN(), handles: rtGrabLayer.getLayers().length }), /* v2.42.22 */ routePen: (on) => rtSetPen(!!on), routeTipDone: () => { S.routeTip = true; persist(); rtHint(''); }, snapSeq: (id, ll, su) => snapSeq(id, ll, su),
    /* v2.42.20 */ routeTap: (id) => routeTap(id), capLinks: () => capLinks(), /* v2.42.24 */ fibers: () => fibers(), setFibers: (F) => { setRoute(null, F); renderPoles(); }, fibState: () => ({ fibSel, fibAdd }), /* v2.42.26 */ edNeeds: () => edNeeds().map((x) => x.k), drwRuns: () => { if (!drw || !drw.hitL) return []; const cv = $('drawCanvas'), r = cv.getBoundingClientRect(), k = r.width / (cv.width || 1); return drw.hitL.map(({ n, lines }) => ({ n, lines: lines.map((L) => L.map(([x, y]) => [r.left + x * k, r.top + y * k])) })); }, drwSelRun: () => (drw ? drw.selRun : null),
    fibModel: () => { const R = routeModel(); return { list: R.fib ? R.fib.list.map((f) => ({ n: f.n, len: f.len, spans: f.spans, gaps: f.gaps, ex: !!f.ex, path: f.path, side: fibSide(f, fibers(), R.fib.by), from: fibEnd(f, 'from', R.fib.by), to: fibEnd(f, 'to', R.fib.by) })) : [], cableTotal: R.cableTotal, total: R.total, spans: R.spans.map((s) => ({ ia: s.ia, ib: s.ib, from: s.from, to: s.to, lanes: s.lanes.map((f) => f.n), fibers: s.fibers.map((f) => f.n), runs: s.runs, cable: s.cable })) }; },
    fibLoops: () => { const LA = autoLoops(projPoints(), routeModel()); return LA.fib ? { n: LA.fib.n, nAuto: LA.fib.nAuto, list: [...LA.fib.list.entries()].map(([id, E]) => [(points.find((p) => p.id === id) || {}).poleId, E.map((e) => [e.n, e.cab, e.len, e.why])]) } : null; },
    fibHw: (pid) => { const p = points.find((x) => x.poleId === pid); return p ? hwOf(p, routeModel()) : null; },
    fibQty: () => surveyQty(projPoints()).rows, boqRows: () => { const P = projPoints(), fb = boqFilled(P); return [...boqGroups(P, fb).groups.values()].map((g) => [g.item, g.size, g.forWhat, g.qty]); },
    /* (beta 7.61, C) the BOQ export's table: its rows, its notes (the splicing rows left out said); boqTable (above) is the table as it was */ boqOut: async () => { await splBoqLoad(S.project); const T = boqTable(projPoints(), await boqPlan()); return { rows: T.rows.map((r) => r.cells.slice(0, 4)), notes: T.notes.map((n) => n.t), splMiss: !!T.splMiss }; },
    /* v2.42.28 */ mxGroups: () => mxGroups().map((g) => ({ k: g.k, name: g.name, n: g.n, kind: g.kind })), mxTick: (k, m) => { const g = mxGroups().find((x) => x.k === k || x.name === k); if (g) mxToggle(g, m); return !!g; }, openPlanSet: () => openPlanSet(), openStyle: (t, sec) => openStyle(t, sec), plStdDiff: () => plStdDiff(), plNoticeShow: () => plNoticeShow(true), /* beta 6.7 (UX step 4) */ setWhat: (on) => setWhat(!!on, false), ppOpen: (n) => ppOpen(n),
    /* v2.42.27 */ ask: (t, x, b) => ask(t, x, b), hl: () => hlId, paneOn: () => document.body.classList.contains('deskpane'), otherN: () => (otherLayer ? otherLayer.getLayers().length : 0), drwView: () => (drw && drw.view ? { ...drw.view, w: $('drawCanvas').width, h: $('drawCanvas').height } : null),
    fibLanes: () => fibLayer.getLayers().map((l) => (l.getLatLngs ? { ll: l.getLatLngs().map((q) => [q.lat, q.lng]), color: l.options.color, w: l.options.weight, op: l.options.opacity, dash: l.options.dashArray || '' } : { arrow: true })), kmzFibers: () => kmzFibers(),
    packs: { here: (lat, lon) => { const h = packsHere(lat, lon); return h ? { reg: h.reg, road: { have: h.road.have, get: h.road.get && h.road.get.name }, map: { have: h.map.have, get: h.map.get && h.map.get.name } } : null; }, regions: (p) => packRegions(p), pop: () => (pkpNow ? { reg: pkpNow.reg, list: pkpNow.list.map((p) => p.name) } : null), check: () => packPopCheck(), index: () => loadPackIndex(), prog: () => Object.fromEntries(packProg), get: (name) => { const p = packCatalog().find((x) => x.name === name); if (p) startPackDl(p); return !!p; } }, // beta 3.8 (tests)
    style: { scene: (sn) => { if (sn) DSP.setScene(sn); return DSP.stats(); }, compact: () => DSP.compact(), pl: () => plStyle(), set: (part, k, v) => setPl(part, k, v), /* ((beta 7.66) tests) */ pick: (k) => DSP.pick(k), picked: () => DSP.picked(), sceneNow: () => DSP.scene() }, // beta 3.8 (tests; beta 4.3: pick)
    folder: { links: () => folderLinks(), rows: (n) => siteInfoRows(n || S.project) }, // beta 3.8 (tests)
    own: { groups: () => { const g = coopGroups(); return { first: g.first, more: g.more, town: !!g.town }; }, place: () => coopPlaceText(), info: () => (S.cloud ? coopInfoText(S.cloud) : ''), owners: () => ownerChoices(), coops: () => coopChoices(), area: () => { const a = coopArea(); return a ? { ...a } : null; }, sheet: () => sheetCoops().map((c) => c.n), regionKey, townKey, first: () => coopFirstNote(), use: () => JSON.parse(JSON.stringify(S.ownUse || {})), kept: () => (S.myCoops || []).slice() }, // v2.43.0 (tests)
    ph: { setOf: (n) => JSON.parse(JSON.stringify(phSetOf(n || S.project))), n: (n) => phN(n), doc: (k, n) => phDoc(k, n), mine: () => phMine() }, // beta 3.5 (tests)
    team: { patchS: (o) => { Object.assign(S, o); persist(); }, sync: () => cloudSync(true), load: () => tmLoad(), render: () => renderTeam(), on: () => tmOn(), ver: () => tmVerified(), state: () => JSON.parse(JSON.stringify({ mbx: S.mbx || null, teamMe: S.teamMe || null, snap: S.teamSnap || null })), beta: () => ({ BETA, APP_NAME, VER_LABEL }), mbx: mbxTestHooks }, sendFile: (blob, name, type) => shareFile(blob, name, type) }; // v2.43 (beta 2: mbx); beta 3.7: sendFile (tests)
  window.__polecam.pfold = { list: () => JSON.parse(JSON.stringify(pfList())), of: (n) => PF.folderOf(pfList(), S.meta || {}, n), add: (name, parent) => { const r = PF.add(pfList(), name, parent || '', `pf${uid()}`); persist(); pfRefresh(); return r; }, move: (keys, parent, before) => pfMove(keys, { parent: parent || '', before: before || null }, 'test'), state: () => ({ sel: [...pfSel], clip: pfClip ? pfClip.keys.slice() : null, selMode: pfSelMode, drag: pfDnd.on, armed: pfDnd.armed }), rows: (id) => [...$(id || 'taskList').querySelectorAll('[data-pf]')].map((r) => `${'  '.repeat(+r.style.getPropertyValue('--d') || 0)}${r.dataset.pf}`), metaOut: (n, pre) => pfMetaOut(n, pre || '') }; // ((beta 7.57, project folders) tests: the folders, where a project is, the rows listed, what is picked or cut)
  /* v2.44 beta 4.0 (tests): CEF-Plan. frame(): the editor's window; put(): a made-up plan; keep(): a made-up photo in the photo store */
  window.__polecam.vicinity = async (o) => { const v = await vicinityJpeg(+o.E, +o.N, +o.size, o.zone || S.zone, !!o.south, null, o.street ? null : SAT_SOURCE, o.zCap || 0); if (!v || !v.jpg) return null; let s = ''; for (let i = 0; i < v.jpg.length; i += 0x8000) s += String.fromCharCode.apply(null, v.jpg.subarray(i, i + 0x8000)); return { b64: btoa(s), px: v.px, z: v.z, sat: !!v.sat }; }; // beta 4.3 (tests)
  window.__polecam.newAt = (o) => openEditor({ mode: 'new', element: (o && o.element) || 'Pole', lat: +o.lat, lon: +o.lon, source: 'map', takenAt: new Date().toISOString() }); // beta 4.3 (tests): a new record with no photo
  /* beta 6.7 (tests) */ window.__polecam.drwEdit = (on) => drwEditSet(!!on);
  window.__polecam.tpl = { list: () => JSON.parse(JSON.stringify(tplList())), seedText: (n) => seedText(n), look: () => tplLookOf(), client: () => tplClientNow(), review: () => (TPR ? JSON.parse(JSON.stringify(TPR.map)) : null), // ((beta 7.15, Client templates) tests)
    // ((stage 11, templates) tests: the testing templates, Use them, the admin, the published one's details, a download's text, the CEF template a plan gets)
    test: () => JSON.parse(JSON.stringify(S.tplTest || {})), testText: (k) => tplTestText(k), testFor: (k) => !!tplTestFor(k), use: (on) => { S.tplTestUse = !!on; persist(); tplTestChanged(); }, admin: () => tplAdminOk(), tag: (...k) => tplTestTag(...k),
    pub: () => ({ geo: S.dxfSeed ? JSON.parse(JSON.stringify(S.dxfSeed)) : null, cef: S.cefSeed ? JSON.parse(JSON.stringify(S.cefSeed)) : null }), seedId: () => seedId(),
    down: async (k, w) => { if ((k || 'geo') === 'geo') { const P = w === 'test' ? (S.tplTest || {}).geo : S.dxfSeed, t = w === 'test' ? await tplTestText('geo') : ((await dbGet('packs', SEED_KEY).catch(() => null)) || {}).text; return t ? tplDownGeo(t, (P && P.name) || 'Company template') : null; } const t = w === 'test' ? await tplTestText('cef') : await cefSeedText(); return cefTplDownText(t, w === 'test' ? ((S.tplTest || {}).cef || {}).name : (S.cefSeed || {}).name); } };
  window.__polecam.cefTpl = { now: async (n) => { const t = await cefTplNow(n); return { kind: t.kind, name: t.name, size: t.text.length, note: t.note, ...(t.test ? { test: true } : {}) }; }, seedText: () => cefSeedText(), info: () => (S.cefSeed ? JSON.parse(JSON.stringify(S.cefSeed)) : null), id: () => cefSeedId(),
    store: (text, name) => storeCefSeed(text, name, 'file'), get: () => downloadCefSeed(true), complete: async (text) => (await cefKit()).complete(text, await cefGeneric(), window.GeDxfTpl), admin: () => tplAdminOk() }; // ((templates, company CEF template) tests; (stage 11, templates) admin: who sets the templates)
  window.__polecam.drwEd = () => ({ on: drwEd, handles: (drw && drw.edH ? drw.edH : []).map((h) => { const r = $('drawCanvas').getBoundingClientRect(); return { x: r.left + h.x, y: r.top + h.y, r: h.r, n: h.n, a: String(h.a), b: String(h.b) }; }), site: drwSiteArm ? drwSiteArm.kind : null, selRun: drw ? drw.selRun : null, n: drw ? drw.items.length : 0 });
  /* (beta 7.8, Drawing photos) for tests: the plan's photo places of the preview (report.photoAt), whether one is being made, and the frames drawn
     (each one's centre and size in page pixels, its turn), the pins kept, and where a point stands as the Drawing draws it (metres) */
  window.__polecam.drwPh = () => { if (!drw) return null; const r = $('drawCanvas').getBoundingClientRect(), d = window.devicePixelRatio || 1;
    return { busy: !!drw.phBusy, row: drw.ph ? drw.ph.row : null, at: drw.ph ? JSON.parse(JSON.stringify(drw.ph.at)) : null, notes: drw.ph ? drw.ph.notes : [], sc: drw.view ? drw.view.sc / d : 0, sel: drw.selPh || null, pins: JSON.parse(JSON.stringify(pmeta(drw.project).phPin || {})),
      frames: (drw.phHit || []).map((H) => ({ id: H.id, x: r.left + H.cx / d, y: r.top + H.cy / d, w: H.w / d, h: H.h / d, rot: H.rot, warn: !!H.warn })), xy: Object.fromEntries(drw.items.map((it) => [String(it.p.id), it.xy])) }; }; // ((beta 7.10, Plan kept) warn: outlined, across a sheet's edge)
  /* (beta 7.10, Drawing labels) for tests: the plan's movable items (report.movable) where they are drawn now (their box in page pixels: centre, size, turn), the
     one tapped, the one dragged, the pins kept, the items lifted off the plan (moved since it was made) and the Undo steps of this project */
  window.__polecam.drwMv = () => { if (!drw) return null; const r = $('drawCanvas').getBoundingClientRect(), d = window.devicePixelRatio || 1, M = drw.view ? drwMvs() : [], PL = drw.ph && drw.ph.plan, sc = drw.view ? drw.view.sc : 1; // ((beta 7.12) the Drawing being made again (no view yet): no items)
    const LS = drw.ph && drw.ph.list, HF = new Map(); if (LS && LS.et) for (let k = 0; k < LS.et.length; k++) if (LS.et[k] === 2) (HF.get(LS.own[k]) || HF.set(LS.own[k], []).get(LS.own[k])).push({ c: String(LS.styles[LS.items[4 * k + 1]].c).toUpperCase(), b: [...LS.boxes.subarray(4 * k, 4 * k + 4)] }); // ((beta 7.30, text highlight) the fills behind texts in the list shown: each one's colour and box
    return { items: M.map((m, i) => { const B = drwMvBox(m, i), [x, y] = drwPx([B[0], B[1]]); return { id: m.id, kind: m.kind, how: m.how, x: r.left + x / d, y: r.top + y / d, w: B[2] * sc / d, h: B[3] * sc / d, deg: B[4], box: B, anchor: m.anchor, cut: drwMvCut(m, i), name: drwMvName(m), with: m.with || [], handles: m.handles.length,
      ...(m.hl || HF.has(i) ? { hl: m.hl ? m.hl.c || null : null, fills: HF.get(i) || [] } : {}), // ((beta 7.30) its highlight (report.movable hl) and its fills drawn
      ...(m.paths ? { paths: m.paths, can: { ...(m.can || {}) } } : {}), // ((beta 7.26, grid and reference items) a reference line's or area's parts (model metres)
      ...(m.kind === 'towerarrow' ? { arrow: { ...JSON.parse(JSON.stringify(m.arrow || {})), page: drwArwCurve(drwArwNow(m)).map((q) => { const [px, py] = drwPx(q); return [r.left + px / d, r.top + py / d]; }) } } : {}) }; }), // ((beta 7.25, tower arrow) its curve as drawn now, in page pixels
      sel: drw.mvSel || null, drag: drw.mvDrag ? { id: drw.mvDrag.id, arw: drw.mvDrag.arw || null, line: drw.mvDrag.line || null, dx: drw.mvDrag.dx / d, dy: drw.mvDrag.dy / d, ...((() => { const Z = drw.mvDrag.snap || drw.mvDrag.nend; return Z ? { ends: (Z.ends || []).map((x) => ({ q: x.q, why: x.why, n: x.n, on: x.on })), end: Z.end ? { q: Z.end.q, why: Z.end.why, n: Z.end.n, on: Z.end.on } : null } : {}; })()), lines: (drw.mvDrag.lines || []).map((L) => [L[0], L[1] / d]), kbd: !!drw.mvDrag.kbd } : null, phDrag: drw.phDrag ? { id: drw.phDrag.id, dx: drw.phDrag.dx / d, dy: drw.phDrag.dy / d, lines: (drw.phDrag.lines || []).map((L) => [L[0], L[1] / d]) } : null, nudge: drw.nudge ? { ...drw.nudge } : null, /* ((beta 7.21, editing aids) a drag's guides (axis, at: page pixels from the plan's corner), a burst of nudges) */ pins: Object.fromEntries(PIN_KEYS.map((k) => [k, JSON.parse(JSON.stringify(pmeta(drw.project)[k] || {}))])),
      lifted: PL && PL.lifted ? [...PL.lifted].map(([i, L]) => ({ id: M[i] ? M[i].id : i, off: L.off.slice() })) : [], undo: drwUndoStack.filter((u) => u.project === drw.project).map((u) => u.what), redo: drwRedoStack.filter((u) => u.project === drw.project).map((u) => u.what), own: PL && PL.own ? PL.own.length : 0,
      undoBtn: { hidden: $('drawUndo').hidden || $('drawUndo').disabled || $('drawIcons').hidden }, info: $('drawInfo').hidden ? null : $('drawInfo').textContent, // ((beta 7.12, Drawing edit) Undo in the row: not offered (greyed) with nothing to take back)
      sels: drwSels(), tools: Object.fromEntries(TOOL_KEYS.map((k) => [k, JSON.parse(JSON.stringify(pmeta(drw.project)[k] || {}))])), more: !!drw.tbMore, all: !!drw.tbAll, // ((beta 7.11, Drawing tools) the selection, what the tools keep, Select more, All like it)
      hdl: (drw.hdl || []).map((h) => ({ kind: h.kind, k: h.k, id: h.id, x: r.left + h.x / d, y: r.top + h.y / d })), hDrag: drw.hDrag ? { ...drw.hDrag, S: undefined } : null, frame: drw.hdlF ? { x: r.left + drw.hdlF.cx / d, y: r.top + drw.hdlF.cy / d, hw: drw.hdlF.hw / d, hh: drw.hdlF.hh / d } : null, cursor: $('drawCanvas').style.cursor || '' }; }; // ((beta 7.21, editing aids) a corner's k; the box round what is selected; the pointer's look
  /* (beta 7.11, Drawing tools) for tests: the toolbar (shown, where, its tools shown with their state and place in page pixels), an item's can, tip, span and
     each lifted item's look (moved, turned, sized, colour, font), the pole a point is drawn at */
  window.__polecam.drwTb = () => { const tb = $('drawTb'), R = (el) => { const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height, top: b.top, bottom: b.bottom, left: b.left, right: b.right }; };
    return { hidden: tb.hidden, at: drw ? drw.tbAt || 'top' : null, rect: tb.hidden ? null : R(tb), tools: [...tb.querySelectorAll('[data-a]')].filter((b) => !b.classList.contains('drwtbsep') && b.id !== 'drawTbPal' && b.id !== 'drawTbHl').map((b) => ({ a: b.dataset.a, hidden: b.hidden, pressed: b.getAttribute('aria-pressed'), disabled: !!b.disabled, seg: b.classList.contains('drwtbseg') ? [...b.querySelectorAll('button')].map((x) => ({ v: x.dataset.v, pressed: x.getAttribute('aria-pressed'), ...R(x) })) : null, ...(b.hidden || tb.hidden ? {} : R(b)) })),
      pal: $('drawTbPal').hidden ? null : [...$('drawTbPal').querySelectorAll('button')].map((b) => ({ v: +b.dataset.v, pressed: b.getAttribute('aria-pressed'), ...R(b) })), sw: $('drawTbSw').style.background,
      hl: $('drawTbHl').hidden ? null : [...$('drawTbHl').querySelectorAll('button')].map((b) => ({ v: b.dataset.v, pressed: b.getAttribute('aria-pressed'), ...R(b) })), hlc: tb.querySelector('[data-a="hl"]').style.getPropertyValue('--hlc'), // ((beta 7.30) Highlight's palette, its colour now
      name: $('drawTbN').title, main: tb.dataset.main ? tb.dataset.main.split(' ').filter(Boolean) : [], onBar: [...$('drawTbMain').querySelectorAll('[data-a]')].map((b) => b.dataset.a), xopen: tb.classList.contains('xopen'), more: tb.classList.contains('xopen') ? { ...R($('drawTbMore')), groups: [...$('drawTbMore').querySelectorAll('.drwtbg')].filter((g) => !g.hidden).map((g) => ({ g: g.dataset.g, title: g.querySelector('b').textContent, tools: [...g.querySelectorAll('.drwtbgb > [data-a]')].filter((b) => !b.hidden).map((b) => b.dataset.a) })) } : null }; }; // ((beta 7.21, editing aids) the bar's name, its main tools, More open and its groups
  /* (beta 7.12, Drawing edit) for tests: the row of the Drawing's tools (shown, each tool: its name, caption, tip, pressed, greyed, place in page pixels; what it says; its tray),
     the text editor (open, its title, text, Automatic offered, Save greyed), a text or photo being added, the notes kept and those the plan shown has not drawn yet */
  window.__polecam.drwIco = () => { const R = $('drawIcons'), at = (el) => { const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height, top: b.top, bottom: b.bottom, left: b.left, right: b.right }; };
    const tl = (b) => ({ a: b.dataset.a, label: b.getAttribute('aria-label'), title: b.title, cap: (b.querySelector('span:last-child') || {}).textContent || '', icon: !!b.querySelector('svg.dpi use, .sw'), pressed: b.getAttribute('aria-pressed'), disabled: !!b.disabled, hidden: !(b.offsetWidth || b.offsetHeight), ...(b.offsetWidth || b.offsetHeight ? at(b) : {}) });
    return { hidden: R.hidden, rect: R.hidden ? null : at(R), tools: [...R.querySelectorAll('button[data-a]')].map(tl), say: $('drawIcoSay').textContent, pop: $('drawIcoPop').hidden ? null : { rect: at($('drawIcoPop')), tools: [...$('drawIcoPop').querySelectorAll('button[data-a]')].map(tl) },
      adding: drw && drw.add ? drw.add.kind : null, selWant: drw ? drw.selWant || null : null, tb: [...$('drawTb').querySelectorAll('button[data-a], .drwtbseg button')].map((b) => ({ ...tl(b), a: b.dataset.a || (b.closest('[data-a]') || {}).dataset.a, v: b.dataset.v || null })), xopen: $('drawTb').classList.contains('xopen') }; };
  /* (beta 7.13, Drawing fixes) for tests: the right-click menu (shown, its place in page pixels, each item: its tool, choice, words, name, icon, ticked, greyed, place) */
  window.__polecam.drwCtx = () => { const M = $('drawCtx'), R = (el) => { const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height, top: b.top, bottom: b.bottom, left: b.left, right: b.right }; };
    return { open: !M.hidden, rect: M.hidden ? null : R(M), focus: M.contains(document.activeElement) ? (document.activeElement.dataset.a || null) : null, items: M.hidden ? [] : [...M.querySelectorAll('button')].map((b) => ({ a: b.dataset.a, v: b.dataset.v || null, cap: (b.querySelector('span:last-child') || {}).textContent || '', label: b.getAttribute('aria-label') || '', title: b.title, role: b.getAttribute('role'), icon: ((b.querySelector('svg use') || {}).getAttribute ? b.querySelector('svg use').getAttribute('href') : null) || (b.querySelector('.sw') ? 'swatch' : null), checked: b.getAttribute('aria-checked'), disabled: !!b.disabled, ...R(b) })) }; };
  /* (beta 7.14, View / Edit; Changed by hand) for tests: the switch (shown, View or Edit, what it said and whether it said it this visit, the frame round the plan, its
     halves in page pixels; mode: View or Edit set as the switch sets it), the chip of what was changed by hand (shown, its numbers, words, place) and its list (open,
     each row: the element, its name, what was done, Show offered, Put back or Remove offered; Put all back offered) */
  window.__polecam.drwMode = (mode) => { if (mode && drw) drwModeSet(mode, 'test'); const R = (el) => { if (!el || !(el.offsetWidth || el.offsetHeight)) return null; const b = el.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width, h: b.height, top: b.top, bottom: b.bottom, left: b.left, right: b.right }; };
    return { on: drwModeOn(), mode: drw ? drw.mode : null, pressed: { view: $('drawModeView').getAttribute('aria-pressed'), edit: $('drawModeEdit').getAttribute('aria-pressed') }, said: $('drawModeSay').hidden ? null : $('drawModeSay').textContent, saidVisit: !!(drw && drw.modeSaid), frame: $('drawWrap').classList.contains('editing'), view: R($('drawModeView')), edit: R($('drawModeEdit')) }; };
  /* (beta 7.16, Permissions) for tests: where this user's permissions come from, what each feature says, the sheet's row kept, the list's,
     what waits to be written to the sheet, an export under way; the admin's editor (its switch, users and what was changed there). */
  window.__polecam.perm = () => ({ state: permState(), ok: Object.fromEntries(PERM_F.map((f) => [f.k, permOk(f.k)])), sheet: S.permSheet ? JSON.parse(JSON.stringify(S.permSheet)) : null,
    list: listPerms() ? JSON.parse(JSON.stringify(listPerms())) : null, pend: S.permPend ? JSON.parse(JSON.stringify(S.permPend)) : null, hold: !!permHold, admin: (() => { try { return permAdmin(); } catch (e) { return null; } })() });
  // ((beta 7.28, the full regression of 2.45.30) a function that keeps the team hooks of v2.43 (patchS, sync, load, render, on, ver, state, beta,
  // sendFile) as its own properties: beta 7.24's one replaced them, and every team regression (t2433c, t24333a–f, smoke21, t243a…) stopped at patchS)
  window.__polecam.role13 = { rulesOff: () => rule13Diff(), role: () => role13(), v13: () => sheetV13(), later: (s) => { clk13 += s * 1000; qr13Tick(); }, pass: () => !!admPass(), join: () => S.join13 || null, look: () => newLook13(), pol: () => pol(), setup: () => setupOn(), appr: () => apprText(), read: (t, n) => readApproval(t, n), open: async (c, pub, dep) => handleInvite(`${webBase() || 'https://example.test/'}#i=${dep || 'DEMO-TEMPLATES-SHEET-0001'}.${c}.${(await keyPrint(pub)).slice(0, 12)}`, true) }; // (beta 7.85) for the tests
  window.__polecam.beta = { test: TEST, store: STORE, web: () => webBase(), qr: (t, n, x) => showQr(t, n, x), send: (x, t) => shareText(x, t) }; // (beta 7.85) for the tests
  window.__polecam.joining = { open: (t, sw) => handleInvite(t, sw), redeem: () => redeemInvite0(false, true), valid: (b) => validTeam(b), org: () => (ORG ? { ...ORG } : null) }; // (beta 7.85) for the tests
  window.__polecam.team = Object.assign(() => JSON.parse(JSON.stringify({ snap: S.teamSnap || null, me: S.teamMe || null, join: S.joinRole || null, adminMe: S.adminMe || null })), window.__polecam.team); // (beta 7.24, team setup) for the tests
  window.__polecam.permDraft = () => { const D = admDraft && admDraft.perm; return D ? { on: D.on, sheet: D.sheet, sheetOn: D.sheetOn, users: Object.fromEntries([...D.users.entries()].map(([e, u]) => [e, { ...u, f: { ...u.f } }])), chg: [...D.chg] } : null; };
  window.__polecam.drwChg = () => { const ch = $('drawChg'), B = $('drawChgBox'), b = ch.getBoundingClientRect(), C = drw ? drwChgCount(drw.project) : null;
    return { shown: !ch.hidden && !!(ch.offsetWidth || ch.offsetHeight), moved: C ? C.moved : null, all: C ? C.all : null, n: $('drawChgN').textContent, text: ch.textContent.trim(), label: ch.getAttribute('aria-label'), rect: ch.hidden ? null : { x: b.left + b.width / 2, y: b.top + b.height / 2, left: b.left, right: b.right, top: b.top, bottom: b.bottom }, none: ch.classList.contains('none'),
      rows: C ? C.rows.map((r) => ({ id: r.id, kind: r.kind, name: drwChgName(r), what: drwChgWhat(r), moved: r.moved, did: [...r.did], rec: [...r.rec] })) : [], open: !B.hidden,
      list: B.hidden ? null : [...B.querySelectorAll('.chgr')].map((x) => ({ id: x.dataset.id, name: (x.querySelector('b') || {}).textContent, what: (x.querySelector('small') || {}).textContent, show: (() => { const q = x.querySelector('[data-c="show"]'); return q ? !q.disabled : null; })(), back: (() => { const q = x.querySelector('[data-c="back"]'); return q ? q.textContent : null; })() })), allBack: B.hidden ? null : !!B.querySelector('[data-c="all"]'),
      groups: B.hidden ? null : [...B.querySelectorAll('.chgg')].map((g) => ({ g: g.dataset.g, title: g.querySelector('h4').firstChild.textContent.trim(), ids: [...g.querySelectorAll('.chgr')].map((x) => x.dataset.id) })), slot: B.hidden ? null : !!B.querySelector('.chgf .chgslot[data-slot="rearrange"]') }; }; // ((beta 7.21, editing aids) its groups, the place kept at its foot
  window.__polecam.drwGuide = (k) => { if (k != null) drwGuideOpen(k, 'test'); const B = $('drawGuide'); return { open: !B.hidden, step: drwGuideK + 1, title: $('drawGuideT').textContent, text: $('drawGuideX').textContent, next: B.querySelector('[data-g="next"]').textContent, back: !B.querySelector('[data-g="back"]').hidden, off: !!S.drwGuideOff, pic: !!$('drawGuidePic').querySelector('svg') }; }; // ((beta 7.21, editing aids) for tests: the first-time guide
  window.__polecam.drwTxt = () => ({ open: !$('drawTxtBox').hidden, title: $('drawTxtTitle').textContent, sub: $('drawTxtSub').textContent, text: $('drawTxtArea').value, auto: !$('drawTxtAuto').hidden, saveOff: !!$('drawTxtYes').disabled, ok: $('drawTxtYes').textContent,
    fmt: drwFmt ? { shown: !$('drawTxtFmt').hidden, v: { ...drwFmt.v }, v0: { ...drwFmt.v0 }, scope: drwFmt.scope, scopeOk: drwFmt.scopeOk, pal: !$('drawTxtPal').hidden, wrapPrev: $('drawTxtWrapPrev').hidden ? null : [...$('drawTxtWrapLines').children].map((d) => d.textContent), fonts: [...$('drawTxtFont').options].map((o) => ({ v: o.value, t: o.textContent, g: (o.parentElement && o.parentElement.label) || '' })), // ((beta 7.14, Text editor) for tests: the format bar (as now, as opened), the fonts offered, the text box's look
      look: (() => { const t = $('drawTxtArea'), c = getComputedStyle(t); return { family: c.fontFamily, align: c.textAlign, weight: c.fontWeight, style: c.fontStyle, deco: c.textDecorationLine, lh: c.lineHeight, ws: c.whiteSpace, w: t.getBoundingClientRect().width, color: c.color }; })(), btn: Object.fromEntries([...$('drawTxtFmt').querySelectorAll('button[data-f]')].filter((b) => b.dataset.f !== 'pal').map((b) => [`${b.dataset.f}${b.dataset.v ? `:${b.dataset.v}` : ''}`, { pressed: b.getAttribute('aria-pressed'), disabled: !!b.disabled, hidden: !(b.offsetWidth || b.offsetHeight) }])) } : null });
  window.__polecam.drwNotes = () => ({ notes: drw ? JSON.parse(JSON.stringify(notesOf(pmeta(drw.project)))) : [], pend: drw ? (drw.notePend || []).slice() : [], made: drw && drw.ph && drw.ph.tools ? JSON.parse(JSON.stringify(drw.ph.tools.notes || null)) : null });
  window.__polecam.drwNotesSweep = () => drwNotesSweep();
  window.__polecam.drwCmd = () => (drwCmd ? drwCmd.state() : null); // ((beta 7.22, command line) tests: the line as it is now)
  window.__polecam.drwBox = () => ({ on: !!(drw && drw.boxOn), chip: !$('drawBoxOn').hidden, now: window.GeBox ? window.GeBox.now(document) : null, cursor: $('drawCanvas').style.cursor || '' }); // ((stage 32, item 91) tests: Box on, the box shown now
  window.__polecam.drwInBox = (p0, p1, mode) => drwInBox(p0, p1, mode); // ((stage 32, item 91) tests: what a box from p0 to p1 (plan metres) takes
  window.__polecam.drwCopyFree = (ids, d) => drwCopyFree(ids, d); // ((stage 32) tests: where copies moved by d land: d, or the free room nearest it ({ d, moved, full }))
  /* (beta 7.12, Drawing edit) for tests: what the plan shown draws of an item (its own items of the display list): its lines (each subpath's points in metres), how many texts and pictures */
  window.__polecam.drwOwn = (id) => { const P = drw && drw.ph, PL = P && P.plan, i = P && P.mvIdx ? P.mvIdx.get(id) : null; if (!PL || i == null || !PL.byOwn || !PL.byOwn.has(i)) return null;
    const { items: IT, subs: SB, pts: Pp } = PL.raw, o = PL.origin, out = { lines: [], texts: 0, images: 0 };
    for (const k of PL.byOwn.get(i)) { const kind = IT[4 * k]; if (kind === 3) { out.texts++; continue; } if (kind === 4) { out.images++; continue; } if (kind !== 0) continue;
      for (let q = IT[4 * k + 2]; q < IT[4 * k + 2] + IT[4 * k + 3]; q++) { const f = SB[3 * q], c = SB[3 * q + 1], L = []; for (let j = 0; j < c; j++) L.push([Pp[2 * (f + j)] + o[0], Pp[2 * (f + j) + 1] + o[1]]); out.lines.push(L); } }
    return out; };
  window.__polecam.drwMvItem = (id) => { const m = drw && mvById(id); if (!m) return null; const i = mvIx(id), PL = drw.ph.plan, L = PL && PL.lifted ? PL.lifted.get(i) : null; return JSON.parse(JSON.stringify({ ...m, handles: m.handles.length, canNow: canOf(m), lifted: L ? { off: L.off, xf: L.xf } : null, boxNow: drwMvBox(m, i) })); };
  window.__polecam.drwStamp = () => ({ now: drwStampNow(), made: [...drwStamps.entries()].map(([k, x]) => ({ key: k, ok: !!x.bm, w: x.bm ? x.bm.width : 0, h: x.bm ? x.bm.height : 0 })), queue: drwStampQ.length, busy: drwStampBusy, n: drwStampN, addr: drwStampLoc && drwStampLoc.map ? Object.fromEntries(drwStampLoc.map) : null });
  window.__polecam.drwSharpNow = () => [...drwBigs].map(([k, x]) => ({ key: k, w: x.bm ? x.bm.width : 0, h: x.bm ? x.bm.height : 0 })); // ((beta 8.0) tests: the photos made sharp)
  window.__polecam.drwStampCap = (n) => { if (n > 0) DRW_STAMPS = +n; return DRW_STAMPS; }; // ((beta 7.16, Fixes) tests: how many stamped photos are kept) // ((beta 7.16, Fixes) tests: the stamped photos of the preview)
  window.__polecam.edPhMarks = () => (ed ? { main: (ed.marks || []).length, photos: (ed.photos || []).map((x) => ({ pid: x.pid, label: x.label, n: (x.marks || []).length, origPid: x.origPid || '', old: x.old || 0, base: !!(ed.phMk && ed.phMk[x.pid] && ed.phMk[x.pid].base), baseNew: !!(ed.phMk && ed.phMk[x.pid] && ed.phMk[x.pid].baseNew) })), info: $('boxInfo').hidden ? '' : $('boxInfo').textContent } : null); // ((beta 7.16, Photo marks) tests: each photo's marks in the record open)
  window.__polecam.allPidsOf = (id) => { const r = points.find((p) => String(p.id) === String(id)); return r ? allPids(r) : null; }; // ((beta 7.16, Photo marks) tests: the photos a backup and a team share carry)
  window.__polecam.backupNames = async (n) => { try { return (await zipReader(await projectZip(n || S.project))).names; } finally { busy(false); } }; // ((beta 7.16, Photo marks) tests: the files of a project's backup)
  window.__polecam.drwPreviewWait = (ms) => { if (ms > 0) PH_WAIT = +ms; return PH_WAIT; }; // ((beta 7.16, Fixes) tests: how long the preview's worker is waited for)
  window.__polecam.drwJobTools = () => (drw && drw.ph ? JSON.parse(JSON.stringify(drw.ph.tools || null)) : null);
  /** ((beta 7.20, Drawing) tests) The preview's quick job (the last job with the Drawing's edits now, drwJobQuick) against the job planJob makes now: the same? (and whether the
   *  records and settings are as the last job's: key). The lifted items' look now (each: hidden, faded, its text drawn at once). */
  /* (beta 7.24, RTA strategy) for the tests: the choice, plan (b) as the app makes it (its points, links, RUNs, its route's spans), the Drawing's plan shown */
  window.__polecam.rta = { cfg: () => rhCfg(), save: (patch, pole) => rhSave(patch, pole), show: (k) => drwPlanAB(k), shown: () => (drw ? drw.plan || 'a' : null),
    planB: (kind) => inPlanB(() => { const R = routeModel(); return JSON.parse(JSON.stringify({ points: projPoints(), links: links(), fibers: fibers(), spans: R.spans.map((x) => ({ ia: x.ia, ib: x.ib, len: x.len, cable: x.cable })), nums: Object.fromEntries([...poleNums(projPoints(), R).entries()]), inB: !!planB })); }, kind),
    drawn: () => (drw ? drw.items.map((it) => ({ id: String(it.p.id), poleId: it.p.poleId || '', status: it.p.status || '', rtaOf: it.p.rtaOf != null ? String(it.p.rtaOf) : null, xy: it.xy })) : null), tap: (id) => drwPtTap(id, null),
    /* (beta 7.26, RTA plans editable) the plans' own Drawing edits (the project's own meta), the view in place (its plan), a store as the Drawing sees it now and as the project has it, a pole's proposed pole set */
    ed: () => JSON.parse(JSON.stringify((rhRealOf(S.project) || pmeta()).rtaEd || null)), view: () => (rhV ? rhV.k : null), seen: (k) => JSON.parse(JSON.stringify(pmeta()[k] === undefined ? null : pmeta()[k])),
    own: (k) => JSON.parse(JSON.stringify((rhRealOf(S.project) || pmeta())[k] === undefined ? null : (rhRealOf(S.project) || pmeta())[k])),
    /* (beta 7.27, proposed pole drag) where the Drawing draws a point now (plan metres: drwAt), whether the plan shown is the plan made (not a stand-in after a move) */
    at: (id) => { const it = drw && drwEdById(id); return it ? drwAt(it).slice() : null; }, made: () => !!(drw && drw.ph && drw.ph.sig && drw.ph.plan && !drw.phBusy), sc: () => (drw && drw.view ? drw.view.sc / (window.devicePixelRatio || 1) : null), poleSet: (id, patch) => rhPoleSet(id, patch), saved: () => JSON.parse(localStorage.getItem('polecam.settings')).meta[S.project] };
  window.__polecam.drwJobCheck = async () => { const C = drwJobC; if (!C || !drw) return null; const q = drwJobQuick(C), J = await planJob(projPoints(), { preview: true }), f = J.jobOf(J.SETS[0]), js = (x) => JSON.stringify({ ...x, date: 0 });
    return { quick: !!q, same: !!q && js(q) === js(f), key: C.key === drwJobKey(C.proj), diff: q ? Object.keys({ ...q, ...f }).filter((k) => JSON.stringify(q[k]) !== JSON.stringify(f[k])) : null }; };
  window.__polecam.drwLift = () => { const P = drw && drw.ph, PL = P && P.plan; if (!PL || !PL.lifted) return {}; return Object.fromEntries([...PL.lifted].map(([i, L]) => [P.mv[i] ? P.mv[i].id : i, { hide: !!(L.xf && L.xf.hide), ghost: !!(L.xf && L.xf.ghost), lines: L.xf && L.xf.lines ? L.xf.lines.slice() : null, off: L.off.slice() }])); };
  window.__polecam.drwCands = (x, y, mouse) => (drw ? drwCands({ clientX: x, clientY: y, pointerType: mouse ? 'mouse' : 'touch' }).map((c) => ({ ...c })) : null); // ((beta 7.11, Drawing tools) tests: what a tap there goes through)
  window.__polecam.shareMeta = (n) => JSON.parse(JSON.stringify(shareMeta(n || S.project))); // ((beta 7.11, Drawing tools) tests: what a project shares with the team)
  /** ((beta 7.24, Drawing edits shared)) tests: a project's share file (U: an update { n, full, since, sender, pts }) or backup as base64, its Drawing pack, its dates. */
  const b64Of = async (blob) => { const u = new Uint8Array(await blob.arrayBuffer()); let x = ''; for (let i = 0; i < u.length; i += 32768) x += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(x); };
  window.__polecam.drwShare = { zip: async (n, U) => { try { return await b64Of(await bundleZip([n || S.project], U ? { update: U } : undefined)); } finally { busy(false); } },
    backup: async (n) => { try { return await b64Of(await projectZip(n || S.project)); } finally { busy(false); } },
    pack: async (n, U) => JSON.parse(JSON.stringify(await drwPack(n || S.project, U || null))), dates: (n) => { drwStamp(); const m = pmeta(n || S.project); return JSON.parse(JSON.stringify({ at: m.drwAt || {}, gone: m.drwGone || {} })); } };
  window.__polecam.sat = { provider: (w) => { const l = [...satLayers].find((x) => x._which === (w || 'main')); return l ? l._prov || 'esri' : null; }, refresh: () => ttRefresh(), cfg: () => ttCfg(), // (beta 7.60, satellite close-ups) tests
    tail: () => (SAT ? SAT.keyTail(ttKey) : ''), view: (lat, lon, z) => map.setView([lat, lon], z, { animate: false }), pinView: (lat, lon, z) => (pinMap ? (pinMap.setView([lat, lon], z, { animate: false }), true) : false), zoom: () => map.getZoom(), base: (b) => setBase(b, true), renderTT: () => renderTT(), flush: () => flushMapUse() };
  window.__polecam.drwLL = (lat, lon) => { if (!drw || !drw.view) return null; const p = RT_DRW.pt([lat, lon]), r = $('drawCanvas').getBoundingClientRect(); return [r.left + p.x, r.top + p.y]; };
  window.__polecam.drwAtLL = (lat, lon) => { if (!drw || !drw.view) return null; const p = points.find((x) => x.project === drw.project && x.lat === lat && x.lon === lon), it = p && drw.items.find((i) => i.p.id === p.id), u = C.utmForward(lat, lon, drw.zone, lat < 0), [x, y] = drwPx(it ? drwAt(it) : [u.E, u.N]), r = $('drawCanvas').getBoundingClientRect(), d = window.devicePixelRatio || 1; return [r.left + x / d, r.top + y / d]; }; // (a point's place on the screen, as drawn: tests)
  window.__polecam.drwLook = (lat, lon, mpp, ox, oy) => { if (!drw || !drw.view) return; const d = window.devicePixelRatio || 1, cv = $('drawCanvas'), u = C.utmForward(lat, lon, drw.zone, lat < 0), sc = d / mpp; drw.view = { ...drw.view, sc, cx: u.E - ((ox == null ? cv.width / 2 / d : ox) * d - cv.width / 2) / sc, cy: u.N + ((oy == null ? cv.height / 2 / d : oy) * d - cv.height / 2) / sc }; drawDrawing(); };
  window.__polecam.drwPt = (id) => { const it = drw && drw.items.find((x) => String(x.p.id) === String(id)); if (!it) return null; const [x, y] = drwPx(drwAt(it)), r = $('drawCanvas').getBoundingClientRect(), d = window.devicePixelRatio || 1; return [r.left + x / d, r.top + y / d]; }; // ((beta 7.9, Drawing preview) where the Drawing shows it: where the plan draws it, while the plan is shown)
  /* (beta 7.9, Drawing preview) for tests: the plan shown or not, being made, the previews made (n: this one's), its display list's counts, the GEO sheets
     (report.grid.sheets) and the names drawn (in page pixels), what the last frame drew; px(E, N): a point in metres in page pixels;
     redraw(): the Drawing drawn again now (ms) */
  /** ((beta 7.21, fast edits)) The places kept with the open project's plan: its pointer (pmeta plLock), how many, whether the plan shown was made with them,
   *  how many moves were drawn on it at once (local), the shown plan's display list hash. */
  window.__polecam.planLock = (name) => { const proj = name || (drw && drw.project) || S.project, P = pmeta(proj).plLock || null, L = planLockNow(proj); return { meta: P ? { ...P } : null, n: L && L.at ? Object.keys(L.at).length : 0, mem: L === undefined ? 'not read' : !!L, locked: !!(drw && drw.ph && drw.ph.locked), local: drw && drw.ph ? drw.ph.local || 0 : 0, perf: drw && drw.ph ? drw.ph.perf || null : null }; };
  window.__polecam.planLockRead = async (name) => { const L = await planLockOf(name || S.project); return L ? JSON.parse(JSON.stringify(L)) : null; };
  window.__polecam.drwMvAt = (i) => { const m = drw && drw.ph && drw.ph.mv ? drw.ph.mv[i] : null; return m ? { id: m.id, kind: m.kind, hidden: !!m.hidden } : null; }; // ((beta 7.22, automatic) tests: an item by its index
  window.__polecam.drwTest = { sel: (ids) => { drwCmdSel(ids); return drwSels(); }, act: (a, v) => drwTbAct(a, v == null ? undefined : String(v)), move: (ids, d) => drwCmdMove(ids, d, true), seq: () => drawSeqSoon(), again: () => drwRecsShow() }; // ((beta 7.31, instant edits) tests: items selected by id, a toolbar tool used on them, moved as a drop moves them
  window.__polecam.drwAuto = (on) => (on == null ? drwAutoOn() : drwAutoSet(!!on, 'test')); window.__polecam.drwUpdateNow = () => drwUpdateNow('test'); // ((beta 7.22, automatic) tests
  window.__polecam.drwPlan = () => { if (!drw) return null; const P = drw.ph && drw.ph.plan, r = $('drawCanvas').getBoundingClientRect(), d = window.devicePixelRatio || 1;
    return { on: drwPlanOn(), want: !!drw.plWant, busy: !!drw.phBusy, made: drwPlanN, n: drw.ph ? drw.ph.n || 0 : 0, builds: drwBuildN, auto: drwAutoOn(), offLocal: drwOffLocal, offMade: drwOffMade, offMs: drwOffMs, onLocal: drwOnLocal, onMade: drwOnMade, loud: !!(drw.phBusy && drw.phLoud), again: !!phAgain, pending: !!(drwPhWait || phBuild || phAgain), say: $('drawRegenT').textContent, quiet: $('drawRegenT').classList.contains('quiet'), regenGrey: !!$('drawRegen').disabled, /* ((beta 7.31, instant edits) edits drawn at once with Automatic On, plans made for them; Making… (loud) or Updating… (quiet); one asked for while one is made */ valWait: !!drw.valWait, autoSay: $('drawAuto').hidden ? null : `${$('drawAuto').querySelector('span').textContent}${$('drawAuto').querySelector('button').hidden ? '' : ' · Update now'}`, /* ((beta 7.22, automatic) the plans made in the worker; Automatic; edits drawn at once with it Off, plans made for one) */ ms: drw.ph ? drw.ph.ms : 0, count: P ? { ...P.count } : null, K: P ? P.K : 0, sheet: P ? P.sheet : null, origin: P ? P.origin.slice() : null,
      sheets: drw.ph && drw.ph.grid ? JSON.parse(JSON.stringify(drw.ph.grid.sheets)) : null, gridOn: S.drawGrid !== false, gridDrawn: (drw.gridDrawn || []).map((x) => ({ ...x, x: r.left + x.x / d, y: r.top + x.y / d })), drawn: drw.planDrawn || null,
      regen: { hidden: $('drawRegen').hidden, disabled: $('drawRegen').disabled, say: $('drawRegenT').textContent }, chg: $('drawChg').hidden ? null : $('drawChg').textContent.trim(),
      perf: drw.ph && drw.ph.perf ? { ...drw.ph.perf } : null, keepHid: !!(drw.ph && drw.ph.keepHid), showHid: !!drw.showHid, kept: !!(drw.ph && drw.ph.kept), roadsUnder: drw.rkDrawn || 0 }; }; // ((beta 7.20, Drawing) where the plan shown's time went; Show hidden // ((beta 7.14, Changed by hand) the chip (7.9–7.13: phAll, the placed by hand chip))
  /* (beta 7.10, Plan kept) for tests: what is kept with a project's plan (the grid, the roads: each place's area, where they came from, when, how many), a display
     list's hash (the Drawing's plan; or the one dxfpdf.js's planList makes of a DXF and its report, on the page: an export's) */
  window.__polecam.refParse = parseKml; window.__polecam.odnKmz = () => (odnKmzNet(projPoints()) || {}).kml || ''; // ((beta 7.81) the tests)
  window.__polecam.refGeo = async (n) => { const g = await refGeoFor(n || S.project); return g ? { points: g.points.map((p) => ({ n: p.n, f: p.f, col: p.col || null, ic: p.ic || null, ...(p.odn ? { odn: { ...p.odn, el: !!p.x } } : {}) })), lines: g.lines.map((l) => ({ n: l.n, f: l.f, k: l.c.length, col: l.col || null })), polys: g.polys.map((a) => ({ n: a.n, f: a.f, k: a.c.length, holes: (a.h || []).length, col: a.col || null })), icons: Object.fromEntries(Object.entries(g.icons || {}).map(([k, v]) => [k, { w: v.w, h: v.h, type: v.type }])) } : null; }; // ((beta 7.24, houses and reference) tests: the reference as read)
  window.__polecam.planKept = async (n) => { const nm = n || S.project, m = pmeta(nm), K = await rkGet(nm).catch(() => null);
    return { grid: m.planGrid ? JSON.parse(JSON.stringify(m.planGrid)) : null, id: (m.planRoads || {}).id || null, roads: K ? K.parts.map((x) => ({ bb: x.bb, nb: x.nb, zone: x.zone, src: x.src, at: x.at, roads: x.roads.length, pois: x.pois.length, note: x.note, names: x.roads.map((r) => r.name), ...(x.houses ? { houses: x.houses.length, hsrc: x.hsrc } : {}) })) : null, ...(m.refPick ? { refPick: JSON.parse(JSON.stringify(m.refPick)) } : {}) }; }; // ((beta 7.14, Roads again) and the roads' names; (beta 7.24, houses and reference) their houses; the reference's picks)
  /* (stage 11, existing cable) tests: the project's existing cables; the one being drawn (its taps, step, busy); a tap on the map (lat, lon: as a finger
     there, snapped as the user's); the map's lines; the job's xcab; a pin's place on a cable */
  window.__polecam.clo = { sync: (why) => cloSync(why || 'route') }; // ((beta 7.63, G3-1) tests: the closures' auto-size as on opening ('open'), a route change ('route')
  window.__polecam.cefRiser = { sync: (n) => cefRiserSync(n || S.project), takes: (n) => { const T = cefTakes(n || S.project); return T ? { clos: T.clos, ug: T.ug, spans: [...T.spans] } : null; }, moved: (n) => cefMoved(n || S.project).map((x) => ({ plan: x.plan.id, pin: x.site.id, m: Math.round(x.m) })), engine: async (n) => { await splCefNeed(n || S.project); return !!splCefW; } }; // ((beta 7.61, E) tests
  window.__polecam.ppxN = () => ppxList().length; // ((beta 7.65) tests: every photo of the project, as the computer's old Photos panel listed them
  window.__polecam.pv = () => ({ open: !$('photoView').hidden, browse: !!pvSet, i: pvSet ? pvSet.i : -1, n: pvSet ? pvSet.L.length : 0, num: $('pvNum').textContent, cap: $('pvCap').textContent, sub: $('pvSub').textContent, hint: $('pvHint').textContent, img: !!$('pvImg').getAttribute('src'), ret: pvRet ? pvRet.from : '' }); // ((beta 7.65, photo flow) tests
  window.__polecam.cabNames = (n) => JSON.parse(JSON.stringify(cabNames(n || S.project))); // ((beta 7.65, F-b) tests: each RUN's cable name as the splicing names it (null: the pipeline not loaded)
  window.__polecam.cabLoad = (n) => splBoqLoad(n || S.project); // ((beta 7.65, F-b) tests: the pipeline loaded as before the Drawing and the exports
  window.__polecam.kmzFibKml = () => C.buildKml([], { project: 'TEST', photoIcons: {}, spans: routeModel().spans, fibers: kmzFibers() }); // ((beta 7.61, F) tests: the KMZ's cable lines as the export writes them
  window.__polecam.qtySheetRows = () => qtySheet(projPoints(), window.PoleReports.STYLES).rows.map((r) => r.map((c) => (c && typeof c === 'object' ? c.v : c))); // ((beta 7.61, F) tests: the BOQ file's Survey quantities sheet
  window.__polecam.planJobNow = async () => { if (!window.GeDxfTpl) await loadScript('dxftpl.js'); const J = await xNow(() => planJob(projPoints(), { preview: true })); return JSON.parse(JSON.stringify({ ...J.jobOf(J.SETS[0]), date: 0 })); }; // ((beta 7.61, F) tests: the plan's job as the export makes it (its date left out), to build its DXF and PDF in Node
  window.__polecam.exSheets = { of: (n) => exSheetsOf(n || S.project), scope: async () => { if (!window.GeDxfTpl) await loadScript('dxftpl.js'); const J = await xNow(() => planJob(projPoints(), { preview: true })); return { exs: J.EXS, ns: J.NS ? JSON.parse(JSON.stringify(J.NS)) : null }; } }; // ((stage 29) tests: Sheets for the existing cable, and the scope the plan gets
  window.__polecam.xc = { list: (n) => JSON.parse(JSON.stringify(xcList(n || S.project))), now: () => (XC ? JSON.parse(JSON.stringify({ c: XC.c, step: XC.step, sel: XC.sel, busy: XC.busy || 0, undo: XC.undo.length, redo: (XC.redo || []).length, was: !!XC.was })) : null), view: () => xcView, undo: () => xcUndo(), redo: () => xcRedo(), /* ((beta 7.19, existing cable) redo's count, Undo / Redo) */
    tap: (lat, lon) => xcTap(L.latLng(lat, lon)), start: (id, step) => xcStart(id ? xcList(S.project).find((c) => c.id === id) : null, step), ll: (id) => { const c = (XC && XC.c.id === id ? XC.c : null) || xcList(S.project).find((x) => x.id === id); return c ? xcLL(c) : null; }, // (the one being drawn or edited, else as kept)
    len: (id) => { const c = xcList(S.project).find((x) => x.id === id); return c ? xcLen(c) : null; }, job: (n) => JSON.parse(JSON.stringify(xcJob(n || S.project, S.zone))), nearest: (lat, lon, m) => { const h = xcNearest({ lat, lon }, m || 5); return h ? { id: h.id, d: h.d, lat: h.lat, lon: h.lon } : null; },
    lines: () => (xcLayer ? xcLayer.getLayers().filter((l) => l.getLatLngs && l.options.opacity > 0.5 && l.options.color === XC_COL).map((l) => ({ ll: l.getLatLngs().map((q) => [q.lat, q.lng]), dash: l.options.dashArray || '', w: l.options.weight })) : []), roadsGot: () => xcRC.map((x) => ({ src: x.src, roads: x.roads.length, none: !!x.none })), work: () => xcWork(),
    counts: () => { const R = routeModel(), Q = surveyQty(projPoints(), { loops: [] }); return JSON.parse(JSON.stringify({ spans: R.spans.length, total: R.total, cable: R.cableTotal, fib: R.fib ? R.fib.list.map((f) => [f.n, f.len]) : [], qty: Q.rows, links: pmeta().links || [], fibers: pmeta().fibers || [] })); },
    kmz: async () => { try { const z = await zipReader(await surveyKmzBlob(projPoints())); return new TextDecoder().decode(await z.get('doc.kml')); } finally { busy(false); } },
    backup: async () => { try { window.__xcZip = await projectZip(S.project); return window.__xcZip.size; } finally { busy(false); } }, restore: async () => { try { return !!(await restoreZip(window.__xcZip, { quiet: true, mode: 'replace' })); } finally { busy(false); } },
    del: (id) => xcDel(S.project, id), loose: () => loosePoles().map((p) => p.id),
    px: (lat, lon) => { const p = map.latLngToContainerPoint([lat, lon]), r = map.getContainer().getBoundingClientRect(); return [r.left + p.x, r.top + p.y]; }, look: (lat, lon, z) => map.setView([lat, lon], z || 19, { animate: false }) };
  /** ((beta 7.21, fast edits)) The plan shown's display list as plain arrays (or, given a DXF and its report, the one an export's makes), to compare item by item. */
  const planListPlain = (pl) => { if (!pl) return null; const raw = pl.raw || pl; return { pts: Array.from(raw.pts), subs: Array.from(raw.subs), items: Array.from(raw.items), own: raw.own || pl.own ? Array.from(raw.own || pl.own) : null, texts: (pl.texts || []).map((t) => [t.s, t.f, t.c, Array.from(t.m)]), images: (pl.images || []).map((im) => [im.name, Array.from(im.m)]), styles: pl.styles, origin: pl.origin, K: pl.K }; };
  window.__polecam.drwPlanList = (text, report) => planListPlain(text ? window.GeDxfPdf.planList(text, report) : drw && drw.ph && drw.ph.plan);
  window.__polecam.drwPlanHash = () => (drw && drw.ph && drw.ph.plan ? planListHash(drw.ph.plan) : null);
  window.__polecam.drwFonts = () => { const P = drw && drw.ph && drw.ph.plan, G = window.GeFonts; return { texts: P ? P.texts.map((t) => ({ s: t.s, f: t.f, ff: t.ff || 0, hx: t.hx || 0, mo: t.mo || 0, w: t.w, m: Array.from(t.m), lw: t.lw || 0, c: t.c, sc: t.sc || null })) : null, K: P ? P.K : 0, drawn: drw && drw.planDrawn ? drw.planDrawn.fonts || null : null, loaded: G ? [...G._state.reg].sort() : null, css: G ? G.FACES.map((_, i) => G.css(i)) : null }; }; // ((beta 7.57, the template's fonts) tests: the plan shown's texts as the PDF prints them, the faces loaded for the canvas, how its texts were drawn
  window.__polecam.drwFontNote = (on) => { if (on != null) drwFontNoteAuto = !!on; return { shown: !$('drawFontNote').hidden, text: $('drawFontNoteT').textContent, said: Array.isArray(S.fontSaid) ? S.fontSaid.length : 0, fonts: drw && drw.ph && drw.ph.list && Array.isArray(drw.ph.list.fonts) ? drw.ph.list.fonts.map((x) => x.font) : null }; }; // ((beta 7.57, the template's fonts) the fonts' note: on under automation (on), what it says)
  window.__polecam.planListHash = (text, report) => (window.GeDxfPdf ? planListHash(window.GeDxfPdf.planList(text, report)) : null);
  /** ((beta 7.16, Span allowance) tests) A span tapped on the route map: its details (its runs or cables, its UG way, its length allowance). */
  /* (stage 36, item 128) for the tests: what Route draws as cables (the map: each RUN's line, the spans on no RUN by their cable; the Drawing in its
     Edit route: its RUN lines and its spans on no RUN), and the cable picked */
  window.__polecam.routeDrawn = () => { const R = lastR || routeModel(), dr = drwEd && drw ? { runs: [...new Set((drw.hitL || []).map((x) => x.n))].sort((a, b) => a - b), loose: [...new Set(drw.spans.filter(({ sp }) => !(sp.fibers && sp.fibers.length)).map(({ sp }) => sp.cable || ''))].sort() } : null;
    return { runs: R.fib ? R.fib.list.filter((f) => f.path.length > 1).map((f) => f.n) : [], loose: looseGroups(R).map((g) => ({ cab: g.cab, spans: g.spans.length })), gaps: rtGaps(R).map((g) => ({ cab: g.cab, a: g.a, p: g.p, b: g.b })), drawing: dr }; };
  window.__polecam.rtPicked = () => ({ pick: rtPick ? { ...rtPick } : null, fibSel, fibAdd, split: rtSplit, spanSel: spanSel ? spanSel.slice() : null, tools: rtTools });
  window.__polecam.spanTap = (a, b) => { const s = routeModel().spans.find((x) => spanKey(x.ia, x.ib) === spanKey(a, b)); if (!s) return false; spanSel = [s.ia, s.ib]; routeSel = null; rtTools = true; routeRefresh(); return true; };
  window.__polecam.drwPx = (E, N) => { if (!drw || !drw.view) return null; const [x, y] = drwPx([E, N]), r = $('drawCanvas').getBoundingClientRect(), d = window.devicePixelRatio || 1; return [r.left + x / d, r.top + y / d]; };
  window.__polecam.planShown = () => (psRec === undefined ? 'not read' : psRec ? { proj: psRec.proj, rh: psRec.rh, row: psRec.row, day: psRec.day, made: psRec.made, items: psRec.ph.list.items.length / 4 } : null); // ((stage 35, item 123) tests: the plan kept on the phone)
  window.__polecam.drwRedraw = () => { const t0 = performance.now(); drawDrawing(); return performance.now() - t0; };
  window.__polecam.drwPulse = () => (drw && drw.pulse ? { id: drw.pulse.id, ms: Math.round(performance.now() - drw.pulse.t0) } : null); // ((stage 40, item 156) for tests)
  window.__polecam.mapPulse = () => !!mapPulseM; // ((stage 40, item 156) for tests)
  window.__polecam.napSyms = () => spliceNapSyms(); // ((stage 40, item 153) for tests)
  window.__polecam.drwShow = (id) => { if (!drw || !drw.items.some((x) => String(x.p.id) === String(id))) return false; drw.found = String(id); drawCefShow(String(id)); return true; }; // (stage 30, item 80: what Show on the Drawing does once the Drawing is open)
  window.__polecam.drwFound = () => { const it = drw && drw.found ? drwEdById(drw.found) : null, sy = it ? drwSymOf(it) : null; return it ? { id: String(it.p.id), at: drwAt(it), sym: sy && sy.at, plan: drwPlanOn(), sel: drw.sel != null ? String(drw.sel) : null, cx: drw.view.cx, cy: drw.view.cy, info: $('drawInfo').textContent } : null; }; // (stage 30, item 80)
  window.__polecam.shareOpen = { geo: () => geoOnPlan(), bothName: (n, w) => bothName(n, w), tplUse: (n) => JSON.parse(JSON.stringify(projTpl(n || S.project))), tplHashHere: () => tplHashHere(), company: (n) => expCo(pmeta(n || S.project)), logoHash: async (n) => { const r = await logoFor(n || S.project); return r && r.data ? strHash(r.data) : ''; }, seedHash: async (n) => { const t = await seedText(n || S.project); return t ? strHash(t) : ''; }, cefHash: async (n) => { const t = await cefTplNow(n || S.project); return { kind: t.kind, name: t.name, hash: strHash(t.text), shared: !!t.shared }; }, /* ((beta 7.57, E17)) */ sweep: () => tplSweep(), del: async (n) => { try { await deleteProjectNow(n); } finally { busy(false); } }, look: () => lookNow(), refPick: (n) => JSON.parse(JSON.stringify(refPickOf(n || S.project) || null)), pre: (id) => { const r = points.find((x) => x.id === id); return r ? { pre: recPre(r), mark: markKey(r), typeP: r.typeP || '' } : null; },
    /* (tests) a file of one project opened with a mode (mode: 'replace' | 'both', as the team mailbox does after its question); with no mode restoreMeta refuses a name already on this phone ((beta 7.57, no merge) nothing is put together) */
    raw: async (b64, mode) => { const z = await zipReader(new Blob([Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))])), dec = (u) => new TextDecoder().decode(u); // (the writing itself, with no question before it: what it does when a caller has not asked)
      const b = JSON.parse(dec(await z.get('bundle.json'))), meta = JSON.parse(dec(await z.get(b.projects[0].file))), by = b.exportedBy || {}, U = b.update || {};
      const o = { quiet: true, shared: true, ...(mode ? { mode, who: 'Test' } : {}), update: { n: U.n || 1, full: true, sender: String(U.sender || by.email || 'test'), from: by.name || 'a colleague', at: b.exported || '' } };
      try { return { name: await restoreMeta(z, meta, '', o), error: '' }; } catch (e) { return { name: '', error: String(e.message || e) }; } finally { busy(false); } } }; // ((beta 7.57) tests/share-replace.spec.cjs, tests/regression)
  window.__polecam.fileNewer = (by, me) => fileNewer(by, me); window.__polecam.noPlan = () => { const n = $('drawNoPlan'); return !n ? null : { why: drw ? drw.noPlan || null : null, shown: !n.hidden, text: n.hidden ? '' : n.querySelector('span').textContent, btns: n.hidden ? [] : [...n.querySelectorAll('button')].filter((b) => !b.hidden).map((b) => b.textContent), edits: drw ? drwEditsN(drw.project) : 0 }; }; // ((beta 7.50, shares shown) tests: a file's app against this one; the Drawing's notice when it has no plan to show)
  window.__polecam.drwView = (o) => { if (drw && drw.view) Object.assign(drw.view, o); }; // (where it looks, not drawn yet: cx, cy metres, sc canvas pixels a metre)
  /** (tests) The Drawing drawn as before (its own labels, tags, cable labels) even with the plan's preview: on, or back to the plan. */
  window.__polecam.split = { on: (v) => splitOn(v), off: (k) => splitOff(k || 'map'), now: () => ({ on: SP.on, panes: SP.panes.slice(), front: SP.front, stack: stack.slice() }) }; // (beta 7.82, for the tests)
  window.__polecam.drwPlanHold = (on) => { drwPlanHold = !!on; if (drw && !$('drawing').hidden) { drwPhHint(); drwPlanUi(); renderDrawLegend(); drawDrawing(); } };
  /** (tests) The first segment of the plan's first line of colour c (e.g. '#ff0000'), in page pixels and metres; null: none. */
  window.__polecam.drwPlanProbe = (c) => { const P = drw && drw.ph && drw.ph.plan; if (!P) return null; const { items, subs, pts } = P.raw;
    for (let k = 0; k < items.length; k += 4) { if (items[k] !== 0 || P.styles[items[k + 1]].c !== c) continue; const f = subs[3 * items[k + 2]]; if (subs[3 * items[k + 2] + 1] < 2) continue;
      const a = [pts[2 * f] + P.origin[0], pts[2 * f + 1] + P.origin[1]], b = [pts[2 * f + 2] + P.origin[0], pts[2 * f + 3] + P.origin[1]];
      return { a: window.__polecam.drwPx(a[0], a[1]), b: window.__polecam.drwPx(b[0], b[1]), ma: a, mb: b, w: P.styles[items[k + 1]].w, dash: P.styles[items[k + 1]].dash }; }
    return null; };
  window.__polecam.meterRead = (blob, nm) => meterRead(blob, nm); // ((beta 7.79) the tests)
  window.__polecam.betaTag = betaTag; window.__polecam.newVer = { mark: newMark, now: () => newV, of: verOf, later: verLater, say: verSay, look: () => { verAt = 0; return verLook(); } }; // ((beta 8.0) tests: the mark of a newer version)
  window.__polecam.drawView = () => (drw && drw.view ? { cx: drw.view.cx, cy: drw.view.cy, sc: drw.view.sc } : null); // beta 4.3 (tests): where the Drawing looks
  window.__polecam.coops = () => ({ groups: coopGroups(), set: ed ? ed.coopSet || '' : '', name: ed ? (ed.boq || {}).ownerName || '' : '', owner: ed ? (ed.boq || {}).owner || '' : '', area: ed ? coopArea() : null }); // beta 4.3 (tests)
  window.__polecam.cef = { odfSync: (n) => cefOdfSync(n || S.project), odfDiffs: (n) => JSON.parse(JSON.stringify(cefOdfDiffs(n || S.project))), odfTarget: (pin, n) => { const nm = n || S.project, site = points.find((x) => x.id === pin && x.project === nm); const t = site ? cefOdfTarget(nm, site) : null; return t ? { id: t.p.id, rule: t.rule } : null; }, odfGate: (w) => cefOdfGate(w || 'test'), /* ((beta 7.61, D) tests) */ open: (n, o) => cefOpen(n, o), plans: (n) => JSON.parse(JSON.stringify(cefPlans(n || S.project))), of: (n) => JSON.parse(JSON.stringify(cefOf(n || S.project))), isCef: (n) => isCefProj(n), lock: () => cefLockText(S.project), now: () => (cefNow ? { ...cefNow } : null),
    frame: () => $('cefFrame').contentWindow, logos: () => cefLogos(), canLogo: () => cefCanLogo(), logoSet: (f) => cefLogoSet(f), logoRemove: () => cefLogoRemove(), changed: (n, t) => cefChanged(n || S.project, t), pids: (n, t) => cefPids(n || S.project, t), summary: (n) => projSummary(n || S.project),
    put: (n, id, sk, o) => { const G = cefOf(n), x = o || {}, i = G.plans.findIndex((p) => p.id === id), rec = { id, pin: x.pin || '', sk, at: x.at || new Date().toISOString(), by: x.by || (S.user && S.user.name) || '', o: x.o != null ? x.o : cefMe(), made: x.at || new Date().toISOString() }; if (i >= 0) G.plans[i] = rec; else G.plans.push(rec); cefPut(n, G); },
    keep: async (id, blob) => { const im = await makeStoredImages(blob); await dbPut('photos', { id, clean: im.clean, thumb: im.thumb }); return (await cefPhotoSrc(im.clean)); }, has: async (id) => { const ph = await dbGet('photos', id).catch(() => null); return !!(ph && ph.clean); },
    planFiles: (n, only) => cefPlanFiles(n || S.project, only), // (beta 7.15, CEF template: the Drawing export's CEF files, for the tests)
    site: (n, id) => { const p = cefPlans(n || S.project).find((x) => x.id === id) || null; return p ? cefSiteOf(n || S.project, p) : null; } }; // ((stage 11, small) a plan's own site name and ID)
  window.__polecam.jn = { att: (id) => { const j = points.find((p) => p.id === id); return j ? jnAtt(j).map((p) => p.id) : null; }, fit: (id) => { const j = points.find((p) => p.id === id); return j ? jnFit(j, jnAtt(j)) : null; }, msg: (id) => { const j = points.find((p) => p.id === id); return j ? jnMsgM(j) : null; }, // beta 6.9: a pull-off's or cross-over's poles, where it fits, its messenger
      pick: () => (jnPick ? { id: jnPick.id, need: jnPick.need, ch: jnPick.ch.slice(), fix: [...jnPick.fix], surf: jnPick.surf, bar: $('jnBarT').textContent, done: !$('jnBarDone').disabled } : null), tap: (id) => jnPickTap(id), done: () => jnPickDone(), start: (id, surf) => jnPickStart(id, surf), bar: () => ($('jnBar').hidden ? null : $('jnBarT').textContent), lbl: () => (drw && drw.jnLbl ? drw.jnLbl : null) };
  /* beta 4.6 (tests): the splicing details. frame(): the page's window; drwPt(id): where a record is on the Drawing (screen pixels) */
  window.__polecam.splice = { open: (n, o) => spliceOpen(n || S.project, o), now: () => (splNow ? { ...splNow } : null), of: (n) => JSON.parse(JSON.stringify(pmeta(n || S.project).splice || null)),
    data: (n) => spliceData(n || S.project), frame: () => $('spliceFrame').contentWindow, missing: (n) => { const M = plansMissing(n || S.project); return { route: M.route, cab: M.cab, cef: M.cef.map((p) => p.id), spl: M.spl }; },
    changed: (t) => spliceChanged(S.project, t), reminded: () => [...splRemindSaid],
    drwPt: (id) => { const it = drw && drw.items.find((x) => String(x.p.id) === String(id)); if (!it) return null; const [x, y] = drwPx(it.xy), r = $('drawCanvas').getBoundingClientRect(), d = window.devicePixelRatio || 1; return [r.left + x / d, r.top + y / d]; },
    /* the One PDF: the splicing sheets as the One PDF draws them (not locked, not saved); the project's state as the One PDF question reads it */
    pdf: (n) => splicePdf(n || S.project, false).then((r) => { let b = ''; for (let i = 0; i < r.bytes.length; i += 0x8000) b += String.fromCharCode.apply(null, r.bytes.subarray(i, i + 0x8000)); return { b64: btoa(b), sheets: r.sheets, labels: r.labels, left: r.left, pipe: !!r.pipe }; }),
    run: async (n) => { await splLibs(n || S.project); return splPipeRun(n || S.project); }, // ((beta 7.72) for tests: a project's splicing as the drawings and the BOQ take it)
    left: async (n) => { await splLibs(n || S.project); return splState(n || S.project).ctx.left; }, onePending: () => onePending,
    onePdf: (parts) => onePdfFinish((parts || []).map((x) => ({ label: x.label, data: Uint8Array.from(atob(x.b64), (c) => c.charCodeAt(0)) })), []).then(() => ({ toast: $('toast').textContent, inside: $('resultInsideBox').hidden ? '' : $('resultInside').textContent, sum: $('resultInsideSum').textContent })), // ((beta 7.57, E16) the One PDF from these plan PDFs (base64) and the splicing details, as made after Export the plan: what it said)
    /* (stage 26) meta.splice2 as kept; started as the Drawing and the One PDF read it; the state the Drawing's dot shows */
    boq: async () => { await splBoqLoad(S.project); const P = projPoints(); return [...boqGroups(P, boqFilled(P)).groups.values()].map((g) => [g.item, g.size, g.forWhat, g.qty, g.ids.join(', ')]); },
    of2: (n) => JSON.parse(JSON.stringify(pmeta(n || S.project).splice2 || null)), pids: (n, t) => splPids(n || S.project, t || ''), started: (n) => spliceStarted(n || S.project), ready: (n) => splReady(n || S.project).then((r) => ({ ...r })) };
