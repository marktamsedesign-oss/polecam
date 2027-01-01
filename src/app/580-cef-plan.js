  /* ================= v2.44 beta 4.0: CEF-Plan (Cable Entrance Facility plan) =================
     A CEF plan shows the implementing team how to build the FOC and conduit at a tower site: the surveyor sketches the site from above
     and the app makes the isometric view and the sheets (PDF, sheets DXF, map DXF, KML). It is a Survey purpose of its own (a CEF-Plan
     project holds one plan), and an add-on of an As-Plan project (one plan for each site pin).
     The editor is the approved CEF-Plan demo (version 17). It runs on its own page, modules/cef/cef.html, shown in a frame over the app
     (#cefSheet): its drawing engine is unchanged, and its names and styles never meet the app's. This part is the app's side of it
     (window.__cefHost): the plan is kept in its project (meta.cef), its photos come from the app's camera and stay in the photo store,
     the logos come from the app, exports go through the app's save and share with who exported them, and an accepted task is view-only.
     A plan travels whole with its project (Share, backup, the team mailbox) and keeps who saved it. ((beta 7.57, no merge) it is taken as the file
     holds it, with its project (Replace, Keep both or a new project): cefTake; until 7.56 the one saved later won, or the two were put together part by part)
     meta.cef = { plans: [{ id, pin (the site pin's record id; '' in a CEF-Plan project), sk (the sketch), at, by, o (who saved it), made }],
                  gone: { id: when it was deleted } }
     A phone on an older version keeps meta.cef as it came (it does not know it) and sends it back unchanged; it shows no CEF plan. */
  const CEF_P = 'CEF-plan', CEF_MAX = 600000, CEF_PAGE = 'modules/cef/cef.html';
  /* (beta 7.57, part E, item E18) How many CEF plans one project keeps (it was 40: the 41st was lost at the next read) and how many
     "deleted" marks (it was 200). Well above real use; when it is reached, it is said (cefSave, cefClean), never a plan dropped quietly. */
  const CEF_PLANS_MAX = 500, CEF_GONE_MAX = 5000, cefMaxSaid = new Set();
  let cefNow = null, cefShot = null, cefShotT = 0;
  const cefMe = () => { const u = S.user || {}; return String(u.email || u.mobile || u.name || '').trim().toLowerCase(); };
  const isCefProj = (name) => { const n = name || S.project; return !!n && !isAcc(n) && svPurpose(n) === CEF_P; };
  const cefOk = (p) => !!p && typeof p.id === 'string' && p.id.length > 0 && p.id.length <= 40 && !!p.sk && typeof p.sk === 'object' && !!p.sk.site && typeof p.sk.site === 'object' && Array.isArray(p.sk.els);
  /** A project's CEF plans, well formed. strict: from a file of another phone (its size is checked too). */
  function cefClean(c, strict) {
    if (!c || typeof c !== 'object') return null;
    const s = (v, n) => String(v == null ? '' : v).slice(0, n);
    const all = (Array.isArray(c.plans) ? c.plans : []).filter(cefOk);
    if (all.length > CEF_PLANS_MAX && !cefMaxSaid.has('read')) { cefMaxSaid.add('read'); LOG.warn('cef.plans.max', { n: all.length, max: CEF_PLANS_MAX }); } // (beta 7.57, E18) said once, with counts only
    const plans = all.slice(0, CEF_PLANS_MAX)
      .filter((p) => { if (!strict) return true; try { return JSON.stringify(p.sk).length <= CEF_MAX; } catch (e) { return false; } })
      .map((p) => ({ id: p.id, pin: typeof p.pin === 'string' ? p.pin.slice(0, 40) : '', sk: p.sk, at: s(p.at, 40), by: s(p.by, 100), o: s(p.o, 120), made: s(p.made || p.at, 40) })); // ((beta 7.57, no merge) a copy's part dates (T, G, kept for a merge part by part until 7.56) are not kept
    const gone = {};
    if (c.gone && typeof c.gone === 'object') { // (beta 7.57, E18) above CEF_GONE_MAX, the newest marks are kept (a plan deleted last never comes back)
      const g = Object.entries(c.gone).filter(([k, t]) => typeof t === 'string' && k.length <= 40);
      if (g.length > CEF_GONE_MAX) g.sort((a, b) => (a[1] < b[1] ? 1 : a[1] > b[1] ? -1 : 0));
      g.slice(0, CEF_GONE_MAX).forEach(([k, t]) => { gone[k] = t.slice(0, 40); });
    }
    return { plans, gone };
  }
  const cefOf = (name) => cefClean(pmeta(name).cef) || { plans: [], gone: {} };
  const cefPlans = (name) => cefOf(name).plans;
  /** ((beta 7.61, H) the CEF plans shown and edited: an As-Plan's, and an As-Built's that has CEF plans (one started from its As-Plan, asbBuild) */
  const cefOnFor = (name) => { const p = svPurpose(name); return p === 'As-plan' || (p === 'As-built' && cefPlans(name).length > 0); };
  /** (beta 7.62, L2) Where the CEF plans' copies run (the ODF record's form set by the CEF plan, the export check, the riser closure on the
      pole record, the BOQ's take-over): an As-Plan, or an As-Built that has CEF plans (one started from its As-Plan); never an acceptance
      project or a CEF-Plan task. Until 7.61 they ran on As-Plans only. */
  const cefCopyOn = (name) => !!name && !isAcc(name) && cefOnFor(name);
  /** Writes a project's CEF plans. */
  function cefPut(name, G) {
    S.meta = S.meta || {}; S.meta[name] = { ...pmeta(name), cef: G }; persist();
  }
  /** The photos of a plan: ids of the photo store (made by this part only: cefp…). */
  const cefPhotoIds = (p) => ((p && p.sk && Array.isArray(p.sk.photos)) ? p.sk.photos : []).map((x) => x && x.id).filter((x) => typeof x === 'string' && /^cefp[A-Za-z0-9]{4,40}$/.test(x));
  const cefLabel = (p) => { const s = (p && p.sk && p.sk.site) || {}; return String(s.id || s.name || 'the site').slice(0, 60); };
  /** The photos that travel with a project's CEF plans (since: only of the plans saved after that time). */
  function cefPids(name, since) { const o = []; cefPlans(name).forEach((p) => { if (!since || String(p.at || '') > since) o.push(...cefPhotoIds(p)); }); return o; }
  /** How many CEF plans of a project this user saved or deleted after a time (the team mailbox: what changed since the last send). */
  function cefChanged(name, since) {
    const me = cefMe(), G = cefOf(name), t0 = String(since || '');
    return G.plans.filter((p) => String(p.at || '') > t0 && (!p.o || p.o === me)).length + Object.values(G.gone).filter((t) => t > t0).length;
  }
  /** Why the plan of the open project can only be looked at ('': it can be changed): a task the coordinator accepted (QA-09). */
  function cefLockText(name) { if (name !== S.project || !tmHooks.locked) return ''; const t = tmHooks.locked(); return t ? String(t) : ''; }
  /** Photos of the photo store that no CEF plan of any project uses any more. */
  async function cefSweep(pids, except) {
    const used = new Set(); allProjects().forEach((n) => { if (n !== except) cefPids(n).forEach((x) => used.add(x)); });
    for (const pid of new Set(pids)) if (/^cefp/.test(pid) && !used.has(pid)) await dbDel('photos', pid).catch(() => {});
  }
  const cefB64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  /** A stored photo as the editor shows and prints it: at most 1400 px, as the demo had it. */
  async function cefPhotoSrc(blob) {
    const im = await loadImage(blob, 1400), { w, h } = dims(im), sc = Math.min(1, 1400 / Math.max(w, h, 1)), cv = document.createElement('canvas');
    cv.width = Math.max(1, Math.round(w * sc)); cv.height = Math.max(1, Math.round(h * sc));
    const g = cv.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(im, 0, 0, cv.width, cv.height); if (im.close) im.close();
    const out = { src: cv.toDataURL('image/jpeg', 0.8), w: cv.width, h: cv.height }; cv.width = cv.height = 0; return out;
  }
  /** The two logos of the sheets. Vendor: the company's logo (the one of its plan drawings: set once, shared with the company through the
      online sheet). Client: the admin's (Administration → logos: the CEF one, else the left logo), else the app's own file. A logo that
      is not there leaves its box empty. No logo is ever drawn by the app. */
  async function cefLogos() {
    const out = {};
    try { const r = await logoFor(S.project); if (r && r.data) out.vendor = `data:${r.type || 'image/png'};base64,${r.data}`; } catch (e) { /* none */ }
    try {
      const P = pol(), b = P.cefLogo || (P.logos && P.logos.left) || '';
      if (b) out.client = `data:image/jpeg;base64,${b}`;
      else { const r = await fetch('brand/logo-left.jpg'); if (r.ok) out.client = `data:image/jpeg;base64,${cefB64(new Uint8Array(await r.arrayBuffer()))}`; }
    } catch (e) { /* the box stays empty */ }
    return out;
  }
  /** Who sets the company logo: a field partner in a team leaves it to his coordinator; a coordinator, or a user on his own, sets it. */
  const cefCanLogo = () => !!(S.user && S.user.company) && (sheetV13() ? coord13() || !!admPass() : !tmFpTeam()); // ((beta 7.85) a confirmed coordinator, or an admin)
  const cefLogoNote = () => (!(S.user && S.user.company) ? 'choose your company in Your details first' : 'your coordinator sets it');
  /** A new company logo from a picture file: kept on this phone and shared with the company's users (as Plan settings → Template and logo). */
  async function cefLogoSet(f) {
    const co = (S.user && S.user.company) || ''; if (!co) throw new Error('Choose your company in Your details first');
    busy('Preparing the logo…');
    try {
      const L = await logoPrepare(f), at = new Date().toISOString();
      await logoStore({ co, at, ...L });
      let shared = false;
      if (S.team && S.team.src && S.team.src.url && navigator.onLine !== false) {
        busy('Sharing the logo with your company…');
        try {
          const j = await cloudRequest({ url: S.team.src.url }, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: 'setLogo', company: co, type: L.type, data: L.data, at, ...(sheetV13() ? admPass() ? { aem: admPass().e, pass: admPass().pass } : { ckey: S.companyKey, email: tmEmail(), tok: tmVerified() ? S.teamMe.tok : '' } : {}), ...(!sheetV13() && keyMode() ? { ckey: S.companyKey } : {}), ...(isAdmin() && S.onlineAdminKey ? { key: S.onlineAdminKey } : {}) }) });
          shared = !!(j && j.ok); if (!shared) LOG.warn('logo.share', { error: j && j.error });
        } catch (e2) { LOG.warn('logo.share', errInfo(e2)); }
      }
      toast(shared ? `Logo saved and shared with ${co} users` : `Logo saved on this ${DEV} (not shared: the online sheet did not take it)`, 4500);
    } finally { busy(false); cefSetLogoRow(); }
  }
  /** Remove: off this phone's sheets and drawings. For the whole company the admin deletes its row in the sheet's Logos tab, as before. */
  async function cefLogoRemove() {
    await dbDel('packs', LOGO_KEY).catch(() => {});
    S.logoInfo = { ...(S.logoInfo || {}), co: (S.user && S.user.company) || '', off: true }; persist(); renderLogo(); cefSetLogoRow();
    toast(`Company logo removed from this ${DEV}. For the whole company, the admin deletes its row in the online sheet (Logos tab).`, 7000);
  }
  function cefPickFile() {
    return new Promise((res) => {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/png,image/jpeg'; inp.hidden = true; inp.id = 'cefLogoFile'; document.body.appendChild(inp);
      const end = (v) => { inp.remove(); res(v); };
      inp.addEventListener('change', () => end(inp.files[0] || null)); inp.addEventListener('cancel', () => end(null));
      inp.click();
    });
  }
  /** The editor's Add / Change / Remove of the company logo: the logos again, or null (nothing changed). */
  function cefLogo(how) {
    if (!cefCanLogo()) { toast(`Company logo: ${cefLogoNote()}`, 5000); return Promise.resolve(null); }
    if (how === 'remove') return cefLogoRemove().then(cefLogos);
    return cefPickFile().then((f) => (f ? guard(() => cefLogoSet(f), 'Logo not saved').then(cefLogos) : null));
  }
  /** Settings → Exports and files → Company logo (the same logo as on the plan drawings). */
  function cefSetLogoRow() {
    if (!$('setLogoInfo')) return;
    const co = (S.user && S.user.company) || '', can = cefCanLogo();
    logoGet().then((r) => {
      const img = $('setLogoImg'); if (r) { img.src = `data:${r.type};base64,${r.data}`; img.hidden = false; } else { img.hidden = true; img.removeAttribute('src'); }
      $('setLogoInfo').textContent = r ? `${co} logo ✓ · on your plan drawings, CEF plan sheets and splicing details` : co ? `No ${co} logo yet: the sheets show the company name only.` : 'Choose your company in Your details first.';
      $('setLogoSet').textContent = r ? 'Change logo…' : 'Add company logo…'; $('setLogoSet').disabled = !can; $('setLogoDel').hidden = !r; $('setLogoDel').disabled = !can;
      $('setLogoWho').hidden = can || !co; $('setLogoWho').textContent = can ? '' : 'Your coordinator sets the company logo.'; if (sheetV13() && r && S.logoBy) { $('setLogoWho').hidden = false; $('setLogoWho').textContent = `Set by ${S.logoBy}.`; } // (beta 7.85)
    }).catch(() => {});
  }
  $('setLogoSet').addEventListener('click', () => { if (cefCanLogo()) cefPickFile().then((f) => { if (f) guard(() => cefLogoSet(f), 'Logo not saved'); }); });
  $('setLogoDel').addEventListener('click', () => guard(async () => { if (cefCanLogo() && await ask('Remove the company logo?', `It is taken off this ${DEV}: your CEF plan sheets, plan drawings and splicing details show the company name only. For the whole company, the admin deletes its row in the online sheet (Logos tab).`, [{ label: 'Keep', value: false }, { label: 'Remove', value: true, primary: true }])) await cefLogoRemove(); }, 'Logo not removed'));
  /* Administration → logos: the client's logo of the CEF plan sheets (the admin uploads it; it goes to every phone with the list). */
  $('admLogoC').addEventListener('click', () => { logoSide = 'cef'; $('admLogoInput').value = ''; $('admLogoInput').click(); });
  $('admLogoCReset').addEventListener('click', () => { if (!admDraft) return; delete admDraft.pol.cefLogo; renderLogoPick(); });

  /** Opens the CEF plan of a project. o.pin: the site pin of an As-Plan project; o.id: that plan; o.tab: the editor's tab to start on. */
  async function cefOpen(name, o) {
    if (!permGate('cef', 'open')) return false; // (beta 7.16, Permissions) every way to the CEF plan's editor (Export, the project's steps, the site's record, the Drawing, a hook)
    const nm = name || S.project, opt = o || {};
    if (!nm || !allProjects().includes(nm) || isAcc(nm)) return false;
    if (!profileOk()) { toast('Enter your details first (Settings → You)'); return false; }
    if (SP.on && cefNow) { if (!(await splitTop())) return false; if (cefNow && cefNow.name === nm && !opt.at && !opt.tab && (!opt.pin || cefNow.pin === opt.pin) && (!opt.id || cefNow.id === opt.id)) return splitFront('cefSheet'); if (cefNow) splitShut('cefSheet'); } // (beta 7.82) shown beside others already
    if (stack.includes('cefSheet') || cefNow) return false;
    if (nm !== S.project) { S.project = nm; persist(); renderPoles(); }
    await cefOdfSync(nm).catch((e) => LOG.warn('cef.odf.sync', errInfo(e))); // ((beta 7.61, D) each site's ODF record as its CEF plan has it, the sketch changed or not)
    if (stack.includes('cefSheet') || cefNow) return false;
    const L = cefPlans(nm), pin = opt.pin || '';
    const plan = opt.id ? L.find((p) => p.id === opt.id) : pin ? L.find((p) => p.pin === pin) : isCefProj(nm) ? L[0] : null;
    if (!plan && !pin && !isCefProj(nm)) return false; // an As-Plan's plan belongs to a site pin
    if (plan && plan.pin) cefSiteFollow(nm, plan); // ((beta 7.61, E) a site pin moved since the plan was saved: its sketch at the pin (as the editor puts it), the Drawing's flag gone
    cefNow = { name: nm, from: planFrom(opt), at: opt.at && typeof opt.at === 'object' ? opt.at : null, id: plan ? plan.id : `cef${uid()}`, pin: plan ? plan.pin || '' : pin, tab: opt.tab || '', had: plan ? cefPhotoIds(plan) : [], taken: [], over: opt.app && typeof opt.app === 'object' ? { ...opt.app } : null }; // (over: a test's own details for the sheets)
    LOG.info('cef.open', { isNew: !plan, addOn: !!cefNow.pin, view: !!cefLockText(nm) });
    openSheet('cefSheet');
    const f = $('cefFrame'); try { f.contentWindow.location.replace(new URL(CEF_PAGE, location.href).href); } catch (e) { f.src = CEF_PAGE; } // (replace: the phone's Back closes the plan, it does not go back inside the frame)
    return true;
  }
  /** The project's site name and ID (and its site pin's coordinates) for a CEF plan: what its editor is given (APP.fix). pin: the plan's site pin
      (an As-Plan's plan: the coordinates are always the pin's; (stage 11, small) the name and ID the project's until the plan has its own; '' in a
      CEF-Plan project). (beta 7.21, CEF site details) link: the project's Project Name (Project details' Site details: Project Name or Type),
      the CEF's project name until one is typed in its Site details (APP.link). */
  function cefFixOf(name, pin) {
    const m = pmeta(name), pinRec = pin ? points.find((p) => p.id === pin && p.project === name) : null, F = siteFieldsOf(name);
    const { siteName: sName, plaId: sId, gone } = site3(name), off = gone.any ? { ...(gone.siteName ? { name: 1 } : {}), ...(gone.plaId ? { id: 1 } : {}) } : null, olt = pinRec && pinRec.siteKind === 'OLT' && isOdn(name) ? oltFull(name, pinRec) : null, own = olt && (olt.name || olt.id) ? olt : pinRec ? siteRecOwn(pinRec) : null; // ((beta 7.78) an ODN's OLT: as Project details says it, oltCheck says where its pin differs)
    /* (stage 36, item 129) a site pin with a SITE NAME / ID of its own: its name and ID (rec: from its record), and the project's site name and PLA ID said (prj),
       so that the plan lets go of them where it had taken them as the project's before (a non-own value equal to one is cleared) */
    return { pinRec, own: !!own, site0: pinRec ? { name: own ? own.name : sName || recName(pinRec) || '', id: own ? own.id : sId, lat: +(+pinRec.lat).toFixed(6), lon: +(+pinRec.lon).toFixed(6), ...(own ? { rec: 1, prj: { name: sName, id: sId } } : {}), ...(off ? { off } : {}) } : { name: sName, id: sId, ...(off ? { off } : {}) }, link: sfGet(F, /project\s*(name|type)/i) || '' };
  }
  /** (stage 36, item 129) The owner: "... inside the CEF sites names takes
      its details from project details ... it should be by default the site project details will be put to splicing details and CEF, but if there is an added
      details on SITE NAME / ID, that would be treated as site name of that tower or site." A site's own name and ID, typed by the user: in its survey record
      (SITE NAME / ID: "DEMO NORTH", or "DEMO NORTH / DMO-N1", the name and the ID after a slash, as the splicing page reads it) or in its CEF plan's Site details (site.own).
      null when it has none: left empty, the record was given the generic SITE-0001 at Save. One rule for the CEF's Site details and site label (cefFixOf,
      cefInit: a site named by its own does not take the project's site name, PLA ID and serial number, which belong to the project's own site) and the
      splicing page's names of the sites (siteNameOf, spliceData). Two sites with no name of their own both take the project's details (as the CEF did). */
  const SITE_GEN_RE = /^SITE-\d+$/i;
  function siteRecOwn(p) { const v = String((p && p.poleId) || '').trim(); if (!v || SITE_GEN_RE.test(v) || isRef(p)) return null; const i = v.indexOf('/'); return i < 0 ? { name: v, id: '' } : { name: v.slice(0, i).trim(), id: v.slice(i + 1).trim() }; }
  /** (stage 36, item 129) A site record's name and ID as the splicing page shows it ("NAME / ID", or the name alone): its CEF plan's (cefSiteOf: typed in its
      Site details, else its record's SITE NAME / ID, else the project's site name and PLA ID); a site with no CEF plan: its record's own, else the project's;
      with no project details either, its record's ID as before. */
  function siteNameOf(name, p) {
    const plan = cefPlans(name).find((x) => x.pin === p.id), c = plan ? cefSiteOf(name, plan) : (({ site0 }) => site0)(cefFixOf(name, p.id));
    const nm = String(c.name || '').trim(), id = String(c.id || '').trim(); return nm && id && nm.toUpperCase() !== id.toUpperCase() ? `${nm} / ${id}` : nm || id || String(p.poleId || '');
  }
  /** (stage 11, small) A CEF plan's site name and ID as its sheets print them, read from one place (the owner: "Soon this CEF will be the homing
      details required for the splicing details"): the plan's own (sk.site, typed in its editor; under a site pin site.own marks them) where it has
      them, else the project's, as the editor takes them when it opens (modules/cef/ui.js applyFixed). own: the names the plan has of its own.
      (beta 7.21, CEF site details) link: its project name (the plan's own where site.own.link marks it, else the project's Project Name, else the
      plan's own text: ui.js linkOf); serial: its Serial / reference ('' unless typed in its Site details). */
  /** (beta 7.79, gap 34; the same in modules/cef/ui.js applyFixed) The plan's name or ID v, not marked as its own, is one it took from the project: the project's as it was when the plan was last open (si.prj); under a
      site pin, where a typed one is marked, also with nothing kept of it. */
  const cefTook = (si, k, v, pin) => { const w = String((si.prj && si.prj[k === 'id' ? 'pla' : k]) || ''); return w ? w === v : pin; };
  function cefSiteOf(name, plan) {
    const si = (plan && plan.sk && plan.sk.site) || {}, w = si.own && typeof si.own === 'object' ? si.own : {}, { pinRec, site0, link } = cefFixOf(name, plan && plan.pin), t = (v) => String(v == null ? '' : v);
    const out = { name: '', id: '', link: '', serial: t(si.serial).trim(), own: [] };
    for (const k of ['name', 'id']) { const f = t(site0[k]), v = t(si[k]), P = site0.prj ? t(site0.prj[k]) : '', took = !w[k] && !f && v && site0.off && site0.off[k] && cefTook(si, k, v, !!pinRec), mine = took ? false : pinRec ? !!w[k] || (!f && !(P && v === P)) : !!v; out[k] = mine ? v : f; if (mine && v !== f) out.own.push(k); } // ((stage 36, item 129) the project's, taken before the site had a name of its own: not the plan's)
    { const v = t(si.link), mine = !!w.link || !link; out.link = mine ? v : link; if (mine && v !== link) out.own.push('link'); }
    return out;
  }
  /** What the editor starts with. */
  async function cefInit(job) {
    const c = (job && cefJobCtx[job]) || cefNow; if (!c) return null; // (beta 4.1: or the plan of a Drawing export, made out of sight)
    const plan = cefPlans(c.name).find((p) => p.id === c.id) || null, m = pmeta(c.name), u = S.user || {}, e = exporterInfo(), photos = {};
    if (plan) for (const pid of cefPhotoIds(plan)) { try { const ph = await dbGet('photos', pid); if (ph && (ph.clean || ph.thumb)) photos[pid] = (await cefPhotoSrc(ph.clean || ph.thumb)).src; } catch (x) { /* shown as not on this phone */ } }
    const { pinRec, site0, link, own } = cefFixOf(c.name, c.pin);
    const T = tmTeam(c.name), ck = T && T.accepted ? String(T.accepted.byName || T.accepted.by || '') : '';
    const foot = `EXPORTED BY ${[e.name, e.mobile, e.email, e.company].filter(Boolean).join(' - ').toUpperCase()} - G-eSAA ${VER_LABEL}`; // the line under the frame of every sheet
    let cabIds = []; try { await splBoqLoad(c.name); const N = cabNames(c.name); cabIds = (N && N.cef[c.id]) || []; } catch (x) { cabIds = []; } // ((beta 7.65, F-b) its cables as the splicing names them: [{ ae: the RUN's, ug: its UG cable's }], one per cable of the plan
    return { sketch: plan ? JSON.stringify(plan.sk) : null, photos, logos: await cefLogos(), tab: c.tab || '', at: c.at || null, /* (beta 7.69: where the editor was, back from the splicing) */
      app: { job: job && cefJobCtx[job] ? job : '', planKind: svPurpose(c.name) === 'As-built' && !isAcc(c.name) ? 'AS-BUILT' : '', /* ((beta 7.70) an As-Built's CEF pages say so (before: AS-PLAN on every one) */ by: u.name || '', checkedBy: ck, org: m.contractor || u.company || '', link, /* beta 7.6 / 2.45.8: Project details' Project Name (as the plan's PROJECT_TYPE) wins over the plan's own text; (beta 7.21, CEF site details) until the CEF has a project name of its own; the project's serial number is no longer given: the CEF's Serial / reference is its own */ footer: foot, ver: `${APP_NAME} ${VER_LABEL}`, mloopLen: mloopLen(), /* beta 7.2 / 2.45.3: the pole loop length (15 m unless the admin set another): the loop at a closure on a pole of the CEF plan */ focPct: allowPct(), /* 2.45.1 / beta 6.9: the span length allowance (Plan style › Cables) on its UG cable */ lock: !!pinRec, fix: site0, viewOnly: cefLockText(c.name),
        proj: own ? {} : (({ site, pla, serial }) => ({ name: site, pla, ser: serial }))(siteDetailsOf(c.name)), /* (beta 7.40, CEF site label) Project details' Site name, PLA ID and Serial Number, for the CEF's site label only (its cover and title block print the CEF's own details); ((stage 36, item 129) none for a site with a SITE NAME / ID of its own: they are the project's site's) */
        gps: 'geolocation' in navigator, canLogo: cefCanLogo(), logoNote: cefLogoNote(), guide: S.cefGuide !== false, sign: cefSign(), dxf: cefDxfSet(), cabIds: cabIds.map((x) => ({ ae: (x && x.ae) || '', ug: (x && x.ug) || '' })), ...(c.over || {}) } }; // (beta 4.2: sign, the names on the sheet; beta 4.3: dxf, the choices of the DXF)
  }
  /** (beta 7.57, E4) The owner: opening a blank CEF plan could delete a teammate's real plan. Whether a plan has anything on it: an element, a run, a gate,
      a point of a cable, a photo, a label, a text changed on the Sheets, or site details typed other than the project's (fix: cefFixOf's). Changing only
      the site's kind or size on an empty plan is not enough. */
  function cefDrawn(sk, fix) {
    if (!sk || typeof sk !== 'object') return false;
    const n = (a) => (Array.isArray(a) ? a.length : 0), o = (x) => (x && typeof x === 'object' ? Object.keys(x).length : 0), t = (v) => String(v == null ? '' : v).trim();
    const si = sk.site && typeof sk.site === 'object' ? sk.site : {}, r = sk.route && typeof sk.route === 'object' ? sk.route : {};
    if (n(sk.els) || n(sk.runs) || n(sk.gates) || n(sk.photos) || o(sk.lab) || o(si.stx) || o(si.own)) return true;
    if (Object.values(r).some((c) => c && typeof c === 'object' && n(c.pts))) return true;
    const f = { ...((fix && fix.site0) || {}), link: (fix && fix.link) || '' };
    return ['name', 'id', 'lat', 'lon', 'serial', 'link'].some((k) => t(si[k]) !== '' && t(si[k]) !== t(f[k]));
  }
  /** The editor saves as the user works. Nothing is written when the sketch did not change, so that looking at a plan never changes its
      saved time. (beta 7.57, E4) A new plan is not kept until something is on it (cefDrawn): a blank plan opened and closed is
      never saved, so it never becomes a pin's plan. */
  function cefSave(str) {
    const c = cefNow; if (!c || typeof str !== 'string' || str.length > CEF_MAX || cefLockText(c.name)) return false;
    let sk; try { sk = JSON.parse(str); } catch (e) { return false; }
    if (!cefOk({ id: c.id, sk })) return false;
    const G = cefOf(c.name), i = G.plans.findIndex((p) => p.id === c.id), now = new Date().toISOString();
    if (i >= 0 && JSON.stringify(G.plans[i].sk) === str) return true;
    if (i < 0 && !cefDrawn(sk, cefFixOf(c.name, c.pin))) return true; // (beta 7.57, E4) nothing on it yet: not kept (nothing to save is not a failure)
    if (i < 0 && G.plans.length >= CEF_PLANS_MAX) { // (beta 7.57, E18) the project is full: said (once for this plan), not saved, never dropped later
      if (!cefMaxSaid.has(c.id)) { cefMaxSaid.add(c.id); LOG.warn('cef.plans.full', { n: G.plans.length, max: CEF_PLANS_MAX }); toast(`Not saved: this project already has ${CEF_PLANS_MAX} CEF plans, the most one project keeps. Delete a plan it no longer needs, or draw this site in another project.`, 9000); }
      return false;
    }
    const rec = { id: c.id, pin: c.pin || '', sk, at: now, by: (S.user && S.user.name) || '', o: cefMe(), made: i >= 0 ? G.plans[i].made || now : now };
    if (i >= 0) G.plans[i] = rec; else G.plans.push(rec);
    delete G.gone[c.id]; cefPut(c.name, G);
    if (rec.pin) splCefCopy(c.name, rec, null, { byCef: true, riser: true }).catch((e) => LOG.warn('cef.odf.copy', errInfo(e))); // ((stage 36, item 130) its ODF's size and FDU ID on the As-Plan's ODF record beside its site; (beta 7.63, G3-1) riser: and its riser closure on its pole record
    return true;
  }
  /** A site photo: the app's camera, with its checks (taken live, with a GPS fix; a dark or unclear photo is refused). beta 6.7: when the
      site's record has photos, they are offered first (cefPickOpen): one of them, or a new photo. */
  function cefTakePhoto() {
    if (cefShot || !cefNow || cefLockText(cefNow.name)) return Promise.resolve(null);
    return new Promise((res, rej) => {
      cefShot = { res, rej };
      guard(async () => { let shown = false; try { shown = await cefPickOpen(); } catch (e) { LOG.warn('cef.pick.fail', errInfo(e)); } if (!shown && cefShot) openCamera('cef'); }, 'Camera not opened');
    });
  }
  /* beta 6.7 (owner: "Towers, OLTs, ODCs: up to 10 photos: these photos should be available to CEF editing if the user wants to add photo"):
     the editor's Photo button lists the photos of the plan's site record (its site pin; in a CEF-Plan project, its towers, OLTs and
     ODCs). One tapped goes into the plan as a photo of its own (cefp…, a copy of the photo as the photo store keeps it, which notes
     where it came from), as a camera photo does; Take a new photo opens the camera as before; Back adds nothing. A site with no photo
     on this phone goes straight to the camera. */
  let cefPickOn = false, cefPickUrls = [];
  const cefPickRecs = (c) => points.filter((p) => p.project === c.name && p.kind !== 'acceptance' && (c.pin ? p.id === c.pin : ['Site', 'ODC'].includes(elemOf(p))));
  async function cefPickOpen() {
    const c = cefNow; if (!c || stack.includes('cefPick')) return false;
    const groups = [];
    for (const r of cefPickRecs(c)) {
      const items = [];
      for (const x of photosOf(r)) { const st = await dbGet('photos', x.pid).catch(() => null), b = st && (st.thumb || st.clean); if (b) items.push({ x, b }); }
      if (items.length) groups.push({ r, items });
    }
    if (!groups.length || cefNow !== c || !cefShot) return false;
    const plan = cefPlans(c.name).find((p) => p.id === c.id), inPlan = new Set();
    for (const id of cefPhotoIds(plan)) { const st = await dbGet('photos', id).catch(() => null); if (st && st.from) inPlan.add(st.from); }
    cefPickClear(); const box = $('cefPickList'); box.textContent = '';
    groups.forEach(({ r, items }) => {
      if (groups.length > 1 || !c.pin) { const h = document.createElement('h3'); h.textContent = recName(r) || r.poleId || elemOf(r); box.appendChild(h); }
      items.forEach(({ x, b }, i) => {
        const bt = document.createElement('button'); bt.type = 'button'; bt.setAttribute('role', 'listitem'); const u = URL.createObjectURL(b); cefPickUrls.push(u);
        const im = document.createElement('img'); im.src = u; im.alt = ''; const t = document.createElement('span'); t.textContent = `${i + 1} · ${x.label || (i ? 'Photo' : 'Overview')}`;
        bt.append(im, t); if (inPlan.has(x.pid)) { const k = document.createElement('small'); k.textContent = 'In the plan'; bt.appendChild(k); bt.classList.add('in'); }
        bt.setAttribute('aria-label', `Use photo ${i + 1}, ${x.label || 'photo'}, of ${recName(r) || 'the site'}${inPlan.has(x.pid) ? ' (in the plan already)' : ''}`);
        bt.addEventListener('click', () => guard(() => cefPickUse(r, x), 'Photo not added'));
        box.appendChild(bt);
      });
    });
    const n = groups.reduce((k, g) => k + g.items.length, 0);
    $('cefPickSub').textContent = `${n} photo${n === 1 ? '' : 's'} of ${groups.length === 1 ? recName(groups[0].r) || 'the site' : `${groups.length} sites`}: tap one to add it to the plan, or take a new photo.`;
    openSheet('cefPick'); cefPickOn = true;
    LOG.info('cef.pick', { photos: n, sites: groups.length });
    return true;
  }
  function cefPickClear() { cefPickUrls.forEach((u) => URL.revokeObjectURL(u)); cefPickUrls = []; }
  /** A photo of the site's record into the plan: copied as the photo store keeps it (the editor gets what a camera photo gives). */
  async function cefPickUse(r, x) {
    const w = cefShot, c = cefNow; if (!w || !c || w.busy) return;
    w.busy = true; busy('Adding the photo…');
    try {
      const st = await dbGet('photos', x.pid), clean = st && (st.clean || st.thumb); if (!clean) throw new Error(`that photo is not on this ${DEV}`);
      const id = `cefp${uid()}`; await dbPut('photos', { id, clean, thumb: st.thumb || clean, from: x.pid });
      const s = await cefPhotoSrc(clean); c.taken.push(id);
      const main = x.pid === r.id, la = main ? (r.gpsLat != null ? r.gpsLat : r.lat) : x.lat, lo = main ? (r.gpsLon != null ? r.gpsLon : r.lon) : x.lon;
      LOG.info('cef.photo.pick', { main, label: x.label || '' });
      cefShot = null; cefPickOn = false; busy(false); await closeSheet();
      w.res({ id, src: s.src, w: s.w, h: s.h, at: x.at || r.takenAt || new Date().toISOString(), lat: Number.isFinite(+la) && la != null ? +(+la).toFixed(6) : null, lon: Number.isFinite(+lo) && lo != null ? +(+lo).toFixed(6) : null });
    } catch (e) { if (cefShot === w) { cefShot = null; cefPickOn = false; w.rej(e); } busy(false); if (stack[stack.length - 1] === 'cefPick') closeSheet(); throw e; }
  }
  $('cefPickCam').addEventListener('click', () => guard(async () => { if (!cefShot || cefShot.busy) return; cefPickOn = false; await closeSheet(); openCamera('cef'); }, 'Camera not opened'));
  function cefCamClosed() { if (!cefShot) return; clearTimeout(cefShotT); cefShotT = setTimeout(() => { if (cefShot && !cefShot.busy) { const w = cefShot; cefShot = null; w.res(null); } }, 900); } // closed with no photo
  async function cefGotPhoto(blob, gps, x) {
    const w = cefShot, c = cefNow; if (!w || !c) return; w.busy = true; clearTimeout(cefShotT);
    try {
      busy('Keeping the photo…');
      const im = await makeStoredImages(blob), id = `cefp${uid()}`;
      await dbPut('photos', { id, clean: im.clean, thumb: im.thumb });
      const s = await cefPhotoSrc(im.clean); c.taken.push(id);
      LOG.info('cef.photo', { kb: Math.round(im.clean.size / 1024) });
      cefShot = null; w.res({ id, src: s.src, w: s.w, h: s.h, at: (x && x.takenAt) || new Date().toISOString(), lat: gps && Number.isFinite(gps.lat) ? +(+gps.lat).toFixed(6) : null, lon: gps && Number.isFinite(gps.lon) ? +(+gps.lon).toFixed(6) : null });
    } catch (e) { cefShot = null; LOG.error('cef.photo.fail', errInfo(e)); w.rej(e); } finally { busy(false); }
  }
  /** beta 4.1 (MarkT): a picture from the gallery for a CEF plan. Kept in the photo store as a camera photo is; the sketch marks it as from the gallery.
      Pole and site records keep the camera only. */
  async function cefAddPicture(file) {
    const c = cefNow; if (!c || !file) return null; if (cefLockText(c.name)) throw new Error('view only');
    if (!/^image\//.test(file.type || '')) throw new Error('that file is not a picture');
    busy('Keeping the picture…');
    try { const own = file instanceof Blob ? file : new Blob([await file.arrayBuffer()], { type: file.type }); /* (a file picked inside the editor's frame belongs to that frame: the app takes its own copy) */ const im = await makeStoredImages(own), id = `cefp${uid()}`; await dbPut('photos', { id, clean: im.clean, thumb: im.thumb }); const s = await cefPhotoSrc(im.clean); c.taken.push(id); LOG.info('cef.picture', { kb: Math.round(im.clean.size / 1024) }); return { id, src: s.src, w: s.w, h: s.h, at: new Date().toISOString(), from: 'gallery' }; }
    finally { busy(false); }
  }
  /** beta 4.1 (MarkT): the export files of a project's CEF plans, for the Drawing export ("Also the CEF plans"). The editor's page makes them out of sight,
      one plan after the other; each plan's files go in a folder of the ZIP. */
  const cefJobCtx = {};
  function cefPlanJob(name, plan) {
    return new Promise((res) => {
      const job = `j${uid()}`, fr = document.createElement('iframe'); let done = false;
      const end = (v) => { if (done) return; done = true; clearTimeout(t); delete cefJobCtx[job]; fr.remove(); res(v); };
      const t = setTimeout(() => end({ err: 'it took too long' }), 90000);
      cefJobCtx[job] = { name, id: plan.id, pin: plan.pin || '', tab: '', had: [], taken: [], over: null, done: end };
      fr.setAttribute('aria-hidden', 'true'); fr.tabIndex = -1; fr.title = 'CEF plan export'; fr.style.cssText = 'position:fixed;left:-3000px;top:0;width:1200px;height:800px;border:0;visibility:hidden';
      fr.src = `modules/cef/cef.html?job=${job}`; document.body.appendChild(fr);
    });
  }
  async function cefPlanFiles(name, only) { // beta 4.6: only(file name): the files wanted (the One PDF: each plan's PDF; its photos are not read)
    const out = [], dirs = new Set();
    for (const plan of cefPlans(name)) {
      const r = await cefPlanJob(name, plan); if (!r || !Array.isArray(r.files)) throw new Error((r && r.err) || 'the CEF plan was not made');
      let dir = `CEF_PLAN_${String(r.base || 'SITE').replace(/[^A-Za-z0-9_-]+/g, '_').slice(0, 40)}`; for (let k = 2; dirs.has(dir); k++) dir = `${dir.replace(/_\d+$/, '')}_${k}`; dirs.add(dir);
      for (const f of r.files) { if (only && !only(String(f.name))) continue; let data = f.data; if (f.pid) { const ph = await dbGet('photos', String(f.pid)).catch(() => null); if (ph && ph.clean) data = new Uint8Array(await ph.clean.arrayBuffer()); } out.push({ name: `${dir}/${String(f.name).slice(0, 160)}`, data: typeof data === 'string' ? data : new Uint8Array(data) }); }
    }
    return out;
  }
  /** beta 4.3 (MarkT): the size in pixels of each photo as the photo store keeps it (that is the file that goes into the ZIP): the DXF attaches the
      photos as linked pictures and must say their size. { id: [width, height] }; a photo that is not on this phone is left out. */
  async function cefPhotoDims(ids) {
    const out = {};
    for (const id of Array.from(ids || []).slice(0, 200)) { try { const ph = await dbGet('photos', String(id)); if (!ph || !ph.clean) continue; const im = await loadImage(ph.clean), { w, h } = dims(im); if (im.close) im.close(); if (w > 0 && h > 0) out[String(id)] = [w, h]; } catch (e) { /* its frame and file name only */ } }
    return out;
  }
  /* (beta 7.15, CEF template) (the owner: "dxf for asplan and cef must be based from a template dxf. Context: client requires a different
     template with a different text font style, drawing style size and thickness"): the CEF plan's sheets on the project's CEF template, a
     client's sheet made in the app from the client's DXF (its "CEF seed": the sheet CEF, its frame, title block and fields; the look). The
     editor asks for it when it makes its files (cefTpl: one can be megabytes, so not on every open), makes the DXF on it (modules/cef/50_export.js)
     with the plan builder's DXF reader (dxfLib: dxftpl.js), and has that DXF printed as its PDF by the As-Plan's printer (cefTplPdf: dxfpdf.js).
     None: the editor's own frame, as before. */
  /** The CEF template of the plan being edited or exported (job: a Drawing export's plan made out of sight). window.__gesaaCefTplTest
      ({ name, text, look }, tests only) stands in for the project's own. fields: what the app knows for the client's fields the editor does
      not (as the as-plan on a client's template fills them): the client (Project details' Client / Customer, else the template's), the
      drawing number and the issue (Project details' DWG / Drawing no., Issue / Revision). */
  async function cefTplOf(job) {
    const c = (job && cefJobCtx[job]) || cefNow; if (!c) return null;
    const t = window.__gesaaCefTplTest && typeof window.__gesaaCefTplTest === 'object' ? window.__gesaaCefTplTest : await cefTplNow(c.name); // ((templates, company CEF template) the client's, else the company's, else the generic one)
    if (!t || typeof t.text !== 'string' || !t.text) return null;
    const F = siteFieldsOf(c.name), iss = sfGet(F, /\b(issue|rev(ision)?)\b/i);
    LOG.info('cef.tpl', { kb: Math.round(t.text.length / 1024), look: !!t.look, kind: t.kind || 'client' });
    return { name: String(t.name || ''), text: t.text, look: t.look || null, kind: t.kind || 'client', note: String(t.note || ''), test: !!t.test, /* (stage 11, templates) its files say _TEST */ fields: { CLIENT: sfGet(F, /client|customer/i) || String(t.client || ''), DWG_NO: sfGet(F, /\bdwg\b|drawing\s*(no|num)/i), ISSUE_NO: iss, REV: iss } };
  }
  async function cefDxfLib() { if (!window.GeDxfTpl) await loadScript('dxftpl.js'); return window.GeDxfTpl; }
  /** ((beta 7.57, the Dec 14 scan, C10, C11) what an export left out, in words: in a line ('' when nothing), and for the README (each name). */
  const leftSay = (ph, nt, miss) => [ph.length ? `${ph.length} photo${ph.length === 1 ? '' : 's'}` : '', nt.length ? `${nt.length} photo${nt.length === 1 ? '' : 's'} added on the Drawing` : '', miss.size ? `${miss.size} picture${miss.size === 1 ? '' : 's'} in the PDF` : ''].filter(Boolean).join(', ');
  const leftLines = (ph, nt, miss) => [...(ph.length ? [`Photos left out (${ph.length}): the photo of ${ph.join(', ')} could not be read on this ${DEV} (missing or damaged): the plan has none for ${ph.length === 1 ? 'it' : 'them'}. Take it again or get the project again with its photos.`] : []),
    ...(nt.length ? [`Photos added on the Drawing left out (${nt.length}): ${nt.length === 1 ? 'its picture is' : 'their pictures are'} not on this ${DEV} (added on another ${DEVO}, or deleted). Get the project again with its photos, or add ${nt.length === 1 ? 'it' : 'them'} again on the Drawing.`] : []),
    ...(miss.size ? [`Pictures the PDF could not use (${miss.size}): ${[...miss].join(', ')}: an empty frame in the PDF (the DXF names them: keep the JPGs next to it).`] : [])];
  /** A DXF the editor made on the CEF template, printed as the plan's PDF (o.images: the photos and logos by file name, JPEG or PNG). */
  async function cefTplPdf(text, o) {
    if (!window.GeDxfTpl) await loadScript('dxftpl.js'); if (!window.GeDxfPdf) await loadScript('dxfpdf.js');
    const images = {};
    for (const [k, v] of Object.entries((o && o.images) || {})) {
      if (!ArrayBuffer.isView(v)) continue; const u = new Uint8Array(v.buffer, v.byteOffset, v.byteLength); // (the editor's frame's bytes)
      if (u[0] === 0xFF && u[1] === 0xD8) images[k] = u; else { const j = await pngToJpeg(u); if (j) images[k] = j; } // (the printer takes JPEG pictures)
    }
    const deflate = 'CompressionStream' in window ? async (u) => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer()) : null;
    const pdf = await window.GeDxfPdf.toPdf(String(text), { images, title: String((o && o.title) || 'CEF plan').slice(0, 120), deflate });
    LOG.info('cef.tplpdf', { sheets: pdf.report.sheets.length, pictures: pdf.report.pictures, missing: pdf.report.missing.length, mb: +(pdf.length / 1048576).toFixed(2) });
    if (pdf.report.missing.length) toast(`The CEF plan’s PDF: ${pl2(pdf.report.missing.length, 'picture')} could not be used (${pdf.report.missing.slice(0, 3).join(', ')}${pdf.report.missing.length > 3 ? '…' : ''}): an empty frame there`, 7000); // ((beta 7.57, C10) before: in the log only)
    return pdf;
  }
  /** The export's ZIP, made by the app: the editor's files, each photo as the photo store keeps it, and who exported it. */
  async function cefZip(files) {
    const out = [];
    for (const f of Array.from(files || [])) {
      let data = f.data;
      if (f.pid) { const ph = await dbGet('photos', String(f.pid)).catch(() => null); if (ph && ph.clean) data = new Uint8Array(await ph.clean.arrayBuffer()); }
      out.push({ name: String(f.name).slice(0, 200), data: typeof data === 'string' ? data : new Uint8Array(data) });
    }
    out.push({ name: 'exported_by.txt', data: exporterText() });
    return new Blob(C.makeZipParts(out), { type: 'application/zip' });
  }
  /** Save or send an export of the editor: the app's own save and share. CEF exports use no credits. */
  async function cefDeliver(name, data, kind) {
    if (!permGate('cef', 'deliver')) return; // (beta 7.16, Permissions) the editor's own exports
    const c = cefNow, type = /\.pdf$/i.test(name) ? 'application/pdf' : /\.dxf$/i.test(name) ? 'application/dxf' : 'application/zip'; // (beta 4.2: Export → DXF gives the sheets' DXF alone)
    const blob = new Blob([data instanceof Blob || (data && typeof data.arrayBuffer === 'function') ? await data.arrayBuffer() : data], { type });
    if (c) noteExport('cef', c.name);
    LOG.info('cef.export', { kind: kind || '', mb: +(blob.size / 1048576).toFixed(2) });
    await shareFile(blob, String(name).replace(/[^A-Za-z0-9._-]+/g, '_').slice(0, 120), type);
  }
  /** beta 4.2 (MarkT): the map round a tower site, for the editor's *Set it on the map*: the box of the site is laid on it and turned until its sides
      lie on the fence, which gives true north without a compass. A square o.size metres across with true north up and the site in the middle: the
      satellite picture first (shown only, never kept: Esri's terms), else the street map. Null with no signal. Nothing of it goes into the plan. */
  async function cefMapPicture(o) {
    const la = +(o && o.lat), lo = +(o && o.lon), size = Math.min(2000, Math.max(20, +(o && o.size) || 100));
    if (!Number.isFinite(la) || !Number.isFinite(lo) || Math.abs(la) > 85 || navigator.onLine === false) return null;
    const A = 6378137, e2 = 0.00669437999014, rad = Math.PI / 180, sp = Math.sin(la * rad), M = A * (1 - e2) / Math.pow(1 - e2 * sp * sp, 1.5), Np = A / Math.sqrt(1 - e2 * sp * sp) * Math.cos(la * rad);
    const dLa = size / 2 / M / rad, dLo = size / 2 / Np / rad, ll = [[la + dLa, lo - dLo], [la + dLa, lo + dLo], [la - dLa, lo - dLo]];
    for (const src of [SAT_SOURCE, null]) {
      let v = null; try { v = await vicinityJpeg(0, 0, size, S.zone, la < 0, null, src, 19, ll); } catch (e) { LOG.warn('cef.map', { src: src ? 'sat' : 'street', ...errInfo(e) }); }
      if (!v || !v.jpg) continue;
      const url = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => rej(fr.error); fr.readAsDataURL(new Blob([v.jpg], { type: 'image/jpeg' })); }).catch(() => '');
      if (url) { LOG.info('cef.map', { src: src ? 'sat' : 'street', z: v.z, m: size }); return { src: url, note: src ? SAT_SOURCE.attr : (streetSource().attr || '© OpenStreetMap contributors') }; }
    }
    return null;
  }
  /** beta 4.2 (MarkT): the three names of a CEF sheet's title block (prepared, checked, approved), typed in the editor: kept on this phone with the
      names of the As-Plan drawing's sheet (S.sig), and used for every CEF plan exported here. An empty one falls back to what the app knows. */
  function cefSetSign(g) {
    const t = (v) => s100(v, 80); g = g && typeof g === 'object' ? g : {};
    S.sig = { ...S.sig, cef: { by: t(g.by), chk: t(g.chk), apr: t(g.apr) } }; persist();
  }
  /** beta 4.3: the choices of a CEF plan's DXF, kept on this phone: det, ph (its details pages and its photo pages: off to start with), old (the DXF as
      before v2.44.1, with no layout tabs). */
  function cefDxfSet() { const g = S.cefDxf && typeof S.cefDxf === 'object' ? S.cefDxf : {}; return { det: !!g.det, ph: !!g.ph, old: !!g.old }; }
  function cefSign() { const g = S.sig && S.sig.cef && typeof S.sig.cef === 'object' ? S.sig.cef : {}; return { by: s100(g.by, 80), chk: s100(g.chk, 80), apr: s100(g.apr, 80) }; }
  /** The phone's position now, for a plan's coordinates (a CEF-Plan project; an As-Plan's plan takes its site pin's). */
  function cefGps() {
    startGps(); const t0 = Date.now();
    return new Promise((res) => { const iv = setInterval(() => { if (fix && gpsAgeMs() < 20000) { clearInterval(iv); res({ lat: fix.lat, lon: fix.lon, acc: fix.acc }); } else if (Date.now() - t0 > 10000) { clearInterval(iv); res(null); } }, 300); });
  }
  /** The editor closed (Done, or the phone's Back): its last change is saved, the frame is emptied, photos taken off the plan go. */
  function cefClosed() {
    const f = $('cefFrame'), c = cefNow;
    try { if (f.contentWindow && f.contentWindow.CEF) f.contentWindow.CEF.flush(); } catch (e) { /* closed already */ }
    cefNow = null;
    // ((beta 7.69, navigation 3) a new, empty frame in its place, as the splicing's: the old one is sent back by the history while the next page opens (a tab, a link), and an entry was lost: the next Back closed two screens)
    { const nf = document.createElement('iframe'); nf.id = 'cefFrame'; nf.title = f.title || 'CEF plan'; for (const a of f.attributes) if (!['id', 'title', 'src'].includes(a.name)) nf.setAttribute(a.name, a.value); try { f.contentWindow.location.replace('about:blank'); } catch (e) { /* closed already */ } f.replaceWith(nf); }
    if (cefShot) { const w = cefShot; cefShot = null; w.res(null); }
    if (c) { const now = new Set(cefPids(c.name)); cefSweep([...c.had, ...c.taken].filter((x) => !now.has(x)), '').catch(() => {}); }
    renderPoles(); if (!$('projects').hidden) renderProjects();
    if (cefHooks.drawSync) cefHooks.drawSync(); // beta 4.3: back on the Drawing: the site's button says Open now
    planClosed(c);
  }
  window.__cefHost = { init: (job) => cefInit(job), jobDone: (job, r) => { const c = cefJobCtx[job]; if (c) c.done(r); }, addPicture: (f) => cefAddPicture(f), save: (s) => cefSave(s), takePhoto: () => cefTakePhoto(), zip: (files) => cefZip(files), deliver: (n, d, k) => cefDeliver(n, d, k),
    close: () => { if (stack[stack.length - 1] === 'cefSheet') { if (cefNow) cefNow.done = true; closeSheet(); } }, exporter: () => exporterInfo(), gps: () => cefGps(), logo: (how) => cefLogo(how),
    split: () => splitAsk('cefSheet'), nav: (cb) => planNav(cefNow, cb), goTab: (t, at) => guard(() => planGo(String(t || ''), at), 'Not opened'), toSplice: (o) => guard(() => cefToSplice(o && typeof o === 'object' ? o : {}), 'Splicing details not opened'), // (beta 7.69, navigation 3)
    mapPicture: (o) => cefMapPicture(o), setSign: (g) => cefSetSign(g), // beta 4.2
    photoDims: (ids) => cefPhotoDims(ids), // beta 4.3
    cefTpl: (job) => cefTplOf(job), dxfLib: () => cefDxfLib(), cefPdf: (text, o) => cefTplPdf(text, o), // (beta 7.15, CEF template)
    tplTest: () => (tplTestFor('cef') ? TPL_TEST_SAY : ''), // ((stage 11, templates) the testing CEF template is used on this phone: said in the editor's Export)
    pref: (k, v) => { if (k === 'guide') { S.cefGuide = v !== false; persist(); } else if (k === 'dxf') { const g = v && typeof v === 'object' ? v : {}; S.cefDxf = { det: !!g.det, ph: !!g.ph, old: !!g.old }; persist(); } } }; // (beta 4.3: the pages and the kind of the CEF DXF)

  /** A project that came in a file, a backup or through the team mailbox: its CEF plans, with their photos. (beta 7.57, no merge) They are taken as the
      file holds them: the project is new here (Replace deleted this phone's copy first; Keep both and Open make a new one), so nothing is put together
      with this phone's. A plan the file itself marks deleted after it was saved is left out; one plan for a site pin (one for a CEF-Plan project): a file
      with two for one pin keeps the one saved later. o.cefSaid: the line said after it is opened. */
  async function cefTake(z, pre, proj, fm, o) {
    const inc = cefClean(fm && fm.cef, true); if (!inc || !S.meta || !S.meta[proj]) return;
    const G = { plans: [], gone: { ...inc.gone } }, dropped = [];
    for (const P of inc.plans) if (!(inc.gone[P.id] && inc.gone[P.id] >= String(P.at || ''))) G.plans.push(P);
    const one = svPurpose(proj) === CEF_P, by = new Map(); // two phones that each started the plan of one site: the one saved later is kept
    for (const P of G.plans.slice()) {
      const k = one ? '' : P.pin || `#${P.id}`, q = by.get(k); if (!q) { by.set(k, P); continue; }
      const keep = String(P.at || '') > String(q.at || '') ? P : q, lose = keep === P ? q : P;
      by.set(k, keep); G.plans = G.plans.filter((x) => x !== lose); G.gone[lose.id] = new Date().toISOString(); dropped.push(lose.id);
    }
    for (const P of G.plans) {
      for (const pid of cefPhotoIds(P)) {
        try { const clean = await z.get(`${pre}photos/${pid}.jpg`), thumb = await z.get(`${pre}thumbs/${pid}.jpg`);
          if (clean || thumb) await dbPut('photos', { id: pid, clean: clean && new Blob([clean], { type: 'image/jpeg' }), thumb: thumb && new Blob([thumb], { type: 'image/jpeg' }) });
        } catch (e) { /* the plan comes without that picture */ }
      }
    }
    cefPut(proj, G);
    if (G.plans.length) o.cefSaid = `${G.plans.length} CEF plan${G.plans.length === 1 ? '' : 's'}`;
    if (o.cefSaid) LOG.info('cef.take', { plans: G.plans.length, left: dropped.length });
  }
  /** Deletes the CEF plan of a site pin (asked first). The deletion travels with the project. */
  async function cefDelete(name, id) {
    const G = cefOf(name), p = G.plans.find((x) => x.id === id); if (!p) return;
    if (cefLockText(name)) { toast(cefLockText(name), 6500); return; }
    if (!(await ask(`Delete the CEF plan of ${cefLabel(p)}?`, `Its sketch and its photos are removed from this ${DEV}. Export it or share the project first if you still need it. This can\'t be undone.`, [{ label: 'Keep', value: false }, { label: 'Delete the plan', value: true, primary: true }]))) return;
    const pids = cefPhotoIds(p); G.plans = G.plans.filter((x) => x.id !== id); G.gone[id] = new Date().toISOString(); cefPut(name, G);
    await cefSweep(pids, ''); LOG.info('cef.delete'); renderProjects(); renderPoles(); toast('CEF plan deleted');
  }
  /* ---- the hooks: where the rest of the app meets this part ---- */
  cefHooks.isCef = (name) => isCefProj(name);
  cefHooks.open = (name, o) => guard(() => cefOpen(name, o), 'CEF plan not opened');
  cefHooks.closed = cefClosed; cefHooks.camClosed = cefCamClosed; cefHooks.photo = cefGotPhoto;
  cefHooks.pickClosed = () => { cefPickClear(); if (!cefPickOn) return; cefPickOn = false; if (cefShot && !cefShot.busy) { const w = cefShot; cefShot = null; w.res(null); } }; // (Back: nothing added)
  cefHooks.pids = cefPids; cefHooks.changed = cefChanged; cefHooks.take = cefTake; cefHooks.setLogo = cefSetLogoRow; cefHooks.canLogo = cefCanLogo; cefHooks.planFiles = cefPlanFiles; cefHooks.plansN = (n) => cefPlans(n || S.project).length;
  cefHooks.inFile = (fm) => { const c = cefClean(fm && fm.cef, true); return c ? c.plans.length : 0; }; // ((beta 7.57, no merge) the CEF plans of a file's project (said before it is opened))
  /** What is on the plan of a CEF-Plan project (0: nothing yet): its task is in progress, and can be completed, once there is something. */
  cefHooks.started = (name) => { if (!isCefProj(name)) return 0; const p = cefPlans(name)[0], sk = (p && p.sk) || {}; return (Array.isArray(sk.els) ? sk.els.length : 0) + (Array.isArray(sk.runs) ? sk.runs.length : 0); };
  cefHooks.drop = async (name) => { const pids = cefPids(name); if (pids.length) await cefSweep(pids, name); };
  /** The main screen of a CEF-Plan project: the middle button opens the plan (there are no pins to capture). */
  cefHooks.main = () => {
    const on = isCefProj(); document.body.classList.toggle('cefproj', on);
    $('captureBtn').setAttribute('aria-label', on ? 'Open the CEF plan' : 'Capture'); $('captureBtn').title = on ? 'Open the CEF plan' : '';
    if (!on) return;
    const p = cefPlans(S.project)[0];
    $('sumTitle').textContent = p ? `CEF plan · ${cefLabel(p)}` : 'CEF plan · not started'; $('sumSub').textContent = 'Tap CEF below to open the plan'; $('sumPills').innerHTML = ''; $('mapSummary').classList.remove('go');
  };
  /** Projects: a CEF-Plan project's line; an As-Plan with CEF plans says how many. */
  cefHooks.summary = (name) => {
    const L = cefPlans(name), nph = new Set(L.flatMap(cefPhotoIds)).size;
    if (isCefProj(name)) return { whole: `${PURPOSE_LABEL[CEF_P]} · ${L[0] ? `saved ${dateOnly(L[0].at)}` : 'not started'}${nph ? ` · ${nph} photo${nph === 1 ? '' : 's'}` : ''}` };
    return L.length ? { tail: ` · ${L.length} CEF plan${L.length === 1 ? '' : 's'}` } : null;
  };
  /** The steps of a CEF-Plan project (Projects). */
  cefHooks.steps = () => {
    const p = cefPlans(S.project)[0], sk = (p && p.sk) || {}, R = sk.route || {}, n = (a) => (a && Array.isArray(a.pts) ? a.pts.length : 0), ex = (pmeta().exports || {}).cef || '';
    const els = Array.isArray(sk.els) ? sk.els.length : 0, ph = Array.isArray(sk.photos) ? sk.photos.length : 0, cables = n(R.ae) > 1 && n(R.ug) > 1;
    return [{ t: 'Sketch the site', s: els ? `${els} item${els === 1 ? '' : 's'} on the plan · saved ${fmtTime(p.at)}` : 'Site size, fence and gate, then the tower and the equipment', done: els > 0, go: 'cef', label: 'Open' },
      { t: 'Draw the two cables', s: cables ? 'AE and UG are drawn' : 'AE (aerial, to the riser pole) and UG (underground, to the ODF)', done: cables, go: 'cef', label: 'Open' },
      { t: 'Site photos', s: ph ? `${ph} photo${ph === 1 ? '' : 's'}` : 'Taken with the camera, then marked on the plan', done: ph > 0, go: 'cef', label: 'Open' },
      { t: 'Export the CEF plan', s: ex && p && ex > p.at ? `Exported ${fmtTime(ex)}` : 'ZIP with the sheets DXF, the PDF and the KML, or the PDF only', done: !!(ex && p && ex > p.at), go: 'cefx', label: 'Export' }];
  };
  /** Projects → the open project: its CEF plan (a CEF-Plan project), or the plan of each site pin (an As-Plan, or an As-Built that has CEF plans:
      beta 7.63, G3-3, as its site's record offers them, Add included). An acceptance project: none. */
  cefHooks.projects = () => {
    const box = $('curCef'); if (!box) return; box.innerHTML = ''; const name = S.project;
    if (!name || isAcc(name)) { box.hidden = true; return; }
    const L = cefPlans(name), rows = [], saved = (p) => `saved ${fmtTime(p.at)}${p.by ? ` by ${p.by}` : ''}`;
    if (isCefProj(name)) rows.push({ t: L[0] ? `CEF plan of ${cefLabel(L[0])} · ${saved(L[0])}` : 'CEF plan · not started', b: L[0] ? 'Open the CEF plan' : 'Start the CEF plan', go: () => cefOpen(name), primary: true });
    else if (cefOnFor(name)) { // ((beta 7.63, G3-3) an As-Built that has CEF plans too (until 7.62: an As-Plan only)
      const sites = points.filter((p) => p.project === name && elemOf(p) === 'Site');
      sites.forEach((p) => { const pl = L.find((x) => x.pin === p.id); rows.push({ t: pl ? `CEF plan of ${recName(p) || cefLabel(pl)} · ${saved(pl)}` : `CEF plan of ${recName(p) || 'the site'} · none yet`, b: pl ? 'Open' : 'Add', go: () => cefOpen(name, { pin: p.id }), del: pl ? pl.id : '' }); });
      L.filter((x) => !sites.some((p) => p.id === x.pin)).forEach((pl) => rows.push({ t: `CEF plan of ${cefLabel(pl)} · its site pin is not in the project`, b: 'Open', go: () => cefOpen(name, { id: pl.id }), del: pl.id }));
    }
    if (isOdn(name)) rows.push({ t: `ODN network \u00b7 ${odnSay(name)}`, b: 'Open', go: () => odnOpen(), odn: true, auto: svPurpose(name) === 'As-plan' ? () => pfOdn(name, 'auto') : null }); // ((beta 7.72, ODN session 4); Auto design beside it: beta 7.73, the owner did not find it)
    { const q = splHooks.row ? splHooks.row(name) : null; if (q) rows.push(q); } // ((beta 7.69, navigation 1) the splicing details beside them, with their step's state
    box.hidden = !rows.length;
    rows.forEach((r) => {
      const d = document.createElement('div'); d.className = 'cefrow'; const s = document.createElement('span'); s.textContent = r.t;
      const b = document.createElement('button'); b.type = 'button'; b.className = `btn small${r.primary ? ' primary' : ''}`; b.textContent = r.b; if (r.spl) { d.dataset.spl = r.spl; b.dataset.spl = 'open'; } else if (r.odn) b.dataset.odn = 'open'; else b.dataset.cef = 'open';
      b.addEventListener('click', () => guard(() => r.go(), r.spl ? 'Splicing details not opened' : r.odn ? 'ODN network not opened' : 'CEF plan not opened'));
      d.append(s, b);
      if (r.auto) { const x = document.createElement('button'); x.type = 'button'; x.className = 'btn small'; x.textContent = 'Auto design'; x.dataset.odn = 'auto'; x.addEventListener('click', () => guard(() => r.auto(), 'Auto design not opened')); d.appendChild(x); }
      if (r.del) { const x = document.createElement('button'); x.type = 'button'; x.className = 'btn small'; x.textContent = 'Delete'; x.dataset.cef = 'del'; x.addEventListener('click', () => guard(() => cefDelete(name, r.del), 'CEF plan not deleted')); d.appendChild(x); }
      box.appendChild(d);
    });
  };
  /** A site pin's record in an As-Plan: the CEF plan of that site. */
  cefHooks.pinRow = () => {
    const box = $('cefPinBox'); if (!box) return;
    const on = !!ed && !ed.acc && ed.element === 'Site' && cefOnFor(S.project); box.hidden = !on; if (!on) return;
    const saved = ed.mode === 'edit', plan = saved ? cefPlans(S.project).find((p) => p.pin === ed.id) : null;
    $('cefPinBtn').textContent = plan ? 'Open the CEF plan' : 'Add a CEF plan'; $('cefPinBtn').disabled = !saved;
    $('cefPinInfo').textContent = !saved ? 'Save this site first, then open it again to add its CEF plan.' : plan ? `Saved ${fmtTime(plan.at)}${plan.by ? ` by ${plan.by}` : ''}.` : 'The plan of the cable entrance at this site: a sketch, the isometric view and the sheets.';
  };
  /* (beta 7.61, D) An ODF record a site's CEF plan sets (cefOdfOfRec): its size, FDU ID and New / Existing are shown as set in the CEF plan and
     cannot be changed here (Open the CEF plan changes them there). */
  cefHooks.odfRow = () => {
    const box = $('cefOdfBox'); if (!box) return;
    const hit0 = !!ed && !ed.acc && ed.mode === 'edit' && ed.element === 'ODF' && cefCopyOn(S.project) ? cefOdfOfRec(S.project, ed.id) : null;
    const onSite = !!hit0 && asbOnSite(S.project, points.find((x) => x.id === ed.id)), hit = onSite ? null : hit0; // ((beta 7.62, L2) an As-Built's record changed on site: its own, not set by the CEF plan
    ed && (ed.cefOdf = hit ? { plan: hit.plan.id, pin: hit.site.id } : null);
    box.hidden = !hit0; $('cefOdfBtn').hidden = onSite; $('poleId').readOnly = !!hit; $('poleId').title = hit ? 'Set in the CEF plan' : '';
    if (!hit0) return;
    const sn = siteNameOf(S.project, hit0.site) || hit0.site.poleId || 'its site';
    $('cefOdfInfo').textContent = onSite ? `Changed on site after it came from the As-Plan: the CEF plan of ${sn} is not copied onto it, and Export says so while they differ.` : `Its size, FDU ID and New / Existing are set in the CEF plan of ${sn}: change them there.`;
  };
  $('cefOdfBtn').addEventListener('click', () => guard(async () => {
    if (!ed || !ed.cefOdf) return; const pin = ed.cefOdf.pin, name = S.project;
    if (edDirty()) { toast('Save the changes of this ODF first, then open its CEF plan', 5000); return; }
    ed.closeOK = true; await closeSheet(); await cefOpen(name, { pin });
  }, 'CEF plan not opened'));
  $('cefPinBtn').addEventListener('click', () => guard(async () => {
    if (!ed || ed.mode !== 'edit' || ed.element !== 'Site') return; const id = ed.id, name = S.project;
    if (edDirty()) { toast('Save the changes of this site first, then open its CEF plan', 5000); return; }
    ed.closeOK = true; await closeSheet(); await cefOpen(name, { pin: id });
  }, 'CEF plan not opened'));
  /* beta 4.3 (MarkT): on the Drawing, the CEF plan of a tower site. Tap the site on the drawing: its line offers Open its CEF plan, or Add its CEF plan.
     Or the tower button among the round ones: it lists the tower sites of the project, each with Open or Add (and shows the site on the drawing).
     Add makes the plan with the site's name, ID and coordinates, as its record's button does. An As-Plan only. */
  const drawCefName = () => (drw && drw.project) || S.project;
  const drawCefOn = () => { const n = drawCefName(); return !!drw && !!n && !isAcc(n) && cefOnFor(n); };
  const drawCefSites = () => { const n = drawCefName(), L = cefPlans(n); return points.filter((p) => p.project === n && elemOf(p) === 'Site').map((p) => ({ p, plan: L.find((x) => x.pin === p.id) || null })); };
  // (the plan opens over the Drawing: Done, or the phone's Back, comes back to the Drawing, where the site now says Open its CEF plan)
  const drawCefGo = (pin) => guard(async () => { drawCefMenu(false); await cefOpen(drawCefName(), { pin }); }, 'CEF plan not opened');
  function drawCefMenu(on) {
    const m = $('drawCefMenu'), box = $('drawCefList'); m.hidden = !on; $('drwTabs').querySelector('[data-tab="cef"]').setAttribute('aria-expanded', String(!!on)); if (!on) return;
    $('drawMapMenu').hidden = true; $('drawMap').setAttribute('aria-expanded', 'false'); box.textContent = '';
    const R = drawCefSites();
    if (!R.length) { const p = document.createElement('p'); p.textContent = 'No tower site in this project yet. Add a point with the element Site on the map; its CEF plan is made from here, or from its record.'; box.appendChild(p); return; }
    R.forEach(({ p, plan }) => { const row = document.createElement('div'); row.className = 'cefrow'; const s = document.createElement('span'); s.textContent = recName(p) || p.poleId || 'Tower site';
      const mv = plan ? cefMoved(drawCefName()).find((x) => x.plan.id === plan.id) : null; // ((beta 7.61, E))
      const sm = document.createElement('small'); sm.textContent = plan ? `CEF plan saved ${fmtTime(plan.at)}${plan.by ? ` by ${plan.by}` : ''}${mv ? ` · ${CEF_MOVED_SAY}` : ''}` : 'No CEF plan yet'; s.appendChild(sm);
      const sh = document.createElement('button'); sh.type = 'button'; sh.className = 'btn small'; sh.textContent = 'Show'; sh.dataset.cef = 'show'; sh.addEventListener('click', () => { drawCefMenu(false); drawCefShow(p.id); });
      const b = document.createElement('button'); b.type = 'button'; b.className = `btn small${plan ? '' : ' primary'}`; b.textContent = plan ? 'Open' : 'Add'; b.dataset.cef = 'open'; b.dataset.pin = String(p.id); b.addEventListener('click', () => drawCefGo(p.id));
      row.append(s, sh, b); box.appendChild(row); });
  }
  $('drawCefNoteGo').addEventListener('click', (e) => { const pin = e.currentTarget.dataset.pin; if (pin) drawCefGo(pin); }); // ((beta 7.61, E) Site moved: its CEF plan
  /** The site shown on the drawing: in the middle, picked, with its line (and its CEF button). */
  function drawCefShow(id) {
    if (!drw) return; const it = drw.items.find((x) => String(x.p.id) === String(id)); if (!it) return;
    const sy = drw.found === String(it.p.id) ? drwSymOf(it) : null, at = sy ? sy.at : drwAt(it); drw.sel = it.p.id; drw.selRun = null; drw.view.cx = at[0]; drw.view.cy = at[1]; const info = $('drawInfo'); // (stage 30, item 80) centred where it is drawn: its own symbol (a closure's pentagon) when Show found it, else its pole
    const own = sy ? (it.p.closure || it.p.closureId ? it.p.closureId || 'Closure' : it.p.napId || 'NAP') : '';
    info.textContent = `${own ? `${own} on ${it.p.poleId || elemOf(it.p)}` : it.p.poleId || elemOf(it.p)} · ${svDesc(it.p)} · E ${it.xy[0].toFixed(1)} N ${it.xy[1].toFixed(1)}`; info.hidden = false; $('drawHint').hidden = true; drawCefSync(); if (splHooks.drawSync) splHooks.drawSync(); drawDrawing();
  }
  function drawCefSync() {
    const on = drawCefOn(), old = $('drawCefGo'); if (old) old.remove(); if (!on) { $('drawCefMenu').hidden = true; return; }
    drwCardSync();
  }
  /** The card of a tower site: Open (or Add) its CEF plan. */
  cefHooks.cardRow = (c) => {
    const old = $('drawCefGo'); if (old) old.remove(); const row = c.rec && drawCefOn() ? drawCefSites().find((x) => String(x.p.id) === String(c.rec.id)) : null; if (!row) return;
    const b = document.createElement('button'); b.type = 'button'; b.id = 'drawCefGo'; b.className = 'btn small'; b.textContent = row.plan ? 'Open its CEF plan' : 'Add its CEF plan'; b.dataset.s = 'CEF plan'; b.dataset.pin = String(row.p.id);
    b.addEventListener('click', () => drawCefGo(row.p.id)); $('drawCardRow').appendChild(b);
  };
  cefHooks.drawSync = () => { try { drawCefSync(); } catch (e) { /* the drawing works without it */ } };
  $('drawCanvas').addEventListener('pointerdown', () => { if (!$('drawCefMenu').hidden) drawCefMenu(false); });
  $('drawMap').addEventListener('click', () => { if (!$('drawCefMenu').hidden) drawCefMenu(false); });
  try { cefHooks.main(); } catch (e) { /* at start */ }

