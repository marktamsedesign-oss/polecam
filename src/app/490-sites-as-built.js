  $('odnInfoX').addEventListener('click', odnInfoClose); $('odnInfo').addEventListener('click', (e) => { if (e.target === $('odnInfo')) odnInfoClose(); });
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-odninfo]'); if (b) { e.preventDefault(); odnInfoOpen(); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('odnInfo').hidden) { e.preventDefault(); e.stopPropagation(); odnInfoClose(); } }, true);
  /** (beta 7.66, B4) The folder line: the folder these details make, "New folder in T3, with As-Built inside" or "Already in Projects: …", Change. */
  function npFolderRender() {
    const det = npHasDet(); $('npNameBox').hidden = !det && !(npTried && npMissing().some((x) => x[0] === 'npNameBox'));
    const same = det ? npSame() : [], kind = npKindNow(), what = kind ? window.GeProjFold.TASK[kind][1] : 'the task', f = det ? npFolder() : '';
    { const fn = $('npFolderName'); fn.textContent = ''; (f || '—').split('_').forEach((part, i, a) => { fn.append(part + (i < a.length - 1 ? '_' : '')); if (i < a.length - 1) fn.append(document.createElement('wbr')); }); } $('npFolderLine').title = f; // breaks after each _ on a phone
    $('npFolderLine').hidden = npFolderEditing; $('npFolderEdit').hidden = !npFolderEditing; $('npFolderAuto').hidden = !npFolderEditing;
    const again = kind && same.some((n) => window.GeProjFold.taskKind(pmeta(n)) === kind); // ((beta 7.67) it has a task of that kind: said, and asked at Create
    $('npFolderHint').textContent = !det ? '' : again ? `Already in Projects, and it has ${/^[AF]/.test(what) ? 'an' : 'a'} ${what}: this would be ${window.GeProjFold.taskLabel(kind, npInner(kind).n)} in the same folder.` : same.length ? `Already in Projects: ${what} goes inside this folder.` : `New folder in ${npTerr || 'Projects'}, with ${what} inside.`;
    $('npSiteOpen').hidden = !same.length; npDupRender();
  }
  /** (beta 7.66, B2) Territory: eight chips; filled in when the user has one territory in Settings. */
  function npTerrRender() {
    const box = $('npTerrChips');
    if (!box.children.length) TERRS.forEach((t) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.t = t; b.textContent = t; box.appendChild(b); });
    box.querySelectorAll('.chip').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.t === npTerr)));
  }
  /** The As-Plans an As-Built of this project can start from: those of its folder; none there (or no details): every As-Plan on the phone. */
  function npFromPlans() { const L = asbPlans(), same = new Set(npSame()), mine = L.filter((n) => same.has(n)); return mine.length ? mine : L; }
  /** A task in a list: its folder's task label for an inner name ("As-Plan · <folder>"), else its own name. */
  function npTaskName(n) { const PF = window.GeProjFold, kind = PF.taskKind(pmeta(n)), o = PF.innerOf(n, kind); return o ? `${PF.taskLabel(kind, o.n)} · ${o.folder}` : n; }
  /** (B6, new project) the four cards and the purpose chips follow #npCat and #npPurpose, which stay (out of sight) as what is read,
      and what the team code (a field partner's Survey) and the tests set. */
  const NP_CARD = { survey: 'Survey', PAT: 'PAT', Cleanup: 'Defects', FAT: 'FAT' }; // ((beta 7.66) Task tiles: one word each)
  const NP_TYPE = { 'As-plan': ['As-Plan', '<path d="M4 18 9 6l6 9 5-6"/><circle cx="4" cy="18" r="1.4"/><circle cx="20" cy="9" r="1.4"/>'], 'As-built': ['As-Built', '<path d="M4 18 9 6l6 9 5-6"/><path d="m14 20 2 2 4-4"/>'],
    Audit: ['Audit', '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>'], 'CEF-plan': ['CEF-Plan', '<circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="17" r="2.5"/><path d="M9.5 7H14a3 3 0 0 1 3 3v4.5"/>'] };
  function npPickers() {
    const cat = $('npCat'), pur = $('npPurpose');
    $('npCatCards').querySelectorAll('.catcard').forEach((b) => {
      const o = cat.querySelector(`option[value="${b.dataset.cat}"]`), x = o && /\([^)]*\)$/.exec(o.textContent);
      b.disabled = !o || o.disabled; b.setAttribute('aria-pressed', String(cat.value === b.dataset.cat));
      b.querySelector('b').textContent = NP_CARD[b.dataset.cat] + (x ? ` ${x[0]}` : ''); // "Survey (from your coordinator)"
    });
    const box = $('npPurposeChips'), opts = [...pur.options].filter((o) => o.value); box.innerHTML = '';
    if (!opts.length) { const h = document.createElement('span'); h.className = 'hint'; h.textContent = 'Choose the task category first.'; box.appendChild(h); return; }
    opts.forEach((o) => { const b = document.createElement('button'), T = NP_TYPE[o.value]; b.type = 'button'; b.className = 'chip'; b.dataset.p = o.value; b.disabled = pur.disabled; b.setAttribute('aria-pressed', String(pur.value === o.value));
      if (T) { b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${T[1]}</svg><span></span>`; b.lastChild.textContent = T[0] + (/🔒$/.test(o.textContent) ? ' 🔒' : ''); b.title = o.textContent; } else b.textContent = o.textContent; // ((beta 7.66) Type: an icon and a short word
      box.appendChild(b); });
  }
  function npSetSel(id, v) { const el = $(id); if (el.value === v) return; el.value = v; el.dispatchEvent(new Event('change', { bubbles: true })); }
  $('npCatCards').addEventListener('click', (e) => { const b = e.target.closest('.catcard'); if (b && !b.disabled) npSetSel('npCat', b.dataset.cat); });
  $('npPurposeChips').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b && !b.disabled) npSetSel('npPurpose', b.dataset.p); });
  function renderSites() {
    const src = S.team && S.team.src, all = src ? visibleTasks() : [], rows = all.filter(npTerrOk); // ((beta 7.66, B2.2) the sites of the territory chosen
    $('npSiteBox').hidden = !src;
    if (npSite && !all.some((t) => t.id === npSite.id)) npSite = null;
    // ((beta 7.66, B3) a site of the sheet is a shortcut, never required: siteReq is no longer read
    $('npSiteLbl').textContent = npSite ? siteLabel(npSite) : rows.length ? 'From the online sheet (optional)' : src && !areaSet() ? 'No site for you: tick your Region and Territory (Settings \u2192 your name), or type the details below' : `No site listed${npTerr && all.length ? ` in ${npTerr}` : ' for you'}: type the details below`; // v2.27
    $('npSitesBtn').disabled = !!src && !rows.length && !!(S.cloud && S.cloud.src === src.url);
    if (!$('npSites').hidden) showSites(true);
    npSync(); renderSiteRow();
  }
  function showSites(on) {
    const box = $('npSites'), src = S.team && S.team.src;
    if (!on || !src) { box.hidden = true; return; }
    const rows = visibleTasks().filter(npTerrOk), read = !!(S.cloud && S.cloud.src === src.url), q = $('npSiteQ').value.trim().toLowerCase(); // ((beta 7.66, B2.2) the territory's
    const list = (q ? rows.filter((t) => [siteLabel(t), t.id, t.contractor].some((x) => x && String(x).toLowerCase().includes(q))) : rows).slice(0, 60);
    const L = $('npSiteList'); L.innerHTML = '';
    for (const t of list) {
      const b = document.createElement('button'); b.type = 'button';
      const n = document.createElement('b'); n.textContent = siteLabel(t); b.append(n);
      const role = siteRole(t);
      const sub = [rowCat(t) && STAGE_LABEL[rowCat(t)], t.status && t.status !== 'Active' ? t.status : '', vendorsOf(t).join(', '), role === 'plan' ? 'your part: As-Plan survey' : role === 'build' ? 'your part: construction' : '', taskProject(t.id) && `on this ${DEV}`].filter(Boolean).join(' · ');
      if (sub) { const s = document.createElement('span'); s.textContent = sub; b.append(s); }
      b.addEventListener('click', () => pickSite(t));
      L.appendChild(b);
    }
    const foot = document.createElement('div'); foot.className = 'foot';
    const info = document.createElement('span');
    const area = [...myRegions(), ...myTerrs()].join(', '), hid = area ? visibleTasks(true).length - rows.length : 0; // v2.25
    info.textContent = (!read ? (cloudErr ? `Sheet not read (${cloudErr})` : navigator.onLine ? 'Reading the online sheet…' : 'Offline: type the details below') : !areaSet() ? 'No site for you: tick your Region and Territory (Settings \u2192 your name), or type the details below' : !rows.length ? 'No site listed: type the details below' : q && !list.length ? 'No match' : `${list.length < rows.length ? `${list.length} of ` : ''}${rows.length} from the online sheet${npTerr ? ` in ${npTerr}` : ''}`)
      + (area ? ` · your area: ${area}${hid > 0 ? ` (${hid} other${hid === 1 ? '' : 's'} hidden)` : ''}` : '');
    const r = document.createElement('button'); r.type = 'button'; r.className = 'btn sm'; r.textContent = '↻'; r.setAttribute('aria-label', 'Read the online sheet again');
    r.addEventListener('click', async () => { info.textContent = 'Reading the online sheet…'; await cloudSync(true); renderSites(); showSites(true); });
    foot.append(info, r); L.appendChild(foot);
    box.hidden = false;
  }
  function pickSite(t) {
    npSite = t; npAuto = ''; npSiteEdit = false;
    { const tc = cellCodes(t.territory || extraOfT(t, 'Territory'), terrCode).find((c) => TERRS.includes(c)); if (tc) npTerr = tc; } // ((beta 7.66, B2.2) the site's territory
    const k = rowCat(t); if (k && CAT_PURPOSES[k].some((x) => ROLE_PURPOSES[siteRole(t)].includes(x))) $('npCat').value = k;
    $('npName').value = '';
    if (t.notes && !$('npNotes').value.trim()) $('npNotes').value = t.notes;
    if (t.globeRep && !$('npGlobe').value.trim()) $('npGlobe').value = t.globeRep;
    $('npSites').hidden = true; $('npSiteLbl').textContent = siteLabel(t);
    npSync(); renderSiteRow();
  }
  /** (beta 7.78) The details' rows follow the network type: an ODN's five, or the sheet's (or the usual ones) again, with what is typed. */
  const npIsOdn = () => ['', 'survey'].includes($('npCat').value || '') && ($('npPurpose').value === 'As-built' && $('npFromPlan').value ? netOf($('npFromPlan').value) : npNet) === 'odn';
  function npFieldsNet() {
    const F = npFields, odn = npIsOdn(); if (!F || !!F.odn === odn) return false; let G = null;
    if (odn) { G = sfRows(true, F); G.was = F.map((x) => x.slice()); G.odn = true; } else { const at = (k) => (sfSame(F, k) || F.find((x) => SF_ODN.some(([q, re]) => q === x[0] && re.test(k))) || [])[1]; G = (F.was || sfBlank()).map(([k, v]) => { const w = at(k); return [k, w == null ? v : w]; }); G.push(...F.filter(([k, v]) => String(v || '').trim() && (sfIsOlt(k) || !(F.was || []).some((x) => x[0] === k)) && !SF_ODN.some(([q]) => q === k && !sfIsOlt(k)))); }
    G.tid = F.tid; npFields = G; return true;
  }
  /** (beta 7.66, B1.1) A site picked: one card (site name, serial, PLA ID, project) with Edit, which shows its boxes; none: the boxes to type. */
  function renderSiteRow() {
    const t = npSite;
    if (!t) { if (!npFields || npFields.tid) { npFields = sfBlank(); npFields.tid = ''; } } // v2.42.19: no site of the sheet: typed in
    else if (!npFields || npFields.tid !== t.id) { npFields = taskFields(t); npFields.tid = t.id; }
    npFieldsNet();
    $('npSiteRow').hidden = !t; $('npSiteInfo').textContent = t ? siteDetail(t) : '';
    if (t) { const d = npDet(), dl = $('npSiteDl'); $('npSiteName').textContent = d.site || siteName(t) || siteLabel(t); dl.innerHTML = '';
      [['Serial', d.serial], ['PLA ID', d.pla], ['Project', d.proj]].forEach(([a, b]) => { if (!b) return; const x = document.createElement('dt'), y = document.createElement('dd'); x.textContent = a; y.textContent = b; dl.append(x, y); });
      $('npSiteEdit').textContent = npSiteEdit ? 'Done' : 'Edit'; $('npSiteEdit').setAttribute('aria-expanded', String(npSiteEdit)); }
    $('npSiteFolder').hidden = !(t && t.link);
    const src = S.team && S.team.src;
    renderFieldBox($('npSiteFields'), npFields, (i, v) => { npFields[i] = [npFields[i][0], v]; npSync(); if (t) renderSiteCard(); }, t ? 'Correct them here if needed: they go on the plan drawing and the reports of this project.' : 'They name the project folder, and go on the plan drawing (title blocks) and the reports of this project.', t ? 'Edit' : src ? 'Or type them' : 'Project details');
    if (t && !npSiteEdit) $('npSiteFields').hidden = true;
  }
  function renderSiteCard() { const d = npDet(); $('npSiteName').textContent = d.site || siteName(npSite) || siteLabel(npSite); const dd = $('npSiteDl').querySelectorAll('dd'), v = [d.serial, d.pla, d.proj].filter(Boolean); dd.forEach((e, i) => { e.textContent = v[i] || ''; }); }
  function renderNpTypes(chosen) {
    const box = $('npTypes'); box.innerHTML = '';
    allInspTypes().forEach((t) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'chip small'; b.textContent = t; b.setAttribute('aria-pressed', String(chosen.includes(t)));
      b.addEventListener('click', () => b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')));
      box.appendChild(b);
    });
  }
  const npTypesChosen = () => [...$('npTypes').querySelectorAll('.chip')].filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.textContent);
  /* ((beta 7.61, H) the owner's fix list of 17 Dec 2026: "As-Built splicing starts empty and may pick different fibers than the As-Plan".
     Until then an As-Built read its As-Plan only as a reference KMZ (planFor): nothing of the As-Plan's work was copied. A new As-Built can
     now start from an As-Plan on this phone (New project › START FROM THIS AS-PLAN; none chosen: as before). Its starting answers, which the
     team changes as found on site:
     - the records, each with a new id (fromPlan: the As-Plan record's id), its IDs, element, kind, sizes and remarks; its photos and their
       marks, by their ids ((beta 7.66, B6.2) not copied: its own photo, kept under its id, a link to the As-Plan record's (phLinkPut); a photo
       changed on the As-Built is a new photo of it); not its GPS (taken on site); Proposed becomes New (an As-Built's statuses are New and Existing);
     - the route and its cables (RUNs): spans, size, fibers per buffer, cable ID, with their own ids (fid), on the new record ids.
     Every id of a copied record is swapped wherever the copy names it (asbSwap): as a whole text, or as a whole run of 6 or more letters and
     digits inside one (a span "a|b", a piece "<fid>~<a>~<b>"). meta.fromPlan: { name: the As-Plan's, at, records }. The As-Plan is read, never
     written.
     - the CEF plans (meta.cef), each with its own id (so the splicing's CEF items keep their names), on the new site records; their photos
       copied under new ids (the As-Plan keeps its own: deleting either project never takes the other's); what the CEF copied onto records
       (meta.cefOdfSeen) and the riser closures taken off (meta.cefCloOff) with them. An As-Built with CEF plans shows them (cefOnFor).
     - the splicing (meta.splice2; an older phone's meta.splice too): its answers on the new ids, each cable piece's fibers as the As-Plan chose
       them (A.legs[].fix), so the As-Built takes the same fibers; not locked (A.locked false: the As-Built's own export locks them), no leg's
       test results (the As-Built's own testing), no title block (the As-Built's own). A piece's ends may now sort the other way: the page puts
       them back in order when it reads the work, as for Keep both (SplicePipe's endsNow). meta.fromPlan.A keeps the As-Plan's answers (and
       .names: the names of their records), so the splicing page says what was changed as found and what no longer matches the route.
     - ((beta 7.70, the owner's two PDFs of 23 Dec 2026: "why is the asplan and asbuilt differ? the asbuilt is started from the asplan") its Drawing, as a
       whole share gives it (drwPack): the places moved by hand, styles, texts, what is hidden, the notes (their photos by their ids), the draw order, the
       pole numbers, Hard to acquire RTA, the map sheets, the RTA plans' own edits, the existing cable's sheets, its Plan style, the places kept and the
       roads kept; the loops and groundings the As-Plan's plan adds by itself (asbAuto), as answers on the records (an As-Built adds none); a pin the
       drawing puts beside the road there is put there here too (adjusted, as on the As-Plan's record); the template and logo it came with. Until then
       none of it came: other pole numbers, labels at other places, no note, two loops of 15 m fewer, other groundings. Not the project's details
       (ASB_OWN: the As-Built's own form). Of its KMZ reference, the items picked for the plan (asbRefMake).
       meta.fromPlan.drw, .gnd: 1 (it came with them). One made before 7.70: asked once at its Drawing (asbAskDrw), never by itself. */
  const ASB_KEYS = ['net', 'odn', 'cable', 'links', 'fibers', 'xc', 'xcAt', 'cef', 'cefOdfSeen', 'cefCloOff', 'xLeft', 'tplUse', 'logoUse', 'cefTplUse'];
  const ASB_OWN = ['site', 'siteExtra', 'siteName', 'serial', 'plaId', 'contractor', 'purpose', 'globeRep', 'date', 'region', 'startDate', 'siteFields', 'siteOff', 'refPick'];
  /** The As-Plans an As-Built can start from: the surveys of this phone with records, As-Plan. */
  const asbPlans = () => allProjects().filter((n) => !isAcc(n) && svPurpose(n) === 'As-plan' && points.some((p) => p.project === n)).sort((a, b) => a.localeCompare(b));
  /** v with the ids of map (old → new) swapped: whole texts, keys too, and runs of 6 or more letters and digits; a number only when its whole text is an id.
      ((beta 7.70) sort: two ids side by side that were in order ("a|b", the lower first: a span, a cable's label) put in order again; not a chain of the route's, by its ends) */
  function asbSwap(v, map, sort) {
    const pair = (s) => (/^(cn|cabname):/.test(s) ? s : s.replace(/([A-Za-z0-9]{6,})\|([A-Za-z0-9]{6,})/g, (t, a, b) => { const x = map.get(a), y = map.get(b); return x && y && a < b && y < x ? `${b}|${a}` : t; }));
    const one = (s0) => { const s = sort ? pair(s0) : s0; return map.has(s) ? map.get(s) : s.replace(/[A-Za-z0-9]+/g, (t) => (t.length >= 6 && map.get(t)) || t); };
    const walk = (x) => (typeof x === 'string' ? one(x) : typeof x === 'number' ? (map.has(String(x)) && String(x).length >= 6 ? map.get(String(x)) : x)
      : Array.isArray(x) ? x.map(walk) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, y]) => [one(k), walk(y)])) : x);
    return walk(v);
  }
  /** (beta 7.70) fn() with the As-Plan from as the open project and its own Plan style in use (read only: nothing is saved, and fn has no wait in it). */
  function asPlanIn(from, fn) {
    const was = S.project, ps = S.plStyle, ex = S.exp, L = from === was ? null : lookOf(from).v, lk0 = splLook;
    try { S.project = from; splLook = true; if (L) { S.plStyle = L.plStyle || {}; S.exp = { ...(S.exp || {}), ...(L.exp || {}) }; } return fn(); }
    finally { S.project = was; splLook = lk0; if (L) { S.plStyle = ps; S.exp = ex; } try { routeModel(); } catch (e) { /* (the project's own, at its next drawing) */ } }
  }
  /** (beta 7.70) What the As-Plan from's plan adds by itself: { loops: Map record id → { f: the cables (fid) with a loop there, m: its length where it is not
      the one an As-Built gives }, gnd: Set of the record ids it grounds }. An As-Built has them as answers on its records (asbAns). */
  function asbAuto(from) {
    return asPlanIn(from, () => {
      const pts = projPoints(), R = routeModel(), LA = autoLoops(pts, R), GA = gndAuto(pts, R, LA), loops = new Map(), by = new Map(pts.map((p) => [p.id, p]));
      const fid = new Map(((R.fib && R.fib.planned) || []).map((f) => [f.n, String(f.fid || '')])), list = LA.fib ? LA.fib.list : new Map();
      for (const [id, E] of list) if (E.some((e) => e.why === 'auto')) loops.set(String(id), { f: [...new Set(E.filter((e) => e.why === 'auto' || e.why === 'surveyor').map((e) => fid.get(e.n)).filter(Boolean))] });
      for (const id of LA.keys()) { if (loops.has(String(id)) || list.has(id)) continue; const p = by.get(id); if (!p) continue; const m = loopLenAt(p, R, LA), d = loopLenAt(p, R, null); loops.set(String(id), m !== d ? { m: String(m) } : {}); } // (a cable on no RUN)
      return { loops, gnd: new Set([...GA.keys()].map(String)) };
    });
  }
  /** (beta 7.70) The As-Built's record r (of the As-Plan's id pid) with the loop and the grounding its plan has there (AU: asbAuto; map: the ids); only: where the record has no answer yet. Returns whether it changed. */
  function asbAns(r, pid, AU, map, only) {
    const L = AU.loops.get(pid), b = { ...(r.boq || {}) }; let n = 0;
    if (L && !(only && (b.mloop || r.mloop))) { b.mloop = 'Yes'; if (L.m) b.mloopM = L.m; if (L.f && L.f.length) r.loopF = asbSwap(L.f, map); n++; }
    if (AU.gnd.has(pid) && !(only && b.ground)) { b.ground = 'Yes'; n++; }
    if (n) r.boq = b; return n > 0;
  }
  /** (beta 7.70) The As-Plan from's Drawing on the As-Built's record ids (map: As-Plan's id → the As-Built's): a Drawing pack for drwTake; null: it has none.
      ren: the items picked of its KMZ reference, by their new keys (asbRefMake). */
  async function asbDrw(from, map, ren) {
    const own = lookOf(from).own, D0 = await drwPack(from, { full: true, copy: true }); if (!D0) return null;
    const { roads, ref, gone, ...D1 } = JSON.parse(JSON.stringify(D0)); // (the roads have no record id; the reference: asbRefPut; what was taken back stays with the As-Plan)
    if (D1.rta) D1.rta.gone = {};
    for (const k of [...ASB_OWN, ...(own ? [] : ['look'])]) { delete D1.stores[k]; delete D1.at[k]; } // (no Plan style of its own: this device's makes both)
    let D = asbSwap(D1, map, true); if (ren && ren.size) D = JSON.parse(JSON.stringify(D).replace(/"(refpin|refline|refarea|reftx):([pla]\d+)/g, (t, a, k) => (ren.has(k) ? `"${a}:${ren.get(k)}` : t)));
    return { ...D, mine: true, gone: {}, ...(roads ? { roads } : {}) };
  }
  /** What a new As-Built (name) takes from the As-Plan from: { recs, meta } (nothing written yet). */
  async function asbBuild(name, from) {
    if (!asbPlans().includes(from)) throw new Error(`“${from}” is not an As-Plan on this ${DEV}`);
    const src = points.filter((p) => p.project === from), map = new Map(), now = new Date().toISOString(), by = byLine();
    const base = uid(); src.map((p) => String(p.id)).sort().forEach((id, i) => map.set(id, `${base}${i.toString(36).padStart(4, '0')}`)); // ((beta 7.70) in the As-Plan's own order, so what the Drawing keeps by two poles (a span, a cable's piece: the lower id first) stays found
    const ph = new Map(); // ((beta 7.66, B6.2 / B8.1) the CEF plans' photos: the As-Plan's, by their ids (no copies; a photo changed in either is a new photo of that one)
    const m0 = JSON.parse(JSON.stringify(pmeta(from))), meta = {};
    ASB_KEYS.forEach((k) => { if (m0[k] != null) meta[k] = asbSwap(m0[k], map); });
    if (isOdn(from)) try { const T = odnTree(from), w = (m0.odn || {}).lock || null, lk = ODN.builtOf(T ? asbSwap(ODN.lockOf(T, odnSet(from).ver, w), map) : {}, { built: w ? 1 : 2 }); if (w || odnKept(lk)) meta.odn = { ...(meta.odn || {}), lock: lk }; /* (a plan with no network yet has no numbers to keep) */ } catch (e) { LOG.warn('asb.numbers', errInfo(e)); } // ((beta 7.76, data link 40) the numbers and ports planned, exported or not
    if (meta.links) meta.linksAt = now;
    let AU = { loops: new Map(), gnd: new Set() }; try { AU = asbAuto(from); meta.fromPlan = { gnd: 1 }; } catch (e) { LOG.warn('asb.auto', errInfo(e)); }
    const links = []; // ((beta 7.66, B6.2, MarkT 19 Dec) each record starts with the As-Plan record's photos, by their ids: its own photo (kept under the record's id) a link to the As-Plan's
    const recs = src.map((p) => { const r = asbSwap(JSON.parse(JSON.stringify(p)), map), id = map.get(String(p.id));
      delete r.ppWas; Object.assign(r, { id, project: name, fromPlan: String(p.id), created: now, takenAt: now, updated: now, by, gpsLat: null, gpsLon: null, accuracy: null, alt: null, adjusted: !!p.adjusted }); // ((beta 7.70) adjusted: as on the As-Plan's record (a pin set by hand stays where it is on the plan, another is drawn beside the road)
      asbAns(r, String(p.id), AU, map); // ((beta 7.70) the loops and groundings the As-Plan's plan adds
      if (Array.isArray(p.photos)) r.photos = JSON.parse(JSON.stringify(p.photos)).map((x) => (x && String(x.pid) === String(p.id) ? { ...x, pid: id } : x)); else delete r.photos; // (the other photos and their unmarked ones: the same ids)
      if (p.origPid) r.origPid = p.origPid; else delete r.origPid; // (its unmarked photo: the As-Plan's)
      delete r.opm; // ((beta 7.74) no power meter reading: the As-Built's own testing)
      links.push([id, String(p.id)]);
      if (r.status === 'Proposed') r.status = 'New';
      return r; });
    const odf = {}; recs.forEach((r) => { if (elemOf(r) === 'ODF') odf[r.id] = asbOdfOf(r); }); // ((beta 7.62, L2) each ODF record as it came from the As-Plan (asbOnSite)
    meta.fromPlan = { ...(meta.fromPlan || {}), name: from, at: now, records: recs.length, ...(Object.keys(odf).length ? { odf } : {}) };
    for (const k of ['splice2', 'splice']) {
      if (!m0[k] || typeof m0[k] !== 'object' || !m0[k].A || typeof m0[k].A !== 'object') continue;
      const s = asbSwap(m0[k], map); s.A.locked = false; Object.values(s.A.legs || {}).forEach((L) => { if (L && typeof L === 'object') delete L.test; }); delete s.A.done; // ((beta 7.74) nor the poles marked done: the As-Built's own)
      if (k === 'splice2') { delete s.title; if (s.set && typeof s.set === 'object') delete s.set.stage; s.at = now; }
      meta[k] = s;
    }
    const sa = (meta.splice2 || meta.splice || {}).A;
    if (sa) {
      const ids = new Set([...Object.keys(sa.term || {}), ...Object.keys(sa.spl || {})]), by = new Map(recs.map((r) => [String(r.id), r])), names = {};
      Object.values(sa.legs || {}).forEach((L) => Object.keys((L && L.fix) || {}).forEach((key) => String(key).split('~').slice(1).forEach((x) => ids.add(x))));
      ids.forEach((id) => { const r = by.get(id); if (r) names[id] = String(recName(r) || r.poleId || '').slice(0, 60); });
      meta.fromPlan.A = JSON.parse(JSON.stringify(sa)); meta.fromPlan.names = names;
    }
    if (isOdn(from)) try { await splLibs(from); const ls = odnLossOf(from, map); if (Object.keys(ls).length) meta.fromPlan.loss = ls; } catch (e) { LOG.warn('asb.loss', errInfo(e)); } // ((beta 7.74) each NAP's loss budget as planned, to compare with the As-Built's
    if (boqOn(from)) try { meta.fromPlan.boq = await asbFig(from, now); } catch (e) { LOG.warn('asb.boq', errInfo(e)); } // ((beta 7.76.1, data links 20 and 40) its lines in clusters, splices, terminations and patch cords as planned that day, beside the reference that has the rest
    let ref = null; try { ref = await asbRefMake(from); } catch (e) { LOG.warn('asb.ref.make', errInfo(e)); }
    const D = await asbDrw(from, map, ref && ref.ren).catch((e) => { LOG.warn('asb.drw.read', errInfo(e)); return false; }); if (D !== false) meta.fromPlan.drw = 1;
    return { recs, meta, map, ph, links, drw: D, ref };
  }
  /** Puts it on this phone, in the new project. */
  async function asbPut(name, AS) {
    let nPh = 0; for (const [a, b] of AS.ph || []) { const x = await dbGet('photos', a).catch(() => null); if (x) { await dbPut('photos', { ...x, id: b }); nPh++; } }
    for (const [a, b] of AS.links || []) if (await phLinkPut(a, b).catch(() => false)) nPh++; // ((beta 7.66, B8) its records' own photos: links to the As-Plan's
    for (const r of AS.recs) { await dbPut('points', r); points.push(r); }
    S.meta[name] = { ...pmeta(name), ...AS.meta }; persist();
    const dn = AS.drw ? await asbDrwPut(name, AS.drw).catch((e) => { LOG.warn('asb.drw.put', errInfo(e)); return -1; }) : 0; // ((beta 7.70) its Drawing
    LOG.info('asb.start', { records: AS.recs.length, runs: (AS.meta.fibers || []).length, spans: (AS.meta.links || []).length, cef: ((AS.meta.cef || {}).plans || []).length, photos: nPh, spl: !!(AS.meta.splice2 || AS.meta.splice), drw: dn });
  }
  /** (beta 7.70) The As-Plan's Drawing D (asbDrw) put in the As-Built name (its notes' photos: the same, by their ids). Returns how many items. */
  async function asbDrwPut(name, D) {
    const o = await drwTake({ get: async () => null }, '', name, D);
    return (o && o.took) || 0;
  }
  /* (beta 7.70, the owner: "why is the asplan and asbuilt differ? the asbuilt is started from the asplan. fix it") The As-Builts made before 7.70 have
     their As-Plan's records but not its Drawing. Nothing a user already has changes by itself: with the As-Plan still on this device, asked once when the
     As-Built's Drawing opens (asbAskDrw), and offered at the foot of Changes on this plan after a "Not now". Taken: the As-Plan's Drawing in place of the
     As-Built's own; the loops and groundings its plan adds, only where the As-Built's record has no answer; a pin not moved since drawn as on the As-Plan.
     One Undo step puts all of it back. */
  /** The As-Plan whose Drawing the As-Built name can take ('': none). */
  const asbOld = (name) => { const F = pmeta(name).fromPlan; if (!F || !F.name || F.drw || isAcc(name) || svPurpose(name) !== 'As-built') return ''; const from = asbFrom(name); return asbHere(name, from) && asbPlans().includes(from) ? from : ''; };
  /** Whether the As-Plan from has something of its own to take (its Drawing or its Plan style). */
  const asbHasDrw = (from) => { const m = pmeta(from); return DRW_ALL.some((k) => !ASB_OWN.includes(k) && k !== 'parts' && m[k] != null && (typeof m[k] !== 'object' || Object.keys(m[k]).length)); };
  async function asbTakeDrw(name) {
    const from = asbOld(name); if (!from || !drw || drw.project !== name || !permGate('edit', 'the As-Plan\'s drawing')) return false;
    const map = new Map(points.filter((p) => p.project === name && p.fromPlan).map((p) => [String(p.fromPlan), String(p.id)])), AU = asbAuto(from), D = await asbDrw(from, map); if (!D) return false;
    const src = new Map(points.filter((p) => p.project === from).map((p) => [String(p.id), p])), recs = [], was = [], now = new Date().toISOString();
    for (const p of points.filter((x) => x.project === name && x.fromPlan)) { const q = src.get(String(p.fromPlan)); if (!q) continue; const r = JSON.parse(JSON.stringify(p)); let n = asbAns(r, String(p.fromPlan), AU, map, true) ? 1 : 0;
      if (p.gpsLat == null && p.adjusted && !q.adjusted && haversine(p, q) < 0.5) { r.adjusted = false; n = 1; } if (n) { was.push(JSON.parse(JSON.stringify(p))); recs.push({ ...r, updated: now, updatedBy: byLine() }); } }
    const lk = planLockNow(name) || (await planLockOf(name).catch(() => null)) || null, K = await rkGet(name).catch(() => null), m0 = pmeta(name);
    drwUndoPush('the As-Plan\'s drawing taken', was, { lk });
    Object.assign(drwUndoStack[drwUndoStack.length - 1], { roads: K ? K.parts.slice() : [], whole: drwWholeSnap(m0) });
    for (const r of recs) { await dbPut('points', r); const i = points.findIndex((x) => x.id === r.id); if (i >= 0) points[i] = r; }
    const n = await asbDrwPut(name, D); S.meta[name] = { ...pmeta(name), fromPlan: { ...pmeta(name).fromPlan, drw: 1, gnd: 1 } }; persist();
    LOG.info('asb.drw.take', { items: n, records: recs.length }); changedAfterApproval(name, 'record'); renderPoles();
    if (drw && drw.project === name) { drwPhMem.delete(name); psDrop(name); openDrawing(true); }
    toast(`The drawing of “${projShown(from)}” is on this As-Built now. Undo (↶, in Edit) puts back the one it had.`, 6000); return true;
  }
  /** Asked once, when the Drawing of such an As-Built opens. */
  async function asbAskDrw(name) {
    const from = asbOld(name), F = pmeta(name).fromPlan || {}; if (!from || F.asked || tutTour || !drw || drw.project !== name || drw.plan !== 'a' || $('drawing').hidden || !permOk('edit') || pmeta(name).completedAt || !asbHasDrw(from)) return;
    if (!$('askBox').hidden || !$('busy').hidden) { setTimeout(() => { asbAskDrw(name).catch(() => {}); }, 1500); return; } // (another question is open: after it)
    const n = drwChgCount(name).all;
    const yes = await ask('Take the As-Plan’s drawing?', `This As-Built was made before its As-Plan’s drawing came with it, so the two plans differ. Take it from “${projShown(from)}” now: its pole numbers, label places, notes, text sizes and Plan style, and the loops and groundings its plan adds where this As-Built has no answer yet. Your records, photos and answers stay${n ? `; the ${n} change${n === 1 ? '' : 's'} made on this As-Built’s own plan ${n === 1 ? 'is' : 'are'} replaced` : ''}. Undo puts it back.`, [{ label: 'Not now', value: false }, { label: 'Take it', value: true, primary: true }]);
    if (!pmeta(name).fromPlan) return; S.meta[name] = { ...pmeta(name), fromPlan: { ...pmeta(name).fromPlan, asked: 1 } }; persist();
    if (yes) await guard(() => asbTakeDrw(name), 'Not taken'); else toast('Later: the Drawing, Edit, “Changes on this plan”, “Take the As-Plan’s drawing”.', 5000);
  }
  /** (beta 7.62, the owner's leftover list, L6) The As-Plan from as its own G-eSAA KMZ export gives it (its pins with their data, its route and
      cables; no photos), read back as a reference KMZ is (parseKml): geo. Read only: S.project is from only while the KML is written, with no wait. */
  function asbRefGeo(from, lab) {
    let kml; asPlanIn(from, () => { // ((beta 7.70) with its own Plan style: its loops and groundings are the ones its plan has
      const pts = projPoints(), fb = boqFilled(pts);
      const rows = pts.map((p0) => { const p = fb(p0) === p0.boq ? p0 : { ...p0, boq: fb(p0) }, r = { ...p, element: elemOf(p), statusLabel: svStatusLabel(p.status), detailsText: detailsText(p.details), boqText: boqText(p), ...napSpOf(p) };
        if (isJn(p)) { const A = jnAtt(p).filter((q) => pts.includes(q)); r.attIds = A.map((q) => q.poleId || '(no ID)').join('; '); r.attPts = A.map((q) => ({ lat: q.lat, lon: q.lon, poleId: q.poleId || '' })); }
        return r; });
      kml = C.buildKml(rows, { project: `${from} · ${lab || 'As-plan'}`, photoIcons: false, spans: routeModel().spans, fibers: kmzFibers(), ...(xcList(from).length ? { excab: xcKml() } : {}), stamped: false, exportedBy: exporterLine() });
    });
    return parseKml(kml);
  }
  /** (beta 7.70) The new As-Built's reference, read before it is made: { geo: the As-Plan from (asbRefGeo), ren, keys }. A project has one reference: where the
      As-Plan's plan draws items picked of its own KMZ (refPick), those items go with it, after its own (their new keys in keys; ren: old → new), so the
      As-Built's plan draws them too. */
  async function asbRefMake(from) {
    const geo = asbRefGeo(from), pick = refPickOf(from), ren = new Map(), keys = new Set(), G0 = pick ? await refGeoFor(from) : null;
    if (G0) { const IC = G0.icons || {}; for (const it of refItems(G0).filter(refPickTest(pick))) { const c = { pin: 'p', line: 'l', area: 'a' }[it.kind], L = geo[{ pin: 'points', line: 'lines', area: 'polys' }[it.kind]], g = JSON.parse(JSON.stringify(it.g)); delete g.x; // (x: another G-eSAA KMZ's pole data: the As-Plan's records are the plan here)
      if (g.ic && IC[g.ic]) geo.icons = { ...(geo.icons || {}), [g.ic]: IC[g.ic] }; ren.set(it.k, `${c}${L.length}`); keys.add(`${c}${L.length}`); L.push(g); } }
    return { geo, ren, keys };
  }
  /** The new As-Built name's reference: its As-Plan from (asbRefGeo), kept as a KMZ loaded by hand is (packs and S.refs, named "<from> (As-Plan)")
      and sent to the team the same way (tmHooks.refAdded; the owner, 18 Dec). A KMZ loaded by hand later replaces it, as any reference. */
  async function asbRefPut(name, from, lab, made) { // ((beta 7.66, B9, MarkT 19 Dec) lab 'As-Built': a PAT's reference, its project's As-Built (view only); ((beta 7.70) made: asbRefMake's
    const geo = made ? made.geo : asbRefGeo(from, lab), pr = planRecsOf(geo);
    const n = { pins: geo.points.length, lines: geo.lines.length, areas: geo.polys.length, km: +(geo.lines.reduce((t, l) => t + lineLen(l.c), 0) / 1000).toFixed(2), plan: pr.length, sized: pr.filter((r) => Object.keys(r.boq).length).length };
    if (!n.plan) throw new Error(`no element of the ${lab || 'As-Plan'} in it`);
    const old = refInfo(name), id = uid();
    await dbPut('packs', { k: refKey(id), geo });
    if (old) await dbDel('packs', refKey(old.id)).catch(() => {});
    S.refs = { ...(S.refs || {}), [name]: { id, name: `${from} (${lab || 'As-Plan'})`.slice(0, 120), at: new Date().toISOString(), n, ...(lab ? { of: lab } : {}) } }; S.refHidden = { ...(S.refHidden || {}), [name]: !lab }; persist(); // ((beta 7.68) an As-Plan's: hidden until asked for, see refAsp)
    if (refFor === name) refGeo = geo;
    if (made && made.keys.size) refPickSet(name, refItems(geo), made.keys); // ((beta 7.70) the items of the As-Plan's own KMZ on its plan
    LOG.info('asb.ref', n);
    if (tmHooks.refAdded) tmHooks.refAdded(name).catch((e) => { busy(false); toast(`The ${lab || 'As-Plan'}'s reference is made, but not sent: ${e.message || e}`, 6000); });
  }
  /* (beta 7.76.1, data links 20 and 40) Take the As-Plan as it is now. What the As-Built's plan draws of its reference (items picked, moved by hand) stays drawn: each is found again in the new one by its name,
     folder and place, or goes with it. asbUn: what one Undo puts back, by project, until the app closes: { from, at (the renewed figures'), boq, ref: { id (the new one's), info, geo, hid, pick, ren } }. */
  const asbUn = new Map(), asbKeysTo = (v, ren) => (v == null || !ren.size ? v : JSON.parse(JSON.stringify(v).replace(/(refpin|refline|refarea|reftx):([pla]\d+)/g, (t, a, k) => (ren.has(k) ? `${a}:${ren.get(k)}` : t))));
  /** The keys of the reference's items changed (ren: old → new) wherever the project name's Drawing says them, and in its steps to undo and redo. */
  async function asbKeysPut(name, ren) {
    const R = new Map([...ren].filter(([a, b]) => a !== b)); if (!R.size) return; const lk = await planLockOf(name), m = { ...pmeta(name) }; DRW_ALL.forEach((k) => { if (m[k] != null && typeof m[k] === 'object') m[k] = asbKeysTo(m[k], R); }); S.meta[name] = m; if (lk) planLockPut(name, asbKeysTo(lk, R), 'ref'); // (and the places kept for its plan)
    [drwUndoStack, drwRedoStack].forEach((A) => A.forEach((U) => { if (U.project === name) ['pins', 'lk', 'whole'].forEach((k) => { if (U[k]) U[k] = asbKeysTo(U[k], R); }); }));
  }
  /** What the As-Built name draws of its reference geo0, in the one made anew (made: asbRefMake's): { ren: old key → new, keys: the new ones }. */
  function asbRefSame(name, geo0, made) {
    const id = (it) => [it.kind, it.g.n || '', it.g.f || '', JSON.stringify(it.g.c)].join('|'), at = new Map(), ren = new Map(), keys = new Set(), IC = (geo0 && geo0.icons) || {}; refItems(made.geo).forEach((it) => { const k = id(it); if (!at.has(k)) at.set(k, []); at.get(k).push(it.k); });
    for (const it of refItems(geo0).filter(refPickTest(refPickOf(name)))) { let k = (at.get(id(it)) || []).shift(); if (!k) { const c = { pin: 'p', line: 'l', area: 'a' }[it.kind], L = made.geo[{ pin: 'points', line: 'lines', area: 'polys' }[it.kind]], g = JSON.parse(JSON.stringify(it.g)); delete g.x; if (g.ic && IC[g.ic]) made.geo.icons = { ...(made.geo.icons || {}), [g.ic]: IC[g.ic] }; k = `${c}${L.length}`; L.push(g); } ren.set(it.k, k); keys.add(k); } // (x: an element of the As-Plan: not planned any more)
    return { ren, keys };
  }
  const asbBoqPut = (name, boq) => { const m = pmeta(name), F = { ...(m.fromPlan || {}) }; if (boq) F.boq = boq; else delete F.boq; S.meta[name] = { ...m, fromPlan: F }; persist(); };
  async function asbTake(name) {
    if (!permGate('edit', 'boq')) return; const C = asbNow(name), v = C ? await C.p : null; if (!v || S.project !== name) { toast('The As-Plan could not be read: nothing is changed.', 5000); return; } const info = refInfo(name), to = !v.hand && tmHooks.refTo ? tmHooks.refTo(name) : '';
    if ((await ask(`${ASB_TAKE}?`, `The planned column of this As-Built’s BOQ becomes the As-Plan “${v.from}”’s of today${v.D.length ? `: ${asbDiffSay(v.D)}` : ''}. What was built is not changed. ${v.hand ? `Only the lines in clusters, splices, terminations and patch cords: the reference “${info.name}” was loaded by hand and stays.` : 'The reference made at the start is made again with it, so that the whole column is of one day.'}${to ? ` The new reference goes to ${to} too, as the one at the start did (asked before it is sent).` : ''} Undo, in the checks before an export, puts it back.`, [{ label: 'Cancel', value: false }, { label: 'Take it', value: true, primary: true }])) !== true || S.project !== name) return;
    busy('Reading the As-Plan…'); try {
      const U = { from: v.from, boq: asbKept(name), ref: null }, N = await asbFig(v.from); U.at = N.at;
      if (!v.hand) { const geo = await refGeoFor(name), made = await asbRefMake(v.from), W = asbRefSame(name, geo, made); U.ref = { info, geo, hid: (S.refHidden || {})[name], pick: pmeta(name).refPick || null, ren: W.ren };
        await asbRefPut(name, v.from, '', { ...made, keys: new Set() }); refPickSet(name, refItems(made.geo), W.keys); await asbKeysPut(name, W.ren); U.ref.id = refInfo(name).id; S.refHidden = { ...(S.refHidden || {}), [name]: U.ref.hid }; }
      asbBoqPut(name, N); asbUn.set(name, U); LOG.info('asb.take', { rows: v.D.length, ref: !v.hand });
    } finally { busy(false); }
    drawRef(false).catch(() => {}); xChecksRender(); toast(`Planned with the As-Plan “${v.from}” as it is now.`, 4000);
  }
  /** Undo of it: the figures and the reference as they were. */
  async function asbTakeBack(name) {
    const U = asbUn.get(name); if (!U || !permGate('edit', 'boq')) return; asbUn.delete(name); const R = U.ref;
    if (R && (refInfo(name) || {}).id === R.id) { await dbPut('packs', { k: refKey(R.info.id), geo: R.geo }); S.refs = { ...(S.refs || {}), [name]: R.info }; S.refHidden = { ...(S.refHidden || {}), [name]: R.hid }; await dbDel('packs', refKey(R.id)).catch(() => {}); if (refFor === name) refGeo = R.geo;
      await asbKeysPut(name, new Map([...R.ren].map(([a, b]) => [b, a]))); const m = { ...pmeta(name) }; if (R.pick) m.refPick = R.pick; else delete m.refPick; S.meta[name] = m; if (tmHooks.refAdded) tmHooks.refAdded(name).catch((e) => toast(`The reference is back, but not sent: ${e.message || e}`, 6000)); }
    asbBoqPut(name, U.boq); LOG.info('asb.take.undo', { ref: !!R }); drawRef(false).catch(() => {}); xChecksRender(); toast('Undo: the planned figures as they were.', 4000);
  }
  function npReset() {
    ['npName', 'npNotes', 'npLoc', 'npGlobe', 'npSiteQ', 'npFromPlan'].forEach((id) => { $(id).value = ''; }); // ((beta 7.61, H) Start from this As-Plan: no)
    $('npKmzInput').value = ''; npFile = null; npSite = null; npAuto = ''; npTried = false; npFields = null; // (v2.42.19: the typed site details too)
    { const T = myTerrs(); npTerr = T.length === 1 ? T[0] : ''; } npFolderOwn = ''; npFolderEditing = false; npSiteEdit = false; $('npFolderIn').value = ''; // ((beta 7.66, B2.1) the territory filled in when the user has one
    $('npCat').value = ''; // the user chooses the task category
    $('npRep').value = (S.user && S.user.name) || ''; $('npDate').value = todayIso(); $('npStart').value = todayIso(); renderNpTypes(allInspTypes());
    $('npSites').hidden = true; npSync(); renderSites();
    if (tmHooks.npReset) tmHooks.npReset(); // v2.43 beta 2: Assign to
    npTouch = false; npSeen = ''; npWas = npVals();
  }
  /* ---- (beta 7.83, the owner's gap N11: "Back on New project throws away what was typed") What the user put in the form: the name unless it is the one the app wrote, the notes, the Globe fields, the project details, a
     folder's name, a site, a file. What the app fills in by itself never counts: compared with the form as it was at the user's first touch. Back and \u2039 ask then; Cancel and Esc do not. ---- */
  var npTouch = false, npWas = '', npSeen = ''; // (npSeen: the form as it was when the question was put away with Back: one more Back, nothing typed since, leaves)
  function npVals() { const v = (id) => $(id).value.trim(), n = v('npName'); return JSON.stringify([n === npAuto ? '' : n, v('npNotes'), v('npGlobe'), npFolderEditing ? npFolderOwn.trim() : '', npSite ? npSite.id || npSite.name || 1 : '', npFile ? npFile.name : '', [...$('npSiteFields').querySelectorAll('input,textarea')].map((e) => e.value.trim()).filter(Boolean)]); }
  const npTyped = () => npTouch && npVals() !== npWas && npVals() !== npSeen;
  ['pointerdown', 'focusin', 'keydown'].forEach((t) => $('newProj').addEventListener(t, () => { if (!npTouch) npWas = npVals(); }, true)); ['input', 'change', 'click'].forEach((t) => $('newProj').addEventListener(t, () => { npTouch = true; }, true));
  async function npLeave() { FR.byBack = false; const go = await ask('Leave without making the project?', 'What you typed is not kept.', [{ label: 'Keep typing', value: false, esc: true }, { label: 'Leave', value: true, primary: true }]); npSeen = !go && FR.byBack ? npVals() : ''; if (go) { npReset(); await closeSheet(); } }
  function openNewProject() { npReset(); openSheet('newProj'); cloudSync(false).then(() => { if (!$('newProj').hidden) renderSites(); }); }
  $('newProjBtn').addEventListener('click', openNewProject);
  $('npCancel').addEventListener('click', () => { npReset(); closeSheet(); }); // v2.42.19: no new project after all
  /** (beta 7.67, the owner: "allow pressing ESC to cancel") Esc on New project: the list of sites put away first, else as Cancel. Not while it is being made. */
  function npEsc() {
    if ($('newProj').hidden || !$('busy').hidden || npMaking) return false;
    if (!$('npSites').hidden) { $('npSites').hidden = true; $('npSitesBtn').focus({ preventScroll: true }); return true; }
    $('npCancel').click(); return true;
  }
  let npMaking = false;
  /** No project yet: the Projects screen opens on the New project form (photos are taken inside a project). */
  function askNewProject() {
    if (!$('newProj').hidden) return;
    if ($('projects').hidden) openProjects();
    openNewProject();
  }
  $('npCat').addEventListener('change', () => npSync());
  $('npPurpose').addEventListener('change', () => npSync());
  $('npSitesBtn').addEventListener('click', () => { const open = $('npSites').hidden; showSites(open); if (open && visibleTasks().length > 8) setTimeout(() => $('npSiteQ').focus(), 50); });
  $('npSiteQ').addEventListener('input', () => showSites(true));
  $('newProj').addEventListener('click', (e) => { if (!e.target.closest('#npSites, #npSitesBtn')) $('npSites').hidden = true; });
  $('npSiteClear').addEventListener('click', () => { npSite = null; npSiteEdit = false; if ($('npName').value === npAuto) $('npName').value = ''; npAuto = ''; renderSites(); });
  $('npSiteEdit').addEventListener('click', () => { npSiteEdit = !npSiteEdit; renderSiteRow(); if (npSiteEdit) { const i = $('npSiteFields').querySelector('input'); if (i) i.focus(); } });
  $('npTerrChips').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; npTerr = b.dataset.t; renderSites(); if (npTried) npMark(); });
  $('npFolderChange').addEventListener('click', () => { npFolderEditing = true; $('npFolderIn').value = npFolder(); npFolderOwn = $('npFolderIn').value; npFolderRender(); $('npFolderIn').focus(); });
  $('npFolderIn').addEventListener('input', () => { npFolderOwn = $('npFolderIn').value.replace(/\s+/g, ' ').trimStart().slice(0, 100); if (npTried) npMark(); });
  $('npFolderAuto').addEventListener('click', () => { npFolderOwn = ''; npFolderEditing = false; $('npFolderIn').value = ''; npSync(); });
  $('npFromFile').addEventListener('click', () => { $('npKmzInput').value = ''; $('npKmzInput').click(); });
  $('npFromFileClear').addEventListener('click', () => { npFile = null; $('npKmzInput').value = ''; npSync(); });
  $('npName').addEventListener('input', () => { $('npRest').hidden = !npHasDet() && !npOutright(); }); // (a name given outright: the rows below show; nothing else is redone, as before 7.66)
  $('npSiteFolder').addEventListener('click', () => { if (npSite && npSite.link) openExternal(npSite.link); });
  /** ((beta 7.66) "Open it" beside "Already in Projects": the folder's latest task (FAT, then Defects, PAT, As-Built, As-Plan). */
  const npLatest = () => { const PF = window.GeProjFold, L = npSame(); return L.sort((a, b) => PF.ORDER.indexOf(PF.taskKind(pmeta(b))) - PF.ORDER.indexOf(PF.taskKind(pmeta(a))) || b.localeCompare(a))[0] || ''; };
  $('npSiteOpen').addEventListener('click', () => guard(async () => { const have = npLatest(); if (!have) return; S.project = have; persist(); renderPoles(); await closeAll(); fitProject(); toast(`Now working on: ${have}`); }));
  $('npKmzBtn').addEventListener('click', () => { $('npKmzInput').value = ''; $('npKmzInput').click(); });
  $('npKmzInput').addEventListener('change', (e) => { const f = e.target.files[0]; if (!f) return; npFile = f; npFileKind = npStageCat() ? 'stage' : 'ref'; npSync(); });
  $('npKmzClear').addEventListener('click', () => { npFile = null; $('npKmzInput').value = ''; npSync(); });
  /** Required fields (v2.15): marked with *, outlined in red when empty after Create was tapped. (B6) Every check of Create is said
      under its field, in the form's order (no toasts): [box, what to say, what to focus]; #npErr is one line by the buttons.
      (beta 7.66, B1.4) The new order and words: Territory, Project, (the folder's name), Task, Type, From, Start date. A name given outright
      (#npName: the team code, the tests) is checked as before 7.66 (not on this phone already) and needs no territory or details. */
  function npMissing() {
    const k = $('npCat').value, purpose = $('npPurpose').value, out = npOutright(), fromFile = npStageCat() && !!npFile && npFileKind === 'stage', miss = [];
    if (purpose && !ROLE_PURPOSES[siteRole(npSite)].includes(purpose)) miss.push(['npSiteBox', 'That is not your part of this site.', '#npSitesBtn']);
    if (!out) {
      if (!npTerr) miss.push(['npTerrBox', 'Choose the territory.', '#npTerrChips .chip']);
      if (!npHasDet()) { miss.push(['npDetBox', 'Pick a site or type the project details.', $('npSiteBox').hidden ? '#npSiteFields input' : '#npSitesBtn']); return miss; }
      if (npFolderEditing && !npUp(npFolderOwn)) miss.push(['npNameBox', 'Type a name, or use the project details.', '#npFolderIn']);
    } else if (!fromFile && allProjects().includes(out)) miss.push(['npNameBox', `“${out}” is already a project on this ${DEV}. Add a number or the date.`, '#npName']);
    if (!k) { miss.push(['npCatBox', 'Choose a task.', '#npCatCards .catcard:not(:disabled)']); return miss; }
    if (k === 'survey' && !purpose) miss.push(['npPurposeBox', 'Choose a type.', '#npPurposeChips .chip:not(:disabled)']);
    if (k === 'Cleanup' && !fromFile) miss.push(['npFromBox', 'Choose the PAT it starts from.', '#npFromFile']);
    if (k === 'survey' && !$('npStart').value) miss.push(['npStartBox', 'Choose the day the survey starts.', '#npStart']);
    return miss;
  }
  const NP_BOXES = ['npSiteBox', 'npTerrBox', 'npDetBox', 'npNameBox', 'npCatBox', 'npPurposeBox', 'npFromBox', 'npKmzBox', 'npStartBox'];
  function npMark() {
    const miss = npTried ? npMissing() : [];
    NP_BOXES.forEach((id) => { const m = miss.find((x) => x[0] === id), e = $(id.replace(/Box$/, 'Err')); $(id).classList.toggle('invalid', !!m); e.textContent = m ? m[1] : ''; e.hidden = !m; });
    if (miss.some((x) => x[0] === 'npNameBox')) $('npNameBox').hidden = false;
    $('npErr').hidden = !miss.length; $('npErr').textContent = !miss.length ? '' : miss.length === 1 ? '1 thing to fill in, marked in red.' : `${miss.length} things to fill in, marked in red.`; // ((beta 7.66, B1.4) one line by the buttons
    return miss;
  }
  ['npCat', 'npPurpose', 'npName', 'npStart'].forEach((id) => $(id).addEventListener(id === 'npName' ? 'input' : 'change', () => { if (npTried) npMark(); }));
  $('npCreate').addEventListener('click', () => { if (npMaking) return; npMaking = true; guard(async () => {
    const k = $('npCat').value, purpose = $('npPurpose').value, out = npOutright(), notes = $('npNotes').value.trim(), f = npFile;
    const fromFile = npStageCat() && !!f && npFileKind === 'stage', acc = k !== 'survey';
    if (tmHooks.npCheck && !tmHooks.npCheck(k)) return; // v2.43 beta 2
    npTried = true; const miss = npMark();
    if (miss.length) { // (B6) said under the fields: the first one is brought into view
      $(miss[0][0]).scrollIntoView({ block: 'center' }); const fe = document.querySelector(miss[0][2]); if (fe) fe.focus({ preventScroll: true });
      LOG.info('project.new.check', { n: miss.length, first: miss[0][0] }); return;
    }
    if (k === 'survey' && purpose === 'CEF-plan' && !permGate('cef', 'new project')) return; // (beta 7.16, Permissions)
    const kind = k === 'survey' ? purpose : k; if (!out && !(await npDupAsk(kind))) return; // ((beta 7.67) one like it in the list: asked
    const inner = out ? null : npInner(kind), name = out || inner.name; // ((beta 7.66, B4.2) the folder's name and the task's code, made unique; a name given outright: as it is
    const t = npSite, details = { site: npLocNow(), contractor: $('npVendor').value.trim(),
      ...(acc ? { vendorRep: (S.user && S.user.name) || '', globeRep: $('npGlobe').value.trim().slice(0, 100), inspTypes: npTypesChosen(), date: $('npDate').value || todayIso() } : { startDate: $('npStart').value || todayIso() }), ...(notes ? { notes } : {}) };
    const sm = { ...siteMeta(t), ...details, ...(npTerr ? { territory: npTerr } : {}) }; // ((beta 7.66, B2.3) every new project keeps its territory
    if (npFields && npFields.length && (t || npFields.some(([, b]) => String(b || '').trim()))) { const F = npFields.map(([a, b]) => [a, String(b || '').trim()]); sfPut(sm, F, t ? sfMeta(taskFields(t)) : null); } // v2.41 (v2.42.19: also typed in)
    S.meta = S.meta || {};
    LOG.info('project.new', { cat: k, sheet: !!t, role: siteRole(t), kmz: f ? (fromFile ? 'stage' : 'ref') : '' });
    if (fromFile) {
      if (!(await importStageFile(f, k, sm, name || undefined))) return; // not opened (an unlocked file, cancelled) ((beta 7.66) its inner name, or the one given outright
      npFile = null; npSite = null; pfTopSet(S.project); await closeAll(); fitProject(); return;
    }
    const from = k === 'survey' && purpose === 'As-built' ? $('npFromPlan').value : '', AS = from ? await asbBuild(name, from) : null; // ((beta 7.61, H) read first: nothing is made when it cannot be read
    S.projects.push(name);
    S.meta[name] = k === 'survey' ? { mode: 'survey', purpose, ...npNetMeta(), ...sm } : locAuto({ mode: 'acceptance', stage: k, ...sm }, true); // ((stage 11, templates) projects no longer choose a template)
    if (k === 'survey' && !from && newLook13()) { S.meta[name].look = newLook13(); S.meta[name].lookSaid = 1; } // (beta 7.85, settings 3.6) the company's plan style
    if (from && S.meta[name].plook) { const q = pmeta(from).plook; if (q) S.meta[name].plook = { ...q }; else delete S.meta[name].plook; } // ((beta 7.84) an As-Built looks as its As-Plan)
    if (k === 'survey') projKey(name); // v2.42.6: the credits' project key, with the project from the start (it travels with shares and backups)
    if (AS) await asbPut(name, AS);
    S.project = name; persist(); pfTopSet(name); renderPoles(); queueProgress(name, ['surveyStart']); // the survey start date goes to the online sheet ((beta 7.67) first in Projects)
    let refBad = ''; if (AS) { try { await asbRefPut(name, from, '', AS.ref); drawRef(false).catch(() => {}); } catch (e) { refBad = ' The As-Plan\'s reference could not be made: load its KMZ by hand.'; LOG.warn('asb.ref.fail', errInfo(e)); } } // ((beta 7.62, L6) its reference from the As-Plan (a KMZ chosen here replaces it below)
    const patAb = k === 'PAT' ? npSame().filter((n) => n !== name && window.GeProjFold.taskKind(pmeta(n)) === 'As-built' && points.some((p) => p.project === n)).sort((a, b) => atAge(b).localeCompare(atAge(a)))[0] || '' : ''; // ((beta 7.66, B9, MarkT 19 Dec) a PAT of a project with an As-Built: that As-Built its reference (view only)
    if (patAb && !f) refBad = await patRefPut(name, patAb);
    npFile = null; npSite = null; await closeAll();
    const label = `${PURPOSE_LABEL[k === 'survey' ? purpose : k]} “${projShown(name)}” created`; // ((beta 7.66, B4.3) "<site name> · <task>" for an inner name
    if (f) { try { await loadRefFile(f); } catch (e) { busy(false); LOG.warn('ref.fail', errInfo(e)); toast(`${label}. The KMZ could not be read: ${e.message || e}`, 7000); } }
    else { fitProject(); toast(AS ? `${label}, started from the As-Plan “${from}”.${refBad || ' The As-Plan is kept for its BOQ (not drawn: the Reference KMZ button shows it).'}` : patAb ? `${label}.${refBad || ` Its reference is the As-Built “${projShown(patAb)}” (view only).`}` : label, AS || patAb ? (refBad ? 9000 : 5000) : 3000); }
    if (k === 'survey' && tmHooks.created) await tmHooks.created(name); // v2.43 beta 2: Assign to → sent to the field partners
    if (k === 'survey' && purpose === 'CEF-plan' && cefHooks.open) cefHooks.open(name); // v2.44: a new CEF-Plan project opens its plan
  }, 'Project not created').finally(() => { npMaking = false; }); });

  /* ---- (beta 7.66, B7, MarkT 19 Dec) Add a task: the next task of a project folder (its ⋯, a right-click, a task's next-task item), made in that
     folder with the project's territory, details and inner name. From: the earlier task of this project it starts from (an As-Built from an
     As-Plan, by the As-Plan's records and photos; Defects from a completed PAT and FAT from a completed cleanup, as their files do: importStageFile).
     Who does it (a survey, for a coordinator with field partners): Me, or a field partner (Add and send: made and sent in one step). ---- */
  const AT_KINDS = ['As-built', 'PAT', 'Cleanup', 'FAT', 'Audit', 'CEF-plan', 'As-plan'];
  const AT_SURVEY = new Set(['As-built', 'Audit', 'CEF-plan', 'As-plan']);
  const AT_FROM = { 'As-built': 'As-plan', Cleanup: 'PAT', FAT: 'Cleanup' };
  let atS = null; // { fid, kind, from, who, err }
  const atAge = (n) => pmeta(n).completedAt || points.reduce((t, p) => (p.project === n && String(p.updated || '') > t ? String(p.updated) : t), '') || '';
  /** The tasks of folder fid a new task of kind can start from, the newest first: [{ n, ok, why }] (why: what keeps it from being chosen). */
  function atFroms(fid, kind) {
    const fk = AT_FROM[kind]; if (!fk) return [];
    return pfTasksIn(fid).filter((n) => PF.taskKind(pmeta(n)) === fk).sort((a, b) => atAge(b).localeCompare(atAge(a)) || b.localeCompare(a)).map((n) => {
      const m = pmeta(n), recs = points.some((p) => p.project === n);
      const why = kind === 'As-built' ? (isAcc(n) || !recs ? 'no records' : '') : !m.completedAt ? 'not completed' : kind === 'Cleanup' && m.noDefects ? 'no defects' : '';
      return { n, ok: !why, why };
    });
  }
  const atWhoOn = (kind) => AT_SURVEY.has(kind) && mbxOn() && tmRole() === 'Coordinator' && tmPartners().length > 0;
  /** The As-Built a PAT of folder fid takes as its reference (view only): the newest with records. */
  const atBuiltOf = (fid) => pfTasksIn(fid).filter((n) => PF.taskKind(pmeta(n)) === 'As-built' && points.some((p) => p.project === n)).sort((a, b) => atAge(b).localeCompare(atAge(a)))[0] || '';
  function atRender() {
    const A = atS; if (!A) return;
    const f = pfList().find((x) => x.id === A.fid) || {};
    $('addTaskFold').textContent = f.name || '';
    const tiles = $('addTaskTiles'); tiles.innerHTML = '';
    for (const k of AT_KINDS) { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.setAttribute('aria-pressed', String(A.kind === k)); b.innerHTML = `<b></b>`; b.firstChild.textContent = PF.TASK[k][1]; tiles.appendChild(b); }
    $('addTaskKErr').hidden = A.err !== 'kind';
    const F = A.kind ? atFroms(A.fid, A.kind) : [], fk = AT_FROM[A.kind], fb = $('addTaskFromBox'), box = $('addTaskFrom'); box.innerHTML = '';
    fb.hidden = !fk;
    if (fk) {
      $('addTaskFT').textContent = `From ${PF.TASK[fk][1]}`;
      for (const x of F) { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip small'; b.dataset.v = x.n; b.disabled = !x.ok; b.setAttribute('aria-pressed', String(A.from === x.n)); b.textContent = `${pfTaskLabel(x.n, true)}${x.ok ? '' : ` (${x.why})`}`; box.appendChild(b); }
      if (A.kind === 'As-built') { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip small'; b.dataset.v = ''; b.setAttribute('aria-pressed', String(!A.from)); b.textContent = 'Start empty'; box.appendChild(b); }
      const okN = F.filter((x) => x.ok).length, fromL = PF.TASK[fk][1];
      $('addTaskFromHint').textContent = !F.length ? `No ${fromL} in this project${A.kind === 'As-built' ? ': it starts empty.' : ': start it from the file you were sent (New project).'}`
        : !okN && A.kind !== 'As-built' ? `The ${A.kind === 'Cleanup' ? 'PAT' : 'defect cleanup'} must be completed first.`
        : A.kind === 'As-built' && A.from ? 'Starts with the As-Plan’s records, route and cables. Its photos are used as they are, not copied: replace or add photos, or add new pins.'
        : A.kind === 'Cleanup' && A.from ? 'Uses the PAT’s defects and photos, not copied. You add a photo of each fix.'
        : A.kind === 'FAT' && A.from ? 'Uses the cleanup’s fixes and photos, not copied. You check each one.' : '';
      $('addTaskFErr').hidden = A.err !== 'from'; $('addTaskFErr').textContent = 'Choose what it starts from.';
    }
    const ab = A.kind === 'PAT' ? atBuiltOf(A.fid) : '';
    $('addTaskHint').hidden = A.kind !== 'PAT';
    $('addTaskHint').textContent = A.kind !== 'PAT' ? '' : `Starts empty: only the defects you find, with their photos.${ab ? ` Its reference on the map is the As-Built “${pfTaskLabel(ab, true)}” (view only).` : ''} The defects go on to the defect cleanup, then the FAT.`;
    const wb = $('addTaskWhoBox'), on = atWhoOn(A.kind); wb.hidden = !on; if (!on) A.who = '';
    const wbox = $('addTaskWho'); wbox.innerHTML = '';
    if (on) { const chip = (v, t) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip small'; b.dataset.v = v; b.textContent = t; b.setAttribute('aria-pressed', String((A.who || '') === v)); wbox.appendChild(b); }; chip('', 'Me'); tmPartners().forEach((m) => chip(m.email, m.name || m.email)); }
    $('addTaskGo').textContent = A.who ? 'Add and send' : 'Add';
  }
  /** Opens Add a task on folder fid; pre: { kind, from, who: true (the first field partner) or an email }. */
  function atOpen(fid, pre) {
    pfMenuClose(); ppMenuClose(); pfInfoClose();
    const f = pfList().find((x) => x.id === fid); if (!f || !pfTasksIn(fid).length) { openNewProject(); return null; }
    const o = pre || {}, kind = AT_KINDS.includes(o.kind) ? o.kind : '';
    atS = { fid, kind, from: '', who: '', err: '' };
    if (kind) { const F = atFroms(fid, kind); atS.from = o.from && F.some((x) => x.n === o.from && x.ok) ? o.from : ((F.find((x) => x.ok) || {}).n || ''); }
    if (o.who && atWhoOn(kind)) atS.who = o.who === true ? (tmPartners()[0] || {}).email || '' : tmPartners().some((m) => m.email === o.who) ? o.who : '';
    atRender(); $('addTask').hidden = false; $('addTaskScrim').hidden = false;
    const t = $('addTaskTiles').querySelector('[aria-pressed="true"]') || $('addTaskTiles').querySelector('button'); if (t) t.focus({ preventScroll: true });
    LOG.info('pfold.add.open', { kind: kind || '', pre: !!o.kind });
    return atS;
  }
  function atClose() { if ($('addTask').hidden) return false; $('addTask').hidden = true; $('addTaskScrim').hidden = true; atS = null; return true; }
  /** The project's details a new task of folder fid takes: those of its newest task, and the folder's territory. */
  function atDetails(fid) {
    const T = pfTasksIn(fid), m0 = T.length ? pmeta(T[0]) : {}, sm = {};
    for (const k of ['taskId', 'siteLink', 'siteExtra', 'globeRep', 'siteName', 'plaId', 'serial', 'territory', 'siteFields', 'siteOff', 'site', 'contractor']) if (m0[k] != null && m0[k] !== '') sm[k] = JSON.parse(JSON.stringify(m0[k]));
    const f = pfList().find((x) => x.id === fid) || {}, terr = (pfList().find((x) => x.id === f.parent && x.auto === 'terr') || {}).key; if (terr) sm.territory = terr;
    return sm;
  }
  /** Files task name into folder fid (and the app does not move it: a task put somewhere stays there). */
  function atFile(name, fid) {
    S.meta = S.meta || {}; S.meta[name] = { ...pmeta(name), folder: fid };
    if (S.pfAuto && S.pfAuto.on) { S.pfAuto.seen = { ...(S.pfAuto.seen || {}), [name]: 1 }; }
    persist();
  }
  /** (B7.2) Defects or a FAT started from the PAT or cleanup from of this phone: the same as opening it shared as a file (importStageFile, its checks
      and results), its photos used by their ids. */
  async function stageFromProject(from, stage, sm, name) {
    const files = await projectFiles(from, 'polecam/'), blob = new Blob(C.makeZipParts(files), { type: 'application/zip' });
    return importStageFile(blob, stage, sm, name, { fromProject: from });
  }
  /** The PAT name's reference: the As-Built ab of its project (view only; no record copied). */
  async function patRefPut(name, ab) {
    if (!ab) return '';
    try { await asbRefPut(name, ab, 'As-Built'); drawRef(false).catch(() => {}); return ''; } catch (e) { LOG.warn('pat.ref.fail', errInfo(e)); return ' The As-Built\u2019s reference could not be made: load its KMZ by hand.'; }
  }
  async function atAdd() {
    const A = atS; if (!A) return;
    if (!A.kind) { A.err = 'kind'; atRender(); return; }
    const kind = A.kind, F = atFroms(A.fid, kind), from = AT_FROM[kind] && F.some((x) => x.n === A.from && x.ok) ? A.from : '';
    if ((kind === 'Cleanup' || kind === 'FAT') && !from) { A.err = 'from'; atRender(); return; }
    if (kind === 'CEF-plan' && !permGate('cef', 'new project')) return;
    const who = A.who && atWhoOn(kind) ? A.who : '';
    if (who) { // (Add and send: today's checks first; nothing is made when one says no)
      if (!permOk('kmz')) { toast(`Not added: ${permAsk('kmz')} (the team mailbox).`, 7000); LOG.info('perm.refused', { k: 'kmz', how: 'addtask' }); return; }
      if (navigator.onLine === false) { toast('No internet: Add and send needs signal. Add it for yourself, or try again with signal.', 7000); return; }
      if (!tmPartners().some((m) => m.email === who)) { toast('That field partner is no longer in your team.', 5000); A.who = ''; atRender(); return; }
    }
    if (pointsLost) throw new Error(`The records did not load from the ${DEV}\u2019s storage at start: close and reopen G-eSAA first`);
    const fid = A.fid, f = pfList().find((x) => x.id === fid) || {}, T = pfTasksIn(fid), sm = atDetails(fid);
    const folderNm = T.map((n) => { const o = PF.innerOf(n, PF.taskKind(pmeta(n))); return o && o.folder; }).find(Boolean) || f.name || 'Project';
    const nOf = T.filter((n) => PF.taskKind(pmeta(n)) === kind).length;
    const name = PF.innerName(folderNm, kind, nOf, (x) => allProjects().includes(x) || !!(S.meta && S.meta[x]), 100).name;
    const acc = !AT_SURVEY.has(kind); Object.assign(sm, acc ? { vendorRep: (S.user && S.user.name) || '', date: todayIso() } : { startDate: todayIso() });
    LOG.info('pfold.add', { kind, from: !!from, send: !!who, n: nOf + 1 });
    if (kind === 'Cleanup' || kind === 'FAT') {
      atClose();
      const nm = await stageFromProject(from, kind, sm, name); if (!nm) return;
      atFile(nm, fid); await closeAll(); fitProject(); pfRefresh(); return;
    }
    const AS = kind === 'As-built' && from ? await asbBuild(name, from) : null; // (read first: nothing is made when it cannot be read)
    atClose(); S.projects.push(name); S.meta = S.meta || {};
    S.meta[name] = acc ? { mode: 'acceptance', stage: kind, ...sm } : { mode: 'survey', purpose: kind, ...sm };
    if (!acc) projKey(name);
    atFile(name, fid);
    if (AS) await asbPut(name, AS);
    S.project = name; persist(); renderPoles(); if (!acc) queueProgress(name, ['surveyStart']);
    let refBad = '';
    if (AS) { try { await asbRefPut(name, from, '', AS.ref); drawRef(false).catch(() => {}); } catch (e) { refBad = ' The As-Plan\'s reference could not be made: load its KMZ by hand.'; LOG.warn('asb.ref.fail', errInfo(e)); } }
    const ab = kind === 'PAT' ? atBuiltOf(fid) : ''; if (ab) refBad = await patRefPut(name, ab);
    await closeAll(); fitProject(); pfRefresh();
    const label = `${PURPOSE_LABEL[kind]} “${projShown(name)}” added`;
    toast(AS ? `${label}, started from the As-Plan “${pfTaskLabel(from, true)}”.${refBad || ' The As-Plan is kept for its BOQ (not drawn: the Reference KMZ button shows it).'}` : ab ? `${label}.${refBad || ` Its reference is the As-Built “${pfTaskLabel(ab, true)}” (view only).`}` : label, AS || ab ? (refBad ? 9000 : 5000) : 3000);
    if (who) {
      try { const r = await mbxSendTask(name, [who], ''); mbxSaidSent(r, name); }
      catch (e) { busy(false); toast(`“${projShown(name)}” added, but not sent: ${e.message || e}. Send it from the project (Send).`, 8000); LOG.warn('mbx.assign.fail', { msg: String(e.message || e).slice(0, 120) }); }
    }
    if (kind === 'CEF-plan' && cefHooks.open) cefHooks.open(name);
  }
